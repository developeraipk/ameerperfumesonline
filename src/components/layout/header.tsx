"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  ChevronDown,
  ArrowRight,
} from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useCartStore } from "@/stores/cart-store";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { formatPKR } from "@/lib/format";
import { useSyncExternalStore, useState, useEffect, useRef } from "react";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

// 1. Man Icon (Universal Male ♂ Symbol)
function MaleIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="10" cy="14" r="5" />
      <path d="M19 5l-5.4 5.4" />
      <path d="M19 5h-5" />
      <path d="M19 5v5" />
    </svg>
  );
}

// 2. Woman Icon (Universal Female ♀ Symbol)
function FemaleIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="9" r="5" />
      <path d="M12 14v7" />
      <path d="M9 17.5h6" />
    </svg>
  );
}

// 3. Unisex Icon (Combined Men & Women ♂♀ Symbols)
function UnisexIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Female symbol on left */}
      <circle cx="7.5" cy="8.5" r="3.5" />
      <path d="M7.5 12v6" />
      <path d="M5 15h5" />
      {/* Male symbol on right */}
      <circle cx="15.5" cy="15" r="3.5" />
      <path d="M20 7.5l-2.8 2.8" />
      <path d="M20 7.5h-3.5" />
      <path d="M20 7.5v3.5" />
    </svg>
  );
}

const GENDER_DROPDOWN = [
  {
    title: "Men's Perfumes",
    href: "/shop?gender=MEN",
    icon: MaleIcon,
  },
  {
    title: "Women's Perfumes",
    href: "/shop?gender=WOMEN",
    icon: FemaleIcon,
  },
  {
    title: "Unisex Fragrances",
    href: "/shop?gender=UNISEX",
    icon: UnisexIcon,
  },
];

