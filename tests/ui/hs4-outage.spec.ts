import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import homes from "../../public-data/homes.json";

async function expectAxeClean(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

for (const width of [375, 1440]) {
  test(`/storm/uri-2021 outage layer at ${width}px: toggle, legend, source line, axe clean`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/storm/uri-2021");
    const outages = page.getByRole("button", { name: "Power outages (EAGLE-I)" });
    await expect(outages).toHaveAttribute("aria-pressed", "false");
    await outages.click();
    await expect(outages).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("No data (no row listed)", { exact: true })).toBeVisible();
    await expect(page.getByText(/A county with no row is shown as no data, not as zero/)).toBeVisible();
    await expect(page.getByText(/counties? (has|have) 10% or more of customers out/)).toBeVisible();
    await expect(page.locator("#replay-map path[data-c]").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "doi:10.1038/s41597-024-03095-5" })).toBeVisible();
    await expect(page.getByText(/EAGLE-I's utility feeds covered 82% to 94% of Texas/)).toBeVisible();
    await expect(page.getByText(/23<\/b> of the <b>26|23 of the 26/).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await expectAxeClean(page);
    await page.getByRole("button", { name: "Winter alerts" }).click();
    await expect(page.getByText("Advisory or watch")).toBeVisible();
    await expectAxeClean(page);
  });
}

test("a home page shows how its county did in the past storms", async ({ page }) => {
  const home = (homes as { ccn: string; countyFips: string }[]).find((h) => h.countyFips === "48201")!;
  await page.goto(`/home/${home.ccn}`);
  await expect(page.getByRole("heading", { name: "This county in past storms" })).toBeVisible();
  await expect(page.getByText(/county peak: .* of customers out \(EAGLE-I\)/).first()).toBeVisible();
  await expectAxeClean(page);
});
