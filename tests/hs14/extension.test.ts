import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Row = { date: string; label: string; tag: string; correction: string };
type Model = { kind: string; title: string; rows: Row[]; alert: string; note: string; link: string };
const core = createRequire(import.meta.url)("../../extension/core.js") as {
  parseCcn: (href: string) => string | null;
  panelModel: (ccn: string, result: unknown, tz?: string) => Model;
  tonightModel: (body: unknown, tz?: string) => Record<string, unknown>;
  findCounty: (q: string, counties: { fips: string; county: string; state: string }[]) => { fips: string; county: string } | null;
  callListUrl: (fips: string) => string;
  countyLine: (row: unknown, fips: string) => string;
};

const TZ = "America/Los_Angeles";
const data = (source = "live") => ({
  cms: { release: "2026-12-02", from: "2023-12-02", through: "2026-12-02" },
  alerts: { source, asOf: "2026-12-20T18:44:33.000Z" },
});
const county = { fips: "99001", county: "Madeup County", state: "ZZ", stateName: "Nowhere" };
const cite = (over: Record<string, unknown> = {}) => ({
  tag: "E0041",
  label: "Emergency power",
  countsInHeadline: true,
  inspected: "2026-06-12",
  correction: { corrected: false, date: null, cmsStatus: "x", words: "No correction date listed" },
  ...over,
});
const body = (over: Record<string, unknown> = {}) => ({
  data: data(),
  home: { ccn: "999999", county, inside: null },
  alert: null,
  citations: [],
  ...over,
});

describe("extension: CCN from the Care Compare address", () => {
  it("reads the id from the details page", () => {
    expect(core.parseCcn("https://www.medicare.gov/care-compare/details/nursing-home/335228?state=NY")).toBe("335228");
  });
  it("reads the id from the fire safety inspections page", () => {
    expect(core.parseCcn("https://www.medicare.gov/care-compare/inspections/nursing-home/335228/fire?state=NY")).toBe("335228");
  });
  it("upper-cases ids that have letters", () => {
    expect(core.parseCcn("https://www.medicare.gov/care-compare/details/nursing-home/15a123")).toBe("15A123");
  });
  it("returns null for other pages, other sites and junk", () => {
    expect(core.parseCcn("https://www.medicare.gov/care-compare/")).toBeNull();
    expect(core.parseCcn("https://www.medicare.gov/care-compare/details/hospital/335228")).toBeNull();
    expect(core.parseCcn("https://www.medicare.gov/care-compare/details/nursing-home/33522")).toBeNull();
    expect(core.parseCcn("https://www.medicare.gov/care-compare/details/nursing-home/3352281")).toBeNull();
    expect(core.parseCcn("https://example.com/care-compare/details/nursing-home/335228")).toBeNull();
    expect(core.parseCcn("not a url")).toBeNull();
  });
});

describe("extension: panel text", () => {
  it("lists the E0041/E0015 citations, with the correction words, when cited", () => {
    const m = core.panelModel(
      "999999",
      {
        ok: true,
        body: body({
          citations: [
            cite(),
            cite({ tag: "E0015", label: "Emergency supplies plan", inspected: "2025-01-03", correction: { corrected: true, date: "2025-02-10" } }),
            cite({ tag: "K0918", label: "Generator testing", countsInHeadline: false }),
          ],
        }),
      },
      TZ,
    );
    expect(m.kind).toBe("cited");
    expect(m.title).toBe("Cited for backup power or supplies, Dec 2023\u2013Dec 2026");
    expect(m.rows).toHaveLength(2);
    expect(m.rows[0]).toMatchObject({ tag: "E0041", date: "Jun 12, 2026", correction: "no correction date listed" });
    expect(m.rows[1].correction).toBe("CMS lists it as corrected on Feb 10, 2025");
    expect(m.link).toBe("https://lights-on-theta.vercel.app/home/999999");
  });

  it("says plainly when there are no backup-power citations", () => {
    const m = core.panelModel("999999", { ok: true, body: body({ citations: [cite({ tag: "K0918", label: "Generator testing" })] }) }, TZ);
    expect(m.kind).toBe("none");
    expect(m.title).toBe("No backup-power citations in Dec 2023\u2013Dec 2026");
    expect(m.rows).toEqual([]);
  });

  it("shows the friendly error text when the API fails, and never says unsafe", () => {
    const m = core.panelModel("999999", { ok: false }, TZ);
    expect(m.kind).toBe("error");
    expect(m.title).toBe("Lights On couldn't load this home right now.");
    expect(m.link).toContain("/home/999999");
  });

  it("says the home is not in the file on a 404", () => {
    expect(core.panelModel("999999", { ok: false, notFound: true }, TZ).kind).toBe("notfound");
  });

  it("names the alert, the time it ends, and whether the home is inside it", () => {
    const warned = body({
      alert: { headline: "Winter Storm Warning", events: ["Winter Storm Warning"], expires: "2026-12-20T22:15:00.000Z" },
      home: { ccn: "999999", county, inside: "yes", insideBy: "forecast-zone" },
    });
    const line = core.panelModel("999999", { ok: true, body: warned }, TZ).alert;
    expect(line).toContain("Madeup County has a Winter Storm Warning until");
    expect(line).toContain("2:15 PM");
    expect(line).toContain("This home is inside the alert area.");
    const countyOnly = body({
      alert: { headline: "Winter Weather Advisory", events: [], expires: "2026-12-20T22:15:00.000Z" },
      home: { ccn: "999999", county, inside: "county-only" },
    });
    expect(core.panelModel("999999", { ok: true, body: countyOnly }, TZ).alert).toContain("in the county but outside the exact area of the alert")
    const unplaced = body({
      alert: { headline: "Winter Storm Warning", events: [], expires: "2026-12-20T22:15:00.000Z" },
      home: { ccn: "999999", county, inside: "yes", insideBy: "county-rule" },
    });
    expect(core.panelModel("999999", { ok: true, body: unplaced }, TZ).alert).toContain("couldn't place this home on the map");
  });

  it("says no alert, and flags a saved copy or missing alert data", () => {
    expect(core.panelModel("999999", { ok: true, body: body() }, TZ).alert).toBe("No winter alert on Madeup County right now.");
    expect(core.panelModel("999999", { ok: true, body: body({ data: data("snapshot") }) }, TZ).alert).toContain("saved copy");
    expect(core.panelModel("999999", { ok: true, body: body({ data: data("none") }) }, TZ).alert).toBe("Tonight's alert data isn't available right now.");
  });

  it("never uses the banned words", () => {
    const all = JSON.stringify([
      core.panelModel("999999", { ok: true, body: body({ citations: [cite()] }) }, TZ),
      core.panelModel("999999", { ok: false }, TZ),
      core.panelModel("999999", { ok: true, body: body() }, TZ),
    ]);
    expect(all).not.toMatch(/unsafe|dangerous/i);
  });
});

