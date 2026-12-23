import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** "Cited" everywhere = E0041 or E0015 (planner decision 1, Dec 17). */
export const CITED_TAGS = new Set(["E0041", "E0015"]);

export type E2eHome = {
  ccn: string;
  state: string;
  countyFips: string;
  tags: string[];
  citationCount: number;
  orderGroup: number | null;
  latitude: number;
  longitude: number;
};
export type E2eCitation = { tag: string; date: string; correctionDate: string | null };
export type StormStep = { asOf: string; counties: { fips: string; events: string[] }[] };
export type StormFile = { id: string; counties: { fips: string; events: string[] }[]; steps: StormStep[] };

const DATA = path.resolve("public-data");
const cache = new Map<string, unknown>();

/** Reads a public-data JSON file once (the same files the server reads at runtime). */
export function data<T>(rel: string): T {
  if (!cache.has(rel)) cache.set(rel, JSON.parse(fs.readFileSync(path.join(DATA, rel), "utf8")));
  return cache.get(rel) as T;
}

export const homes = (): E2eHome[] => data<E2eHome[]>("homes.json");
export const isCited = (h: Pick<E2eHome, "tags">): boolean => h.tags.some((t) => CITED_TAGS.has(t));
export const homesIn = (fips: string): E2eHome[] => homes().filter((h) => h.countyFips === fips);
export const citationsOf = (h: Pick<E2eHome, "ccn" | "state">): E2eCitation[] =>
  data<Record<string, E2eCitation[]>>(`citations/${h.state}.json`)[h.ccn] ?? [];

/** "1,234" -> 1234. Throws on text with no number, so a missing number fails loudly. */
export function num(text: string | null | undefined): number {
  const m = (text ?? "").replace(/\u00a0/g, " ").match(/\d[\d,]*/);
  if (!m) throw new Error(`no number in: ${JSON.stringify(text)}`);
  return Number(m[0].replace(/,/g, ""));
}

/** Collects console errors and uncaught page errors from the moment it is called. */
export function watchErrors(page: Page, ignore: RegExp[] = []): () => string[] {
  const errors: string[] = [];
  const keep = (s: string) => !ignore.some((r) => r.test(s)) && errors.push(s);
  page.on("console", (m) => {
    if (m.type() === "error") keep(`console: ${m.text()} @ ${m.location().url}`);
  });
  page.on("pageerror", (e) => keep(`pageerror: ${e.message}`));
  return () => errors;
}

export async function expectNoSideScroll(page: Page): Promise<void> {
  const { scroll, width } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    width: window.innerWidth,
  }));
  expect(scroll, `page is ${scroll}px wide in a ${width}px window`).toBeLessThanOrEqual(width);
}

export async function expectAxeClean(page: Page): Promise<void> {
  const result = await new AxeBuilder({ page }).analyze();
  const bad = result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s), e.g. ${v.nodes[0]?.target.join(" ")}`);
  expect(bad, "axe serious/critical").toEqual([]);
}

/** Splits CSV text into rows of cells (handles quotes, commas and CRLF inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) rows.push([...row, cell]);
  return rows.filter((r) => r.some((c) => c !== ""));
}

/** The headline and the county rows on / (top rows + the "All counties" drawer). */
export async function readTonight(page: Page) {
  await page.goto("/");
  // While the headline rises (class "mw", about 2 s) its words are split into lines, with empty copies in between. Read it at rest.
  await page.waitForFunction(() => !document.documentElement.classList.contains("mw"));
  const rows = await page.$$eval("ul.counties > li", (lis) =>
    lis.map((li) => ({
      fips: (li.querySelector("a")?.getAttribute("href") ?? "").split("/").pop() ?? "",
      shown: li.querySelector(".num b")?.textContent ?? "",
      homes: li.getAttribute("data-homes") ?? "",
      cited: li.getAttribute("data-cited") ?? "",
      inside: li.getAttribute("data-inside") ?? "",
      insideCited: li.getAttribute("data-inside-cited") ?? "",
    })),
  );
  const h1 = page.locator(".lede h1");
  return {
    h1Text: (await h1.textContent()) ?? "",
    strongs: await h1.locator("strong").allTextContents(),
    em: await h1.locator("em").allTextContents(),
    saved: (await page.locator(".lede .saved").count()) > 0,
    /** "Counting every home in an alerted county …: N homes, M cited." (only shown when it differs from the inside count). */
    countyWide: (await page.locator("[data-testid=hero-county-wide]").count())
      ? ((await page.locator("[data-testid=hero-county-wide]").textContent()) ?? "")
      : null,
    /** homes/cited = whole county; inside/insideCited = inside the warned area; shown = the big number on the row. */
    rows: rows.map((r) => ({
      fips: r.fips,
      homes: num(r.homes),
      cited: num(r.cited),
      inside: num(r.inside),
      insideCited: num(r.insideCited),
      shown: num(r.shown),
    })),
  };
}
