import { describe, expect, it } from "vitest";
import { mapCacheHeader } from "@/app/map/[view]/cache";

const AS_OF = "2026-12-18T17:09:00-08:00";

describe("map picture cache (PERF-R10 fix 3)", () => {
  it("caches for a year when ?v= matches the alert time the picture was drawn from", () => {
    const h = mapCacheHeader(`https://x.test/map/region.svg?v=${encodeURIComponent(AS_OF)}`, AS_OF);
    expect(h).toContain("max-age=31536000");
    expect(h).toContain("immutable");
  });

  it("keeps the short cache when ?v= is missing, old, or there is no alert time", () => {
    for (const [url, asOf] of [
      ["https://x.test/map/region.svg", AS_OF],
      ["https://x.test/map/region.svg?v=2026-12-18T16:00:00-08:00", AS_OF],
      ["https://x.test/map/53033.svg?v=", null],
    ] as const) {
      const h = mapCacheHeader(url, asOf);
      expect(h).toContain("max-age=60");
      expect(h).not.toContain("immutable");
    }
  });
});
