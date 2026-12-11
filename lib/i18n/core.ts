import { DICTS, type Namespace } from "./dict";

/* Framework-free core (safe to import from server or lib code). Hooks live in ./index.tsx. */
export type Lang = "en" | "es";
export const LANGS: Lang[] = ["en", "es"];
export const LANG_KEY = "warmmatch:lang";
export const LANG_EVENT = "warmmatch:lang";
export type Vars = Record<string, string | number>;

function format(s: string, vars?: Vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Lookup with fallback to English, then to the key itself. */
export function tr(ns: Namespace, lang: Lang, key: string, vars?: Vars): string {
  const d = DICTS[ns] as { en: Record<string, string>; es: Record<string, string> };
  return format(d[lang]?.[key] ?? d.en[key] ?? key, vars);
}

/** Inline script for <head>: applies the saved language before first paint. */
export const LANG_SCRIPT = `try{var l=localStorage.getItem("${LANG_KEY}");document.documentElement.lang=l==="es"?"es":"en"}catch(e){}`;
