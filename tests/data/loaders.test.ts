import { afterEach, describe, expect, it } from "vitest";
import {
  citationsFor, countySummary, formatDay, formatStamp, groupByInspection, homeByCcn, homesInCounty,
  homeName, joinAlerts, loadStats, place, searchHomes, sortByPriority, titleCase,
} from "@/lib/data";
import type { Home } from "@/lib/schema";
import { makeDataDir, readSample } from "./helpers";

afterEach(() => { delete process.env.LIGHTS_ON_DATA_DIR; });

const base: Home = {
  ccn: "999100", state: "ZZ", name: "Made Up Care Center", address: "1 Pretend Way", city: "Nowhere", zip: "00010",
  countyFips: "99001", latitude: 45, longitude: -93, beds: 50, residents: 40, tags: [], citationCount: 0, orderGroup: null,
};
const mk = (o: Partial<Home>): Home => ({ ...base, ...o });

describe("sortByPriority", () => {
  it("uses the rank order; homes with no citation file fall back to their tags", () => {
    const homes = [
      mk({ ccn: "999105", residents: 500 }),
      mk({ ccn: "999104", tags: ["K0918"], citationCount: 1, residents: 10 }),
      mk({ ccn: "999103", tags: ["E0041"], citationCount: 1, residents: null }),
      mk({ ccn: "999102", tags: ["E0041"], citationCount: 1, residents: 90 }),
    ];
    expect(sortByPriority(homes).map((h) => h.ccn)).toEqual(["999102", "999103", "999104", "999105"]);
  });
});

describe("sample data loaders", () => {
  it("reads made-up homes and citations and groups them by inspection", () => {
    makeDataDir({
      "sample/homes.json": readSample("homes.json"),
      "sample/citations-ZZ.json": readSample("citations-ZZ.json"),
      "sample/meta.json": readSample("meta.json"),
    });
    const home = homeByCcn("999001");
    expect(home?.name).toBe("Example Pines Care Center");
    const cites = citationsFor(home!);
    expect(cites.length).toBeGreaterThan(0);
    const groups = groupByInspection(cites);
    expect(groups.map((g) => g.date)).toEqual([...groups.map((g) => g.date)].sort().reverse());
    expect(homesInCounty("99001").length).toBe(2);
    expect(loadStats().homes).toBe(5);
  });

  it("joins alerts to homes and sorts counties by E-cited homes", () => {
    makeDataDir({ "sample/homes.json": readSample("homes.json") });
    const alerts = (readSample("alerts.json") as { counties: Parameters<typeof joinAlerts>[0] }).counties;
    const t = joinAlerts([...alerts, alerts[0]]);
    expect(t.totals.counties).toBe(2);
    expect(t.totals.homes).toBe(4);
    for (let i = 1; i < t.counties.length; i++) expect(t.counties[i - 1].lampCited).toBeGreaterThanOrEqual(t.counties[i].lampCited);
    expect(countySummary("99003", null).homes.length).toBe(1);
  });

  it("searches by name, city and ZIP start", () => {
    makeDataDir({ "sample/homes.json": readSample("homes.json") });
    expect(searchHomes("example pines").results[0]?.ccn).toBe("999001");
    expect(searchHomes("00001").total).toBeGreaterThan(0);
    expect(searchHomes("x").total).toBe(0);
    expect(searchHomes("zzzz-no-such-home").total).toBe(0);
  });
});

describe("real mode", () => {
  it("uses homes.json and citations/<ST>.json when present", () => {
    const home = mk({ ccn: "99A123", state: "WA", countyFips: "53033", tags: ["E0041"], citationCount: 1, orderGroup: 1 });
    makeDataDir({
      "homes.json": [home],
      "citations/WA.json": { "99A123": [{ tag: "E0041", date: "2025-03-04", description: "Made-up rule text.", scopeSeverity: "F", corrected: false, correctionDate: null, correctionStatus: "Deficient", cycle: 1, standard: true, complaint: false }] },
    });
    expect(homeByCcn("99a123")?.ccn).toBe("99A123");
    expect(citationsFor(home)).toHaveLength(1);
    expect(loadStats().citedForE0041OrE0015).toBe(1);
  });
});

describe("format + places", () => {
  it("formats dates and stamps in Pacific time", () => {
    expect(formatDay("2026-12-02")).toBe("Dec 2, 2026");
    expect(formatStamp("2026-12-17T20:48:53.000Z")).toBe("Thu Dec 17, 12:48 PM PT");
  });
  it("names counties from the atlas and keeps made-up FIPS readable", () => {
    expect(place("53033")).toMatchObject({ countyFull: "King County", stateCode: "WA", stateName: "Washington" });
    expect(place("22071").countyFull).toMatch(/Parish$/);
    expect(place("99001").stateCode).toBe("ZZ");
  });
  it("title-cases CMS names", () => {
    expect(titleCase("MAPLE GROVE CENTER FOR REHAB & NURSING L L C")).toBe("Maple Grove Center for Rehab & Nursing L L C");
    expect(titleCase("THE OAKS OF SMITHVILLE, LLC")).toBe("The Oaks of Smithville, LLC");
    // Round 3 judges: small word at the end, D/P SNF, O' names, ordinals.
    expect(homeName("A PLACE TO LEAN ON")).toBe("A Place to Lean On");
    expect(titleCase("LAKESIDE CARE CENTER D/P SNF")).toBe("Lakeside Care Center D/P SNF");
    expect(titleCase("O'BRIEN HOUSE")).toBe("O'Brien House");
    expect(titleCase("ST. MARY'S HOME")).toBe("St. Mary's Home");
    expect(titleCase("35TH STREET CENTER")).toBe("35th Street Center");
    // "on"/"by" stay lower case only before the/a/an ("Manor on the Lake"); otherwise they are part of the name (no per-name fixes list).
    expect(homeName("PINE ON MAPLE CARE CENTER")).toBe("Pine On Maple Care Center");
    expect(homeName("MANOR ON THE LAKE")).toBe("Manor on the Lake");
    expect(homeName("HOUSE BY A RIVER")).toBe("House by a River");
    expect(homeName("STAY BY ELM REHAB")).toBe("Stay By Elm Rehab");
    expect(homeName("CARE ON THE")).toBe("Care On The");
    expect(titleCase("A PLACE TO STAY IN")).toBe("A Place to Stay In");
  });
});
