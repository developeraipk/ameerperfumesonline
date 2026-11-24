"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { HeroSlideData } from "@/components/storefront/hero-slider";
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
} from "lucide-react";

interface HeroSlidesManagerProps {
  initialSlides: HeroSlideData[];
}

const PRESET_SLIDES: Omit<HeroSlideData, "id">[] = [
  {
    titleLine1: "LAHORE",
    titleLine2: "NIGHTS",
    description: "A charismatic, spicy nocturnal blend of saffron, Tuscan leather, and dark Indonesian patchouli inspired by the historic Walled City.",
    cardTitleLine1: "LAHORE",
    cardTitleLine2: "NIGHTS",
    price: 5500,
    discountPercentage: 15,
    image: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/lahore-nights",
  },
  {
    titleLine1: "OUD",
    titleLine2: "ROYALE",
    description: "Aged twenty years in dark cedar vaults. Raw Cambodian agarwood resin infused with wild Taif roses, birch smoke, and aged ambergris.",
    cardTitleLine1: "OUD",
    cardTitleLine2: "ROYALE",
    price: 6500,
    discountPercentage: 10,
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1920&q=90",
    link: "/products/oud-royale",
  },
  {
    titleLine1: "SULTAN",
    titleLine2: "ATTAR",
    description: "Traditional pure concentrated perfume oil hand-poured into heavy faceted crystal flacons. Zero alcohol formulation delivering an intimate, aristocratic presence.",
    cardTitleLine1: "SULTAN",
    cardTitleLine2: "ATTAR",
    price: 7200,
    discountPercentage: 10,
    image: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1920&q=90",
    link: "/products/sultan-attar",
  },
  {
    titleLine1: "VELVET",
    titleLine2: "AMBER",
    description: "A magnetic nocturnal masterpiece of balsamic golden Madagascar amber resin, smoked Bourbon vanilla pods, and roasted tonka bean for enduring sillage.",
    cardTitleLine1: "VELVET",
    cardTitleLine2: "AMBER",
    price: 5200,
    discountPercentage: 10,
    image: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1920&q=90",
    link: "/products/velvet-amber",
  },
];

