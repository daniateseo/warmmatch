"use client";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { supabase } from "@/lib/supabase";
import { fijarEvento } from "@/lib/evento-actual";
import { OPCIONES } from "@/lib/types";
import s from "./organizador.module.css";

type EventoAdmin = { id: string; codigo: string; nombre: string; token: string };
type Config = { activo: boolean; spark_activo: boolean; sede: string; ciudad: string };
type Metricas = { asistentes: number; spark_perfiles: number; spark_matches: number };

const KEY = "warmmatch:organizador";
const leerMios = (): EventoAdmin[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };
const guardarMios = (xs: EventoAdmin[]) => localStorage.setItem(KEY, JSON.stringify(xs));

export default function Organizador() {
  const [mios, setMios] = useState<EventoAdmin[]>([]);
  const [actual, setActual] = useState<EventoAdmin | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let xs = leerMios();
    // Liga privada de organizador: /organizador#id=...&t=...
    const h = new URLSearchParams(window.location.hash.slice(1));
    const id = h.get("id"), t = h.get("t");
    if (id && t && !xs.some((x) => x.id === id)) {
      supabase?.from("events").select("id, codigo, nombre").eq("id", id).maybeSingle().then(({ data }) => {
        if (!data) return;
        const e = { id: data.id, codigo: data.codigo, nombre: data.nombre, token: t };
        xs = [e, ...xs]; guardarMios(xs); setMios(xs); setActual(e);
      });
    }
    if (id || t) history.replaceState(null, "", "/organizador"); // no dejar la llave en la barra
    setMios(xs);
    setActual(xs.find((x) => x.id === id) ?? xs[0] ?? null);
  }, []);

  const alCrear = (e: EventoAdmin) => {
    const xs = [e, ...mios]; guardarMios(xs); setMios(xs); setActual(e);
  };

  return (
    <main className={s.main}>
      <header className={s.cabecera}>
        <p className={s.eyebrow}>Organizador</p>
        <h1 className={s.h1}>Tu evento, sin networking en frío</h1>
        <p className={s.lead}>Crea el evento, imprime el QR y ponlo en la entrada. Cada asistente escanea, responde 7 preguntas y WarmMatch le dice con quién sentarse.</p>
      </header>

      {error && <p role="alert" className={s.error}>{error}</p>}

      {mios.length > 1 && (
        <label className={s.selector}>
          <span>Tus eventos</span>
          <select value={actual?.id ?? ""} onChange={(e) => setActual(mios.find((x) => x.id === e.target.value) ?? null)}>
            {mios.map((m) => <option key={m.id} value={m.id}>{m.nombre} · {m.codigo}</option>)}
          </select>
        </label>
      )}

      {actual ? <Panel key={actual.id} ev={actual} onError={setError} /> : null}
      <Crear onCreado={alCrear} onError={setError} abierto={!actual} />
    </main>
  );
}

function Crear({ onCreado, onError, abierto }: { onCreado: (e: EventoAdmin) => void; onError: (e: string | null) => void; abierto: boolean }) {
  const [nombre, setNombre] = useState("");
  const [sede, setSede] = useState("");
  const [ciudad, setCiudad] = useState(OPCIONES.ciudades[0]);
  const [inicia, setInicia] = useState("");
  const [spark, setSpark] = useState(false);
  const [enviando, setEnviando] = useState(false);

  return (
    <details className={s.crear} open={abierto}>
      <summary>Crear un evento nuevo</summary>
      <form
        className={s.form}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!supabase) return onError("La app no tiene conexión configurada.");
          setEnviando(true); onError(null);
          const { data, error } = await supabase.rpc("evento_crear", {
            p_nombre: nombre, p_sede: sede, p_ciudad: ciudad,
            p_inicia_en: inicia ? new Date(inicia).toISOString() : new Date().toISOString(), p_spark: spark,
          });
          setEnviando(false);
          if (error) return onError(error.message);
          const r = (data as { id: string; codigo: string; admin_token: string }[])[0];
          onCreado({ id: r.id, codigo: r.codigo, nombre: nombre.trim(), token: r.admin_token });
          setNombre(""); setSede("");
        }}
      >
        <label className={s.campo}><span>Nombre del evento</span>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} minLength={3} maxLength={100} required placeholder="Ej. Desayuno de socios COPARMEX" />
        </label>
        <div className={s.dos}>
          <label className={s.campo}><span>Sede / sala</span>
            <input value={sede} onChange={(e) => setSede(e.target.value)} minLength={2} maxLength={100} required placeholder="Ej. Salón Monterrey" />
          </label>
          <label className={s.campo}><span>Ciudad</span>
            <select value={ciudad} onChange={(e) => setCiudad(e.target.value)}>{OPCIONES.ciudades.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
        </div>
        <label className={s.campo}><span>Inicio</span>
          <input type="datetime-local" value={inicia} onChange={(e) => setInicia(e.target.value)} />
        </label>
        <label className={s.check}>
          <input type="checkbox" checked={spark} onChange={(e) => setSpark(e.target.checked)} />
          <span><strong>Activar Spark</strong> (modo opcional para conocer gente fuera de lo comercial). Déjalo apagado para cámaras y eventos corporativos.</span>
        </label>
        <button className={s.btn} disabled={enviando}>{enviando ? "Creando…" : "Crear evento y generar QR"}</button>
      </form>
    </details>
  );
}

