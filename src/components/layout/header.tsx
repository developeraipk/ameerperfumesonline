"use client";

import Link from "next/link";
import { Search, ShoppingBag, User, Menu } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useCartStore } from "@/stores/cart-store";
import { useSyncExternalStore } from "react";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

export function Header() {
  const { toggleMobileMenu, openCart } = useUiStore();
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const isMounted = useIsMounted();

  const totalItems = isMounted ? getTotalItems() : 0;

  return (
    <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur-md border-b border-border transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Left: Mobile Menu & Desktop Nav */}
        <div className="flex items-center gap-6">
          <button
            onClick={toggleMobileMenu}
            className="lg:hidden text-foreground hover:text-gold transition-colors p-1"
            aria-label="Open navigation menu"
          >
            <Menu className="h-6 w-6" />
          </button>

          <nav className="hidden lg:flex items-center space-x-7 text-xs uppercase tracking-[0.2em] font-light text-foreground">
            <Link href="/shop" className="hover:text-gold-dark transition-colors py-2">
              All Fragrances
            </Link>
            <Link href="/shop?category=oriental-oud" className="hover:text-gold-dark transition-colors py-2">
              Oud & Oriental
            </Link>
            <Link href="/shop?category=woody-amber" className="hover:text-gold-dark transition-colors py-2">
              Woody & Amber
            </Link>
            <Link href="/shop?category=floral-rose" className="hover:text-gold-dark transition-colors py-2">
              Floral & Rose
            </Link>
            <Link href="/about" className="hover:text-gold-dark transition-colors py-2">
              Heritage
            </Link>
          </nav>
        </div>

        {/* Center: Brand Identity */}
        <div className="text-center absolute left-1/2 -translate-x-1/2">
          <Link href="/" className="group block">
            <span className="block text-[9px] uppercase tracking-[0.35em] text-gold font-medium group-hover:text-gold-dark transition-colors">
              Artisanal Perfumery
            </span>
            <span className="font-serif text-xl sm:text-2xl font-light tracking-[0.2em] text-foreground group-hover:opacity-90 transition-opacity">
              AMEER PERFUMES
            </span>
          </Link>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center space-x-3 sm:space-x-5">
          <Link
            href="/shop"
            className="p-2 text-foreground hover:text-gold-dark transition-colors hidden sm:block"
            aria-label="Search fragrances"
          >
            <Search className="h-4 w-4" />
          </Link>

          <Link
            href="/login"
            className="p-2 text-foreground hover:text-gold-dark transition-colors"
            aria-label="Customer account"
          >
            <User className="h-4 w-4" />
          </Link>

          <button
            onClick={openCart}
            className="relative p-2 text-foreground hover:text-gold-dark transition-colors"
            aria-label="Shopping bag"
          >
            <ShoppingBag className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute top-1 right-0.5 h-4 w-4 rounded-full bg-gold text-charcoal text-[10px] font-bold flex items-center justify-center leading-none">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
