"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { formatPKR, formatDate } from "@/lib/format";
import { appendInternalNote, getOrderBillingSummary } from "@/lib/order-billing";
import { useTeamPin } from "@/components/admin/team-pin-provider";
import { toast } from "sonner";
import {
  PhoneCall,
  PhoneOff,
  MessageSquare,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Loader2,
  MapPin,
  Clock,
  CreditCard,
  Copy,
  Check,
  Image as ImageIcon,
  X,
  ArrowRight,
} from "lucide-react";

export interface PendingOrderCallItem {
  id: string;
  orderNumber: string;
  createdAt: string;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus?: string;
  internalNotes?: string | null;
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    city?: string;
    addressLine1?: string;
  } | null;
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
  payments?: {
    id?: string;
    paymentMethod: string;
    status: string;
    transactionReference?: string | null;
    gatewayResponse?: string | null;
  }[];
}

interface SuperAdminCallQueueProps {
  initialPendingOrders: PendingOrderCallItem[];
}

export function SuperAdminCallQueue({
  initialPendingOrders,
}: SuperAdminCallQueueProps) {
  const router = useRouter();
  const { requestPin } = useTeamPin();
  const [orders, setOrders] = useState<PendingOrderCallItem[]>(initialPendingOrders);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [selectedReceiptImage, setSelectedReceiptImage] = useState<string | null>(null);
  const [copiedTid, setCopiedTid] = useState<string | null>(null);

  // Payment Rejection Dialog State
  const [rejectOrderTarget, setRejectOrderTarget] = useState<PendingOrderCallItem | null>(null);
  const [queueRejectReason, setQueueRejectReason] = useState("");
  const [isRejectingPayment, setIsRejectingPayment] = useState(false);

  const copyToClipboard = (text: string, label: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedTid(text);
      toast.success(`${label} copied!`);
      setTimeout(() => setCopiedTid(null), 2000);
    }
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

  const handleConfirmOrder = async (
    order: PendingOrderCallItem,
    options?: { markAsPaid?: boolean; convertToCod?: boolean }
  ) => {
    const markAsPaid = Boolean(options?.markAsPaid);
    const convertToCod = Boolean(options?.convertToCod);
    const authPin = await requestPin({
      title: convertToCod
        ? `Convert #${order.orderNumber} to COD`
        : markAsPaid
        ? `Paid & Confirm #${order.orderNumber}`
        : `Confirm Order #${order.orderNumber}`,
      description: convertToCod
        ? "Order unpaid prepaid se COD mein shift hoga aur Master Admin ko dispatch ke liye bheja jayega."
        : markAsPaid
        ? "Payment verify mark hogi (Bill Due: Rs. 0) aur order Master Admin ko bheja jayega."
        : "Order confirm karke Master Admin ko dispatch ke liye bheja jayega.",
      amountLabel: formatPKR(order.totalAmount),
      confirmLabel: convertToCod ? "Convert to COD" : markAsPaid ? "Verify Paid & Confirm" : "Confirm Order",
    });
    if (!authPin) return;

    try {
      setConfirmingId(order.id);
      const nextNote = appendInternalNote(
        order.internalNotes,
        convertToCod
          ? "CALL_CONFIRMED: Converted to COD by Super Admin"
          : markAsPaid
          ? "CALL_CONFIRMED & PAYMENT_VERIFIED (PAID in Super Admin Bank)"
          : "CALL_CONFIRMED: Verified and confirmed via phone call by Super Admin"
      );

      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "CONFIRMED",
          internalNotes: nextNote,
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
      const willBePaid = !convertToCod && (markAsPaid || order.paymentStatus === "PAID");
      toast.success(
        convertToCod
          ? `Order #${order.orderNumber} converted to COD${actorName} & sent to Master Admin (Collect ${formatPKR(order.totalAmount)}).`
          : willBePaid
          ? `Order #${order.orderNumber} marked PAID${actorName} (Bill: Rs. 0) and sent to Master Admin!`
          : `Order #${order.orderNumber} confirmed${actorName}! Sent to Master Admin (Collect ${formatPKR(order.totalAmount)}).`
      );
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to confirm order";
      toast.error(msg);
    } finally {
      setConfirmingId(null);
    }
  };

  const handleMarkCallNotReceived = async (order: PendingOrderCallItem) => {
    try {
      setConfirmingId(order.id);
      const timestamp = new Date().toLocaleTimeString("en-PK", {
        hour: "2-digit",
        minute: "2-digit",
        day: "numeric",
        month: "short",
      });
      const note = appendInternalNote(
        order.internalNotes,
        `CALL_NOT_RECEIVED: Customer did not answer call attempt on ${timestamp}`
      );

      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          internalNotes: note,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update call status");
      }

      toast.warning(
        `Order #${order.orderNumber}: Call marked Not Received. Customer tracking updated to Call Waiting.`
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, internalNotes: note } : o))
      );
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update call status";
      toast.error(msg);
    } finally {
      setConfirmingId(null);
    }
  };

  const handleCancelOrder = async (order: PendingOrderCallItem) => {
    const reason = prompt(
      `Please state reason why order #${order.orderNumber} is not confirmed (e.g. Patron cancelled on call / Invalid phone / Unanswered):`,
      "Not confirmed during customer phone verification call"
    );
    if (!reason?.trim()) return;

    const authPin = await requestPin({
      title: `Cancel Order #${order.orderNumber}`,
      description: `Reason: ${reason.trim()}`,
      amountLabel: formatPKR(order.totalAmount),
      confirmLabel: "Cancel Order",
    });
    if (!authPin) return;

    try {
      setConfirmingId(order.id);
      const res = await fetch(`/api/admin/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim(), ...authPin }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to cancel order");
      }

      const actorName = data.data?.actor?.name ? ` by ${data.data.actor.name}` : "";
      toast.info(`Order #${order.orderNumber} cancelled${actorName}.`);
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update order";
      toast.error(msg);
    } finally {
      setConfirmingId(null);
    }
  };

  const handleQueueRejectPayment = async () => {
    if (!rejectOrderTarget || !queueRejectReason.trim()) {
      toast.error("Please enter a reason for rejecting this payment proof.");
      return;
    }

    const authPin = await requestPin({
      title: `Reject Payment #${rejectOrderTarget.orderNumber}`,
      description: `Reason: ${queueRejectReason.trim()}`,
      amountLabel: formatPKR(rejectOrderTarget.totalAmount),
      confirmLabel: "Reject Payment",
    });
    if (!authPin) return;

    try {
      setIsRejectingPayment(true);
      const res = await fetch(`/api/admin/orders/${rejectOrderTarget.id}/payment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentStatus: "FAILED",
          reason: queueRejectReason.trim(),
          ...authPin,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to reject payment");
      }

      const actorName = data.data?.actor?.name ? ` by ${data.data.actor.name}` : "";
      toast.warning(`Order #${rejectOrderTarget.orderNumber}: Payment rejected${actorName}.`);
      const note = `[PAYMENT_REJECTED]: ${queueRejectReason.trim()}`;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === rejectOrderTarget.id
            ? {
                ...o,
                internalNotes: o.internalNotes ? `${o.internalNotes} | ${note}` : note,
                payments: o.payments?.map((p) => ({ ...p, status: "FAILED" })),
              }
            : o
        )
      );
      setRejectOrderTarget(null);
      setQueueRejectReason("");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reject payment";
      toast.error(msg);
    } finally {
      setIsRejectingPayment(false);
    }
  };

  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 sm:p-6 flex items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
              Customer Call Queue Clear
            </h3>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              All incoming customer commissions have been verified and passed to Master Admin for dispatch.
            </p>
          </div>
        </div>
        <Link
          href="/admin/orders"
          className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:text-gold dark:hover:text-gold transition-colors shrink-0 flex items-center gap-1 group"
        >
          <span>View All Orders</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-white dark:bg-[#141413] overflow-hidden shadow-xs">
      {/* Banner Header */}
      <div className="px-5 py-4 border-b border-neutral-200/80 dark:border-white/[0.06] bg-neutral-50/50 dark:bg-white/[0.02] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-2xs">
            <PhoneCall className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                Customer Phone Confirmation Queue
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                {orders.length} Pending Call{orders.length > 1 ? "s" : ""}
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Call patrons to confirm delivery address before passing to Master Admin for packaging &amp; dispatch.
            </p>
          </div>
        </div>
        <Link
          href="/admin/orders"
          className="text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-gold dark:hover:text-gold hidden sm:inline transition-colors"
        >
          Manage All &rarr;
        </Link>
      </div>

      {/* Pending Orders List */}
      <div className="divide-y divide-neutral-100 dark:divide-white/[0.04]">
        {orders.map((ord) => {
          const customerName =
            ord.shippingAddress?.fullName || ord.user.name || "Customer";
          const phone =
            ord.shippingAddress?.phone || ord.user.phone || "";
          const city = ord.shippingAddress?.city || "Pakistan";
          const waPhone = cleanWhatsApp(phone);
          const isWorking = confirmingId === ord.id;

          let senderAccount = "";
          let screenshotUrl = "";
          try {
            if (ord.payments?.[0]?.gatewayResponse) {
              const parsed = JSON.parse(ord.payments[0].gatewayResponse);
              if (parsed.senderAccount) senderAccount = String(parsed.senderAccount);
              if (parsed.screenshotUrl) screenshotUrl = String(parsed.screenshotUrl);
            }
          } catch {
            // Ignore parse errors
          }
          const trxId = ord.payments?.[0]?.transactionReference;
          const billing = getOrderBillingSummary({
            paymentMethod: ord.paymentMethod,
            paymentStatus: ord.paymentStatus || (ord.payments?.[0]?.status ?? "UNPAID"),
            totalAmount: ord.totalAmount,
          });

          return (
            <div
              key={ord.id}
              className="p-4 sm:p-5 hover:bg-neutral-50/60 dark:hover:bg-neutral-800/20 transition-colors flex flex-col xl:flex-row xl:items-center justify-between gap-4"
            >
              {/* Order Info (Left) */}
              <div className="space-y-1.5 min-w-0 flex-1">
                {/* Row 1: Order ref, date, soft status, payment badge */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/admin/orders/${ord.id}`}
                    className="font-semibold text-xs text-neutral-900 dark:text-neutral-100 hover:underline flex items-center gap-1"
                  >
                    <span>{ord.orderNumber}</span>
                    <ExternalLink className="w-3 h-3 text-neutral-400" />
                  </Link>

                  <span className="text-[11px] text-neutral-300 dark:text-neutral-700">•</span>

                  <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-neutral-400" />
                    <span>{formatDate(ord.createdAt)}</span>
                  </span>

                  {ord.internalNotes?.includes("CALL_NOT_RECEIVED") ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80">
                      <PhoneOff className="w-3 h-3 text-rose-500" />
                      <span>Call Not Received (Unanswered)</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                      <span>Awaiting Call</span>
                    </span>
                  )}

                  <span className="text-[10px] font-medium text-neutral-600 dark:text-neutral-300 px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/50 dark:border-neutral-700/50">
                    {formatPaymentMethod(ord.paymentMethod)}
                  </span>
                </div>

                {/* Row 2: Customer name, phone, city */}
                <div className="flex items-center gap-2 text-xs flex-wrap">
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {customerName}
                  </span>
                  <span className="text-neutral-300 dark:text-neutral-700">•</span>
                  {phone ? (
                    <a
                      href={`tel:${phone}`}
                      className="font-mono text-[11px] text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
                      title="Click to dial"
                    >
                      {phone}
                    </a>
                  ) : (
                    <span className="text-[11px] text-neutral-400">No phone</span>
                  )}
                  <span className="text-neutral-300 dark:text-neutral-700">•</span>
                  <span className="text-neutral-500 flex items-center gap-1 text-[11px]">
                    <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                    <span>{city}</span>
                    {ord.shippingAddress?.addressLine1 && (
                      <span className="text-neutral-400 truncate max-w-[220px]">
                        ({ord.shippingAddress.addressLine1})
                      </span>
                    )}
                  </span>
                </div>

                {/* Row 3: Items list and Total */}
                <div className="flex items-center gap-2 flex-wrap text-xs pt-0.5">
                  {ord.items.map((i, idx) => (
                    <span
                      key={idx}
                      className="text-neutral-700 dark:text-neutral-300 bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200/60 dark:border-neutral-700/60 px-2 py-0.5 rounded text-[11px]"
                    >
                      {i.productName} ({i.variantSize}) &times; {i.quantity}
                    </span>
                  ))}
                  <span className="font-bold text-neutral-900 dark:text-neutral-100 ml-1">
                    Total: {formatPKR(ord.totalAmount)}
                  </span>
                  {billing.isPaid ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                      PAID · Bill Due: Rs. 0
                    </span>
                  ) : billing.isCod ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/12 text-amber-700 dark:text-amber-400 border border-amber-500/25">
                      COD · Collect {formatPKR(billing.amountDue)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/12 text-blue-700 dark:text-blue-300 border border-blue-500/25">
                      {billing.isRejected ? "Payment Rejected" : "Unverified Prepaid"}
                    </span>
                  )}
                </div>

                {/* Row 4: Advance Payment Verification Proof (Bank / JazzCash / Easypaisa) */}
                {ord.paymentMethod !== "COD" && (
                  <div className="mt-2.5 p-3 rounded-lg border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/25 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-blue-900 dark:text-blue-300 text-[11px] bg-blue-100/70 dark:bg-blue-900/40 px-2 py-0.5 rounded">
                        <CreditCard className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                        <span>Prepaid: {formatPaymentMethod(ord.paymentMethod)}</span>
                      </span>

                      {trxId ? (
                        <div className="inline-flex items-center gap-1 text-[11px] font-mono bg-white dark:bg-neutral-900 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 text-neutral-900 dark:text-neutral-100 shadow-2xs">
                          <span className="text-neutral-400 font-sans text-[10px]">TRX ID:</span>
                          <strong className="tracking-wide">{trxId}</strong>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(trxId, "Transaction ID")}
                            className="ml-1 text-neutral-400 hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
                            title="Copy TRX ID"
                          >
                            {copiedTid === trxId ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                          No TID entered
                        </span>
                      )}

                      {senderAccount && (
                        <span className="text-[11px] text-neutral-600 dark:text-neutral-400">
                          Sender: <strong className="text-neutral-900 dark:text-neutral-100">{senderAccount}</strong>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {screenshotUrl && (
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptImage(screenshotUrl)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition shadow-2xs cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>View Screenshot</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const match = ord.internalNotes?.match(/\[PAYMENT_REJECTED\]:\s*([^|]+)/);
                          setQueueRejectReason(match ? match[1].trim() : "");
                          setRejectOrderTarget(ord);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer border ${
                          ord.internalNotes?.includes("PAYMENT_REJECTED")
                            ? "bg-rose-100 border-rose-300 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300"
                            : "border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400 bg-rose-50/60 dark:bg-rose-950/30 hover:bg-rose-100"
                        }`}
                        title="Reject payment proof with specific reason"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        <span>{ord.internalNotes?.includes("PAYMENT_REJECTED") ? "Update Rejection" : "Reject Payment"}</span>
                      </button>
                    </div>

                    {ord.internalNotes?.includes("PAYMENT_REJECTED") && (
                      <div className="w-full pt-1.5 text-[11px] text-rose-700 dark:text-rose-300 font-medium flex items-center gap-1 border-t border-rose-200/60 dark:border-rose-900/40">
                        <XCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                        <span>
                          Rejection Reason:{" "}
                          <strong>
                            {ord.internalNotes.match(/\[PAYMENT_REJECTED\]:\s*([^|]+)/)?.[1]?.trim() || "Payment not verified"}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Controls (Right) */}
              <div className="flex items-center gap-2 shrink-0 pt-2 xl:pt-0">
                {/* Contact Controls */}
                <div className="flex items-center gap-1.5">
                  {phone && (
                    <a
                      href={`tel:${phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-xs font-medium transition shadow-2xs"
                      title={`Call ${customerName}: ${phone}`}
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                      <span>Call</span>
                    </a>
                  )}

                  {waPhone && (
                    <a
                      href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                        `Salam ${customerName}, this is Ameer Perfumes calling to verify your order #${ord.orderNumber} for ${formatPKR(
                          ord.totalAmount
                        )}. Please confirm if you wish us to dispatch your perfumes to ${city}. Thank you!`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 text-xs font-medium transition shadow-2xs"
                      title={`WhatsApp ${customerName}`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>

                {/* Subtle Divider */}
                <div className="h-5 w-px bg-neutral-200 dark:bg-neutral-700 mx-0.5 hidden sm:block" />

                {/* Decision Controls */}
                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                  {/* Call Not Received / Unanswered */}
                  <button
                    type="button"
                    disabled={isWorking}
                    onClick={() => handleMarkCallNotReceived(ord)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-xs font-medium transition cursor-pointer disabled:opacity-50 shadow-2xs"
                    title="Customer did not pick up. Keeps order in queue and notifies customer on tracking page."
                  >
                    <PhoneOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Call Not Received</span>
                  </button>

                  {/* Not Confirmed (Soft Ghost / Outline) */}
                  <button
                    type="button"
                    disabled={isWorking}
                    onClick={() => handleCancelOrder(ord)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:text-red-700 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-900/60 hover:bg-red-50/60 dark:hover:bg-red-950/30 text-xs font-medium transition cursor-pointer disabled:opacity-50"
                    title="Mark order as not confirmed / cancelled"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>

                  {/* Confirm Order Actions */}
                  {billing.isPrepaid && !billing.isPaid ? (
                    <>
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => handleConfirmOrder(ord, { convertToCod: true })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-medium transition cursor-pointer disabled:opacity-50"
                        title="Switch this unpaid prepaid order to COD and send to Master Admin to collect cash"
                      >
                        <span>Convert to COD</span>
                      </button>
                      <button
                        type="button"
                        disabled={isWorking}
                        onClick={() => handleConfirmOrder(ord, { markAsPaid: true })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition shadow-xs cursor-pointer disabled:opacity-50"
                        title="Verify payment received in Super Admin Bank (sets Bill Due to Rs. 0) and send to Master Admin"
                      >
                        {isWorking ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Paid &amp; Confirm</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isWorking}
                      onClick={() => handleConfirmOrder(ord)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition shadow-xs cursor-pointer disabled:opacity-50"
                      title="Confirm order and send to Master Admin for dispatch"
                    >
                      {isWorking ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>Confirm Order</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Receipt Image Inspection Modal */}
      {selectedReceiptImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedReceiptImage(null)}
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
                  href={selectedReceiptImage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                >
                  <span>Open Full Size</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedReceiptImage(null)}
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
                  src={selectedReceiptImage}
                  alt="Customer Payment Receipt Proof"
                  fill
                  className="object-contain"
                />
              </div>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-100 dark:border-neutral-800 flex justify-between items-center text-xs">
              <span className="text-[11px] text-neutral-500">
                Verify this matches with bank/wallet statement before confirming order
              </span>
              <button
                type="button"
                onClick={() => setSelectedReceiptImage(null)}
                className="px-4 py-1.5 rounded-lg bg-neutral-900 hover:bg-black text-white text-xs font-semibold cursor-pointer transition shadow-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Reject Payment Reason Modal Dialog */}
      {rejectOrderTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setRejectOrderTarget(null)}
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
                    Order #{rejectOrderTarget.orderNumber} &bull; Total: {formatPKR(rejectOrderTarget.totalAmount)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectOrderTarget(null)}
                className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition cursor-pointer"
                title="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-3.5">
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                Specify why this payment proof cannot be accepted or was not received in your account:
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
                      onClick={() => setQueueRejectReason(preset)}
                      className={`text-[11px] px-2.5 py-1 rounded-md border transition cursor-pointer text-left ${
                        queueRejectReason === preset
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
                  value={queueRejectReason}
                  onChange={(e) => setQueueRejectReason(e.target.value)}
                  placeholder="e.g. Verified account statement and no incoming funds were found under this TID..."
                  className="w-full p-2.5 text-xs bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white resize-none"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-3 bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-100 dark:border-neutral-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectOrderTarget(null)}
                className="px-3.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleQueueRejectPayment}
                disabled={isRejectingPayment || !queueRejectReason.trim()}
                className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
              >
                {isRejectingPayment ? (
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
