import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

interface CollectionItem {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  count?: number;
}

const COLLECTIONS: CollectionItem[] = [
  {
    name: "Oriental & Oud",
    slug: "oriental-oud",
    description: "Opulent agarwood aged in dark cellars, infused with Taif roses.",
    imageUrl: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Woody & Amber",
    slug: "woody-amber",
    description: "Golden Madagascar amber, Virginia cedarwood, and resinous tonka.",
    imageUrl: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Floral & Rose",
    slug: "floral-rose",
    description: "Damask roses, white musk, and dewy Ispahan botanicals.",
    imageUrl: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Attar & Pure Oils",
    slug: "attar-pure-oils",
    description: "Non-alcoholic concentrated perfume oils for intimate longevity.",
    imageUrl: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80",
  },
];

export function CollectionGrid() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="text-center max-w-xl mx-auto mb-14">
        <span className="text-[11px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Curated Olfactory Realms
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl font-light tracking-wide text-foreground">
          Signature Collections
        </h2>
        <p className="mt-3 text-xs sm:text-sm text-muted font-light leading-relaxed">
          Explore curated fragrance categories calibrated for different occasions, seasons, and personal signatures.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {COLLECTIONS.map((c) => (
          <Link
            key={c.slug}
            href={`/shop?category=${c.slug}`}
            className="group relative aspect-3/4 bg-surface-warm overflow-hidden border border-border flex flex-col justify-end p-6 hover:border-gold transition-all duration-300"
          >
            {/* Background Image */}
            <Image
              src={c.imageUrl}
              alt={c.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 opacity-85"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-transparent transition-opacity group-hover:opacity-95" />

            {/* Content */}
            <div className="relative z-10 text-white">
              <div className="flex items-center justify-between mb-1.5">
                <h3 className="font-serif text-xl font-light tracking-wide group-hover:text-gold transition-colors">
                  {c.name}
                </h3>
                <ArrowUpRight className="h-4 w-4 text-gold opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
              <p className="text-[11px] text-muted-light line-clamp-2 font-light leading-relaxed">
                {c.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
