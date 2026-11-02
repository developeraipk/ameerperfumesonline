"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPKR, formatDate } from "@/lib/format";
import { toast } from "sonner";
import { Tag, Plus, Loader2, Sparkles } from "lucide-react";
import { CouponType } from "@prisma/client";

interface CouponItem {
  id: string;
  code: string;
  description: string | null;
  discountType: CouponType;
  discountValue: number | string;
  minOrderAmount: number | string;
  maxDiscountAmount: number | string | null;
  usageLimit: number | null;
  perUserLimit: number;
  usageCount: number;
  startsAt: string | Date;
  expiresAt: string | Date;
  isActive: boolean;
  _count?: {
    usages: number;
  };
}

interface CouponManagerProps {
  initialCoupons: CouponItem[];
}

export function CouponManager({ initialCoupons }: CouponManagerProps) {
  const router = useRouter();
  const [coupons, setCoupons] = useState<CouponItem[]>(initialCoupons);
  const [showCreate, setShowCreate] = useState(false);

  // Create Form State
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<CouponType>("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minOrderAmount, setMinOrderAmount] = useState<number>(5000);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<string>("");
  const [usageLimit, setUsageLimit] = useState<string>("");
  const perUserLimit = 1;
  const [expiryDays, setExpiryDays] = useState<number>(30);

  const [creating, setCreating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      toast.error("Coupon code is required.");
      return;
    }

    try {
      setCreating(true);
      const startsAt = new Date();
      const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description: description.trim() || null,
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: Number(minOrderAmount) || 0,
          maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
          usageLimit: usageLimit ? parseInt(usageLimit, 10) : null,
          perUserLimit: Number(perUserLimit) || 1,
          startsAt: startsAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
          isActive: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to create coupon");
      }

      toast.success(`Coupon "${data.data.coupon.code}" created successfully.`);
      setCoupons((prev) => [data.data.coupon, ...prev]);

      // Reset form
      setCode("");
      setDescription("");
      setDiscountValue(10);
      setMinOrderAmount(5000);
      setMaxDiscountAmount("");
      setUsageLimit("");
      setShowCreate(false);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create coupon";
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (couponId: string, currentActive: boolean) => {
    try {
      setTogglingId(couponId);
      const res = await fetch(`/api/admin/coupons/${couponId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentActive }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update coupon status");
      }

      toast.success(`Coupon ${!currentActive ? "activated" : "deactivated"}.`);
      setCoupons((prev) =>
        prev.map((c) => (c.id === couponId ? { ...c, isActive: !currentActive } : c))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update coupon";
      toast.error(msg);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-xl font-medium text-foreground">
            Promotional Coupons & Privilege Codes
          </h2>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mt-0.5">
            Configure luxury promotions, seasonal discounts, and customer usage limits
          </p>
        </div>

        <Button
          variant="gold"
          size="sm"
          onClick={() => setShowCreate((prev) => !prev)}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          {showCreate ? "Close" : "New Coupon"}
        </Button>
      </div>

      {/* Creation Card */}
      {showCreate && (
        <Card className="border-gold/40 shadow-sm animate-in fade-in duration-200">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Create Bespoke Promotion Code
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCoupon} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Coupon Code *
                  </label>
                  <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="e.g. LUXURY2026"
                    className="uppercase font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Discount Type *
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as CouponType)}
                    className="w-full h-11 border border-border bg-background px-3 text-xs uppercase tracking-wider focus:outline-none focus:border-gold"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (PKR)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Discount Value *
                  </label>
                  <Input
                    type="number"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                    placeholder={discountType === "PERCENTAGE" ? "10" : "2000"}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                  Promotion Description
                </label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Royal Eid Privileges — 10% off bespoke flacons"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Min Bag Total (PKR)
                  </label>
                  <Input
                    type="number"
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(parseFloat(e.target.value) || 0)}
                    placeholder="5000"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Max Discount (PKR)
                  </label>
                  <Input
                    type="number"
                    value={maxDiscountAmount}
                    onChange={(e) => setMaxDiscountAmount(e.target.value)}
                    placeholder="Optional cap"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Total Usage Limit
                  </label>
                  <Input
                    type="number"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    placeholder="e.g. 100"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Validity Period
                  </label>
                  <select
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(parseInt(e.target.value, 10))}
                    className="w-full h-11 border border-border bg-background px-3 text-xs uppercase tracking-wider focus:outline-none focus:border-gold"
                  >
                    <option value={7}>7 Days</option>
                    <option value={15}>15 Days</option>
                    <option value={30}>30 Days</option>
                    <option value={90}>90 Days</option>
                    <option value={365}>1 Year</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="gold" size="sm" disabled={creating} className="gap-2">
                  {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Create Promotion
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Coupons Table */}
      <div className="bg-background border border-border rounded-sm overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
            <tr>
              <th className="py-3 px-4">Coupon Code</th>
              <th className="py-3 px-4">Benefit</th>
              <th className="py-3 px-4">Min Bag Value</th>
              <th className="py-3 px-4">Redemptions</th>
              <th className="py-3 px-4">Expires</th>
              <th className="py-3 px-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-surface-warm/40 transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-gold-dark" />
                    <div>
                      <span className="font-mono font-bold text-foreground text-sm block">
                        {c.code}
                      </span>
                      {c.description && (
                        <span className="text-[11px] text-muted-foreground block line-clamp-1">
                          {c.description}
                        </span>
                      )}
                    </div>
                  </div>
                </td>

                <td className="py-3 px-4 font-semibold text-foreground">
                  {c.discountType === "PERCENTAGE"
                    ? `${c.discountValue}% Off`
                    : formatPKR(Number(c.discountValue))}
                </td>

                <td className="py-3 px-4 font-serif">
                  {Number(c.minOrderAmount) > 0 ? formatPKR(Number(c.minOrderAmount)) : "None"}
                </td>

                <td className="py-3 px-4">
                  <span className="font-semibold text-foreground">{c.usageCount}</span>
                  {c.usageLimit && (
                    <span className="text-muted-foreground"> / {c.usageLimit}</span>
                  )}
                </td>

                <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                  {formatDate(c.expiresAt)}
                </td>

                <td className="py-3 px-4 text-right">
                  <button
                    disabled={togglingId === c.id}
                    onClick={() => handleToggleActive(c.id, c.isActive)}
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase border transition-colors ${
                      c.isActive
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-red-500/10 hover:text-red-600"
                        : "bg-zinc-500/10 text-zinc-600 border-zinc-500/20 hover:bg-emerald-500/10 hover:text-emerald-600"
                    }`}
                  >
                    {c.isActive ? "Active" : "Inactive"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
