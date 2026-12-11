import type { Lang } from "./i18n/core";

/**
 * Display labels for values stored in the database. Stored values stay as they are (Spanish),
 * so matching and demo data keep working without a migration. Unknown values fall back to themselves.
 */
const EN: Record<string, string> = {
  Software: "Software", Inmobiliario: "Real estate", Manufactura: "Manufacturing", Retail: "Retail", Fintech: "Fintech",
  "Logística": "Logistics", Salud: "Healthcare", "Educación": "Education", Marketing: "Marketing", "Energía": "Energy",
  "desarrollo web": "Web development", "apps móviles": "Mobile apps", "datos y analítica": "Data & analytics",
  "IA aplicada": "Applied AI", "consultoría": "Consulting", "marketing digital": "Digital marketing",
  "logística última milla": "Last-mile logistics", financiamiento: "Financing", "capacitación": "Training",
  "diseño": "Design", ciberseguridad: "Cybersecurity", nube: "Cloud", "ventas B2B": "B2B sales", reclutamiento: "Recruiting",
  "<100k": "Under $100K", "100k-500k": "$100K–500K", "500k-2M": "$500K–2M", ">2M": "Over $2M",
  inmediato: "Right now", "3m": "Within 3 months", "6m": "Within 6 months", "12m": "Within 12 months",
  "Ciudad de México": "Mexico City",
  IA: "AI", SaaS: "SaaS", "inversión": "Investment", "exportación": "Exports", sostenibilidad: "Sustainability",
  startups: "Startups", "transformación digital": "Digital transformation", "e-commerce": "E-commerce",
  empresa: "Company", camara: "Chamber", asociacion: "Association", fundacion: "Foundation",
};
const ES: Record<string, string> = {
  "<100k": "Menos de $100 mil", "100k-500k": "$100 mil – $500 mil", "500k-2M": "$500 mil – $2 millones", ">2M": "Más de $2 millones",
  inmediato: "De inmediato", "3m": "En 3 meses", "6m": "En 6 meses", "12m": "En 12 meses",
  empresa: "Empresa", camara: "Cámara", asociacion: "Asociación", fundacion: "Fundación",
};

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

export function label(v: string | null | undefined, lang: Lang = "en"): string {
  if (!v) return "";
  if (lang === "es") return ES[v] ?? cap(v);
  return EN[v] ?? v;
}
export function labelList(vs: string[] | null | undefined, lang: Lang = "en", sep = ", "): string {
  return (vs ?? []).map((v) => label(v, lang)).join(sep);
}
/** English shorthands kept for older call sites. */
export const en = (v: string | null | undefined) => label(v, "en");
export const enList = (vs: string[] | null | undefined, sep = ", ") => labelList(vs, "en", sep);
