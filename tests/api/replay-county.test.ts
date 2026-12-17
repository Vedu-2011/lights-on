import { describe, expect, it } from "vitest";
import { censusOldCounties, replayCounty } from "../../lib/geo/replay-county";

describe("replayCounty", () => {
  it("keeps codes that did not change", () => {
    expect(replayCounty({ countyFips: "48201", latitude: 29.7, longitude: -95.4 })).toEqual({ fips: "48201", method: "same" });
  });

  it("maps both Alaska replacement counties to former Valdez-Cordova", () => {
    expect(replayCounty({ countyFips: "02063" }).fips).toBe("02261");
    expect(replayCounty({ countyFips: "02066" }).fips).toBe("02261");
    expect(replayCounty({ countyFips: "02261" })).toEqual({ fips: "02261", method: "same" });
  });

  it("places a Connecticut point in the old county that held it, whatever planning region CMS lists", () => {
    // Made-up points near the middle of three old counties.
    expect(replayCounty({ countyFips: "09110", latitude: 41.76, longitude: -72.68 })).toEqual({ fips: "09003", method: "point" });
    expect(replayCounty({ countyFips: "09130", latitude: 41.31, longitude: -73.4 })).toEqual({ fips: "09001", method: "point" });
    expect(replayCounty({ countyFips: "09180", latitude: 41.37, longitude: -72.1 })).toEqual({ fips: "09011", method: "point" });
  });

  it("falls back to the Census planning-region table when there are no coordinates", () => {
    expect(replayCounty({ countyFips: "09120", latitude: null, longitude: null })).toEqual({ fips: "09001", method: "region" });
    expect(replayCounty({ countyFips: "09170" })).toEqual({ fips: "09009", method: "region" });
  });

  it("leaves a home unassigned when a region spans several old counties and the point is unusable", () => {
    expect(replayCounty({ countyFips: "09110", latitude: 0, longitude: 0 })).toEqual({ fips: null, method: "unassigned" });
    expect(replayCounty({ countyFips: "09110", latitude: Number.NaN, longitude: -72.6 }).fips).toBeNull();
  });

  it("lists which old counties each planning region overlaps", () => {
    expect(censusOldCounties("09110").sort()).toEqual(["09003", "09013"]);
    expect(censusOldCounties("09150").sort()).toEqual(["09011", "09013", "09015"]);
    expect(censusOldCounties("48201")).toEqual([]);
  });
});
