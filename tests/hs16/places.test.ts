import { describe, expect, it } from "vitest";
import { isKnownPlace, place, STATES } from "@/lib/data/places";
import { censusOldCounties, replayCounty } from "@/lib/geo/replay-county";

const CT_REGIONS = ["09110", "09120", "09130", "09140", "09150", "09160", "09170", "09180", "09190"];

describe("Connecticut planning regions", () => {
  it.each(CT_REGIONS)("%s is known, in CT, and named as a planning region", (fips) => {
    expect(isKnownPlace(fips)).toBe(true);
    const p = place(fips);
    expect(p).toMatchObject({ stateCode: "CT", stateName: "Connecticut" });
    expect(p.countyFull).toMatch(/Planning Region$/);
    expect(p.county).toBe(p.countyFull); // "Planning Region" is not County/Parish, so it is not trimmed
  });
  it("never says 'Planning Region County'", () => {
    for (const f of CT_REGIONS) expect(place(f).countyFull).not.toMatch(/County$/);
  });
  it("the nine regions have nine different names", () => {
    expect(new Set(CT_REGIONS.map((f) => place(f).countyFull)).size).toBe(9);
  });
  it("a replay home keeps its old county when its coordinates say so, and a bad point falls back to the Census table", () => {
    // Hartford city centre sits in old Hartford County (09003), whatever region code CMS wrote.
    const hartford = replayCounty({ countyFips: "09110", latitude: 41.7658, longitude: -72.6734 });
    expect(hartford).toEqual({ fips: "09003", method: "point" });
    // A point in the Atlantic and no single-county region: honestly unassigned, never a guess.
    const ocean = replayCounty({ countyFips: "09110", latitude: 30, longitude: -60 });
    expect(ocean.method === "unassigned" || ocean.method === "region").toBe(true);
    if (ocean.method === "unassigned") expect(ocean.fips).toBeNull();
  });
  it("missing or non-finite coordinates do not throw", () => {
    for (const home of [
      { countyFips: "09110" },
      { countyFips: "09110", latitude: null, longitude: null },
      { countyFips: "09110", latitude: Number.NaN, longitude: -72 },
      { countyFips: "09110", latitude: Infinity, longitude: -72 },
    ]) {
      expect(() => replayCounty(home)).not.toThrow();
      const r = replayCounty(home);
      if (r.fips !== null) expect(r.fips).toMatch(/^09\d{3}$/);
    }
  });
  it("every region lists at least one old county in the Census table", () => {
    for (const f of CT_REGIONS) expect(censusOldCounties(f).length).toBeGreaterThan(0);
    expect(censusOldCounties("53033")).toEqual([]);
  });
  it("non-CT counties pass straight through", () => {
    expect(replayCounty({ countyFips: "53033", latitude: 47.6, longitude: -122.3 })).toEqual({ fips: "53033", method: "same" });
  });
});

describe("Alaska boroughs and census areas", () => {
  it("Valdez-Cordova's two replacements both replay as the old 02261", () => {
    expect(replayCounty({ countyFips: "02063" })).toEqual({ fips: "02261", method: "alaska-split" });
    expect(replayCounty({ countyFips: "02066" })).toEqual({ fips: "02261", method: "alaska-split" });
  });
  it("names never get 'County' glued on", () => {
    for (const f of ["02020", "02063", "02066", "02110", "02105", "02185", "02261"]) {
      const p = place(f);
      expect(p.stateCode).toBe("AK");
      expect(p.countyFull).not.toMatch(/County/);
      expect(p.countyFull.length).toBeGreaterThan(0);
    }
  });
  it("Juneau reads 'City and Borough', not 'City and Borough County'", () => {
    expect(place("02110").countyFull).toBe("Juneau City and Borough");
  });
  it("Louisiana parishes drop the word 'Parish' in the short name only", () => {
    const p = place("22071");
    expect(p.countyFull).toMatch(/Parish$/);
    expect(p.county).not.toMatch(/Parish$/);
  });
  it("Virginia independent cities stay distinct from same-named counties", () => {
    expect(place("51760").countyFull).toBe("Richmond city");
    expect(place("51760").county).toBe("Richmond city");
    expect(place("51159").countyFull).toBe("Richmond County");
    expect(place("51159").county).toBe("Richmond");
  });
});

describe("unknown codes", () => {
  it("an unknown county in a real state gets a plain fallback name, not a crash", () => {
    expect(place("53999")).toMatchObject({ county: "County 53999", stateCode: "WA" });
  });
  it("an unknown state is labelled as sample data so it can never pass for real", () => {
    expect(place("99999")).toMatchObject({ stateCode: "ZZ", stateName: "Sample state", county: "Sample county 99999" });
  });
  it("odd input does not throw", () => {
    for (const f of ["", "1", "abcde", "0", "0000000000"]) expect(() => place(f)).not.toThrow();
    expect(isKnownPlace("")).toBe(false);
  });
  it("every state table entry has a 2-letter code and a name", () => {
    for (const [fips, [code, name]] of Object.entries(STATES)) {
      expect(fips).toMatch(/^\d{2}$/);
      expect(code).toMatch(/^[A-Z]{2}$/);
      expect(name.length).toBeGreaterThan(3);
    }
    expect(new Set(Object.values(STATES).map((s) => s[0])).size).toBe(Object.keys(STATES).length);
  });
});
