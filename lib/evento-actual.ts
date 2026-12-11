"use client";
import { EVENTO_DEMO_ID } from "./types";

/** Evento en el que está el asistente (llega por QR a /e/CODIGO). Sin QR, el evento demo. */
export type EventoActual = { id: string; codigo: string; nombre: string };
const KEY = "warmmatch:evento";
export const EVENTO_DEMO: EventoActual = { id: EVENTO_DEMO_ID, codigo: "BUILDERDAY", nombre: "Supabase Builder Day" };

export function eventoActual(): EventoActual {
  try { const s = localStorage.getItem(KEY); return s ? (JSON.parse(s) as EventoActual) : EVENTO_DEMO; } catch { return EVENTO_DEMO; }
}
export function fijarEvento(e: EventoActual) { localStorage.setItem(KEY, JSON.stringify(e)); }
