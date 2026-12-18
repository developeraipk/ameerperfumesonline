"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  MessageSquareQuote,
  Star,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  ArrowUp,
  ArrowDown,
  Pencil,
  CheckCircle2,
  XCircle,
  Send,
  ShieldCheck,
  Save,
  X,
} from "lucide-react";
import {
  TESTIMONIALS_SETTING_KEY,
  TestimonialItem,
  TestimonialsSettings,
} from "@/lib/testimonials";

export interface AdminProductOption {
  id: string;
  name: string;
  slug: string;
}

export interface AdminProductReviewRow {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
}

interface TestimonialsManagerProps {
  initialSettings: TestimonialsSettings;
  products: AdminProductOption[];
  initialProductReviews: AdminProductReviewRow[];
}

export function TestimonialsManager({
  initialSettings,
  products,
  initialProductReviews,
}: TestimonialsManagerProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"homepage" | "products">("homepage");

  // Homepage comments state
  const [settings, setSettings] = useState<TestimonialsSettings>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Add / Edit homepage comment form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [author, setAuthor] = useState("");
  const [badge, setBadge] = useState("Verified");
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");

  // Product reviews state
  const [productReviews, setProductReviews] =
    useState<AdminProductReviewRow[]>(initialProductReviews);
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || "");
  const [prAuthor, setPrAuthor] = useState("");
  const [prTitle, setPrTitle] = useState("");
  const [prComment, setPrComment] = useState("");
  const [prRating, setPrRating] = useState(5);
  const [prVerified, setPrVerified] = useState(true);
  const [submittingPr, setSubmittingPr] = useState(false);
  const [busyReviewId, setBusyReviewId] = useState<string | null>(null);

  const persistSettings = async (
    next: TestimonialsSettings,
    successMessage: string
  ): Promise<boolean> => {
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: TESTIMONIALS_SETTING_KEY,
          value: JSON.stringify(next),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to save comments settings.");
        return false;
      }
      setSettings(next);
      toast.success(successMessage);
      router.refresh();
      return true;
    } catch {
      toast.error("Network error while saving settings.");
      return false;
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleHomepage = () => {
    const next = { ...settings, enabled: !settings.enabled };
    void persistSettings(
      next,
      next.enabled
        ? "Homepage comments are now visible on the website."
        : "Homepage comments are now turned OFF (hidden)."
    );
  };

  const handleToggleProductReviews = () => {
    const next = {
      ...settings,
      productReviewsEnabled: !settings.productReviewsEnabled,
    };
    void persistSettings(
      next,
      next.productReviewsEnabled
        ? "Product reviews & post-order popup are now ENABLED."
        : "Product reviews & post-order popup are now turned OFF."
    );
  };

  const handleSaveHeader = (e: React.FormEvent) => {
    e.preventDefault();
    void persistSettings(
      {
        ...settings,
        title: settings.title.trim() || "Words of Distinction",
        subtitle: settings.subtitle.trim(),
      },
      "Comments section heading updated."
    );
  };

  const resetCommentForm = () => {
    setEditingId(null);
    setAuthor("");
    setBadge("Verified");
    setRating(5);
    setQuote("");
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAuthor = author.trim();
    const cleanQuote = quote.trim();
    const cleanBadge = badge.trim();

    if (cleanAuthor.length < 2) {
      toast.error("Please enter the customer name.");
      return;
    }
    if (cleanQuote.length < 5) {
      toast.error("Please enter at least 5 characters for the comment.");
      return;
    }

    let nextItems: TestimonialItem[];
    if (editingId) {
      nextItems = settings.items.map((item) =>
        item.id === editingId
          ? {
              ...item,
              author: cleanAuthor,
              badge: cleanBadge,
              rating,
              quote: cleanQuote,
            }
          : item
      );
    } else {
      const newItem: TestimonialItem = {
        id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author: cleanAuthor,
        badge: cleanBadge,
        rating,
        quote: cleanQuote,
        isActive: true,
      };
      nextItems = [newItem, ...settings.items];
    }

    const ok = await persistSettings(
      { ...settings, items: nextItems },
      editingId ? "Comment updated." : "New comment added."
    );
    if (ok) {
      resetCommentForm();
    }
  };

  const handleStartEdit = (item: TestimonialItem) => {
    setEditingId(item.id);
    setAuthor(item.author);
    setBadge(item.badge);
    setRating(item.rating);
    setQuote(item.quote);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleItemActive = (id: string) => {
    const nextItems = settings.items.map((item) =>
      item.id === id ? { ...item, isActive: !item.isActive } : item
    );
    const toggled = nextItems.find((i) => i.id === id);
    void persistSettings(
      { ...settings, items: nextItems },
      toggled?.isActive ? "Comment enabled." : "Comment hidden."
    );
  };

  const handleDeleteItem = (id: string) => {
    const nextItems = settings.items.filter((item) => item.id !== id);
    if (editingId === id) {
      resetCommentForm();
    }
    void persistSettings({ ...settings, items: nextItems }, "Comment deleted.");
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= settings.items.length) return;
    const nextItems = [...settings.items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(targetIndex, 0, moved);
    void persistSettings({ ...settings, items: nextItems }, "Comment order updated.");
  };

  // Product review actions
  const handleAddProductReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.error("Please select a perfume.");
      return;
    }
    if (prAuthor.trim().length < 2) {
      toast.error("Please enter the customer name.");
      return;
    }
    if (prComment.trim().length < 5) {
      toast.error("Please write at least 5 characters for the review.");
      return;
    }

    setSubmittingPr(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProductId,
          authorName: prAuthor.trim(),
          rating: prRating,
          title: prTitle.trim() || undefined,
          comment: prComment.trim(),
          isVerifiedPurchase: prVerified,
          isApproved: true,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to add product review.");
        return;
      }

      setProductReviews((prev) => [json.data.review, ...prev]);
      setPrAuthor("");
      setPrTitle("");
      setPrComment("");
      setPrRating(5);
      setPrVerified(true);
      toast.success("Product review added.");
      router.refresh();
    } catch {
      toast.error("Network error while adding review.");
    } finally {
      setSubmittingPr(false);
    }
  };

  const handleToggleProductReviewApproved = async (row: AdminProductReviewRow) => {
    setBusyReviewId(row.id);
    try {
      const res = await fetch(`/api/admin/reviews/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isApproved: !row.isApproved }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to update review.");
        return;
      }
      setProductReviews((prev) =>
        prev.map((r) => (r.id === row.id ? json.data.review : r))
      );
      toast.success(
        json.data.review.isApproved ? "Review approved." : "Review hidden."
      );
      router.refresh();
    } catch {
      toast.error("Network error while updating review.");
    } finally {
      setBusyReviewId(null);
    }
  };

  const handleDeleteProductReview = async (id: string) => {
    setBusyReviewId(id);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error(json?.error?.message || "Failed to delete review.");
        return;
      }
      setProductReviews((prev) => prev.filter((r) => r.id !== id));
      toast.success("Product review deleted.");
      router.refresh();
    } catch {
      toast.error("Network error while deleting review.");
    } finally {
      setBusyReviewId(null);
    }
  };

  const activeHomepageCount = settings.items.filter((i) => i.isActive).length;

  return (
    <div className="space-y-6">
      {/* Master Visibility Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. Homepage Comments Toggle */}
        <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                Homepage Comments
              </h2>
              {settings.enabled ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                  <CheckCircle2 className="w-3 h-3" />
                  Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-200/70 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 border border-neutral-300/70 dark:border-white/15">
                  <XCircle className="w-3 h-3" />
                  Hidden (OFF)
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              &ldquo;Words of Distinction&rdquo; customer comments strip on the homepage ({activeHomepageCount} active of {settings.items.length}).
            </p>
          </div>
          <button
            type="button"
            disabled={savingSettings}
            onClick={handleToggleHomepage}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
              settings.enabled
                ? "bg-emerald-500"
                : "bg-neutral-300 dark:bg-neutral-700"
            }`}
            aria-label="Toggle homepage comments visibility"
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                settings.enabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* 2. Product Reviews & Order Popup Toggle */}
        <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                Product Reviews &amp; Popup
              </h2>
              {settings.productReviewsEnabled ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                  <CheckCircle2 className="w-3 h-3" />
                  Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-200/70 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 border border-neutral-300/70 dark:border-white/15">
                  <XCircle className="w-3 h-3" />
                  Hidden (OFF)
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Shows customer reviews on perfume pages, post-order review popup, and allows new submissions ({productReviews.length} total).
            </p>
          </div>
          <button
            type="button"
            disabled={savingSettings}
            onClick={handleToggleProductReviews}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
              settings.productReviewsEnabled
                ? "bg-emerald-500"
                : "bg-neutral-300 dark:bg-neutral-700"
            }`}
            aria-label="Toggle product reviews and popup visibility"
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                settings.productReviewsEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-white/[0.04]">
        <button
          type="button"
          onClick={() => setActiveTab("homepage")}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
            activeTab === "homepage"
              ? "bg-white dark:bg-[#1a1a18] text-neutral-900 dark:text-white shadow-xs"
              : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
          }`}
        >
          Homepage Comments ({settings.items.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("products")}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
            activeTab === "products"
              ? "bg-white dark:bg-[#1a1a18] text-neutral-900 dark:text-white shadow-xs"
              : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
          }`}
        >
          Product Page Reviews ({productReviews.length})
        </button>
      </div>

      {/* TAB 1: HOMEPAGE COMMENTS */}
      {activeTab === "homepage" && (
        <div className="space-y-6">
          {/* Add / Edit Comment Form */}
          <form
            onSubmit={handleSubmitComment}
            className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200/70 dark:border-white/[0.06]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gold/12 border border-gold/25 flex items-center justify-center text-gold">
                  {editingId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                    {editingId ? "Edit Comment" : "Add New Homepage Comment"}
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Add a customer testimonial quote to display when Homepage Comments are turned ON.
                  </p>
                </div>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetCommentForm}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g. Saad Ahmed"
                  maxLength={80}
                  className="w-full h-10 px-3 text-xs bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Badge Label
                </label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="Verified"
                  maxLength={40}
                  className="w-full h-10 px-3 text-xs bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Star Rating
                </label>
                <div className="h-10 px-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-0.5 cursor-pointer"
                      aria-label={`Set rating ${star} stars`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-neutral-300 dark:text-neutral-600"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-medium text-neutral-500">
                    {rating}/5
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Comment / Quote *
              </label>
              <textarea
                rows={2}
                required
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Write the customer comment here..."
                maxLength={500}
                className="w-full p-3 text-xs bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-900 dark:bg-gold text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : editingId ? (
                  <Save className="w-3.5 h-3.5" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>{editingId ? "Update Comment" : "Add Comment"}</span>
              </button>
            </div>
          </form>

          {/* Section Heading Editor */}
          <form
            onSubmit={handleSaveHeader}
            className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs space-y-3"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
              Homepage Section Heading
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={settings.title}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Words of Distinction"
                className="h-10 px-3 text-xs bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
              />
              <input
                type="text"
                value={settings.subtitle}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, subtitle: e.target.value }))
                }
                placeholder="Loved by Fragrance Enthusiasts Across Pakistan"
                className="h-10 px-3 text-xs bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-neutral-200 dark:border-white/10 text-xs font-semibold hover:border-gold/50 transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5 text-gold" />
                <span>Save Heading</span>
              </button>
            </div>
          </form>

          {/* Saved Comments List */}
          <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200/70 dark:border-white/[0.06] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquareQuote className="w-4 h-4 text-gold" />
                <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                  All Homepage Comments ({settings.items.length})
                </h3>
              </div>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {activeHomepageCount} active
              </span>
            </div>

            {settings.items.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No comments saved yet. Use the form above to add one.
              </div>
            ) : (
              <ul className="divide-y divide-neutral-200/60 dark:divide-white/[0.06]">
                {settings.items.map((item, idx) => (
                  <li
                    key={item.id}
                    className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                      item.isActive ? "" : "opacity-55 bg-neutral-50/50 dark:bg-white/[0.015]"
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                          {item.author}
                        </span>
                        {item.badge && (
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider bg-gold/12 text-gold-dark dark:text-gold border border-gold/25">
                            {item.badge}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-amber-400">
                          {[...Array(item.rating)].map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-amber-400" />
                          ))}
                        </span>
                        {!item.isActive && (
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                        &ldquo;{item.quote}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={savingSettings || idx === 0}
                        onClick={() => handleMoveItem(idx, -1)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={savingSettings || idx === settings.items.length - 1}
                        onClick={() => handleMoveItem(idx, 1)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-neutral-500 hover:text-neutral-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={savingSettings}
                        onClick={() => handleToggleItemActive(item.id)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:border-gold/50 cursor-pointer"
                        title={item.isActive ? "Hide comment" : "Show comment"}
                      >
                        {item.isActive ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={savingSettings}
                        onClick={() => handleStartEdit(item)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:border-gold/50 cursor-pointer"
                        title="Edit comment"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={savingSettings}
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-500/25 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                        title="Delete comment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCT PAGE REVIEWS */}
      {activeTab === "products" && (
        <div className="space-y-6">
          {/* Add New Product Review Form */}
          <form
            onSubmit={handleAddProductReview}
            className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] p-5 shadow-xs space-y-4"
          >
            <div className="pb-3 border-b border-neutral-200/70 dark:border-white/[0.06]">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                Add Product Review
              </h3>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                Add a review directly to any perfume page (shown when Product Reviews toggle is ON).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Perfume *
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-xs bg-neutral-50 dark:bg-[#1a1a18] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
                >
                  {products.length === 0 ? (
                    <option value="">No active perfumes</option>
                  ) : (
                    products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={prAuthor}
                  onChange={(e) => setPrAuthor(e.target.value)}
                  placeholder="e.g. Ali Raza"
                  maxLength={80}
                  className="w-full h-10 px-3 text-xs bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Rating
                </label>
                <div className="h-10 px-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/[0.04] flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setPrRating(star)}
                      className="p-0.5 cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= prRating
                            ? "fill-amber-400 text-amber-400"
                            : "text-neutral-300 dark:text-neutral-600"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs text-neutral-500">{prRating}/5</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Headline (Optional)
                </label>
                <input
                  type="text"
                  value={prTitle}
                  onChange={(e) => setPrTitle(e.target.value)}
                  placeholder="e.g. Long lasting & premium scent"
                  maxLength={100}
                  className="w-full h-10 px-3 text-xs bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prVerified}
                    onChange={(e) => setPrVerified(e.target.checked)}
                    className="rounded border-neutral-300 accent-gold"
                  />
                  <span>Mark as Verified Buyer</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Review Comment *
              </label>
              <textarea
                rows={2}
                required
                value={prComment}
                onChange={(e) => setPrComment(e.target.value)}
                placeholder="Write the product review..."
                maxLength={1000}
                className="w-full p-3 text-xs bg-neutral-50 dark:bg-white/[0.04] border border-neutral-200 dark:border-white/10 rounded-xl focus:outline-none focus:border-gold"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingPr || products.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-900 dark:bg-gold text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-50"
              >
                {submittingPr ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Publish Review</span>
              </button>
            </div>
          </form>

          {/* Product Reviews List */}
          <div className="rounded-2xl border border-neutral-200/80 dark:border-white/[0.08] bg-white dark:bg-[#141413] shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200/70 dark:border-white/[0.06]">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                Existing Product Reviews ({productReviews.length})
              </h3>
            </div>

            {productReviews.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No product reviews yet.
              </div>
            ) : (
              <ul className="divide-y divide-neutral-200/60 dark:divide-white/[0.06]">
                {productReviews.map((row) => {
                  const busy = busyReviewId === row.id;
                  return (
                    <li
                      key={row.id}
                      className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                        row.isApproved ? "" : "opacity-60 bg-neutral-50/50 dark:bg-white/[0.015]"
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100">
                            {row.authorName}
                          </span>
                          {row.isVerifiedPurchase && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                              <ShieldCheck className="w-3 h-3" />
                              Verified
                            </span>
                          )}
                          <span className="inline-flex items-center gap-0.5 text-amber-400">
                            {[...Array(row.rating)].map((_, i) => (
                              <Star key={i} className="w-3 h-3 fill-amber-400" />
                            ))}
                          </span>
                          <Link
                            href={`/products/${row.productSlug}`}
                            target="_blank"
                            className="text-[11px] font-medium text-gold-dark dark:text-gold hover:underline"
                          >
                            {row.productName}
                          </Link>
                          {!row.isApproved && (
                            <span className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-400">
                              Pending / Hidden
                            </span>
                          )}
                        </div>
                        {row.title && (
                          <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                            {row.title}
                          </p>
                        )}
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                          &ldquo;{row.comment}&rdquo;
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleProductReviewApproved(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 text-[11px] font-medium hover:border-gold/50 cursor-pointer disabled:opacity-50"
                        >
                          {row.isApproved ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              Hide
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-emerald-600" />
                              Approve
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteProductReview(row.id)}
                          className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-500/25 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer disabled:opacity-50"
                          title="Delete review"
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
