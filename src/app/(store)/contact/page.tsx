"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Phone, Mail, MapPin, Clock, Send, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      toast.success("Thank you for contacting Ameer Concierge. An olfactory advisor will reply shortly.");
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
      setLoading(false);
    }, 600);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <div className="text-center max-w-xl mx-auto mb-16">
        <span className="text-[10px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Concierge Services
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-light text-foreground">
          Contact The House
        </h1>
        <p className="mt-3 text-xs sm:text-sm text-muted font-light leading-relaxed">
          Whether seeking bespoke recommendations, corporate gifting, or order inquiries, our fragrance advisors are at your service.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
        {/* Left: Contact Channels */}
        <div className="space-y-8">
          <div className="p-8 bg-surface border border-border space-y-6">
            <h2 className="font-serif text-xl font-light text-foreground border-b border-border pb-4">
              Direct Channels
            </h2>

            <div className="space-y-5 text-xs text-muted font-light">
              <div className="flex items-start gap-4">
                <Phone className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-foreground uppercase tracking-wider">
                    WhatsApp & Telephone
                  </h4>
                  <p className="mt-0.5">+92 300 1234567</p>
                  <p className="text-[11px] text-gold-dark mt-0.5">Instant WhatsApp concierge available</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <Mail className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-foreground uppercase tracking-wider">
                    Electronic Mail
                  </h4>
                  <p className="mt-0.5">concierge@ameerperfumes.pk</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <Clock className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-foreground uppercase tracking-wider">
                    Concierge Hours
                  </h4>
                  <p className="mt-0.5">Monday – Saturday: 10:00 AM – 8:00 PM PKT</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <MapPin className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-foreground uppercase tracking-wider">
                    Flagship Boutique & Atelier
                  </h4>
                  <p className="mt-0.5 text-foreground font-medium">Ameer Perfumes</p>
                  <p className="text-xs text-muted">Kohat Road, Near Sports Complex, Bannu</p>
                  <p className="text-[11px] text-gold-dark dark:text-gold mt-0.5">Khyber Pakhtunkhwa, Pakistan</p>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Interactive Boutique Map Card */}
          <div className="p-6 bg-surface rounded-2xl border border-border space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-medium text-foreground">
                  Boutique Location
                </h3>
                <p className="text-xs text-muted">
                  Kohat Road, Near Sports Complex, Bannu
                </p>
              </div>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Kohat+Road+Near+Sports+Complex+Bannu"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold/10 hover:bg-gold hover:text-charcoal border border-gold/30 text-gold-dark dark:text-gold text-[11px] font-semibold uppercase tracking-wider transition-all"
              >
                <span>Directions</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="relative aspect-16/9 sm:aspect-2/1 w-full rounded-xl overflow-hidden border border-border shadow-inner">
              <iframe
                title="Ameer Perfumes Boutique Location"
                src="https://www.openstreetmap.org/export/embed.html?bbox=70.58,32.97,70.63,33.01&layer=mapnik&marker=32.9861,70.6042"
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* Right: Message Form */}
        <div className="p-8 sm:p-10 bg-surface border border-border">
          <h2 className="font-serif text-xl font-light text-foreground mb-6">
            Send an Inquiry
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                Your Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Muhammad Hassan"
                className="w-full bg-background border border-border px-4 py-2.5 text-xs text-foreground focus:border-gold focus:outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hassan@example.com"
                  className="w-full bg-background border border-border px-4 py-2.5 text-xs text-foreground focus:border-gold focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  Mobile Number (PKR)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03001234567"
                  className="w-full bg-background border border-border px-4 py-2.5 text-xs text-foreground focus:border-gold focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                Your Message or Scent Inquiry
              </label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your inquiry, consultation query, or custom gifting request..."
                className="w-full bg-background border border-border p-3 text-xs text-foreground focus:border-gold focus:outline-none transition-colors"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 flex items-center justify-center gap-2"
            >
              <Send className="h-4 w-4" />
              <span>{loading ? "Sending..." : "Submit Inquiry"}</span>
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
