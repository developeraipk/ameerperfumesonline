import { notFound } from "next/navigation";
import Image from "next/image";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { OrderStatus } from "@prisma/client";
import { AdminService } from "@/services/admin-service";
import { formatPKR, formatDate } from "@/lib/format";
import { getOrderBillingSummary } from "@/lib/order-billing";
import { PrintButton } from "@/components/admin/print-button";

interface InvoicePageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function OrderInvoicePage({ params }: InvoicePageProps) {
  const dbUser = await assertAdminPageAccess(
    ["STAFF", "ORDER_ADMIN", "MANAGER", "ADMIN", "SUPER_ADMIN"],
    "/login?callbackUrl=/admin/orders"
  );

  const { id } = await params;

  let order;
  try {
    order = await AdminService.getAdminOrderById(id);
  } catch {
    notFound();
  }

  // Master Admin can only view invoices for orders in the dispatch pipeline
  if (dbUser.role !== "SUPER_ADMIN") {
    const allowed: OrderStatus[] = [
      OrderStatus.CONFIRMED,
      OrderStatus.PROCESSING,
      OrderStatus.SHIPPED,
      OrderStatus.DELIVERED,
    ];
    if (!allowed.includes(order.status)) {
      notFound();
    }
  }

  const shipping = order.shippingAddress as Record<string, unknown>;
  const billing = getOrderBillingSummary({
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    totalAmount: Number(order.totalAmount),
    internalNotes: order.internalNotes,
  });

