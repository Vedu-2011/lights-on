import fs from "node:fs";
import path from "node:path";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { expectAxeClean, expectNoSideScroll, homes, isCited, parseCsv, watchErrors } from "./helpers";

/**
 * Round 8 (hs7): the research surface. Two groups:
 *  1. Downloads that exist on `next` today (hand-check CSVs, call-list CSV, the JSON API): always run.
 *  2. /research and the dataset downloads (built by hs2 / hs3): run as soon as the route answers 200,
 *     and SKIP (never pass silently) while it still answers 404. Skips show up in the list output.
 */

const PROOF_DIR = path.resolve("public-data/proof");

/** The four hand-check files the proof route serves, with the data row counts we expect from the files on disk. */
const PROOF_FILES = [
  "handcheck-40.csv",
  "handcheck-40-citations.csv",
  "handcheck-all-citations.csv",
  "handcheck-tonight-20-citations.csv",
];

/** Dataset routes hs3 builds (prompts/d8-hs3-dataset.md step 1). */
const DATASET_ROUTES = [
  { url: "/research/dataset?format=csv", kind: "homes" as const },
  { url: "/research/dataset/citations?format=csv", kind: "citations" as const },
];

/**
 * True when the route answers (anything but 404). With E2E_RESEARCH_REQUIRED=1 a 404 is a failure instead of a skip,
 * so once hs2 + hs3 have merged, run with that flag (and use it in the merge gate) so a deleted route cannot hide.
 */
async function exists(request: APIRequestContext, url: string): Promise<boolean> {
  const there = (await request.get(url)).status() !== 404;
  if (!there && process.env.E2E_RESEARCH_REQUIRED === "1") throw new Error(`${url} answered 404 but E2E_RESEARCH_REQUIRED=1`);
  return there;
}

/** The CMS release date the site is built on, read from the same meta file the app reads (not typed here). */
const CMS_RELEASE = (JSON.parse(fs.readFileSync(path.resolve("public-data/meta.json"), "utf8")) as { release: string }).release;

/** Header = first CSV row that is not a "#" comment row (hs3 may put version info above the header). */
function splitCsv(text: string): { header: string[]; rows: string[][] } {
  const body = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => !line.startsWith("#"))
    .join("\n");
  const all = parseCsv(body).filter((r) => r.length > 1 || (r[0] ?? "") !== "");
  return { header: all[0] ?? [], rows: all.slice(1) };
}

test.describe("downloads that exist today", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop-1440", "downloads are the same at every width");
  });

  for (const file of PROOF_FILES) {
    test(`/method/proof/${file}: 200, CSV, attachment, header, same rows as the file in the repo`, async ({ request }) => {
      const res = await request.get(`/method/proof/${file}`);
      expect(res.status(), "status").toBe(200);
      expect(res.headers()["content-type"], "content-type").toMatch(/^text\/csv/);
      expect(res.headers()["content-disposition"], "content-disposition").toContain(`lights-on-${file}`);
      const served = await res.text();
      const onDisk = fs.readFileSync(path.join(PROOF_DIR, file), "utf8");
      expect(served, "served bytes equal the repo file").toBe(onDisk);
      const { header, rows } = splitCsv(served);
      expect(header, "header names").toContain("ccn");
      expect(header.length, "columns").toBeGreaterThanOrEqual(8);
      expect(rows.length, "data rows").toBeGreaterThan(0);
      for (const r of rows) expect(r.length, `row width ${r[0]}`).toBe(header.length);
    });
  }

  test("handcheck-40.csv has exactly 40 homes, one row each, no repeats", async ({ request }) => {
    const { header, rows } = splitCsv(await (await request.get("/method/proof/handcheck-40.csv")).text());
    const ccnIdx = header.indexOf("ccn");
    expect(rows).toHaveLength(40);
    expect(new Set(rows.map((r) => r[ccnIdx])).size, "distinct ccn").toBe(40);
  });

  test("an unknown proof file answers a real 404, not a crash", async ({ request }) => {
    for (const sneaky of ["..%2F..%2Fpackage.json", "%2e%2e%2fpackage.json", "handcheck-40.csv%00.txt"]) {
      // The app answers 404. On Vercel the edge itself turns away a NUL byte (%00) with 400 before the app runs.
      // Both mean "not served"; what must never happen is a 200 or a 500.
      const status = (await request.get(`/method/proof/${sneaky}`)).status();
      expect([404, 400], `${sneaky} answered ${status}`).toContain(status);
    }
    expect((await request.get("/method/proof/not-a-file.csv")).status()).toBe(404);
  });

  test("/for-responders/csv: 200, CSV, header names the citation columns, rows only for real counties", async ({ request }) => {
    const res = await request.get("/for-responders/csv");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/^text\/csv/);
    const { header, rows } = splitCsv(await res.text());
    expect(header).toEqual(expect.arrayContaining(["Home", "County", "CMS number", "Called", "Notes"]));
    for (const r of rows) expect(r.length, `row width ${r[0]}`).toBe(header.length);
    expect((await request.get("/for-responders/csv?county=abc")).status(), "bad county code").toBe(400);
  });

  test("/api/v1/tonight: 200 JSON with the CMS release and window in meta", async ({ request }) => {
    const res = await request.get("/api/v1/tonight");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/json/);
    const body = await res.json();
    expect(body.data.cms.release, "CMS release").toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(body.data.cms.from < body.data.cms.through, "window runs forward").toBe(true);
  });
});

