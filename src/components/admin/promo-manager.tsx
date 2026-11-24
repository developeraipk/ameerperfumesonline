"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Sparkles,
  Eye,
  CheckCircle2,
  XCircle,
  Tag,
  Loader2,
  Check,
  Copy,
  ArrowRight,
  Zap,
  Moon,
  RotateCcw,
  Layers,
  Save,
  Info,
  Clock,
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
}

const CAMPAIGN_PRESETS = [
  {
    id: "eleven_eleven",
    name: "11.11 Mega Sale",
    icon: Zap,
    badge: "11.11 EXCLUSIVE EVENT",
    title: "11.11 Fragrance Event",
    discountTag: "Flat 20% Off Storewide",
    message:
      "Celebrate 11.11 with exclusive privileges across our signature Extrait de Parfum creations. Hand-blended with pure oils and complimentary nationwide delivery.",
    coupon: "1111SALE",
    btnText: "Shop 11.11 Deals",
    link: "/shop",
    footnote: "Complimentary nationwide express delivery on orders over Rs. 2,500",
    delay: 2,
  },
  {
    id: "eid",
    name: "Eid Festive Offer",
    icon: Moon,
    badge: "EID MUBARAK PRIVILEGE",
    title: "Blessed Eid Collection",
    discountTag: "15% Off + Free Attar Roll-On",
    message:
      "Steep your festive celebrations in rare Taif rose & aged Cambodian agarwood. Enjoy 15% off all artisanal flacons with guaranteed nationwide delivery.",
    coupon: "EID15",
    btnText: "Explore Eid Collection",
    link: "/shop?category=oriental-oud",
    footnote: "Guaranteed doorstep dispatch within 24 hours across Pakistan",
    delay: 2,
  },
  {
    id: "welcome",
    name: "Welcome Privilege",
    icon: Sparkles,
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
  },
  {
    id: "custom",
    name: "Custom Offer",
    icon: Layers,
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

  const [isSaving, setIsSaving] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);

  const handleApplyPreset = (preset: typeof CAMPAIGN_PRESETS[0]) => {
    setBadge(preset.badge);
    setTitle(preset.title);
    setDiscountTag(preset.discountTag);
    setMessage(preset.message);
    setCoupon(preset.coupon);
    setBtnText(preset.btnText);
    setLink(preset.link);
    setFootnote(preset.footnote);
    setDelay(preset.delay);
    setEnabled(true);
    toast.success(`Loaded template: ${preset.name}`);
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
          ? "Campaign saved! Promo modal is now active on storefront."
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
        sessionStorage.removeItem("ameer_promo_popup_seen_v3");
        sessionStorage.removeItem("ameer_promo_popup_seen_v2");
        sessionStorage.removeItem("ameer_promo_popup_seen_v1");
        toast.info(
          "Session reset! Visit the storefront in a new tab to see the popup immediately."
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

  return (
    <div className="space-y-6">
      {/* 1. QUICK 1-CLICK PRESETS */}
      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            <span>Quick Campaign Presets</span>
          </span>
          <span className="text-[11px] text-muted-foreground">
            Click any event to automatically fill with professional luxury text
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {CAMPAIGN_PRESETS.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="p-3 text-left rounded-xl border border-border/80 bg-surface-warm/40 hover:bg-gold/10 hover:border-gold/50 transition-all text-xs group cursor-pointer flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground group-hover:text-gold-dark dark:group-hover:text-gold flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5 text-gold" />
                    <span>{p.name}</span>
                  </span>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[11px] text-muted-foreground font-medium truncate">
                    {p.discountTag}
                  </p>
                  <p className="text-[10px] text-gold font-mono font-semibold">
                    Code: {p.coupon}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. MAIN LAYOUT: SIMPLE FORM (LEFT) + REAL-TIME PREVIEW (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Clean Simple Admin Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xs space-y-5"
          >
            {/* Status Switch */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="space-y-0.5">
                <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <span>Storefront Modal Status</span>
                  {enabled ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      Active
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                      Disabled
                    </span>
                  )}
                </label>
                <p className="text-xs text-muted-foreground">
                  When active, visitors will see this modal once per browsing session.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => setEnabled(!enabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  enabled ? "bg-gold" : "bg-neutral-300 dark:bg-neutral-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    enabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Event Badge & Headline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Event Badge / Category
                </label>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="11.11 EXCLUSIVE EVENT"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Headline Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="11.11 Fragrance Event"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>
            </div>

            {/* Offer Highlight */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-gold" />
                <span>Offer Highlight (Optional)</span>
              </label>
              <input
                type="text"
                value={discountTag}
                onChange={(e) => setDiscountTag(e.target.value)}
                placeholder="Flat 20% Off Storewide"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
              />
              <p className="text-[11px] text-muted-foreground">
                Appears below the headline in refined gold text (e.g. &quot;Flat 20% Off Storewide&quot; or &quot;10% Off First Flacon&quot;).
              </p>
            </div>

            {/* Narrative Message */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Description Message
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Celebrate 11.11 with exclusive privileges across our signature Extrait de Parfum creations..."
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold resize-none leading-relaxed"
              />
            </div>

            {/* Coupon Code */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-gold" />
                <span>Coupon Code (Optional)</span>
              </label>
              <input
                type="text"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                placeholder="1111SALE"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm font-mono font-bold tracking-wider text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold uppercase"
              />
              <p className="text-[11px] text-muted-foreground">
                Leave empty if no coupon code is required.
              </p>
            </div>

            {/* Button Text & Target Link */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Button Text
                </label>
                <input
                  type="text"
                  value={btnText}
                  onChange={(e) => setBtnText(e.target.value)}
                  placeholder="Shop 11.11 Deals"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Button Link
                </label>
                <input
                  type="text"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="/shop"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                />
              </div>
            </div>

            {/* Bottom Footnote / Guarantee Text */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-gold" />
                <span>Bottom Footnote / Delivery Reassurance (Optional)</span>
              </label>
              <input
                type="text"
                value={footnote}
                onChange={(e) => setFootnote(e.target.value)}
                placeholder="Complimentary nationwide express delivery on orders over Rs. 2,500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
              />
              <p className="text-[11px] text-muted-foreground">
                Small reassurance text displayed at the bottom of the modal. Leave empty to hide.
              </p>
            </div>

            {/* Popup Appearance Delay / Duration Control */}
            <div className="space-y-2 p-3.5 rounded-xl border border-border/80 bg-surface-warm/30">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-gold" />
                  <span>Popup Appearance Delay</span>
                </label>
                <span className="text-xs font-mono font-bold text-gold bg-gold/10 px-2 py-0.5 rounded-md border border-gold/25">
                  {delay} second{delay === 1 ? "" : "s"}
                </span>
              </div>

              {/* Quick Select Presets & Custom Input */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {[1, 2, 3, 5, 8, 10].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDelay(sec)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                      delay === sec
                        ? "bg-gold text-charcoal border-gold font-bold shadow-xs scale-102"
                        : "bg-surface border-border text-foreground/80 hover:border-gold/40 hover:text-foreground"
                    }`}
                  >
                    {sec}s {sec === 2 ? "(Standard)" : ""}
                  </button>
                ))}

                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-[11px] text-muted-foreground">Custom:</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={delay}
                    onChange={(e) => setDelay(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
                    className="w-16 px-2.5 py-1 rounded-lg border border-border bg-background text-xs font-mono font-bold text-center text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                  />
                  <span className="text-xs text-muted-foreground">sec</span>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground">
                Specifies how many seconds after a visitor enters the website before this promo modal automatically appears.
              </p>
            </div>

            {/* Submit & Reset Buttons */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 py-3 px-4 rounded-xl bg-charcoal text-white dark:bg-gold dark:text-charcoal font-semibold text-xs uppercase tracking-widest hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetSession}
                title="Reset session storage so you can test the popup immediately on your store"
                className="py-3 px-3.5 rounded-xl border border-border bg-surface-warm/60 hover:bg-surface-warm text-xs font-medium text-muted-foreground hover:text-foreground transition-all cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-xs">Reset Test Session</span>
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: Live Interactive Storefront Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-gold" />
                <span>Live Storefront Preview</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px]">
                {enabled ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                  </span>
                ) : (
                  <span className="text-muted-foreground font-medium flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Inactive
                  </span>
                )}
              </span>
            </div>

            {/* Exact Storefront Modal Replica */}
            <div className="relative rounded-2xl bg-[#141414] text-white border border-[#C9A96E]/25 shadow-2xl p-6 sm:p-7 text-center space-y-5 overflow-hidden">
              {/* Subtle top hairline gold accent */}
              <div className="absolute top-0 inset-x-8 h-[1px] bg-gradient-to-r from-transparent via-[#C9A96E]/60 to-transparent" />

              {/* Event Badge */}
              {badge && (
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold tracking-[0.22em] uppercase text-[#C9A96E] bg-[#C9A96E]/10 border border-[#C9A96E]/20">
                    {badge}
                  </span>
                </div>
              )}

              {/* Headline */}
              <div className="space-y-1">
                <h3 className="font-cinzel text-xl sm:text-2xl font-medium text-white tracking-wide leading-tight">
                  {title || "Campaign Headline"}
                </h3>
                {discountTag && (
                  <p className="text-xs font-semibold tracking-wider uppercase text-[#C9A96E]">
                    {discountTag}
                  </p>
                )}
              </div>

              {/* Description Message */}
              <p className="text-xs text-zinc-300 font-light leading-relaxed max-w-sm mx-auto">
                {message || "Campaign details and description for visitors."}
              </p>

              {/* Coupon Pill (if coupon) */}
              {coupon && (
                <div className="flex items-center justify-between p-1.5 pl-3.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#C9A96E]/40 transition-colors max-w-xs mx-auto w-full">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-medium shrink-0">
                      Code:
                    </span>
                    <span className="font-mono text-sm font-bold tracking-widest text-[#C9A96E] truncate">
                      {coupon}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handlePreviewCopy}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-[#C9A96E] hover:bg-[#d4b984] text-[#141414] font-semibold text-[11px] tracking-wider uppercase transition-all flex items-center gap-1 cursor-pointer"
                  >
                    {copiedPreview ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Action Button */}
              <div className="pt-1">
                <span className="w-full max-w-xs mx-auto py-3 px-5 rounded-xl bg-[#C9A96E] text-[#141414] font-semibold text-xs tracking-[0.16em] uppercase shadow-md flex items-center justify-center gap-2">
                  <span>{btnText || "Shop Now"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Footnote */}
              {footnote && (
                <p className="text-[10.5px] text-zinc-400 tracking-wide font-light">
                  {footnote}
                </p>
              )}

              {/* Appearance Timing Badge */}
              <div className="pt-0.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[9.5px] text-zinc-400 font-mono">
                  <Clock className="w-3 h-3 text-gold" />
                  <span>Triggers after {delay}s on first visit</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
