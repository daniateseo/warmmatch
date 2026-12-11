"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import NavSpark from "@/components/NavSpark";
import ModeToggle from "./ModeToggle";
import LangToggle from "./LangToggle";
import { PulseMark } from "./Brand";

export function SiteNav() {
  const t = useT("common");
  return (
    <header className="nav">
      <Link href="/" className="marca" aria-label={t("nav.home")}><PulseMark size={26} /><span>WarmMatch</span></Link>
      <nav aria-label={t("nav.label")}>
        <Link href="/#how">{t("nav.how")}</Link>
        <Link href="/room">{t("nav.room")}</Link>
        <NavSpark />
        <Link href="/network">{t("nav.network")}</Link>
      </nav>
      <div className="nav-tools">
        <ModeToggle />
        <LangToggle />
      </div>
    </header>
  );
}

export function SiteFooter() {
  const t = useT("common");
  return (
    <footer className="pie-global">
      <span>{t("footer.built")}</span>
      <Link href="/organizador">{t("footer.organizers")}</Link>
      <Link href="/room/live">{t("footer.live")}</Link>
      <Link href="/estado">{t("footer.status")}</Link>
    </footer>
  );
}
