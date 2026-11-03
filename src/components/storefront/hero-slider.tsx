"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight, Sparkles, ShoppingBag } from "lucide-react";
import { formatPKR } from "@/lib/format";

export interface HeroSlideData {
  id: number;
  origin: string;
  title: string;
  subTitle: string;
  description: string;
  scentNotes: string;
  concentration: string;
  price: number;
  image: string;
  link: string;
}

const SLIDES: HeroSlideData[] = [
  {
    id: 1,
    origin: "Cambodian Agarwood Reserves",
    title: "OUD ROYALE",
    subTitle: "Aged 20 Years in Cedar Vaults",
    description:
      "A dark, opulent extraction of vintage wild Cambodian agarwood harmonized with velvety Taif roses, birch smoke, and aged ambergris. Formulated at 35% Extrait concentration for unmatched evening sillage.",
    scentNotes: "Aged Oud • Taif Rose • Smoked Birch • Ambergris",
    concentration: "Extrait de Parfum • 35%",
    price: 6500,
    image:
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/oud-royale",
  },
  {
    id: 2,
    origin: "High-Altitude Taif Valleys",
    title: "IMPERIAL ROSE",
    subTitle: "Hand-Gathered at Morning Dawn",
    description:
      "Harvested during the cool mountain dawn in Taif terraces. Velvety damask rose absolute steeped with precious Kashmiri saffron, dewy botanical musk, and creamy Mysore sandalwood.",
    scentNotes: "Taif Damask Rose • Kashmiri Saffron • White Musk • Sandalwood",
    concentration: "Extrait de Parfum • 32%",
    price: 5800,
    image:
      "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1920&q=90",
    link: "/products/imperial-rose",
  },
  {
    id: 3,
    origin: "Madagascan Balsams & Tonka",
    title: "VELVET AMBER",
    subTitle: "Warm Nocturnal Shield",
    description:
      "A magnetic nocturnal symphony of balsamic golden Madagascar amber, smoked Bourbon vanilla pods, and roasted tonka bean. An aristocratic fragrance formulated for enduring warmth in winter evenings.",
    scentNotes: "Golden Amber • Smoked Vanilla • Tonka Bean • Virginia Cedar",
    concentration: "Extrait de Parfum • 35%",
    price: 5200,
    image:
      "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=1920&q=90",
    link: "/products/velvet-amber",
  },
  {
    id: 4,
    origin: "Royal Pure Oil Concentrate",
    title: "SULTAN ATTAR",
    subTitle: "Non-Alcoholic Masterpiece",
    description:
      "Traditional concentrated perfume oil hand-poured in heavy faceted crystal flacons. Zero alcohol formulation delivering an intimate, aristocratic presence that persists well past twenty-four hours.",
    scentNotes: "Dehn Al Oud • White Amber • Royal Musk • Frankincense",
    concentration: "Pure Concentrated Oil • 100%",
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

  return (
    <section
      className="relative w-full h-[calc(100dvh-5.5rem)] sm:h-[calc(100dvh-6.5rem)] min-h-[540px] max-h-[860px] overflow-hidden bg-black text-white select-none transition-all duration-700"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Artisanal Fragrance Showcase"
    >
      {/* 1. CINEMATIC FULLSCREEN BACKGROUND IMAGES (Cross-Fade Layer) */}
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
              alt={slide.title}
              fill
              priority={idx === 0}
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
        ))}

        {/* Multi-Layer Cinematic Vignettes for High Text Legibility */}
        <div className="absolute inset-0 bg-linear-to-r from-black/95 via-black/75 to-black/35" />
        <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/40 to-black/30" />
        <div className="absolute inset-0 bg-radial-at-c from-transparent via-transparent to-black/80" />
      </div>

      {/* 2. MAIN SHOWCASE CONTAINER (Strict Viewport Fit - No Vertical Scroll) */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-between py-5 sm:py-7 lg:py-8">
        
        {/* Top Micro-Bar */}
        <div className="flex items-center justify-between shrink-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-gold text-[10px] sm:text-xs uppercase tracking-[0.25em] font-medium shadow-md">
            <Sparkles className="w-3 h-3 text-gold animate-pulse" />
            <span>Haute Parfumerie • Private Reserve</span>
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 text-white/80 text-[11px] font-mono tracking-widest bg-black/40 backdrop-blur-md px-3 py-0.5 rounded-full border border-white/10">
            <span>{activeSlide.concentration}</span>
          </div>
        </div>

        {/* Center Grid: Active Story (Left) + 4 Floating Preview Cards (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center my-auto py-2">
          
          {/* LEFT: Active Slide Narrative with Oswald Display Font */}
          <div className="lg:col-span-7 xl:col-span-7 flex flex-col justify-center text-left max-w-xl">
            {/* Origin Line with Gold Dash */}
            <div className="flex items-center gap-2 text-gold text-xs sm:text-sm uppercase tracking-[0.25em] font-semibold mb-2">
              <span className="w-5 h-0.5 bg-gold inline-block" />
              <span>{activeSlide.origin}</span>
            </div>

            {/* Giant Condensed Display Headline (Oswald) */}
            <h1 className="font-display font-bold text-4xl sm:text-6xl md:text-7xl lg:text-8xl text-white uppercase tracking-normal leading-[0.92] drop-shadow-2xl">
              {activeSlide.title}
            </h1>

            {/* Subtitle with Cormorant Garamond Italic Accent */}
            <p className="mt-1.5 text-base sm:text-xl font-serif italic text-gold font-normal">
              {activeSlide.subTitle}
            </p>

            {/* Description Paragraph */}
            <p className="mt-3 text-xs sm:text-sm text-white/85 font-light leading-relaxed line-clamp-3 sm:line-clamp-none max-w-lg">
              {activeSlide.description}
            </p>

            {/* Scent Notes Tag Bar */}
            <div className="mt-3 sm:mt-4 inline-flex items-center gap-2 p-1 pr-3 rounded-full bg-white/10 backdrop-blur-md border border-white/15 max-w-fit">
              <span className="px-2 py-0.5 rounded-full bg-gold text-charcoal font-bold text-[9px] uppercase tracking-wider">
                Notes
              </span>
              <span className="text-[10px] sm:text-xs text-white/90 font-light truncate">
                {activeSlide.scentNotes}
              </span>
            </div>

            {/* Action Buttons (Circular Shopping Bag + Discover Pill) */}
            <div className="mt-5 sm:mt-6 flex items-center gap-3.5">
              <Link
                href={activeSlide.link}
                className="w-11 h-11 rounded-full bg-gold hover:bg-gold-light text-charcoal flex items-center justify-center transition-all duration-300 shadow-xl hover:scale-105 shrink-0"
                aria-label={`View ${activeSlide.title}`}
              >
                <ShoppingBag className="w-4.5 h-4.5" />
              </Link>

              <Link
                href={activeSlide.link}
                className="group inline-flex items-center gap-2.5 px-6 sm:px-7 py-3 rounded-full bg-white/10 hover:bg-white text-white hover:text-black border border-white/30 hover:border-white backdrop-blur-md text-[11px] sm:text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 shadow-lg hover:shadow-2xl"
              >
                <span>Discover Creation</span>
                <span className="text-gold font-mono font-bold group-hover:text-black">
                  • {formatPKR(activeSlide.price)}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>

          {/* RIGHT: Floating Timed Opening Preview Cards (All 4 Slides) */}
          <div className="lg:col-span-5 xl:col-span-5 relative w-full">
            <div className="flex items-center gap-2.5 sm:gap-3.5 overflow-x-auto pb-2 pt-1 no-scrollbar scroll-smooth snap-x">
              {SLIDES.map((item, slideIdx) => {
                const isSelected = slideIdx === current;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectSlide(slideIdx)}
                    className={`group relative flex-none w-28 sm:w-34 md:w-38 lg:w-40 aspect-3/4 rounded-2xl overflow-hidden border transition-all duration-500 shadow-xl text-left cursor-pointer focus:outline-hidden snap-start ${
                      isSelected
                        ? "border-gold ring-2 ring-gold/60 scale-102 shadow-gold/20"
                        : "border-white/20 opacity-70 hover:opacity-100 hover:scale-105 hover:border-white/60"
                    }`}
                  >
                    {/* Card Thumbnail Image */}
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 120px, 180px"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/45 to-transparent transition-opacity" />

                    {/* Active Pill Indicator */}
                    {isSelected && (
                      <div className="absolute top-2 right-2 z-10">
                        <span className="px-1.5 py-0.5 rounded-full bg-gold text-charcoal text-[8px] font-bold uppercase tracking-wider shadow-sm">
                          Active
                        </span>
                      </div>
                    )}

                    {/* Card Content with Oswald Condensed Font */}
                    <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3 text-white z-10">
                      <div className="flex items-center gap-1 text-gold text-[8px] sm:text-[9px] uppercase tracking-wider font-semibold mb-0.5 truncate">
                        <span className="w-2.5 h-0.5 bg-gold inline-block shrink-0" />
                        <span className="truncate">{item.origin.split(" ")[0]}</span>
                      </div>
                      <h3 className="font-display font-bold text-xs sm:text-sm md:text-base text-white uppercase tracking-tight leading-tight line-clamp-1 group-hover:text-gold transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-[9px] text-white/70 line-clamp-1 font-light">
                        {item.subTitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. BOTTOM TIMELINE & SLIDE COUNTER (Strict Fit) */}
        <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-4 shrink-0">
          
          {/* Navigation Arrows */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={prevSlide}
              aria-label="Previous fragrance slide"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border border-white/30 hover:border-gold bg-black/30 hover:bg-gold hover:text-black text-white backdrop-blur-md transition-all duration-300 shadow-md cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              onClick={nextSlide}
              aria-label="Next fragrance slide"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border border-white/30 hover:border-gold bg-black/30 hover:bg-gold hover:text-black text-white backdrop-blur-md transition-all duration-300 shadow-md cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Quick Slide Dots */}
            <div className="flex items-center gap-1 ml-1 sm:ml-2">
              {SLIDES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => selectSlide(i)}
                  aria-label={`Jump to slide ${i + 1}`}
                  className="p-1 focus:outline-hidden cursor-pointer"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      i === current ? "w-5 bg-gold" : "w-1.5 bg-white/30 hover:bg-white/60"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Center: Live Timed Progress Scrubber */}
          <div className="hidden sm:flex items-center gap-3 flex-1 max-w-xs sm:max-w-sm px-2">
            <span className="text-[10px] font-mono text-white/50 tracking-wider">AUTO</span>
            <div className="relative flex-1 h-1 bg-white/20 rounded-full overflow-hidden">
              <div
                className="absolute top-0 bottom-0 left-0 bg-gold transition-all ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-gold tracking-wider">
              0{current + 1}
            </span>
          </div>

          {/* Right: Big Stylized Slide Counter (Oswald Display Font) */}
          <div className="flex items-baseline gap-1.5">
            <span className="font-display font-bold text-3xl sm:text-4xl md:text-5xl text-white tracking-tight leading-none">
              0{current + 1}
            </span>
            <span className="text-xs sm:text-sm text-white/40 font-mono font-semibold tracking-widest">
              / 0{SLIDES.length}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
