import { z } from "zod";
import { HomeSchema, type Home } from "@/lib/schema";
import { dataSource, readJson } from "./files";

import { CITED_TAGS, isCited } from "./cited";
import { rankHomes } from "./rank";

/** Old names for the "cited" rule (lib/data/cited.ts). Kept so existing imports keep working. */
export const LAMP_TAGS = CITED_TAGS;
export const isLampCited = isCited;

let memo: { key: unknown; homes: Home[]; byCcn: Map<string, Home>; byCounty: Map<string, Home[]>; ranked: Map<string, Home[]> } | null = null;

/** Every home (real file, or the made-up sample). Validated once per file version. */
function index() {
  const rel = dataSource() === "real" ? "homes.json" : "sample/homes.json";
  const raw = readJson(rel);
  if (raw === null) throw new Error(`public-data/${rel} is missing`);
  if (memo && memo.key === raw) return memo;
  const homes = z.array(HomeSchema).parse(raw);
  const byCcn = new Map(homes.map((h) => [h.ccn, h]));
  const byCounty = new Map<string, Home[]>();
  for (const h of homes) {
    const list = byCounty.get(h.countyFips) ?? [];
    list.push(h);
    byCounty.set(h.countyFips, list);
  }
  memo = { key: raw, homes, byCcn, byCounty, ranked: new Map() };
  return memo;
}

export function loadHomes(): Home[] {
  return index().homes;
}

export function homeByCcn(ccn: string): Home | null {
  return index().byCcn.get(ccn.toUpperCase()) ?? null;
}

/**
 * Homes in one county, in call order (ranked on first use, so only that state's citations are read).
 * The saved order resets when homes.json changes; citation files only change with a new deploy.
 */
export function homesInCounty(fips: string): Home[] {
  const { byCounty, ranked } = index();
  const hit = ranked.get(fips);
  if (hit) return hit;
  const list = sortByPriority(byCounty.get(fips) ?? []);
  ranked.set(fips, list);
  return list;
}

/** Call order = lib/data/rank.ts (planner decision 5). Kept under this name so older imports keep working. */
export function sortByPriority(homes: Home[]): Home[] {
  return rankHomes(homes);
}

/** Same spelling for common short forms, so "mt st vincent" finds "MOUNT ST. VINCENT" and the other way round. */
const SAME_WORD: Record<string, string> = { mount: "mt", saint: "st", sainte: "ste", fort: "ft" };

/** Lower case, "&" -> "and", no punctuation, single spaces. */
function plainKey(s: string): string {
  return s.toLowerCase().replace(/&/g, " and ").replace(/[.,'’()]/g, "").replace(/[-/]/g, " ").replace(/\s+/g, " ").trim();
}

/** plainKey with short forms unified (Mount -> mt, Saint -> st). */
export function searchKey(s: string): string {
  return plainKey(s)
    .split(" ")
    .map((w) => SAME_WORD[w] ?? w)
    .join(" ");
}

/** True when the text holds the query, typed in full or with short forms ("moun" still finds "Mount"). */
function holds(text: string, q: string, qKey: string): boolean {
  if (plainKey(text).includes(q)) return true;
  // Short forms match as whole words only ("saint" finds "St Joseph", not every word that starts with "st").
  return ` ${searchKey(text)} `.includes(` ${qKey} `);
}

/** Search by name, city or ZIP. Case-insensitive; Mt/Mount, St/Saint and spacing don't matter; ZIPs match from the start. */
export function searchHomes(query: string, limit = 50): { total: number; results: Home[] } {
  const q = plainKey(query);
  const qKey = searchKey(query);
  if (q.length < 2) return { total: 0, results: [] };
  const isZip = /^\d{3,5}$/.test(q);
  const hits = loadHomes().filter((h) => (isZip ? h.zip.startsWith(q) : holds(h.name, q, qKey) || holds(h.city, q, qKey)));
  const exactCity = (h: Home) => (plainKey(h.city) === q ? 0 : 1);
  const sorted = [...hits].sort((a, b) => exactCity(a) - exactCity(b) || a.name.localeCompare(b.name));
  return { total: hits.length, results: sorted.slice(0, limit) };
}

export type SearchHint = { kind: "zip"; prefix: string; count: number } | { kind: "city"; city: string } | null;

/** Edit distance, stopping early once it passes `max`. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    if (Math.min(...row) > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

/**
 * When a search finds nothing: a ZIP with no homes suggests nearby ZIPs (same first 3 numbers);
 * a near-miss city ("seatle") suggests the closest city name.
 */
export function searchHint(query: string): SearchHint {
  const q = plainKey(query);
  if (/^\d{5}$/.test(q)) {
    const prefix = q.slice(0, 3);
    const count = loadHomes().filter((h) => h.zip.startsWith(prefix)).length;
    return count ? { kind: "zip", prefix, count } : null;
  }
  if (q.length < 4 || /\d/.test(q)) return null;
  const max = q.length >= 7 ? 2 : 1;
  let best: { city: string; d: number; n: number } | null = null;
  const seen = new Map<string, number>();
  for (const h of loadHomes()) seen.set(h.city, (seen.get(h.city) ?? 0) + 1);
  for (const [city, n] of seen) {
    const d = editDistance(q, plainKey(city), max);
    if (d <= max && (!best || d < best.d || (d === best.d && n > best.n))) best = { city, d, n };
  }
  return best ? { kind: "city", city: best.city } : null;
}
