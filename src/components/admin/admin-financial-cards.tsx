import { formatPKR } from "@/lib/format";
import { TrendingUp, CheckCircle2, Banknote, CreditCard } from "lucide-react";

interface AdminFinancialCardsProps {
  financials: {
    grossSales: number;
    paidRevenue: number;
    unpaidCodAmount: number;
    pendingIbftAmount: number;
  };
}

export function AdminFinancialCards({ financials }: AdminFinancialCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
      {/* 1. Total Sales */}
      <div className="group relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-br from-white via-neutral-50/60 to-white dark:from-[#161615] dark:via-[#131312] dark:to-[#0f0f0e] p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-gold/40 dark:hover:border-gold/30 transition-all duration-300">
        <div className="absolute top-0 right-0 w-24 h-24 bg-gold/5 dark:bg-gold/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform" />
        
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Gross Sales
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-2 font-sans tabular-nums">
              {formatPKR(financials.grossSales)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 dark:text-neutral-500 mt-1 flex items-center gap-1">
              <span>All active commissions</span>
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gold/10 dark:bg-gold/15 border border-gold/25 flex items-center justify-center shrink-0 text-gold-dark dark:text-gold shadow-xs group-hover:scale-105 transition-transform">
            <TrendingUp className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
      </div>

      {/* 2. Paid Revenue */}
      <div className="group relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-br from-white via-emerald-50/20 to-white dark:from-[#161615] dark:via-[#0f1712] dark:to-[#0f0f0e] p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-emerald-500/40 dark:hover:border-emerald-500/30 transition-all duration-300">
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Settled Revenue
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300 mt-2 font-sans tabular-nums">
              {formatPKR(financials.paidRevenue)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">
              Verified &amp; banked
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400 shadow-xs group-hover:scale-105 transition-transform">
            <CheckCircle2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
      </div>

      {/* 3. COD in Transit */}
      <div className="group relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-br from-white via-amber-50/20 to-white dark:from-[#161615] dark:via-[#19140a] dark:to-[#0f0f0e] p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-amber-500/40 dark:hover:border-amber-500/30 transition-all duration-300">
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 dark:bg-amber-500/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                COD In Dispatch
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-amber-700 dark:text-amber-300 mt-2 font-sans tabular-nums">
              {formatPKR(financials.unpaidCodAmount)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">
              Rider cash collection
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0 text-amber-600 dark:text-amber-400 shadow-xs group-hover:scale-105 transition-transform">
            <Banknote className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
      </div>

      {/* 4. Pending Bank Transfer */}
      <div className="group relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-br from-white via-blue-50/20 to-white dark:from-[#161615] dark:via-[#0c141c] dark:to-[#0f0f0e] p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-blue-500/40 dark:hover:border-blue-500/30 transition-all duration-300">
        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 dark:bg-blue-500/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Pending Transfer
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-blue-700 dark:text-blue-300 mt-2 font-sans tabular-nums">
              {formatPKR(financials.pendingIbftAmount)}
            </p>
            <p className="text-[10px] sm:text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">
              IBFT / JazzCash / Easypaisa
            </p>
          </div>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 border border-blue-500/25 flex items-center justify-center shrink-0 text-blue-600 dark:text-blue-400 shadow-xs group-hover:scale-105 transition-transform">
            <CreditCard className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
        </div>
      </div>
    </div>
  );
}
