"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRoom, useLocalSet } from "./useRoom";
import type { Match } from "@/components/sala/sala-utils";
import { iniciales } from "@/components/sala/sala-utils";
import { level, setMode } from "@/lib/mode";
import { label, labelList } from "@/lib/labels";
import { useLang, useT } from "@/lib/i18n";
import { Gauge, HeartNodes, PulseLine, Temp } from "@/components/brand/Brand";
import SparkCliente from "@/components/spark/SparkCliente";
import s from "./room.module.css";

const UP_NEXT = 9;

export default function RoomClient() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "spark" ? "spark" : "business";
  const room = useRoom();
  const tc = useT("room");
  const sparkOn = !!room.evento?.spark_activo;

  // The skin follows the tab.
  useEffect(() => { setMode(tab); }, [tab]);

  const go = (t: "business" | "spark") => router.replace(t === "spark" ? "/room?tab=spark" : "/room", { scroll: false });

  return (
    <>
      {sparkOn && (
        <div className={s.tabsBar}>
          <div className={s.tabs} role="tablist" aria-label={tc("tabs.label")}>
            <button role="tab" aria-selected={tab === "business"} onClick={() => go("business")}>Business</button>
            <button role="tab" aria-selected={tab === "spark"} onClick={() => go("spark")}><HeartNodes size={16} /> Spark</button>
          </div>
        </div>
      )}
      {tab === "spark" && sparkOn ? <SparkCliente /> : <BusinessRoom room={room} sparkOn={sparkOn} fresh={params.get("fresh") === "1"} />}
    </>
  );
}

