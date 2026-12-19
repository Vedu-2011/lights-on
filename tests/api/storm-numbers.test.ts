// Fix #2: the API, the /storm page and the written numbers all come from stormNumbers(); this fails if they drift apart.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { stormBody } from "@/app/api/v1/_lib/build";
import { stormNumbers, texasWarned } from "@/lib/alerts/storm-numbers";
import { peakIndex } from "@/components/storm/peak";
import { buildReplay, countHomesByReplayCounty, type StormFile } from "@/components/storm/replay";

const read = <T>(p: string): T => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), "utf8"));
const perCounty = countHomesByReplayCounty(read("public-data/homes.json"));
const fmt = (n: number) => n.toLocaleString("en-US");

describe.each(["uri-2021", "elliott-2022"] as const)("%s numbers", (id) => {
  const file = read<StormFile>(`public-data/storms/${id}.json`);
  const page = buildReplay(id, file, perCounty, false);
  const api = stormBody(file as Parameters<typeof stormBody>[0]);

  it("the API totals equal the /storm page totals", () => {
    expect(api.totals).toMatchObject({
      counties: page.total.counties,
      homes: page.total.homes,
      cited: page.total.citedHomes,
      anyPowerHeat: page.total.anyHomes,
    });
  });

  it("the API and the page both take their totals from stormNumbers()", () => {
    const numbers = stormNumbers(file, perCounty);
    expect(page.total).toEqual(numbers.total);
    expect(page.texasTotal ?? null).toEqual(id === "uri-2021" ? numbers.texasWarning : null);
  });

  it("the written numbers in docs/FACTS.md match", () => {
    const facts = readFileSync(new URL("../../docs/FACTS.md", import.meta.url), "utf8");
    expect(facts).toContain(`${fmt(page.total.homes)} / ${fmt(page.total.citedHomes)} / ${fmt(page.total.anyHomes)}`);
  });
});

describe("Texas county count (252 vs 254)", () => {
  const file = read<StormFile>("public-data/storms/uri-2021.json");
  const page = buildReplay("uri-2021", file, perCounty, false);

  it("254 = Texas counties with a warning at some point; 252 = those with a Winter Storm Warning at the single peak snapshot", () => {
    expect(texasWarned(file.counties)).toHaveLength(254);
    expect(page.texasTotal?.counties).toBe(254);
    const peak = page.frames[peakIndex(page.frames, true)]!;
    const peakWinter = peak.texasWarnTypes.find((t) => t.event === "Winter Storm Warning")?.counties;
    expect(peakWinter).toBe(252);
    expect(peak.texasWarn.counties).toBeLessThanOrEqual(254);
  });
});

// Fix #2 (round 10): the same holds when homes.json is missing and both surfaces fall back to the made-up sample homes.
describe("sample-homes fallback", () => {
  it("the page loader and the API use the same homes, so their totals match", async () => {
    const { mkdtempSync, mkdirSync, copyFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const dir = mkdtempSync(join(tmpdir(), "lightson-sample-"));
    mkdirSync(join(dir, "sample"));
    copyFileSync(new URL("../../public-data/sample/homes.json", import.meta.url), join(dir, "sample", "homes.json"));
    const before = process.env.LIGHTS_ON_DATA_DIR;
    process.env.LIGHTS_ON_DATA_DIR = dir;
    try {
      const { loadReplay } = await import("@/components/storm/replay");
      const page = await loadReplay("uri-2021");
      const api = stormBody(read<StormFile>("public-data/storms/uri-2021.json") as Parameters<typeof stormBody>[0]);
      expect(page?.sample).toBe(true);
      expect(api.totals).toMatchObject({
        homes: page!.total.homes,
        cited: page!.total.citedHomes,
        anyPowerHeat: page!.total.anyHomes,
        counties: page!.total.counties,
      });
    } finally {
      if (before === undefined) delete process.env.LIGHTS_ON_DATA_DIR;
      else process.env.LIGHTS_ON_DATA_DIR = before;
    }
  });
});
