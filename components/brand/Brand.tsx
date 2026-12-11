"use client";
/* WarmMatch brand primitives: Pulse line, Heart of nodes, Temperature gauge. Pure SVG, no client JS. */
import s from "./brand.module.css";
import { level } from "@/lib/mode";
import { useT } from "@/lib/i18n";

/** ECG heartbeat that turns into a growth curve. Used as logo mark. */
export function PulseMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M2 18h6l3-7 4 14 3-9 2 4h3l7-12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="30" cy="8" r="2" fill="currentColor" />
    </svg>
  );
}

/** Full-width animated pulse line: heartbeat on the left, rising chart on the right. */
export function PulseLine({ className = "", animate = true }: { className?: string; animate?: boolean }) {
  return (
    <svg className={`${s.pulse} ${animate ? s.pulseAnim : ""} ${className}`} viewBox="0 0 1200 120" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wm-pulse" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.15" />
          <stop offset="0.45" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--spark)" />
        </linearGradient>
      </defs>
      <path
        pathLength={1}
        d="M0 80 H260 l20 -40 l26 78 l22 -96 l20 70 l14 -12 H520 l18 -30 l22 56 l18 -40 H700 C800 80 860 70 920 56 S1060 24 1200 8"
        stroke="url(#wm-pulse)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Two network nodes that meet as a heart. Spark icon and brand symbol. */
export function HeartNodes({ size = 20, filled = false }: { size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 20.5 4.2 12.7a4.6 4.6 0 0 1 6.5-6.5L12 7.5l1.3-1.3a4.6 4.6 0 0 1 6.5 6.5L12 20.5Z"
        fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"
      />
      <circle cx="7.5" cy="9.5" r="1.6" fill="currentColor" />
      <circle cx="16.5" cy="9.5" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** 180° temperature gauge with the degrees in mono. */
export function Gauge({ value, size = 180, label }: { value: number; size?: number; label?: string }) {
  const t = useT("common");
  const v = Math.max(0, Math.min(100, value));
  const lv = level(v);
  const angle = Math.PI * (1 - v / 100);
  const r = 80, cx = 100, cy = 96;
  const nx = cx + r * Math.cos(angle), ny = cy - r * Math.sin(angle);
  return (
    <figure className={s.gauge} style={{ width: size }} aria-label={t("deg.aria", { n: Math.round(v), level: t(`level.${lv}`) })}>
      <svg viewBox="0 0 200 110" aria-hidden="true">
        <defs>
          <linearGradient id="wm-gauge" x1="0" x2="1">
            <stop offset="0" stopColor="#A1A1AA" />
            <stop offset="0.5" stopColor="#E8A33D" />
            <stop offset="1" stopColor="var(--accent)" />
          </linearGradient>
        </defs>
        <path d="M20 96 A80 80 0 0 1 180 96" stroke="var(--line)" strokeWidth="10" strokeLinecap="round" fill="none" />
        <path d="M20 96 A80 80 0 0 1 180 96" stroke="url(#wm-gauge)" strokeWidth="10" strokeLinecap="round" fill="none"
          pathLength={100} strokeDasharray={`${v} 100`} />
        <circle cx={nx} cy={ny} r="7" fill="var(--bg)" stroke="var(--fg)" strokeWidth="3" />
      </svg>
      <figcaption className={s.gaugeVal}>
        <span className={s.deg}>{Math.round(v)}°</span>
        <span className={`lvl ${lv}`}>{label ?? t(`level.${lv}`)}</span>
      </figcaption>
    </figure>
  );
}

/** Degrees + level badge inline. */
export function Temp({ value, big = false }: { value: number; big?: boolean }) {
  const t = useT("common");
  const lv = level(value);
  return (
    <span className={`${s.temp} ${big ? s.tempBig : ""}`}>
      <span className={s.tempDeg}>{Math.round(value)}°</span>
      <span className={`lvl ${lv}`}>{t(`level.${lv}`)}</span>
    </span>
  );
}
