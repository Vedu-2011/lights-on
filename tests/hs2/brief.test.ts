import { beforeEach, describe, expect, it } from "vitest";
import { briefCounty, tonightFor, withTimeout } from "@/components/storm/brief";
import { clearForecastCaches, type ForecastDeps } from "@/lib/forecast";
import { loadHomeIndex } from "@/lib/forecast/homes";

const anyCounty = () => [...loadHomeIndex().byCounty.keys()][0];

describe("county storm brief helpers", () => {
  beforeEach(() => clearForecastCaches());

  it("accepts only county codes I know", () => {
    const fips = anyCounty();
    expect(briefCounty(fips)).toBe(fips);
    expect(briefCounty([fips, "xyz"])).toBe(fips);
    expect(briefCounty("xyz")).toBeNull();
    expect(briefCounty("99999")).toBeNull();
    expect(briefCounty(undefined)).toBeNull();
  });

  it("withTimeout gives the value, or null when slow or failing", async () => {
    await expect(withTimeout(Promise.resolve(5), 50)).resolves.toBe(5);
    await expect(withTimeout(new Promise<number>(() => {}), 20)).resolves.toBeNull();
    await expect(withTimeout(Promise.reject(new Error("down")), 50)).resolves.toBeNull();
  });

  it("says nothing (null) when NWS fails or hangs, and never throws", async () => {
    const fips = anyCounty();
    const failing: ForecastDeps = { fetcher: async () => new Response("no", { status: 500 }) };
    await expect(tonightFor(fips, failing, 500)).resolves.toBeNull();
    const hanging: ForecastDeps = { fetcher: () => new Promise<Response>(() => {}) };
    await expect(tonightFor(fips, hanging, 30)).resolves.toBeNull();
    await expect(tonightFor("99999", failing, 30)).resolves.toBeNull();
  });

});
