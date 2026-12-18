import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bigOutageCounts, outageStyle } from "@/components/storm/ReplayPlayer";
import { coverageWords } from "@/components/storm/view";
import { buildExposure } from "@/lib/alerts/exposure";
import { loadOutage } from "@/lib/alerts/outage";
import { bigOutageFinding } from "@/lib/alerts/outage-finding";
import { pastStormLine } from "@/lib/alerts/past-storms";
import { countHomesByReplayCounty, type StormFile } from "@/components/storm/replay";

const read = <T>(p: string): T => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), "utf8"));
const homes = read<Parameters<typeof countHomesByReplayCounty>[0]>("public-data/homes.json");
const uriFile = read<StormFile>("public-data/storms/uri-2021.json");

describe("outage layer styles", () => {
  const cells = [
    { fips: "48201", s: "0123" },
    { fips: "48113", s: "3344" },
  ];
  it("shades by digit and rings cited homes only where 10%+ were out", () => {
    const css = outageStyle(cells, 2);
    expect(css).toContain('[data-c="48201"]{fill:var(--outage-2)}');
    expect(css).toContain('[data-c="48113"]{fill:var(--outage-4)}');
    expect(css).toContain('[data-d="48113"]{stroke:var(--lamp)');
    expect(css).not.toContain('[data-d="48201"]');
    expect(outageStyle(cells, 0)).toContain('[data-c="48113"]{fill:var(--outage-3)}');
  });
  it("counts counties with 10%+ out and the cited homes in them", () => {
    expect(bigOutageCounts(cells, { "48201": 4, "48113": 2 }, 3)).toEqual({ counties: 2, citedHomes: 6 });
    expect(bigOutageCounts(cells, { "48201": 4, "48113": 2 }, 1)).toEqual({ counties: 1, citedHomes: 2 });
  });
});

describe("coverage words", () => {
  it("says what EAGLE-I could not see, in plain words", () => {
    const text = coverageWords("2021", "TX");
    expect(text).toMatch(/Texas/);
    expect(text).toMatch(/not counted/);
  });
});

describe("exposure and the one finding", () => {
  it("gives Harris County the highest alert level and hours under a warning in Uri", () => {
    const exposure = buildExposure({ steps: uriFile.steps ?? [] }).get("48201");
    expect(exposure?.level).toBe("warning");
    expect(exposure!.warningHours).toBeGreaterThan(0);
    expect(exposure!.warningHours % 6).toBe(0);
  });
  it("counts Uri's Texas warning counties with a cited home that peaked at 10%+", () => {
    const finding = bigOutageFinding(uriFile, loadOutage("uri-2021")!, countHomesByReplayCounty(homes), "48");
    expect(finding).toEqual({ counties: 26, over10: 23, overModeledTotal: 5, noRows: 0, noTotal: 0 });
  });
  it("writes the per-home line in the words the job asked for", () => {
    const line = pastStormLine("uri-2021", "Uri", { steps: uriFile.steps ?? [] }, { countyFips: "48201", latitude: 29.76, longitude: -95.37 });
    expect(line?.level).toBe("warning");
    expect(line?.outageText).toMatch(/^county peak: .+ of customers out \(EAGLE-I\)$/);
  });
  it("says 'over 100%' once, and does not round 9.6% up to 10%", async () => {
    const { shareWords } = await import("@/lib/alerts/outage");
    expect(shareWords(1.4)).toBe("over 100%");
    expect(shareWords(0.096)).toBe("9%");
    expect(shareWords(0.1)).toBe("10%");
  });
  it("returns no line for a home that cannot be placed in a replay county", () => {
    expect(pastStormLine("uri-2021", "Uri", { steps: [] }, { countyFips: "09110" })).toBeNull();
  });
  it("says so when a county never had an alert", () => {
    const line = pastStormLine("uri-2021", "Uri", { steps: [] }, { countyFips: "48201" });
    expect(line?.level).toBeNull();
  });
});