  return (
    <div className="bg-white text-zinc-900 min-h-screen p-8 sm:p-12 print:p-0 font-sans">
      <div className="max-w-3xl mx-auto border border-zinc-200 print:border-none p-8 sm:p-12 shadow-sm print:shadow-none bg-white">
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex justify-between items-center mb-8 print:hidden border-b border-zinc-200 pb-4">
          <span className="text-xs uppercase tracking-wider text-zinc-500 font-medium">
            Royal Invoice & Packing Slip
          </span>
          <PrintButton />
        </div>

        {/* Invoice Header */}
        <div className="flex justify-between items-start border-b border-zinc-900 pb-6 mb-8">
          <div>
            <Image
              src="/images/logo.png"
              alt="Ameer Perfumes"
              width={160}
              height={93}
              className="h-12 w-auto object-contain mb-2"
            />
            <span className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 block font-medium">
              Haute Parfumerie • Pakistan
            </span>
            <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
              Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan
              <br />
              WhatsApp: +92 310 0988522
              <br />
              official@ameerperfumespk.com • ameerperfumespk.com
            </p>
          </div>

          <div className="text-right">
            <span className="inline-block bg-zinc-900 text-white text-[10px] uppercase font-bold tracking-widest px-3 py-1 mb-2">
              Official Consignment Invoice
            </span>
            <div className="text-xs space-y-1">
              <div>
                <span className="text-zinc-500">Order Ref:</span>{" "}
                <span className="font-mono font-bold text-zinc-900">{order.orderNumber}</span>
              </div>
              <div>
                <span className="text-zinc-500">Commission Date:</span>{" "}
                <span className="font-medium text-zinc-800">{formatDate(order.createdAt)}</span>
              </div>
              <div>
                <span className="text-zinc-500">Payment:</span>{" "}
                <span className="font-semibold text-zinc-900">
                  {billing.methodLabel} ({billing.isPaid ? "PAID" : order.paymentStatus})
                </span>
              </div>
              <div className="pt-1">
                {billing.isPaid ? (
                  <span className="inline-block border-2 border-emerald-700 text-emerald-800 bg-emerald-50 text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-xs">
                    {billing.isCod
                      ? "PAID — COD Received by Super Admin"
                      : "Paid in Full — Collect Rs. 0"}
                  </span>
                ) : billing.codHandoverStatus === "COLLECTED_PENDING_SA" ? (
                  <span className="inline-block border-2 border-indigo-700 text-indigo-900 bg-indigo-50 text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-xs">
                    COD Collected — Pending SA Verification
                  </span>
                ) : (
                  <span className="inline-block border-2 border-amber-700 text-amber-900 bg-amber-50 text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-xs">
                    {billing.isCod
                      ? `COD — Collect ${formatPKR(billing.amountDue)}`
                      : `Payment Pending — ${formatPKR(billing.amountDue)}`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Destination & Dispatch Grid */}
        <div className="grid grid-cols-2 gap-8 mb-8 text-xs">
          <div className="border border-zinc-200 p-4 rounded-xs bg-zinc-50">
            <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 block mb-1.5">
              Deliver Consignment To:
            </span>
            <span className="font-bold text-sm text-zinc-900 block">
              {String(shipping.fullName || "Patron")}
            </span>
            <span className="text-zinc-700 block mt-1 leading-relaxed">
              {String(shipping.addressLine1 || "")}
              {shipping.addressLine2 ? `, ${String(shipping.addressLine2)}` : ""}
              <br />
              {String(shipping.city || "")}, {String(shipping.province || "")}
              {shipping.postalCode ? ` - ${String(shipping.postalCode)}` : ""}
              <br />
              Pakistan
            </span>
            <span className="font-mono font-semibold text-zinc-900 block mt-2">
              Mobile: {String(shipping.phone || "")}
            </span>
          </div>

          <div className="border border-zinc-200 p-4 rounded-xs bg-zinc-50">
            <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 block mb-1.5">
              Courier Dispatch Details:
            </span>
            <div className="space-y-1 text-zinc-700">
              <div>
                <span className="text-zinc-500">Courier Tracking:</span>{" "}
                <span className="font-mono font-bold text-zinc-900">
                  {order.trackingNumber || "To be assigned upon courier pickup"}
                </span>
              </div>
              <div>
                <span className="text-zinc-500">Packaging Type:</span>{" "}
                <span>Tamper-Evident Royal Hardbox with Wax Seal</span>
              </div>
              {order.customerNotes && (
                <div className="pt-1 text-[11px] italic text-zinc-600">
                  &quot;{order.customerNotes}&quot;
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="mb-8">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-zinc-900 uppercase text-[10px] tracking-wider text-zinc-700 font-bold">
                <th className="py-2.5 px-2">#</th>
                <th className="py-2.5 px-2">Fragrance Formulation</th>
                <th className="py-2.5 px-2">SKU</th>
                <th className="py-2.5 px-2">Volume</th>
                <th className="py-2.5 px-2 text-right">Unit Price</th>
                <th className="py-2.5 px-2 text-center">Qty</th>
                <th className="py-2.5 px-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {order.items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-3 px-2 text-zinc-500">{idx + 1}</td>
                  <td className="py-3 px-2 font-semibold text-zinc-900">{item.productName}</td>
                  <td className="py-3 px-2 font-mono text-[11px] text-zinc-600">{item.variantSku}</td>
                  <td className="py-3 px-2">{item.variantSize}</td>
                  <td className="py-3 px-2 text-right">{formatPKR(Number(item.unitPrice))}</td>
                  <td className="py-3 px-2 text-center font-bold">{item.quantity}</td>
                  <td className="py-3 px-2 text-right font-bold text-zinc-900">
                    {formatPKR(Number(item.subtotal))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Financial Summary */}
        <div className="flex justify-end mb-12">
          <div className="w-80 space-y-1.5 text-xs text-zinc-700">
            <div className="flex justify-between">
              <span>Gross Subtotal:</span>
              <span className="font-semibold">{formatPKR(Number(order.subtotal))}</span>
            </div>
            {Number(order.discountAmount) > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Promotional Discount:</span>
                <span>- {formatPKR(Number(order.discountAmount))}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Express Courier Shipping:</span>
              <span className="font-semibold">
                {Number(order.shippingFee) === 0 ? "Complimentary" : formatPKR(Number(order.shippingFee))}
              </span>
            </div>
            <div className="border-t border-zinc-300 pt-1.5 flex justify-between font-semibold text-zinc-900">
              <span>Order Total (PKR):</span>
              <span>{formatPKR(billing.orderTotal)}</span>
            </div>
            {(billing.isPaid || billing.codHandoverStatus === "COLLECTED_PENDING_SA") && (
              <div
                className={`flex justify-between font-semibold ${
                  billing.isPaid ? "text-emerald-700" : "text-indigo-700"
                }`}
              >
                <span>
                  {billing.isPaid
                    ? `Amount Paid (${billing.methodLabel}):`
                    : "COD Collected (Pending SA):"}
                </span>
                <span>- {formatPKR(billing.amountPaid)}</span>
              </div>
            )}
            <div
              className={`border-t-2 pt-2.5 mt-2 px-3 py-2 rounded-xs flex justify-between items-center text-sm font-bold ${
                billing.isPaid
                  ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                  : billing.codHandoverStatus === "COLLECTED_PENDING_SA"
                  ? "border-indigo-700 bg-indigo-50 text-indigo-900"
                  : "border-zinc-900 bg-zinc-100 text-zinc-900"
              }`}
            >
              <span>
                {billing.isPaid || billing.codHandoverStatus === "COLLECTED_PENDING_SA"
                  ? "Payable on Delivery:"
                  : billing.isCod
                  ? "Cash to Collect (COD):"
                  : "Total Payable (PKR):"}
              </span>
              <span className="text-base tabular-nums">
                {billing.amountDue === 0 ? "Rs. 0" : formatPKR(billing.amountDue)}
              </span>
            </div>
            {billing.isPaid ? (
              <p className="text-[10px] text-emerald-800 font-semibold text-right pt-0.5">
                {billing.isCod
                  ? "COD cash verified by Super Admin — no balance due."
                  : "Already paid online — do not collect cash from customer."}
              </p>
            ) : billing.codHandoverStatus === "COLLECTED_PENDING_SA" ? (
              <p className="text-[10px] text-indigo-800 font-semibold text-right pt-0.5">
                Cash collected by Master Admin — awaiting Super Admin confirmation.
              </p>
            ) : null}
          </div>
        </div>

        {/* Signature & Verification Seal */}
        <div className="border-t border-zinc-300 pt-6 grid grid-cols-2 gap-8 text-[11px] text-zinc-500">
          <div>
            <span className="font-bold text-zinc-800 uppercase tracking-widest block text-[9px] mb-1">
              Quality Assurance Certification
            </span>
            <p>
              Each flacon is serialized, inspect-tested for atomizer integrity, and sealed under controlled conditions.
            </p>
          </div>
          <div className="text-right">
            <div className="h-10 border-b border-zinc-400 w-48 ml-auto mb-1"></div>
            <span className="uppercase text-[9px] tracking-wider text-zinc-600 font-semibold block">
              Authorized Dispatch Officer
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
