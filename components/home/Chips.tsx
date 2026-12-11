"use client";

import { useId } from "react";
import s from "./home.module.css";

type Base = {
  legend: string;
  tag?: string;
  ayuda?: string;
  opciones: readonly string[];
  etiqueta?: (v: string) => string;
  error?: string;
};

type Multi = Base & { multiple: true; valor: string[]; onChange: (v: string[]) => void };
type Unico = Base & { multiple?: false; valor: string; onChange: (v: string) => void };

/** Grupo de chips accesible: usa inputs nativos (checkbox / radio) estilizados como chips. */
export default function Chips(props: Multi | Unico) {
  const name = useId();
  const ayudaId = `${name}-ayuda`;
  const errorId = `${name}-error`;
  const describedBy = [props.ayuda ? ayudaId : "", props.error ? errorId : ""].filter(Boolean).join(" ") || undefined;

  const marcado = (op: string) => (props.multiple ? props.valor.includes(op) : props.valor === op);
  const alternar = (op: string) => {
    if (props.multiple) {
      props.onChange(props.valor.includes(op) ? props.valor.filter((x) => x !== op) : [...props.valor, op]);
    } else {
      props.onChange(op);
    }
  };

  return (
    <fieldset className={s.grupo} aria-describedby={describedBy} aria-invalid={props.error ? true : undefined}>
      <legend className={s.legend}>
        {props.tag && <span className={s.tag}>{props.tag}</span>}
        {props.legend}
        {props.multiple && props.valor.length > 0 && (
          <span className={s.contador}>{props.valor.length} elegid{props.valor.length === 1 ? "o" : "os"}</span>
        )}
      </legend>
      {props.ayuda && <p id={ayudaId} className={s.ayuda}>{props.ayuda}</p>}
      <div className={s.chips}>
        {props.opciones.map((op) => (
          <label key={op} className={s.chip}>
            <input
              type={props.multiple ? "checkbox" : "radio"}
              name={name}
              value={op}
              checked={marcado(op)}
              onChange={() => alternar(op)}
              className={s.srOnly}
            />
            <span>{props.etiqueta ? props.etiqueta(op) : op}</span>
          </label>
        ))}
      </div>
      {props.error && <p id={errorId} className={s.errorCampo} role="alert">{props.error}</p>}
    </fieldset>
  );
}
