"use client";
import type { Empresa } from "@/lib/types";
import { useLang, useT } from "@/lib/i18n";
import { label } from "@/lib/labels";
import { TIPOS } from "./util";
import s from "./oportunidades.module.css";

export type Orden = "score" | "actividad" | "ciclo" | "presupuesto" | "nombre";

export type EstadoFiltros = {
  ciudad: string;
  scoreMin: number;
  tipos: Empresa["tipo"][];
  orden: Orden;
};

export const FILTROS_INICIALES: EstadoFiltros = { ciudad: "", scoreMin: 0, tipos: [], orden: "score" };

const ORDENES: Orden[] = ["score", "actividad", "ciclo", "presupuesto", "nombre"];

type Props = {
  valor: EstadoFiltros;
  onChange: (v: EstadoFiltros) => void;
  ciudades: string[];
  total: number;
  visibles: number;
};

export function contarActivos(f: EstadoFiltros) {
  return (f.ciudad ? 1 : 0) + (f.scoreMin > 0 ? 1 : 0) + (f.tipos.length ? 1 : 0);
}

export default function Filtros({ valor: f, onChange, ciudades, total, visibles }: Props) {
  const t = useT("network");
  const lang = useLang();
  const set = <K extends keyof EstadoFiltros>(k: K, v: EstadoFiltros[K]) => onChange({ ...f, [k]: v });
  const activos = contarActivos(f);

  return (
    <section className={s.filtros} aria-labelledby="titulo-filtros">
      <h2 id="titulo-filtros" className={s.kicker}>{t("filters.title")}</h2>

      <div className={s.chips} role="group" aria-label={t("filters.type")}>
        <span className={s.campoLbl} aria-hidden>{t("filters.type")}</span>
        {TIPOS.map((tp) => {
          const on = f.tipos.includes(tp);
          return (
            <button key={tp} type="button" aria-pressed={on} className={s.chip}
              onClick={() => set("tipos", on ? f.tipos.filter((x) => x !== tp) : [...f.tipos, tp])}>
              {label(tp, lang)}
            </button>
          );
        })}
      </div>

      <div className={s.filtrosFila}>
        <label className={s.campo}>
          <span className={s.campoLbl}>{t("filters.city")}</span>
          <select value={f.ciudad} onChange={(e) => set("ciudad", e.target.value)}>
            <option value="">{t("filters.allCities")}</option>
            {ciudades.map((c) => <option key={c} value={c}>{label(c, lang)}</option>)}
          </select>
        </label>
        <label className={`${s.campo} ${s.campoRango}`}>
          <span className={s.campoLbl}>{t("filters.minHeat")} <b className={s.num}>{f.scoreMin}°</b></span>
          <input type="range" min={0} max={90} step={5} value={f.scoreMin}
            aria-valuetext={`${f.scoreMin}°`}
            onChange={(e) => set("scoreMin", Number(e.target.value))} />
        </label>
        <label className={s.campo}>
          <span className={s.campoLbl}>{t("filters.sort")}</span>
          <select value={f.orden} onChange={(e) => set("orden", e.target.value as Orden)}>
            {ORDENES.map((o) => <option key={o} value={o}>{t(`sort.${o}`)}</option>)}
          </select>
        </label>
      </div>

      <div className={s.filtrosPie}>
        <span className={s.conteo} aria-live="polite">{t("filters.count", { v: visibles, n: total })}</span>
        {activos > 0 && (
          <button type="button" className={s.limpiar} onClick={() => onChange({ ...FILTROS_INICIALES, orden: f.orden })}>
            {t("filters.clear", { n: activos })}
          </button>
        )}
      </div>
    </section>
  );
}
