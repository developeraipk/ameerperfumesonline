"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPKR, formatDate } from "@/lib/format";
import { toast } from "sonner";
import {
  Printer,
  Truck,
  CheckCircle,
  CreditCard,
  Package,
  User,
  MapPin,
  Loader2,
  XCircle,
} from "lucide-react";
import { OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";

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
      paidAt?: string | Date | null;
    }[];
    coupon?: {
      code: string;
      discountType: string;
      discountValue: number | string | { toString(): string };
    } | null;
  };
}

export function OrderDetailManager({ order: initialOrder }: OrderDetailProps) {
  const router = useRouter();
  const [order, setOrder] = useState(initialOrder);

  // Status transition state
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(order.paymentStatus);
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || "");
  const [internalNotes, setInternalNotes] = useState(order.internalNotes || "");

  const [savingStatus, setSavingStatus] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const shipping = order.shippingAddress as Record<string, unknown>;

  // Update Fulfillment Status & Tracking Number
  const handleUpdateStatus = async () => {
    try {
      setSavingStatus(true);
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          trackingNumber: trackingNumber.trim() || null,
          internalNotes: internalNotes.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update order status");
      }

      toast.success(data.message || "Order updated successfully.");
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

  // Update Payment Status
  const handleUpdatePayment = async (newPaymentStatus: PaymentStatus) => {
    try {
      setSavingPayment(true);
      const res = await fetch(`/api/admin/orders/${order.id}/payment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: newPaymentStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to update payment status");
      }

      toast.success(data.message || `Payment marked as ${newPaymentStatus}`);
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

  // Cancel Order & Restore Stock
  const handleCancelOrder = async () => {
    const reason = prompt(
      "Please enter the reason for cancellation (e.g. Patron requested cancellation / Invalid contact number):"
    );
    if (!reason?.trim()) return;

    try {
      setCancelling(true);
      const res = await fetch(`/api/admin/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to cancel order");
      }

      toast.success("Order cancelled. Variant inventory has been automatically restored.");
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

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="font-serif text-2xl font-semibold text-foreground">
              Order {order.orderNumber}
            </h2>
            <span
              className={`px-2.5 py-0.5 border text-xs uppercase tracking-wider font-semibold rounded ${
                order.status === "DELIVERED"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                  : order.status === "CANCELLED"
                  ? "bg-red-50 text-red-700 border-red-300"
                  : "bg-gold/10 text-gold-dark border-gold/30"
              }`}
            >
              {order.status}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Commissioned on {formatDate(order.createdAt)} • Payment Method:{" "}
            <strong>{order.paymentMethod}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href={`/admin/orders/${order.id}/invoice`} target="_blank">
            <Button variant="outline" size="sm" className="gap-2 text-xs">
              <Printer className="w-4 h-4" />
              Print Packing Slip & Invoice
            </Button>
          </Link>
        </div>
      </div>

      {order.status === "CANCELLED" && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-700 text-xs rounded-sm flex items-start gap-2.5">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block uppercase tracking-wider">
              Consignment Cancelled
            </span>
            <span>Reason: {order.cancellationReason || "No reason specified."}</span>
            <span className="block text-[11px] text-muted-foreground mt-0.5">
              Stock for all ordered flacons was automatically restored to inventory.
            </span>
          </div>
        </div>
      )}

      {/* Operations Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Step 1: Fulfillment Status Transition */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
              <Truck className="w-4 h-4 text-gold-dark" />
              Fulfillment Workflow & Courier Dispatch
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                  Consignment Status
                </label>
                <select
                  disabled={order.status === "CANCELLED"}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OrderStatus)}
                  className="w-full h-10 border border-border bg-background px-3 text-xs uppercase tracking-wider focus:outline-none focus:border-gold"
                >
                  <option value="PENDING">PENDING (Commission Received)</option>
                  <option value="CONFIRMED">CONFIRMED (Verified)</option>
                  <option value="PROCESSING">PROCESSING (Olfactory Packaging)</option>
                  <option value="SHIPPED">SHIPPED (With Courier)</option>
                  <option value="DELIVERED">DELIVERED (Received by Patron)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                  Courier Tracking # (TCS / Leopards / Trax)
                </label>
                <Input
                  disabled={order.status === "CANCELLED"}
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. TCS-7729104812"
                  className="h-10 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                Internal Dispatch Notes
              </label>
              <Input
                disabled={order.status === "CANCELLED"}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="e.g. Sealed with royal wax ribbon; Handed to Rider Imran"
                className="h-10 text-xs"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {order.status !== "CANCELLED" && (
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  disabled={cancelling}
                  className="text-xs uppercase tracking-wider text-red-600 hover:underline font-semibold flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Order & Restore Stock
                </button>
              )}

              {order.status !== "CANCELLED" && (
                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  onClick={handleUpdateStatus}
                  disabled={savingStatus}
                  className="ml-auto text-xs gap-1.5"
                >
                  {savingStatus ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Fulfillment Status"
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Step 2: Payment Reconciliation */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-gold-dark" />
              Payment Reconciliation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-surface-warm rounded-sm text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Method:</span>
                <span className="font-semibold text-foreground">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status:</span>
                <span className="font-semibold text-foreground uppercase">{paymentStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Due:</span>
                <span className="font-serif font-semibold text-gold-dark">
                  {formatPKR(Number(order.totalAmount))}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              {paymentStatus !== "PAID" ? (
                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  onClick={() => handleUpdatePayment(PaymentStatus.PAID)}
                  disabled={savingPayment}
                  className="w-full text-xs gap-1.5"
                >
                  {savingPayment ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle className="w-3.5 h-3.5" />
                  )}
                  Mark Payment as PAID
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdatePayment(PaymentStatus.UNPAID)}
                  disabled={savingPayment}
                  className="w-full text-xs text-muted-foreground"
                >
                  Revert to UNPAID
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customer & Delivery Destination Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-xs uppercase tracking-wider font-semibold text-foreground flex items-center gap-2">
              <User className="w-4 h-4 text-gold-dark" />
              Patron Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-2">
            <div>
              <span className="text-muted-foreground block text-[11px]">Name:</span>
              <span className="font-medium text-foreground">{order.user.name || "Guest Patron"}</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Email:</span>
              <span className="font-medium text-foreground">{order.user.email}</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Phone:</span>
              <span className="font-medium text-foreground">{order.user.phone || String(shipping.phone || "N/A")}</span>
            </div>
            {order.customerNotes && (
              <div className="pt-2 border-t border-border">
                <span className="text-muted-foreground block text-[11px]">Patron Special Notes:</span>
                <p className="italic text-foreground">&quot;{order.customerNotes}&quot;</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-xs uppercase tracking-wider font-semibold text-foreground flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gold-dark" />
              Delivery Destination
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-2">
            <div>
              <span className="text-muted-foreground block text-[11px]">Recipient:</span>
              <span className="font-medium text-foreground">{String(shipping.fullName || "")}</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Delivery Mobile:</span>
              <span className="font-medium text-foreground">{String(shipping.phone || "")}</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Street Address:</span>
              <span className="text-foreground leading-relaxed block">
                {String(shipping.addressLine1 || "")}
                {shipping.addressLine2 ? `, ${String(shipping.addressLine2)}` : ""}
                <br />
                {String(shipping.city || "")}, {String(shipping.province || "")}
                {shipping.postalCode ? ` - ${String(shipping.postalCode)}` : ""}
                <br />
                Pakistan
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ordered Fragrances Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Package className="w-4 h-4 text-gold-dark" />
            Consignment Items ({order.items.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Fragrance Creation</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Bottle Volume</th>
                  <th className="py-2.5 px-3">Unit Price</th>
                  <th className="py-2.5 px-3">Quantity</th>
                  <th className="py-2.5 px-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {order.items.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-warm/40">
                    <td className="py-3 px-3 font-medium text-foreground">
                      {item.productName}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-muted-foreground">
                      {item.variantSku}
                    </td>
                    <td className="py-3 px-3">{item.variantSize}</td>
                    <td className="py-3 px-3">{formatPKR(Number(item.unitPrice))}</td>
                    <td className="py-3 px-3 font-semibold">{item.quantity}</td>
                    <td className="py-3 px-3 font-serif font-semibold text-right text-foreground">
                      {formatPKR(Number(item.subtotal))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="border-t border-border mt-4 pt-4 flex justify-end">
            <div className="w-72 space-y-2 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal:</span>
                <span>{formatPKR(Number(order.subtotal))}</span>
              </div>
              {Number(order.discountAmount) > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Promotion ({order.coupon?.code || "Coupon"}):</span>
                  <span>- {formatPKR(Number(order.discountAmount))}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>Express Courier Shipping:</span>
                <span>
                  {Number(order.shippingFee) === 0 ? "Complimentary" : formatPKR(Number(order.shippingFee))}
                </span>
              </div>
              <div className="border-t border-border/80 pt-2 flex justify-between font-serif font-semibold text-sm text-foreground">
                <span>Grand Total:</span>
                <span className="text-gold-dark">{formatPKR(Number(order.totalAmount))}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
