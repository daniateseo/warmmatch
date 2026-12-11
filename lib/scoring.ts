import type { CicloCompra, PerfilComercial, Presupuesto } from "./types";
import { label, labelList } from "./labels";
import { tr, type Lang } from "./i18n/core";

/**
 * Modelo de score de potencial comercial (0–100) entre "yo" y otro perfil.
 * Es explicable: cada factor devuelve sus puntos y una razón legible.
 */
export const PESOS = {
  complementariedad: 35, // lo que necesito ∩ lo que ofrece, y viceversa
  presupuesto: 15,
  ciclo: 15,
  industria: 10,
  ubicacion: 10,
  asociacion: 10,
  intereses: 5,
} as const;

export type Factor = { clave: keyof typeof PESOS; puntos: number; max: number; razon: string };
export type Score = { total: number; factores: Factor[]; razones: string[]; rompehielo: string };

const NIVEL_PRES: Record<Presupuesto, number> = { "<100k": 0, "100k-500k": 1, "500k-2M": 2, ">2M": 3 };
const NIVEL_CICLO: Record<CicloCompra, number> = { inmediato: 1, "3m": 0.75, "6m": 0.45, "12m": 0.2 };

const inter = (a: string[] = [], b: string[] = []) => {
  const sb = new Set(b.map((x) => x.toLowerCase()));
  return [...new Set(a.filter((x) => sb.has(x.toLowerCase())))];
};

export function calcularScore(yo: PerfilComercial, otro: PerfilComercial, lang: Lang = "en"): Score {
  const factores: Factor[] = [];
  const t = (k: string, x?: string) => tr("score", lang, k, x === undefined ? undefined : { x });
  const L = (v: string) => label(v, lang);
  const LL = (vs: string[]) => labelList(vs, lang);
  const low = (v: string) => (lang === "en" ? L(v).toLowerCase() : L(v).toLowerCase());

  const yoCompro = inter(yo.necesidades, otro.servicios);
  const yoVendo = inter(yo.servicios, otro.necesidades);
  const comp = Math.min(1, (yoVendo.length * 0.6 + yoCompro.length * 0.4) / 1.2);
  factores.push({
    clave: "complementariedad", max: PESOS.complementariedad, puntos: Math.round(comp * PESOS.complementariedad),
    razon: yoVendo.length ? t("fit.sell", LL(yoVendo))
      : yoCompro.length ? t("fit.buy", LL(yoCompro)) : t("fit.none"),
  });

  const dp = Math.abs(NIVEL_PRES[yo.presupuesto] - NIVEL_PRES[otro.presupuesto]);
  factores.push({ clave: "presupuesto", max: PESOS.presupuesto, puntos: Math.round((1 - dp / 3) * PESOS.presupuesto),
    razon: dp === 0 ? t("budget.same", L(otro.presupuesto)) : t("budget.other", L(otro.presupuesto)) });

  const c = NIVEL_CICLO[otro.ciclo_compra];
  factores.push({ clave: "ciclo", max: PESOS.ciclo, puntos: Math.round(c * PESOS.ciclo),
    razon: otro.ciclo_compra === "inmediato" ? t("cycle.now") : t("cycle.other", low(otro.ciclo_compra)) });

  const mismaInd = yo.industria === otro.industria;
  factores.push({ clave: "industria", max: PESOS.industria, puntos: mismaInd ? PESOS.industria : Math.round(PESOS.industria * 0.4),
    razon: mismaInd ? t("industry.same", L(otro.industria)) : t("industry.other", L(otro.industria)) });

  const mismaCiudad = yo.ciudad === otro.ciudad;
  factores.push({ clave: "ubicacion", max: PESOS.ubicacion, puntos: mismaCiudad ? PESOS.ubicacion : Math.round(PESOS.ubicacion * 0.3),
    razon: mismaCiudad ? t("city.same", L(otro.ciudad)) : t("city.other", L(otro.ciudad)) });

  const asoc = inter(yo.asociaciones, otro.asociaciones);
  factores.push({ clave: "asociacion", max: PESOS.asociacion, puntos: asoc.length ? PESOS.asociacion : 0,
    razon: asoc.length ? t("assoc.same", asoc.join(", ")) : t("assoc.none") });

  const int = inter(yo.intereses, otro.intereses);
  factores.push({ clave: "intereses", max: PESOS.intereses, puntos: Math.min(PESOS.intereses, int.length * 3),
    razon: int.length ? t("interests.same", LL(int)) : t("interests.none") });

  const total = Math.min(100, factores.reduce((s, f) => s + f.puntos, 0));
  const razones = [...factores].sort((a, b) => b.puntos / b.max - a.puntos / a.max).slice(0, 3).map((f) => f.razon);
  const rompehielo = yoVendo.length ? t("ice.sell", low(yoVendo[0]!))
    : yoCompro.length ? t("ice.buy", low(yoCompro[0]!))
    : asoc.length ? t("ice.assoc", asoc[0]!)
    : t("ice.default");
  return { total, factores, razones, rompehielo };
}

export function nivel(total: number): "alto" | "medio" | "bajo" {
  return total >= 70 ? "alto" : total >= 45 ? "medio" : "bajo";
}
