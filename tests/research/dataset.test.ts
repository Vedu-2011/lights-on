import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { CITATION_COLUMNS, HOME_COLUMNS, NONE_LISTED } from "@/lib/research/columns";
import { csvCell, toCsv } from "@/lib/research/csv";
import { jsonChunks } from "@/lib/research/respond";
import { rankHome } from "@/lib/data/rank";
import { loadHomes } from "@/lib/data/homes";
import { citationsFor } from "@/lib/data/citations";
import { correctionFlags, tierOf, buildCitationRows, buildHomeRows, buildMeta, loadCitationRows, loadHomeRows } from "@/lib/research/dataset";
import { dataSource } from "@/lib/data/files";
import type { Citation, Home } from "@/lib/schema";

const real = dataSource() === "real";

describe("real 2026-12-02 release", { timeout: 60_000 }, () => {
  it.skipIf(!real)("has one row per home and the headline counts", () => {
    const rows = loadHomeRows();
    expect(rows).toHaveLength(14681);
    expect(new Set(rows.map((r) => r.ccn)).size).toBe(14681);
    expect(rows.filter((r) => r.cited)).toHaveLength(1637);
    expect(rows.filter((r) => r.power_heat_citation_count > 0)).toHaveLength(6919);
    expect(rows.every((r) => r.cms_release === "2026-12-02")).toBe(true);
  });

  it.skipIf(!real)("has one row per citation, matching the homes file", () => {
    const homes = loadHomeRows();
    const cites = loadCitationRows();
    expect(cites).toHaveLength(11311);
    expect(cites.reduce((n, c) => n + (c.correction_date === NONE_LISTED ? 1 : 0), 0)).toBe(65);
    expect(homes.reduce((n, h) => n + h.power_heat_citation_count, 0)).toBe(cites.length);
    const perHome = new Map<string, number>();
    for (const c of cites) perHome.set(c.ccn, (perHome.get(c.ccn) ?? 0) + 1);
    for (const h of homes) expect(perHome.get(h.ccn) ?? 0).toBe(h.power_heat_citation_count);
  });

  it.skipIf(!real)("flags CMS's odd correction dates without changing them (155 before the survey, 16 after the release)", () => {
    const cites = loadCitationRows();
    expect(cites.filter((c) => c.correction_before_survey)).toHaveLength(155);
    const future = cites.filter((c) => c.correction_in_future);
    expect(future).toHaveLength(16);
    expect(future.filter((c) => c.correction_date >= "2027-01-01")).toHaveLength(12);
    expect(cites.every((c) => !(c.correction_before_survey && c.correction_in_future))).toBe(true);
    expect(cites.filter((c) => c.correction_date === NONE_LISTED).every((c) => !c.correction_before_survey && !c.correction_in_future)).toBe(true);
  });

  it.skipIf(!real)("Connecticut homes have an old county, every other state is empty", () => {
    const rows = loadHomeRows();
    const ct = rows.filter((r) => r.state === "CT");
    expect(ct).toHaveLength(190);
    expect(ct.every((r) => /^09(00[13579]|01[135])$/.test(r.old_county_fips))).toBe(true);
    expect(ct.every((r) => /^091[1-9]0$/.test(r.county_fips))).toBe(true);
    expect(rows.filter((r) => r.state !== "CT").every((r) => r.old_county_fips === "")).toBe(true);
  });

  it.skipIf(!real)("standard_surveys_in_window splits 286 / 2,574 / 11,821 homes (0 / 1 / 2 or more)", () => {
    const rows = loadHomeRows();
    const count = (n: number) => rows.filter((r) => r.standard_surveys_in_window === n).length;
    expect([count(0), count(1), count(2)]).toEqual([286, 2574, 11821]);
    expect(rows.filter((r) => r.standard_surveys_in_window === 1 && r.cited)).toHaveLength(146);
    expect(rows.filter((r) => r.standard_surveys_in_window === 2 && r.cited)).toHaveLength(1491);
  });

  it.skipIf(!real)("no cell starts with a formula character (so the CSV keeps CMS text unchanged)", () => {
    for (const r of loadHomeRows()) expect(/^[=+\-@\t\r]/.test(r.name)).toBe(false);
    for (const c of loadCitationRows()) expect(/^[=+\-@\t\r]/.test(c.description)).toBe(false);
  });
});

