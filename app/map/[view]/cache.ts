/** Same 5-minute rhythm as the alerts; a stale copy is fine while a new one is made. */
export const SHORT_CACHE = "public, max-age=60, s-maxage=300, stale-while-revalidate=3600";
/** A versioned picture address never needs a refresh: new alerts give the page a new ?v= (PERF-R10 fix 3). */
export const LONG_CACHE = "public, max-age=31536000, immutable";

/**
 * Pages link the map as /map/<view>.svg?v=<alerts asOf>. Any non-empty ?v= gets the long cache; a bare address keeps
 * the short one. The route draws from the current alerts, and the cached page can carry an older ?v= than the feed,
 * so this does not demand an exact match: a picture newer than its page was already possible with the short cache.
 */
export function mapCacheHeader(url: string): string {
  const v = new URL(url).searchParams.get("v");
  return v ? LONG_CACHE : SHORT_CACHE;
}
