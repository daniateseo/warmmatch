"use client";
import Link from "next/link";
import { useState } from "react";
import type { MiPerfil } from "@/lib/perfil-local";
import { ACTIVIDAD_ALTA, ETIQUETA_CICLO, ETIQUETA_TIPO, claseNivel, copiarTexto, mensajeIntro, rutaCalida, type Oportunidad } from "./util";
import s from "./oportunidades.module.css";

type Props = {
  oportunidades: Oportunidad[];
  perfil: MiPerfil;
  seleccionId: string | null;
  onVerRadar: (id: string) => void;
  maxEventos: number;
};

const PAGINA = 15;

export default function ListaEmpresas({ oportunidades, perfil, seleccionId, onVerRadar, maxEventos }: Props) {
  const [limite, setLimite] = useState(PAGINA);
  const [abierto, setAbierto] = useState<string | null>(null);

  if (!oportunidades.length) {
    return <p className={s.vacio}>Ninguna organización cumple estos filtros. Prueba bajar el score mínimo o limpiar filtros.</p>;
  }

  return (
    <>
      <ol className={s.lista}>
        {oportunidades.slice(0, limite).map((op, i) => (
          <Tarjeta
            key={op.empresa.id}
            op={op}
            rango={i + 1}
            perfil={perfil}
            seleccionada={op.empresa.id === seleccionId}
            vinculando={abierto === op.empresa.id}
            onVincular={() => setAbierto((a) => (a === op.empresa.id ? null : op.empresa.id))}
            onVerRadar={() => onVerRadar(op.empresa.id)}
            maxEventos={maxEventos}
          />
        ))}
      </ol>
      {oportunidades.length > limite && (
        <button type="button" className={s.verMas} onClick={() => setLimite((l) => l + PAGINA)}>
          Ver más ({oportunidades.length - limite} restantes)
        </button>
      )}
    </>
  );
}

function Tarjeta({ op, rango, perfil, seleccionada, vinculando, onVincular, onVerRadar, maxEventos }: {
  op: Oportunidad; rango: number; perfil: MiPerfil; seleccionada: boolean; vinculando: boolean;
  onVincular: () => void; onVerRadar: () => void; maxEventos: number;
}) {
  const e = op.empresa;
  const nv = claseNivel(op.score.total);
  const via = rutaCalida(perfil, e);
  const activa = e.eventos_previos >= ACTIVIDAD_ALTA;

  return (
    <li className={`${s.tarjeta} ${seleccionada ? s.tarjetaSel : ""}`}>
      <div className={s.tarjetaCab}>
        <span className={s.rango}>#{rango}</span>
        <div className={s.tarjetaTitulo}>
          <h3>{e.nombre}</h3>
          <p className={s.meta}>
            <span className={s.badge}>{ETIQUETA_TIPO[e.tipo]}</span> {e.industria} · {e.ciudad} · {e.presupuesto} · ciclo {ETIQUETA_CICLO[e.ciclo_compra] ?? e.ciclo_compra}
          </p>
        </div>
        <div className={`${s.score} ${s[`s_${nv}`]}`} aria-label={`Score ${op.score.total} de 100, nivel ${nv}`}>
          <b>{op.score.total}</b>
          <span>{nv}</span>
        </div>
      </div>

      <div className={s.barraScore} aria-hidden><i className={s[`b_${nv}`]} style={{ width: `${op.score.total}%` }} /></div>

      <ul className={s.razones}>
        {op.score.razones.map((r) => <li key={r}>{r}</li>)}
      </ul>

      <div className={s.actividad}>
        <span>Actividad en networking:</span>
        <span className={s.actBarra} aria-hidden>
          <i style={{ width: `${maxEventos ? (e.eventos_previos / maxEventos) * 100 : 0}%` }} />
        </span>
        <span><b>{e.eventos_previos}</b> evento{e.eventos_previos === 1 ? "" : "s"}{activa ? " · muy activa" : ""}</span>
      </div>

      {via.length > 0 ? (
        <p className={s.ruta}>Ruta cálida: te vincula vía <b>{via.join(", ")}</b></p>
      ) : e.asociaciones.length > 0 ? (
        <p className={s.rutaFria}>Sin asociación en común. Participa en: {e.asociaciones.join(", ")}</p>
      ) : null}

      <div className={s.acciones}>
        <button type="button" className={s.btnPrimario} aria-expanded={vinculando} onClick={onVincular}>
          {vinculando ? "Cerrar" : "Vincular"}
        </button>
        <button type="button" className={s.btnSecundario} onClick={onVerRadar}>Ver radar</button>
        <Link href={`/recomienda?empresa=${encodeURIComponent(e.id)}`} className={s.enlaceRecomendar}>
          No es para mí — recomendar
        </Link>
      </div>

      {vinculando && <PanelVincular op={op} perfil={perfil} via={via} />}
    </li>
  );
}

function PanelVincular({ op, perfil, via }: { op: Oportunidad; perfil: MiPerfil; via: string[] }) {
  const [texto, setTexto] = useState(() => mensajeIntro(perfil, op.empresa));
  const [estado, setEstado] = useState<"" | "ok" | "error">("");

  const copiar = async () => {
    const ok = await copiarTexto(texto);
    setEstado(ok ? "ok" : "error");
    if (ok) setTimeout(() => setEstado(""), 2500);
  };

  return (
    <div className={s.panelVincular}>
      {via.length > 0 ? (
        <p className={s.camino}>
          <span className={s.nodo}>Tú</span>
          <span className={s.flecha} aria-hidden>→</span>
          <span className={`${s.nodo} ${s.nodoVia}`}>{via[0]}</span>
          <span className={s.flecha} aria-hidden>→</span>
          <span className={s.nodo}>{op.empresa.nombre}</span>
        </p>
      ) : (
        <p className={s.notaPanel}>
          No comparten asociación. Mejor ruta: pide una intro en {op.empresa.asociaciones[0] ?? "el próximo evento de networking"} o usa este mensaje en frío.
        </p>
      )}
      <p className={s.notaPanel}>Aún no tenemos datos de contacto: copia este mensaje y envíalo por el canal de {via[0] ?? "tu red"} o LinkedIn.</p>
      <label className={s.campoMensaje}>
        <span>Mensaje sugerido (puedes editarlo)</span>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} />
      </label>
      <div className={s.acciones}>
        <button type="button" className={s.btnPrimario} onClick={copiar}>Copiar mensaje</button>
        <span className={s.copiado} role="status">
          {estado === "ok" ? "Copiado al portapapeles" : estado === "error" ? "No se pudo copiar; selecciónalo y cópialo a mano" : ""}
        </span>
      </div>
    </div>
  );
}
