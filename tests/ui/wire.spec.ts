import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function noSeriousAxe(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
}

for (const path of ["/home/999999", "/home/abc", "/county/99999", "/county/xx"]) {
  test(`${path} is a real 404 with a search box`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("I could not find that page");
    await expect(page.getByRole("search")).toBeVisible();
    await noSeriousAxe(page);
  });
}

for (const [path, kind] of [["/county/53033", "county"], ["/home/505182", "home"]] as const) {
  test(`${kind} page shows tonight's forecast line (or a plain fallback) and passes axe`, async ({ page }) => {
    await page.goto(path);
    const line = page.locator("[data-forecast]").first();
    await expect(line).not.toHaveAttribute("data-forecast", "loading", { timeout: 20_000 });
    await expect(line).toContainText(/Tonight|Overnight|unavailable/);
    await noSeriousAxe(page);
  });
}

test("home page map switches to Whole US and back, and the map pictures load", async ({ page }) => {
  await page.goto("/");
  const region = page.locator(".mv-region img");
  await expect(region).toBeVisible();
  expect(await region.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.locator('label[for="mv-us"]').click();
  await expect(page.locator(".mv-us img")).toBeVisible();
  await expect(region).toBeHidden();
  await noSeriousAxe(page);
  await page.locator('label[for="mv-region"]').click();
  await expect(region).toBeVisible();
});

test("homes.json is not served to browsers", async ({ request }) => {
  expect((await request.get("/public-data/homes.json")).status()).toBe(404);
});
