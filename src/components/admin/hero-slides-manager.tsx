"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FALLBACK_HERO_IMAGE,
  PRESET_HERO_SLIDES,
  getHeroSlidePricing,
  getSafeSlideImageUrl,
  normalizeHeroSlides,
  normalizeSlideLink,
  type HeroSlideData,
} from "@/lib/hero-slides";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  Sliders,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  ShieldCheck,
  Loader2,
  Sparkles,
  ExternalLink,
  Edit2,
  Image as ImageIcon,
  Upload,
  Link2,
  RefreshCw,
} from "lucide-react";

export interface HeroProductOption {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  actualPrice: number;
  discountPrice: number;
  imageUrl: string;
}

interface HeroSlidesManagerProps {
  initialSlides: HeroSlideData[];
  products?: HeroProductOption[];
}

function splitProductTitle(name: string): { line1: string; line2: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { line1: (parts[0] || "").toUpperCase(), line2: "" };
  }
  const mid = Math.ceil(parts.length / 2);
  return {
    line1: parts.slice(0, mid).join(" ").toUpperCase(),
    line2: parts.slice(mid).join(" ").toUpperCase(),
  };
}

export function HeroSlidesManager({
  initialSlides,
  products = [],
}: HeroSlidesManagerProps) {
  const router = useRouter();
  const [slides, setSlides] = useState<HeroSlideData[]>(() =>
    normalizeHeroSlides(initialSlides)
  );
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [syncCardTitle, setSyncCardTitle] = useState<boolean>(() => {
    const first = initialSlides[0];
    if (!first) return true;
    return (
      (first.cardTitleLine1 || first.titleLine1) === first.titleLine1 &&
      (first.cardTitleLine2 ?? first.titleLine2) === first.titleLine2
    );
  });

  const safeIndex = activeSlideIndex < slides.length ? activeSlideIndex : 0;
  const activeSlide = slides[safeIndex] || slides[0];
  const activePricing = activeSlide
    ? getHeroSlidePricing(activeSlide)
    : { actualPrice: 0, finalPrice: 0, discountPercentage: 0, hasDiscount: false };

  const getPreviewSrc = (url: string | undefined | null, width = 1200) => {
    const safeUrl = getSafeSlideImageUrl(url);
    return failedUrls[safeUrl]
      ? FALLBACK_HERO_IMAGE
      : optimizeCloudinaryUrl(safeUrl, width);
  };

  const selectSlide = (idx: number) => {
    setActiveSlideIndex(idx);
    const target = slides[idx];
    if (target) {
      setSyncCardTitle(
        (target.cardTitleLine1 || "") === (target.titleLine1 || "") &&
          (target.cardTitleLine2 || "") === (target.titleLine2 || "")
      );
    }
  };

  const updateActiveSlide = (updater: (slide: HeroSlideData) => HeroSlideData) => {
    setSlides((prev) =>
      prev.map((s, idx) => (idx === safeIndex ? updater(s) : s))
    );
  };

  const handleTitleChange = (line: "titleLine1" | "titleLine2", value: string) => {
    updateActiveSlide((slide) => {
      const updated = { ...slide, [line]: value };
      if (syncCardTitle) {
        if (line === "titleLine1") updated.cardTitleLine1 = value;
        if (line === "titleLine2") updated.cardTitleLine2 = value;
      }
      return updated;
    });
  };

  const handleSyncCardToMain = () => {
    updateActiveSlide((slide) => ({
      ...slide,
      cardTitleLine1: slide.titleLine1,
      cardTitleLine2: slide.titleLine2,
    }));
    setSyncCardTitle(true);
    toast.success("Card title synced with main perfume title");
  };

  const handleActualPriceChange = (raw: string) => {
    const nextPrice = raw === "" ? 0 : Math.max(0, Math.round(Number(raw) || 0));
    updateActiveSlide((slide) => {
      const next = { ...slide, price: nextPrice };
      const pricing = getHeroSlidePricing(next);
      return {
        ...next,
        discountPercentage: pricing.discountPercentage,
      };
    });
  };

  const handleDiscountPriceChange = (raw: string) => {
    const nextSale = raw === "" ? 0 : Math.max(0, Math.round(Number(raw) || 0));
    updateActiveSlide((slide) => {
      const next = { ...slide, discountPrice: nextSale };
      const pricing = getHeroSlidePricing(next);
      return {
        ...next,
        discountPercentage: pricing.discountPercentage,
      };
    });
  };

  const handleDiscountPctChange = (raw: string) => {
    const nextPct =
      raw === "" ? 0 : Math.max(0, Math.min(99, Math.round(Number(raw) || 0)));
    updateActiveSlide((slide) => {
      const actual = Math.max(0, Number(slide.price) || 0);
      const computedSale =
        nextPct > 0 && actual > 0 ? Math.round(actual * (1 - nextPct / 100)) : 0;
      return {
        ...slide,
        discountPercentage: nextPct,
        discountPrice: computedSale,
      };
    });
  };

  const handleImportProduct = (productId: string) => {
    if (!productId) return;
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const { line1, line2 } = splitProductTitle(product.name);
    updateActiveSlide((slide) => {
      const next: HeroSlideData = {
        ...slide,
        titleLine1: line1,
        titleLine2: line2,
        cardTitleLine1: line1,
        cardTitleLine2: line2,
        description: product.shortDescription || slide.description,
        price: product.actualPrice > 0 ? product.actualPrice : slide.price,
        discountPrice: product.discountPrice,
        link: `/products/${product.slug}`,
        image: product.imageUrl || slide.image,
      };
      const pricing = getHeroSlidePricing(next);
      return {
        ...next,
        discountPercentage: pricing.discountPercentage,
      };
    });
    setSyncCardTitle(true);
    toast.success(`Imported "${product.name}" into Slide #${safeIndex + 1}`);
  };

  const handleUploadImage = async (file: File) => {
    try {
      setIsUploading(true);
      toast.loading("Authorizing upload...", { id: "hero-upload-status" });

      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "ameer-perfumes/brand" }),
      });

      const signData = await signRes.json();
      if (!signRes.ok) {
        throw new Error(signData.error?.message || "Failed to sign upload request");
      }

      const { signature, timestamp, apiKey, folder, cloudName } = signData.data;

      toast.loading("Uploading banner photo to Cloudinary...", {
        id: "hero-upload-status",
      });

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", apiKey);
      formData.append("timestamp", timestamp.toString());
      formData.append("signature", signature);
      formData.append("folder", folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(
          uploadData.error?.message || "Cloudinary image upload failed"
        );
      }

      updateActiveSlide((slide) => ({ ...slide, image: uploadData.secure_url }));
      toast.success("Banner image uploaded to Cloudinary!", {
        id: "hero-upload-status",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast.error(msg, { id: "hero-upload-status" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    setSlides((prev) => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
    setActiveSlideIndex(index - 1);
  };

  const handleMoveDown = (index: number) => {
    if (index === slides.length - 1) return;
    setSlides((prev) => {
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
    setActiveSlideIndex(index + 1);
  };

  const handleDeleteSlide = (index: number) => {
    if (slides.length <= 1) {
      toast.error("You must have at least one hero slide on your storefront.");
      return;
    }
    const filtered = slides.filter((_, idx) => idx !== index);
    setSlides(filtered);
    setActiveSlideIndex(Math.max(0, index - 1));
    toast.success("Slide removed");
  };

  const handleAddNewSlide = () => {
    const nextId = Math.max(...slides.map((s) => s.id), 0) + 1;
    const preset = PRESET_HERO_SLIDES[slides.length % PRESET_HERO_SLIDES.length];
    const newSlide: HeroSlideData = {
      id: nextId,
      ...preset,
    };
    setSlides([...slides, newSlide]);
    setActiveSlideIndex(slides.length);
    setSyncCardTitle(true);
    toast.success("New slide added! You can now customize its details.");
  };

  const handleSaveAll = async () => {
    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      if (!slide.titleLine1?.trim() && !slide.titleLine2?.trim()) {
        toast.error(`Slide #${i + 1}: Perfume title cannot be empty.`);
        selectSlide(i);
        return;
      }
      if (!Number.isFinite(slide.price) || slide.price <= 0) {
        toast.error(`Slide #${i + 1}: Actual price must be greater than 0.`);
        selectSlide(i);
        return;
      }
      if (
        slide.discountPrice &&
        slide.discountPrice > 0 &&
        slide.discountPrice >= slide.price
      ) {
        toast.error(
          `Slide #${i + 1}: Discount price (Rs. ${slide.discountPrice.toLocaleString()}) must be lower than actual price (Rs. ${slide.price.toLocaleString()}).`
        );
        selectSlide(i);
        return;
      }
    }

    const sanitizedSlides = normalizeHeroSlides(slides);
    setSlides(sanitizedSlides);
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "hero_slides",
          value: JSON.stringify(sanitizedSlides),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || "Failed to save hero slides");
      }

      toast.success("Homepage Hero Banners updated successfully", {
        description: `${sanitizedSlides.length} slides published live to the storefront.`,
      });
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to save slides";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const activeBasePreviewSrc = activeSlide
    ? getSafeSlideImageUrl(activeSlide.image)
    : FALLBACK_HERO_IMAGE;
  const activePreviewSrc = activeSlide
    ? getPreviewSrc(activeSlide.image, 1200)
    : FALLBACK_HERO_IMAGE;
  const activeCardDiffers =
    activeSlide &&
    ((activeSlide.cardTitleLine1 || "") !== (activeSlide.titleLine1 || "") ||
      (activeSlide.cardTitleLine2 || "") !== (activeSlide.titleLine2 || ""));

  return (
    <div className="space-y-6">
      {/* TOP LIVE PREVIEW BANNER */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-gold" />
            <span>
              Interactive Banner Preview (Slide {safeIndex + 1} of {slides.length})
            </span>
          </span>
          <span className="text-[11px] text-muted-foreground font-mono truncate">
            {normalizeSlideLink(activeSlide?.link)}
          </span>
        </div>

        {/* Live Banner Mockup */}
        {activeSlide && (
          <div className="relative aspect-[16/8] sm:aspect-[21/9] w-full rounded-2xl overflow-hidden bg-black text-white border border-white/10 shadow-lg flex items-center p-6 sm:p-10">
            {/* Background Image with Dark Vignette */}
            <Image
              src={activePreviewSrc}
              alt={`${activeSlide.titleLine1} ${activeSlide.titleLine2}`.trim() || "Hero Preview"}
              fill
              onError={() =>
                setFailedUrls((prev) =>
                  prev[activeBasePreviewSrc] ? prev : { ...prev, [activeBasePreviewSrc]: true }
                )
              }
              className="object-cover opacity-60 scale-102"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent pointer-events-none" />

            {/* Top Right Concentration Badge Preview */}
            <div className="hidden sm:block absolute top-5 right-6 z-10 text-[10px] uppercase tracking-[0.2em] text-gold-light/80">
              {activeSlide.badgeText?.trim() || "35% Pure Extrait Oil"}
            </div>

            {/* Slide Content */}
            <div className="relative z-10 max-w-lg space-y-2 sm:space-y-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold/20 text-gold border border-gold/40 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em]">
                <Sparkles className="w-2.5 h-2.5" />
                <span>Haute Parfumerie &bull; Curator&apos;s Edition</span>
              </span>

              <h2 className="font-cinzel text-2xl sm:text-4xl font-semibold tracking-wider text-white leading-tight">
                {activeSlide.titleLine1}
                {activeSlide.titleLine2?.trim() && (
                  <>
                    <br />
                    <span className="text-gold italic font-serif">
                      {activeSlide.titleLine2}
                    </span>
                  </>
                )}
              </h2>

              <p className="text-[11px] sm:text-xs text-white/80 line-clamp-2 leading-relaxed font-light">
                {activeSlide.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {activePricing.actualPrice > 0 && (
                  <div className="flex items-baseline gap-2 bg-black/50 border border-white/15 px-3 py-1.5 rounded-xl">
                    <span className="text-sm sm:text-base font-bold text-white">
                      Rs. {activePricing.finalPrice.toLocaleString()}
                    </span>
                    {activePricing.hasDiscount && (
                      <span className="text-xs text-zinc-400 line-through">
                        Rs. {activePricing.actualPrice.toLocaleString()}
                      </span>
                    )}
                    {activePricing.hasDiscount && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-gold/20 text-gold font-bold uppercase">
                        Save {activePricing.discountPercentage}%
                      </span>
                    )}
                  </div>
                )}

                <span className="text-xs text-gold underline underline-offset-4 ml-auto font-medium flex items-center gap-1">
                  <span>Buy Now</span>
                  <ExternalLink className="w-3 h-3" />
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* TWO-COLUMN WORKBENCH: Slide List (Left) + Slide Editor (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Slide Sequence Selector (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-border bg-surface p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-gold" />
              <span>Slide Sequence ({slides.length})</span>
            </span>
            <button
              type="button"
              onClick={handleAddNewSlide}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gold/15 text-gold-dark dark:text-gold border border-gold/30 hover:bg-gold/25 text-xs font-semibold transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Slide</span>
            </button>
          </div>

          {/* Slide Cards */}
          <div className="space-y-2">
            {slides.map((s, idx) => {
              const isSelected = idx === safeIndex;
              const baseThumbSrc = getSafeSlideImageUrl(s.image);
              const thumbSrc = getPreviewSrc(s.image, 160);
              const itemPricing = getHeroSlidePricing(s);

              return (
                <div
                  key={s.id || idx}
                  className={`p-3 rounded-xl border transition-all flex items-center gap-3 ${
                    isSelected
                      ? "border-gold ring-2 ring-gold/40 bg-gold/5 dark:bg-gold/10"
                      : "border-border bg-surface-warm/40 hover:border-gold/40"
                  }`}
                >
                  {/* Thumbnail */}
                  <div
                    onClick={() => selectSlide(idx)}
                    className="relative w-14 h-14 rounded-lg overflow-hidden border border-border/60 shrink-0 cursor-pointer bg-black"
                  >
                    <Image
                      src={thumbSrc}
                      alt={s.titleLine1 || "Slide"}
                      fill
                      onError={() =>
                        setFailedUrls((prev) =>
                          prev[baseThumbSrc] ? prev : { ...prev, [baseThumbSrc]: true }
                        )
                      }
                      className="object-cover"
                      sizes="60px"
                    />
                  </div>

                  {/* Title & Info */}
                  <div
                    onClick={() => selectSlide(idx)}
                    className="flex-1 min-w-0 cursor-pointer"
                  >
                    <p className="text-xs font-bold text-foreground truncate">
                      {s.titleLine1} {s.titleLine2}
                    </p>
                    <p className="text-[10.5px] text-muted-foreground truncate flex items-center gap-1.5">
                      <span className="font-semibold text-foreground">
                        Rs. {itemPricing.finalPrice.toLocaleString()}
                      </span>
                      {itemPricing.hasDiscount && (
                        <>
                          <span className="line-through opacity-70">
                            Rs. {itemPricing.actualPrice.toLocaleString()}
                          </span>
                          <span className="text-gold font-semibold">
                            ({itemPricing.discountPercentage}% Off)
                          </span>
                        </>
                      )}
                    </p>
                    <p className="text-[10px] text-gold truncate">{s.link}</p>
                  </div>

                  {/* Move & Delete Actions */}
                  <div className="flex flex-col gap-1 shrink-0">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleMoveUp(idx)}
                        disabled={idx === 0}
                        className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveDown(idx)}
                        disabled={idx === slides.length - 1}
                        className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteSlide(idx)}
                      className="p-1 rounded text-red-500 hover:bg-red-500/10 cursor-pointer ml-auto"
                      title="Delete Slide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Master Save Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isSaving || isUploading}
              className="w-full py-3 px-4 rounded-xl bg-charcoal text-white dark:bg-gold dark:text-charcoal font-semibold text-xs uppercase tracking-widest hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Publishing Changes...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Save &amp; Publish Slides Live</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Slide Detail Editor (7 cols) */}
        {activeSlide && (
          <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <Edit2 className="w-3.5 h-3.5 text-gold" />
                <span>
                  Editing Slide #{safeIndex + 1} ({activeSlide.titleLine1}{" "}
                  {activeSlide.titleLine2})
                </span>
              </span>

              {products.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    handleImportProduct(e.target.value);
                  }}
                  aria-label="Quick fill from catalog product"
                  className="px-3 py-1.5 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold max-w-[230px]"
                >
                  <option value="">Quick Fill from Product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Main Banner Perfume Title */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Perfume Title Line 1
                  </label>
                  <input
                    type="text"
                    value={activeSlide.titleLine1}
                    onChange={(e) => handleTitleChange("titleLine1", e.target.value)}
                    placeholder="OUDY"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Perfume Title Line 2 (Optional)
                  </label>
                  <input
                    type="text"
                    value={activeSlide.titleLine2}
                    onChange={(e) => handleTitleChange("titleLine2", e.target.value)}
                    placeholder="IMPERIAL"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                  />
                </div>
              </div>

              {/* Right-Side Card Title Control */}
              <div className="rounded-xl border border-border/80 bg-surface-warm/40 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncCardTitle}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setSyncCardTitle(checked);
                        if (checked) {
                          updateActiveSlide((slide) => ({
                            ...slide,
                            cardTitleLine1: slide.titleLine1,
                            cardTitleLine2: slide.titleLine2,
                          }));
                        }
                      }}
                      className="rounded border-border accent-gold"
                    />
                    <span>Same perfume title on preview card (right-side thumbnail)</span>
                  </label>

                  {activeCardDiffers && (
                    <button
                      type="button"
                      onClick={handleSyncCardToMain}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Sync Card Title to Main Title</span>
                    </button>
                  )}
                </div>

                {!syncCardTitle && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-muted-foreground">
                        Card Title Line 1
                      </label>
                      <input
                        type="text"
                        value={activeSlide.cardTitleLine1}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            cardTitleLine1: e.target.value,
                          }))
                        }
                        placeholder="OUDY"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-muted-foreground">
                        Card Title Line 2
                      </label>
                      <input
                        type="text"
                        value={activeSlide.cardTitleLine2}
                        onChange={(e) =>
                          updateActiveSlide((s) => ({
                            ...s,
                            cardTitleLine2: e.target.value,
                          }))
                        }
                        placeholder="IMPERIAL"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Fragrance Story / Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Fragrance Story / Sub-headline
              </label>
              <textarea
                rows={3}
                value={activeSlide.description}
                onChange={(e) =>
                  updateActiveSlide((s) => ({ ...s, description: e.target.value }))
                }
                placeholder="Aged twenty years in dark cedar vaults..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold resize-none leading-relaxed"
              />
            </div>

            {/* Actual Price, Discount Price & Discount Percentage */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Actual Price (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={activeSlide.price === 0 ? "" : activeSlide.price}
                    onChange={(e) => handleActualPriceChange(e.target.value)}
                    placeholder="6500"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Discount Price (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={
                      !activeSlide.discountPrice || activeSlide.discountPrice === 0
                        ? ""
                        : activeSlide.discountPrice
                    }
                    onChange={(e) => handleDiscountPriceChange(e.target.value)}
                    placeholder="Optional (e.g. 5499)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={
                      activePricing.discountPercentage === 0
                        ? ""
                        : activePricing.discountPercentage
                    }
                    onChange={(e) => handleDiscountPctChange(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                  />
                </div>
              </div>

              {activeSlide.discountPrice &&
              activeSlide.discountPrice > 0 &&
              activeSlide.discountPrice >= activeSlide.price ? (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  Discount price must be less than Actual price (Rs.{" "}
                  {activeSlide.price.toLocaleString()}) to show a discount.
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Storefront shows:{" "}
                  <strong className="text-foreground">
                    Rs. {activePricing.finalPrice.toLocaleString()}
                  </strong>
                  {activePricing.hasDiscount && (
                    <>
                      {" "}
                      <span className="line-through">
                        Rs. {activePricing.actualPrice.toLocaleString()}
                      </span>{" "}
                      <span className="text-gold font-semibold">
                        (Save {activePricing.discountPercentage}%)
                      </span>
                    </>
                  )}
                </p>
              )}
            </div>

            {/* Top Badge & Target Link */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Target Product Link
                </label>
                <input
                  type="text"
                  list="hero-product-links"
                  value={activeSlide.link}
                  onChange={(e) =>
                    updateActiveSlide((s) => ({ ...s, link: e.target.value }))
                  }
                  placeholder="/products/oudy-imperial"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
                {products.length > 0 && (
                  <datalist id="hero-product-links">
                    {products.map((p) => (
                      <option key={p.id} value={`/products/${p.slug}`}>
                        {p.name}
                      </option>
                    ))}
                  </datalist>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Top-Right Concentration Badge
                </label>
                <input
                  type="text"
                  value={activeSlide.badgeText ?? ""}
                  onChange={(e) =>
                    updateActiveSlide((s) => ({ ...s, badgeText: e.target.value }))
                  }
                  placeholder="35% Pure Extrait Oil"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>
            </div>

            {/* Background Image Upload + URL */}
            <div className="space-y-3 pt-1">
              <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-gold" />
                <span>Banner Background Image</span>
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor="hero-slide-file-upload"
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                    isUploading
                      ? "bg-muted text-muted-foreground cursor-not-allowed"
                      : "bg-charcoal text-white dark:bg-white dark:text-charcoal hover:opacity-90"
                  }`}
                >
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-gold" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>
                    {isUploading
                      ? "Uploading to Cloudinary..."
                      : "Upload Banner Photo from Device"}
                  </span>
                </label>
                <input
                  id="hero-slide-file-upload"
                  type="file"
                  accept="image/*"
                  disabled={isUploading}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleUploadImage(e.target.files[0]);
                    }
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                <span className="text-[11px] text-muted-foreground">
                  Recommended landscape (1920x1080) JPG, PNG, or WebP.
                </span>
              </div>

              <div className="relative">
                <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input
                  type="url"
                  value={activeSlide.image}
                  onChange={(e) =>
                    updateActiveSlide((s) => ({ ...s, image: e.target.value }))
                  }
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
