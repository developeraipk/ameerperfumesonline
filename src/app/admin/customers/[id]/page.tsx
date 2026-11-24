import { notFound } from "next/navigation";
import { AdminService } from "@/services/admin-service";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { formatPKR, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { ArrowLeft, MapPin, Package, ExternalLink } from "lucide-react";

interface CustomerDetailPageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function AdminCustomerDetailPage({ params }: CustomerDetailPageProps) {
  await assertAdminPageAccess();

  const { id } = await params;

  let customer;
  try {
    customer = await AdminService.getAdminCustomerById(id);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/customers"
          className="p-2 border border-border hover:border-gold rounded-sm transition-colors text-muted-foreground hover:text-foreground"
          title="Back to Customers"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
            Patron Profile: {customer.name || "Anonymous Patron"}
          </h1>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
            Member since {formatDate(customer.createdAt)} • Role: {customer.role}
          </p>
        </div>
      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Lifetime Bag Spend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-sans font-bold tabular-nums text-gold-dark">
              {formatPKR(customer.totalSpend)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Confirmed commissions across all orders
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Orders Count
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-sans font-bold tabular-nums text-foreground">
              {customer.orders.length}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Historical commissions placed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Primary Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-1">
            <div className="font-medium text-foreground">{customer.email}</div>
            <div className="text-muted-foreground">{customer.phone || "No phone on file"}</div>
          </CardContent>
        </Card>
      </div>

      {/* Saved Delivery Destinations */}
      {customer.addresses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gold-dark" />
              Saved Delivery Destinations ({customer.addresses.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {customer.addresses.map((addr) => (
                <div key={addr.id} className="p-4 border border-border bg-surface-warm/40 rounded-sm text-xs space-y-1">
                  <span className="font-semibold text-foreground block">{addr.fullName}</span>
                  <span className="text-muted-foreground block">{addr.addressLine1}</span>
                  {addr.addressLine2 && (
                    <span className="text-muted-foreground block">{addr.addressLine2}</span>
                  )}
                  <span className="text-muted-foreground block">
                    {addr.city}, {addr.province} {addr.postalCode ? `- ${addr.postalCode}` : ""}
                  </span>
                  <span className="text-muted-foreground block pt-1 font-mono text-[11px]">
                    Mobile: {addr.phone}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Order History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Package className="w-4 h-4 text-gold-dark" />
            Order History ({customer.orders.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Order #</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Items</th>
                  <th className="py-2.5 px-3">Payment</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Total (PKR)</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customer.orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted-foreground">
                      No orders placed by this patron yet.
                    </td>
                  </tr>
                ) : (
                  customer.orders.map((o) => (
                    <tr key={o.id} className="hover:bg-surface-warm/40">
                      <td className="py-3 px-3 font-semibold text-foreground">{o.orderNumber}</td>
                      <td className="py-3 px-3 text-muted-foreground font-mono text-[11px]">
                        {formatDate(o.createdAt)}
                      </td>
                      <td className="py-3 px-3 text-muted-foreground">
                        {o.items.map((i) => `${i.productName} (${i.variantSize})`).join(", ")}
                      </td>
                      <td className="py-3 px-3">
                        {o.paymentMethod} ({o.paymentStatus})
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] uppercase font-semibold border bg-surface-warm">
                          {o.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-sans font-semibold tabular-nums text-gold-dark">
                        {formatPKR(Number(o.totalAmount))}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          title="Manage Order"
                          className="p-1.5 text-muted-foreground hover:text-gold-dark hover:bg-muted rounded inline-flex transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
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
