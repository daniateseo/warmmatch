import type { Empresa, Referido } from "@/lib/types";
import { comisionEstimada, formatoMXN } from "./comision";
import s from "./recomienda.module.css";

const ESTADO: Record<Referido["estado"], { txt: string; cls: string }> = {
  enviado: { txt: "Enviado", cls: s.badgeEnviado },
  contactado: { txt: "Contactado", cls: s.badgeContactado },
  cerrado: { txt: "Cerrado", cls: s.badgeCerrado },
};

const fecha = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" });

type Props = { referidos: Referido[]; empresas: Map<string, Empresa>; cargando: boolean; error: string | null };

export default function MisRecomendaciones({ referidos, empresas, cargando, error }: Props) {
  const filas = referidos.map((r) => {
    const e = r.empresa_id ? empresas.get(r.empresa_id) : undefined;
    return { r, e, monto: comisionEstimada(e?.presupuesto, Number(r.comision_pct) || 0) };
  });
  const potencial = filas.reduce((t, f) => t + f.monto, 0);
  const cerrada = filas.filter((f) => f.r.estado === "cerrado").reduce((t, f) => t + f.monto, 0);

  return (
    <>
      <div className={s.totales}>
        <div className={s.total}>
          <span className={s.totalLbl}>Ganancia potencial</span>
          <strong className={s.totalNum}>{formatoMXN(potencial)}</strong>
          <span className={s.tagEstimado}>estimado</span>
        </div>
        <div className={s.total}>
          <span className={s.totalLbl}>Recomendaciones</span>
          <strong className={s.totalNum}>{referidos.length}</strong>
        </div>
        <div className={s.total}>
          <span className={s.totalLbl}>De tratos cerrados</span>
          <strong className={s.totalNum}>{formatoMXN(cerrada)}</strong>
        </div>
      </div>

      {error && <p className={s.error} role="alert">No pudimos cargar tus recomendaciones: {error}</p>}
      {cargando && !referidos.length && <p className={s.muted} role="status">Cargando…</p>}
      {!cargando && !error && !referidos.length && (
        <p className={s.vacio}>Aún no recomiendas a nadie. Elige un match de arriba y gana tu primera comisión.</p>
      )}

      {filas.length > 0 && (
        <ul className={s.lista}>
          {filas.map(({ r, e, monto }) => {
            const est = ESTADO[r.estado] ?? ESTADO.enviado;
            return (
              <li key={r.id} className={s.fila}>
                <div className={s.filaInfo}>
                  <strong>{r.recomendado_nombre}</strong>
                  <span className={s.muted}> → {e?.nombre ?? "Empresa"}</span>
                  {r.nota && <p className={s.filaNota}>{r.nota}</p>}
                  <p className={s.filaMeta}>
                    {fecha.format(new Date(r.creado_en))} · {Number(r.comision_pct)}% de comisión
                  </p>
                </div>
                <div className={s.filaDer}>
                  <span className={`${s.badge} ${est.cls}`}>{est.txt}</span>
                  <span className={s.filaMonto}>{formatoMXN(monto)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
