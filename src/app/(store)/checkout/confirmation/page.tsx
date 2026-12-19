import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatPKR } from "@/lib/format";
import { OrderReviewPopup } from "@/components/storefront/order-review-popup";
import {
  TESTIMONIALS_SETTING_KEY,
  normalizeTestimonialsSettings,
} from "@/lib/testimonials";
import {
  CheckCircle2,
  Package,
  MapPin,
  PhoneCall,
  Search,
  ArrowRight,
  MessageCircle,
  CreditCard,
  ShieldCheck,
} from "lucide-react";

interface ConfirmationPageProps {
  searchParams: Promise<{ orderNumber?: string }>;
}

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({ searchParams }: ConfirmationPageProps) {
  const { orderNumber } = await searchParams;

  if (!orderNumber) {
    notFound();
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  images: { take: 1, select: { url: true } },
                },
              },
            },
          },
        },
      },
      payments: true,
      coupon: true,
    },
  });

  const settingsRecords = await prisma.storeSetting.findMany({
    where: {
      key: {
        in: [
          "bank_name",
          "bank_account_title",
          "bank_account_number",
          "bank_iban",
          "bank_branch",
          "jazzcash_account_number",
          "jazzcash_account_title",
          "easypaisa_account_number",
          "easypaisa_account_title",
          "whatsapp_phone",
          TESTIMONIALS_SETTING_KEY,
        ],
      },
    },
  });

  const settingsMap = settingsRecords.reduce((acc, curr) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {} as Record<string, string>);

  const whatsappPhone = settingsMap["whatsapp_phone"]?.replace(/[^0-9]/g, "") || "923100988522";
  const testimonialsSettings = normalizeTestimonialsSettings(
    settingsMap[TESTIMONIALS_SETTING_KEY]
  );

  if (!order) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center font-modern">
        <h1 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 mb-2">
          Order Not Found
        </h1>
        <p className="text-xs text-neutral-500 mb-6">
          We could not locate an order matching reference &quot;{orderNumber}&quot;.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 text-xs font-medium hover:bg-black dark:hover:bg-white transition"
        >
          Return to Store
        </Link>
      </div>
    );
  }

  const session = await auth();
  const shipping = (order.shippingAddress as Record<string, string>) || {};
  const totalAmount = Number(order.totalAmount);
  const subtotal = Number(order.subtotal);
  const shippingFee = Number(order.shippingFee);
  const discountAmount = Number(order.discountAmount);

  // Privacy Protection: Mask sensitive contact and address details if viewer is not the authenticated owner/admin
  const isOwnerOrStaff =
    session?.user?.id === order.userId ||
    ["SUPER_ADMIN", "ADMIN", "ORDER_ADMIN", "MANAGER", "STAFF"].includes(session?.user?.role || "");

  const maskPhone = (phone?: string) => {
    if (!phone) return "your phone";
    const clean = phone.trim();
    if (clean.length < 8) return clean;
    return `${clean.slice(0, 4)} •••• ${clean.slice(-3)}`;
  };

  const maskEmail = (email?: string) => {
    if (!email || !email.includes("@")) return email || "your email";
    const [user, domain] = email.split("@");
    if (user.length <= 2) return `${user[0]}*@${domain}`;
    return `${user[0]}••••${user.slice(-1)}@${domain}`;
  };

  const displayedPhone = isOwnerOrStaff ? (shipping.phone || "your phone") : maskPhone(shipping.phone);
  const displayedEmail = isOwnerOrStaff ? (shipping.email || "your email") : maskEmail(shipping.email);

  const isPrepaid = ["BANK_TRANSFER", "JAZZCASH", "EASYPAISA"].includes(order.paymentMethod);

  // Extract reviewable items with fallback slug resolution
  const reviewableProducts = [];
  for (const item of order.items) {
    let slug = item.variant?.product?.slug;
    let image = item.variant?.product?.images[0]?.url;
    let id = item.variant?.product?.id || item.id;
    if (!slug) {
      const matched = await prisma.product.findFirst({
        where: { name: item.productName },
        select: { id: true, slug: true, images: { take: 1, select: { url: true } } },
      });
      if (matched) {
        slug = matched.slug;
        id = matched.id;
        image = matched.images[0]?.url || "";
      }
    }
    if (slug) {
      reviewableProducts.push({
        id,
        name: item.productName,
        slug,
        size: item.variantSize,
        image,
      });
    }
  }

  const whatsappVerificationMessage = encodeURIComponent(
    `Salam Ameer Perfumes, I have placed order #${order.orderNumber} for ${formatPKR(
      totalAmount
    )} via ${order.paymentMethod}. Here is my payment receipt screenshot.`
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16 font-modern text-neutral-900 dark:text-neutral-100 space-y-8">
      {/* 1. Header & Confirmation Banner */}
      <div className="text-center space-y-4">
        <Link href="/" className="inline-block group">
          <Image
            src="/images/logo.png"
            alt="Ameer Perfumes"
            width={160}
            height={80}
            priority
            className="h-10 sm:h-12 w-auto mx-auto object-contain transition-transform group-hover:scale-105"
          />
        </Link>

        {/* Clean Success Icon */}
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-7 h-7" />
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Order Placed Successfully
          </h1>
          <p className="mt-1.5 text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
            Thank you for choosing Ameer Perfumes. A confirmation has been sent to{" "}
            <span className="font-medium text-neutral-800 dark:text-neutral-200 font-mono">
              {displayedEmail}
            </span>.
          </p>
        </div>

        {/* Order Reference Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700">
          <span className="text-xs text-neutral-500 font-medium">Order Reference:</span>
          <span className="text-xs sm:text-sm font-bold tracking-wide text-neutral-900 dark:text-neutral-100 font-mono">
            {order.orderNumber}
          </span>
        </div>
      </div>

      {/* 2. Customer Phone Confirmation Reassurance Notice */}
      <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex items-start gap-3.5 shadow-xs">
        <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0 mt-0.5">
          <PhoneCall className="w-4 h-4 animate-pulse" />
        </div>
        <div className="text-xs space-y-0.5">
          <h2 className="font-semibold text-amber-900 dark:text-amber-200 text-sm">
            We will call you shortly on {displayedPhone}
          </h2>
          <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed text-[11px] sm:text-xs">
            Our team will phone you to confirm your order details and delivery address. Once confirmed, your luxury fragrance parcel will be packed and dispatched.
          </p>
        </div>
      </div>

      {/* 2.5 Patron Fragrance Review Section & Popup (Controlled via Admin -> Comments & Reviews) */}
      {testimonialsSettings.productReviewsEnabled && (
        <OrderReviewPopup
          orderNumber={order.orderNumber}
          customerName={shipping.fullName || ""}
          products={reviewableProducts}
        />
      )}

      {/* 3. Bank / Mobile Transfer Instructions (Only shown for Prepaid methods) */}
      {isPrepaid && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <CreditCard className="w-4 h-4 text-neutral-700 dark:text-neutral-300" />
            <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
              Payment Instructions — {order.paymentMethod.replace("_", " ")}
            </h2>
          </div>

          {order.paymentMethod === "BANK_TRANSFER" && (
            <div className="bg-neutral-50 dark:bg-neutral-800/60 p-4 rounded-xl text-xs space-y-2.5 border border-neutral-200/60 dark:border-neutral-700/60">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-neutral-500 block">Bank Name</span>
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {settingsMap["bank_name"] || "Meezan Bank Limited"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-neutral-500 block">Branch</span>
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {settingsMap["bank_branch"] || "Kohat Road Branch, Bannu"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-neutral-500 block">Account Title</span>
                  <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                    {settingsMap["bank_account_title"] || "Ameer Perfumes (Pvt) Ltd"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-neutral-500 block">Account Number</span>
                  <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                    {settingsMap["bank_account_number"] || "0102-0105829101"}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[11px] text-neutral-500 block">IBAN</span>
                  <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                    {settingsMap["bank_iban"] || "PK36MEZN0001020105829101"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {(order.paymentMethod === "JAZZCASH" || order.paymentMethod === "EASYPAISA") && (
            <div className="bg-neutral-50 dark:bg-neutral-800/60 p-4 rounded-xl text-xs space-y-2 border border-neutral-200/60 dark:border-neutral-700/60">
              <div className="flex justify-between">
                <span className="text-neutral-500">Account / Till Number:</span>
                <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                  {order.paymentMethod === "JAZZCASH"
                    ? settingsMap["jazzcash_account_number"] || "03328847147"
                    : settingsMap["easypaisa_account_number"] || "03299969277"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Account Title:</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {order.paymentMethod === "JAZZCASH"
                    ? settingsMap["jazzcash_account_title"] || "Muhammad hassan"
                    : settingsMap["easypaisa_account_title"] || "Taimur Khan"}
                </span>
              </div>
            </div>
          )}

          <div className="pt-1">
            <a
              href={`https://wa.me/${whatsappPhone}?text=${whatsappVerificationMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Payment Screenshot via WhatsApp</span>
            </a>
          </div>
        </div>
      )}

      {/* 4. Order Details Grid (2 Balanced Columns) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Left Column: Items Ordered */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <Package className="w-4 h-4 text-neutral-500" />
            <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
              Ordered Fragrances ({order.items.length})
            </h2>
          </div>

          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/60 space-y-2.5">
            {order.items.map((item) => (
              <div key={item.id} className="pt-2.5 first:pt-0 flex justify-between items-start text-xs gap-3">
                <div className="min-w-0">
                  <span className="font-medium text-neutral-900 dark:text-neutral-100 block truncate">
                    {item.productName}
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    {item.variantSize} &times; {item.quantity}
                  </span>
                </div>
                <span className="font-semibold text-neutral-900 dark:text-neutral-100 shrink-0">
                  {formatPKR(Number(item.subtotal))}
                </span>
              </div>
            ))}
          </div>

          {/* Pricing Breakdown */}
          <div className="border-t border-neutral-100 dark:border-neutral-800 pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-neutral-500">
              <span>Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                <span>Discount</span>
                <span>-{formatPKR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-500">
              <span>Express Delivery</span>
              <span>{shippingFee === 0 ? "Free" : formatPKR(shippingFee)}</span>
            </div>
            <div className="border-t border-neutral-200 dark:border-neutral-700 pt-2 flex justify-between font-bold text-sm text-neutral-900 dark:text-neutral-100">
              <span>Order Total</span>
              <span className="text-gold-dark dark:text-gold">{formatPKR(totalAmount)}</span>
            </div>
            {order.paymentStatus === "PAID" ? (
              <div className="flex justify-between text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <span>Payable on Delivery (Paid)</span>
                <span>Rs. 0</span>
              </div>
            ) : order.paymentMethod === "COD" ? (
              <div className="flex justify-between text-xs font-semibold text-amber-700 dark:text-amber-400">
                <span>Cash to Pay on Delivery (COD)</span>
                <span>{formatPKR(totalAmount)}</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Column: Delivery & Payment Details */}
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
            <MapPin className="w-4 h-4 text-neutral-500" />
            <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 uppercase tracking-wider">
              Delivery Details
            </h2>
          </div>

          <div className="text-xs space-y-3">
            <div>
              <span className="text-[11px] text-neutral-500 block">Recipient</span>
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                {shipping.fullName || "Customer"}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-neutral-500 block">Mobile Contact</span>
              <span className="font-mono font-medium text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <span>{displayedPhone}</span>
                {!isOwnerOrStaff && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-neutral-400 font-sans">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>Protected</span>
                  </span>
                )}
              </span>
            </div>

            <div>
              <span className="text-[11px] text-neutral-500 block">Address</span>
              <span className="text-neutral-700 dark:text-neutral-300 leading-relaxed block">
                {shipping.addressLine1}
                {shipping.addressLine2 ? `, ${shipping.addressLine2}` : ""}
                <br />
                {shipping.city}, {shipping.province}
              </span>
            </div>

            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-neutral-500 block">Payment Method</span>
                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod.replace("_", " ")}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700">
                {order.paymentStatus}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Modern Bottom Action Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link
          href={`/track-order?orderNumber=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(
            shipping.phone || ""
          )}`}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 text-xs font-semibold hover:bg-black dark:hover:bg-white transition shadow-xs"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Track Your Order</span>
        </Link>

        <Link
          href="/shop"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
