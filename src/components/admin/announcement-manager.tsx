"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Megaphone,
  Eye,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Loader2,
  Sparkles,
  Link as LinkIcon,
  RotateCcw,
} from "lucide-react";

interface AnnouncementManagerProps {
  initialEnabled: boolean;
  initialText: string;
  initialHighlight: string;
  initialLink: string;
}

export function AnnouncementManager({
  initialEnabled,
  initialText,
  initialHighlight,
  initialLink,
}: AnnouncementManagerProps) {
  const router = useRouter();

  const [enabled, setEnabled] = useState(initialEnabled);
  const [text, setText] = useState(initialText);
  const [highlight, setHighlight] = useState(initialHighlight);
  const [link, setLink] = useState(initialLink);
  const [isSaving, setIsSaving] = useState(false);

  const presets = [
    {
      label: "Cash on Delivery",
      highlight: "",
      text: "Cash on Delivery available nationwide",
      link: "",
    },
    {
      label: "Free Delivery Above 10k",
      highlight: "ROYAL PRIVILEGE:",
      text: "Complimentary Delivery Across Pakistan on Orders Over Rs. 10,000",
      link: "/shop",
    },
    {
      label: "Eid / Festive Offer",
      highlight: "LIMITED TIME:",
      text: "Enjoy 10% Off All Artisanal Flacons — Use Code ROYALE10",
      link: "/shop",
    },
    {
      label: "Customer Support",
      highlight: "CONCIERGE:",
      text: "Official WhatsApp Support Available Daily 10 AM – 10 PM",
      link: "https://wa.me/923328847147",
    },
  ];

  const handleApplyPreset = (p: typeof presets[0]) => {
    setText(p.text);
    setHighlight(p.highlight);
    setLink(p.link);
    setEnabled(true);
    toast.info(`Preset applied: ${p.label}`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      // Save all 4 keys via PATCH /api/admin/settings
      const updates = [
        { key: "announcement_bar_enabled", value: String(enabled) },
        { key: "announcement_bar_text", value: text },
        { key: "announcement_bar_highlight", value: highlight },
        { key: "announcement_bar_link", value: link },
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

      toast.success("Announcement bar updated successfully", {
        description: enabled
          ? "Your announcement is now live on the storefront."
          : "The announcement bar is now hidden from the storefront.",
      });

      router.refresh();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to update announcement bar";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* 1. Interactive Live Preview Box */}
      <div className="rounded-2xl border border-border/80 bg-surface p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gold/15 flex items-center justify-center text-gold-dark dark:text-gold border border-gold/25">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Live Storefront Preview</h2>
              <p className="text-xs text-muted-foreground">
                Real-time visual replica of the top bar on your storefront
              </p>
            </div>
          </div>

          <div>
            {enabled ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Visible & Active</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <XCircle className="w-3.5 h-3.5" />
                <span>Hidden from Patrons</span>
              </span>
            )}
          </div>
        </div>

        {/* The Exact Visual Bar Preview */}
        <div className="pt-2">
          <div className="relative rounded-xl overflow-hidden border border-neutral-800 bg-[#0a0a0a] shadow-inner transition-all">
            <div className="w-full py-2.5 px-4 text-center text-[10.5px] sm:text-[11px] tracking-[0.2em] uppercase text-white/95 flex items-center justify-center gap-1.5 flex-wrap">
              {highlight && (
                <span className="text-gold font-bold">{highlight}</span>
              )}
              <span className="font-medium">
                {text.trim() ? text : "Cash on Delivery available nationwide"}
              </span>
              {link && (
                <ExternalLink className="w-3 h-3 text-gold/80 ml-1 inline-block shrink-0" />
              )}
            </div>

            {!enabled && (
              <div className="absolute inset-0 bg-black/75 backdrop-blur-[1.5px] flex items-center justify-center text-amber-400 text-xs font-semibold uppercase tracking-wider">
                <span className="px-3 py-1 rounded-md bg-black/80 border border-amber-500/40">
                  Hidden / Disabled (Will not appear on website)
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Announcement Configuration Form */}
      <form onSubmit={handleSave} className="rounded-2xl border border-border/80 bg-surface p-5 sm:p-6 space-y-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-border/80 flex-wrap gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-charcoal/10 dark:bg-white/10 flex items-center justify-center text-foreground">
              <Megaphone className="w-4 h-4 text-gold-dark dark:text-gold" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Broadcast Settings</h3>
              <p className="text-xs text-muted-foreground">
                Customize your announcement copy, optional gold tag, and redirect link
              </p>
            </div>
          </div>

          {/* Visibility Toggle Switch */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-foreground">
              {enabled ? "Enabled" : "Disabled"}
            </span>
            <button
              type="button"
              onClick={() => setEnabled(!enabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer focus:outline-none ${
                enabled ? "bg-emerald-600" : "bg-neutral-300 dark:bg-neutral-700"
              }`}
              role="switch"
              aria-checked={enabled}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  enabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Form Fields */}
        <div className="space-y-4">
          {/* Main Message */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase tracking-wider">
              Announcement Message <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. CASH ON DELIVERY AVAILABLE NATIONWIDE"
              className="w-full h-10 px-3.5 text-xs bg-surface-warm/40 dark:bg-surface border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-gold"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              This message appears centered in uppercase tracking across all pages of your storefront.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Optional Golden Tag */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                <span>Golden Prefix Highlight (Optional)</span>
              </label>
              <input
                type="text"
                value={highlight}
                onChange={(e) => setHighlight(e.target.value)}
                placeholder="e.g. SPECIAL OFFER: or NOTICE:"
                className="w-full h-10 px-3.5 text-xs bg-surface-warm/40 dark:bg-surface border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-gold"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Highlighted in sparkling champagne gold before the main message.
              </p>
            </div>

            {/* Optional Redirect Link */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Destination Link (Optional)</span>
              </label>
              <input
                type="text"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="e.g. /shop or /products/oud-royale"
                className="w-full h-10 px-3.5 text-xs bg-surface-warm/40 dark:bg-surface border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-gold"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Makes the entire top announcement bar clickable to this page. Leave blank for text only.
              </p>
            </div>
          </div>
        </div>

        {/* 3. Quick-Fill Presets */}
        <div className="pt-2">
          <label className="block text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
            Quick-Fill Presets
          </label>
          <div className="flex flex-wrap gap-2">
            {presets.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/80 bg-surface-warm/40 hover:bg-surface-warm hover:border-gold/50 text-foreground text-xs font-medium transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-muted-foreground" />
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form Submit Footer */}
        <div className="pt-4 border-t border-border/80 flex items-center justify-between flex-wrap gap-3">
          <p className="text-xs text-muted-foreground">
            Changes take effect immediately on your public storefront.
          </p>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-charcoal dark:bg-gold text-white dark:text-charcoal hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal font-semibold text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save & Publish</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
