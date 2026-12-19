/** Same 5-minute rhythm as the alerts; a stale copy is fine while a new one is made. */
export const SHORT_CACHE = "public, max-age=60, s-maxage=300, stale-while-revalidate=3600";
/** A picture whose ?v= is the alert time it was drawn from never changes, so it can be kept for a year (PERF-R10 fix 3). */
export const LONG_CACHE = "public, max-age=31536000, immutable";

/**
 * Pages link the map as /map/<view>.svg?v=<alerts asOf>. The route always draws from the CURRENT alerts, so only a
 * request whose ?v= equals the current alert time gets the long cache; a missing or old ?v= keeps the short one.
 */
export function mapCacheHeader(url: string, asOf: string | null | undefined): string {
  const v = new URL(url).searchParams.get("v");
  return asOf && v === asOf ? LONG_CACHE : SHORT_CACHE;
}
