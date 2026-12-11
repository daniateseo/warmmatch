import { CICLO_TEXTO, PRESUPUESTO_TEXTO, formatoMXN, type MatchAjeno } from "./comision";
import s from "./recomienda.module.css";

type Props = {
  matches: MatchAjeno[];
  seleccionada: string;
  onRecomendar: (empresaId: string) => void;
};

export default function MatchesAjenos({ matches, seleccionada, onRecomendar }: Props) {
  if (matches.length === 0) {
    return (
      <p className={s.vacio}>
        No encontramos empresas con necesidades fuera de tu oferta. ¡Parece que tú cubres casi todo!
      </p>
    );
  }
  return (
    <ul className={s.grid}>
      {matches.map((m) => {
        const e = m.empresa;
        const activa = e.id === seleccionada;
        return (
          <li key={e.id} className={`${s.card} ${activa ? s.cardActiva : ""}`}>
            <div className={s.cardHead}>
              <div>
                <h3 className={s.cardT}>{e.nombre}</h3>
                <p className={s.cardMeta}>{e.industria} · {e.ciudad}</p>
              </div>
              <span className={s.potencial} title="Potencial de referido (0–100)">
                <span className={s.srOnly}>Potencial </span>{m.potencial}
              </span>
            </div>

            <p className={s.necesidad}>
              Buscan <strong>{m.faltantes[0]}</strong> — ¿conoces a alguien?
            </p>
            {m.faltantes.length > 1 && (
              <p className={s.cardMeta}>También: {m.faltantes.slice(1).join(", ")}</p>
            )}

            <ul className={s.chips} aria-label="Por qué es atractiva">
              <li className={s.chip}>Presupuesto {PRESUPUESTO_TEXTO[e.presupuesto]}</li>
              <li className={s.chip}>{CICLO_TEXTO[e.ciclo_compra]}</li>
              {e.eventos_previos > 0 && <li className={s.chip}>{e.eventos_previos} eventos previos</li>}
              {m.razones.slice(0, 2).map((r) => <li key={r} className={`${s.chip} ${s.chipCalido}`}>{r}</li>)}
            </ul>

            <div className={s.cardPie}>
              <p className={s.comision}>
                <span className={s.comisionLbl}>Tu comisión</span>
                <strong>{formatoMXN(m.comision)}</strong> <span className={s.tagEstimado}>estimado</span>
              </p>
              <button
                type="button"
                className={s.btnSec}
                onClick={() => onRecomendar(e.id)}
                aria-pressed={activa}
              >
                {activa ? "Seleccionada" : "Recomendar a alguien"}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
