// Round 10 screenshots (hs1): home, a county page and /research at 375 and 1440 into docs/screenshots/r10/.
// Usage: node tests/ui/hs1-r10-shots.mjs http://localhost:3020 <county fips>
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const [, , base = "http://localhost:3020", fips = "53033"] = process.argv;
const out = "docs/screenshots/r10";
mkdirSync(out, { recursive: true });
const pages = { tonight: "/", county: `/county/${fips}`, research: "/research", developers: "/developers" };

const browser = await chromium.launch();
for (const width of [375, 1440]) {
  const page = await browser.newPage({ viewport: { width, height: width === 375 ? 667 : 900 } });
  for (const [name, path] of Object.entries(pages)) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/${name}-${width}.png`, fullPage: name !== "tonight" });
    if (name === "tonight") await page.screenshot({ path: `${out}/${name}-${width}-full.png`, fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`saved to ${out}`);
