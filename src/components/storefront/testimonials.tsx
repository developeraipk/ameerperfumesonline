import { Star, Sparkles, CheckCircle } from "lucide-react";

interface Testimonial {
  quote: string;
  author: string;
  city: string;
  initials: string;
  fragrance: string;
  rating: number;
}

const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "Oud Royale is hands down the finest agarwood release I have encountered in Pakistan. The projection in Lahore's evening humidity was extraordinary — lasted well into the next morning.",
    author: "Zainab Al-Hussain",
    initials: "ZH",
    city: "Lahore",
    fragrance: "Oud Royale • Extrait de Parfum",
    rating: 5,
  },
  {
    quote:
      "Velvet Amber has become my everyday signature. The smoky vanilla and Madagascar tonka have an understated aristocratic warmth. Cash on Delivery was prompt in Karachi within 24 hours.",
    author: "Shahmeer Khan",
    initials: "SK",
    city: "Karachi",
    fragrance: "Velvet Amber • 100ml",
    rating: 5,
  },
  {
    quote:
      "The Taif rose note in Imperial Rose reminds me of classical royal gardens. The presentation flacon, heavy crystal base and gold atomiser feel like an international niche house.",
    author: "Dr. Ayesha Siddiqui",
    initials: "AS",
    city: "Islamabad",
    fragrance: "Imperial Rose • 50ml",
    rating: 5,
  },
];

export function Testimonials() {
  return (
    <section className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/10 border border-gold/25 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] uppercase tracking-[0.25em] font-medium mb-3">
          <Sparkles className="w-3 h-3 text-gold" />
          <span>Connoisseur Impressions</span>
        </div>
        <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light tracking-tight text-foreground">
          Words of Distinction
        </h2>
        <p className="mt-2 text-xl font-serif italic text-gold-dark dark:text-gold font-normal">
          Loved by Fragrance Enthusiasts Across Pakistan
        </p>
        <p className="mt-3 text-xs sm:text-sm text-muted font-light max-w-md mx-auto">
          Unsolicited testimonials celebrating artisanal oil concentration, enduring sillage, and nationwide express fulfillment.
        </p>
      </div>

      {/* Review Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        {TESTIMONIALS.map((t, i) => (
          <div
            key={i}
            className="group relative p-7 sm:p-8 rounded-2xl bg-surface border border-border/80 hover:border-gold/60 transition-all duration-500 shadow-sm hover:shadow-[0_16px_40px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_16px_40px_rgba(0,0,0,0.4)] flex flex-col justify-between"
          >
            {/* Top Row: Stars + Verified Badge */}
            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-1 text-amber-500">
                  {[...Array(t.rating)].map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-amber-500 text-amber-500" />
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <CheckCircle className="w-3 h-3" />
                  <span>Verified Order</span>
                </span>
              </div>

              {/* Quote text */}
              <p className="text-xs sm:text-sm text-foreground/90 font-light leading-relaxed italic">
                &ldquo;{t.quote}&rdquo;
              </p>
            </div>

            {/* Author Footer with Initials Avatar */}
            <div className="mt-8 pt-5 border-t border-border/60 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-gold/15 border border-gold/40 flex items-center justify-center text-gold-dark dark:text-gold font-serif font-bold text-xs shrink-0 shadow-xs">
                {t.initials}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground truncate">
                  {t.author}
                </h4>
                <p className="text-[11px] text-muted truncate">
                  {t.city}, Pakistan • <span className="text-gold-dark dark:text-gold font-medium">{t.fragrance}</span>
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