export function Header() {
  const pathname = usePathname();
  const { toggleMobileMenu, openCart, setSearchOpen } = useUiStore();
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const getSubtotal = useCartStore((state) => state.getSubtotal);
  const isMounted = useIsMounted();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const totalItems = isMounted ? getTotalItems() : 0;
  const subtotal = isMounted ? getSubtotal() : 0;

  const handleDropdownEnter = () => {
    if (dropdownTimerRef.current) clearTimeout(dropdownTimerRef.current);
    setIsDropdownOpen(true);
  };

  const handleDropdownLeave = () => {
    dropdownTimerRef.current = setTimeout(() => {
      setIsDropdownOpen(false);
    }, 150);
  };

  const isShopActive = pathname.startsWith("/shop");

  return (
    <header className="sticky top-2 sm:top-3.5 z-40 w-full px-3 sm:px-6 lg:px-8 transition-all duration-300">
      <div
        className={`max-w-7xl mx-auto rounded-2xl sm:rounded-full px-4 sm:px-8 h-18 sm:h-20 flex items-center justify-between transition-all duration-300 border ${
          isScrolled
            ? "bg-background/95 backdrop-blur-2xl border-border/90"
            : "bg-background/80 backdrop-blur-xl border-border/70"
        }`}
      >
        {/* 1. LEFT: Brand Icon & Logo Name */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMobileMenu}
            className="lg:hidden p-2 -ml-1 text-foreground hover:text-gold transition-colors rounded-full cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="group flex items-center py-1 select-none">
            <Image
              src="/images/logo.png"
              alt="Ameer Perfumes Official Logo"
              width={180}
              height={105}
              priority
              className="h-10 sm:h-12 md:h-13 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        </div>

        {/* 2. CENTER: Clean Navigation with "Fragrances ˅" Dropdown */}
        <nav className="hidden lg:flex items-center gap-7 xl:gap-9 text-xs uppercase tracking-[0.18em] font-medium">
          {/* Home Link */}
          <Link
            href="/"
            className={`group relative py-2 transition-colors duration-200 ${
              pathname === "/" ? "text-foreground font-bold" : "text-foreground/75 hover:text-foreground"
            }`}
          >
            <span>Home</span>
            {pathname === "/" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-full animate-in fade-in" />
            )}
          </Link>

          {/* Fragrances Dropdown Menu */}
          <div
            className="relative py-2"
            onMouseEnter={handleDropdownEnter}
            onMouseLeave={handleDropdownLeave}
          >
            <Link
              href="/shop"
              className={`group flex items-center gap-1.5 transition-colors duration-200 ${
                isShopActive ? "text-foreground font-bold" : "text-foreground/75 hover:text-foreground"
              }`}
            >
              <span>Fragrances</span>
              <ChevronDown
                className={`h-3 w-3 text-muted group-hover:text-foreground transition-transform duration-300 ${
                  isDropdownOpen ? "rotate-180 text-gold" : ""
                }`}
              />
              {isShopActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-full animate-in fade-in" />
              )}
            </Link>

            {/* Dropdown Floating Panel (Men icon, Women icon, Unisex both icon, NO icon on view all) */}
            {isDropdownOpen && (
              <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2.5 z-50 animate-in fade-in-50 zoom-in-95 duration-200">
                <div className="w-60 p-2 rounded-2xl bg-surface/95 dark:bg-[#141413]/95 backdrop-blur-2xl border border-border/80 dark:border-white/10 shadow-2xl">
                  {GENDER_DROPDOWN.map((item) => {
                    const IconComponent = item.icon;
                    return (
                      <Link
                        key={item.title}
                        href={item.href}
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gold/15 dark:hover:bg-gold/15 transition-all duration-200 group/item"
                      >
                        <div className="w-7 h-7 rounded-lg bg-surface-warm/80 dark:bg-white/5 border border-border/60 dark:border-white/10 flex items-center justify-center text-foreground/80 group-hover/item:text-gold group-hover/item:border-gold/40 transition-colors shrink-0">
                          <IconComponent className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground group-hover/item:text-gold transition-colors">
                          {item.title}
                        </span>
                      </Link>
                    );
                  })}

                  <div className="my-1 border-t border-border/60 dark:border-white/10" />

                  {/* View All Option (NO ICON in front as requested) */}
                  <Link
                    href="/shop"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[10px] uppercase tracking-[0.18em] font-bold text-gold hover:bg-gold/20 transition-all group/all"
                  >
                    <span>View All Perfumes</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/all:translate-x-1" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* About Us Link */}
          <Link
            href="/about"
            className={`group relative py-2 transition-colors duration-200 ${
              pathname === "/about" ? "text-foreground font-bold" : "text-foreground/75 hover:text-foreground"
            }`}
          >
            <span>About Us</span>
            {pathname === "/about" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-full animate-in fade-in" />
            )}
          </Link>

          {/* Contact Us Link */}
          <Link
            href="/contact"
            className={`group relative py-2 transition-colors duration-200 ${
              pathname === "/contact" ? "text-foreground font-bold" : "text-foreground/75 hover:text-foreground"
            }`}
          >
            <span>Contact Us</span>
            {pathname === "/contact" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-full animate-in fade-in" />
            )}
          </Link>
        </nav>

        {/* 3. RIGHT: Modern Action Controls with Animated Dark/Light Toggle */}
        <div className="flex items-center gap-2 sm:gap-3.5">
          {/* Search Trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2.5 text-foreground/80 hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all focus:outline-hidden cursor-pointer"
            aria-label="Search Fragrances"
            title="Search (Press / or Cmd+K)"
          >
            <Search className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </button>

          {/* Customer Account */}
          <Link
            href="/account"
            className="p-2.5 text-foreground/80 hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all focus:outline-hidden"
            aria-label="Account"
            title="My Profile & Orders"
          >
            <User className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </Link>

          {/* Dark / Light Luxury Animated Mode Toggle */}
          <ThemeToggle />

          {/* Luxury Cart Trigger Pill */}
          <button
            onClick={openCart}
            className="group flex items-center gap-2.5 pl-3.5 pr-4 py-2 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal transition-all duration-300 shadow-xs focus:outline-hidden cursor-pointer active:scale-95"
            aria-label={`Shopping bag with ${totalItems} items`}
          >
            <div className="relative">
              <ShoppingBag className="h-4 w-4 text-gold dark:text-charcoal group-hover:text-charcoal transition-colors" />
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2 bg-rose-600 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center animate-in zoom-in shadow-xs">
                  {totalItems > 99 ? "99+" : totalItems}
                </span>
              )}
            </div>

            <span className="hidden sm:inline-block text-xs font-semibold tracking-wider font-mono">
              {formatPKR(subtotal)}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
