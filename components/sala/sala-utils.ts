import type { Asistente } from "@/lib/types";
import { calcularScore, type Score } from "@/lib/scoring";
import type { MiPerfil } from "@/lib/perfil-local";
import type { Lang } from "@/lib/i18n/core";

export type Match = { asistente: Asistente; score: Score };

/** Cuántos matches cuentan para la probabilidad de la sala: en un evento caben ~5 conversaciones de calidad. */
export const TOP_N = 5;

export const ETIQUETA_FACTOR: Record<string, string> = {
  complementariedad: "Complementariedad",
  presupuesto: "Presupuesto",
  ciclo: "Ciclo de compra",
  industria: "Industria",
  ubicacion: "Ubicación",
  asociacion: "Asociaciones",
  intereses: "Intereses",
};

const arr = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === "string") : []);

/** Defensivo: Postgres/realtime o localStorage pueden traer null en lugar de arreglos. */
export function normalizarAsistente(a: Asistente): Asistente {
  return {
    ...a,
    servicios: arr(a.servicios),
    necesidades: arr(a.necesidades),
    asociaciones: arr(a.asociaciones),
    intereses: arr(a.intereses),
  };
}

export function normalizarPerfil(p: MiPerfil): MiPerfil {
  return {
    ...p,
    servicios: arr(p.servicios),
    necesidades: arr(p.necesidades),
    asociaciones: arr(p.asociaciones),
    intereses: arr(p.intereses),
  };
}

export function esYo(perfil: MiPerfil, a: Asistente): boolean {
  if (perfil.id && a.id === perfil.id) return true;
  // Versiones anteriores del propio perfil (al editarlo se inserta una fila nueva) o perfil sin id:
  // se excluyen si coinciden nombre + empresa.
  return (
    a.nombre.trim().toLowerCase() === perfil.nombre.trim().toLowerCase() &&
    a.empresa.trim().toLowerCase() === perfil.empresa.trim().toLowerCase()
  );
}

export function rankear(perfil: MiPerfil, asistentes: Asistente[], lang: Lang = "en"): Match[] {
  return asistentes
    .filter((a) => !esYo(perfil, a))
    .map((a) => ({ asistente: a, score: calcularScore(perfil, a, lang) }))
    .sort((x, y) => y.score.total - x.score.total || x.asistente.nombre.localeCompare(y.asistente.nombre, "es"));
}

/** Promedio del score de tus TOP_N mejores matches (0–100). `ranking` debe venir ordenado. */
export function probabilidadSala(ranking: Match[]): number {
  const top = ranking.slice(0, TOP_N);
  if (!top.length) return 0;
  return Math.round(top.reduce((s, m) => s + m.score.total, 0) / top.length);
}

/** "de tu mejor match" (N=1) o "de tus N mejores matches" (N>1), para la nota de cómo se calcula. */
export function textoMejores(n: number): string {
  return n === 1 ? "de tu mejor match" : `de tus ${n} mejores matches`;
}

export function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
