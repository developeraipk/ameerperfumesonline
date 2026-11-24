"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPKR, formatDate } from "@/lib/format";
import { toast } from "sonner";
import {
  ShoppingBag,
  PhoneCall,
  CheckCircle2,
  Users,
  Search,
  MessageSquare,
  XCircle,
  ExternalLink,
  Printer,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
  MapPin,
} from "lucide-react";
import { OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";

export interface WorkbenchOrderItem {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  trackingNumber?: string | null;
  customerNotes?: string | null;
  internalNotes?: string | null;
  transactionReference?: string | null;
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    city?: string;
    addressLine1?: string;
    addressLine2?: string;
    province?: string;
    postalCode?: string;
  } | null;
  user: {
    name: string | null;
    email: string;
    phone: string | null;
  };
  items: {
    id?: string;
    productName: string;
    variantSize: string;
    quantity: number;
  }[];
}

interface SuperAdminOrdersWorkbenchProps {
  initialOrders: WorkbenchOrderItem[];
  totalCustomers: number;
}

type FilterTab = "ALL" | "PENDING" | "PACKAGING" | "SHIPPED" | "DELIVERED";

const PAGE_SIZE = 10;

export function SuperAdminOrdersWorkbench({
  initialOrders,
  totalCustomers,
}: SuperAdminOrdersWorkbenchProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<WorkbenchOrderItem[]>(initialOrders);
  const [activeFilter, setActiveFilter] = useState<FilterTab>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Counts
  const pendingCount = orders.filter((o) => o.status === OrderStatus.PENDING).length;
  const packagingCount = orders.filter(
    (o) => o.status === OrderStatus.CONFIRMED || o.status === OrderStatus.PROCESSING
  ).length;
  const shippedCount = orders.filter((o) => o.status === OrderStatus.SHIPPED).length;
  const deliveredCount = orders.filter((o) => o.status === OrderStatus.DELIVERED).length;
  const totalOrdersCount = orders.length;

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (activeFilter === "PENDING" && o.status !== OrderStatus.PENDING) return false;
      if (
        activeFilter === "PACKAGING" &&
        o.status !== OrderStatus.CONFIRMED &&
        o.status !== OrderStatus.PROCESSING
      )
        return false;
      if (activeFilter === "SHIPPED" && o.status !== OrderStatus.SHIPPED) return false;
      if (activeFilter === "DELIVERED" && o.status !== OrderStatus.DELIVERED) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const customerName = (o.shippingAddress?.fullName || o.user.name || "").toLowerCase();
        const city = (o.shippingAddress?.city || "").toLowerCase();
        const phone = (o.shippingAddress?.phone || o.user.phone || "").toLowerCase();
        const tracking = (o.trackingNumber || "").toLowerCase();
        const ref = o.orderNumber.toLowerCase();
        return (
          ref.includes(q) ||
          customerName.includes(q) ||
          city.includes(q) ||
          phone.includes(q) ||
          tracking.includes(q)
        );
      }
      return true;
    });
  }, [orders, activeFilter, search]);

  // Paginated slice
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, currentPage]);

  const handleTabChange = (tab: FilterTab) => {
    setActiveFilter(tab);
    setPage(1);
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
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

  const formatPaymentMethod = (method: PaymentMethod) => {
    switch (method) {
      case "COD": return "COD";
      case "BANK_TRANSFER": return "Bank Transfer";
      case "JAZZCASH": return "JazzCash";
      case "EASYPAISA": return "Easypaisa";
      default: return String(method).replace(/_/g, " ");
    }
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "DELIVERED":
        return {
          dot: "bg-emerald-500",
          text: "Delivered",
          cls: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900",
        };
      case "SHIPPED":
        return {
          dot: "bg-blue-500",
          text: "In Transit",
          cls: "text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900",
        };
      case "CANCELLED":
        return {
          dot: "bg-red-400",
          text: "Not Confirmed",
          cls: "text-red-700 bg-red-50 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900",
        };
      case "PROCESSING":
        return {
          dot: "bg-amber-500",
          text: "Packaging",
          cls: "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
        };
      case "CONFIRMED":
        return {
          dot: "bg-blue-500",
          text: "Confirmed",
          cls: "text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900",
        };
      default:
        return {
          dot: "bg-amber-500 animate-pulse",
          text: "Pending Call",
          cls: "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
        };
    }
  };

  const handleConfirmOrder = async (order: WorkbenchOrderItem) => {
    try {
      setActionLoadingId(order.id);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CONFIRMED",
          internalNotes: "Verified via customer confirmation phone call by Super Admin",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to confirm order");
      toast.success(`Order #${order.orderNumber} confirmed!`);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: OrderStatus.CONFIRMED } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to confirm order");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelOrder = async (order: WorkbenchOrderItem) => {
    const reason = prompt(
      `Reason for not confirming order #${order.orderNumber}:`,
      "Not confirmed during customer phone verification call"
    );
    if (!reason?.trim()) return;
    try {
      setActionLoadingId(order.id);
      const res = await fetch(`/api/admin/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to cancel order");
      toast.info(`Order #${order.orderNumber} marked Not Confirmed.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: OrderStatus.CANCELLED } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update order");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleMarkDelivered = async (order: WorkbenchOrderItem) => {
    try {
      setActionLoadingId(order.id);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "DELIVERED" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to update status");
      toast.success(`Order #${order.orderNumber} marked as Delivered.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: OrderStatus.DELIVERED } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to mark delivered");
    } finally {
      setActionLoadingId(null);
    }
  };

  // ── Tab Definitions ───────────────────────────────────────────────────────
  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: "ALL", label: "All", count: totalOrdersCount },
    { key: "PENDING", label: "Pending Call", count: pendingCount },
    { key: "PACKAGING", label: "Packaging", count: packagingCount },
    { key: "SHIPPED", label: "With Courier", count: shippedCount },
    { key: "DELIVERED", label: "Delivered", count: deliveredCount },
  ];

  return (
    <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs">

      {/* ── Header: Modern Tabs + Search ──────────────────────────────── */}
      <div className="p-3 border-b border-neutral-200/80 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-neutral-50/50 dark:bg-neutral-900/50">
        
        {/* Filter Pills */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {tabs.map((t) => {
            const active = activeFilter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => handleTabChange(t.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold"
                    : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold ${
                    active
                      ? "bg-neutral-700 text-neutral-100 dark:bg-neutral-300 dark:text-neutral-900"
                      : "bg-neutral-200/70 dark:bg-neutral-800 text-neutral-500"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Search Box & Patrons */}
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search orders, customer, phone…"
              className="w-full h-8 pl-8 pr-7 text-xs bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <Link
            href="/admin/customers"
            className="hidden lg:flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            title="View Registered Customers"
          >
            <Users className="w-3.5 h-3.5 text-neutral-400" />
            <span>{totalCustomers}</span>
          </Link>
        </div>
      </div>

      {/* ── Modern Clean Rows Table with Zebra Striping (Alternating Row Colors) ── */}
      <div className="overflow-x-auto scrollbar-none">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-neutral-200/80 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-800/80 text-[11px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400 select-none">
              <th className="py-2.5 px-3 min-w-[190px] w-[24%]">Full Address</th>
              <th className="py-2.5 px-3 min-w-[140px] w-[18%]">Customer</th>
              <th className="py-2.5 px-3 min-w-[200px] w-[25%]">Ordered Perfumes</th>
              <th className="py-2.5 px-3 min-w-[125px] w-[14%]">Payment</th>
              <th className="py-2.5 px-3 min-w-[95px] w-[10%]">Status</th>
              <th className="py-2.5 px-3 min-w-[95px] w-[9%] text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200/60 dark:divide-neutral-800/60">
            {paginatedOrders.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-neutral-400 bg-white dark:bg-neutral-900">
                  <ShoppingBag className="w-6 h-6 mx-auto text-neutral-300 dark:text-neutral-600 mb-1.5" />
                  <p className="text-xs font-medium text-neutral-500">
                    {search ? `No orders found matching "${search}"` : "No orders in this category"}
                  </p>
                </td>
              </tr>
            ) : (
              paginatedOrders.map((ord, rowIndex) => {
                const customerName = ord.shippingAddress?.fullName || ord.user.name || "Customer";
                const phone = ord.shippingAddress?.phone || ord.user.phone || "";
                const city = ord.shippingAddress?.city || "Pakistan";
                const address1 = ord.shippingAddress?.addressLine1 || "";
                const address2 = ord.shippingAddress?.addressLine2 || "";
                const province = ord.shippingAddress?.province || "";
                const fullAddressString = [address1, address2, city, province].filter(Boolean).join(", ");
                const waPhone = cleanWhatsApp(phone);
                const isWorking = actionLoadingId === ord.id;
                const isPending = ord.status === OrderStatus.PENDING;
                const isShipped = ord.status === OrderStatus.SHIPPED;
                const statusBadge = getStatusBadge(ord.status);

                // Alternating row background colors (zebra striping)
                const isEvenRow = rowIndex % 2 === 1;
                const rowBg = isPending
                  ? isEvenRow
                    ? "bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-100/50 dark:hover:bg-amber-950/30"
                    : "bg-amber-50/20 dark:bg-amber-950/10 hover:bg-amber-100/40 dark:hover:bg-amber-950/25"
                  : isEvenRow
                  ? "bg-neutral-50/80 dark:bg-neutral-800/40 hover:bg-neutral-100/60 dark:hover:bg-neutral-800/70"
                  : "bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-850";

                return (
                  <tr
                    key={ord.id}
                    className={`transition-colors ${rowBg}`}
                  >
                    {/* 1. Full Delivery Address & Order Number */}
                    <td className="py-3 px-3.5 align-top">
                      <div className="space-y-1 min-w-[200px] max-w-[280px]">
                        {/* Street & House Address */}
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400 shrink-0 mt-0.5" />
                          <span
                            className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs leading-snug break-words"
                            title={fullAddressString}
                          >
                            {address1 || city}
                            {address2 ? `, ${address2}` : ""}
                          </span>
                        </div>

                        {/* City, Province, Country */}
                        <div className="text-[11px] text-neutral-500 pl-5">
                          {[city, province].filter(Boolean).join(", ")}
                        </div>

                        {/* Order Number & Date Tag */}
                        <div className="pl-5 pt-0.5 flex items-center gap-1.5 flex-wrap">
                          <Link
                            href={`/admin/orders/${ord.id}`}
                            className="font-mono text-[10px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 font-medium"
                          >
                            <span>{ord.orderNumber}</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </Link>
                          <span className="text-[10px] text-neutral-400">· {formatDate(ord.createdAt)}</span>
                        </div>

                        {ord.trackingNumber && (
                          <div className="pl-5">
                            <span className="inline-block font-mono text-[9px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 px-1 rounded">
                              #{ord.trackingNumber}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* 2. Customer Name, Phone & Email */}
                    <td className="py-3 px-3.5 whitespace-nowrap align-top">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100 block text-xs">
                        {customerName}
                      </span>
                      {phone ? (
                        <a
                          href={`tel:${phone}`}
                          className="font-mono text-[11px] text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white block mt-0.5"
                        >
                          {phone}
                        </a>
                      ) : (
                        <span className="text-[11px] text-neutral-400 block mt-0.5">No phone</span>
                      )}
                      {ord.user.email && (
                        <span className="text-[10px] text-neutral-400 block mt-0.5 truncate max-w-[150px]" title={ord.user.email}>
                          {ord.user.email}
                        </span>
                      )}
                    </td>

                    {/* 3. Ordered Perfumes — ALL items clearly displayed */}
                    <td className="py-3 px-3.5 align-top">
                      <div className="space-y-1.5 max-w-[280px]">
                        {ord.items.map((i, idx) => (
                          <div
                            key={i.id || idx}
                            className="flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded border shadow-2xs bg-white/80 dark:bg-neutral-850/80 border-neutral-200/70 dark:border-neutral-700/60"
                          >
                            <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate" title={i.productName}>
                              {i.productName}
                            </span>
                            <span className="text-[10px] font-mono text-neutral-600 dark:text-neutral-400 shrink-0 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.2 rounded border border-neutral-200/50 dark:border-neutral-700/50">
                              {i.variantSize} &times; {i.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>

                    {/* 4. Total & Payment */}
                    <td className="py-3 px-3.5 whitespace-nowrap align-top">
                      <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 block">
                        {formatPKR(ord.totalAmount)}
                      </span>
                      <span className="text-[10px] text-neutral-500 block mt-0.5 font-medium">
                        {formatPaymentMethod(ord.paymentMethod)}
                      </span>
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        <span
                          className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-semibold border ${
                            ord.paymentStatus === "PAID"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                              : "bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700"
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                        {ord.paymentMethod !== "COD" && (ord.transactionReference || ord.internalNotes) && (
                          <span
                            title={ord.internalNotes || `TID: ${ord.transactionReference}`}
                            className="inline-block px-1 py-0.2 rounded text-[9px] font-mono font-medium bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800 truncate max-w-[100px]"
                          >
                            TID: {ord.transactionReference ?? ord.internalNotes}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* 5. Status Badge */}
                    <td className="py-3 px-3.5 whitespace-nowrap align-top">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge.cls}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusBadge.dot}`} />
                        <span>{statusBadge.text}</span>
                      </span>
                    </td>

                    {/* 6. Action Controls */}
                    <td className="py-3 px-3.5 whitespace-nowrap align-top text-right">
                      <div className="flex items-center justify-end gap-1">
                        {isPending ? (
                          <>
                            {phone && (
                              <a
                                href={`tel:${phone}`}
                                title={`Call: ${phone}`}
                                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {waPhone && (
                              <a
                                href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                                  `Salam ${customerName}, this is Ameer Perfumes verifying your order #${ord.orderNumber} for ${formatPKR(ord.totalAmount)}. Please confirm dispatch to ${city}. Thank you!`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="WhatsApp Customer"
                                className="p-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 transition"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              disabled={isWorking}
                              onClick={() => handleConfirmOrder(ord)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50 cursor-pointer flex items-center gap-1 shadow-2xs"
                              title="Confirm Order"
                            >
                              {isWorking ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <PackageCheck className="w-3.5 h-3.5" />
                              )}
                              <span>Confirm</span>
                            </button>
                            <button
                              type="button"
                              disabled={isWorking}
                              onClick={() => handleCancelOrder(ord)}
                              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 dark:hover:bg-red-950/30 transition disabled:opacity-50 cursor-pointer"
                              title="Not Confirmed / Cancel"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : isShipped ? (
                          <button
                            type="button"
                            disabled={isWorking}
                            onClick={() => handleMarkDelivered(ord)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 text-xs font-medium transition cursor-pointer flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Delivered</span>
                          </button>
                        ) : null}

                        <Link
                          href={`/admin/orders/${ord.id}/invoice`}
                          target="_blank"
                          title="Print Customer Invoice"
                          className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          title="View Order Details"
                          className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Footer: Pagination & Count ─────────────────────────────────── */}
      <div className="px-3.5 py-2.5 border-t border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 bg-neutral-50/50 dark:bg-neutral-900/50">
        <div>
          <span>
            Showing{" "}
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {filteredOrders.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filteredOrders.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {filteredOrders.length}
            </span>{" "}
            orders
          </span>
        </div>

        {/* Prev / Next Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded border border-neutral-200 dark:border-neutral-700 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              title="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] px-1 font-medium">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded border border-neutral-200 dark:border-neutral-700 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              title="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
