"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { useLang, useT } from "@/lib/i18n";
import { label } from "@/lib/labels";
import { Gauge, HeartNodes, PulseLine, PulseMark } from "@/components/brand/Brand";
import { industryCounts, roomStats, type ScoreCache } from "./stats";
import { useLiveRoom } from "./useLiveRoom";
import s from "./live.module.css";

const TICK_MS = 4000;
const JUST_JOINED_MS = 2 * 60 * 1000;
const MAX_HOT_MESSAGES = 5;
const MAX_BARS = 6;

/** Projected Live Screen. Aggregates only: never names, companies or aliases. */
export default function LiveScreen() {
  const t = useT("live");
  const lang = useLang();
  const { evento, people, joins, spark, loading, error, conn } = useLiveRoom();

  // Pairwise scoring, cached per attendee object so realtime changes only re-score what changed.
  const cache = useRef<ScoreCache>(new WeakMap());
  const stats = useMemo(() => roomStats(people, cache.current), [people]);
  const bars = useMemo(() => industryCounts(people).slice(0, MAX_BARS), [people]);
  const maxBar = bars[0]?.n ?? 1;

  // QR: /e/CODE pins the event and lands on /#perfil; without a code, straight to /#perfil.
  const [qr, setQr] = useState("");
  const [joinUrl, setJoinUrl] = useState("");
  useEffect(() => {
    const u = evento?.codigo ? `${window.location.origin}/e/${evento.codigo}` : `${window.location.origin}/#perfil`;
    setJoinUrl(u);
    QRCode.toString(u, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0E0E12", light: "#F5F3F0" } })
      .then(setQr).catch(() => setQr(""));
  }, [evento?.codigo]);

  // Ticker: rotates every 4s.
  const [tick, setTick] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => { setTick((x) => x + 1); setNow(Date.now()); }, TICK_MS);
    return () => clearInterval(id);
  }, []);
  const messages = useMemo(() => {
    const out: string[] = [];
    const recent = joins.filter((x) => now - x < JUST_JOINED_MS).length;
    if (recent > 0) out.push(recent === 1 ? t("ticker.joined.one") : t("ticker.joined.other", { n: recent }));
    const seen = new Set<string>();
    for (const p of stats.hotPairs) {
      const [a, b] = [label(p.a.industria, lang), label(p.b.industria, lang)].sort((x, y) => x.localeCompare(y));
      const k = `${a}|${b}`;
      if (!a || !b || seen.has(k)) continue;
      seen.add(k);
      out.push(t("ticker.hot", { a, b }));
      if (seen.size >= MAX_HOT_MESSAGES) break;
    }
    if (!out.length) out.push(t("ticker.idle"));
    return out;
  }, [joins, now, stats.hotPairs, lang, t]);
  const message = messages[tick % messages.length]!;

  // F toggles fullscreen; the page itself never scrolls.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "f" && e.key !== "F") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else document.documentElement.requestFullscreen?.().catch(() => {});
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, []);

  const hot = stats.hotPairs.length;
  const empty = !loading && stats.people < 2;

  return (
    <div className={s.screen}>
      <div className={s.stage}>
        <div className={s.bg} aria-hidden="true"><PulseLine animate={false} /></div>

        <header className={s.top}>
          <p className={s.brand}>
            <PulseMark size={28} />
            <span>WarmMatch</span>
            <span className={s.sep} aria-hidden="true">/</span>
            <span className={s.event}>{evento?.nombre || t("event.fallback")}</span>
          </p>
          <h1 className="sr-only">{t("title")}</h1>
          <p className={s.conn}>
            <span className={`${s.dot} ${conn === "live" ? s.dotOn : ""}`} aria-hidden="true" />
            <span className="mono">{t(`conn.${conn}`)}</span>
          </p>
          <p className="sr-only">{t("hint.fullscreen")}</p>
        </header>

        <section className={s.temp} aria-label={t("temp.aria", { n: stats.temperature })}>
          <p className={s.eyebrow}>{t("temp.title")}</p>
          <div className={s.gaugeBox}><Gauge value={stats.temperature} size={560} /></div>
          <p className={s.note}>{error ? t(error) : empty ? t("temp.empty") : t("temp.how")}</p>
        </section>

        <section className={s.mid}>
          <div className={s.counters}>
            <p className={s.counter}><span className={s.num}>{stats.people}</span><span className={s.cLabel}>{t("count.room")}</span></p>
            <p className={s.counter}><span className={`${s.num} ${s.numHot}`}>{hot}</span><span className={s.cLabel}>{hot === 1 ? t("count.hot.one") : t("count.hot.other")}</span></p>
          </div>

          {evento?.spark_activo && spark && (
            <p className={s.spark} aria-label={t("spark.aria", { sent: spark.sparks_sent, mutual: spark.mutual })}>
              <HeartNodes size={30} filled />
              <span aria-hidden="true">{t("spark.title")}: <span className="mono">{spark.sparks_sent}</span></span>
              <span className={s.sep} aria-hidden="true">·</span>
              <span aria-hidden="true">{t("spark.mutual")}: <span className="mono">{spark.mutual}</span></span>
            </p>
          )}

          <div className={s.bars}>
            <h2 className={s.eyebrow}>{t("bars.title")}</h2>
            {bars.length ? (
              <ul>
                {bars.map((b) => (
                  <li key={b.industry} aria-label={t("bars.aria", { industry: label(b.industry, lang), n: b.n })}>
                    <span className={s.barName} aria-hidden="true">{label(b.industry, lang)}</span>
                    <span className={s.barTrack} aria-hidden="true"><span className={s.barFill} style={{ width: `${(b.n / maxBar) * 100}%` }} /></span>
                    <span className={s.barNum} aria-hidden="true">{b.n}</span>
                  </li>
                ))}
              </ul>
            ) : <p className={s.note}>{t("bars.empty")}</p>}
          </div>
        </section>

        <aside className={s.join}>
          <div className={s.qr} role="img" aria-label={t("qr.aria")}
            dangerouslySetInnerHTML={qr ? { __html: qr } : undefined} />
          <p className={s.cta}>{t("qr.cta")}</p>
          {joinUrl && <p className={s.url}>{t("qr.or")} <span className="mono">{joinUrl.replace(/^https?:\/\//, "")}</span></p>}
        </aside>

        <footer className={s.ticker} aria-label={t("ticker.label")}>
          <span className={s.tickerTag}><span className={`${s.dot} ${s.dotOn}`} aria-hidden="true" />{t("conn.live")}</span>
          <p key={`${tick}-${message}`} className={s.tickerMsg}>{message}</p>
        </footer>
      </div>
    </div>
  );
}
