"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { useMode } from "@/lib/mode";
import { HeartNodes, Temp } from "@/components/brand/Brand";
import { Reveal } from "./Reveal";
import s from "./landing.module.css";

export function Problem() {
  const t = useT("landing");
  const [mode] = useMode();
  return (
    <section className={`${s.section} ${s.problem}`} aria-labelledby="problem-title">
      <Reveal>
        <h2 id="problem-title" key={mode} className={`${s.h2} ${s.swap}`}>
          {t(`problem.h2.${mode}`)} <span className="serif">{t(`problem.h2.${mode}.em`)}</span>
        </h2>
        <p key={`p-${mode}`} className={`${s.big} ${s.swap}`}>{t(`problem.text.${mode}`)}</p>
      </Reveal>
    </section>
  );
}

export function How() {
  const t = useT("landing");
  const [mode] = useMode();
  return (
    <section id="how" className={s.section} aria-labelledby="how-title">
      <Reveal>
        <p className={s.eyebrow}>{t("how.eyebrow")}</p>
        <h2 id="how-title" className={s.h2}>{t("how.h2")}</h2>
      </Reveal>
      <ol className={s.steps}>
        {[1, 2, 3].map((n, i) => (
          <li key={n}>
            <Reveal delay={i * 120} className={s.step}>
              <span className={s.stepNum} aria-hidden="true">0{n}</span>
              <p key={mode} className={s.swap}>{t(`how.${n}.${mode}`)}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Modes() {
  const t = useT("landing");
  const tc = useT("common");
  const [mode, setMode] = useMode();
  return (
    <section className={s.section} aria-labelledby="modes-title">
      <Reveal>
        <h2 id="modes-title" className={s.h2}>{t("modes.h2")}</h2>
        <p className={s.lead}>{t("modes.text")}</p>
      </Reveal>
      <Reveal>
        <div className={s.modes} role="group" aria-label={tc("mode.label")}>
          <button type="button" className={`${s.modeCard} ${s.modeBiz} ${mode === "business" ? s.modeActive : ""}`}
            aria-pressed={mode === "business"} onClick={() => setMode("business")}>
            <strong>{t("modes.business.title")}</strong>
            <span>{t("modes.business.text")}</span>
          </button>
          <span className={s.modeHeart} aria-hidden="true"><HeartNodes size={28} /></span>
          <button type="button" className={`${s.modeCard} ${s.modeSpark} ${mode === "spark" ? s.modeActive : ""}`}
            aria-pressed={mode === "spark"} onClick={() => setMode("spark")}>
            <strong>{t("modes.spark.title")}</strong>
            <span>{t("modes.spark.text")}</span>
          </button>
          <div className={`${s.modeCard} ${s.modeWarm}`}>
            <strong>{t("modes.warm.title")}</strong>
            <span>{t("modes.warm.text")}</span>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/** Static demo of The Room (fictional people). */
export function RoomLive() {
  const t = useT("landing");
  const [mode] = useMode();
  const rows = mode === "spark"
    ? [["demo.spark.bar", 84], ["demo.spark.stage", 79], ["demo.spark.table", 66]] as const
    : [["Carlos Ruiz", 84], ["María Torres", 79], ["Diego Paz", 66]] as const;
  return (
    <section className={s.section} aria-labelledby="room-title">
      <div className={s.split}>
        <Reveal>
          <h2 id="room-title" className={s.h2}>{t("room.h2")} <span className="serif">{t("room.h2.em")}</span></h2>
          <p key={mode} className={`${s.lead} ${s.swap}`}>{t(`room.text.${mode}`)}</p>
          <a href="#perfil" className={s.btnPrimary}>{t("room.cta")}</a>
        </Reveal>
        <Reveal>
          <div className={s.phone} role="img" aria-label={t("demo.aria")}>
            <p className={s.demoHead}><span className={s.liveDot} aria-hidden="true" />{t("demo.live")} · {t("demo.people", { n: 142 })}</p>
            <div className={s.demoHero}>
              <p className={s.eyebrow}>{t(mode === "spark" ? "demo.spark.eyebrow" : "demo.biz.eyebrow")}</p>
              <p className={s.demoName}>{mode === "spark" ? "Ana" : "Ana López"} <Temp value={91} /></p>
              <p className={s.demoReason}>{t(mode === "spark" ? "demo.spark.reason" : "demo.biz.reason")}</p>
            </div>
            <ul className={s.demoList}>
              {rows.map(([name, d]) => (
                <li key={name} className={s.demoRow}><span>{mode === "spark" ? t(name) : name}</span><Temp value={d} /></li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Network() {
  const t = useT("landing");
  return (
    <section className={s.section} aria-labelledby="network-title">
      <div className={s.split}>
        <Reveal>
          <p className={s.eyebrow}>{t("network.eyebrow")}</p>
          <h2 id="network-title" className={s.h2}>{t("network.h2")}</h2>
          <p className={s.lead}>{t("network.text")}</p>
          <Link href="/network" className={s.btnGhost}>{t("network.link")}</Link>
        </Reveal>
        <Reveal>
          <div className={s.card}>
            <p className={s.eyebrow}>{t("network.opps")}</p>
            <ul className={s.demoList}>
              {([["network.opp.1", 82], ["network.opp.2", 76], ["network.opp.3", 58]] as const).map(([k, d]) => (
                <li key={k} className={s.demoRow}><span>{t(k)}</span><Temp value={d} /></li>
              ))}
            </ul>
          </div>
          <div className={`${s.card} ${s.referCard}`}>
            <strong>{t("network.refer.title")}</strong>
            <p>{t("network.refer.text")}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const COLS = ["linkedin", "badge", "dating", "us"] as const;
const ROWS = ["when", "who", "both", "privacy"] as const;

export function Why() {
  const t = useT("landing");
  return (
    <section className={s.section} aria-labelledby="why-title">
      <Reveal>
        <h2 id="why-title" className={s.h2}>{t("why.h2")}</h2>
        <div className={s.tableWrap} role="region" aria-label={t("why.scroll")} tabIndex={0}>
          <table className={s.table}>
            <caption className="sr-only">{t("why.caption")}</caption>
            <thead>
              <tr>
                <td />
                {COLS.map((c) => <th key={c} scope="col" className={c === "us" ? s.us : ""}>{t(`why.col.${c}`)}</th>)}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r}>
                  <th scope="row">{t(`why.row.${r}`)}</th>
                  {COLS.map((c) => <td key={c} className={c === "us" ? s.us : ""}>{t(`why.${r}.${c}`)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>
      <Reveal className={s.close}>
        <p className={s.tagline}>{t("close.a")}<span className="serif">{t("close.em")}</span>{t("close.b")}</p>
        <div className={s.ctas}>
          {/* Placeholder: voting link not defined yet. */}
          <a href="#perfil" className={s.btnPrimary}>{t("close.vote")}</a>
          <a href="#perfil" className={s.btnGhost}>{t("close.try")}</a>
        </div>
      </Reveal>
    </section>
  );
}
