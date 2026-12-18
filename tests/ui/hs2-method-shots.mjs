import { chromium } from "@playwright/test";
const out = process.argv[2];
const b = await chromium.launch();
for (const w of [375, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto("http://localhost:3028/method", { waitUntil: "networkidle" });
  await p.screenshot({ path: `${out}/method-${w}.png`, fullPage: true });
  await p.goto("http://localhost:3028/method#findings", { waitUntil: "networkidle" });
  await p.screenshot({ path: `${out}/method-findings-${w}.png` });
  await p.locator("#checked").scrollIntoViewIfNeeded();
  await p.evaluate(() => document.getElementById("checked").scrollIntoView());
  await p.screenshot({ path: `${out}/method-checked-${w}.png` });
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log(w, "overflow px", overflow);
  await p.close();
}
await b.close();
