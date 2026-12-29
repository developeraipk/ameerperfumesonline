"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPKR, formatDate } from "@/lib/format";
import { extractCodHandoverNote } from "@/lib/order-billing";
import { toast } from "sonner";
import {
  Banknote,
  HandCoins,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Loader2,
  ExternalLink,
  RotateCcw,
  Clock,
} from "lucide-react";

export interface MasterCodHisabRow {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  codAmount: number | null; // Strictly null for prepaid orders (no SA bank totals leaked)
  customerName: string;
  city: string;
  trackingNumber: string | null;
  internalNotes: string | null;
  codHandoverStatus: string;
  itemsSummary: string;
}

export interface MasterCodHisabData {
  range: string;
  summary: {
    codToCollectAmount: number;
    codToCollectCount: number;
    codSentPendingSaAmount: number;
    codSentPendingSaCount: number;
    codVerifiedBySaAmount: number;
    codVerifiedBySaCount: number;
    codTotalHandledAmount: number;
    codTotalHandledCount: number;
    prepaidZeroDueCount: number;
  };
  lists: {
    codToCollect: MasterCodHisabRow[];
    codSentPendingSa: MasterCodHisabRow[];
    codVerifiedBySa: MasterCodHisabRow[];
    prepaidZeroDue: MasterCodHisabRow[];
  };
}

type HisabTab = "to_collect" | "sent_to_sa" | "settled" | "prepaid_zero";

interface MasterAdminCodHisabViewProps {
  initialData: MasterCodHisabData;
}

export function MasterAdminCodHisabView({
  initialData,
}: MasterAdminCodHisabViewProps) {
  const router = useRouter();
  const [data, setData] = useState<MasterCodHisabData>(initialData);
  const [range, setRange] = useState(initialData.range || "all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<HisabTab>("to_collect");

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
      const res = await fetch(`/api/admin/cod-hisab?${qs.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to load COD hisab.");
        return;
      }
      setData(json.data);
      setRange(nextRange);
    } catch {
      toast.error("Network error while loading COD hisab.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCod = async (row: MasterCodHisabRow) => {
    const reference = window.prompt(
      `Submitting COD cash (${formatPKR(row.codAmount || 0)}) for #${row.orderNumber} to Super Admin.\nOptional cash slip / courier note:`,
      ""
    );
    if (reference === null) return;

    setBusyId(row.id);
    try {
      const res = await fetch(`/api/admin/orders/${row.id}/cod-handover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: reference.trim() || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to submit COD cash.");
        return;
      }
      toast.success(
        `Order #${row.orderNumber}: COD cash sent to Super Admin for verification!`
      );
      await loadRange(range, startDate, endDate);
      router.refresh();
    } catch {
      toast.error("Network error while submitting COD cash.");
    } finally {
      setBusyId(null);
    }
  };

  const { summary, lists } = data;
  const rows: MasterCodHisabRow[] =
    activeTab === "to_collect"
      ? lists.codToCollect
      : activeTab === "sent_to_sa"
      ? lists.codSentPendingSa
      : activeTab === "settled"
      ? lists.codVerifiedBySa
      : lists.prepaidZeroDue;

  return (
    <div className="space-y-6">
      {/* Date Range Filters */}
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
            title="Refresh COD hisab"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Master Admin Separate COD KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-amber-300/80 dark:border-amber-500/35 bg-amber-50/40 dark:bg-amber-950/20 p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                COD To Collect
              </p>
              <p className="text-2xl font-bold text-amber-900 dark:text-amber-200 mt-1.5 tabular-nums">
                {formatPKR(summary.codToCollectAmount)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">
                {summary.codToCollectCount} order{summary.codToCollectCount === 1 ? "" : "s"} pending collection
              </p>
            </div>
            <Banknote className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0" />
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/30 dark:bg-indigo-950/15 p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                Sent to Super Admin
              </p>
              <p className="text-2xl font-bold text-indigo-800 dark:text-indigo-200 mt-1.5 tabular-nums">
                {formatPKR(summary.codSentPendingSaAmount)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">
                {summary.codSentPendingSaCount} awaiting SA confirmation
              </p>
            </div>
            <HandCoins className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/15 p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Settled With SA (Paid)
              </p>
              <p className="text-2xl font-bold text-emerald-800 dark:text-emerald-200 mt-1.5 tabular-nums">
                {formatPKR(summary.codVerifiedBySaAmount)}
              </p>
              <p className="text-[11px] text-neutral-500 mt-1">
                {summary.codVerifiedBySaCount} verified by Super Admin
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
                Prepaid (Bill: Rs. 0)
              </p>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mt-1.5 tabular-nums">
                {summary.prepaidZeroDueCount}
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                Online payments handled by SA
              </p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-gold shrink-0" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
        {(
          [
            { id: "to_collect", label: `COD To Collect (${lists.codToCollect.length})` },
            { id: "sent_to_sa", label: `Sent to SA (${lists.codSentPendingSa.length})` },
            { id: "settled", label: `Settled / Verified (${lists.codVerifiedBySa.length})` },
            { id: "prepaid_zero", label: `Prepaid Rs. 0 (${lists.prepaidZeroDue.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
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

      {/* List */}
      <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] shadow-xs overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
            <Clock className="w-5 h-5 mx-auto mb-2 opacity-50" />
            No orders in this section for the selected date range.
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100 dark:divide-white/[0.06]">
            {rows.map((row) => {
              const note = extractCodHandoverNote(row.internalNotes);
              const isReturned = row.codHandoverStatus === "RETURNED_TO_MASTER";
              const busy = busyId === row.id;

              return (
                <li
                  key={row.id}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs hover:bg-neutral-50/70 dark:hover:bg-white/[0.02]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/admin/orders/${row.id}`}
                        className="font-mono font-bold text-neutral-900 dark:text-neutral-100 hover:underline inline-flex items-center gap-1"
                      >
                        {row.orderNumber}
                        <ExternalLink className="w-3 h-3 text-neutral-400" />
                      </Link>
                      {activeTab === "prepaid_zero" ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                          Bill Due: Rs. 0 (Online Paid to SA)
                        </span>
                      ) : (
                        <span className="font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                          {formatPKR(row.codAmount || 0)}
                        </span>
                      )}
                      {isReturned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/25">
                          <RotateCcw className="w-3 h-3" />
                          Returned by SA
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-neutral-100 dark:bg-white/10 text-[10px] font-semibold">
                        {row.status}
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
                    {note && activeTab !== "prepaid_zero" && (
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {note}
                      </p>
                    )}
                  </div>

                  {activeTab === "to_collect" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSubmitCod(row)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <HandCoins className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isReturned ? "Resubmit COD → SA" : "COD Received → Send to SA"}
                      </span>
                    </button>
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
