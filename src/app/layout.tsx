import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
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
