"use client";
import { setLang, useLang } from "@/lib/i18n";

/** EN | ES switch. */
export default function LangToggle() {
  const lang = useLang();
  return (
    <div className="mode-toggle lang-toggle" role="group" aria-label="Language / Idioma">
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")} lang="en">EN</button>
      <button type="button" aria-pressed={lang === "es"} onClick={() => setLang("es")} lang="es">ES</button>
    </div>
  );
}
