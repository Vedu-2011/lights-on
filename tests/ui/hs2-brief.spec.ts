import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const SHOTS = "docs/screenshots/r7";

/** First county in the brief's picker (the county under an alert with the most cited homes). */
async function firstCounty(page: Page): Promise<string> {
  await page.goto("/for-responders/brief");
  const value = await page.locator("#county option:not([disabled])").first().getAttribute("value");
  if (!value) throw new Error("no county under an alert");
  return value;
}

async function axeClean(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("brief without a county shows a picker, junk code says so", async ({ page }) => {
  await page.goto("/for-responders/brief");
  await expect(page.getByRole("heading", { level: 1, name: "County storm brief" })).toBeVisible();
  await expect(page.getByLabel("County")).toBeVisible();
  await axeClean(page);
  await page.goto("/for-responders/brief?county=xyz");
  await expect(page.getByText("That county code did not look right")).toBeVisible();
});

for (const width of [375, 1440]) {
  test(`brief at ${width}px: alert, tonight, top homes in call-list order, 911, axe clean`, async ({ page }) => {
    test.setTimeout(90_000);
    const fips = await firstCounty(page);
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/for-responders/brief?county=${fips}`);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("#main").getByText("Winter alert", { exact: true })).toBeVisible();
    await expect(page.locator("#main").getByText("Tonight", { exact: true })).toBeVisible();
    await expect(page.locator("#main").getByText(/call 911/)).toBeVisible();
    await expect(page.getByText(/CMS inspections: released Dec 2, 2026/)).toBeVisible();

    const briefNames = await page.locator("ol li b").allInnerTexts();
    expect(briefNames.length).toBeGreaterThan(0);
    expect(briefNames.length).toBeLessThanOrEqual(10);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await axeClean(page);
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: `${SHOTS}/brief-${width}.png`, fullPage: true });

    // Same homes, same order as the full call list for that county.
    await page.goto(`/for-responders?county=${fips}`);
    const listNames = await page.locator("tbody tr td:nth-child(2) > div:first-child").allInnerTexts();
    expect(briefNames).toEqual(listNames.slice(0, briefNames.length));
  });
}

test("brief prints on exactly one Letter page (first 6 counties in the picker)", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "PDF needs Chromium");
  test.setTimeout(120_000);
  await page.goto("/for-responders/brief");
  const codes = (await page.locator("#county option:not([disabled])").evaluateAll((els) => els.map((e) => (e as HTMLOptionElement).value))).slice(0, 6);
  expect(codes.length).toBeGreaterThan(0);
  mkdirSync(SHOTS, { recursive: true });
  for (const fips of codes) {
    await page.emulateMedia({ media: "screen" });
    await page.goto(`/for-responders/brief?county=${fips}`);
    await expect(page.locator("#main h1")).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("button", { name: "Print" })).toBeHidden();
    const pdf = await page.pdf({ format: "Letter", preferCSSPageSize: true, printBackground: true });
    if (fips === codes[0]) writeFileSync(`${SHOTS}/brief-${fips}.pdf`, pdf);
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    expect(pages, `county ${fips}`).toBe(1);
  }
});

test("call list links to the brief for the picked county", async ({ page }) => {
  const fips = await firstCounty(page);
  await page.goto(`/for-responders?county=${fips}`);
  await expect(page.getByRole("link", { name: "One-page brief" })).toHaveAttribute("href", `/for-responders/brief?county=${fips}`);
});
