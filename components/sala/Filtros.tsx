"use client";

import { useId } from "react";
import s from "./sala.module.css";

type Props = {
  minScore: number;
  onMinScore: (v: number) => void;
  industria: string;
  onIndustria: (v: string) => void;
  industrias: string[];
};

export default function Filtros({ minScore, onMinScore, industria, onIndustria, industrias }: Props) {
  const idRango = useId();
  const idInd = useId();
  return (
    <div className={s.filtros} role="group" aria-label="Filtros">
      <div className={s.filtro}>
        <label htmlFor={idRango} className={s.filtroLabel}>
          Score mínimo <strong className={s.acento}>{minScore}</strong>
        </label>
        <input
          id={idRango}
          type="range"
          min={0}
          max={100}
          step={5}
          value={minScore}
          onChange={(e) => onMinScore(Number(e.target.value))}
          className={s.rango}
          aria-valuetext={`${minScore} de 100`}
        />
      </div>
      <div className={s.filtro}>
        <label htmlFor={idInd} className={s.filtroLabel}>
          Industria
        </label>
        <select id={idInd} value={industria} onChange={(e) => onIndustria(e.target.value)} className={s.select}>
          <option value="">Todas</option>
          {industrias.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
