"use client";

import { useState } from "react";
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

export function SettingsManager({ initialSettings }: SettingsManagerProps) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);

  // Use explicit key lookup so cleared values are preserved instead of falling back
  const getSettingVal = (key: string, fallback = "") => {
    const found = settings.find((s) => s.key === key);
    return found !== undefined ? found.value : fallback;
  };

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

  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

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

  const markSaved = (id: string) => {
    setSavedKey(id);
    setTimeout(() => {
      setSavedKey((cur) => (cur === id ? null : cur));
    }, 2000);
  };

  const handleSaveSetting = async (key: string, value: string, label?: string) => {
    setLastError(null);
    try {
      setSavingKey(key);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        const msg =
          data?.error?.message ||
          `Failed to save ${label || key} (HTTP ${res.status})`;
        throw new Error(msg);
      }

      upsertLocalSettings([{ key, value }]);
      markSaved(key);
      toast.success(`${label || "Setting"} saved & updated live.`);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save setting";
      setLastError(msg);
      toast.error(msg);
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveBatch = async (
    batchId: string,
    updates: { key: string; value: string }[],
    label: string
  ) => {
    setLastError(null);
    try {
      setSavingKey(batchId);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        const msg =
          data?.error?.message || `Failed to save ${label} (HTTP ${res.status})`;
        throw new Error(msg);
      }

      upsertLocalSettings(updates);
      markSaved(batchId);
      toast.success(`${label} saved & updated live.`);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : `Failed to save ${label}`;
      setLastError(msg);
      toast.error(msg);
    } finally {
      setSavingKey(null);
    }
  };

  const bankUpdates = [
    { key: "bank_name", value: bankName },
    { key: "bank_account_title", value: bankTitle },
    { key: "bank_account_number", value: bankNumber },
    { key: "bank_iban", value: bankIban },
  ];

  const jazzcashUpdates = [
    { key: "jazzcash_account_number", value: jazzcashNumber },
    { key: "jazzcash_account_title", value: jazzcashTitle },
  ];

  const easypaisaUpdates = [
    { key: "easypaisa_account_number", value: easypaisaNumber },
    { key: "easypaisa_account_title", value: easypaisaTitle },
  ];

  const infoUpdates = [
    { key: "contact_phone", value: contactPhone },
    { key: "contact_email", value: contactEmail },
    { key: "contact_address", value: contactAddress },
    { key: "support_hours", value: supportHours },
    { key: "announcement_bar_text", value: announcementText },
  ];

  const allUpdates = [
    ...bankUpdates,
    ...jazzcashUpdates,
    ...easypaisaUpdates,
    ...infoUpdates,
  ];

  const isBusy = savingKey !== null;

  const renderSaveIcon = (id: string) => {
    if (savingKey === id) return <Loader2 className="w-3.5 h-3.5 animate-spin" />;
    if (savedKey === id) return <Check className="w-3.5 h-3.5 text-emerald-600" />;
    return "Save";
  };

  return (
    <div className="space-y-6">
      {/* Top Save All Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3 shadow-xs">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Changes save directly to database and apply immediately on Checkout, Contact &amp; Footer.
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleSaveBatch("ALL", allUpdates, "All store settings")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-neutral-900 text-white dark:bg-gold dark:text-black hover:opacity-90 transition cursor-pointer disabled:opacity-50"
        >
          {savingKey === "ALL" ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : savedKey === "ALL" ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>{savingKey === "ALL" ? "Saving..." : "Save All Changes"}</span>
        </button>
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
                Dedicated Page
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Nationwide free delivery campaign switch, date range scheduling, free shipping threshold, and Pakistani city shipping rates are managed on the dedicated Delivery Pricing page.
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

      {/* 2. Advance Payment Accounts Management (Bank, JazzCash & Easypaisa) */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2 pb-2 border-b border-neutral-200 dark:border-neutral-800">
          <CreditCard className="w-4 h-4 text-neutral-500" />
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Advance Payment Accounts (Bank, JazzCash &amp; Easypaisa)
            </h2>
            <p className="text-xs text-neutral-500">
              Receiver details displayed to customers at checkout. Customers can click 1-click [Copy] to quickly transfer advance payment.
            </p>
          </div>
        </div>

        {/* Bank Transfer (IBFT) Details */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
              <Building2 className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
              <span>Bank Deposit / Online Transfer (IBFT)</span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleSaveBatch("BANK", bankUpdates, "Bank details")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition cursor-pointer disabled:opacity-50"
            >
              {savingKey === "BANK" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedKey === "BANK" ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Save Bank</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Bank Name
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() => handleSaveSetting("bank_name", bankName, "Bank name")}
                  disabled={isBusy}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("bank_name")}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Account Title
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={bankTitle}
                  onChange={(e) => setBankTitle(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting("bank_account_title", bankTitle, "Bank account title")
                  }
                  disabled={isBusy}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("bank_account_title")}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Account Number
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={bankNumber}
                  onChange={(e) => setBankNumber(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting(
                      "bank_account_number",
                      bankNumber,
                      "Bank account number"
                    )
                  }
                  disabled={isBusy}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("bank_account_number")}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                IBAN
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={bankIban}
                  onChange={(e) => setBankIban(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() => handleSaveSetting("bank_iban", bankIban, "Bank IBAN")}
                  disabled={isBusy}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("bank_iban")}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* JazzCash Mobile Wallet */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
              <Smartphone className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span>JazzCash Mobile Wallet</span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                handleSaveBatch("JAZZCASH", jazzcashUpdates, "JazzCash details")
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition cursor-pointer disabled:opacity-50"
            >
              {savingKey === "JAZZCASH" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedKey === "JAZZCASH" ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Save JazzCash</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                JazzCash Mobile Number
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={jazzcashNumber}
                  onChange={(e) => setJazzcashNumber(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting(
                      "jazzcash_account_number",
                      jazzcashNumber,
                      "JazzCash number"
                    )
                  }
                  disabled={isBusy}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("jazzcash_account_number")}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Receiver Account Name / Title
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={jazzcashTitle}
                  onChange={(e) => setJazzcashTitle(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting(
                      "jazzcash_account_title",
                      jazzcashTitle,
                      "JazzCash account title"
                    )
                  }
                  disabled={isBusy}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("jazzcash_account_title")}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Easypaisa Mobile Wallet */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
              <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Easypaisa Mobile Wallet</span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                handleSaveBatch("EASYPAISA", easypaisaUpdates, "Easypaisa details")
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition cursor-pointer disabled:opacity-50"
            >
              {savingKey === "EASYPAISA" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedKey === "EASYPAISA" ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Save Easypaisa</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Easypaisa Mobile Number
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={easypaisaNumber}
                  onChange={(e) => setEasypaisaNumber(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting(
                      "easypaisa_account_number",
                      easypaisaNumber,
                      "Easypaisa number"
                    )
                  }
                  disabled={isBusy}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("easypaisa_account_number")}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                Receiver Account Name / Title
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={easypaisaTitle}
                  onChange={(e) => setEasypaisaTitle(e.target.value)}
                  className="flex-1 h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting(
                      "easypaisa_account_title",
                      easypaisaTitle,
                      "Easypaisa account title"
                    )
                  }
                  disabled={isBusy}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("easypaisa_account_title")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Boutique Information & Announcements */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-200 dark:border-neutral-800 flex-wrap">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-neutral-500" />
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Boutique Information &amp; Announcements
              </h2>
              <p className="text-xs text-neutral-500">
                Official store contact numbers, address, support hours, and top promotional announcement banner.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              handleSaveBatch("INFO", infoUpdates, "Boutique information")
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {savingKey === "INFO" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedKey === "INFO" ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Save Info</span>
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-neutral-500" />
                <span>Store WhatsApp / Phone</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="flex-1 h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting("contact_phone", contactPhone, "Store phone")
                  }
                  disabled={isBusy}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("contact_phone")}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-neutral-500" />
                <span>Official Contact Email</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="flex-1 h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting("contact_email", contactEmail, "Contact email")
                  }
                  disabled={isBusy}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("contact_email")}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-neutral-500" />
                <span>Boutique Operating Hours</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={supportHours}
                  onChange={(e) => setSupportHours(e.target.value)}
                  placeholder="e.g. Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)"
                  className="flex-1 h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleSaveSetting("support_hours", supportHours, "Operating hours")
                  }
                  disabled={isBusy}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
                >
                  {renderSaveIcon("support_hours")}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-neutral-500" />
              <span>Boutique Address</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={contactAddress}
                onChange={(e) => setContactAddress(e.target.value)}
                className="flex-1 h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
              />
              <button
                type="button"
                onClick={() =>
                  handleSaveSetting("contact_address", contactAddress, "Boutique address")
                }
                disabled={isBusy}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
              >
                {renderSaveIcon("contact_address")}
              </button>
            </div>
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
            <div className="flex gap-2">
              <input
                type="text"
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                className="flex-1 h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
              />
              <button
                type="button"
                onClick={() =>
                  handleSaveSetting(
                    "announcement_bar_text",
                    announcementText,
                    "Announcement text"
                  )
                }
                disabled={isBusy}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer disabled:opacity-50"
              >
                {renderSaveIcon("announcement_bar_text")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
