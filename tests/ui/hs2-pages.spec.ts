import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Home rows only (each rank group also has a heading row). */
const HOME_ROWS = "tbody tr[id^='row-']";
const PAGES = ["/for-responders", "/storm/uri-2021", "/storm/elliott-2022", "/method"];

for (const path of PAGES) {
  for (const width of [375, 1440]) {
    test(`${path} at ${width}px loads, no horizontal scroll, axe clean`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
}

test("storm slider changes the counts", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  const slider = page.getByRole("slider");
  const before = await page.locator("main").innerText();
  // The slider only moves the counts once React has hydrated, so retry the fill until it does (it raced on cold loads).
  await expect(async () => {
    await slider.fill("0"); // a fill before hydration can leave the box at 20 with nothing changed, so move it away first
    await slider.fill("20");
    expect(await page.locator("main").innerText()).not.toBe(before);
  }).toPass({ timeout: 15_000 });
});

test("Uri at Feb 15, 6 PM Central shows Texas under a warning and the map", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  await expect(page.getByText("12,046").first()).toBeVisible();
  await expect(page.locator("#replay-map svg")).toBeVisible();
  await page.getByRole("slider").fill("12");
  await expect(page.getByText("Mon, Feb 15, 6:00 PM CST")).toBeVisible();
  await expect(page.getByText(/Wind Chill Warning: 116/)).toBeVisible();
  const fill = await page.locator('#replay-map [data-c="48113"]').evaluate((el) => getComputedStyle(el).fill);
  expect(fill).not.toBe("transparent");
});

test("Elliott shows Eastern Time", async ({ page }) => {
  await page.goto("/storm/elliott-2022");
  await expect(page.getByText(/ EST$/).first()).toBeVisible();
});

test("method proof CSV downloads, 40 homes", async ({ request }) => {
  const res = await request.get("/method/proof/handcheck-40.csv");
  expect(res.ok()).toBe(true);
  expect((await res.text()).trim().split("\n")).toHaveLength(41);
  expect((await request.get("/method/proof/homes.json")).status()).toBe(404);
});

test("responders CSV downloads", async ({ request }) => {
  const res = await request.get("/for-responders/csv");
  expect(res.ok()).toBe(true);
  expect(await res.text()).toContain("Called,Notes");
});

test("call list rows: order, plain reason, Care Compare link, no raw ALL CAPS or decimals", async ({ page }) => {
  await page.goto("/for-responders");
  const rows = page.locator(HOME_ROWS);
  if ((await rows.count()) === 0) test.skip(true, "no alerted homes right now");
  const first = rows.first();
  await expect(first.locator("td").first()).toHaveText("1");
  await expect(first.locator('a[href*="medicare.gov/care-compare/inspections/nursing-home/"]')).toHaveCount(1);
  const text = await page.locator("section[aria-label='Call list'] table").innerText();
  expect(text).not.toMatch(/\b\d+\.\d+ residents/);
  expect(text).not.toMatch(/\bK09\d\d\b|\bE00\d\d\b/);
  expect(text).not.toMatch(/still open|not fixed/i);
  await expect(page.getByText(/any power or (heat|emergency-supply) citation \(including generator tests\)/).first()).toBeVisible();
});

for (const path of ["/for-responders", "/for-responders/brief?county=53033", "/"]) {
  test(`${path}: the page, the header strip and the footer show the same alert time`, async ({ page }) => {
    // The strip loads its own copy after the page. Make that copy a different age: the page's own time must win.
    await page.route("**/api/alerts", (route) => route.fulfill({ json: { asOf: "2026-01-02T03:04:00.000Z", source: "live", counties: [] } }));
    const asked = page.waitForResponse("**/api/alerts");
    await page.goto(path);
    await asked;
    const strip = page.locator("aside.strip");
    await expect(strip).toContainText(/as of|not available/, { timeout: 30_000 });
    await expect(strip).not.toContainText("Jan 1"); // the page's list can stream in just after the header
    const m = /as of\s+(.+? PT)/.exec(await strip.innerText());
    if (!m) {
      await expect(page.locator("main")).not.toContainText(/as of .+? PT/); // the page must not know a time the strip lost
      test.skip(true, "alerts unavailable");
    }
    await expect(page.locator("main").getByText(m![1]).first()).toBeVisible();
    await expect(page.locator("footer.foot")).toContainText(m![1]);
  });
}

