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
