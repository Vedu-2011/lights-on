import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, revalidate } from "../../app/api/alerts/route";
import snapshot from "../../public-data/alerts-snapshot.json";

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/alerts", () => {
  it("revalidates every five minutes and returns a valid empty live feed", async () => {
    vi.stubGlobal("fetch", async () => Response.json({
      type: "FeatureCollection",
      updated: "2026-12-06T09:15:07+00:00",
      features: [],
    }));
    expect(revalidate).toBe(300);
    expect(await (await GET()).json()).toEqual({
      asOf: "2026-12-06T09:15:07.000Z",
      source: "live",
      counties: [],
    });
  });

  it.each([new Response(null, { status: 503 }), Response.json({})])(
    "returns the original snapshot time when NWS is unavailable or malformed",
    async (response) => {
      vi.stubGlobal("fetch", async () => response);
      expect(snapshot.source).toBe("snapshot");
      expect(await (await GET()).json()).toEqual(snapshot);
    },
  );
});
