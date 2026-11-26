"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight, ShoppingBag } from "lucide-react";

export interface HeroSlideData {
  id: number;
  titleLine1: string;
  titleLine2: string;
  description: string;
  cardTitleLine1: string;
  cardTitleLine2: string;
  price: number;
  discountPercentage: number;
  image: string;
  link: string;
}

const DEFAULT_SLIDES: HeroSlideData[] = [
  {
    id: 1,
    titleLine1: "OUD",
    titleLine2: "ROYALE",
    description:
      "Aged twenty years in dark cedar vaults. Raw Cambodian agarwood resin infused with wild Taif roses, birch smoke, and aged ambergris. Formulated at 35% Extrait concentration.",
    cardTitleLine1: "OUD",
    cardTitleLine2: "ROYALE",
    price: 6500,
    discountPercentage: 10,
    image:
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/oud-royale",
  },
  {
    id: 2,
    titleLine1: "IMPERIAL",
    titleLine2: "ROSE",
    description:
      "Hand-gathered at dawn in the misty mountain terraces of Taif. Velvety damask rose absolute steeped with precious Kashmiri saffron, white musk, and creamy Mysore sandalwood.",
    cardTitleLine1: "IMPERIAL",
    cardTitleLine2: "ROSE",
    price: 5800,
    discountPercentage: 10,
    image:
      "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1920&q=90",
    link: "/products/imperial-rose",
  },
  {
    id: 3,
    titleLine1: "VELVET",
    titleLine2: "AMBER",
    description:
      "A magnetic nocturnal masterpiece of balsamic golden Madagascar amber resin, smoked Bourbon vanilla pods, and roasted tonka bean for enduring sillage in winter chills.",
    cardTitleLine1: "VELVET",
    cardTitleLine2: "AMBER",
    price: 5200,
    discountPercentage: 10,
    image:
      "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=1920&q=90",
    link: "/products/velvet-amber",
  },
  {
    id: 4,
    titleLine1: "SULTAN",
    titleLine2: "ATTAR",
    description:
      "Traditional pure concentrated perfume oil hand-poured into heavy faceted crystal flacons. Zero alcohol formulation delivering an intimate, aristocratic presence.",
    cardTitleLine1: "SULTAN",
    cardTitleLine2: "ATTAR",
    price: 7200,
    discountPercentage: 10,
    image:
      "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/sultan-attar",
  },
];

const AUTOPLAY_INTERVAL = 6000;

interface HeroSliderProps {
  initialSlides?: HeroSlideData[];
}

