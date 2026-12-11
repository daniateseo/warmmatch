import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Space_Grotesk, JetBrains_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import NavSpark from "@/components/NavSpark";
import ModeToggle from "@/components/brand/ModeToggle";
import { PulseMark } from "@/components/brand/Brand";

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
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
      </head>
      <body>
        <header className="nav">
          <Link href="/" className="marca" aria-label="WarmMatch home"><PulseMark size={26} /><span>WarmMatch</span></Link>
          <nav aria-label="Main">
            <Link href="/#how">How it works</Link>
            <Link href="/room">The Room</Link>
            <NavSpark />
            <Link href="/network">Your Network</Link>
          </nav>
          <ModeToggle />
        </header>
        {children}
        <footer className="pie-global">
          <span>Built at Supabase Builder Day 2026</span>
          <Link href="/organizador">For organizers</Link>
          <Link href="/room/live">Live Screen</Link>
          <Link href="/estado">Status</Link>
        </footer>
      </body>
    </html>
  );
}
