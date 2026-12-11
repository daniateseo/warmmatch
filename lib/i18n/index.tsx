"use client";
import { useCallback, useEffect, useState } from "react";
import type { Namespace } from "./dict";
import { LANG_EVENT, LANG_KEY, tr, type Lang, type Vars } from "./core";

export { tr, LANGS, LANG_SCRIPT, type Lang, type Vars } from "./core";

export function readLang(): Lang {
  if (typeof document === "undefined") return "en";
  return document.documentElement.lang === "es" ? "es" : "en";
}

export function setLang(l: Lang) {
  document.documentElement.lang = l;
  try { localStorage.setItem(LANG_KEY, l); } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: l }));
}

/** Current language, in sync across components. SSR renders English; the client switches after mount. */
export function useLang(): Lang {
  const [lang, set] = useState<Lang>("en");
  useEffect(() => {
    set(readLang());
    const on = (e: Event) => set((e as CustomEvent<Lang>).detail);
    window.addEventListener(LANG_EVENT, on);
    return () => window.removeEventListener(LANG_EVENT, on);
  }, []);
  return lang;
}

/** const t = useT("room"); t("hero.why", { n: 91 }) */
export function useT(ns: Namespace) {
  const lang = useLang();
  return useCallback((key: string, vars?: Vars) => tr(ns, lang, key, vars), [ns, lang]);
}
