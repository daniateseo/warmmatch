import type { Metadata } from "next";
import Oportunidades from "@/components/oportunidades/Oportunidades";

export const metadata: Metadata = { title: "Your Network — WarmMatch" };

export default function NetworkPage() {
  return (
    <main style={{ maxWidth: 1080, margin: "0 auto", padding: "32px 20px 80px" }}>
      <p className="mono" style={{ color: "var(--accent-text)", fontSize: ".75rem", letterSpacing: ".1em", margin: "0 0 10px" }}>PREVIEW</p>
      <h1 style={{ fontSize: "clamp(2rem, 6vw, 3rem)", margin: "0 0 8px" }}>
        The event ends. <span className="serif" style={{ color: "var(--accent-text)" }}>Your network doesn&apos;t.</span>
      </h1>
      <p style={{ color: "var(--muted)", margin: "0 0 28px" }}>
        Every event leaves you a warmer network. · <a href="/recomienda" style={{ color: "var(--accent-text)" }}>Refer &amp; Earn →</a>
      </p>
      <Oportunidades />
    </main>
  );
}
