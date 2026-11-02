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

const NAV_LINKS = [
  { label: "Shop All", href: "/shop" },
  { label: "Oud & Oriental", href: "/shop?category=oriental-oud" },
  { label: "Woody & Amber", href: "/shop?category=woody-amber" },
  { label: "Floral & Rose", href: "/shop?category=floral-rose" },
  { label: "Attars", href: "/shop?category=attar-pure-oils" },
  { label: "The House", href: "/about" },
];

export function Header() {
  const pathname = usePathname();
  const { toggleMobileMenu, openCart } = useUiStore();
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
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        isScrolled
          ? "bg-background/95 backdrop-blur-md border-b border-border shadow-xs"
          : "bg-background/85 backdrop-blur-sm border-b border-border/50"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* 1. LEFT: Brand Logo & Mobile Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMobileMenu}
            className="lg:hidden p-2 -ml-2 text-foreground hover:text-gold transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="group flex flex-col justify-center select-none py-1">
            <span className="font-serif text-xl sm:text-2xl tracking-[0.2em] font-medium text-foreground group-hover:text-gold transition-colors">
              AMEER PERFUMES
            </span>
            <span className="text-[8px] uppercase tracking-[0.3em] text-gold font-light">
              Haute Parfumerie
            </span>
          </Link>
        </div>

        {/* 2. CENTER: Modern Navigation Links with Smooth Slide-in Underline */}
        <nav className="hidden lg:flex items-center gap-8 text-[11.5px] uppercase tracking-[0.22em] font-light">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`group relative py-2 transition-colors duration-200 ${
                  isActive ? "text-gold font-medium" : "text-foreground/80 hover:text-gold"
                }`}
              >
                <span>{link.label}</span>
                {/* Smooth sliding gold underline */}
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-gold transition-all duration-300 ease-out ${
                    isActive ? "w-full" : "w-0 group-hover:w-full"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* 3. RIGHT: Modern Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Quick Search */}
          <Link
            href="/shop"
            className="p-2 text-foreground/80 hover:text-gold hover:bg-surface-warm/50 rounded-full transition-all"
            aria-label="Search Fragrances"
            title="Search"
          >
            <Search className="h-4 w-4" />
          </Link>

          {/* Dark / Light Mode Toggle Button */}
          <ThemeToggle />

          {/* Customer Account */}
          <Link
            href="/account"
            className="p-2 text-foreground/80 hover:text-gold hover:bg-surface-warm/50 rounded-full transition-all hidden sm:flex items-center"
            aria-label="Account"
            title="Account"
          >
            <User className="h-4 w-4" />
          </Link>

          {/* Shopping Bag with Gold Badge */}
          <button
            onClick={openCart}
            className="relative p-2 text-foreground hover:text-gold hover:bg-surface-warm/50 rounded-full transition-all flex items-center"
            aria-label="Shopping Bag"
            title="Bag"
          >
            <ShoppingBag className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-gold text-charcoal text-[9px] font-bold flex items-center justify-center leading-none shadow-xs">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
