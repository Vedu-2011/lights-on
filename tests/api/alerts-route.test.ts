import { afterEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { GET } from "../../app/api/alerts/route";
import { AlertsResponseSchema } from "../../lib/schema";
import snapshot from "../../public-data/alerts-snapshot.json";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function readAlerts() {
  const response = await GET();
  expect(response.status).toBe(200);
  const body: unknown = await response.json();
  const alerts = AlertsResponseSchema.parse(body);
  expect(body).toEqual(alerts);
  return alerts;
}

describe("GET /api/alerts", () => {
  it("revalidates every five minutes and returns a valid empty live feed", async () => {
    vi.stubGlobal("fetch", async () => Response.json({
      type: "FeatureCollection",
      updated: "2026-12-06T09:15:07+00:00",
      features: [],
    }));
    expect(await readAlerts()).toEqual({
      asOf: "2026-12-06T09:15:07.000Z",
      source: "live",
      counties: [],
    });
    expect(cacheLife).toHaveBeenCalledWith({ stale: 300, revalidate: 300, expire: 600 });
  });

  it("returns live counties in the shared response format", async () => {
    vi.stubGlobal("fetch", async () => Response.json({
      type: "FeatureCollection",
      updated: "2026-12-06T09:15:07Z",
      features: [{
        properties: {
          event: "Winter Storm Warning",
          expires: "2026-12-06T18:00:00Z",
          geocode: { SAME: ["008063"] },
        },
      }],
    }));
    expect(await readAlerts()).toEqual({
      asOf: "2026-12-06T09:15:07.000Z",
      source: "live",
      counties: [{
        fips: "08063",
        events: ["Winter Storm Warning"],
        headline: "Winter Storm Warning",
        expires: "2026-12-06T18:00:00.000Z",
      }],
    });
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