test.describe("/research page (runs once hs2 merges it)", () => {
  test("/research loads clean, names its sources, and links the data download", async ({ page, request }) => {
    test.skip(!(await exists(request, "/research")), "/research is not on this build yet (hs2 has not merged it)");
    const errors = watchErrors(page);
    const res = await page.goto("/research", { waitUntil: "load" });
    expect(res?.status(), "status").toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Application error|Unhandled Runtime Error|TypeError:/);
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await expectNoSideScroll(page);
    await expectAxeClean(page);
    const text = (await page.locator("body").textContent()) ?? "";
    // Sources a researcher expects to see credited, with a link or DOI each.
    for (const source of [/CMS|Centers for Medicare/, /National Weather Service|NWS/, /Iowa Environmental Mesonet|IEM/]) {
      expect(text, `credits ${source}`).toMatch(source);
    }
    // Limitations must be said, and the dataset must be one click away.
    expect(text, "limitations section").toMatch(/can.?t tell you|limitation/i);
    await expect(page.locator('a[href*="/research/dataset"], a[href*="DATA-DICTIONARY"]').first()).toBeVisible();
    expect(errors(), "console errors").toEqual([]);
  });

  test("/research does not promise more than the data says (no 'unsafe' or 'dangerous')", async ({ page, request }) => {
    test.skip(!(await exists(request, "/research")), "/research is not on this build yet (hs2 has not merged it)");
    await page.goto("/research");
    await expect(page.locator("body")).not.toContainText(/\b(unsafe|dangerous)\b/i);
  });
});

test.describe("dataset downloads (run once hs3 merges them)", () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop-1440", "downloads are the same at every width");
  });

  for (const { url, kind } of DATASET_ROUTES) {
    test(`${url}: 200, CSV header, real rows`, async ({ request }) => {
      test.skip(!(await exists(request, url)), `${url} is not on this build yet (hs3 has not merged it)`);
      const res = await request.get(url);
      expect(res.status(), "status").toBe(200);
      expect(res.headers()["content-type"], "content-type").toMatch(/csv|text\/plain/);
      const { header, rows } = splitCsv(await res.text());
      expect(header.map((h) => h.toLowerCase()), "header has the CMS number").toContain("ccn");
      expect(header.length, "columns").toBeGreaterThanOrEqual(5);
      expect(new Set(header).size, "no repeated column names").toBe(header.length);
      for (const r of rows) expect(r.length, `row width ${r[0]}`).toBe(header.length);
      if (kind === "homes") {
        const ccnIdx = header.map((h) => h.toLowerCase()).indexOf("ccn");
        expect(rows, "one row per home in homes.json").toHaveLength(homes().length);
        expect(new Set(rows.map((r) => r[ccnIdx])).size, "distinct homes").toBe(rows.length);
        const citedIdx = header.findIndex((h) => /^cited/i.test(h));
        expect(citedIdx, 'a column whose name starts with "cited" (E0041/E0015 flag)').toBeGreaterThanOrEqual(0);
        const cited = rows.filter((r) => /^(1|true|yes|y)$/i.test(r[citedIdx] ?? "")).length;
        expect(cited, "cited homes match homes.json").toBe(homes().filter(isCited).length);
      } else {
        expect(rows.length, "citation rows").toBeGreaterThan(0);
      }
    });
  }

  test("/research/dataset?format=json: 200, JSON with a meta block naming the CMS release", async ({ request }) => {
    test.skip(!(await exists(request, "/research/dataset?format=json")), "/research/dataset is not on this build yet (hs3 has not merged it)");
    const res = await request.get("/research/dataset?format=json");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toMatch(/json/);
    const body = await res.json();
    expect(JSON.stringify(body.meta ?? body.data?.meta ?? {}), "meta names the CMS release").toContain(CMS_RELEASE);
  });

  test("dataset with a made-up format is refused (400/406), not a crash", async ({ request }) => {
    test.skip(!(await exists(request, "/research/dataset?format=csv")), "/research/dataset is not on this build yet (hs3 has not merged it)");
    const res = await request.get("/research/dataset?format=xlsx");
    expect([400, 406], "unknown format is refused").toContain(res.status());
    expect((await res.text()).toLowerCase()).not.toMatch(/stack|at object\.|typeerror/);
  });
});
