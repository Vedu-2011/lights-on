import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeDataDir, readSample } from "../data/helpers";

// Route handlers run outside a Next request here: connection() is a no-op and alerts come from the made-up sample.
vi.mock("next/server", () => ({ connection: async () => undefined }));
// Alert areas are set per test (default: none → the plain county rule).
const testAreas = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/app/api/v1/_lib/alerts", () => ({
  loadAlertsWithAreas: async () => ({ ...(await (await import("@/lib/data")).resolveAlerts(null)), areas: testAreas.value }),
}));

import { GET as tonight, OPTIONS } from "@/app/api/v1/tonight/route";
import { GET as county } from "@/app/api/v1/county/[fips]/route";
import { GET as home } from "@/app/api/v1/home/[ccn]/route";
import { GET as storm } from "@/app/api/v1/storm/[id]/route";

const req = new Request("http://localhost/api/v1");
const ctx = <K extends string>(key: K, value: string) => ({ params: Promise.resolve({ [key]: value } as Record<K, string>) });

// Made-up homes only. One gets a made-up 555-01xx phone so the phone field is tested.
// 999005 gets a made-up CCN with a letter, like real ones such as 39A4xx.
const homes = (readSample("homes.json") as Record<string, unknown>[]).map((h) =>
  h.ccn === "999003"
    ? { ...h, phone: "5550100123", name: "MADEUP  HILLS NURSING" }
    : h.ccn === "999005"
      ? { ...h, ccn: "99A005" }
      : h,
);

const STORM = {
  id: "test-storm",
  title: "Made-up Test Storm",
  asOf: "2021-02-15T12:00:00.000Z",
  source: "snapshot",
  counties: [{ fips: "99002", events: ["Ice Storm Warning"], headline: "Ice Storm Warning", expires: "2021-02-16T00:00:00.000Z" }],
};

beforeEach(() => {
  makeDataDir({
    "sample/homes.json": homes,
    "sample/citations-ZZ.json": readSample("citations-ZZ.json"),
    "sample/meta.json": readSample("meta.json"),
    "sample/alerts.json": readSample("alerts.json"),
    "storms/test-storm.json": STORM,
  });
});
afterEach(() => {
  testAreas.value = {};
  delete process.env.LIGHTS_ON_DATA_DIR;
  vi.restoreAllMocks();
});

async function expectHeaders(res: Response, cache: RegExp) {
  expect(res.headers.get("access-control-allow-origin")).toBe("*");
  expect(res.headers.get("cache-control")).toMatch(cache);
  expect(res.headers.get("content-type")).toMatch(/application\/json/);
}

async function expectError(res: Response, status: number, code: string) {
  expect(res.status).toBe(status);
  expect(res.headers.get("access-control-allow-origin")).toBe("*");
  expect(res.headers.get("cache-control")).toBe("no-store");
  const body = await res.json();
  expect(body.error.code).toBe(code);
  expect(body.error.message.length).toBeGreaterThan(5);
}

describe("GET /api/v1/tonight", () => {
  it("lists alert counties, most cited first, with totals, words and data dates", async () => {
    const res = await tonight();
    expect(res.status).toBe(200);
    await expectHeaders(res, /s-maxage=300/);
    const body = await res.json();
    expect(body.data).toEqual({
      cms: { release: "2026-12-02", from: "2023-12-02", through: "2026-12-02" },
      alerts: { source: "sample", asOf: "2026-12-06T21:02:47.000Z" },
      sample: true,
      zones: { source: expect.stringMatching(/weather\.gov\/gis\/PublicZones/), effective: "2026-04-16" },
    });
    expect(body.words.cited).toMatch(/emergency power or supplies/);
    expect(body.words.anyPowerHeat).toMatch(/including generator tests/);
    // Both counties have 1 cited home; 99001 wins on "any power or heat" (2 vs 1).
    expect(body.counties.map((c: { fips: string }) => c.fips)).toEqual(["99001", "99002"]);
    expect(body.counties[0]).toMatchObject({
      homes: 2,
      cited: 1,
      anyPowerHeat: 2,
      alert: { headline: "Blizzard Warning" },
      links: { api: "/api/v1/county/99001", page: "/county/99001" },
    });
    // No alert areas → the county rule: every home counts as inside.
    expect(body.totals).toEqual({
      counties: 2,
      homes: 4,
      cited: 2,
      anyPowerHeat: 3,
      inside: { homes: 4, cited: 2, anyPowerHeat: 3 },
      countyOnly: 0,
      // Both sample counties have a warning (Blizzard, Extreme Cold): the split puts them all under warnings (hs1 r10).
      byLevel: { warning: { counties: 2, homes: 4, cited: 2, inside: { homes: 4, cited: 2, anyPowerHeat: 3 } }, watch: { counties: 0, homes: 0, cited: 0, inside: { homes: 0, cited: 0, anyPowerHeat: 0 } }, advisory: { counties: 0, homes: 0, cited: 0, inside: { homes: 0, cited: 0, anyPowerHeat: 0 } } },
    });
  });

  it("answers the CORS preflight", async () => {
    const res = OPTIONS();
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-methods")).toBe("GET, OPTIONS");
  });

  it("turns a crash into a friendly 500 JSON, not a stack trace", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    makeDataDir({ "sample/homes.json": "{not json", "sample/alerts.json": readSample("alerts.json") });
    const res = await tonight();
    await expectError(res, 500, "server_error");
  });
});

