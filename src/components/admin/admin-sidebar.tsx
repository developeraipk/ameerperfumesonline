"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Boxes,
  Users,
  Settings,
  ArrowUpRight,
  Tag,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Layers },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 border-r border-border bg-charcoal text-ivory min-h-screen flex flex-col shrink-0">
      {/* Brand Header */}
      <div className="h-16 border-b border-white/10 px-5 flex items-center justify-between">
        <Link href="/admin" className="flex items-center gap-2">
          <Image
            src="/images/logo.png"
            alt="Ameer Perfumes"
            width={120}
            height={70}
            className="h-8 w-auto object-contain brightness-110"
          />
          <span className="text-[9px] uppercase tracking-wider text-gold/80 border border-gold/30 rounded-xs px-1.5 py-0.5 ml-1">
            Portal
          </span>
        </Link>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground px-3 py-2 font-medium">
          Management
        </div>

        {NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-sm text-xs font-medium tracking-wider uppercase transition-colors",
                isActive
                  ? "bg-gold/15 text-gold font-semibold border-l-2 border-gold"
                  : "text-muted-foreground hover:bg-white/5 hover:text-ivory"
              )}
            >
              <Icon className={cn("w-4 h-4", isActive ? "text-gold" : "text-muted-foreground")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Storefront Link */}
      <div className="p-4 border-t border-white/10">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between px-3.5 py-2 rounded-sm text-xs uppercase tracking-wider text-muted-foreground hover:bg-white/5 hover:text-ivory transition-colors"
        >
          <span>View Storefront</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-gold" />
        </Link>
      </div>
    </aside>
  );
}
