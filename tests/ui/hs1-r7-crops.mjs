// Viewport crops of the 5 polish fixes (r7). Usage: node tests/ui/hs1-r7-crops.mjs <base> <ccn>
import { chromium } from "@playwright/test";
const [, , base, ccn] = process.argv;
const b = await chromium.launch();
const shot = async (w, path, sel, name) => {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto(base + path, { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  await p.locator(sel).first().screenshot({ path: `docs/shots/r7/after/${name}.png` });
  await p.close();
};
await shot(1440, "/county/53033", "ol.homes", "county-rows-1440");
await shot(375, "/county/53033", "ol.homes li >> nth=0", "county-row-375");
await shot(1440, `/home/${ccn}`, ".alertline", "home-alertline-1440");
await shot(375, "/", ".go-next", "tonight-then-375");
await shot(1440, "/county/53033", ".foot", "foot-1440");
await b.close();
