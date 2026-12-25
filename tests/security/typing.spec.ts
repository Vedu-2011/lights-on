import { expect, test } from "@playwright/test";

/**
 * Two ways a page can give away typing without sending it: font files split by alphabet, and links that are fetched early
 * as soon as they appear. /privacy says what is typed on /find is not sent, so nothing at all may be asked for.
 */
const SAMPLES = ["yakima", "pines", "770", "Ελληνικά", "Привет мир", "Tiếng Việt ạ ữ", "Łódź żółć ęą"];

test("typing on /find, seeing matches and pointing at them asks for no file at all", async ({ page }) => {
  const asked: string[] = [];
  await page.goto("/find", { waitUntil: "networkidle" });
  await expect(page.locator("#find-status")).toContainText("Type at least 2 letters");
  await page.waitForTimeout(500);
  page.on("request", (r) => asked.push(r.url()));
  for (const text of SAMPLES) {
    await page.fill("#find-q", text);
    const match = page.locator('ol[aria-label="Matching nursing homes"] a').first();
    if (/^[a-z0-9]+$/.test(text)) {
      await expect(match).toBeVisible();
      await match.hover();
      await match.focus();
    } else await expect(page.locator("#find-status")).toContainText(text);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
  }
  expect(asked).toEqual([]);
  // The matches still open.
  await page.fill("#find-q", "yakima");
  await page.locator('ol[aria-label="Matching nursing homes"] a').first().click();
  await expect(page).toHaveURL(/\/home\/\w{6}$/);
});
