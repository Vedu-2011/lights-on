import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/for-responders", "/storm/uri-2021", "/storm/elliott-2022", "/method"];

for (const path of PAGES) {
  for (const width of [375, 1440]) {
    test(`${path} at ${width}px loads, no horizontal scroll, axe clean`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
}

test("storm slider changes the counts", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  const slider = page.getByRole("slider");
  const before = await page.locator("main").innerText();
  await slider.fill("20");
  expect(await page.locator("main").innerText()).not.toBe(before);
});

test("Uri at Feb 15, 6 PM Central shows Texas under a warning and the map", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  await expect(page.getByText("12,046").first()).toBeVisible();
  await expect(page.locator("#replay-map svg")).toBeVisible();
  await page.getByRole("slider").fill("12");
  await expect(page.getByText("Mon, Feb 15, 6:00 PM CST")).toBeVisible();
  await expect(page.getByText(/Wind Chill Warning: 116/)).toBeVisible();
  const fill = await page.locator('#replay-map [data-c="48113"]').evaluate((el) => getComputedStyle(el).fill);
  expect(fill).not.toBe("transparent");
});

test("Elliott shows Eastern Time", async ({ page }) => {
  await page.goto("/storm/elliott-2022");
  await expect(page.getByText(/ EST$/).first()).toBeVisible();
});

test("method proof CSV downloads, 40 homes", async ({ request }) => {
  const res = await request.get("/method/proof/handcheck-40.csv");
  expect(res.ok()).toBe(true);
  expect((await res.text()).trim().split("\n")).toHaveLength(41);
  expect((await request.get("/method/proof/homes.json")).status()).toBe(404);
});

test("responders CSV downloads", async ({ request }) => {
  const res = await request.get("/for-responders/csv");
  expect(res.ok()).toBe(true);
  expect(await res.text()).toContain("Called,Notes");
});
