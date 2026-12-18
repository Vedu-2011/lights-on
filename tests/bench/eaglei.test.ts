import { describe, expect, it } from "vitest";
import { countOverShare, findColumns, padFips, parseOutageRow, splitCsvLine, stormWindow, summarize } from "../../bench/eaglei/compute";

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
});