function BusinessRoom({ room, sparkOn, fresh }: { room: ReturnType<typeof useRoom>; sparkOn: boolean; fresh: boolean }) {
  const { perfil, evento, ranking, people, pending, applyPending, loading, error, live, eventId } = room;
  const t = useT("room");
  const tcommon = useT("common");
  const lang = useLang();
  const en = (v: string) => label(v, lang);
  const [reading, setReading] = useState(fresh);
  const [hotOnly, setHotOnly] = useState(false);
  const [sameCity, setSameCity] = useState(false);
  const [industry, setIndustry] = useState("");
  const [showCool, setShowCool] = useState(false);
  const [open, setOpen] = useState<Match | null>(null);
  const [toast, setToast] = useState("");
  const [met, toggleMet] = useLocalSet(eventId ? `warmmatch:met:${eventId}` : null);
  const [saved, toggleSaved] = useLocalSet(eventId ? `warmmatch:saved:${eventId}` : null);

  useEffect(() => { if (!reading) return; const t = setTimeout(() => setReading(false), 2600); return () => clearTimeout(t); }, [reading]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2600); return () => clearTimeout(t); }, [toast]);

  const industries = useMemo(() => [...new Set(ranking.map((m) => m.asistente.industria).filter(Boolean))].sort(), [ranking]);
  const filtered = useMemo(() => ranking.filter((m) =>
    (!hotOnly || m.score.total >= 70) && (!sameCity || m.asistente.ciudad === perfil?.ciudad) && (!industry || m.asistente.industria === industry),
  ), [ranking, hotOnly, sameCity, industry, perfil]);
  const hot = ranking.filter((m) => level(m.score.total) === "hot").length;
  const warm = ranking.filter((m) => level(m.score.total) === "warm").length;
  const top = filtered[0];
  const afterTop = filtered.slice(1);
  const rest = afterTop.filter((m) => level(m.score.total) !== "cool").slice(0, UP_NEXT);
  const cool = afterTop.filter((m) => !rest.includes(m));

  if (perfil === undefined) return <main className={s.main} aria-busy="true"><p className={s.muted}>{t("loading")}</p></main>;

  if (perfil === null) {
    return (
      <main className={s.main}>
        <section className={s.empty}>
          <p className={s.eyebrow}>{t("noProfile.eyebrow")}</p>
          <h1 className={s.h1}>{t("noProfile.title")}</h1>
          <p className={s.lead}>{t("noProfile.lead")}</p>
          <Link href="/#perfil" className={s.btnPrimary}>{t("noProfile.cta")}</Link>
        </section>
      </main>
    );
  }

  if (reading || (loading && fresh)) {
    return (
      <main className={s.reading} aria-busy="true">
        <PulseLine className={s.readingPulse} />
        <ReadingText people={people} />
      </main>
    );
  }

  return (
    <main className={s.main}>
      <header className={s.top}>
        <p className={s.liveRow}>
          <span className={`${s.liveDot} ${live === "live" ? s.on : ""}`} aria-hidden="true" />
          <span className={s.mono}>{t(live === "live" ? "live.on" : live === "offline" ? "live.off" : "live.connecting")}</span>
          <span className={s.muted}>· {t("people", { n: people })}{evento?.nombre ? ` · ${evento.nombre}` : ""}</span>
        </p>
        <h1 className={s.h1}>{t("title.a")} <span className="serif">{t("title.b")}</span></h1>
        <p className={s.summary}>{t("summary", { hot, warm })}</p>
      </header>

      {error && <p className={s.error} role="alert">{t("error", { msg: error })}</p>}
      {live === "offline" && <p className={s.notice}>{tcommon("offline")}</p>}

      <div className={s.filters} role="group" aria-label={t("filters")}>
        <button className={s.chip} aria-pressed={hotOnly} onClick={() => setHotOnly((v) => !v)}>{t("filter.hot")}</button>
        <button className={s.chip} aria-pressed={sameCity} onClick={() => setSameCity((v) => !v)}>{t("filter.city")}</button>
        <label className={s.selectWrap}>
          <span className="sr-only">{t("filter.industry")}</span>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)} aria-label={t("filter.industry")}>
            <option value="">{t("filter.allIndustries")}</option>
            {industries.map((i) => <option key={i} value={i}>{en(i)}</option>)}
          </select>
        </label>
      </div>

      {!loading && !error && ranking.length === 0 && (
        <p className={s.notice}>{t("empty.early")}</p>
      )}
      {ranking.length > 0 && filtered.length === 0 && (
        <p className={s.notice}>{t("empty.filters")} <button className={s.link} onClick={() => { setHotOnly(false); setSameCity(false); setIndustry(""); }}>{t("empty.clear")}</button></p>
      )}
      {ranking.length > 0 && hot === 0 && filtered.length > 0 && !hotOnly && (
        <p className={s.notice}>{t("empty.noHot")}</p>
      )}

      {top && (
        <article className={s.hero} aria-labelledby="top-name">
          <p className={s.eyebrow}>{t("hero.eyebrow")}{met.has(top.asistente.id) ? ` · ${t("hero.met")}` : ""}</p>
          <div className={s.heroBody}>
            <div className={s.heroWho}>
              <span className={s.avatarBig} aria-hidden="true">{iniciales(top.asistente.nombre)}</span>
              <div>
                <h2 id="top-name" className={s.heroName}>{top.asistente.nombre}</h2>
                <p className={s.muted}>{[top.asistente.cargo, top.asistente.empresa].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <Gauge value={top.score.total} size={170} />
          </div>
          <p className={s.reason}>{top.score.razones[0]}.</p>
          <div className={s.heroActions}>
            <button className={s.btnPrimary} onClick={() => setOpen(top)}>{t("hero.why", { n: top.score.total })}</button>
            <button className={s.btnGhost} onClick={() => { toggleMet(top.asistente.id, true); setToast(t("toast.met")); }}>
              {met.has(top.asistente.id) ? t("met.done") : t("met")}
            </button>
          </div>
        </article>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="up-next">
          <h2 id="up-next" className={s.h2}>{t("upNext")}</h2>
          <ol className={s.list}>
            {rest.map((m) => <Row key={m.asistente.id} m={m} pos={ranking.indexOf(m) + 1} met={met.has(m.asistente.id)} saved={saved.has(m.asistente.id)} onOpen={() => setOpen(m)} />)}
          </ol>
        </section>
      )}

      {cool.length > 0 && (
        <section className={s.coolSec}>
          <button className={s.link} aria-expanded={showCool} onClick={() => setShowCool((v) => !v)}>
            {showCool ? t("cool.hide") : t("cool.show", { n: cool.length })}
          </button>
          {showCool && (
            <ol className={s.list}>
              {cool.map((m) => <Row key={m.asistente.id} m={m} pos={ranking.indexOf(m) + 1} met={met.has(m.asistente.id)} saved={saved.has(m.asistente.id)} onOpen={() => setOpen(m)} />)}
            </ol>
          )}
        </section>
      )}

      {sparkOn && (
        <aside className="spark-teaser">
          <p className="spark-teaser-eyebrow">{t("spark.eyebrow")}</p>
          <p className="spark-teaser-titulo">{t("spark.title")} <span>Spark.</span></p>
          <p className="spark-teaser-texto">{t("spark.text")}</p>
          <Link href="/room?tab=spark" className="spark-teaser-btn">{t("spark.cta")}</Link>
        </aside>
      )}

      <div className={s.tonight}>
        <span><span className={s.mono}>{t("tonight.label")}</span> {t("tonight.stats", { met: met.size, saved: saved.size })}</span>
        <Link href="/network">{t("tonight.link")}</Link>
      </div>

      {pending.length > 0 && (
        <button className={`toast ${s.toastBtn}`} onClick={applyPending} aria-live="polite">
          {pending.length === 1 ? t("pending.one") : t("pending.many", { n: pending.length })}
        </button>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}

      {open && (
        <PersonSheet
          m={open}
          met={met.has(open.asistente.id)}
          saved={saved.has(open.asistente.id)}
          onMet={() => { toggleMet(open.asistente.id, true); setToast(t("toast.met")); }}
          onSave={() => { const was = saved.has(open.asistente.id); toggleSaved(open.asistente.id); if (!was) setToast(t("toast.saved")); }}
          onCopy={() => setToast(t("toast.copied"))}
          onClose={() => setOpen(null)}
        />
      )}
    </main>
  );
}

