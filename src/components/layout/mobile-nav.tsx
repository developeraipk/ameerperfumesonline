"use client";

import Link from "next/link";
import { X, User, ShoppingBag } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function MobileNav() {
  const { isMobileMenuOpen, closeMobileMenu, openCart } = useUiStore();

  if (!isMobileMenuOpen) return null;

  const navLinks = [
    { label: "Shop All", href: "/shop" },
    { label: "Oud & Oriental", href: "/shop?category=oriental-oud" },
    { label: "Woody & Amber", href: "/shop?category=woody-amber" },
    { label: "Floral & Rose", href: "/shop?category=floral-rose" },
    { label: "Attar & Pure Oils", href: "/shop?category=attar-pure-oils" },
    { label: "About Ameer", href: "/about" },
    { label: "Track Order", href: "/track-order" },
    { label: "Contact Concierge", href: "/contact" },
  ];

  return (
    <div className="fixed inset-0 z-50 md:hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={closeMobileMenu}
      />

      <div className="fixed inset-y-0 left-0 w-3/4 max-w-xs bg-surface border-r border-border p-6 flex flex-col justify-between shadow-2xl overflow-y-auto animate-in slide-in-from-left duration-300">
        <div>
          {/* Top Brand & Theme Toggle Bar */}
          <div className="flex items-center justify-between pb-5 border-b border-border/60">
            <h2 className="font-serif text-lg tracking-[0.2em] text-foreground">
              AMEER
            </h2>
            
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                onClick={closeMobileMenu}
                className="text-muted hover:text-foreground p-1 transition-colors"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Clean Navigation Links */}
          <nav className="mt-8 flex flex-col space-y-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMobileMenu}
                className="text-xs uppercase tracking-[0.22em] text-foreground/80 hover:text-gold transition-colors py-1"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="pt-6 border-t border-border/60 space-y-3">
          <Link
            href="/login"
            onClick={closeMobileMenu}
            className="flex items-center gap-3 text-xs uppercase tracking-widest text-foreground hover:text-gold transition-colors py-2"
          >
            <User className="h-4 w-4" />
            <span>Account</span>
          </Link>

          <button
            onClick={() => {
              closeMobileMenu();
              openCart();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 bg-foreground text-background text-xs uppercase tracking-[0.2em] font-medium hover:bg-gold hover:text-black transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>View Bag</span>
          </button>
        </div>
      </div>
    </div>
  );
}
