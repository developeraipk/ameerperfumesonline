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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-gold/20 selection:text-gold-dark">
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
