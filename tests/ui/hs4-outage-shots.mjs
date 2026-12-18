// Screenshots of the outage layer: node tests/ui/hs4-outage-shots.mjs (needs the app on PORT, default 3024).
import { chromium } from "@playwright/test";
const base = `http://localhost:${process.env.PORT ?? 3024}`;
const browser = await chromium.launch();
for (const width of [375, 1440]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(`${base}/storm/uri-2021?t=12`);
  await page.getByRole("button", { name: "Power outages (EAGLE-I)" }).click();
  await page.locator("#replay-map").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `docs/screenshots/hs4-outage/uri-outage-${width}.png`, fullPage: false });
  await page.close();
}
await browser.close();