function ReadingText({ people }: { people: number }) {
  const t = useT("room");
  const steps = [people === 1 ? t("reading.scanOne") : t("reading.scan", { n: people }), t("reading.match"), t("reading.ready")];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((v) => Math.min(v + 1, steps.length - 1)), 850); return () => clearInterval(t); }, [steps.length]);
  return <p className={s.readingText} role="status">{steps[i]}</p>;
}

function Row({ m, pos, met, saved, onOpen }: { m: Match; pos: number; met: boolean; saved: boolean; onOpen: () => void }) {
  const t = useT("room");
  const lang = useLang();
  const a = m.asistente;
  return (
    <li>
      <button className={s.row} onClick={onOpen} aria-label={t("row.aria", { name: a.nombre, n: m.score.total })}>
        <span className={s.pos}>{String(pos).padStart(2, "0")}</span>
        <span className={s.avatar} aria-hidden="true">{iniciales(a.nombre)}</span>
        <span className={s.rowWho}>
          <span className={s.rowName}>{a.nombre}{met && <span className={s.tag}>{t("hero.met")}</span>}{saved && <span className={s.tag}>★</span>}</span>
          <span className={s.rowMeta}>{[label(a.industria, lang), a.empresa].filter(Boolean).join(" · ")}</span>
          <span className={s.rowReason}>{m.score.razones[0]}</span>
        </span>
        <Temp value={m.score.total} />
      </button>
    </li>
  );
}


function PersonSheet({ m, met, saved, onMet, onSave, onCopy, onClose }: {
  m: Match; met: boolean; saved: boolean; onMet: () => void; onSave: () => void; onCopy: () => void; onClose: () => void;
}) {
  const t = useT("room");
  const ts = useT("score");
  const lang = useLang();
  const a = m.asistente;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);
  const copy = async () => { try { await navigator.clipboard.writeText(m.score.rompehielo.replace(/^"|"$/g, "")); onCopy(); } catch { /* ignore */ } };
  return (
    <div className={s.scrim} onClick={onClose}>
      <div className={s.sheet} role="dialog" aria-modal="true" aria-labelledby="sheet-name" onClick={(e) => e.stopPropagation()}>
        <button className={s.close} onClick={onClose} aria-label={t("sheet.close")} autoFocus>✕</button>
        <div className={s.sheetHead}>
          <span className={s.avatarBig} aria-hidden="true">{iniciales(a.nombre)}</span>
          <div>
            <h2 id="sheet-name" className={s.heroName}>{a.nombre}</h2>
            <p className={s.muted}>{[a.cargo, a.empresa].filter(Boolean).join(" · ")}</p>
          </div>
          <Temp value={m.score.total} big />
        </div>

        <h3 className={s.h3}>{t("sheet.why", { n: m.score.total })}</h3>
        <ul className={s.bars}>
          {m.score.factores.map((f) => (
            <li key={f.clave}>
              <span className={s.barLabel}>{ts(`factor.${f.clave}`)}</span>
              <span className={s.barTrack} aria-hidden="true"><span className={s.barFill} style={{ width: `${(f.puntos / f.max) * 100}%` }} /></span>
              <span className={s.barVal}>{f.puntos}/{f.max}</span>
              <span className={s.barWhy}>{f.razon}</span>
            </li>
          ))}
        </ul>

        <h3 className={s.h3}>{t("sheet.ice")}</h3>
        <blockquote className={s.quote}>{m.score.rompehielo}</blockquote>
        <button className={s.btnGhost} onClick={copy}>{t("sheet.copy")}</button>

        <div className={s.chipsRow}>
          <div><h3 className={s.h3}>{t("sheet.offer")}</h3><p className={s.muted}>{labelList(a.servicios, lang) || "—"}</p></div>
          <div><h3 className={s.h3}>{t("sheet.need")}</h3><p className={s.muted}>{labelList(a.necesidades, lang) || "—"}</p></div>
        </div>

        <div className={s.sheetActions}>
          <button className={s.btnPrimary} onClick={onMet} disabled={met}>{met ? t("met.done") : t("met")}</button>
          <button className={s.btnGhost} onClick={onSave}>{saved ? t("sheet.saved") : t("sheet.save")}</button>
        </div>
      </div>
    </div>
  );
}
