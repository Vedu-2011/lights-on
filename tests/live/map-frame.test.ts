import { describe, expect, it } from "vitest";
import { countyMap, countyMapFrame } from "@/lib/ui/map";

describe("county map frame", () => {
  it.each(["53033", "06073", "48201", "36007"])("%s: same box and same amber count as the drawn map", (fips) => {
    const frame = countyMapFrame(fips);
    for (const alerts of [[], [fips], ["53033", "53053", "53061", "06073", "06059", "48201", "48157", "36007", "36017"]]) {
      const map = countyMap(alerts, fips);
      expect(frame?.viewBox).toBe(map?.viewBox);
      expect(alerts.reduce((n, f) => n + (frame?.citedByCounty[f] ?? 0), 0)).toBe(map?.counts.lamp);
    }
  });
  it("has no map for an unknown county", () => expect(countyMapFrame("00000")).toBeNull());
});
