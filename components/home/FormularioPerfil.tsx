"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { guardarPerfil, leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import { OPCIONES, type CicloCompra, type Presupuesto } from "@/lib/types";
import { eventoActual, type EventoActual } from "@/lib/evento-actual";
import { sparkActivo } from "@/lib/spark";
import { setMode } from "@/lib/mode";
import { useT } from "@/lib/i18n";
import { HeartNodes, PulseMark } from "@/components/brand/Brand";
import Chips from "./Chips";
import s from "./home.module.css";

type Borrador = {
  nombre: string;
  empresa: string;
  cargo: string;
  industria: string;
  servicios: string[];
  necesidades: string[];
  presupuesto: Presupuesto | "";
  ciclo_compra: CicloCompra | "";
  ciudad: string;
  asociaciones: string[];
  intereses: string[];
};

const VACIO: Borrador = {
  nombre: "", empresa: "", cargo: "", industria: "", servicios: [], necesidades: [],
  presupuesto: "", ciclo_compra: "", ciudad: "", asociaciones: [], intereses: [],
};

/** Error values are i18n keys in the "form" namespace, so they follow the language toggle. */
type Errores = Partial<Record<keyof Borrador, string>>;

/** Why the person came tonight. Stored for other screens (room, Spark) to read. */
export type Intent = "business" | "spark" | "warm";
const INTENT_KEY = "warmmatch:intent";
function leerIntent(): Intent | null {
  try {
    const v = localStorage.getItem(INTENT_KEY);
    return v === "business" || v === "spark" || v === "warm" ? v : null;
  } catch { return null; }
}
function guardarIntent(i: Intent) {
  try { localStorage.setItem(INTENT_KEY, i); } catch { /* private mode */ }
}

const PASOS = [1, 2, 3, 4, 5, 6] as const;
const TOTAL = PASOS.length;

function validarPaso(paso: number, b: Borrador): Errores {
  const e: Errores = {};
  if (paso === 0) {
    if (b.nombre.trim().length < 2) e.nombre = "err.name";
    if (!b.empresa.trim()) e.empresa = "err.company";
  }
  if (paso === 1) {
    if (!b.industria) e.industria = "err.industry";
    if (!b.ciudad) e.ciudad = "err.city";
  }
  if (paso === 2 && b.servicios.length === 0) e.servicios = "err.offer";
  if (paso === 3 && b.necesidades.length === 0) e.necesidades = "err.need";
  if (paso === 4) {
    if (!b.presupuesto) e.presupuesto = "err.budget";
    if (!b.ciclo_compra) e.ciclo_compra = "err.cycle";
  }
  return e;
}

const azar = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
const variosAzar = <T,>(xs: readonly T[], n: number): T[] => [...xs].sort(() => Math.random() - 0.5).slice(0, n);

/** Believable fake profile to try the app without filling the form (Builder Day). */
function perfilEjemplo(t: (k: string, v?: Record<string, string | number>) => string): Borrador {
  const servicios = variosAzar(OPCIONES.servicios, 2);
  const necesidades = variosAzar(OPCIONES.servicios.filter((x) => !servicios.includes(x)), 2);
  return {
    nombre: t("sample.guest", { n: 1000 + Math.floor(Math.random() * 9000) }),
    empresa: "Demo Builder Day",
    cargo: azar(t("sample.roles").split("|")),
    industria: azar(OPCIONES.industrias),
    servicios,
    necesidades,
    presupuesto: azar(OPCIONES.presupuestos),
    ciclo_compra: azar(OPCIONES.ciclos),
    ciudad: azar(OPCIONES.ciudades),
    asociaciones: variosAzar(OPCIONES.asociaciones, 1),
    intereses: variosAzar(OPCIONES.intereses, 2),
  };
}

function desdePerfil(p: MiPerfil): Borrador {
  return {
    nombre: p.nombre ?? "", empresa: p.empresa ?? "", cargo: p.cargo ?? "",
    industria: p.industria ?? "", servicios: p.servicios ?? [], necesidades: p.necesidades ?? [],
    presupuesto: p.presupuesto ?? "", ciclo_compra: p.ciclo_compra ?? "", ciudad: p.ciudad ?? "",
    asociaciones: p.asociaciones ?? [], intereses: p.intereses ?? [],
  };
}

