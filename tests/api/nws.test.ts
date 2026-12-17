import { describe, expect, it, vi } from "vitest";
import fixture from "./fixtures/nws-active-2026-12-06.json";
import { fetchNwsAlerts, parseNwsAlerts, sameToFips } from "../../lib/alerts";

const updated = "2026-12-06T09:15:07+00:00";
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
    expect(() => parseNwsAlerts(collection([null]))).toThrow("Invalid NWS alert feature");
    expect(() => parseNwsAlerts(collection([alert("Blizzard Warning", "bad")]))).toThrow("Invalid NWS winter alert");
  });

  it("sends the required User-Agent and rejects HTTP 503", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 503 }));
    await expect(fetchNwsAlerts(fetcher)).rejects.toThrow("HTTP 503");
    expect(fetcher).toHaveBeenCalledWith("https://api.weather.gov/alerts/active", expect.objectContaining({
      headers: expect.objectContaining({ "User-Agent": "LightsOn (github.com/Vedu-2011/lights-on)" }),
    }));
  });
});
