import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const paths = ["/", "/search", "/search/seattle", "/search/zzqq", "/county/53033", "/county/09110", "/county/06003", "/county/00000", "/home/505182", "/home/ZZZZZZ", "/storm/uri-2021", "/method", "/for-responders"];

for (const path of paths) {
  test(`page ${path} renders, has footer, passes axe`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("footer")).toContainText("In an emergency, call 911.");
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad).toEqual([]);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("search form submits and shows results", async ({ page }) => {
    test.setTimeout(60_000); // Dec 18 sweep: timed out once at 30 s when the whole suite hit the server at once; 3 of 3 pass alone in ~3 s
    await page.goto("/search");
    await page.fill("#q", "seattle");
    await page.click("button[type=submit]");
    await expect(page).toHaveURL(/\/search\/seattle$/);
    await expect(page.getByRole("status")).toContainText("match");
    await expect(page.locator("ol.homes li").first()).toBeVisible();
    await page.locator("ol.homes li a").first().click();
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByText("What inspectors cited")).toBeVisible();
    await page.locator(".crumb a").nth(1).click();
    await expect(page.getByText("Who to call first")).toBeVisible();
  });
});
