import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { dataSource } from "@/lib/data/files";
import { loadCitationRows, loadHomeRows } from "@/lib/research/dataset";
import { NONE_LISTED } from "@/lib/research/columns";

const ROOT = path.resolve(__dirname, "../..");
const NOTEBOOK = path.join(ROOT, "notebooks", "lights-on-starter.ipynb");
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), "utf8");

type Cell = { cell_type: string; source: string[] | string; outputs?: { output_type: string }[]; execution_count?: number | null };
const cellText = (c: Cell) => (Array.isArray(c.source) ? c.source.join("") : c.source);

function notebook(): { cells: Cell[] } {
  return JSON.parse(fs.readFileSync(NOTEBOOK, "utf8"));
}

/** The EXPECTED = {...} block between the two marker comments (valid JSON on purpose). */
function expectedNumbers(): Record<string, number> {
  const code = notebook().cells.filter((c) => c.cell_type === "code").map(cellText).join("\n");
  const m = code.match(/# EXPECTED-NUMBERS-START\s*\nEXPECTED = (\{[\s\S]*?\})\s*\n# EXPECTED-NUMBERS-END/);
  if (!m) throw new Error("EXPECTED block not found in the notebook");
  return JSON.parse(m[1]);
}

const commas = (n: number) => n.toLocaleString("en-US");

describe("starter notebook: expected numbers match the project's own numbers", () => {
  const e = expectedNumbers();

  it("headline counts match public-data/findings.json", () => {
    const f = JSON.parse(read("public-data/findings.json"));
    expect(e.homes).toBe(f.data.homes);
    expect(e.cited_homes).toBe(f.data.citedHomes);
    const nv = f.data.states.find((s: { state: string }) => s.state === "NV");
    expect(e.nevada_cited).toBe(nv.cited);
    expect(e.nevada_homes).toBe(nv.homes);
  });

  it("counts match the data dictionary words", () => {
    const dd = read("docs/DATA-DICTIONARY.md");
    for (const n of [e.homes, e.citations, e.cited_homes, e.any_power_heat_homes]) expect(dd).toContain(commas(n));
    expect(dd).toContain(`${commas(e.any_homes_no_correction_date)} homes with a citation CMS lists no correction date for`);
    expect(dd).toContain(`${e.citations_no_correction_date} rows`);
  });

  it("finding wording matches docs/FINDINGS.md (states with no cited home, no correction date, Uri)", () => {
    const f = read("docs/FINDINGS.md");
    expect(f).toContain(`${e.states_50plus_with_zero_cited} states with 50+ homes`);
    expect(f).toContain(`${e.cited_homes_no_correction_date} nursing homes were cited`);
    expect(f).toContain(`${e.any_homes_no_correction_date} homes have some power or heat citation`);
    expect(f).toContain(`${e.uri_peak_10_percent_or_more} of the ${e.uri_texas_counties_with_cited_home} Texas counties`);
    expect(f).toContain(`${e.uri_peak_over_modeled_total} of the ${e.uri_peak_10_percent_or_more}`);
  });

  it("within-state numbers match the FACTS row", () => {
    const facts = read("docs/FACTS.md");
    expect(facts).toContain(
      `rate ratio ${e.within_state_ratio.toFixed(2)}, 95% interval ${e.within_state_ci_low.toFixed(2)}–${e.within_state_ci_high.toFixed(2)}`,
    );
    expect(facts).toContain(`over ${e.within_state_states} states`);
    expect(facts).toContain(`higher in ${e.within_state_higher}, lower in ${e.within_state_lower}, equal in ${e.within_state_equal}`);
    expect(e.within_state_higher + e.within_state_lower + e.within_state_equal).toBe(e.within_state_states);
  });

  it.skipIf(dataSource() !== "real")("counts match the dataset the site serves (loadHomeRows / loadCitationRows)", () => {
    const homes = loadHomeRows();
    const cites = loadCitationRows();
    expect(homes).toHaveLength(e.homes);
    expect(homes.filter((h) => h.cited)).toHaveLength(e.cited_homes);
    expect(homes.filter((h) => h.power_heat_citation_count > 0)).toHaveLength(e.any_power_heat_homes);
    expect(cites).toHaveLength(e.citations);
    const noDate = cites.filter((c) => c.correction_date === NONE_LISTED);
    expect(noDate).toHaveLength(e.citations_no_correction_date);
    expect(new Set(noDate.map((c) => c.ccn)).size).toBe(e.any_homes_no_correction_date);
    expect(new Set(noDate.filter((c) => c.cited_tag).map((c) => c.ccn)).size).toBe(e.cited_homes_no_correction_date);
    const nv = homes.filter((h) => h.state === "NV");
    expect(nv).toHaveLength(e.nevada_homes);
    expect(nv.filter((h) => h.cited)).toHaveLength(e.nevada_cited);
  }, 60_000);
});

describe("starter notebook: file is saved with outputs and in the site's words", () => {
  const nb = notebook();
  const code = nb.cells.filter((c) => c.cell_type === "code");

  it("every code cell was run and no cell ended in an error", () => {
    expect(code.length).toBeGreaterThan(8);
    for (const c of code) {
      expect(c.execution_count).not.toBeNull();
      expect((c.outputs ?? []).some((o) => o.output_type === "error")).toBe(false);
    }
  });

  it("the last check cell says every number matched", () => {
    const last = JSON.stringify(code[code.length - 1].outputs);
    const total = Object.keys(expectedNumbers()).length;
    expect(last).toMatch(new RegExp(`${total} of ${total} checks matched`));
  });

  it("does not use the banned words", () => {
    const all = nb.cells.map(cellText).join("\n").toLowerCase();
    expect(all).not.toMatch(/\bunsafe\b|\bdangerous\b/);
  });

  it("does not print a home's name, address or phone in the saved outputs", () => {
    type Out = { text?: string[] | string; data?: Record<string, string[] | string> };
    const flat = (v: string[] | string | undefined) => (Array.isArray(v) ? v.join("") : (v ?? ""));
    const text = code
      .flatMap((c) => (c.outputs ?? []) as Out[])
      .map((o) => flat(o.text) + Object.entries(o.data ?? {}).filter(([k]) => k !== "image/png").map(([, v]) => flat(v)).join(" "))
      .join("\n");
    expect(text.length).toBeGreaterThan(500);
    expect(text).not.toMatch(/\bname\b|\baddress\b|\bphone\b|\(\d{3}\)\s?\d{3}-\d{4}/i);
  });

  it("README names the notebook and the data version", () => {
    const readme = read("notebooks/README.md");
    expect(readme).toContain("lights-on-starter.ipynb");
    expect(readme).toContain("2026-12-02");
  });
});
