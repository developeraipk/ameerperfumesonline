"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, User, Menu } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useCartStore } from "@/stores/cart-store";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useSyncExternalStore, useState, useEffect } from "react";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

// To-the-point navigation links
const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Oud", href: "/shop?category=oriental-oud" },
  { label: "Amber", href: "/shop?category=woody-amber" },
  { label: "Floral", href: "/shop?category=floral-rose" },
  { label: "Attar", href: "/shop?category=attar-pure-oils" },
  { label: "About", href: "/about" },
];

export function Header() {
  const pathname = usePathname();
  const { toggleMobileMenu, openCart, setSearchOpen } = useUiStore();
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const isMounted = useIsMounted();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const totalItems = isMounted ? getTotalItems() : 0;

  return (
    <header className="sticky top-2 sm:top-3 z-40 w-full px-3 sm:px-6 lg:px-8 transition-all duration-300">
      <div
        className={`max-w-7xl mx-auto rounded-2xl sm:rounded-full px-4 sm:px-7 h-16 sm:h-18 flex items-center justify-between transition-all duration-300 border ring-1 ${
          isScrolled
            ? "bg-background/95 backdrop-blur-2xl border-border/90 ring-black/5 dark:ring-white/10 shadow-[0_16px_40px_rgba(0,0,0,0.12),0_4px_12px_rgba(0,0,0,0.04)] dark:shadow-[0_16px_45px_rgba(0,0,0,0.7),0_0_1px_rgba(255,255,255,0.2)]"
            : "bg-background/85 backdrop-blur-xl border-border/70 ring-black/5 dark:ring-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_10px_35px_rgba(0,0,0,0.5),0_0_1px_rgba(255,255,255,0.15)]"
        }`}
      >
        {/* 1. LEFT: Brand Logo & Mobile Trigger */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={toggleMobileMenu}
            className="lg:hidden p-1.5 -ml-1 text-foreground hover:text-gold transition-colors rounded-full"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="group flex items-center select-none py-1">
            <span className="font-serif text-lg sm:text-xl md:text-2xl tracking-[0.22em] font-medium text-foreground group-hover:text-gold transition-colors">
              AMEER
            </span>
            <span className="font-serif text-lg sm:text-xl md:text-2xl tracking-[0.22em] font-light text-gold ml-1.5">
              PERFUMES
            </span>
          </Link>
        </div>

        {/* 2. CENTER: To-The-Point Links with Modern Rounded Hover Pills */}
        <nav className="hidden lg:flex items-center gap-1.5 xl:gap-2">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-4 py-2 text-xs uppercase tracking-[0.2em] font-medium rounded-full transition-all duration-200 ${
                  isActive
                    ? "bg-gold/15 text-gold font-semibold shadow-xs"
                    : "text-foreground/80 hover:text-foreground hover:bg-surface-warm/60"
                }`}
              >
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* 3. RIGHT: Clean Action Buttons with Rounded Icon Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Quick Search Trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2.5 text-foreground/80 hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all focus:outline-hidden"
            aria-label="Search Fragrances"
            title="Search (Press / or Cmd+K)"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Dark / Light Mode Toggle */}
          <ThemeToggle />

          {/* Customer Account */}
          <Link
            href="/account"
            className="p-2.5 text-foreground/80 hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all hidden sm:flex items-center"
            aria-label="Account"
            title="Account"
          >
            <User className="h-4 w-4" />
          </Link>

          {/* Shopping Bag */}
          <button
            onClick={openCart}
            className="relative p-2.5 text-foreground hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all flex items-center"
            aria-label="Shopping bag"
            title="Bag"
          >
            <ShoppingBag className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-gold text-charcoal text-[9px] font-bold flex items-center justify-center leading-none shadow-xs">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
