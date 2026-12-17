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

/**
 * Live NWS first (when a fetcher is given), then the saved copy. Sample mode never touches real alerts,
 * and real mode never falls back to made-up ones.
 */
export async function resolveAlerts(live: LiveFetcher | null): Promise<LoadedAlerts> {
  if (dataSource() !== "real") return loadSampleAlerts();
  if (live) {
    try {
      const parsed = parse(await live());
      if (parsed) return { asOf: parsed.asOf, source: "live", counties: parsed.counties };
    } catch {
      // NWS down or slow: fall through to the saved copy.
    }
  }
  return loadSnapshot();
}
