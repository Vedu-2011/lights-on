import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildReplay, countHomesByReplayCounty, formatLocal, type StormFile } from "../../components/storm/replay";

const read = <T>(p: string): T => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), "utf8"));
const perCounty = countHomesByReplayCounty(read("public-data/homes.json"));
const uri = buildReplay("uri-2021", read<StormFile>("public-data/storms/uri-2021.json"), perCounty, false);
const elliott = buildReplay("elliott-2022", read<StormFile>("public-data/storms/elliott-2022.json"), perCounty, false);

describe("storm replay on the real storm files", () => {
  it("uses hs4's crosswalk counts as the whole-storm totals", () => {
    // citedHomes = E0041/E0015 only (planner decision 1); anyHomes = any power or emergency-supply citation.
    expect(uri.total).toEqual({ counties: 2768, homes: 12046, citedHomes: 1262, anyHomes: 5593 });
    expect(elliott.total).toMatchObject({ homes: 12239, citedHomes: 1188, anyHomes: 5407 });
    expect(uri.texasTotal).toEqual({ counties: 254, homes: 1177, citedHomes: 48, anyHomes: 435 });
  });

  it("never counts more cited homes than homes with any power or emergency-supply citation", () => {
    for (const f of [...uri.frames, ...elliott.frames]) {
      expect(f.citedHomes).toBeLessThanOrEqual(f.anyHomes);
      expect(f.anyHomes).toBeLessThanOrEqual(f.homes);
    }
  });

  it("counts Texas warnings of every kind at the Uri peak (Feb 16 00:00 UTC), not only Winter Storm Warnings", () => {
    const peak = uri.frames.find((f) => f.asOf === "2021-02-16T00:00:00.000Z")!;
    // The raw IEM file shows Dallas County's Winter Storm Warning ended Feb 15 15:00 UTC; a Wind Chill Warning covered it.
    expect(peak.texasWarnTypes.find((t) => t.event === "Winter Storm Warning")).toBeUndefined();
    expect(peak.texasWarnTypes.find((t) => t.event === "Wind Chill Warning")?.counties).toBe(116);
    expect(peak.texasWarn.counties).toBeGreaterThanOrEqual(116);
    expect(peak.texasWarn.homes).toBeGreaterThan(0);
    expect(peak.warnFips).toContain("48113");
  });

  it("shows Central Time for Uri and Eastern Time for Elliott", () => {
    expect(uri.frames[12]!.label).toBe("Mon, Feb 15, 6:00 PM CST");
    expect(elliott.frames[0]!.label).toMatch(/ EST$/);
    expect(formatLocal("2022-12-24T05:00:00.000Z", "America/New_York")).toBe("Sat, Dec 24, 12:00 AM EST");
  });
});
