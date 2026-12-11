"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { calcularScore } from "@/lib/scoring";
import { leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import { OPCIONES, type Empresa } from "@/lib/types";
import { useLang, useT } from "@/lib/i18n";
import { label } from "@/lib/labels";
import { Temp } from "@/components/brand/Brand";
import Filtros, { FILTROS_INICIALES, type EstadoFiltros } from "./Filtros";
import ListaEmpresas from "./ListaEmpresas";
import MapaMexico from "./MapaMexico";
import RadarScore from "./RadarScore";
import { ORDEN_CICLO, ORDEN_FACTORES, ORDEN_PRES, normalizarEmpresa, normalizarPerfil, type Oportunidad } from "./util";
import s from "./oportunidades.module.css";

const COLUMNAS = "id,nombre,tipo,industria,servicios,necesidades,presupuesto,ciclo_compra,ciudad,lat,lng,asociaciones,eventos_previos";

/** Opportunities tab of /network: organizations from past events, ranked by heat. */
export default function Oportunidades() {
  const t = useT("network");
  const lang = useLang();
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
    if (!supabase) { setError(t("err.noSupabase")); return; }
    let vivo = true;
    supabase.from("companies").select(COLUMNAS).then(({ data, error }) => {
      if (!vivo) return;
      if (error) setError(error.message);
      else setEmpresas(((data ?? []) as Empresa[]).map(normalizarEmpresa));
    });
    return () => { vivo = false; };
  }, [perfil, t]);

  const todas: Oportunidad[] = useMemo(() => {
    if (!perfil || !empresas) return [];
    return empresas.map((empresa) => ({ empresa, score: calcularScore(perfil, empresa, lang) }));
  }, [perfil, empresas, lang]);

  const filtradas = useMemo(() => {
    const f = filtros;
    const lista = todas.filter(({ empresa: e, score }) =>
      (!f.ciudad || e.ciudad === f.ciudad) &&
      score.total >= f.scoreMin &&
      (!f.tipos.length || f.tipos.includes(e.tipo)),
    );
    // The agent learns: past networking activity breaks ties.
    const porScore = (a: Oportunidad, b: Oportunidad) =>
      b.score.total - a.score.total || b.empresa.eventos_previos - a.empresa.eventos_previos || a.empresa.nombre.localeCompare(b.empresa.nombre, lang);
    const cmp: Record<EstadoFiltros["orden"], (a: Oportunidad, b: Oportunidad) => number> = {
      score: porScore,
      actividad: (a, b) => b.empresa.eventos_previos - a.empresa.eventos_previos || porScore(a, b),
      ciclo: (a, b) => (ORDEN_CICLO[a.empresa.ciclo_compra] ?? 9) - (ORDEN_CICLO[b.empresa.ciclo_compra] ?? 9) || porScore(a, b),
      presupuesto: (a, b) => (ORDEN_PRES[b.empresa.presupuesto] ?? -1) - (ORDEN_PRES[a.empresa.presupuesto] ?? -1) || porScore(a, b),
      nombre: (a, b) => a.empresa.nombre.localeCompare(b.empresa.nombre, lang),
    };
    return [...lista].sort(cmp[f.orden]);
  }, [todas, filtros, lang]);

  // Top 10 by heat (regardless of the chosen sort) for the radar average.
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

  const ciudades = useMemo(() => {
    const es = empresas ?? [];
    return [...new Set([...OPCIONES.ciudades, ...es.map((e) => e.ciudad)])]
      .filter((c) => c && es.some((e) => e.ciudad === c))
      .sort((a, b) => label(a, lang).localeCompare(label(b, lang), lang));
  }, [empresas, lang]);

  const maxEventos = useMemo(() => Math.max(1, ...todas.map((o) => o.empresa.eventos_previos)), [todas]);
  const hotTotal = useMemo(() => todas.filter((o) => o.score.total >= 70).length, [todas]);
  const kpis = useMemo(() => ({
    total: filtradas.length,
    hot: filtradas.filter((o) => o.score.total >= 70).length,
    ciudades: new Set(filtradas.map((o) => o.empresa.ciudad)).size,
  }), [filtradas]);

  const verRadar = (id: string) => {
    setSeleccionId(id);
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => radarRef.current?.scrollIntoView({ behavior: reducir ? "auto" : "smooth", block: "start" }));
  };

  if (perfil === undefined) return <p className={s.cargando} role="status">{t("opp.loadingProfile")}</p>;

  if (perfil === null) {
    return (
      <section className={s.cta}>
        <h2>{t("opp.noProfile")}</h2>
        <Link href="/#perfil" className={s.btnPrimario}>{t("opp.noProfileCta")}</Link>
      </section>
    );
  }

  return (
    <div className={s.wrap}>
      {error && <p className={s.error} role="alert">{t("opp.error", { x: error })}</p>}
      {!error && !empresas && <p className={s.cargando} role="status">{t("opp.loading")}</p>}

      {empresas && (
        <>
          <aside className={s.agente}>
            <span className={s.agenteDot} aria-hidden />
            <p>{t("opp.agent", { n: todas.length, hot: hotTotal })}</p>
          </aside>

          <section aria-labelledby="titulo-kpis">
            <h2 id="titulo-kpis" className={s.kicker}>{t("kpi.title")}</h2>
            <div className={s.kpis}>
              <div className={s.kpi}><b>{kpis.total}</b><span>{t("kpi.opps")}</span></div>
              <div className={`${s.kpi} ${s.kpiHot}`}><b>{kpis.hot}</b><span>{t("kpi.hot")}</span></div>
              <div className={s.kpi}><b>{kpis.ciudades}</b><span>{t("kpi.cities")}</span></div>
            </div>
          </section>

          <Filtros
            valor={filtros}
            onChange={setFiltros}
            ciudades={ciudades}
            total={todas.length}
            visibles={filtradas.length}
          />

          <div className={s.grid}>
            <section className={s.panel} aria-labelledby="titulo-mapa">
              <h2 id="titulo-mapa" className={s.h2}>{t("map.title")}</h2>
              <MapaMexico oportunidades={filtradas} seleccionId={seleccion?.empresa.id ?? null} onSelect={setSeleccionId} />
            </section>

            <section className={`${s.panel} ${s.panelRadar}`} ref={radarRef} aria-labelledby="titulo-radar">
              <h2 id="titulo-radar" className={s.h2}>{t("radar.title")}</h2>
              {seleccion ? (
                <>
                  <div className={s.radarSub}>
                    <b>{seleccion.empresa.nombre}</b>
                    <span className={s.muted}>{label(seleccion.empresa.ciudad, lang)}</span>
                    <Temp value={seleccion.score.total} />
                    {seleccion.empresa.id === top10[0]?.empresa.id && <span className={s.badge}>{t("radar.best")}</span>}
                  </div>
                  <RadarScore factores={seleccion.score.factores} promedio={promedioTop10} nombre={seleccion.empresa.nombre} />
                  <table className={s.tablaFactores}>
                    <caption className="sr-only">{t("radar.caption")}</caption>
                    <thead><tr><th scope="col">{t("radar.colFactor")}</th><th scope="col">{t("radar.colPoints")}</th><th scope="col">{t("radar.colWhy")}</th></tr></thead>
                    <tbody>
                      {ORDEN_FACTORES.map((k) => {
                        const f = seleccion.score.factores.find((x) => x.clave === k);
                        if (!f) return null;
                        return (
                          <tr key={k}>
                            <th scope="row">{t(`factor.${k}`)}</th>
                            <td className={s.num}>{f.puntos}/{f.max}</td>
                            <td>{f.razon}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <p className={s.rompehielo}><span className={s.kickerInline}>{t("radar.icebreaker")}</span> {seleccion.score.rompehielo}</p>
                </>
              ) : (
                <p className={s.vacio}>{t("radar.none")}</p>
              )}
            </section>
          </div>

          <section className={s.seccionLista} aria-labelledby="titulo-lista">
            <h2 id="titulo-lista" className={s.h2}>{t("list.title")}</h2>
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
    </div>
  );
}
