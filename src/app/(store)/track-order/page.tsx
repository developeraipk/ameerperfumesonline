"use client";

import { useState } from "react";
import {
  Search,
  Package,
  CheckCircle2,
  Truck,
  Clock,
  AlertCircle,
  Loader2,
  PhoneCall,
  PhoneOff,
  MessageCircle,
} from "lucide-react";
import { formatPKR } from "@/lib/format";
import { toast } from "sonner";

interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number | string;
  trackingNumber?: string | null;
  internalNotes?: string | null;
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
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const orderNumberError =
    touched.orderNumber && !orderNumber.trim()
      ? "Order reference is required (e.g. AMEER-20261102-1234)."
      : null;

  const isInputValidContact = (val: string) => {
    const clean = val.trim();
    if (!clean) return false;
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
    const isPhone = /^(\+92|0)?3[0-9]{9}$/.test(clean.replace(/[-\s]/g, ""));
    return isEmail || isPhone;
  };

  const phoneOrEmailError =
    touched.phoneOrEmail && (!phoneOrEmail.trim() || !isInputValidContact(phoneOrEmail))
      ? "Please enter a valid email or 11-digit mobile (e.g. 03001234567)."
      : null;

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTrackedOrder(null);
    setTouched({ orderNumber: true, phoneOrEmail: true });

    if (!orderNumber.trim() || !isInputValidContact(phoneOrEmail)) {
      toast.error("Please enter valid order reference and contact info.");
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

  const getStatusBadge = (order: TrackedOrder) => {
    switch (order.status) {
      case "DELIVERED":
      case "SHIPPED":
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800";
      case "CONFIRMED":
      case "PROCESSING":
        return "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800";
      case "CANCELLED":
        return "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-800";
      default:
        return order.internalNotes?.includes("CALL_NOT_RECEIVED")
          ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
          : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800";
    }
  };

  const getStatusDisplayName = (order: TrackedOrder) => {
    switch (order.status) {
      case "DELIVERED":
        return "Delivered";
      case "SHIPPED":
        return "Dispatched";
      case "PROCESSING":
        return "In Packaging";
      case "CONFIRMED":
        return "Order Confirmed";
      case "CANCELLED":
        return "Not Confirmed";
      default:
        return order.internalNotes?.includes("CALL_NOT_RECEIVED")
          ? "Call Waiting (Call Not Received)"
          : "Call Waiting (Awaiting Call)";
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-20 font-sans text-neutral-900 dark:text-neutral-100">
      <div className="text-center mb-8">
        <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
          Track your order
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-neutral-500">
          Enter your order reference and contact info to monitor parcel dispatch and courier status.
        </p>
      </div>

      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-xs">
        <form onSubmit={handleTrack} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Order Reference <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              onBlur={() => markTouched("orderNumber")}
              placeholder="e.g. AMEER-20261102-1234"
              required
              className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition uppercase ${
                orderNumberError
                  ? "border-red-500 focus:ring-1 focus:ring-red-500"
                  : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
              }`}
            />
            {orderNumberError && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{orderNumberError}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
              Phone Number or Email <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={phoneOrEmail}
              onChange={(e) => setPhoneOrEmail(e.target.value)}
              onBlur={() => markTouched("phoneOrEmail")}
              placeholder="0300 1234567 or mhassan@email.com"
              required
              className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                phoneOrEmailError
                  ? "border-red-500 focus:ring-1 focus:ring-red-500"
                  : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
              }`}
            />
            {phoneOrEmailError && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{phoneOrEmailError}</span>
              </p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-sm font-medium rounded-full flex items-center justify-center gap-2 transition cursor-pointer shadow-xs disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Locating order...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Track Order</span>
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="mt-6 p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 text-xs flex items-center gap-2 rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {trackedOrder && (
          <div className="mt-8 pt-6 border-t border-neutral-200 dark:border-neutral-800 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium block">
                  Reference
                </span>
                <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  {trackedOrder.orderNumber}
                </h3>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(
                  trackedOrder
                )}`}
              >
                {getStatusDisplayName(trackedOrder)}
              </span>
            </div>

            {/* Advance Payment Rejection Alert */}
            {trackedOrder.internalNotes?.includes("PAYMENT_REJECTED") && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-900/60 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-2">
                  <p className="font-semibold text-rose-900 dark:text-rose-200">
                    Advance Payment Verification Notice
                  </p>
                  <p className="text-rose-800 dark:text-rose-300 leading-relaxed">
                    Our accounts team could not verify your advance payment transfer.
                    {(() => {
                      const match = trackedOrder.internalNotes?.match(/\[PAYMENT_REJECTED\]:\s*([^|]+)/);
                      return match ? (
                        <> Reason: <strong className="font-semibold text-rose-950 dark:text-rose-100">{match[1].trim()}</strong>.</>
                      ) : null;
                    })()}
                    {" "}Please contact our team on WhatsApp with your transfer receipt or valid Transaction Reference (TRX ID) so we can verify and dispatch your perfumes.
                  </p>
                  <div>
                    <a
                      href={`https://wa.me/923100988522?text=${encodeURIComponent(
                        `Salam Ameer Perfumes, regarding my order #${trackedOrder.orderNumber}, I am sending updated payment details for verification.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-xs transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Contact Accounts on WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Real-time Order Status Explanatory Alert */}
            {trackedOrder.status === "PENDING" && (
              trackedOrder.internalNotes?.includes("CALL_NOT_RECEIVED") ? (
                <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-start gap-3">
                  <PhoneOff className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 animate-pulse" />
                  <div className="text-xs space-y-2">
                    <p className="font-semibold text-rose-900 dark:text-rose-200">
                      Call Waiting — Call Not Received
                    </p>
                    <p className="text-rose-700/90 dark:text-rose-300 leading-relaxed">
                      We attempted to phone you on your mobile number to verify your fragrance order and delivery address, but could not connect. Please keep your phone reachable for our follow-up call, or confirm your order directly on WhatsApp with our concierge team.
                    </p>
                    <div>
                      <a
                        href={`https://wa.me/923100988522?text=${encodeURIComponent(
                          `Salam Ameer Perfumes, I have placed order #${trackedOrder.orderNumber}. I missed your verification call. Please confirm and pack my order.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-xs transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Confirm via WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-start gap-3">
                  <PhoneCall className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 animate-pulse" />
                  <div className="text-xs">
                    <p className="font-semibold text-amber-900 dark:text-amber-200">
                      Call Waiting — Awaiting Phone Confirmation Call
                    </p>
                    <p className="text-amber-700/90 dark:text-amber-400 mt-0.5 leading-relaxed">
                      We have received your order! Super Admin will call you shortly on your provided mobile number to verify your order and confirm your delivery address before passing to Master Admin for packaging.
                    </p>
                  </div>
                </div>
              )
            )}

            {(trackedOrder.status === "CONFIRMED" || trackedOrder.status === "PROCESSING") && (
              <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-xl flex items-start gap-3">
                <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-blue-900 dark:text-blue-200">
                    Order Confirmed — In Packaging
                  </p>
                  <p className="text-blue-700/90 dark:text-blue-400 mt-0.5 leading-relaxed">
                    Your order has been verified and confirmed! Master Admin is currently preparing, hand-sealing, and carefully packaging your luxury fragrance for dispatch.
                  </p>
                </div>
              </div>
            )}

            {trackedOrder.status === "SHIPPED" && (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-start gap-3">
                <Truck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                    Parcel Dispatched!
                  </p>
                  <p className="text-emerald-700/90 dark:text-emerald-400 mt-0.5 leading-relaxed">
                    Great news! Master Admin has dispatched your parcel and it is currently on its way to your destination in Pakistan.
                    {trackedOrder.trackingNumber && (
                      <span className="block mt-1 font-mono font-medium text-emerald-800 dark:text-emerald-300">
                        Dispatch Slip: {trackedOrder.trackingNumber}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            )}

            {trackedOrder.status === "DELIVERED" && (
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                    Parcel Successfully Delivered
                  </p>
                  <p className="text-emerald-700/90 dark:text-emerald-400 mt-0.5 leading-relaxed">
                    Your luxury fragrance parcel has arrived at your doorstep. We hope you love your signature scent!
                  </p>
                </div>
              </div>
            )}

            {trackedOrder.status === "CANCELLED" && (
              <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-red-900 dark:text-red-200">
                    Order Not Confirmed / Cancelled
                  </p>
                  <p className="text-red-700/90 dark:text-red-400 mt-0.5 leading-relaxed">
                    This order was not confirmed during phone verification or was cancelled. If you believe this was an error, please contact our support.
                  </p>
                </div>
              </div>
            )}

            {/* Consignment Details */}
            <div className="bg-[#fafaf7] dark:bg-neutral-800/40 p-4 rounded-xl text-xs space-y-2 border border-neutral-200/80 dark:border-neutral-800">
              <div className="flex justify-between">
                <span className="text-neutral-500">Recipient:</span>
                <span className="font-medium text-neutral-900 dark:text-neutral-100">
                  {trackedOrder.shippingAddress.fullName} ({trackedOrder.shippingAddress.city},{" "}
                  {trackedOrder.shippingAddress.province})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Payment:</span>
                <span className="font-medium text-neutral-900 dark:text-neutral-100">
                  {trackedOrder.paymentMethod} &middot; {trackedOrder.paymentStatus}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Order Total:</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {formatPKR(Number(trackedOrder.totalAmount))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">
                  {trackedOrder.paymentStatus === "PAID"
                    ? "Payable on Delivery:"
                    : trackedOrder.paymentMethod === "COD"
                    ? "Cash on Delivery Due:"
                    : "Balance Due:"}
                </span>
                <span
                  className={`font-bold ${
                    trackedOrder.paymentStatus === "PAID"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-neutral-900 dark:text-neutral-100"
                  }`}
                >
                  {trackedOrder.paymentStatus === "PAID"
                    ? "Rs. 0 (Paid)"
                    : formatPKR(Number(trackedOrder.totalAmount))}
                </span>
              </div>
              {trackedOrder.trackingNumber && (
                <div className="flex justify-between border-t border-neutral-200 dark:border-neutral-700 pt-2">
                  <span className="text-neutral-500">Dispatch Reference:</span>
                  <span className="font-mono font-medium text-neutral-900 dark:text-neutral-100">
                    {trackedOrder.trackingNumber}
                  </span>
                </div>
              )}
            </div>

            {/* Step-by-Step Progress Tracking */}
            <div className="space-y-4 pt-1">
              {/* Step 1: Placed */}
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    1. Order Received
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    Order recorded on{" "}
                    {new Date(trackedOrder.createdAt).toLocaleDateString("en-PK", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}.
                  </p>
                </div>
              </div>

              {/* Step 2: Phone Confirmation Call */}
              <div
                className={`flex items-start gap-3.5 ${
                  trackedOrder.status === "CANCELLED"
                    ? "opacity-60"
                    : ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(trackedOrder.status)
                    ? ""
                    : "opacity-90"
                }`}
              >
                {["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(trackedOrder.status) ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : trackedOrder.status === "CANCELLED" ? (
                  <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                ) : trackedOrder.internalNotes?.includes("CALL_NOT_RECEIVED") ? (
                  <PhoneOff className="h-5 w-5 text-rose-500 animate-pulse shrink-0 mt-0.5" />
                ) : (
                  <PhoneCall className="h-5 w-5 text-amber-500 animate-pulse shrink-0 mt-0.5" />
                )}
                <div>
                  <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    2. Phone Confirmation Call
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"].includes(trackedOrder.status)
                      ? "Order confirmed via phone call with customer."
                      : trackedOrder.status === "CANCELLED"
                      ? "Order was not confirmed on call."
                      : trackedOrder.internalNotes?.includes("CALL_NOT_RECEIVED")
                      ? "Call Waiting: We tried phoning you. Please keep phone reachable or message us."
                      : "Call Waiting: Awaiting phone verification call from Ameer Perfumes."}
                  </p>
                </div>
              </div>

              {/* Step 3: Packaging by Master Admin */}
              <div
                className={`flex items-start gap-3.5 ${
                  ["PROCESSING", "SHIPPED", "DELIVERED"].includes(trackedOrder.status)
                    ? ""
                    : trackedOrder.status === "CONFIRMED"
                    ? "opacity-90"
                    : "opacity-40"
                }`}
              >
                {["SHIPPED", "DELIVERED"].includes(trackedOrder.status) ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Package className="h-5 w-5 text-neutral-700 dark:text-neutral-300 shrink-0 mt-0.5" />
                )}
                <div>
                  <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    3. Parcel Packaging
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {["SHIPPED", "DELIVERED"].includes(trackedOrder.status)
                      ? "Parcel packed, sealed, and ready for dispatch."
                      : trackedOrder.status === "CONFIRMED" || trackedOrder.status === "PROCESSING"
                      ? "Master Admin is currently preparing and packing the parcel."
                      : "Parcel will be packed after phone confirmation."}
                  </p>
                </div>
              </div>

              {/* Step 4: Dispatched */}
              <div
                className={`flex items-start gap-3.5 ${
                  ["SHIPPED", "DELIVERED"].includes(trackedOrder.status) ? "" : "opacity-40"
                }`}
              >
                {["SHIPPED", "DELIVERED"].includes(trackedOrder.status) ? (
                  <Truck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Truck className="h-5 w-5 text-neutral-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    4. Dispatched
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {["SHIPPED", "DELIVERED"].includes(trackedOrder.status)
                      ? "Dispatched! Parcel is on its way to your destination in Pakistan."
                      : "Parcel has not yet been dispatched."}
                  </p>
                </div>
              </div>

              {/* Step 5: Delivered */}
              <div
                className={`flex items-start gap-3.5 ${
                  trackedOrder.status === "DELIVERED" ? "" : "opacity-40"
                }`}
              >
                <Package className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    5. Delivered
                  </h4>
                  <p className="text-[11px] text-neutral-500 mt-0.5">
                    {trackedOrder.status === "DELIVERED"
                      ? "Parcel successfully delivered to your doorstep."
                      : "Parcel will be marked delivered once received."}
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
