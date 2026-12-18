import { describe, expect, it } from "vitest";
import { addAlertArea, geometryPolygons, tidyAreas, type AlertAreas, type CountyArea } from "../../lib/alerts/areas";
import { parseNwsAlerts } from "../../lib/alerts";
import { inPolygon, inRing } from "../../lib/geo/point-in-polygon";
import { HOME_ZONES, homeZone, insideFor } from "../../lib/geo/inside";

// Made-up homes. Jefferson County, CO (08059) touches zones COZ034, COZ036 and COZ039 (NWS correlation file).
const mountainHome = { ccn: "999101", latitude: 39.6, longitude: -105.4 };
const plainsHome = { ccn: "999102", latitude: 39.8, longitude: -105.1 };
const noPoint = { ccn: "999103", latitude: null, longitude: null };
const zoneOf = (ccn: string) => ({ "999101": "COZ034", "999102": "COZ039" })[ccn];

const square = [[[-106, 39], [-105, 39], [-105, 40], [-106, 40], [-106, 39]]] as [number, number][][];
const withHole = [square[0]!, [[-105.6, 39.4], [-105.3, 39.4], [-105.3, 39.7], [-105.6, 39.7], [-105.6, 39.4]]] as [
  number,
  number,
][][];

describe("point in polygon", () => {
  it("finds points inside and outside a ring", () => {
    expect(inRing(-105.5, 39.5, square[0]!)).toBe(true);
    expect(inRing(-104.5, 39.5, square[0]!)).toBe(false);
  });
  it("treats holes as outside", () => {
    expect(inPolygon(-105.4, 39.6, withHole)).toBe(false);
    expect(inPolygon(-105.9, 39.1, withHole)).toBe(true);
  });
});

describe("alert areas", () => {
  it("keeps only the zones of each listed county, and whole counties for county codes", () => {
    const areas: AlertAreas = {};
    addAlertArea(areas, ["08059", "08013"], ["COZ034", "COC013"], null);
    expect(tidyAreas(areas)).toEqual({
      "08013": { whole: true, zones: [], polygons: [] },
      "08059": { whole: false, zones: ["COZ034"], polygons: [] },
    });
  });

  it("counts a listed county no code narrows down as whole", () => {
    const areas: AlertAreas = {};
    addAlertArea(areas, ["08059", "08031"], ["COZ034"], null);
    expect(areas["08031"]).toEqual({ whole: true, zones: [], polygons: [] });
  });

  it("uses the alert's own shape before its zones", () => {
    const areas: AlertAreas = {};
    addAlertArea(areas, ["08059"], ["COZ034"], { type: "Polygon", coordinates: square });
    expect(areas["08059"]).toEqual({ whole: false, zones: [], polygons: [square] });
  });

  it("ignores broken or non-polygon geometry", () => {
    expect(geometryPolygons({ type: "Point", coordinates: [1, 2] })).toEqual([]);
    expect(geometryPolygons({ type: "Polygon", coordinates: [[[1, 2]]] })).toEqual([]);
    expect(geometryPolygons({ type: "MultiPolygon", coordinates: [square, square] })).toHaveLength(2);
  });

  it("a whole-county alert wins over a zone alert for the same county", () => {
    const areas: AlertAreas = {};
    addAlertArea(areas, ["08059"], ["COZ034"], null);
    addAlertArea(areas, ["08059"], ["COC059"], null);
    expect(tidyAreas(areas)["08059"]).toEqual({ whole: true, zones: [], polygons: [] });
  });

  it("comes back from the NWS parser next to the county list", () => {
    const parsed = parseNwsAlerts(
      {
        type: "FeatureCollection",
        updated: "2026-12-06T09:00:00Z",
        features: [
          {
            geometry: null,
            properties: {
              event: "Winter Storm Warning",
              expires: "2026-12-06T18:00:00Z",
              geocode: { SAME: ["008059"], UGC: ["COZ034"] },
            },
          },
          {
            properties: {
              event: "Coastal Flood Advisory",
              expires: "2026-12-06T18:00:00Z",
              geocode: { SAME: ["008013"], UGC: ["COC013"] },
            },
          },
        ],
      },
      new Date("2026-12-06T09:00:00Z"),
    );
    expect(parsed.counties.map((c) => c.fips)).toEqual(["08059"]);
    expect(parsed.areas).toEqual({ "08059": { whole: false, zones: ["COZ034"], polygons: [] } });
  });
});

describe("insideFor", () => {
  const zoneArea: CountyArea = { whole: false, zones: ["COZ034"], polygons: [] };

  it("no area data → the county rule stands", () => {
    expect(insideFor(plainsHome, undefined, zoneOf)).toEqual({ inside: "yes", by: "county-rule" });
  });
  it("whole county → yes", () => {
    expect(insideFor(plainsHome, { whole: true, zones: [], polygons: [] }, zoneOf)).toEqual({ inside: "yes", by: "whole-county" });
  });
  it("home in a named zone → yes; home in another zone of the same county → county-only", () => {
    expect(insideFor(mountainHome, zoneArea, zoneOf)).toEqual({ inside: "yes", by: "forecast-zone" });
    expect(insideFor(plainsHome, zoneArea, zoneOf)).toEqual({ inside: "county-only", by: "forecast-zone" });
  });
  it("home that could not be placed in a zone keeps the county rule", () => {
    expect(insideFor({ ...plainsHome, ccn: "999199" }, zoneArea, zoneOf)).toEqual({ inside: "yes", by: "county-rule" });
    expect(insideFor(noPoint, { whole: false, zones: [], polygons: [square] }, zoneOf)).toEqual({ inside: "yes", by: "county-rule" });
  });
  it("alert shape: inside the shape → yes, outside → county-only", () => {
    const area: CountyArea = { whole: false, zones: [], polygons: [withHole] };
    expect(insideFor({ ...plainsHome, latitude: 39.1, longitude: -105.9 }, area, zoneOf)).toEqual({ inside: "yes", by: "alert-shape" });
    expect(insideFor(mountainHome, area, zoneOf)).toEqual({ inside: "county-only", by: "alert-shape" });
  });
});

describe("home zone table", () => {
  it("records its NWS source and date", () => {
    expect(HOME_ZONES.source).toMatch(/weather\.gov\/gis\/PublicZones/);
    expect(HOME_ZONES.effective).toBe("2026-04-16");
  });
  it("leaves made-up sample homes (made-up county 99001) on the county rule", () => {
    expect(homeZone("999001")).toBeUndefined();
  });
});
