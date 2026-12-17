import { AlertsResponseSchema, type AlertsResponse } from "@/lib/schema";
import { dataSource, readFirst } from "./files";

/** Saved copy of the NWS alerts. Real snapshot (alerts lane) when present, else the made-up sample. */
export function loadAlertsSnapshot(): AlertsResponse {
  const order = dataSource() === "real"
    ? ["alerts-snapshot.json", "sample/alerts.json"]
    : ["sample/alerts.json", "alerts-snapshot.json"];
  const hit = readFirst(order);
  if (!hit) throw new Error("No alerts snapshot found in public-data/");
  const parsed = AlertsResponseSchema.parse(hit.value);
  return { ...parsed, source: "snapshot" };
}

/** Accept a live /api/alerts answer only if it has the right shape and at least looks current. */
export function acceptLive(payload: unknown): AlertsResponse | null {
  const parsed = AlertsResponseSchema.safeParse(payload);
  if (!parsed.success) return null;
  if (Number.isNaN(new Date(parsed.data.asOf).getTime())) return null;
  return parsed.data;
}

const LIVE_TIMEOUT_MS = 4000;

function siteUrl(): string | null {
  if (process.env.LIGHTS_ON_SITE_URL) return process.env.LIGHTS_ON_SITE_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return null;
}

/**
 * Tonight's alerts: the site's own /api/alerts (live NWS, cached 5 min by that route), or the saved
 * snapshot when that fails. The snapshot keeps source "snapshot" so pages label it as a saved copy.
 * Sample mode always uses the made-up sample, so made-up homes never meet real counties.
 */
export async function fetchAlerts(): Promise<AlertsResponse> {
  const snapshot = loadAlertsSnapshot();
  if (dataSource() !== "real") return snapshot;
  const base = siteUrl();
  if (!base) return snapshot;
  try {
    const res = await fetch(`${base}/api/alerts`, { signal: AbortSignal.timeout(LIVE_TIMEOUT_MS) });
    if (!res.ok) return snapshot;
    return acceptLive(await res.json()) ?? snapshot;
  } catch {
    return snapshot;
  }
}
