import { describe, expect, it, vi } from "vitest";
import fixture from "./fixtures/nws-active-2026-12-06.json";
import liveFixture from "./fixtures/nws-active-2026-12-17.json";
import { ugcToFips } from "../../lib/geo/zones";
import { fetchNwsAlerts, parseNwsAlerts, sameToFips } from "../../lib/alerts";

const updated = "2026-12-06T09:15:07+00:00";
const ZONE_FEED_COUNTIES = 94;
const alert = (event: string, expires = "2026-12-06T17:00:00Z") => ({
  properties: { event, expires, geocode: { SAME: ["008063", "008063", "108063", "008000"] } },
});
const collection = (features: unknown[]) => ({ type: "FeatureCollection", updated, features });

describe("NWS winter alerts", () => {
  it("keeps whole-county SAME codes and preserves leading zeroes", () => {
    expect(sameToFips("008063")).toBe("08063");
    for (const invalid of ["108063", "008000", "000063", "08063", "COZ091", 8063, null]) {
      expect(sameToFips(invalid)).toBeUndefined();
    }
  });

  it("groups a saved NWS response", () => {
    const result = parseNwsAlerts(fixture);
    expect(result.asOf).toBe("2026-12-06T09:15:07.000Z");
    expect(result.counties).toHaveLength(70);
    expect(result.counties.find((county) => county.fips === "08063")).toEqual({
      fips: "08063",
      events: ["Winter Storm Warning"],
      headline: "Winter Storm Warning",
      expires: "2026-12-07T00:15:00.000Z",
    });
  });

  it("deduplicates events, ranks the headline, and keeps the latest expiry", () => {
    const { counties } = parseNwsAlerts(collection([
      alert("Winter Weather Advisory", "2026-12-06T21:00:00Z"),
      alert("Blizzard Warning"),
      alert("Blizzard Warning"),
      alert("Extreme Cold Warning", updated),
      alert("Red Flag Warning"),
    ]));
    expect(counties).toEqual([{
      fips: "08063",
      events: ["Blizzard Warning", "Winter Weather Advisory"],
      headline: "Blizzard Warning",
      expires: "2026-12-06T21:00:00.000Z",
    }]);
  });

  it("keeps valid empty data distinct from malformed data", () => {
    expect(parseNwsAlerts(collection([])).counties).toEqual([]);
    expect(() => parseNwsAlerts({})).toThrow("Invalid NWS alert collection");
  });

  describe("one malformed alert does not discard the live response", () => {
    const good = alert("Winter Storm Warning");
    const winter = (properties: Record<string, unknown>) => ({ properties: { event: "Blizzard Warning", ...properties } });

    it("skips and counts a winter alert with missing or bad expires", () => {
      const result = parseNwsAlerts(collection([
        good,
        winter({ geocode: { SAME: ["008001"] } }),
        winter({ expires: "bad", geocode: { SAME: ["008002"] } }),
        winter({ expires: null, geocode: { SAME: ["008003"] } }),
      ]));
      expect(result.skipped).toBe(3);
      expect(result.counties.map(({ fips }) => fips)).toEqual(["08063"]);
    });

    it("skips and counts a winter alert with no usable location", () => {
      const expires = "2026-12-06T17:00:00Z";
      const result = parseNwsAlerts(collection([
        good,
        winter({ expires }),
        winter({ expires, geocode: {} }),
        winter({ expires, geocode: { SAME: "008001", UGC: [] } }),
        winter({ expires, geocode: { SAME: ["000000", "008000"], UGC: ["XXZ999", "bad", 7] } }),
      ]));
      expect(result.skipped).toBe(4);
      expect(result.counties.map(({ fips }) => fips)).toEqual(["08063"]);
    });

    it("skips and counts features that are not alerts, but ignores other weather without counting it", () => {
      const result = parseNwsAlerts(collection([null, "x", {}, { properties: {} }, alert("Red Flag Warning"), good]));
      expect(result.skipped).toBe(4);
      expect(result.counties).toHaveLength(1);
    });

    it("ignores cancelled and expired alerts without counting them, even when they lack a place or an expiry", () => {
      const result = parseNwsAlerts(collection([
        good,
        winter({ messageType: "Cancel" }),
        winter({ messageType: "Cancel", expires: "2026-12-07T00:00:00Z" }),
        winter({ expires: "2026-12-05T00:00:00Z", geocode: { SAME: ["008001"] } }),
      ]));
      expect(result.skipped).toBe(0);
      expect(result.counties.map(({ fips }) => fips)).toEqual(["08063"]);
    });

    it("reports zero skipped when every alert is fine", () => {
      expect(parseNwsAlerts(collection([good])).skipped).toBe(0);
    });
  });

  describe("zone alerts", () => {
    const expires = "2026-12-06T17:00:00Z";
    const zoneOnly = (...UGC: string[]) => ({ properties: { event: "Winter Storm Warning", expires, geocode: { UGC } } });

    it("maps a forecast zone to every county it covers", () => {
      expect(ugcToFips("NMZ201")).toEqual(["35031", "35045"]);
      expect(parseNwsAlerts(collection([zoneOnly("NMZ201")])).counties.map(({ fips }) => fips)).toEqual(["35031", "35045"]);
    });

    it("maps county UGC codes with the state's FIPS code", () => {
      expect(ugcToFips("NMC031")).toEqual(["35031"]);
      expect(ugcToFips("nmz201")).toEqual([]);
      expect(ugcToFips("NMZ999")).toEqual([]);
      expect(ugcToFips(undefined)).toEqual([]);
    });

    it("lists each county once when zones, county codes and alerts overlap", () => {
      const { counties } = parseNwsAlerts(collection([
        zoneOnly("NMZ201", "NMZ202", "NMC031", "NMZ201"),
        zoneOnly("NMZ201"),
      ]));
      const fips = counties.map((county) => county.fips);
      expect(fips).toEqual([...new Set(fips)]);
      expect(fips).toContain("35031");
      expect(fips).toContain("35045");
    });

    it("prefers SAME codes when they exist", () => {
      const { counties } = parseNwsAlerts(collection([
        { properties: { event: "Winter Storm Warning", expires, geocode: { SAME: ["008063"], UGC: ["NMZ201"] } } },
      ]));
      expect(counties.map(({ fips }) => fips)).toEqual(["08063"]);
    });
  });

  describe("live feed saved Dec 17, 2026", () => {
    const withoutSame = {
      ...liveFixture,
      features: liveFixture.features.map(({ properties }) => ({
        properties: { ...properties, geocode: { UGC: properties.geocode.UGC } },
      })),
    };

    it("finds the same counties from SAME codes and from forecast zones alone", () => {
      const bySame = parseNwsAlerts(liveFixture);
      const byZone = parseNwsAlerts(withoutSame);
      expect(bySame.skipped).toBe(0);
      expect(bySame.counties).toHaveLength(ZONE_FEED_COUNTIES);
      expect(byZone.counties).toEqual(bySame.counties);
      const countyCodesOnly = liveFixture.features.flatMap(({ properties }) => properties.geocode.UGC.filter((code) => code[2] === "C"));
      expect(countyCodesOnly).toEqual([]);
    });
  });

  it("sends the required User-Agent and rejects HTTP 503", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 503 }));
    await expect(fetchNwsAlerts(fetcher)).rejects.toThrow("HTTP 503");
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.weather.gov/alerts/active");
    expect(new Headers(init.headers).get("user-agent")).toBe("LightsOn (github.com/Vedu-2011/lights-on)");
  });

  it("keeps caller headers but never replaces the User-Agent", async () => {
    const fetcher = vi.fn(async () => Response.json(collection([])));
    await fetchNwsAlerts(fetcher, { headers: { "X-Test": "1", "User-Agent": "other" } });
    const headers = (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].headers as Headers;
    expect(headers.get("x-test")).toBe("1");
    expect(headers.get("user-agent")).toBe("LightsOn (github.com/Vedu-2011/lights-on)");
  });
});
