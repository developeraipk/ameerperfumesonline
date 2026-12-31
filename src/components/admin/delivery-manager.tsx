"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTeamPin } from "@/components/admin/team-pin-provider";
import { toast } from "sonner";
import {
  Truck,
  Plus,
  Trash2,
  Check,
  Calendar,
  Sparkles,
  Loader2,
  MapPin,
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

interface DeliveryManagerProps {
  initialSettings: SettingItem[];
  initialZones: ShippingZoneItem[];
}

export function DeliveryManager({
  initialSettings,
  initialZones,
}: DeliveryManagerProps) {
  const router = useRouter();
  const { requestPin } = useTeamPin();
  const [settings] = useState<SettingItem[]>(initialSettings);
  const [zones, setZones] = useState<ShippingZoneItem[]>(initialZones);

  const getSettingVal = (key: string, fallback = "") =>
    settings.find((s) => s.key === key)?.value ?? fallback;

  // 1. Nationwide Free Delivery Campaign State
  const [freeDeliveryEnabled, setFreeDeliveryEnabled] = useState(
    getSettingVal("free_delivery_nationwide_enabled", "false") === "true"
  );
  const [freeDeliveryFrom, setFreeDeliveryFrom] = useState(
    getSettingVal("free_delivery_nationwide_start_date", "")
  );
  const [freeDeliveryTo, setFreeDeliveryTo] = useState(
    getSettingVal("free_delivery_nationwide_end_date", "")
  );
  const [freeDeliveryLabel, setFreeDeliveryLabel] = useState(
    getSettingVal("free_delivery_nationwide_label", "Free Delivery All Over Pakistan")
  );
  const [savingFreeDelivery, setSavingFreeDelivery] = useState(false);

  // 2. Free Delivery Order Threshold
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(
    getSettingVal("free_shipping_threshold", "10000")
  );
  const [savingThreshold, setSavingThreshold] = useState(false);

  // 3. New Zone Form State
  const [isAddingZone, setIsAddingZone] = useState(false);
  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneRegions, setNewZoneRegions] = useState("");
  const [newZoneRate, setNewZoneRate] = useState("");
  const [newZoneThreshold, setNewZoneThreshold] = useState("");
  const [newZoneDays, setNewZoneDays] = useState("2-4 Business Days");
  const [submittingNewZone, setSubmittingNewZone] = useState(false);

  // Zone inline edit state
  const [zoneEdits, setZoneEdits] = useState<
    Record<
      string,
      {
        name: string;
        regions: string;
        rate: number;
        freeShippingThreshold: number | null;
        estimatedDays: string;
        isActive: boolean;
      }
    >
  >({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Save Nationwide Free Delivery Campaign settings as a single atomic T-PIN protected batch
  const handleSaveFreeDeliveryCampaign = async () => {
    const authPin = await requestPin({
      title: "Update Free Delivery Campaign",
      description: freeDeliveryEnabled
        ? "Nationwide free delivery campaign ON/update karne ke liye personal T-PIN enter karein."
        : "Free delivery campaign OFF/update karne ke liye personal T-PIN enter karein.",
      confirmLabel: "Verify & Save Campaign",
    });
    if (!authPin) return;

    try {
      setSavingFreeDelivery(true);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updates: [
            {
              key: "free_delivery_nationwide_enabled",
              value: freeDeliveryEnabled ? "true" : "false",
            },
            {
              key: "free_delivery_nationwide_start_date",
              value: freeDeliveryFrom,
            },
            {
              key: "free_delivery_nationwide_end_date",
              value: freeDeliveryTo,
            },
            {
              key: "free_delivery_nationwide_label",
              value: freeDeliveryLabel,
            },
          ],
          ...authPin,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || "Failed to update campaign");
      }

      const actorName = data?.data?.actor?.name ? ` (${data.data.actor.name})` : "";
      toast.success(`Nationwide Free Delivery Campaign updated${actorName}!`);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update campaign";
      toast.error(msg);
    } finally {
      setSavingFreeDelivery(false);
    }
  };

  // Save Free Shipping Threshold (T-PIN protected)
  const handleSaveThreshold = async () => {
    const authPin = await requestPin({
      title: "Update Free Shipping Threshold",
      description: `Minimum order value Rs. ${freeShippingThreshold} set karne ke liye personal T-PIN enter karein.`,
      amountLabel: `Rs. ${freeShippingThreshold}`,
      confirmLabel: "Verify & Save Threshold",
    });
    if (!authPin) return;

    try {
      setSavingThreshold(true);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "free_shipping_threshold",
          value: freeShippingThreshold,
          ...authPin,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || "Failed to save threshold");
      }
      const actorName = data?.data?.actor?.name ? ` (${data.data.actor.name})` : "";
      toast.success(`Free shipping order threshold updated${actorName}!`);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save setting";
      toast.error(msg);
    } finally {
      setSavingThreshold(false);
    }
  };

  // Compute live status of free delivery campaign
  const getFreeDeliveryStatus = () => {
    if (!freeDeliveryEnabled) {
      return {
        status: "OFF",
        label: "Disabled (Regular city rates apply)",
        color: "text-neutral-500 bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10",
      };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const fromDate = freeDeliveryFrom ? new Date(`${freeDeliveryFrom}T00:00:00`) : null;
    const toDate = freeDeliveryTo ? new Date(`${freeDeliveryTo}T23:59:59`) : null;

    if (fromDate && today < fromDate) {
      return {
        status: "SCHEDULED",
        label: `Scheduled to start on ${freeDeliveryFrom}`,
        color: "text-amber-700 bg-amber-50 border border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
      };
    }
    if (toDate && today > toDate) {
      return {
        status: "EXPIRED",
        label: `Campaign expired on ${freeDeliveryTo}`,
        color: "text-rose-700 bg-rose-50 border border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
      };
    }
    return {
      status: "ACTIVE",
      label: "LIVE NOW: Free Delivery Across All Pakistan!",
      color: "text-emerald-700 bg-emerald-50 border border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    };
  };

  const campaignStatus = getFreeDeliveryStatus();

  // Zone CRUD Operations
  const handleUpdateZone = async (zoneId: string) => {
    const edit = zoneEdits[zoneId];
    if (!edit) return;

    const authPin = await requestPin({
      title: `Update Delivery Rate: ${edit.name}`,
      description: "Shipping zone rates ya details update karne ke liye personal T-PIN enter karein.",
      amountLabel: `Rs. ${edit.rate}`,
      confirmLabel: "Verify & Save Rate",
    });
    if (!authPin) return;

    try {
      setSavingKey(`zone_${zoneId}`);
      const res = await fetch(`/api/admin/settings/shipping-zones/${zoneId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: edit.name,
          regions: edit.regions,
          rate: edit.rate,
          freeShippingThreshold: edit.freeShippingThreshold,
          estimatedDays: edit.estimatedDays,
          isActive: edit.isActive,
          ...authPin,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || "Failed to update zone");
      }

      const actorName = data?.data?.actor?.name ? ` (${data.data.actor.name})` : "";
      toast.success(`Updated shipping rate for ${edit.name}${actorName}.`);
      setZones((prev) =>
        prev.map((z) =>
          z.id === zoneId
            ? {
                ...z,
                name: edit.name,
                regions: edit.regions,
                rate: edit.rate,
                freeShippingThreshold: edit.freeShippingThreshold,
                estimatedDays: edit.estimatedDays,
                isActive: edit.isActive,
              }
            : z
        )
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update zone";
      toast.error(msg);
    } finally {
      setSavingKey(null);
    }
  };

  const handleDeleteZone = async (zoneId: string, zoneName: string) => {
    if (!confirm(`Are you sure you want to delete the shipping zone "${zoneName}"?`)) {
      return;
    }

    const authPin = await requestPin({
      title: `Delete Delivery Zone: ${zoneName}`,
      description: "Shipping zone delete karne ke liye personal T-PIN enter karein.",
      confirmLabel: "Verify & Delete",
    });
    if (!authPin) return;

    try {
      const res = await fetch(`/api/admin/settings/shipping-zones/${zoneId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authPin),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || "Failed to delete zone");
      }

      const actorName = data?.data?.actor?.name ? ` (${data.data.actor.name})` : "";
      toast.success(`Deleted shipping zone "${zoneName}"${actorName}.`);
      setZones((prev) => prev.filter((z) => z.id !== zoneId));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete zone";
      toast.error(msg);
    }
  };

  const handleCreateZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZoneName.trim() || !newZoneRegions.trim() || !newZoneRate) {
      toast.error("Please enter zone name, covered cities, and courier rate.");
      return;
    }

    const authPin = await requestPin({
      title: `Create Delivery Zone: ${newZoneName.trim()}`,
      description: "Naya shipping zone aur courier rate add karne ke liye personal T-PIN enter karein.",
      amountLabel: `Rs. ${newZoneRate}`,
      confirmLabel: "Verify & Create Zone",
    });
    if (!authPin) return;

    try {
      setSubmittingNewZone(true);
      const res = await fetch("/api/admin/settings/shipping-zones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newZoneName,
          regions: newZoneRegions,
          rate: parseFloat(newZoneRate),
          freeShippingThreshold: newZoneThreshold ? parseFloat(newZoneThreshold) : null,
          estimatedDays: newZoneDays,
          isActive: true,
          ...authPin,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || "Failed to create shipping zone");
      }

      const actorName = data?.data?.actor?.name ? ` (${data.data.actor.name})` : "";
      const createdZone = data?.data?.zone || data?.data;
      toast.success(`Shipping zone "${newZoneName}" created${actorName}.`);
      if (createdZone?.id) {
        setZones((prev) => [...prev, createdZone]);
      }
      setNewZoneName("");
      setNewZoneRegions("");
      setNewZoneRate("");
      setNewZoneThreshold("");
      setNewZoneDays("2-4 Business Days");
      setIsAddingZone(false);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create zone";
      toast.error(msg);
    } finally {
      setSubmittingNewZone(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ─────────────────────────────────────────────────────────────────
          1. NATIONWIDE FREE DELIVERY CAMPAIGN CONTROLLER
      ────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200/80 dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold/15 dark:bg-gold/20 border border-gold/30 flex items-center justify-center text-gold-dark dark:text-gold shadow-2xs">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
                  Free Delivery All Over Pakistan Campaign
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${campaignStatus.color}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                  <span>{campaignStatus.label}</span>
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                One-click master button to offer 100% free delivery across all cities in Pakistan, with optional start and end date scheduling.
              </p>
            </div>
          </div>
        </div>

        {/* Master Toggle & Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-neutral-50/70 dark:bg-white/[0.02] p-4 rounded-xl border border-neutral-200/60 dark:border-white/[0.06]">
          {/* Master Enable Button */}
          <div className="md:col-span-4 flex items-center justify-between gap-3 p-3 rounded-xl bg-white dark:bg-black/20 border border-neutral-200 dark:border-white/10 shadow-2xs">
            <div>
              <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 block">
                Free Delivery Campaign
              </span>
              <span className="text-[11px] text-neutral-400">
                {freeDeliveryEnabled ? "Active storewide" : "Disabled (City rates apply)"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFreeDeliveryEnabled(!freeDeliveryEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                freeDeliveryEnabled ? "bg-emerald-600" : "bg-neutral-300 dark:bg-neutral-700"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  freeDeliveryEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Date Schedule Pickers */}
          <div className="md:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10.5px] font-bold text-neutral-700 dark:text-neutral-300 mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-gold" />
                <span>Starts From (Optional)</span>
              </label>
              <input
                type="date"
                value={freeDeliveryFrom}
                onChange={(e) => setFreeDeliveryFrom(e.target.value)}
                className="w-full h-9 px-2.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-bold text-neutral-700 dark:text-neutral-300 mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-gold" />
                <span>Valid Until (Optional)</span>
              </label>
              <input
                type="date"
                value={freeDeliveryTo}
                onChange={(e) => setFreeDeliveryTo(e.target.value)}
                className="w-full h-9 px-2.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>
          </div>

          {/* Save Campaign Button */}
          <div className="md:col-span-3 flex items-end">
            <button
              type="button"
              disabled={savingFreeDelivery}
              onClick={handleSaveFreeDeliveryCampaign}
              className="w-full h-9 px-4 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs"
            >
              {savingFreeDelivery ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-gold" />
                  <span>Save Campaign</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Campaign Label Note */}
        <div>
          <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
            Campaign Badge Text (Displayed to customers in checkout and banners)
          </label>
          <input
            type="text"
            value={freeDeliveryLabel}
            onChange={(e) => setFreeDeliveryLabel(e.target.value)}
            placeholder="e.g. Free Delivery All Over Pakistan (Special Promotion)"
            className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold"
          />
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
          2. GENERAL MINIMUM ORDER FREE SHIPPING THRESHOLD
      ────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-neutral-200/80 dark:border-white/[0.06]">
          <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
              Free Shipping Order Amount Threshold
            </h2>
            <p className="text-xs text-neutral-400">
              When an order reaches or exceeds this total amount in PKR, nationwide shipping fee becomes free automatically.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 max-w-md">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400">
              PKR
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(e.target.value)}
              placeholder="10000"
              className="w-full h-9 pl-12 pr-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold font-mono font-semibold"
            />
          </div>
          <button
            type="button"
            disabled={savingThreshold}
            onClick={handleSaveThreshold}
            className="h-9 px-4 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs"
          >
            {savingThreshold ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Save Threshold</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
          3. PAKISTANI CITIES DELIVERY RATES & SHIPPING ZONES
      ────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200/80 dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
                City Delivery Rates &amp; Shipping Zones (Pakistan)
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Control distinct delivery prices for different cities (e.g. Karachi, Lahore, Islamabad, Bannu, Peshawar). When a customer selects their city at checkout, the matching rate is added to their total.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAddingZone(!isAddingZone)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 transition cursor-pointer self-start sm:self-auto shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 text-gold" />
            <span>{isAddingZone ? "Cancel" : "Add City / Zone Rate"}</span>
          </button>
        </div>

        {/* Add New Zone Form */}
        {isAddingZone && (
          <form
            onSubmit={handleCreateZone}
            className="p-5 rounded-2xl border border-gold/40 bg-gold/5 dark:bg-white/[0.02] space-y-3.5"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
              <Plus className="w-4 h-4 text-gold" />
              <span>Create New Delivery Rate for Specific Cities</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Zone / Rate Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bannu Local or Major Metros"
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                  className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Courier Rate (PKR) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="10"
                  placeholder="e.g. 150"
                  value={newZoneRate}
                  onChange={(e) => setNewZoneRate(e.target.value)}
                  className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Free Shipping Threshold (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  placeholder="None (Always charge)"
                  value={newZoneThreshold}
                  onChange={(e) => setNewZoneThreshold(e.target.value)}
                  className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Estimated Delivery Days
                </label>
                <input
                  type="text"
                  placeholder="e.g. 1-2 Business Days"
                  value={newZoneDays}
                  onChange={(e) => setNewZoneDays(e.target.value)}
                  className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submittingNewZone}
                  className="w-full h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs"
                >
                  {submittingNewZone ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Save New Rate</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Covered Cities &amp; Districts (Comma Separated) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Karachi, Lahore, Islamabad, Rawalpindi"
                value={newZoneRegions}
                onChange={(e) => setNewZoneRegions(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold"
              />
              <span className="text-[10px] text-neutral-400 mt-1 block">
                Whenever a patron selects any of these cities during checkout, this delivery rate will be applied.
              </span>
            </div>
          </form>
        )}

        {/* Existing Zones Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {zones.map((zone) => {
            const edit = zoneEdits[zone.id] || {
              name: zone.name,
              regions: zone.regions,
              rate: Number(zone.rate),
              freeShippingThreshold: zone.freeShippingThreshold ? Number(zone.freeShippingThreshold) : null,
              estimatedDays: zone.estimatedDays,
              isActive: zone.isActive,
            };

            const isSaving = savingKey === `zone_${zone.id}`;

            return (
              <div
                key={zone.id}
                className={`p-4.5 border rounded-2xl space-y-3 transition ${
                  edit.isActive
                    ? "border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#181817]"
                    : "border-rose-200 dark:border-rose-950 bg-rose-50/30 dark:bg-rose-950/10 opacity-75"
                }`}
              >
                {/* Header with Zone Name & Delete Button */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <input
                      type="text"
                      value={edit.name}
                      onChange={(e) =>
                        setZoneEdits((prev) => ({
                          ...prev,
                          [zone.id]: { ...edit, name: e.target.value },
                        }))
                      }
                      className="font-bold text-neutral-900 dark:text-neutral-100 text-sm bg-transparent border-b border-transparent hover:border-neutral-300 dark:hover:border-neutral-700 focus:border-gold focus:outline-none w-full"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Delete shipping zone"
                      onClick={() => handleDeleteZone(zone.id, edit.name)}
                      className="p-1.5 text-neutral-400 hover:text-rose-600 transition cursor-pointer rounded-lg hover:bg-neutral-100 dark:hover:bg-white/5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Cities / Regions Input */}
                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block mb-1">
                    Covered Cities (Comma-separated)
                  </label>
                  <textarea
                    rows={2}
                    value={edit.regions}
                    onChange={(e) =>
                      setZoneEdits((prev) => ({
                        ...prev,
                        [zone.id]: { ...edit, regions: e.target.value },
                      }))
                    }
                    className="w-full p-2 text-xs bg-neutral-50/70 dark:bg-white/[0.03] border border-neutral-200/80 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                </div>

                {/* Rate, Estimated Days & Optional Free Delivery Threshold */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block mb-1">
                      Rate (PKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={edit.rate}
                      onChange={(e) =>
                        setZoneEdits((prev) => ({
                          ...prev,
                          [zone.id]: {
                            ...edit,
                            rate: parseFloat(e.target.value) || 0,
                          },
                        }))
                      }
                      className="w-full h-8 px-2.5 text-xs bg-neutral-50/70 dark:bg-white/[0.03] border border-neutral-200/80 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-gold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block mb-1">
                      Estimated Days
                    </label>
                    <input
                      type="text"
                      value={edit.estimatedDays}
                      onChange={(e) =>
                        setZoneEdits((prev) => ({
                          ...prev,
                          [zone.id]: { ...edit, estimatedDays: e.target.value },
                        }))
                      }
                      className="w-full h-8 px-2.5 text-xs bg-neutral-50/70 dark:bg-white/[0.03] border border-neutral-200/80 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-gold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block mb-1">
                    Free Delivery Threshold (PKR) <span className="font-normal lowercase text-neutral-500">(optional, blank = no free delivery)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    placeholder="None (Always charge rate)"
                    value={edit.freeShippingThreshold ?? ""}
                    onChange={(e) =>
                      setZoneEdits((prev) => ({
                        ...prev,
                        [zone.id]: {
                          ...edit,
                          freeShippingThreshold: e.target.value ? parseFloat(e.target.value) : null,
                        },
                      }))
                    }
                    className="w-full h-8 px-2.5 text-xs bg-neutral-50/70 dark:bg-white/[0.03] border border-neutral-200/80 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 font-mono focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                </div>

                {/* Active Toggle & Save Button */}
                <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-white/[0.05]">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    <input
                      type="checkbox"
                      checked={edit.isActive}
                      onChange={(e) =>
                        setZoneEdits((prev) => ({
                          ...prev,
                          [zone.id]: { ...edit, isActive: e.target.checked },
                        }))
                      }
                      className="rounded border-neutral-300 text-gold focus:ring-gold"
                    />
                    <span>{edit.isActive ? "Active Rate" : "Inactive"}</span>
                  </label>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleUpdateZone(zone.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60 shadow-2xs"
                  >
                    {isSaving ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-3 h-3 text-gold" />
                        <span>Save</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
