import { describe, expect, it } from "vitest";
import { mapCacheHeader } from "@/app/map/[view]/cache";

const LIVE = { source: "live" as const, asOf: "2026-12-19T01:33:55.000Z" };
const url = (v?: string) => `https://x.test/map/region.svg${v === undefined ? "" : `?v=${encodeURIComponent(v)}`}`;
const isLong = (h: string) => h.includes("max-age=31536000") && h.includes("s-maxage=31536000") && h.includes("immutable");

describe("map picture cache (PERF-R10 fix 3)", () => {
  it("live alerts: a ?v= equal to or a few minutes before the route's alert time is cached for a year", () => {
    expect(isLong(mapCacheHeader(url(LIVE.asOf), LIVE))).toBe(true);
    expect(isLong(mapCacheHeader(url("2026-12-19T01:23:44.000Z"), LIVE))).toBe(true); // cached page, 10 min behind
  });

  it("keeps the short cache for a missing, bad, newer-than-route, or hours-old ?v=", () => {
    for (const v of [undefined, "", "abc", "2026-12-19T01:40:00.000Z", "2026-12-18T22:00:00.000Z"]) {
      const h = mapCacheHeader(url(v), LIVE);
      expect(h, String(v)).toContain("max-age=60");
      expect(h, String(v)).not.toContain("immutable");
    }
  });

  it("keeps the short cache for a saved copy, sample data or no alerts, even when ?v= matches", () => {
    const savedAsOf = "2026-12-17T22:03:40.000Z";
    expect(mapCacheHeader(url(savedAsOf), { source: "snapshot", asOf: savedAsOf })).toContain("max-age=60");
    expect(mapCacheHeader(url(savedAsOf), { source: "sample", asOf: savedAsOf })).toContain("max-age=60");
    expect(mapCacheHeader(url(""), { source: "none", asOf: null })).toContain("max-age=60");
  });
});