test("the front page's alert time stays on the front page: other pages use tonight's check, and Back brings it back", async ({ page }) => {
  await page.route("**/api/alerts", (route) => route.fulfill({ json: { asOf: "2026-01-02T03:04:00.000Z", source: "live", counties: [] } }));
  await page.goto("/");
  const strip = page.locator("aside.strip");
  const foot = page.locator("footer.foot");
  await expect(strip).toContainText(/as of/, { timeout: 30_000 });
  await expect(strip).not.toContainText("Jan 1");
  const own = await strip.innerText();
  const listed = await page.locator("#tonight-map li[data-homes]").count();
  if (listed > 0) await expect(foot).not.toContainText(/PT · 0 counties/); // the made-up copy lists none
  await page.evaluate(() => Object.assign(window, { sameVisit: true }));
  await foot.getByRole("link", { name: "Chrome extension" }).click();
  await expect(page).toHaveURL(/\/extension$/);
  await expect(strip).toContainText("Jan 1");
  await expect(foot).toContainText("0 counties");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(strip).toHaveText(own.replace(/\s+/g, " "), { useInnerText: true });
  expect(await page.evaluate(() => "sameVisit" in window)).toBe(true); // no full reload happened
});

test("method alert line is live, not the old hardcoded check", async ({ page }) => {
  await page.goto("/method");
  await expect(page.getByText("Checked Dec 17, 2026 at 12:48 PM PST")).toHaveCount(0);
  await expect(page.locator("#cited")).toBeVisible();
  await expect(page.locator("#built")).toBeVisible();
});

test("Uri headline: amber counts E0041/E0015 only, broader count named", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  await expect(page.getByText("1,262").first()).toBeVisible();
  await expect(page.getByText("5,593").first()).toBeVisible();
});

test("responders CSV has the new columns", async ({ request }) => {
  const head = (await (await request.get("/for-responders/csv")).text()).split("\r\n")[0];
  for (const col of ["Order", "Why this order", "Phone", "Address", "Alert ends", "CMS number", "Medicare Care Compare"]) expect(head).toContain(col);
});

test("method: findings list and all-rounds proof CSV (203 matched)", async ({ page, request }) => {
  await page.goto("/method#findings");
  await expect(page.locator("#findings")).toBeVisible();
  expect(await page.locator("li[id^='finding-']").count()).toBeGreaterThanOrEqual(4);
  await expect(page.getByText("203 of 203", { exact: true })).toBeVisible();
  const res = await request.get("/method/proof/handcheck-all-citations.csv");
  expect(res.ok()).toBe(true);
  const rows = (await res.text()).trim().split("\n").slice(1);
  expect(rows.filter((r) => r.split(",")[3] === "MATCH")).toHaveLength(203);
});

test("round 6: call list CSV answers 400 for a bad county", async ({ request }) => {
  expect((await request.get("/for-responders/csv?county=xyz")).status()).toBe(400);
  expect((await request.get("/for-responders/csv?county=99999")).status()).toBe(400);
  expect((await request.get("/for-responders/csv?county=")).status()).toBe(200);
  expect((await request.get("/for-responders/csv?county=53033")).status()).toBe(200);
});

test("round 6: Uri opens on its peak, Play sits right under the map", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  await expect(page.getByText(/Opening on the worst snapshot/)).toBeVisible();
  await expect(page.getByText(/^Texas, under a warning$/)).toBeVisible();
  await expect(page.locator("main")).not.toContainText("0 counties · 0 homes · 0 cited");
  const map = await page.locator("#replay-map").boundingBox();
  const play = await page.getByRole("button", { name: /play/i }).boundingBox();
  const totals = await page.getByRole("heading", { name: "The whole storm" }).boundingBox();
  expect(play!.y).toBeGreaterThan(map!.y);
  expect(play!.y).toBeLessThan(totals!.y);
  await page.getByRole("button", { name: "Play from the start" }).click();
  await expect(page.getByText(/^Snapshot [1-5] of /)).toBeVisible();
});

test("round 6: /method compares county, state and national shares", async ({ page }) => {
  await page.goto("/method#county-share");
  await expect(page.locator("#county-share")).toBeVisible();
  await expect(page.locator("#county-share + p")).toContainText("(11%)");
  await expect(page.locator("#no-date")).toBeVisible();
});

