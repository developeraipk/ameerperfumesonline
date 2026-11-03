import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Sparkles } from "lucide-react";

interface CollectionItem {
  name: string;
  slug: string;
  categoryTag: string;
  description: string;
  imageUrl: string;
  count: string;
}

const COLLECTIONS: CollectionItem[] = [
  {
    name: "Oriental & Oud",
    slug: "oriental-oud",
    categoryTag: "Aged Agarwood",
    description: "Opulent Cambodian and Assam agarwood, aged in cedar cellars and infused with Taif roses.",
    imageUrl: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80",
    count: "Pure Extrait",
  },
  {
    name: "Woody & Amber",
    slug: "woody-amber",
    categoryTag: "Golden Resins",
    description: "Madagascar amber resin, Virginia cedarwood, and balsamic tonka bean for evening warmth.",
    imageUrl: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=800&q=80",
    count: "Warm Sillage",
  },
  {
    name: "Floral & Rose",
    slug: "floral-rose",
    categoryTag: "Taif Valley",
    description: "Hand-picked Damask rose petals, crystalline white musk, and delicate Ispahan botanicals.",
    imageUrl: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=800&q=80",
    count: "Artisanal Bloom",
  },
  {
    name: "Attar & Pure Oils",
    slug: "attar-pure-oils",
    categoryTag: "Zero Alcohol",
    description: "Traditional non-alcoholic perfume concentrates hand-poured in crystal flacons for intimate longevity.",
    imageUrl: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80",
    count: "Concentrated Oil",
  },
];

export function CollectionGrid() {
  return (
    <section className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Section Header with Aesthetic Typography */}
      <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/10 border border-gold/25 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium mb-3">
          <Sparkles className="w-3 h-3 text-gold" />
          <span>Curated Olfactory Realms</span>
        </div>
        <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-foreground">
          Signature Collections
        </h2>
        <p className="mt-2 text-xl sm:text-2xl font-serif italic text-gold-dark dark:text-gold font-normal">
          Formulated for Pakistan&apos;s Connoisseurs
        </p>
        <p className="mt-3 text-xs sm:text-sm text-muted font-light leading-relaxed max-w-lg mx-auto">
          Explore artisanal fragrance families designed for South Asian climates, formulated at an uncompromising 30% to 35% oil concentration.
        </p>
      </div>

      {/* Grid of 4 Aesthetic Rounded Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
        {COLLECTIONS.map((c) => (
          <Link
            key={c.slug}
            href={`/shop?category=${c.slug}`}
            className="group relative aspect-3/4 rounded-3xl overflow-hidden bg-[#f5f2eb] dark:bg-[#141413] border border-border/80 hover:border-gold transition-all duration-500 shadow-md hover:shadow-2xl flex flex-col justify-between p-6 sm:p-7"
          >
            {/* Background Image with Zoom */}
            <Image
              src={c.imageUrl}
              alt={c.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-108"
            />

            {/* Aesthetic Gradient Scrim */}
            <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-black/15 transition-opacity duration-300 group-hover:opacity-90" />

            {/* Top Pill Badge */}
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-block px-3 py-1 rounded-full bg-white/20 dark:bg-black/40 backdrop-blur-md border border-white/20 text-white text-[10px] uppercase tracking-widest font-medium">
                {c.categoryTag}
              </span>
              <div className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white group-hover:bg-gold group-hover:text-charcoal group-hover:border-gold transition-all duration-300">
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>

            {/* Bottom Content Area */}
            <div className="relative z-10 text-white">
              <span className="text-[10px] uppercase tracking-[0.2em] text-gold font-semibold block mb-1">
                {c.count}
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-medium tracking-wide text-white group-hover:text-gold transition-colors">
                {c.name}
              </h3>
              <p className="mt-2 text-xs text-white/80 line-clamp-2 font-light leading-relaxed">
                {c.description}
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-gold font-medium group-hover:underline underline-offset-4">
                <span>Explore Family</span>
                <span>→</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