/** Spark flag for the current event. Never blocks the form for long: falls back to Business. */
async function sparkDelEvento(eventId: string): Promise<boolean> {
  try {
    return await Promise.race([
      sparkActivo(eventId),
      new Promise<boolean>((r) => setTimeout(() => r(false), 3000)),
    ]);
  } catch { return false; }
}

export default function FormularioPerfil() {
  const router = useRouter();
  const t = useT("form");
  const [b, setB] = useState<Borrador>(VACIO);
  const [paso, setPaso] = useState(0);
  const [maxVisto, setMaxVisto] = useState(0);
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [existente, setExistente] = useState<MiPerfil | null>(null);
  const [evento, setEvento] = useState<EventoActual | null>(null);
  const [sparkOn, setSparkOn] = useState<boolean | null>(null);
  const [eligiendo, setEligiendo] = useState(false); // on the "what brings you here" step
  const [intent, setIntent] = useState<Exclude<Intent, "spark">>("business");
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const enfocar = useRef(false); // only move focus after a user action, never on load

  // Prefill from the saved profile and check Spark (client only, avoids hydration mismatch).
  useEffect(() => {
    const ev = eventoActual();
    setEvento(ev);
    const p = leerPerfil();
    if (p) {
      setExistente(p);
      setB(desdePerfil(p));
      setMaxVisto(TOTAL - 1);
    }
    if (leerIntent() === "warm") setIntent("warm");
    let vivo = true;
    void sparkDelEvento(ev.id).then((on) => {
      if (!vivo) return;
      setSparkOn(on);
      // New visitors pick a mode first; editing a profile goes straight to the questions.
      if (on && !p) setEligiendo(true);
    });
    return () => { vivo = false; };
  }, []);

  // Move focus to the step title after navigating (screen readers + mobile scroll).
  useEffect(() => {
    if (!enfocar.current) return;
    enfocar.current = false;
    tituloRef.current?.focus();
  }, [paso, eligiendo]);

  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setB((prev) => ({ ...prev, [k]: v }));
    setErrores((prev) => (prev[k] ? { ...prev, [k]: undefined } : prev));
  };
  const err = (k: keyof Borrador) => (errores[k] ? t(errores[k]!) : undefined);

  const esUltimo = paso === TOTAL - 1;

  const irA = (n: number) => {
    enfocar.current = true;
    setErrorEnvio(null);
    setPaso(n);
    setMaxVisto((m) => Math.max(m, n));
  };

  const siguiente = () => {
    const e = validarPaso(paso, b);
    setErrores(e);
    if (Object.keys(e).length) return;
    irA(Math.min(paso + 1, TOTAL - 1));
  };

  const elegir = (i: Intent) => {
    guardarIntent(i);
    setMode(i === "spark" ? "spark" : "business");
    if (i === "spark") {
      // Spark only: no business questions. The Spark tab has its own activation flow.
      router.push("/room?tab=spark");
      return;
    }
    enfocar.current = true;
    setIntent(i);
    setEligiendo(false);
  };

  const cambiarModo = () => {
    enfocar.current = true;
    setErrorEnvio(null);
    setEligiendo(true);
  };

  const enviar = async () => {
    // Validate everything before saving; jump to the first step with a problem.
    for (let i = 0; i < TOTAL; i++) {
      const e = validarPaso(i, b);
      if (Object.keys(e).length) { setErrores(e); irA(i); return; }
    }
    if (!supabase) {
      setErrorEnvio("err.config");
      return;
    }
    setEnviando(true);
    setErrorEnvio(null);
    const ev = eventoActual();
    const fila = {
      nombre: b.nombre.trim(),
      empresa: b.empresa.trim(),
      cargo: b.cargo.trim() || null,
      industria: b.industria,
      servicios: b.servicios,
      necesidades: b.necesidades,
      presupuesto: b.presupuesto as Presupuesto,
      ciclo_compra: b.ciclo_compra as CicloCompra,
      ciudad: b.ciudad,
      asociaciones: b.asociaciones,
      intereses: b.intereses,
    };
    try {
      const previo = leerPerfil();
      let id: string; let token: string;
      if (previo?.id && previo.token && previo.event_id === ev.id) {
        // Already in this room: update your row (no duplicates).
        const { error } = await supabase.rpc("perfil_actualizar", { p_id: previo.id, p_token: previo.token, p_perfil: fila });
        if (error) throw new Error(error.message);
        id = previo.id; token = previo.token;
      } else {
        const { data, error } = await supabase.rpc("evento_unirse", { p_codigo: ev.codigo, p_perfil: fila });
        if (error) throw new Error(error.message);
        const r = (data as { id: string; token: string }[])[0];
        id = r.id; token = r.token;
      }
      const perfil: MiPerfil = {
        id, token, event_id: ev.id,
        nombre: fila.nombre,
        empresa: fila.empresa,
        cargo: fila.cargo ?? undefined,
        industria: fila.industria,
        servicios: fila.servicios,
        necesidades: fila.necesidades,
        presupuesto: fila.presupuesto,
        ciclo_compra: fila.ciclo_compra,
        ciudad: fila.ciudad,
        asociaciones: fila.asociaciones,
        intereses: fila.intereses,
      };
      guardarPerfil(perfil);
      const warm = intent === "warm" && sparkOn === true;
      guardarIntent(warm ? "warm" : "business");
      // Warm: Spark activation is next. Business: the "Reading the room" transition.
      router.push(warm ? "/room?tab=spark" : "/room?fresh=1");
    } catch (e) {
      console.error("[warmmatch] profile save failed:", e);
      setErrorEnvio("err.save");
      setEnviando(false);
    }
  };

  const onSubmit = (ev: FormEvent) => {
    ev.preventDefault();
    if (enviando) return;
    if (esUltimo) void enviar();
    else siguiente();
  };

  const usarEjemplo = () => {
    setB(perfilEjemplo(t));
    setErrores({});
    setErrorEnvio(null);
    setMaxVisto(TOTAL - 1);
    irA(TOTAL - 1); // last step: only the final button is left
  };

  const progreso = Math.round(((paso + 1) / TOTAL) * 100);
  const cargando = sparkOn === null && !existente;
  const mismoEvento = existente && existente.event_id === evento?.id;
  const titulo = (n: number) => t(`step${n}.title`);

  return (
    <section id="perfil" className={s.formSeccion} aria-labelledby="perfil-titulo">
      <div className={s.formIntro}>
        <p className={s.eyebrow}>
          {evento ? t("intro.eyebrowEvent", { event: evento.nombre }) : t("intro.eyebrow")}
        </p>
        <h2 id="perfil-titulo" className={s.h2}>
          {existente ? t("intro.editTitle") : <>{t("intro.titleA")} <span className="serif">{t("intro.titleB")}</span></>}
        </h2>
        <p className={s.lead}>
          {!existente
            ? t("intro.sub")
            : mismoEvento
              ? t("intro.editSub")
              : t("intro.editOtherEvent", { event: evento?.nombre ?? t("intro.thisEvent") })}
        </p>
        {existente && (
          <div className={s.yaTienes} role="status">
            <div>
              <strong>{t("have.title")}</strong>
              <span>{existente.nombre} · {existente.empresa}</span>
            </div>
            <Link href="/room" className={s.btnSecundario}>{t("have.go")}</Link>
          </div>
        )}
      </div>

      {cargando ? (
        <div className={s.form}>
          <p className={s.cargando} role="status">
            <span className={s.cargandoPunto} aria-hidden="true" /> {t("mode.loading")}
          </p>
        </div>
      ) : eligiendo ? (
        <div className={s.form} role="group" aria-labelledby="modo-titulo">
          <h3 id="modo-titulo" ref={tituloRef} tabIndex={-1} className={s.pasoTitulo}>{t("mode.question")}</h3>
          <p className={s.pasoDesc}>{t("mode.hint")}</p>
          <div className={s.modos}>
            <BotonModo tipo="business" icono={<PulseMark size={22} />} nombre={t("mode.business")} desc={t("mode.businessDesc")} onClick={() => elegir("business")} />
            <BotonModo tipo="spark" icono={<HeartNodes size={22} />} nombre={t("mode.spark")} desc={t("mode.sparkDesc")} onClick={() => elegir("spark")} />
            <BotonModo
              tipo="warm"
              icono={<span className={s.modoDoble}><PulseMark size={18} /><HeartNodes size={18} /></span>}
              nombre={t("mode.warm")} desc={t("mode.warmDesc")} onClick={() => elegir("warm")}
            />
          </div>
        </div>
      ) : (
        <form className={s.form} onSubmit={onSubmit} noValidate>
          {sparkOn && (
            <div className={s.modoElegido}>
              <span>{t("mode.picked", { mode: t(`mode.${intent}`) })}</span>
              <button type="button" className={s.btnTexto} onClick={cambiarModo} disabled={enviando}>
                {t("mode.change")}
              </button>
            </div>
          )}
          <div className={s.ejemplo}>
            <span>{t("sample.ask")}</span>
            <button type="button" className={s.btnEjemplo} onClick={usarEjemplo} disabled={enviando}>
              {t("sample.button")}
            </button>
          </div>

          <div className={s.progresoCabecera}>
            <span className="mono">{t("progress.step", { n: paso + 1, total: TOTAL })}</span>
          </div>
          <div
            className={s.progreso}
            role="progressbar"
            aria-label={t("progress.aria")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progreso}
            aria-valuetext={t("progress.step", { n: paso + 1, total: TOTAL })}
          >
            <div className={s.progresoBarra} style={{ width: `${progreso}%` }} />
          </div>
          <div className={s.pasos} role="group" aria-label={t("progress.steps")}>
            {PASOS.map((n, i) => (
              <button
                key={n}
                type="button"
                className={s.pasoPunto}
                data-estado={i === paso ? "actual" : i <= maxVisto ? "visto" : "pendiente"}
                aria-current={i === paso ? "step" : undefined}
                aria-label={t("progress.stepLabel", { n, title: titulo(n) })}
                disabled={i > maxVisto || enviando}
                onClick={() => irA(i)}
              />
            ))}
          </div>

          <h3 ref={tituloRef} tabIndex={-1} className={s.pasoTitulo}>{titulo(paso + 1)}</h3>
          <p className={s.pasoDesc}>{t(`step${paso + 1}.desc`)}</p>

          <div className={s.pasoCuerpo}>
            {paso === 0 && (
              <>
                <Campo id="f-nombre" label={t("field.name")} error={err("nombre")}>
                  <input
                    id="f-nombre" className={s.input} value={b.nombre} maxLength={80} autoComplete="name"
                    placeholder={t("field.namePh")} onChange={(e) => set("nombre", e.target.value)}
                    aria-invalid={errores.nombre ? true : undefined}
                    aria-describedby={errores.nombre ? "f-nombre-error" : undefined}
                  />
                </Campo>
                <Campo id="f-empresa" label={t("field.company")} error={err("empresa")}>
                  <input
                    id="f-empresa" className={s.input} value={b.empresa} maxLength={120} autoComplete="organization"
                    placeholder={t("field.companyPh")} onChange={(e) => set("empresa", e.target.value)}
                    aria-invalid={errores.empresa ? true : undefined}
                    aria-describedby={errores.empresa ? "f-empresa-error" : undefined}
                  />
                </Campo>
                <Campo id="f-cargo" label={t("field.role")} opcional={t("field.optional")}>
                  <input
                    id="f-cargo" className={s.input} value={b.cargo} maxLength={120} autoComplete="organization-title"
                    placeholder={t("field.rolePh")} onChange={(e) => set("cargo", e.target.value)}
                  />
                </Campo>
              </>
            )}

            {paso === 1 && (
              <>
                <Chips
                  tag={t("q.tag", { n: 1 })} legend={t("q1")} opciones={OPCIONES.industrias}
                  valor={b.industria} onChange={(v) => set("industria", v)} error={err("industria")}
                />
                <Chips
                  tag={t("q.tag", { n: 6 })} legend={t("q6")} opciones={OPCIONES.ciudades}
                  valor={b.ciudad} onChange={(v) => set("ciudad", v)} error={err("ciudad")}
                />
              </>
            )}

            {paso === 2 && (
              <Chips
                multiple tag={t("q.tag", { n: 2 })} legend={t("q2")} ayuda={t("q2.help")}
                opciones={OPCIONES.servicios} valor={b.servicios} onChange={(v) => set("servicios", v)} error={err("servicios")}
              />
            )}

            {paso === 3 && (
              <Chips
                multiple tag={t("q.tag", { n: 3 })} legend={t("q3")} ayuda={t("q3.help")}
                opciones={OPCIONES.servicios} valor={b.necesidades} onChange={(v) => set("necesidades", v)} error={err("necesidades")}
              />
            )}

            {paso === 4 && (
              <>
                <Chips
                  tag={t("q.tag", { n: 4 })} legend={t("q4")} opciones={OPCIONES.presupuestos}
                  valor={b.presupuesto} onChange={(v) => set("presupuesto", v as Presupuesto)} error={err("presupuesto")}
                />
                <Chips
                  tag={t("q.tag", { n: 5 })} legend={t("q5")} opciones={OPCIONES.ciclos}
                  valor={b.ciclo_compra} onChange={(v) => set("ciclo_compra", v as CicloCompra)} error={err("ciclo_compra")}
                />
              </>
            )}

            {paso === 5 && (
              <>
                <Chips
                  multiple tag={t("q.tag", { n: 7 })} legend={t("q7")} ayuda={t("q7.help")}
                  opciones={OPCIONES.asociaciones} valor={b.asociaciones} onChange={(v) => set("asociaciones", v)}
                />
                <Chips
                  multiple opcional legend={t("interests")} ayuda={t("interests.help")}
                  opciones={OPCIONES.intereses} valor={b.intereses} onChange={(v) => set("intereses", v)}
                />
              </>
            )}
          </div>

          {errorEnvio && (
            <div className={s.errorEnvio} role="alert">
              <strong>{t("err.title")}</strong> {t(errorEnvio)}
            </div>
          )}

          <div className={s.acciones}>
            {paso > 0 ? (
              <button type="button" className={s.btnSecundario} onClick={() => irA(paso - 1)} disabled={enviando}>
                {t("btn.back")}
              </button>
            ) : <span />}
            <button type="submit" className={s.btnPrimario} disabled={enviando} aria-busy={enviando}>
              {!esUltimo
                ? t("btn.next")
                : enviando
                  ? t(existente ? "btn.saving" : "btn.sending")
                  : t(existente ? "btn.save" : "btn.submit")}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function BotonModo(props: { tipo: Intent; icono: ReactNode; nombre: string; desc: string; onClick: () => void }) {
  return (
    <button type="button" className={s.modo} data-tipo={props.tipo} onClick={props.onClick}>
      <span className={s.modoIcono} aria-hidden="true">{props.icono}</span>
      <span className={s.modoTexto}>
        <span className={s.modoNombre}>{props.nombre}</span>
        <span className={s.modoDesc}>{props.desc}</span>
      </span>
      <span className={s.modoIr} aria-hidden="true">→</span>
    </button>
  );
}

function Campo(props: { id: string; label: string; error?: string; opcional?: string; children: ReactNode }) {
  return (
    <div className={s.campo}>
      <label htmlFor={props.id} className={s.label}>
        {props.label}
        {props.opcional && <span className={s.opcional}> {props.opcional}</span>}
      </label>
      {props.children}
      {props.error && <p id={`${props.id}-error`} className={s.errorCampo} role="alert">{props.error}</p>}
    </div>
  );
}
