import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import NavSpark from "@/components/NavSpark";

export const metadata: Metadata = {
  title: "WarmMatch",
  description: "No es una lista de leads: WarmMatch te dice con quién sentarte en el evento según la probabilidad comercial real.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#141413" },
  ],
};

const MODULOS = [
  { href: "/#perfil", label: "Mi perfil" },
  { href: "/sala", label: "Mi sala" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="nav">
          <Link href="/" className="marca">WarmMatch</Link>
          <nav aria-label="Principal">{MODULOS.map((m) => <Link key={m.href} href={m.href}>{m.label}</Link>)}<NavSpark /></nav>
        </header>
        {children}
        <footer className="pie-global">
          <Link href="/organizador">¿Organizas un evento?</Link>
        </footer>
      </body>
    </html>
  );
}
