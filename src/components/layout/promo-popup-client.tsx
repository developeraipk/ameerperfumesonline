"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { X, Copy, Check, ArrowRight, Sparkles } from "lucide-react";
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
  image?: string | null;
}

const STORAGE_KEY = "ameer_promo_popup_seen_v5";

export function PromoPopupClient({
  badge = "SPECIAL PROMOTION",
  title = "Exclusive Private Privilege",
  discountTag = "Limited Formulation Access",
  message = "Discover rare artisanal master batches crafted in limited quantities. Enjoy complimentary express delivery across Pakistan.",
  coupon = "",
  btnText = "Discover Now",
  link = "/shop",
  footnote = "Pure 35% Extrait formulation • Hand-sealed in Pakistan",
  delay = 2,
  image = null,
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
      toast.success(`Coupon code "${coupon}" copied`);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(`Coupon code: ${coupon}`);
    }
  };

  const hasImage = Boolean(image && image.trim());

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-300"
      onClick={() => setIsOpen(false)}
    >
      <div
        className={`relative w-full bg-[#121214] text-white rounded-2xl sm:rounded-3xl border border-[#C9A96E]/20 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.8),0_0_40px_rgba(201,169,110,0.12)] overflow-hidden max-h-[90vh] sm:max-h-[85vh] animate-in zoom-in-95 duration-300 flex flex-col ${
          hasImage ? "max-w-md sm:max-w-xl md:max-w-3xl lg:max-w-4xl md:flex-row" : "max-w-lg p-7 sm:p-9 text-center space-y-5 overflow-y-auto scrollbar-none"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle top hairline gold accent */}
        <div className="absolute top-0 inset-x-12 h-[1px] bg-gradient-to-r from-transparent via-[#C9A96E]/70 to-transparent z-20 pointer-events-none" />

        {/* Ambient Top Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-24 bg-[#C9A96E]/10 blur-3xl pointer-events-none z-10" />

        {/* Minimalist Floating Close Button */}
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="absolute top-3.5 right-3.5 z-30 w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-white bg-black/40 hover:bg-black/80 border border-white/10 hover:border-white/25 backdrop-blur-md transition-all cursor-pointer shadow-sm"
          aria-label="Close dialog"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* Left Column / Top Banner: Optional Luxury Flacon Image */}
        {hasImage && image && (
          <div className="relative md:w-5/12 lg:w-9/20 min-h-[200px] sm:min-h-[240px] md:min-h-full overflow-hidden shrink-0 bg-[#0a0a0c] flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt={title || "Luxury Perfume"}
              className="w-full h-full min-h-[200px] sm:min-h-[240px] md:h-full object-cover select-none"
            />
            {/* Seamless gradient fade */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#121214] via-[#121214]/20 to-transparent md:hidden pointer-events-none" />
            <div className="absolute inset-0 hidden md:block bg-gradient-to-r from-transparent via-transparent to-[#121214] pointer-events-none" />

            {/* Clean pill badge on image */}
            <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] tracking-[0.2em] uppercase font-semibold text-[#D4AF37] bg-black/70 backdrop-blur-md border border-[#D4AF37]/25 shadow-sm">
                <Sparkles className="w-2.5 h-2.5 text-[#D4AF37]" />
                <span>35% Pure Extrait</span>
              </span>
            </div>
          </div>
        )}

        {/* Content Section: Refined, Airy, Clean Luxury */}
        <div
          className={
            hasImage
              ? "relative md:w-7/12 lg:w-11/20 p-6 sm:p-7 md:p-8 flex flex-col justify-between overflow-y-auto scrollbar-none text-left space-y-4"
              : "relative space-y-5"
          }
        >
          {/* Top Event Badge */}
          {badge && (
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold tracking-[0.22em] uppercase text-[#D4AF37] bg-[#D4AF37]/10 border border-[#D4AF37]/25">
                <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                <span>{badge}</span>
              </span>
            </div>
          )}

          {/* Headline & Subtitle */}
          <div className="space-y-1.5">
            <h2 className="font-cinzel text-2xl sm:text-3xl font-medium text-white tracking-wide leading-tight">
              {title}
            </h2>
            {discountTag && (
              <p className="text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase text-[#C9A96E]">
                {discountTag}
              </p>
            )}
          </div>

          {/* Description Message */}
          {message && (
            <p className="text-xs sm:text-sm text-zinc-300/90 font-light leading-relaxed">
              {message}
            </p>
          )}

          {/* Coupon Code Pill (if coupon present) */}
          {coupon && coupon.trim() && (
            <div className="flex items-center justify-between p-2 pl-3.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-[#C9A96E]/40 transition-colors w-full">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-mono shrink-0">
                  CODE:
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold tracking-widest text-[#D4AF37] truncate">
                  {coupon}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="shrink-0 px-3 py-1 rounded-lg bg-[#C9A96E] hover:bg-[#D4AF37] text-neutral-950 font-bold text-[11px] tracking-wider uppercase transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-neutral-950" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-neutral-950" />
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
              className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#C9A96E] to-[#B38F4D] hover:brightness-110 text-neutral-950 font-bold text-xs tracking-[0.2em] uppercase transition-all duration-200 shadow-[0_6px_20px_-4px_rgba(201,169,110,0.3)] flex items-center justify-center gap-2 group cursor-pointer active:scale-[0.99]"
            >
              <span>{btnText || "Discover Now"}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Footnote reassurance */}
          {footnote && (
            <p className={`text-[11px] text-zinc-400/80 font-light tracking-wide ${hasImage ? "text-left" : "text-center"}`}>
              {footnote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
