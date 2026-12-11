import type { Score, PESOS } from "@/lib/scoring";
import type { Empresa } from "@/lib/types";
import type { MiPerfil } from "@/lib/perfil-local";

export type Oportunidad = { empresa: Empresa; score: Score };

export type ClaveFactor = keyof typeof PESOS;

export const ORDEN_FACTORES: ClaveFactor[] = ["complementariedad", "presupuesto", "ciclo", "industria", "ubicacion", "asociacion", "intereses"];

export const ETIQUETA_FACTOR: Record<ClaveFactor, string> = {
  complementariedad: "Complementariedad",
  presupuesto: "Presupuesto",
  ciclo: "Ciclo",
  industria: "Industria",
  ubicacion: "Ubicación",
  asociacion: "Asociación",
  intereses: "Intereses",
};

export const ETIQUETA_TIPO: Record<Empresa["tipo"], string> = {
  empresa: "Empresa",
  camara: "Cámara",
  asociacion: "Asociación",
  fundacion: "Fundación",
};

export const PLURAL_TIPO: Record<Empresa["tipo"], [string, string]> = {
  empresa: ["empresa", "empresas"],
  camara: ["cámara", "cámaras"],
  asociacion: ["asociación", "asociaciones"],
  fundacion: ["fundación", "fundaciones"],
};

export const ORDEN_CICLO: Record<string, number> = { inmediato: 0, "3m": 1, "6m": 2, "12m": 3 };
export const ORDEN_PRES: Record<string, number> = { "<100k": 0, "100k-500k": 1, "500k-2M": 2, ">2M": 3 };
export const ETIQUETA_CICLO: Record<string, string> = { inmediato: "Inmediato", "3m": "3 meses", "6m": "6 meses", "12m": "12 meses" };

/** Umbral para considerar a una organización "muy activa" en networking. */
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

/** Ruta cálida: asociaciones/cámaras que compartes con la organización. */
export function rutaCalida(perfil: MiPerfil, e: Empresa): string[] {
  return inter(perfil.asociaciones, e.asociaciones);
}

export function mensajeIntro(perfil: MiPerfil, e: Empresa): string {
  const via = rutaCalida(perfil, e);
  const yoVendo = inter(perfil.servicios, e.necesidades);
  const yoCompro = inter(perfil.necesidades, e.servicios);
  const quien = `${perfil.nombre || "—"}${perfil.cargo ? `, ${perfil.cargo}` : ""}${perfil.empresa ? ` de ${perfil.empresa}` : ""}`;
  const gancho = yoVendo.length
    ? `Vi que están buscando ${yoVendo.join(" y ")}; es justo lo que hacemos y creo que podemos ayudarles.`
    : yoCompro.length
      ? `Estoy buscando ${yoCompro.join(" y ")} y vi que es su especialidad; me gustaría conocer cómo trabajan.`
      : `Veo buena afinidad entre lo que hacen en ${e.industria} y lo que hacemos en ${perfil.industria}.`;
  return [
    `Hola, equipo de ${e.nombre}:`,
    "",
    `Soy ${quien}.${via.length ? ` Los encontré a través de ${via[0]}, donde ambos participamos.` : ""}`,
    gancho,
    "¿Les parece si agendamos 20 minutos esta semana para platicar?",
    "",
    "Saludos,",
    perfil.nombre || "",
  ].join("\n").trim();
}

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch { /* cae al método antiguo */ }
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

export function claseNivel(total: number): "alto" | "medio" | "bajo" {
  return total >= 70 ? "alto" : total >= 45 ? "medio" : "bajo";
}