describe("columns stay stable", () => {
  it("home columns", () => {
    expect(HOME_COLUMNS.map((c) => c.name)).toEqual([
      "ccn", "state", "county_fips", "old_county_fips", "name", "city", "zip", "latitude", "longitude", "certified_beds", "avg_residents_per_day",
      "ownership_type", "ownership_group", "in_chain", "chain_id", "chain_facilities", "urban", "standard_surveys_in_window",
      "tags", "cited", "rank_tier", "power_heat_citation_count", "inspection_days_with_citation",
      "latest_citation_date", "latest_citation_tag", "latest_citation_correction_date", "cms_release",
    ]);
  });
  it("citation columns", () => {
    expect(CITATION_COLUMNS.map((c) => c.name)).toEqual([
      "ccn", "state", "county_fips", "tag", "tag_label", "cited_tag", "survey_date", "inspection_cycle", "scope_severity",
      "correction_date", "correction_before_survey", "correction_in_future", "cms_correction_status", "listed_as_corrected", "standard_survey", "complaint_survey", "description", "cms_release",
    ]);
  });
  it("docs/DATA-DICTIONARY.md names every column", () => {
    const doc = fs.readFileSync(path.join(process.cwd(), "docs/DATA-DICTIONARY.md"), "utf8");
    for (const c of [...HOME_COLUMNS, ...CITATION_COLUMNS]) expect(doc).toContain(`\`${c.name}\``);
  });
  it("csv header matches the column table", () => {
    const text = loadHomeRows().length ? toCsv(HOME_COLUMNS, buildHomeRows([], () => [], "x")) : "";
    expect(text.split("\r\n")[0]).toBe(HOME_COLUMNS.map((c) => c.name).join(","));
  });
});

// Made-up homes only.
const home = (over: Partial<Home>): Home => ({
  ccn: "999001", state: "ZZ", name: "MADE UP HOME, \"THE\" TEST", address: "1 Test Way", city: "Testville", zip: "00000",
  countyFips: "99001", latitude: null, longitude: null, beds: 50, residents: 40.5, tags: [], citationCount: 0, orderGroup: null, ...over,
});
const cite = (over: Partial<Citation>): Citation => ({
  tag: "K0918", date: "2025-01-10", description: "Made up text, with a comma", scopeSeverity: "F", corrected: true,
  correctionDate: "2025-02-01", correctionStatus: "Deficient, Provider has date of correction", cycle: 1, standard: true, complaint: false, ...over,
});

describe("row rules (made-up homes)", () => {
  const h1 = home({ ccn: "999002", tags: ["E0041", "K0918"], citationCount: 3 });
  const h2 = home({});
  const cites: Record<string, Citation[]> = {
    "999002": [
      cite({ tag: "K0918", date: "2025-06-01" }),
      cite({ tag: "E0041", date: "2025-06-01", correctionDate: null, corrected: false, correctionStatus: "Deficient, Provider has plan of correction" }),
      cite({ tag: "E0041", date: "2024-03-01", cycle: 2 }),
    ],
  };
  const citesOf = (h: Home) => cites[h.ccn] ?? [];

  it("sorts by CCN, one row per home", () => {
    const rows = buildHomeRows([h1, h2], citesOf, "2026-12-02");
    expect(rows.map((r) => r.ccn)).toEqual(["999001", "999002"]);
  });

  it("latest citation prefers E0041/E0015 on a tie and says 'none listed' for a missing correction date", () => {
    const [, r] = buildHomeRows([h1, h2], citesOf, "2026-12-02");
    expect(r.latest_citation_tag).toBe("E0041");
    expect(r.latest_citation_correction_date).toBe(NONE_LISTED);
    expect(r.cited).toBe(true);
    expect(r.inspection_days_with_citation).toBe(2);
    expect(r.rank_tier).toBe(1);
  });

  it("home rows carry the CMS covariates, and are empty when there are none", () => {
    const cov = { ownership: "For profit - Corporation", urban: true, chainId: "123", chainFacilities: 7, oldCountyFips: "09003", standardSurveysInWindow: 2 };
    const [a] = buildHomeRows([h2], citesOf, "2026-12-02", () => cov);
    expect(a).toMatchObject({ ownership_type: "For profit - Corporation", ownership_group: "for-profit", in_chain: true, chain_id: "123", chain_facilities: 7, urban: true, old_county_fips: "09003", standard_surveys_in_window: 2 });
    const [b] = buildHomeRows([h2], citesOf, "2026-12-02");
    expect(b).toMatchObject({ ownership_type: "", ownership_group: "", in_chain: null, chain_id: "", chain_facilities: null, urban: null, old_county_fips: "", standard_surveys_in_window: null });
  });

  it("a home with no citations has empty citation columns and tier 5", () => {
    const [r] = buildHomeRows([h2], citesOf, "2026-12-02");
    expect(r).toMatchObject({ latest_citation_date: null, latest_citation_tag: null, latest_citation_correction_date: null, cited: false, rank_tier: 5 });
  });

  it("citation rows carry the home's keys and flags", () => {
    const rows = buildCitationRows([h1, h2], citesOf, "2026-12-02");
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ ccn: "999002", tag: "E0041", cited_tag: true, correction_date: NONE_LISTED, listed_as_corrected: false });
    expect(rows[2].survey_date).toBe("2024-03-01");
  });

  it("flags a correction date before the survey, and one after the release", () => {
    expect(correctionFlags("2025-06-01", "2025-05-01", "2026-12-02")).toEqual({ before: true, future: false });
    expect(correctionFlags("2025-06-01", "2025-06-01", "2026-12-02")).toEqual({ before: false, future: false });
    expect(correctionFlags("2025-06-01", "2026-12-02", "2026-12-02")).toEqual({ before: false, future: false });
    expect(correctionFlags("2025-06-01", "2026-12-03", "2026-12-02")).toEqual({ before: false, future: true });
    expect(correctionFlags("2025-06-01", null, "2026-12-02")).toEqual({ before: false, future: false });
    const rows = buildCitationRows([home({ ccn: "999003", citationCount: 2 })], () => [
      cite({ date: "2025-06-01", correctionDate: "2025-05-01" }),
      cite({ date: "2025-07-01", correctionDate: "2027-01-09" }),
    ], "2026-12-02");
    expect(rows.map((r) => [r.correction_before_survey, r.correction_in_future])).toEqual([[false, true], [true, false]]);
  });

  it("csv quotes commas, quotes and guards formulas", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvCell(null)).toBe("");
    expect(csvCell(-87.736)).toBe("-87.736");
    expect(csvCell(false)).toBe("false");
    const text = toCsv(HOME_COLUMNS, buildHomeRows([h2], citesOf, "2026-12-02"));
    expect(text).toContain('"MADE UP HOME, ""THE"" TEST"');
    expect(text.endsWith("\r\n")).toBe(true);
  });
});

