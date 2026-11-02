import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatPKR, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { User, Package, MapPin, Sparkles, LogOut } from "lucide-react";

export default async function AccountPage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <div className="h-16 w-16 rounded-full border border-border flex items-center justify-center text-muted mx-auto mb-4">
          <User className="h-8 w-8 stroke-1 text-gold" />
        </div>
        <h1 className="font-serif text-2xl font-light text-foreground">Sign In to Account</h1>
        <p className="text-xs text-muted mt-2 leading-relaxed">
          Access your member perks, order histories, and saved shipping destinations.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button asChild>
            <Link href="/login">Sign In</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/register">Create an Account</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Fetch recent customer orders and addresses
  const [orders, addresses] = await Promise.all([
    prisma.order.findMany({
      where: { userId: session.user.id },
      include: { items: true, payments: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.address.findMany({
      where: { userId: session.user.id },
      orderBy: { isDefaultShipping: "desc" },
      take: 3,
    }),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-12">
      {/* Top Profile Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-8 border-b border-border gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-gold-dark font-medium">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span>Member Profile</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-light text-foreground mt-1">
            Welcome, {session.user.name || "Fragrance Connoisseur"}
          </h1>
          <p className="text-xs text-muted mt-1">
            {session.user.email} • Role: <strong className="text-foreground">{session.user.role}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/api/auth/signout"
            className="border border-border bg-surface px-4 py-2 text-xs uppercase tracking-wider text-muted hover:text-foreground hover:border-gold transition-colors inline-flex items-center gap-2"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Orders Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-gold" />
              <h2 className="font-serif text-xl font-light text-foreground">
                Recent Orders ({orders.length})
              </h2>
            </div>
            <Link href="/shop" className="text-xs text-gold-dark hover:underline">
              Explore More
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="border border-border bg-surface p-10 text-center">
              <p className="text-xs text-muted">You have not placed any orders yet.</p>
              <Button asChild size="sm" className="mt-4">
                <Link href="/shop">Start Shopping</Link>
              </Button>
            </div>
          ) : (
            <div className="border border-border bg-surface divide-y divide-border">
              {orders.map((o) => (
                <div key={o.id} className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
                    <div>
                      <span className="font-medium text-foreground tracking-wider">
                        {o.orderNumber}
                      </span>
                      <span className="text-muted ml-2">• {formatDate(o.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 bg-surface-warm border border-border text-[11px] font-medium text-foreground">
                        {o.status}
                      </span>
                      <span className="text-muted font-medium">
                        {formatPKR(o.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-border/40 text-xs">
                    {o.items.map((item) => (
                      <div key={item.id} className="py-2 flex justify-between">
                        <span>
                          {item.productName} ({item.variantSize}) × {item.quantity}
                        </span>
                        <span className="text-muted">{formatPKR(item.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Addresses Column */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-gold" />
            <h2 className="font-serif text-xl font-light text-foreground">
              Saved Addresses ({addresses.length})
            </h2>
          </div>

          <div className="space-y-4">
            {addresses.length === 0 ? (
              <div className="border border-border bg-surface p-6 text-center text-xs text-muted">
                <p>No delivery addresses on file yet.</p>
                <p className="mt-1 text-[11px]">Addresses will automatically be saved during checkout.</p>
              </div>
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="border border-border bg-surface p-5 text-xs space-y-1">
                  <div className="flex justify-between items-center mb-1">
                    <strong className="text-foreground">{addr.fullName}</strong>
                    {addr.isDefaultShipping && (
                      <span className="text-[10px] text-gold-dark font-medium uppercase tracking-wider border border-gold/40 px-1.5 py-0.5 bg-gold/5">
                        Default Shipping
                      </span>
                    )}
                  </div>
                  <p className="text-muted">{addr.addressLine1}</p>
                  {addr.addressLine2 && <p className="text-muted">{addr.addressLine2}</p>}
                  <p className="text-muted">{addr.city}, {addr.province}</p>
                  <p className="text-muted">Mobile: {addr.phone}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
