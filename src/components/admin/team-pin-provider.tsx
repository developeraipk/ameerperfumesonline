"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { KeyRound, ShieldCheck, X, Eye, EyeOff, AlertTriangle } from "lucide-react";

export interface ActiveTeamMemberOption {
  id: string;
  name: string;
  roleTitle: string;
}

export interface PinPromptOptions {
  title: string;
  description?: string;
  amountLabel?: string;
  confirmLabel?: string;
  initialError?: string;
}

export interface PinPromptResult {
  teamPin: string;
  teamMemberId?: string;
}

interface TeamPinContextValue {
  enabled: boolean;
  activeCount: number;
  members: ActiveTeamMemberOption[];
  loaded: boolean;
  refreshStatus: () => Promise<void>;
  requestPin: (options: PinPromptOptions) => Promise<PinPromptResult | null>;
}

const LAST_MEMBER_STORAGE_KEY = "ameer_last_tpin_member";

const TeamPinContext = createContext<TeamPinContextValue>({
  enabled: false,
  activeCount: 0,
  members: [],
  loaded: true,
  refreshStatus: async () => {},
  requestPin: async () => ({ teamPin: "" }),
});

export function useTeamPin() {
  return useContext(TeamPinContext);
}

interface TeamPinProviderProps {
  isSuperAdmin: boolean;
  children: React.ReactNode;
}

