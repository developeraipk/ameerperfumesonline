"use client";

import { useState, useTransition, useCallback } from "react";
import Link from "next/link";
import { formatPKR, formatDate, formatTime } from "@/lib/format";
import { toast } from "sonner";
import {
  Calendar,
  CalendarDays,
  ShoppingBag,
  TrendingUp,
  Package,
  PhoneCall,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  RefreshCw,
  CreditCard,
  Wallet,
  MapPin,
  ExternalLink,
  MessageCircle,
  Flame,
  ArrowRight,
  Check,
  Info,
  CalendarRange,
  Sparkles,
} from "lucide-react";

export interface DailyOrderItem {
  id: string;
  productName: string;
  variantSize: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface DailyOrderRecord {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  trackingNumber?: string | null;
  internalNotes?: string | null;
  customerNotes?: string | null;
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    city?: string;
    addressLine1?: string;
  } | null;
  user: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
  };
  items: DailyOrderItem[];
  transactionReference?: string | null;
}

export interface ActiveDateOption {
  date: string;
  orderCount: number;
}

export interface DailyReportData {
  dateRange: {
    mode: "single" | "range" | "all";
    selectedDate: string;
    startDate: string | null;
    endDate: string | null;
    todayDate: string;
    latestActiveDate: string;
    isAutoSelectedLatest: boolean;
    availableActiveDates: ActiveDateOption[];
  };
  summary: {
    totalOrders: number;
    activeOrdersCount: number;
    totalRevenue: number;
    totalPerfumesSold: number;
    averageOrderValue: number;
    pendingCalls: number;
    unansweredCalls: number;
    confirmedOrders: number;
    processingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
    cancelledCount: number;
    codOrdersCount: number;
    codRevenue: number;
    prepaidOrdersCount: number;
    prepaidRevenue: number;
  };
  topPerfumesSold: {
    productName: string;
    variantSize: string;
    quantitySold: number;
    revenue: number;
  }[];
  orders: DailyOrderRecord[];
}

interface DailyOrderAnalyticsProps {
  initialData: DailyReportData;
}

