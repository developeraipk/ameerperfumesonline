"use client";

import { useState } from "react";
import { Search, Package, CheckCircle2, Truck, Clock, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/format";
import { toast } from "sonner";

interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number | string;
  trackingNumber?: string | null;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    variantSize: string;
    quantity: number;
    unitPrice: number | string;
  }[];
  shippingAddress: {
    fullName: string;
    city: string;
    province: string;
  };
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phoneOrEmail, setPhoneOrEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTrackedOrder(null);

    if (!orderNumber.trim()) {
      toast.error("Please enter your Order Reference (e.g. AMEER-20261102-1234).");
      return;
    }
    if (!phoneOrEmail.trim()) {
      toast.error("Please enter the contact mobile number or email used during checkout.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(
          orderNumber.trim()
        )}&phoneOrEmail=${encodeURIComponent(phoneOrEmail.trim())}`
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Order not found with the provided details.");
      }

      setTrackedOrder(data.data.order);
      toast.success("Order record located.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to track order";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DELIVERED":
        return "bg-emerald-500/10 border-emerald-500/30 text-emerald-600";
      case "SHIPPED":
        return "bg-gold/15 border-gold/40 text-gold-dark";
      case "CANCELLED":
        return "bg-red-500/10 border-red-500/30 text-red-600";
      default:
        return "bg-amber-500/10 border-amber-500/30 text-amber-600";
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <div className="text-center max-w-xl mx-auto mb-12">
        <span className="text-[10px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Courier Intelligence
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-foreground">
          Track Your Order
        </h1>
        <p className="mt-2 text-xs text-muted leading-relaxed">
          Monitor real-time fulfillment, inspection, and nationwide express courier updates for your Ameer Perfumes parcel.
        </p>
      </div>

      <div className="bg-surface border border-border p-8 sm:p-10 max-w-xl mx-auto">
        <form onSubmit={handleTrack} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
              Order Reference *
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. AMEER-20261102-1234"
              required
              className="w-full bg-background border border-border px-4 py-2.5 text-xs text-foreground focus:border-gold focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
              Mobile Number or Email *
            </label>
            <input
              type="text"
              value={phoneOrEmail}
              onChange={(e) => setPhoneOrEmail(e.target.value)}
              placeholder="03001234567 or patron@example.com"
              required
              className="w-full bg-background border border-border px-4 py-2.5 text-xs text-foreground focus:border-gold focus:outline-none transition-colors"
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 flex items-center justify-center gap-2 mt-4"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? "Verifying Records..." : "Track Consignment"}</span>
          </Button>
        </form>

        {errorMsg && (
          <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2 rounded-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {trackedOrder && (
          <div className="mt-10 pt-8 border-t border-border space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-gold-dark font-medium">
                  Order Status
                </span>
                <h3 className="font-serif text-lg text-foreground">
                  {trackedOrder.orderNumber}
                </h3>
              </div>
              <span
                className={`px-3 py-1 border text-xs uppercase tracking-wider font-semibold ${getStatusBadge(
                  trackedOrder.status
                )}`}
              >
                {trackedOrder.status}
              </span>
            </div>

            {/* Consignment Details */}
            <div className="bg-surface-warm p-4 rounded-sm text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Recipient:</span>
                <span className="font-medium text-foreground">
                  {trackedOrder.shippingAddress.fullName} ({trackedOrder.shippingAddress.city},{" "}
                  {trackedOrder.shippingAddress.province})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment Method:</span>
                <span className="font-medium text-foreground">
                  {trackedOrder.paymentMethod} ({trackedOrder.paymentStatus})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Bag Value:</span>
                <span className="font-serif font-semibold text-gold-dark">
                  {formatPKR(Number(trackedOrder.totalAmount))}
                </span>
              </div>
              {trackedOrder.trackingNumber && (
                <div className="flex justify-between border-t border-border/50 pt-2">
                  <span className="text-muted-foreground">Courier Tracking #:</span>
                  <span className="font-mono font-semibold text-foreground">
                    {trackedOrder.trackingNumber}
                  </span>
                </div>
              )}
            </div>

            {/* Stepper */}
            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-medium text-foreground">Order Placed & Registered</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Order received in our atelier on{" "}
                    {new Date(trackedOrder.createdAt).toLocaleDateString("en-PK")}.
                  </p>
                </div>
              </div>

              <div
                className={`flex items-start gap-4 ${
                  ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(trackedOrder.status)
                    ? ""
                    : "opacity-40"
                }`}
              >
                <Clock className="h-5 w-5 text-gold shrink-0" />
                <div>
                  <h4 className="text-xs font-medium text-foreground">Inspection & Olfactory Packaging</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Flacon serials verified, atomizers primed, and sealed in royal packaging.
                  </p>
                </div>
              </div>

              <div
                className={`flex items-start gap-4 ${
                  ["SHIPPED", "DELIVERED"].includes(trackedOrder.status) ? "" : "opacity-40"
                }`}
              >
                <Truck className="h-5 w-5 text-gold shrink-0" />
                <div>
                  <h4 className="text-xs font-medium text-foreground">Dispatched with Courier Partner</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Handed over to express courier for regional delivery across Pakistan.
                  </p>
                </div>
              </div>

              <div
                className={`flex items-start gap-4 ${
                  trackedOrder.status === "DELIVERED" ? "" : "opacity-40"
                }`}
              >
                <Package className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-medium text-foreground">Delivered</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Consignment delivered to your doorstep.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
