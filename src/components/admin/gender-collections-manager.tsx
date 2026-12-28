"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  GenderCardConfig,
  GenderCollectionsData,
  DEFAULT_GENDER_COLLECTIONS,
  resolveCollectionImageUrl,
} from "@/components/storefront/collection-grid";
import {
  Upload,
  Sparkles,
  Loader2,
  ExternalLink,
  RotateCcw,
  Save,
  CheckCircle2,
  Image as ImageIcon,
  Link as LinkIcon,
  Eye,
  Tag,
  Type,
  FileText,
} from "lucide-react";

// Icons for the preview cards
function MaleIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="10" cy="14" r="5" />
      <path d="M19 5l-5.4 5.4" />
      <path d="M19 5h-5" />
      <path d="M19 5v5" />
    </svg>
  );
}

function FemaleIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="9" r="5" />
      <path d="M12 14v7" />
      <path d="M9 17.5h6" />
    </svg>
  );
}

function UnisexIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="7.5" cy="8.5" r="3.5" />
      <path d="M7.5 12v6" />
      <path d="M5 15h5" />
      <circle cx="15.5" cy="15" r="3.5" />
      <path d="M20 7.5l-2.8 2.8" />
      <path d="M20 7.5h-3.5" />
      <path d="M20 7.5v3.5" />
    </svg>
  );
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  men: MaleIcon,
  women: FemaleIcon,
  unisex: UnisexIcon,
};

interface GenderCollectionsManagerProps {
  initialData: GenderCollectionsData;
}

