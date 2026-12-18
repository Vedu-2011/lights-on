import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { censusOldCounties, replayCounty } from "../../lib/geo/replay-county";

type Home = { ccn: string; countyFips: string; latitude: number | null; longitude: number | null; citationCount: number };
type Storm = { counties: { fips: string; events: string[] }[] };

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));
const homes = read<Home[]>("public-data/homes.json");
const placed = homes.map((home) => replayCounty(home));

function tally(storm: Storm, filter: (fips: string, events: string[]) => boolean) {
  const footprint = new Set(storm.counties.filter(({ fips, events }) => filter(fips, events)).map(({ fips }) => fips));
  const count = (pick: (index: number) => string | null) => {
    const inside = homes.filter((_, index) => footprint.has(pick(index) ?? ""));
    return { homes: inside.length, cited: inside.filter((home) => home.citationCount > 0).length };
  };
  return { counties: footprint.size, direct: count((i) => homes[i]!.countyFips), crosswalk: count((i) => placed[i]!.fips) };
}

describe("replay county crosswalk on the published CMS homes", () => {
  it("places every Connecticut and Alaska home on a county the replay map has", () => {
    const atlas = new Set<string>(read<{ objects: { counties: { geometries: { id: string }[] } } }>("public-data/counties-10m.json").objects.counties.geometries.map(({ id }) => id));
    const methods: Record<string, number> = {};
    for (const match of placed) methods[match.method] = (methods[match.method] ?? 0) + 1;
    console.log("crosswalk methods", JSON.stringify(methods));
    for (const [index, match] of placed.entries()) {
      if (match.fips !== null) expect(atlas.has(match.fips), `${homes[index]!.ccn} -> ${match.fips}`).toBe(true);
    }
    expect(methods["point"]! + (methods["nearest"] ?? 0)).toBe(190);
    expect(methods["alaska-split"]).toBe(2);
    expect(placed.filter((match) => match.fips === null)).toHaveLength(0);
  });

  it("shows CMS planning-region codes that disagree with the Census town table for 15 of 190 homes", () => {
    const ct = homes.map((home, index) => ({ home, match: placed[index]! })).filter(({ home }) => home.countyFips.startsWith("09"));
    const disagree = ct.filter(({ home, match }) => !censusOldCounties(home.countyFips).includes(match.fips ?? ""));
    expect(ct).toHaveLength(190);
    expect(disagree).toHaveLength(15);
  });

  it("changes only Connecticut and Alaska homes", () => {
    for (const [index, match] of placed.entries()) {
      const { countyFips } = homes[index]!;
      if (!countyFips.startsWith("09") && countyFips !== "02063" && countyFips !== "02066") expect(match.fips).toBe(countyFips);
    }
  });

  it("prints direct vs crosswalk counts for both storms", () => {
    const uri = read<Storm>("public-data/storms/uri-2021.json");
    const elliott = read<Storm>("public-data/storms/elliott-2022.json");
    const jan2024 = read<Storm>("public-data/storms/jan-2024-cold.json");
    const rows = {
      uriAll: tally(uri, () => true),
      uriTexasWarning: tally(uri, (fips, events) => fips.startsWith("48") && events.includes("Winter Storm Warning")),
      elliottAll: tally(elliott, () => true),
      jan2024All: tally(jan2024, () => true),
    };
    console.log("crosswalk counts", JSON.stringify(rows));
    expect(rows.uriAll.direct).toEqual({ homes: 11854, cited: 5500 });
    expect(rows.uriAll.crosswalk).toEqual({ homes: 12046, cited: 5593 });
    expect(rows.elliottAll.direct).toEqual({ homes: 12226, cited: 5400 });
    expect(rows.elliottAll.crosswalk).toEqual({ homes: 12239, cited: 5407 });
    expect(rows.jan2024All.counties).toBe(2816);
    expect(rows.jan2024All.crosswalk).toEqual({ homes: 12357, cited: 5600 });
    expect(rows.uriTexasWarning.crosswalk).toEqual(rows.uriTexasWarning.direct);
  });
});
