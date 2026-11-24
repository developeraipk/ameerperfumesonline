"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { X, Copy, Check, ArrowRight } from "lucide-react";
import { toast } from "sonner";

interface PromoPopupClientProps {
  badge?: string;
  title?: string;
  discountTag?: string;
  message?: string;
  coupon?: string;
  btnText?: string;
  link?: string;
  footnote?: string;
  delay?: number;
}

const STORAGE_KEY = "ameer_promo_popup_seen_v3";

export function PromoPopupClient({
  badge = "11.11 EXCLUSIVE EVENT",
  title = "11.11 Fragrance Event",
  discountTag = "Flat 20% Off Storewide",
  message = "Celebrate 11.11 with exclusive privileges across our signature Extrait de Parfum creations. Hand-blended with pure oils and complimentary nationwide delivery.",
  coupon = "1111SALE",
  btnText = "Shop 11.11 Deals",
  link = "/shop",
  footnote = "Complimentary nationwide express delivery on orders over Rs. 2,500",
  delay = 2,
}: PromoPopupClientProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const hasSeen = sessionStorage.getItem(STORAGE_KEY);
      if (hasSeen) return;

      const timer = setTimeout(() => {
        setIsOpen(true);
        sessionStorage.setItem(STORAGE_KEY, "true");
      }, Math.max(0.5, delay ?? 2) * 1000);

      return () => clearTimeout(timer);
    } catch {
      // incognito or restricted storage
    }
  }, [delay]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!coupon) return;
    try {
      await navigator.clipboard.writeText(coupon);
      setCopied(true);
      toast.success(`Coupon code "${coupon}" copied to clipboard`);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(`Use coupon code: ${coupon}`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl bg-[#141414] text-white border border-[#C9A96E]/25 shadow-2xl p-6 sm:p-8 text-center space-y-5 animate-in zoom-in-95 duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle top hairline gold accent */}
        <div className="absolute top-0 inset-x-8 h-[1px] bg-gradient-to-r from-transparent via-[#C9A96E]/60 to-transparent" />

        {/* Close Button */}
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Close promotion dialog"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Event Badge */}
        {badge && (
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-semibold tracking-[0.22em] uppercase text-[#C9A96E] bg-[#C9A96E]/10 border border-[#C9A96E]/20">
              {badge}
            </span>
          </div>
        )}

        {/* Headline */}
        <div className="space-y-1.5">
          <h2 className="font-cinzel text-2xl sm:text-3xl font-medium text-white tracking-wide leading-tight">
            {title}
          </h2>
          {discountTag && (
            <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-[#C9A96E]">
              {discountTag}
            </p>
          )}
        </div>

        {/* Description Message */}
        {message && (
          <p className="text-xs sm:text-sm text-zinc-300 font-light leading-relaxed max-w-md mx-auto">
            {message}
          </p>
        )}

        {/* Coupon Code Pill */}
        {coupon && (
          <div className="flex items-center justify-between p-1.5 pl-4 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#C9A96E]/40 transition-colors max-w-sm mx-auto w-full">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-medium shrink-0">
                Code:
              </span>
              <span className="font-mono text-sm sm:text-base font-bold tracking-widest text-[#C9A96E] truncate">
                {coupon}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-[#C9A96E] hover:bg-[#d4b984] text-[#141414] font-semibold text-xs tracking-wider uppercase transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Call to Action Button */}
        <div className="pt-1">
          <Link
            href={link || "/shop"}
            onClick={() => setIsOpen(false)}
            className="w-full max-w-sm mx-auto py-3.5 px-6 rounded-xl bg-[#C9A96E] hover:bg-[#d4b984] text-[#141414] font-semibold text-xs tracking-[0.18em] uppercase transition-all duration-200 shadow-md flex items-center justify-center gap-2 group cursor-pointer"
          >
            <span>{btnText || "Shop Now"}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Footnote reassurance */}
        {footnote && (
          <p className="text-[11px] text-zinc-400 tracking-wide font-light">
            {footnote}
          </p>
        )}
      </div>
    </div>
  );
}
