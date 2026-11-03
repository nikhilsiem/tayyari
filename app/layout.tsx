import DebugOverlay from "@/components/DebugOverlay";
import type { Metadata, Viewport } from "next";
import {
  Noto_Sans,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Kannada,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
} from "next/font/google";
import SWRegister from "@/components/SWRegister";
import { THEME_BOOT } from "@/lib/ui/theme-boot";
import "./globals.css";

// Latin is preloaded; Indic families load on demand via unicode-range when their script appears.
const noto = Noto_Sans({ subsets: ["latin"], variable: "--font-noto", display: "swap" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", display: "swap", preload: false });
const beng = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-beng", display: "swap", preload: false });
const taml = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-taml", display: "swap", preload: false });
const telu = Noto_Sans_Telugu({ subsets: ["telugu"], variable: "--font-telu", display: "swap", preload: false });
const knda = Noto_Sans_Kannada({ subsets: ["kannada"], variable: "--font-knda", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Tayyari — Vigya, your AI tutor",
  description: "Ask doubts by voice in your language. JEE, NEET and Class 9–12.",
  manifest: "/manifest.webmanifest",
  applicationName: "Tayyari",
  appleWebApp: { capable: true, title: "Tayyari", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8f1" },
    { media: "(prefers-color-scheme: dark)", color: "#131110" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts = [noto, deva, beng, taml, telu, knda].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={fonts} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body className="min-h-dvh antialiased">
        {children}
        <DebugOverlay />
        <SWRegister />
      </body>
    </html>
  );
}
