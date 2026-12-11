import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "WarmMatch",
  description: "Con quién hablar en un evento, según su potencial comercial.",
};

const MODULOS = [
  { href: "/", label: "Inicio" },
  { href: "/sala", label: "WarmMatch" },
  { href: "/oportunidades", label: "Oportunidades" },
  { href: "/recomienda", label: "Recomienda y gana" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="nav">
          <Link href="/" className="marca">WarmMatch</Link>
          <nav>{MODULOS.map((m) => <Link key={m.href} href={m.href}>{m.label}</Link>)}</nav>
        </header>
        {children}
      </body>
    </html>
  );
}
