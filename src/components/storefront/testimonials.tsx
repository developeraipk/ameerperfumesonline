import { Star } from "lucide-react";

interface Testimonial {
  quote: string;
  author: string;
  city: string;
  fragrance: string;
  rating: number;
}

const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "Oud Royale is hands down the finest agarwood release I have encountered in Pakistan. The projection in Lahore's evening humidity was extraordinary — lasted well into the next morning.",
    author: "Zainab Al-Hussain",
    city: "Lahore",
    fragrance: "Oud Royale • Extrait de Parfum",
    rating: 5,
  },
  {
    quote:
      "Velvet Amber has become my everyday signature. The smoky vanilla and Madagascar tonka have an understated aristocratic warmth. Cash on Delivery was prompt in Karachi within 24 hours.",
    author: "Shahmeer Khan",
    city: "Karachi",
    fragrance: "Velvet Amber • 100ml",
    rating: 5,
  },
  {
    quote:
      "The Taif rose note in Imperial Rose reminds me of classical royal gardens. The presentation flacon and gold atomiser feels like an international niche house.",
    author: "Dr. Ayesha Siddiqui",
    city: "Islamabad",
    fragrance: "Imperial Rose • 50ml",
    rating: 5,
  },
];

export function Testimonials() {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="text-center max-w-xl mx-auto mb-14">
        <span className="text-[11px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Connoisseur Impressions
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl font-light tracking-wide text-foreground">
          Words of Distinction
        </h2>
        <p className="mt-2 text-xs text-muted font-light">
          Development sample patron accounts celebrating artisanal formulation and enduring sillage.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {TESTIMONIALS.map((t, i) => (
          <div
            key={i}
            className="p-8 bg-surface border border-border flex flex-col justify-between hover:border-gold/50 transition-colors"
          >
            <div>
              {/* Star Rating */}
              <div className="flex items-center gap-1 text-gold mb-6">
                {[...Array(t.rating)].map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-current" />
                ))}
              </div>

              <p className="text-xs sm:text-sm text-foreground font-light leading-relaxed italic">
                “{t.quote}”
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-border/60">
              <h4 className="text-xs font-medium uppercase tracking-wider text-foreground">
                {t.author}
              </h4>
              <p className="text-[11px] text-muted tracking-wide mt-0.5">
                {t.city}, Pakistan • <span className="text-gold-dark">{t.fragrance}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