export function HeroSlider({ initialSlides }: HeroSliderProps) {
  const slides = initialSlides && initialSlides.length > 0 ? initialSlides : DEFAULT_SLIDES;
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartX = useRef<number | null>(null);

  const getSlideSrc = (url: string) => {
    if (failedUrls[url]) {
      return "/images/Ameer.webp";
    }
    return url;
  };

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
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
      if (!isPaused) {
        timerRef.current = setInterval(nextSlide, AUTOPLAY_INTERVAL);
      }
    }
  };

  // Autoplay Loop with Pause-on-Hover
  useEffect(() => {
    if (isPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      nextSlide();
    }, AUTOPLAY_INTERVAL);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, nextSlide]);

  const activeSlide = slides[current] || slides[0];
  const discountedPrice = Math.round(
    activeSlide.price * (1 - activeSlide.discountPercentage / 100)
  );

  return (
    <section
      className="relative w-full h-[calc(100dvh-5.5rem)] sm:h-[calc(100dvh-6.5rem)] min-h-[520px] sm:min-h-[580px] max-h-[900px] overflow-hidden bg-black text-white select-none shadow-none font-sans"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Artisanal Fragrance Showcase"
    >
      {/* 1. CINEMATIC FULLSCREEN BACKGROUND IMAGES (Ultra-Smooth Cross-Fade) */}
      <div className="absolute inset-0 z-0">
        {slides.map((slide, idx) => {
          const isActive = idx === current;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                isActive
                  ? "opacity-100 scale-100 z-10"
                  : "opacity-0 scale-105 z-0 pointer-events-none"
              }`}
            >
              <Image
                src={getSlideSrc(slide.image)}
                alt={`${slide.titleLine1} ${slide.titleLine2} - Ameer Perfumes`}
                fill
                priority={idx === 0}
                loading={idx === 0 ? "eager" : "lazy"}
                onError={() =>
                  setFailedUrls((prev) => ({ ...prev, [slide.image]: true }))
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
      <div className="relative z-10 w-full h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-between py-6 sm:py-8 lg:py-10">
        {/* Top Floating Badge Bar */}
        <div className="flex items-center justify-between pt-1">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/40 border border-white/15 backdrop-blur-md text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-white/90">
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
            <span>Master Artisanal Vault &middot; Pakistan</span>
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-gold-light/80">
            <span>35% Pure Extrait Oil</span>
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
              <h1 className="font-cinzel text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold uppercase tracking-tight text-white leading-[0.95]">
                {activeSlide.titleLine1}
              </h1>
              <h2 className="font-cinzel text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-normal uppercase tracking-tight text-gold italic leading-[0.95]">
                {activeSlide.titleLine2}
              </h2>
            </div>

            {/* Fragrance Accords & Narrative Description */}
            <p className="text-xs sm:text-sm md:text-base text-zinc-300 font-light leading-relaxed max-w-xl line-clamp-3">
              {activeSlide.description}
            </p>

            {/* Price Row & Direct Acquisition Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3 sm:gap-4">
              {/* Pricing Display */}
              <div className="flex items-baseline gap-2 bg-black/50 border border-white/15 px-3.5 py-2 rounded-xl backdrop-blur-md">
                <span className="text-base sm:text-lg font-bold text-white tracking-wide">
                  Rs. {discountedPrice.toLocaleString()}
                </span>
                {activeSlide.discountPercentage > 0 && (
                  <span className="text-xs text-zinc-400 line-through">
                    Rs. {activeSlide.price.toLocaleString()}
                  </span>
                )}
                {activeSlide.discountPercentage > 0 && (
                  <span className="text-[10px] font-bold text-gold bg-gold/15 px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                    Save {activeSlide.discountPercentage}%
                  </span>
                )}
              </div>

              {/* Direct Buy Now Button */}
              <Link
                href={activeSlide.link}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold hover:bg-gold-light text-charcoal font-semibold text-xs uppercase tracking-[0.16em] transition-all duration-300 shadow-md hover:shadow-gold/30 hover:scale-102 active:scale-98"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Buy Now</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* RIGHT: Floating Clean Preview Cards & Centered Controls Below (NO SHADOW) */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col items-center lg:items-end justify-center lg:justify-end w-full">
            
            {/* Horizontal Compact Preview Cards Track */}
            <div className="flex items-end gap-2.5 sm:gap-3.5 overflow-x-auto pb-2 pt-2 px-1 no-scrollbar scroll-smooth snap-x max-w-full justify-start sm:justify-center lg:justify-end">
              {slides.map((item, slideIdx) => {
                const isSelected = slideIdx === current;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectSlide(slideIdx)}
                    className={`group relative flex-none w-24 sm:w-28 md:w-32 lg:w-34 aspect-3/4 rounded-xl sm:rounded-2xl overflow-hidden border transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] text-left cursor-pointer focus:outline-hidden snap-start shadow-none ${
                      isSelected
                        ? "border-gold ring-1 ring-gold/80 -translate-y-2 opacity-100"
                        : "border-white/25 opacity-60 hover:opacity-95 hover:border-white/70 hover:-translate-y-1 translate-y-0"
                    }`}
                  >
                    {/* Card Thumbnail Image */}
                    <Image
                      src={getSlideSrc(item.image)}
                      alt={`${item.titleLine1} ${item.titleLine2}`}
                      fill
                      sizes="(max-width: 640px) 110px, 150px"
                      loading="lazy"
                      onError={() =>
                        setFailedUrls((prev) => ({ ...prev, [item.image]: true }))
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
                        <span className="block truncate text-white">{item.cardTitleLine1}</span>
                        <span className="block truncate text-gold-light font-normal">{item.cardTitleLine2}</span>
                      </h3>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* CONTROLS CENTERED DIRECTLY BELOW THE CARDS TRACK */}
            <div className="mt-4 flex items-center justify-center gap-5 w-full max-w-[calc(4*7.5rem+3*0.75rem)] pt-1">
              {/* Previous Slide Arrow */}
              <button
                onClick={prevSlide}
                aria-label="Previous slide"
                className="w-10 h-10 rounded-full flex items-center justify-center border border-white/40 hover:border-gold hover:text-gold bg-black/40 hover:bg-black/70 text-white transition-all duration-300 cursor-pointer shadow-none active:scale-95"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {/* Clean Slide Counter Centered with Subtle Gold Accent */}
              <div className="flex items-baseline gap-1.5 font-cinzel px-2">
                <span className="text-2xl sm:text-3xl font-bold text-white tracking-wider leading-none shadow-none">
                  0{current + 1}
                </span>
                <span className="text-xs sm:text-sm text-gold-light/60 font-mono tracking-widest">
                  / 0{slides.length}
                </span>
              </div>

              {/* Next Slide Arrow */}
              <button
                onClick={nextSlide}
                aria-label="Next slide"
                className="w-10 h-10 rounded-full flex items-center justify-center border border-white/40 hover:border-gold hover:text-gold bg-black/40 hover:bg-black/70 text-white transition-all duration-300 cursor-pointer shadow-none active:scale-95"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Line / Pagination Dots */}
        <div className="flex items-center justify-between pb-1 text-xs text-white/50 border-t border-white/10 pt-3">
          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => selectSlide(idx)}
                className={`h-1 rounded-full transition-all duration-500 cursor-pointer ${
                  current === idx ? "w-8 bg-gold" : "w-2 bg-white/30 hover:bg-white/60"
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

          <span className="text-[10px] tracking-widest uppercase text-white/60 font-mono hidden sm:inline-block">
            Auto-Advancing Showcase
          </span>
        </div>
      </div>
    </section>
  );
}
