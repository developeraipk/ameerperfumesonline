"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { formatPKR, formatDate } from "@/lib/format";
import { appendInternalNote, getOrderBillingSummary } from "@/lib/order-billing";
import { useTeamPin } from "@/components/admin/team-pin-provider";
import type { TeamActionLogEntry } from "@/lib/team-pins";
import { toast } from "sonner";
import {
  Printer,
  Truck,
  CheckCircle2,
  CreditCard,
  Package,
  User,
  MapPin,
  Loader2,
  XCircle,
  PhoneCall,
  MessageSquare,
  Copy,
  Check,
  Send,
  AlertCircle,
  Pencil,
  ExternalLink,
  Image as ImageIcon,
  X,
  ShieldCheck,
  Clock,
  PhoneOff,
  SlidersHorizontal,
  HandCoins,
  RotateCcw,
  KeyRound,
} from "lucide-react";
import { OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";
import { pakistaniProvinces } from "@/lib/validations/checkout";

interface OrderDetailProps {
  order: {
    id: string;
    orderNumber: string;
    createdAt: string | Date;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    paymentMethod: PaymentMethod;
    subtotal: number | { toString(): string };
    discountAmount: number | { toString(): string };
    shippingFee: number | { toString(): string };
    totalAmount: number | { toString(): string };
    trackingNumber?: string | null;
    customerNotes?: string | null;
    internalNotes?: string | null;
    cancellationReason?: string | null;
    shippingAddress: Record<string, unknown>;
    user: {
      id: string;
      name: string | null;
      email: string;
      phone: string | null;
    };
    items: {
      id: string;
      productName: string;
      variantSku: string;
      variantSize: string;
      unitPrice: number | { toString(): string };
      quantity: number;
      subtotal: number | { toString(): string };
    }[];
    payments: {
      id: string;
      paymentMethod: PaymentMethod;
      status: PaymentStatus;
      amount: number | { toString(): string };
      transactionReference?: string | null;
      gatewayResponse?: string | null;
      paidAt?: string | Date | null;
    }[];
    coupon?: {
      code: string;
      discountType: string;
      discountValue: number | string | { toString(): string };
    } | null;
  };
  userRole?: string;
  actionTrail?: TeamActionLogEntry[];
}

export function OrderDetailManager({
  order: initialOrder,
  userRole,
  actionTrail = [],
}: OrderDetailProps) {
  const router = useRouter();
  const { requestPin } = useTeamPin();
  const [order, setOrder] = useState(initialOrder);

  // Status transition state
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(order.paymentStatus);
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || "");
  const [internalNotes, setInternalNotes] = useState(order.internalNotes || "");
  const billing = getOrderBillingSummary({
    paymentMethod: order.paymentMethod,
    paymentStatus,
    totalAmount: Number(order.totalAmount),
    internalNotes,
  });

  const [savingStatus, setSavingStatus] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [copiedTid, setCopiedTid] = useState(false);
  const [receiptModalUrl, setReceiptModalUrl] = useState<string | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectingPayment, setRejectingPayment] = useState(false);

  const shipping = (order.shippingAddress || {}) as Record<string, string>;

  // Delivery Address & Contact Editing State
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressData, setAddressData] = useState({
    fullName: shipping.fullName || order.user.name || "",
    phone: shipping.phone || order.user.phone || "",
    addressLine1: shipping.addressLine1 || "",
    addressLine2: shipping.addressLine2 || "",
    city: shipping.city || "",
    province: shipping.province || "Punjab",
    postalCode: shipping.postalCode || "",
  });

  const handleStartEditAddress = () => {
    setAddressData({
      fullName: shipping.fullName || order.user.name || "",
      phone: shipping.phone || order.user.phone || "",
      addressLine1: shipping.addressLine1 || "",
      addressLine2: shipping.addressLine2 || "",
      city: shipping.city || "",
      province: shipping.province || "Punjab",
      postalCode: shipping.postalCode || "",
    });
    setIsEditingAddress(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressData.addressLine1.trim() || !addressData.city.trim()) {
      toast.error("Street address and city are required");
      return;
    }

    try {
      setSavingAddress(true);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress: {
            ...shipping,
            fullName: addressData.fullName.trim(),
            phone: addressData.phone.trim(),
            addressLine1: addressData.addressLine1.trim(),
            addressLine2: addressData.addressLine2.trim() || null,
            city: addressData.city.trim(),
            province: addressData.province.trim(),
            postalCode: addressData.postalCode.trim() || null,
            country: "Pakistan",
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update address");
      }

      setOrder((prev) => ({
        ...prev,
        shippingAddress: {
          ...prev.shippingAddress,
          fullName: addressData.fullName.trim(),
          phone: addressData.phone.trim(),
          addressLine1: addressData.addressLine1.trim(),
          addressLine2: addressData.addressLine2.trim() || null,
          city: addressData.city.trim(),
          province: addressData.province.trim(),
          postalCode: addressData.postalCode.trim() || null,
          country: "Pakistan",
        },
      }));

      setIsEditingAddress(false);
      toast.success("Delivery address and contact updated successfully!");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update address";
      toast.error(msg);
    } finally {
      setSavingAddress(false);
    }
  };

  // Update Fulfillment Status & Tracking Number
  const handleUpdateStatus = async () => {
    if (status === OrderStatus.CANCELLED) {
      await handleCancelOrder();
      return;
    }

    const statusChanged = status !== order.status;
    let authPin: { teamPin: string; teamMemberId?: string } = { teamPin: "" };
    if (isSuperAdmin && statusChanged) {
      const resPin = await requestPin({
        title: `Update Order #${order.orderNumber} → ${status}`,
        description: "Apna personal T-PIN enter karein taake action aap ke naam par record ho.",
        amountLabel: formatPKR(Number(order.totalAmount)),
        confirmLabel: "Verify & Update",
      });
      if (!resPin) return;
      authPin = resPin;
    }

    try {
      setSavingStatus(true);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(statusChanged ? { status } : {}),
          trackingNumber: trackingNumber.trim() || null,
          internalNotes: internalNotes.trim() || null,
          ...(isSuperAdmin && statusChanged ? authPin : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update order status");
      }

      toast.success(data.message || `Order status updated to ${status}.`);
      setOrder((prev) => ({
        ...prev,
        status,
        trackingNumber: trackingNumber.trim() || null,
        internalNotes: internalNotes.trim() || null,
      }));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast.error(msg);
    } finally {
      setSavingStatus(false);
    }
  };

  // Master Admin direct status transitions (CONFIRMED -> PROCESSING -> SHIPPED)
  const handleTransitionStatus = async (targetStatus: OrderStatus) => {
    let authPin: { teamPin: string; teamMemberId?: string } = { teamPin: "" };
    if (isSuperAdmin) {
      const resPin = await requestPin({
        title: `Update Order #${order.orderNumber} → ${targetStatus}`,
        description: "Apna personal T-PIN enter karein taake action aap ke naam par record ho.",
        amountLabel: formatPKR(Number(order.totalAmount)),
        confirmLabel: "Verify & Update",
      });
      if (!resPin) return;
      authPin = resPin;
    }

    try {
      setSavingStatus(true);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          trackingNumber: trackingNumber.trim() || null,
          internalNotes: internalNotes.trim() || null,
          ...(isSuperAdmin ? authPin : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update order status");
      }

      toast.success(
        targetStatus === OrderStatus.PROCESSING
          ? `Order #${order.orderNumber} moved to In Packaging (Processing).`
          : targetStatus === OrderStatus.SHIPPED
          ? `Order #${order.orderNumber} marked as Dispatched (Shipped).`
          : data.message || `Order status updated to ${targetStatus}.`
      );
      setStatus(targetStatus);
      setOrder((prev) => ({
        ...prev,
        status: targetStatus,
        trackingNumber: trackingNumber.trim() || null,
        internalNotes: internalNotes.trim() || null,
      }));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      toast.error(msg);
    } finally {
      setSavingStatus(false);
    }
  };

  // Super Admin 1-Click Phone Call Verification & Order Confirmation (Paid in SA Bank OR Convert to COD)
  const handleVerifyAndConfirmOrder = async (options?: {
    markAsPaid?: boolean;
    convertToCod?: boolean;
  }) => {
    const markAsPaid = Boolean(options?.markAsPaid);
    const convertToCod = Boolean(options?.convertToCod);
    const authPin = await requestPin({
      title: convertToCod
        ? `Convert #${order.orderNumber} to COD`
        : markAsPaid
        ? `Paid & Confirm #${order.orderNumber}`
        : `Confirm Order #${order.orderNumber}`,
      description: convertToCod
        ? "Order COD mein shift hoga aur Master Admin ko dispatch ke liye bheja jayega."
        : markAsPaid
        ? "Payment verify mark hogi (Bill Due: Rs. 0) aur order Master Admin ko bheja jayega."
        : "Order confirm karke Master Admin ko bheja jayega.",
      amountLabel: formatPKR(Number(order.totalAmount)),
      confirmLabel: convertToCod ? "Convert to COD" : markAsPaid ? "Verify Paid & Confirm" : "Confirm Order",
    });
    if (!authPin) return;

    try {
      setSavingStatus(true);
      const updatedNotes = appendInternalNote(
        internalNotes,
        convertToCod
          ? "CALL_CONFIRMED: Converted to COD by Super Admin"
          : markAsPaid
          ? "CALL_CONFIRMED & PAYMENT_VERIFIED (PAID in Super Admin Bank)"
          : "Verified via phone call by Super Admin"
      );

      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CONFIRMED",
          internalNotes: updatedNotes,
          ...(markAsPaid ? { markAsPaid: true } : {}),
          ...(convertToCod ? { convertToCod: true } : {}),
          ...authPin,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to confirm order");
      }

      const actorName = data.data?.actor?.name ? ` (${data.data.actor.name})` : "";
      const willBePaid = !convertToCod && (markAsPaid || paymentStatus === PaymentStatus.PAID);
      toast.success(
        convertToCod
          ? `Order #${order.orderNumber} converted to COD${actorName} & sent to Master Admin.`
          : willBePaid
          ? `Order #${order.orderNumber} marked PAID${actorName} (Bill: Rs. 0) and confirmed!`
          : `Order #${order.orderNumber} confirmed${actorName} via customer phone verification.`
      );
      setStatus("CONFIRMED");
      setInternalNotes(updatedNotes);
      if (convertToCod) {
        setPaymentStatus(PaymentStatus.UNPAID);
      } else if (markAsPaid) {
        setPaymentStatus(PaymentStatus.PAID);
      }
      setOrder((prev) => ({
        ...prev,
        status: "CONFIRMED",
        internalNotes: updatedNotes,
        ...(convertToCod
          ? { paymentMethod: PaymentMethod.COD, paymentStatus: PaymentStatus.UNPAID }
          : markAsPaid
          ? { paymentStatus: PaymentStatus.PAID }
          : {}),
      }));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to confirm order";
      toast.error(msg);
    } finally {
      setSavingStatus(false);
    }
  };

  // Master Admin submits collected COD cash to Super Admin
  const handleSubmitCodHandover = async () => {
    const reference = window.prompt(
      `Submit collected COD cash (${formatPKR(Number(order.totalAmount))}) for #${order.orderNumber} to Super Admin.\nOptional cash slip / courier note:`,
      ""
    );
    if (reference === null) return;
    try {
      setSavingPayment(true);
      const res = await fetch(`/api/admin/orders/${order.id}/cod-handover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: reference.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || "Failed to submit COD cash handover");
      }
      toast.success("COD cash submitted to Super Admin for verification!");
      const nextNotes = data.data?.order?.internalNotes || internalNotes;
      setInternalNotes(nextNotes);
      setStatus(OrderStatus.DELIVERED);
      setOrder((prev) => ({
        ...prev,
        status: OrderStatus.DELIVERED,
        internalNotes: nextNotes,
      }));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit COD handover";
      toast.error(msg);
    } finally {
      setSavingPayment(false);
    }
  };

  // Super Admin confirms COD cash received OR returns handover to Master Admin
  const handleSuperAdminCodDecision = async (action: "confirm" | "return") => {
    let reason = "";
    if (action === "return") {
      const input = window.prompt("Reason for returning this COD handover to Master Admin:", "Cash not received yet");
      if (!input?.trim()) return;
      reason = input.trim();
    }
    const authPin = await requestPin({
      title:
        action === "confirm"
          ? `Confirm COD Received #${order.orderNumber}`
          : `Return COD Handover #${order.orderNumber}`,
      description: action === "return" ? `Reason: ${reason}` : "COD cash receipt verify karke PAID mark karein.",
      amountLabel: formatPKR(Number(order.totalAmount)),
      confirmLabel: action === "confirm" ? "Verify Cash Received" : "Return Handover",
    });
    if (!authPin) return;

    try {
      setSavingPayment(true);
      const res = await fetch("/api/admin/cod-handover/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "confirm"
            ? { action: "confirm", orderIds: [order.id], ...authPin }
            : { action: "return", orderId: order.id, reason, ...authPin }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error?.message || "Failed to process COD handover");
      }
      toast.success(data.data?.message || "COD handover updated.");
      if (action === "confirm") {
        setPaymentStatus(PaymentStatus.PAID);
        setOrder((prev) => ({ ...prev, paymentStatus: PaymentStatus.PAID }));
      }
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to process COD handover";
      toast.error(msg);
    } finally {
      setSavingPayment(false);
    }
  };

  // Super Admin: Mark customer phone call as Not Attended
  const handleMarkNotAttended = async () => {
    try {
      setSavingStatus(true);
      const timeStr = new Date().toLocaleTimeString("en-PK", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const noteEntry = `[Call Not Attended at ${timeStr}]`;
      const updatedNotes = internalNotes
        ? `${internalNotes} | ${noteEntry}`
        : noteEntry;

      const res = await fetch(`/api/admin/orders/${order.id}`, {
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

      toast.warning(`Order #${order.orderNumber}: Customer call logged as Not Attended.`);
      setInternalNotes(updatedNotes);
      setOrder((prev) => ({
        ...prev,
        internalNotes: updatedNotes,
      }));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to record call note";
      toast.error(msg);
    } finally {
      setSavingStatus(false);
    }
  };

  // Update Payment Status
  const handleUpdatePayment = async (newPaymentStatus: PaymentStatus) => {
    const authPin = await requestPin({
      title: `Update Payment #${order.orderNumber}`,
      description: `Payment status ko "${newPaymentStatus}" mark karne ke liye T-PIN enter karein.`,
      amountLabel: formatPKR(Number(order.totalAmount)),
      confirmLabel: `Mark ${newPaymentStatus}`,
    });
    if (!authPin) return;

    try {
      setSavingPayment(true);
      const res = await fetch(`/api/admin/orders/${order.id}/payment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: newPaymentStatus, ...authPin }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update payment status");
      }

      toast.success(data.data?.message || data.message || `Payment marked as ${newPaymentStatus}`);
      setPaymentStatus(newPaymentStatus);
      setOrder((prev) => ({ ...prev, paymentStatus: newPaymentStatus }));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update payment";
      toast.error(msg);
    } finally {
      setSavingPayment(false);
    }
  };

  // Reject Payment with Reason Modal
  const handleRejectPayment = async () => {
    if (!rejectReason.trim()) {
      toast.error("Please provide or select a reason for rejecting this payment proof.");
      return;
    }

    const authPin = await requestPin({
      title: `Reject Payment #${order.orderNumber}`,
      description: `Reason: ${rejectReason.trim()}`,
      amountLabel: formatPKR(Number(order.totalAmount)),
      confirmLabel: "Reject Payment",
    });
    if (!authPin) return;

    try {
      setRejectingPayment(true);
      const res = await fetch(`/api/admin/orders/${order.id}/payment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentStatus: PaymentStatus.FAILED,
          reason: rejectReason.trim(),
          ...authPin,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to reject payment");
      }

      const noteText = internalNotes
        ? `${internalNotes} | [PAYMENT_REJECTED]: ${rejectReason.trim()}`
        : `[PAYMENT_REJECTED]: ${rejectReason.trim()}`;

      toast.success("Payment marked as Rejected. Rejection reason recorded.");
      setPaymentStatus(PaymentStatus.FAILED);
      setInternalNotes(noteText);
      setOrder((prev) => ({
        ...prev,
        paymentStatus: PaymentStatus.FAILED,
        internalNotes: noteText,
      }));
      setRejectModalOpen(false);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reject payment";
      toast.error(msg);
    } finally {
      setRejectingPayment(false);
    }
  };

  // Cancel Order & Restore Stock
  const handleCancelOrder = async () => {
    const reason = prompt(
      "Reason for cancellation (e.g. Customer cancelled / Fake contact number):",
      "Not confirmed during customer phone call"
    );
    if (!reason?.trim()) return;

    const authPin = await requestPin({
      title: `Cancel Order #${order.orderNumber}`,
      description: `Reason: ${reason.trim()}`,
      amountLabel: formatPKR(Number(order.totalAmount)),
      confirmLabel: "Cancel Order",
    });
    if (!authPin) return;

    try {
      setCancelling(true);
      const res = await fetch(`/api/admin/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim(), ...authPin }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to cancel order");
      }

      toast.success("Order cancelled successfully.");
      setOrder((prev) => ({
        ...prev,
        status: OrderStatus.CANCELLED,
        cancellationReason: reason.trim(),
      }));
      setStatus(OrderStatus.CANCELLED);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to cancel order";
      toast.error(msg);
    } finally {
      setCancelling(false);
    }
  };

  const customerName = shipping.fullName || order.user.name || "Customer";
  const customerPhone = shipping.phone || order.user.phone || "";
  const cleanPhone = customerPhone.replace(/[^0-9]/g, "");
  const whatsappNumber = cleanPhone.startsWith("0")
    ? `92${cleanPhone.slice(1)}`
    : cleanPhone.startsWith("92")
    ? cleanPhone
    : `92${cleanPhone}`;

  const formatPaymentMethod = (method: PaymentMethod) => {
    switch (method) {
      case "COD": return "Cash on Delivery";
      case "BANK_TRANSFER": return "Bank Transfer";
      case "JAZZCASH": return "JazzCash";
      case "EASYPAISA": return "Easypaisa";
      default: return String(method).replace(/_/g, " ");
    }
  };

  const getStatusBadge = (s: OrderStatus) => {
    switch (s) {
      case "DELIVERED":
        return {
          dot: "bg-emerald-500",
          text: "Delivered",
          cls: "text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800",
        };
      case "SHIPPED":
        return {
          dot: "bg-blue-500",
          text: "In Transit",
          cls: "text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800",
        };
      case "CANCELLED":
        return {
          dot: "bg-red-500",
          text: "Cancelled",
          cls: "text-red-700 bg-red-50 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800",
        };
      case "PROCESSING":
        return {
          dot: "bg-amber-500",
          text: "In Packaging",
          cls: "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
        };
      case "CONFIRMED":
        return {
          dot: "bg-blue-500",
          text: "Confirmed",
          cls: "text-blue-700 bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800",
        };
      default:
        return {
          dot: "bg-amber-500 animate-pulse",
          text: "Pending Call Verification",
          cls: "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
        };
    }
  };

  const copyTid = (tid: string) => {
    navigator.clipboard.writeText(tid);
    setCopiedTid(true);
    toast.success("TID copied to clipboard");
    setTimeout(() => setCopiedTid(false), 2000);
  };

  const statusBadge = getStatusBadge(order.status);
  const isPending = order.status === OrderStatus.PENDING;
  const isSuperAdmin = userRole === "SUPER_ADMIN";

  return (
    <div className="space-y-5">
      {/* ── Top Header Card ─────────────────────────────────────────── */}
      <div className="bg-white/90 dark:bg-[#141413]/90 backdrop-blur-md border border-neutral-200/90 dark:border-white/[0.08] rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 flex items-center justify-center font-bold text-xs shadow-xs">
              #
            </div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 font-mono">
              {order.orderNumber}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold border shadow-2xs ${statusBadge.cls}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
              <span>{statusBadge.text}</span>
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shadow-2xs ${
                billing.isPaid
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                  : billing.isRejected
                  ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800"
                  : billing.isCod
                  ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                  : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800"
              }`}
            >
              {billing.isPaid
                ? "Paid · Rs. 0 Due"
                : billing.isRejected
                ? "Payment Rejected"
                : billing.isCod
                ? `COD · Collect ${formatPKR(billing.amountDue)}`
                : "Prepaid Verification Pending"}
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 pl-10.5">
            Placed on {formatDate(order.createdAt)} · {formatPaymentMethod(order.paymentMethod)}
          </p>
        </div>

        {/* Action Buttons Cluster */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Super Admin Phone Verification Actions */}
          {isPending && isSuperAdmin && (
            <>
              {customerPhone && (
                <a
                  href={`tel:${customerPhone}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 text-xs font-semibold transition shadow-2xs"
                  title="Call Customer"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Call</span>
                </a>
              )}
              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                    `Salam ${customerName}, this is Ameer Perfumes verifying your order #${order.orderNumber} for ${formatPKR(
                      Number(order.totalAmount)
                    )}. Please confirm your delivery address: ${shipping.addressLine1 || ""}, ${shipping.city || ""}. Thank you!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold transition shadow-2xs"
                  title="WhatsApp Customer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>WhatsApp</span>
                </a>
              )}
              {billing.isPrepaid && !billing.isPaid ? (
                <>
                  <button
                    type="button"
                    disabled={savingStatus || cancelling}
                    onClick={() => handleVerifyAndConfirmOrder({ markAsPaid: true })}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
                    title="Mark payment Paid in Super Admin Bank (Rs. 0 bill due) and send to Master Admin"
                  >
                    {savingStatus ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Paid &amp; Confirm</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingStatus || cancelling}
                    onClick={() => handleVerifyAndConfirmOrder({ convertToCod: true })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 text-xs font-semibold shadow-2xs transition disabled:opacity-50 cursor-pointer"
                    title="Convert unpaid prepaid order to COD and send to Master Admin"
                  >
                    <span>Convert to COD</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={savingStatus || cancelling}
                  onClick={() => handleVerifyAndConfirmOrder()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
                >
                  {savingStatus ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>Confirm Order</span>
                </button>
              )}
              <button
                type="button"
                disabled={savingStatus || cancelling}
                onClick={handleMarkNotAttended}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 text-xs font-semibold transition shadow-2xs disabled:opacity-50 cursor-pointer"
                title="Customer did not attend or answer the phone call"
              >
                {savingStatus ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <PhoneOff className="w-3.5 h-3.5" />
                )}
                <span>Not Attend</span>
              </button>
              <button
                type="button"
                disabled={savingStatus || cancelling}
                onClick={handleCancelOrder}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-red-600 hover:bg-red-50 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </>
          )}

          {/* Print Invoice */}
          <Link
            href={`/admin/orders/${order.id}/invoice`}
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-xs font-semibold transition shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-neutral-500" />
            <span>Print Invoice</span>
          </Link>
        </div>
      </div>

      {/* Cancellation Notice Banner */}
      {order.status === "CANCELLED" && (
        <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-xl flex items-start gap-3 text-xs text-red-800 dark:text-red-300">
          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Order Cancelled</span>
            <span>Reason: {order.cancellationReason || "Customer cancelled during verification"}</span>
          </div>
        </div>
      )}

      {/* ── Main 2-Column Grid ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Left Column: Items & Fulfillment (2/3 width) ───────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* 1. Ordered Perfumes Card */}
          <div className="bg-white/90 dark:bg-[#141413]/90 backdrop-blur-md border border-neutral-200/90 dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/60 dark:bg-neutral-850/60">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-neutral-500" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                  Ordered Items ({order.items.length})
                </h2>
              </div>
              <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                {formatPKR(Number(order.totalAmount))}
              </span>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-100 dark:border-neutral-800 text-[10px] uppercase tracking-wider text-neutral-400 font-semibold bg-neutral-50/30 dark:bg-neutral-900">
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Size &amp; SKU</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4 text-center">Qty</th>
                    <th className="py-3 px-4 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {order.items.map((item) => (
                    <tr key={item.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-neutral-900 dark:text-neutral-100">
                        {item.productName}
                      </td>
                      <td className="py-3.5 px-4 text-neutral-500">
                        <span className="font-medium text-neutral-700 dark:text-neutral-300 mr-1">{item.variantSize}</span>
                        <span className="text-[10px] font-mono text-neutral-400">({item.variantSku})</span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-600 dark:text-neutral-400 font-medium">
                        {formatPKR(Number(item.unitPrice))}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 font-bold text-neutral-900 dark:text-neutral-100">
                          {item.quantity}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-neutral-900 dark:text-neutral-100">
                        {formatPKR(Number(item.subtotal))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Summary */}
            <div className="border-t border-neutral-200/80 dark:border-neutral-800 p-4.5 bg-neutral-50/40 dark:bg-neutral-850/40 flex justify-end">
              <div className="w-72 space-y-2 text-xs">
                <div className="flex justify-between text-neutral-500">
                  <span>Subtotal</span>
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">{formatPKR(Number(order.subtotal))}</span>
                </div>
                {Number(order.discountAmount) > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Discount ({order.coupon?.code || "Coupon"})</span>
                    <span>- {formatPKR(Number(order.discountAmount))}</span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-500">
                  <span>Shipping Fee</span>
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {Number(order.shippingFee) === 0 ? "Free Delivery" : formatPKR(Number(order.shippingFee))}
                  </span>
                </div>
                <div className="border-t border-neutral-200 dark:border-neutral-700 pt-2.5 flex justify-between font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                  <span>Order Total</span>
                  <span>{formatPKR(billing.orderTotal)}</span>
                </div>
                {billing.isPaid && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span>Amount Paid ({billing.methodLabel})</span>
                    <span>- {formatPKR(billing.amountPaid)}</span>
                  </div>
                )}
                <div className="border-t border-neutral-200 dark:border-neutral-700 pt-2 flex justify-between font-bold text-sm text-neutral-900 dark:text-neutral-100">
                  <span>{billing.isPaid ? "Payable on Delivery" : "Cash to Collect / Due"}</span>
                  <span
                    className={`text-base tabular-nums ${
                      billing.isPaid
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-gold-dark dark:text-gold"
                    }`}
                  >
                    {billing.isPaid ? "Rs. 0" : formatPKR(billing.amountDue)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Fulfillment & Dispatch Card */}
          <div className="bg-white/90 dark:bg-[#141413]/90 backdrop-blur-md border border-neutral-200/90 dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <Truck className="w-4 h-4 text-neutral-500" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                Fulfillment &amp; Dispatch Tracking
              </h2>
            </div>

            <div className="space-y-4">
              {/* Visual Pipeline Progress */}
              <div className="p-4 bg-neutral-50/80 dark:bg-neutral-850/50 rounded-xl border border-neutral-200/80 dark:border-neutral-700/60">
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider text-[11px]">
                    Dispatch Pipeline
                  </span>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-neutral-200/70 dark:bg-neutral-700/70 text-neutral-900 dark:text-neutral-100">
                    Current: {status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                  <div
                    className={`p-2.5 rounded-xl border font-semibold transition-all shadow-2xs ${
                      status === "CONFIRMED"
                        ? "bg-blue-50 border-blue-400 text-blue-700 dark:bg-blue-950/60 dark:border-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20"
                        : ["PROCESSING", "SHIPPED", "DELIVERED"].includes(status)
                        ? "bg-emerald-50/50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300"
                        : "bg-white dark:bg-neutral-800/90 border-neutral-200 dark:border-neutral-700 text-neutral-400"
                    }`}
                  >
                    1. Confirmed
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border font-semibold transition-all shadow-2xs ${
                      status === "PROCESSING"
                        ? "bg-purple-50 border-purple-400 text-purple-700 dark:bg-purple-950/60 dark:border-purple-700 dark:text-purple-300 ring-2 ring-purple-500/20"
                        : ["SHIPPED", "DELIVERED"].includes(status)
                        ? "bg-emerald-50/50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300"
                        : "bg-white dark:bg-neutral-800/90 border-neutral-200 dark:border-neutral-700 text-neutral-400"
                    }`}
                  >
                    2. In Packaging
                  </div>
                  <div
                    className={`p-2.5 rounded-xl border font-semibold transition-all shadow-2xs ${
                      status === "SHIPPED" || status === "DELIVERED"
                        ? "bg-emerald-50 border-emerald-400 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20"
                        : "bg-white dark:bg-neutral-800/90 border-neutral-200 dark:border-neutral-700 text-neutral-400"
                    }`}
                  >
                    3. Dispatched
                  </div>
                </div>
              </div>

              {/* Status action controls matching current order state */}
              {status === "PENDING" && (
                <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                        Pending Call Verification
                      </h3>
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                        Order awaiting customer phone confirmation before advancing into packaging.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {status === "CONFIRMED" && (
                <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Package className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-bold text-blue-900 dark:text-blue-200">
                        Order Confirmed — Ready for Packaging
                      </h3>
                      <p className="text-[11px] text-blue-700 dark:text-blue-300 mt-0.5">
                        Press &quot;Start Packaging&quot; to begin inspecting and boxing the artisanal perfume flacons.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={() => handleTransitionStatus(OrderStatus.PROCESSING)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
                  >
                    {savingStatus ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Package className="w-3.5 h-3.5" />
                    )}
                    <span>Start Packaging (Move to Process)</span>
                  </button>
                </div>
              )}

              {status === "PROCESSING" && (
                <div className="p-4 rounded-xl border border-purple-200 dark:border-purple-900/50 bg-purple-50/40 dark:bg-purple-950/20 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-bold text-purple-900 dark:text-purple-200">
                        In Packaging — Complete Packing &amp; Dispatch
                      </h3>
                      <p className="text-[11px] text-purple-700 dark:text-purple-300 mt-0.5">
                        Attach the courier tracking reference or dispatch slip # and dispatch to customer.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Dispatch Slip / Courier Tracking # (Optional)
                      </label>
                      <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="e.g. SLIP-8849102 / TCS-92810"
                        className="w-full h-9 border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-lg px-3 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Internal Dispatch Notes
                      </label>
                      <input
                        type="text"
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        placeholder="e.g. Flacons hand-inspected, packed with seal"
                        className="w-full h-9 border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-lg px-3 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={() => handleTransitionStatus(OrderStatus.SHIPPED)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
                  >
                    {savingStatus ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Truck className="w-3.5 h-3.5" />
                    )}
                    <span>Complete Packaging &amp; Dispatch (Ship Order)</span>
                  </button>
                </div>
              )}

              {status === "SHIPPED" && (
                <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Truck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        Order Dispatched &amp; In Transit
                      </h3>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                        This parcel has been handed over to the courier service.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Dispatch Slip / Courier Tracking #
                      </label>
                      <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="e.g. SLIP-8849102"
                        className="w-full h-9 border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-lg px-3 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Internal Dispatch Notes
                      </label>
                      <input
                        type="text"
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        placeholder="e.g. Dispatched via Leopard"
                        className="w-full h-9 border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-lg px-3 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={() => handleTransitionStatus(OrderStatus.SHIPPED)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-semibold hover:bg-black transition cursor-pointer disabled:opacity-50"
                  >
                    {savingStatus ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Update Dispatch Slip / Notes</span>
                  </button>
                </div>
              )}

              {status === "DELIVERED" && (
                <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        Order Delivered &amp; Completed
                      </h3>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                        The parcel was successfully delivered to the customer.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {status === "RETURNED" && (
                <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                        Order Returned
                      </h3>
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                        This parcel was returned back to inventory.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Status Selector: Master Admin fulfillment transitions, or Super Admin on confirmed orders */}
              {!isSuperAdmin || order.status !== "PENDING" ? (
                <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <SlidersHorizontal className="w-4 h-4 text-neutral-400 shrink-0" />
                    <span className="text-neutral-600 dark:text-neutral-400 font-semibold text-xs">
                      Fulfillment Status:
                    </span>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as OrderStatus)}
                      className="h-9 border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 rounded-xl px-3 text-xs font-semibold text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition shadow-2xs cursor-pointer"
                    >
                      <option value="CONFIRMED">CONFIRMED (Awaiting Packaging)</option>
                      <option value="PROCESSING">PROCESSING (In Packaging)</option>
                      <option value="SHIPPED">SHIPPED (With Courier / Dispatched)</option>
                      <option value="DELIVERED">DELIVERED (Completed)</option>
                      {isSuperAdmin && (
                        <option value="CANCELLED">CANCELLED (Not Confirmed)</option>
                      )}
                      <option value="RETURNED">RETURNED (Customer Return)</option>
                    </select>
                  </div>

                  {status !== order.status && (
                    <button
                      type="button"
                      disabled={savingStatus}
                      onClick={handleUpdateStatus}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-900 hover:bg-black dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-900 text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {savingStatus ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Apply &amp; Save Status</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-2 text-xs text-neutral-500">
                  <PhoneCall className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Call the customer and use the <strong>Confirm Order</strong> or <strong>Not Attend</strong> buttons in the header above.</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Right Column: Customer & Payment (1/3 width) ─────────── */}
        <div className="space-y-5">

          {/* 1. Customer & Delivery Address Card */}
          <div className="bg-white/90 dark:bg-[#141413]/90 backdrop-blur-md border border-neutral-200/90 dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-neutral-500" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                  Customer &amp; Delivery
                </h2>
              </div>
              {!isEditingAddress ? (
                <button
                  type="button"
                  onClick={handleStartEditAddress}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white bg-neutral-100/80 dark:bg-neutral-800 hover:bg-neutral-200/80 dark:hover:bg-neutral-700 transition shadow-2xs cursor-pointer"
                  title="Edit delivery address and customer contact"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit Address</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditingAddress(false)}
                  className="text-xs font-medium text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            {isEditingAddress ? (
              <form onSubmit={handleSaveAddress} className="space-y-3.5 pt-1 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Recipient Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addressData.fullName}
                    onChange={(e) => setAddressData({ ...addressData, fullName: e.target.value })}
                    placeholder="e.g. Muhammad Hassan"
                    className="w-full h-9 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Delivery Mobile / Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addressData.phone}
                    onChange={(e) => setAddressData({ ...addressData, phone: e.target.value })}
                    placeholder="e.g. 03001234567"
                    className="w-full h-9 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Street Address / House # <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={addressData.addressLine1}
                    onChange={(e) => setAddressData({ ...addressData, addressLine1: e.target.value })}
                    placeholder="House #, Street #, Sector / Area"
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 resize-none shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Address Line 2 / Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    value={addressData.addressLine2}
                    onChange={(e) => setAddressData({ ...addressData, addressLine2: e.target.value })}
                    placeholder="Near Masjid / Commercial area"
                    className="w-full h-9 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-2xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                      City <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={addressData.city}
                      onChange={(e) => setAddressData({ ...addressData, city: e.target.value })}
                      placeholder="e.g. Lahore"
                      className="w-full h-9 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                      Province <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={addressData.province}
                      onChange={(e) => setAddressData({ ...addressData, province: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-2xs cursor-pointer"
                    >
                      {pakistaniProvinces.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Postal Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={addressData.postalCode}
                    onChange={(e) => setAddressData({ ...addressData, postalCode: e.target.value })}
                    placeholder="e.g. 54000"
                    className="w-full h-9 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 shadow-2xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsEditingAddress(false)}
                    disabled={savingAddress}
                    className="px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-bold hover:opacity-90 transition cursor-pointer disabled:opacity-50 shadow-xs"
                  >
                    {savingAddress ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                    <span>Save Address</span>
                  </button>
                </div>
              </form>
            ) : (
              /* Customer Details & Read-Only Address */
              <div className="space-y-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 flex items-center justify-center font-bold text-sm text-neutral-800 dark:text-neutral-200 shadow-2xs">
                    {(customerName || "C").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <span className="font-bold text-sm text-neutral-900 dark:text-neutral-100 block">
                      {customerName}
                    </span>
                    {order.user.email && (
                      <span className="text-neutral-500 text-[11px] block">{order.user.email}</span>
                    )}
                  </div>
                </div>

                {/* Quick Contact Buttons */}
                {customerPhone && (
                  <div className="flex items-center gap-2 pt-1">
                    <a
                      href={`tel:${customerPhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/80 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 text-xs font-semibold transition shadow-2xs"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>{customerPhone}</span>
                    </a>
                    {whatsappNumber && (
                      <a
                        href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                          `Salam ${customerName}, this is Ameer Perfumes regarding your order #${order.orderNumber}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition shadow-2xs"
                        title="WhatsApp Customer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      </a>
                    )}
                  </div>
                )}

                {/* Delivery Address */}
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
                  <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Delivery Address</span>
                  </span>
                  <p className="text-neutral-800 dark:text-neutral-200 leading-relaxed font-medium pl-4.5">
                    {shipping.addressLine1 || "No street address provided"}
                    {shipping.addressLine2 ? `, ${shipping.addressLine2}` : ""}
                    <br />
                    {[shipping.city, shipping.province, shipping.postalCode].filter(Boolean).join(", ")}
                    <br />
                    Pakistan
                  </p>
                </div>

                {/* Customer Notes */}
                {order.customerNotes && (
                  <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-[11px]">
                    <span className="font-semibold text-neutral-500 uppercase tracking-wider block">Customer Note</span>
                    <p className="italic text-neutral-700 dark:text-neutral-300 mt-0.5">&quot;{order.customerNotes}&quot;</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Payment Details Card */}
          <div className="bg-white/90 dark:bg-[#141413]/90 backdrop-blur-md border border-neutral-200/90 dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-neutral-500" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                  Payment Details
                </h2>
              </div>
              <span
                className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border shadow-2xs ${
                  paymentStatus === "PAID"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                    : paymentStatus === "FAILED"
                    ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400"
                    : "bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400"
                }`}
              >
                {paymentStatus === "FAILED" ? "FAILED / REJECTED" : paymentStatus}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-neutral-500">Method</span>
                <span className="font-medium text-neutral-900 dark:text-neutral-100">
                  {formatPaymentMethod(order.paymentMethod)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-neutral-500">Order Total</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {formatPKR(billing.orderTotal)}
                </span>
              </div>

              {billing.isPaid && (
                <div className="flex justify-between">
                  <span className="text-neutral-500">Amount Paid</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatPKR(billing.amountPaid)}
                  </span>
                </div>
              )}

              <div className="flex justify-between pt-1 border-t border-neutral-100 dark:border-neutral-800">
                <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                  {billing.isPaid ? "Cash to Collect / Due" : billing.isCod ? "Cash to Collect (COD)" : "Balance Due"}
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    billing.isPaid
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-neutral-900 dark:text-neutral-100"
                  }`}
                >
                  {billing.isPaid ? "Rs. 0 (PAID)" : formatPKR(billing.amountDue)}
                </span>
              </div>

              {/* Advance Payment Details (TID, Sender, Receipt Screenshot & Notes) */}
              {order.paymentMethod !== "COD" && (() => {
                let paymentScreenshotUrl = "";
                let paymentSender = "";
                try {
                  if (order.payments?.[0]?.gatewayResponse) {
                    const parsed = JSON.parse(order.payments[0].gatewayResponse);
                    if (parsed.screenshotUrl) paymentScreenshotUrl = String(parsed.screenshotUrl);
                    if (parsed.senderAccount) paymentSender = String(parsed.senderAccount);
                  }
                } catch {}

                return (
                  <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-neutral-500">Transfer TID</span>
                      {order.payments?.[0]?.transactionReference ? (
                        <button
                          type="button"
                          onClick={() => copyTid(order.payments[0].transactionReference!)}
                          className="font-mono font-semibold text-[11px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.5 rounded border border-blue-200/60 hover:bg-blue-100 transition flex items-center gap-1 cursor-pointer"
                        >
                          <span>{order.payments[0].transactionReference}</span>
                          {copiedTid ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 opacity-60" />}
                        </button>
                      ) : (
                        <span className="text-[11px] text-amber-600 font-medium italic">No TID provided</span>
                      )}
                    </div>

                    {paymentSender && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-neutral-500">Sender Account</span>
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">{paymentSender}</span>
                      </div>
                    )}

                    {paymentScreenshotUrl ? (
                      <div className="pt-1">
                        <span className="text-neutral-500 text-[11px] block mb-1">Receipt Screenshot Proof</span>
                        <div className="flex items-center gap-2.5 p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700">
                          <div
                            onClick={() => setReceiptModalUrl(paymentScreenshotUrl)}
                            className="relative w-12 h-12 rounded overflow-hidden bg-white shrink-0 cursor-pointer border border-neutral-200 hover:opacity-80 transition"
                          >
                            <Image
                              src={paymentScreenshotUrl}
                              alt="Receipt Thumbnail"
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100 flex items-center gap-1">
                              <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                              Receipt Attached
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <button
                                type="button"
                                onClick={() => setReceiptModalUrl(paymentScreenshotUrl)}
                                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer font-medium"
                              >
                                View Preview
                              </button>
                              <span className="text-neutral-300">•</span>
                              <a
                                href={paymentScreenshotUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white inline-flex items-center gap-0.5"
                              >
                                <span>Full Size</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-neutral-400 italic">
                        No receipt screenshot uploaded
                      </div>
                    )}

                    {order.internalNotes && (
                      <div className="text-[11px] text-neutral-500 pt-1">
                        <span className="font-medium text-neutral-700 dark:text-neutral-300 block">Notes:</span>
                        <span className="font-mono text-[10px] break-words text-neutral-600 dark:text-neutral-400">
                          {order.internalNotes}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Payment Rejection Notice (Visible to both Super Admin and Master Admin) */}
              {paymentStatus === PaymentStatus.FAILED && (
                <div className="pt-2">
                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-rose-900 dark:text-rose-200">
                      <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      <span>Payment Rejected / Not Received</span>
                    </div>
                    {(() => {
                      const match = internalNotes.match(/\[PAYMENT_REJECTED\]:\s*([^|]+)/);
                      return match ? (
                        <p className="text-[11px] text-rose-700 dark:text-rose-300 leading-snug">
                          Reason: <span className="font-medium text-rose-950 dark:text-rose-100">{match[1].trim()}</span>
                        </p>
                      ) : null;
                    })()}
                  </div>
                </div>
              )}

              {/* Payment Action Buttons (Super Admin only - Master Admin has zero payment mutation rights) */}
              {isSuperAdmin ? (
                <div className="pt-2 space-y-2">
                  {order.paymentMethod !== "COD" ? (
                    paymentStatus !== PaymentStatus.PAID ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdatePayment(PaymentStatus.PAID)}
                          disabled={savingPayment}
                          className="h-8.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-xs"
                        >
                          {savingPayment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>Mark as Paid</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const match = internalNotes.match(/\[PAYMENT_REJECTED\]:\s*([^|]+)/);
                            setRejectReason(match ? match[1].trim() : "");
                            setRejectModalOpen(true);
                          }}
                          className="h-8.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 bg-rose-50/60 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 font-medium text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>{paymentStatus === PaymentStatus.FAILED ? "Update Reason" : "Reject"}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdatePayment(PaymentStatus.UNPAID)}
                          disabled={savingPayment}
                          className="h-8.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-medium transition cursor-pointer"
                        >
                          Revert to Unpaid
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setRejectReason("");
                            setRejectModalOpen(true);
                          }}
                          className="h-8.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 bg-rose-50/40 dark:bg-rose-950/30 hover:bg-rose-100 font-medium text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>Reject</span>
                        </button>
                      </div>
                    )
                  ) : (
                    <div>
                      {billing.codHandoverStatus === "COLLECTED_PENDING_SA" ? (
                        <div className="space-y-2">
                          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700 text-[11px] text-amber-900 dark:text-amber-200">
                            <span className="font-bold block">COD Cash Submitted by Master Admin</span>
                            <span>{billing.codHandoverNote || "Awaiting your cash confirmation."}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => void handleSuperAdminCodDecision("confirm")}
                              disabled={savingPayment}
                              className="h-8.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-xs"
                            >
                              {savingPayment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                              <span>Confirm Cash</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSuperAdminCodDecision("return")}
                              disabled={savingPayment}
                              className="h-8.5 rounded-lg border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1 disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Return</span>
                            </button>
                          </div>
                        </div>
                      ) : paymentStatus !== PaymentStatus.PAID ? (
                        <button
                          type="button"
                          onClick={() => handleUpdatePayment(PaymentStatus.PAID)}
                          disabled={savingPayment}
                          className="w-full h-8.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-xs"
                        >
                          {savingPayment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>Mark COD Received (Paid)</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUpdatePayment(PaymentStatus.UNPAID)}
                          disabled={savingPayment}
                          className="w-full h-8.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-xs font-medium transition cursor-pointer"
                        >
                          Revert to Unpaid
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="pt-2 space-y-2">
                  {billing.isCod &&
                  !billing.isPaid &&
                  order.status !== "PENDING" &&
                  order.status !== "CANCELLED" ? (
                    billing.codHandoverStatus === "COLLECTED_PENDING_SA" ? (
                      <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-700 text-[11px] text-indigo-800 dark:text-indigo-200 flex items-start gap-2">
                        <HandCoins className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          <strong>Sent to Super Admin:</strong> Cash handover is pending Super Admin verification.
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleSubmitCodHandover()}
                        disabled={savingPayment}
                        className="w-full h-9 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-xs"
                      >
                        {savingPayment ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <HandCoins className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {billing.codHandoverStatus === "RETURNED_TO_MASTER"
                            ? "Resubmit COD Cash to Super Admin"
                            : "Mark COD Collected → Send to SA"}
                        </span>
                      </button>
                    )
                  ) : (
                    <div className="p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-700/60 text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-gold shrink-0" />
                      <span>
                        {billing.isCod && billing.isPaid
                          ? "COD cash verified and recorded as PAID by Super Admin."
                          : "Prepaid bank verification is managed exclusively by Super Admin."}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Super Admin Team Action & T-PIN Audit Trail */}
      {isSuperAdmin && (
        <div className="bg-white dark:bg-[#141413] border border-neutral-200/90 dark:border-white/[0.08] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold-dark dark:text-gold">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                  Team Action Trail (T-PIN Audit)
                </h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Kis team member ne is order par confirm, payment, COD ya cancel action kiya.
                </p>
              </div>
            </div>
            <Link
              href="/admin/team-pins"
              className="text-[11px] font-semibold text-gold-dark dark:text-gold hover:underline"
            >
              Manage Team &amp; Logs &rarr;
            </Link>
          </div>

          {actionTrail.length === 0 ? (
            <p className="text-xs text-neutral-400 py-3">
              Is order par abhi tak koi audit action record nahi hua.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-white/[0.06] border border-neutral-200/70 dark:border-white/[0.06] rounded-xl overflow-hidden">
              {actionTrail.map((entry) => (
                <div
                  key={entry.id}
                  className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-neutral-50/40 dark:bg-white/[0.01]"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-neutral-900 dark:text-neutral-100">
                        {entry.teamMemberName}
                      </span>
                      {entry.teamMemberRole && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-200/70 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                          {entry.teamMemberRole}
                        </span>
                      )}
                      {entry.verifiedViaPin && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 font-bold">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          <span>T-PIN Verified</span>
                        </span>
                      )}
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gold/12 text-gold-dark dark:text-gold font-semibold">
                        {entry.action.replace(/^ORDER_/, "").replace(/_/g, " ")}
                      </span>
                    </div>
                    {entry.note && (
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        {entry.note}
                      </p>
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-400 shrink-0 tabular-nums">
                    {formatDate(entry.createdAt)}
                    {entry.ipAddress ? ` · ${entry.ipAddress}` : ""}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Receipt Image Inspection Modal */}
      {receiptModalUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setReceiptModalUrl(null)}
        >
          <div
            className="bg-white dark:bg-neutral-900 rounded-2xl overflow-hidden max-w-lg w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
                  Customer Payment Proof Receipt
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={receiptModalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                >
                  <span>Open Full Size</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setReceiptModalUrl(null)}
                  className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition cursor-pointer"
                  title="Close receipt preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-neutral-100 dark:bg-neutral-950 flex items-center justify-center max-h-[70vh] overflow-auto">
              <div className="relative w-full h-80 sm:h-96 rounded-lg overflow-hidden bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                <Image
                  src={receiptModalUrl}
                  alt="Customer Payment Receipt Proof"
                  fill
                  className="object-contain"
                />
              </div>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-100 dark:border-neutral-800 flex justify-between items-center text-xs">
              <span className="text-[11px] text-neutral-500">
                Verify this receipt matches the order total: {formatPKR(Number(order.totalAmount))}
              </span>
              <button
                type="button"
                onClick={() => setReceiptModalUrl(null)}
                className="px-4 py-1.5 rounded-lg bg-neutral-900 hover:bg-black text-white text-xs font-semibold cursor-pointer transition shadow-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Payment Reason Modal Dialog (Super Admin only) */}
      {isSuperAdmin && rejectModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setRejectModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-neutral-900 rounded-2xl overflow-hidden max-w-md w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
                  <XCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
                    Reject Payment Proof
                  </h3>
                  <p className="text-[10px] text-neutral-500">
                    Order #{order.orderNumber} &bull; Total Due: {formatPKR(Number(order.totalAmount))}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition cursor-pointer"
                title="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-3.5">
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Specify why this payment proof cannot be accepted or was not received in your account. The customer will be informed to rectify their payment.
              </p>

              {/* Quick Preset Reason Chips */}
              <div className="space-y-1.5">
                <span className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider block">
                  Quick Select Reason
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Funds not received in bank account",
                    "Funds not received in JazzCash / Easypaisa till",
                    "Fake or edited receipt screenshot",
                    "Invalid or non-existent Transaction ID (TRX ID)",
                    "Incorrect / partial transfer amount received",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectReason(preset)}
                      className={`text-[11px] px-2.5 py-1 rounded-md border transition cursor-pointer text-left ${
                        rejectReason === preset
                          ? "bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 font-semibold shadow-2xs"
                          : "bg-neutral-50 dark:bg-neutral-800/80 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Textarea for custom explanation */}
              <div>
                <label className="block text-[11px] font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Rejection Reason / Verification Note <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Checked account statement and no incoming deposit of Rs. 37,300 was found for TID..."
                  className="w-full p-2.5 text-xs bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white resize-none"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-3 bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-100 dark:border-neutral-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRejectPayment}
                disabled={rejectingPayment || !rejectReason.trim()}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
              >
                {rejectingPayment ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span>Confirm Payment Rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
