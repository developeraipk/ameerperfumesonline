"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPKR, formatDate } from "@/lib/format";
import { extractCodHandoverNote } from "@/lib/order-billing";
import { useTeamPin } from "@/components/admin/team-pin-provider";
import { toast } from "sonner";
import {
  HandCoins,
  CheckCircle2,
  RotateCcw,
  Loader2,
  ExternalLink,
  ArrowRight,
} from "lucide-react";

export interface CodHandoverOrderItem {
  id: string;
  orderNumber: string;
  createdAt: string;
  totalAmount: number;
  internalNotes?: string | null;
  customerName: string;
  city: string;
  itemsSummary: string;
}

interface SuperAdminCodHandoverQueueProps {
  initialOrders: CodHandoverOrderItem[];
}

export function SuperAdminCodHandoverQueue({
  initialOrders,
}: SuperAdminCodHandoverQueueProps) {
  const router = useRouter();
  const { requestPin } = useTeamPin();
  const [orders, setOrders] = useState<CodHandoverOrderItem[]>(initialOrders);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o.id));
    }
  };

  const handleConfirm = async (orderIds: string[]) => {
    if (orderIds.length === 0) return;
    const isBatch = orderIds.length > 1;
    const totalVal = orders
      .filter((o) => orderIds.includes(o.id))
      .reduce((acc, o) => acc + o.totalAmount, 0);
    const authPin = await requestPin({
      title: isBatch
        ? `Confirm ${orderIds.length} COD Handovers Received`
        : "Confirm COD Cash Received",
      description: "Master Admin se COD cash wasool karke record mein PAID mark karein.",
      amountLabel: formatPKR(totalVal),
      confirmLabel: "Verify Cash Received",
    });
    if (!authPin) return;

    if (isBatch) setBatchBusy(true);
    else setBusyId(orderIds[0]);

    try {
      const res = await fetch("/api/admin/cod-handover/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", orderIds, ...authPin }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to confirm COD cash received.");
        return;
      }

      toast.success(
        json.data?.message || "COD cash verified and recorded as PAID."
      );
      setOrders((prev) => prev.filter((o) => !orderIds.includes(o.id)));
      setSelectedIds((prev) => prev.filter((id) => !orderIds.includes(id)));
      router.refresh();
    } catch {
      toast.error("Network error while confirming COD cash.");
    } finally {
      setBatchBusy(false);
      setBusyId(null);
    }
  };

  const handleReturn = async (order: CodHandoverOrderItem) => {
    const reason = prompt(
      `Why is COD handover for #${order.orderNumber} (${formatPKR(order.totalAmount)}) being returned to Master Admin?`,
      "Cash not received yet"
    );
    if (!reason?.trim()) return;

    const authPin = await requestPin({
      title: `Return COD Handover #${order.orderNumber}`,
      description: `Reason: ${reason.trim()}`,
      amountLabel: formatPKR(order.totalAmount),
      confirmLabel: "Return to Master",
    });
    if (!authPin) return;

    setBusyId(order.id);
    try {
      const res = await fetch("/api/admin/cod-handover/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "return",
          orderId: order.id,
          reason: reason.trim(),
          ...authPin,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to return COD handover.");
        return;
      }

      toast.warning(`Order #${order.orderNumber} returned to Master Admin.`);
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      setSelectedIds((prev) => prev.filter((id) => id !== order.id));
      router.refresh();
    } catch {
      toast.error("Network error while returning COD handover.");
    } finally {
      setBusyId(null);
    }
  };

  if (orders.length === 0) {
    return null;
  }

  const totalPendingAmount = orders.reduce((acc, o) => acc + o.totalAmount, 0);
  const selectedTotal = orders
    .filter((o) => selectedIds.includes(o.id))
    .reduce((acc, o) => acc + o.totalAmount, 0);

  return (
    <div className="rounded-2xl border border-amber-400/70 dark:border-amber-500/40 bg-white dark:bg-[#141413] overflow-hidden shadow-xs">
      <div className="px-5 py-4 border-b border-amber-200/80 dark:border-amber-500/20 bg-amber-50/70 dark:bg-amber-950/25 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/35 flex items-center justify-center text-amber-800 dark:text-amber-300">
            <HandCoins className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                COD Cash Handover Queue (From Master Admin)
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/30">
                {orders.length} Pending · {formatPKR(totalPendingAmount)}
              </span>
            </div>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5">
              Master Admin marked these COD orders collected. Verify cash received to finalize as PAID.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-600/40 bg-white dark:bg-white/5 hover:bg-amber-50 cursor-pointer"
          >
            {selectedIds.length === orders.length ? "Unselect All" : "Select All"}
          </button>

          {selectedIds.length > 0 && (
            <button
              type="button"
              disabled={batchBusy}
              onClick={() => void handleConfirm(selectedIds)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {batchBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>
                Confirm {selectedIds.length} Received ({formatPKR(selectedTotal)})
              </span>
            </button>
          )}

          <Link
            href="/admin/team-ledger"
            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900 dark:text-amber-300 hover:underline"
          >
            <span>Full Ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="divide-y divide-neutral-100 dark:divide-white/[0.06]">
        {orders.map((ord) => {
          const checked = selectedIds.includes(ord.id);
          const busy = busyId === ord.id || batchBusy;
          const note = extractCodHandoverNote(ord.internalNotes);

          return (
            <div
              key={ord.id}
              className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]"
            >
              <div className="flex items-start gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSelect(ord.id)}
                  className="mt-1 accent-emerald-600 cursor-pointer"
                  aria-label={`Select order ${ord.orderNumber}`}
                />
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/admin/orders/${ord.id}`}
                      className="font-mono font-bold text-neutral-900 dark:text-neutral-100 hover:underline inline-flex items-center gap-1"
                    >
                      {ord.orderNumber}
                      <ExternalLink className="w-3 h-3 text-neutral-400" />
                    </Link>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {formatPKR(ord.totalAmount)}
                    </span>
                    <span className="text-neutral-400">·</span>
                    <span className="text-neutral-600 dark:text-neutral-300 font-medium">
                      {ord.customerName} ({ord.city || "Pakistan"})
                    </span>
                    <span className="text-neutral-400 text-[11px]">
                      {formatDate(ord.createdAt)}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    {ord.itemsSummary}
                  </p>
                  {note && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                      Submitted Note: {note}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pl-6 lg:pl-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleReturn(ord)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-medium hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Return</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirm([ord.id])}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  {busyId === ord.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>Confirm Cash Received</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
