"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Phone, Mail, MapPin, Clock, Send, ExternalLink, Loader2, AlertCircle } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const [storeInfo, setStoreInfo] = useState({
    phone: "+92 310 0988522",
    email: "official@ameerperfumespk.com",
    address: "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan",
    hours: "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)",
  });

  useEffect(() => {
    fetch("/api/settings/public", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setStoreInfo({
            phone: data.data.contactPhone || "+92 310 0988522",
            email: data.data.contactEmail || "official@ameerperfumespk.com",
            address: data.data.contactAddress || "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan",
            hours: data.data.supportHours || "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)",
          });
        }
      })
      .catch((err) => console.error("Failed to load store settings:", err));
  }, []);

  const markTouched = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const nameError =
    touched.name && (!name.trim() || name.trim().length < 2)
      ? "Please enter your full name (at least 2 characters)."
      : null;

  const emailError =
    touched.email && (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      ? "Please enter a valid email address (e.g. name@example.com)."
      : null;

  const cleanedPhone = phone.trim().replace(/[-\s]/g, "");
  const phoneError =
    touched.phone && phone.trim().length > 0 && !/^(\+92|0)?3[0-9]{9}$/.test(cleanedPhone)
      ? "Please enter a valid 11-digit Pakistani mobile number (e.g. 03001234567)."
      : null;

  const messageError =
    touched.message && (!message.trim() || message.trim().length < 10)
      ? "Please write at least 10 characters describing your inquiry."
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true, phone: true, message: true });

    if (
      !name.trim() ||
      name.trim().length < 2 ||
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      (phone.trim().length > 0 && !/^(\+92|0)?3[0-9]{9}$/.test(cleanedPhone)) ||
      !message.trim() ||
      message.trim().length < 10
    ) {
      toast.error("Please fill all required fields correctly.");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          message: message.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to submit inquiry");
      }

      toast.success(json.data?.message || "Thank you for contacting Ameer Perfumes. Our team will get back to you shortly.");
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
      setTouched({});
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to send message";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 font-sans text-neutral-900 dark:text-neutral-100">
      <div className="text-center max-w-xl mx-auto mb-12">
        <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-neutral-900 dark:text-neutral-100">
          Contact us
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-neutral-500">
          Whether you have an order query or need fragrance guidance, our advisors are here to help.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Contact Channels & Map */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 sm:p-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-6 shadow-xs">
            <h2 className="text-lg font-medium text-neutral-900 dark:text-neutral-100">
              Get in touch
            </h2>

            <div className="space-y-5 text-xs text-neutral-600 dark:text-neutral-400">
              <div className="flex items-start gap-3.5">
                <Phone className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-neutral-900 dark:text-neutral-100">
                    WhatsApp & Phone
                  </h4>
                  <p className="mt-0.5 text-neutral-500">{storeInfo.phone}</p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 font-medium">
                    WhatsApp support available
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-neutral-900 dark:text-neutral-100">Email</h4>
                  <p className="mt-0.5 text-neutral-500">{storeInfo.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Clock className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-neutral-900 dark:text-neutral-100">Hours</h4>
                  <p className="mt-0.5 text-neutral-500">{storeInfo.hours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MapPin className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-neutral-900 dark:text-neutral-100">Boutique</h4>
                  <p className="mt-0.5 text-neutral-700 dark:text-neutral-300 font-medium">
                    Ameer Perfumes
                  </p>
                  <p className="text-neutral-500">{storeInfo.address}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Map Card */}
          <div className="p-5 bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  Shop Location
                </h3>
                <p className="text-xs text-neutral-500">Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan</p>
              </div>
              <a
                href="https://www.google.com/maps/place/Ameer+Perfumes/@32.9971182,70.611937,14z/data=!4m6!3m5!1s0x38d807002ff12563:0x26007e9fcc6de556!8m2!3d32.9954174!4d70.6190741!16s%2Fg%2F11ydhlyxpp"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="relative aspect-16/9 w-full rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800">
              <iframe
                title="Ameer Perfumes Boutique Location"
                src="https://www.openstreetmap.org/export/embed.html?bbox=70.609,32.985,70.629,33.005&layer=mapnik&marker=32.9954174,70.6190741"
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* Right: Clean Message Form */}
        <div className="lg:col-span-7 p-6 sm:p-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xs">
          <h2 className="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-2">
            Send a message
          </h2>
          <p className="text-xs text-neutral-500 mb-6">
            Fill in the details below and we will get back to you promptly.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => markTouched("name")}
                placeholder="Muhammad Hassan"
                className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                  nameError
                    ? "border-red-500 focus:ring-1 focus:ring-red-500"
                    : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                }`}
              />
              {nameError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{nameError}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => markTouched("email")}
                  placeholder="mhassan@email.com"
                  className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                    emailError
                      ? "border-red-500 focus:ring-1 focus:ring-red-500"
                      : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                  }`}
                />
                {emailError && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{emailError}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Mobile Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onBlur={() => markTouched("phone")}
                  placeholder="0300 1234567"
                  className={`w-full h-12 px-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                    phoneError
                      ? "border-red-500 focus:ring-1 focus:ring-red-500"
                      : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                  }`}
                />
                {phoneError && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{phoneError}</span>
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onBlur={() => markTouched("message")}
                placeholder="How can we assist you today? Inquiries about fragrances, orders, or gifting..."
                className={`w-full p-3.5 text-sm bg-white dark:bg-neutral-900 border rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none transition ${
                  messageError
                    ? "border-red-500 focus:ring-1 focus:ring-red-500"
                    : "border-neutral-300 dark:border-neutral-700 focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900"
                }`}
              />
              {messageError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{messageError}</span>
                </p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-sm font-medium rounded-full flex items-center justify-center gap-2 transition cursor-pointer shadow-xs disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending message...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send message</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
