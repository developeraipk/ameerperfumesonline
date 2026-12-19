import Link from "next/link";
import { formatPKR } from "@/lib/format";
import {
  TrendingUp,
  CheckCircle2,
  Banknote,
  CreditCard,
  HandCoins,
  ShieldCheck,
} from "lucide-react";

interface AdminFinancialCardsProps {
  financials: {
    grossSales: number;
    paidRevenue: number;
    unpaidCodAmount: number;
    pendingIbftAmount: number;
    superAdminBankReceived?: number;
    codWithCourierAmount?: number;
    codWithCourierCount?: number;
    codPendingHandoverAmount?: number;
    codPendingHandoverCount?: number;
    codReceivedBySaAmount?: number;
  };
}

export function AdminFinancialCards({ financials }: AdminFinancialCardsProps) {
  const saBankReceived = financials.superAdminBankReceived ?? financials.paidRevenue;
  const codPendingHandover = financials.codPendingHandoverAmount ?? 0;
  const codPendingHandoverCount = financials.codPendingHandoverCount ?? 0;
  const codVerifiedBySa = financials.codReceivedBySaAmount ?? 0;
  const codWithCourier = financials.codWithCourierAmount ?? financials.unpaidCodAmount;
  const codWithCourierCount = financials.codWithCourierCount ?? 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
      {/* 1. Gross Sales */}
      <div className="relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-br from-white via-neutral-50/60 to-white dark:from-[#161615] dark:via-[#131312] dark:to-[#0f0f0e] p-4 sm:p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Gross Sales
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-2 tabular-nums">
              {formatPKR(financials.grossSales)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 mt-1">
              All active Prepaid + COD orders
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gold/10 border border-gold/25 flex items-center justify-center shrink-0 text-gold">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 2. Super Admin Bank Received (Prepaid) */}
      <Link
        href="/admin/team-ledger"
        className="relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-br from-white via-emerald-50/20 to-white dark:from-[#161615] dark:via-[#0f1712] dark:to-[#0f0f0e] p-4 sm:p-5 shadow-xs hover:border-emerald-500/40 transition-all block"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                SA Bank (Prepaid)
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300 mt-2 tabular-nums">
              {formatPKR(saBankReceived)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 mt-1">
              Verified bank / wallet payments
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      </Link>

      {/* 3. Pending Prepaid Verification */}
      <div className="relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-br from-white via-blue-50/20 to-white dark:from-[#161615] dark:via-[#0c141c] dark:to-[#0f0f0e] p-4 sm:p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Pending Prepaid
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-blue-700 dark:text-blue-300 mt-2 tabular-nums">
              {formatPKR(financials.pendingIbftAmount)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 mt-1">
              Awaiting SA bank check
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center shrink-0 text-blue-600 dark:text-blue-400">
            <CreditCard className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 4. COD Pending Handover (Collected by Master Admin) */}
      <Link
        href="/admin/team-ledger"
        className={`relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-xs transition-all block ${
          codPendingHandoverCount > 0
            ? "border-amber-400 dark:border-amber-500/50 bg-amber-50/60 dark:bg-amber-950/25"
            : "border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413]"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  codPendingHandoverCount > 0 ? "bg-amber-500 animate-pulse" : "bg-neutral-400"
                }`}
              />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                COD Pending Handover
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-amber-800 dark:text-amber-200 mt-2 tabular-nums">
              {formatPKR(codPendingHandover)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
              {codPendingHandoverCount} order{codPendingHandoverCount === 1 ? "" : "s"} sent by Master Admin
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-700 dark:text-amber-300">
            <HandCoins className="w-4 h-4" />
          </div>
        </div>
      </Link>

      {/* 5. COD Verified & Received by Super Admin */}
      <Link
        href="/admin/team-ledger"
        className="relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-4 sm:p-5 shadow-xs hover:border-emerald-500/40 transition-all block"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                COD Received (SA)
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300 mt-2 tabular-nums">
              {formatPKR(codVerifiedBySa)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 mt-1">
              Finalized COD cash in SA record
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>
      </Link>

      {/* 6. COD With Courier (Uncollected) */}
      <Link
        href="/admin/team-ledger"
        className="relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-4 sm:p-5 shadow-xs hover:border-neutral-400 transition-all block"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-500" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
                COD With Courier
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 mt-2 tabular-nums">
              {formatPKR(codWithCourier)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 mt-1">
              {codWithCourierCount} confirmed order{codWithCourierCount === 1 ? "" : "s"} in transit
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-neutral-100 dark:bg-white/10 border border-neutral-200 dark:border-white/15 flex items-center justify-center shrink-0 text-neutral-600 dark:text-neutral-300">
            <Banknote className="w-4 h-4" />
          </div>
        </div>
      </Link>
    </div>
  );
}
