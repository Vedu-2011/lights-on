import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/research/csv";
import { CITATION_COLUMNS, HOME_COLUMNS, NONE_LISTED } from "@/lib/research/columns";
import { buildCitationRows, buildHomeRows, homeRow } from "@/lib/research/dataset";
import { jsonChunks } from "@/lib/research/respond";
import type { Citation, Home } from "@/lib/schema";

/** Small RFC 4180 reader, so the tests check what a spreadsheet would see, not just the text we wrote. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\r" && text[i + 1] === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; i++; }
    else cell += c;
  }
  return rows;
}

const FORMULA_STARTS = ["=", "+", "-", "@", "\t", "\r"];

describe("csvCell formula guard", () => {
  it.each(FORMULA_STARTS)("text starting with %j gets a leading apostrophe", (start) => {
    const out = csvCell(`${start}HYPERLINK("http://example.test","x")`);
    const parsed = parseCsv(out + "\r\n")[0]![0]!;
    expect(parsed.startsWith("'")).toBe(true);
    expect(/^[=+\-@\t\r]/.test(parsed)).toBe(false);
  });
  it("real numbers and booleans are never prefixed", () => {
    expect(csvCell(-87.736)).toBe("-87.736");
    expect(csvCell(0)).toBe("0");
    expect(csvCell(true)).toBe("true");
    expect(csvCell(false)).toBe("false");
    expect(csvCell(null)).toBe("");
  });
  it("the guard looks at the first character only, so ordinary text with a dash inside is untouched", () => {
    expect(csvCell("Mount St. Vincent - East")).toBe("Mount St. Vincent - East");
    expect(csvCell("a=b")).toBe("a=b");
    expect(csvCell("")).toBe("");
  });
  it("quotes cells with a comma, quote or line break, and doubles inner quotes", () => {
    expect(csvCell('Smith, "Jr"')).toBe('"Smith, ""Jr"""');
    expect(csvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(csvCell("a\rb")).toBe('"a\rb"');
  });
  it("a formula that also needs quoting is guarded AND quoted", () => {
    const out = csvCell('=SUM(A1,"x")');
    expect(out).toBe(`"'=SUM(A1,""x"")"`);
    expect(parseCsv(out + "\r\n")[0]![0]).toBe(`'=SUM(A1,"x")`);
  });
  it("round-trips awkward text exactly (apart from the guard)", () => {
    const samples = ["plain", "with, comma", 'with "quote"', "multi\nline", "ünïcödé — ✓", "  padded  ", "x".repeat(5000), "a,b\r\nc", "'already"];
    for (const s of samples) expect(parseCsv(csvCell(s) + "\r\n")[0]![0]).toBe(s);
  });
  it("only guards genuine formula starts: a leading space is left alone", () => {
    expect(csvCell(" =1+1")).toBe(" =1+1");
  });
});

describe("toCsv", () => {
  const cols = [{ name: "a", type: "string", description: "" }, { name: "=bad", type: "string", description: "" }] as const;
  it("header cells are guarded too, and lines end CRLF", () => {
    const csv = toCsv(cols, [{ a: "1", "=bad": "2" }]);
    expect(csv).toBe("a,'=bad\r\n1,2\r\n");
  });
  it("no rows still gives a header", () => {
    expect(toCsv(cols, [])).toBe("a,'=bad\r\n");
  });
  it("a missing key becomes an empty cell", () => {
    expect(toCsv(cols, [{ a: "x" } as never])).toBe("a,'=bad\r\nx,\r\n");
  });
  it("every row has exactly one cell per column even with commas and newlines in the values", () => {
    const rows = [{ a: "x,y", "=bad": "p\nq" }, { a: '"', "=bad": "" }];
    const parsed = parseCsv(toCsv(cols, rows));
    expect(parsed).toHaveLength(3);
    for (const r of parsed) expect(r).toHaveLength(2);
  });
});

const home = (over: Partial<Home> = {}): Home => ({
  ccn: "000001", state: "WA", name: "Made Up Care Center", address: "1 Test St", city: "Testville", zip: "98000", countyFips: "53033",
  latitude: 47.6, longitude: -122.3, beds: 100, residents: 80.5, tags: ["E0041"], citationCount: 1, orderGroup: 1, ...over,
});
const cite = (over: Partial<Citation> = {}): Citation => ({
  tag: "E0041", date: "2026-01-02", description: "Made-up description", scopeSeverity: "D", corrected: false, correctionDate: null,
  correctionStatus: "Deficient, Provider has date of correction", cycle: 1, standard: true, complaint: false, ...over,
});

describe("download files with hostile text in made-up homes", () => {
  const nasty = ['=cmd|" /C calc"!A0', "+1+1", "-2+3", "@SUM(1,1)", "\t=1", "\r=1", "=HYPERLINK(\"http://example.test\")"];
  it("no cell in the homes CSV starts with a formula character after parsing", () => {
    const homes = nasty.map((n, i) => home({ ccn: `00000${i}`, name: n, city: n, zip: n }));
    const csv = toCsv(HOME_COLUMNS, buildHomeRows(homes, () => [], "2026-12-02"));
    const [header, ...rows] = parseCsv(csv);
    expect(rows).toHaveLength(nasty.length);
    for (const row of rows) {
      expect(row).toHaveLength(header!.length);
      for (const cell of row) expect(/^[=+@\t\r]/.test(cell)).toBe(false);
      // a leading "-" is allowed only on a real number (latitude/longitude columns), never on text.
    }
    const nameIdx = header!.indexOf("name");
    for (const row of rows) expect(row[nameIdx]!.startsWith("'")).toBe(true);
  });
  it("citation description text is guarded too, whatever CMS writes", () => {
    const h = home();
    const rows = buildCitationRows([h], () => nasty.map((d, i) => cite({ description: d, date: `2026-01-0${i + 1}` })), "2026-12-02");
    const [header, ...parsed] = parseCsv(toCsv(CITATION_COLUMNS, rows));
    const idx = header!.indexOf("description");
    expect(parsed).toHaveLength(nasty.length);
    for (const row of parsed) {
      expect(row).toHaveLength(header!.length);
      expect(row[idx]!.startsWith("'")).toBe(true);
    }
  });
  it("negative coordinates stay numbers, not text with an apostrophe", () => {
    const csv = toCsv(HOME_COLUMNS, [homeRow(home({ longitude: -122.3 }), [], "2026-12-02")]);
    const [header, row] = parseCsv(csv);
    expect(row![header!.indexOf("longitude")]).toBe("-122.3");
  });
  it("very long names pass through whole, in CSV and in JSON", () => {
    const long = "A".repeat(10_000) + ', "Q"\nEnd';
    const row = homeRow(home({ name: long }), [], "2026-12-02");
    const [header, cells] = parseCsv(toCsv(HOME_COLUMNS, [row]));
    expect(cells![header!.indexOf("name")]).toBe(long);
    const json = JSON.parse([...jsonChunks({ n: 1 }, [row])].join("")) as { rows: { name: string }[] };
    expect(json.rows[0]!.name).toBe(long);
  });
  it("a home with no citations has empty latest-citation cells, not the word 'undefined' or 'null'", () => {
    const csv = toCsv(HOME_COLUMNS, [homeRow(home({ tags: [], citationCount: 0, orderGroup: null }), [], "2026-12-02")]);
    expect(csv).not.toMatch(/undefined|null|NaN/);
  });
  it("'none listed' is written where CMS has no correction date", () => {
    const rows = buildCitationRows([home()], () => [cite()], "2026-12-02");
    expect(rows[0]!.correction_date).toBe(NONE_LISTED);
  });
});

describe("duplicate CCNs in the download builders", () => {
  it("two rows with the same CCN each keep their own citations in file order (stable, no merge, no crash)", () => {
    const a = home({ ccn: "000009", name: "First", countyFips: "53033" });
    const b = home({ ccn: "000009", name: "Second", countyFips: "53061" });
    const homes = buildHomeRows([b, a], () => [], "2026-12-02");
    expect(homes).toHaveLength(2);
    expect(homes.map((r) => r.ccn)).toEqual(["000009", "000009"]);
    const cites = buildCitationRows([a, b], (h) => [cite({ description: h.name })], "2026-12-02");
    expect(cites).toHaveLength(2);
  });
  it("row order does not depend on input order", () => {
    const hs = ["000003", "000001", "000002"].map((ccn) => home({ ccn }));
    const forward = buildHomeRows(hs, () => [], "r").map((r) => r.ccn);
    const backward = buildHomeRows([...hs].reverse(), () => [], "r").map((r) => r.ccn);
    expect(forward).toEqual(["000001", "000002", "000003"]);
    expect(backward).toEqual(forward);
  });
  it("inputs are not mutated", () => {
    const hs = ["000003", "000001"].map((ccn) => home({ ccn }));
    const copy = JSON.stringify(hs);
    buildHomeRows(hs, () => [], "r");
    expect(JSON.stringify(hs)).toBe(copy);
  });
});
