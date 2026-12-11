"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { readMode, setMode, useMode } from "@/lib/mode";
import { Gauge, PulseLine } from "@/components/brand/Brand";
import ModeToggle from "@/components/brand/ModeToggle";
import AtajoPerfil from "./AtajoPerfil";
import { prefersReducedMotion } from "@/components/landing/Reveal";
import s from "@/components/landing/landing.module.css";

const FLIP_KEY = "warmmatch:landing-flip";
const GAUGE_TARGET = 91;

/** Landing hero: the Business | Spark toggle swaps skin and copy live. */
export default function Hero() {
  const t = useT("landing");
  const [mode] = useMode();
  const deg = useCountUp(GAUGE_TARGET);
  const stopFlip = useAutoFlip();

  return (
    <section className={s.hero} aria-labelledby="hero-title">
      <PulseLine className={s.heroPulse} />
      <div className={s.heroInner}>
        <AtajoPerfil />
        <div className={s.toggleRow} onPointerDownCapture={stopFlip} onKeyDownCapture={stopFlip}>
          <ModeToggle big />
        </div>
        <div className={s.heroGrid}>
          <div className={s.heroCopy}>
            <p className={s.eyebrow}><span className={s.liveDot} aria-hidden="true" />{t("hero.eyebrow")}</p>
            <h1 id="hero-title" className={s.h1}>
              <span className={s.h1Lead}>{t("hero.h1.lead")}</span>{" "}
              <span key={mode} className={s.swap}>
                {t(`hero.h1.${mode}`)} <span className="serif">{t(`hero.h1.${mode}.em`)}</span>
              </span>
            </h1>
            <p key={`sub-${mode}`} className={`${s.lead} ${s.swap}`}>{t(`hero.sub.${mode}`)}</p>
            <div className={s.ctas}>
              <a href="#perfil" className={s.btnPrimary}>{t(`hero.cta.${mode}`)}</a>
              <a href="#how" className={s.btnGhost}>{t("hero.how")}</a>
            </div>
          </div>
          <div className={s.heroGauge}>
            <Gauge value={deg} size={280} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Counts from 0 to `target` once on load (instant under reduced motion). */
function useCountUp(target: number) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) { setV(target); return; }
    let raf = 0;
    const start = performance.now() + 500;
    const dur = 1600;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / dur));
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}

/**
 * First visit of the session: Business → Spark (1.5s) → back to Business, once.
 * Skipped under reduced motion or if the saved mode is already Spark. Any touch on the toggle cancels it.
 */
function useAutoFlip() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  useEffect(() => {
    if (prefersReducedMotion()) return;
    try { if (sessionStorage.getItem(FLIP_KEY)) return; } catch { return; }
    if (readMode() !== "business") return;
    timers.current = [
      setTimeout(() => {
        try { sessionStorage.setItem(FLIP_KEY, "1"); } catch { /* private mode */ }
        setMode("spark");
      }, 1400),
      setTimeout(() => setMode("business"), 2900),
    ];
    return clear;
  }, []);

  return () => {
    if (!timers.current.length) return;
    clear();
    try { sessionStorage.setItem(FLIP_KEY, "1"); } catch { /* private mode */ }
  };
}
