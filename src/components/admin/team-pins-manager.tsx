"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatDate, formatPKR } from "@/lib/format";
import { useTeamPin } from "@/components/admin/team-pin-provider";
import type {
  PublicTeamMember,
  TeamActionLogEntry,
  TeamMemberStats,
} from "@/lib/team-pins";
import {
  KeyRound,
  UserPlus,
  ShieldCheck,
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  Trash2,
  Power,
  RefreshCw,
  ExternalLink,
  RotateCcw,
  Users,
  Activity,
  MailCheck,
} from "lucide-react";

interface TeamPinsManagerProps {
  initialMembers: PublicTeamMember[];
  initialStats: TeamMemberStats[];
  initialLogs: TeamActionLogEntry[];
}

const ACTION_OPTIONS = [
  { value: "ALL", label: "All Actions" },
  { value: "ORDER_STATUS_UPDATE", label: "Confirmed / Status Update" },
  { value: "ORDER_CONVERTED_TO_COD", label: "Converted to COD" },
  { value: "ORDER_PAYMENT_UPDATE", label: "Payment Verified / Rejected" },
  { value: "ORDER_COD_RECEIVED_VERIFIED", label: "COD Cash Received" },
  { value: "ORDER_COD_HANDOVER_RETURNED", label: "COD Handover Returned" },
  { value: "ORDER_CANCEL", label: "Cancelled Order" },
  { value: "ORDER_COD_HANDOVER_SUBMITTED", label: "Master Admin Handover Submit" },
];

function formatActionLabel(action: string): string {
  switch (action) {
    case "ORDER_STATUS_UPDATE":
      return "Order Status";
    case "ORDER_CONVERTED_TO_COD":
      return "Converted to COD";
    case "ORDER_PAYMENT_UPDATE":
      return "Payment Update";
    case "ORDER_COD_RECEIVED_VERIFIED":
      return "COD Received";
    case "ORDER_COD_HANDOVER_RETURNED":
      return "COD Returned";
    case "ORDER_CANCEL":
      return "Order Cancelled";
    case "ORDER_COD_HANDOVER_SUBMITTED":
      return "COD Submitted (Master)";
    default:
      return action.replace(/^ORDER_/, "").replace(/_/g, " ");
  }
}

