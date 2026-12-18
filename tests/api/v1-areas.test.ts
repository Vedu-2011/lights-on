import { afterEach, describe, expect, it, vi } from "vitest";
import { makeDataDir } from "../data/helpers";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
import { areasFor, snapshotAreas } from "@/app/api/v1/_lib/alerts";

const zoneArea = { "08059": { whole: false, zones: ["COZ034"], polygons: [] } };
const loaded = (source: "live" | "snapshot" | "sample" | "none") => ({ source, asOf: null, counties: [] });

afterEach(() => {
  delete process.env.LIGHTS_ON_DATA_DIR;
});

describe("areasFor", () => {
  it("live alerts use the live areas", () => {
    expect(areasFor(loaded("live"), zoneArea)).toEqual(zoneArea);
  });
  it("sample and none never use real areas", () => {
    expect(areasFor(loaded("sample"), zoneArea)).toEqual({});
    expect(areasFor(loaded("none"), zoneArea)).toEqual({});
  });
  it("snapshot reads areas saved in the snapshot, and ignores broken ones", () => {
    makeDataDir({ "alerts-snapshot.json": { asOf: "2026-12-06T00:00:00Z", source: "snapshot", counties: [], areas: zoneArea } });
    expect(areasFor(loaded("snapshot"), {})).toEqual(zoneArea);
    makeDataDir({ "alerts-snapshot.json": { asOf: "2026-12-06T00:00:00Z", source: "snapshot", counties: [], areas: { bad: 1 } } });
    expect(snapshotAreas()).toEqual({});
    makeDataDir({ "alerts-snapshot.json": { asOf: "2026-12-06T00:00:00Z", source: "snapshot", counties: [] } });
    expect(snapshotAreas()).toEqual({});
  });
});
