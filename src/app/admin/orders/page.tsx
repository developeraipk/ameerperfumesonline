import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OrderListTable } from "@/components/admin/order-list-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { OrderStatus } from "@prisma/client";
import { ShoppingBag } from "lucide-react";

export const dynamic = "force-dynamic";

interface AdminOrdersPageProps {
  searchParams?: Promise<{
    status?: string;
    day?: string;
    date?: string;
    payment?: string;
  }>;
}

export default async function AdminOrdersPage(props: AdminOrdersPageProps) {
  const searchParams = props.searchParams ? await props.searchParams : {};
  const session = await auth();
  const dbUser = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true },
      })
    : null;
  const userRole = dbUser?.role || session?.user?.role || "STAFF";

  // Master Admin (non-SUPER_ADMIN) can only view and fulfill orders confirmed by Super Admin
  const isSuperAdmin = userRole === "SUPER_ADMIN";
  const whereClause = !isSuperAdmin
    ? {
        status: {
          in: [
            OrderStatus.CONFIRMED,
            OrderStatus.PROCESSING,
            OrderStatus.SHIPPED,
          ],
        },
      }
    : {};

  const orders = await prisma.order.findMany({
    where: whereClause,
    include: {
      user: { select: { name: true, email: true, phone: true } },
      items: true,
      payments: { select: { transactionReference: true }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  const formattedOrders = orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : String(o.createdAt),
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    totalAmount: Number(o.totalAmount),
    trackingNumber: o.trackingNumber,
    transactionReference: o.payments[0]?.transactionReference || null,
    internalNotes: o.internalNotes,
    shippingAddress: (o.shippingAddress as Record<string, string>) || null,
    user: {
      name: o.user.name,
      email: o.user.email,
      phone: o.user.phone,
    },
    items: o.items.map((i) => ({
      id: i.id,
      productName: i.productName,
      variantSize: i.variantSize,
      quantity: i.quantity,
    })),
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isSuperAdmin ? "Orders Management" : "Confirmed Orders & Dispatch"}
        description={
          isSuperAdmin
            ? "Review incoming orders, verify customer calls, and track fulfillment across Pakistan."
            : "Fulfill verified orders, update packaging progress, and assign courier tracking."
        }
        icon={ShoppingBag}
      />
      <OrderListTable
        initialOrders={formattedOrders}
        userRole={userRole}
        initialDayFilter={searchParams.day || (searchParams.date ? `DATE:${searchParams.date}` : undefined)}
        initialStatusFilter={searchParams.status}
        initialPaymentFilter={searchParams.payment}
        initialCustomDate={searchParams.date}
      />
    </div>
  );
}
