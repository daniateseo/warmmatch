"use client";
import { useEffect, useState } from "react";

export type Mode = "business" | "spark";
const KEY = "warmmatch:mode";
const EVENT = "warmmatch:mode";

export function readMode(): Mode {
  if (typeof document === "undefined") return "business";
  return document.documentElement.dataset.mode === "spark" ? "spark" : "business";
}

/** Sets the skin for the whole app (tokens in globals.css react to data-mode). */
export function setMode(m: Mode) {
  document.documentElement.dataset.mode = m;
  try { localStorage.setItem(KEY, m); } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: m }));
}

/** Current mode, kept in sync across every component that uses it. */
export function useMode(): [Mode, (m: Mode) => void] {
  const [mode, set] = useState<Mode>("business");
  useEffect(() => {
    set(readMode());
    const on = (e: Event) => set((e as CustomEvent<Mode>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return [mode, setMode];
}

/** Temperature level, same thresholds as nivel() in scoring.ts. */
export function level(deg: number): "hot" | "warm" | "cool" {
  return deg >= 70 ? "hot" : deg >= 45 ? "warm" : "cool";
}
export const LEVEL_LABEL = { hot: "HOT", warm: "WARM", cool: "COOL" } as const;