export function TeamPinProvider({ isSuperAdmin, children }: TeamPinProviderProps) {
  const [enabled, setEnabled] = useState(false);
  const [activeCount, setActiveCount] = useState(0);
  const [members, setMembers] = useState<ActiveTeamMemberOption[]>([]);
  const [loaded, setLoaded] = useState(!isSuperAdmin);

  const [promptOptions, setPromptOptions] = useState<PinPromptOptions | null>(null);
  const [setupRequiredModal, setSetupRequiredModal] = useState<PinPromptOptions | null>(null);
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const resolverRef = useRef<((result: PinPromptResult | null) => void) | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const applyStatusPayload = useCallback(
    (data: { enabled?: boolean; activeCount?: number; members?: ActiveTeamMemberOption[] }) => {
      const nextMembers = Array.isArray(data.members) ? data.members : [];
      setEnabled(Boolean(data.enabled));
      setActiveCount(typeof data.activeCount === "number" ? data.activeCount : nextMembers.length);
      setMembers(nextMembers);
      setLoaded(true);
    },
    []
  );

  const fetchFreshStatus = useCallback(async () => {
    if (!isSuperAdmin) return null;
    try {
      const res = await fetch("/api/admin/team-pins/status", { cache: "no-store" });
      if (!res.ok) return null;
      const json = await res.json();
      if (json?.success && json?.data) {
        applyStatusPayload(json.data);
        return json.data as {
          enabled?: boolean;
          activeCount?: number;
          members?: ActiveTeamMemberOption[];
        };
      }
    } catch {
      // Keep previous status silently on transient errors
    }
    return null;
  }, [isSuperAdmin, applyStatusPayload]);

  const refreshStatus = useCallback(async () => {
    await fetchFreshStatus();
  }, [fetchFreshStatus]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    let active = true;
    fetch("/api/admin/team-pins/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.success || !json?.data) return;
        applyStatusPayload(json.data);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [isSuperAdmin, applyStatusPayload]);

  useEffect(() => {
    if (promptOptions) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [promptOptions]);

  const closePrompt = useCallback((result: PinPromptResult | null) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setPromptOptions(null);
    setPin("");
    setShowPin(false);
    setError(null);
    if (resolve) resolve(result);
  }, []);

  const requestPin = useCallback(
    async (options: PinPromptOptions): Promise<PinPromptResult | null> => {
      if (!isSuperAdmin) {
        return { teamPin: "" };
      }

      // Avoid race conditions if clicked before initial status load or after member changes
      let currentEnabled = enabled;
      let currentMembers = members;
      if (!loaded) {
        const fresh = await fetchFreshStatus();
        if (fresh) {
          currentEnabled = Boolean(fresh.enabled);
          currentMembers = Array.isArray(fresh.members) ? fresh.members : [];
        }
      }

      if (!currentEnabled || currentMembers.length === 0) {
        setSetupRequiredModal(options);
        return null;
      }

      // Close any dangling previous prompt defensively
      if (resolverRef.current) {
        resolverRef.current(null);
        resolverRef.current = null;
      }

      let remembered = "";
      try {
        const stored = window.localStorage.getItem(LAST_MEMBER_STORAGE_KEY) || "";
        if (stored && currentMembers.some((m) => m.id === stored)) {
          remembered = stored;
        }
      } catch {
        // Ignore storage errors
      }

      setSelectedMemberId(remembered);
      setPin("");
      setShowPin(false);
      setError(options.initialError || null);
      setPromptOptions(options);

      return new Promise<PinPromptResult | null>((resolve) => {
        resolverRef.current = resolve;
      });
    },
    [isSuperAdmin, enabled, members, loaded, fetchFreshStatus]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pin.trim();
    if (!/^\d{4,6}$/.test(cleanPin)) {
      setError("Apna 4 se 6 digits ka numeric T-PIN enter karein.");
      return;
    }

    try {
      if (selectedMemberId) {
        window.localStorage.setItem(LAST_MEMBER_STORAGE_KEY, selectedMemberId);
      } else {
        window.localStorage.removeItem(LAST_MEMBER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    closePrompt({
      teamPin: cleanPin,
      ...(selectedMemberId ? { teamMemberId: selectedMemberId } : {}),
    });
  };

  return (
    <TeamPinContext.Provider
      value={{ enabled, activeCount, members, loaded, refreshStatus, requestPin }}
    >
      {children}

      {setupRequiredModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tpin-setup-required-title"
          onClick={() => setSetupRequiredModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-white dark:bg-[#141413] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-white/10 bg-amber-500/10 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/35 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3
                    id="tpin-setup-required-title"
                    className="text-sm font-bold text-neutral-900 dark:text-white"
                  >
                    T-PIN Setup Required
                  </h3>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5 leading-relaxed">
                    Action blocked: <strong className="text-neutral-900 dark:text-white">{setupRequiredModal.title}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSetupRequiredModal(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <p>
                Security ke liye ab <strong>har order action</strong> (Confirm, Paid &amp; Confirm, Convert to COD, Payment Update, COD Handover, aur Cancel) ke liye <strong>personal T-PIN mandatory</strong> hai — chahe sirf 1 Super Admin ho.
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Pehle <strong>Settings → Team &amp; T-PIN</strong> mein ja kar apna (aur apni team ka) 4–6 digit T-PIN set karein, phir yeh action dobara try karein.
              </p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSetupRequiredModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                >
                  Close
                </button>
                <Link
                  href="/admin/team-pins"
                  onClick={() => setSetupRequiredModal(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Go to Team &amp; T-PIN Setup</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {promptOptions && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tpin-modal-title"
          onClick={() => closePrompt(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-gold/30 bg-white dark:bg-[#141413] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-white/10 bg-gradient-to-r from-gold/10 via-transparent to-transparent flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5 text-gold-dark dark:text-gold" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="tpin-modal-title"
                    className="text-sm font-bold text-neutral-900 dark:text-white leading-snug"
                  >
                    {promptOptions.title}
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                    {promptOptions.description ||
                      "Apna personal T-PIN enter karein taake aap ka naam record mein save ho."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => closePrompt(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors shrink-0"
                aria-label="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {promptOptions.amountLabel && (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    Order Value / Amount
                  </span>
                  <span className="text-sm font-bold text-neutral-900 dark:text-gold">
                    {promptOptions.amountLabel}
                  </span>
                </div>
              )}

              {/* Optional Team Member selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="tpin-member-select"
                  className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Team Member (optional)
                </label>
                <select
                  id="tpin-member-select"
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-xs bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold"
                >
                  <option value="">Auto-detect from my T-PIN</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.roleTitle}
                    </option>
                  ))}
                </select>
              </div>

              {/* T-PIN input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="tpin-code-input"
                  className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Personal T-PIN (4–6 digits)
                </label>
                <div className="relative">
                  <input
                    ref={inputRef}
                    id="tpin-code-input"
                    type={showPin ? "text" : "password"}
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={6}
                    placeholder="••••"
                    value={pin}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
                      setPin(digitsOnly);
                      if (error) setError(null);
                    }}
                    className="w-full px-4 py-3 pr-11 rounded-xl text-center text-lg font-bold tracking-[0.4em] bg-neutral-50 dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
                    aria-label={showPin ? "Hide T-PIN" : "Show T-PIN"}
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <Link
                  href="/admin/team-pins"
                  onClick={() => closePrompt(null)}
                  className="text-[11px] font-medium text-neutral-400 hover:text-gold transition-colors"
                >
                  Manage Team T-PINs
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => closePrompt(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gold hover:bg-gold-dark text-black shadow-sm transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{promptOptions.confirmLabel || "Verify & Confirm"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </TeamPinContext.Provider>
  );
}