describe("GET /api/v1/county/[fips]", () => {
  it("lists homes in call order with plain reasons, tags, phone and the county alert", async () => {
    const res = await county(req, ctx("fips", "99002"));
    expect(res.status).toBe(200);
    await expectHeaders(res, /s-maxage=300/);
    const body = await res.json();
    expect(body.alert).toMatchObject({ headline: "Extreme Cold Warning" });
    expect(body.totals).toMatchObject({ homes: 2, cited: 1, anyPowerHeat: 1 });
    expect(body.homes.map((h: { ccn: string }) => h.ccn)).toEqual(["999003", "999004"]);
    const [first, second] = body.homes;
    expect(first).toMatchObject({
      rank: 1,
      name: "Madeup Hills Nursing",
      countsInHeadline: true,
      residents: 101,
      phone: { digits: "5550100123", display: "(555) 010-0123" },
      priority: { group: 1 },
    });
    expect(first.priority.reason).toMatch(/no correction date listed/);
    expect(first.tags).toEqual(
      expect.arrayContaining([{ tag: "E0041", label: "Emergency power", countsInHeadline: true }]),
    );
    expect(second).toMatchObject({ rank: 2, countsInHeadline: false, anyPowerHeat: false, phone: null, priority: { group: null } });
    expect(body.data.cms.release).toBe("2026-12-02");
  });

  it("returns a known county with no alert as alert: null", async () => {
    const res = await county(req, ctx("fips", "99003"));
    expect(res.status).toBe(200);
    expect((await res.json()).alert).toBeNull();
  });

  it("404s an unknown county with JSON", async () => {
    await expectError(await county(req, ctx("fips", "99999")), 404, "not_found");
  });

  it("400s a county id that is not 5 digits", async () => {
    await expectError(await county(req, ctx("fips", "12ab")), 400, "bad_request");
  });
});

describe("GET /api/v1/home/[ccn]", () => {
  it("returns the home, its county alert and each citation with CMS correction words", async () => {
    const res = await home(req, ctx("ccn", "999001"));
    expect(res.status).toBe(200);
    await expectHeaders(res, /s-maxage=300/);
    const body = await res.json();
    expect(body.home).toMatchObject({
      ccn: "999001",
      name: "Example Pines Care Center",
      county: { fips: "99001" },
      residents: 81,
      countsInHeadline: true,
    });
    expect(body.home.rank).toBeUndefined();
    expect(body.alert).toMatchObject({ headline: "Blizzard Warning" });
    const words = body.citations.map((c: { tag: string; correction: { words: string } }) => [c.tag, c.correction.words]);
    expect(words).toEqual(
      expect.arrayContaining([
        ["E0041", "No correction date listed"],
        ["K0918", expect.stringMatching(/^CMS lists it as corrected on /)],
      ]),
    );
    expect(JSON.stringify(body)).not.toMatch(/unsafe|dangerous|still open/i);
  });

  it("gives every citation its severity letter, standard flag and complaint flag", async () => {
    const body = await (await home(req, ctx("ccn", "999001"))).json();
    expect(body.citations.length).toBeGreaterThan(0);
    for (const c of body.citations) {
      expect(c.severity).toMatch(/^[A-L]$/);
      expect(typeof c.standard).toBe("boolean");
      expect(typeof c.complaint).toBe("boolean");
    }
  });

  it("finds a home whose CCN has a letter, typed in lower case", async () => {
    const res = await home(req, ctx("ccn", "99a005"));
    expect(res.status).toBe(200);
    expect((await res.json()).home.ccn).toBe("99A005");
  });

  it("404s an unknown home with JSON", async () => {
    await expectError(await home(req, ctx("ccn", "999999")), 404, "not_found");
  });

  it("400s a malformed id", async () => {
    await expectError(await home(req, ctx("ccn", "../etc")), 400, "bad_request");
  });
});

