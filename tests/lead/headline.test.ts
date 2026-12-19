import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { makeDataDir, readSample } from "../data/helpers";

// JUDGES-PROF fix #1: the home page leads with homes INSIDE the warned areas, the same number /api/v1/tonight
// calls totals.inside.homes. Made-up homes and made-up alert shapes only.
vi.mock("next/server", () => ({ connection: async () => undefined }));
const testAreas = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/app/api/v1/_lib/alerts", () => ({
  loadAlertsWithAreas: async () => ({ ...(await (await import("@/lib/data")).resolveAlerts(null)), areas: testAreas.value }),
}));

import { GET as tonightRoute } from "@/app/api/v1/tonight/route";
import Home from "@/app/page";
import { joinAlerts, resolveAlerts } from "@/lib/data";
import { tonightShare } from "@/lib/ui/share";

// Sample homes: 999001 (cited, E0041) + 999002 in county 99001; 999003 (cited, E0015) + 999004 in county 99002.
// 99001's alert shape misses both of its homes; 99002's shape is a small square around 999003 (44.5, -92.5) only.
const around = (lat: number, lon: number) => [[[lon - 0.05, lat - 0.05], [lon + 0.05, lat - 0.05], [lon + 0.05, lat + 0.05], [lon - 0.05, lat + 0.05], [lon - 0.05, lat - 0.05]]];
const AREAS = {
  "99001": { whole: false, zones: [], polygons: [around(40, -100)] },
  "99002": { whole: false, zones: [], polygons: [around(44.5, -92.5)] },
};

beforeEach(() => {
  makeDataDir({
    "sample/homes.json": readSample("homes.json"),
    "sample/citations-ZZ.json": readSample("citations-ZZ.json"),
    "sample/meta.json": readSample("meta.json"),
    "sample/alerts.json": readSample("alerts.json"),
  });
  testAreas.value = AREAS;
});
afterEach(() => {
  testAreas.value = {};
  delete process.env.LIGHTS_ON_DATA_DIR;
});

const text = (html: string, testId: string) => {
  const m = new RegExp(`data-testid="${testId}"[^>]*>([^<]*)<`).exec(html);
  return m ? m[1] : null;
};

describe("home page headline = homes inside the warned areas", () => {
  it("joinAlerts counts inside homes and sorts counties by cited homes inside", async () => {
    const t = joinAlerts((await resolveAlerts(null)).counties, undefined, AREAS as never);
    expect(t.totals).toMatchObject({ homes: 4, lampCited: 2, inside: { homes: 1, lampCited: 1 } });
    // County-wide, 99001 would win (same cited count, more homes with any citation). Inside, only 99002 has a cited home.
    expect(t.counties.map((c) => c.fips)).toEqual(["99002", "99001"]);
  });

  it("without alert areas every home in the county counts (county rule), so nothing changes for replays", async () => {
    const t = joinAlerts((await resolveAlerts(null)).counties);
    expect(t.totals.inside).toEqual({ homes: t.totals.homes, lampCited: t.totals.lampCited, anyCited: t.totals.anyCited });
  });

  it("the hero number on / equals /api/v1/tonight totals.inside", async () => {
    const api = await (await tonightRoute()).json();
    const html = renderToStaticMarkup(await Home());
    expect(text(html, "hero-inside")).toBe(String(api.totals.inside.homes));
    expect(text(html, "hero-inside-cited")).toBe(String(api.totals.inside.cited));
    expect(api.totals.inside).toMatchObject({ homes: 1, cited: 1 });
    // The bigger county-wide count is there, with its own name, never as the headline.
    expect(html).toContain("Counting every home in an alerted county");
    expect(html).toMatch(/4 homes,\s*(<!-- -->)?2 cited/);
    // County list leads with the county that has a cited home inside.
    expect(html.indexOf("/county/99002")).toBeLessThan(html.indexOf("/county/99001"));
  });

  it("the share card uses the same inside numbers", async () => {
    const t = joinAlerts((await resolveAlerts(null)).counties, undefined, AREAS as never).totals;
    expect(tonightShare(t, "live", null, null).sentence).toContain("1 nursing home is inside the warned areas. 1 was cited");
  });
});
