import { chromium } from "@playwright/test";
const base = "http://localhost:3022";
const shots = { "for-responders": "/for-responders?county=53033", "storm-uri": "/storm/uri-2021", "storm-elliott": "/storm/elliott-2022", "method": "/method" };
const b = await chromium.launch();
for (const [name, url] of Object.entries(shots)) for (const w of [375, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto(base + url, { waitUntil: "networkidle" });
  await p.screenshot({ path: `docs/shots/${name}-${w}.png`, fullPage: true }); await p.close();
}
const p = await b.newPage();
await p.goto(base + "/for-responders?county=53033", { waitUntil: "networkidle" });
await p.emulateMedia({ media: "print" });
await p.pdf({ path: "docs/shots/for-responders-print.pdf", format: "Letter", preferCSSPageSize: true });
await p.setViewportSize({ width: 816, height: 1056 });
await p.screenshot({ path: "docs/shots/for-responders-print-p1.png" });
const all = await b.newPage();
await all.goto(base + "/for-responders", { waitUntil: "networkidle" });
await all.pdf({ path: "/tmp/hs2-all-print.pdf", format: "Letter", preferCSSPageSize: true });
await b.close();
