import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const noBadAxe = async (page: import("@playwright/test").Page) => {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`);
};

for (const width of [375, 1440]) {
  test(`/find at ${width}px: search by name, city and ZIP, no side scroll, axe clean`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/find");
    await expect(page.locator("h1")).toHaveText("Find a nursing home");
    const box = page.getByRole("searchbox", { name: /home name, city or zip/i });
    await expect(page.locator("#find-status")).toContainText("Type at least 2 letters");
    await box.fill("binghamton");
    await expect(page.locator("#find-status")).toContainText(/homes? match/);
    const first = page.locator("ol.homes > li").first();
    await expect(first).toBeVisible();
    await expect(first.locator("a")).toHaveAttribute("href", /^\/home\/\d{6}$/);
    await expect(first).toContainText(/newest power or heat citation|no power or heat citations/i);
    await box.fill("zzzzqqqq");
    await expect(page.locator("#find-status")).toContainText("No homes match");
    await box.fill("133");
    await expect(page.locator("ol.homes > li").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /questions to ask a nursing home about backup power/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /appendix z/i })).toHaveAttribute("href", /som107ap_z_emergprep\.pdf/);
    await expect(page.locator("main")).not.toContainText(/unsafe|dangerous/i);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(await noBadAxe(page)).toEqual([]);
  });
}

test("a cited home shows the cited flag, and Show more adds results", async ({ page }) => {
  await page.goto("/find");
  await page.getByRole("searchbox").fill("care");
  const rows = page.locator("ol.homes > li");
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBe(25);
  await page.getByRole("button", { name: /show \d+ more/i }).click();
  expect(await rows.count()).toBe(50);
  await page.getByRole("searchbox").fill("");
  await page.getByRole("searchbox").fill("bridgewater center");
  await expect(rows.first()).toContainText("Cited for emergency power or supplies");
});

test("keyboard: type, tab to a result, Enter opens the home page", async ({ page }) => {
  await page.goto("/find");
  await page.getByRole("searchbox").fill("bridgewater center");
  await expect(page.locator("ol.homes > li").first()).toBeVisible();
  await page.keyboard.press("Tab"); // Search button
  await page.keyboard.press("Tab"); // first result
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/home\/\d{6}$/);
});

test("/find?q=… still sends readers to the plain /search/<q> page", async ({ page }) => {
  await page.goto("/find?q=seattle");
  await expect(page).toHaveURL(/\/search\/seattle$/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("/find?q=… still reaches the plain results page", async ({ page }) => {
    await page.goto("/find?q=seattle");
    await page.waitForURL(/\/search\/seattle$/, { timeout: 10_000 });
    await expect(page.locator("h1")).toContainText("Find a nursing home");
  });
});
