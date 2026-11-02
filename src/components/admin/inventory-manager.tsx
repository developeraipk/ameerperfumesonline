"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPKR, formatDate } from "@/lib/format";
import { toast } from "sonner";
import {
  Boxes,
  SlidersHorizontal,
  History,
  AlertTriangle,
  Loader2,
  CheckCircle,
  XCircle,
} from "lucide-react";

interface VariantItem {
  id: string;
  sku: string;
  size: string;
  price: number | string;
  stockQuantity: number;
  isAvailable: boolean;
  product: {
    id: string;
    name: string;
    slug: string;
    status: string;
    brand: string;
  };
}

interface MovementItem {
  id: string;
  type: string;
  quantityChange: number;
  quantityAfter: number;
  referenceId: string | null;
  reason: string | null;
  createdAt: string | Date;
  variant: {
    size: string;
    product: { name: string; slug: string };
  };
  performedBy?: { name: string | null; email: string } | null;
}

interface InventoryManagerProps {
  initialVariants: VariantItem[];
  initialMovements: MovementItem[];
}

export function InventoryManager({
  initialVariants,
  initialMovements,
}: InventoryManagerProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"STOCK" | "LEDGER">("STOCK");
  const [variants, setVariants] = useState<VariantItem[]>(initialVariants);
  const movements = initialMovements;

  // Adjustment modal state
  const [selectedVariant, setSelectedVariant] = useState<VariantItem | null>(null);
  const [adjustQuantity, setAdjustQuantity] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState<string>("Stock Restock Load");
  const [submittingAdjustment, setSubmittingAdjustment] = useState(false);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVariant) return;
    if (adjustQuantity === 0) {
      toast.error("Quantity change cannot be zero.");
      return;
    }
    if (!adjustReason.trim()) {
      toast.error("A reason for the stock adjustment is required.");
      return;
    }

    try {
      setSubmittingAdjustment(true);
      const res = await fetch("/api/admin/inventory/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: selectedVariant.id,
          quantityChange: adjustQuantity,
          reason: adjustReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to adjust inventory");
      }

      toast.success(
        `Adjusted "${selectedVariant.product.name} (${selectedVariant.size})" by ${adjustQuantity > 0 ? "+" : ""}${adjustQuantity} units.`
      );

      // Update state locally
      setVariants((prev) =>
        prev.map((v) =>
          v.id === selectedVariant.id
            ? { ...v, stockQuantity: v.stockQuantity + adjustQuantity }
            : v
        )
      );

      setSelectedVariant(null);
      setAdjustQuantity(0);
      setAdjustReason("Stock Restock Load");

      // Refresh data
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to adjust stock";
      toast.error(msg);
    } finally {
      setSubmittingAdjustment(false);
    }
  };

  const getStockHealthBadge = (stock: number) => {
    if (stock <= 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-red-500/10 text-red-600 border border-red-500/20">
          <XCircle className="w-3 h-3" />
          Out of Stock
        </span>
      );
    }
    if (stock <= 5) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-amber-500/10 text-amber-600 border border-amber-500/20">
          <AlertTriangle className="w-3 h-3" />
          Low Stock ({stock})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
        <CheckCircle className="w-3 h-3" />
        Optimal ({stock})
      </span>
    );
  };

  const getMovementTypeBadge = (type: string) => {
    switch (type) {
      case "SALE":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "RESTOCK":
      case "OPENING":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "CANCELLATION":
      case "RETURN":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default:
        return "bg-zinc-500/10 text-zinc-600 border-zinc-500/20";
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab("STOCK")}
          className={`flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider font-semibold rounded-sm transition-colors ${
            activeTab === "STOCK"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Boxes className="w-4 h-4" />
          Variant Inventory Levels ({variants.length})
        </button>

        <button
          onClick={() => setActiveTab("LEDGER")}
          className={`flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider font-semibold rounded-sm transition-colors ${
            activeTab === "LEDGER"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <History className="w-4 h-4" />
          Movement Audit Ledger
        </button>
      </div>

      {/* Stock Adjustment Modal / Card */}
      {selectedVariant && (
        <Card className="border-gold/50 shadow-md animate-in fade-in duration-200">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center justify-between">
              <span>
                Manual Stock Adjustment: {selectedVariant.product.name} ({selectedVariant.size})
              </span>
              <button
                onClick={() => setSelectedVariant(null)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ✕ Cancel
              </button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">
                    Current Stock
                  </span>
                  <div className="text-xl font-serif font-bold text-foreground">
                    {selectedVariant.stockQuantity} Units
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Adjustment (+ / - Units) *
                  </label>
                  <Input
                    type="number"
                    value={adjustQuantity}
                    onChange={(e) => setAdjustQuantity(parseInt(e.target.value, 10) || 0)}
                    placeholder="e.g. +10 or -2"
                    className="h-10 text-xs"
                    required
                  />
                  <span className="text-[10px] text-muted-foreground mt-0.5 block">
                    Use positive numbers to add, negative to write off.
                  </span>
                </div>

                <div>
                  <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1">
                    New Balance
                  </span>
                  <div
                    className={`text-xl font-serif font-bold ${
                      selectedVariant.stockQuantity + adjustQuantity < 0
                        ? "text-red-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {selectedVariant.stockQuantity + adjustQuantity} Units
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                  Audit Reason / Justification *
                </label>
                <Input
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Restock shipment received from atelier; Damaged flacon discard..."
                  className="h-10 text-xs"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedVariant(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="gold"
                  size="sm"
                  disabled={submittingAdjustment || adjustQuantity === 0}
                  className="gap-2"
                >
                  {submittingAdjustment ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  )}
                  Apply Adjustment
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tab 1: Variant Inventory Table */}
      {activeTab === "STOCK" && (
        <div className="bg-background border border-border rounded-sm overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
                <tr>
                  <th className="py-3 px-4">Fragrance Creation</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Volume</th>
                  <th className="py-3 px-4">Price (PKR)</th>
                  <th className="py-3 px-4">Current Stock</th>
                  <th className="py-3 px-4">Stock Health</th>
                  <th className="py-3 px-4 text-right">Adjustment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {variants.map((v) => (
                  <tr key={v.id} className="hover:bg-surface-warm/40 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-serif font-medium text-foreground text-sm block">
                        {v.product.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground block">
                        /{v.product.slug}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-muted-foreground">
                      {v.sku}
                    </td>
                    <td className="py-3 px-4 font-medium">{v.size}</td>
                    <td className="py-3 px-4 font-serif font-medium">
                      {formatPKR(Number(v.price))}
                    </td>
                    <td className="py-3 px-4 font-bold text-sm text-foreground">
                      {v.stockQuantity} Units
                    </td>
                    <td className="py-3 px-4">{getStockHealthBadge(v.stockQuantity)}</td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedVariant(v);
                          setAdjustQuantity(0);
                        }}
                        className="text-[10px] h-7 px-2.5 uppercase tracking-wider"
                      >
                        <SlidersHorizontal className="w-3 h-3 mr-1" />
                        Adjust
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Movement Audit Ledger */}
      {activeTab === "LEDGER" && (
        <div className="bg-background border border-border rounded-sm overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
                <tr>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Fragrance & Size</th>
                  <th className="py-3 px-4">Movement Type</th>
                  <th className="py-3 px-4">Quantity Change</th>
                  <th className="py-3 px-4">Balance After</th>
                  <th className="py-3 px-4">Audit Reason / Order Ref</th>
                  <th className="py-3 px-4 text-right">Logged By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-surface-warm/40 transition-colors">
                    <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                      {formatDate(m.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-serif font-medium text-foreground block">
                        {m.variant.product.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground block">
                        {m.variant.size}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase border ${getMovementTypeBadge(
                          m.type
                        )}`}
                      >
                        {m.type}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 font-mono font-bold ${
                        m.quantityChange > 0
                          ? "text-emerald-600"
                          : m.quantityChange < 0
                          ? "text-red-600"
                          : "text-muted-foreground"
                      }`}
                    >
                      {m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-foreground">
                      {m.quantityAfter} Units
                    </td>
                    <td className="py-3 px-4 text-muted-foreground max-w-xs truncate">
                      {m.reason || m.referenceId || "Operational adjustment"}
                    </td>
                    <td className="py-3 px-4 text-right text-muted-foreground text-[11px]">
                      {m.performedBy?.name || m.performedBy?.email || "System Transaction"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
