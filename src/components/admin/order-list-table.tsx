"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPKR, formatDate } from "@/lib/format";
import { appendInternalNote, getOrderBillingSummary } from "@/lib/order-billing";
import { useTeamPin } from "@/components/admin/team-pin-provider";
import { toast } from "sonner";
import {
  Search,
  ExternalLink,
  Printer,
  PhoneCall,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Loader2,
  MapPin,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  PhoneOff,
  X,
  ShoppingBag,
} from "lucide-react";
import { OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";

export interface AdminOrderListItem {
  id: string;
  orderNumber: string;
  createdAt: string | Date;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  totalAmount: number | { toString(): string };
  trackingNumber?: string | null;
  transactionReference?: string | null;
  internalNotes?: string | null;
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
    id: string;
    productName: string;
    variantSize: string;
    quantity: number;
  }[];
}

interface OrderListTableProps {
  initialOrders: AdminOrderListItem[];
  userRole?: string;
  initialDayFilter?: string;
  initialStatusFilter?: string;
  initialPaymentFilter?: string;
  initialCustomDate?: string;
}

export function OrderListTable({
  initialOrders,
  userRole,
  initialStatusFilter,
  initialPaymentFilter,
}: OrderListTableProps) {
  const router = useRouter();
  const { requestPin } = useTeamPin();
  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter || "ALL");
  const [paymentFilter, setPaymentFilter] = useState<string>(initialPaymentFilter || "ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Filter orders locally
  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = statusFilter === "ALL" || o.status === statusFilter;
      const matchesPayment = paymentFilter === "ALL" || o.paymentStatus === paymentFilter;
      const q = search.trim().toLowerCase();
      if (!q) return matchesStatus && matchesPayment;

      const orderNumMatch = o.orderNumber.toLowerCase().includes(q);
      const trackingMatch = o.trackingNumber?.toLowerCase().includes(q) ?? false;
      const userNameMatch = o.user.name?.toLowerCase().includes(q) ?? false;
      const userEmailMatch = o.user.email.toLowerCase().includes(q);
      const userPhoneMatch = o.user.phone?.includes(q) ?? false;
      const recipientNameMatch = o.shippingAddress?.fullName?.toLowerCase().includes(q) ?? false;
      const addressMatch = o.shippingAddress?.addressLine1?.toLowerCase().includes(q) ?? false;
      const cityMatch = o.shippingAddress?.city?.toLowerCase().includes(q) ?? false;
      const provinceMatch = o.shippingAddress?.province?.toLowerCase().includes(q) ?? false;
      const shipPhoneMatch = o.shippingAddress?.phone?.includes(q) ?? false;
      const itemMatch = o.items.some((i) => i.productName.toLowerCase().includes(q));

      return (
        matchesStatus &&
        matchesPayment &&
        (orderNumMatch ||
          trackingMatch ||
          userNameMatch ||
          userEmailMatch ||
          userPhoneMatch ||
          recipientNameMatch ||
          addressMatch ||
          cityMatch ||
          provinceMatch ||
          shipPhoneMatch ||
          itemMatch)
      );
    });
  }, [orders, statusFilter, paymentFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const handleTabChange = (s: string) => {
    setStatusFilter(s);
    setCurrentPage(1);
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  const handlePaymentFilterChange = (val: string) => {
    setPaymentFilter(val);
    setCurrentPage(1);
  };

  // Super Admin: Confirm order on call (optionally mark Paid in SA bank OR convert unpaid prepaid to COD)
  const handleConfirmOrder = async (
    order: AdminOrderListItem,
    options?: { markAsPaid?: boolean; convertToCod?: boolean }
  ) => {
    const markAsPaid = Boolean(options?.markAsPaid);
    const convertToCod = Boolean(options?.convertToCod);
    let authPin: { teamPin: string; teamMemberId?: string } = { teamPin: "" };
    if (userRole === "SUPER_ADMIN") {
      const resPin = await requestPin({
        title: convertToCod
          ? `Convert #${order.orderNumber} to COD`
          : markAsPaid
          ? `Paid & Confirm #${order.orderNumber}`
          : `Confirm Order #${order.orderNumber}`,
        description: "Apna personal T-PIN enter karein taake action aap ke naam par record ho.",
        amountLabel: formatPKR(Number(order.totalAmount)),
        confirmLabel: convertToCod ? "Convert to COD" : markAsPaid ? "Paid & Confirm" : "Confirm Order",
      });
      if (!resPin) return;
      authPin = resPin;
    }

    try {
      setUpdatingId(order.id);
      const nextNotes = appendInternalNote(
        order.internalNotes,
        convertToCod
          ? "CALL_CONFIRMED: Converted to COD by Super Admin"
          : markAsPaid
          ? "CALL_CONFIRMED & PAYMENT_VERIFIED (PAID in Super Admin Bank)"
          : "Verified via customer confirmation phone call by Super Admin"
      );

      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: OrderStatus.CONFIRMED,
          internalNotes: nextNotes,
          ...(markAsPaid ? { markAsPaid: true } : {}),
          ...(convertToCod ? { convertToCod: true } : {}),
          ...(userRole === "SUPER_ADMIN" ? authPin : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to confirm order");
      }

      const actorName = data.data?.actor?.name ? ` (${data.data.actor.name})` : "";
      const willBePaid = !convertToCod && (markAsPaid || order.paymentStatus === PaymentStatus.PAID);
      toast.success(
        convertToCod
          ? `Order #${order.orderNumber} converted to COD${actorName} & sent to Master Admin!`
          : willBePaid
          ? `Order #${order.orderNumber} marked PAID${actorName} (Rs. 0 due) and sent to Master Admin!`
          : `Order #${order.orderNumber} confirmed${actorName}! Sent to Master Admin for packaging.`
      );
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: OrderStatus.CONFIRMED,
                internalNotes: nextNotes,
                ...(convertToCod
                  ? { paymentMethod: PaymentMethod.COD, paymentStatus: PaymentStatus.UNPAID }
                  : markAsPaid
                  ? { paymentStatus: PaymentStatus.PAID }
                  : {}),
              }
            : o
        )
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to confirm order";
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  // Super Admin: Mark order not confirmed / rejected on customer call
  const handleCancelOrder = async (orderId: string, orderNumber: string) => {
    const reason = prompt(
      `Please state reason why order #${orderNumber} is not confirmed (e.g. Patron cancelled on call / Invalid phone / Unanswered):`,
      "Not confirmed during customer phone verification call"
    );
    if (!reason?.trim()) return;

    let authPin: { teamPin: string; teamMemberId?: string } = { teamPin: "" };
    if (userRole === "SUPER_ADMIN") {
      const resPin = await requestPin({
        title: `Cancel Order #${orderNumber}`,
        description: `Reason: ${reason.trim()}`,
        confirmLabel: "Cancel Order",
      });
      if (!resPin) return;
      authPin = resPin;
    }

    try {
      setUpdatingId(orderId);
      const res = await fetch(`/api/admin/orders/${orderId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim(), ...(userRole === "SUPER_ADMIN" ? authPin : {}) }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to cancel order");
      }

      const actorName = data.data?.actor?.name ? ` by ${data.data.actor.name}` : "";
      toast.info(`Order #${orderNumber} cancelled${actorName}.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: OrderStatus.CANCELLED } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update order";
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  // Super Admin: Mark customer phone call as Not Attended (unanswered / busy)
  const handleMarkNotAttended = async (orderId: string, orderNumber: string) => {
    try {
      setUpdatingId(orderId);
      const timeStr = new Date().toLocaleTimeString("en-PK", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const noteEntry = `[Call Not Attended at ${timeStr}]`;
      const currentOrder = orders.find((o) => o.id === orderId);
      const updatedNotes = currentOrder?.internalNotes
        ? `${currentOrder.internalNotes} | ${noteEntry}`
        : noteEntry;

      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          internalNotes: updatedNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to log call attempt");
      }

      toast.warning(`Order #${orderNumber}: Customer call logged as Not Attended.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, internalNotes: updatedNotes } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record call note";
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  // Direct Status Dropdown Selector Handler
  const handleDirectStatusChange = async (
    orderId: string,
    orderNumber: string,
    newStatus: OrderStatus
  ) => {
    const currentOrder = orders.find((o) => o.id === orderId);
    if (!currentOrder || currentOrder.status === newStatus) return;

    if (newStatus === OrderStatus.CANCELLED) {
      const confirmed = window.confirm(
        `Are you sure you want to cancel order #${orderNumber}? This will restore product inventory and cancel applied discounts.`
      );
      if (!confirmed) return;

      try {
        setUpdatingId(orderId);
        const res = await fetch(`/api/admin/orders/${orderId}/cancel`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: "Cancelled by admin via table status dropdown",
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error?.message || "Failed to cancel order");
        }

        toast.info(`Order #${orderNumber} marked Not Confirmed (Cancelled).`);
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: OrderStatus.CANCELLED } : o))
        );
        router.refresh();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to cancel order";
        toast.error(msg);
      } finally {
        setUpdatingId(null);
      }
      return;
    }

    try {
      setUpdatingId(orderId);
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update order status");
      }

      toast.success(`Order #${orderNumber} status changed to ${getStatusDisplay(newStatus)}.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  // Memoized count for each status tab
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: orders.length,
      PENDING: 0,
      CONFIRMED: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };
    for (const ord of orders) {
      if (counts[ord.status] !== undefined) {
        counts[ord.status] += 1;
      }
    }
    return counts;
  }, [orders]);

  const getStatusDisplay = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return "Pending Call";
      case "CONFIRMED":
        return "Confirmed";
      case "PROCESSING":
        return "In Packaging";
      case "SHIPPED":
        return "With Courier";
      case "DELIVERED":
        return "Delivered";
      case "CANCELLED":
        return "Not Confirmed";
      default:
        return status;
    }
  };

  const getStatusDot = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return "bg-amber-500";
      case "CONFIRMED":
        return "bg-blue-500";
      case "PROCESSING":
        return "bg-purple-500";
      case "SHIPPED":
        return "bg-indigo-500";
      case "DELIVERED":
        return "bg-emerald-500";
      case "CANCELLED":
        return "bg-red-500";
      case "RETURNED":
        return "bg-amber-600";
      default:
        return "bg-neutral-500";
    }
  };

  const cleanWhatsApp = (phone: string | null) => {
    if (!phone) return null;
    const clean = phone.replace(/[^0-9]/g, "");
    if (!clean) return null;
    return clean.startsWith("0") ? `92${clean.slice(1)}` : clean.startsWith("92") ? clean : `92${clean}`;
  };

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "DELIVERED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900";
      case "SHIPPED":
        return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900";
      case "CANCELLED":
        return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900";
      case "PROCESSING":
        return "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-900";
      case "CONFIRMED":
        return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900";
      case "RETURNED":
        return "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800";
      case "REFUNDED":
        return "bg-neutral-100 text-neutral-700 border-neutral-300 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700";
      default: // PENDING
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800";
    }
  };

  const getPaymentStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case "PAID":
        return "text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800";
      case "FAILED":
        return "text-red-700 bg-red-50 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800";
      default:
        return "text-neutral-600 bg-neutral-100 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700";
    }
  };

  return (
    <div className="space-y-3.5">
      {/* ── Filters and Search Bar ──────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center justify-between">
        {/* Status Tabs with clean counters */}
        <div className="flex items-center gap-1.5 bg-neutral-100/90 dark:bg-neutral-800/80 p-1.5 rounded-xl border border-neutral-200/80 dark:border-neutral-700/60 overflow-x-auto scrollbar-none">
          {(
            userRole !== "SUPER_ADMIN"
              ? (["ALL", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const)
              : (["ALL", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const)
          ).map((s) => {
            const count = s === "ALL" ? orders.length : (statusCounts[s] ?? 0);
            const isActive = statusFilter === s;
            const label = s === "ALL" ? "All Orders" : s;

            return (
              <button
                key={s}
                type="button"
                onClick={() => handleTabChange(s)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer flex items-center gap-2 select-none ${
                  isActive
                    ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs font-semibold"
                    : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/50 dark:hover:bg-neutral-700/50 font-medium"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-mono font-bold rounded-full tabular-nums leading-none transition-colors ${
                    isActive
                      ? s === "PENDING"
                        ? "bg-amber-500 text-white dark:bg-amber-400 dark:text-neutral-950 shadow-2xs"
                        : "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-2xs"
                      : s === "PENDING" && count > 0
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/60"
                      : "bg-neutral-200/80 text-neutral-700 dark:bg-neutral-700/80 dark:text-neutral-300"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Payment Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={paymentFilter}
            onChange={(e) => handlePaymentFilterChange(e.target.value)}
            className="h-9 px-2.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-800 dark:text-neutral-200 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition"
          >
            <option value="ALL">Payment: All</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PENDING">Pending Verification</option>
            <option value="PAID">Paid</option>
          </select>

          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search address, order #, phone..."
              className="w-full h-9 pl-8 pr-7 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition"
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
        </div>
      </div>

      {/* ── Orders Table: 100% Responsive, Zero Horizontal Overflow ───── */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-neutral-100/80 dark:bg-neutral-800/80 border-b border-neutral-200/80 dark:border-neutral-800 uppercase tracking-wider text-[11px] text-neutral-600 dark:text-neutral-400 font-semibold select-none">
              <tr>
                <th className="py-2.5 px-3 min-w-[180px] w-[22%]">Full Address</th>
                <th className="py-2.5 px-3 min-w-[140px] w-[18%]">Customer</th>
                <th className="py-2.5 px-3 min-w-[200px] w-[25%]">Ordered Perfumes</th>
                <th className="py-2.5 px-3 min-w-[125px] w-[13%]">Payment</th>
                <th className="py-2.5 px-3 min-w-[130px] w-[13%]">Status</th>
                <th className="py-2.5 px-3 min-w-[95px] w-[9%] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/60 dark:divide-neutral-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-500 bg-white dark:bg-neutral-900">
                    <ShoppingBag className="w-6 h-6 mx-auto text-neutral-300 dark:text-neutral-600 mb-1.5" />
                    <p className="text-xs font-medium text-neutral-500">
                      {search ? `No orders found matching "${search}"` : "No matching orders found."}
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
                  const isPending = ord.status === OrderStatus.PENDING;

                  // Alternating row zebra striping (two different row background colors)
                  const isEvenRow = rowIndex % 2 === 1;
                  const rowBg = isPending
                    ? isEvenRow
                      ? "bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-100/50 dark:hover:bg-amber-950/30"
                      : "bg-amber-50/20 dark:bg-amber-950/10 hover:bg-amber-100/40 dark:hover:bg-amber-950/25"
                    : isEvenRow
                    ? "bg-neutral-50/80 dark:bg-neutral-800/40 hover:bg-neutral-100/60 dark:hover:bg-neutral-800/70"
                    : "bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-850";

                  return (
                    <tr key={ord.id} className={`transition-colors ${rowBg}`}>
                      {/* 1. Full Delivery Address with Order Ref & Date */}
                      <td className="py-2.5 px-3 align-top">
                        <div className="space-y-0.5">
                          {/* Street & House Address */}
                          <div className="flex items-start gap-1">
                            <MapPin className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400 shrink-0 mt-0.5" />
                            <span
                              className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs leading-snug break-words"
                              title={fullAddressString}
                            >
                              {address1 || city}
                              {address2 ? `, ${address2}` : ""}
                            </span>
                          </div>

                          {/* City, Province */}
                          <div className="text-[11px] text-neutral-500 pl-4.5">
                            {[city, province].filter(Boolean).join(", ")}
                          </div>

                          {/* Order Number & Date Link */}
                          <div className="pl-4.5 pt-0.5 flex items-center gap-1.5 flex-wrap">
                            <Link
                              href={`/admin/orders/${ord.id}`}
                              className="font-mono text-[10px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 font-medium"
                              title="Click to view full order details"
                            >
                              <span>{ord.orderNumber}</span>
                              <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                            </Link>
                            <span className="text-[10px] text-neutral-400">· {formatDate(ord.createdAt)}</span>
                          </div>

                          {ord.trackingNumber && (
                            <div className="pl-4.5">
                              <span className="inline-block font-mono text-[9px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 px-1 rounded">
                                #{ord.trackingNumber}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 2. Customer Name, Phone & Quick Call/WhatsApp */}
                      <td className="py-2.5 px-3 align-top">
                        <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs block truncate" title={customerName}>
                          {customerName}
                        </span>
                        {phone ? (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] font-mono text-neutral-600 dark:text-neutral-300">
                              {phone}
                            </span>
                            <div className="flex items-center gap-1">
                              <a
                                href={`tel:${phone}`}
                                title={`Call ${customerName}: ${phone}`}
                                className="p-1 rounded bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 transition-colors"
                              >
                                <PhoneCall className="w-3 h-3" />
                              </a>
                              {waPhone && (
                                <a
                                  href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                                    `Salam ${customerName}, this is Ameer Perfumes regarding your order #${ord.orderNumber}.`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`WhatsApp ${phone}`}
                                  className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 transition-colors"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-neutral-400 block mt-0.5">
                            No phone
                          </span>
                        )}
                        {ord.user.email && (
                          <span className="text-[10px] text-neutral-400 block mt-0.5 truncate max-w-[130px]" title={ord.user.email}>
                            {ord.user.email}
                          </span>
                        )}
                      </td>

                      {/* 3. Ordered Perfumes (Displays 1, 2, 3 or more perfumes cleanly) */}
                      <td className="py-2.5 px-3 align-top">
                        <div className="space-y-1">
                          {ord.items.map((i) => (
                            <div
                              key={i.id}
                              className="flex items-center justify-between gap-1.5 px-2 py-0.5 rounded-md bg-neutral-100/80 dark:bg-neutral-800/60 border border-neutral-200/60 dark:border-neutral-700/50 text-[11px]"
                            >
                              <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate" title={i.productName}>
                                {i.productName}
                              </span>
                              <span className="text-[10px] font-mono text-neutral-600 dark:text-neutral-400 shrink-0 bg-white dark:bg-neutral-900 px-1 py-0.2 rounded border border-neutral-200/50 dark:border-neutral-700/50">
                                {i.variantSize} &times; {i.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* 4. Payment & Total Combined (Eliminates horizontal overflow) */}
                      <td className="py-2.5 px-3 whitespace-nowrap align-top">
                        {(() => {
                          const billing = getOrderBillingSummary({
                            paymentMethod: ord.paymentMethod,
                            paymentStatus: ord.paymentStatus,
                            totalAmount: ord.totalAmount,
                            internalNotes: ord.internalNotes,
                          });
                          return (
                            <>
                              {billing.isPaid ? (
                                <>
                                  <span className="font-bold text-xs text-emerald-700 dark:text-emerald-400 block">
                                    Due: Rs. 0
                                  </span>
                                  <span className="text-[10px] text-neutral-400 block mt-0.5">
                                    Paid: {formatPKR(billing.orderTotal)}
                                  </span>
                                </>
                              ) : billing.codHandoverStatus === "COLLECTED_PENDING_SA" ? (
                                <>
                                  <span className="font-bold text-xs text-indigo-700 dark:text-indigo-400 block">
                                    Sent to SA
                                  </span>
                                  <span className="text-[10px] text-neutral-500 block mt-0.5">
                                    {formatPKR(billing.orderTotal)}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 block">
                                    {formatPKR(billing.amountDue)}
                                  </span>
                                  <span className="text-[10px] text-neutral-500 block mt-0.5 font-medium">
                                    {billing.isCod ? "Collect (COD)" : billing.methodLabel}
                                  </span>
                                </>
                              )}
                              <div className="flex items-center gap-1 mt-1 flex-wrap">
                                <span
                                  className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-semibold border ${getPaymentStatusBadge(
                                    ord.paymentStatus
                                  )}`}
                                >
                                  {ord.paymentStatus}
                                </span>
                                {ord.paymentMethod !== "COD" && ord.transactionReference && (
                                  <span
                                    title={`Customer Transfer TID: ${ord.transactionReference}`}
                                    className="inline-block px-1 py-0.2 rounded text-[9px] font-mono font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800 truncate max-w-[80px]"
                                  >
                                    TID: {ord.transactionReference}
                                  </span>
                                )}
                              </div>
                            </>
                          );
                        })()}
                      </td>

                      {/* 5. Order Status & Verification / Fulfillment Controls */}
                      <td className="py-2.5 px-3 whitespace-nowrap align-top">
                        <div className="space-y-1.5">
                          {userRole === "SUPER_ADMIN" ? (
                            /* ── Super Admin Customer Phone Call Verification ── */
                            ord.status === "PENDING" ? (
                              <div className="space-y-1.5">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 shadow-2xs">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                  <span>Pending Call</span>
                                </span>

                                {/* Call Attempt Indicator */}
                                {ord.internalNotes?.includes("[Call Not Attended") && (
                                  <div className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                                    <PhoneOff className="w-2.5 h-2.5 shrink-0" />
                                    <span>
                                      Not Attended (
                                      {(ord.internalNotes.match(/\[Call Not Attended/g) || []).length}x)
                                    </span>
                                  </div>
                                )}

                                {/* Dedicated Super Admin Call Verification Actions */}
                                <div className="flex items-center gap-1 flex-wrap pt-0.5">
                                  {ord.paymentMethod !== "COD" && ord.paymentStatus !== "PAID" ? (
                                    <button
                                      type="button"
                                      disabled={updatingId === ord.id}
                                      onClick={() => handleConfirmOrder(ord, { markAsPaid: true })}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                                      title="Mark payment Paid in SA Bank (Rs. 0 bill due) and send to Master Admin"
                                    >
                                      {updatingId === ord.id ? (
                                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                      ) : (
                                        <CheckCircle2 className="w-2.5 h-2.5" />
                                      )}
                                      <span>Paid &amp; Confirm</span>
                                    </button>
                                  ) : null}

                                  <button
                                    type="button"
                                    disabled={updatingId === ord.id}
                                    onClick={() =>
                                      handleConfirmOrder(
                                        ord,
                                        ord.paymentMethod !== "COD" && ord.paymentStatus !== "PAID"
                                          ? { convertToCod: true }
                                          : undefined
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-50 ${
                                      ord.paymentMethod !== "COD" && ord.paymentStatus !== "PAID"
                                        ? "border border-amber-300 dark:border-amber-700 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                                        : "bg-emerald-600 hover:bg-emerald-700 text-white"
                                    }`}
                                    title={
                                      ord.paymentMethod !== "COD" && ord.paymentStatus !== "PAID"
                                        ? "Convert unpaid prepaid order to COD and send to Master Admin"
                                        : "Customer confirmed order on call — Send to Master Admin for packaging"
                                    }
                                  >
                                    {updatingId === ord.id ? (
                                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="w-2.5 h-2.5" />
                                    )}
                                    <span>
                                      {ord.paymentMethod !== "COD" && ord.paymentStatus !== "PAID"
                                        ? "Convert COD"
                                        : "Confirm"}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={updatingId === ord.id}
                                    onClick={() => handleMarkNotAttended(ord.id, ord.orderNumber)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold border border-amber-300 dark:border-amber-800 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                                    title="Customer did not attend or answer the phone call"
                                  >
                                    <PhoneOff className="w-2.5 h-2.5" />
                                    <span>Not Attend</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={updatingId === ord.id}
                                    onClick={() => handleCancelOrder(ord.id, ord.orderNumber)}
                                    className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md text-[10.5px] font-medium border border-neutral-200 text-neutral-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 dark:border-neutral-700 dark:text-neutral-400 dark:hover:text-red-400 dark:hover:border-red-900 dark:hover:bg-red-950/30 transition-colors cursor-pointer disabled:opacity-50"
                                    title="Cancel order (Customer cancelled on call / Fake number)"
                                  >
                                    <XCircle className="w-2.5 h-2.5" />
                                    <span>Cancel</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              /* Super Admin viewing confirmed / in-transit orders: clean badge, no fulfillment dropdown */
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-semibold border shadow-2xs ${getOrderStatusBadge(
                                  ord.status
                                )}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${getStatusDot(ord.status)}`} />
                                <span>{getStatusDisplay(ord.status)}</span>
                              </span>
                            )
                          ) : (
                            /* ── Master Admin: Fulfillment Transitions Dropdown ── */
                            <div className="relative inline-flex items-center">
                              <select
                                value={ord.status}
                                disabled={updatingId === ord.id || ord.status === "CANCELLED"}
                                onChange={(e) =>
                                  handleDirectStatusChange(
                                    ord.id,
                                    ord.orderNumber,
                                    e.target.value as OrderStatus
                                  )
                                }
                                className={`h-7 pl-2.5 pr-6 rounded-full text-[10.5px] font-semibold border transition-all appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white disabled:opacity-60 disabled:cursor-not-allowed ${getOrderStatusBadge(
                                  ord.status
                                )}`}
                                title={
                                  ord.status === "CANCELLED"
                                    ? "Cancelled order cannot be transitioned"
                                    : "Click to select and change fulfillment progress"
                                }
                              >
                                <option value="CONFIRMED" className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100">
                                  Confirmed
                                </option>
                                <option value="PROCESSING" className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100">
                                  In Packaging
                                </option>
                                <option value="SHIPPED" className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100">
                                  With Courier
                                </option>
                                <option value="DELIVERED" className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100">
                                  Delivered
                                </option>
                                <option value="RETURNED" className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100">
                                  Returned
                                </option>
                              </select>

                              <div className="pointer-events-none absolute right-2 flex items-center">
                                {updatingId === ord.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin text-neutral-500" />
                                ) : ord.status === "CANCELLED" ? null : (
                                  <ChevronDown className="w-3 h-3 text-current opacity-70" />
                                )}
                              </div>
                            </div>
                          )}

                          {ord.status === "SHIPPED" && ord.trackingNumber && (
                            <div className="text-[10px] font-mono text-neutral-500 truncate max-w-[130px]" title={ord.trackingNumber}>
                              Slip: {ord.trackingNumber}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 6. Actions: View Order Button & Print Slip */}
                      <td className="py-2.5 px-3 whitespace-nowrap align-top text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* View Order Button */}
                          <Link
                            href={`/admin/orders/${ord.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 shadow-xs transition-colors whitespace-nowrap cursor-pointer"
                            title="Open full Order Details page"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </Link>

                          {/* Print Invoice/Slip */}
                          <Link
                            href={`/admin/orders/${ord.id}/invoice`}
                            target="_blank"
                            title="Print Packing Slip & Invoice"
                            className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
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

        {/* ── Pagination Footer ───────────────────────────────────────── */}
        <div className="px-3.5 py-2.5 border-t border-neutral-200/80 dark:border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div>
            Showing{" "}
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {Math.min(safePage * pageSize, filtered.length)}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {filtered.length}
            </span>{" "}
            orders
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              title="Previous Page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              title="Next Page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
