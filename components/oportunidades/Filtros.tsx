"use client";
import { OPCIONES, type Empresa } from "@/lib/types";
import { ETIQUETA_CICLO, ETIQUETA_TIPO } from "./util";
import s from "./oportunidades.module.css";

export type Orden = "score" | "actividad" | "ciclo" | "presupuesto" | "nombre";

export type EstadoFiltros = {
  ciudad: string;
  scoreMin: number;
  servicio: string;
  necesidad: string;
  industria: string;
  presupuesto: string;
  ciclo: string;
  asociacion: string;
  tipos: Empresa["tipo"][];
  orden: Orden;
};

export const FILTROS_INICIALES: EstadoFiltros = {
  ciudad: "", scoreMin: 0, servicio: "", necesidad: "", industria: "", presupuesto: "", ciclo: "", asociacion: "",
  tipos: [], orden: "score",
};

const TIPOS: Empresa["tipo"][] = ["empresa", "camara", "asociacion", "fundacion"];

type Props = {
  valor: EstadoFiltros;
  onChange: (v: EstadoFiltros) => void;
  ciudades: string[];
  industrias: string[];
  servicios: string[];
  asociaciones: string[];
  total: number;
  visibles: number;
};

export function contarActivos(f: EstadoFiltros) {
  return [f.ciudad, f.servicio, f.necesidad, f.industria, f.presupuesto, f.ciclo, f.asociacion].filter(Boolean).length
    + (f.scoreMin > 0 ? 1 : 0) + (f.tipos.length ? 1 : 0);
}

function Selector({ etiqueta, valor, opciones, onChange, todos = "Todas" }: {
  etiqueta: string; valor: string; opciones: { v: string; t: string }[]; onChange: (v: string) => void; todos?: string;
}) {
  return (
    <label className={s.campo}>
      <span>{etiqueta}</span>
      <select value={valor} onChange={(e) => onChange(e.target.value)}>
        <option value="">{todos}</option>
        {opciones.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
      </select>
    </label>
  );
}

const op = (xs: string[]) => xs.map((x) => ({ v: x, t: x }));

export default function Filtros({ valor: f, onChange, ciudades, industrias, servicios, asociaciones, total, visibles }: Props) {
  const set = <K extends keyof EstadoFiltros>(k: K, v: EstadoFiltros[K]) => onChange({ ...f, [k]: v });
  const activos = contarActivos(f);

  return (
    <section className={s.filtros} aria-label="Filtros">
      <div className={s.filtrosFila}>
        <Selector etiqueta="Ubicación" valor={f.ciudad} opciones={op(ciudades)} onChange={(v) => set("ciudad", v)} />
        <label className={`${s.campo} ${s.campoRango}`}>
          <span>Score mínimo: <b>{f.scoreMin}</b></span>
          <input type="range" min={0} max={90} step={5} value={f.scoreMin} onChange={(e) => set("scoreMin", Number(e.target.value))} />
        </label>
        <Selector etiqueta="Ofrece (servicio)" valor={f.servicio} opciones={op(servicios)} onChange={(v) => set("servicio", v)} todos="Cualquiera" />
        <Selector etiqueta="Necesita (tangible)" valor={f.necesidad} opciones={op(servicios)} onChange={(v) => set("necesidad", v)} todos="Cualquiera" />
        <Selector etiqueta="Industria" valor={f.industria} opciones={op(industrias)} onChange={(v) => set("industria", v)} />
        <Selector etiqueta="Presupuesto" valor={f.presupuesto} opciones={op(OPCIONES.presupuestos)} onChange={(v) => set("presupuesto", v)} todos="Todos" />
        <Selector etiqueta="Ciclo de compra" valor={f.ciclo} opciones={OPCIONES.ciclos.map((c) => ({ v: c, t: ETIQUETA_CICLO[c] ?? c }))} onChange={(v) => set("ciclo", v)} todos="Todos" />
        <Selector etiqueta="Asociación / cámara" valor={f.asociacion} opciones={op(asociaciones)} onChange={(v) => set("asociacion", v)} />
        <label className={s.campo}>
          <span>Ordenar por</span>
          <select value={f.orden} onChange={(e) => set("orden", e.target.value as Orden)}>
            <option value="score">Score (desempate: actividad)</option>
            <option value="actividad">Actividad en networking</option>
            <option value="ciclo">Ciclo de compra más corto</option>
            <option value="presupuesto">Presupuesto más alto</option>
            <option value="nombre">Nombre (A–Z)</option>
          </select>
        </label>
      </div>

      <div className={s.filtrosFila2}>
        <div className={s.chips} role="group" aria-label="Tipo de organización">
          {TIPOS.map((t) => {
            const on = f.tipos.includes(t);
            return (
              <button key={t} type="button" aria-pressed={on} className={s.chip}
                onClick={() => set("tipos", on ? f.tipos.filter((x) => x !== t) : [...f.tipos, t])}>
                {ETIQUETA_TIPO[t]}
              </button>
            );
          })}
        </div>
        <span className={s.conteo} aria-live="polite">{visibles} de {total} organizaciones</span>
        {activos > 0 && (
          <button type="button" className={s.limpiar} onClick={() => onChange({ ...FILTROS_INICIALES, orden: f.orden })}>
            Limpiar filtros ({activos})
          </button>
        )}
      </div>
    </section>
  );
}
