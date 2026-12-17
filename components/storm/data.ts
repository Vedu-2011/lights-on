import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { AlertsResponseSchema, HomeSchema, type Home } from "@/lib/schema";

const readPublic = async (...parts: string[]): Promise<unknown> =>
  JSON.parse(await readFile(path.join(process.cwd(), "public-data", ...parts), "utf8"));

/** Real file from the pipeline if it is there, else the made-up sample. */
async function firstJson(candidates: string[][]): Promise<{ data: unknown; sample: boolean } | null> {
  for (const parts of candidates) {
    try {
      return { data: await readPublic(...parts), sample: parts.includes("sample") };
    } catch {
      /* try the next one */
    }
  }
  return null;
}

export async function loadHomes(): Promise<{ homes: Home[]; sample: boolean }> {
  const found = await firstJson([["homes.json"], ["sample", "homes.json"]]);
  if (!found) return { homes: [], sample: true };
  return { homes: z.array(HomeSchema).parse(found.data), sample: found.sample };
}

export async function loadAlerts() {
  const found = await firstJson([
    ["alerts-snapshot.json"],
    ["sample", "alerts.json"],
  ]);
  if (!found) return null;
  return { alerts: AlertsResponseSchema.parse(found.data), sample: found.sample };
}

export async function loadCountyNames(): Promise<Record<string, { name: string; state: string }>> {
  try {
    const file = path.join(process.cwd(), "lib", "geo", "counties.json");
    return JSON.parse(await readFile(file, "utf8")) as Record<string, { name: string; state: string }>;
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
