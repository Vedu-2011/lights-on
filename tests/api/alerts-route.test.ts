import { afterEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { GET } from "../../app/api/alerts/route";
import { LiveAlertsResponseSchema } from "../../lib/alerts";
import { forgetLastLive } from "../../lib/data/alerts";
import snapshot from "../../public-data/alerts-snapshot.json";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => undefined }));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  forgetLastLive();
});

async function readAlerts() {
  const response = await GET();
  expect(response.status).toBe(200);
  const body: unknown = await response.json();
  const alerts = LiveAlertsResponseSchema.parse(body);
  expect(body).toEqual(alerts);
  return alerts;
}

describe("GET /api/alerts", () => {
  it("revalidates every five minutes and returns a valid empty live feed", async () => {
    vi.stubGlobal("fetch", async () => Response.json({
      type: "FeatureCollection",
      updated: "2099-12-06T09:15:07+00:00",
      features: [],
    }));
    expect(await readAlerts()).toEqual({
      asOf: "2099-12-06T09:15:07.000Z",
      source: "live",
      counties: [],
      skipped: 0,
      areas: {},
    });
    expect(cacheLife).toHaveBeenCalledWith({ stale: 300, revalidate: 300, expire: 600 });
  });

  it("returns live counties in the shared response format", async () => {
    vi.stubGlobal("fetch", async () => Response.json({
      type: "FeatureCollection",
      updated: "2099-12-06T09:15:07Z",
      features: [{
        properties: {
          event: "Winter Storm Warning",
          expires: "2099-12-06T18:00:00Z",
          geocode: { SAME: ["008063"] },
        },
      }],
    }));
    expect(await readAlerts()).toEqual({
      asOf: "2099-12-06T09:15:07.000Z",
      source: "live",
      counties: [{
        fips: "08063",
        events: ["Winter Storm Warning"],
        headline: "Winter Storm Warning",
        expires: "2099-12-06T18:00:00.000Z",
      }],
      skipped: 0,
      // SAME county with no finer code: the whole county counts.
      areas: { "08063": { whole: true, zones: [], polygons: [] } },
    });
  });

  it("drops one bad alert, counts it, and still returns the rest of the live feed", async () => {
    vi.stubGlobal("fetch", async () => Response.json({
      type: "FeatureCollection",
      updated: "2099-12-06T09:15:07Z",
      features: [
        { properties: { event: "Blizzard Warning", expires: "not a date", geocode: { SAME: ["008063"] } } },
        { properties: { event: "Winter Storm Warning", expires: "2099-12-06T18:00:00Z", geocode: { SAME: ["008063"] } } },
      ],
    }));
    const alerts = await readAlerts();
    expect(alerts.source).toBe("live");
    expect(alerts.skipped).toBe(1);
    expect(alerts.counties.map(({ fips }) => fips)).toEqual(["08063"]);
  });

  it.each([
    ["HTTP failure", async () => new Response(null, { status: 503 })],
    ["malformed feed", async () => Response.json({})],
    ["network error", async () => { throw new Error("unreachable"); }],
  ] as const)("keeps the original snapshot time after a %s", async (_name, fetcher) => {
    vi.stubGlobal("fetch", fetcher);
    expect(snapshot.source).toBe("snapshot");
    expect(await readAlerts()).toEqual(snapshot);
  });
});
