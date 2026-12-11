import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { SiteFooter, SiteNav } from "@/components/brand/SiteChrome";
import { LANG_SCRIPT } from "@/lib/i18n/core";

const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-grotesk", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-jbmono", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-serif-it", display: "swap" });

export const metadata: Metadata = {
  title: "WarmMatch — No more cold intros.",
  description: "Answer 7 questions. WarmMatch reads the room and tells you who to meet tonight, and why. Business, Spark, or both.",
};

export const viewport: Viewport = { themeColor: "#0E0E12" };

/** Applies the saved mode before first paint, so the page never flashes the wrong skin. */
const MODE_SCRIPT = `try{var m=localStorage.getItem("warmmatch:mode");document.documentElement.dataset.mode=m==="spark"?"spark":"business"}catch(e){document.documentElement.dataset.mode="business"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-mode="business" className={`${grotesk.variable} ${mono.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT + LANG_SCRIPT }} />
      </head>
      <body>
        <SiteNav />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
