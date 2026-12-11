"use client";
import type { Factor } from "@/lib/scoring";
import { ETIQUETA_FACTOR, ORDEN_FACTORES } from "./util";
import s from "./oportunidades.module.css";

type Props = {
  factores: Factor[];
  /** Promedio por factor (0..1) del top 10, opcional como referencia. */
  promedio?: Record<string, number> | null;
  nombre: string;
};

const W = 400, H = 330, CX = W / 2, CY = H / 2 + 4, R = 102;

function punto(i: number, v: number, n: number): [number, number] {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
  return [CX + Math.cos(a) * R * v, CY + Math.sin(a) * R * v];
}

export default function RadarScore({ factores, promedio, nombre }: Props) {
  const porClave = new Map(factores.map((f) => [f.clave, f]));
  const ejes = ORDEN_FACTORES.map((k) => porClave.get(k)).filter((f): f is Factor => !!f);
  const n = ejes.length;
  const valores = ejes.map((f) => (f.max ? f.puntos / f.max : 0));
  const poly = (vals: number[]) => vals.map((v, i) => punto(i, Math.max(0.02, v), n).map((c) => c.toFixed(1)).join(",")).join(" ");

  const resumen = ejes.map((f) => `${ETIQUETA_FACTOR[f.clave]} ${f.puntos} de ${f.max}`).join("; ");

  return (
    <figure className={s.radarFig}>
      <svg viewBox={`0 0 ${W} ${H}`} className={s.radarSvg} role="img" aria-label={`Factores del score de ${nombre}: ${resumen}`}>
        {/* anillos de referencia */}
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <polygon key={r} points={poly(ejes.map(() => r))} className={s.radarAnillo} />
        ))}
        {ejes.map((_, i) => {
          const [x, y] = punto(i, 1, n);
          return <line key={i} x1={CX} y1={CY} x2={x} y2={y} className={s.radarEje} />;
        })}

        {promedio && (
          <polygon points={poly(ejes.map((f) => promedio[f.clave] ?? 0))} className={s.radarPromedio} />
        )}
        <polygon points={poly(valores)} className={s.radarArea} />
        {valores.map((v, i) => {
          const [x, y] = punto(i, Math.max(0.02, v), n);
          const f = ejes[i];
          return (
            <circle key={f.clave} cx={x} cy={y} r={4} className={s.radarPunto}>
              <title>{`${ETIQUETA_FACTOR[f.clave]}: ${f.puntos}/${f.max} — ${f.razon}`}</title>
            </circle>
          );
        })}

        {/* etiquetas directas: nombre del factor + puntos/max */}
        {ejes.map((f, i) => {
          const [x, y] = punto(i, 1.2, n);
          const cos = Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / n);
          const anchor = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
          const arriba = y < CY - R * 0.9;
          return (
            <text key={f.clave} x={x} y={arriba ? y - 6 : y} textAnchor={anchor} className={s.radarTexto}>
              <tspan x={x} dy={0}>{ETIQUETA_FACTOR[f.clave]}</tspan>
              <tspan x={x} dy={14} className={s.radarValor}>{f.puntos}/{f.max}</tspan>
            </text>
          );
        })}
      </svg>
      <figcaption className={s.leyenda}>
        <span><i className={s.legArea} aria-hidden /> {nombre}</span>
        {promedio && <span><i className={s.legPromedio} aria-hidden /> Promedio de tu top 10</span>}
      </figcaption>
    </figure>
  );
}
