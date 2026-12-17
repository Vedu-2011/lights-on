import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { AlertsResponseSchema, HomeSchema, type Home } from "@/lib/schema";

const ROOT = process.cwd();
const readJson = async (...parts: string[]): Promise<unknown> =>
  JSON.parse(await readFile(path.join(/*turbopackIgnore: true*/ ROOT, ...parts), "utf8"));

/** Real file from the pipeline if it is there, else the made-up sample. */
async function firstJson(candidates: string[][]): Promise<{ data: unknown; sample: boolean } | null> {
  for (const parts of candidates) {
    try {
      return { data: await readJson(...parts), sample: parts.includes("sample") };
    } catch {
      /* try the next one */
    }
  }
  return null;
}

export async function loadHomes(): Promise<{ homes: Home[]; sample: boolean }> {
  const found = await firstJson([["public-data", "homes.json"], ["public-data", "sample", "homes.json"]]);
  if (!found) return { homes: [], sample: true };
  return { homes: z.array(HomeSchema).parse(found.data), sample: found.sample };
}

export async function loadAlerts() {
  const found = await firstJson([
    ["public-data", "alerts-snapshot.json"],
    ["public-data", "sample", "alerts.json"],
  ]);
  if (!found) return null;
  return { alerts: AlertsResponseSchema.parse(found.data), sample: found.sample };
}

export async function loadCountyNames(): Promise<Record<string, { name: string; state: string }>> {
  try {
    return (await readJson("lib", "geo", "counties.json")) as Record<string, { name: string; state: string }>;
  } catch {
    return {};
  }
}

export function countyLabel(names: Record<string, { name: string; state: string }>, fips: string): string {
  const c = names[fips];
  return c ? `${c.name}, ${c.state}` : `County ${fips}`;
}

/** Cited homes first (by order group, then bigger first), like the rest of the site. */
export function sortHomes(homes: Home[]): Home[] {
  return [...homes].sort(
    (a, b) =>
      (a.orderGroup ?? 99) - (b.orderGroup ?? 99) ||
      (b.residents ?? -1) - (a.residents ?? -1) ||
      a.ccn.localeCompare(b.ccn),
  );
}
