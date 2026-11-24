"use client";

import { useState } from "react";
import { Star, ShieldCheck, PenLine, Send, MessageSquare } from "lucide-react";
import { toast } from "sonner";

export interface ReviewItem {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  user: {
    name: string | null;
  };
}

interface ProductReviewsProps {
  productId: string;
  productSlug: string;
  productName: string;
  initialReviews: ReviewItem[];
}

export function ProductReviews({
  productSlug,
  productName,
  initialReviews,
}: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [authorName, setAuthorName] = useState("");
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : "5.0";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!authorName.trim() || authorName.trim().length < 2) {
      toast.error("Please enter your name.");
      return;
    }

    if (!comment.trim() || comment.trim().length < 5) {
      toast.error("Please write at least 5 characters for your review.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/products/${productSlug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          authorName: authorName.trim(),
          title: title.trim() || undefined,
          comment: comment.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to submit review");
      }

      toast.success("Thank you! Your review has been added.");

      const newReview: ReviewItem = {
        id: data.data.review.id || `rev-${Date.now()}`,
        rating,
        title: title.trim() || null,
        comment: comment.trim(),
        isVerifiedPurchase: true,
        createdAt: new Date().toISOString(),
        user: { name: authorName.trim() },
      };

      setReviews((prev) => [newReview, ...prev]);
      setAuthorName("");
      setTitle("");
      setComment("");
      setShowForm(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error submitting review";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="mt-14 sm:mt-16 pt-10 sm:pt-12 border-t border-border">
      {/* 1. Header with Stats & Write Review Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gold-dark dark:text-gold block mb-1">
            Patron Impressions
          </span>
          <h2 className="text-xl sm:text-2xl font-serif font-normal tracking-tight text-foreground">
            Customer Reviews ({reviews.length})
          </h2>

          {reviews.length > 0 ? (
            <div className="flex items-center gap-2.5 mt-2">
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3.5 h-3.5 ${
                      star <= Math.round(Number(averageRating))
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground/30"
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-semibold text-foreground">
                {averageRating} out of 5
              </span>
              <span className="text-[11px] text-muted">
                &middot; Based on {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              </span>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground mt-1.5">
              No reviews yet &middot; Be the first to share your experience with this formulation.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-border bg-surface hover:border-gold/60 text-foreground transition text-xs font-medium cursor-pointer shadow-2xs"
        >
          <PenLine className="w-3.5 h-3.5" />
          <span>{showForm ? "Cancel Review" : "Write a Review"}</span>
        </button>
      </div>

      {/* 2. Collapsible Review Submission Form */}
      {showForm && (
        <div className="mb-10 p-5 sm:p-6 rounded-2xl bg-surface-warm/70 dark:bg-surface border border-border space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between pb-3 border-b border-border/80">
            <h3 className="text-sm font-semibold text-foreground">
              Share Your Fragrance Experience
            </h3>
            <span className="text-xs text-muted">Reviewing {productName}</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Star Rating Selector */}
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Overall Rating *
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    onMouseEnter={() => setHoverRating(s)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 cursor-pointer transition-transform hover:scale-110"
                    aria-label={`Rate ${s} star${s > 1 ? "s" : ""}`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        (hoverRating || rating) >= s
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted/40"
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-medium text-muted">
                  {rating === 5
                    ? "Exceptional"
                    : rating === 4
                    ? "Very Good"
                    : rating === 3
                    ? "Average"
                    : rating === 2
                    ? "Below Expectation"
                    : "Poor"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Your Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Asad Malik"
                  className="w-full h-10 px-3 text-xs bg-background border border-border rounded-xl text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-1 focus:ring-gold transition"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Review Headline (Optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Majestic longevity & alluring sillage"
                  className="w-full h-10 px-3 text-xs bg-background border border-border rounded-xl text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-1 focus:ring-gold transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Detailed Review *
              </label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe the opening, dry-down, longevity on fabric/skin, and sillage..."
                className="w-full p-3 text-xs bg-background border border-border rounded-xl text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-1 focus:ring-gold transition"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal text-xs font-semibold transition-all duration-300 cursor-pointer shadow-xs disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>{submitting ? "Publishing..." : "Submit Review"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. Review Cards List / Empty State */}
      {reviews.length === 0 ? (
        <div className="p-6 sm:p-8 text-center rounded-2xl bg-surface-warm/50 dark:bg-surface border border-border space-y-2">
          <div className="w-9 h-9 rounded-full bg-surface-warm flex items-center justify-center text-muted mx-auto border border-border">
            <MessageSquare className="w-4 h-4 stroke-[1.5]" />
          </div>
          <h4 className="text-xs sm:text-sm font-semibold text-foreground">
            No reviews yet for {productName}
          </h4>
          <p className="text-xs text-muted max-w-sm mx-auto leading-relaxed">
            Be the first patron to share your experience with this formulation. Share your thoughts on its dry-down and lasting presence.
          </p>
          <div className="pt-1.5">
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface border border-border hover:border-gold/60 text-xs font-medium text-foreground transition cursor-pointer shadow-2xs"
            >
              <PenLine className="w-3 h-3" />
              <span>Leave the First Review</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => {
            const reviewerName = rev.user?.name || "Verified Patron";
            const initials = reviewerName
              .split(" ")
              .filter(Boolean)
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase() || "AP";

            return (
              <div
                key={rev.id}
                className="p-5 rounded-2xl bg-surface border border-border space-y-3 shadow-2xs hover:border-gold/30 transition-all duration-300"
              >
                {/* Reviewer Header & Stars */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-gold/15 border border-gold/30 text-gold-dark dark:text-gold flex items-center justify-center text-xs font-bold tracking-wider shrink-0">
                      {initials}
                    </div>
                    <div>
                      <span className="font-semibold text-xs text-foreground block">
                        {reviewerName}
                      </span>
                      {rev.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Verified Buyer</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-0.5 text-amber-400 justify-end">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${
                            i < rev.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/20"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      {new Date(rev.createdAt).toLocaleDateString("en-PK", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                {/* Title & Comment */}
                {rev.title && (
                  <h4 className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                    {rev.title}
                  </h4>
                )}

                <p className="text-xs text-muted-foreground font-light leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