function Panel({ ev, onError }: { ev: EventoAdmin; onError: (e: string | null) => void }) {
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  const [config, setConfig] = useState<Config | null>(null);
  const [met, setMet] = useState<Metricas | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [cargado, setCargado] = useState(false); // true tras la primera respuesta (aunque falle)

  useEffect(() => {
    const u = `${window.location.origin}/e/${ev.codigo}`;
    setUrl(u);
    QRCode.toString(u, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1a1a1a", light: "#ffffff" } })
      .then(setQr).catch(() => setQr(""));
  }, [ev.codigo]);

  const refrescar = useCallback(async () => {
    if (!supabase) { setCargado(true); return; }
    const [c, m] = await Promise.all([
      supabase.from("events").select("activo, spark_activo, sede, ciudad").eq("id", ev.id).maybeSingle(),
      supabase.rpc("evento_metricas", { p_event: ev.id, p_token: ev.token }),
    ]);
    if (c.data) setConfig(c.data as Config);
    if (m.error) onError(m.error.message.includes("No autorizado") ? "Esta llave de organizador no es válida para el evento." : m.error.message);
    else setMet((m.data as Metricas[])[0]);
    setCargado(true);
  }, [ev, onError]);

  useEffect(() => { refrescar(); const t = setInterval(refrescar, 10000); return () => clearInterval(t); }, [refrescar]);

  const configurar = async (cambios: { activo?: boolean; spark?: boolean }) => {
    if (!supabase) return;
    const { error } = await supabase.rpc("evento_configurar", { p_event: ev.id, p_token: ev.token, p_activo: cambios.activo ?? null, p_spark: cambios.spark ?? null });
    if (error) onError(error.message); else refrescar();
  };

  const copiar = async (texto: string, etiqueta: string) => {
    try { await navigator.clipboard.writeText(texto); setCopiado(etiqueta); setTimeout(() => setCopiado(null), 2000); } catch { /* sin permiso */ }
  };

  const ligaPrivada = typeof window !== "undefined" ? `${window.location.origin}/organizador#id=${ev.id}&t=${ev.token}` : "";

  return (
    <section className={s.panel} aria-labelledby="panel-titulo">
      <div className={s.poster}>
        <p className={s.posterEyebrow}>No more cold networking</p>
        <h2 id="panel-titulo" className={s.posterTitulo}>{ev.nombre}</h2>
        <p className={s.posterTexto}>Escanea, responde 7 preguntas y descubre con quién sentarte.</p>
        {qr ? <div className={s.qr} role="img" aria-label={`Código QR para entrar a ${ev.nombre}`} dangerouslySetInnerHTML={{ __html: qr }} /> : <div className={s.qr} />}
        <p className={s.codigo}>Código: <strong>{ev.codigo}</strong></p>
        <p className={s.url}>{url}</p>
      </div>

      <div className={s.controles}>
        <div className={s.metricas} aria-live="polite" aria-busy={!cargado}>
          <div>
            {cargado ? <span className={s.num}>{met?.asistentes ?? "–"}</span> : <span className={`${s.skel} ${s.skelNum}`} aria-hidden="true" />}
            <span>{cargado ? "en la sala" : "Cargando métricas…"}</span>
          </div>
          {config?.spark_activo && <div><span className={s.num}>{met?.spark_perfiles ?? "–"}</span><span>en Spark</span></div>}
          {config?.spark_activo && <div><span className={s.num}>{met?.spark_matches ?? "–"}</span><span>matches Spark</span></div>}
        </div>

        <div className={s.acciones}>
          <button className={s.btn} onClick={() => window.print()}>Imprimir QR</button>
          <button className={s.btnSec} onClick={() => copiar(url, "liga")}>{copiado === "liga" ? "¡Copiada!" : "Copiar liga del evento"}</button>
          <a className={s.btnSec} href={`/e/${ev.codigo}`} onClick={() => fijarEvento({ id: ev.id, codigo: ev.codigo, nombre: ev.nombre })}>Entrar como asistente</a>
        </div>

        {!cargado && (
          <div className={s.toggles} aria-busy="true" aria-label="Cargando ajustes del evento">
            <span className={`${s.skel} ${s.skelLinea}`} aria-hidden="true" />
            <span className={`${s.skel} ${s.skelLinea}`} aria-hidden="true" />
          </div>
        )}
        {cargado && !config && (
          <p className={s.aviso}>No pudimos cargar los ajustes del evento. Reintentamos en unos segundos.</p>
        )}
        {config && (
          <div className={s.toggles}>
            <label className={s.check}>
              <input type="checkbox" checked={config.activo} onChange={(e) => configurar({ activo: e.target.checked })} />
              <span><strong>Sala abierta</strong> — si la cierras, ya no entra nadie nuevo.</span>
            </label>
            <label className={s.check}>
              <input type="checkbox" checked={config.spark_activo} onChange={(e) => configurar({ spark: e.target.checked })} />
              <span><strong>Spark</strong> — modo opcional para conocer gente. Apágalo en eventos de cámara o corporativos.</span>
            </label>
          </div>
        )}

        <div className={s.llave}>
          <p><strong>Guarda tu liga privada de organizador.</strong> Con ella administras este evento desde otro dispositivo. No la compartas.</p>
          <button className={s.btnSec} onClick={() => copiar(ligaPrivada, "llave")}>{copiado === "llave" ? "¡Copiada!" : "Copiar liga privada"}</button>
        </div>
      </div>
    </section>
  );
}
