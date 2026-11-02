import { notFound } from "next/navigation";
import { AdminService } from "@/services/admin-service";
import { OrderDetailManager } from "@/components/admin/order-detail-manager";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: AdminOrderDetailPageProps) {
  const { id } = await params;

  let order;
  try {
    order = await AdminService.getAdminOrderById(id);
  } catch {
    notFound();
  }

  const formattedOrder = {
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    subtotal: Number(order.subtotal),
    discountAmount: Number(order.discountAmount),
    shippingFee: Number(order.shippingFee),
    totalAmount: Number(order.totalAmount),
    trackingNumber: order.trackingNumber,
    customerNotes: order.customerNotes,
    internalNotes: order.internalNotes,
    cancellationReason: order.cancellationReason,
    shippingAddress: order.shippingAddress as Record<string, unknown>,
    user: {
      id: order.user.id,
      name: order.user.name,
      email: order.user.email,
      phone: order.user.phone,
    },
    items: order.items.map((i) => ({
      id: i.id,
      productName: i.productName,
      variantSku: i.variantSku,
      variantSize: i.variantSize,
      unitPrice: Number(i.unitPrice),
      quantity: i.quantity,
      subtotal: Number(i.subtotal),
    })),
    payments: order.payments.map((p) => ({
      id: p.id,
      paymentMethod: p.paymentMethod,
      status: p.status,
      amount: Number(p.amount),
      transactionReference: p.transactionReference,
      paidAt: p.paidAt,
    })),
    coupon: order.coupon
      ? {
          code: order.coupon.code,
          discountType: order.coupon.discountType,
          discountValue: Number(order.coupon.discountValue),
        }
      : null,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/orders"
          className="p-2 border border-border hover:border-gold rounded-sm transition-colors text-muted-foreground hover:text-foreground"
          title="Back to Orders"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <span className="text-xs uppercase tracking-wider text-muted-foreground">
          Consignment Fulfillment Center
        </span>
      </div>

      <OrderDetailManager order={formattedOrder} />
    </div>
  );
}
