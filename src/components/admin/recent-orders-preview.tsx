"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { formatPKR, formatDate } from "@/lib/format";
import { Clock, ArrowRight, Eye, MapPin } from "lucide-react";
import { OrderStatus } from "@prisma/client";

export interface RecentOrderPreviewItem {
  id: string;
  orderNumber: string;
  createdAt: string | Date;
  status: OrderStatus;
  totalAmount: number;
  shippingAddress: Record<string, string> | null;
  user: {
    name: string | null;
    email: string;
    phone: string | null;
  };
  items: {
    productName: string;
    variantSize: string;
    quantity: number;
  }[];
}

interface RecentOrdersPreviewProps {
  orders: RecentOrderPreviewItem[];
  totalOrderCount: number;
}

export function RecentOrdersPreview({ orders, totalOrderCount }: RecentOrdersPreviewProps) {
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filteredOrders = useMemo(() => {
    if (statusFilter === "ALL") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "DELIVERED":
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
      case "SHIPPED":
        return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25";
      case "CANCELLED":
        return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25";
      case "PROCESSING":
        return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25";
      case "CONFIRMED":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25";
      default: // PENDING
        return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25";
    }
  };

  const getStatusLabel = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return "Awaiting Call";
      case "CONFIRMED":
        return "Confirmed";
      case "PROCESSING":
        return "Packaging";
      case "SHIPPED":
        return "Dispatched";
      case "DELIVERED":
        return "Delivered";
      case "CANCELLED":
        return "Cancelled";
      default:
        return status;
    }
  };

  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const confirmedCount = orders.filter((o) => o.status === "CONFIRMED").length;

  const getInitials = (name?: string | null) => {
    if (!name) return "AP";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] overflow-hidden shadow-xs">
      {/* Header with Title & View All */}
      <div className="p-4 sm:p-5 border-b border-neutral-200/80 dark:border-white/[0.06] flex items-center justify-between bg-neutral-50/50 dark:bg-white/[0.02]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gold/10 flex items-center justify-center text-gold">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
              Recent Commissions
            </h2>
            <p className="text-[10px] text-neutral-400">
              Showing {filteredOrders.length} of {orders.length} loaded
            </p>
          </div>
        </div>

        <Link
          href="/admin/orders"
          className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:text-gold dark:hover:text-gold flex items-center gap-1.5 transition-colors group"
        >
          <span>All Orders ({totalOrderCount})</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Modern Filter Pill Strip */}
      <div className="px-4 py-2.5 border-b border-neutral-100 dark:border-white/[0.05] flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar bg-neutral-50/30 dark:bg-black/10">
        <button
          type="button"
          onClick={() => setStatusFilter("ALL")}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
            statusFilter === "ALL"
              ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 shadow-xs"
              : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5"
          }`}
        >
          All ({orders.length})
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("PENDING")}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            statusFilter === "PENDING"
              ? "bg-amber-500 text-white shadow-xs"
              : "text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          <span>Awaiting Call ({pendingCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("CONFIRMED")}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            statusFilter === "CONFIRMED"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          <span>Confirmed ({confirmedCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("PROCESSING")}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
            statusFilter === "PROCESSING"
              ? "bg-purple-600 text-white shadow-xs"
              : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5"
          }`}
        >
          Packaging
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("SHIPPED")}
          className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
            statusFilter === "SHIPPED"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/5"
          }`}
        >
          Dispatched
        </button>
      </div>

      {/* Orders List */}
      <div className="divide-y divide-neutral-100 dark:divide-white/[0.04]">
        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center text-xs text-neutral-400 space-y-2">
            <p>No orders match the selected filter.</p>
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className="text-gold hover:underline font-semibold cursor-pointer"
            >
              Reset filter
            </button>
          </div>
        ) : (
          filteredOrders.map((ord) => {
            const shipping = ord.shippingAddress || {};
            const customerName = shipping.fullName || ord.user.name || "Customer";
            const city = shipping.city || "Pakistan";

            return (
              <div
                key={ord.id}
                className="p-4 hover:bg-neutral-50/70 dark:hover:bg-white/[0.02] transition-colors flex items-center justify-between gap-3 text-xs"
              >
                {/* Customer Initials & Details */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-white/5 border border-neutral-200/60 dark:border-white/10 flex items-center justify-center font-bold text-xs text-neutral-700 dark:text-neutral-300 shrink-0">
                    {getInitials(customerName)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="font-mono font-bold text-neutral-900 dark:text-neutral-100 hover:text-gold dark:hover:text-gold transition-colors text-xs"
                      >
                        {ord.orderNumber}
                      </Link>
                      <span className="text-[10px] text-neutral-400">
                        {formatDate(ord.createdAt)}
                      </span>
                    </div>

                    <div className="text-[11px] text-neutral-600 dark:text-neutral-400 mt-0.5 flex items-center gap-1.5 truncate">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-200">
                        {customerName}
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-0.5 text-neutral-500">
                        <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                        {city}
                      </span>
                    </div>

                    {/* Perfume items */}
                    <div className="text-[10.5px] text-neutral-400 mt-1 truncate">
                      {ord.items.map((i) => `${i.productName} (${i.variantSize}) × ${i.quantity}`).join(" · ")}
                    </div>
                  </div>
                </div>

                {/* Price & Status */}
                <div className="text-right shrink-0 space-y-1">
                  <span className="font-bold text-xs sm:text-sm text-neutral-900 dark:text-neutral-100 block font-sans tabular-nums">
                    {formatPKR(ord.totalAmount)}
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider border ${getStatusBadge(
                      ord.status
                    )}`}
                  >
                    {getStatusLabel(ord.status)}
                  </span>
                </div>

                {/* Quick View Button */}
                <div className="shrink-0 pl-1">
                  <Link
                    href={`/admin/orders/${ord.id}`}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-neutral-200 dark:border-white/10 hover:border-gold/40 hover:bg-gold/5 text-neutral-600 dark:text-neutral-300 hover:text-gold transition-all"
                    title="View order details"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
