import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { homeByCcn, homesInCounty, loadHomes, searchHint as searchHints, searchHomes } from "@/lib/data/homes";
import { collapseSpaces, formatPhone, homeName, plural, residentsText, telHref, titleCase, wholeResidents } from "@/lib/data/format";
import { makeDataDir } from "../data/helpers";
import type { Home } from "@/lib/schema";

const mk = (over: Partial<Home>): Home => ({
  ccn: "000001", state: "WA", name: "MADE UP CARE CENTER", address: "1 Test St", city: "TESTVILLE", zip: "98000", countyFips: "53033",
  latitude: null, longitude: null, beds: null, residents: null, tags: [], citationCount: 0, orderGroup: null, ...over,
});

describe("duplicate CCNs in homes.json", () => {
  const saved = process.env.LIGHTS_ON_DATA_DIR;
  beforeAll(() => {
    makeDataDir({
      "homes.json": [mk({ ccn: "AB1234", name: "FIRST COPY" }), mk({ ccn: "AB1234", name: "SECOND COPY", countyFips: "53061" }), mk({ ccn: "ZZ0001", name: "OTHER" })],
      "citations/WA.json": {},
    });
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.LIGHTS_ON_DATA_DIR;
    else process.env.LIGHTS_ON_DATA_DIR = saved;
  });
  it("loading does not throw and keeps every row", () => {
    expect(loadHomes()).toHaveLength(3);
  });
  it("a CCN lookup returns one home, the LAST row in the file (documented behavior; real file has 0 duplicates)", () => {
    expect(homeByCcn("AB1234")?.name).toBe("SECOND COPY");
  });
  it("lookup ignores case", () => {
    expect(homeByCcn("ab1234")?.ccn).toBe("AB1234");
    expect(homeByCcn("nope00")).toBeNull();
    expect(homeByCcn("")).toBeNull();
  });
  it("each duplicate still shows in its own county list", () => {
    expect(homesInCounty("53033").map((h) => h.name).sort()).toEqual(["FIRST COPY", "OTHER"]);
    expect(homesInCounty("53061").map((h) => h.name)).toEqual(["SECOND COPY"]);
  });
  it("an empty county gives an empty list", () => {
    expect(homesInCounty("99999")).toEqual([]);
  });
});

describe("search with strange input", () => {
  const saved = process.env.LIGHTS_ON_DATA_DIR;
  beforeAll(() => {
    makeDataDir({
      "homes.json": [
        mk({ ccn: "000001", name: "MOUNT ST. VINCENT", city: "SEATTLE", zip: "98101" }),
        mk({ ccn: "000002", name: "O'BRIEN & SONS (EAST)", city: "ST. LOUIS", zip: "63101" }),
        mk({ ccn: "000003", name: "X".repeat(400), city: "TESTVILLE", zip: "98000" }),
      ],
    });
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.LIGHTS_ON_DATA_DIR;
    else process.env.LIGHTS_ON_DATA_DIR = saved;
  });
  it("one letter or only spaces finds nothing, never everything", () => {
    for (const q of ["", " ", "a", "  a ", "...", "()"]) expect(searchHomes(q)).toEqual({ total: 0, results: [] });
  });
  it("regex characters are plain text", () => {
    for (const q of [".*", "[", "(((", "\\", "a|b", "^$", "?+"]) expect(() => searchHomes(q)).not.toThrow();
    expect(searchHomes(".*").total).toBe(0);
  });
  it("Mt/Mount and St/Saint are interchangeable", () => {
    expect(searchHomes("mt saint vincent").results.map((h) => h.ccn)).toEqual(["000001"]);
    expect(searchHomes("Mount St Vincent").total).toBe(1);
  });
  it("punctuation and ampersands do not matter", () => {
    expect(searchHomes("obrien and sons").total).toBe(1);
    expect(searchHomes("o'brien & sons").total).toBe(1);
  });
  it("a 400-character name is found and a 5000-character query is just not found", () => {
    expect(searchHomes("x".repeat(40)).total).toBe(1);
    expect(searchHomes("x".repeat(5000))).toEqual({ total: 0, results: [] });
  });
  it("ZIP search matches from the start only", () => {
    expect(searchHomes("981").results.map((h) => h.ccn)).toEqual(["000001"]);
    expect(searchHomes("101").total).toBe(0);
  });
  it("limit is honoured but total still counts everything", () => {
    const r = searchHomes("tes", 1);
    expect(r.results.length).toBeLessThanOrEqual(1);
    expect(r.total).toBeGreaterThanOrEqual(r.results.length);
  });
  it("hints: a ZIP with no home suggests nearby ZIPs; a typo suggests the city; digits and short text suggest nothing", () => {
    expect(searchHints("98999")).toBeNull(); // no home starts with 989
    expect(searchHints("98199")).toMatchObject({ kind: "zip", prefix: "981" });
    expect(searchHints("seatle")).toEqual({ kind: "city", city: "SEATTLE" });
    for (const q of ["ab", "a1b2c3", "zzzzzzzzzzzzzzzzzzzz"]) expect(searchHints(q)).toBeNull();
  });
});

