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
    image:
      "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/sultan-attar",
  },
];

const AUTOPLAY_INTERVAL = 6000;

export function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % SLIDES.length);
    setProgress(0);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
    setProgress(0);
  }, []);

  const selectSlide = (index: number) => {
    setCurrent(index);
    setProgress(0);
  };

  // Progress Bar & Autoplay Loop
  useEffect(() => {
    if (isPaused) {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      return;
    }

    const stepMs = 50;
    const increment = (stepMs / AUTOPLAY_INTERVAL) * 100;

    progressIntervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          nextSlide();
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, [isPaused, nextSlide]);

  const activeSlide = SLIDES[current];

  // The 4 preview cards shown on the right (matching the 4 cards in the Pinterest screenshot)
  // We order them starting from (current + 1) % 4 so the user sees all other options and can jump to any
  const previewCards = [
    (current + 1) % SLIDES.length,
    (current + 2) % SLIDES.length,
    (current + 3) % SLIDES.length,
    current,
  ];

  return (
    <section
      className="relative w-full h-[calc(100dvh-5.5rem)] sm:h-[calc(100dvh-6.5rem)] min-h-[540px] max-h-[880px] overflow-hidden bg-black text-white select-none transition-all duration-700 shadow-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Artisanal Fragrance Showcase"
    >
      {/* 1. CINEMATIC FULLSCREEN BACKGROUND IMAGES (No Shadow, Pure Cross-Fade) */}
      <div className="absolute inset-0 z-0">
        {SLIDES.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
              idx === current ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none"
            } transform transition-transform duration-10000`}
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
        ))}

        {/* Ambient Vignette Gradients for Legibility (No Box Shadows) */}
        <div className="absolute inset-0 bg-linear-to-r from-black/85 via-black/45 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/25 to-transparent pointer-events-none" />
      </div>

      {/* 2. MAIN SHOWCASE CONTAINER (Strict Viewport Fit - No Vertical Scroll) */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-between py-6 sm:py-8 lg:py-10">
        
        {/* Spacer top */}
        <div className="h-2 sm:h-4" />

        {/* Center Grid: Active Story (Left) + Floating Cards (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center my-auto py-2">
          
          {/* LEFT: Active Slide Narrative (Matching SAINT ANTÖNIEN layout 100%) */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-center text-left max-w-xl">
            {/* Origin line with horizontal dash */}
            <div className="flex items-center gap-2 text-white/90 text-xs sm:text-sm font-medium tracking-wider mb-2">
              <span className="w-5 h-[2px] bg-white inline-block shrink-0" />
              <span>{activeSlide.origin}</span>
            </div>

            {/* Giant 2-Line Condensed Headline (Oswald font - NO SHADOW) */}
            <h1 className="font-display font-bold text-5xl sm:text-7xl md:text-8xl lg:text-9xl text-white uppercase leading-[0.88] tracking-tight">
              <span className="block">{activeSlide.titleLine1}</span>
              <span className="block">{activeSlide.titleLine2}</span>
            </h1>

            {/* Clean Description Paragraph (2 lines) */}
            <p className="mt-4 text-xs sm:text-sm text-white/80 font-light leading-relaxed max-w-md line-clamp-3">
              {activeSlide.description}
            </p>

            {/* Action Buttons (Solid Gold Circle + Bordered Pill Button - NO SHADOW) */}
            <div className="mt-6 sm:mt-8 flex items-center gap-3.5">
              <Link
                href={activeSlide.link}
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gold hover:bg-gold-light text-charcoal flex items-center justify-center transition-transform hover:scale-105 shrink-0 shadow-none border-0"
                aria-label={`View ${activeSlide.titleLine1} ${activeSlide.titleLine2}`}
              >
                <ShoppingBag className="w-5 h-5" />
              </Link>

              <Link
                href={activeSlide.link}
                className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-full border border-white/60 hover:border-white text-white bg-transparent hover:bg-white/10 text-xs uppercase tracking-[0.2em] font-semibold transition-all shadow-none"
              >
                <span>DISCOVER CREATION</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* RIGHT: Floating Preview Cards (Matching Pinterest screenshot cards - NO SHADOW) */}
          <div className="lg:col-span-6 xl:col-span-6 relative w-full overflow-hidden">
            <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto pb-2 pt-1 no-scrollbar scroll-smooth snap-x">
              {previewCards.map((slideIdx, cardOrder) => {
                const item = SLIDES[slideIdx];
                const isCurrentActive = slideIdx === current;
                return (
                  <button
                    key={`${item.id}-${cardOrder}`}
                    onClick={() => selectSlide(slideIdx)}
                    className={`group relative flex-none w-32 sm:w-38 md:w-44 lg:w-48 aspect-3/4 rounded-2xl sm:rounded-3xl overflow-hidden border transition-all duration-300 text-left cursor-pointer focus:outline-hidden snap-start shadow-none ${
                      isCurrentActive
                        ? "border-gold ring-1 ring-gold opacity-100"
                        : "border-white/20 opacity-80 hover:opacity-100 hover:border-white/70"
                    }`}
                  >
                    {/* Card Thumbnail Image */}
                    <Image
                      src={item.image}
                      alt={`${item.titleLine1} ${item.titleLine2}`}
                      fill
                      sizes="(max-width: 640px) 140px, 200px"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />

                    {/* Subtle Gradient Overlay */}
                    <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                    {/* Card Content at Bottom (Small Dash + 2-Line Bold Title) */}
                    <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-white z-10 pointer-events-none">
                      <div className="flex items-center gap-1.5 text-white/80 text-[8px] sm:text-[9px] uppercase tracking-wider font-medium mb-1 truncate">
                        <span className="w-2.5 h-[1.5px] bg-white inline-block shrink-0" />
                        <span className="truncate">{item.cardCategory}</span>
                      </div>
                      <h3 className="font-display font-bold text-xs sm:text-sm md:text-base text-white uppercase tracking-tight leading-tight group-hover:text-gold transition-colors">
                        <span className="block">{item.cardTitleLine1}</span>
                        <span className="block">{item.cardTitleLine2}</span>
                      </h3>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. BOTTOM CONTROLS & TIMELINE LINE (Matching Reference Design 100% - NO SHADOW) */}
        <div className="pt-4 border-t-0 flex items-center gap-4 sm:gap-6 w-full shrink-0">
          
          {/* Circular Navigation Arrows (< and >) - NO SHADOW */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={prevSlide}
              aria-label="Previous fragrance slide"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border border-white/40 hover:border-white bg-transparent hover:bg-white/10 text-white transition-all duration-200 cursor-pointer shadow-none"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              onClick={nextSlide}
              aria-label="Next fragrance slide"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border border-white/40 hover:border-white bg-transparent hover:bg-white/10 text-white transition-all duration-200 cursor-pointer shadow-none"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Thin Horizontal Timeline Line stretching across */}
          <div className="relative flex-1 h-[1px] bg-white/25 overflow-hidden">
            <div
              className="absolute top-0 bottom-0 left-0 bg-gold transition-all ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Stylized Big Slide Number Counter (e.g. 01) at Far Right of Line - NO SHADOW */}
          <div className="shrink-0 flex items-baseline">
            <span className="font-display font-bold text-4xl sm:text-5xl md:text-6xl text-white tracking-tight leading-none shadow-none">
              0{current + 1}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
