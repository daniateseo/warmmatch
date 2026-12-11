"use client";

import { useId } from "react";
import { useLang, useT } from "@/lib/i18n";
import { label } from "@/lib/labels";
import s from "./home.module.css";

type Base = {
  legend: string;
  tag?: string;
  ayuda?: string;
  /** Stored values (Spanish, from OPCIONES). Shown with label(v, lang). */
  opciones: readonly string[];
  error?: string;
  opcional?: boolean;
};

type Multi = Base & { multiple: true; valor: string[]; onChange: (v: string[]) => void };
type Unico = Base & { multiple?: false; valor: string; onChange: (v: string) => void };

/** Accessible chip group: native checkboxes / radios styled as chips. */
export default function Chips(props: Multi | Unico) {
  const t = useT("form");
  const lang = useLang();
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
  const n = props.multiple ? props.valor.length : 0;

  return (
    <fieldset className={s.grupo} aria-describedby={describedBy} aria-invalid={props.error ? true : undefined}>
      <legend className={s.legend}>
        {props.tag && <span className={s.tag}>{props.tag}</span>}
        <span>
          {props.legend}
          {props.opcional && <span className={s.opcional}> {t("field.optional")}</span>}
        </span>
        {n > 0 && (
          <span className={s.contador} aria-live="polite">
            {n === 1 ? t("chips.countOne") : t("chips.countMany", { n })}
          </span>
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
            <span className={s.chipCara}>
              <svg className={s.check} width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8.5 6.5 12 13 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {label(op, lang)}
            </span>
          </label>
        ))}
      </div>
      {props.error && <p id={errorId} className={s.errorCampo} role="alert">{props.error}</p>}
    </fieldset>
  );
}
