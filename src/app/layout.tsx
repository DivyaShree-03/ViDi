import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const notoSans = localFont({
  src: "./fonts/noto-sans-latin-wght.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-noto-sans",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

const notoSansTamil = localFont({
  src: "./fonts/noto-sans-tamil-wght.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-noto-sans-tamil",
  fallback: ["Noto Sans Tamil", "Latha", "system-ui", "sans-serif"],
});

const notoSansDevanagari = localFont({
  src: "./fonts/noto-sans-devanagari-wght.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-noto-sans-devanagari",
  fallback: ["Noto Sans Devanagari", "Kohinoor Devanagari", "Mangal", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: "ViDi · Morning Shift Coverage",
  description: "Voice workforce shift reporting for Demo shop",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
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
      className={`${notoSans.variable} ${notoSansTamil.variable} ${notoSansDevanagari.variable}`}
    >
      <body className="min-h-dvh bg-[#FAF8F5] text-[#24262B] antialiased">
        {children}
      </body>
    </html>
  );
}
