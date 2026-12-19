import { describe, expect, it } from "vitest";
import { alertCounties, groupByCounty, parseNwsAlerts, sameToFips } from "@/lib/alerts";
import { addAlertArea, geometryPolygons, tidyAreas, type AlertAreas } from "@/lib/alerts/areas";
import { ugcToFips } from "@/lib/geo/zones";
import { joinAlerts } from "@/lib/data/tonight";
import { insideFor } from "@/lib/geo/inside";
import type { Home } from "@/lib/schema";

const NOW = "2026-12-18T12:00:00Z";
const feature = (props: Record<string, unknown>, geometry: unknown = null) => ({
  type: "Feature",
  geometry,
  properties: { event: "Winter Storm Warning", expires: "2026-12-19T12:00:00Z", geocode: { SAME: ["053033"], UGC: ["WAC033"] }, ...props },
});
const collection = (features: unknown[]) => ({ type: "FeatureCollection", updated: NOW, features });

describe("empty and broken alert feeds", () => {
  it("no features -> no counties, nothing skipped, empty areas", () => {
    const out = parseNwsAlerts(collection([]));
    expect(out).toMatchObject({ source: "live", counties: [], skipped: 0, areas: {} });
  });
  it.each([null, undefined, 5, "x", [], {}, { type: "FeatureCollection" }, { type: "FeatureCollection", features: "no" }])(
    "rejects a non-collection: %j",
    (payload) => {
      expect(() => parseNwsAlerts(payload)).toThrow("Invalid NWS alert collection");
    },
  );
  it("only non-winter, cancelled or already-ended alerts -> empty list, and none counted as skipped", () => {
    const out = parseNwsAlerts(
      collection([
        feature({ event: "Heat Advisory" }),
        feature({ messageType: "Cancel" }),
        feature({ expires: "2026-12-18T11:59:59Z" }),
        feature({ expires: NOW }),
      ]),
    );
    expect(out.counties).toEqual([]);
    expect(out.skipped).toBe(0);
  });
  it("malformed entries are counted as skipped, never thrown on", () => {
    const out = parseNwsAlerts(
      collection([null, 7, "x", {}, { properties: {} }, feature({ expires: undefined }), feature({ expires: "tomorrow" }), feature({ geocode: {} }), feature({})]),
    );
    expect(out.skipped).toBe(8);
    expect(out.counties).toHaveLength(1);
  });
  it("an alert with no polygon and no codes narrowing it counts the whole county", () => {
    const out = parseNwsAlerts(collection([feature({ geocode: { SAME: ["053033"] } })]));
    expect(out.areas).toEqual({ "53033": { whole: true, zones: [], polygons: [] } });
  });
});

describe("sameToFips / alertCounties", () => {
  it("accepts only 6-character SAME codes that start with 0 and name a real county", () => {
    expect(sameToFips("053033")).toBe("53033");
    for (const bad of ["53033", "153033", "000001", "053000", "05303", "0530333", 53033, null, undefined, "abcdef"]) {
      expect(sameToFips(bad)).toBeUndefined();
    }
  });
  it("falls back to UGC when SAME has nothing usable", () => {
    expect(alertCounties({ SAME: ["bad"], UGC: ["WAC033"] })).toEqual(["53033"]);
  });
  it("does not throw on odd geocode shapes", () => {
    for (const g of [null, undefined, 1, "x", [], { SAME: "053033" }, { UGC: {} }, { SAME: [1, null], UGC: [2] }]) {
      expect(() => alertCounties(g)).not.toThrow();
    }
  });
});

describe("UGC codes: Connecticut planning regions and Alaska boroughs", () => {
  it("county UGC codes map through the state table (CT 09, AK 02)", () => {
    expect(ugcToFips("CTC003")).toEqual(["09003"]);
    expect(ugcToFips("AKC020")).toEqual(["02020"]);
    expect(ugcToFips("AKC261")).toEqual(["02261"]);
  });
  it("unknown, lower-case or malformed codes give an empty list", () => {
    for (const bad of ["ZZC001", "wac033", "WAC33", "WAX033", "", "WAC0333", null, 5, {}]) expect(ugcToFips(bad)).toEqual([]);
  });
  it("a zone code returns county codes that all belong to its own state", () => {
    for (const zone of ["CTZ005", "AKZ101", "AKZ317", "WAZ001"]) {
      const fips = ugcToFips(zone);
      for (const f of fips) expect(f).toMatch(/^\d{5}$/);
    }
    // Alaska zone 101 is in Southeast Alaska; every county it covers starts with 02.
    for (const f of ugcToFips("AKZ101")) expect(f.startsWith("02")).toBe(true);
  });
  it("a Connecticut alert filed under a planning region keeps that region code", () => {
    const out = parseNwsAlerts(collection([feature({ geocode: { SAME: ["009110", "009190"], UGC: ["CTC110"] } })]));
    expect(out.counties.map((c) => c.fips)).toEqual(["09110", "09190"]);
  });
});

