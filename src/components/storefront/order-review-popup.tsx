"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, ShieldCheck, X, CheckCircle2, Sparkles, Send } from "lucide-react";
import { toast } from "sonner";

export interface ReviewableProduct {
  id: string;
  name: string;
  slug: string;
  size: string;
  image?: string;
}

interface OrderReviewPopupProps {
  orderNumber: string;
  customerName: string;
  products: ReviewableProduct[];
}

export function OrderReviewPopup({
  orderNumber,
  customerName,
  products,
}: OrderReviewPopupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showFloatingPrompt, setShowFloatingPrompt] = useState(false);
  const [selectedProductSlug, setSelectedProductSlug] = useState<string>(
    products[0]?.slug || ""
  );
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [authorName, setAuthorName] = useState(customerName || "");
  const [headline, setHeadline] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewedSlugs, setReviewedSlugs] = useState<string[]>([]);
  const [successInfo, setSuccessInfo] = useState<{
    productName: string;
    productSlug: string;
  } | null>(null);

  const selectedProduct =
    products.find((p) => p.slug === selectedProductSlug) || products[0];

  useEffect(() => {
    // Check if dismissed previously for this order session
    const dismissKey = `dismiss_review_prompt_${orderNumber}`;
    const isDismissed = sessionStorage.getItem(dismissKey);

    if (!isDismissed && products.length > 0) {
      // Gentle delayed toast/floating prompt after 2 seconds (not blocking by default)
      const timer = setTimeout(() => {
        setShowFloatingPrompt(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [orderNumber, products.length]);

  const handleDismissPrompt = () => {
    setShowFloatingPrompt(false);
    sessionStorage.setItem(`dismiss_review_prompt_${orderNumber}`, "true");
  };

  const handleOpenModal = (productSlug?: string) => {
    if (productSlug) {
      setSelectedProductSlug(productSlug);
    }
    setShowFloatingPrompt(false);
    setSuccessInfo(null);
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProduct?.slug) {
      toast.error("Please select a fragrance to review.");
      return;
    }

    if (!authorName.trim() || authorName.trim().length < 2) {
      toast.error("Please provide your name.");
      return;
    }

    if (!comment.trim() || comment.trim().length < 5) {
      toast.error("Please write at least 5 characters for your review.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/products/${selectedProduct.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          authorName: authorName.trim(),
          title: headline.trim() || undefined,
          comment: comment.trim(),
          orderNumber,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to submit review");
      }

      toast.success("Review published live!", {
        description: `Thank you, ${authorName.trim()}! Your review has been added.`,
      });

      setReviewedSlugs((prev) => [...prev, selectedProduct.slug]);
      setSuccessInfo({
        productName: selectedProduct.name,
        productSlug: selectedProduct.slug,
      });
      setHeadline("");
      setComment("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error submitting review";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!products || products.length === 0) {
    return null;
  }

  const ratingDescriptions: Record<number, string> = {
    5: "Exceptional Sillage & Longevity",
    4: "Very Good Quality & Aroma",
    3: "Average / Decent",
    2: "Below Expectations",
    1: "Disappointing",
  };

  return (
    <>
      {/* 1. ELEGANT INLINE REVIEW PROMPT CARD (Non-obtrusive inside confirmation flow) */}
      <div className="bg-gradient-to-br from-neutral-900 to-[#161616] text-white rounded-2xl p-5 sm:p-6 shadow-md border border-gold/25 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-gold text-xs font-semibold uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-gold" />
              <span>Patron First Impression</span>
            </div>
            <h3 className="font-cinzel text-lg sm:text-xl font-medium tracking-wide text-white">
              Rate Your Fragrance Selection
            </h3>
            <p className="text-xs text-white/70 max-w-lg leading-relaxed">
              As an esteemed patron of Ameer Perfumes, your verified feedback helps guide fellow connoisseurs and preserves our artisanal formulations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gold hover:bg-gold-light text-charcoal font-semibold text-xs tracking-wider uppercase transition shadow-sm cursor-pointer shrink-0"
          >
            <Star className="w-3.5 h-3.5 fill-charcoal text-charcoal" />
            <span>Write a Review</span>
          </button>
        </div>

        {/* Small thumbnail pills of ordered fragrances */}
        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] text-white/50 uppercase tracking-wider">
            Eligible to review:
          </span>
          {products.map((p) => {
            const hasReviewed = reviewedSlugs.includes(p.slug);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleOpenModal(p.slug)}
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs transition border cursor-pointer ${
                  hasReviewed
                    ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                    : "bg-white/5 hover:bg-white/10 border-white/15 text-white/90"
                }`}
              >
                {p.image && (
                  <div className="relative w-4 h-4 rounded-full overflow-hidden shrink-0">
                    <Image src={p.image} alt={p.name} fill className="object-cover" sizes="16px" />
                  </div>
                )}
                <span className="font-medium truncate max-w-[150px]">{p.name}</span>
                {hasReviewed ? (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                ) : (
                  <span className="text-[10px] text-gold">&bull; Review</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. DISCREET FLOATING SLIDE-IN PROMPT (Only after 2s delay, dismissible, never forced) */}
      {showFloatingPrompt && !isOpen && (
        <aside
          role="complementary"
          aria-label="Fragrance review invitation"
          className="fixed bottom-5 right-5 z-40 max-w-sm w-[calc(100vw-2.5rem)] bg-neutral-900/95 dark:bg-neutral-900/95 text-white border border-gold/30 rounded-2xl p-4 shadow-2xl backdrop-blur-md animate-in slide-in-from-bottom-5 duration-300 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-gold text-xs font-semibold">
              <Star className="w-4 h-4 fill-gold text-gold" />
              <span>Rate Your Fragrance</span>
            </div>
            <button
              type="button"
              onClick={handleDismissPrompt}
              className="text-white/60 hover:text-white p-1 rounded-md transition cursor-pointer"
              aria-label="Dismiss review invitation"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-xs text-white/80 leading-relaxed">
            Would you like to share a quick review for{" "}
            <strong className="text-white font-medium">{products[0]?.name}</strong>? It will appear live with your Verified Buyer badge.
          </p>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="flex-1 py-2 px-3 rounded-xl bg-gold hover:bg-gold-light text-charcoal text-xs font-bold tracking-wide uppercase transition text-center cursor-pointer"
            >
              Review Now
            </button>
            <button
              type="button"
              onClick={handleDismissPrompt}
              className="py-2 px-3 rounded-xl border border-white/20 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium transition cursor-pointer"
            >
              Maybe Later
            </button>
          </div>
        </aside>
      )}

      {/* 3. CLEAN LUXURY REVIEW MODAL POPUP */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="relative w-full max-w-lg bg-surface dark:bg-neutral-900 text-foreground border border-border rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7 space-y-5 animate-in zoom-in-95 duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-modal-title"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="absolute top-5 right-5 text-muted-foreground hover:text-foreground p-1.5 rounded-full hover:bg-surface-warm transition cursor-pointer"
              aria-label="Close review dialog"
            >
              <X className="w-4 h-4" />
            </button>

            {successInfo ? (
              /* Success Screen */
              <div className="py-6 text-center space-y-4 animate-in fade-in">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="font-cinzel text-xl font-bold text-foreground">
                    Review Published Live!
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                    Thank you, <strong className="text-foreground">{authorName}</strong>! Your review for{" "}
                    <strong className="text-gold-dark dark:text-gold">{successInfo.productName}</strong> is now live on the storefront with the Verified Buyer seal.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
                  <Link
                    href={`/products/${successInfo.productSlug}#reviews`}
                    target="_blank"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal font-semibold text-xs tracking-wider uppercase transition shadow-sm hover:opacity-90"
                  >
                    <span>View on Fragrance Page</span>
                    <span>&rarr;</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      // Check if other products remain to review
                      const remaining = products.filter((p) => !reviewedSlugs.includes(p.slug));
                      if (remaining.length > 0) {
                        setSelectedProductSlug(remaining[0].slug);
                        setSuccessInfo(null);
                      } else {
                        setIsOpen(false);
                      }
                    }}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-border hover:bg-surface-warm text-xs font-medium text-foreground transition cursor-pointer"
                  >
                    {products.length > 1 && products.some((p) => !reviewedSlugs.includes(p.slug))
                      ? "Review Another Fragrance"
                      : "Done"}
                  </button>
                </div>
              </div>
            ) : (
              /* Review Form */
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <div className="flex items-center gap-1.5 text-gold-dark dark:text-gold text-[11px] font-bold uppercase tracking-widest">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Verified Customer Review</span>
                  </div>
                  <h2 id="review-modal-title" className="font-cinzel text-xl font-semibold text-foreground mt-0.5">
                    Share Your Fragrance Impression
                  </h2>
                </div>

                {/* Fragrance Selector (If multiple products ordered) */}
                {products.length > 1 ? (
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                      Select Fragrance to Review
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {products.map((p) => {
                        const isSelected = p.slug === selectedProductSlug;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedProductSlug(p.slug)}
                            className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition cursor-pointer ${
                              isSelected
                                ? "border-gold ring-1 ring-gold/40 bg-gold/10 text-foreground"
                                : "border-border bg-surface hover:border-border/80 text-muted-foreground"
                            }`}
                          >
                            {p.image && (
                              <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-border">
                                <Image src={p.image} alt={p.name} fill className="object-cover" sizes="32px" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="text-xs font-semibold text-foreground block truncate">
                                {p.name}
                              </span>
                              <span className="text-[10px] text-muted-foreground">{p.size}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* Single product header */
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface-warm/70 dark:bg-neutral-800/50 border border-border/80">
                    {selectedProduct?.image && (
                      <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-border">
                        <Image
                          src={selectedProduct.image}
                          alt={selectedProduct.name}
                          fill
                          className="object-cover"
                          sizes="44px"
                        />
                      </div>
                    )}
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-foreground">
                        {selectedProduct?.name}
                      </h4>
                      <span className="text-[11px] text-muted-foreground">
                        Flacon Size: {selectedProduct?.size} &middot; Verified Purchase
                      </span>
                    </div>
                  </div>
                )}

                {/* Star Rating Interactive Selector */}
                <div className="p-3.5 rounded-2xl bg-surface-warm/40 dark:bg-neutral-800/30 border border-border/70 space-y-1.5 text-center">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Your Rating
                  </span>
                  <div className="flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 cursor-pointer transition-transform hover:scale-125 focus:outline-none"
                        aria-label={`Rate ${star} of 5 stars`}
                      >
                        <Star
                          className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                            (hoverRating || rating) >= star
                              ? "fill-amber-400 text-amber-400 drop-shadow-xs"
                              : "text-muted-foreground/30"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-gold-dark dark:text-gold block pt-0.5">
                    {ratingDescriptions[hoverRating || rating]}
                  </span>
                </div>

                {/* Form Fields: Name & Headline */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-foreground mb-1">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="e.g. Asad Malik"
                      className="w-full h-10 px-3 text-xs bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-foreground mb-1">
                      Review Headline (Optional)
                    </label>
                    <input
                      type="text"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="e.g. Intoxicating oud notes!"
                      className="w-full h-10 px-3 text-xs bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-gold"
                    />
                  </div>
                </div>

                {/* Detailed Comment */}
                <div>
                  <label className="block text-[11px] font-semibold text-foreground mb-1">
                    Your Impression / Review *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Describe how the fragrance opens, its longevity, the dry-down aroma, and your overall ordering experience..."
                    className="w-full p-3 text-xs bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-gold resize-none"
                  />
                </div>

                {/* Verified Buyer Reassurance Badge */}
                <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified Buyer Seal (Order #{orderNumber})</span>
                  </span>
                  <span>Instant live publication</span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border/80">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 rounded-full border border-border text-xs font-medium text-foreground hover:bg-surface-warm transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-semibold text-xs tracking-wider uppercase transition shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? "Publishing..." : "Submit Review"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}