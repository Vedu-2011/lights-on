import { describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
import fs from "node:fs";
import path from "node:path";
import { buildExposure } from "@/lib/alerts/exposure";
import type { OutageData } from "@/lib/alerts/outage";
import { EXPOSURE_COLUMNS, OUTAGE_STATUS } from "@/lib/research/columns";
import { toCsv } from "@/lib/research/csv";
import { buildExposureRows, exposureRow, loadExposureRows, outagePct } from "@/lib/research/exposure-rows";
import { buildMeta } from "@/lib/research/dataset";
import { GET } from "@/app/research/dataset/exposure/route";
import { dataSource } from "@/lib/data/files";
import type { Home } from "@/lib/schema";

// Made-up homes and counties only.
const home = (over: Partial<Home>): Home => ({
  ccn: "999001", state: "ZZ", name: "MADE UP HOME", address: "1 Test Way", city: "Testville", zip: "00000",
  countyFips: "99001", latitude: null, longitude: null, beds: 50, residents: 40, tags: [], citationCount: 0, orderGroup: null, ...over,
});
const exposure = buildExposure({
  steps: [
    { asOf: "2021-02-13T00:00:00.000Z", counties: [{ fips: "99001", events: ["Winter Weather Advisory"] }, { fips: "99002", events: ["Winter Storm Warning"] }] },
    { asOf: "2021-02-13T06:00:00.000Z", counties: [{ fips: "99001", events: ["Winter Storm Warning"] }, { fips: "99002", events: ["Winter Storm Warning"] }] },
  ],
});
const county = (fips: string, over: Partial<OutageData["counties"][number]> = {}) => ({
  fips, peakCustomersOut: 50, customerHoursOut: 12, peakShare: 0.0996, hoursAtLeast10Pct: 0, rowsListed: 40, rowsExpected: 745, ...over,
});
const outage = { counties: [county("99001"), county("99002", { peakShare: null })] } as unknown as OutageData;
const storm = { id: "uri-2021", exposure, outage };

describe("exposure rows (made-up homes)", () => {
  it("fills alert and outage cells from the county", () => {
    const row = exposureRow(home({ tags: ["E0041"], citationCount: 2 }), storm, "2026-12-02");
    expect(row).toMatchObject({
      storm: "uri-2021", county_fips: "99001", replay_county_fips: "99001", alert_level: "warning", highest_alert: "Winter Storm Warning",
      hours_under_warning: 6, hours_under_any_alert: 12, first_alert_utc: "2021-02-13T00:00:00.000Z", last_alert_utc: "2021-02-13T06:00:00.000Z",
      outage_status: OUTAGE_STATUS.listed, county_peak_customers_out: 50, county_customer_hours_out: 12, outage_rows_listed: 40, outage_rows_expected: 745,
      cited: true, cited_e0041: true, cited_e0015: false, any_power_heat_citation: true,
    });
  });

  it("cuts the outage percent to one decimal instead of rounding it up to 10", () => {
    expect(outagePct(0.0996)).toBe(9.9);
    expect(exposureRow(home({}), storm, "x").county_peak_outage_pct).toBe(9.9);
    expect(outagePct(1.37)).toBe(137);
  });

  it("leaves outage cells empty, never 0, when EAGLE-I has no row for the county", () => {
    const row = exposureRow(home({ countyFips: "99003" }), { ...storm, exposure: new Map() }, "x");
    expect(row).toMatchObject({ alert_level: "none", hours_under_warning: 0, first_alert_utc: null, outage_status: OUTAGE_STATUS.noRow });
    for (const key of ["county_peak_outage_pct", "county_peak_customers_out", "county_customer_hours_out", "outage_rows_listed", "outage_rows_expected"] as const) expect(row[key]).toBeNull();
  });

  it("leaves the percent empty when the county has rows but no customer total", () => {
    const row = exposureRow(home({ countyFips: "99002" }), storm, "x");
    expect(row.outage_status).toBe(OUTAGE_STATUS.listed);
    expect(row.county_peak_outage_pct).toBeNull();
    expect(row.county_peak_customers_out).toBe(50);
  });

  it("says so when a storm has no outage file", () => {
    const row = exposureRow(home({}), { ...storm, outage: null }, "x");
    expect(row.outage_status).toBe(OUTAGE_STATUS.noFile);
    expect(row.county_peak_outage_pct).toBeNull();
  });

  it("a county with an alert only between two snapshots keeps its level but has empty hours (not 0)", () => {
    const row = exposureRow(home({ countyFips: "99005" }), { ...storm, betweenSnapshots: new Map([["99005", ["Winter Weather Advisory", "Winter Storm Warning"]]]) }, "x");
    expect(row).toMatchObject({ alert_level: "warning", highest_alert: "Winter Storm Warning", hours_under_warning: null, hours_under_any_alert: null, first_alert_utc: null });
  });

  it("one row per home per storm, sorted by storm then CMS number", () => {
    const rows = buildExposureRows([home({ ccn: "999009" }), home({ ccn: "999002" })], [storm, { ...storm, id: "elliott-2022" }], "x");
    expect(rows.map((r) => `${r.storm}:${r.ccn}`)).toEqual(["uri-2021:999002", "uri-2021:999009", "elliott-2022:999002", "elliott-2022:999009"]);
  });

  it("csv header matches the column table and the dictionary names every column", () => {
    expect(toCsv(EXPOSURE_COLUMNS, []).split("\r\n")[0]).toBe(EXPOSURE_COLUMNS.map((c) => c.name).join(","));
    const doc = fs.readFileSync(path.join(process.cwd(), "docs/DATA-DICTIONARY.md"), "utf8");
    for (const c of EXPOSURE_COLUMNS) expect(doc).toContain(`\`${c.name}\``);
    expect(buildMeta("exposure", 0).columns).toHaveLength(EXPOSURE_COLUMNS.length);
  });
});

describe("exposure file, real data", { timeout: 60_000 }, () => {
  const real = dataSource() === "real";
  it.skipIf(!real)("has 2 storms x 14,681 homes, every column filled in the right way", () => {
    const rows = loadExposureRows();
    expect(rows).toHaveLength(14681 * 2);
    expect(new Set(rows.map((r) => `${r.storm}|${r.ccn}`)).size).toBe(14681 * 2);
    for (const r of rows) {
      if (r.outage_status !== OUTAGE_STATUS.listed) expect(r.county_peak_customers_out).toBeNull();
      if (r.outage_status === OUTAGE_STATUS.listed) expect(r.outage_rows_listed).toBeGreaterThan(0);
      if (r.alert_level === "none") expect(r.hours_under_any_alert).toBe(0);
    }
  });

  it.skipIf(!real)("agrees with the written Uri numbers: 12,046 homes in alert counties, 1,262 cited", () => {
    const uri = loadExposureRows().filter((r) => r.storm === "uri-2021");
    const inAlert = uri.filter((r) => r.alert_level !== "none" && r.alert_level !== "");
    expect(inAlert).toHaveLength(12046);
    expect(inAlert.filter((r) => r.cited)).toHaveLength(1262);
    expect(inAlert.filter((r) => r.any_power_heat_citation)).toHaveLength(5593);
  });

  it.skipIf(!real)("agrees with the 23 of 26 finding: Texas warning counties with a cited home and 10%+ out", () => {
    const rows = loadExposureRows().filter((r) => r.storm === "uri-2021" && r.state === "TX" && r.alert_level === "warning" && r.cited);
    const counties = new Map<string, number | null>();
    for (const r of rows) counties.set(r.replay_county_fips, r.county_peak_outage_pct);
    const over = [...counties.values()].filter((pct) => pct !== null && pct >= 10).length;
    expect([over, counties.size]).toEqual([23, 26]);
  });

  it("the route serves CSV and JSON and rejects other formats", async () => {
    const csv = await GET(new Request("http://x/research/dataset/exposure?format=csv"));
    expect(csv.status).toBe(200);
    expect(csv.headers.get("content-type")).toContain("text/csv");
    const text = await csv.text();
    expect(text.split("\r\n")[0]).toBe(EXPOSURE_COLUMNS.map((c) => c.name).join(","));
    const json = await GET(new Request("http://x/research/dataset/exposure?format=json"));
    const body = JSON.parse(await json.text());
    expect(body.meta.columns).toHaveLength(EXPOSURE_COLUMNS.length);
    expect(body.rows.length).toBeGreaterThan(0);
    expect((await GET(new Request("http://x/research/dataset/exposure?format=xml"))).status).toBe(400);
  });
});
