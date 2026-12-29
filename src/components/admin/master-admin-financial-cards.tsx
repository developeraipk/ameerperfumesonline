import Link from "next/link";
import { formatPKR } from "@/lib/format";
import { Truck, CheckCircle2, Banknote, HandCoins } from "lucide-react";

interface MasterAdminFinancialCardsProps {
  metrics: {
    activeDispatchCount: number;
    prepaidZeroDueCount: number;
    codToCollectAmount: number;
    codToCollectCount: number;
    codPendingHandoverAmount: number;
    codPendingHandoverCount: number;
  };
}

/**
 * Master Admin team financial summary — strictly hides Super Admin bank balances
 * and unconfirmed PENDING orders.
 */
export function MasterAdminFinancialCards({
  metrics,
}: MasterAdminFinancialCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
      <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-4 sm:p-5 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Active Dispatch Queue
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-50 mt-2 tabular-nums">
              {metrics.activeDispatchCount}
            </p>
            <p className="text-[10.5px] text-neutral-400 mt-1">
              Confirmed parcels to pack &amp; ship
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <Truck className="w-4 h-4" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/30 dark:bg-emerald-950/15 p-4 sm:p-5 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Prepaid (Bill: Rs. 0)
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-emerald-700 dark:text-emerald-300 mt-2 tabular-nums">
              {metrics.prepaidZeroDueCount}
            </p>
            <p className="text-[10.5px] text-neutral-500 dark:text-neutral-400 mt-1">
              Paid to Super Admin — collect Rs. 0
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      </div>

      <Link
        href="/admin/cod-hisab"
        className="rounded-2xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/30 dark:bg-amber-950/15 p-4 sm:p-5 shadow-xs hover:border-amber-400 transition-colors block"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              COD To Collect
            </p>
            <p className="text-xl sm:text-2xl font-bold text-amber-800 dark:text-amber-200 mt-2 tabular-nums">
              {formatPKR(metrics.codToCollectAmount)}
            </p>
            <p className="text-[10.5px] text-neutral-500 dark:text-neutral-400 mt-1">
              {metrics.codToCollectCount} COD parcel{metrics.codToCollectCount === 1 ? "" : "s"} pending collection
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
            <Banknote className="w-4 h-4" />
          </div>
        </div>
      </Link>

      <Link
        href="/admin/cod-hisab"
        className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-4 sm:p-5 shadow-xs hover:border-indigo-400 transition-colors block"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              COD Sent to SA
            </p>
            <p className="text-xl sm:text-2xl font-bold text-indigo-700 dark:text-indigo-300 mt-2 tabular-nums">
              {formatPKR(metrics.codPendingHandoverAmount)}
            </p>
            <p className="text-[10.5px] text-neutral-500 dark:text-neutral-400 mt-1">
              {metrics.codPendingHandoverCount} awaiting SA confirmation
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <HandCoins className="w-4 h-4" />
          </div>
        </div>
      </Link>
    </div>
  );
}
