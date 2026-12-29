"use client";

import { signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUiStore } from "@/stores/ui-store";
import {
  LogOut,
  Menu,
  ExternalLink,
  ChevronRight,
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  Settings,
  ShieldAlert,
  Tag,
  UserCheck,
  CalendarDays,
  Wallet,
  Sliders,
  Megaphone,
  MessageCircle,
  MessageSquareQuote,
  BadgePercent,
  Share2,
  Truck,
  Sparkles,
  KeyRound,
} from "lucide-react";
import { Role } from "@prisma/client";

interface AdminHeaderProps {
  user: {
    id: string;
    name?: string | null;
    email: string;
    role: Role;
  };
}

const ROUTE_LABELS: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  "/admin": { label: "Dashboard", icon: LayoutDashboard },
  "/admin/orders": { label: "Orders", icon: ShoppingBag },
  "/admin/products": { label: "Perfumes", icon: Package },
  "/admin/customers": { label: "Customers", icon: Users },
  "/admin/settings": { label: "Store Settings", icon: Settings },
  "/admin/coupons": { label: "Coupons", icon: Tag },
  "/admin/delivery": { label: "Delivery Pricing", icon: Truck },
  "/admin/team-pins": { label: "Team & T-PIN", icon: KeyRound },
  "/admin/access-logs": { label: "Admin Access", icon: ShieldAlert },
  "/admin/profile": { label: "My Profile", icon: UserCheck },
  "/admin/daily-reports": { label: "Daily Reports", icon: CalendarDays },
  "/admin/team-ledger": { label: "Accounts & COD", icon: Wallet },
  "/admin/cod-hisab": { label: "My COD Hisab", icon: Wallet },
  "/admin/hero-slides": { label: "Hero Banners", icon: Sliders },
  "/admin/gender-collections": { label: "Gender Collections", icon: Sparkles },
  "/admin/testimonials": { label: "Comments & Reviews", icon: MessageSquareQuote },
  "/admin/announcements": { label: "Announcement Bar", icon: Megaphone },
  "/admin/whatsapp": { label: "WhatsApp Concierge", icon: MessageCircle },
  "/admin/promos": { label: "Sale & Promo Popup", icon: BadgePercent },
  "/admin/social-links": { label: "Social & Brand Links", icon: Share2 },
};

export function AdminHeader({ user }: AdminHeaderProps) {
  const { openAdminMobileSidebar } = useUiStore();
  const pathname = usePathname();

  const getRoleDisplayName = (role: Role): string => {
    switch (role) {
      case "SUPER_ADMIN":
        return "Super Admin";
      case "ADMIN":
        return "Admin";
      case "ORDER_ADMIN":
        return "Master Admin";
      case "MANAGER":
        return "Manager";
      default:
        return role;
    }
  };

  const getInitials = (name?: string | null, email?: string): string => {
    if (name) {
      const parts = name.trim().split(" ");
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }
    return (email || "AD").slice(0, 2).toUpperCase();
  };

  // Build breadcrumb
  const currentRoute =
    Object.keys(ROUTE_LABELS)
      .filter((r) => (r === "/admin" ? pathname === "/admin" : pathname.startsWith(r)))
      .sort((a, b) => b.length - a.length)[0] || "/admin";

  const routeInfo = ROUTE_LABELS[currentRoute] ?? { label: "Dashboard", icon: LayoutDashboard };
  const RouteIcon = routeInfo.icon;

  return (
    <header className="h-14 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 flex items-center justify-between shrink-0 z-20">
      {/* Left: Mobile hamburger + breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={openAdminMobileSidebar}
          className="lg:hidden p-2 -ml-1 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs min-w-0">
          <span className="text-neutral-400 dark:text-neutral-500 font-medium hidden sm:inline">
            Admin
          </span>
          <ChevronRight className="w-3 h-3 text-neutral-300 dark:text-neutral-600 hidden sm:inline shrink-0" />
          <div className="flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200 font-semibold">
            <RouteIcon className="w-3.5 h-3.5 text-gold shrink-0" />
            <span className="truncate">{routeInfo.label}</span>
          </div>
        </div>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2">
        {/* Storefront link */}
        <Link
          href="/"
          target="_blank"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-all"
        >
          <span>Store</span>
          <ExternalLink className="w-3 h-3" />
        </Link>

        <div className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 hidden sm:block" />

        {/* User chip */}
        <Link
          href="/admin/profile"
          className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors group"
          title="Edit profile"
        >
          <div className="w-7 h-7 rounded-full bg-gold/15 dark:bg-gold/20 border border-gold/30 flex items-center justify-center text-[11px] font-bold text-gold-dark dark:text-gold group-hover:scale-105 transition-transform shrink-0">
            {getInitials(user.name, user.email)}
          </div>
          <div className="hidden lg:flex flex-col text-left leading-tight">
            <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate max-w-[130px]">
              {user.name || user.email}
            </span>
            <span className="text-[10px] text-neutral-400 font-medium">
              {getRoleDisplayName(user.role)}
            </span>
          </div>
        </Link>

        {/* Sign out */}
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          title="Sign out"
          className="flex items-center gap-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
