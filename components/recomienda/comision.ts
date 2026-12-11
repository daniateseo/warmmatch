import { calcularScore } from "@/lib/scoring";
import type { CicloCompra, Empresa, PerfilComercial, Presupuesto } from "@/lib/types";

/** Comisión por defecto (coincide con el default de public.referrals.comision_pct). */
export const COMISION_PCT_DEFAULT = 5;

/** Valor representativo (punto medio aproximado) de cada rango de presupuesto, en MXN. */
export const PRESUPUESTO_MXN: Record<Presupuesto, number> = {
  "<100k": 50_000,
  "100k-500k": 300_000,
  "500k-2M": 1_250_000,
  ">2M": 3_000_000,
};

export const PRESUPUESTO_TEXTO: Record<Presupuesto, string> = {
  "<100k": "menos de $100 mil",
  "100k-500k": "$100 mil a $500 mil",
  "500k-2M": "$500 mil a $2 millones",
  ">2M": "más de $2 millones",
};

export const CICLO_TEXTO: Record<CicloCompra, string> = {
  inmediato: "compra inmediata",
  "3m": "compra en 3 meses",
  "6m": "compra en 6 meses",
  "12m": "compra en 12 meses",
};

const NIVEL_PRES: Record<Presupuesto, number> = { "<100k": 0, "100k-500k": 1, "500k-2M": 2, ">2M": 3 };
const NIVEL_CICLO: Record<CicloCompra, number> = { inmediato: 1, "3m": 0.75, "6m": 0.45, "12m": 0.2 };

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
export const formatoMXN = (n: number) => mxn.format(Math.round(n));

/** Comisión estimada = valor representativo del presupuesto × % de comisión. */
export function comisionEstimada(presupuesto: Presupuesto | undefined, pct: number = COMISION_PCT_DEFAULT): number {
  if (!presupuesto || !(presupuesto in PRESUPUESTO_MXN)) return 0;
  return (PRESUPUESTO_MXN[presupuesto] * pct) / 100;
}

const norm = (s: string) => s.trim().toLowerCase();

/** Necesidades de la empresa que el usuario NO cubre con sus servicios. */
export function necesidadesNoCubiertas(empresa: Empresa, servicios: string[] = []): string[] {
  const mios = new Set(servicios.map(norm));
  return (empresa.necesidades ?? []).filter((n) => !mios.has(norm(n)));
}

/** ¿El usuario ofrece algo de lo que la empresa necesita? */
export function esParaMi(empresa: Empresa, servicios: string[] = []): boolean {
  const mios = new Set(servicios.map(norm));
  return (empresa.necesidades ?? []).some((n) => mios.has(norm(n)));
}

/** Atractivo intrínseco de la empresa como cuenta (0–100): presupuesto, urgencia y actividad en eventos. */
export function atractivo(e: Empresa): number {
  const pres = (NIVEL_PRES[e.presupuesto] ?? 0) / 3;
  const ciclo = NIVEL_CICLO[e.ciclo_compra] ?? 0.2;
  const eventos = Math.min(Math.max(e.eventos_previos ?? 0, 0), 10) / 10;
  return Math.round(pres * 45 + ciclo * 35 + eventos * 20);
}

export type MatchAjeno = {
  empresa: Empresa;
  faltantes: string[];      // necesidades que tú no cubres (lo que hay que referir)
  score: number;            // calcularScore(yo, empresa).total
  atractivo: number;        // 0–100
  potencial: number;        // mezcla de ambos, para ordenar
  comision: number;         // MXN estimados
  razones: string[];        // por qué te conviene referirla (cercanía, asociación, etc.)
};

/**
 * "Matches que no son para ti": empresas cuya necesidad NO cubres, pero que son atractivas
 * (presupuesto alto, compra pronto, activas en eventos). El score de WarmMatch indica qué tan
 * "caliente" es tu relación para hacer la intro (misma ciudad, asociación, industria).
 */
export function matchesAjenos(yo: PerfilComercial, empresas: Empresa[], top = 8): MatchAjeno[] {
  return empresas
    .filter((e) => (e.necesidades?.length ?? 0) > 0 && !esParaMi(e, yo.servicios))
    .map((e) => {
      const s = calcularScore(yo, e);
      const a = atractivo(e);
      const razones = s.factores
        .filter((f) => f.clave !== "complementariedad" && f.puntos >= f.max * 0.99 && f.max > 0)
        .map((f) => f.razon);
      return {
        empresa: e,
        faltantes: necesidadesNoCubiertas(e, yo.servicios),
        score: s.total,
        atractivo: a,
        potencial: Math.round(a * 0.65 + s.total * 0.35),
        comision: comisionEstimada(e.presupuesto),
        razones,
      };
    })
    .sort((x, y) => y.potencial - x.potencial || y.comision - x.comision)
    .slice(0, top);
}

/* ---- ids de recomendaciones hechas desde este navegador (por si el perfil no tiene id) ---- */
const KEY_MIS = "warmmatch:mis-recomendaciones";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const esUuid = (s: unknown): s is string => typeof s === "string" && UUID.test(s);

export function leerMisIds(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY_MIS) ?? "[]");
    return Array.isArray(v) ? v.filter(esUuid).slice(-100) : [];
  } catch { return []; }
}
export function guardarMiId(id: string) {
  try {
    const ids = leerMisIds().filter((x) => x !== id);
    localStorage.setItem(KEY_MIS, JSON.stringify([...ids, id].slice(-100)));
  } catch { /* almacenamiento no disponible */ }
}
