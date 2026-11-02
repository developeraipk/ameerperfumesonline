"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import {
  Settings,
  Truck,
  CreditCard,
  Loader2,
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
  initialZones: ShippingZoneItem[];
}

export function SettingsManager({
  initialSettings,
  initialZones,
}: SettingsManagerProps) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [zones, setZones] = useState(initialZones);

  // Settings local state map
  const getSettingVal = (key: string, fallback = "") => {
    return settings.find((s) => s.key === key)?.value || fallback;
  };

  const [freeShippingThreshold, setFreeShippingThreshold] = useState(
    getSettingVal("free_shipping_threshold", "10000")
  );
  const [contactPhone, setContactPhone] = useState(
    getSettingVal("contact_phone", "+92 300 1234567")
  );
  const [contactEmail, setContactEmail] = useState(
    getSettingVal("contact_email", "concierge@ameerperfumes.pk")
  );
  const [announcementText, setAnnouncementText] = useState(
    getSettingVal("announcement_bar_text", "Complimentary Royal Delivery Across Pakistan on Orders Exceeding Rs. 10,000")
  );

  const [bankIban, setBankIban] = useState(
    getSettingVal("bank_iban", "PK36MEZN0001020105829101")
  );
  const [bankTitle, setBankTitle] = useState(
    getSettingVal("bank_account_title", "Ameer Perfumes (Pvt) Ltd")
  );
  const [bankNumber, setBankNumber] = useState(
    getSettingVal("bank_account_number", "0102-0105829101")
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

      toast.success(`Updated "${key}" successfully.`);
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

  const handleUpdateZone = async (zone: ShippingZoneItem, newRate: number) => {
    try {
      const res = await fetch(`/api/admin/settings/shipping-zones/${zone.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rate: newRate,
          estimatedDays: zone.estimatedDays,
          isActive: zone.isActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update zone rate");
      }

      toast.success(`Updated shipping rate for ${zone.name}.`);
      setZones((prev) =>
        prev.map((z) => (z.id === zone.id ? { ...z, rate: newRate } : z))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update zone";
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-8">
      {/* Pakistani Shipping Zones */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Truck className="w-4 h-4 text-gold-dark" />
            Pakistani Shipping Zones & Courier Rates
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {zones.map((zone) => (
                <div
                  key={zone.id}
                  className="p-4 border border-border bg-surface-warm/40 rounded-sm space-y-3"
                >
                  <div>
                    <span className="font-serif font-medium text-foreground text-sm block">
                      {zone.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground block line-clamp-2 mt-0.5">
                      Regions: {zone.regions}
                    </span>
                    <span className="text-[10px] uppercase font-mono text-gold-dark block mt-1">
                      {zone.estimatedDays}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <div className="flex-1">
                      <label className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-0.5">
                        Courier Rate (PKR)
                      </label>
                      <Input
                        type="number"
                        defaultValue={Number(zone.rate)}
                        onBlur={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!isNaN(val) && val !== Number(zone.rate)) {
                            handleUpdateZone(zone, val);
                          }
                        }}
                        className="h-8 text-xs font-serif"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* General Store Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Settings className="w-4 h-4 text-gold-dark" />
            Store Thresholds & Announcement Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                Free Shipping Minimum Bag Value (PKR)
              </label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  value={freeShippingThreshold}
                  onChange={(e) => setFreeShippingThreshold(e.target.value)}
                  className="h-10 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleSaveSetting("free_shipping_threshold", freeShippingThreshold)
                  }
                  disabled={savingKey === "free_shipping_threshold"}
                  className="text-xs"
                >
                  {savingKey === "free_shipping_threshold" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                Concierge WhatsApp Number
              </label>
              <div className="flex gap-2">
                <Input
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="h-10 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSaveSetting("contact_phone", contactPhone)}
                  disabled={savingKey === "contact_phone"}
                  className="text-xs"
                >
                  {savingKey === "contact_phone" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                Concierge Official Email
              </label>
              <div className="flex gap-2">
                <Input
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="h-10 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSaveSetting("contact_email", contactEmail)}
                  disabled={savingKey === "contact_email"}
                  className="text-xs"
                >
                  {savingKey === "contact_email" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </Button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
              Announcement Bar Headline
            </label>
            <div className="flex gap-2">
              <Input
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                className="h-10 text-xs"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  handleSaveSetting("announcement_bar_text", announcementText)
                }
                disabled={savingKey === "announcement_bar_text"}
                className="text-xs"
              >
                {savingKey === "announcement_bar_text" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Corporate Banking Accounts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-gold-dark" />
            Corporate Bank Accounts (IBFT) & Wallet Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                Bank Account Title
              </label>
              <div className="flex gap-2">
                <Input
                  value={bankTitle}
                  onChange={(e) => setBankTitle(e.target.value)}
                  className="h-10 text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSaveSetting("bank_account_title", bankTitle)}
                  disabled={savingKey === "bank_account_title"}
                  className="text-xs"
                >
                  {savingKey === "bank_account_title" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                Account Number
              </label>
              <div className="flex gap-2">
                <Input
                  value={bankNumber}
                  onChange={(e) => setBankNumber(e.target.value)}
                  className="h-10 text-xs font-mono"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSaveSetting("bank_account_number", bankNumber)}
                  disabled={savingKey === "bank_account_number"}
                  className="text-xs"
                >
                  {savingKey === "bank_account_number" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </Button>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                IBAN
              </label>
              <div className="flex gap-2">
                <Input
                  value={bankIban}
                  onChange={(e) => setBankIban(e.target.value)}
                  className="h-10 text-xs font-mono"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSaveSetting("bank_iban", bankIban)}
                  disabled={savingKey === "bank_iban"}
                  className="text-xs"
                >
                  {savingKey === "bank_iban" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Save"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
