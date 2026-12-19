import { describe, expect, it } from "vitest";
import { findHomes, plainKey, toRow, type FindRowWire } from "@/components/find/search";
import { APPENDIX_Z_URL, BACKUP_QUESTIONS } from "@/components/find/backupQuestions";

// Made-up homes only.
const WIRE: FindRowWire[] = [
  ["990001", "Maple Grove Care Center", "Springfield", "OR", "97477", 1, "E0041", "2025-03-04"],
  ["990002", "Mount St. Anna Home", "Riverton", "WA", "98001", 0, "K0918", "2024-11-20"],
  ["990003", "Pines Rehab & Nursing", "Springfield", "OR", "97478", 0, "", ""],
  ["990004", "Lakeside Manor", "Maple Falls", "WA", "98244", 1, "E0015", "2025-06-01"],
];
const rows = WIRE.map(toRow);
const names = (q: string, limit = 50) => findHomes(rows, q, limit).rows.map((r) => r.name);

describe("findHomes", () => {
  it("returns nothing for a query shorter than 2 letters", () => {
    expect(findHomes(rows, "m", 10)).toEqual({ total: 0, rows: [] });
  });
  it("matches part of a home name, any case", () => {
    expect(names("PINES")).toEqual(["Pines Rehab & Nursing"]);
  });
  it("matches words in any order, each as the start of a word", () => {
    expect(names("care maple")).toEqual(["Maple Grove Care Center"]);
  });
  it("matches a city and puts the exact city first", () => {
    expect(names("maple")).toEqual(["Maple Grove Care Center", "Lakeside Manor"]);
    expect(names("springfield")).toEqual(["Maple Grove Care Center", "Pines Rehab & Nursing"]);
  });
  it("treats Mt and Mount, St and Saint the same", () => {
    expect(names("mt st anna")).toEqual(["Mount St. Anna Home"]);
    expect(names("mount saint anna")).toEqual(["Mount St. Anna Home"]);
  });
  it("matches ZIP codes from the start, 3 to 5 digits", () => {
    expect(names("974")).toEqual(["Maple Grove Care Center", "Pines Rehab & Nursing"]);
    expect(names("97478")).toEqual(["Pines Rehab & Nursing"]);
  });
  it("does not treat a 2-digit number as a ZIP", () => {
    expect(names("97")).toEqual([]);
  });
  it("counts all matches but returns only the limit", () => {
    const r = findHomes(rows, "springfield", 1);
    expect(r.total).toBe(2);
    expect(r.rows).toHaveLength(1);
  });
  it("carries the cited flag and the newest citation", () => {
    const [home] = findHomes(rows, "maple grove", 5).rows;
    expect(home.cited).toBe(true);
    expect(home.newestTag).toBe("E0041");
    expect(home.newestDate).toBe("2025-03-04");
    const [none] = findHomes(rows, "pines", 5).rows;
    expect(none.cited).toBe(false);
    expect(none.newestTag).toBeNull();
  });
  it("ignores punctuation in the query", () => {
    expect(plainKey("  Mt. St.  Anna's ")).toBe("mt st annas");
  });
});

describe("BACKUP_QUESTIONS", () => {
  it("ties every question to E0041 or E0015 and a rule section", () => {
    expect(BACKUP_QUESTIONS.length).toBeGreaterThanOrEqual(6);
    for (const q of BACKUP_QUESTIONS) {
      expect(["E0041", "E0015"]).toContain(q.tag);
      expect(q.section.length).toBeGreaterThan(0);
      expect(q.rule.length).toBeGreaterThan(40);
    }
  });
  it("never uses the banned words", () => {
    const all = JSON.stringify(BACKUP_QUESTIONS).toLowerCase();
    expect(all).not.toMatch(/unsafe|dangerous/);
  });
  it("links the CMS Appendix Z PDF", () => {
    expect(APPENDIX_Z_URL).toMatch(/^https:\/\/www\.cms\.gov\/.*som107ap_z_emergprep\.pdf$/);
  });
});
