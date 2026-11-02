"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/stores/cart-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatPKR } from "@/lib/format";
import { pakistaniProvinces } from "@/lib/validations/checkout";
import { toast } from "sonner";
import {
  ShoppingBag,
  ShieldCheck,
  Truck,
  CreditCard,
  Banknote,
  Smartphone,
  Tag,
  Loader2,
  AlertCircle,
  ArrowLeft,
  CheckCircle,
} from "lucide-react";

const emptySubscribe = () => () => {};

export default function CheckoutPage() {
  const router = useRouter();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const cartItems = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);

  // Address State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("Karachi");
  const [province, setProvince] = useState<(typeof pakistaniProvinces)[number]>("Sindh");
  const [postalCode, setPostalCode] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");

  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "BANK_TRANSFER" | "EASYPAISA" | "JAZZCASH">("COD");

  // Coupon State
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description: string;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // Quote / Calculation State
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quote, setQuote] = useState<{
    subtotal: number;
    discountAmount: number;
    shippingFee: number;
    totalAmount: number;
    shippingZoneName: string;
    estimatedDelivery: string;
    freeShippingQualified: boolean;
  }>({
    subtotal: 0,
    discountAmount: 0,
    shippingFee: 250,
    totalAmount: 0,
    shippingZoneName: "Express Courier",
    estimatedDelivery: "2-4 Business Days",
    freeShippingQualified: false,
  });

  // Idempotency Key generated once per session
  const [idempotencyKey] = useState(() =>
    typeof window !== "undefined"
      ? `IDEMP-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      : "IDEMP-INITIAL"
  );
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Fetch Authoritative Quote from Server
  useEffect(() => {
    if (!isHydrated || cartItems.length === 0) return;

    let isMounted = true;
    const fetchQuote = async () => {
      try {
        setQuoteLoading(true);
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: cartItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
            province,
            city,
            couponCode: appliedCoupon?.code || null,
          }),
        });

        const data = await res.json();
        if (res.ok && isMounted) {
          setQuote(data.data);
        }
      } catch (err: unknown) {
        console.error("Failed to update quote:", err);
      } finally {
        if (isMounted) setQuoteLoading(false);
      }
    };

    fetchQuote();

    return () => {
      isMounted = false;
    };
  }, [isHydrated, cartItems, province, city, appliedCoupon]);

  // Handle Coupon Apply
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;

    try {
      setValidatingCoupon(true);
      const subtotal = cartItems.reduce((acc, i) => acc + i.price * i.quantity, 0);

      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput.trim(),
          subtotal,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Invalid coupon code");
      }

      setAppliedCoupon(data.data.coupon);
      setCouponInput("");
      toast.success(data.message || `Coupon applied!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to apply coupon";
      toast.error(msg);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    toast.info("Coupon removed.");
  };

  // Submit Order
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    // Client validation
    const issues: string[] = [];
    if (!fullName.trim() || fullName.trim().length < 2) issues.push("Please enter your full name.");
    if (!phone.trim() || phone.trim().length < 10) {
      issues.push("Please enter a valid Pakistani mobile number (e.g. 03001234567).");
    }
    if (!email.trim() || !email.includes("@")) issues.push("Please enter a valid email address.");
    if (!addressLine1.trim() || addressLine1.trim().length < 5) {
      issues.push("Please enter your street address or house number.");
    }
    if (!city.trim()) issues.push("Please enter your city.");
    if (cartItems.length === 0) issues.push("Your shopping bag is empty.");

    if (issues.length > 0) {
      setErrors(issues);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        items: cartItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || null,
          city: city.trim(),
          province,
          postalCode: postalCode.trim() || null,
          country: "Pakistan",
        },
        billingAddress: null,
        paymentMethod,
        couponCode: appliedCoupon?.code || null,
        customerNotes: customerNotes.trim() || null,
        idempotencyKey,
      };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error?.details && Array.isArray(data.error.details)) {
          setErrors(data.error.details.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`));
        } else {
          setErrors([data.error?.message || "Failed to place order. Please review your details."]);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      // Success: clear cart and redirect to confirmation
      clearCart();
      const orderNumber = data.data.order.orderNumber;
      toast.success("Your royal order has been placed successfully!");
      router.push(`/checkout/confirmation?orderNumber=${encodeURIComponent(orderNumber)}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to place order";
      setErrors([msg]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gold" />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <div className="w-16 h-16 mx-auto mb-4 border border-border flex items-center justify-center rounded-full bg-surface-warm">
          <ShoppingBag className="w-8 h-8 text-muted-foreground" />
        </div>
        <h1 className="font-serif text-3xl font-light text-foreground mb-2">
          Your Fragrance Bag is Empty
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-8">
          Explore our signature creations to select your bespoke olfactory formulations.
        </p>
        <Link href="/shop">
          <Button variant="gold" size="lg">
            Discover Fragrances
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      {/* Checkout Breadcrumb */}
      <div className="mb-8 flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
        <Link href="/cart" className="hover:text-gold-dark transition-colors flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" />
          Shopping Bag
        </Link>
        <span>/</span>
        <span className="text-foreground font-semibold">Secure Checkout</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Form: Delivery & Payment Details */}
        <div className="lg:col-span-7 space-y-8">
          {/* Error Banner */}
          {errors.length > 0 && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-sm text-red-600 text-xs space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Please correct the following before placing your order:
              </div>
              <ul className="list-disc list-inside space-y-0.5 ml-1">
                {errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleSubmitOrder} className="space-y-8">
            {/* Step 1: Delivery Address */}
            <div className="bg-background border border-border p-6 sm:p-8 rounded-sm shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-serif text-lg font-medium tracking-wide text-foreground">
                  1. Delivery Details
                </h2>
                <span className="text-[10px] uppercase tracking-widest text-gold-dark font-medium">
                  Pakistan Express Delivery
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Full Name *
                  </label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Syed Hamza Ali"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Pakistani Mobile *
                  </label>
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03001234567"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Email Address *
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="patron@example.com"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Street Address & House / Flat Number *
                  </label>
                  <Input
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="House 42, Street 12, Phase 6, DHA"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Apartment, Floor, Landmark (Optional)
                  </label>
                  <Input
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Near Masjid / Opposite Commercial Lane"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    City *
                  </label>
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Karachi, Lahore, Islamabad..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Province / Territory *
                  </label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value as (typeof pakistaniProvinces)[number])}
                    className="w-full h-11 border border-border bg-background px-3 text-xs uppercase tracking-wider focus:outline-none focus:border-gold"
                  >
                    {pakistaniProvinces.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Postal Code (Optional)
                  </label>
                  <Input
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="75500"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1 font-medium">
                    Country
                  </label>
                  <Input value="Pakistan" disabled className="bg-surface-warm opacity-80" />
                </div>
              </div>
            </div>

            {/* Step 2: Payment Method */}
            <div className="bg-background border border-border p-6 sm:p-8 rounded-sm shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-serif text-lg font-medium tracking-wide text-foreground">
                  2. Payment Method
                </h2>
                <span className="text-[10px] uppercase tracking-widest text-gold-dark font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Encrypted & Secure
                </span>
              </div>

              <div className="space-y-3">
                {/* Cash on Delivery */}
                <label
                  className={`flex items-start gap-3.5 p-4 border rounded-sm cursor-pointer transition-all ${
                    paymentMethod === "COD"
                      ? "border-gold bg-gold/5 ring-1 ring-gold/30"
                      : "border-border hover:bg-surface-warm"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                    className="mt-1 accent-gold"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Banknote className="w-4 h-4 text-gold-dark" />
                      <span className="font-medium text-xs uppercase tracking-wider text-foreground">
                        Cash on Delivery (COD)
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Pay with exact cash directly to the courier rider upon delivery at your doorstep anywhere in Pakistan.
                    </p>
                  </div>
                </label>

                {/* Direct Bank Transfer */}
                <label
                  className={`flex items-start gap-3.5 p-4 border rounded-sm cursor-pointer transition-all ${
                    paymentMethod === "BANK_TRANSFER"
                      ? "border-gold bg-gold/5 ring-1 ring-gold/30"
                      : "border-border hover:bg-surface-warm"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="BANK_TRANSFER"
                    checked={paymentMethod === "BANK_TRANSFER"}
                    onChange={() => setPaymentMethod("BANK_TRANSFER")}
                    className="mt-1 accent-gold"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-gold-dark" />
                      <span className="font-medium text-xs uppercase tracking-wider text-foreground">
                        Direct Bank Transfer (IBFT)
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Transfer directly to our Meezan Bank / HBL corporate accounts. Full account number, IBAN, and WhatsApp submission instructions will be shown on the order confirmation screen.
                    </p>
                  </div>
                </label>

                {/* JazzCash */}
                <label
                  className={`flex items-start gap-3.5 p-4 border rounded-sm cursor-pointer transition-all ${
                    paymentMethod === "JAZZCASH"
                      ? "border-gold bg-gold/5 ring-1 ring-gold/30"
                      : "border-border hover:bg-surface-warm"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="JAZZCASH"
                    checked={paymentMethod === "JAZZCASH"}
                    onChange={() => setPaymentMethod("JAZZCASH")}
                    className="mt-1 accent-gold"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-gold-dark" />
                      <span className="font-medium text-xs uppercase tracking-wider text-foreground">
                        JazzCash Mobile Wallet
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Fast mobile transfer to our authorized JazzCash merchant till. Details provided upon confirmation.
                    </p>
                  </div>
                </label>

                {/* Easypaisa */}
                <label
                  className={`flex items-start gap-3.5 p-4 border rounded-sm cursor-pointer transition-all ${
                    paymentMethod === "EASYPAISA"
                      ? "border-gold bg-gold/5 ring-1 ring-gold/30"
                      : "border-border hover:bg-surface-warm"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="EASYPAISA"
                    checked={paymentMethod === "EASYPAISA"}
                    onChange={() => setPaymentMethod("EASYPAISA")}
                    className="mt-1 accent-gold"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-gold-dark" />
                      <span className="font-medium text-xs uppercase tracking-wider text-foreground">
                        Easypaisa Digital Account
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Transfer directly via your Easypaisa mobile app. Details provided upon confirmation.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Special Instructions */}
            <div className="bg-background border border-border p-6 rounded-sm shadow-xs space-y-2">
              <label className="block text-xs uppercase tracking-wider text-muted-foreground font-medium">
                Delivery Instructions & Fragrance Packaging Notes (Optional)
              </label>
              <Textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="e.g. Please ring the doorbell twice / Gift wrap with royal seal ribbon..."
                className="text-xs"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="gold"
              disabled={submitting || quoteLoading}
              className="w-full h-14 text-sm tracking-[0.25em] uppercase font-semibold gap-2 shadow-md"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Securing Your Creation...
                </>
              ) : (
                `Place Order — ${formatPKR(quote.totalAmount || 0)}`
              )}
            </Button>
          </form>
        </div>

        {/* Right Sidebar: Order Summary & Coupon */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-surface border border-border p-6 rounded-sm shadow-xs space-y-6 sticky top-24">
            <div className="border-b border-border pb-3 flex items-center justify-between">
              <h3 className="font-serif text-base font-medium text-foreground">
                Order Summary
              </h3>
              <span className="text-xs text-muted-foreground">
                {cartItems.reduce((acc, i) => acc + i.quantity, 0)} Items
              </span>
            </div>

            {/* Flacon Item List */}
            <div className="divide-y divide-border/60 max-h-72 overflow-y-auto pr-1 space-y-3">
              {cartItems.map((item) => (
                <div key={item.variantId} className="flex gap-3 pt-3 first:pt-0">
                  <div className="relative w-14 h-16 bg-surface-warm shrink-0 overflow-hidden border border-border">
                    <Image
                      src={item.image || "/images/placeholder.jpg"}
                      alt={item.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-serif text-xs font-medium text-foreground truncate">
                      {item.name}
                    </h4>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {item.size} &times; {item.quantity}
                    </p>
                    <p className="font-serif text-xs font-semibold text-gold-dark mt-1">
                      {formatPKR(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Code Section */}
            <div className="border-t border-border pt-4 space-y-3">
              {appliedCoupon ? (
                <div className="p-3 bg-gold/10 border border-gold/30 rounded-sm flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-gold-dark" />
                    <div>
                      <span className="font-semibold text-foreground">{appliedCoupon.code}</span>
                      <span className="text-[11px] text-muted-foreground block">
                        {appliedCoupon.description}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-[10px] uppercase tracking-wider text-red-500 hover:underline font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code (e.g. AMEERFIRST)"
                    className="h-10 text-xs uppercase"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={validatingCoupon || !couponInput.trim()}
                    className="h-10 px-4 text-xs tracking-wider"
                  >
                    {validatingCoupon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Apply"}
                  </Button>
                </form>
              )}
            </div>

            {/* Financial Calculation Breakdown */}
            <div className="border-t border-border pt-4 space-y-2.5 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-serif font-medium text-foreground">
                  {formatPKR(quote.subtotal || cartItems.reduce((acc, i) => acc + i.price * i.quantity, 0))}
                </span>
              </div>

              {quote.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    Promotional Savings
                  </span>
                  <span className="font-serif">- {formatPKR(quote.discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-muted-foreground">
                <div className="space-y-0.5">
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-gold-dark" />
                    Shipping ({quote.shippingZoneName})
                  </span>
                  <span className="text-[10px] text-muted-foreground block">
                    {quote.estimatedDelivery}
                  </span>
                </div>
                <span className="font-serif font-medium text-foreground">
                  {quote.shippingFee === 0 ? (
                    <span className="text-gold-dark font-semibold uppercase tracking-wider text-[11px]">
                      Complimentary
                    </span>
                  ) : (
                    formatPKR(quote.shippingFee)
                  )}
                </span>
              </div>

              <div className="border-t border-border/80 pt-3 flex justify-between items-baseline">
                <span className="text-xs uppercase tracking-widest font-semibold text-foreground">
                  Total (PKR)
                </span>
                <span className="font-serif text-xl font-semibold text-gold-dark">
                  {formatPKR(quote.totalAmount || 0)}
                </span>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="pt-2 text-[10px] text-muted-foreground space-y-1.5 border-t border-border/40">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-gold" />
                <span>100% Authentic Maison Formulations</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-gold" />
                <span>Complimentary Delivery across Pakistan on orders over Rs. 10,000</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-gold" />
                <span>Serial Inspected & Tamper-Evident Sealed</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
