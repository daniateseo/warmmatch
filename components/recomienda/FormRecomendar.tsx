"use client";
import { forwardRef, useState, type FormEvent } from "react";
import type { Empresa } from "@/lib/types";
import { comisionEstimada, formatoMXN } from "./comision";
import s from "./recomienda.module.css";

type Props = {
  empresas: Empresa[];
  destacadas: string[];          // ids de "matches que no son para ti" (se listan primero)
  empresaId: string;
  onEmpresa: (id: string) => void;
  avisoEsParaTi: boolean;        // la empresa seleccionada sí busca lo que tú ofreces
  enviar: (datos: { empresa_id: string; recomendado_nombre: string; nota: string | null }) => Promise<string | null>;
  deshabilitado?: string | null; // motivo por el que no se puede enviar (p. ej. sin Supabase)
};

const NOTA_MAX = 500;

const FormRecomendar = forwardRef<HTMLFormElement, Props>(function FormRecomendar(
  { empresas, destacadas, empresaId, onEmpresa, avisoEsParaTi, enviar, deshabilitado },
  ref,
) {
  const [nombre, setNombre] = useState("");
  const [nota, setNota] = useState("");
  const [estado, setEstado] = useState<{ tipo: "ok" | "error"; msg: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const empresa = empresas.find((e) => e.id === empresaId);
  const setDest = new Set(destacadas);
  const primero = destacadas.map((id) => empresas.find((e) => e.id === id)).filter((e): e is Empresa => !!e);
  const resto = empresas.filter((e) => !setDest.has(e.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setEstado(null);
    const n = nombre.trim();
    const t = nota.trim();
    if (!empresaId) return setEstado({ tipo: "error", msg: "Elige la empresa a la que quieres recomendar a alguien." });
    if (n.length < 2 || n.length > 120) return setEstado({ tipo: "error", msg: "Escribe el nombre de quien recomiendas (2 a 120 caracteres)." });
    if (t.length > NOTA_MAX) return setEstado({ tipo: "error", msg: `La nota no puede pasar de ${NOTA_MAX} caracteres.` });
    setEnviando(true);
    const err = await enviar({ empresa_id: empresaId, recomendado_nombre: n, nota: t || null });
    setEnviando(false);
    if (err) return setEstado({ tipo: "error", msg: `No se pudo enviar: ${err}` });
    setEstado({
      tipo: "ok",
      msg: `¡Listo! Recomendaste a ${n} con ${empresa?.nombre ?? "la empresa"}. Si cierran, ganarías ~${formatoMXN(comisionEstimada(empresa?.presupuesto))} (estimado).`,
    });
    setNombre("");
    setNota("");
  }

  return (
    <form ref={ref} className={s.form} onSubmit={onSubmit} noValidate aria-describedby={deshabilitado ? "form-deshab" : undefined}>
      <div className={s.campo}>
        <label htmlFor="rec-empresa" className={s.label}>Empresa</label>
        <select id="rec-empresa" className={s.input} value={empresaId} onChange={(e) => onEmpresa(e.target.value)} required>
          <option value="">Elige una empresa…</option>
          {primero.length > 0 && (
            <optgroup label="Matches que no son para ti">
              {primero.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </optgroup>
          )}
          <optgroup label={primero.length ? "Todas las demás" : "Empresas"}>
            {resto.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </optgroup>
        </select>
        {empresa && (
          <p className={s.ayuda}>
            Buscan: {(empresa.necesidades ?? []).join(", ") || "—"} · comisión{" "}
            <strong>{formatoMXN(comisionEstimada(empresa.presupuesto))}</strong> <span className={s.tagEstimado}>estimado</span>
          </p>
        )}
        {empresa && avisoEsParaTi && (
          <p className={s.aviso}>Ojo: esta empresa sí busca algo que tú ofreces. Puedes acercarte directo… o recomendar igual.</p>
        )}
      </div>

      <div className={s.campo}>
        <label htmlFor="rec-nombre" className={s.label}>¿A quién recomiendas?</label>
        <input
          id="rec-nombre" className={s.input} value={nombre} onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre y empresa de tu contacto" minLength={2} maxLength={120} required autoComplete="off"
        />
      </div>

      <div className={s.campo}>
        <label htmlFor="rec-nota" className={s.label}>Nota <span className={s.opcional}>(opcional)</span></label>
        <textarea
          id="rec-nota" className={`${s.input} ${s.textarea}`} value={nota} onChange={(e) => setNota(e.target.value)}
          maxLength={NOTA_MAX} rows={3} placeholder="Por qué es buena opción, cómo contactarle…" aria-describedby="rec-nota-cont"
        />
        <p id="rec-nota-cont" className={s.ayuda}>{nota.length}/{NOTA_MAX}</p>
      </div>

      {deshabilitado && <p id="form-deshab" className={s.aviso}>{deshabilitado}</p>}

      <button type="submit" className={s.btn} disabled={enviando || !!deshabilitado}>
        {enviando ? "Enviando…" : "Enviar recomendación"}
      </button>

      <p role="status" aria-live="polite" className={estado ? (estado.tipo === "ok" ? s.exito : s.error) : s.srOnly}>
        {estado?.msg ?? ""}
      </p>
    </form>
  );
});

export default FormRecomendar;
