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

  // Ordered preview cards (showing other slides in cyclic order)
  const previewIndices = [
    (current + 1) % SLIDES.length,
    (current + 2) % SLIDES.length,
    (current + 3) % SLIDES.length,
  ];

  return (
    <section
      className="relative w-full overflow-hidden bg-black text-white select-none transition-all duration-700"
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

        {/* Cinematic Vignette & Deep Lighting Scrims for 100% Text Legibility */}
        <div className="absolute inset-0 bg-linear-to-r from-black/95 via-black/75 to-black/35" />
        <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/40 to-black/30" />
        <div className="absolute inset-0 bg-radial-at-c from-transparent via-transparent to-black/80" />
      </div>

      {/* 2. MAIN SHOWCASE CONTAINER */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[640px] sm:min-h-[700px] lg:min-h-[760px] flex flex-col justify-between pt-12 sm:pt-16 lg:pt-20 pb-10 sm:pb-14">
        
        {/* Top Floating Badge */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-gold text-[10px] sm:text-xs uppercase tracking-[0.25em] font-medium shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-gold animate-pulse" />
            <span>Haute Parfumerie • Private Collection</span>
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 text-white/80 text-xs font-mono tracking-widest bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/10">
            <span>{activeSlide.concentration}</span>
          </div>
        </div>

        {/* Center Grid: Active Story (Left) + Floating Cards (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto py-6">
          
          {/* LEFT: Active Slide Narrative (Inspired by Globe Express) */}
          <div className="lg:col-span-6 xl:col-span-7 flex flex-col justify-center text-left max-w-2xl">
            {/* Origin Line with Dash */}
            <div className="flex items-center gap-2.5 text-gold text-xs sm:text-sm uppercase tracking-[0.25em] font-semibold mb-3">
              <span className="w-6 h-0.5 bg-gold inline-block" />
              <span>{activeSlide.origin}</span>
            </div>

            {/* Giant Condensed Headline */}
            <h1 className="font-sans font-black tracking-tighter text-4xl sm:text-6xl md:text-7xl lg:text-8xl text-white uppercase leading-[0.95] drop-shadow-2xl">
              {activeSlide.title}
            </h1>

            {/* Subtitle with Artisanal Accent */}
            <p className="mt-2 text-lg sm:text-xl md:text-2xl font-serif italic text-gold font-normal">
              {activeSlide.subTitle}
            </p>

            {/* Poetic Description */}
            <p className="mt-4 text-xs sm:text-sm md:text-base text-white/85 font-light leading-relaxed max-w-xl">
              {activeSlide.description}
            </p>

            {/* Scent Notes Pill Bar */}
            <div className="mt-5 inline-flex items-center gap-2 p-1.5 pr-4 rounded-full bg-white/10 backdrop-blur-md border border-white/15 max-w-fit">
              <span className="px-2.5 py-1 rounded-full bg-gold text-charcoal font-bold text-[9px] uppercase tracking-wider">
                Notes
              </span>
              <span className="text-[11px] sm:text-xs text-white/90 font-light truncate">
                {activeSlide.scentNotes}
              </span>
            </div>

            {/* Action Buttons (Circular Icon + Discover Pill) */}
            <div className="mt-8 flex items-center gap-4">
              <Link
                href={activeSlide.link}
                className="w-12 h-12 rounded-full bg-gold hover:bg-gold-light text-charcoal flex items-center justify-center transition-all duration-300 shadow-xl hover:scale-105 shrink-0"
                aria-label={`View ${activeSlide.title}`}
              >
                <ShoppingBag className="w-5 h-5" />
              </Link>

              <Link
                href={activeSlide.link}
                className="group inline-flex items-center gap-3 px-7 sm:px-8 py-3.5 rounded-full bg-white/10 hover:bg-white text-white hover:text-black border border-white/30 hover:border-white backdrop-blur-md text-xs uppercase tracking-[0.2em] font-semibold transition-all duration-300 shadow-lg hover:shadow-2xl"
              >
                <span>Discover Creation</span>
                <span className="text-gold font-mono font-bold group-hover:text-black">
                  • {formatPKR(activeSlide.price)}
                </span>
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
          </div>

          {/* RIGHT: Floating Timed Opening Preview Cards */}
          <div className="lg:col-span-6 xl:col-span-5 relative w-full">
            <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto pb-4 pt-2 no-scrollbar scroll-smooth snap-x">
              {previewIndices.map((slideIdx) => {
                const item = SLIDES[slideIdx];
                return (
                  <button
                    key={item.id}
                    onClick={() => selectSlide(slideIdx)}
                    className="group relative flex-none w-36 sm:w-44 md:w-48 aspect-3/4 rounded-2xl sm:rounded-3xl overflow-hidden border border-white/20 hover:border-gold transition-all duration-500 shadow-2xl hover:scale-105 hover:-translate-y-2 text-left cursor-pointer focus:outline-hidden snap-start"
                  >
                    {/* Card Thumbnail Image */}
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 150px, 220px"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />

                    {/* Gradient Overlay */}
                    <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/50 to-transparent group-hover:opacity-85 transition-opacity" />

                    {/* Card Content (Micro origin + Bold Title) */}
                    <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 text-white z-10">
                      <div className="flex items-center gap-1.5 text-gold text-[9px] sm:text-[10px] uppercase tracking-wider font-semibold mb-1 truncate">
                        <span className="w-3 h-0.5 bg-gold inline-block shrink-0" />
                        <span className="truncate">{item.origin.split(" ")[0]}</span>
                      </div>
                      <h3 className="font-sans font-black tracking-tight text-sm sm:text-base md:text-lg text-white uppercase leading-tight line-clamp-1 group-hover:text-gold transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-[10px] text-white/70 line-clamp-1 font-light mt-0.5">
                        {item.subTitle}
                      </p>
                    </div>

                    {/* Subtle Hover Glow Ring */}
                    <div className="absolute inset-0 rounded-2xl sm:rounded-3xl ring-1 ring-inset ring-white/10 group-hover:ring-gold/60 transition-all pointer-events-none" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. BOTTOM CONTROLS & TIMELINE (Matching Reference Design) */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-5">
          
          {/* Navigation Arrows */}
          <div className="flex items-center gap-3">
            <button
              onClick={prevSlide}
              aria-label="Previous fragrance slide"
              className="w-11 h-11 rounded-full flex items-center justify-center border border-white/30 hover:border-gold bg-black/30 hover:bg-gold hover:text-black text-white backdrop-blur-md transition-all duration-300 shadow-md cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              onClick={nextSlide}
              aria-label="Next fragrance slide"
              className="w-11 h-11 rounded-full flex items-center justify-center border border-white/30 hover:border-gold bg-black/30 hover:bg-gold hover:text-black text-white backdrop-blur-md transition-all duration-300 shadow-md cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Quick Slide Dots */}
            <div className="flex items-center gap-1.5 ml-2">
              {SLIDES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => selectSlide(i)}
                  aria-label={`Jump to slide ${i + 1}`}
                  className="p-1 focus:outline-hidden cursor-pointer"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      i === current ? "w-6 bg-gold" : "w-1.5 bg-white/30 hover:bg-white/60"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Center: Live Timed Progress Bar */}
          <div className="flex items-center gap-3 w-full sm:w-auto flex-1 max-w-xs sm:max-w-sm px-2">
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

          {/* Right: Big Stylized Slide Counter (e.g., "01" from Globe Express) */}
          <div className="flex items-baseline gap-2 font-mono">
            <span className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tighter leading-none">
              0{current + 1}
            </span>
            <span className="text-xs sm:text-sm text-white/40 font-semibold tracking-widest">
              / 0{SLIDES.length}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