describe("meta", () => {
  it.skipIf(!real)("carries version, release, window and sources", () => {
    const m = buildMeta("homes", 14681, new Date("2026-12-18T00:00:00Z"));
    expect(m).toMatchObject({
      datasetVersion: "2026-12-02.3", cmsRelease: "2026-12-02", generatedAt: "2026-12-18T00:00:00.000Z", rows: 14681,
      window: { from: "2023-12-02", through: "2026-12-02" },
    });
    expect(m.sources.map((s) => s.id)).toEqual(["4pq5-n9py", "ifjz-ge4w", "r5ix-sfxw"]);
    expect(m.columns).toHaveLength(HOME_COLUMNS.length);
  });
});

describe("rank tiers (real release)", { timeout: 60_000 }, () => {
  it.skipIf(!real)("tier counts match the dictionary and add up to every home", () => {
    const tiers = new Map<number, number>();
    for (const r of loadHomeRows()) tiers.set(r.rank_tier, (tiers.get(r.rank_tier) ?? 0) + 1);
    expect([...tiers.entries()].sort()).toEqual([[1, 13], [2, 49], [3, 1624], [4, 5233], [5, 7762]]);
  });

  it.skipIf(!real)("the local tier function agrees with lib/data/rank.ts for every home", () => {
    const bad = loadHomes().filter((h) => {
      const cites = citationsFor(h);
      return tierOf(h, cites) !== rankHome(h, cites).tier;
    });
    expect(bad.map((h) => h.ccn)).toEqual([]);
  });
});

describe("json stream and csv round trip", () => {
  it("jsonChunks joins into valid JSON with every row, across chunk edges", () => {
    const rows = Array.from({ length: 1203 }, (_, i) => ({ i, t: `a,"b"${i}` }));
    const parsed = JSON.parse([...jsonChunks({ v: 1 }, rows)].join(""));
    expect(parsed.meta).toEqual({ v: 1 });
    expect(parsed.rows).toEqual(rows);
    expect(JSON.parse([...jsonChunks({}, [])].join("")).rows).toEqual([]);
  });

  it("csv text parses back to the same cells (quotes, commas, newlines)", () => {
    const rows = [{ a: 'x,"y"', b: "line1\nline2", c: -1.5, d: null, e: true }];
    const cols = ["a", "b", "c", "d", "e"].map((name) => ({ name, type: "string" as const, description: "" }));
    const text = toCsv(cols, rows);
    const out: string[][] = [[]];
    let cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { out[out.length - 1].push(cell); cell = ""; }
      else if (ch === "\r") continue;
      else if (ch === "\n") { out[out.length - 1].push(cell); cell = ""; out.push([]); }
      else cell += ch;
    }
    expect(out[0]).toEqual(["a", "b", "c", "d", "e"]);
    expect(out[1]).toEqual(['x,"y"', "line1\nline2", "-1.5", "", "true"]);
  });
});