describe("extension: popup logic", () => {
  const counties = [
    { fips: "53033", county: "King County", state: "WA" },
    { fips: "29095", county: "Jackson County", state: "MO" },
    { fips: "13095", county: "Jackson County", state: "GA" },
  ];
  it("finds a county by id, by name, and refuses an ambiguous name", () => {
    expect(core.findCounty("53033", counties)?.county).toBe("King County");
    expect(core.findCounty("king", counties)?.fips).toBe("53033");
    expect(core.findCounty("Jackson County, MO", counties)?.fips).toBe("29095");
    expect(core.findCounty("jackson", counties)).toBeNull();
    expect(core.findCounty("", counties)).toBeNull();
  });
  it("builds the call list address", () => {
    expect(core.callListUrl("53033")).toBe("https://lights-on-theta.vercel.app/for-responders?county=53033");
    expect(core.callListUrl("")).toBe("https://lights-on-theta.vercel.app/for-responders");
    expect(core.callListUrl("bad")).toBe("https://lights-on-theta.vercel.app/for-responders");
  });
  it("sums tonight from the warning level and says when the alerts were read", () => {
    const t = core.tonightModel(
      {
        data: data(),
        words: { cited: "cited for emergency power or supplies" },
        totals: { byLevel: { warning: { counties: 99, homes: 871, cited: 233, inside: { homes: 166, cited: 41 } } } },
      },
      TZ,
    );
    expect(t).toMatchObject({ counties: 99, homesInside: 166, citedInside: 41, homesCounty: 871, citedCounty: 233 });
    expect(String(t.stamp)).toContain("Alert data read Dec 20, 10:44 AM");
  });
  it("describes a county row in words", () => {
    const row = { alert: { headline: "Winter Storm Warning" }, inside: { homes: 11, cited: 11 }, homes: 47, cited: 36 };
    expect(core.countyLine(row, "53033")).toBe(
      "Winter Storm Warning: 11 nursing homes inside the alert area, 11 cited. (Whole county: 47 homes, 36 cited.)",
    );
    expect(core.countyLine(null, "53033")).toBe("No winter alert on county 53033 right now.");
  });
});

describe("extension: package", () => {
  const manifest = JSON.parse(readFileSync("extension/manifest.json", "utf8"));
  it("asks only for storage and two hosts", () => {
    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toEqual(["storage"]);
    expect(manifest.host_permissions).toEqual(["https://lights-on-theta.vercel.app/*", "https://www.medicare.gov/care-compare/*"]);
  });
  it("loads no remote code and no tracking", () => {
    for (const f of ["content.js", "popup.js", "core.js", "popup.html"]) {
      const src = readFileSync(`extension/${f}`, "utf8");
      expect(src).not.toMatch(/<script[^>]+src=["']https?:/);
      expect(src).not.toMatch(/google-analytics|gtag|segment|mixpanel|eval\(|new Function|innerHTML/);
    }
  });
});
