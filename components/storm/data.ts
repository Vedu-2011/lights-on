import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import { fetchNwsAlerts } from "@/lib/alerts";
import counties from "@/lib/geo/counties.json";
import { dataSource } from "@/lib/data/files";
import { loadHomes as loadSiteHomes } from "@/lib/data/homes";
import { AlertsResponseSchema, type Home } from "@/lib/schema";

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

/** Same homes (and the same real-or-sample choice) as lib/data and the API, so every surface counts the same homes. */
export async function loadHomes(): Promise<{ homes: Home[]; sample: boolean }> {
  try {
    return { homes: loadSiteHomes(), sample: dataSource() !== "real" };
  } catch (err) {
    console.error("storm page: could not load the homes file", err);
    return { homes: [], sample: true };
  }
}

async function liveOrSnapshotAlerts() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 600 });
  try {
    return { alerts: AlertsResponseSchema.parse(await fetchNwsAlerts()), sample: false };
  } catch {
    return null;
  }
}

/** Live NWS alerts (cached 5 minutes); the saved copy if NWS is down. */
export async function loadAlerts() {
  const live = await liveOrSnapshotAlerts();
  if (live) return live;
  const found = await firstJson([["alerts-snapshot.json"], ["sample", "alerts.json"]]);
  if (!found) return null;
  return { alerts: AlertsResponseSchema.parse(found.data), sample: found.sample };
}

export async function loadCountyNames(): Promise<Record<string, { name: string; state: string }>> {
  return counties;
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
