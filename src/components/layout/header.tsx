"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, User, Menu, Sparkles, ChevronDown } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useCartStore } from "@/stores/cart-store";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { formatPKR } from "@/lib/format";
import { useSyncExternalStore, useState, useEffect } from "react";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

const NAV_LINKS = [
  { label: "Home", href: "/", hasDropdown: false },
  { label: "Shop", href: "/shop", hasDropdown: true },
  { label: "Collections", href: "/shop?sort=featured", hasDropdown: true },
  { label: "About Us", href: "/about", hasDropdown: false },
  { label: "Contact Us", href: "/contact", hasDropdown: false },
];

export function Header() {
  const pathname = usePathname();
  const { toggleMobileMenu, openCart, setSearchOpen } = useUiStore();
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const getSubtotal = useCartStore((state) => state.getSubtotal);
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
  const subtotal = isMounted ? getSubtotal() : 0;

  return (
    <header className="sticky top-2 sm:top-3.5 z-40 w-full px-3 sm:px-6 lg:px-8 transition-all duration-300">
      <div
        className={`max-w-7xl mx-auto rounded-2xl sm:rounded-full px-4 sm:px-8 h-18 sm:h-20 flex items-center justify-between transition-all duration-300 border ring-1 ${
          isScrolled
            ? "bg-background/95 backdrop-blur-2xl border-border/90 ring-black/5 dark:ring-white/10 shadow-[0_16px_40px_rgba(0,0,0,0.12),0_4px_12px_rgba(0,0,0,0.04)] dark:shadow-[0_16px_45px_rgba(0,0,0,0.7),0_0_1px_rgba(255,255,255,0.2)]"
            : "bg-background/90 backdrop-blur-xl border-border/80 ring-black/5 dark:ring-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_12px_35px_rgba(0,0,0,0.5),0_0_1px_rgba(255,255,255,0.15)]"
        }`}
      >
        {/* 1. LEFT: Brand Icon & Logo Name */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMobileMenu}
            className="lg:hidden p-2 -ml-1 text-foreground hover:text-gold transition-colors rounded-full"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="group flex items-center gap-3 select-none py-1">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gold/10 border border-gold/30 flex items-center justify-center text-gold group-hover:bg-gold group-hover:text-charcoal transition-all shadow-xs">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-lg sm:text-xl md:text-2xl tracking-[0.18em] font-medium text-foreground group-hover:text-gold transition-colors leading-tight">
                AMEER PERFUMES
              </span>
              <span className="text-[8px] sm:text-[9px] uppercase tracking-[0.25em] text-gold font-medium">
                Haute Parfumerie
              </span>
            </div>
          </Link>
        </div>

        {/* 2. CENTER: Clean Navigation Links Matching Reference Design */}
        <nav className="hidden lg:flex items-center gap-7 xl:gap-9 text-xs uppercase tracking-[0.18em] font-medium">
          {NAV_LINKS.map((link) => {
            const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`group relative py-2 flex items-center gap-1 transition-colors duration-200 ${
                  isActive ? "text-foreground font-bold" : "text-foreground/75 hover:text-foreground"
                }`}
              >
                <span>{link.label}</span>
                {link.hasDropdown && (
                  <ChevronDown className="h-3 w-3 text-muted group-hover:text-foreground transition-transform group-hover:translate-y-0.5" />
                )}
                {/* Active indicator bar */}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-full animate-in fade-in" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* 3. RIGHT: Modern Action Controls with Animated Dark/Light Toggle */}
        <div className="flex items-center gap-2 sm:gap-3.5">
          {/* Search Trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2.5 text-foreground/80 hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all focus:outline-hidden"
            aria-label="Search Fragrances"
            title="Search (Press / or Cmd+K)"
          >
            <Search className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </button>

          {/* Customer Account */}
          <Link
            href="/account"
            className="p-2.5 text-foreground/80 hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all hidden sm:flex items-center"
            aria-label="Account"
            title="Account"
          >
            <User className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </Link>

          {/* Animated Dark / Light Toggle Pill Switch */}
          <ThemeToggle />

          {/* Shopping Bag with Badge and Subtotal (like Reference: $59.98) */}
          <button
            onClick={openCart}
            className="group flex items-center gap-2 p-2 sm:px-3 sm:py-2 rounded-full border border-border/80 bg-surface-warm/50 hover:bg-surface hover:border-gold/60 text-foreground transition-all shadow-xs"
            aria-label="Shopping Bag"
            title="View Bag"
          >
            <div className="relative">
              <ShoppingBag className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-foreground group-hover:text-gold transition-colors" />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 rounded-full bg-gold text-charcoal text-[9px] font-bold flex items-center justify-center leading-none shadow-xs">
                  {totalItems}
                </span>
              )}
            </div>

            {subtotal > 0 && (
              <span className="hidden xl:inline text-xs font-serif font-medium text-foreground">
                {formatPKR(subtotal)}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
