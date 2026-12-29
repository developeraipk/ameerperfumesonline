"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Settings,
  ArrowUpRight,
  Tag,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  X,
  Megaphone,
  Sliders,
  MessageCircle,
  MessageSquareQuote,
  BadgePercent,
  Share2,
  CalendarDays,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Truck,
  Sparkles,
  KeyRound,
} from "lucide-react";
import { Role } from "@prisma/client";

interface AdminSidebarProps {
  userRole?: Role;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  badge?: string;
  badgeVariant?: "gold" | "emerald" | "default";
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export function AdminSidebar({ userRole = "SUPER_ADMIN" }: AdminSidebarProps) {
  const pathname = usePathname();
  const {
    isAdminMobileSidebarOpen,
    closeAdminMobileSidebar,
    isAdminSidebarCollapsed,
    toggleAdminSidebarCollapsed,
  } = useUiStore();
  const isSuperAdmin = userRole === "SUPER_ADMIN";

  const SECTIONS: NavSection[] = !isSuperAdmin
    ? [
        {
          title: "Order Operations",
          items: [
            { href: "/admin", label: "Fulfillment Station", icon: LayoutDashboard, exact: true },
            {
              href: "/admin/orders",
              label: "Confirmed Orders",
              icon: ShoppingBag,
              badge: "Dispatch",
              badgeVariant: "emerald",
            },
            {
              href: "/admin/cod-hisab",
              label: "My COD Hisab",
              icon: Wallet,
            },
          ],
        },
        {
          title: "Account",
          items: [
            { href: "/admin/profile", label: "Profile & Password", icon: UserCheck },
          ],
        },
      ]
    : [
        {
          title: "Executive",
          items: [
            { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
            {
              href: "/admin/daily-reports",
              label: "Daily Reports",
              icon: CalendarDays,
              badge: "Daily",
              badgeVariant: "gold",
            },
            { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
            { href: "/admin/team-ledger", label: "Accounts & COD", icon: Wallet },
          ],
        },
        {
          title: "Catalog",
          items: [
            { href: "/admin/products", label: "Perfumes", icon: Package },
          ],
        },
        {
          title: "Storefront",
          items: [
            { href: "/admin/hero-slides", label: "Hero Banners", icon: Sliders },
            { href: "/admin/gender-collections", label: "Gender Collections", icon: Sparkles },
            { href: "/admin/testimonials", label: "Comments & Reviews", icon: MessageSquareQuote },
            { href: "/admin/announcements", label: "Announcement Bar", icon: Megaphone },
            { href: "/admin/whatsapp", label: "WhatsApp Concierge", icon: MessageCircle },
            { href: "/admin/promos", label: "Sale & Promo Popup", icon: BadgePercent },
            { href: "/admin/social-links", label: "Social & Brand Links", icon: Share2 },
          ],
        },
        {
          title: "Customers",
          items: [
            { href: "/admin/customers", label: "Customers", icon: Users },
            { href: "/admin/coupons", label: "Coupons", icon: Tag },
            { href: "/admin/delivery", label: "Delivery Pricing", icon: Truck },
          ],
        },
        {
          title: "Settings",
          items: [
            { href: "/admin/team-pins", label: "Team & T-PIN", icon: KeyRound },
            { href: "/admin/access-logs", label: "Admin Access", icon: ShieldAlert },
            { href: "/admin/profile", label: "My Profile", icon: UserCheck },
            { href: "/admin/settings", label: "Store Settings", icon: Settings },
          ],
        },
      ];

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-white dark:bg-[#0f0f0e]">
      {/* Header */}
      <div
        className={cn(
          "h-16 border-b border-neutral-200 dark:border-white/8 flex items-center shrink-0 transition-all duration-300",
          collapsed ? "px-3 justify-center" : "px-4 justify-between"
        )}
      >
        {collapsed ? (
          <Link
            href="/admin"
            onClick={closeAdminMobileSidebar}
            className="flex items-center justify-center w-9 h-9 rounded-xl bg-gold/10 border border-gold/25 hover:bg-gold/20 transition-colors"
            title="Ameer Perfumes Admin"
          >
            {isSuperAdmin ? (
              <ShieldCheck className="w-4.5 h-4.5 text-gold" />
            ) : (
              <UserCheck className="w-4.5 h-4.5 text-blue-500" />
            )}
          </Link>
        ) : (
          <>
            <Link
              href="/admin"
              onClick={closeAdminMobileSidebar}
              className="flex items-center gap-2.5 transition-opacity hover:opacity-80 min-w-0"
            >
              <Image
                src="/images/logo.png"
                alt="Ameer Perfumes"
                width={110}
                height={36}
                className="h-7 w-auto object-contain"
                priority
              />
            </Link>
            <div className="flex items-center gap-1.5 shrink-0">
              {isSuperAdmin ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-gold/12 text-gold-dark dark:text-gold border border-gold/25">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  Super
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  <UserCheck className="w-2.5 h-2.5" />
                  Master
                </span>
              )}
              {/* Mobile close */}
              <button
                type="button"
                onClick={closeAdminMobileSidebar}
                className="lg:hidden p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 no-scrollbar">
        <div className={cn("space-y-5", collapsed ? "px-2" : "px-3")}>
          {SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              {!collapsed && (
                <p className="px-3 text-[9.5px] font-bold uppercase tracking-[0.18em] text-neutral-400 dark:text-neutral-500 select-none mb-1.5">
                  {section.title}
                </p>
              )}
              {collapsed && <div className="h-px bg-neutral-100 dark:bg-white/6 my-1" />}
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;

                  if (collapsed) {
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={closeAdminMobileSidebar}
                          title={item.label}
                          className={cn(
                            "relative flex items-center justify-center w-10 h-10 mx-auto rounded-xl transition-all duration-200",
                            isActive
                              ? "bg-gold/15 text-gold border border-gold/30 shadow-sm"
                              : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/6 border border-transparent"
                          )}
                        >
                          <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-gold" : "")} />
                          {isActive && (
                            <span className="absolute right-1 top-1 w-1.5 h-1.5 rounded-full bg-gold shadow-[0_0_6px_rgba(201,169,110,0.8)]" />
                          )}
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={closeAdminMobileSidebar}
                        className={cn(
                          "relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium tracking-wide transition-all duration-200 group",
                          isActive
                            ? "bg-gold/12 text-gold-dark dark:text-gold border border-gold/30 shadow-sm font-semibold"
                            : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100/80 dark:hover:bg-white/5 border border-transparent"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={cn(
                              "w-4 h-4 shrink-0",
                              isActive
                                ? "text-gold"
                                : "text-neutral-400 dark:text-neutral-500 group-hover:text-neutral-700 dark:group-hover:text-neutral-300"
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.badge && (
                            <span
                              className={cn(
                                "px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide",
                                item.badgeVariant === "emerald"
                                  ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                  : item.badgeVariant === "gold"
                                  ? "bg-gold/15 text-gold-dark dark:text-gold border border-gold/30"
                                  : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700"
                              )}
                            >
                              {item.badge}
                            </span>
                          )}
                          {isActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-gold shadow-[0_0_8px_rgba(201,169,110,0.8)] shrink-0" />
                          )}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div
        className={cn(
          "border-t border-neutral-200 dark:border-white/8 shrink-0 space-y-2",
          collapsed ? "p-2" : "p-3"
        )}
      >
        {/* View storefront */}
        {collapsed ? (
          <Link
            href="/"
            target="_blank"
            title="View Storefront"
            className="flex items-center justify-center w-10 h-10 mx-auto rounded-xl border border-neutral-200 dark:border-white/8 bg-neutral-50 dark:bg-white/4 text-neutral-500 hover:text-gold hover:border-gold/40 hover:bg-gold/5 transition-all"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        ) : (
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-white/8 bg-neutral-50/80 dark:bg-white/3 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-gold hover:border-gold/40 hover:bg-gold/5 transition-all group"
          >
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>View Storefront</span>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-gold transition-colors" />
          </Link>
        )}

        {/* Collapse toggle — desktop only */}
        <button
          type="button"
          onClick={toggleAdminSidebarCollapsed}
          className={cn(
            "hidden lg:flex items-center rounded-xl border border-neutral-200 dark:border-white/8 bg-neutral-50/80 dark:bg-white/3 text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/6 transition-all text-xs font-medium",
            collapsed
              ? "w-10 h-10 mx-auto justify-center"
              : "w-full px-3 py-2.5 justify-between gap-2"
          )}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <span>Collapse</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar — collapses to icon rail */}
      <aside
        className={cn(
          "hidden lg:flex flex-col shrink-0 border-r border-neutral-200 dark:border-white/8 bg-white dark:bg-[#0f0f0e] h-screen sticky top-0 z-30 transition-all duration-300 ease-in-out",
          isAdminSidebarCollapsed ? "w-16" : "w-60"
        )}
      >
        {renderNavContent(isAdminSidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {isAdminMobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm transition-opacity"
            onClick={closeAdminMobileSidebar}
            aria-hidden="true"
          />
          <aside className="relative flex flex-col w-64 max-w-[82vw] bg-white dark:bg-[#0f0f0e] h-full shadow-2xl z-10">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
