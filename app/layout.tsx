import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import NavSpark from "@/components/NavSpark";

export const metadata: Metadata = {
  title: "WarmMatch",
  description: "No es una lista de leads: WarmMatch te dice con quién sentarte en el evento según la probabilidad comercial real.",
};

const MODULOS = [
  { href: "/#perfil", label: "Mi perfil" },
  { href: "/sala", label: "Mi sala" },
  { href: "/organizador", label: "Organizadores" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="nav">
          <Link href="/" className="marca">WarmMatch</Link>
          <nav>{MODULOS.map((m) => <Link key={m.href} href={m.href}>{m.label}</Link>)}<NavSpark /></nav>
        </header>
        {children}
      </body>
    </html>
  );
}
