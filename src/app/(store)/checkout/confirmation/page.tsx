import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  CheckCircle,
  Package,
  Truck,
  CreditCard,
  Banknote,
  Smartphone,
  MessageCircle,
  Search,
  ArrowRight,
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
      items: true,
      payments: true,
      coupon: true,
    },
  });

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-2xl text-foreground mb-3">Order Not Found</h1>
        <p className="text-xs text-muted-foreground mb-6">
          We could not locate an order matching reference &quot;{orderNumber}&quot;.
        </p>
        <Link href="/">
          <Button variant="gold" size="sm">
            Return to Boutique
          </Button>
        </Link>
      </div>
    );
  }

  const shipping = order.shippingAddress as Record<string, unknown>;
  const totalAmount = Number(order.totalAmount);
  const subtotal = Number(order.subtotal);
  const shippingFee = Number(order.shippingFee);
  const discountAmount = Number(order.discountAmount);

  const getPaymentDetails = () => {
    switch (order.paymentMethod) {
      case "COD":
        return {
          icon: Banknote,
          title: "Cash on Delivery",
          instructions:
            "Your consignment is being prepared at our atelier. Please have the exact payment in Pakistani Rupees ready for the courier rider upon delivery.",
        };
      case "BANK_TRANSFER":
        return {
          icon: CreditCard,
          title: "Direct Bank Transfer (IBFT)",
          instructions:
            "Please transfer the total amount via Inter-Bank Funds Transfer (IBFT) using the details below. Once transferred, share the receipt with our Concierge.",
          bankDetails: {
            bankName: "Meezan Bank Limited",
            branch: "Clifton Executive Branch, Karachi",
            accountTitle: "Ameer Perfumes (Pvt) Ltd",
            accountNumber: "0102-0105829101",
            iban: "PK36MEZN0001020105829101",
          },
        };
      case "JAZZCASH":
        return {
          icon: Smartphone,
          title: "JazzCash Mobile Transfer",
          instructions:
            "Please transfer the order total to our authorized JazzCash merchant till. Share the transaction ID or screenshot on WhatsApp to expedite dispatch.",
          tillDetails: {
            tillNumber: "0300-8291011",
            accountTitle: "Ameer Perfumes",
          },
        };
      case "EASYPAISA":
        return {
          icon: Smartphone,
          title: "Easypaisa Account Transfer",
          instructions:
            "Please transfer the order total to our authorized Easypaisa merchant account. Share the confirmation SMS or screenshot on WhatsApp.",
          tillDetails: {
            tillNumber: "0345-8291011",
            accountTitle: "Ameer Perfumes",
          },
        };
    }
  };

  const payment = getPaymentDetails();
  const PaymentIcon = payment.icon;

  const whatsappMessage = encodeURIComponent(
    `Assalam-o-Alaikum, I have placed order #${order.orderNumber} for Rs. ${totalAmount.toLocaleString()} via ${
      payment.title
    }. Please confirm my consignment.`
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
      {/* Header Banner */}
      <div className="text-center max-w-xl mx-auto mb-10">
        <Link href="/" className="inline-block group mb-4">
          <Image
            src="/images/logo.png"
            alt="Ameer Perfumes Official Logo"
            width={180}
            height={105}
            priority
            className="h-14 sm:h-16 w-auto mx-auto object-contain transition-transform group-hover:scale-105"
          />
        </Link>
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gold/15 border border-gold/40 flex items-center justify-center">
          <CheckCircle className="w-8 h-8 text-gold-dark" />
        </div>
        <span className="text-[10px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Royal Commission Confirmed
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-foreground">
          Thank You For Your Patronage
        </h1>
        <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
          Your olfactory creations are being sealed in our atelier. An official confirmation email has been dispatched to{" "}
          <span className="font-semibold text-foreground">{String(shipping.email || "")}</span>.
        </p>

        <div className="mt-4 inline-block bg-surface-warm border border-border px-5 py-2.5 rounded-sm">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground block">
            Order Reference
          </span>
          <span className="font-serif text-lg font-semibold tracking-wider text-gold-dark">
            {order.orderNumber}
          </span>
        </div>
      </div>

      <div className="space-y-8">
        {/* Payment Instructions Card */}
        <div className="bg-background border border-gold/40 p-6 sm:p-8 rounded-sm shadow-xs space-y-4">
          <div className="flex items-center gap-3 border-b border-border pb-3">
            <PaymentIcon className="w-5 h-5 text-gold-dark" />
            <h2 className="font-serif text-lg font-medium text-foreground">
              Payment Instructions — {payment.title}
            </h2>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">{payment.instructions}</p>

          {payment.bankDetails && (
            <div className="bg-surface-warm p-4 rounded-sm border border-border text-xs space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <span className="text-[11px] text-muted-foreground block">Bank Name</span>
                  <span className="font-semibold text-foreground">{payment.bankDetails.bankName}</span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">Branch</span>
                  <span className="font-semibold text-foreground">{payment.bankDetails.branch}</span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">Account Title</span>
                  <span className="font-semibold text-foreground">
                    {payment.bankDetails.accountTitle}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">Account Number</span>
                  <span className="font-mono font-semibold text-foreground">
                    {payment.bankDetails.accountNumber}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[11px] text-muted-foreground block">IBAN (Inter-Bank Funds Transfer)</span>
                  <span className="font-mono font-semibold text-foreground tracking-wider">
                    {payment.bankDetails.iban}
                  </span>
                </div>
              </div>
            </div>
          )}

          {payment.tillDetails && (
            <div className="bg-surface-warm p-4 rounded-sm border border-border text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Merchant Till / Account:</span>
                <span className="font-mono font-semibold text-foreground">
                  {payment.tillDetails.tillNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Account Title:</span>
                <span className="font-semibold text-foreground">
                  {payment.tillDetails.accountTitle}
                </span>
              </div>
            </div>
          )}

          {/* WhatsApp Concierge Button for Payment Proof */}
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <a
              href={`https://wa.me/923001234567?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#25D366] text-white text-xs uppercase tracking-wider font-semibold rounded-sm hover:opacity-90 transition-opacity"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Concierge for Payment Proof
            </a>
          </div>
        </div>

        {/* Order Details & Items */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Items Summary */}
          <div className="bg-background border border-border p-6 rounded-sm shadow-xs space-y-4">
            <h3 className="font-serif text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2 border-b border-border pb-2.5">
              <Package className="w-4 h-4 text-gold-dark" />
              Ordered Fragrances ({order.items.length})
            </h3>

            <div className="divide-y divide-border/60 space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="pt-3 first:pt-0 flex justify-between text-xs">
                  <div>
                    <span className="font-serif font-medium text-foreground block">
                      {item.productName}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {item.variantSize} &times; {item.quantity} (SKU: {item.variantSku})
                    </span>
                  </div>
                  <span className="font-serif font-medium text-foreground">
                    {formatPKR(Number(item.subtotal))}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatPKR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Promotional Savings</span>
                  <span>- {formatPKR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>Express Courier Shipping</span>
                <span>{shippingFee === 0 ? "Complimentary" : formatPKR(shippingFee)}</span>
              </div>
              <div className="border-t border-border/60 pt-2 flex justify-between font-serif font-semibold text-sm text-foreground">
                <span>Total Amount</span>
                <span className="text-gold-dark">{formatPKR(totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Delivery & Consignment Info */}
          <div className="bg-background border border-border p-6 rounded-sm shadow-xs space-y-4">
            <h3 className="font-serif text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2 border-b border-border pb-2.5">
              <Truck className="w-4 h-4 text-gold-dark" />
              Delivery Destination
            </h3>

            <div className="text-xs space-y-2 text-muted-foreground">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                  Recipient
                </span>
                <span className="font-medium text-foreground">{String(shipping.fullName || "")}</span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                  Contact Mobile
                </span>
                <span className="font-medium text-foreground">{String(shipping.phone || "")}</span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                  Shipping Address
                </span>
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
              <div className="pt-2">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                  Estimated Arrival
                </span>
                <span className="font-semibold text-gold-dark">
                  2 to 4 Business Days via Express Courier
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link href={`/track-order`}>
            <Button variant="outline" size="sm" className="gap-2">
              <Search className="w-3.5 h-3.5" />
              Track Consignment
            </Button>
          </Link>
          <Link href="/shop">
            <Button variant="gold" size="sm" className="gap-2">
              <span>Continue Exploring</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
