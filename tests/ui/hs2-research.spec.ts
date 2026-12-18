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

test("round 9: /research shows VALIDATION-2 with seed and date, the summary table, and the pre-stated question", async ({ page }) => {
  await page.goto("/research");
  const census = page.locator("#check-census-county");
  await expect(census).toContainText("99 of 100");
  await expect(census).toContainText("20261217");
  await expect(census).toContainText("94.6% and 99.8%");
  await expect(page.locator("#check-alert-inside")).toContainText("0 wrongly marked inside, 0 missed");
  await expect(page.getByRole("table").first().getByRole("link", { name: /Census address lookup/ })).toHaveAttribute("href", "#check-census-county");
  await expect(page.getByRole("heading", { name: /written down before anyone runs it/ })).toBeVisible();
});

for (const path of ["/research", "/method"]) {
  test(`round 9: ${path} has the 11-item limits list with the survey and E-tag facts`, async ({ page }) => {
    await page.goto(path);
    const items = page.locator("ol[class*='limits'] > li");
    await expect(items).toHaveCount(11);
    await expect(items.nth(3)).toContainText("12.6% vs 5.7%");
    await expect(items.nth(5)).toContainText("November 15, 2017");
    await expect(page.locator("ol[class*='limits']")).toContainText("shown only on the Uri 2021 and Elliott 2022 replays");
    await expect(page.locator("body")).not.toContainText(/unsafe|dangerous/i);
  });
}

test("round 9: /method state table is A to Z; home page copy does not claim heat", async ({ page }) => {
  await page.goto("/method");
  const names = await page.locator("details table tbody th[scope='row']").allTextContents();
  const states = names.filter((n) => n !== "Whole country");
  expect(states.length).toBeGreaterThan(40);
  expect([...states].sort((a, b) => a.localeCompare(b))).toEqual(states);
  const shares = await page.locator("details table tbody td:last-child").allTextContents();
  for (const share of shares) expect(share).toMatch(/^\d+\.\d%$/);
  await page.goto("/home/505182");
  await expect(page.locator("#cites")).not.toContainText(/power and heat|wiring or heat/);
});
