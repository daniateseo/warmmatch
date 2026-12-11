"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import { type Asistente, type Evento } from "@/lib/types";
import { eventoActual } from "@/lib/evento-actual";
import { nivel } from "@/lib/scoring";
import { normalizarAsistente, normalizarPerfil, probabilidadSala, rankear, TOP_N } from "./sala-utils";
import TarjetaPerfil from "./TarjetaPerfil";
import Encabezado from "./Encabezado";
import Filtros from "./Filtros";
import s from "./sala.module.css";

/** Cuánto tiempo se muestra la marca "acaba de llegar". */
const MS_NUEVO = 45_000;

type EstadoVivo = "conectando" | "en-vivo" | "sin-conexion";

export default function SalaCliente() {
  // undefined = aún no leemos localStorage (evita desajuste de hidratación)
  const [perfil, setPerfil] = useState<MiPerfil | null | undefined>(undefined);
  const [evento, setEvento] = useState<Evento | null>(null);
  const [asistentes, setAsistentes] = useState<Asistente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vivo, setVivo] = useState<EstadoVivo>("conectando");
  const [nuevos, setNuevos] = useState<Set<string>>(() => new Set());
  const [aviso, setAviso] = useState<string>("");
  const [minScore, setMinScore] = useState(0);
  const [industria, setIndustria] = useState("");
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const p = leerPerfil();
    setPerfil(p ? normalizarPerfil(p) : null);
  }, []);

  // Carga inicial: evento + asistentes
  useEffect(() => {
    if (!perfil) return;
    if (!supabase) {
      setError("Falta configurar Supabase (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).");
      setCargando(false);
      return;
    }
    const sb = supabase;
    const EVENTO_ID = perfil.event_id ?? eventoActual().id;
    let cancelado = false;
    (async () => {
      const [ev, as] = await Promise.all([
        sb.from("events").select("id, nombre, sede, ciudad, inicia_en, activo, spark_activo, codigo").eq("id", EVENTO_ID).maybeSingle(),
        sb.from("attendees").select("*").eq("event_id", EVENTO_ID).order("creado_en", { ascending: true }),
      ]);
      if (cancelado) return;
      if (ev.error || as.error) {
        setError((ev.error ?? as.error)!.message);
      } else {
        setEvento((ev.data as Evento | null) ?? null);
        const llegados = ((as.data ?? []) as Asistente[]).map(normalizarAsistente);
        // Fusiona con lo que haya llegado por realtime mientras cargábamos
        setAsistentes((prev) => {
          const porId = new Map(llegados.map((a) => [a.id, a]));
          for (const a of prev) if (!porId.has(a.id)) porId.set(a.id, a);
          return [...porId.values()];
        });
      }
      setCargando(false);
    })();
    return () => {
      cancelado = true;
    };
  }, [perfil]);

  // Tiempo real: nuevas llegadas a la sala
  useEffect(() => {
    if (!perfil || !supabase) return;
    const sb = supabase;
    const EVENTO_ID = perfil.event_id ?? eventoActual().id;
    const timersMap = timers.current;
    const canal = sb
      .channel(`sala-${EVENTO_ID}`)
      .on<Asistente>(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "attendees", filter: `event_id=eq.${EVENTO_ID}` },
        (payload) => {
          const a = normalizarAsistente(payload.new as Asistente);
          if (!a?.id) return;
          setAsistentes((prev) => (prev.some((x) => x.id === a.id) ? prev : [...prev, a]));
          setNuevos((prev) => new Set(prev).add(a.id));
          setAviso(`Acaba de llegar ${a.nombre}${a.empresa ? ` de ${a.empresa}` : ""}.`);
          const t = setTimeout(() => {
            setNuevos((prev) => {
              const n = new Set(prev);
              n.delete(a.id);
              return n;
            });
            timersMap.delete(a.id);
          }, MS_NUEVO);
          const viejo = timersMap.get(a.id);
          if (viejo) clearTimeout(viejo);
          timersMap.set(a.id, t);
        },
      )
      .on<Asistente>(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "attendees", filter: `event_id=eq.${EVENTO_ID}` },
        (payload) => {
          const a = normalizarAsistente(payload.new as Asistente);
          if (a?.id) setAsistentes((prev) => prev.map((x) => (x.id === a.id ? a : x)));
        },
      )
      .on<Asistente>(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "attendees" },
        (payload) => {
          const id = (payload.old as { id?: string })?.id;
          if (id) setAsistentes((prev) => prev.filter((x) => x.id !== id));
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setVivo("en-vivo");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setVivo("sin-conexion");
      });
    return () => {
      sb.removeChannel(canal);
      for (const t of timersMap.values()) clearTimeout(t);
      timersMap.clear();
    };
  }, [perfil]);

  const ranking = useMemo(() => (perfil ? rankear(perfil, asistentes) : []), [perfil, asistentes]);
  const probabilidad = useMemo(() => probabilidadSala(ranking), [ranking]);
  const altos = useMemo(() => ranking.filter((m) => nivel(m.score.total) === "alto").length, [ranking]);
  const industrias = useMemo(
    () => [...new Set(ranking.map((m) => m.asistente.industria).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es")),
    [ranking],
  );
  const visibles = useMemo(
    () => ranking.filter((m) => m.score.total >= minScore && (!industria || m.asistente.industria === industria)),
    [ranking, minScore, industria],
  );

  if (perfil === undefined) {
    return (
      <main className={s.main} aria-busy="true">
        <p className={s.muted}>Cargando tu perfil…</p>
      </main>
    );
  }

  if (perfil === null) {
    return (
      <main className={s.main}>
        <section className={s.cta}>
          <p className={s.kicker}>WarmMatch</p>
          <h1 className={s.titulo}>Siéntate aquí.</h1>
          <p className={s.lead}>
            Para decirte con quién te conviene hablar en esta sala necesitamos tu perfil comercial. Son 7 preguntas, toma
            menos de un minuto.
          </p>
          <Link href="/" className={s.botonPrimario}>
            Llenar mi perfil
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className={s.main}>
      <p className={s.srOnly} role="status" aria-live="polite">
        {aviso}
      </p>

      <Encabezado
        evento={evento}
        perfil={perfil}
        probabilidad={probabilidad}
        personas={ranking.length}
        altos={altos}
        topN={Math.min(TOP_N, ranking.length)}
        mejor={ranking[0] ?? null}
        mejorEsNuevo={ranking[0] ? nuevos.has(ranking[0].asistente.id) : false}
        vivo={vivo}
        cargando={cargando}
      />

      {error && (
        <p className={s.error} role="alert">
          No pudimos cargar la sala: {error}
        </p>
      )}

      {!cargando && !error && ranking.length === 0 && (
        <p className={s.vacio}>Aún no hay nadie más en la sala. Quédate aquí: las llegadas aparecen en vivo.</p>
      )}

      {ranking.length > 0 && (
        <section aria-labelledby="titulo-ranking" className={s.seccionLista}>
          <div className={s.listaHeader}>
            <h2 id="titulo-ranking" className={s.h2}>
              Con quién hablar, en orden
            </h2>
            <span className={s.muted}>
              {visibles.length} de {ranking.length}
            </span>
          </div>

          <Filtros
            minScore={minScore}
            onMinScore={setMinScore}
            industria={industria}
            onIndustria={setIndustria}
            industrias={industrias}
          />

          {visibles.length === 0 ? (
            <p className={s.vacio}>
              Nadie cumple esos filtros.{" "}
              <button
                type="button"
                className={s.enlace}
                onClick={() => {
                  setMinScore(0);
                  setIndustria("");
                }}
              >
                Quitar filtros
              </button>
            </p>
          ) : (
            <ol className={s.lista}>
              {visibles.map((m) => (
                <li key={m.asistente.id} className={s.item}>
                  <TarjetaPerfil
                    match={m}
                    posicion={ranking.indexOf(m) + 1}
                    nuevo={nuevos.has(m.asistente.id)}
                  />
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </main>
  );
}
