// Full-page screenshots of every page at 375 and 1440 into docs/shots/. Usage: node tests/ui/shots-all.mjs <base> <ccn>
import { chromium } from "@playwright/test";
const [, , base, ccn] = process.argv;
const pages = {
  tonight: "/",
  county: "/county/53033",
  home: `/home/${ccn}`,
  search: "/search",
  "search-results": "/find?q=seattle",
  "for-responders": "/for-responders?county=53033",
  "storm-uri": "/storm/uri-2021",
  "storm-elliott": "/storm/elliott-2022",
  method: "/method",
  "not-found": "/home/999999",
};
const b = await chromium.launch();
for (const w of [375, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  for (const [name, path] of Object.entries(pages)) {
    await p.goto(base + path, { waitUntil: "networkidle" });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `../_data/lightson/work/hs1-r7/before/${name}-${w}.png`, fullPage: true });
  }
  if (w === 1440) {
    await p.goto(base + "/", { waitUntil: "networkidle" });
    await p.locator('label[for="mv-us"]').click();
    await p.waitForTimeout(800);
    await p.locator(".mapviews").screenshot({ path: "../_data/lightson/work/hs1-r7/before/tonight-whole-us-1440.png" });
  }
}
await b.close();
