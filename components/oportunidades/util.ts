import type { Score, PESOS } from "@/lib/scoring";
import type { Empresa } from "@/lib/types";
import type { MiPerfil } from "@/lib/perfil-local";
import { tr, type Lang } from "@/lib/i18n/core";
import { label, labelList } from "@/lib/labels";

export type Oportunidad = { empresa: Empresa; score: Score };

export type ClaveFactor = keyof typeof PESOS;

export const ORDEN_FACTORES: ClaveFactor[] = ["complementariedad", "presupuesto", "ciclo", "industria", "ubicacion", "asociacion", "intereses"];

export const TIPOS: Empresa["tipo"][] = ["empresa", "camara", "asociacion", "fundacion"];

export const ORDEN_CICLO: Record<string, number> = { inmediato: 0, "3m": 1, "6m": 2, "12m": 3 };
export const ORDEN_PRES: Record<string, number> = { "<100k": 0, "100k-500k": 1, "500k-2M": 2, ">2M": 3 };

/** Threshold for an organization to count as "very active" in networking. */
export const ACTIVIDAD_ALTA = 8;

export function inter(a: string[] = [], b: string[] = []) {
  const sb = new Set(b.map((x) => x.toLowerCase()));
  return [...new Set(a.filter((x) => sb.has(x.toLowerCase())))];
}

export function normalizarEmpresa(e: Empresa): Empresa {
  return {
    ...e,
    servicios: e.servicios ?? [],
    necesidades: e.necesidades ?? [],
    asociaciones: e.asociaciones ?? [],
    intereses: e.intereses ?? [],
    eventos_previos: e.eventos_previos ?? 0,
  };
}

export function normalizarPerfil(p: MiPerfil): MiPerfil {
  return { ...p, servicios: p.servicios ?? [], necesidades: p.necesidades ?? [], asociaciones: p.asociaciones ?? [], intereses: p.intereses ?? [] };
}

/** Warm route: associations/chambers you share with the organization. */
export function rutaCalida(perfil: MiPerfil, e: Empresa): string[] {
  return inter(perfil.asociaciones, e.asociaciones);
}

/** Suggested intro message, written in the reader's language. */
export function mensajeIntro(perfil: MiPerfil, e: Empresa, lang: Lang): string {
  const t = (k: string, v?: Record<string, string>) => tr("network", lang, k, v);
  const via = rutaCalida(perfil, e);
  const yoVendo = inter(perfil.servicios, e.necesidades);
  const yoCompro = inter(perfil.necesidades, e.servicios);
  const y = t("intro.and");
  const quien = [
    perfil.nombre || "—",
    perfil.cargo ? `, ${perfil.cargo}` : "",
    perfil.empresa ? t("intro.at", { x: perfil.empresa }) : "",
  ].join("");
  const gancho = yoVendo.length
    ? t("intro.sell", { x: labelList(yoVendo, lang, y).toLowerCase() })
    : yoCompro.length
      ? t("intro.buy", { x: labelList(yoCompro, lang, y).toLowerCase() })
      : t("intro.affinity", { a: label(e.industria, lang), b: label(perfil.industria, lang) });
  return [
    t("intro.hello", { x: e.nombre }),
    "",
    t("intro.me", { x: quien }) + (via.length ? ` ${t("intro.via", { x: via[0]! })}` : ""),
    gancho,
    t("intro.ask"),
    "",
    t("intro.bye"),
    perfil.nombre || "",
  ].join("\n").trim();
}

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch { /* fall back to the old method */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = texto;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
