import { describe, expect, it } from "vitest";
import { countOverShare, findColumns, padFips, parseOutageRow, parseTime, splitCsvLine, stormWindow, summarize } from "../../bench/eaglei/compute";

// Made-up 3-county fixture: A=01001 (1,000 customers), B=01003 (2,000), C=01005 (no customer count).
const header = ["fips_code", "county", "state", "customers_out", "run_start_time"];
const cols = findColumns(header, { fips: ["fips_code"], out: ["customers_out"], time: ["run_start_time"] });
const csv = [
  "1001,Alpha,Testland,50,2021-02-15 00:00:00",
  "1001,Alpha,Testland,300,2021-02-15 00:15:00",
  "1001,Alpha,Testland,100,2021-02-15 00:30:00",
  "01003,Beta,Testland,150,2021-02-15 00:00:00",
  "01005,Gamma,Testland,40,2021-02-15 00:15:00",
  "01005,Gamma,Testland,9999,2021-03-01 00:00:00", // outside the window
];
const rows = csv.map((line) => parseOutageRow(splitCsvLine(line), cols)!);
const win = { startIso: "2021-02-14T00:00:00Z", endIso: "2021-02-16T00:00:00Z" };
const customers = new Map([["01001", 1000], ["01003", 2000]]);

describe("EAGLE-I county summary", () => {
  it("pads short FIPS codes and rejects junk", () => {
    expect(padFips("1001")).toBe("01001");
    expect(padFips("abc")).toBe("");
  });
  it("throws a plain message when a column is missing", () => {
    expect(() => findColumns(["a", "b"], { fips: ["fips_code"] })).toThrow(/not found/);
  });
  it("computes peak, customer-hours and hours at 10% or more", () => {
    const result = Object.fromEntries(summarize(rows, win, customers).map((row) => [row.fips, row]));
    expect(result["01001"]).toMatchObject({ peakCustomersOut: 300, customerHoursOut: 113, peakShare: 0.3, hoursAtLeast10Pct: 0.5 });
    expect(result["01003"]).toMatchObject({ peakCustomersOut: 150, peakShare: 0.075, hoursAtLeast10Pct: 0 });
  });
  it("ignores rows outside the window", () => {
    expect(summarize(rows, win, customers).find((row) => row.fips === "01005")?.peakCustomersOut).toBe(40);
  });
  it("reports raw counts only (nulls) when there is no customer count", () => {
    const row = summarize(rows, win, null).find((r) => r.fips === "01001")!;
    expect(row).toMatchObject({ peakCustomersOut: 300, peakShare: null, hoursAtLeast10Pct: null });
  });
  it("counts counties over a share and says how many had data", () => {
    const result = summarize(rows, win, customers);
    expect(countOverShare(result, ["01001", "01003", "01005", "01007"], 0.1)).toEqual({ over: 1, withData: 2, total: 4 });
  });
  it("uses first and last snapshot as the window", () => {
    expect(stormWindow({ steps: [{ asOf: "2021-02-13T00:00:00Z" }, { asOf: "2021-02-20T18:00:00Z" }] })).toEqual({ startIso: "2021-02-13T00:00:00Z", endIso: "2021-02-20T18:00:00Z" });
  });
  it("does not round a 9.96% peak up to 10%", () => {
    const near = [{ fips: "01001", customersOut: 996, time: "2021-02-15T00:00:00Z" }];
    const result = summarize(near, win, new Map([["01001", 10000]]));
    expect(result[0]!.hoursAtLeast10Pct).toBe(0);
    expect(countOverShare(result, ["01001"], 0.1).over).toBe(0);
  });
  it("counts a repeated snapshot once (overlapping files)", () => {
    const twice = [...rows, ...rows];
    expect(summarize(twice, win, customers).find((row) => row.fips === "01001")?.customerHoursOut).toBe(113);
  });
  it("rejects empty counts and unknown time formats instead of guessing", () => {
    expect(parseOutageRow(splitCsvLine("1001,A,T,,2021-02-15 00:00:00"), cols)).toBeNull();
    expect(parseTime("2021-02-15T00:00:00+00:00")).toBeNull();
    expect(parseTime("2021-02-15")).toBeNull();
    expect(parseTime("2021-02-15 06:30")).toBe("2021-02-15T06:30:00Z");
  });
});

import { bucketOf, stepSeries } from "../../bench/eaglei/compute";

describe("EAGLE-I step series", () => {
  const steps = ["2021-02-15T00:00:00.000Z", "2021-02-15T06:00:00.000Z", "2021-02-15T12:00:00.000Z"];
  const at = (fips: string, out: number, time: string) => ({ fips, customersOut: out, time });
  it("puts shares in the four buckets", () => {
    expect(bucketOf(0.0099)).toBe("1");
    expect(bucketOf(0.01)).toBe("2");
    expect(bucketOf(0.1)).toBe("3");
    expect(bucketOf(0.5)).toBe("4");
    expect(bucketOf(3)).toBe("4");
  });
  it("uses the peak in the 6 hours ending at each step, and 0 for a step with no row", () => {
    const series = stepSeries(
      [at("01001", 10, "2021-02-15T00:00:00Z"), at("01001", 120, "2021-02-15T03:00:00Z"), at("01001", 900, "2021-02-15T06:00:00Z"), at("01001", 5, "2021-02-15T06:15:00Z")],
      steps,
      new Map([["01001", 1000]]),
    );
    expect(series["01001"]).toBe("241");
  });
  it("leaves out counties with no customer count", () => {
    expect(stepSeries([at("01005", 40, "2021-02-15T00:00:00Z")], steps, new Map())).toEqual({});
  });
});
