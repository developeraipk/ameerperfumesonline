import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";

interface GenderCollectionItem {
  title: string;
  frenchTitle: string;
  tag: string;
  description: string;
  notes: string[];
  imageUrl: string;
  href: string;
}

const GENDER_COLLECTIONS: GenderCollectionItem[] = [
  {
    title: "Men's Collection",
    frenchTitle: "Pour Homme",
    tag: "Bold & Aristocratic",
    description:
      "Deep smoky agarwood, Siberian cedar, raw leather, and spiced ambergris crafted for commanding presence in all seasons.",
    notes: ["Cambodian Oud", "Russian Leather", "Smoked Birch"],
    imageUrl:
      "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?gender=MEN",
  },
  {
    title: "Women's Collection",
    frenchTitle: "Pour Femme",
    tag: "Graceful & Seductive",
    description:
      "Velvety Damask roses, crystalline white musk, Bourbon vanilla, and delicate golden saffron petals steeped in luxury.",
    notes: ["Taif Valley Rose", "White Musk", "Bourbon Vanilla"],
    imageUrl:
      "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?gender=WOMEN",
  },
  {
    title: "Unisex Collection",
    frenchTitle: "L'Unisexe",
    tag: "Shared Distinction",
    description:
      "Harmonious artisanal extraits and pure attars transcending boundaries with opulent versatility and magnetic sillage.",
    notes: ["Royal Ambergris", "Mysore Sandalwood", "Wild Cardamom"],
    imageUrl:
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?gender=UNISEX",
  },
];

export function CollectionGrid() {
  return (
    <section className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-border/60">
      {/* 1. Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5 text-gold fill-gold" />
          <span>Curated For Every Presence</span>
        </div>
        <h2 className="font-cinzel text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-foreground">
          Men, Women & Unisex
        </h2>
        <p className="mt-2 text-base sm:text-lg font-serif italic text-gold-dark dark:text-gold font-normal">
          Distinctive Formulations Crafted for Every Character
        </p>
        <p className="mt-2.5 text-xs sm:text-sm text-muted font-normal leading-relaxed max-w-lg mx-auto">
          Explore artisanal fragrance profiles crafted for South Asian climates, formulated at an uncompromising 30% to 35% pure oil concentration.
        </p>
      </div>

      {/* 2. Three Editorial Cards (Men, Women, Unisex) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        {GENDER_COLLECTIONS.map((c) => (
          <Link
            key={c.title}
            href={c.href}
            className="group relative aspect-[3/4] sm:aspect-[4/5] lg:aspect-[3/4] rounded-3xl overflow-hidden border border-border/80 dark:border-white/10 hover:border-gold/70 dark:hover:border-gold/60 transition-all duration-500 shadow-none flex flex-col justify-between p-6 sm:p-7 text-white"
          >
            {/* Background Image with Slow Smooth Zoom on Hover */}
            <Image
              src={c.imageUrl}
              alt={c.title}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-108"
            />

            {/* Ambient Dark Scrim Gradient */}
            <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/45 to-black/20 group-hover:from-black/95 transition-all duration-300 pointer-events-none" />

            {/* Top Pill Badges */}
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-block px-3 py-1 rounded-full bg-white/20 dark:bg-black/40 backdrop-blur-md border border-white/25 text-white text-[10px] uppercase tracking-[0.18em] font-semibold">
                {c.tag}
              </span>
              <div className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white group-hover:bg-gold group-hover:text-charcoal group-hover:border-gold transition-all duration-300">
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>

            {/* Bottom Content Area */}
            <div className="relative z-10 text-white">
              {/* French Tag */}
              <span className="text-[11px] font-serif italic text-gold-light tracking-widest uppercase block mb-1">
                {c.frenchTitle}
              </span>

              {/* Title in Royal Cinzel */}
              <h3 className="font-cinzel text-2xl sm:text-3xl font-semibold tracking-wide text-white group-hover:text-gold transition-colors leading-tight">
                {c.title}
              </h3>

              {/* Description */}
              <p className="mt-2 text-xs text-white/80 line-clamp-2 font-normal leading-relaxed">
                {c.description}
              </p>

              {/* Olfactory Notes Tags */}
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {c.notes.map((note) => (
                  <span
                    key={note}
                    className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/10 dark:bg-black/40 border border-white/15 text-white/90 backdrop-blur-xs"
                  >
                    {note}
                  </span>
                ))}
              </div>

              {/* Explore Button */}
              <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-xs uppercase tracking-[0.16em] font-bold text-white group-hover:text-gold transition-colors">
                <span>Explore Fragrances</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
