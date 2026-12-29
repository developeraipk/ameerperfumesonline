import Link from "next/link";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { AdminService } from "@/services/admin-service";
import { getTeamPinStatus } from "@/lib/team-pins";
import {
  Package,
  ShoppingBag,
  Truck,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  PhoneCall,
  ArrowRight,
  Users,
  Tag,
  Settings,
  Sliders,
  KeyRound,
} from "lucide-react";
import { OrderStatus } from "@prisma/client";
import { MasterAdminDispatchWorkbench } from "@/components/admin/master-admin-dispatch-workbench";
import { MasterAdminFinancialCards } from "@/components/admin/master-admin-financial-cards";
import { SuperAdminCallQueue } from "@/components/admin/super-admin-call-queue";
import { SuperAdminCodHandoverQueue } from "@/components/admin/super-admin-cod-handover-queue";
import { AdminFinancialCards } from "@/components/admin/admin-financial-cards";
import { RecentOrdersPreview } from "@/components/admin/recent-orders-preview";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const dbUser = await assertAdminPageAccess(
    ["STAFF", "ORDER_ADMIN", "MANAGER", "ADMIN", "SUPER_ADMIN"],
    "/login?callbackUrl=/admin"
  );
  const userRole = dbUser.role;
  const isSuperAdmin = userRole === "SUPER_ADMIN";

  // Fetch comprehensive metrics, Master Admin dispatch queue, Super Admin call queue & COD handover queue
  const [dashboardData, dispatchQueueOrders, pendingCallOrders, codHandoverOrders, teamPinStatus] = await Promise.all([
    AdminService.getDashboardMetrics(),
    !isSuperAdmin
      ? prisma.order.findMany({
          where: {
            status: {
              in: [
                OrderStatus.CONFIRMED,
                OrderStatus.PROCESSING,
                OrderStatus.SHIPPED,
                OrderStatus.DELIVERED,
              ],
            },
          },
          take: 100,
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { name: true, email: true, phone: true } },
            items: {
              select: {
                id: true,
                productName: true,
                variantSize: true,
                quantity: true,
              },
            },
            payments: { select: { transactionReference: true }, take: 1 },
          },
        })
      : Promise.resolve([]),
    isSuperAdmin
      ? prisma.order.findMany({
          where: {
            status: OrderStatus.PENDING,
          },
          take: 50,
          orderBy: { createdAt: "asc" },
          include: {
            user: { select: { name: true, email: true, phone: true } },
            items: {
              select: {
                productName: true,
                variantSize: true,
                quantity: true,
              },
            },
            payments: {
              select: {
                id: true,
                paymentMethod: true,
                status: true,
                transactionReference: true,
                gatewayResponse: true,
              },
              take: 1,
            },
          },
        })
      : Promise.resolve([]),
    isSuperAdmin ? AdminService.getCodPendingHandoverOrders() : Promise.resolve([]),
    isSuperAdmin ? getTeamPinStatus() : Promise.resolve({ enabled: false, activeCount: 0, totalCount: 0, members: [] }),
  ]);

  const { financials, counts, recentOrders } = dashboardData;

  // ---------------------------------------------------------------------------
  // 1. MASTER ADMIN (FULFILLMENT & DISPATCH STATION WITH FINANCIAL OVERVIEW)
  // ---------------------------------------------------------------------------
  if (!isSuperAdmin) {
    const formattedDispatchOrders = dispatchQueueOrders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      createdAt:
        o.createdAt instanceof Date ? o.createdAt.toISOString() : String(o.createdAt),
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod,
      totalAmount: Number(o.totalAmount),
      trackingNumber: o.trackingNumber,
      customerNotes: o.customerNotes,
      internalNotes: o.internalNotes,
      transactionReference: o.payments[0]?.transactionReference || null,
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
        {/* ── Page Header: Master Admin Luxury Banner ── */}
        <div className="relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-r from-white via-neutral-50/80 to-white dark:from-[#161615] dark:via-[#131312] dark:to-[#0f0f0e] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 font-serif">
                  Order Fulfillment Station
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shadow-2xs">
                  <UserCheck className="w-3 h-3 text-blue-500" />
                  Master Admin
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xl leading-relaxed">
                Package, inspect, and dispatch verified perfume creations with courier tracking across all Pakistan cities.
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-100 shadow-sm transition-all cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Dispatch Orders ({counts.confirmedOrders + counts.processingOrders + counts.shippedOrders})</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ── Master Admin Team KPIs (No Super Admin Bank Balances) ── */}
        <MasterAdminFinancialCards
          metrics={{
            activeDispatchCount:
              counts.confirmedOrders + counts.processingOrders + counts.shippedOrders,
            prepaidZeroDueCount: financials.masterAdminPrepaidZeroDueCount,
            codToCollectAmount: financials.codWithCourierAmount,
            codToCollectCount: financials.codWithCourierCount,
            codPendingHandoverAmount: financials.codPendingHandoverAmount,
            codPendingHandoverCount: financials.codPendingHandoverCount,
          }}
        />

        {/* ── Operational KPIs & Integrated Dispatch Workbench ── */}
        <MasterAdminDispatchWorkbench
          initialOrders={formattedDispatchOrders}
          counts={{
            confirmed: counts.confirmedOrders,
            processing: counts.processingOrders,
            shipped: counts.shippedOrders,
            delivered: counts.deliveredOrders,
            total: counts.confirmedOrders + counts.processingOrders + counts.shippedOrders,
          }}
        />
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // 2. SUPER ADMIN (CLEAN EXECUTIVE DASHBOARD & CUSTOMER CALL QUEUE)
  // ---------------------------------------------------------------------------
  const formattedPendingOrders = pendingCallOrders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : String(o.createdAt),
    totalAmount: Number(o.totalAmount),
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    internalNotes: o.internalNotes,
    shippingAddress: (o.shippingAddress as Record<string, string>) || null,
    user: {
      name: o.user.name,
      email: o.user.email,
      phone: o.user.phone,
    },
    items: o.items.map((i) => ({
      productName: i.productName,
      variantSize: i.variantSize,
      quantity: i.quantity,
    })),
    payments: o.payments?.map((p) => ({
      id: p.id,
      paymentMethod: p.paymentMethod,
      status: p.status,
      transactionReference: p.transactionReference,
      gatewayResponse: p.gatewayResponse,
    })) || [],
  }));

  const formattedRecentOrders = recentOrders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : String(o.createdAt),
    status: o.status,
    totalAmount: Number(o.totalAmount),
    shippingAddress: (o.shippingAddress as Record<string, string>) || null,
    user: {
      name: o.user.name,
      email: o.user.email,
      phone: o.user.phone,
    },
    items: o.items.map((i) => ({
      productName: i.productName,
      variantSize: i.variantSize,
      quantity: i.quantity,
    })),
  }));

  return (
    <div className="space-y-6">
      {/* ── Executive Header Banner ────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/[0.08] bg-gradient-to-r from-white via-neutral-50/80 to-white dark:from-[#161615] dark:via-[#131312] dark:to-[#0f0f0e] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 font-serif">
                Executive Portal
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gold/15 text-gold-dark dark:text-gold border border-gold/30 shadow-2xs">
                <ShieldCheck className="w-3 h-3 text-gold" />
                Super Admin
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-xl leading-relaxed">
              Sales performance, customer phone verifications, royal fragrance catalog, and Pakistan-wide order flow.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-100 shadow-sm transition-all"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Orders ({counts.totalOrders})</span>
            </Link>
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 text-neutral-800 dark:text-neutral-200 hover:border-gold/40 hover:bg-gold/5 transition-all"
            >
              <Package className="w-3.5 h-3.5 text-gold" />
              <span>Add Perfume</span>
            </Link>
            <Link
              href="/admin/delivery"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 text-neutral-800 dark:text-neutral-200 hover:border-emerald-500/40 hover:bg-emerald-500/5 transition-all"
            >
              <Truck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Delivery Pricing</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Financial KPIs (Super Admin Full 2-Team Record) ───────── */}
      <AdminFinancialCards financials={financials} />

      {/* ── Team T-PIN Setup Reminder (shown until first member added) ─ */}
      {!teamPinStatus.enabled && (
        <div className="rounded-2xl border border-amber-300/80 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/25 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                T-PIN Setup Mandatory — Order Actions abhi Locked hain
              </p>
              <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                Security ke liye bina personal T-PIN koi bhi order confirm, paid, COD convert ya cancel nahi hoga. Pehle kam az kam 1 active member + T-PIN set karein.
              </p>
            </div>
          </div>
          <Link
            href="/admin/team-pins"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 transition-colors self-start sm:self-auto"
          >
            <span>Setup Team T-PINs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* ── COD Cash Handover Queue (Submitted by Master Admin) ───── */}
      <SuperAdminCodHandoverQueue
        initialOrders={codHandoverOrders.map((o) => {
          const shipping = (o.shippingAddress as Record<string, string>) || {};
          return {
            id: o.id,
            orderNumber: o.orderNumber,
            createdAt: o.createdAt.toISOString(),
            totalAmount: Number(o.totalAmount),
            internalNotes: o.internalNotes,
            customerName: shipping.fullName || o.user.name || "Customer",
            city: shipping.city || "",
            itemsSummary: o.items
              .map((i) => `${i.productName} (${i.variantSize}) x${i.quantity}`)
              .join(", "),
          };
        })}
      />

      {/* ── Super Admin Customer Phone Confirmation Call Queue ────── */}
      <SuperAdminCallQueue initialPendingOrders={formattedPendingOrders} />

      {/* ── Operational Order Status Cards (Clickable Jump to Orders) ─ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* 1. Pending Call Verification */}
        <Link
          href="/admin/orders"
          className="group relative overflow-hidden rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-4.5 hover:border-amber-400 dark:hover:border-amber-500/40 hover:shadow-md transition-all duration-300 block"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Awaiting Call
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-1.5 font-sans tabular-nums">
                {counts.pendingOrders}
              </p>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors flex items-center gap-1 font-medium">
                <span>Requires verification</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0 text-amber-600 dark:text-amber-400 shadow-2xs group-hover:scale-105 transition-transform">
              <PhoneCall className="w-4 h-4" />
            </div>
          </div>
        </Link>

        {/* 2. In Packaging */}
        <Link
          href="/admin/orders"
          className="group relative overflow-hidden rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-4.5 hover:border-purple-400 dark:hover:border-purple-500/40 hover:shadow-md transition-all duration-300 block"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
                In Packaging
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-1.5 font-sans tabular-nums">
                {counts.processingOrders}
              </p>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors flex items-center gap-1 font-medium">
                <span>Fulfillment packaging</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/25 flex items-center justify-center shrink-0 text-purple-600 dark:text-purple-400 shadow-2xs group-hover:scale-105 transition-transform">
              <Package className="w-4 h-4" />
            </div>
          </div>
        </Link>

        {/* 3. With Courier */}
        <Link
          href="/admin/orders"
          className="group relative overflow-hidden rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-4.5 hover:border-indigo-400 dark:hover:border-indigo-500/40 hover:shadow-md transition-all duration-300 block"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                Dispatched
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-1.5 font-sans tabular-nums">
                {counts.shippedOrders}
              </p>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex items-center gap-1 font-medium">
                <span>In transit across Pakistan</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center shrink-0 text-indigo-600 dark:text-indigo-400 shadow-2xs group-hover:scale-105 transition-transform">
              <Truck className="w-4 h-4" />
            </div>
          </div>
        </Link>

        {/* 4. Delivered */}
        <Link
          href="/admin/orders"
          className="group relative overflow-hidden rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-4.5 hover:border-emerald-400 dark:hover:border-emerald-500/40 hover:shadow-md transition-all duration-300 block"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Completed
              </p>
              <p className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-1.5 font-sans tabular-nums">
                {counts.deliveredOrders}
              </p>
              <p className="text-[11px] text-neutral-400 dark:text-neutral-500 mt-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex items-center gap-1 font-medium">
                <span>Delivered to patrons</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400 shadow-2xs group-hover:scale-105 transition-transform">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
        </Link>
      </div>

      {/* ── Two-Column Overview: Recent Orders Preview & Quick Navigation ─ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Recent Orders with Status Filter (7 cols) */}
        <div className="lg:col-span-7">
          <RecentOrdersPreview
            orders={formattedRecentOrders}
            totalOrderCount={counts.totalOrders}
          />
        </div>

        {/* Right Column: Quick Portal Hub (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                Quick Studio &amp; Controls
              </h2>
              <span className="text-[10px] text-neutral-400 font-medium">Boutique shortcuts</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <Link
                href="/admin/orders"
                className="p-3 rounded-xl border border-neutral-200/70 dark:border-white/[0.06] hover:border-gold/40 hover:bg-neutral-50/70 dark:hover:bg-white/[0.04] transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-gold/10 flex items-center justify-center text-gold">
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                      Orders Station
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {counts.totalOrders} all-time
                    </span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                href="/admin/products"
                className="p-3 rounded-xl border border-neutral-200/70 dark:border-white/[0.06] hover:border-gold/40 hover:bg-neutral-50/70 dark:hover:bg-white/[0.04] transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400">
                    <Package className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                      Fragrances
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {counts.totalProducts} active
                    </span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                href="/admin/customers"
                className="p-3 rounded-xl border border-neutral-200/70 dark:border-white/[0.06] hover:border-gold/40 hover:bg-neutral-50/70 dark:hover:bg-white/[0.04] transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                      Customers
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {counts.totalCustomers} patrons
                    </span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                href="/admin/coupons"
                className="p-3 rounded-xl border border-neutral-200/70 dark:border-white/[0.06] hover:border-gold/40 hover:bg-neutral-50/70 dark:hover:bg-white/[0.04] transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-600 dark:text-orange-400">
                    <Tag className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                      Coupons
                    </span>
                    <span className="text-[10px] text-neutral-400">Discounts &amp; sales</span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                href="/admin/hero-slides"
                className="p-3 rounded-xl border border-neutral-200/70 dark:border-white/[0.06] hover:border-gold/40 hover:bg-neutral-50/70 dark:hover:bg-white/[0.04] transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <Sliders className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                      Hero Banners
                    </span>
                    <span className="text-[10px] text-neutral-400">Flacon showcases</span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
              </Link>

              <Link
                href="/admin/settings"
                className="p-3 rounded-xl border border-neutral-200/70 dark:border-white/[0.06] hover:border-gold/40 hover:bg-neutral-50/70 dark:hover:bg-white/[0.04] transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-neutral-500/10 flex items-center justify-center text-neutral-600 dark:text-neutral-400">
                    <Settings className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
                      Settings
                    </span>
                    <span className="text-[10px] text-neutral-400">Banks &amp; delivery</span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
