import { Star } from "lucide-react";

interface ReviewItem {
  id: number;
  author: string;
  rating: number;
  quote: string;
}

const REVIEWS: ReviewItem[] = [
  {
    id: 1,
    author: "Zainab Al-Hussain",
    rating: 5,
    quote: "Oud Royale lasts 18+ hours easily. The finest agarwood in Pakistan.",
  },
  {
    id: 2,
    author: "Shahmeer Khan",
    rating: 5,
    quote: "Velvet Amber is pure warmth and sophistication. My everyday signature.",
  },
  {
    id: 3,
    author: "Dr. Ayesha Siddiqui",
    rating: 5,
    quote: "The Taif rose note is breathtaking. International niche house quality.",
  },
  {
    id: 4,
    author: "Bilal Tariq",
    rating: 5,
    quote: "Lahore Nights has an intoxicating leather and spice trail. Endless compliments.",
  },
  {
    id: 5,
    author: "Mariam Nawaz",
    rating: 5,
    quote: "Sultan Attar pure oil is regal and intimate. Zero alcohol, lasting presence.",
  },
  {
    id: 6,
    author: "Hamza Rasheed",
    rating: 5,
    quote: "24-hr express delivery in Karachi and the luxury packaging blew me away.",
  },
  {
    id: 7,
    author: "Fatima Zahra",
    rating: 5,
    quote: "Imperial Rose is pure poetry. Subtle, regal, and lasts from dawn to dusk.",
  },
  {
    id: 8,
    author: "Usman Farooq",
    rating: 5,
    quote: "Exceeded all expectations. Exceptional projection in warm evening weather.",
  },
  {
    id: 9,
    author: "Danial Aslam",
    rating: 5,
    quote: "The heavy crystal flacon and atomiser feel like a true international niche house.",
  },
  {
    id: 10,
    author: "Sana Mir",
    rating: 5,
    quote: "Incredible sillage and compliment factor. Ordered my second bottle already.",
  },
];

export function Testimonials() {
  // Duplicate array to create an infinite, seamless loop
  const marqueeItems = [...REVIEWS, ...REVIEWS];

  return (
    <section className="py-14 sm:py-18 overflow-hidden border-t border-border/60">
      {/* 1. Clean Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 px-4">
        <h2 className="font-cinzel text-2xl sm:text-3xl md:text-4xl font-medium tracking-tight text-foreground">
          Words of Distinction
        </h2>
        <p className="mt-1.5 text-sm sm:text-base font-serif italic text-gold-dark dark:text-gold font-normal">
          Loved by Fragrance Enthusiasts Across Pakistan
        </p>
      </div>

      {/* 2. Seamless Marquee Track with Left/Right Soft Fade Masks */}
      <div className="relative w-full overflow-hidden">
        {/* Left Fade Mask */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-28 bg-gradient-to-r from-background to-transparent z-10" />

        {/* Right Fade Mask */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-28 bg-gradient-to-l from-background to-transparent z-10" />

        {/* Continuous Gliding Track */}
        <div className="flex gap-4 sm:gap-5 animate-marquee py-2 select-none">
          {marqueeItems.map((review, idx) => (
            <div
              key={`${review.id}-${idx}`}
              className="w-[260px] sm:w-[280px] shrink-0 p-4 sm:p-4.5 rounded-xl sm:rounded-2xl bg-surface/90 dark:bg-surface/60 backdrop-blur-xs border border-border/70 dark:border-white/10 hover:border-gold/60 dark:hover:border-gold/50 transition-all duration-300 shadow-xs flex flex-col justify-between"
            >
              {/* Star Rating */}
              <div className="flex items-center gap-1 mb-2">
                {[...Array(review.rating)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>

              {/* Review Snippet */}
              <p className="text-xs text-foreground/85 font-light leading-relaxed italic line-clamp-2 mb-3">
                &ldquo;{review.quote}&rdquo;
              </p>

              {/* Customer Name */}
              <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                <span className="font-cinzel text-xs font-semibold text-foreground tracking-wide truncate">
                  {review.author}
                </span>
                <span className="text-[10px] text-muted uppercase tracking-wider font-medium">
                  Verified
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
