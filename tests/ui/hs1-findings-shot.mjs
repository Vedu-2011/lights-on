import { chromium } from "@playwright/test";
const b = await chromium.launch();
for (const w of [375, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto("http://localhost:3020/", { waitUntil: "networkidle" });
  const el = p.locator("section.findings");
  await el.scrollIntoViewIfNeeded();
  await p.screenshot({ path: `docs/shots/r5/home-findings-${w}.png`, clip: { ...(await el.boundingBox()), x: 0, width: w, y: (await el.boundingBox()).y - 40, height: (await el.boundingBox()).height + 80 } });
  console.log(w, await p.evaluate(() => document.documentElement.scrollWidth));
  await p.close();
}
await b.close();
