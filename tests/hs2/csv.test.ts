import { describe, expect, test } from "vitest";
import { toCsv, type ResponderList } from "@/components/storm/responders";

const list = (name: string): ResponderList => ({
  rows: [{ county: "Test County, ZZ", home: { ccn: "999001", state: "ZZ", name, address: "1 Road", city: "Town", zip: "00001", countyFips: "99001", latitude: null, longitude: null, beds: 10, residents: null, tags: ["E0041", "K0918"], citationCount: 2, orderGroup: 2 } }],
  scope: "x", asOf: null, source: "sample", sample: true, alertedCounties: [], unknownCounty: false,
});

describe("toCsv", () => {
  test("quotes commas and doubles quotes", () => {
    expect(toCsv(list('Made, "Up" Home'))).toContain('"Made, ""Up"" Home"');
  });
  test("neutralizes spreadsheet formulas", () => {
    expect(toCsv(list("=SUM(A1)"))).toContain("'=SUM(A1)");
  });
  test("has blank called and notes columns", () => {
    const row = toCsv(list("Plain Home")).split("\r\n")[1];
    expect(row.endsWith(",E0041 K0918,,")).toBe(true);
  });
});
