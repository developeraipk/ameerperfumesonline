import type { Metadata, Viewport } from "next";
import { Cinzel, Plus_Jakarta_Sans, Cormorant_Garamond, Montserrat } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-modern",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || "https://ameerperfumes.pk"),
  title: "Ameer Perfumes | Luxury Fragrances Pakistan",
  description:
    "Discover exquisite, luxury perfumes and bespoke fragrances crafted with artisanal perfection. Experience luxury delivered across Pakistan.",
  keywords: [
    "luxury perfume pakistan",
    "fragrances",
    "ameer perfumes",
    "oud",
    "attar",
    "luxury scents",
    "perfume karachi lahore islamabad",
  ],
  authors: [{ name: "Ameer Perfumes" }],
  icons: {
    icon: "/icon.png",
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: "Ameer Perfumes | Luxury Fragrances Pakistan",
    description:
      "Discover exquisite, luxury perfumes and bespoke fragrances crafted with artisanal perfection. Experience luxury delivered across Pakistan.",
    images: [
      {
        url: "/images/logo.png",
        width: 314,
        height: 183,
        alt: "Ameer Perfumes Official Logo",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fafaf5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cinzel.variable} ${jakarta.variable} ${cormorant.variable} ${montserrat.variable} h-full antialiased font-sans`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const savedTheme = localStorage.getItem('ameer-theme');
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.add('light');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-gold/20 selection:text-gold-dark transition-colors duration-300">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "var(--background)",
              color: "var(--foreground)",
              border: "1px solid var(--border)",
            },
          }}
        />
      </body>
    </html>
  );
}
