"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Search,
  ShoppingBag,
  User,
  Menu,
  Heart,
} from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";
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

export function Header() {
  const pathname = usePathname();
  const { toggleMobileMenu, openCart, openWishlist, setSearchOpen } = useUiStore();
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const getSubtotal = useCartStore((state) => state.getSubtotal);
  const wishlistItems = useWishlistStore((state) => state.items);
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
  const wishlistCount = isMounted ? wishlistItems.length : 0;

  const isShopActive = pathname.startsWith("/shop");

  return (
    <header className="sticky top-2 sm:top-3.5 z-40 w-full px-2.5 sm:px-6 lg:px-8 transition-all duration-300">
      <div
        className={`max-w-7xl mx-auto rounded-2xl sm:rounded-full px-3 sm:px-8 h-16 sm:h-20 flex items-center justify-between transition-all duration-300 border ${
          isScrolled
            ? "bg-background/95 backdrop-blur-2xl border-border/90"
            : "bg-background/80 backdrop-blur-xl border-border/70"
        }`}
      >
        {/* 1. LEFT: Brand Icon & Logo Name */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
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
              className="h-9 sm:h-12 md:h-13 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        </div>

        {/* 2. CENTER: Clean Minimalist Luxury Navigation */}
        <nav className="hidden lg:flex items-center gap-8 xl:gap-10 text-xs uppercase tracking-[0.2em] font-medium">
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

          {/* Modern Direct Shop Link */}
          <Link
            href="/shop"
            className={`group relative py-2 transition-colors duration-200 ${
              isShopActive ? "text-foreground font-bold" : "text-foreground/75 hover:text-foreground"
            }`}
          >
            <span>Shop</span>
            {isShopActive && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-full animate-in fade-in" />
            )}
          </Link>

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
        <div className="flex items-center gap-1 sm:gap-2.5">
          {/* Search Trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2 sm:p-2.5 text-foreground/80 hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all focus:outline-hidden cursor-pointer"
            aria-label="Search Fragrances"
            title="Search (Press / or Cmd+K)"
          >
            <Search className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </button>

          {/* Saved Fragrances / Wishlist Trigger */}
          <button
            onClick={openWishlist}
            className="relative p-2 sm:p-2.5 text-foreground/80 hover:text-rose-500 hover:bg-surface-warm/60 rounded-full transition-all focus:outline-hidden cursor-pointer"
            aria-label={`Wishlist with ${wishlistCount} saved fragrances`}
            title="View Hearted Fragrances (Wishlist)"
          >
            <Heart
              className={`h-4 w-4 sm:h-4.5 sm:w-4.5 transition-colors ${
                wishlistCount > 0 ? "fill-rose-500 text-rose-500" : ""
              }`}
            />
            {wishlistCount > 0 && (
              <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 bg-rose-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center animate-in zoom-in shadow-xs">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </button>

          {/* Customer Account (Shown on sm+, available on mobile via hamburger menu) */}
          <Link
            href="/account"
            className="hidden sm:flex p-2 sm:p-2.5 text-foreground/80 hover:text-gold hover:bg-surface-warm/60 rounded-full transition-all focus:outline-hidden"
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
            className="group flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:pl-3.5 sm:pr-4 py-1.5 sm:py-2 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal transition-all duration-300 shadow-xs focus:outline-hidden cursor-pointer active:scale-95 shrink-0"
            aria-label={`Shopping bag with ${totalItems} items`}
          >
            <div className="relative">
              <ShoppingBag className="h-4 w-4 text-gold dark:text-charcoal group-hover:text-charcoal transition-colors" />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2 bg-rose-600 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center animate-in zoom-in shadow-xs">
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
