"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight, ShoppingBag } from "lucide-react";

export interface HeroSlideData {
  id: number;
  origin: string;
  titleLine1: string;
  titleLine2: string;
  description: string;
  cardCategory: string;
  cardTitleLine1: string;
  cardTitleLine2: string;
  price: number;
  discountPercentage: number;
  image: string;
  link: string;
}

const SLIDES: HeroSlideData[] = [
  {
    id: 1,
    origin: "Cambodian Agarwood Reserves",
    titleLine1: "OUD",
    titleLine2: "ROYALE",
    description:
      "Aged twenty years in dark cedar vaults. Raw Cambodian agarwood resin infused with wild Taif roses, birch smoke, and aged ambergris. Formulated at 35% Extrait concentration.",
    cardCategory: "Cambodian Reserves",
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
    origin: "High-Altitude Taif Valleys",
    titleLine1: "IMPERIAL",
    titleLine2: "ROSE",
    description:
      "Hand-gathered at dawn in the misty mountain terraces of Taif. Velvety damask rose absolute steeped with precious Kashmiri saffron, white musk, and creamy Mysore sandalwood.",
    cardCategory: "Taif Mountain Valleys",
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
    origin: "Madagascan Balsams & Tonka",
    titleLine1: "VELVET",
    titleLine2: "AMBER",
    description:
      "A magnetic nocturnal masterpiece of balsamic golden Madagascar amber resin, smoked Bourbon vanilla pods, and roasted tonka bean for enduring sillage in winter chills.",
    cardCategory: "Madagascar Resins",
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
    origin: "Royal Pure Oil Concentrate",
    titleLine1: "SULTAN",
    titleLine2: "ATTAR",
    description:
      "Traditional pure concentrated perfume oil hand-poured into heavy faceted crystal flacons. Zero alcohol formulation delivering an intimate, aristocratic presence.",
    cardCategory: "Pure Oil Concentrate",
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

export function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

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

  const activeSlide = SLIDES[current];
  const discountedPrice = Math.round(
    activeSlide.price * (1 - activeSlide.discountPercentage / 100)
  );

  return (
    <section
      className="relative w-full h-[calc(100dvh-5.5rem)] sm:h-[calc(100dvh-6.5rem)] min-h-[560px] max-h-[880px] overflow-hidden bg-black text-white select-none shadow-none font-sans"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Artisanal Fragrance Showcase"
    >
      {/* 1. CINEMATIC FULLSCREEN BACKGROUND IMAGES (Ultra-Smooth Cross-Fade) */}
      <div className="absolute inset-0 z-0">
        {SLIDES.map((slide, idx) => {
          const isActive = idx === current;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                isActive
                  ? "opacity-100 scale-100 z-10 pointer-events-auto"
                  : "opacity-0 scale-105 z-0 pointer-events-none"
              }`}
            >
              <Image
                src={slide.image}
                alt={`${slide.titleLine1} ${slide.titleLine2}`}
                fill
                priority={idx === 0}
                sizes="100vw"
                className="object-cover object-center"
              />
            </div>
          );
        })}

        {/* Ambient Gradient Overlays for Readability (No Box Shadows) */}
        <div className="absolute inset-0 bg-linear-to-r from-black/92 via-black/50 to-transparent z-15 pointer-events-none" />
        <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/45 to-transparent z-15 pointer-events-none" />
      </div>

      {/* 2. MAIN SHOWCASE CONTAINER (Firmly Anchored at Bottom, Strict Viewport Fit) */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-end pb-6 sm:pb-8 lg:pb-10 pt-16">
        
        {/* Grid: Active Story (Bottom-Left) + Compact Cards & Controls (Bottom-Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end w-full">
          
          {/* LEFT: Active Slide Narrative (Modern Font, 10% OFF Badge, Buy Now CTA) */}
          <div
            key={current}
            className="lg:col-span-6 xl:col-span-6 flex flex-col justify-end text-left max-w-xl transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] animate-in fade-in-50 slide-in-from-bottom-2 pb-1"
          >
            {/* Top Badge Row: Origin + 10% OFF Tag */}
            <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
              <div className="flex items-center gap-2 text-white/90 text-xs sm:text-sm font-medium tracking-wide">
                <span className="w-5 h-[2px] bg-gold inline-block shrink-0" />
                <span>{activeSlide.origin}</span>
              </div>

              {/* 10% OFF Badge */}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold/20 border border-gold/50 text-gold text-[10px] sm:text-xs font-bold uppercase tracking-wider backdrop-blur-xs shadow-none">
                <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
                10% OFF
              </span>
            </div>

            {/* Giant 2-Line Headline in Modern Geometric Font (Plus Jakarta Sans - NO SHADOW) */}
            <h1 className="font-display font-extrabold text-5xl sm:text-7xl md:text-8xl lg:text-9xl text-white uppercase leading-[0.88] tracking-tight shadow-none">
              <span className="block">{activeSlide.titleLine1}</span>
              <span className="block">{activeSlide.titleLine2}</span>
            </h1>

            {/* Price with 10% Off Display */}
            <div className="mt-3 flex items-center gap-3">
              <span className="text-xl sm:text-2xl font-extrabold text-gold tracking-tight">
                Rs. {discountedPrice.toLocaleString()}
              </span>
              <span className="line-through text-white/45 text-sm sm:text-base font-normal">
                Rs. {activeSlide.price.toLocaleString()}
              </span>
              <span className="text-[11px] font-bold text-charcoal bg-gold px-2 py-0.5 rounded-xs tracking-wider uppercase">
                SAVE 10%
              </span>
            </div>

            {/* Clean Description Paragraph */}
            <p className="mt-2.5 text-xs sm:text-sm text-white/80 font-normal leading-relaxed max-w-md line-clamp-3">
              {activeSlide.description}
            </p>

            {/* Action Buttons: BUY NOW (Primary CTA) + DISCOVER (Secondary) */}
            <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={activeSlide.link}
                className="inline-flex items-center justify-center gap-2.5 px-7 sm:px-8 py-3 rounded-full bg-gold hover:bg-gold-light text-charcoal font-bold text-xs uppercase tracking-[0.16em] transition-all duration-300 hover:scale-105 active:scale-95 shadow-none border-0"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>BUY NOW</span>
              </Link>

              <Link
                href={activeSlide.link}
                className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-full border border-white/50 hover:border-white text-white bg-transparent hover:bg-white/10 text-xs uppercase tracking-[0.16em] font-semibold transition-all duration-300 shadow-none"
              >
                <span>DISCOVER</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* RIGHT: Floating Compact Preview Cards & Controls Anchored at Bottom (NO SHADOW) */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col items-start lg:items-end justify-end w-full pb-1">
            
            {/* Horizontal Compact Preview Cards Track */}
            <div className="flex items-end gap-2.5 sm:gap-3.5 overflow-x-auto pb-2 pt-2 no-scrollbar scroll-smooth snap-x max-w-full">
              {SLIDES.map((item, slideIdx) => {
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
                      src={item.image}
                      alt={`${item.titleLine1} ${item.titleLine2}`}
                      fill
                      sizes="(max-width: 640px) 110px, 150px"
                      className={`object-cover transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isSelected ? "scale-108" : "group-hover:scale-108"
                      }`}
                    />

                    {/* Subtle Gradient Overlay */}
                    <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                    {/* 10% OFF Mini Tag on Card Top Right */}
                    <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-xs bg-black/70 border border-gold/40 text-[8px] font-bold text-gold tracking-tight">
                      -10%
                    </div>

                    {/* Active Top Gold Line Indicator */}
                    <div
                      className={`absolute top-0 inset-x-0 h-0.5 bg-gold transition-opacity duration-500 ${
                        isSelected ? "opacity-100" : "opacity-0"
                      }`}
                    />

                    {/* Card Content at Bottom */}
                    <div className="absolute inset-x-0 bottom-0 p-2 sm:p-2.5 text-white z-10 pointer-events-none">
                      <div className="flex items-center gap-1 text-white/80 text-[7px] sm:text-[8px] uppercase tracking-wider font-medium mb-0.5 truncate">
                        <span className="w-2 h-[1px] bg-white inline-block shrink-0" />
                        <span className="truncate">{item.cardCategory}</span>
                      </div>
                      <h3 className="font-display font-bold text-[11px] sm:text-xs md:text-sm text-white uppercase tracking-tight leading-tight group-hover:text-gold transition-colors">
                        <span className="block truncate">{item.cardTitleLine1}</span>
                        <span className="block truncate">{item.cardTitleLine2}</span>
                      </h3>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* CONTROLS PLACED DIRECTLY BELOW CARDS (NO DURATION PROGRESS BAR) */}
            <div className="mt-3 sm:mt-4 flex items-center justify-between w-full max-w-[calc(4*7.5rem+3*0.75rem)] pt-1">
              {/* Circular Navigation Arrows (< and >) */}
              <div className="flex items-center gap-2">
                <button
                  onClick={prevSlide}
                  aria-label="Previous slide"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border border-white/40 hover:border-white bg-transparent hover:bg-white/10 text-white transition-all duration-300 cursor-pointer shadow-none active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <button
                  onClick={nextSlide}
                  aria-label="Next slide"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border border-white/40 hover:border-white bg-transparent hover:bg-white/10 text-white transition-all duration-300 cursor-pointer shadow-none active:scale-95"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              {/* Clean Slide Counter (e.g. 01 / 04) */}
              <div className="flex items-baseline gap-1 font-display">
                <span className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-none shadow-none">
                  0{current + 1}
                </span>
                <span className="text-xs sm:text-sm text-white/45 font-mono tracking-widest">
                  / 0{SLIDES.length}
                </span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
