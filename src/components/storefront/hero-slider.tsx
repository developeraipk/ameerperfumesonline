"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight, ShoppingBag } from "lucide-react";
import {
  DEFAULT_HERO_SLIDES,
  FALLBACK_HERO_IMAGE,
  getHeroSlidePricing,
  getSafeSlideImageUrl,
  normalizeSlideLink,
  type HeroSlideData,
} from "@/lib/hero-slides";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";

export type { HeroSlideData };

const AUTOPLAY_INTERVAL = 6000;

interface HeroSliderProps {
  initialSlides?: HeroSlideData[];
}

export function HeroSlider({ initialSlides }: HeroSliderProps) {
  const slides =
    initialSlides && initialSlides.length > 0 ? initialSlides : DEFAULT_HERO_SLIDES;
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartX = useRef<number | null>(null);

  const safeCurrent = current < slides.length ? current : 0;

  const getSlideSrc = (url: string | undefined | null, width: number) => {
    const safeUrl = getSafeSlideImageUrl(url);
    if (failedUrls[safeUrl]) {
      return FALLBACK_HERO_IMAGE;
    }
    return optimizeCloudinaryUrl(safeUrl, width);
  };

  const nextSlide = useCallback(() => {
    setCurrent((prev) => ((prev < slides.length ? prev : 0) + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrent(
      (prev) => ((prev < slides.length ? prev : 0) - 1 + slides.length) % slides.length
    );
  }, [slides.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || slides.length <= 1) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    if (deltaX > 45) {
      prevSlide();
    } else if (deltaX < -45) {
      nextSlide();
    }
    touchStartX.current = null;
  };

  const selectSlide = (index: number) => {
    setCurrent(index);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      if (!isPaused && slides.length > 1) {
        timerRef.current = setInterval(nextSlide, AUTOPLAY_INTERVAL);
      }
    }
  };

  // Autoplay Loop with Pause-on-Hover
  useEffect(() => {
    if (isPaused || slides.length <= 1) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      nextSlide();
    }, AUTOPLAY_INTERVAL);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, nextSlide, slides.length]);

  const activeSlide = slides[safeCurrent] || slides[0];
  const pricing = getHeroSlidePricing(activeSlide);
  const activeLink = normalizeSlideLink(activeSlide.link);

  return (
    <section
      className="relative w-full min-h-[580px] lg:h-[calc(100dvh-6.5rem)] lg:max-h-[900px] overflow-hidden bg-black text-white select-none shadow-none font-sans"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Artisanal Fragrance Showcase"
    >
      {/* 1. CINEMATIC FULLSCREEN BACKGROUND IMAGES (Ultra-Smooth Cross-Fade) */}
      <div className="absolute inset-0 z-0">
        {slides.map((slide, idx) => {
          const isActive = idx === safeCurrent;
          const baseSrc = getSafeSlideImageUrl(slide.image);
          const safeSrc = getSlideSrc(slide.image, 1600);
          return (
            <div
              key={slide.id ?? idx}
              className={`absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                isActive
                  ? "opacity-100 scale-100 z-10"
                  : "opacity-0 scale-105 z-0 pointer-events-none"
              }`}
            >
              <Image
                src={safeSrc}
                alt={`${slide.titleLine1} ${slide.titleLine2}`.trim() || "Ameer Perfumes"}
                fill
                priority={idx === 0}
                loading={idx === 0 ? undefined : "lazy"}
                onError={() =>
                  setFailedUrls((prev) =>
                    prev[baseSrc] ? prev : { ...prev, [baseSrc]: true }
                  )
                }
                className="object-cover object-center brightness-[0.80] contrast-[1.05]"
                sizes="100vw"
              />

              {/* Seamless Luxury Radial & Linear Gradients */}
              <div className="absolute inset-0 bg-radial-[at_top_right] from-transparent via-black/40 to-black/85" />
              <div className="absolute inset-0 bg-linear-to-r from-black/90 via-black/55 to-black/30" />
              <div className="absolute inset-0 bg-linear-to-t from-black via-transparent to-black/40" />
            </div>
          );
        })}
      </div>

      {/* 2. FOREGROUND CONTENT & WORKBENCH */}
      <div className="relative z-10 w-full min-h-[580px] lg:h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-between py-6 sm:py-8 lg:py-10 gap-6 lg:gap-0">
        {/* Top Floating Badge Bar */}
        <div className="flex items-center justify-between pt-1">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/40 border border-white/15 backdrop-blur-md text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-white/90">
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
            <span>Master Artisanal Vault &middot; Pakistan</span>
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-gold-light/80">
            <span>{activeSlide.badgeText?.trim() || "35% Pure Extrait Oil"}</span>
          </div>
        </div>

        {/* Middle Main Content Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end my-auto pt-2">
          {/* LEFT: Fragrance Headline, Story & Shop CTA */}
          <div className="lg:col-span-6 xl:col-span-6 space-y-4 sm:space-y-5 text-left">
            {/* Slide Category Pill */}
            <div className="inline-flex items-center gap-2 text-gold text-xs sm:text-sm uppercase tracking-[0.24em] font-medium">
              <span>Haute Parfumerie</span>
              <span className="text-white/40">&bull;</span>
              <span className="text-white/90">Curator&apos;s Edition</span>
            </div>

            {/* Cinematic Two-Line Name */}
            <div className="space-y-1">
              {activeSlide.titleLine1?.trim() && (
                <h1 className="font-cinzel text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold uppercase tracking-tight text-white leading-[0.95] break-words">
                  {activeSlide.titleLine1}
                </h1>
              )}
              {activeSlide.titleLine2?.trim() && (
                <h2 className="font-cinzel text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-normal uppercase tracking-tight text-gold italic leading-[0.95] break-words">
                  {activeSlide.titleLine2}
                </h2>
              )}
            </div>

            {/* Fragrance Accords & Narrative Description */}
            <p className="text-xs sm:text-sm md:text-base text-zinc-300 font-light leading-relaxed max-w-xl line-clamp-3">
              {activeSlide.description}
            </p>

            {/* Price Row & Direct Acquisition Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4">
              {/* Pricing Display */}
              {pricing.actualPrice > 0 && (
                <div className="flex items-baseline gap-2 bg-black/50 border border-white/15 px-3.5 py-2 rounded-xl backdrop-blur-md">
                  <span className="text-base sm:text-lg font-bold text-white tracking-wide">
                    Rs. {pricing.finalPrice.toLocaleString()}
                  </span>
                  {pricing.hasDiscount && (
                    <span className="text-xs text-zinc-400 line-through">
                      Rs. {pricing.actualPrice.toLocaleString()}
                    </span>
                  )}
                  {pricing.hasDiscount && (
                    <span className="text-[10px] font-bold text-gold bg-gold/15 px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                      Save {pricing.discountPercentage}%
                    </span>
                  )}
                </div>
              )}

              {/* Direct Buy Now Button */}
              <Link
                href={activeLink}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold hover:bg-gold-light text-charcoal font-semibold text-xs uppercase tracking-[0.16em] transition-all duration-300 shadow-md hover:shadow-gold/30 hover:scale-102 active:scale-98"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Buy Now</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* RIGHT: Floating Clean Preview Cards & Centered Controls Below */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col items-center lg:items-end justify-center lg:justify-end w-full">
            <div className="inline-flex flex-col items-center max-w-full">
              {/* Horizontal Compact Preview Cards Track */}
              <div className="flex items-end gap-2.5 sm:gap-3.5 overflow-x-auto pb-2 pt-2 px-1 no-scrollbar scroll-smooth snap-x max-w-full justify-start sm:justify-center lg:justify-end">
                {slides.map((item, slideIdx) => {
                  const isSelected = slideIdx === safeCurrent;
                  const baseCardSrc = getSafeSlideImageUrl(item.image);
                  const cardSrc = getSlideSrc(item.image, 320);
                  const hasCustomCard =
                    Boolean(item.cardTitleLine1?.trim()) ||
                    Boolean(item.cardTitleLine2?.trim());
                  const cardLine1 = hasCustomCard
                    ? item.cardTitleLine1
                    : item.titleLine1;
                  const cardLine2 = hasCustomCard
                    ? item.cardTitleLine2
                    : item.titleLine2;

                  return (
                    <button
                      key={item.id ?? slideIdx}
                      type="button"
                      onClick={() => selectSlide(slideIdx)}
                      className={`group relative flex-none w-24 sm:w-28 md:w-32 lg:w-34 aspect-3/4 rounded-xl sm:rounded-2xl overflow-hidden border transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] text-left cursor-pointer focus:outline-hidden snap-start shadow-none ${
                        isSelected
                          ? "border-gold ring-1 ring-gold/80 -translate-y-2 opacity-100"
                          : "border-white/25 opacity-60 hover:opacity-95 hover:border-white/70 hover:-translate-y-1 translate-y-0"
                      }`}
                    >
                      {/* Card Thumbnail Image */}
                      <Image
                        src={cardSrc}
                        alt={`${cardLine1} ${cardLine2}`.trim() || "Perfume Preview"}
                        fill
                        sizes="(max-width: 640px) 110px, 150px"
                        loading="lazy"
                        onError={() =>
                          setFailedUrls((prev) =>
                            prev[baseCardSrc] ? prev : { ...prev, [baseCardSrc]: true }
                          )
                        }
                        className={`object-cover transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isSelected ? "scale-108" : "group-hover:scale-108"
                        }`}
                      />

                      {/* Subtle Gradient Overlay */}
                      <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                      {/* Active Top Gold Line Indicator */}
                      <div
                        className={`absolute top-0 inset-x-0 h-0.5 bg-gold transition-opacity duration-500 ${
                          isSelected ? "opacity-100" : "opacity-0"
                        }`}
                      />

                      {/* Card Content at Bottom: Luxury Perfume Name in Cinzel */}
                      <div className="absolute inset-x-0 bottom-0 p-2 sm:p-2.5 text-white z-10 pointer-events-none">
                        <h3 className="font-cinzel font-semibold text-[11px] sm:text-xs md:text-sm uppercase tracking-[0.14em] leading-tight group-hover:text-gold transition-colors">
                          {cardLine1 && (
                            <span className="block truncate text-white">{cardLine1}</span>
                          )}
                          {cardLine2 && (
                            <span className="block truncate text-gold-light font-normal">
                              {cardLine2}
                            </span>
                          )}
                        </h3>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* CONTROLS CENTERED DIRECTLY BELOW THE CARDS TRACK */}
              {slides.length > 1 && (
                <div className="mt-4 flex items-center justify-center gap-5 w-full pt-1">
                  {/* Previous Slide Arrow */}
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Previous slide"
                    className="w-10 h-10 rounded-full flex items-center justify-center border border-white/40 hover:border-gold hover:text-gold bg-black/40 hover:bg-black/70 text-white transition-all duration-300 cursor-pointer shadow-none active:scale-95"
                  >
                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  {/* Clean Slide Counter Centered with Subtle Gold Accent */}
                  <div className="flex items-baseline gap-1.5 font-cinzel px-2">
                    <span className="text-2xl sm:text-3xl font-bold text-white tracking-wider leading-none shadow-none">
                      {String(safeCurrent + 1).padStart(2, "0")}
                    </span>
                    <span className="text-xs sm:text-sm text-gold-light/60 font-mono tracking-widest">
                      / {String(slides.length).padStart(2, "0")}
                    </span>
                  </div>

                  {/* Next Slide Arrow */}
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Next slide"
                    className="w-10 h-10 rounded-full flex items-center justify-center border border-white/40 hover:border-gold hover:text-gold bg-black/40 hover:bg-black/70 text-white transition-all duration-300 cursor-pointer shadow-none active:scale-95"
                  >
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Line / Pagination Dots */}
        {slides.length > 1 && (
          <div className="flex items-center justify-end pb-1 text-xs text-white/50 border-t border-white/10 pt-3">
            <div className="flex items-center gap-1.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectSlide(idx)}
                  className={`h-1 rounded-full transition-all duration-500 cursor-pointer ${
                    safeCurrent === idx ? "w-8 bg-gold" : "w-2 bg-white/30 hover:bg-white/60"
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
