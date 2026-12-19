"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPKR, formatDate } from "@/lib/format";
import { getOrderBillingSummary } from "@/lib/order-billing";
import { toast } from "sonner";
import {
  Truck,
  PackageCheck,
  Package,
  Printer,
  Search,
  ExternalLink,
  CheckCircle2,
  Clock,
  Send,
  Loader2,
  MapPin,
  X,
  Phone,
  HandCoins,
  RotateCcw,
} from "lucide-react";
import { OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";

export interface DispatchOrderItem {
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

interface MasterAdminDispatchWorkbenchProps {
  initialOrders: DispatchOrderItem[];
  counts?: {
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    total: number;
  };
}

type FilterTab =
  | "ALL"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "PREPAID_ZERO"
  | "COD_PENDING"
  | "COD_SUBMITTED";

export function MasterAdminDispatchWorkbench({
  initialOrders,
  counts,
}: MasterAdminDispatchWorkbenchProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<DispatchOrderItem[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterTab>("ALL");
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Derived counts
  const confirmedCount =
    counts?.confirmed ?? orders.filter((o) => o.status === OrderStatus.CONFIRMED).length;
  const processingCount =
    counts?.processing ?? orders.filter((o) => o.status === OrderStatus.PROCESSING).length;
  const shippedCount =
    counts?.shipped ?? orders.filter((o) => o.status === OrderStatus.SHIPPED).length;

  // Filtered orders based on search and active tab
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      // Status / Payment filter
      if (activeFilter === "CONFIRMED" && o.status !== OrderStatus.CONFIRMED) return false;
      if (activeFilter === "PROCESSING" && o.status !== OrderStatus.PROCESSING) return false;
      if (activeFilter === "SHIPPED" && o.status !== OrderStatus.SHIPPED) return false;
      if (activeFilter === "DELIVERED" && o.status !== OrderStatus.DELIVERED) return false;

      if (activeFilter === "PREPAID_ZERO") {
        if (o.paymentMethod === PaymentMethod.COD || o.paymentStatus !== PaymentStatus.PAID) {
          return false;
        }
      }
      if (activeFilter === "COD_PENDING") {
        const b = getOrderBillingSummary({
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          totalAmount: o.totalAmount,
          internalNotes: o.internalNotes,
        });
        if (!b.isCod || b.isPaid || b.codHandoverStatus === "COLLECTED_PENDING_SA") {
          return false;
        }
      }
      if (activeFilter === "COD_SUBMITTED") {
        const b = getOrderBillingSummary({
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          totalAmount: o.totalAmount,
          internalNotes: o.internalNotes,
        });
        if (!b.isCod || b.codHandoverStatus !== "COLLECTED_PENDING_SA") {
          return false;
        }
      }

      // Text search
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const address = o.shippingAddress || {};
      const fullAddr = `${address.addressLine1 || ""} ${address.city || ""} ${address.province || ""}`.toLowerCase();
      const customerName = (address.fullName || o.user.name || "").toLowerCase();
      const phone = (address.phone || o.user.phone || "").toLowerCase();
      const orderRef = o.orderNumber.toLowerCase();
      const tracking = (o.trackingNumber || "").toLowerCase();
      const perfumes = o.items.map((i) => i.productName.toLowerCase()).join(" ");

      return (
        orderRef.includes(q) ||
        customerName.includes(q) ||
        phone.includes(q) ||
        fullAddr.includes(q) ||
        tracking.includes(q) ||
        perfumes.includes(q)
      );
    });
  }, [orders, search, activeFilter]);

  const handleTrackingChange = (orderId: string, val: string) => {
    setTrackingInputs((prev) => ({ ...prev, [orderId]: val }));
  };

  const formatPaymentMethod = (method: string) => {
    switch (method) {
      case "COD":
        return "Cash on Delivery";
      case "BANK_TRANSFER":
        return "Bank Transfer";
      case "JAZZCASH":
        return "JazzCash";
      case "EASYPAISA":
        return "Easypaisa";
      default:
        return method.replace(/_/g, " ");
    }
  };

  // 1-Click Dispatch Parcel
  const handleApproveAndShip = async (order: DispatchOrderItem) => {
    const tracking = trackingInputs[order.id]?.trim() || order.trackingNumber || null;

    try {
      setProcessingId(order.id);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "SHIPPED",
          trackingNumber: tracking,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to mark order as dispatched");
      }

      toast.success(`Order #${order.orderNumber} dispatched!`, {
        description: tracking ? `Dispatch reference #${tracking} attached.` : "Customer notified of dispatch.",
      });

      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, status: OrderStatus.SHIPPED, trackingNumber: tracking } : o
        )
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to dispatch order";
      toast.error(msg);
    } finally {
      setProcessingId(null);
    }
  };

  // Transition to Processing (Packaging in progress)
  const handleMarkProcessing = async (orderId: string, orderNumber: string) => {
    try {
      setProcessingId(orderId);
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PROCESSING" }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update status");
      }

      toast.success(`Order #${orderNumber} marked as In Packaging.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: OrderStatus.PROCESSING } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast.error(msg);
    } finally {
      setProcessingId(null);
    }
  };

  // Mark Delivered (for prepaid Rs. 0 orders where no cash needs handover)
  const handleMarkDelivered = async (orderId: string, orderNumber: string) => {
    try {
      setProcessingId(orderId);
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "DELIVERED" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to mark delivered");
      }
      toast.success(`Order #${orderNumber} marked as Delivered.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: OrderStatus.DELIVERED } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to mark delivered";
      toast.error(msg);
    } finally {
      setProcessingId(null);
    }
  };

  // Submit COD Cash Collected -> sends to Super Admin for verification
  const handleSubmitCodHandover = async (order: DispatchOrderItem) => {
    const reference = window.prompt(
      `Submitting COD cash (${formatPKR(order.totalAmount)}) for #${order.orderNumber} to Super Admin.\nOptional cash slip / courier note:`,
      ""
    );
    if (reference === null) return;

    try {
      setProcessingId(order.id);
      const res = await fetch(`/api/admin/orders/${order.id}/cod-handover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: reference.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || "Failed to submit COD handover");
      }
      toast.success(
        `Order #${order.orderNumber}: COD cash sent to Super Admin for confirmation!`
      );
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: OrderStatus.DELIVERED,
                internalNotes: data.data?.order?.internalNotes || o.internalNotes,
              }
            : o
        )
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit COD handover";
      toast.error(msg);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* ─────────────────────────────────────────────────────────────────
          1. OPERATIONAL STATUS CARDS
      ────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* Card 1: Awaiting Dispatch */}
        <button
          type="button"
          onClick={() => setActiveFilter((prev) => (prev === "CONFIRMED" ? "ALL" : "CONFIRMED"))}
          className={`text-left rounded-2xl p-4.5 transition-all duration-300 border bg-white dark:bg-[#141413] group cursor-pointer relative overflow-hidden ${
            activeFilter === "CONFIRMED"
              ? "border-emerald-500 shadow-md bg-emerald-50/20 dark:bg-emerald-950/20"
              : "border-neutral-200/80 dark:border-white/[0.08] hover:border-emerald-500/50 hover:shadow-md"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeFilter === "CONFIRMED" ? "bg-emerald-600" : "bg-emerald-500 animate-pulse"
                  }`}
                />
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Awaiting Dispatch
                </p>
              </div>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-1.5 font-sans tabular-nums">
                {confirmedCount}
              </p>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">
                Verified &amp; ready to ship
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400 shadow-2xs group-hover:scale-105 transition-transform">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          {activeFilter === "CONFIRMED" && (
            <div className="mt-2.5 pt-2 border-t border-emerald-100 dark:border-emerald-900/40 flex items-center justify-between text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
              <span>● Selected</span>
              <span className="underline">Show All</span>
            </div>
          )}
        </button>

        {/* Card 2: In Packaging */}
        <button
          type="button"
          onClick={() => setActiveFilter((prev) => (prev === "PROCESSING" ? "ALL" : "PROCESSING"))}
          className={`text-left rounded-2xl p-4.5 transition-all duration-300 border bg-white dark:bg-[#141413] group cursor-pointer relative overflow-hidden ${
            activeFilter === "PROCESSING"
              ? "border-purple-500 shadow-md bg-purple-50/20 dark:bg-purple-950/20"
              : "border-neutral-200/80 dark:border-white/[0.08] hover:border-purple-500/50 hover:shadow-md"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
                  In Packaging
                </p>
              </div>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-1.5 font-sans tabular-nums">
                {processingCount}
              </p>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">
                Flacon inspection &amp; boxing
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/25 flex items-center justify-center shrink-0 text-purple-600 dark:text-purple-400 shadow-2xs group-hover:scale-105 transition-transform">
              <Package className="w-4 h-4" />
            </div>
          </div>
          {activeFilter === "PROCESSING" && (
            <div className="mt-2.5 pt-2 border-t border-purple-100 dark:border-purple-900/40 flex items-center justify-between text-[10px] text-purple-700 dark:text-purple-400 font-semibold">
              <span>● Selected</span>
              <span className="underline">Show All</span>
            </div>
          )}
        </button>

        {/* Card 3: With Couriers */}
        <button
          type="button"
          onClick={() => setActiveFilter((prev) => (prev === "SHIPPED" ? "ALL" : "SHIPPED"))}
          className={`text-left rounded-2xl p-4.5 transition-all duration-300 border bg-white dark:bg-[#141413] group cursor-pointer relative overflow-hidden ${
            activeFilter === "SHIPPED"
              ? "border-indigo-500 shadow-md bg-indigo-50/20 dark:bg-indigo-950/20"
              : "border-neutral-200/80 dark:border-white/[0.08] hover:border-indigo-500/50 hover:shadow-md"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                  Dispatched
                </p>
              </div>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-1.5 font-sans tabular-nums">
                {shippedCount}
              </p>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1">
                In transit across Pakistan
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center shrink-0 text-indigo-600 dark:text-indigo-400 shadow-2xs group-hover:scale-105 transition-transform">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          {activeFilter === "SHIPPED" && (
            <div className="mt-2.5 pt-2 border-t border-indigo-100 dark:border-indigo-900/40 flex items-center justify-between text-[10px] text-indigo-700 dark:text-indigo-400 font-semibold">
              <span>● Selected</span>
              <span className="underline">Show All</span>
            </div>
          )}
        </button>

        {/* Card 4: Total Active Queue */}
        <button
          type="button"
          onClick={() => setActiveFilter("ALL")}
          className={`text-left rounded-2xl p-4.5 transition-all duration-300 border bg-white dark:bg-[#141413] group cursor-pointer relative overflow-hidden ${
            activeFilter === "ALL"
              ? "border-neutral-900 dark:border-white shadow-md bg-neutral-50/50 dark:bg-white/[0.04]"
              : "border-neutral-200/80 dark:border-white/[0.08] hover:border-neutral-400 hover:shadow-md"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-900 dark:bg-white" />
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-300">
                  Total Active Queue
                </p>
              </div>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-1.5 font-sans tabular-nums">
                {confirmedCount + processingCount + shippedCount}
              </p>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1 flex items-center gap-1 font-medium">
                <span>Active dispatch pipeline</span>
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center shrink-0 text-neutral-700 dark:text-neutral-300 shadow-2xs group-hover:scale-105 transition-transform">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          {activeFilter === "ALL" && (
            <div className="mt-2.5 pt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-[10px] text-neutral-700 dark:text-neutral-300 font-semibold">
              <span>● Selected</span>
              <span>All Active</span>
            </div>
          )}
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────────
          2. CLEAN DISPATCH & FULFILLMENT WORKBENCH CARD
      ────────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] overflow-hidden shadow-xs">
        {/* Toolbar Header */}
        <div className="px-5 py-4 border-b border-neutral-200/80 dark:border-white/[0.06] bg-neutral-50/50 dark:bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left: Workbench Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center shrink-0 shadow-2xs">
              <PackageCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                  Dispatch &amp; Fulfillment Queue
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-white/10 text-neutral-700 dark:text-neutral-300 font-bold">
                  {filteredOrders.length}
                </span>
                {activeFilter !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter("ALL")}
                    className="text-[10px] text-gold hover:underline font-semibold cursor-pointer"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Quick Search Input & Reset */}
          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order #, customer, city..."
                className="w-full h-9 pl-9 pr-7 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-gold transition shadow-2xs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {(activeFilter !== "ALL" || search) && (
              <button
                type="button"
                onClick={() => {
                  setActiveFilter("ALL");
                  setSearch("");
                }}
                className="h-9 px-3 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-white/10 hover:bg-neutral-100 dark:hover:bg-white/5 text-neutral-700 dark:text-neutral-300 transition flex items-center gap-1 shrink-0"
              >
                <X className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* 2-Team Quick Filter Pills */}
        <div className="px-5 py-2.5 border-b border-neutral-200/70 dark:border-white/[0.06] flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px]">
          {(
            [
              { id: "ALL", label: "All Confirmed" },
              { id: "PREPAID_ZERO", label: "Prepaid (Rs. 0 Bill)" },
              { id: "COD_PENDING", label: "COD To Collect" },
              { id: "COD_SUBMITTED", label: "COD Sent to SA" },
              { id: "DELIVERED", label: "Delivered" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3 py-1.5 rounded-full font-semibold whitespace-nowrap border transition cursor-pointer ${
                activeFilter === tab.id
                  ? "bg-neutral-900 dark:bg-gold text-white dark:text-neutral-950 border-neutral-900 dark:border-gold"
                  : "bg-white dark:bg-white/5 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-white/10 hover:border-gold/50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Queue Body */}
        {filteredOrders.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-white/5 border border-neutral-200/60 dark:border-white/10 flex items-center justify-center mx-auto text-neutral-400 mb-2">
              <PackageCheck className="w-6 h-6 opacity-60 text-gold" />
            </div>
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {search.trim() ? "No matching orders found" : "All orders dispatched & clear"}
            </p>
            <p className="text-xs text-neutral-400 max-w-sm mx-auto">
              {search.trim()
                ? `No orders matching "${search}". Try searching by another keyword or order number.`
                : "New orders confirmed by Super Admin will immediately appear here ready for packaging & dispatch."}
            </p>
            {(search || activeFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveFilter("ALL");
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
              >
                Reset Search &amp; Filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-white/[0.04]">
            {filteredOrders.map((ord) => {
              const currentTracking =
                trackingInputs[ord.id] !== undefined
                  ? trackingInputs[ord.id]
                  : ord.trackingNumber || "";
              const isWorking = processingId === ord.id;
              const shipping = ord.shippingAddress || {};
              const customerName = shipping.fullName || ord.user.name || "Customer";
              const phone = shipping.phone || ord.user.phone || "";
              const street = shipping.addressLine1 || "";
              const city = shipping.city || "";
              const province = shipping.province || "";
              const fullAddress = [street, city, province].filter(Boolean).join(", ") || "Address on file";
              const billing = getOrderBillingSummary({
                paymentMethod: ord.paymentMethod,
                paymentStatus: ord.paymentStatus,
                totalAmount: ord.totalAmount,
                internalNotes: ord.internalNotes,
              });

              return (
                <div
                  key={ord.id}
                  className="p-4 sm:p-5 hover:bg-neutral-50/70 dark:hover:bg-white/[0.02] transition-colors flex flex-col xl:flex-row xl:items-center justify-between gap-4 text-xs"
                >
                  {/* Left Column: Order Meta, Customer & Perfumes */}
                  <div className="space-y-2.5 min-w-0 flex-1">
                    {/* Line 1: Order Reference & Status Badges */}
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="font-mono font-bold text-xs text-neutral-900 dark:text-neutral-100 hover:text-gold dark:hover:text-gold flex items-center gap-1 group/ref transition-colors"
                      >
                        <span>{ord.orderNumber}</span>
                        <ExternalLink className="w-3 h-3 text-neutral-400 group-hover/ref:text-gold transition-colors" />
                      </Link>

                      <span className="text-neutral-300 dark:text-neutral-700">•</span>

                      <span className="text-[11px] text-neutral-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-neutral-400" />
                        <span>{formatDate(ord.createdAt)}</span>
                      </span>

                      {/* Status Badge */}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider border ${
                          ord.status === OrderStatus.CONFIRMED
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                            : ord.status === OrderStatus.PROCESSING
                            ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25"
                            : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25"
                        }`}
                      >
                        {ord.status === OrderStatus.CONFIRMED && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        )}
                        <span>
                          {ord.status === OrderStatus.CONFIRMED
                            ? "Awaiting Dispatch"
                            : ord.status === OrderStatus.PROCESSING
                            ? "In Packaging"
                            : ord.status === OrderStatus.DELIVERED
                            ? "Delivered"
                            : "Dispatched"}
                        </span>
                      </span>

                      {/* Payment Method Badge */}
                      <span className="text-[10px] font-semibold text-neutral-700 dark:text-neutral-300 px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-white/5 border border-neutral-200/60 dark:border-white/10">
                        {formatPaymentMethod(ord.paymentMethod)} ·{" "}
                        <span
                          className={
                            ord.paymentStatus === PaymentStatus.PAID
                              ? "text-emerald-600 dark:text-emerald-400 font-bold"
                              : "text-amber-600 dark:text-amber-400 font-bold"
                          }
                        >
                          {ord.paymentStatus}
                        </span>
                      </span>

                      {/* TID reference */}
                      {ord.paymentMethod !== "COD" && (ord.transactionReference || ord.internalNotes) && (
                        <span
                          title={ord.internalNotes || `TID: ${ord.transactionReference}`}
                          className="text-[10px] font-mono font-medium text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 truncate max-w-[160px]"
                        >
                          {ord.transactionReference ? `TID: ${ord.transactionReference}` : ord.internalNotes}
                        </span>
                      )}
                    </div>

                    {/* Line 2: Customer Name, Phone & Full Delivery Destination */}
                    <div className="flex items-center gap-2 text-xs flex-wrap">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                        {customerName}
                      </span>

                      {phone && (
                        <>
                          <span className="text-neutral-300 dark:text-neutral-700">•</span>
                          <a
                            href={`tel:${phone}`}
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-neutral-500 hover:text-gold hover:underline"
                            title="Call customer"
                          >
                            <Phone className="w-3 h-3 text-neutral-400" />
                            <span>{phone}</span>
                          </a>
                        </>
                      )}

                      <span className="text-neutral-300 dark:text-neutral-700">•</span>

                      <div className="flex items-center gap-1 text-neutral-500 text-xs truncate max-w-full">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span className="truncate">{fullAddress}</span>
                      </div>
                    </div>

                    {/* Line 3: Perfumes List & Total Amount */}
                    <div className="flex items-center gap-2 flex-wrap pt-0.5">
                      {ord.items.map((i) => (
                        <span
                          key={i.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-neutral-100 dark:bg-white/5 text-neutral-800 dark:text-neutral-200 border border-neutral-200/60 dark:border-white/10"
                        >
                          <span className="font-semibold">{i.productName}</span>
                          <span className="text-[11px] text-neutral-400">
                            ({i.variantSize}) &times; {i.quantity}
                          </span>
                        </span>
                      ))}

                      {billing.isPaid ? (
                        <span className="inline-flex items-center gap-1.5 ml-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          <span>
                            {billing.isCod
                              ? "COD Verified by SA (PAID)"
                              : "Bill Due: Rs. 0 (PAID)"}
                          </span>
                          <span className="text-[10px] font-medium opacity-75">
                            · Value {formatPKR(billing.orderTotal)}
                          </span>
                        </span>
                      ) : billing.codHandoverStatus === "COLLECTED_PENDING_SA" ? (
                        <span className="inline-flex items-center gap-1 ml-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                          <HandCoins className="w-3.5 h-3.5" />
                          <span>Sent to SA ({formatPKR(billing.orderTotal)}) · Pending Approval</span>
                        </span>
                      ) : billing.codHandoverStatus === "RETURNED_TO_MASTER" ? (
                        <span className="inline-flex items-center gap-1 ml-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Returned by SA · Collect {formatPKR(billing.amountDue)}</span>
                        </span>
                      ) : billing.isCod ? (
                        <span className="inline-flex items-center gap-1 ml-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                          Collect COD: {formatPKR(billing.amountDue)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 ml-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25">
                          {billing.shortDueLabel} · Due: {formatPKR(billing.amountDue)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Dispatch Action Controls */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 pt-2 xl:pt-0">
                    {/* Dispatch Slip Input */}
                    <div className="relative w-full sm:w-52">
                      <Truck className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Dispatch Slip # (Optional)"
                        value={currentTracking}
                        onChange={(e) => handleTrackingChange(ord.id, e.target.value)}
                        className="h-9 w-full pl-8.5 pr-2.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-xl text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-gold transition shadow-2xs"
                      />
                    </div>

                    {/* Packaging status button */}
                    {ord.status === OrderStatus.CONFIRMED && (
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => handleMarkProcessing(ord.id, ord.orderNumber)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/10 transition cursor-pointer shadow-2xs"
                        title="Mark as being packaged in warehouse"
                      >
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        <span>Pack</span>
                      </button>
                    )}

                    {/* 1-Click Dispatch Parcel / Delivered / COD Handover Button */}
                    {ord.status !== OrderStatus.SHIPPED && ord.status !== OrderStatus.DELIVERED ? (
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => handleApproveAndShip(ord)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white transition-all shadow-xs cursor-pointer disabled:opacity-50"
                        title="Dispatch parcel and update customer tracking"
                      >
                        {isWorking ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Dispatch Parcel</span>
                      </button>
                    ) : billing.isCod &&
                      !billing.isPaid &&
                      billing.codHandoverStatus !== "COLLECTED_PENDING_SA" ? (
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => void handleSubmitCodHandover(ord)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white transition-all shadow-xs cursor-pointer disabled:opacity-50"
                        title="Mark delivered and submit collected COD cash to Super Admin for final verification"
                      >
                        {isWorking ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <HandCoins className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {billing.codHandoverStatus === "RETURNED_TO_MASTER"
                            ? "Resubmit COD to SA"
                            : "COD Collected → SA"}
                        </span>
                      </button>
                    ) : ord.status === OrderStatus.SHIPPED ? (
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => void handleMarkDelivered(ord.id, ord.orderNumber)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-xs cursor-pointer disabled:opacity-50"
                        title="Mark prepaid parcel delivered (Rs. 0 bill)"
                      >
                        {isWorking ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Mark Delivered</span>
                      </button>
                    ) : null}

                    {/* Consignment Slip & Invoice Print */}
                    <Link
                      href={`/admin/orders/${ord.id}/invoice`}
                      target="_blank"
                      className="p-2 rounded-xl border border-neutral-200 dark:border-white/10 text-neutral-500 hover:text-gold hover:border-gold/40 hover:bg-gold/5 transition flex items-center justify-center shadow-2xs"
                      title="Print Customer Consignment Invoice & Packing Slip"
                    >
                      <Printer className="w-4 h-4" />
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
