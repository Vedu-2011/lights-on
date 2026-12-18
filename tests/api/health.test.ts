import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "../../app/api/health/route";
import { buildHealth } from "../../lib/alerts/health";
import meta from "../../public-data/meta.json";
import snapshot from "../../public-data/alerts-snapshot.json";
import type { Meta } from "../../lib/schema";
import { forgetLastLive } from "../../lib/data/alerts";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

afterEach(() => {
  forgetLastLive();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const realMeta = meta as Meta;
const NOW = new Date("2026-12-17T22:00:00Z");

describe("buildHealth", () => {
  it("is ok when alerts are live and the CMS files are loaded", () => {
    const report = buildHealth(
      { source: "live", asOf: "2026-12-17T21:30:30Z", counties: [{}, {}] },
      realMeta,
      NOW,
    );
    expect(report).toEqual({
      status: "ok",
      checkedAt: "2026-12-17T22:00:00.000Z",
      alerts: { source: "live", asOf: "2026-12-17T21:30:30Z", ageMinutes: 29, counties: 2 },
      cms: {
        release: realMeta.release,
        window: realMeta.window,
        homes: realMeta.counts.homes,
        homesAnyPowerHeatCitation: realMeta.counts.homesAnyPowerHeatCitation,
        citedHomesE0041E0015: realMeta.counts.citedHomesE0041E0015,
      },
    });
  });

  it("is degraded on the saved snapshot, and says how old it is", () => {
    const report = buildHealth({ source: "snapshot", asOf: "2026-12-15T22:00:00Z", counties: [] }, realMeta, NOW);
    expect(report.status).toBe("degraded");
    expect(report.alerts.ageMinutes).toBe(2 * 24 * 60);
  });

  it("handles no alerts and no meta without throwing", () => {
    const report = buildHealth({ source: "none", asOf: null, counties: [] }, null, NOW);
    expect(report.status).toBe("degraded");
    expect(report.alerts).toEqual({ source: "none", asOf: null, ageMinutes: null, counties: 0 });
    expect(report.cms).toEqual({ release: null, window: null, homes: null, homesAnyPowerHeatCitation: null, citedHomesE0041E0015: null });
  });

  it("never reports a negative age when asOf is slightly in the future", () => {
    const report = buildHealth({ source: "live", asOf: "2026-12-17T22:00:05Z", counties: [] }, realMeta, NOW);
    expect(report.alerts.ageMinutes).toBe(0);
  });
});

describe("GET /api/health", () => {
  it("reports live alerts and the real CMS release", async () => {
    vi.stubGlobal("fetch", async () => Response.json({
      type: "FeatureCollection",
      updated: "2099-01-01T00:00:00Z",
      features: [{
        properties: { event: "Winter Storm Warning", expires: "2099-01-02T00:00:00Z", geocode: { SAME: ["008063"] } },
      }],
    }));
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = await response.json();
    expect(body.alerts).toMatchObject({ source: "live", counties: 1 });
    expect(body.cms).toMatchObject({ release: realMeta.release, homes: realMeta.counts.homes });
    expect(body.status).toBe("ok");
  });

  it("falls back to the saved snapshot when NWS is down", async () => {
    vi.stubGlobal("fetch", async () => new Response("down", { status: 503 }));
    const body = await (await GET()).json();
    expect(body.status).toBe("degraded");
    expect(body.alerts.source).toBe("snapshot");
    // Alerts that have already ended are dropped from the saved copy too.
    expect(body.alerts.counties).toBe(snapshot.counties.filter((c) => Date.parse(c.expires) > Date.now()).length);
    expect(body.alerts.asOf).toBe(snapshot.asOf);
  });

  it("still answers when the data folder is missing", async () => {
    vi.stubEnv("LIGHTS_ON_DATA_DIR", "/nonexistent-lights-on-dir");
    vi.stubGlobal("fetch", async () => new Response("down", { status: 503 }));
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe("degraded");
    expect(body.cms.release).toBeNull();
  });
});
