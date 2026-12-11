import type { CicloCompra, Presupuesto } from "@/lib/types";

/** Etiquetas legibles para los valores que se guardan tal cual en la base. */
export const ETIQUETA_PRESUPUESTO: Record<Presupuesto, string> = {
  "<100k": "Menos de $100 mil",
  "100k-500k": "$100 mil – $500 mil",
  "500k-2M": "$500 mil – $2 millones",
  ">2M": "Más de $2 millones",
};

export const ETIQUETA_CICLO: Record<CicloCompra, string> = {
  inmediato: "Inmediato",
  "3m": "En 3 meses",
  "6m": "En 6 meses",
  "12m": "En 12 meses o más",
};
