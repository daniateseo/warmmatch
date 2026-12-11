"use client";
import { useMemo, useState } from "react";
import { useLang, useT } from "@/lib/i18n";
import { label } from "@/lib/labels";
import { level } from "@/lib/mode";
import { Temp } from "@/components/brand/Brand";
import { CIUDADES, VISTA_CENTRO, VISTA_MEXICO, pathContorno, proyectar, type Vista } from "./geo";
import type { Oportunidad } from "./util";
import s from "./oportunidades.module.css";

type Props = {
  oportunidades: Oportunidad[];
  seleccionId: string | null;
  onSelect: (id: string) => void;
};

type Punto = { op: Oportunidad; x: number; y: number; r: number };
type Etiqueta = { ciudad: string; x: number; y: number; lado: "izq" | "der" | "arriba" | "abajo"; n: number; mejor: number };

const ANGULO_AUREO = Math.PI * (3 - Math.sqrt(5));

export default function MapaMexico({ oportunidades, seleccionId, onSelect }: Props) {
  const t = useT("network");
  const lang = useLang();
  const [vistaUi, setVistaUi] = useState<"mapa" | "lista">("mapa");
  const [modo, setModo] = useState<"mexico" | "centro">("mexico");
  const [activo, setActivo] = useState<string | null>(null);
  const vista: Vista = modo === "mexico" ? VISTA_MEXICO : VISTA_CENTRO;

  const contorno = useMemo(() => pathContorno(vista), [vista]);

  const porCiudad = useMemo(() => {
    const m = new Map<string, Oportunidad[]>();
    for (const op of oportunidades) m.set(op.empresa.ciudad, [...(m.get(op.empresa.ciudad) ?? []), op]);
    return m;
  }, [oportunidades]);

  const resumenCiudades = useMemo(() =>
    [...porCiudad].map(([ciudad, ops]) => ({
      ciudad, n: ops.length,
      mejor: Math.max(...ops.map((o) => o.score.total)),
      hot: ops.filter((o) => o.score.total >= 70).length,
    })).sort((a, b) => b.n - a.n || b.mejor - a.mejor),
  [porCiudad]);

  const { puntos, etiquetas, fuera } = useMemo(() => {
    const puntos: Punto[] = [];
    const etiquetas: Etiqueta[] = [];
    const fuera: { ciudad: string; n: number }[] = [];

    for (const [ciudad, ops] of porCiudad) {
      const ref = CIUDADES[ciudad];
      const lon0 = ref?.lon ?? ops.reduce((a, o) => a + o.empresa.lng, 0) / ops.length;
      const lat0 = ref?.lat ?? ops.reduce((a, o) => a + o.empresa.lat, 0) / ops.length;
      const ordenadas = [...ops].sort((a, b) => b.score.total - a.score.total);
      const mejor = ordenadas[0]?.score.total ?? 0;

      if (modo === "mexico") {
        // National view: each city is a sunflower cluster, the hottest at the center.
        const [cx0, cy0] = proyectar(vista, lon0, lat0);
        const cx = cx0 + (ref?.dx ?? 0), cy = cy0 + (ref?.dy ?? 0);
        const c = 5.5;
        let radioRacimo = 0;
        ordenadas.forEach((op, i) => {
          const rr = c * Math.sqrt(i);
          const a = i * ANGULO_AUREO;
          const r = 2.5 + (op.score.total / 100) * 3.8;
          radioRacimo = Math.max(radioRacimo, rr + r);
          puntos.push({ op, x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, r });
        });
        const lado = ref?.etiqueta ?? "der";
        const off = radioRacimo + 4;
        const ex = lado === "izq" ? cx - off : lado === "der" ? cx + off : cx;
        const ey = lado === "arriba" ? cy - off : lado === "abajo" ? cy + off : cy;
        etiquetas.push({ ciudad, x: ex, y: ey, lado, n: ops.length, mejor });
      } else {
        // Central zone: real lat/lng of each organization.
        const dentro = lon0 >= vista.lonMin && lon0 <= vista.lonMax && lat0 >= vista.latMin && lat0 <= vista.latMax;
        if (!dentro) { fuera.push({ ciudad, n: ops.length }); continue; }
        let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
        for (const op of ordenadas) {
          const [x, y] = proyectar(vista, op.empresa.lng, op.empresa.lat);
          const r = 4 + (op.score.total / 100) * 6;
          puntos.push({ op, x, y, r });
          minY = Math.min(minY, y - r); maxY = Math.max(maxY, y + r);
          minX = Math.min(minX, x - r); maxX = Math.max(maxX, x + r);
        }
        const lado = ref?.etiqueta ?? "der";
        const ex = lado === "izq" ? minX - 4 : lado === "der" ? maxX + 4 : (minX + maxX) / 2;
        const ey = lado === "arriba" ? minY - 4 : lado === "abajo" ? maxY + 4 : (minY + maxY) / 2;
        etiquetas.push({ ciudad, x: ex, y: ey, lado, n: ops.length, mejor });
      }
    }
    // Hottest drawn last (on top).
    puntos.sort((a, b) => a.op.score.total - b.op.score.total);
    return { puntos, etiquetas, fuera };
  }, [porCiudad, modo, vista]);

  const tip = puntos.find((p) => p.op.empresa.id === activo);

  return (
    <div className={s.mapa}>
      <div className={s.mapaBarra}>
        <div className={s.segmentado} role="group" aria-label={t("map.viewLabel")}>
          <button type="button" aria-pressed={vistaUi === "mapa"} onClick={() => setVistaUi("mapa")}>{t("map.map")}</button>
          <button type="button" aria-pressed={vistaUi === "lista"} onClick={() => setVistaUi("lista")}>{t("map.list")}</button>
        </div>
        {vistaUi === "mapa" && (
          <div className={`${s.segmentado} ${s.segmentadoSec}`} role="group" aria-label={t("map.zoomLabel")}>
            <button type="button" aria-pressed={modo === "mexico"} onClick={() => setModo("mexico")}>{t("map.all")}</button>
            <button type="button" aria-pressed={modo === "centro"} onClick={() => setModo("centro")}>{t("map.central")}</button>
          </div>
        )}
      </div>

      {vistaUi === "lista" ? (
        resumenCiudades.length ? (
          <ul className={s.ciudades}>
            {resumenCiudades.map((c) => (
              <li key={c.ciudad} className={s.ciudad}>
                <span className={s.ciudadNombre}>{label(c.ciudad, lang)}</span>
                <span className={s.ciudadMeta}>
                  {t(c.n === 1 ? "map.orgs1" : "map.orgs", { n: c.n })} · {t("map.hotN", { n: c.hot })}
                </span>
                <Temp value={c.mejor} />
              </li>
            ))}
          </ul>
        ) : <p className={s.vacio}>{t("radar.none")}</p>
      ) : (
        <>
          <p className={s.mapaNota}>{modo === "mexico" ? t("map.noteAll") : t("map.noteCentral")}</p>
          <div className={s.mapaLienzo}>
            <svg viewBox={`0 0 ${vista.ancho} ${vista.alto}`} className={s.mapaSvg} role="group"
              aria-label={t("map.aria", { n: oportunidades.length })}>
              <path d={contorno} className={s.pais} />
              {puntos.map(({ op, x, y, r }) => {
                const id = op.empresa.id;
                const sel = id === seleccionId;
                const nv = level(op.score.total);
                return (
                  <circle
                    key={id}
                    cx={x} cy={y} r={sel ? r + 2 : r}
                    className={`${s.punto} ${s[`p_${nv}`]} ${sel ? s.puntoSel : ""}`}
                    tabIndex={0}
                    role="button"
                    aria-label={t("map.pointAria", { name: op.empresa.nombre, city: label(op.empresa.ciudad, lang), n: op.score.total })}
                    onPointerEnter={() => setActivo(id)}
                    onPointerLeave={(e) => { if (e.pointerType === "mouse") setActivo((a) => (a === id ? null : a)); }}
                    onFocus={() => setActivo(id)}
                    onBlur={() => setActivo((a) => (a === id ? null : a))}
                    onClick={() => { setActivo(id); onSelect(id); }}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(id); } }}
                  />
                );
              })}
            </svg>

            {/* City labels in HTML so they read the same on mobile and desktop */}
            {etiquetas.map((et) => (
              <span
                key={et.ciudad}
                className={`${s.etiquetaCiudad} ${s[`et_${et.lado}`]}`}
                style={{ left: `${(et.x / vista.ancho) * 100}%`, top: `${(et.y / vista.alto) * 100}%` }}
                aria-hidden
              >
                <b>{CIUDADES[et.ciudad]?.corto ?? label(et.ciudad, lang)}</b> <span className="mono">{et.n}</span>
              </span>
            ))}

            {tip && (
              <div
                className={`${s.tooltip} ${tip.y / vista.alto < 0.28 ? s.tooltipAbajo : ""}`}
                style={{ left: `${Math.min(85, Math.max(15, (tip.x / vista.ancho) * 100))}%`, top: `${(tip.y / vista.alto) * 100}%` }}
                role="status"
              >
                <div className={s.tipNombre}>{tip.op.empresa.nombre}</div>
                <div className={s.tipMeta}>
                  {label(tip.op.empresa.tipo, lang)} · {label(tip.op.empresa.industria, lang)} · {label(tip.op.empresa.ciudad, lang)}
                </div>
                <div className={s.tipScore}><Temp value={tip.op.score.total} /></div>
                <div className={s.tipRazon}>{tip.op.score.razones[0]}</div>
              </div>
            )}
          </div>

          <div className={s.leyenda}>
            <span><i className={`${s.legPunto} ${s.p_hot}`} aria-hidden /> {t("legend.hot")}</span>
            <span><i className={`${s.legPunto} ${s.p_warm}`} aria-hidden /> {t("legend.warm")}</span>
            <span><i className={`${s.legPunto} ${s.p_cool}`} aria-hidden /> {t("legend.cool")}</span>
            <span className={s.legNota}>{t("legend.note")}</span>
          </div>
          {fuera.length > 0 && (
            <p className={s.mapaFuera}>
              {t("map.outside", { x: fuera.map((f) => `${label(f.ciudad, lang)} (${f.n})`).join(", ") })}
            </p>
          )}
        </>
      )}
    </div>
  );
}
