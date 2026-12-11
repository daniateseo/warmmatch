"use client";
import type { PerfilComercial } from "./types";

/** El perfil del usuario se guarda en localStorage tras llenar el formulario (no hay login en el MVP). */
export type MiPerfil = PerfilComercial & { id?: string; nombre: string; empresa: string; cargo?: string };
const KEY = "warmmatch:perfil";

export function guardarPerfil(p: MiPerfil) { localStorage.setItem(KEY, JSON.stringify(p)); }
export function leerPerfil(): MiPerfil | null {
  try { const s = localStorage.getItem(KEY); return s ? (JSON.parse(s) as MiPerfil) : null; } catch { return null; }
}
