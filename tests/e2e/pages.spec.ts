import { expect, test } from "@playwright/test";
import { expectAxeClean, expectNoSideScroll, homes, watchErrors } from "./helpers";

// Pages are picked from the data at run time (no real names typed into tests).
const all = homes();
const groupOne = all.find((h) => h.orderGroup === 1) ?? all[0]!;
const noCites = all.find((h) => h.citationCount === 0);
if (!noCites) throw new Error("e2e: no home without citations in homes.json");
const byCounty = new Map<string, number>();
for (const h of all) byCounty.set(h.countyFips, (byCounty.get(h.countyFips) ?? 0) + 1);
const biggest = [...byCounty].sort((a, b) => b[1] - a[1])[0]![0];

const PAGES = [
  "/",
  "/search",
  "/search/seattle",
  `/search/${"w".repeat(300)}`,
  `/county/${groupOne.countyFips}`,
  `/county/${biggest}`,
  `/home/${groupOne.ccn}`,
  `/home/${noCites.ccn}`,
  "/storm/uri-2021",
  "/storm/elliott-2022",
  "/method",
  "/research",
  "/for-responders",
  `/for-responders?county=${groupOne.countyFips}`,
];

for (const url of PAGES) {
  test(`${url.slice(0, 60)} loads clean: 200, no console errors, no sideways scroll, axe`, async ({ page }) => {
    const errors = watchErrors(page);
    const res = await page.goto(url, { waitUntil: "load" });
    expect(res?.status(), "status").toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Application error|Unhandled Runtime Error|at Object\.|TypeError:/);
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await expectNoSideScroll(page);
    await expectAxeClean(page);
    expect(errors(), "console errors").toEqual([]);
  });
}

const JUNK = [
  "/home/ZZZZZZ",
  "/home/000000",
  "/home/not-a-real-number",
  "/county/99999",
  "/county/abc",
  "/storm/not-a-storm",
  "/method/proof/not-a-file.json",
  "/map/not-a-view.svg",
  "/no-such-page",
];

for (const url of JUNK) {
  test(`junk link ${url} answers a real 404 with the friendly page`, async ({ page }) => {
    test.skip(test.info().project.name !== "desktop-1440", "status is the same at every width");
    const res = await page.goto(url);
    expect(res?.status(), "status").toBe(404);
    const body = (await page.locator("body").textContent()) ?? "";
    expect(body).not.toMatch(/TypeError|at Object\.|ENOENT|stack/i);
    await expectNoSideScroll(page);
  });
}

test("print view of the call list: table only, no nav or picker, fits the paper", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop-1440", "print sets its own paper size");
  await page.setViewportSize({ width: 816, height: 1056 }); // US Letter at 96 dpi
  await page.goto(`/for-responders?county=${groupOne.countyFips}`);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("form").first()).toBeHidden();
  await expect(page.locator(".nav").first()).toBeHidden();
  const sheet = page.locator("section[aria-label='Call list']");
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("Lights On");
  const rows = sheet.locator("tbody tr");
  if (await rows.count()) {
    // the table sits in a scroll box, so compare the table itself with the paper (the section), not the box
    const overflow = await sheet.evaluate((el) => (el.querySelector("table")?.scrollWidth ?? 0) - el.clientWidth);
    expect(overflow, "table wider than the paper").toBeLessThanOrEqual(0);
  }
  const pdf = await page.pdf({ format: "Letter" });
  expect(pdf.byteLength).toBeGreaterThan(1000);
});
