import { COMISION_PCT_DEFAULT, PRESUPUESTO_MXN, PRESUPUESTO_TEXTO, comisionEstimada, formatoMXN } from "./comision";
import s from "./recomienda.module.css";

const PASOS = [
  { t: "Detectas un match que no es para ti", d: "Una empresa tiene alto potencial comercial, pero busca algo que tú no vendes." },
  { t: "Recomiendas a alguien de tu red", d: "Un colega, socio o proveedor de confianza que sí resuelve esa necesidad." },
  { t: `Ganas ${COMISION_PCT_DEFAULT}% si cierra`, d: "Si el trato se concreta, recibes una comisión sobre el valor del contrato." },
];

export default function ComoFunciona() {
  const ejemplo = "500k-2M" as const;
  return (
    <section className={s.seccion} aria-labelledby="como-funciona">
      <h2 id="como-funciona" className={s.h2}>Cómo funciona</h2>
      <ol className={s.pasos}>
        {PASOS.map((p, i) => (
          <li key={p.t} className={s.paso}>
            <span className={s.pasoNum} aria-hidden>{i + 1}</span>
            <div>
              <strong className={s.pasoT}>{p.t}</strong>
              <p className={s.pasoD}>{p.d}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className={s.ejemplo}>
        <p className={s.ejemploT}>Ejemplo</p>
        <p>
          Una empresa con presupuesto de <strong>{PRESUPUESTO_TEXTO[ejemplo]}</strong> busca ciberseguridad. Tú haces
          apps, pero conoces a alguien que hace ciberseguridad. Si cierran un trato de{" "}
          <strong>{formatoMXN(PRESUPUESTO_MXN[ejemplo])}</strong> (punto medio del rango), tu {COMISION_PCT_DEFAULT}% sería:
        </p>
        <p className={s.ejemploMonto}>
          {formatoMXN(comisionEstimada(ejemplo))} <span className={s.tagEstimado}>estimado</span>
        </p>
        <p className={s.nota}>
          Valores de referencia por rango: {(Object.keys(PRESUPUESTO_MXN) as (keyof typeof PRESUPUESTO_MXN)[])
            .map((k) => `${k} → ${formatoMXN(PRESUPUESTO_MXN[k])}`).join(" · ")}. El monto real depende del contrato.
        </p>
      </div>
    </section>
  );
}
