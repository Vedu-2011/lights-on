import { describe, expect, test } from "vitest";
import { CSV_HEAD, tagLines, toCsv, toRow, type ResponderList } from "@/components/storm/responders";
import type { Citation, CountyAlert, Home } from "@/lib/schema";

// Made-up home and citations only (rules: no real homes in tests).
const home = (over: Partial<Home> = {}): Home => ({
  ccn: "999001",
  state: "WA",
  name: "MADE UP  HAVEN OF THE PINES",
  address: "1  TEST ROAD",
  city: "SAMPLE TOWN",
  zip: "00001",
  countyFips: "53033",
  latitude: null,
  longitude: null,
  beds: 120,
  residents: 108.3,
  tags: ["E0041", "K0918"],
  citationCount: 3,
  orderGroup: 1,
  phone: "2065550100",
  ...over,
});

const cite = (over: Partial<Citation>): Citation => ({
  tag: "K0918",
  date: "2025-03-04",
  description: "made up",
  scopeSeverity: "D",
  corrected: true,
  correctionDate: "2025-04-01",
  correctionStatus: "Deficient, Provider has date of correction",
  cycle: 1,
  standard: true,
  complaint: false,
  ...over,
});

const CITES = [
  cite({ tag: "E0041", date: "2025-06-10", corrected: false, correctionDate: null, correctionStatus: "Deficient" }),
  cite({ tag: "K0918", date: "2024-01-02" }),
  cite({ tag: "K0918", date: "2025-03-04" }),
];

const ALERT: CountyAlert = { fips: "53033", events: ["Winter Storm Warning"], headline: "Winter Storm Warning", expires: "2026-12-18T05:00:00Z" };

const list = (rows = [toRow(home(), CITES, ALERT)]): ResponderList => ({
  rows,
  scope: "x",
  asOf: null,
  source: "sample",
  sample: true,
  counts: { cited: 1, any: 1 },
  alertedCounties: [],
  unknownCounty: false,
});

describe("toRow", () => {
  const r = toRow(home(), CITES, ALERT);
  test("cleans CMS names: one space, title case", () => {
    expect(r.name).toBe("Made Up Haven of the Pines");
    expect(r.address).toBe("1 Test Road");
    expect(r.city).toBe("Sample Town");
  });
  test("whole residents, formatted phone, tel link", () => {
    expect(r.residents).toBe(108);
    expect(r.phone).toBe("(206) 555-0100");
    expect(r.tel).toBe("tel:+12065550100");
  });
  test("cited only for E0041/E0015, with a plain reason", () => {
    expect(r.cited).toBe(true);
    expect(r.reason).toBe("Cited for emergency power, no correction date listed");
    expect(toRow(home({ tags: ["K0918"], orderGroup: 5 }), CITES.slice(1), null).cited).toBe(false);
  });
  test("rank: chip and the one citation that set the order", () => {
    expect(r.chip).toBe("Cited for emergency power or supplies");
    expect(r.setBy).toMatchObject({ tag: "E0041", date: "Jun 10, 2025", fix: "No correction date listed" });
    const repeat = toRow(home({ tags: ["K0918"], orderGroup: 2 }), [CITES[1]!, { ...CITES[2]!, cycle: 2 }], null);
    expect(repeat.chip).toBe("Other power or emergency-supply citation");
    expect(repeat.setBy).toMatchObject({ tag: "K0918", date: "Mar 4, 2025" });
    expect(repeat.reason).toMatch(/^Repeat: citation for generator testing in 2 inspections/);
  });
  test("Care Compare link and alert end", () => {
    expect(r.careCompare).toBe("https://www.medicare.gov/care-compare/inspections/nursing-home/999001/fire?state=WA");
    expect(r.alert?.words).toBe("Winter Storm Warning");
    expect(r.alert?.ends).toMatch(/PT$/);
  });
  test("ordinals stay lower case", () => {
    expect(toRow(home({ address: "4831 35TH AVENUE SW", name: "MADE UP 1ST HOME" }), CITES, null)).toMatchObject({
      address: "4831 35th Avenue SW",
      name: "Made Up 1st Home",
    });
  });
  test("no phone stays empty", () => {
    expect(toRow(home({ phone: null }), CITES, null).phone).toBeNull();
  });
});

describe("tagLines", () => {
  test("newest citation per tag, cited tags first, plain labels and fix words", () => {
    const lines = tagLines(CITES);
    expect(lines.map((l) => l.tag)).toEqual(["E0041", "K0918"]);
    expect(lines[0]).toMatchObject({ label: "Emergency power", cited: true, fix: "No correction date listed" });
    expect(lines[1]).toMatchObject({ label: "Generator testing", date: "Mar 4, 2025", fix: "CMS lists it as corrected on Apr 1, 2025" });
    expect(lines.some((l) => /still open|not fixed/i.test(l.fix))).toBe(false);
  });
});

describe("toCsv", () => {
  test("has the header and one row per home", () => {
    const [head, row, end] = toCsv(list()).split("\r\n");
    expect(head.split(",").length).toBe(CSV_HEAD.length);
    expect(
      row.startsWith('1,"Cited for emergency power, no correction date listed","Emergency power (Jun 10, 2025): No correction date listed",Made Up Haven of the Pines,(206) 555-0100,'),
    ).toBe(true);
    expect(row).toContain(",108,Yes,");
    expect(row).not.toContain("K0918 ");
    expect(row.endsWith(",999001,https://www.medicare.gov/care-compare/inspections/nursing-home/999001/fire?state=WA,,")).toBe(true);
    expect(end).toBe("");
  });
  test("shows the severity letter and standard-or-complaint of the citation that set the order", () => {
    const rows = toCsv(list()).split("\r\n");
    expect(rows[0]).toContain("Severity letter (citation that set the order),Standard or complaint (that citation)");
    expect(rows[1]).toContain(",D,standard inspection,");
    const complaint = toRow(home(), [cite({ tag: "E0041", scopeSeverity: "G", standard: false, complaint: true })], ALERT);
    expect(complaint.setBy).toMatchObject({ severity: "G", source: "complaint investigation" });
    expect(toCsv(list([complaint])).split("\r\n")[1]).toContain(",G,complaint investigation,");
  });
  test("quotes commas and doubles quotes", () => {
    const r = { ...toRow(home(), CITES, ALERT), name: 'Made, "Up" Home' };
    expect(toCsv(list([r]))).toContain('"Made, ""Up"" Home"');
  });
  test("neutralizes spreadsheet formulas", () => {
    const r = { ...toRow(home(), CITES, ALERT), name: "=SUM(A1)" };
    expect(toCsv(list([r]))).toContain("'=SUM(A1)");
    const spaced = { ...r, name: " =SUM(A1)" };
    expect(toCsv(list([spaced]))).toContain("' =SUM(A1)");
  });
});
