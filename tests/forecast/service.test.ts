import { beforeEach, describe, expect, it } from "vitest";
import {
  MAX_AREAS_PER_COUNTY,
  clearForecastCaches,
  forecastForCounty,
  forecastForHome,
  planAreas,
} from "../../lib/forecast/service";
import { CountyForecastResponseSchema, HomeForecastResponseSchema } from "../../lib/forecast/schema";
import { TtlCache } from "../../lib/forecast/cache";
import { fakeNws, madeUpHome } from "./helpers";

const now = () => new Date("2026-12-17T21:00:00Z");

beforeEach(() => clearForecastCaches());

describe("one home", () => {
  it("uses the home's own location and sends a User-Agent", async () => {
    const nws = fakeNws();
    const res = await forecastForHome(madeUpHome(1, 44.97, -93.26), [], { fetcher: nws.fetcher, now });
    expect(HomeForecastResponseSchema.parse(res)).toMatchObject({
      kind: "home",
      ccn: "990001",
      status: "ok",
      precision: "home",
      forecast: { low: 14, grid: "MPX/108,72" },
      fetchedAt: "2026-12-17T21:00:00.000Z",
    });
    expect(nws.calls).toHaveLength(3); // points + forecast + hourly
  });

  it("uses the same spot as the county page's area, so /home and /county agree", async () => {
    const county = [madeUpHome(1, 44.97, -93.26), madeUpHome(2, 44.98, -93.25)];
    const nws = fakeNws();
    const c = await forecastForCounty("99001", county, { fetcher: nws.fetcher, now });
    const h = await forecastForHome(county[1], county, { fetcher: nws.fetcher, now });
    expect(h.precision).toBe("area");
    const area = c.areas.find((a) => a.homes.includes(county[1].ccn));
    expect(h.forecast?.grid).toBe(area?.forecast.grid);
    expect(h.forecast?.low).toBe(area?.forecast.low);
  });

  it("falls back to the middle of the county when the home has no coordinates", async () => {
    const nws = fakeNws();
    const county = [madeUpHome(1, 44.0, -103.0), madeUpHome(2, 44.2, -103.4), madeUpHome(3, null, null)];
    const res = await forecastForHome(county[2], county, { fetcher: nws.fetcher, now });
    expect(res.precision).toBe("county");
    expect(res.forecast?.windChill).toBe(19);
    expect(nws.calls[0]).toContain("/points/44.1,-103.2");
  });

  it("is unavailable (not an error) when nothing has coordinates", async () => {
    const nws = fakeNws();
    const res = await forecastForHome(madeUpHome(1, null, null), [], { fetcher: nws.fetcher, now });
    expect(res).toMatchObject({ status: "unavailable", forecast: null, precision: null });
    expect(nws.calls).toHaveLength(0);
  });

  it("fails soft when NWS errors", async () => {
    const nws = fakeNws({ failForecast: true });
    const res = await forecastForHome(madeUpHome(1, 44.97, -93.26), [], { fetcher: nws.fetcher, now });
    expect(res.status).toBe("unavailable");
  });

  it("fails soft on a point NWS has no data for (404)", async () => {
    const nws = fakeNws();
    const res = await forecastForHome(madeUpHome(1, 30, -140), [], { fetcher: nws.fetcher, now });
    expect(res.status).toBe("unavailable");
  });

  it("still answers when only the hourly call fails", async () => {
    const nws = fakeNws({ failHourly: true });
    const res = await forecastForHome(madeUpHome(1, 44.97, -93.26), [], { fetcher: nws.fetcher, now });
    expect(res.status).toBe("ok");
    expect(res.forecast?.coldestHour).toBeNull();
  });

  it("caches per grid point: a second home on the same grid makes no new forecast call", async () => {
    const nws = fakeNws();
    await forecastForHome(madeUpHome(1, 44.97, -93.26), [], { fetcher: nws.fetcher, now });
    await forecastForHome(madeUpHome(2, 44.98, -93.27), [], { fetcher: nws.fetcher, now });
    expect(nws.count("/points/")).toBe(2);
    expect(nws.count("/forecast")).toBe(2); // forecast + hourly, once
  });

  it("does not cache failures", async () => {
    const bad = fakeNws({ failForecast: true });
    await forecastForHome(madeUpHome(1, 44.97, -93.26), [], { fetcher: bad.fetcher, now });
    const good = fakeNws();
    const res = await forecastForHome(madeUpHome(1, 44.97, -93.26), [], { fetcher: good.fetcher, now });
    expect(res.status).toBe("ok");
  });
});

