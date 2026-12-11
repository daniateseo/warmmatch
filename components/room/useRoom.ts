"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { leerPerfil, type MiPerfil } from "@/lib/perfil-local";
import type { Asistente, Evento } from "@/lib/types";
import { eventoActual } from "@/lib/evento-actual";
import { useLang } from "@/lib/i18n";
import { normalizarAsistente, normalizarPerfil, rankear, type Match } from "@/components/sala/sala-utils";

export type Live = "connecting" | "live" | "offline";

/**
 * Room data: my profile, the event, attendees (realtime). New arrivals are buffered so the
 * list never reorders under the reader's thumb; `applyPending()` merges them.
 */
export function useRoom() {
  const [perfil, setPerfil] = useState<MiPerfil | null | undefined>(undefined);
  const [evento, setEvento] = useState<Evento | null>(null);
  const [asistentes, setAsistentes] = useState<Asistente[]>([]);
  const [pending, setPending] = useState<Asistente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<Live>("connecting");
  const loaded = useRef(false);
  const lang = useLang();

  useEffect(() => {
    const p = leerPerfil();
    setPerfil(p ? normalizarPerfil(p) : null);
  }, []);

  const eventId = perfil?.event_id ?? (perfil ? eventoActual().id : null);

  useEffect(() => {
    if (!perfil || !eventId) return;
    if (!supabase) { setError("Supabase is not configured."); setLoading(false); return; }
    const sb = supabase;
    let cancel = false;
    (async () => {
      const [ev, as] = await Promise.all([
        sb.from("events").select("id, nombre, sede, ciudad, inicia_en, activo, spark_activo, codigo").eq("id", eventId).maybeSingle(),
        sb.from("attendees").select("*").eq("event_id", eventId).order("creado_en", { ascending: true }),
      ]);
      if (cancel) return;
      if (ev.error || as.error) setError((ev.error ?? as.error)!.message);
      else {
        setEvento((ev.data as Evento | null) ?? null);
        setAsistentes(((as.data ?? []) as Asistente[]).map(normalizarAsistente));
      }
      loaded.current = true;
      setLoading(false);
    })();
    return () => { cancel = true; };
  }, [perfil, eventId]);

  useEffect(() => {
    if (!perfil || !eventId || !supabase) return;
    const sb = supabase;
    const ch = sb
      .channel(`room-${eventId}`)
      .on<Asistente>("postgres_changes", { event: "INSERT", schema: "public", table: "attendees", filter: `event_id=eq.${eventId}` }, (p) => {
        const a = normalizarAsistente(p.new as Asistente);
        if (!a?.id) return;
        if (!loaded.current) { setAsistentes((prev) => (prev.some((x) => x.id === a.id) ? prev : [...prev, a])); return; }
        setPending((prev) => (prev.some((x) => x.id === a.id) ? prev : [...prev, a]));
      })
      .on<Asistente>("postgres_changes", { event: "UPDATE", schema: "public", table: "attendees", filter: `event_id=eq.${eventId}` }, (p) => {
        const a = normalizarAsistente(p.new as Asistente);
        if (a?.id) setAsistentes((prev) => prev.map((x) => (x.id === a.id ? a : x)));
      })
      .on<Asistente>("postgres_changes", { event: "DELETE", schema: "public", table: "attendees" }, (p) => {
        const id = (p.old as { id?: string })?.id;
        if (id) { setAsistentes((prev) => prev.filter((x) => x.id !== id)); setPending((prev) => prev.filter((x) => x.id !== id)); }
      })
      .subscribe((st) => {
        if (st === "SUBSCRIBED") setLive("live");
        else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT" || st === "CLOSED") setLive("offline");
      });
    return () => { sb.removeChannel(ch); };
  }, [perfil, eventId]);

  const applyPending = () => {
    setAsistentes((prev) => {
      const ids = new Set(prev.map((a) => a.id));
      return [...prev, ...pending.filter((a) => !ids.has(a.id))];
    });
    setPending([]);
  };

  const ranking: Match[] = useMemo(() => (perfil ? rankear(perfil, asistentes, lang) : []), [perfil, asistentes, lang]);

  return { perfil, evento, ranking, people: asistentes.length, pending, applyPending, loading, error, live, eventId };
}

/** Per-event set kept in this browser (met / saved). */
export function useLocalSet(key: string | null) {
  const [set, setSet] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!key) return;
    try { setSet(new Set(JSON.parse(localStorage.getItem(key) ?? "[]") as string[])); } catch { /* ignore */ }
  }, [key]);
  const toggle = (id: string, on?: boolean) => {
    setSet((prev) => {
      const n = new Set(prev);
      const add = on ?? !n.has(id);
      if (add) n.add(id); else n.delete(id);
      if (key) try { localStorage.setItem(key, JSON.stringify([...n])); } catch { /* ignore */ }
      return n;
    });
  };
  return [set, toggle] as const;
}
