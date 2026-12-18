import { Star } from "lucide-react";
import type { TestimonialItem, TestimonialsSettings } from "@/lib/testimonials";

interface TestimonialsProps {
  data: TestimonialsSettings;
}

function TestimonialCard({ review }: { review: TestimonialItem }) {
  return (
    <div className="w-full sm:w-[280px] shrink-0 p-4 sm:p-4.5 rounded-xl sm:rounded-2xl bg-surface/90 dark:bg-surface/60 backdrop-blur-xs border border-border/70 dark:border-white/10 hover:border-gold/60 dark:hover:border-gold/50 transition-all duration-300 shadow-xs flex flex-col justify-between">
      {/* Star Rating */}
      <div className="flex items-center gap-1 mb-2">
        {[...Array(Math.max(1, Math.min(5, review.rating)))].map((_, i) => (
          <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
        ))}
      </div>

      {/* Review Snippet */}
      <p className="text-xs text-foreground/85 font-light leading-relaxed italic line-clamp-3 mb-3">
        &ldquo;{review.quote}&rdquo;
      </p>

      {/* Customer Name */}
      <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-2">
        <span className="font-cinzel text-xs font-semibold text-foreground tracking-wide truncate">
          {review.author}
        </span>
        {review.badge && (
          <span className="text-[10px] text-muted uppercase tracking-wider font-medium shrink-0">
            {review.badge}
          </span>
        )}
      </div>
    </div>
  );
}

export function Testimonials({ data }: TestimonialsProps) {
  const activeReviews = data.items.filter(
    (item) => item.isActive && item.author.trim() && item.quote.trim()
  );

  // Completely hidden when disabled or no active comments remain
  if (!data.enabled || activeReviews.length === 0) {
    return null;
  }

  const useMarquee = activeReviews.length >= 4;
  const marqueeItems = useMarquee ? [...activeReviews, ...activeReviews] : activeReviews;

  return (
    <section className="py-14 sm:py-18 overflow-hidden border-t border-border/60">
      {/* 1. Clean Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 px-4">
        <h2 className="font-cinzel text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-foreground">
          {data.title || "Words of Distinction"}
        </h2>
        {data.subtitle && (
          <p className="mt-1.5 text-sm sm:text-base font-serif italic text-gold-dark dark:text-gold font-normal">
            {data.subtitle}
          </p>
        )}
      </div>

      {/* 2. Static centered grid for 1-3 comments; seamless marquee for 4+ */}
      {useMarquee ? (
        <div className="relative w-full overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-28 bg-gradient-to-r from-background to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-28 bg-gradient-to-l from-background to-transparent z-10" />

          <div className="flex gap-4 sm:gap-5 animate-marquee py-2 select-none">
            {marqueeItems.map((review, idx) => (
              <div key={`${review.id}-${idx}`} className="w-[260px] sm:w-[280px] shrink-0">
                <TestimonialCard review={review} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-5xl mx-auto px-4 flex flex-wrap justify-center gap-4 sm:gap-5">
          {activeReviews.map((review) => (
            <TestimonialCard key={review.id} review={review} />
          ))}
        </div>
      )}
    </section>
  );
}
