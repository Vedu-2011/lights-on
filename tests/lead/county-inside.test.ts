import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

const around = (lat: number, lon: number) => [[[lon - 0.05, lat - 0.05], [lon + 0.05, lat - 0.05], [lon + 0.05, lat + 0.05], [lon - 0.05, lat + 0.05], [lon - 0.05, lat - 0.05]]];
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
    const html = await render("99002");
    expect(html).toMatch(/data-testid="county-inside" data-inside="1" data-homes="2" data-inside-cited="1"/);
    expect(plain(html)).toContain("Inside the alert area: 1 of 2 homes, 1 cited. The other 1 is in");
    expect((plain(html).match(/outside the alert area/g) ?? []).length).toBe(1);
  });

  it("a shape that covers none (the King County case): 0 of 2, every row says outside", async () => {
    testAreas.value = { "99002": { whole: false, zones: [], polygons: [around(30, -80)] } };
    const text = plain(await render("99002"));
    expect(text).toContain("Inside the alert area: 0 of 2 homes. The other 2 are in");
    expect((text.match(/outside the alert area/g) ?? []).length).toBe(2);
  });

  it("whole-county alerts say so and mark no row", async () => {
    testAreas.value = { "99002": { whole: true, zones: [], polygons: [] } };
    const text = plain(await render("99002"));
    expect(text).toContain("The alert covers the whole county, so all 2 homes here count as inside the alert area.");
    expect(text).not.toContain("outside the alert area");
  });
});
