import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const paths = ["/", "/search", "/county/36007", "/home/335228", "/storm/demo", "/method", "/for-responders"];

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
