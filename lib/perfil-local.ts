"use client";
import type { PerfilComercial } from "./types";

/**
 * El perfil del usuario se guarda en este navegador tras llenar el formulario (no hay login en el MVP).
 * `token` es el secreto que permite editarlo o borrarlo; `event_id` es el evento en el que se registró.
 */
export type MiPerfil = PerfilComercial & { id?: string; token?: string; event_id?: string; nombre: string; empresa: string; cargo?: string };
const KEY = "warmmatch:perfil";

export function guardarPerfil(p: MiPerfil) { localStorage.setItem(KEY, JSON.stringify(p)); }
export function leerPerfil(): MiPerfil | null {
  try { const s = localStorage.getItem(KEY); return s ? (JSON.parse(s) as MiPerfil) : null; } catch { return null; }
}
export function borrarPerfil() { localStorage.removeItem(KEY); }
