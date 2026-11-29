import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ravi · Worker Shift Screen",
  description: "Voice workforce shift reporting for Demo shop",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ta">
      <body className="min-h-dvh bg-slate-100 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
