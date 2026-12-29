import { notFound } from "next/navigation";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { AdminService } from "@/services/admin-service";
import { getOrderTeamActionTrail } from "@/lib/team-pins";
import { OrderDetailManager } from "@/components/admin/order-detail-manager";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OrderStatus } from "@prisma/client";

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: AdminOrderDetailPageProps) {
  const dbUser = await assertAdminPageAccess(
    ["STAFF", "ORDER_ADMIN", "MANAGER", "ADMIN", "SUPER_ADMIN"],
    "/login?callbackUrl=/admin/orders"
  );
  const userRole = dbUser.role;

  const { id } = await params;

  let order;
  try {
    order = await AdminService.getAdminOrderById(id);
  } catch {
    notFound();
  }

  // Master Admin (non-SUPER_ADMIN) cannot view unconfirmed PENDING or CANCELLED orders
  const allowedMasterAdminStatuses: OrderStatus[] = [
    OrderStatus.CONFIRMED,
    OrderStatus.PROCESSING,
    OrderStatus.SHIPPED,
    OrderStatus.DELIVERED,
    OrderStatus.RETURNED,
  ];
  if (userRole !== "SUPER_ADMIN" && !allowedMasterAdminStatuses.includes(order.status)) {
    notFound();
  }

  const actionTrail =
    userRole === "SUPER_ADMIN" ? await getOrderTeamActionTrail(id) : [];

  const formattedOrder = {
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : String(order.createdAt),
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
      gatewayResponse: p.gatewayResponse,
      paidAt: p.paidAt instanceof Date ? p.paidAt.toISOString() : p.paidAt ? String(p.paidAt) : null,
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
    <div className="space-y-4">
      {/* ── Breadcrumb / Back Link ── */}
      <div className="flex items-center gap-2 text-xs text-neutral-500">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Orders</span>
        </Link>
        <span className="text-neutral-300 dark:text-neutral-700">/</span>
        <span className="font-semibold text-neutral-900 dark:text-neutral-100">
          {formattedOrder.orderNumber}
        </span>
      </div>

      <OrderDetailManager
        order={formattedOrder}
        userRole={userRole}
        actionTrail={actionTrail}
      />
    </div>
  );
}
