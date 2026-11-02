import { prisma } from "@/lib/prisma";
import { OrderListTable } from "@/components/admin/order-list-table";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    include: {
      user: { select: { name: true, email: true, phone: true } },
      items: true,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const formattedOrders = orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    createdAt: o.createdAt,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    totalAmount: Number(o.totalAmount),
    trackingNumber: o.trackingNumber,
    user: o.user,
    items: o.items.map((i) => ({
      id: i.id,
      productName: i.productName,
      variantSize: i.variantSize,
      quantity: i.quantity,
    })),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
          Order Operations & Fulfillment
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
          Process commissions, update dispatch tracking, manage COD reconciliation, and print invoices
        </p>
      </div>

      <OrderListTable initialOrders={formattedOrders} />
    </div>
  );
}
