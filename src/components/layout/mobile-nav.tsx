"use client";

import Link from "next/link";
import { X, User, ShoppingBag, MapPin, Phone } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";

export function MobileNav() {
  const { isMobileMenuOpen, closeMobileMenu, openCart } = useUiStore();

  if (!isMobileMenuOpen) return null;

  const navLinks = [
    { label: "All Perfumes", href: "/shop" },
    { label: "Oriental & Oud", href: "/shop?category=oriental-oud" },
    { label: "Woody & Amber", href: "/shop?category=woody-amber" },
    { label: "Floral & Rose", href: "/shop?category=floral-rose" },
    { label: "Attar & Pure Oils", href: "/shop?category=attar-pure-oils" },
    { label: "The House Story", href: "/about" },
    { label: "Concierge & Contact", href: "/contact" },
    { label: "Track Order", href: "/track-order" },
  ];

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={closeMobileMenu}
      />

      <div className="fixed inset-y-0 left-0 w-4/5 max-w-sm bg-surface border-r border-border p-6 flex flex-col justify-between shadow-2xl">
        <div>
          {/* Top Brand Bar */}
          <div className="flex items-center justify-between pb-6 border-b border-border">
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-gold font-medium">
                Artisanal House
              </span>
              <h2 className="font-serif text-lg tracking-wider text-foreground">
                AMEER PERFUMES
              </h2>
            </div>
            <button
              onClick={closeMobileMenu}
              className="text-muted hover:text-foreground p-1 transition-colors"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Links */}
          <nav className="mt-8 flex flex-col space-y-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMobileMenu}
                className="text-sm uppercase tracking-[0.18em] font-light text-foreground hover:text-gold-dark hover:translate-x-1 transition-all py-1.5"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Footer info in drawer */}
        <div className="pt-6 border-t border-border space-y-4">
          <div className="flex items-center justify-between text-xs">
            <Link
              href="/login"
              onClick={closeMobileMenu}
              className="flex items-center gap-2 text-muted hover:text-foreground transition-colors"
            >
              <User className="h-4 w-4 text-gold" />
              <span>Customer Sign In</span>
            </Link>
            <button
              onClick={() => {
                closeMobileMenu();
                openCart();
              }}
              className="flex items-center gap-2 text-muted hover:text-foreground transition-colors"
            >
              <ShoppingBag className="h-4 w-4 text-gold" />
              <span>Bag</span>
            </button>
          </div>

          <div className="text-[11px] text-muted space-y-1">
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-gold shrink-0" />
              <span>Express Delivery across Pakistan</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-gold shrink-0" />
              <span>+92 300 1234567 (WhatsApp Available)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
