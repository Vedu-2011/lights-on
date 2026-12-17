import { z } from "zod";
import { HomeSchema, type Home } from "@/lib/schema";
import { dataSource, readJson } from "./files";

import { CITED_TAGS, isCited } from "./cited";

/** Old names for the "cited" rule (lib/data/cited.ts). Kept so existing imports keep working. */
export const LAMP_TAGS = CITED_TAGS;
export const isLampCited = isCited;

let memo: { key: unknown; homes: Home[]; byCcn: Map<string, Home>; byCounty: Map<string, Home[]> } | null = null;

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
  for (const [k, list] of byCounty) byCounty.set(k, sortByPriority(list));
  memo = { key: raw, homes, byCcn, byCounty };
  return memo;
}

export function loadHomes(): Home[] {
  return index().homes;
}

export function homeByCcn(ccn: string): Home | null {
  return index().byCcn.get(ccn.toUpperCase()) ?? null;
}

/** Homes in one county, already in call order. */
export function homesInCounty(fips: string): Home[] {
  return index().byCounty.get(fips) ?? [];
}

/**
 * Call order from docs/ARCHITECTURE.md (the pipeline puts each home in orderGroup 1–5):
 * 1 E0041/E0015 with no correction date · 2 same tag in 2+ inspection cycles · 3 severity G or worse ·
 * 4 E0041/E0015 corrected · 5 other power/heat tags · then homes with no citations.
 * Same group: more residents first (unknown last), then CCN.
 */
export function sortByPriority(homes: Home[]): Home[] {
  return [...homes].sort((a, b) => {
    const ga = a.orderGroup ?? 99;
    const gb = b.orderGroup ?? 99;
    if (ga !== gb) return ga - gb;
    const ra = a.residents ?? -1;
    const rb = b.residents ?? -1;
    if (ra !== rb) return rb - ra;
    return a.ccn.localeCompare(b.ccn);
  });
}

/** Search by name, city or ZIP. Plain substring match, case-insensitive; ZIPs match from the start. */
export function searchHomes(query: string, limit = 50): { total: number; results: Home[] } {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (q.length < 2) return { total: 0, results: [] };
  const isZip = /^\d{3,5}$/.test(q);
  const hits = loadHomes().filter((h) =>
    isZip ? h.zip.startsWith(q) : h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q),
  );
  const exactCity = (h: Home) => (h.city.toLowerCase() === q ? 0 : 1);
  const sorted = [...hits].sort((a, b) => exactCity(a) - exactCity(b) || a.name.localeCompare(b.name));
  return { total: hits.length, results: sorted.slice(0, limit) };
}
