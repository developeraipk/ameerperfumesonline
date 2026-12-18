"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  Sparkles,
  Tag,
  Loader2,
  ArrowRight,
  Zap,
  Moon,
  RotateCcw,
  Layers,
  Save,
  Clock,
  Image as ImageIcon,
  Smartphone,
  Monitor,
  Eye,
  X,
  ExternalLink,
} from "lucide-react";

interface PromoManagerProps {
  initialEnabled: boolean;
  initialBadge: string;
  initialTitle: string;
  initialDiscountTag: string;
  initialMessage: string;
  initialCoupon: string;
  initialBtnText: string;
  initialLink: string;
  initialFootnote: string;
  initialDelay: number;
  initialImage?: string;
}

const CAMPAIGN_PRESETS = [
  {
    id: "custom",
    name: "Private Privilege",
    badge: "SPECIAL PROMOTION",
    title: "Exclusive Private Privilege",
    discountTag: "Limited Formulation Access",
    message:
      "Discover rare artisanal master batches crafted in limited quantities. Enjoy complimentary express delivery across Pakistan.",
    coupon: "AMEERVIP",
    btnText: "Discover Now",
    link: "/shop",
    footnote: "Pure 35% Extrait formulation • Hand-sealed in Pakistan",
    delay: 2,
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85",
    icon: Sparkles,
  },
  {
    id: "eleven_eleven",
    name: "11.11 Mega Sale",
    badge: "11.11 EXCLUSIVE EVENT",
    title: "11.11 Fragrance Event",
    discountTag: "Flat 20% Off Storewide",
    message:
      "Celebrate 11.11 with exclusive privileges across our signature Extrait de Parfum creations. Hand-blended with pure oils and nationwide express delivery.",
    coupon: "1111SALE",
    btnText: "Shop 11.11 Deals",
    link: "/shop",
    footnote: "Complimentary nationwide express delivery on orders over Rs. 2,500",
    delay: 2,
    image: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1200&q=85",
    icon: Zap,
  },
  {
    id: "eid",
    name: "Eid Festive Offer",
    badge: "EID MUBARAK PRIVILEGE",
    title: "Blessed Eid Collection",
    discountTag: "15% Off + Free Attar Roll-On",
    message:
      "Steep your festive celebrations in rare Taif rose & aged Cambodian agarwood. Enjoy 15% off all artisanal flacons with guaranteed delivery.",
    coupon: "EID15",
    btnText: "Explore Eid Collection",
    link: "/shop?category=oriental-oud",
    footnote: "Guaranteed doorstep dispatch within 24 hours across Pakistan",
    delay: 2,
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85",
    icon: Moon,
  },
  {
    id: "welcome",
    name: "Welcome Privilege",
    badge: "WELCOME PRIVILEGE",
    title: "Welcome to Ameer Perfumes",
    discountTag: "10% Off Your Inaugural Flacon",
    message:
      "Experience the distinction of pure 35% Extrait de Parfum formulations hand-sealed in Pakistan. Complimentary express delivery on all orders above Rs. 2,500.",
    coupon: "ROYAL10",
    btnText: "Shop Now",
    link: "/shop",
    footnote: "Complimentary nationwide express delivery on orders over Rs. 2,500",
    delay: 3,
    image: "https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&w=1200&q=85",
    icon: Layers,
  },
];

