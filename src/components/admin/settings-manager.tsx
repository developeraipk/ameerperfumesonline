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

export function SettingsManager({
  initialSettings,
}: SettingsManagerProps) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);

  // Settings local state map
  const getSettingVal = (key: string, fallback = "") => {
    return settings.find((s) => s.key === key)?.value || fallback;
  };

  // Store Contact & Operating Information
  const [contactPhone, setContactPhone] = useState(
    getSettingVal("contact_phone", "+92 310 0988522")
  );
  const [contactEmail, setContactEmail] = useState(
    getSettingVal("contact_email", "official@ameerperfumespk.com")
  );
  const [supportHours, setSupportHours] = useState(
    getSettingVal("support_hours", "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)")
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

  const handleSaveSetting = async (key: string, value: string) => {
    try {
      setSavingKey(key);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update setting");
      }

      toast.success("Saved setting.");
      setSettings((prev) =>
        prev.map((s) => (s.key === key ? { ...s, value } : s))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save setting";
      toast.error(msg);
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Dedicated Delivery Pricing Callout Banner */}
      <div className="rounded-2xl border border-gold/30 bg-gradient-to-r from-amber-50/70 via-white to-amber-50/30 dark:from-neutral-900 dark:via-neutral-900 dark:to-amber-950/20 p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gold/15 text-gold-dark dark:text-gold flex items-center justify-center shrink-0 border border-gold/25">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Delivery Pricing & Shipping Zones
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-gold/15 text-gold-dark dark:text-gold border border-gold/25">
                Dedicated Page
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Nationwide free delivery campaign switch, date range scheduling, free shipping threshold, and Pakistani city shipping rates are now managed on the dedicated Delivery Pricing station.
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
              Advance Payment Accounts (Bank, JazzCash & Easypaisa)
            </h2>
            <p className="text-xs text-neutral-500">
              Receiver details displayed to customers at checkout. Customers can click 1-click [Copy] to quickly transfer advance payment.
            </p>
          </div>
        </div>

        {/* Bank Transfer (IBFT) Details */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
            <Building2 className="w-4 h-4 text-neutral-600 dark:text-neutral-400" />
            <span>Bank Deposit / Online Transfer (IBFT)</span>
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
                  onClick={() => handleSaveSetting("bank_name", bankName)}
                  disabled={savingKey === "bank_name"}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "bank_name" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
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
                  onClick={() => handleSaveSetting("bank_account_title", bankTitle)}
                  disabled={savingKey === "bank_account_title"}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "bank_account_title" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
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
                  onClick={() => handleSaveSetting("bank_account_number", bankNumber)}
                  disabled={savingKey === "bank_account_number"}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "bank_account_number" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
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
                  onClick={() => handleSaveSetting("bank_iban", bankIban)}
                  disabled={savingKey === "bank_iban"}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "bank_iban" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* JazzCash Mobile Wallet */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
            <Smartphone className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span>JazzCash Mobile Wallet</span>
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
                  onClick={() => handleSaveSetting("jazzcash_account_number", jazzcashNumber)}
                  disabled={savingKey === "jazzcash_account_number"}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "jazzcash_account_number" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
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
                  onClick={() => handleSaveSetting("jazzcash_account_title", jazzcashTitle)}
                  disabled={savingKey === "jazzcash_account_title"}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "jazzcash_account_title" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Easypaisa Mobile Wallet */}
        <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 dark:bg-neutral-800/20 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100">
            <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Easypaisa Mobile Wallet</span>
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
                  onClick={() => handleSaveSetting("easypaisa_account_number", easypaisaNumber)}
                  disabled={savingKey === "easypaisa_account_number"}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "easypaisa_account_number" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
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
                  onClick={() => handleSaveSetting("easypaisa_account_title", easypaisaTitle)}
                  disabled={savingKey === "easypaisa_account_title"}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "easypaisa_account_title" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Boutique Information & Announcements */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-neutral-200 dark:border-neutral-800">
          <Settings className="w-4 h-4 text-neutral-500" />
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Boutique Information & Announcements
            </h2>
            <p className="text-xs text-neutral-500">
              Official store contact numbers, support hours, and top promotional announcement banner.
            </p>
          </div>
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
                  onClick={() => handleSaveSetting("contact_phone", contactPhone)}
                  disabled={savingKey === "contact_phone"}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "contact_phone" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    "Save"
                  )}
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
                  onClick={() => handleSaveSetting("contact_email", contactEmail)}
                  disabled={savingKey === "contact_email"}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "contact_email" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    "Save"
                  )}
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
                  onClick={() => handleSaveSetting("support_hours", supportHours)}
                  disabled={savingKey === "support_hours"}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
                >
                  {savingKey === "support_hours" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    "Save"
                  )}
                </button>
              </div>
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
                  handleSaveSetting("announcement_bar_text", announcementText)
                }
                disabled={savingKey === "announcement_bar_text"}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition cursor-pointer"
              >
                {savingKey === "announcement_bar_text" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  "Save"
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
