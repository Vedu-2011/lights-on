import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Round 13 polish: phone nav on one line, Find → /find, storm cards with numbers, short call list intro. */

async function axeClean(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("phone nav fits on one line at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/storm");
  const tops = await page.locator("nav[aria-label='Main'] a").evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top)));
  expect(tops).toHaveLength(4); // redesign-ui cut the nav to 4 links (DESIGN-GUIDE: max 4)
  expect(new Set(tops).size).toBe(1);
});

test("Find goes to /find and stays lit on /find and /search results", async ({ page }) => {
  await page.goto("/");
  const find = page.locator("nav[aria-label='Main'] a", { hasText: "Find" });
  await expect(find).toHaveAttribute("href", "/find");
  for (const path of ["/find", "/search", "/search/pines"]) {
    await page.goto(path);
    await expect(page.locator("nav[aria-label='Main'] a", { hasText: "Find" })).toHaveAttribute("aria-current", "page");
  }
});

for (const width of [375, 1440]) {
  test(`/storm at ${width}px shows a card per storm with home counts, axe clean`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/storm");
    const cards = page.locator("main a[href^='/storm/']");
    await expect(cards).toHaveCount(2);
    for (const i of [0, 1]) {
      const text = (await cards.nth(i).innerText()).replace(/\s+/g, " ");
      expect(text).toMatch(/Winter Storm (Uri|Elliott)/);
      expect(text).toMatch(/[\d,]+ homes under an alert/);
      expect(text).toMatch(/[\d,]+ cited for emergency power or supplies/);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await axeClean(page);
  });
}

test("storm page says its two numbers right under the title, matching the whole-storm facts", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  const lead = ((await page.locator("h1 + p").innerText()) ?? "").replace(/\s+/g, " ");
  const m = lead.match(/([\d,]+) nursing homes across the US were in counties under a winter alert.*?([\d,]+) of them were cited/);
  expect(m, lead).not.toBeNull();
  const facts = (await page.locator("main").innerText()).replace(/\s+/g, " ");
  expect(facts).toContain(`${m![1]} nursing homes in counties under a winter alert at some point`);
  expect(facts).toContain(`${m![2]} of them cited for emergency power or supplies`);
});

for (const width of [375, 1440]) {
  test(`/for-responders at ${width}px: short intro, the two downloads sit side by side`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/for-responders");
    const intro = (await page.locator("h1 + p").innerText()).replace(/\s+/g, " ");
    expect(intro).toMatch(/[\d,]+ homes? with any power/);
    expect(intro).toMatch(/[\d,]+ of them (was|were) cited/);
    expect(intro).toContain("Call from the top.");
    const csv = await page.getByRole("link", { name: "Download CSV" }).boundingBox();
    const brief = await page.getByRole("link", { name: "One-page brief" }).boundingBox();
    expect(Math.abs(csv!.y - brief!.y)).toBeLessThanOrEqual(1);
    await expect(page.getByText("A citation is a place to start asking, not a prediction.")).toBeVisible();
  });
}
