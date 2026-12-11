"use client";

import { useState } from "react";
import { nivel } from "@/lib/scoring";
import { ETIQUETA_FACTOR, iniciales, type Match } from "./sala-utils";
import s from "./sala.module.css";

const TEXTO_NIVEL = { alto: "Encaje alto", medio: "Encaje medio", bajo: "Encaje bajo" } as const;

type Props = { match: Match; posicion: number; nuevo: boolean };

export default function TarjetaPerfil({ match, posicion, nuevo }: Props) {
  const { asistente: a, score } = match;
  const nv = nivel(score.total);
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(score.rompehielo.replace(/^"|"$/g, ""));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      /* portapapeles no disponible: no pasa nada */
    }
  };

  return (
    <article id={`p-${a.id}`} className={`${s.tarjeta} ${nuevo ? s.tarjetaNueva : ""}`} aria-label={`${a.nombre}, ${score.total} de 100`}>
      <div className={s.tarjetaTop}>
        <span className={s.posicion} aria-label={`Posición ${posicion}`}>
          {posicion}
        </span>
        <span className={s.avatar} aria-hidden>
          {iniciales(a.nombre)}
        </span>
        <div className={s.identidad}>
          <h3 className={s.nombre}>
            {a.nombre}
            {nuevo && <span className={s.nuevo}>acaba de llegar</span>}
          </h3>
          <p className={s.cargo}>{[a.cargo, a.empresa].filter(Boolean).join(" · ")}</p>
          <p className={s.chips}>
            {a.industria && <span className={s.chip}>{a.industria}</span>}
            {a.ciudad && <span className={s.chip}>{a.ciudad}</span>}
          </p>
        </div>
        <div className={s.scoreCol}>
          <span className={`${s.badge} ${s[`badge_${nv}`]}`}>{score.total}</span>
          <span className={s.nivelTexto}>{TEXTO_NIVEL[nv]}</span>
        </div>
      </div>

      <ul className={s.razones} aria-label="Por qué hablar">
        {score.razones.map((r, i) => (
          <li key={`${i}-${r}`} className={s.razon}>
            {r}
          </li>
        ))}
      </ul>

      <div className={s.rompehielo}>
        <p className={s.rompeTexto}>
          <span className={s.rompeEtiqueta}>Abre con:</span> {score.rompehielo}
        </p>
        <button type="button" className={s.botonCopiar} onClick={copiar} aria-live="polite">
          {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>

      <details className={s.desglose}>
        <summary className={s.desgloseResumen}>Ver desglose del score</summary>
        <dl className={s.factores}>
          {score.factores.map((f) => {
            const pct = f.max ? Math.round((f.puntos / f.max) * 100) : 0;
            return (
              <div key={f.clave} className={s.factor}>
                <dt className={s.factorNombre}>
                  {ETIQUETA_FACTOR[f.clave] ?? f.clave}
                  <span className={s.factorPuntos}>
                    {f.puntos}/{f.max}
                  </span>
                </dt>
                <dd className={s.factorDd}>
                  <span className={s.barra} aria-hidden>
                    <span className={s.barraRelleno} style={{ width: `${pct}%` }} />
                  </span>
                  <span className={s.factorRazon}>{f.razon}</span>
                </dd>
              </div>
            );
          })}
        </dl>
      </details>
    </article>
  );
}
