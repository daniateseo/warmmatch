import { calcularScore } from "@/lib/scoring";
import type { Asistente } from "@/lib/types";

/** A pair is HOT at or above this score (same threshold as level() / nivel()). */
export const HOT = 70;
/** Industries with fewer people than this never appear on the Live Screen. */
export const MIN_INDUSTRY = 5;

export type HotPair = { a: Asistente; b: Asistente; at: number };
export type RoomStats = { temperature: number; hotPairs: HotPair[]; people: number };

/** Score cache keyed by object identity: unchanged attendees are never re-scored after a realtime event. */
export type ScoreCache = WeakMap<Asistente, WeakMap<Asistente, number>>;

function scored(cache: ScoreCache, a: Asistente, b: Asistente): number {
  let row = cache.get(a);
  if (!row) { row = new WeakMap(); cache.set(a, row); }
  let v = row.get(b);
  if (v === undefined) { v = calcularScore(a, b, "en").total; row.set(b, v); }
  return v;
}

const ts = (a: Asistente) => Date.parse(a.creado_en) || 0;

/**
 * Room temperature = mean over attendees of each attendee's best score (from their own side, as The Room shows it).
 * Hot pairs are unordered and counted once: HOT if either side would see the other at >= 70.
 */
export function roomStats(people: Asistente[], cache: ScoreCache): RoomStats {
  const n = people.length;
  const best = new Array<number>(n).fill(0);
  const hotPairs: HotPair[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = people[i]!, b = people[j]!;
      const ab = scored(cache, a, b), ba = scored(cache, b, a);
      if (ab > best[i]!) best[i] = ab;
      if (ba > best[j]!) best[j] = ba;
      if (Math.max(ab, ba) >= HOT) hotPairs.push({ a, b, at: Math.max(ts(a), ts(b)) });
    }
  }
  const temperature = n >= 2 ? Math.round(best.reduce((s, x) => s + x, 0) / n) : 0;
  hotPairs.sort((x, y) => y.at - x.at);
  return { temperature, hotPairs, people: n };
}

/** Attendee counts per stored industry value, keeping only industries with at least MIN_INDUSTRY people. */
export function industryCounts(people: Asistente[]): { industry: string; n: number }[] {
  const m = new Map<string, number>();
  for (const p of people) if (p.industria) m.set(p.industria, (m.get(p.industria) ?? 0) + 1);
  return [...m.entries()]
    .filter(([, n]) => n >= MIN_INDUSTRY)
    .map(([industry, n]) => ({ industry, n }))
    .sort((x, y) => y.n - x.n || x.industry.localeCompare(y.industry));
}