export function DailyOrderAnalytics({ initialData }: DailyOrderAnalyticsProps) {
  const [data, setData] = useState<DailyReportData>(initialData);
  const [selectedDate, setSelectedDate] = useState<string>(
    initialData.dateRange.selectedDate || new Date().toISOString().slice(0, 10)
  );
  const [filterMode, setFilterMode] = useState<"single" | "range" | "all">(
    initialData.dateRange.mode || "single"
  );
  const [rangeStart, setRangeStart] = useState<string>(
    initialData.dateRange.startDate?.slice(0, 10) || ""
  );
  const [rangeEnd, setRangeEnd] = useState<string>(
    initialData.dateRange.endDate?.slice(0, 10) || ""
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [, startTransition] = useTransition();

  // Helper to format today's date in local YYYY-MM-DD
  const getTodayDateStr = () => data.dateRange.todayDate || new Date().toISOString().slice(0, 10);

  const getRelativeDateStr = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };

  const formatDateSafe = (dateStr: string) => {
    if (!dateStr || dateStr === "all") return "All Time (All Orders)";
    if (dateStr.includes(" to ")) return dateStr;
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return formatDate(d);
    }
    return formatDate(dateStr);
  };

  const fetchDailyData = useCallback(async (params: {
    date?: string;
    startDate?: string;
    endDate?: string;
    mode?: "single" | "range" | "all";
  }) => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams();
      if (params.date) query.set("date", params.date);
      if (params.startDate) query.set("startDate", params.startDate);
      if (params.endDate) query.set("endDate", params.endDate);
      if (params.mode) query.set("mode", params.mode);

      const res = await fetch(`/api/admin/analytics/daily?${query.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to fetch daily orders report");
      }
      setData(json.data);
      if (json.data.dateRange.selectedDate) {
        setSelectedDate(json.data.dateRange.selectedDate);
      }
      if (json.data.dateRange.mode) {
        setFilterMode(json.data.dateRange.mode);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error loading orders";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate);
    setFilterMode("single");
    startTransition(() => {
      fetchDailyData({ date: newDate, mode: "single" });
    });
  };

  const handleSelectAllOrders = () => {
    setSelectedDate("all");
    setFilterMode("all");
    startTransition(() => {
      fetchDailyData({ date: "all", mode: "all" });
    });
  };

  const handleApplyRange = () => {
    if (!rangeStart || !rangeEnd) {
      toast.error("Please pick both start and end dates");
      return;
    }
    setFilterMode("range");
    startTransition(() => {
      fetchDailyData({ startDate: rangeStart, endDate: rangeEnd, mode: "range" });
    });
  };

  const cleanWhatsApp = (phone: string | null | undefined) => {
    if (!phone) return null;
    const clean = phone.replace(/[^0-9]/g, "");
    if (!clean) return null;
    return clean.startsWith("0")
      ? `92${clean.slice(1)}`
      : clean.startsWith("92")
      ? clean
      : `92${clean}`;
  };

  // Filter orders by search & status
  const filteredOrders = data.orders.filter((order) => {
    // Status Filter
    if (statusFilter !== "ALL") {
      if (statusFilter === "PENDING_CALL" && order.status !== "PENDING") return false;
      if (statusFilter === "CONFIRMED" && order.status !== "CONFIRMED") return false;
      if (statusFilter === "PROCESSING" && order.status !== "PROCESSING") return false;
      if (statusFilter === "SHIPPED" && order.status !== "SHIPPED") return false;
      if (statusFilter === "DELIVERED" && order.status !== "DELIVERED") return false;
      if (statusFilter === "CANCELLED" && order.status !== "CANCELLED") return false;
    }

    // Search query
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const orderNum = order.orderNumber.toLowerCase();
    const customerName = (order.shippingAddress?.fullName || order.user.name || "").toLowerCase();
    const phone = (order.shippingAddress?.phone || order.user.phone || "").toLowerCase();
    const city = (order.shippingAddress?.city || "").toLowerCase();
    const hasItem = order.items.some((i) => i.productName.toLowerCase().includes(q));

    return (
      orderNum.includes(q) ||
      customerName.includes(q) ||
      phone.includes(q) ||
      city.includes(q) ||
      hasItem
    );
  });

  const isToday = selectedDate === getTodayDateStr();
  const isAllTime = filterMode === "all" || selectedDate === "all";

  return (
    <div className="space-y-8 pb-16">
      {/* ================= HEADER & DATE CONTROLS ================= */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wider uppercase bg-gold/15 text-gold-dark dark:text-gold border border-gold/30">
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Executive Daily Intelligence</span>
              </span>
              {isToday && !isAllTime && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Today
                </span>
              )}
              {isAllTime && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                  <Sparkles className="w-3 h-3 text-purple-500" />
                  All-Time Cumulative
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif tracking-tight text-neutral-900 dark:text-neutral-100">
              Daily Orders &amp; Perfume Performance
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-2xl">
              Inspect exact orders, bottle volume sold, pending phone verifications, and fulfillment flow for any calendar day or date range.
            </p>
          </div>

          {/* Controls: Date Picker & Filter Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* All-Time Toggle */}
            <button
              type="button"
              onClick={handleSelectAllOrders}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 border ${
                isAllTime
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-black border-neutral-900 dark:border-white shadow-2xs"
                  : "border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:border-gold"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-gold" />
              <span>All Orders</span>
            </button>

            {/* Exact Single Date Picker */}
            <div className="relative flex items-center">
              <div className="absolute left-3 pointer-events-none text-neutral-400">
                <Calendar className="w-4 h-4" />
              </div>
              <input
                type="date"
                value={isAllTime ? "" : selectedDate.slice(0, 10)}
                onChange={(e) => {
                  if (e.target.value) handleDateChange(e.target.value);
                }}
                className="h-10 pl-9 pr-3 text-xs font-medium bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold cursor-pointer"
                title="Select any exact day"
              />
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => {
                if (isAllTime) {
                  handleSelectAllOrders();
                } else if (filterMode === "range") {
                  handleApplyRange();
                } else {
                  handleDateChange(selectedDate);
                }
              }}
              disabled={isLoading}
              title="Refresh Data"
              className="h-10 w-10 flex items-center justify-center rounded-xl border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-gold" : ""}`} />
            </button>
          </div>
        </div>

        {/* Quick Date Presets & Active Order Days */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/80">
          <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mr-1">
            Presets &amp; Active Days:
          </span>

          <button
            type="button"
            onClick={() => handleDateChange(getTodayDateStr())}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer border ${
              selectedDate === getTodayDateStr() && !isAllTime
                ? "bg-neutral-900 text-white dark:bg-white dark:text-black border-neutral-900 dark:border-white font-semibold"
                : "border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700"
            }`}
          >
            Today
          </button>

          <button
            type="button"
            onClick={() => handleDateChange(getRelativeDateStr(1))}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer border ${
              selectedDate === getRelativeDateStr(1) && !isAllTime
                ? "bg-neutral-900 text-white dark:bg-white dark:text-black border-neutral-900 dark:border-white font-semibold"
                : "border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700"
            }`}
          >
            Yesterday
          </button>

          {/* Dynamic Active Days from Database */}
          {data.dateRange.availableActiveDates?.map((item) => {
            const isSelected = selectedDate === item.date && !isAllTime;
            return (
              <button
                key={item.date}
                type="button"
                onClick={() => handleDateChange(item.date)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer border flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-gold text-black border-gold font-bold shadow-2xs"
                    : "border-gold/30 bg-gold/5 dark:bg-gold/10 text-neutral-800 dark:text-neutral-200 hover:border-gold"
                }`}
              >
                <span>{formatDateSafe(item.date)}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  isSelected
                    ? "bg-black text-white"
                    : "bg-gold/20 text-gold-dark dark:text-gold"
                }`}>
                  {item.orderCount} {item.orderCount === 1 ? "order" : "orders"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Range Picker Drawer */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/80 text-xs">
          <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1">
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Custom Span:</span>
          </span>

          <input
            type="date"
            value={rangeStart}
            onChange={(e) => setRangeStart(e.target.value)}
            className="h-8 px-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-800 dark:text-neutral-200"
            placeholder="From"
          />
          <span className="text-neutral-400">&rarr;</span>
          <input
            type="date"
            value={rangeEnd}
            onChange={(e) => setRangeEnd(e.target.value)}
            className="h-8 px-2 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-800 dark:text-neutral-200"
            placeholder="To"
          />
          <button
            type="button"
            onClick={handleApplyRange}
            className="h-8 px-3 rounded-lg text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-black hover:opacity-90 transition cursor-pointer"
          >
            Apply Span
          </button>
        </div>

        {/* Smart Notice Banner when displaying latest active day */}
        {data.dateRange.isAutoSelectedLatest && (
          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start sm:items-center gap-2">
              <Info className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-0" />
              <span>
                No customer orders were placed today ({formatDateSafe(data.dateRange.todayDate)}). Displaying latest active store day: <strong>{formatDateSafe(data.dateRange.selectedDate)}</strong> ({data.orders.length} orders).
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleDateChange(data.dateRange.todayDate)}
                className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 dark:text-amber-200 transition cursor-pointer"
              >
                View Today (0)
              </button>
              <button
                type="button"
                onClick={handleSelectAllOrders}
                className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-neutral-900 text-white dark:bg-white dark:text-black hover:opacity-90 transition cursor-pointer"
              >
                View All Orders
              </button>
            </div>
          </div>
        )}

        {/* Selected Date Indicator Banner */}
        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              Viewing Analytics for:
            </span>
            <span className="font-serif font-bold text-neutral-900 dark:text-neutral-100 text-sm">
              {formatDateSafe(selectedDate)}
            </span>
            <span className="text-[11px] text-neutral-400">
              &bull; Pakistan Standard Time (PKT)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              <Check className="w-3.5 h-3.5" />
              Direct MariaDB Synced
            </span>
          </div>
        </div>
      </div>

      {/* ================= PRIMARY KPI METRICS GRID ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Orders Placed */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
              Total Orders Placed
            </span>
            <div className="w-9 h-9 rounded-xl bg-gold/10 text-gold-dark dark:text-gold flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-sans font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
              {data.summary.totalOrders}
            </span>
            <span className="text-xs text-neutral-500">
              {data.summary.activeOrdersCount} active / {data.summary.cancelledCount} cancelled
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-500">
            <span>COD: <strong className="text-neutral-700 dark:text-neutral-300">{data.summary.codOrdersCount}</strong></span>
            <span>Prepaid: <strong className="text-neutral-700 dark:text-neutral-300">{data.summary.prepaidOrdersCount}</strong></span>
          </div>
        </div>

        {/* Metric 2: Gross Sales / Revenue */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
              Gross Daily Revenue
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-sans font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
              {formatPKR(data.summary.totalRevenue)}
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-500">
            <span>AOV: <strong className="text-neutral-700 dark:text-neutral-300">{formatPKR(data.summary.averageOrderValue)}</strong></span>
            <span>COD: <strong className="text-neutral-700 dark:text-neutral-300">{formatPKR(data.summary.codRevenue)}</strong></span>
          </div>
        </div>

        {/* Metric 3: Total Perfumes Sold (Bottles Count) */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
              Perfumes / Flacons Sold
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-sans font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
              {data.summary.totalPerfumesSold}
            </span>
            <span className="text-xs text-neutral-500">Bottles Delivered/Ordered</span>
          </div>
          <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-500">
            <span>Different Fragrances: <strong className="text-neutral-700 dark:text-neutral-300">{data.topPerfumesSold.length}</strong></span>
            <span className="text-purple-600 dark:text-purple-400 font-medium">Authentic Extrait</span>
          </div>
        </div>

        {/* Metric 4: Pending Super Admin Phone Verification */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
              Call Verification Queue
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <PhoneCall className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-sans font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
              {data.summary.pendingCalls}
            </span>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
              Awaiting Super Admin Call
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] text-neutral-500">
            <span>Unanswered: <strong className="text-amber-700 dark:text-amber-300">{data.summary.unansweredCalls}</strong></span>
            <span>Confirmed: <strong className="text-emerald-700 dark:text-emerald-300">{data.summary.confirmedOrders}</strong></span>
          </div>
        </div>
      </div>

      {/* ================= SECONDARY FULFILLMENT BREAKDOWN CARDS ================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider">
              Master Admin Packing
            </div>
            <div className="text-lg font-sans font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
              {data.summary.processingOrders}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider">
              Dispatched / Shipped
            </div>
            <div className="text-lg font-sans font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
              {data.summary.shippedOrders}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider">
              Delivered Orders
            </div>
            <div className="text-lg font-sans font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
              {data.summary.deliveredOrders}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3.5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <XCircle className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider">
              Cancelled Orders
            </div>
            <div className="text-lg font-sans font-bold tabular-nums text-neutral-900 dark:text-neutral-100">
              {data.summary.cancelledCount}
            </div>
          </div>
        </div>
      </div>

      {/* ================= PERFUMES SOLD ON THIS DAY ================= */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-serif font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Flame className="w-4 h-4 text-gold" />
              <span>Fragrance Flacons Sold on {formatDateSafe(selectedDate)}</span>
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Exact volume breakdown of perfumes and sizes ordered on this day.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
            {data.summary.totalPerfumesSold} Total Flacons
          </span>
        </div>

        {data.topPerfumesSold.length === 0 ? (
          <div className="text-center py-8 text-neutral-400 text-xs italic">
            No perfumes were ordered on this date.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
            {data.topPerfumesSold.map((perfume, idx) => (
              <div
                key={`${perfume.productName}-${perfume.variantSize}`}
                className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/40 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-gold/15 text-gold-dark dark:text-gold text-[11px] font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                      {perfume.productName}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Bottle Size: <span className="font-medium text-neutral-700 dark:text-neutral-300">{perfume.variantSize}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    {perfume.quantitySold} {perfume.quantitySold === 1 ? "bottle" : "bottles"}
                  </div>
                  <div className="text-[10px] text-gold font-medium">
                    {formatPKR(perfume.revenue)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ================= DETAILED ORDERS TABLE & LIST ================= */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-5">
        {/* Header & Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-serif font-bold text-neutral-900 dark:text-neutral-100">
              Orders Log ({filteredOrders.length} of {data.orders.length})
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Browse each individual order placed on {formatDateSafe(selectedDate)} with customer and dispatch details.
            </p>
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by order #, name, phone, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
            />
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none border-b border-neutral-100 dark:border-neutral-800">
          {[
            { id: "ALL", label: `All Orders (${data.orders.length})` },
            { id: "PENDING_CALL", label: `Pending Call (${data.summary.pendingCalls})` },
            { id: "CONFIRMED", label: `Confirmed (${data.summary.confirmedOrders})` },
            { id: "PROCESSING", label: `Packing (${data.summary.processingOrders})` },
            { id: "SHIPPED", label: `Dispatched (${data.summary.shippedOrders})` },
            { id: "DELIVERED", label: `Delivered (${data.summary.deliveredOrders})` },
            { id: "CANCELLED", label: `Cancelled (${data.summary.cancelledCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-neutral-900 dark:bg-white text-white dark:text-black font-semibold shadow-2xs"
                  : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Listing */}
        {filteredOrders.length === 0 ? (
          <div className="text-center py-16 bg-neutral-50/50 dark:bg-neutral-800/30 rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800">
            <ShoppingBag className="w-10 h-10 mx-auto text-neutral-300 dark:text-neutral-600 mb-3" />
            <h3 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
              No orders found
            </h3>
            <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto">
              {searchQuery
                ? `No orders matching "${searchQuery}" on ${formatDateSafe(selectedDate)}.`
                : `No orders recorded for ${formatDateSafe(selectedDate)}.`}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {!isToday && (
                <button
                  type="button"
                  onClick={() => handleDateChange(getTodayDateStr())}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-black hover:opacity-90 transition cursor-pointer"
                >
                  View Today
                </button>
              )}
              {data.dateRange.latestActiveDate && selectedDate !== data.dateRange.latestActiveDate && (
                <button
                  type="button"
                  onClick={() => handleDateChange(data.dateRange.latestActiveDate)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-gold text-black hover:opacity-90 transition cursor-pointer"
                >
                  View {formatDateSafe(data.dateRange.latestActiveDate)} Orders
                </button>
              )}
              <button
                type="button"
                onClick={handleSelectAllOrders}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              >
                View All Orders
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const waNumber = cleanWhatsApp(
                order.shippingAddress?.phone || order.user.phone
              );
              const waLink = waNumber
                ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
                    `Assalamu Alaikum ${
                      order.shippingAddress?.fullName || order.user.name || "Customer"
                    }, this is Ameer Perfumes regarding your order #${order.orderNumber}.`
                  )}`
                : null;

              return (
                <div
                  key={order.id}
                  className="p-4 sm:p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 hover:border-gold/40 transition bg-neutral-50/30 dark:bg-neutral-800/20 space-y-4"
                >
                  {/* Top Bar: Order Number, Time, Statuses */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-serif font-bold text-sm text-neutral-900 dark:text-neutral-100 hover:text-gold transition flex items-center gap-1.5"
                      >
                        <span>#{order.orderNumber}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
                      </Link>

                      <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400">
                        <Clock className="w-3 h-3" />
                        <span>{formatTime(order.createdAt)}</span>
                      </span>

                      {/* Payment Method Badge */}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-neutral-200/60 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                        {order.paymentMethod === "COD" ? (
                          <>
                            <Wallet className="w-3 h-3 text-gold" />
                            <span>COD</span>
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-3 h-3 text-blue-500" />
                            <span>IBFT / Bank</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Status Badges */}
                    <div className="flex items-center gap-2">
                      {/* Call Status Badge */}
                      {order.status === "PENDING" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          <PhoneCall className="w-3 h-3 animate-pulse" />
                          <span>Call Pending</span>
                        </span>
                      )}

                      {/* Order / Dispatch Status Badge */}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                          order.status === "CONFIRMED"
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                            : order.status === "PROCESSING"
                            ? "bg-blue-500/10 text-blue-600 border-blue-500/20"
                            : order.status === "SHIPPED"
                            ? "bg-indigo-500/10 text-indigo-600 border-indigo-500/20"
                            : order.status === "DELIVERED"
                            ? "bg-emerald-600/10 text-emerald-700 border-emerald-600/20"
                            : order.status === "CANCELLED"
                            ? "bg-red-500/10 text-red-600 border-red-500/20"
                            : "bg-neutral-100 text-neutral-700 border-neutral-200"
                        }`}
                      >
                        <span>{order.status}</span>
                      </span>

                      {/* Total Amount */}
                      <span className="font-serif font-bold text-sm text-neutral-900 dark:text-neutral-100 ml-2">
                        {formatPKR(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Middle Section: Customer & Address vs Perfumes Ordered */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 border-t border-neutral-100 dark:border-neutral-800/80 text-xs">
                    {/* Customer & Location */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                          {order.shippingAddress?.fullName || order.user.name || "Customer"}
                        </span>
                        {(order.shippingAddress?.phone || order.user.phone) && (
                          <span className="text-neutral-500 font-mono text-[11px]">
                            {order.shippingAddress?.phone || order.user.phone}
                          </span>
                        )}
                        {waLink && (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 text-[10px] font-semibold transition"
                            title="Open WhatsApp chat"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>

                      <div className="flex items-start gap-1.5 text-neutral-500 text-[11px]">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                        <span>
                          {order.shippingAddress?.city ? (
                            <strong className="text-neutral-700 dark:text-neutral-300">
                              {order.shippingAddress.city} &mdash;{" "}
                            </strong>
                          ) : null}
                          {order.shippingAddress?.addressLine1 || "No street address provided"}
                        </span>
                      </div>

                      {order.internalNotes && (
                        <div className="text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/20 px-2.5 py-1 rounded-lg border border-amber-200/50 dark:border-amber-900/30">
                          <strong>Note:</strong> {order.internalNotes}
                        </div>
                      )}
                    </div>

                    {/* Perfume Items */}
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-1">
                        Bottles in this Order ({order.items.reduce((s, i) => s + i.quantity, 0)})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {order.items.map((item) => (
                          <span
                            key={item.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-800 dark:text-neutral-200"
                          >
                            <span className="font-medium">{item.productName}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-100 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 font-semibold">
                              {item.variantSize}
                            </span>
                            <span className="font-bold text-gold">&times; {item.quantity}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Bottom link to view full order details */}
                  <div className="pt-2 flex items-center justify-end">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-gold flex items-center gap-1 transition"
                    >
                      <span>Open Order Detail Station</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
