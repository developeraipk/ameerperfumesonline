"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Settings,
  Truck,
  CreditCard,
  Loader2,
  Megaphone,
  ArrowUpRight,
  ArrowRight,
  Smartphone,
  Building2,
  Phone,
  Mail,
  Clock,
  MapPin,
  Save,
  AlertCircle,
  Check,
  MailCheck,
  ShieldCheck,
  X,
} from "lucide-react";

interface SettingItem {
  id: string;
  key: string;
  value: string;
  description: string | null;
}

interface ShippingZoneItem {
  id: string;
  name: string;
  regions: string;
  rate: number | string | { toString(): string };
  freeShippingThreshold: number | string | { toString(): string } | null;
  estimatedDays: string;
  isActive: boolean;
}

interface SettingsManagerProps {
  initialSettings: SettingItem[];
  initialZones?: ShippingZoneItem[];
}

interface PendingBankSave {
  sectionId: string;
  label: string;
  changes: { key: string; oldValue: string; value: string }[];
}

const KEY_LABELS: Record<string, string> = {
  bank_name: "Bank Name",
  bank_account_title: "Bank Account Title",
  bank_account_number: "Bank Account Number",
  bank_iban: "Bank IBAN",
  jazzcash_account_number: "JazzCash Number",
  jazzcash_account_title: "JazzCash Account Title",
  easypaisa_account_number: "Easypaisa Number",
  easypaisa_account_title: "Easypaisa Account Title",
};

function isPaymentKey(key: string): boolean {
  const k = key.toLowerCase();
  return (
    k.startsWith("bank_") ||
    k.startsWith("jazzcash_") ||
    k.startsWith("easypaisa_")
  );
}

