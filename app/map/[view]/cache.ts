import type { LoadedAlerts } from "@/lib/data/alerts";

/** Same 5-minute rhythm as the alerts. The county page loads its map this way, so an old picture must not outlive the alert text beside it. */
export const SHORT_CACHE = "public, max-age=60, s-maxage=300, stale-while-revalidate=120";
/** Browser and Vercel CDN keep a versioned live picture for a year (PERF-R10 fix 3). */
export const LONG_CACHE = "public, max-age=31536000, s-maxage=31536000, immutable";
/** A cached page can carry an older ?v= than the live feed; older than this and we stop trusting the match. */
export const MAX_PAGE_LAG_MS = 60 * 60 * 1000;

/**
 * Pages link the map as /map/<view>.svg?v=<alerts asOf>, and the route draws from the alerts IT loads. The long cache is
 * only safe when the picture can't change under the same address:
 * - live alerts only: a saved copy keeps one asOf while expired alerts drop out, so its picture changes over time;
 * - ?v= is at or before the route's asOf (a route copy older than the page would freeze an old map under a newer ?v=),
 *   and no more than MAX_PAGE_LAG_MS before it (the cached page lags the feed by minutes, not hours).
 * Anything else keeps the short cache.
 */
export function mapCacheHeader(url: string, alerts: Pick<LoadedAlerts, "source" | "asOf">): string {
  if (alerts.source !== "live" || !alerts.asOf) return SHORT_CACHE;
  const v = Date.parse(new URL(url).searchParams.get("v") ?? "");
  const asOf = Date.parse(alerts.asOf);
  if (Number.isNaN(v) || Number.isNaN(asOf)) return SHORT_CACHE;
  const lag = asOf - v;
  return lag >= 0 && lag <= MAX_PAGE_LAG_MS ? LONG_CACHE : SHORT_CACHE;
}
