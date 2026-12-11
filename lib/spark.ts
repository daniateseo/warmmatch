"use client";
import { supabase } from "./supabase";
import { eventoActual } from "./evento-actual";

/**
 * Modo Spark: capa opcional de afinidad personal.
 * Privacidad: las tablas spark_* no se pueden leer directo (RLS sin políticas). Todo pasa por
 * funciones RPC que validan un token secreto que solo vive en este navegador. Nunca se cruza
 * con el perfil de negocio y el nombre de pila solo se revela con interés mutuo.
 */
export const SPARK = {
  busca: ["amistad", "cita", "algo serio", "lo que surja"] as const,
  planes: ["un café", "unos tragos", "una caminata", "un concierto", "una cena"] as const,
  intereses: ["café", "música en vivo", "viajes", "cine", "deporte", "senderismo", "gastronomía", "arte", "tecnología", "lectura", "baile", "mascotas"],
};

export type SparkSesion = { id: string; token: string; alias: string; event_id: string };
export type SparkCandidato = { id: string; alias: string; busca: string; plan_comun: boolean; intereses_comunes: string[]; afinidad: number; ya_te_interesa: boolean };
export type SparkMatch = { id: string; alias: string; nombre_pila: string; plan: string; intereses_comunes: string[] };

const KEY = "warmmatch:spark";
export function leerSesion(): SparkSesion | null {
  try {
    const s = localStorage.getItem(KEY);
    const ses = s ? (JSON.parse(s) as SparkSesion) : null;
    return ses && ses.event_id === eventoActual().id ? ses : null; // cada evento tiene su propio Spark
  } catch { return null; }
}
function guardarSesion(s: SparkSesion) { localStorage.setItem(KEY, JSON.stringify(s)); }
export function borrarSesion() { localStorage.removeItem(KEY); }

function cliente() {
  if (!supabase) throw new Error("Supabase no está configurado.");
  return supabase;
}

export async function sparkActivo(eventId = eventoActual().id): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase.from("events").select("spark_activo").eq("id", eventId).maybeSingle();
  return Boolean(data?.spark_activo);
}

export async function unirse(datos: { alias: string; nombre_pila: string; busca: string; plan: string; intereses: string[] }, eventId = eventoActual().id) {
  const { data, error } = await cliente().rpc("spark_unirse", {
    p_event: eventId, p_alias: datos.alias, p_nombre_pila: datos.nombre_pila, p_busca: datos.busca, p_plan: datos.plan, p_intereses: datos.intereses,
  });
  if (error) throw new Error(error.message);
  const fila = (data as { id: string; token: string }[])[0];
  const sesion = { id: fila.id, token: fila.token, alias: datos.alias, event_id: eventId };
  guardarSesion(sesion);
  return sesion;
}

export async function sala(s: SparkSesion): Promise<SparkCandidato[]> {
  const { data, error } = await cliente().rpc("spark_sala", { p_id: s.id, p_token: s.token });
  if (error) throw new Error(error.message);
  return (data ?? []) as SparkCandidato[];
}

export async function meInteresa(s: SparkSesion, para: string): Promise<boolean> {
  const { data, error } = await cliente().rpc("spark_me_interesa", { p_id: s.id, p_token: s.token, p_para: para });
  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function matches(s: SparkSesion): Promise<SparkMatch[]> {
  const { data, error } = await cliente().rpc("spark_matches", { p_id: s.id, p_token: s.token });
  if (error) throw new Error(error.message);
  return (data ?? []) as SparkMatch[];
}

export async function salir(s: SparkSesion) {
  await cliente().rpc("spark_salir", { p_id: s.id, p_token: s.token });
  borrarSesion();
}
