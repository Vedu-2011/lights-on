import { z } from "zod";
import { dataSource, readJson } from "../data/files";
import type { HomeLocation } from "./service";

/** Only the fields the forecast needs, so a new column in homes.json never breaks it. */
const LocationSchema = z.object({
  ccn: z.string().regex(/^[0-9A-Z]{6}$/),
  countyFips: z.string().regex(/^\d{5}$/),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
});

export interface HomeIndex {
  byCcn: Map<string, HomeLocation>;
  byCounty: Map<string, HomeLocation[]>;
}

let memo: { raw: unknown; index: HomeIndex } | null = null;

export function buildIndex(raw: unknown): HomeIndex {
  const homes = z.array(LocationSchema).parse(raw);
  const byCcn = new Map<string, HomeLocation>();
  const byCounty = new Map<string, HomeLocation[]>();
  for (const h of homes) {
    byCcn.set(h.ccn, h);
    byCounty.set(h.countyFips, [...(byCounty.get(h.countyFips) ?? []), h]);
  }
  return { byCcn, byCounty };
}

/** Real homes.json when the pipeline output is there, otherwise the made-up samples. */
export function loadHomeIndex(): HomeIndex {
  const raw = readJson(dataSource() === "real" ? "homes.json" : "sample/homes.json") ?? [];
  if (memo?.raw !== raw) memo = { raw, index: buildIndex(raw) };
  return memo.index;
}
