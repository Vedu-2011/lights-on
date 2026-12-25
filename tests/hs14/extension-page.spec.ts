import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [375, 1440]) {
  test(`/extension at ${width}px: download link, 4 steps, privacy line, no side scroll, axe 0 serious/critical`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 800 });
    const res = await page.goto("/extension");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText("Lights On for Chrome");
    const download = page.getByRole("link", { name: "Download the extension (.zip)" });
    await expect(download).toHaveAttribute("href", "/lights-on-extension.zip");
    await expect(page.locator("ol li")).toHaveCount(4);
    await expect(page.getByText("sends only that id to this site")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const zip = await request.get("/lights-on-extension.zip");
    expect(zip.status()).toBe(200);
    expect((await zip.body()).subarray(0, 2).toString()).toBe("PK");
    const bad = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => v.id)).toEqual([]);
    if (width === 1440) await page.screenshot({ path: "docs/screenshots/extension/page-1440.png", fullPage: true });
    if (width === 375) await page.screenshot({ path: "docs/screenshots/extension/page-375.png", fullPage: true });
  });
}

test("the footer and /for-responders link to /extension", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer").getByRole("link", { name: "Chrome extension" })).toHaveAttribute("href", "/extension");
  await page.goto("/for-responders");
  await expect(page.getByRole("link", { name: "Get the Lights On Chrome extension" })).toHaveAttribute("href", "/extension");
});
