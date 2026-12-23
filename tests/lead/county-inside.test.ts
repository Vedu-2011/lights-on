import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { makeDataDir, readSample } from "../data/helpers";

// Round 10 (King County WA case): /county/[fips] shows homes inside the alert area next to every home in the county.
// Made-up homes and made-up alert shapes only.
vi.mock("next/server", () => ({ connection: async () => undefined }));
const testAreas = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/app/api/v1/_lib/alerts", () => ({
  loadAlertsWithAreas: async () => ({ ...(await (await import("@/lib/data")).resolveAlerts(null)), areas: testAreas.value }),
}));

import CountyPage from "@/app/county/[fips]/page";
import { GET as countyApi } from "@/app/api/v1/county/[fips]/route";
import { CountyAlertView, InsideView } from "@/components/live/words";
import { readCounty } from "@/lib/live/parse";
import { place } from "@/lib/data";

const around = (lat: number, lon: number) => [[[lon - 0.05, lat - 0.05], [lon + 0.05, lat - 0.05], [lon + 0.05, lat + 0.05], [lon - 0.05, lat + 0.05], [lon - 0.05, lat - 0.05]]];
/** What the browser puts on the page: the real API answer, read and worded the way the live parts do it. */
const live = async (fips: string) => {
  const res = await countyApi(new Request("http://localhost/api"), { params: Promise.resolve({ fips }) });
  const value = readCounty(await res.json());
  if (!value) throw new Error("the page could not read /api/v1/county");
  const html = renderToStaticMarkup(createElement(InsideView, { live: value, county: place(fips).countyFull }));
  const line = renderToStaticMarkup(createElement(CountyAlertView, { live: { state: "ok", value } }));
  return { html, line, outside: value.outside };
};
// Page returns <County/> (an async component); call it directly so renderToStaticMarkup gets plain JSX.
const render = async (fips: string) => {
  const el = (await CountyPage({ params: Promise.resolve({ fips }) })) as { type: (p: unknown) => Promise<React.ReactElement>; props: unknown };
  return renderToStaticMarkup(await el.type(el.props));
};
const plain = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "");

beforeEach(() => {
  makeDataDir({
    "sample/homes.json": readSample("homes.json"),
    "sample/citations-ZZ.json": readSample("citations-ZZ.json"),
    "sample/meta.json": readSample("meta.json"),
    "sample/alerts.json": readSample("alerts.json"),
  });
});
afterEach(() => {
  testAreas.value = {};
  delete process.env.LIGHTS_ON_DATA_DIR;
});

describe("/county inside vs county count", () => {
  it("a shape that covers one of two homes: 1 of 2 inside, the other row says outside", async () => {
    // 99002: 999003 (cited, E0015) sits at 44.5, -92.5; the shape covers only that home.
    testAreas.value = { "99002": { whole: false, zones: [], polygons: [around(44.5, -92.5)] } };
    const { html, line, outside } = await live("99002");
    expect(html).toMatch(/data-testid="county-inside" data-inside="1" data-homes="2" data-inside-cited="1"/);
    expect(plain(html)).toContain("Inside the alert area: 1 of 2 homes, 1 cited. The other 1 is in");
    expect(plain(line)).toContain("All or part of this county is under a");
    expect(outside).toHaveLength(1);
    expect(outside).not.toContain("999003");
  });

  it("a shape that covers none (the King County case): 0 of 2, every row says outside", async () => {
    testAreas.value = { "99002": { whole: false, zones: [], polygons: [around(30, -80)] } };
    const { html, outside } = await live("99002");
    expect(plain(html)).toContain("Inside the alert area: 0 of 2 homes. The other 2 are in");
    expect(outside).toHaveLength(2);
  });

  it("whole-county alerts say so and mark no row", async () => {
    testAreas.value = { "99002": { whole: true, zones: [], polygons: [] } };
    const { html, outside } = await live("99002");
    expect(plain(html)).toContain("The alert covers the whole county, so all 2 homes here count as inside the alert area.");
    expect(outside).toEqual([]);
  });

  it("the page HTML has no live alert in it, only a slot per home (ISR writes)", async () => {
    testAreas.value = { "99002": { whole: false, zones: [], polygons: [around(30, -80)] } };
    const html = await render("99002");
    expect(plain(html)).toContain("Checking tonight\u2019s alerts…".replace("\u2019", "&#x27;"));
    expect(html).not.toMatch(/Winter Storm|Blizzard|Ice Storm|outside the alert area|county-inside/);
    expect(html.match(/data-outside="/g)).toHaveLength(2);
  });
});
