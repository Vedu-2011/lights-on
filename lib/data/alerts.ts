import { AlertsResponseSchema, type AlertsResponse, type CountyAlert } from "@/lib/schema";
import { dataSource, readJson } from "./files";

/**
 * What the pages get. source:
 * - "live"     = straight from NWS just now
 * - "snapshot" = the saved NWS copy (NWS was down or no live fetcher is wired)
 * - "sample"   = made-up sample (only when the real CMS files are not loaded)
 * - "none"     = nothing usable; pages say alerts are unavailable
 */
export type LoadedAlerts = {
  asOf: string | null;
  source: "live" | "snapshot" | "sample" | "none";
  counties: CountyAlert[];
};

const NONE: LoadedAlerts = { asOf: null, source: "none", counties: [] };

function parse(payload: unknown): AlertsResponse | null {
  const parsed = AlertsResponseSchema.safeParse(payload);
  if (!parsed.success) return null;
  if (Number.isNaN(new Date(parsed.data.asOf).getTime())) return null;
  return parsed.data;
}

/** Saved NWS copy. Never throws: a broken file means "none". */
export function loadSnapshot(): LoadedAlerts {
  const value = readJson("alerts-snapshot.json");
  const parsed = value === null ? null : parse(value);
  return parsed ? { asOf: parsed.asOf, source: "snapshot", counties: parsed.counties } : NONE;
}

/** Made-up sample alerts. Only ever paired with made-up sample homes. */
export function loadSampleAlerts(): LoadedAlerts {
  const parsed = parse(readJson("sample/alerts.json"));
  return parsed ? { asOf: parsed.asOf, source: "sample", counties: parsed.counties } : NONE;
}

export type LiveFetcher = () => Promise<unknown>;

/** How many times to ask NWS before giving up on this request (first try + one retry). */
const LIVE_TRIES = 2;

/**
 * A remembered live answer counts as "live" only while it is this young. Older than this, pages fall back to the
 * saved copy, which they label "saved copy" with its time, so nobody reads hours-old alerts as current.
 */
export const REMEMBERED_MAX_MS = 20 * 60_000;

/**
 * The last good live NWS answer this server instance saw (raw payload, so callers can read extra fields like
 * `areas`). When NWS is slow or down, a live answer from a few minutes ago beats the saved copy from hours ago.
 */
let lastLive: { payload: unknown; parsed: AlertsResponse } | null = null;

/** Tests only: forget the remembered live answer. */
export function forgetLastLive(): void {
  lastLive = null;
}

/** Alerts whose end time has passed are gone; keep the rest (sample alerts keep their made-up times). */
export function dropExpired(loaded: LoadedAlerts, now: number): LoadedAlerts {
  if (loaded.source === "sample" || loaded.source === "none") return loaded;
  const counties = loaded.counties.filter((county) => {
    const ends = Date.parse(county.expires);
    return Number.isNaN(ends) || ends > now;
  });
  return counties.length === loaded.counties.length ? loaded : { ...loaded, counties };
}

async function tryLive(live: LiveFetcher): Promise<{ payload: unknown; parsed: AlertsResponse } | null> {
  for (let attempt = 1; attempt <= LIVE_TRIES; attempt++) {
    try {
      const payload = await live();
      const parsed = parse(payload);
      if (parsed) return { payload, parsed };
      // A malformed answer will be malformed again; don't spend another 8 s asking.
      console.error(`[alerts] NWS answer did not match the schema (try ${attempt} of ${LIVE_TRIES})`);
      return null;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`[alerts] NWS fetch failed (try ${attempt} of ${LIVE_TRIES}): ${reason}`);
    }
  }
  return null;
}

export type ResolvedAlerts = { loaded: LoadedAlerts; payload: unknown | null };

/**
 * Live NWS first (when a fetcher is given, tried twice), then the last good live answer this instance saw (only if
 * under REMEMBERED_MAX_MS old),
 * then the saved copy, whichever is newest. Expired alerts are dropped. `payload` is the raw live answer the
 * result came from (null for the saved copy). Sample mode never touches real alerts, and real mode never
 * falls back to made-up ones.
 */
export async function resolveAlertsWithPayload(
  live: LiveFetcher | null,
  now: () => number = Date.now,
): Promise<ResolvedAlerts> {
  if (dataSource() !== "real") return { loaded: loadSampleAlerts(), payload: null };
  const fresh = live ? await tryLive(live) : null;
  if (fresh) lastLive = fresh;
  const recent =
    live && lastLive && now() - Date.parse(lastLive.parsed.asOf) <= REMEMBERED_MAX_MS ? lastLive : null;
  const remembered = fresh ?? recent;
  const snapshot = loadSnapshot();
  const useRemembered =
    remembered !== null &&
    (snapshot.asOf === null || Date.parse(remembered.parsed.asOf) >= Date.parse(snapshot.asOf));
  if (useRemembered) {
    const { asOf, counties } = remembered.parsed;
    return { loaded: dropExpired({ asOf, source: "live", counties }, now()), payload: remembered.payload };
  }
  return { loaded: dropExpired(snapshot, now()), payload: null };
}

export async function resolveAlerts(live: LiveFetcher | null, now: () => number = Date.now): Promise<LoadedAlerts> {
  return (await resolveAlertsWithPayload(live, now)).loaded;
}