export function PromoManager({
  initialEnabled,
  initialBadge,
  initialTitle,
  initialDiscountTag,
  initialMessage,
  initialCoupon,
  initialBtnText,
  initialLink,
  initialFootnote,
  initialDelay,
  initialImage,
}: PromoManagerProps) {
  const router = useRouter();

  const [enabled, setEnabled] = useState(initialEnabled);
  const [badge, setBadge] = useState(initialBadge);
  const [title, setTitle] = useState(initialTitle);
  const [discountTag, setDiscountTag] = useState(initialDiscountTag);
  const [message, setMessage] = useState(initialMessage);
  const [coupon, setCoupon] = useState(initialCoupon);
  const [btnText, setBtnText] = useState(initialBtnText);
  const [link, setLink] = useState(initialLink);
  const [footnote, setFootnote] = useState(initialFootnote);
  const [delay, setDelay] = useState(initialDelay);
  const [image, setImage] = useState(initialImage || "");

  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [isSaving, setIsSaving] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const handleApplyPreset = (preset: (typeof CAMPAIGN_PRESETS)[0]) => {
    setBadge(preset.badge);
    setTitle(preset.title);
    setDiscountTag(preset.discountTag);
    setMessage(preset.message);
    setCoupon(preset.coupon);
    setBtnText(preset.btnText);
    setLink(preset.link);
    setFootnote(preset.footnote);
    setDelay(preset.delay);
    setImage(preset.image || "");
    setEnabled(true);
    toast.success(`Applied template: ${preset.name}`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const updates = [
        { key: "promo_popup_enabled", value: String(enabled) },
        { key: "promo_popup_badge", value: badge },
        { key: "promo_popup_title", value: title },
        { key: "promo_popup_discount_tag", value: discountTag },
        { key: "promo_popup_message", value: message },
        { key: "promo_popup_coupon", value: coupon },
        { key: "promo_popup_btn_text", value: btnText },
        { key: "promo_popup_link", value: link },
        { key: "promo_popup_footnote", value: footnote },
        { key: "promo_popup_delay", value: String(delay) },
        { key: "promo_popup_image", value: image.trim() },
      ];

      for (const item of updates) {
        const res = await fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error?.message || `Failed to save ${item.key}`);
        }
      }

      toast.success(
        enabled
          ? "Campaign saved! Promo modal is now live on storefront."
          : "Campaign saved. Promo modal is currently disabled."
      );

      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save settings";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetSession = () => {
    try {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("ameer_promo_popup_seen_v5");
        sessionStorage.removeItem("ameer_promo_popup_seen_v4");
        sessionStorage.removeItem("ameer_promo_popup_seen_v3");
        sessionStorage.removeItem("ameer_promo_popup_seen_v2");
        sessionStorage.removeItem("ameer_promo_popup_seen_v1");
        toast.info(
          "Session reset! Visit the storefront in a new tab to see the modal immediately."
        );
      }
    } catch {
      // ignore
    }
  };

  const handlePreviewCopy = () => {
    if (!coupon) return;
    setCopiedPreview(true);
    toast.success(`Copied code: ${coupon}`);
    setTimeout(() => setCopiedPreview(false), 2000);
  };

  const hasImage = Boolean(image && image.trim());

  return (
    <div className="space-y-6">
      {/* ── Top Bar: Status Switch & Quick Actions ───────────────────────── */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled(!enabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              enabled ? "bg-amber-500" : "bg-neutral-300 dark:bg-neutral-700"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                enabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Storefront Promo Modal
              </span>
              {enabled ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live on Store
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-100 dark:bg-neutral-800 text-neutral-500 border border-neutral-200 dark:border-neutral-700">
                  Disabled
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Automatically triggers for first-time visitors after {delay} seconds.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title="Clears your browser session storage so you can test the popup immediately on the storefront"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Seen State</span>
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Store</span>
          </a>
        </div>
      </div>

      {/* ── Campaign Presets Carousel ──────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {CAMPAIGN_PRESETS.map((p) => {
          const Icon = p.icon;
          const isCurrent = title === p.title;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleApplyPreset(p)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                isCurrent
                  ? "bg-amber-500/10 border-amber-500/40 dark:bg-amber-500/15"
                  : "bg-white dark:bg-neutral-900 border-neutral-200/80 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 shadow-2xs"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>{p.name}</span>
                </span>
                {isCurrent && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                )}
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {p.discountTag}
              </p>
            </button>
          );
        })}
      </div>

      {/* ── Main Studio Grid: Clean Config Form + Live Interactive Canvas ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <form onSubmit={handleSave} className="space-y-4">
            {/* 1. Visual & Media */}
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Luxury Flacon / Campaign Image</span>
                </span>
                {image && (
                  <button
                    type="button"
                    onClick={() => setImage("")}
                    className="text-[11px] text-red-500 hover:text-red-600 font-medium cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="Paste high-res flacon image URL..."
                className="w-full px-3.5 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
              />

              {/* Fast Presets Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setImage(
                      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85"
                    )
                  }
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition cursor-pointer font-medium"
                >
                  Oud Flacon
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setImage(
                      "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1200&q=85"
                    )
                  }
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition cursor-pointer font-medium"
                >
                  Golden Flacon
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setImage(
                      "https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&w=1200&q=85"
                    )
                  }
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 transition cursor-pointer font-medium"
                >
                  Master Box
                </button>
                <button
                  type="button"
                  onClick={() => setImage("")}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 text-neutral-500 transition cursor-pointer"
                >
                  No Image
                </button>
              </div>
            </div>

            {/* 2. Headline & Copy Messaging */}
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 shadow-xs space-y-3.5">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Campaign Copy</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                    Badge Pill
                  </label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="SPECIAL PROMOTION"
                    className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                    Headline
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Exclusive Private Privilege"
                    className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                  Offer Highlight / Subtitle
                </label>
                <input
                  type="text"
                  value={discountTag}
                  onChange={(e) => setDiscountTag(e.target.value)}
                  placeholder="Limited Formulation Access"
                  className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                  Message Description
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Discover rare artisanal master batches..."
                  className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white resize-none"
                />
              </div>
            </div>

            {/* 3. Action & Conversion */}
            <div className="bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 rounded-2xl p-5 shadow-xs space-y-3.5">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Conversion & Delivery Details</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                    Coupon Code
                  </label>
                  <input
                    type="text"
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                    placeholder="AMEERVIP"
                    className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl font-mono uppercase text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={btnText}
                    onChange={(e) => setBtnText(e.target.value)}
                    placeholder="Discover Now"
                    className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                    Link URL
                  </label>
                  <input
                    type="text"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="/shop"
                    className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 uppercase tracking-wider">
                  Footnote Reassurance
                </label>
                <input
                  type="text"
                  value={footnote}
                  onChange={(e) => setFootnote(e.target.value)}
                  placeholder="Pure 35% Extrait formulation • Hand-sealed in Pakistan"
                  className="w-full px-3 py-2 text-xs bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 rounded-xl text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                />
              </div>

              {/* Delay Selector */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                  Trigger Delay:
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 5, 8].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setDelay(sec)}
                      className={`px-2.5 py-1 text-xs rounded-lg font-mono transition cursor-pointer ${
                        delay === sec
                          ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-bold"
                          : "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Save Button */}
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-3 px-5 rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 text-white font-semibold text-xs tracking-wider uppercase shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Campaign Settings</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Preview Canvas (6 cols) */}
        <div className="lg:col-span-6 space-y-3 sticky top-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Interactive Live Preview</span>
            </span>

            {/* Device Switcher */}
            <div className="flex items-center bg-neutral-100 dark:bg-neutral-800 p-0.5 rounded-lg border border-neutral-200 dark:border-neutral-700">
              <button
                type="button"
                onClick={() => setPreviewDevice("desktop")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                  previewDevice === "desktop"
                    ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs"
                    : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                }`}
              >
                <Monitor className="w-3 h-3" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice("mobile")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                  previewDevice === "mobile"
                    ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs"
                    : "text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          {/* Canvas Wrapper */}
          <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-950 p-4 sm:p-6 flex items-center justify-center min-h-[500px] overflow-hidden relative shadow-inner">
            {/* Subtle background ambient blur */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/10 via-neutral-950 to-neutral-950 pointer-events-none" />

            {previewDevice === "desktop" ? (
              /* Desktop Preview */
              <div
                className={`relative w-full bg-[#121214] text-white rounded-2xl border border-[#C9A96E]/20 shadow-2xl overflow-hidden flex flex-col ${
                  hasImage ? "sm:flex-row max-w-lg" : "max-w-md p-6 text-center space-y-4"
                }`}
              >
                {/* Hairline accent */}
                <div className="absolute top-0 inset-x-8 h-[1px] bg-gradient-to-r from-transparent via-[#C9A96E]/70 to-transparent z-20 pointer-events-none" />

                {/* Close Button Mockup */}
                <div className="absolute top-2.5 right-2.5 z-30 w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 bg-black/40 border border-white/10">
                  <X className="w-3 h-3" />
                </div>

                {hasImage && image && (
                  <div className="relative sm:w-5/12 min-h-[170px] sm:min-h-full overflow-hidden shrink-0 bg-[#0a0a0c] flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={optimizeCloudinaryUrl(image, 640)}
                      alt="Preview"
                      className="w-full h-full object-cover min-h-[170px]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#121214] via-[#121214]/20 to-transparent sm:hidden pointer-events-none" />
                    <div className="absolute inset-0 hidden sm:block bg-gradient-to-r from-transparent via-transparent to-[#121214] pointer-events-none" />
                    <div className="absolute bottom-2.5 left-2.5 z-10">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] tracking-[0.18em] uppercase font-semibold text-[#D4AF37] bg-black/70 border border-[#D4AF37]/25">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>35% Extrait</span>
                      </span>
                    </div>
                  </div>
                )}

                <div
                  className={
                    hasImage
                      ? "relative sm:w-7/12 p-4 sm:p-5 flex flex-col justify-between text-left space-y-3"
                      : "relative space-y-3.5"
                  }
                >
                  {badge && (
                    <div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-semibold tracking-[0.2em] uppercase text-[#D4AF37] bg-[#D4AF37]/10 border border-[#D4AF37]/20">
                        {badge}
                      </span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <h3 className="font-cinzel text-base sm:text-lg font-medium text-white tracking-wide leading-tight">
                      {title || "Campaign Headline"}
                    </h3>
                    {discountTag && (
                      <p className="text-[11px] font-semibold tracking-wider uppercase text-[#C9A96E]">
                        {discountTag}
                      </p>
                    )}
                  </div>

                  <p className="text-[11px] text-zinc-300/85 font-light leading-relaxed">
                    {message || "Campaign details for visitors."}
                  </p>

                  {coupon && coupon.trim() && (
                    <div className="flex items-center justify-between p-1.5 pl-2.5 rounded-lg bg-white/[0.03] border border-white/10 w-full">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[9px] uppercase tracking-wider text-zinc-400 font-mono">
                          CODE:
                        </span>
                        <span className="font-mono text-xs font-bold text-[#D4AF37] truncate">
                          {coupon}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handlePreviewCopy}
                        className="px-2 py-0.5 rounded-md bg-[#C9A96E] text-neutral-950 font-bold text-[10px] tracking-wider uppercase cursor-pointer"
                      >
                        {copiedPreview ? "Copied" : "Copy"}
                      </button>
                    </div>
                  )}

                  <div className="pt-0.5">
                    <span className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#D4AF37] via-[#C9A96E] to-[#B38F4D] text-neutral-950 font-bold text-[11px] tracking-wider uppercase flex items-center justify-center gap-1.5 shadow-sm">
                      <span>{btnText || "Discover Now"}</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>

                  {footnote && (
                    <p className="text-[10px] text-zinc-400/80 font-light truncate">
                      {footnote}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              /* Mobile Smartphone Frame Preview */
              <div className="w-[300px] rounded-3xl border-4 border-neutral-700 bg-[#121214] p-1 shadow-2xl overflow-hidden relative">
                {/* Phone Speaker Notch */}
                <div className="w-20 h-3 bg-neutral-800 rounded-full mx-auto my-1 mb-2" />

                <div className="relative rounded-2xl bg-[#121214] text-white overflow-hidden p-3.5 space-y-3 text-left">
                  {hasImage && image && (
                    <div className="relative h-32 w-full rounded-xl overflow-hidden bg-[#0a0a0c]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={optimizeCloudinaryUrl(image, 480)} alt="Mobile preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#121214] via-transparent to-transparent" />
                    </div>
                  )}

                  {badge && (
                    <span className="inline-block px-2 py-0.5 rounded-full text-[8.5px] font-semibold tracking-wider uppercase text-[#D4AF37] bg-[#D4AF37]/10 border border-[#D4AF37]/20">
                      {badge}
                    </span>
                  )}

                  <div>
                    <h4 className="font-cinzel text-sm font-semibold text-white leading-tight">
                      {title}
                    </h4>
                    {discountTag && (
                      <p className="text-[10px] font-semibold text-[#C9A96E] uppercase tracking-wider mt-0.5">
                        {discountTag}
                      </p>
                    )}
                  </div>

                  <p className="text-[10.5px] text-zinc-300 font-light leading-relaxed line-clamp-2">
                    {message}
                  </p>

                  <span className="w-full py-2 px-3 rounded-lg bg-[#C9A96E] text-neutral-950 font-bold text-[10px] tracking-wider uppercase flex items-center justify-center gap-1">
                    <span>{btnText || "Discover Now"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>

                  {footnote && (
                    <p className="text-[9px] text-zinc-400 text-center truncate">
                      {footnote}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
