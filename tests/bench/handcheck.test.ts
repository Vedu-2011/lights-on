import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Minimal CSV reader: handles quoted fields with doubled quotes.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

describe("40-home hand check", () => {
  const [, ...rows] = parseCsv(readFileSync("bench/handcheck-40.csv", "utf8"));

  it("lists 40 distinct homes", () => {
    expect(rows).toHaveLength(40);
    expect(new Set(rows.map((r) => r[0])).size).toBe(40);
  });

  it("app and raw CMS columns agree for every home", () => {
    for (const [ccn, ours, cms] of rows) {
      expect(JSON.parse(ours), `home ${ccn}`).toEqual(JSON.parse(cms));
    }
  });

  it("the app column still equals what public-data serves for these homes", () => {
    const homes: { ccn: string; state: string }[] = JSON.parse(readFileSync("public-data/homes.json", "utf8"));
    const stateOf = new Map(homes.map((h) => [h.ccn, h.state]));
    const key = (c: { tag: string; surveyDate?: string; date?: string; correctionDate?: string | null; corrected: boolean; correctionStatus: string }) =>
      [c.tag, c.surveyDate ?? c.date, c.correctionDate ?? "", c.corrected, c.correctionStatus].join("|");
    for (const [ccn, ours] of rows) {
      const state = stateOf.get(ccn);
      expect(state, `home ${ccn}`).toBeDefined();
      const served = JSON.parse(readFileSync(`public-data/citations/${state}.json`, "utf8"))[ccn] ?? [];
      const powerTags = new Set(JSON.parse(ours).map((c: { tag: string }) => c.tag));
      const published = served.filter((c: { tag: string }) => powerTags.has(c.tag) || c.tag === "F0584");
      expect(published.map(key).sort(), `home ${ccn}`).toEqual(JSON.parse(ours).map(key).sort());
    }
  });

  it("every app citation carries its CMS correction status and a matching corrected flag", () => {
    const status = "Deficient, Provider has date of correction";
    for (const [ccn, ours] of rows) {
      for (const c of JSON.parse(ours)) {
        expect(c.correctionStatus, `home ${ccn}`).toBeTypeOf("string");
        expect(c.corrected, `home ${ccn}`).toBe(c.correctionStatus === status && Boolean(c.correctionDate));
      }
    }
  });

  it("leaves the Care Compare column blank for a person to fill", () => {
    expect(rows.every((r) => (r[3] ?? "") === "")).toBe(true);
  });
});