describe("county batching", () => {
  it("60 homes close together = 1 points call + 1 forecast + 1 hourly", async () => {
    const nws = fakeNws();
    const homes = Array.from({ length: 60 }, (_, i) => madeUpHome(i, 44.91 + (i % 6) * 0.01, -93.21 - (i % 7) * 0.01));
    const res = CountyForecastResponseSchema.parse(await forecastForCounty("99001", homes, { fetcher: nws.fetcher, now }));
    expect(nws.calls).toHaveLength(3);
    expect(res).toMatchObject({ status: "ok", homesTotal: 60, homesCovered: 60 });
    expect(res.summary).toMatchObject({ lowMin: 14, lowMax: 14, windChillMin: null });
  });

  it("never asks for more than the cap, even for a spread-out county", async () => {
    const homes = Array.from({ length: 300 }, (_, i) => madeUpHome(i, 44 + (i % 20) * 0.11, -95 + Math.floor(i / 20) * 0.13));
    expect(planAreas(homes).length).toBeLessThanOrEqual(MAX_AREAS_PER_COUNTY);
    expect(planAreas(homes).flatMap((a) => a.homes)).toHaveLength(300);
    const nws = fakeNws();
    await forecastForCounty("99001", homes, { fetcher: nws.fetcher, now });
    expect(nws.count("/points/")).toBeLessThanOrEqual(MAX_AREAS_PER_COUNTY);
  });

  it("merges areas that land on the same grid and reports the range", async () => {
    const nws = fakeNws();
    const homes = [
      madeUpHome(1, 44.97, -93.26),
      madeUpHome(2, 45.5, -94.5), // different cell, same fake MPX grid
      madeUpHome(3, 44.08, -103.23), // UNR
    ];
    const res = await forecastForCounty("99001", homes, { fetcher: nws.fetcher, now });
    expect(res.areas.map((a) => a.forecast.grid)).toEqual(["MPX/108,72", "UNR/97,58"]);
    expect(res.areas[0].homes).toEqual(["990001", "990002"]);
    expect(res.summary).toMatchObject({ lowMin: 14, lowMax: 25, windChillMin: 19 });
    expect(nws.count("/forecast")).toBe(4); // 2 grids × (forecast + hourly)
  });

  it("is partial when one area fails, unavailable when all do", async () => {
    const nws = fakeNws();
    const res = await forecastForCounty("99001", [madeUpHome(1, 44.97, -93.26), madeUpHome(2, 30, -90)], { fetcher: nws.fetcher, now });
    expect(res).toMatchObject({ status: "partial", homesTotal: 2, homesCovered: 1 });

    clearForecastCaches();
    const down = fakeNws({ failForecast: true });
    const none = await forecastForCounty("99001", [madeUpHome(1, 44.97, -93.26)], { fetcher: down.fetcher, now });
    expect(none).toMatchObject({ status: "unavailable", areas: [], summary: null, homesCovered: 0 });
  });
});

describe("TtlCache", () => {
  it("expires after its time and shares in-flight calls", async () => {
    let t = 0;
    let loads = 0;
    const cache = new TtlCache<number>(1000, 10, () => t);
    const load = async () => ++loads;
    await Promise.all([cache.get("a", load), cache.get("a", load)]);
    expect(loads).toBe(1);
    t = 1001;
    await cache.get("a", load);
    expect(loads).toBe(2);
  });

  it("keeps at most maxEntries", async () => {
    const cache = new TtlCache<number>(1000, 2);
    let loads = 0;
    const load = async () => ++loads;
    await cache.get("a", load);
    await cache.get("b", load);
    await cache.get("c", load);
    await cache.get("a", load);
    expect(loads).toBe(4);
  });
});