export function TeamPinsManager({
  initialMembers,
  initialStats,
  initialLogs,
}: TeamPinsManagerProps) {
  const router = useRouter();
  const { refreshStatus } = useTeamPin();

  const [members, setMembers] = useState<PublicTeamMember[]>(initialMembers);
  const [stats, setStats] = useState<TeamMemberStats[]>(initialStats);
  const [logs, setLogs] = useState<TeamActionLogEntry[]>(initialLogs);
  const [refreshing, setRefreshing] = useState(false);

  // Add Member form state
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("Order Verification Officer");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showNewPin, setShowNewPin] = useState(false);
  const [creating, setCreating] = useState(false);

  // Create Member Developer-Email OTP state
  const [createOtpSentTo, setCreateOtpSentTo] = useState<string | null>(null);
  const [createOtpCode, setCreateOtpCode] = useState("");
  const [createOtpSending, setCreateOtpSending] = useState(false);
  const [createOtpCooldown, setCreateOtpCooldown] = useState(0);
  const [createDevOtp, setCreateDevOtp] = useState<string | null>(null);

  // Row states
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPinValue, setResetPinValue] = useState("");
  const [resetOtpSentTo, setResetOtpSentTo] = useState<string | null>(null);
  const [resetOtpCode, setResetOtpCode] = useState("");
  const [resetOtpSending, setResetOtpSending] = useState(false);
  const [resetOtpCooldown, setResetOtpCooldown] = useState(0);
  const [resetDevOtp, setResetDevOtp] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (createOtpCooldown <= 0 && resetOtpCooldown <= 0) return;
    const id = setInterval(() => {
      setCreateOtpCooldown((c) => (c > 0 ? c - 1 : 0));
      setResetOtpCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [createOtpCooldown, resetOtpCooldown]);

  // Log filters
  const [memberFilter, setMemberFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState("ALL");

  const activeCount = useMemo(
    () => members.filter((m) => m.isActive).length,
    [members]
  );

  const statsByMemberId = useMemo(() => {
    const map = new Map<string, TeamMemberStats>();
    for (const s of stats) map.set(s.memberId, s);
    return map;
  }, [stats]);

  const filteredLogs = useMemo(() => {
    return logs.filter((entry) => {
      if (memberFilter !== "ALL" && entry.teamMemberId !== memberFilter) return false;
      if (actionFilter !== "ALL" && entry.action !== actionFilter) return false;
      return true;
    });
  }, [logs, memberFilter, actionFilter]);

  const reloadAll = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/team-pins", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to refresh team data.");
        return;
      }
      setMembers(json.data.members || []);
      setStats(json.data.stats || []);
      setLogs(json.data.logs || []);
      await refreshStatus();
      router.refresh();
    } catch {
      toast.error("Network error while refreshing team data.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleSendCreateOtp = async () => {
    const cleanName = name.trim();
    const cleanPin = pin.trim();
    if (cleanName.length < 2) {
      toast.error("Pehle team member ka naam likhein.");
      return;
    }
    if (!/^\d{4,6}$/.test(cleanPin)) {
      toast.error("Pehle valid 4–6 digit T-PIN enter karein.");
      return;
    }
    if (cleanPin !== confirmPin.trim()) {
      toast.error("T-PIN aur Confirm T-PIN match nahi kar rahe.");
      return;
    }

    setCreateOtpSending(true);
    try {
      const res = await fetch("/api/admin/team-pins/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "create",
          targetName: cleanName,
          targetRole: roleTitle.trim() || "Super Admin Team",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        const retry = json?.error?.details?.retryAfterSeconds;
        if (typeof retry === "number" && retry > 0) setCreateOtpCooldown(retry);
        toast.error(json?.error?.message || "Developer email par OTP send nahi ho saka.");
        return;
      }
      setCreateOtpSentTo(json.data.sentTo || "developer email");
      setCreateOtpCooldown(json.data.cooldownSeconds || 60);
      setCreateDevOtp(json.data.devOtp || null);
      toast.success(json.data.message || "Approval OTP developer email par send ho gaya!");
    } catch {
      toast.error("Network error while sending approval OTP.");
    } finally {
      setCreateOtpSending(false);
    }
  };

  const handleSendResetOtp = async (member: PublicTeamMember) => {
    if (!/^\d{4,6}$/.test(resetPinValue.trim())) {
      toast.error("Pehle naya 4–6 digit T-PIN enter karein.");
      return;
    }

    setResetOtpSending(true);
    try {
      const res = await fetch("/api/admin/team-pins/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "reset",
          targetMemberId: member.id,
          targetName: member.name,
          targetRole: member.roleTitle,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        const retry = json?.error?.details?.retryAfterSeconds;
        if (typeof retry === "number" && retry > 0) setResetOtpCooldown(retry);
        toast.error(json?.error?.message || "Reset approval OTP send nahi ho saka.");
        return;
      }
      setResetOtpSentTo(json.data.sentTo || "developer email");
      setResetOtpCooldown(json.data.cooldownSeconds || 60);
      setResetDevOtp(json.data.devOtp || null);
      toast.success(json.data.message || "Reset OTP developer email par send ho gaya!");
    } catch {
      toast.error("Network error while sending reset OTP.");
    } finally {
      setResetOtpSending(false);
    }
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPin = pin.trim();
    const cleanOtp = createOtpCode.trim();
    if (cleanName.length < 2) {
      toast.error("Member ka naam kam az kam 2 letters ka hona chahiye.");
      return;
    }
    if (!/^\d{4,6}$/.test(cleanPin)) {
      toast.error("T-PIN 4 se 6 numeric digits ka hona chahiye (e.g. 4829).");
      return;
    }
    if (cleanPin !== confirmPin.trim()) {
      toast.error("T-PIN aur Confirm T-PIN match nahi kar rahe.");
      return;
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error("Pehle developer email par OTP mangwayein aur 6-digit code enter karein.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/team-pins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          roleTitle: roleTitle.trim() || "Super Admin Team",
          phone: phone.trim() || undefined,
          pin: cleanPin,
          otpCode: cleanOtp,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Could not create team member.");
        return;
      }
      toast.success(json.data?.message || `${cleanName} added with personal T-PIN.`);
      setName("");
      setPhone("");
      setPin("");
      setConfirmPin("");
      setCreateOtpSentTo(null);
      setCreateOtpCode("");
      setCreateOtpCooldown(0);
      setCreateDevOtp(null);
      await reloadAll();
    } catch {
      toast.error("Network error while creating team member.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (member: PublicTeamMember) => {
    setBusyId(member.id);
    try {
      const res = await fetch(`/api/admin/team-pins/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !member.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to update status.");
        return;
      }
      toast.success(
        `${member.name} ${!member.isActive ? "activated" : "disabled"}.`
      );
      await reloadAll();
    } catch {
      toast.error("Network error while updating member.");
    } finally {
      setBusyId(null);
    }
  };

  const handleResetPin = async (member: PublicTeamMember) => {
    const cleanPin = resetPinValue.trim();
    const cleanOtp = resetOtpCode.trim();
    if (!/^\d{4,6}$/.test(cleanPin)) {
      toast.error("New T-PIN must be 4 to 6 numeric digits.");
      return;
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error("Pehle developer email se 6-digit reset OTP verify karein.");
      return;
    }

    setBusyId(member.id);
    try {
      const res = await fetch(`/api/admin/team-pins/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPin: cleanPin, otpCode: cleanOtp }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to reset T-PIN.");
        return;
      }
      toast.success(json.data?.message || `New T-PIN saved for ${member.name}.`);
      setResetTargetId(null);
      setResetPinValue("");
      setResetOtpSentTo(null);
      setResetOtpCode("");
      setResetOtpCooldown(0);
      setResetDevOtp(null);
      await reloadAll();
    } catch {
      toast.error("Network error while resetting T-PIN.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteMember = async (member: PublicTeamMember) => {
    setBusyId(member.id);
    try {
      const res = await fetch(`/api/admin/team-pins/${member.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to remove team member.");
        return;
      }
      toast.info(`${member.name} removed. Purana audit record safe rahega.`);
      setConfirmDeleteId(null);
      await reloadAll();
    } catch {
      toast.error("Network error while deleting member.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <div
        className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          activeCount > 0
            ? "border-emerald-300/80 dark:border-emerald-500/35 bg-emerald-50/60 dark:bg-emerald-950/20"
            : "border-amber-300/80 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/25"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              activeCount > 0
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                : "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300"
            }`}
          >
            {activeCount > 0 ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
              {activeCount > 0
                ? `T-PIN Protection Active (${activeCount} Active Team Member${activeCount > 1 ? "s" : ""})`
                : "T-PIN Required — Order Actions Are Locked Until You Add a T-PIN"}
            </h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5 leading-relaxed">
              {activeCount > 0
                ? "Har sensitive action (Confirm Order, Paid & Confirm, Convert to COD, Payment Update, COD Received/Return, Cancel) ke liye personal 4–6 digit T-PIN mandatory hai. Har PIN encrypted (bcrypt hash) save hota hai."
                : "Security ke liye bina active T-PIN koi bhi order confirm, paid, COD convert, payment update ya cancel nahi ho sakta (chahe sirf 1 Super Admin ho). Neeche form se pehla T-PIN add karein."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void reloadAll()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/5 text-xs font-semibold hover:bg-neutral-50 dark:hover:bg-white/10 transition shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Add Member + Member Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Add Team Member Form (4 cols) */}
        <form
          onSubmit={handleCreateMember}
          className="lg:col-span-4 rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold-dark dark:text-gold">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                Add Team Member
              </h3>
              <p className="text-[11px] text-neutral-400">Har member ka unique T-PIN</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="block font-semibold text-neutral-700 dark:text-neutral-300">
                Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ali Raza"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-neutral-700 dark:text-neutral-300">
                Role Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Call Verification / Accounts"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-neutral-700 dark:text-neutral-300">
                Phone (optional)
              </label>
              <input
                type="text"
                placeholder="0300-1234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300">
                  T-PIN (4–6 digits) *
                </label>
                <div className="relative">
                  <input
                    type={showNewPin ? "text" : "password"}
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={6}
                    required
                    placeholder="••••"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="w-full px-3 py-2.5 pr-8 rounded-xl font-mono tracking-[0.25em] bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-gold/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPin((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
                    aria-label="Toggle T-PIN visibility"
                  >
                    {showNewPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300">
                  Confirm T-PIN *
                </label>
                <input
                  type={showNewPin ? "text" : "password"}
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={6}
                  required
                  placeholder="••••"
                  value={confirmPin}
                  onChange={(e) =>
                    setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="w-full px-3 py-2.5 rounded-xl font-mono tracking-[0.25em] bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-gold/40"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Developer Email OTP Approval */}
          <div className="rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 p-3 space-y-2.5 text-xs">
            <div className="flex items-start gap-2">
              <MailCheck className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-900 dark:text-amber-200 text-[11px]">
                  Developer Email OTP Verification Required
                </p>
                <p className="text-[10.5px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                  {createOtpSentTo
                    ? `6-digit approval OTP ${createOtpSentTo} par send ho gaya hai.`
                    : "T-PIN banane ke liye pehle developer email par 6-digit OTP send karein."}
                </p>
                {createDevOtp && (
                  <p className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300 mt-1">
                    Dev Preview OTP: {createDevOtp}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleSendCreateOtp()}
              disabled={createOtpSending || createOtpCooldown > 0}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-amber-400/70 bg-white dark:bg-neutral-900 hover:bg-amber-100/60 dark:hover:bg-amber-900/30 text-amber-900 dark:text-amber-200 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
            >
              {createOtpSending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <MailCheck className="w-3.5 h-3.5" />
              )}
              <span>
                {createOtpCooldown > 0
                  ? `Resend OTP in ${createOtpCooldown}s`
                  : createOtpSentTo
                  ? "Resend Approval OTP"
                  : "Send OTP to Developer Email"}
              </span>
            </button>

            {createOtpSentTo && (
              <div className="space-y-1">
                <label className="block text-[10.5px] font-semibold text-amber-900 dark:text-amber-200">
                  Enter 6-Digit Email OTP *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="123456"
                  value={createOtpCode}
                  onChange={(e) =>
                    setCreateOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="w-full px-3 py-2 rounded-lg text-center font-mono text-sm font-bold tracking-[0.35em] bg-white dark:bg-neutral-900 border border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={creating || !/^\d{6}$/.test(createOtpCode)}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gold hover:bg-gold-dark text-black text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {creating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            <span>Verify OTP &amp; Create T-PIN</span>
          </button>
        </form>

        {/* Team Members & Performance Counters (8 cols) */}
        <div className="lg:col-span-8 rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                  Super Admin Team ({members.length})
                </h3>
                <p className="text-[11px] text-neutral-400">
                  Har member ka record, performance stats, T-PIN reset aur status control
                </p>
              </div>
            </div>
          </div>

          {members.length === 0 ? (
            <div className="py-10 text-center rounded-xl border border-dashed border-neutral-300 dark:border-white/15">
              <KeyRound className="w-6 h-6 mx-auto text-neutral-400 mb-2" />
              <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Abhi koi team member add nahi hua
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                Left side form se apna pehla member aur uska unique 4–6 digit T-PIN banayein.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {members.map((m) => {
                const st = statsByMemberId.get(m.id);
                const busy = busyId === m.id;
                const isResetting = resetTargetId === m.id;
                const isDeleting = confirmDeleteId === m.id;

                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-4 space-y-3 transition ${
                      m.isActive
                        ? "border-neutral-200 dark:border-white/10 bg-neutral-50/40 dark:bg-white/[0.02]"
                        : "border-neutral-200/70 dark:border-white/5 bg-neutral-100/60 dark:bg-white/[0.01] opacity-75"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-neutral-900 dark:text-white">
                            {m.name}
                          </span>
                          <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-md bg-neutral-200/70 dark:bg-white/10 text-neutral-700 dark:text-neutral-300">
                            {m.roleTitle}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              m.isActive
                                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                                : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25"
                            }`}
                          >
                            {m.isActive ? "Active" : "Disabled"}
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-400">
                          {m.phone ? `${m.phone} · ` : ""}
                          Added {formatDate(m.createdAt)} · T-PIN encrypted
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setResetTargetId(isResetting ? null : m.id);
                            setResetPinValue("");
                            setResetOtpSentTo(null);
                            setResetOtpCode("");
                            setResetDevOtp(null);
                            setConfirmDeleteId(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gold/35 bg-gold/10 text-gold-dark dark:text-gold text-[11px] font-semibold hover:bg-gold/20 cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset T-PIN</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleActive(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-white/15 bg-white dark:bg-white/5 text-[11px] font-semibold hover:bg-neutral-100 dark:hover:bg-white/10 cursor-pointer disabled:opacity-50"
                        >
                          <Power className="w-3 h-3" />
                          <span>{m.isActive ? "Disable" : "Activate"}</span>
                        </button>
                        {isDeleting ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteMember(m)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              {busy ? "Removing..." : "Confirm Remove"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 rounded-lg border border-neutral-300 dark:border-white/15 text-[11px] cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setConfirmDeleteId(m.id);
                              setResetTargetId(null);
                            }}
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-500/25 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer disabled:opacity-50"
                            title="Remove member (history preserved)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Reset T-PIN Input + Developer Email OTP */}
                    {isResetting && (
                      <div className="space-y-2.5 pt-2.5 border-t border-neutral-200/70 dark:border-white/10">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="New 4–6 digit T-PIN"
                            value={resetPinValue}
                            onChange={(e) =>
                              setResetPinValue(e.target.value.replace(/\D/g, "").slice(0, 6))
                            }
                            className="h-9 px-3 rounded-lg font-mono tracking-[0.25em] text-xs bg-white dark:bg-neutral-900 border border-gold/40 focus:outline-none focus:ring-2 focus:ring-gold/40 w-44"
                          />
                          <button
                            type="button"
                            disabled={
                              resetOtpSending ||
                              resetOtpCooldown > 0 ||
                              !/^\d{4,6}$/.test(resetPinValue)
                            }
                            onClick={() => void handleSendResetOtp(m)}
                            className="h-9 px-3 rounded-lg border border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                          >
                            {resetOtpSending ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <MailCheck className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {resetOtpCooldown > 0
                                ? `Resend (${resetOtpCooldown}s)`
                                : resetOtpSentTo
                                ? "Resend OTP"
                                : "Send OTP"}
                            </span>
                          </button>
                          {resetOtpSentTo && (
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              placeholder="6-digit OTP"
                              value={resetOtpCode}
                              onChange={(e) =>
                                setResetOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                              }
                              className="h-9 px-3 rounded-lg font-mono font-bold tracking-[0.25em] text-xs bg-white dark:bg-neutral-900 border border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/40 w-36"
                            />
                          )}
                          <button
                            type="button"
                            disabled={
                              busy ||
                              !/^\d{4,6}$/.test(resetPinValue) ||
                              !/^\d{6}$/.test(resetOtpCode)
                            }
                            onClick={() => void handleResetPin(m)}
                            className="h-9 px-3.5 rounded-lg bg-gold hover:bg-gold-dark text-black text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {busy ? "Saving..." : "Verify & Save PIN"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetTargetId(null);
                              setResetOtpSentTo(null);
                              setResetOtpCode("");
                              setResetDevOtp(null);
                            }}
                            className="h-9 px-3 rounded-lg border border-neutral-200 dark:border-white/15 text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                        {resetOtpSentTo && (
                          <p className="text-[10.5px] text-amber-800 dark:text-amber-300">
                            Reset OTP {resetOtpSentTo} par send ho gaya hai.
                            {resetDevOtp ? ` (Dev Preview OTP: ${resetDevOtp})` : ""}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Per-Member Performance Counters */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-center pt-1">
                      {[
                        { label: "Paid & Confirm", val: st?.paidConfirmedCount ?? 0 },
                        { label: "COD Confirm", val: st?.confirmedCodCount ?? 0 },
                        { label: "To COD", val: st?.convertedToCodCount ?? 0 },
                        { label: "COD Received", val: st?.codReceivedCount ?? 0 },
                        { label: "Payments", val: st?.paymentActionsCount ?? 0 },
                        { label: "Cancelled", val: st?.cancelledCount ?? 0 },
                        {
                          label: "Verified Val",
                          val: formatPKR(st?.totalValueVerified ?? 0),
                          highlight: true,
                        },
                      ].map((metric) => (
                        <div
                          key={metric.label}
                          className={`rounded-lg px-2 py-1.5 border ${
                            metric.highlight
                              ? "bg-emerald-500/8 border-emerald-500/25"
                              : "bg-white dark:bg-neutral-900/70 border-neutral-200/70 dark:border-white/8"
                          }`}
                        >
                          <p className="text-[11px] font-bold text-neutral-900 dark:text-white tabular-nums truncate">
                            {metric.val}
                          </p>
                          <p className="text-[9.5px] text-neutral-400 truncate">
                            {metric.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full Filterable Team Action Log */}
      <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-neutral-200/80 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold-dark dark:text-gold">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                Team Action Audit Log ({filteredLogs.length})
              </h3>
              <p className="text-[11px] text-neutral-400">
                Immutable history — kis member ne kab aur kis order par kaunsa action liya
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs">
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="h-9 px-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700"
            >
              <option value="ALL">All Members</option>
              {stats.map((s) => (
                <option key={s.memberId} value={s.memberId}>
                  {s.memberName} ({s.totalActions})
                </option>
              ))}
            </select>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="h-9 px-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700"
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center text-xs text-neutral-400">
            Selected filters ke mutabiq koi action record nahi mila.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-neutral-50 dark:bg-white/[0.03] border-b border-neutral-200/70 dark:border-white/[0.06] text-[10.5px] uppercase tracking-wider text-neutral-500 font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Team Member</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Order</th>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">Details</th>
                  <th className="py-2.5 px-4 text-right">Time &amp; IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-white/[0.05]">
                {filteredLogs.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]"
                  >
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <p className="font-bold text-neutral-900 dark:text-white">
                        {entry.teamMemberName}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {entry.teamMemberRole && (
                          <span className="text-[10px] text-neutral-400">
                            {entry.teamMemberRole}
                          </span>
                        )}
                        {entry.verifiedViaPin && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                            <ShieldCheck className="w-2.5 h-2.5" />
                            PIN
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-gold/12 text-gold-dark dark:text-gold text-[10.5px] font-semibold">
                        {formatActionLabel(entry.action)}
                      </span>
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap">
                      <Link
                        href={`/admin/orders/${entry.orderId}`}
                        className="font-mono font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        <span>{entry.orderNumber || entry.orderId.slice(0, 8)}</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </Link>
                    </td>
                    <td className="py-3 px-4 align-top whitespace-nowrap tabular-nums font-semibold text-neutral-800 dark:text-neutral-200">
                      {entry.amount !== null ? formatPKR(entry.amount) : "—"}
                    </td>
                    <td className="py-3 px-4 align-top text-[11px] text-neutral-500 dark:text-neutral-400 max-w-xs truncate" title={entry.note || ""}>
                      {entry.note || "—"}
                    </td>
                    <td className="py-3 px-4 align-top text-right whitespace-nowrap text-[11px] text-neutral-400 tabular-nums">
                      <p>{formatDate(entry.createdAt)}</p>
                      {entry.ipAddress && (
                        <p className="font-mono text-[10px] opacity-75">{entry.ipAddress}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
