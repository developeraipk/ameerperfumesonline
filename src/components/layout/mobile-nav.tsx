"use client";

import Link from "next/link";
import Image from "next/image";
import { X, User, ShoppingBag, Search, Heart } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useWishlistStore } from "@/stores/wishlist-store";
import { useIsMounted } from "@/hooks/use-is-mounted";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function MobileNav() {
  const isMounted = useIsMounted();
  const { isMobileMenuOpen, closeMobileMenu, openCart, openWishlist, setSearchOpen } = useUiStore();
  const rawWishlistCount = useWishlistStore((state) => state.items.length);
  const wishlistCount = isMounted ? rawWishlistCount : 0;

  if (!isMobileMenuOpen) return null;

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "About Us", href: "/about" },
    { label: "Contact Us", href: "/contact" },
    { label: "Track Order", href: "/track-order" },
  ];

  return (
    <div className="fixed inset-0 z-50 lg:hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={closeMobileMenu}
      />

      <div className="fixed inset-y-0 left-0 w-[82vw] max-w-xs bg-surface border-r border-border p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col justify-between shadow-2xl overflow-y-auto animate-in slide-in-from-left duration-300">
        <div>
          {/* Top Brand & Theme Toggle Bar */}
          <div className="flex items-center justify-between pb-5 border-b border-border/60">
            <Link href="/" onClick={closeMobileMenu} className="flex items-center">
              <Image
                src="/images/logo.png"
                alt="Ameer Perfumes Official Logo"
                width={150}
                height={87}
                className="h-10 w-auto object-contain"
              />
            </Link>
            
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                onClick={closeMobileMenu}
                className="text-muted hover:text-foreground p-1 transition-colors rounded-full"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Quick Search Trigger */}
          <button
            onClick={() => {
              closeMobileMenu();
              setSearchOpen(true);
            }}
            className="w-full mt-4 flex items-center gap-2.5 px-3.5 py-2.5 rounded-full border border-border/70 bg-surface-warm/40 text-muted hover:text-foreground hover:border-gold/50 text-xs transition-colors"
          >
            <Search className="h-4 w-4 text-gold shrink-0" />
            <span className="tracking-wide">Search fragrances...</span>
          </button>

          {/* Clean To-The-Point Navigation Links */}
          <nav className="mt-5 flex flex-col space-y-1.5">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMobileMenu}
                className="text-xs uppercase tracking-[0.22em] text-foreground/80 hover:text-gold hover:bg-surface-warm/50 rounded-lg px-3 py-2 transition-all font-medium"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="pt-6 border-t border-border/60 space-y-2">
          <button
            onClick={() => {
              closeMobileMenu();
              openWishlist();
            }}
            className="w-full flex items-center justify-between text-xs uppercase tracking-widest text-foreground hover:text-gold transition-colors py-2 px-1 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Heart className={`h-4 w-4 ${wishlistCount > 0 ? "fill-rose-500 text-rose-500" : "text-gold"}`} />
              <span>Saved Fragrances</span>
            </div>
            {wishlistCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {wishlistCount}
              </span>
            )}
          </button>

          <Link
            href="/account"
            onClick={closeMobileMenu}
            className="flex items-center gap-3 text-xs uppercase tracking-widest text-foreground hover:text-gold transition-colors py-2 px-1"
          >
            <User className="h-4 w-4 text-gold" />
            <span>Account</span>
          </Link>

          <button
            onClick={() => {
              closeMobileMenu();
              openCart();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 bg-foreground text-background text-xs uppercase tracking-[0.2em] font-medium rounded-full hover:bg-gold hover:text-black transition-colors shadow-xs"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>View Bag</span>
          </button>
        </div>
      </div>
    </div>
  );
}
