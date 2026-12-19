import { describe, expect, it } from "vitest";
import { mapCacheHeader } from "@/app/map/[view]/cache";

describe("map picture cache (PERF-R10 fix 3)", () => {
  it("caches a versioned picture (?v=<alert time>) for a year", () => {
    const h = mapCacheHeader(`https://x.test/map/region.svg?v=${encodeURIComponent("2026-12-19T01:23:44.000Z")}`);
    expect(h).toContain("max-age=31536000");
    expect(h).toContain("immutable");
  });

  it("keeps the short cache when ?v= is missing or empty", () => {
    for (const url of ["https://x.test/map/region.svg", "https://x.test/map/53033.svg?v="]) {
      const h = mapCacheHeader(url);
      expect(h).toContain("max-age=60");
      expect(h).not.toContain("immutable");
    }
  });
});
