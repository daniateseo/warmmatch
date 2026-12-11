"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { eventoActual } from "@/lib/evento-actual";
import type { Asistente } from "@/lib/types";
import { normalizarAsistente } from "@/components/sala/sala-utils";

export type LiveEvent = { id: string; nombre: string; codigo: string | null; spark_activo: boolean };
export type SparkStats = { profiles: number; sparks_sent: number; mutual: number };
export type Conn = "connecting" | "live" | "offline";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POLL_MS = 15000;

/** `?event=<uuid>` wins; otherwise the event this browser joined (or the demo event). */
function resolveEventId(): string {
  const q = new URLSearchParams(window.location.search).get("event");
  return q && UUID.test(q) ? q : eventoActual().id;
}

const num = (x: unknown) => (typeof x === "number" ? x : Number(x) || 0);

/**
 * Live Screen data: attendees in realtime (only used for aggregates), the event row, Spark stats,
 * and the timestamps of recent realtime inserts (for "people just joined").
 */
export function useLiveRoom() {
  const [eventId, setEventId] = useState<string | null>(null);
  const [evento, setEvento] = useState<LiveEvent | null>(null);
  const [people, setPeople] = useState<Asistente[]>([]);
  const [joins, setJoins] = useState<number[]>([]);
  const [spark, setSpark] = useState<SparkStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"noConn" | "error" | null>(null);
  const [conn, setConn] = useState<Conn>("connecting");

  useEffect(() => { setEventId(resolveEventId()); }, []);

  // Initial load of the attendees.
  useEffect(() => {
    if (!eventId) return;
    if (!supabase) { setError("noConn"); setLoading(false); return; }
    const sb = supabase;
    let cancel = false;
    (async () => {
      const { data, error: e } = await sb.from("attendees")
        .select("id, event_id, industria, servicios, necesidades, presupuesto, ciclo_compra, ciudad, asociaciones, intereses, creado_en")
        .eq("event_id", eventId);
      if (cancel) return;
      if (e) setError("error");
      else {
        setError(null);
        // Merge with anything realtime already delivered.
        setPeople((prev) => {
          const fetched = ((data ?? []) as Asistente[]).map(normalizarAsistente);
          const ids = new Set(fetched.map((a) => a.id));
          return [...fetched, ...prev.filter((a) => !ids.has(a.id))];
        });
      }
      setLoading(false);
    })();
    return () => { cancel = true; };
  }, [eventId]);

  // Event row + Spark stats, polled.
  useEffect(() => {
    if (!eventId || !supabase) return;
    const sb = supabase;
    let cancel = false;
    const refresh = async () => {
      const { data } = await sb.from("events").select("id, nombre, codigo, spark_activo").eq("id", eventId).maybeSingle();
      if (cancel) return;
      const ev = data ? { id: data.id as string, nombre: (data.nombre as string) ?? "", codigo: (data.codigo as string | null) ?? null, spark_activo: !!data.spark_activo } : null;
      setEvento(ev);
      if (!ev?.spark_activo) { setSpark(null); return; }
      try {
        const r = await sb.rpc("spark_room_stats", { p_event: eventId });
        if (cancel) return;
        const row = (Array.isArray(r.data) ? r.data[0] : r.data) as Partial<SparkStats> | null | undefined;
        setSpark(r.error || !row ? null : { profiles: num(row.profiles), sparks_sent: num(row.sparks_sent), mutual: num(row.mutual) });
      } catch { if (!cancel) setSpark(null); }
    };
    refresh();
    const t = setInterval(refresh, POLL_MS);
    return () => { cancel = true; clearInterval(t); };
  }, [eventId]);

  // Realtime: INSERT / UPDATE / DELETE on attendees for this event.
  useEffect(() => {
    if (!eventId || !supabase) return;
    const sb = supabase;
    const filter = `event_id=eq.${eventId}`;
    const ch = sb
      .channel(`live-${eventId}`)
      .on<Asistente>("postgres_changes", { event: "INSERT", schema: "public", table: "attendees", filter }, (p) => {
        const a = normalizarAsistente(p.new as Asistente);
        if (!a?.id) return;
        setPeople((prev) => (prev.some((x) => x.id === a.id) ? prev : [...prev, a]));
        setJoins((prev) => [...prev, Date.now()]);
      })
      .on<Asistente>("postgres_changes", { event: "UPDATE", schema: "public", table: "attendees", filter }, (p) => {
        const a = normalizarAsistente(p.new as Asistente);
        if (a?.id) setPeople((prev) => prev.map((x) => (x.id === a.id ? a : x)));
      })
      .on<Asistente>("postgres_changes", { event: "DELETE", schema: "public", table: "attendees" }, (p) => {
        const id = (p.old as { id?: string })?.id;
        if (id) setPeople((prev) => (prev.some((x) => x.id === id) ? prev.filter((x) => x.id !== id) : prev));
      })
      .subscribe((st) => {
        if (st === "SUBSCRIBED") setConn("live");
        else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT" || st === "CLOSED") setConn("offline");
      });
    return () => { sb.removeChannel(ch); };
  }, [eventId]);

  return { eventId, evento, people, joins, spark, loading, error, conn };
}
