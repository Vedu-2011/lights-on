import { describe, expect, it } from "vitest";
import { areaLines } from "@/components/ui/CountyForecast";
import type { CountyForecastResponse } from "@/lib/forecast/schema";

function area(grid: string, low: number, windChill: number | null, homes: string[]) {
  return {
    homes,
    forecast: {
      grid, periodName: "Tonight", startTime: "2026-12-17T18:00:00-06:00", endTime: "2026-12-18T06:00:00-06:00",
      low, windChill, shortForecast: "Snow", detailedForecast: "Snow.", coldestHour: null,
      issued: "2026-12-17T14:15:00-06:00", timeZone: "America/Chicago",
    },
  };
}

function res(areas: ReturnType<typeof area>[]): CountyForecastResponse {
  return {
    kind: "county", fips: "99001", status: "ok", areas,
    summary: { lowMin: 1, lowMax: 2, windChillMin: null, issued: "2026-12-17T14:15:00-06:00", timeZone: "America/Chicago" },
    homesTotal: 5, homesCovered: 5, fetchedAt: "2026-12-17T20:00:00Z",
  };
}

const names = { AAA001: "Maple Rest", AAA002: "Birch Hall", AAA003: "Cedar House", AAA004: "Elm Court", AAA005: "Pine View" };

describe("areaLines", () => {
  it("returns nothing when the whole county is one forecast area", () => {
    expect(areaLines(res([area("ABC/1,1", 10, null, ["AAA001"])]), names)).toEqual([]);
  });

  it("lists areas coldest first with home names and a wind chill when NWS gives one", () => {
    const lines = areaLines(res([area("ABC/1,1", 14, null, ["AAA001"]), area("ABC/2,2", 9, -4, ["AAA002"])]), names);
    expect(lines.map((l) => l.weather)).toEqual(["Low 9°F, wind chill \u22124°F", "Low 14°F"]);
    expect(lines[0].homes).toBe("Birch Hall");
  });

  it("shows three names then 'and N more', and falls back to the CMS number", () => {
    const lines = areaLines(
      res([area("ABC/1,1", 5, null, ["AAA001", "AAA002", "ZZZ999", "AAA004", "AAA005"]), area("ABC/2,2", 6, null, ["AAA003"])]),
      names,
    );
    expect(lines[0].homes).toBe("Maple Rest, Birch Hall, CMS number ZZZ999 and 2 more");
  });

  it("merges areas with the same low and wind chill into one line (King had two 'Low 47°F' lines)", () => {
    const lines = areaLines(
      res([area("SEW/1,1", 47, null, ["AAA001"]), area("SEW/2,2", 47, null, ["AAA002"]), area("SEW/3,3", 30, 22, ["AAA003"])]),
      names,
    );
    expect(lines.map((l) => l.weather)).toEqual(["Low 30°F, wind chill 22°F", "Low 47°F"]);
    expect(lines[1].homes).toBe("Maple Rest, Birch Hall");
    expect(new Set(lines.map((l) => l.key)).size).toBe(2);
  });

  it("returns nothing when every area has the same numbers", () => {
    expect(areaLines(res([area("SEW/1,1", 47, null, ["AAA001"]), area("SEW/2,2", 47, null, ["AAA002"])]), names)).toEqual([]);
  });
});
