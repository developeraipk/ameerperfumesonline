"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPKR, formatDate } from "@/lib/format";
import { extractCodHandoverNote } from "@/lib/order-billing";
import { useTeamPin } from "@/components/admin/team-pin-provider";
import { toast } from "sonner";
import {
  CheckCircle2,
  HandCoins,
  Landmark,
  Banknote,
  Loader2,
  RefreshCw,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  Clock,
} from "lucide-react";

export interface TeamLedgerRow {
  id: string;
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  customerName: string;
  customerPhone: string;
  city: string;
  trackingNumber: string | null;
  transactionReference: string | null;
  paidAt: string | null;
  internalNotes: string | null;
  codHandoverStatus: string;
  itemsSummary: string;
}

export interface TeamLedgerData {
  range: string;
  summary: {
    grossSales: number;
    grossCount: number;
    prepaidReceivedAmount: number;
    prepaidReceivedCount: number;
    prepaidPendingAmount: number;
    prepaidPendingCount: number;
    codPendingHandoverAmount: number;
    codPendingHandoverCount: number;
    codVerifiedReceivedAmount: number;
    codVerifiedReceivedCount: number;
    codInDispatchAmount: number;
    codInDispatchCount: number;
    codAwaitingCallAmount: number;
    codAwaitingCallCount: number;
    totalVerifiedInSuperAdmin: number;
  };
  lists: {
    codPendingHandover: TeamLedgerRow[];
    prepaidReceived: TeamLedgerRow[];
    codVerifiedReceived: TeamLedgerRow[];
    codInDispatch: TeamLedgerRow[];
    prepaidPending: TeamLedgerRow[];
  };
}

type LedgerTab =
  | "cod_handover"
  | "prepaid_received"
  | "cod_received"
  | "cod_dispatch"
  | "prepaid_pending";

interface TeamLedgerViewProps {
  initialData: TeamLedgerData;
}

