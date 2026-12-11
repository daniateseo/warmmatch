import type { CicloCompra, PerfilComercial, Presupuesto } from "./types";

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

export function calcularScore(yo: PerfilComercial, otro: PerfilComercial): Score {
  const factores: Factor[] = [];

  const yoCompro = inter(yo.necesidades, otro.servicios);
  const yoVendo = inter(yo.servicios, otro.necesidades);
  const comp = Math.min(1, (yoVendo.length * 0.6 + yoCompro.length * 0.4) / 1.2);
  factores.push({
    clave: "complementariedad", max: PESOS.complementariedad, puntos: Math.round(comp * PESOS.complementariedad),
    razon: yoVendo.length ? `Necesita ${yoVendo.join(", ")}, que tú ofreces`
      : yoCompro.length ? `Ofrece ${yoCompro.join(", ")}, que tú buscas` : "Sin complementariedad directa",
  });

  const dp = Math.abs(NIVEL_PRES[yo.presupuesto] - NIVEL_PRES[otro.presupuesto]);
  factores.push({ clave: "presupuesto", max: PESOS.presupuesto, puntos: Math.round((1 - dp / 3) * PESOS.presupuesto),
    razon: dp === 0 ? `Mismo rango de presupuesto (${otro.presupuesto})` : `Presupuesto ${otro.presupuesto}` });

  const c = NIVEL_CICLO[otro.ciclo_compra];
  factores.push({ clave: "ciclo", max: PESOS.ciclo, puntos: Math.round(c * PESOS.ciclo),
    razon: otro.ciclo_compra === "inmediato" ? "Compra de inmediato" : `Ciclo de compra: ${otro.ciclo_compra}` });

  const mismaInd = yo.industria === otro.industria;
  factores.push({ clave: "industria", max: PESOS.industria, puntos: mismaInd ? PESOS.industria : Math.round(PESOS.industria * 0.4),
    razon: mismaInd ? `Misma industria (${otro.industria})` : `Industria ${otro.industria}` });

  const mismaCiudad = yo.ciudad === otro.ciudad;
  factores.push({ clave: "ubicacion", max: PESOS.ubicacion, puntos: mismaCiudad ? PESOS.ubicacion : Math.round(PESOS.ubicacion * 0.3),
    razon: mismaCiudad ? `Ambos en ${otro.ciudad}` : `Está en ${otro.ciudad}` });

  const asoc = inter(yo.asociaciones, otro.asociaciones);
  factores.push({ clave: "asociacion", max: PESOS.asociacion, puntos: asoc.length ? PESOS.asociacion : 0,
    razon: asoc.length ? `Comparten ${asoc.join(", ")}` : "Sin asociación en común" });

  const int = inter(yo.intereses, otro.intereses);
  factores.push({ clave: "intereses", max: PESOS.intereses, puntos: Math.min(PESOS.intereses, int.length * 3),
    razon: int.length ? `Intereses en común: ${int.join(", ")}` : "Sin intereses en común" });

  const total = Math.min(100, factores.reduce((s, f) => s + f.puntos, 0));
  const razones = [...factores].sort((a, b) => b.puntos / b.max - a.puntos / a.max).slice(0, 3).map((f) => f.razon);
  const rompehielo = yoVendo.length
    ? `"Vi que buscan ${yoVendo[0]}. Nosotros hacemos justo eso, ¿cómo lo están resolviendo hoy?"`
    : yoCompro.length ? `"Estoy buscando ${yoCompro[0]} y vi que es lo suyo, ¿me cuentas cómo trabajan?"`
    : asoc.length ? `"¿También estás en ${asoc[0]}? ¿Qué tal te ha funcionado?"`
    : `"¿Qué te trajo a este evento? ¿Qué estás buscando resolver este año?"`;
  return { total, factores, razones, rompehielo };
}

export function nivel(total: number): "alto" | "medio" | "bajo" {
  return total >= 70 ? "alto" : total >= 45 ? "medio" : "bajo";
}
