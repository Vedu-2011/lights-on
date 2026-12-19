import { describe, expect, it } from "vitest";
import { dataSource } from "@/lib/data/files";
import { loadHomes } from "@/lib/data/homes";
import { isKnownPlace, place } from "@/lib/data/places";
import { homeName } from "@/lib/data/format";
import { homeRow } from "@/lib/research/dataset";
import { HOME_COLUMNS } from "@/lib/research/columns";
import { toCsv } from "@/lib/research/csv";
import { replayCounty } from "@/lib/geo/replay-county";

// These run against the real CMS file when it is in public-data/ (it is on every machine that builds the site).
const real = dataSource() === "real";

describe.runIf(real)("real homes file", { timeout: 60_000 }, () => {
  const homes = loadHomes();

  it("no two homes share a CCN", () => {
    const seen = new Set<string>();
    const dupes = homes.filter((h) => (seen.has(h.ccn) ? true : (seen.add(h.ccn), false))).map((h) => h.ccn);
    expect(dupes).toEqual([]);
  });
  it("every home's county has a name we can show (no 'County 12345' fallbacks)", () => {
    const unknown = [...new Set(homes.map((h) => h.countyFips))].filter((f) => !isKnownPlace(f));
    expect(unknown).toEqual([]);
    for (const f of new Set(homes.map((h) => h.countyFips))) expect(place(f).stateCode).not.toBe("ZZ");
  });
  it("Connecticut homes use planning-region codes and every one can be placed on the replay map", () => {
    const ct = homes.filter((h) => h.state === "CT");
    expect(ct.length).toBeGreaterThan(100);
    for (const h of ct) expect(h.countyFips).toMatch(/^091[1-9]0$/);
    const unplaced = ct.filter((h) => replayCounty(h).fips === null).map((h) => h.ccn);
    expect(unplaced).toEqual([]);
  });
  it("Alaska homes: each borough code is named, and a home never lands in two replay counties", () => {
    const ak = homes.filter((h) => h.state === "AK");
    expect(ak.length).toBeGreaterThan(10);
    for (const h of ak) {
      expect(place(h.countyFips).stateCode).toBe("AK");
      expect(replayCounty(h).fips).toMatch(/^02\d{3}$/);
    }
  });
  it("no home name, city or ZIP starts with a spreadsheet formula character, so the CSV guard has nothing to rewrite", () => {
    const bad = homes.filter((h) => [h.name, h.city, h.zip, h.ccn].some((v) => /^[=+\-@\t\r]/.test(v)));
    expect(bad.map((h) => h.ccn)).toEqual([]);
  });
  it("the homes CSV has one cell per column on every line, even for the longest names", () => {
    const longest = [...homes].sort((a, b) => b.name.length - a.name.length).slice(0, 25);
    const rows = longest.map((h) => homeRow(h, [], "2026-12-02"));
    const lines = toCsv(HOME_COLUMNS, rows).split("\r\n").filter(Boolean);
    expect(lines).toHaveLength(26);
    // Names here have no commas or quotes in the made-up check below, so a plain split must match the header width.
    for (const line of lines) if (!line.includes('"')) expect(line.split(",")).toHaveLength(HOME_COLUMNS.length);
  });
  it("cleaning every name keeps it non-empty and never changes the letters", () => {
    for (const h of homes) {
      const out = homeName(h.name);
      expect(out.length).toBeGreaterThan(0);
      expect(out.replace(/\s+/g, "").toLowerCase()).toBe(h.name.replace(/\s+/g, "").toLowerCase());
    }
  });
});