test("round 8: phone call list = cards, only the first 25 sent, Show all opens every home and focuses #26", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/for-responders");
  const rows = page.locator(HOME_ROWS);
  const more = page.getByRole("link", { name: /^Show all [\d,]+ homes$/ });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); // the list streams in; counting before that skipped this test by mistake
  test.skip((await more.count()) === 0, "25 or fewer alerted homes right now");
  await expect(rows).toHaveCount(25);
  const total = Number(((await more.textContent()) ?? "").replace(/\D/g, ""));
  const width = await rows.first().evaluate((el) => el.getBoundingClientRect().width);
  expect(width).toBeLessThanOrEqual(375);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height).toBeLessThan(25_000);
  await more.click();
  await expect(page).toHaveURL(/show=all#row-26$/);
  await expect(rows).toHaveCount(total);
  await expect(page.locator("#row-26")).toBeFocused();
});

test("round 8: rank groups are headings inside the list; no 'headline count' wording", async ({ page }) => {
  await page.goto("/for-responders");
  test.skip((await page.locator(HOME_ROWS).count()) === 0, "no alerted homes right now");
  const headings = page.locator("tbody th[scope=rowgroup]");
  await expect(headings.first()).toContainText(/^Call first · /);
  expect(await page.locator("main").innerText()).not.toMatch(/headline count/i);
});

test("round 8: Print on the short list opens the full list with print=1", async ({ page }) => {
  await page.goto("/for-responders");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  test.skip((await page.getByRole("link", { name: /^Show all/ }).count()) === 0, "25 or fewer alerted homes right now");
  await page.evaluate(() => { window.print = () => { (window as unknown as { printed: boolean }).printed = true; }; });
  await page.getByRole("button", { name: "Print" }).click();
  await page.waitForURL(/show=all/);
  await page.evaluate(() => { window.print = () => { (window as unknown as { printed: boolean }).printed = true; }; });
  await expect.poll(() => page.evaluate(() => (window as unknown as { printed?: boolean }).printed === true)).toBe(true);
  await expect(page).not.toHaveURL(/print=1/);
});

test("round 6: ?show=all link sends every home un-hidden (fallback when the button script has not loaded)", async ({ request }) => {
  const html = await (await request.get("/for-responders?show=all")).text();
  expect(html).toContain('data-limited="false"');
  expect(html).not.toContain('data-limited="true"');
});

test("round 6: call list follows the rank order — chip and the citation that set it", async ({ page }) => {
  await page.goto("/for-responders");
  const rows = page.locator(HOME_ROWS);
  test.skip((await rows.count()) === 0, "no alerted homes right now");
  await expect(rows.first()).toContainText(/Cited for emergency power or supplies|Other power or emergency-supply citation/);
  await expect(rows.first()).toContainText("Set the order:");
  // Any undated power/heat citation outranks every dated one, so if one exists it is row 1.
  const undated = await page.locator(HOME_ROWS, { hasText: "Set the order:" }).filter({ hasText: /No correction date listed/ }).count();
  if (undated > 0) await expect(rows.first()).toContainText(/no correction date listed/i);
  const csv = (await (await page.request.get("/for-responders/csv")).text()).split("\r\n")[0];
  expect(csv).toContain("Citation that set the order");
});

test("r11 PERF fix 1: county Show all opens rows 11+, they link to the home, ?show=all opens it, no React errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/county/48201");
  const all = page.locator("details.all-homes");
  await expect(all).toHaveCount(1); // Harris has 90+ homes, so this list must be there
  const hidden = all.locator("ol.homes > li");
  await expect(hidden.first()).toBeHidden();
  await all.locator("summary").click();
  await expect(page).toHaveURL(/show=all/);
  const row = hidden.first();
  await expect(row.locator(".rk")).toHaveText("11");
  await expect(row.locator(".st")).not.toBeEmpty();
  const href = await row.locator("a").first().getAttribute("href");
  expect(href).toMatch(/^\/home\/\w{6}$/);
  await page.reload();
  await expect(hidden.first()).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  await row.locator("a").first().click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  expect(errors.filter((e) => /hydrat|did not match|Minified React/i.test(e))).toEqual([]);
});
