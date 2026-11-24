"use client";

import { useState } from "react";
import { MessageCircle, X } from "lucide-react";

interface FloatingWhatsAppClientProps {
  phone: string;
  greeting: string;
  label: string;
}

export function FloatingWhatsAppClient({
  phone,
  greeting,
  label,
}: FloatingWhatsAppClientProps) {
  const [isOpen, setIsOpen] = useState(false);

  const cleanPhone = phone.replace(/[^0-9]/g, "");
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(greeting)}`;

  return (
    <aside aria-label="Customer WhatsApp Concierge" className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2.5">
      {/* Interactive Chat Bubble */}
      {isOpen && (
        <div className="w-[280px] sm:w-[320px] rounded-2xl bg-white dark:bg-[#181818] border border-border/80 shadow-2xl p-4 space-y-3 animate-in fade-in slide-in-from-bottom-3 duration-300">
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-border/60">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#25D366]" />
              </span>
              <div>
                <p className="text-xs font-bold text-foreground leading-none">{label}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Online &middot; Instant Fragrance Advice</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Close concierge preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Message Prompt */}
          <div className="p-3 rounded-xl bg-surface-warm/80 dark:bg-white/5 border border-border/60 text-xs text-foreground/90 leading-relaxed font-light">
            {greeting}
          </div>

          {/* Action button */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-semibold text-xs tracking-wide shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 fill-white text-[#25D366]" />
            <span>Start WhatsApp Chat</span>
          </a>
        </div>
      )}

      {/* Floating Pill / Trigger Button */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="group relative flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
          aria-label="Open WhatsApp fragrance concierge"
        >
          <div className="relative">
            <MessageCircle className="w-5 h-5 fill-white text-[#25D366]" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-100 animate-ping" />
          </div>
          <span className="text-xs font-semibold tracking-wide hidden sm:inline-block">
            {label}
          </span>
        </button>
      </div>
    </aside>
  );
}
