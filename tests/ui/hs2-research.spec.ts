import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [375, 1440]) {
  test(`/research at ${width}px: every section, no sideways scroll, axe clean`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/research");
    await expect(page.getByRole("heading", { level: 1, name: "For researchers" })).toBeVisible();
    for (const id of ["question", "data", "method", "validation", "limits", "open-questions", "download", "contact"]) {
      await expect(page.locator(`h2#${id}`)).toHaveCount(1);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}

test("/research shows denominators, the EAGLE-I DOI, the BMJ study, and a non-email contact", async ({ page }) => {
  await page.goto("/research");
  await expect(page.locator("#validation ~ ul").first()).toContainText(/\d[\d,]* of \d[\d,]*/);
  await expect(page.getByRole("link", { name: "10.13139/ORNLNCCS/3012826" })).toHaveAttribute("href", "https://doi.org/10.13139/ORNLNCCS/3012826");
  await expect(page.getByRole("link", { name: /bmjph-2025-003148/ })).toBeVisible();
  await expect(page.locator("a[href^='mailto:']")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Open a note on the project/ })).toHaveAttribute("href", /github\.com\/.+\/issues/);
  await expect(page.locator("body")).not.toContainText(/unsafe|dangerous/i);
});

test("/research is linked from /method and the footer", async ({ page }) => {
  await page.goto("/method");
  await expect(page.locator("article").getByRole("link", { name: "research page" })).toHaveAttribute("href", "/research");
  await expect(page.locator("footer").getByRole("link", { name: "For researchers" })).toHaveAttribute("href", "/research");
});
