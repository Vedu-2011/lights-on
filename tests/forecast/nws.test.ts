import { describe, expect, it } from "vitest";
import forecast from "./fixtures/forecast.json";
import forecastUnr from "./fixtures/forecast-unr.json";
import hourly from "./fixtures/hourly.json";
import points from "./fixtures/points.json";
import {
  coldestHourIn,
  parsePoint,
  pickTonight,
  pointPath,
  toTonight,
  windChillFromText,
} from "../../lib/forecast/nws";
import { NwsForecastSchema, TonightSchema } from "../../lib/forecast/schema";

/** 3 PM in Minneapolis on the day the fixtures were saved. */
const NOW = new Date("2026-12-17T21:00:00Z");

describe("NWS parsing (recorded replies)", () => {
  it("reads the grid point from /points", () => {
    expect(parsePoint(points)).toEqual({
      key: "MPX/108,72",
      forecastUrl: "https://api.weather.gov/gridpoints/MPX/108,72/forecast",
      hourlyUrl: "https://api.weather.gov/gridpoints/MPX/108,72/forecast/hourly",
      timeZone: "America/Chicago",
    });
  });

  it("refuses forecast links that leave api.weather.gov", () => {
    const bad = structuredClone(points);
    bad.properties.forecast = "https://example.com/forecast";
    expect(() => parsePoint(bad)).toThrow(/Unexpected forecast URL/);
  });

  it("rounds to the 4 decimals NWS accepts", () => {
    expect(pointPath(44.977812345, -93.26501)).toBe("/points/44.9778,-93.265");
  });

  it("picks the first night period as tonight", () => {
    const night = pickTonight(NwsForecastSchema.parse(forecast).properties.periods, NOW);
    expect(night?.name).toBe("Tonight");
    expect(night?.temperature).toBe(14);
  });

  it("finds wind chill only when the NWS text names one", () => {
    expect(windChillFromText("Partly cloudy, with a low around 25. Wind chill values as low as 19. West wind")).toBe(19);
    expect(windChillFromText("Snow. Low around 2. Wind chill values as low as -4.")).toBe(-4);
    expect(windChillFromText("Wind chill values between -10 and -20.")).toBe(-20);
    expect(windChillFromText("Partly cloudy. Low around 14, with temperatures rising to around 17 overnight.")).toBeNull();
  });

  it("builds tonight from forecast + hourly (Minneapolis, no wind chill)", () => {
    const grid = parsePoint(points);
    const t = toTonight(grid, NwsForecastSchema.parse(forecast), NwsForecastSchema.parse(hourly), NOW);
    expect(TonightSchema.parse(t)).toMatchObject({
      grid: "MPX/108,72",
      periodName: "Tonight",
      low: 14,
      windChill: null,
      issued: "2026-12-17T19:36:02+00:00",
      timeZone: "America/Chicago",
      coldestHour: { temp: 17, time: "2026-12-18T05:00:00-06:00" },
    });
  });

  it("builds tonight with a wind chill (Rapid City) and no hourly", () => {
    const grid = { key: "UNR/97,58", forecastUrl: "", hourlyUrl: "", timeZone: "America/Denver" };
    const t = toTonight(grid, NwsForecastSchema.parse(forecastUnr), null, NOW);
    expect(t.low).toBe(25);
    expect(t.windChill).toBe(19);
    expect(t.coldestHour).toBeNull();
  });

  it("skips a night that has already ended (stale cache or old NWS reply)", () => {
    const periods = NwsForecastSchema.parse(forecast).properties.periods;
    const night = pickTonight(periods, new Date("2026-12-18T12:30:00Z")); // 6:30 AM CST
    expect(night?.name).not.toBe("Tonight");
    expect(Date.parse(night!.startTime)).toBeGreaterThan(Date.parse("2026-12-18T12:00:00Z"));
  });

  it("rejects an odd grid id instead of breaking the whole county", () => {
    const bad = structuredClone(points);
    bad.properties.gridId = "mpx1";
    expect(() => parsePoint(bad)).toThrow(/Unexpected grid id/);
  });

  it("only counts hours inside tonight", () => {
    const h = NwsForecastSchema.parse(hourly);
    expect(coldestHourIn(h, "2030-01-01T00:00:00Z", "2030-01-02T00:00:00Z")).toBeNull();
  });

  it("throws when there is no night period", () => {
    const f = NwsForecastSchema.parse(forecast);
    const dayOnly = { properties: { ...f.properties, periods: f.properties.periods.filter((p) => p.isDaytime) } };
    expect(() => toTonight(parsePoint(points), dayOnly, null, NOW)).toThrow(/no night period/);
  });
});