export function SettingsManager({ initialSettings }: SettingsManagerProps) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);

  // Explicit key lookup so cleared values are preserved instead of falling back
  const getSettingVal = (key: string, fallback = "") => {
    const found = settings.find((s) => s.key === key);
    return found !== undefined ? found.value : fallback;
  };

  // Bank Transfer Accounts
  const [bankName, setBankName] = useState(
    getSettingVal("bank_name", "Meezan Bank")
  );
  const [bankTitle, setBankTitle] = useState(
    getSettingVal("bank_account_title", "Ameer Perfumes (Pvt) Ltd")
  );
  const [bankNumber, setBankNumber] = useState(
    getSettingVal("bank_account_number", "0102-0105829101")
  );
  const [bankIban, setBankIban] = useState(
    getSettingVal("bank_iban", "PK36 MEZN 0001 0201 0582 9101")
  );

  // Mobile Wallets (JazzCash & Easypaisa)
  const [jazzcashNumber, setJazzcashNumber] = useState(
    getSettingVal("jazzcash_account_number", "03328847147")
  );
  const [jazzcashTitle, setJazzcashTitle] = useState(
    getSettingVal("jazzcash_account_title", "Muhammad hassan")
  );
  const [easypaisaNumber, setEasypaisaNumber] = useState(
    getSettingVal("easypaisa_account_number", "03299969277")
  );
  const [easypaisaTitle, setEasypaisaTitle] = useState(
    getSettingVal("easypaisa_account_title", "Taimur Khan")
  );

  // Store Contact & Operating Information
  const [contactPhone, setContactPhone] = useState(
    getSettingVal("contact_phone", "+92 310 0988522")
  );
  const [contactEmail, setContactEmail] = useState(
    getSettingVal("contact_email", "official@ameerperfumespk.com")
  );
  const [contactAddress, setContactAddress] = useState(
    getSettingVal(
      "contact_address",
      "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan"
    )
  );
  const [supportHours, setSupportHours] = useState(
    getSettingVal(
      "support_hours",
      "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)"
    )
  );
  const [announcementText, setAnnouncementText] = useState(
    getSettingVal(
      "announcement_bar_text",
      "Complimentary Royal Delivery Across Pakistan on Orders Exceeding Rs. 10,000"
    )
  );

  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [savedSection, setSavedSection] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  // Developer Email OTP Approval Modal State (for Bank / JazzCash / Easypaisa updates)
  const [pendingBankSave, setPendingBankSave] = useState<PendingBankSave | null>(null);
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const upsertLocalSettings = (updates: { key: string; value: string }[]) => {
    setSettings((prev) => {
      const next = [...prev];
      for (const u of updates) {
        const idx = next.findIndex((s) => s.key === u.key);
        if (idx >= 0) {
          next[idx] = { ...next[idx], value: u.value };
        } else {
          next.push({ id: u.key, key: u.key, value: u.value, description: null });
        }
      }
      return next;
    });
  };

  const getChangedFields = (
    fields: { key: string; value: string; fallback: string }[]
  ) => {
    return fields
      .map((f) => {
        const existing = settings.find((s) => s.key === f.key);
        const currentStored = existing !== undefined ? existing.value : f.fallback;
        return {
          key: f.key,
          oldValue: currentStored,
          value: f.value,
          changed: existing === undefined || currentStored !== f.value,
        };
      })
      .filter((f) => f.changed)
      .map(({ key, oldValue, value }) => ({ key, oldValue, value }));
  };

  const markSaved = (sectionId: string) => {
    setSavedSection(sectionId);
    setTimeout(() => {
      setSavedSection((cur) => (cur === sectionId ? null : cur));
    }, 2200);
  };

  const bankChanges = getChangedFields([
    { key: "bank_name", value: bankName, fallback: "Meezan Bank" },
    {
      key: "bank_account_title",
      value: bankTitle,
      fallback: "Ameer Perfumes (Pvt) Ltd",
    },
    {
      key: "bank_account_number",
      value: bankNumber,
      fallback: "0102-0105829101",
    },
    {
      key: "bank_iban",
      value: bankIban,
      fallback: "PK36 MEZN 0001 0201 0582 9101",
    },
  ]);

  const jazzcashChanges = getChangedFields([
    {
      key: "jazzcash_account_number",
      value: jazzcashNumber,
      fallback: "03328847147",
    },
    {
      key: "jazzcash_account_title",
      value: jazzcashTitle,
      fallback: "Muhammad hassan",
    },
  ]);

  const easypaisaChanges = getChangedFields([
    {
      key: "easypaisa_account_number",
      value: easypaisaNumber,
      fallback: "03299969277",
    },
    {
      key: "easypaisa_account_title",
      value: easypaisaTitle,
      fallback: "Taimur Khan",
    },
  ]);

  const infoChanges = getChangedFields([
    { key: "contact_phone", value: contactPhone, fallback: "+92 310 0988522" },
    {
      key: "contact_email",
      value: contactEmail,
      fallback: "official@ameerperfumespk.com",
    },
    {
      key: "contact_address",
      value: contactAddress,
      fallback: "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan",
    },
    {
      key: "support_hours",
      value: supportHours,
      fallback: "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)",
    },
    {
      key: "announcement_bar_text",
      value: announcementText,
      fallback:
        "Complimentary Royal Delivery Across Pakistan on Orders Exceeding Rs. 10,000",
    },
  ]);

  const executeSave = async (
    sectionId: string,
    updates: { key: string; value: string }[],
    label: string,
    otp?: string
  ): Promise<boolean> => {
    setLastError(null);
    try {
      setSavingSection(sectionId);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updates,
          ...(otp ? { otpCode: otp } : {}),
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(
          data?.error?.message || `Failed to save ${label} (HTTP ${res.status})`
        );
      }

      upsertLocalSettings(updates);
      markSaved(sectionId);
      toast.success(`${label} saved & updated live.`);
      router.refresh();
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Failed to save ${label}`;
      if (pendingBankSave) {
        setOtpError(msg);
      } else {
        setLastError(msg);
      }
      toast.error(msg);
      return false;
    } finally {
      setSavingSection(null);
    }
  };

  const requestBankOtpSave = (
    sectionId: string,
    changes: { key: string; oldValue: string; value: string }[],
    label: string
  ) => {
    if (changes.length === 0) {
      toast.info(`No changes to save in ${label}.`);
      return;
    }
    setLastError(null);
    setOtpError(null);
    setOtpCode("");
    setOtpSentTo(null);
    setDevOtpPreview(null);
    setPendingBankSave({ sectionId, label, changes });
  };

  const closeBankOtpModal = () => {
    if (savingSection) return;
    setPendingBankSave(null);
    setOtpError(null);
    setOtpCode("");
  };

  const handleSaveInfo = async () => {
    if (infoChanges.length === 0) {
      toast.info("No changes to save in Boutique Information.");
      return;
    }
    await executeSave(
      "INFO",
      infoChanges.map(({ key, value }) => ({ key, value })),
      "Boutique information"
    );
  };

  const handleSendBankOtp = async () => {
    if (!pendingBankSave) return;
    setOtpError(null);
    setOtpSending(true);
    try {
      const paymentChanges = pendingBankSave.changes.filter((u) =>
        isPaymentKey(u.key)
      );
      const res = await fetch("/api/admin/settings/bank-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          changes: paymentChanges.map(({ key, value }) => ({ key, value })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        const retry = json?.error?.details?.retryAfterSeconds;
        if (typeof retry === "number" && retry > 0) setOtpCooldown(retry);
        const msg =
          json?.error?.message ||
          `Developer email par OTP send nahi ho saka (HTTP ${res.status}).`;
        setOtpError(msg);
        toast.error(msg);
        return;
      }
      setOtpSentTo(json.data.sentTo || "developer email");
      setOtpCooldown(json.data.cooldownSeconds || 60);
      setDevOtpPreview(json.data.devOtp || null);
      toast.success(json.data.message || "Bank OTP developer email par send ho gaya!");
    } catch {
      setOtpError("Network error while sending approval OTP.");
      toast.error("Network error while sending approval OTP.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleConfirmBankOtpSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBankSave) return;
    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpError("Developer email se mila hua 6-digit OTP enter karein.");
      return;
    }
    setOtpError(null);
    const ok = await executeSave(
      pendingBankSave.sectionId,
      pendingBankSave.changes.map(({ key, value }) => ({ key, value })),
      pendingBankSave.label,
      cleanOtp
    );
    if (ok) {
      setPendingBankSave(null);
      setOtpCode("");
      setOtpSentTo(null);
      setDevOtpPreview(null);
    }
  };

  const isBusy = savingSection !== null;

  return (
    <div className="space-y-6">
      {/* Compact Security Policy Notice */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-white/[0.02] px-4 py-3 text-xs text-neutral-600 dark:text-neutral-400">
        <span className="inline-flex items-center gap-1.5">
          <MailCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            Bank / Wallet changes require <strong className="text-neutral-900 dark:text-white">Developer Email OTP</strong>
          </span>
        </span>
        <span className="hidden sm:inline text-neutral-300 dark:text-neutral-700">|</span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-gold-dark dark:text-gold shrink-0" />
          <span>
            Delivery Pricing changes require <strong className="text-neutral-900 dark:text-white">Team T-PIN</strong>
          </span>
        </span>
      </div>

      {/* Inline Error Alert */}
      {lastError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-300 dark:border-red-800/70 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{lastError}</span>
        </div>
      )}

      {/* 1. Dedicated Delivery Pricing Callout Banner */}
      <div className="rounded-2xl border border-gold/30 bg-gradient-to-r from-amber-50/70 via-white to-amber-50/30 dark:from-neutral-900 dark:via-neutral-900 dark:to-amber-950/20 p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gold/15 text-gold-dark dark:text-gold flex items-center justify-center shrink-0 border border-gold/25">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Delivery Pricing &amp; Shipping Zones
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-gold/15 text-gold-dark dark:text-gold border border-gold/25">
                T-PIN Protected
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Free delivery campaign switch, schedule dates, free shipping threshold, and Pakistani city shipping rates are managed on the Delivery Pricing page.
            </p>
          </div>
        </div>
        <Link
          href="/admin/delivery"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-all shadow-xs shrink-0 cursor-pointer"
        >
          <span>Open Delivery Pricing</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 2. Advance Payment Accounts (Clean 1-Save-Per-Account Layout) */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800 flex-wrap">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-4 h-4 text-neutral-500" />
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Advance Payment Accounts (Bank, JazzCash &amp; Easypaisa)
              </h2>
              <p className="text-xs text-neutral-500">
                Edit fields below and click that account&apos;s Save button once. Only changed fields are sent for OTP approval.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/30">
            <MailCheck className="w-3 h-3" />
            <span>Developer OTP</span>
          </span>
        </div>

        {/* Bank Transfer (IBFT) — Spacious 2x2 Grid, Single Save Button */}
        <div className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
              <Building2 className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
              <span>Bank Deposit / Online Transfer (IBFT)</span>
              {bankChanges.length > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  {bankChanges.length} unsaved
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={isBusy || bankChanges.length === 0}
              onClick={() =>
                requestBankOtpSave("BANK", bankChanges, "Bank account details")
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-gold dark:text-black hover:opacity-90 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {savingSection === "BANK" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedSection === "BANK" ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <MailCheck className="w-3.5 h-3.5" />
              )}
              <span>
                {savedSection === "BANK" ? "Saved" : "Save Bank Details"}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Bank Name
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. Meezan Bank"
                className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Account Title
              </label>
              <input
                type="text"
                value={bankTitle}
                onChange={(e) => setBankTitle(e.target.value)}
                placeholder="e.g. Ameer Perfumes (Pvt) Ltd"
                className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Account Number
              </label>
              <input
                type="text"
                value={bankNumber}
                onChange={(e) => setBankNumber(e.target.value)}
                placeholder="e.g. 0102-0105829101"
                className="w-full h-10 px-3 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                IBAN
              </label>
              <input
                type="text"
                value={bankIban}
                onChange={(e) => setBankIban(e.target.value)}
                placeholder="e.g. PK36 MEZN 0001 0201 0582 9101"
                className="w-full h-10 px-3 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>
          </div>
        </div>

        {/* JazzCash & Easypaisa Side-by-Side on Large Screens */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* JazzCash Mobile Wallet */}
          <div className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
                <Smartphone className="w-4 h-4 text-red-600 dark:text-red-400" />
                <span>JazzCash</span>
                {jazzcashChanges.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    {jazzcashChanges.length} unsaved
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={isBusy || jazzcashChanges.length === 0}
                onClick={() =>
                  requestBankOtpSave(
                    "JAZZCASH",
                    jazzcashChanges,
                    "JazzCash details"
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-gold dark:text-black hover:opacity-90 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {savingSection === "JAZZCASH" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : savedSection === "JAZZCASH" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <MailCheck className="w-3.5 h-3.5" />
                )}
                <span>
                  {savedSection === "JAZZCASH" ? "Saved" : "Save JazzCash"}
                </span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="text"
                  value={jazzcashNumber}
                  onChange={(e) => setJazzcashNumber(e.target.value)}
                  className="w-full h-10 px-3 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Account Name / Title
                </label>
                <input
                  type="text"
                  value={jazzcashTitle}
                  onChange={(e) => setJazzcashTitle(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
                />
              </div>
            </div>
          </div>

          {/* Easypaisa Mobile Wallet */}
          <div className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
                <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Easypaisa</span>
                {easypaisaChanges.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    {easypaisaChanges.length} unsaved
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={isBusy || easypaisaChanges.length === 0}
                onClick={() =>
                  requestBankOtpSave(
                    "EASYPAISA",
                    easypaisaChanges,
                    "Easypaisa details"
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-gold dark:text-black hover:opacity-90 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {savingSection === "EASYPAISA" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : savedSection === "EASYPAISA" ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <MailCheck className="w-3.5 h-3.5" />
                )}
                <span>
                  {savedSection === "EASYPAISA" ? "Saved" : "Save Easypaisa"}
                </span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="text"
                  value={easypaisaNumber}
                  onChange={(e) => setEasypaisaNumber(e.target.value)}
                  className="w-full h-10 px-3 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Account Name / Title
                </label>
                <input
                  type="text"
                  value={easypaisaTitle}
                  onChange={(e) => setEasypaisaTitle(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Boutique Information & Announcements (Single Save Button, No OTP Needed) */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800 flex-wrap">
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-neutral-500" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Boutique Information &amp; Announcements
                </h2>
                {infoChanges.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    {infoChanges.length} unsaved
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-500">
                Official store contact numbers, address, support hours, and announcement banner text.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy || infoChanges.length === 0}
            onClick={() => void handleSaveInfo()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {savingSection === "INFO" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedSection === "INFO" ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{savedSection === "INFO" ? "Saved" : "Save Info"}</span>
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-neutral-500" />
                <span>Store WhatsApp / Phone</span>
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-neutral-500" />
                <span>Official Contact Email</span>
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-neutral-500" />
                <span>Boutique Operating Hours</span>
              </label>
              <input
                type="text"
                value={supportHours}
                onChange={(e) => setSupportHours(e.target.value)}
                placeholder="e.g. Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)"
                className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-neutral-500" />
              <span>Boutique Address</span>
            </label>
            <input
              type="text"
              value={contactAddress}
              onChange={(e) => setContactAddress(e.target.value)}
              className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                Storefront Announcement Bar Text
              </label>
              <Link
                href="/admin/announcements"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-dark dark:text-gold hover:underline"
              >
                <Megaphone className="w-3 h-3" />
                <span>Open Announcement Bar Studio</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>
        </div>
      </div>

      {/* Developer Email OTP Approval Modal for Bank / JazzCash / Easypaisa */}
      {pendingBankSave && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={closeBankOtpModal}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-amber-400/50 bg-white dark:bg-[#141413] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-white/10 bg-amber-500/10 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/35 flex items-center justify-center shrink-0">
                  <MailCheck className="w-5 h-5 text-amber-700 dark:text-amber-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                    Verify {pendingBankSave.label}
                  </h3>
                  <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5 leading-relaxed">
                    Developer email par 6-digit OTP verification ke bagair payment account details update nahi hongi.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeBankOtpModal}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/10"
                aria-label="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBankOtpSave} className="p-5 space-y-4 text-xs">
              <div className="rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-200 dark:border-white/10 p-3 space-y-2 max-h-44 overflow-y-auto">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
                  Changes to Approve ({pendingBankSave.changes.length})
                </p>
                {pendingBankSave.changes.map((u) => (
                  <div key={u.key} className="space-y-0.5 text-[11px]">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                      {KEY_LABELS[u.key] || u.key}
                    </span>
                    <div className="flex items-center gap-1.5 font-mono text-[10.5px] flex-wrap">
                      <span className="text-neutral-400 line-through">
                        {u.oldValue || "(empty)"}
                      </span>
                      <span className="text-neutral-400">→</span>
                      <span className="font-bold text-amber-700 dark:text-gold">
                        {u.value || "(empty)"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void handleSendBankOtp()}
                disabled={otpSending || otpCooldown > 0 || isBusy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100/70 text-amber-900 dark:text-amber-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {otpSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MailCheck className="w-4 h-4" />
                )}
                <span>
                  {otpCooldown > 0
                    ? `Resend OTP in ${otpCooldown}s`
                    : otpSentTo
                    ? "Resend Approval OTP"
                    : "Send OTP to Developer Email"}
                </span>
              </button>

              {otpSentTo && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                    6-digit approval OTP sent to <strong>{otpSentTo}</strong>.
                  </p>
                  {devOtpPreview && (
                    <p className="text-[10.5px] font-mono font-bold text-amber-600 dark:text-amber-300">
                      Dev Preview OTP: {devOtpPreview}
                    </p>
                  )}
                  <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                    Enter 6-Digit Email OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                      if (otpError) setOtpError(null);
                    }}
                    className="w-full px-4 py-2.5 rounded-xl text-center font-mono text-base font-bold tracking-[0.35em] bg-neutral-50 dark:bg-neutral-900 border border-amber-400/70 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                  />
                </div>
              )}

              {otpError && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-[11px] font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{otpError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeBankOtpModal}
                  disabled={isBusy}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBusy || !/^\d{6}$/.test(otpCode)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gold hover:bg-gold-dark text-black shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  <span>Verify OTP &amp; Save</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