export function GenderCollectionsManager({ initialData }: GenderCollectionsManagerProps) {
  const router = useRouter();

  const [sectionTitle, setSectionTitle] = useState(
    initialData.sectionTitle || DEFAULT_GENDER_COLLECTIONS.sectionTitle || "Men, Women & Unisex"
  );
  const [sectionSubtitle, setSectionSubtitle] = useState(
    initialData.sectionSubtitle ||
      DEFAULT_GENDER_COLLECTIONS.sectionSubtitle ||
      "Distinctive Formulations Crafted for Every Character"
  );

  // Initialize all 3 cards with fallback to default branded images (upgrades legacy Unsplash placeholders)
  const [cards, setCards] = useState<GenderCardConfig[]>(() => {
    return DEFAULT_GENDER_COLLECTIONS.cards.map((defaultCard) => {
      const match = initialData.cards?.find((c) => c.id === defaultCard.id);
      if (!match) return defaultCard;
      return {
        ...defaultCard,
        ...match,
        imageUrl: resolveCollectionImageUrl(defaultCard.id, match.imageUrl),
      };
    });
  });

  const [activeTab, setActiveTab] = useState<"men" | "women" | "unisex">("men");
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  const activeCard = cards.find((c) => c.id === activeTab) || cards[0];

  const updateActiveCard = (field: keyof GenderCardConfig, value: string) => {
    setCards((prev) =>
      prev.map((card) => (card.id === activeTab ? { ...card, [field]: value } : card))
    );
  };

  const handleResetActiveImage = () => {
    const defaultCard = DEFAULT_GENDER_COLLECTIONS.cards.find((c) => c.id === activeTab);
    if (defaultCard) {
      updateActiveCard("imageUrl", defaultCard.imageUrl);
      toast.info(`Restored default image for ${activeCard.title}`);
    }
  };

  const handleResetAllToDefaults = () => {
    if (window.confirm("Are you sure you want to reset all 3 collection cards and titles to default?")) {
      setSectionTitle(DEFAULT_GENDER_COLLECTIONS.sectionTitle || "Men, Women & Unisex");
      setSectionSubtitle(
        DEFAULT_GENDER_COLLECTIONS.sectionSubtitle ||
          "Distinctive Formulations Crafted for Every Character"
      );
      setCards(DEFAULT_GENDER_COLLECTIONS.cards);
      toast.success("Reset all collection settings to default presets");
    }
  };

  // Upload image to Cloudinary via signed authorization
  const handleUploadImage = async (file: File) => {
    try {
      setUploadingFor(activeTab);
      toast.loading("Authorizing upload...", { id: "upload-status" });

      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "ameer-perfumes/categories" }),
      });

      const signData = await signRes.json();
      if (!signRes.ok) {
        throw new Error(signData.error?.message || "Failed to sign upload request");
      }

      const { signature, timestamp, apiKey, folder, cloudName } = signData.data;

      toast.loading(`Uploading image for ${activeCard.title}...`, { id: "upload-status" });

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
        throw new Error(uploadData.error?.message || "Cloudinary image upload failed");
      }

      updateActiveCard("imageUrl", uploadData.secure_url);
      toast.success(`New image uploaded successfully for ${activeCard.title}!`, {
        id: "upload-status",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast.error(msg, { id: "upload-status" });
    } finally {
      setUploadingFor(null);
    }
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const payload: GenderCollectionsData = {
        sectionTitle: sectionTitle.trim(),
        sectionSubtitle: sectionSubtitle.trim(),
        cards,
      };

      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "gender_collections",
          value: JSON.stringify(payload),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || "Failed to save collection settings");
      }

      toast.success("Gender Collections updated successfully!", {
        description: "Homepage collection cards have been updated live.",
      });
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to save settings";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. TOP ACTION & STATUS BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-[#141412] border border-neutral-200 dark:border-white/10 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gold/15 text-gold-dark dark:text-gold border border-gold/30">
              <Sparkles className="w-3.5 h-3.5 text-gold" />
              Live Homepage Section
            </span>
            <span className="text-xs text-neutral-500">3 Collections Active</span>
          </div>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
            Customize perfume images, titles, notes, and destination links displayed on the homepage.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetAllToDefaults}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-neutral-500" />
            <span>View Storefront</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </Link>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl bg-gold hover:bg-gold-light text-neutral-950 shadow-sm transition-all duration-200 disabled:opacity-50 active:scale-95"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isSaving ? "Publishing..." : "Save All Changes"}</span>
          </button>
        </div>
      </div>

      {/* 2. LIVE STOREFRONT PREVIEW (Exact Homage to Homepage) */}
      <div className="rounded-2xl bg-neutral-50/80 dark:bg-[#111110] border border-neutral-200 dark:border-white/10 p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-gold" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
              Live Preview (Click any card to edit)
            </h3>
          </div>
          <span className="text-[11px] text-neutral-400 italic">
            Changes update here instantly in real-time
          </span>
        </div>

        {/* Section Header Preview */}
        <div className="text-center max-w-xl mx-auto py-2">
          <h2 className="font-cinzel text-2xl sm:text-3xl font-medium tracking-tight text-neutral-900 dark:text-white">
            {sectionTitle || "Men, Women & Unisex"}
          </h2>
          <p className="mt-1 text-xs sm:text-sm font-serif italic text-gold-dark dark:text-gold font-normal">
            {sectionSubtitle || "Distinctive Formulations Crafted for Every Character"}
          </p>
        </div>

        {/* 3 Cards Preview Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 pt-2">
          {cards.map((card) => {
            const IconComp = ICON_MAP[card.id] || UnisexIcon;
            const isSelected = activeTab === card.id;

            return (
              <div
                key={card.id}
                onClick={() => setActiveTab(card.id as "men" | "women" | "unisex")}
                className={`group relative aspect-[3/4] sm:aspect-[4/5] rounded-2xl overflow-hidden border-2 cursor-pointer transition-all duration-300 flex flex-col justify-between p-5 text-white ${
                  isSelected
                    ? "border-gold shadow-lg shadow-gold/15 ring-2 ring-gold/30 scale-[1.01]"
                    : "border-neutral-300 dark:border-neutral-800 hover:border-neutral-400 opacity-90 hover:opacity-100"
                }`}
              >
                {/* Background Image */}
                <Image
                  src={optimizeCloudinaryUrl(card.imageUrl, 640)}
                  alt={card.title}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />

                {/* Scrim Gradient */}
                <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/15 pointer-events-none" />

                {/* Top Badge */}
                <div className="relative z-10 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white text-[10px] uppercase tracking-wider font-medium font-serif italic">
                    <IconComp className="w-3 h-3 text-gold" />
                    <span>{card.badge}</span>
                  </span>

                  {isSelected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold text-neutral-950 text-[10px] font-bold shadow-xs">
                      <CheckCircle2 className="w-3 h-3" />
                      Editing
                    </span>
                  )}
                </div>

                {/* Bottom Content */}
                <div className="relative z-10 flex flex-col">
                  <h4 className="font-cinzel text-xl sm:text-2xl font-semibold tracking-wide text-white leading-tight">
                    {card.title}
                  </h4>
                  <p className="mt-1 text-[11px] text-white/75 line-clamp-2">{card.subnote}</p>
                  <div className="mt-3 w-full py-2 px-3 rounded-full bg-white/20 backdrop-blur-md border border-white/20 text-[11px] uppercase tracking-wider font-semibold text-center text-white">
                    {card.buttonLabel}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. CARD EDITING & CONFIGURATION CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Category Selector Tabs */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 px-1">
            Select Collection To Customize
          </h3>

          <div className="space-y-2">
            {cards.map((c) => {
              const IconComp = ICON_MAP[c.id] || UnisexIcon;
              const isSelected = activeTab === c.id;

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveTab(c.id as "men" | "women" | "unisex")}
                  className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all duration-200 ${
                    isSelected
                      ? "bg-gold/10 border-gold dark:bg-gold/15 text-neutral-900 dark:text-white shadow-xs"
                      : "bg-white dark:bg-[#141412] border-neutral-200 dark:border-white/10 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? "bg-gold text-neutral-950 border-gold"
                          : "bg-neutral-100 dark:bg-white/5 border-neutral-200 dark:border-white/10 text-neutral-600 dark:text-neutral-400"
                      }`}
                    >
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold leading-tight">{c.title}</p>
                      <p className="text-[11px] text-neutral-500">{c.badge}</p>
                    </div>
                  </div>

                  <div className="relative w-8 h-10 rounded-md overflow-hidden border border-neutral-200 dark:border-white/10 shrink-0">
                    <Image
                      src={optimizeCloudinaryUrl(c.imageUrl, 120)}
                      alt={c.title}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Section Titles Control */}
          <div className="pt-4 border-t border-neutral-200 dark:border-white/10 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 px-1">
              Section Header Text
            </h4>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Main Headline
              </label>
              <input
                type="text"
                value={sectionTitle}
                onChange={(e) => setSectionTitle(e.target.value)}
                placeholder="Men, Women & Unisex"
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#141412] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                Sub-Headline
              </label>
              <input
                type="text"
                value={sectionSubtitle}
                onChange={(e) => setSectionSubtitle(e.target.value)}
                placeholder="Distinctive Formulations Crafted for Every Character"
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#141412] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>
          </div>
        </div>

        {/* Right 2 Columns: Selected Card Form */}
        <div className="lg:col-span-2 space-y-6 bg-white dark:bg-[#141412] p-6 rounded-2xl border border-neutral-200 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between border-b border-neutral-200 dark:border-white/10 pb-4">
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <span>Configure {activeCard.title}</span>
                <span className="text-xs font-normal text-gold-dark dark:text-gold px-2 py-0.5 rounded-full bg-gold/10 border border-gold/25">
                  {activeCard.badge}
                </span>
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Upload custom bottle photographs and refine title and scent descriptors.
              </p>
            </div>

            <button
              type="button"
              onClick={handleResetActiveImage}
              className="text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-white/10 hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Image</span>
            </button>
          </div>

          {/* Image Upload & Management Box */}
          <div className="space-y-4 bg-neutral-50 dark:bg-white/5 p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-white/10">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-gold" />
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                Collection Flacon Image
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
              {/* Thumbnail Display */}
              <div className="relative aspect-[3/4] w-28 sm:w-full rounded-xl overflow-hidden border border-neutral-300 dark:border-neutral-700 shadow-xs mx-auto sm:mx-0">
                <Image
                  src={optimizeCloudinaryUrl(activeCard.imageUrl, 480)}
                  alt={activeCard.title}
                  fill
                  unoptimized
                  className="object-cover"
                />
                {uploadingFor === activeTab && (
                  <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center p-2 text-white">
                    <Loader2 className="w-5 h-5 animate-spin text-gold mb-1" />
                    <span className="text-[10px] text-center font-medium">Uploading...</span>
                  </div>
                )}
              </div>

              {/* Upload & URL Controls */}
              <div className="sm:col-span-3 space-y-3">
                {/* 1. Direct File Upload Button */}
                <div>
                  <label
                    htmlFor={`file-upload-${activeTab}`}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all duration-200 ${
                      uploadingFor === activeTab
                        ? "bg-neutral-200 text-neutral-400 cursor-not-allowed"
                        : "bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 shadow-xs"
                    }`}
                  >
                    {uploadingFor === activeTab ? (
                      <Loader2 className="w-4 h-4 animate-spin text-gold" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>
                      {uploadingFor === activeTab
                        ? "Uploading to Cloudinary..."
                        : "Upload New Picture from Device"}
                    </span>
                  </label>
                  <input
                    id={`file-upload-${activeTab}`}
                    type="file"
                    accept="image/*"
                    disabled={uploadingFor === activeTab}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleUploadImage(e.target.files[0]);
                      }
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                  <p className="text-[11px] text-neutral-500 mt-1.5">
                    Recommended: 1000 x 1333px portrait (3:4 ratio) JPG, PNG, or WebP. Automatically hosted and optimized.
                  </p>
                </div>

                {/* 2. Direct URL Input */}
                <div className="pt-2 border-t border-neutral-200 dark:border-white/10">
                  <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                    Or Paste Direct Image URL
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                      <input
                        type="url"
                        value={activeCard.imageUrl}
                        onChange={(e) => updateActiveCard("imageUrl", e.target.value)}
                        placeholder="https://..."
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-white dark:bg-[#141412] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Text & Content Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Badge Text */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-gold" />
                <span>French Heritage Badge</span>
              </label>
              <input
                type="text"
                value={activeCard.badge}
                onChange={(e) => updateActiveCard("badge", e.target.value)}
                placeholder="Pour Homme"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white dark:bg-[#111110] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold"
              />
              <p className="text-[11px] text-neutral-400 mt-1">
                Small top badge (e.g. Pour Homme, Pour Femme, L&apos;Unisexe)
              </p>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-gold" />
                <span>Collection Title</span>
              </label>
              <input
                type="text"
                value={activeCard.title}
                onChange={(e) => updateActiveCard("title", e.target.value)}
                placeholder="Men's Perfumes"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white dark:bg-[#111110] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold font-medium"
              />
              <p className="text-[11px] text-neutral-400 mt-1">
                Prominently displayed in serif Cinzel typeface
              </p>
            </div>

            {/* Subnote / Scent Descriptors */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-gold" />
                <span>Fragrance Notes &amp; Ingredients Line</span>
              </label>
              <input
                type="text"
                value={activeCard.subnote}
                onChange={(e) => updateActiveCard("subnote", e.target.value)}
                placeholder="Aged Agarwood · Leather · Spiced Amber"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white dark:bg-[#111110] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold"
              />
              <p className="text-[11px] text-neutral-400 mt-1">
                Shown below the title (e.g. Aged Agarwood · Leather · Spiced Amber)
              </p>
            </div>

            {/* Button Label */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Button Label
              </label>
              <input
                type="text"
                value={activeCard.buttonLabel}
                onChange={(e) => updateActiveCard("buttonLabel", e.target.value)}
                placeholder="Shop Men's Perfumes"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white dark:bg-[#111110] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>

            {/* Destination Link */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                Storefront URL / Link
              </label>
              <input
                type="text"
                value={activeCard.href}
                onChange={(e) => updateActiveCard("href", e.target.value)}
                placeholder="/shop?gender=MEN"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white dark:bg-[#111110] border border-neutral-200 dark:border-white/10 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-gold"
              />
            </div>
          </div>

          {/* Bottom Save Bar */}
          <div className="pt-4 border-t border-neutral-200 dark:border-white/10 flex justify-end">
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-xl bg-gold hover:bg-gold-light text-neutral-950 shadow-sm transition-all duration-200 disabled:opacity-50 active:scale-95"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{isSaving ? "Publishing to Storefront..." : "Save All Changes"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