export function HeroSlidesManager({ initialSlides }: HeroSlidesManagerProps) {
  const router = useRouter();
  const [slides, setSlides] = useState<HeroSlideData[]>(initialSlides);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const activeSlide = slides[activeSlideIndex] || slides[0];

  const handleUpdateActiveField = <K extends keyof HeroSlideData>(
    field: K,
    value: HeroSlideData[K]
  ) => {
    setSlides((prev) =>
      prev.map((s, idx) => (idx === activeSlideIndex ? { ...s, [field]: value } : s))
    );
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
    const preset = PRESET_SLIDES[slides.length % PRESET_SLIDES.length];
    const newSlide: HeroSlideData = {
      id: nextId,
      ...preset,
    };
    setSlides([...slides, newSlide]);
    setActiveSlideIndex(slides.length);
    toast.success("New slide added! You can now customize its details.");
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "hero_slides",
          value: JSON.stringify(slides),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || "Failed to save hero slides");
      }

      toast.success("Homepage Hero Banners updated successfully", {
        description: `${slides.length} slides published live to the storefront.`,
      });
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to save slides";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* TOP LIVE PREVIEW BANNER */}
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-gold" />
            <span>Interactive Banner Preview (Slide {activeSlideIndex + 1} of {slides.length})</span>
          </span>
          <span className="text-[11px] text-muted-foreground font-mono">
            {activeSlide?.link || "/shop"}
          </span>
        </div>

        {/* Live Banner Mockup */}
        {activeSlide && (
          <div className="relative aspect-[16/8] sm:aspect-[21/9] w-full rounded-2xl overflow-hidden bg-black text-white border border-white/10 shadow-lg flex items-center p-6 sm:p-10">
            {/* Background Image with Dark Vignette */}
            <Image
              src={activeSlide.image}
              alt={activeSlide.titleLine1}
              fill
              className="object-cover opacity-60 scale-102"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent pointer-events-none" />

            {/* Slide Content */}
            <div className="relative z-10 max-w-lg space-y-2 sm:space-y-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold/20 text-gold border border-gold/40 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em]">
                <Sparkles className="w-2.5 h-2.5" />
                <span>Featured Master Formulation</span>
              </span>

              <h2 className="font-cinzel text-2xl sm:text-4xl font-semibold tracking-wider text-white leading-tight">
                {activeSlide.titleLine1} <br />
                <span className="text-gold italic font-serif">{activeSlide.titleLine2}</span>
              </h2>

              <p className="text-[11px] sm:text-xs text-white/80 line-clamp-2 leading-relaxed font-light">
                {activeSlide.description}
              </p>

              <div className="flex items-center gap-3 pt-1">
                <span className="text-sm sm:text-base font-bold text-white">
                  Rs. {activeSlide.price.toLocaleString()}
                </span>
                {activeSlide.discountPercentage > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/80 text-white font-semibold">
                    Save {activeSlide.discountPercentage}%
                  </span>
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
              const isSelected = idx === activeSlideIndex;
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
                    onClick={() => setActiveSlideIndex(idx)}
                    className="relative w-14 h-14 rounded-lg overflow-hidden border border-border/60 shrink-0 cursor-pointer"
                  >
                    <Image
                      src={s.image}
                      alt={s.titleLine1}
                      fill
                      className="object-cover"
                      sizes="60px"
                    />
                  </div>

                  {/* Title & Info */}
                  <div
                    onClick={() => setActiveSlideIndex(idx)}
                    className="flex-1 min-w-0 cursor-pointer"
                  >
                    <p className="text-xs font-bold text-foreground truncate">
                      {s.titleLine1} {s.titleLine2}
                    </p>
                    <p className="text-[10.5px] text-muted-foreground truncate">
                      Rs. {s.price.toLocaleString()} &middot; {s.discountPercentage}% Off
                    </p>
                    <p className="text-[10px] text-gold truncate">
                      {s.link}
                    </p>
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
              disabled={isSaving}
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
                  <span>Save & Publish Slides Live</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Slide Detail Editor (7 cols) */}
        {activeSlide && (
          <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <Edit2 className="w-3.5 h-3.5 text-gold" />
                <span>Editing Slide #{activeSlideIndex + 1} ({activeSlide.titleLine1} {activeSlide.titleLine2})</span>
              </span>
            </div>

            {/* Title Lines */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Title Line 1 (Uppercase)
                </label>
                <input
                  type="text"
                  value={activeSlide.titleLine1}
                  onChange={(e) => handleUpdateActiveField("titleLine1", e.target.value)}
                  placeholder="OUD"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Title Line 2 (Accent)
                </label>
                <input
                  type="text"
                  value={activeSlide.titleLine2}
                  onChange={(e) => handleUpdateActiveField("titleLine2", e.target.value)}
                  placeholder="ROYALE"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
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
                onChange={(e) => handleUpdateActiveField("description", e.target.value)}
                placeholder="Aged twenty years in dark cedar vaults..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold resize-none leading-relaxed"
              />
            </div>

            {/* Price & Discount */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Display Price (PKR)
                </label>
                <input
                  type="number"
                  value={activeSlide.price}
                  onChange={(e) => handleUpdateActiveField("price", Number(e.target.value))}
                  placeholder="6500"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Discount Percentage (%)
                </label>
                <input
                  type="number"
                  value={activeSlide.discountPercentage}
                  onChange={(e) =>
                    handleUpdateActiveField("discountPercentage", Number(e.target.value))
                  }
                  placeholder="10"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>
            </div>

            {/* Target Link & Background Image URL */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Target Product Link
                </label>
                <input
                  type="text"
                  value={activeSlide.link}
                  onChange={(e) => handleUpdateActiveField("link", e.target.value)}
                  placeholder="/products/oud-royale"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-gold" />
                  <span>Background Image URL</span>
                </label>
                <input
                  type="url"
                  value={activeSlide.image}
                  onChange={(e) => handleUpdateActiveField("image", e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
