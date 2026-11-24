import Link from "next/link";
import Image from "next/image";
import {
  MapPin,
  Phone,
  Clock,
  ExternalLink,
  Mail,
} from "lucide-react";
import { prisma } from "@/lib/prisma";

// Social Button with original brand colors, zoom-in, and custom glowing hover
interface SocialItemProps {
  href: string;
  label: string;
  bgClass: string;
  glowClass: string;
  children: React.ReactNode;
}

function BrandSocialButton({ href, label, bgClass, glowClass, children }: SocialItemProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`relative h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center text-white shadow-md transition-all duration-300 ease-out hover:scale-120 active:scale-95 cursor-pointer ${bgClass} ${glowClass}`}
    >
      {children}
    </a>
  );
}

export async function Footer() {
  const shopMapUrl = "https://maps.app.goo.gl/djKk4kuVyBHFPb92A";

  let instagram = "https://instagram.com/ameerperfumes";
  let facebook = "https://facebook.com/ameerperfumes";
  let tiktok = "https://tiktok.com/@ameerperfumes";
  let youtube = "https://youtube.com/@ameerperfumes";
  let phone = "+92 310 0988522";
  let email = "official@ameerperfumespk.com";
  let address = "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan";
  let hours = "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)";

  try {
    const settings = await prisma.storeSetting.findMany({
      where: {
        key: {
          in: [
            "social_instagram",
            "social_facebook",
            "social_tiktok",
            "social_youtube",
            "contact_phone",
            "contact_email",
            "contact_address",
            "support_hours",
          ],
        },
      },
    });

    const getVal = (k: string, fb: string) =>
      settings.find((s) => s.key === k)?.value || fb;

    instagram = getVal("social_instagram", instagram);
    facebook = getVal("social_facebook", facebook);
    tiktok = getVal("social_tiktok", tiktok);
    youtube = getVal("social_youtube", youtube);
    phone = getVal("contact_phone", phone);
    email = getVal("contact_email", email);
    address = getVal("contact_address", address);
    hours = getVal("support_hours", hours);
  } catch (e) {
    console.error("Failed to fetch footer settings:", e);
  }

  const cleanPhone = phone.replace(/[^0-9]/g, "");

  return (
    <footer className="w-full bg-[#0a0a0a] text-zinc-400 border-t border-white/10 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        {/* Main Section: Clean, Balanced 2-Column Minimalist Layout (Zero Cards) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 pb-12 border-b border-white/10">
          
          {/* LEFT: Brand, Logo & Story (7 Cols) */}
          <div className="lg:col-span-7 space-y-5">
            <Link href="/" className="inline-block group">
              <Image
                src="/images/logo.png"
                alt="Ameer Perfumes Logo"
                width={200}
                height={100}
                className="h-11 sm:h-12 w-auto object-contain brightness-110 transition-transform duration-300 group-hover:scale-105"
                priority
              />
            </Link>

            <p className="text-xs sm:text-sm text-zinc-400 font-light leading-relaxed max-w-lg">
              Artisanal Extrait de Parfum formulations and pure concentrated attar oils handcrafted in Pakistan. Founded by Zahid Ameer with authentic Eastern perfumery heritage.
            </p>

            {/* Social Media Links with Original Brand Colors & Luminous Zoom Hover */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-3.5 pt-1">
              {/* WhatsApp — Original Green + Glow */}
              {cleanPhone && (
                <BrandSocialButton
                  href={`https://wa.me/${cleanPhone}?text=Hello%20Ameer%20Perfumes,%20I%20would%20like%20to%20inquire%20about%20your%20fragrances`}
                  label="Chat on WhatsApp"
                  bgClass="bg-[#25D366]"
                  glowClass="hover:shadow-[0_0_24px_rgba(37,211,102,0.85)]"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                  </svg>
                </BrandSocialButton>
              )}

              {/* Instagram — Original Sunset Gradient + Glow */}
              {instagram && (
                <BrandSocialButton
                  href={instagram}
                  label="Follow on Instagram"
                  bgClass="bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888]"
                  glowClass="hover:shadow-[0_0_24px_rgba(220,39,67,0.85)]"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </BrandSocialButton>
              )}

              {/* Facebook — Original Blue + Glow */}
              {facebook && (
                <BrandSocialButton
                  href={facebook}
                  label="Follow on Facebook"
                  bgClass="bg-[#1877F2]"
                  glowClass="hover:shadow-[0_0_24px_rgba(24,119,242,0.85)]"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </BrandSocialButton>
              )}

              {/* TikTok — Original Sleek Dark + Glow */}
              {tiktok && (
                <BrandSocialButton
                  href={tiktok}
                  label="Watch on TikTok"
                  bgClass="bg-[#080808] border border-white/20"
                  glowClass="hover:border-white/60 hover:shadow-[0_0_24px_rgba(255,255,255,0.7)]"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                  </svg>
                </BrandSocialButton>
              )}

              {/* YouTube — Original Red + Glow */}
              {youtube && (
                <BrandSocialButton
                  href={youtube}
                  label="Watch on YouTube"
                  bgClass="bg-[#FF0000]"
                  glowClass="hover:shadow-[0_0_24px_rgba(255,0,0,0.85)]"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </BrandSocialButton>
              )}
            </div>
          </div>

          {/* RIGHT: Boutique Atelier & Direct Concierge (5 Cols, Clean Typographic Hierarchy, Zero Cards) */}
          <div className="lg:col-span-5 space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">
              Boutique Atelier
            </h4>

            <div className="space-y-2.5 text-xs text-zinc-400">
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <span className="leading-relaxed text-zinc-300 break-words">
                  {address}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-gold shrink-0" />
                <span className="break-words">{hours}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-gold shrink-0" />
                <a href={`tel:${cleanPhone}`} className="text-zinc-300 hover:text-gold transition-colors font-medium">
                  {phone}
                </a>
              </div>

              {email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-gold shrink-0" />
                  <a href={`mailto:${email}`} className="text-zinc-300 hover:text-gold transition-colors break-all">
                    {email}
                  </a>
                </div>
              )}
            </div>

            <div className="pt-1">
              <a
                href={shopMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-gold hover:text-white transition-colors group font-medium"
              >
                <span>View on Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
            </div>
          </div>

        </div>

        {/* Bottom Bar: Copyright, Global Tech Software House Credit & Guarantees */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p className="text-center md:text-left">
            &copy; {new Date().getFullYear()} <span className="text-zinc-300 font-medium">Ameer Perfumes</span>. All Rights Reserved.
          </p>

          {/* Clean Global Tech Software House Credit with Official Phone */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 sm:gap-2 text-zinc-400 text-center">
            <span>Developed by</span>
            <a
              href="https://globaltechpk.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white hover:text-gold font-medium transition-colors underline-offset-4 hover:underline"
            >
              Global Tech Software House
            </a>
            <span className="text-zinc-600">&middot;</span>
            <a
              href="tel:03160913250"
              className="text-gold hover:text-white transition-colors font-medium"
              title="Call Global Tech at 03160913250"
            >
              0316 0913250
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 text-[11px] text-zinc-500 text-center">
            <span>Cash on Delivery</span>
            <span>&bull;</span>
            <span>Bank Transfer</span>
            <span>&bull;</span>
            <span className="text-zinc-400">100% Authentic</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
