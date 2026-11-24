import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatPKR, formatDate } from "@/lib/format";
import { User, Package, MapPin, LogOut } from "lucide-react";

export default async function AccountPage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center font-sans">
        <div className="h-16 w-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400 mx-auto mb-4">
          <User className="h-7 w-7 stroke-1 text-neutral-500" />
        </div>
        <h1 className="text-2xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
          Sign In to Account
        </h1>
        <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
          Access your member perks, order histories, and saved shipping destinations.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/login?callbackUrl=/account"
            className="w-full h-11 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-xs font-medium rounded-full flex items-center justify-center transition shadow-xs"
          >
            Sign in
          </Link>
          <Link
            href="/register?callbackUrl=/account"
            className="w-full h-11 border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-full flex items-center justify-center transition"
          >
            Create an account
          </Link>
        </div>
      </div>
    );
  }

  // If the authenticated user is an administrator or staff member, redirect directly to the Admin Dashboard
  const staffRoles = ["SUPER_ADMIN", "ADMIN", "ORDER_ADMIN", "MANAGER", "STAFF"];
  if (staffRoles.includes(session.user.role)) {
    redirect("/admin");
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

  const getStatusDisplay = (status: string, internalNotes?: string | null) => {
    switch (status) {
      case "DELIVERED":
        return { label: "Delivered", style: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800" };
      case "SHIPPED":
        return { label: "Dispatched", style: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800" };
      case "PROCESSING":
        return { label: "In Packaging", style: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800" };
      case "CONFIRMED":
        return { label: "Order Confirmed", style: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800" };
      case "CANCELLED":
        return { label: "Not Confirmed", style: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800" };
      default:
        return internalNotes?.includes("CALL_NOT_RECEIVED")
          ? { label: "Call Waiting (Call Not Received)", style: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800" }
          : { label: "Call Waiting (Awaiting Call)", style: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800" };
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 font-sans text-neutral-900 dark:text-neutral-100 space-y-10">
      {/* Top Profile Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-neutral-200 dark:border-neutral-800 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
            Welcome, {session.user.name || "Customer"}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            {session.user.email}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/api/auth/signout"
            className="border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-4 py-2 rounded-full text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Orders Column */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-neutral-500" />
              <h2 className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
                Order history ({orders.length})
              </h2>
            </div>
            <Link href="/shop" className="text-xs text-neutral-500 hover:underline">
              Explore more
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 rounded-2xl p-8 text-center space-y-3">
              <p className="text-xs text-neutral-500">You haven&apos;t placed any orders yet.</p>
              <Link
                href="/shop"
                className="inline-flex px-5 py-2.5 rounded-full bg-neutral-900 hover:bg-black text-white text-xs font-medium transition shadow-xs"
              >
                Start shopping
              </Link>
            </div>
          ) : (
            <div className="border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 rounded-2xl divide-y divide-neutral-200 dark:divide-neutral-800 overflow-hidden shadow-xs">
              {orders.map((o) => (
                <div key={o.id} className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
                    <div>
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100 tracking-wide">
                        {o.orderNumber}
                      </span>
                      <span className="text-neutral-400 ml-2">&middot; {formatDate(o.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          getStatusDisplay(o.status, o.internalNotes).style
                        }`}
                      >
                        {getStatusDisplay(o.status, o.internalNotes).label}
                      </span>
                      <span className="font-medium text-neutral-900 dark:text-neutral-100">
                        {formatPKR(o.totalAmount)}
                      </span>
                      <Link
                        href={`/track-order`}
                        className="text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white underline ml-1"
                      >
                        Track
                      </Link>
                    </div>
                  </div>

                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800/60 text-xs">
                    {o.items.map((item) => (
                      <div key={item.id} className="py-2 flex justify-between text-neutral-600 dark:text-neutral-400">
                        <span>
                          {item.productName} ({item.variantSize}) &times; {item.quantity}
                        </span>
                        <span className="font-medium text-neutral-900 dark:text-neutral-100">
                          {formatPKR(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Addresses Column */}
        <div className="lg:col-span-4 space-y-5">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-neutral-500" />
            <h2 className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
              Saved addresses ({addresses.length})
            </h2>
          </div>

          <div className="space-y-3">
            {addresses.length === 0 ? (
              <div className="border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 rounded-2xl p-6 text-center text-xs text-neutral-500">
                <p>No delivery addresses on file yet.</p>
                <p className="mt-1 text-[11px] text-neutral-400">
                  Addresses will automatically be saved during checkout.
                </p>
              </div>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 rounded-2xl p-5 text-xs space-y-1 shadow-xs"
                >
                  <div className="flex justify-between items-center mb-1.5">
                    <strong className="text-neutral-900 dark:text-neutral-100 font-medium">
                      {addr.fullName}
                    </strong>
                    {addr.isDefaultShipping && (
                      <span className="text-[10px] text-neutral-600 dark:text-neutral-400 font-medium border border-neutral-200 dark:border-neutral-700 px-2 py-0.5 rounded-full bg-neutral-50 dark:bg-neutral-800">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-neutral-500">{addr.addressLine1}</p>
                  {addr.addressLine2 && <p className="text-neutral-500">{addr.addressLine2}</p>}
                  <p className="text-neutral-500">
                    {addr.city}, {addr.province}
                  </p>
                  <p className="text-neutral-500">Phone: {addr.phone}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