describe("GET /api/v1/storm/[id]", () => {
  it("joins a saved storm to the homes and caches it for a day", async () => {
    const res = await storm(req, ctx("id", "test-storm"));
    expect(res.status).toBe(200);
    await expectHeaders(res, /s-maxage=86400/);
    const body = await res.json();
    expect(body.storm).toEqual({ id: "test-storm", title: "Made-up Test Storm" });
    expect(body.data.alerts).toEqual({ source: "storm", asOf: "2021-02-15T12:00:00.000Z" });
    expect(body.totals).toEqual({
      counties: 1,
      homes: 2,
      cited: 1,
      anyPowerHeat: 1,
      inside: { homes: 2, cited: 1, anyPowerHeat: 1 },
      countyOnly: 0,
      byLevel: { warning: { counties: 1, homes: 2, cited: 1, inside: { homes: 2, cited: 1, anyPowerHeat: 1 } }, watch: { counties: 0, homes: 0, cited: 0, inside: { homes: 0, cited: 0, anyPowerHeat: 0 } }, advisory: { counties: 0, homes: 0, cited: 0, inside: { homes: 0, cited: 0, anyPowerHeat: 0 } } },
    });
  });

  it("404s an unknown storm with JSON", async () => {
    await expectError(await storm(req, ctx("id", "no-such-storm")), 404, "not_found");
  });

  it("400s a storm id with bad characters", async () => {
    await expectError(await storm(req, ctx("id", "../../meta")), 400, "bad_request");
  });
});

describe("inside the alert's real area (alert shape / forecast zones)", () => {
  // A small made-up square around 999001 (45.0, -93.0) that leaves out 999002 (45.1, -93.1), both in county 99001.
  const square = [[[-93.05, 44.95], [-92.95, 44.95], [-92.95, 45.05], [-93.05, 45.05], [-93.05, 44.95]]];
  beforeEach(() => {
    testAreas.value = { "99001": { whole: false, zones: [], polygons: [square] } };
  });

  it("tonight keeps county counts and adds inside counts + county-only", async () => {
    const body = await (await tonight()).json();
    const row = body.counties.find((c: { fips: string }) => c.fips === "99001");
    expect(row).toMatchObject({ homes: 2, inside: { homes: 1 }, countyOnly: 1 });
    expect(body.totals).toMatchObject({ homes: 4, inside: { homes: 3 }, countyOnly: 1 });
  });

  it("county marks each home yes / county-only and says how", async () => {
    const body = await (await county(req, ctx("fips", "99001"))).json();
    const byCcn = Object.fromEntries(body.homes.map((h: { ccn: string }) => [h.ccn, h]));
    expect(byCcn["999001"]).toMatchObject({ inside: "yes", insideBy: "alert-shape" });
    expect(byCcn["999002"]).toMatchObject({ inside: "county-only", insideBy: "alert-shape" });
    expect(body.totals).toMatchObject({ homes: 2, inside: { homes: 1 }, countyOnly: 1 });
  });

  it("a county with no area data keeps the county rule", async () => {
    const body = await (await county(req, ctx("fips", "99002"))).json();
    expect(body.homes.every((h: { inside: string; insideBy: string }) => h.inside === "yes" && h.insideBy === "county-rule")).toBe(true);
  });

  it("home says county-only on its own page too", async () => {
    const body = await (await home(req, ctx("ccn", "999002"))).json();
    expect(body.home).toMatchObject({ inside: "county-only", insideBy: "alert-shape" });
  });

  it("a home whose county has no alert gets inside: null", async () => {
    testAreas.value = {};
    makeDataDir({
      "sample/homes.json": homes,
      "sample/citations-ZZ.json": readSample("citations-ZZ.json"),
      "sample/meta.json": readSample("meta.json"),
      "sample/alerts.json": { ...(readSample("alerts.json") as object), counties: [] },
    });
    const body = await (await home(req, ctx("ccn", "999001"))).json();
    expect(body.home).toMatchObject({ inside: null, insideBy: null });
  });
});