export function TeamLedgerView({ initialData }: TeamLedgerViewProps) {
  const router = useRouter();
  const { requestPin } = useTeamPin();
  const [data, setData] = useState<TeamLedgerData>(initialData);
  const [range, setRange] = useState(initialData.range || "all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<LedgerTab>(
    initialData.lists.codPendingHandover.length > 0
      ? "cod_handover"
      : "prepaid_received"
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);

  const loadRange = async (
    nextRange: string,
    customStart?: string,
    customEnd?: string
  ) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ range: nextRange });
      if (nextRange === "custom" && customStart && customEnd) {
        qs.set("startDate", customStart);
        qs.set("endDate", customEnd);
      }
      const res = await fetch(`/api/admin/team-ledger?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to load ledger.");
        return;
      }
      setData(json.data);
      setRange(nextRange);
      setSelectedIds([]);
    } catch {
      toast.error("Network error while loading ledger.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCod = async (orderIds: string[]) => {
    if (orderIds.length === 0) return;
    const totalVal = lists.codPendingHandover
      .filter((r) => orderIds.includes(r.id))
      .reduce((acc, r) => acc + r.totalAmount, 0);
    const authPin = await requestPin({
      title:
        orderIds.length > 1
          ? `Confirm ${orderIds.length} COD Receipts`
          : "Confirm COD Cash Received",
      description: "Master Admin se COD cash wasool karke record mein PAID finalize karein.",
      amountLabel: formatPKR(totalVal),
      confirmLabel: "Verify Cash Received",
    });
    if (!authPin) return;

    if (orderIds.length > 1) setBatchBusy(true);
    else setBusyId(orderIds[0]);

    try {
      const res = await fetch("/api/admin/cod-handover/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", orderIds, ...authPin }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to confirm COD receipt.");
        return;
      }
      toast.success(json.data?.message || "COD cash confirmed as PAID.");
      await loadRange(range, startDate, endDate);
      router.refresh();
    } catch {
      toast.error("Network error while confirming COD receipt.");
    } finally {
      setBusyId(null);
      setBatchBusy(false);
    }
  };

  const handleReturnCod = async (row: TeamLedgerRow) => {
    const reason = window.prompt(
      `Return COD handover for #${row.orderNumber} (${formatPKR(row.totalAmount)}) to Master Admin. Reason:`,
      "Cash not received yet"
    );
    if (!reason?.trim()) return;
    const authPin = await requestPin({
      title: `Return COD Handover #${row.orderNumber}`,
      description: `Reason: ${reason.trim()}`,
      amountLabel: formatPKR(row.totalAmount),
      confirmLabel: "Return to Master",
    });
    if (!authPin) return;

    setBusyId(row.id);
    try {
      const res = await fetch("/api/admin/cod-handover/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "return",
          orderId: row.id,
          reason: reason.trim(),
          ...authPin,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to return COD handover.");
        return;
      }
      toast.warning(`Order #${row.orderNumber} returned to Master Admin.`);
      await loadRange(range, startDate, endDate);
      router.refresh();
    } catch {
      toast.error("Network error while returning COD handover.");
    } finally {
      setBusyId(null);
    }
  };

  const { summary, lists } = data;
  const currentRows: TeamLedgerRow[] =
    activeTab === "cod_handover"
      ? lists.codPendingHandover
      : activeTab === "prepaid_received"
      ? lists.prepaidReceived
      : activeTab === "cod_received"
      ? lists.codVerifiedReceived
      : activeTab === "cod_dispatch"
      ? lists.codInDispatch
      : lists.prepaidPending;

  const selectedTotal = lists.codPendingHandover
    .filter((r) => selectedIds.includes(r.id))
    .reduce((acc, r) => acc + r.totalAmount, 0);

  return (
    <div className="space-y-6">
      {/* Range Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: "all", label: "All Time" },
              { id: "today", label: "Today" },
              { id: "7d", label: "Last 7 Days" },
              { id: "30d", label: "Last 30 Days" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={loading}
              onClick={() => void loadRange(opt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-50 ${
                range === opt.id
                  ? "bg-neutral-900 dark:bg-gold text-white dark:text-neutral-950 border-neutral-900 dark:border-gold"
                  : "bg-white dark:bg-[#141413] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-white/10 hover:border-gold/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141413]"
          />
          <span className="text-neutral-400">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-[#141413]"
          />
          <button
            type="button"
            disabled={loading || !startDate || !endDate}
            onClick={() => void loadRange("custom", startDate, endDate)}
            className="h-9 px-3 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 font-semibold disabled:opacity-40 cursor-pointer"
          >
            Apply
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadRange(range, startDate, endDate)}
            className="h-9 px-2.5 rounded-xl border border-neutral-200 dark:border-white/10 hover:bg-neutral-50 dark:hover:bg-white/5 cursor-pointer"
            title="Refresh ledger"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-emerald-300/80 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Total Verified In SA
              </p>
              <p className="text-2xl font-bold text-emerald-800 dark:text-emerald-200 mt-1.5 tabular-nums">
                {formatPKR(summary.totalVerifiedInSuperAdmin)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">
                Prepaid Bank + Verified COD
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
                SA Bank (Prepaid Paid)
              </p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-50 mt-1.5 tabular-nums">
                {formatPKR(summary.prepaidReceivedAmount)}
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                {summary.prepaidReceivedCount} verified order{summary.prepaidReceivedCount === 1 ? "" : "s"}
              </p>
            </div>
            <Landmark className="w-5 h-5 text-emerald-600 shrink-0" />
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-xs ${
            summary.codPendingHandoverCount > 0
              ? "border-amber-400 dark:border-amber-500/50 bg-amber-50/60 dark:bg-amber-950/25"
              : "border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                COD Pending Handover
              </p>
              <p className="text-2xl font-bold text-amber-800 dark:text-amber-200 mt-1.5 tabular-nums">
                {formatPKR(summary.codPendingHandoverAmount)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">
                {summary.codPendingHandoverCount} awaiting your receipt
              </p>
            </div>
            <HandCoins className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0" />
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
                COD Verified / With Courier
              </p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-50 mt-1.5 tabular-nums">
                {formatPKR(summary.codVerifiedReceivedAmount)}
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                With courier: {formatPKR(summary.codInDispatchAmount)} ({summary.codInDispatchCount})
              </p>
            </div>
            <Banknote className="w-5 h-5 text-gold shrink-0" />
          </div>
        </div>
      </div>

      {/* Ledger Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
        {(
          [
            {
              id: "cod_handover",
              label: `COD Pending Handover (${lists.codPendingHandover.length})`,
            },
            {
              id: "prepaid_received",
              label: `Prepaid Received (${lists.prepaidReceived.length})`,
            },
            {
              id: "cod_received",
              label: `COD Received (${lists.codVerifiedReceived.length})`,
            },
            {
              id: "cod_dispatch",
              label: `COD With Courier (${lists.codInDispatch.length})`,
            },
            {
              id: "prepaid_pending",
              label: `Prepaid Pending (${lists.prepaidPending.length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setSelectedIds([]);
            }}
            className={`px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap border transition cursor-pointer ${
              activeTab === tab.id
                ? "bg-neutral-900 dark:bg-gold text-white dark:text-neutral-950 border-neutral-900 dark:border-gold"
                : "bg-white dark:bg-[#141413] text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-white/10 hover:border-gold/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Ledger Table / List */}
      <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] shadow-xs overflow-hidden">
        {activeTab === "cod_handover" && lists.codPendingHandover.length > 0 && (
          <div className="px-5 py-3 border-b border-neutral-200/70 dark:border-white/[0.06] bg-amber-50/50 dark:bg-amber-950/20 flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={
                  selectedIds.length === lists.codPendingHandover.length &&
                  lists.codPendingHandover.length > 0
                }
                onChange={() =>
                  setSelectedIds(
                    selectedIds.length === lists.codPendingHandover.length
                      ? []
                      : lists.codPendingHandover.map((r) => r.id)
                  )
                }
                className="accent-emerald-600"
              />
              <span>Select all submitted COD handovers</span>
            </label>
            {selectedIds.length > 0 && (
              <button
                type="button"
                disabled={batchBusy}
                onClick={() => void handleConfirmCod(selectedIds)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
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
          </div>
        )}

        {currentRows.length === 0 ? (
          <div className="p-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
            <Clock className="w-5 h-5 mx-auto mb-2 opacity-50" />
            No orders in this section for the selected date range.
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-white/[0.06]">
            {currentRows.map((row) => {
              const handoverNote = extractCodHandoverNote(row.internalNotes);
              const busy = busyId === row.id || batchBusy;

              return (
                <li
                  key={row.id}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {activeTab === "cod_handover" && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(row.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(row.id)
                              ? prev.filter((x) => x !== row.id)
                              : [...prev, row.id]
                          )
                        }
                        className="mt-1 accent-emerald-600 cursor-pointer"
                      />
                    )}
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/admin/orders/${row.id}`}
                          className="font-mono font-bold text-neutral-900 dark:text-neutral-100 hover:underline inline-flex items-center gap-1"
                        >
                          {row.orderNumber}
                          <ExternalLink className="w-3 h-3 text-neutral-400" />
                        </Link>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatPKR(row.totalAmount)}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-white/10 text-[10px] font-semibold">
                          {row.paymentMethod} · {row.status}
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          {formatDate(row.createdAt)}
                        </span>
                      </div>
                      <p className="text-neutral-700 dark:text-neutral-300 font-medium">
                        {row.customerName}
                        {row.city ? ` (${row.city})` : ""} —{" "}
                        <span className="text-neutral-500 font-normal">
                          {row.itemsSummary}
                        </span>
                      </p>
                      {handoverNote && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-300">
                          {handoverNote}
                        </p>
                      )}
                      {row.transactionReference && row.paymentMethod !== "COD" && (
                        <p className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
                          TRX: {row.transactionReference}
                        </p>
                      )}
                    </div>
                  </div>

                  {activeTab === "cod_handover" && (
                    <div className="flex items-center gap-2 shrink-0 pl-6 lg:pl-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReturnCod(row)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Return</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleConfirmCod([row.id])}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {busyId === row.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Confirm Received</span>
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
