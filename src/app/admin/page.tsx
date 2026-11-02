import Link from "next/link";
import { AdminService } from "@/services/admin-service";
import { formatPKR } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Package,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Banknote,
  CheckCircle,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const data = await AdminService.getDashboardMetrics();
  const { financials, counts, lowStockVariants, recentOrders } = data;

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case "DELIVERED":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "SHIPPED":
        return "bg-gold/15 text-gold-dark border-gold/30";
      case "CANCELLED":
        return "bg-red-500/10 text-red-600 border-red-500/20";
      case "PROCESSING":
      case "CONFIRMED":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default:
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-foreground tracking-tight">
            Atelier Executive Overview
          </h2>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mt-1">
            Real-Time MariaDB Commercial Performance & Inventory Health
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/orders">
            <Button variant="outline" size="sm" className="gap-2">
              <ShoppingBag className="w-4 h-4" />
              Manage Orders
            </Button>
          </Link>
          <Link href="/admin/products/new">
            <Button variant="gold" size="sm" className="gap-2">
              <Package className="w-4 h-4" />
              New Perfume
            </Button>
          </Link>
        </div>
      </div>

      {/* Financials KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Gross Bag Sales
            </CardTitle>
            <TrendingUp className="w-4 h-4 text-gold-dark" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-semibold text-foreground">
              {formatPKR(financials.grossSales)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              All confirmed commissions across Pakistan
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Paid Revenue
            </CardTitle>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-semibold text-emerald-600">
              {formatPKR(financials.paidRevenue)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Collected & confirmed payments
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Unpaid COD in Transit
            </CardTitle>
            <Banknote className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-semibold text-amber-600">
              {formatPKR(financials.unpaidCodAmount)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Due upon delivery by courier riders
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pending IBFT / Wallets
            </CardTitle>
            <CreditCard className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-semibold text-blue-600">
              {formatPKR(financials.pendingIbftAmount)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Awaiting WhatsApp proof verification
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Operational Volumes Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 bg-background border border-border rounded-sm">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
            Total Orders
          </span>
          <span className="text-xl font-serif font-semibold text-foreground">
            {counts.totalOrders}
          </span>
        </div>

        <div className="p-4 bg-background border border-border rounded-sm">
          <span className="text-[10px] uppercase tracking-wider text-amber-600 block">Pending</span>
          <span className="text-xl font-serif font-semibold text-amber-600">
            {counts.pendingOrders}
          </span>
        </div>

        <div className="p-4 bg-background border border-border rounded-sm">
          <span className="text-[10px] uppercase tracking-wider text-blue-600 block">Processing</span>
          <span className="text-xl font-serif font-semibold text-blue-600">
            {counts.processingOrders + counts.confirmedOrders}
          </span>
        </div>

        <div className="p-4 bg-background border border-border rounded-sm">
          <span className="text-[10px] uppercase tracking-wider text-gold-dark block">Shipped</span>
          <span className="text-xl font-serif font-semibold text-gold-dark">
            {counts.shippedOrders}
          </span>
        </div>

        <div className="p-4 bg-background border border-border rounded-sm">
          <span className="text-[10px] uppercase tracking-wider text-emerald-600 block">Delivered</span>
          <span className="text-xl font-serif font-semibold text-emerald-600">
            {counts.deliveredOrders}
          </span>
        </div>

        <div className="p-4 bg-background border border-border rounded-sm">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">Customers</span>
          <span className="text-xl font-serif font-semibold text-foreground">
            {counts.totalCustomers}
          </span>
        </div>
      </div>

      {/* Low Stock Alerts Banner */}
      {lowStockVariants.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs uppercase tracking-wider font-semibold text-amber-700 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Critical Low Stock Notice ({lowStockVariants.length} Flacons Under Restock Threshold)
              </span>
              <Link href="/admin/inventory" className="text-[11px] underline font-medium">
                Open Inventory Ledger &rarr;
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {lowStockVariants.map((v) => (
                <div
                  key={v.id}
                  className="p-3 bg-background border border-border rounded-sm flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-serif font-medium text-foreground block">
                      {v.product.name}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {v.size} • SKU: {v.sku}
                    </span>
                  </div>
                  <span className="font-semibold text-amber-600 px-2 py-0.5 bg-amber-50 rounded">
                    {v.stockQuantity} Left
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Orders Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Recent Consignments
            </CardTitle>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Live incoming commissions awaiting fulfillment and dispatch
            </p>
          </div>
          <Link href="/admin/orders">
            <Button variant="outline" size="sm" className="gap-1 text-xs">
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Order #</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Fragrances</th>
                  <th className="py-2.5 px-3">Payment</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Total</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No customer orders recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-surface-warm/40 transition-colors">
                      <td className="py-3 px-3 font-medium text-foreground">
                        {ord.orderNumber}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-medium text-foreground block">
                          {ord.user.name || "Guest Patron"}
                        </span>
                        <span className="text-[11px] text-muted-foreground block">
                          {ord.user.email}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-muted-foreground">
                        {ord.items.map((i) => `${i.productName} (${i.variantSize})`).join(", ")}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-medium text-foreground block">
                          {ord.paymentMethod}
                        </span>
                        <span className="text-[10px] uppercase text-muted-foreground">
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase border ${getOrderStatusBadge(
                            ord.status
                          )}`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-serif font-semibold text-foreground">
                        {formatPKR(Number(ord.totalAmount))}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className="text-gold-dark hover:underline font-semibold uppercase tracking-wider text-[11px]"
                        >
                          Manage &rarr;
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
