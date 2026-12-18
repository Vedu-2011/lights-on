import { chromium } from "@playwright/test";
const out = process.argv[2];
const b = await chromium.launch();
for (const w of [375, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto("http://localhost:3022/research", { waitUntil: "networkidle" });
  await p.screenshot({ path: `${out}/research-${w}.png`, fullPage: true });
  await p.evaluate(() => document.getElementById("validation").scrollIntoView());
  await p.screenshot({ path: `${out}/research-validation-${w}.png` });
  await p.evaluate(() => document.getElementById("open-questions").scrollIntoView());
  await p.screenshot({ path: `${out}/research-questions-${w}.png` });
  await p.close();
}
await b.close();