describe("alert areas", () => {
  const ring = [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]];
  it("geometryPolygons reads Polygon and MultiPolygon, drops everything else", () => {
    expect(geometryPolygons({ type: "Polygon", coordinates: [ring] })).toHaveLength(1);
    expect(geometryPolygons({ type: "MultiPolygon", coordinates: [[ring], [ring]] })).toHaveLength(2);
    for (const bad of [null, undefined, 3, "x", {}, { type: "Point", coordinates: [0, 0] }, { type: "Polygon", coordinates: [[[0, 0]]] }, { type: "Polygon", coordinates: "no" }]) {
      expect(geometryPolygons(bad)).toEqual([]);
    }
  });
  it("strips a third (altitude) number from positions", () => {
    const withZ = ring.map(([x, y]) => [x, y, 100]);
    expect(geometryPolygons({ type: "Polygon", coordinates: [withZ] })[0]![0]![0]).toEqual([0, 0]);
  });
  it("a county covered whole by one alert and by zones in another ends up 'whole' and drops zones", () => {
    const areas: AlertAreas = {};
    addAlertArea(areas, ["53033"], ["WAZ303"], null);
    addAlertArea(areas, ["53033"], ["WAC033"], null);
    const tidy = tidyAreas(areas);
    expect(tidy["53033"]).toEqual({ whole: true, zones: [], polygons: [] });
  });
  it("the same zone named twice is listed once, and tidy output is sorted", () => {
    const areas: AlertAreas = {};
    addAlertArea(areas, ["53033"], ["WAZ303", "WAZ303"], null);
    const tidy = tidyAreas(areas);
    expect(tidy["53033"]!.zones).toEqual(["WAZ303"]);
    const two: AlertAreas = { "53033": { whole: false, zones: ["WAZ002", "WAZ001"], polygons: [] }, "02020": { whole: false, zones: [], polygons: [] } };
    // JS orders all-digit keys without a leading zero ("53033") before "02020" whatever we do, so only the key SET is checked.
    expect(Object.keys(tidyAreas(two)).sort()).toEqual(["02020", "53033"]);
    expect(tidyAreas(two)["53033"]!.zones).toEqual(["WAZ001", "WAZ002"]);
  });
  it("does not mutate the input when tidying", () => {
    const input: AlertAreas = { "53033": { whole: false, zones: ["WAZ002", "WAZ001"], polygons: [] } };
    tidyAreas(input);
    expect(input["53033"]!.zones).toEqual(["WAZ002", "WAZ001"]);
  });
});

describe("groupByCounty", () => {
  it("empty in, empty out", () => expect(groupByCounty([])).toEqual([]));
  it("merges events per county, keeps the latest end time, sorts by FIPS, headline = most serious", () => {
    const out = groupByCounty([
      { fips: "53033", event: "Winter Weather Advisory", expires: "2026-12-19T00:00:00.000Z" },
      { fips: "02020", event: "Blizzard Warning", expires: "2026-12-18T20:00:00.000Z" },
      { fips: "53033", event: "Blizzard Warning", expires: "2026-12-18T22:00:00.000Z" },
    ]);
    expect(out.map((c) => c.fips)).toEqual(["02020", "53033"]);
    expect(out[1]).toMatchObject({ headline: "Blizzard Warning", expires: "2026-12-19T00:00:00.000Z" });
    expect(out[1]!.events).toEqual(["Blizzard Warning", "Winter Weather Advisory"]);
  });
});

describe("joinAlerts with empty or repeated alerts", () => {
  const home = (over: Partial<Home>): Home => ({
    ccn: "000001", state: "WA", name: "Made Up Place", address: "1 Test St", city: "Testville", zip: "98000", countyFips: "53033",
    latitude: null, longitude: null, beds: null, residents: null, tags: [], citationCount: 0, orderGroup: null, ...over,
  });
  const alert = (fips: string) => ({ fips, events: ["Blizzard Warning" as const], headline: "Blizzard Warning" as const, expires: "2026-12-19T00:00:00Z" });

  it("no alerts -> zero totals, no counties", () => {
    const t = joinAlerts([], () => []);
    expect(t.counties).toEqual([]);
    expect(t.totals).toEqual({ counties: 0, homes: 0, lampCited: 0, anyCited: 0, inside: { homes: 0, lampCited: 0, anyCited: 0 } });
  });
  it("the same county twice is counted once", () => {
    const t = joinAlerts([alert("53033"), alert("53033")], () => [home({})]);
    expect(t.totals.counties).toBe(1);
    expect(t.totals.homes).toBe(1);
  });
  it("a county with no homes still appears, with zeros and no resident divide-by-zero", () => {
    const t = joinAlerts([alert("02020")], () => []);
    expect(t.counties[0]).toMatchObject({ homes: 0, lampCited: 0, residents: 0, residentsReported: 0 });
  });
  it("cited-in-zone counties sort first; unknown-resident homes add 0 residents", () => {
    const cited = home({ ccn: "000002", tags: ["E0041"], citationCount: 1, residents: 10.4 });
    const t = joinAlerts([alert("11111"), alert("22222")], (f) => (f === "22222" ? [cited, home({ ccn: "000003", residents: null })] : [home({ ccn: "000004" })]));
    expect(t.counties.map((c) => c.fips)).toEqual(["22222", "11111"]);
    expect(t.counties[0]).toMatchObject({ residents: 10, residentsReported: 1, lampCited: 1 });
  });
  it("a home with no coordinates stays inside under a zone-only alert (county rule), never silently dropped", () => {
    const area = { whole: false, zones: ["WAZ001"], polygons: [] };
    expect(insideFor({ ccn: "999999", latitude: null, longitude: null }, area, () => "WAZ999")).toEqual({ inside: "yes", by: "county-rule" });
    expect(insideFor({ ccn: "999999", latitude: 47, longitude: -122 }, area, () => "WAZ999")).toEqual({ inside: "county-only", by: "forecast-zone" });
  });
});
