import { CitationsFileSchema, type Citation, type Home } from "@/lib/schema";
import { dataSource, readJson } from "./files";

const parsed = new Map<unknown, Record<string, Citation[]>>();

/** CCN -> citations for one state. Empty object if the file is missing. */
export function loadStateCitations(state: string): Record<string, Citation[]> {
  if (!/^[A-Z]{2}$/.test(state)) return {};
  const rel = dataSource() === "real" ? `citations/${state}.json` : `sample/citations-${state}.json`;
  const raw = readJson(rel);
  if (raw === null) return {};
  const hit = parsed.get(raw);
  if (hit) return hit;
  const value = CitationsFileSchema.parse(raw);
  parsed.set(raw, value);
  return value;
}

/** One home's citations, newest first. */
export function citationsFor(home: Pick<Home, "ccn" | "state">): Citation[] {
  const list = loadStateCitations(home.state)[home.ccn] ?? [];
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || a.tag.localeCompare(b.tag));
}

/** Group citations by inspection date, newest first. */
export function groupByInspection(list: Citation[]): { date: string; items: Citation[] }[] {
  const groups = new Map<string, Citation[]>();
  for (const c of list) groups.set(c.date, [...(groups.get(c.date) ?? []), c]);
  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, items]) => ({ date, items }));
}
