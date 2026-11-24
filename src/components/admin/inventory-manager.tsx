"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  const [adjustReason, setAdjustReason] = useState<string>("Restock Shipment");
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
      setAdjustReason("Restock Shipment");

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
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900">
          <XCircle className="w-3 h-3" />
          Out of Stock
        </span>
      );
    }
    if (stock <= 5) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900">
          <AlertTriangle className="w-3 h-3" />
          Low Stock ({stock})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900">
        <CheckCircle className="w-3 h-3" />
        In Stock ({stock})
      </span>
    );
  };

  const getMovementTypeBadge = (type: string) => {
    switch (type) {
      case "SALE":
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900";
      case "RESTOCK":
      case "OPENING":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
      case "CANCELLATION":
      case "RETURN":
        return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900";
      default:
        return "bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700";
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800/80 p-1 rounded-xl border border-neutral-200 dark:border-neutral-700/60 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("STOCK")}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
            activeTab === "STOCK"
              ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold"
              : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
          }`}
        >
          <Boxes className="w-3.5 h-3.5" />
          <span>Stock Levels ({variants.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("LEDGER")}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
            activeTab === "LEDGER"
              ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold"
              : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Ledger</span>
        </button>
      </div>

      {/* Stock Adjustment Card */}
      {selectedVariant && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-6 shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800 mb-4">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Adjust Stock: {selectedVariant.product.name} ({selectedVariant.size})
            </h2>
            <button
              type="button"
              onClick={() => setSelectedVariant(null)}
              className="text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleAdjustSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg border border-neutral-200 dark:border-neutral-700">
                <span className="block text-[11px] font-medium text-neutral-500 uppercase tracking-wider mb-1">
                  Current Stock
                </span>
                <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                  {selectedVariant.stockQuantity} Units
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Adjustment (+ / - Units) *
                </label>
                <input
                  type="number"
                  value={adjustQuantity}
                  onChange={(e) => setAdjustQuantity(parseInt(e.target.value, 10) || 0)}
                  placeholder="e.g. +10 or -2"
                  className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                  required
                />
                <span className="text-[10px] text-neutral-500 mt-0.5 block">
                  Positive to add stock, negative to reduce.
                </span>
              </div>

              <div className="p-3 bg-neutral-50 dark:bg-neutral-800/40 rounded-lg border border-neutral-200 dark:border-neutral-700">
                <span className="block text-[11px] font-medium text-neutral-500 uppercase tracking-wider mb-1">
                  New Balance
                </span>
                <div
                  className={`text-xl font-bold ${
                    selectedVariant.stockQuantity + adjustQuantity < 0
                      ? "text-red-600 dark:text-red-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {selectedVariant.stockQuantity + adjustQuantity} Units
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Audit Reason *
              </label>
              <input
                type="text"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="e.g. Restock shipment received; Damaged item written off..."
                className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                required
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedVariant(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingAdjustment || adjustQuantity === 0}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 hover:bg-black dark:hover:bg-white transition cursor-pointer disabled:opacity-50"
              >
                {submittingAdjustment ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Applying...</span>
                  </>
                ) : (
                  <>
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Apply Adjustment</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 1: Variant Inventory Table */}
      {activeTab === "STOCK" && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50/80 dark:bg-neutral-800/40 border-b border-neutral-200 dark:border-neutral-800 uppercase tracking-wider text-[11px] text-neutral-500 font-semibold">
                <tr>
                  <th className="py-3 px-4">Perfume</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Price (PKR)</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {variants.map((v) => (
                  <tr
                    key={v.id}
                    className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/30 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                        {v.product.name}
                      </span>
                      <span className="text-[11px] text-neutral-500 block">
                        /{v.product.slug}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-neutral-500">
                      {v.sku}
                    </td>
                    <td className="py-3 px-4 font-medium text-neutral-800 dark:text-neutral-200">
                      {v.size}
                    </td>
                    <td className="py-3 px-4 font-medium text-neutral-900 dark:text-neutral-100">
                      {formatPKR(Number(v.price))}
                    </td>
                    <td className="py-3 px-4 font-bold text-neutral-900 dark:text-neutral-100">
                      {v.stockQuantity}
                    </td>
                    <td className="py-3 px-4">{getStockHealthBadge(v.stockQuantity)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVariant(v);
                          setAdjustQuantity(0);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>Adjust</span>
                      </button>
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
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50/80 dark:bg-neutral-800/40 border-b border-neutral-200 dark:border-neutral-800 uppercase tracking-wider text-[11px] text-neutral-500 font-semibold">
                <tr>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Perfume & Size</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Change</th>
                  <th className="py-3 px-4">Balance After</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4 text-right">Logged By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {movements.map((m) => (
                  <tr
                    key={m.id}
                    className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/30 transition-colors"
                  >
                    <td className="py-3 px-4 text-neutral-500 font-mono text-[11px]">
                      {formatDate(m.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                        {m.variant.product.name}
                      </span>
                      <span className="text-[11px] text-neutral-500 block">
                        {m.variant.size}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border ${getMovementTypeBadge(
                          m.type
                        )}`}
                      >
                        {m.type}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-4 font-mono font-bold ${
                        m.quantityChange > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : m.quantityChange < 0
                          ? "text-red-600 dark:text-red-400"
                          : "text-neutral-500"
                      }`}
                    >
                      {m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-neutral-900 dark:text-neutral-100">
                      {m.quantityAfter} Units
                    </td>
                    <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 max-w-xs truncate">
                      {m.reason || m.referenceId || "Adjustment"}
                    </td>
                    <td className="py-3 px-4 text-right text-neutral-500 text-[11px]">
                      {m.performedBy?.name || m.performedBy?.email || "System"}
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
