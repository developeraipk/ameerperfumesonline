"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  MessageCircle,
  Eye,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Loader2,
  Sparkles,
  Phone,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";

interface WhatsAppManagerProps {
  initialEnabled: boolean;
  initialPhone: string;
  initialGreeting: string;
  initialLabel: string;
}

export function WhatsAppManager({
  initialEnabled,
  initialPhone,
  initialGreeting,
  initialLabel,
}: WhatsAppManagerProps) {
  const router = useRouter();

  const [enabled, setEnabled] = useState(initialEnabled);
  const [phone, setPhone] = useState(initialPhone);
  const [greeting, setGreeting] = useState(initialGreeting);
  const [label, setLabel] = useState(initialLabel);
  const [isSaving, setIsSaving] = useState(false);
  const [showPreviewBubble, setShowPreviewBubble] = useState(true);

  // Clean formatted phone for WhatsApp URL (digits only)
  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const whatsappPreviewUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(greeting)}`;

  const presets = [
    {
      name: "General Concierge",
      label: "Ameer Fragrance Concierge",
      greeting: "Assalam-o-Alaikum! Welcome to Ameer Perfumes. How may our fragrance concierge assist you today?",
    },
    {
      name: "Order Tracking & Delivery",
      label: "Ameer Order Support",
      greeting: "Hello Ameer Perfumes, I would like to check the status and courier tracking of my fragrance order.",
    },
    {
      name: "Bespoke Recommendation",
      label: "Master Perfumer Advice",
      greeting: "Assalam-o-Alaikum, I need guidance choosing between your Extrait de Parfum and pure concentrated attar formulations.",
    },
    {
      name: "Bridal & VIP Bulk Gifting",
      label: "Ameer VIP Services",
      greeting: "Assalam-o-Alaikum, I am inquiring regarding custom wedding flacon favors and VIP corporate fragrance packaging.",
    },
  ];

  const handleApplyPreset = (p: typeof presets[0]) => {
    setLabel(p.label);
    setGreeting(p.greeting);
    setEnabled(true);
    toast.info(`Preset applied: ${p.name}`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const updates = [
        { key: "whatsapp_enabled", value: String(enabled) },
        { key: "whatsapp_phone", value: phone },
        { key: "whatsapp_greeting", value: greeting },
        { key: "whatsapp_label", value: label },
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

      toast.success("WhatsApp Concierge settings updated successfully", {
        description: enabled
          ? "Floating WhatsApp button is now active across the storefront."
          : "Floating WhatsApp button has been disabled on the storefront.",
      });

      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save settings";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Configuration Form (7 cols) */}
      <div className="lg:col-span-7 space-y-6">
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xs space-y-6"
        >
          {/* Master Enable/Disable Toggle */}
          <div className="flex items-center justify-between pb-5 border-b border-border">
            <div className="space-y-0.5">
              <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                <span>Enable Floating WhatsApp</span>
              </label>
              <p className="text-xs text-muted-foreground">
                Display the persistent floating WhatsApp chat bubble in the bottom-right corner.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => setEnabled(!enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                enabled ? "bg-[#25D366]" : "bg-neutral-300 dark:bg-neutral-700"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  enabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* WhatsApp Phone Number */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-gold" />
              <span>WhatsApp Number (With Country Code)</span>
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 310 0988522"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition-all"
            />
            <p className="text-[11px] text-muted-foreground">
              Format: <strong>+92 310 0988522</strong> or <strong>923100988522</strong> (Pakistan country code).
            </p>
          </div>

          {/* Concierge Title / Label */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-gold" />
              <span>Concierge Title / Button Label</span>
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ameer Fragrance Concierge"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition-all"
            />
          </div>

          {/* Pre-Filled Greeting Message */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-gold" />
              <span>Pre-Filled Customer Message</span>
            </label>
            <textarea
              rows={3}
              value={greeting}
              onChange={(e) => setGreeting(e.target.value)}
              placeholder="Assalam-o-Alaikum! Welcome to Ameer Perfumes..."
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold transition-all resize-none leading-relaxed"
            />
            <p className="text-[11px] text-muted-foreground">
              This message is automatically inserted when a patron clicks the WhatsApp button.
            </p>
          </div>

          {/* Presets */}
          <div className="space-y-2 pt-2 border-t border-border">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
              Quick Concierge Presets
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {presets.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handleApplyPreset(p)}
                  className="p-3 text-left rounded-xl border border-border bg-surface-warm/40 hover:bg-gold/10 hover:border-gold/40 transition-all text-xs group cursor-pointer"
                >
                  <p className="font-semibold text-foreground group-hover:text-gold-dark dark:group-hover:text-gold flex items-center justify-between">
                    <span>{p.name}</span>
                    <Sparkles className="w-3 h-3 text-gold opacity-0 group-hover:opacity-100 transition-opacity" />
                  </p>
                  <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                    {p.greeting}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-3">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-3 px-4 rounded-xl bg-charcoal text-white dark:bg-gold dark:text-charcoal font-semibold text-xs uppercase tracking-widest hover:bg-gold dark:hover:bg-gold-light hover:text-charcoal transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving WhatsApp Settings...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Save & Publish Live</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* RIGHT COLUMN: Live Interactive Storefront Preview (5 cols) */}
      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-gold" />
              <span>Live Storefront Preview</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
              {enabled ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Live
                </span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                  <XCircle className="w-3 h-3" /> Disabled
                </span>
              )}
            </span>
          </div>

          {/* Simulated Browser Viewport */}
          <div className="relative rounded-xl border border-border/80 bg-neutral-100 dark:bg-[#161616] p-4 min-h-[360px] flex flex-col justify-between overflow-hidden">
            {/* Top Mock Window Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border/60 text-[10px] text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              </div>
              <span className="font-mono text-[9.5px]">ameerperfumes.pk</span>
            </div>

            {/* Mock Page Content */}
            <div className="py-6 space-y-2.5 opacity-60 pointer-events-none">
              <div className="h-4 w-3/4 rounded-md bg-neutral-300 dark:bg-neutral-800" />
              <div className="h-3 w-full rounded-md bg-neutral-200 dark:bg-neutral-800/60" />
              <div className="h-3 w-5/6 rounded-md bg-neutral-200 dark:bg-neutral-800/60" />
            </div>

            {/* Floating WhatsApp Widget in Bottom-Right */}
            {enabled ? (
              <div className="space-y-2 flex flex-col items-end pt-4">
                {/* Simulated Chat Bubble */}
                {showPreviewBubble && (
                  <div className="max-w-[240px] p-3 rounded-2xl rounded-br-xs bg-white dark:bg-[#202020] border border-border shadow-md text-left space-y-1.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-foreground flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]" />
                        {label || "Ameer Concierge"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPreviewBubble(false)}
                        className="text-muted-foreground hover:text-foreground text-[10px] cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      {greeting}
                    </p>
                    <span className="block text-[9px] text-[#25D366] font-semibold pt-0.5">
                      Usually replies in minutes
                    </span>
                  </div>
                )}

                {/* Floating WhatsApp Action Pill */}
                <a
                  href={whatsappPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#25D366] text-white shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer font-medium text-xs group"
                >
                  <div className="relative">
                    <MessageCircle className="w-5 h-5 fill-white text-[#25D366]" />
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-200 animate-ping" />
                  </div>
                  <span className="font-semibold tracking-wide">{label || "WhatsApp"}</span>
                </a>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                Floating WhatsApp widget is currently hidden on storefront.
              </div>
            )}
          </div>

          {/* Test Link Button */}
          {cleanPhone && (
            <a
              href={whatsappPreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-3 rounded-xl border border-border bg-surface-warm/50 hover:bg-surface-warm text-xs font-semibold text-foreground flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-gold" />
              <span>Test Direct WhatsApp Chat ({cleanPhone})</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
