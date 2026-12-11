"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { calcularScore } from "@/lib/scoring";
import { leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import { OPCIONES, type Empresa } from "@/lib/types";
import Filtros, { FILTROS_INICIALES, type EstadoFiltros } from "./Filtros";
import ListaEmpresas from "./ListaEmpresas";
import MapaMexico from "./MapaMexico";
import RadarScore from "./RadarScore";
import {
  ACTIVIDAD_ALTA, ETIQUETA_FACTOR, ORDEN_CICLO, PLURAL_TIPO, ORDEN_FACTORES, ORDEN_PRES,
  normalizarEmpresa, normalizarPerfil, rutaCalida, type Oportunidad,
} from "./util";
import s from "./oportunidades.module.css";

const COLUMNAS = "id,nombre,tipo,industria,servicios,necesidades,presupuesto,ciclo_compra,ciudad,lat,lng,asociaciones,eventos_previos";

const unicos = (base: string[], extra: string[]) => [...new Set([...base, ...extra.filter(Boolean)])];

export default function Oportunidades() {
  const [perfil, setPerfil] = useState<MiPerfil | null | undefined>(undefined);
  const [empresas, setEmpresas] = useState<Empresa[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<EstadoFiltros>(FILTROS_INICIALES);
  const [seleccionId, setSeleccionId] = useState<string | null>(null);
  const radarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const p = leerPerfil();
    setPerfil(p ? normalizarPerfil(p) : null);
  }, []);

  useEffect(() => {
    if (!perfil) return;
    if (!supabase) { setError("Falta configurar Supabase (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)."); return; }
    let vivo = true;
    supabase.from("companies").select(COLUMNAS).then(({ data, error }) => {
      if (!vivo) return;
      if (error) setError(error.message);
      else setEmpresas(((data ?? []) as Empresa[]).map(normalizarEmpresa));
    });
    return () => { vivo = false; };
  }, [perfil]);

  const todas: Oportunidad[] = useMemo(() => {
    if (!perfil || !empresas) return [];
    return empresas.map((empresa) => ({ empresa, score: calcularScore(perfil, empresa) }));
  }, [perfil, empresas]);

  const filtradas = useMemo(() => {
    const f = filtros;
    const lista = todas.filter(({ empresa: e, score }) =>
      (!f.ciudad || e.ciudad === f.ciudad) &&
      score.total >= f.scoreMin &&
      (!f.servicio || e.servicios.includes(f.servicio)) &&
      (!f.necesidad || e.necesidades.includes(f.necesidad)) &&
      (!f.industria || e.industria === f.industria) &&
      (!f.presupuesto || e.presupuesto === f.presupuesto) &&
      (!f.ciclo || e.ciclo_compra === f.ciclo) &&
      (!f.asociacion || e.asociaciones.includes(f.asociacion)) &&
      (!f.tipos.length || f.tipos.includes(e.tipo)),
    );
    // El agente aprende: la actividad histórica en networking desempata.
    const porScore = (a: Oportunidad, b: Oportunidad) =>
      b.score.total - a.score.total || b.empresa.eventos_previos - a.empresa.eventos_previos || a.empresa.nombre.localeCompare(b.empresa.nombre, "es");
    const cmp: Record<EstadoFiltros["orden"], (a: Oportunidad, b: Oportunidad) => number> = {
      score: porScore,
      actividad: (a, b) => b.empresa.eventos_previos - a.empresa.eventos_previos || porScore(a, b),
      ciclo: (a, b) => (ORDEN_CICLO[a.empresa.ciclo_compra] ?? 9) - (ORDEN_CICLO[b.empresa.ciclo_compra] ?? 9) || porScore(a, b),
      presupuesto: (a, b) => (ORDEN_PRES[b.empresa.presupuesto] ?? -1) - (ORDEN_PRES[a.empresa.presupuesto] ?? -1) || porScore(a, b),
      nombre: (a, b) => a.empresa.nombre.localeCompare(b.empresa.nombre, "es"),
    };
    return [...lista].sort(cmp[f.orden]);
  }, [todas, filtros]);

  // Top 10 por score (independiente del orden elegido) para el promedio del radar.
  const top10 = useMemo(
    () => [...filtradas].sort((a, b) => b.score.total - a.score.total || b.empresa.eventos_previos - a.empresa.eventos_previos).slice(0, 10),
    [filtradas],
  );

  const seleccion = filtradas.find((o) => o.empresa.id === seleccionId) ?? top10[0] ?? null;

  const promedioTop10 = useMemo(() => {
    if (top10.length < 2) return null;
    const acc: Record<string, number> = {};
    for (const k of ORDEN_FACTORES) {
      acc[k] = top10.reduce((sum, o) => {
        const f = o.score.factores.find((x) => x.clave === k);
        return sum + (f && f.max ? f.puntos / f.max : 0);
      }, 0) / top10.length;
    }
    return acc;
  }, [top10]);

  const opciones = useMemo(() => {
    const es = empresas ?? [];
    return {
      ciudades: unicos(OPCIONES.ciudades, es.map((e) => e.ciudad)).filter((c) => es.some((e) => e.ciudad === c)).sort((a, b) => a.localeCompare(b, "es")),
      industrias: unicos(OPCIONES.industrias, es.map((e) => e.industria)),
      servicios: unicos(OPCIONES.servicios, es.flatMap((e) => [...e.servicios, ...e.necesidades])),
      asociaciones: unicos(OPCIONES.asociaciones, es.flatMap((e) => e.asociaciones)),
    };
  }, [empresas]);

  const maxEventos = useMemo(() => Math.max(1, ...todas.map((o) => o.empresa.eventos_previos)), [todas]);

  const kpis = useMemo(() => {
    const altos = filtradas.filter((o) => o.score.total >= 70).length;
    const calidas = perfil ? filtradas.filter((o) => rutaCalida(perfil, o.empresa).length > 0).length : 0;
    const porCiudad = new Map<string, number[]>();
    for (const o of filtradas) porCiudad.set(o.empresa.ciudad, [...(porCiudad.get(o.empresa.ciudad) ?? []), o.score.total]);
    let mejorCiudad = "—", mejorProm = -1;
    for (const [c, xs] of porCiudad) {
      const top = [...xs].sort((a, b) => b - a).slice(0, 3);
      const prom = top.reduce((a, b) => a + b, 0) / top.length;
      if (prom > mejorProm) { mejorProm = prom; mejorCiudad = c; }
    }
    return { altos, calidas, mejorCiudad, mejorProm: Math.round(mejorProm) };
  }, [filtradas, perfil]);

  const aprendizaje = useMemo(() => {
    const totalEventos = todas.reduce((a, o) => a + o.empresa.eventos_previos, 0);
    const muyActivasTop = top10.filter((o) => o.empresa.eventos_previos >= ACTIVIDAD_ALTA).length;
    const porTipo = todas.reduce<Record<string, number>>((acc, o) => ({ ...acc, [o.empresa.tipo]: (acc[o.empresa.tipo] ?? 0) + 1 }), {});
    return { totalEventos, muyActivasTop, porTipo };
  }, [todas, top10]);

  const verRadar = (id: string) => {
    setSeleccionId(id);
    requestAnimationFrame(() => radarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  // ---------- estados vacíos ----------
  if (perfil === undefined) return <main className={s.main}><p className={s.cargando}>Cargando tu perfil…</p></main>;

  if (perfil === null) {
    return (
      <main className={s.main}>
        <Encabezado />
        <section className={s.cta}>
          <h2>Primero, cuéntanos qué ofreces y qué buscas</h2>
          <p>Con 7 preguntas calculamos tu potencial comercial con cada organización de la base de networking.</p>
          <Link href="/" className={s.btnPrimario}>Llenar mi perfil</Link>
        </section>
      </main>
    );
  }

  return (
    <main className={s.main}>
      <Encabezado nombre={perfil.nombre} />

      {error && <p className={s.error} role="alert">No pudimos cargar la base de organizaciones: {error}</p>}
      {!error && !empresas && <p className={s.cargando}>Calculando tu potencial con cada organización…</p>}

      {empresas && (
        <>
          <section className={s.kpis} aria-label="Resumen">
            <div className={s.kpi}><b>{filtradas.length}</b><span>organizaciones en tu búsqueda</span></div>
            <div className={s.kpi}><b>{kpis.altos}</b><span>con score alto (70+)</span></div>
            <div className={s.kpi}><b>{kpis.calidas}</b><span>con ruta cálida (asociación en común)</span></div>
            <div className={s.kpi}><b>{kpis.mejorCiudad === "—" ? "—" : kpis.mejorCiudad}</b><span>ciudad con mejor potencial{kpis.mejorProm >= 0 ? ` (top 3 promedia ${kpis.mejorProm})` : ""}</span></div>
          </section>

          <aside className={s.aprende}>
            <span className={s.aprendeTitulo}>El agente aprende</span>
            <p>
              Tu score se calcula contra la base histórica de networking: {todas.length} organizaciones
              ({Object.entries(aprendizaje.porTipo).map(([t, n]) => `${n} ${PLURAL_TIPO[t as Empresa["tipo"]][n === 1 ? 0 : 1]}`).join(", ")})
              {" "}con {aprendizaje.totalEventos} participaciones en eventos. Cuando dos oportunidades empatan,
              priorizamos la de mayor <b>actividad en networking</b>: es más probable que responda a una intro.
              {aprendizaje.muyActivasTop > 0 && <> En tu top 10, {aprendizaje.muyActivasTop} son muy activas ({ACTIVIDAD_ALTA}+ eventos).</>}
            </p>
          </aside>

          <Filtros
            valor={filtros}
            onChange={setFiltros}
            ciudades={opciones.ciudades}
            industrias={opciones.industrias}
            servicios={opciones.servicios}
            asociaciones={opciones.asociaciones}
            total={todas.length}
            visibles={filtradas.length}
          />

          <div className={s.grid}>
            <section className={s.panel} aria-labelledby="titulo-mapa">
              <h2 id="titulo-mapa">¿Dónde están?</h2>
              <MapaMexico oportunidades={filtradas} seleccionId={seleccion?.empresa.id ?? null} onSelect={setSeleccionId} />
            </section>

            <section className={`${s.panel} ${s.panelRadar}`} ref={radarRef} aria-labelledby="titulo-radar">
              <h2 id="titulo-radar">¿Por qué hace match?</h2>
              {seleccion ? (
                <>
                  <p className={s.radarSub}>
                    <b>{seleccion.empresa.nombre}</b> · {seleccion.empresa.ciudad} · score <b>{seleccion.score.total}</b>
                    {seleccion.empresa.id === top10[0]?.empresa.id && <span className={s.badge}>Mejor match</span>}
                  </p>
                  <RadarScore factores={seleccion.score.factores} promedio={promedioTop10} nombre={seleccion.empresa.nombre} />
                  <table className={s.tablaFactores}>
                    <caption className={s.oculto}>Puntos por factor</caption>
                    <thead><tr><th scope="col">Factor</th><th scope="col">Puntos</th><th scope="col">Razón</th></tr></thead>
                    <tbody>
                      {ORDEN_FACTORES.map((k) => {
                        const f = seleccion.score.factores.find((x) => x.clave === k);
                        if (!f) return null;
                        return (
                          <tr key={k}>
                            <th scope="row">{ETIQUETA_FACTOR[k]}</th>
                            <td className={s.num}>{f.puntos}/{f.max}</td>
                            <td>{f.razon}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <p className={s.rompehielo}><span>Rompehielo:</span> {seleccion.score.rompehielo}</p>
                </>
              ) : (
                <p className={s.vacio}>Sin organizaciones con estos filtros.</p>
              )}
            </section>
          </div>

          <section className={s.seccionLista} aria-labelledby="titulo-lista">
            <h2 id="titulo-lista">Tus oportunidades, en orden</h2>
            <ListaEmpresas
              oportunidades={filtradas}
              perfil={perfil}
              seleccionId={seleccion?.empresa.id ?? null}
              onVerRadar={verRadar}
              maxEventos={maxEventos}
            />
          </section>
        </>
      )}
    </main>
  );
}

function Encabezado({ nombre }: { nombre?: string }) {
  return (
    <header className={s.encabezado}>
      <h1>¿Dónde están mis oportunidades potenciales?</h1>
      <p className={s.sub}>
        {nombre ? `${nombre}, estas` : "Estas"} son las empresas, cámaras, asociaciones y fundaciones con mayor probabilidad comercial para ti, más allá del evento.
      </p>
    </header>
  );
}