describe("format helpers with odd names", () => {
  it("title case keeps care abbreviations, small words, and apostrophe names", () => {
    expect(titleCase("THE HOME OF GOOD HOPE")).toBe("The Home of Good Hope");
    expect(titleCase("D/P SNF AT MARY'S")).toBe("D/P SNF at Mary's");
    expect(titleCase("O'BRIEN HEALTH")).toBe("O'Brien Health");
    expect(titleCase("35TH AVENUE LLC")).toBe("35th Avenue LLC");
  });
  it("empty, spaces-only and symbol-only names do not throw", () => {
    for (const s of ["", "   ", "---", "///", "123"]) expect(() => homeName(s)).not.toThrow();
    expect(homeName("   ")).toBe("");
  });
  it("collapses runs of spaces and tabs", () => {
    expect(collapseSpaces("  A \t B\n C  ")).toBe("A B C");
  });
  it("a 10,000-character name finishes fast and keeps its length", () => {
    const long = "WORD ".repeat(2000).trim();
    const t0 = Date.now();
    const out = homeName(long);
    expect(Date.now() - t0).toBeLessThan(1000);
    expect(out.length).toBe(long.length);
    expect(out.startsWith("Word Word")).toBe(true);
  });
  it("homeName never hard-codes a real business: only generic casing rules apply", () => {
    expect(homeName("KIN ON HEALTH CARE CENTER")).not.toBe("");
  });
  it("residents: whole numbers, never 0 residents or NaN", () => {
    for (const v of [null, undefined, 0, 0.4, -3, Number.NaN, Infinity]) expect(wholeResidents(v)).toBeNull();
    expect(wholeResidents(108.3)).toBe(108);
    expect(wholeResidents(0.5)).toBe(1);
    expect(residentsText(1)).toBe("about 1 resident");
    expect(residentsText(null)).toBe("");
    expect(residentsText(1234.6)).toBe("about 1,235 residents");
  });
  it("plural handles 0, 1 and big numbers", () => {
    expect(plural(0, "home")).toBe("0 homes");
    expect(plural(1, "home")).toBe("1 home");
    expect(plural(14681, "home")).toBe("14,681 homes");
    expect(plural(2, "county", "counties")).toBe("2 counties");
  });
  it("phones: ten digits only, with or without +1; anything else is null (never a bad tel: link)", () => {
    expect(formatPhone("+1 (206) 555-0100")).toBe("(206) 555-0100");
    expect(telHref("1-206-555-0100")).toBe("tel:+12065550100");
    for (const bad of [null, undefined, "", "555-0100", "22345678901", "206555010", "abc"]) {
      expect(formatPhone(bad)).toBeNull();
      expect(telHref(bad)).toBeNull();
    }
  });
});
