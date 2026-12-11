"use client";
import Link from "next/link";
import { useState } from "react";
import type { MiPerfil } from "@/lib/perfil-local";
import { useLang, useT } from "@/lib/i18n";
import { label } from "@/lib/labels";
import { level } from "@/lib/mode";
import { Temp } from "@/components/brand/Brand";
import { ACTIVIDAD_ALTA, copiarTexto, mensajeIntro, rutaCalida, type Oportunidad } from "./util";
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
  const t = useT("network");
  const [limite, setLimite] = useState(PAGINA);
  const [abierto, setAbierto] = useState<string | null>(null);

  if (!oportunidades.length) return <p className={s.vacio}>{t("list.empty")}</p>;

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
          {t("list.more", { n: oportunidades.length - limite })}
        </button>
      )}
    </>
  );
}

function Tarjeta({ op, rango, perfil, seleccionada, vinculando, onVincular, onVerRadar, maxEventos }: {
  op: Oportunidad; rango: number; perfil: MiPerfil; seleccionada: boolean; vinculando: boolean;
  onVincular: () => void; onVerRadar: () => void; maxEventos: number;
}) {
  const t = useT("network");
  const lang = useLang();
  const e = op.empresa;
  const nv = level(op.score.total);
  const via = rutaCalida(perfil, e);
  const activa = e.eventos_previos >= ACTIVIDAD_ALTA;
  const panelId = `vincular-${e.id}`;

  return (
    <li className={`${s.tarjeta} ${seleccionada ? s.tarjetaSel : ""}`}>
      <div className={s.tarjetaCab}>
        <span className={s.rango}>#{rango}</span>
        <div className={s.tarjetaTitulo}>
          <h3>{e.nombre}</h3>
          <p className={s.meta}>
            <span className={s.tipoChip}>{label(e.tipo, lang)}</span>
            <span>{label(e.industria, lang)} · {label(e.ciudad, lang)} · {label(e.presupuesto, lang)} · {label(e.ciclo_compra, lang)}</span>
          </p>
        </div>
        <Temp value={op.score.total} />
      </div>

      <div className={s.barraScore} aria-hidden><i className={s[`b_${nv}`]} style={{ width: `${op.score.total}%` }} /></div>

      <ul className={s.razones}>
        {op.score.razones.map((r) => <li key={r}>{r}</li>)}
      </ul>

      <div className={s.actividad}>
        <span>{t("list.activity")}</span>
        <span className={s.actBarra} aria-hidden>
          <i style={{ width: `${maxEventos ? (e.eventos_previos / maxEventos) * 100 : 0}%` }} />
        </span>
        <span>
          {t(e.eventos_previos === 1 ? "list.events1" : "list.events", { n: e.eventos_previos })}
          {activa ? ` · ${t("list.veryActive")}` : ""}
        </span>
      </div>

      {via.length > 0 ? (
        <p className={s.ruta}>{t("list.warmRoute")} <b>{via.join(", ")}</b></p>
      ) : e.asociaciones.length > 0 ? (
        <p className={s.rutaFria}>{t("list.coldRoute", { x: e.asociaciones.join(", ") })}</p>
      ) : null}

      <div className={s.acciones}>
        <button type="button" className={s.btnPrimario} aria-expanded={vinculando} aria-controls={panelId} onClick={onVincular}>
          {vinculando ? t("list.close") : t("list.connect")}
        </button>
        <button type="button" className={s.btnSecundario} onClick={onVerRadar}>{t("list.radar")}</button>
        <Link href={`/network?tab=refer&empresa=${encodeURIComponent(e.id)}`} className={s.enlaceRecomendar}>
          {t("list.notMine")}
        </Link>
      </div>

      {vinculando && <PanelVincular id={panelId} op={op} perfil={perfil} via={via} />}
    </li>
  );
}

function PanelVincular({ id, op, perfil, via }: { id: string; op: Oportunidad; perfil: MiPerfil; via: string[] }) {
  const t = useT("network");
  const lang = useLang();
  const [texto, setTexto] = useState(() => mensajeIntro(perfil, op.empresa, lang));
  const [estado, setEstado] = useState<"" | "ok" | "error">("");

  const copiar = async () => {
    const ok = await copiarTexto(texto);
    setEstado(ok ? "ok" : "error");
    if (ok) setTimeout(() => setEstado(""), 2500);
  };

  return (
    <div className={s.panelVincular} id={id}>
      {via.length > 0 ? (
        <p className={s.camino}>
          <span className={s.nodo}>{t("connect.you")}</span>
          <span className={s.flecha} aria-hidden>→</span>
          <span className={`${s.nodo} ${s.nodoVia}`}>{via[0]}</span>
          <span className={s.flecha} aria-hidden>→</span>
          <span className={s.nodo}>{op.empresa.nombre}</span>
        </p>
      ) : (
        <p className={s.notaPanel}>
          {t("connect.noShared", { x: op.empresa.asociaciones[0] ?? t("connect.nextEvent") })}
        </p>
      )}
      <p className={s.notaPanel}>{t("connect.noContact", { x: via[0] ?? t("connect.yourNetwork") })}</p>
      <label className={s.campoMensaje}>
        <span>{t("connect.message")}</span>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} />
      </label>
      <div className={s.acciones}>
        <button type="button" className={s.btnPrimario} onClick={copiar}>{t("connect.copy")}</button>
        <span className={s.copiado} role="status">
          {estado === "ok" ? t("connect.copied") : estado === "error" ? t("connect.copyFail") : ""}
        </span>
      </div>
    </div>
  );
}
