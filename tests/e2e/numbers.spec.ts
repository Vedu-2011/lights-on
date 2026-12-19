import { expect, test, type Page } from "@playwright/test";
import {
  citationsOf,
  data,
  homes,
  homesIn,
  isCited,
  num,
  parseCsv,
  readTonight,
  type E2eHome,
  type StormFile,
} from "./helpers";

/**
 * NUMBER CONSISTENCY — the numbers judges add up by hand.
 * Every number is checked against the page next to it AND recomputed from public-data (the files the server reads).
 * "Cited" = E0041 or E0015 everywhere (planner decision 1).
 */

test.describe.configure({ mode: "parallel" });

const all = homes();

type CallList = { rows: number; cited: number; saidAny: number; saidCited: number };

/** The call list page: rows in the table, plus the "N homes with any … M of them were cited" sentence. */
async function callList(page: Page, fips?: string): Promise<CallList> {
  await page.goto(fips ? `/for-responders?county=${fips}&show=all` : "/for-responders?show=all");
  await expect(page.locator("h1")).toBeVisible();
  const sheet = page.locator("section[aria-label='Call list']");
  const rows = await sheet.locator("tbody tr[id^='row-']").count();
  const cited = await sheet.locator("tbody tr[id^='row-'] [class*='reasonCited']").count();
  const sub = ((await page.locator("h1 + p").first().textContent()) ?? "").replace(/\s+/g, " ");
  return {
    rows,
    cited,
    saidAny: num(sub.match(/([\d,]+) homes? with any power/)?.[1]),
    saidCited: num(sub.match(/([\d,]+) of them (?:was|were) cited/)?.[1]),
  };
}

/** CSV: data rows, and rows marked "Yes" in the cited (E0041/E0015) column. */
async function csvCounts(page: Page, fips?: string): Promise<{ rows: number; cited: number }> {
  const res = await page.request.get(fips ? `/for-responders/csv?county=${fips}` : "/for-responders/csv");
  expect(res.status()).toBe(200);
  const [head, ...rows] = parseCsv(await res.text());
  const col = head!.findIndex((h) => /^Cited for emergency power/i.test(h));
  expect(col, "CSV has a cited (E0041/E0015) column").toBeGreaterThanOrEqual(0);
  return { rows: rows.length, cited: rows.filter((r) => r[col] === "Yes").length };
}

const anyIn = (list: E2eHome[]) => list.filter((h) => h.citationCount > 0).length;

test("/ headline = sum of the county list, and each row = the CMS file", async ({ page }) => {
  const t = await readTonight(page);
  test.skip(t.rows.length === 0, "no counties under alerts right now");
  // JUDGES-PROF fix #1: the headline is homes INSIDE the warned areas (= /api/v1/tonight totals.inside);
  // the county-wide count has its own line, "in an alerted county".
  const [counties, insideTotal] = t.strongs.map((s) => num(s));
  const insideCited = num(t.em[0]);
  const sum = (pick: (r: (typeof t.rows)[number]) => number) => t.rows.reduce((s, r) => s + pick(r), 0);
  expect(t.rows.length, "headline counties = rows in the list").toBe(counties);
  expect(sum((r) => r.inside), "headline homes = sum of homes inside").toBe(insideTotal);
  expect(sum((r) => r.insideCited), "headline cited = sum of cited inside").toBe(insideCited);
  expect(t.rows.every((r) => r.shown === r.insideCited), "each row's big number = cited inside").toBe(true);
  const api = await (await page.request.get("/api/v1/tonight")).json();
  expect({ homes: insideTotal, cited: insideCited }, "headline = API totals.inside").toEqual({
    homes: api.totals.inside.homes,
    cited: api.totals.inside.cited,
  });
  if (t.countyWide !== null) {
    const m = t.countyWide.match(/([\d,]+) homes?, ([\d,]+) cited/);
    expect({ homes: num(m?.[1]), cited: num(m?.[2]) }, "county-wide line = sum of county rows").toEqual({
      homes: sum((r) => r.homes),
      cited: sum((r) => r.cited),
    });
  } else {
    expect(sum((r) => r.homes), "no county-wide line only when it equals the inside count").toBe(insideTotal);
  }
  const wrong = t.rows
    .map((r) => {
      const inCounty = homesIn(r.fips);
      const want = { homes: inCounty.length, cited: inCounty.filter(isCited).length };
      return want.homes === r.homes && want.cited === r.cited ? null : `${r.fips}: page ${r.homes}/${r.cited}, CMS file ${want.homes}/${want.cited}`;
    })
    .filter(Boolean);
  expect(wrong, "county rows (homes/cited) vs homes.json").toEqual([]);
});

