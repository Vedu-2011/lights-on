import { chromium } from "@playwright/test";
// node tests/ui/hs2-r10-shots.mjs <out dir>  (server on 3022)
const out = process.argv[2];
const base = "http://localhost:3022";
const pages = [
  ["method", "/method", "findings"],
  ["research", "/research", "outages"],
  ["research-limits", "/research", "limits"],
  ["storm", "/storm", null],
  ["uri", "/storm/uri-2021", null],
  ["elliott", "/storm/elliott-2022", null],
  ["responders", "/for-responders", null],
  ["brief", "/for-responders/brief", null],
];
const b = await chromium.launch();
for (const w of [375, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  for (const [name, path, anchor] of pages) {
    await p.goto(base + path, { waitUntil: "networkidle" });
    if (anchor) await p.evaluate((id) => document.getElementById(id)?.scrollIntoView(), anchor);
    await p.screenshot({ path: `${out}/${name}-${w}.png` });
  }
  await p.close();
}
await b.close();
