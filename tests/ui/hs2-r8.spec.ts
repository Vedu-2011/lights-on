import { expect, test } from "@playwright/test";

test("replay: snapshot line is not live while playing, live again when paused", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/storm/uri-2021");
  const when = page.locator("p[aria-live]").first();
  await expect(when).toHaveAttribute("aria-live", "polite");
  await page.getByRole("button", { name: "Play from the start" }).click();
  await expect(when).toHaveAttribute("aria-live", "off");
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(when).toHaveAttribute("aria-live", "polite");
  await expect(page.getByRole("status").filter({ hasText: /^Paused$/ })).toHaveCount(1);
});

test("replay with reduced motion: the button steps and says Next snapshot", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/storm/uri-2021");
  await page.getByRole("button", { name: "Start from the first snapshot" }).click();
  await expect(page.getByText(/^Snapshot 1 of/)).toBeVisible();
  await page.getByRole("button", { name: "Next snapshot" }).click();
  await expect(page.getByText(/^Snapshot 2 of/)).toBeVisible();
});

test("replay chart label names the peaks; warning and advisory colors differ clearly", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  const chart = page.locator("svg[role=img][aria-label^='Counties under an alert at each snapshot']");
  await expect(chart).toHaveAttribute("aria-label", /Most counties: [\d,]+ at .+Most homes cited for emergency power or supplies in one snapshot: [\d,]+ at /);
  const [adv, warn] = await page.locator("p[class*='key'] i").evaluateAll((els) => els.slice(0, 2).map((e) => getComputedStyle(e).backgroundColor));
  const lum = (rgb: string) => {
    const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  expect(lum(warn!) - lum(adv!)).toBeGreaterThan(50);
});

test("Uri page: Winter Storm Warning at some point", async ({ page }) => {
  await page.goto("/storm/uri-2021");
  await expect(page.getByText(/had a Winter Storm Warning at some point in the storm/)).toBeVisible();
});
