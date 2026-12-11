"use client";

import type { Evento } from "@/lib/types";
import type { MiPerfil } from "@/lib/perfil-local";
import { nivel } from "@/lib/scoring";
import type { Match } from "./sala-utils";
import { iniciales } from "./sala-utils";
import s from "./sala.module.css";

type Props = {
  evento: Evento | null;
  perfil: MiPerfil;
  probabilidad: number;
  personas: number;
  altos: number;
  topN: number;
  mejor: Match | null;
  mejorEsNuevo: boolean;
  vivo: "conectando" | "en-vivo" | "sin-conexion";
  cargando: boolean;
};

const TEXTO_VIVO = { conectando: "Conectando…", "en-vivo": "En vivo", "sin-conexion": "Sin tiempo real" } as const;

export default function Encabezado({
  evento, perfil, probabilidad, personas, altos, topN, mejor, mejorEsNuevo, vivo, cargando,
}: Props) {
  const nv = nivel(probabilidad);
  return (
    <header className={s.encabezado}>
      <div className={s.filaMeta}>
        <p className={s.kicker}>
          {evento ? `${evento.nombre} · ${evento.sede}` : "Sala del evento"}
        </p>
        <span className={`${s.vivo} ${s[`vivo_${vivo.replace("-", "_")}`]}`}>
          <span className={s.vivoPunto} aria-hidden />
          {TEXTO_VIVO[vivo]}
        </span>
      </div>

      <h1 className={s.titulo}>WarmMatch: siéntate aquí.</h1>

      <div className={s.probabilidad}>
        <div
          className={`${s.anillo} ${s[`anillo_${nv}`]}`}
          style={{ ["--p" as string]: cargando ? 0 : probabilidad }}
          role="img"
          aria-label={cargando ? "Calculando probabilidad" : `Probabilidad de conectar: ${probabilidad} por ciento`}
        >
          <span className={s.anilloValor} aria-hidden>
            {cargando ? "…" : probabilidad}
            {!cargando && <small>%</small>}
          </span>
        </div>
        <div>
          <p className={s.probTexto}>
            En esta sala tu probabilidad de conectar es{" "}
            <strong className={s.acento}>{cargando ? "…" : `${probabilidad}%`}</strong>
          </p>
          <p className={s.stats}>
            <span>
              <strong>{personas}</strong> {personas === 1 ? "persona" : "personas"} en la sala
            </span>
            <span aria-hidden>·</span>
            <span>
              <strong>{altos}</strong> con encaje alto
            </span>
          </p>
        </div>
      </div>
      <p className={s.nota}>
        Cómo se calcula: promedio del score comercial (0–100) de tus {topN > 0 ? topN : TOP_TEXT} mejores matches en la
        sala, porque en un evento realmente alcanzas unas 5 conversaciones de calidad. Encaje alto = score ≥ 70.
        Calculado para {perfil.nombre}
        {perfil.empresa ? ` (${perfil.empresa})` : ""}.
      </p>

      {mejor && (
        <a href={`#p-${mejor.asistente.id}`} className={s.hero}>
          <span className={s.heroEtiqueta}>
            Siéntate con…
            {mejorEsNuevo && <span className={s.nuevo}>acaba de llegar</span>}
          </span>
          <span className={s.heroFila}>
            <span className={s.avatarGrande} aria-hidden>
              {iniciales(mejor.asistente.nombre)}
            </span>
            <span className={s.heroInfo}>
              <span className={s.heroNombre}>{mejor.asistente.nombre}</span>
              <span className={s.heroCargo}>
                {[mejor.asistente.cargo, mejor.asistente.empresa].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span className={`${s.badge} ${s[`badge_${nivel(mejor.score.total)}`]}`}>
              {mejor.score.total}
            </span>
          </span>
          <span className={s.heroRazon}>{mejor.score.razones[0]}</span>
          <span className={s.heroRompe}>
            <span className={s.rompeEtiqueta}>Abre con:</span> {mejor.score.rompehielo}
          </span>
        </a>
      )}
    </header>
  );
}

const TOP_TEXT = "5";