test("/ county-wide cited = cited rows on the all-counties call list = CSV", async ({ page }) => {
  const t = await readTonight(page);
  test.skip(t.rows.length === 0, "no counties under alerts right now");
  // The call list covers every home in an alerted county, so it matches the county-wide count, not the inside headline.
  const cited = t.rows.reduce((s, r) => s + r.cited, 0);
  const any = t.rows.reduce((s, r) => s + anyIn(homesIn(r.fips)), 0);
  const list = await callList(page);
  const csv = await csvCounts(page);
  expect({ list, csv }).toEqual({
    list: { rows: any, cited, saidAny: any, saidCited: cited },
    csv: { rows: any, cited },
  });
});

test("county pages: sentence = CMS file = list rows = call list = CSV = picker", async ({ page }) => {
  test.setTimeout(240_000);
  const t = await readTonight(page);
  const picks = new Set(t.rows.filter((r) => r.cited > 0).slice(0, 3).map((r) => r.fips));
  picks.add(all.find((h) => h.orderGroup === 1)!.countyFips);
  const problems: string[] = [];
  for (const fips of picks) {
    const inCounty = homesIn(fips);
    const want = { homes: inCounty.length, cited: inCounty.filter(isCited).length, any: anyIn(inCounty) };
    await page.goto(`/county/${fips}`);
    const sentence = page.locator(".count-sentence");
    const strongs = await sentence.locator("strong").allTextContents();
    const row = t.rows.find((r) => r.fips === fips);
    const got: Record<string, number> = {
      sentenceHomes: num(strongs[0]),
      sentenceAny: num(strongs[strongs.length - 1]),
      listRows: await page.locator("#list ol.homes > li").count(),
      sentenceCited: num(await sentence.locator("em").first().textContent()),
      ...(row ? { frontPageCited: row.cited } : {}),
    };
    const list = await callList(page, fips);
    Object.assign(got, { callRows: list.rows, callCited: list.cited, callSaidAny: list.saidAny, callSaidCited: list.saidCited });
    const opt = page.locator(`#county option[value='${fips}']`);
    const option = (await opt.count()) ? ((await opt.textContent()) ?? "") : null; // only counties under an alert have one
    if (option !== null) {
      got.pickerCited = num(option.match(/\(([\d,]+) cited/)?.[1]);
      got.pickerAny = num(option.match(/([\d,]+) with any power/)?.[1]);
    }
    const csv = await csvCounts(page, fips);
    Object.assign(got, { csvRows: csv.rows, csvCited: csv.cited });
    const expected: Record<string, number> = {
      sentenceHomes: want.homes,
      sentenceAny: want.any,
      listRows: want.homes,
      sentenceCited: want.cited,
      frontPageCited: want.cited,
      callRows: want.any,
      callCited: want.cited,
      callSaidAny: want.any,
      callSaidCited: want.cited,
      pickerCited: want.cited,
      pickerAny: want.any,
      csvRows: want.any,
      csvCited: want.cited,
    };
    for (const k of Object.keys(got)) if (got[k] !== expected[k]) problems.push(`${fips} ${k}: page ${got[k]}, want ${expected[k]}`);
  }
  expect(problems).toEqual([]);
});

test("home pages: citations shown = rows in citations/<STATE>.json", async ({ page }) => {
  // The home with the most citations, one from each priority group, and one with none.
  const most = [...all].sort((a, b) => b.citationCount - a.citationCount)[0]!;
  const picks: E2eHome[] = [most];
  for (const g of [1, 2, 3, 4, 5]) {
    const h = all.find((x) => x.orderGroup === g && x.ccn !== most.ccn);
    if (h) picks.push(h);
  }
  picks.push(all.find((h) => h.citationCount === 0)!);
  const problems: string[] = [];
  for (const h of picks) {
    const rows = citationsOf(h);
    await page.goto(`/home/${h.ccn}`);
    const shown = await page.locator("ul.cites > li").count();
    if (shown !== rows.length) problems.push(`${h.ccn}: ${shown} shown, ${rows.length} in citations/${h.state}.json`);
    if (rows.length !== h.citationCount) problems.push(`${h.ccn}: homes.json citationCount ${h.citationCount} vs ${rows.length} rows`);
    if (rows.length) {
      const said = num(await page.locator("p.sevkey").first().textContent());
      if (said !== rows.length) problems.push(`${h.ccn}: sentence says ${said}, file has ${rows.length}`);
      const dates = new Set(rows.map((r) => r.date)).size;
      const groups = await page.locator("p.year").count();
      if (groups !== dates) problems.push(`${h.ccn}: ${groups} inspections shown, ${dates} dates in file`);
    }
  }
  expect(problems).toEqual([]);
});

/** Lower and upper bound for a replay frame. CT and AK homes are moved to older county shapes, so they are the slack. */
function frameBounds(fipsList: string[], kind: "all" | "cited" | "any") {
  const set = new Set(fipsList);
  const states = new Set(fipsList.map((f) => f.slice(0, 2)));
  let lo = 0;
  let slack = 0;
  for (const h of all) {
    if (kind === "cited" && !isCited(h)) continue;
    if (kind === "any" && h.citationCount === 0) continue;
    const moved = h.countyFips.startsWith("09") || h.countyFips.startsWith("02");
    if (moved) {
      if (states.has(h.countyFips.slice(0, 2))) slack++;
    } else if (set.has(h.countyFips)) lo++;
  }
  return { lo, hi: lo + slack };
}

/** The big number before a label like "nursing homes inside them". which = first (page totals) or last (the player). */
async function factAfter(page: Page, label: RegExp, which: "first" | "last"): Promise<number> {
  const text = await page.evaluate(
    ([src, w]) => {
      const re = new RegExp(src, "i");
      const spans = [...document.querySelectorAll("span")].filter((s) => re.test(s.textContent?.trim() ?? ""));
      const span = w === "first" ? spans[0] : spans[spans.length - 1];
      return span?.previousElementSibling?.textContent ?? null;
    },
    [label.source, which] as const,
  );
  return num(text);
}

for (const id of ["uri-2021", "elliott-2022"]) {
  test(`storm replay ${id}: every snapshot's counts recompute from the storm file`, async ({ page }) => {
    test.setTimeout(240_000);
    const storm = data<StormFile>(`storms/${id}.json`);
    await page.goto(`/storm/${id}`);
    const slider = page.getByRole("slider", { name: /storm time/i });
    await expect(slider).toBeVisible();
    const problems: string[] = [];
    const check = (where: string, what: string, got: number, b: { lo: number; hi: number }) => {
      if (got < b.lo || got > b.hi) problems.push(`${where} ${what}: page ${got}, storm file says ${b.lo === b.hi ? b.lo : `${b.lo}–${b.hi}`}`);
    };
    const allFips = storm.counties.map((c) => c.fips);
    check("total", "homes", await factAfter(page, /^nursing homes in counties under a winter alert/, "first"), frameBounds(allFips, "all"));
    check("total", "cited", await factAfter(page, /^of them cited/, "first"), frameBounds(allFips, "cited"));
    check("total", "any power/heat", await factAfter(page, /^with any power or (heat|emergency-supply) citation/, "last"), frameBounds(allFips, "any"));
    expect(await slider.getAttribute("max")).toBe(String(storm.steps.length - 1));
    for (let i = 0; i < storm.steps.length; i++) {
      await slider.fill(String(i));
      await expect(page.getByText(`Snapshot ${i + 1} of ${storm.steps.length}`, { exact: false }).first()).toBeVisible();
      const fips = storm.steps[i]!.counties.map((c) => c.fips);
      const where = `snapshot ${i + 1}`;
      check(where, "counties", await factAfter(page, /^counties under a winter alert$/, "last"), { lo: fips.length, hi: fips.length });
      check(where, "homes", await factAfter(page, /^nursing homes inside them$/, "last"), frameBounds(fips, "all"));
      check(where, "cited", await factAfter(page, /^of those cited/, "last"), frameBounds(fips, "cited"));
      check(where, "any power/heat", await factAfter(page, /^with any power or (heat|emergency-supply) citation/, "first"), frameBounds(fips, "any"));
    }
    expect(problems.slice(0, 12), `${problems.length} problems`).toEqual([]);
  });
}

type Stats = { homes: number; anyPowerOrHeatCitationHomes: number; citedForE0041OrE0015: number; citations: number };
type Cite = { tag: string };

test("/method numbers = stats.json, homes.json groups and the citation files", async ({ page }) => {
  const stats = data<Stats>("stats.json");
  await page.goto("/method");
  const text = ((await page.locator("main").textContent()) ?? "").replace(/\s+/g, " ");
  const problems: string[] = [];
  const want = (label: string, re: RegExp, expected: number) => {
    const m = text.match(re);
    if (!m) problems.push(`${label}: not found on /method`);
    else if (num(m[1]) !== expected) problems.push(`${label}: /method says ${m[1]}, data says ${expected.toLocaleString("en-US")}`);
  };
  want("homes in the CMS file", /Provider Information \([^,]+, ([\d,]+) homes\)/, stats.homes);
  want("homes with any power/heat citation", /([\d,]+) homes \(\d+%\) have at least one/, stats.anyPowerOrHeatCitationHomes);
  want("cited (E0041 or E0015) homes", /([\d,]+) of [\d,]+ homes \(\d+%\)/, stats.citedForE0041OrE0015);

  // Per tag: citations and homes, counted from the citation files.
  const perTag = new Map<string, { cites: number; homes: Set<string> }>();
  for (const h of all) {
    if (!h.citationCount) continue;
    for (const c of data<Record<string, Cite[]>>(`citations/${h.state}.json`)[h.ccn] ?? []) {
      const t = perTag.get(c.tag) ?? { cites: 0, homes: new Set<string>() };
      t.cites++;
      t.homes.add(h.ccn);
      perTag.set(c.tag, t);
    }
  }
  for (const [tag, t] of perTag) {
    if (!text.includes(tag)) continue;
    want(`${tag} citations`, new RegExp(`${tag}[^(]*\\(([\\d,]+) citations · [\\d,]+ homes\\)`), t.cites);
    want(`${tag} homes`, new RegExp(`${tag}[^(]*\\([\\d,]+ citations · ([\\d,]+) homes\\)`), t.homes.size);
  }

  // Rank steps (planner decision 5), recounted from homes.json + the citation files, not from app code.
  const steps = new Map<number, number>();
  for (const h of all) {
    const cites = citationsOf(h);
    const blank = cites.some((c) => !c.correctionDate);
    const cited = isCited(h);
    const step = blank ? (cited ? 1 : 2) : cites.length === 0 && h.citationCount > 0 && cited && h.orderGroup === 1 ? 1 : cited ? 3 : cites.length || h.citationCount > 0 ? 4 : 5;
    steps.set(step, (steps.get(step) ?? 0) + 1);
  }
  want("step 1", /a citation that has no correction date listed \(([\d,]+) homes?\)/, steps.get(1) ?? 0);
  want("step 2", /generator citation with no correction date listed \(([\d,]+) homes?\)/, steps.get(2) ?? 0);
  want("step 3", /power or supplies, CMS lists a correction date \(([\d,]+) homes?\)/, steps.get(3) ?? 0);
  want("step 4", /generator citation, CMS lists a correction date \(([\d,]+) homes?\)/, steps.get(4) ?? 0);
  want("step 5", /No power or emergency-supply citations in the last 3 years \(([\d,]+) homes?\)/, steps.get(5) ?? 0);

  expect(all.filter(isCited).length, "homes.json cited = stats.json").toBe(stats.citedForE0041OrE0015);
  expect(problems).toEqual([]);
});
