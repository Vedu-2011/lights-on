import { cacheLife } from "next/cache";
import { fetchNwsAlerts, LiveAlertsResponseSchema } from "@/lib/alerts";
import { AlertAreasSchema, type AlertAreas } from "@/lib/alerts/areas";
import { readJson, resolveAlertsWithPayload, type LoadedAlerts } from "@/lib/data";

export type AlertsWithAreas = LoadedAlerts & { areas: AlertAreas };

/** Areas saved inside the NWS snapshot, if the snapshot script wrote them. Anything broken → {} (county rule). */
export function snapshotAreas(): AlertAreas {
  const file = readJson("alerts-snapshot.json") as { areas?: unknown } | null;
  const parsed = AlertAreasSchema.safeParse(file?.areas);
  return parsed.success ? parsed.data : {};
}

/** Pick the areas that belong to the alerts we ended up with. Sample alerts have none (county rule). */
export function areasFor(loaded: LoadedAlerts, live: AlertAreas): AlertAreas {
  if (loaded.source === "live") return live;
  if (loaded.source === "snapshot") return snapshotAreas();
  return {};
}

/**
 * Same alerts as lib/data/cached loadAlerts (live NWS, then the snapshot), plus which part of each county
 * the alerts really cover. Both come from one NWS fetch, so they always match.
 */
export async function loadAlertsWithAreas(): Promise<AlertsWithAreas> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  const { loaded, payload } = await resolveAlertsWithPayload(() => fetchNwsAlerts());
  const live = LiveAlertsResponseSchema.safeParse(payload);
  return { ...loaded, areas: areasFor(loaded, live.success ? (live.data.areas ?? {}) : {}) };
}
