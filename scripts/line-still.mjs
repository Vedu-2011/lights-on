// Makes public/clips/line.webp and line-840.webp: still frames of the 3D power line with a see-through background.
// usage: node scripts/line-still.mjs [--test out.png]
import { build } from "esbuild";
import sharp from "sharp";
import { chromium } from "@playwright/test";

const test = process.argv[2] === "--test" ? process.argv[3] : null;
const js = (await build({ entryPoints: ["scripts/line-still-entry.ts"], bundle: true, write: false, format: "iife" })).outputFiles[0].text;
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1800, height: 840 } });
page.on("pageerror", (e) => console.error(e));
page.on("console", (m) => { if (m.type() === "error") console.error(m.text()); });
await page.setContent("<style>body{margin:0;background:transparent}canvas{display:block}</style><canvas></canvas>");
await page.addScriptTag({ content: js });
await page.evaluate(() => window.still(1800, 840, 1200)); // the slot is 1200 wide: the picture is 150% of it
const png = await page.locator("canvas").screenshot({ omitBackground: true });
if (test) await sharp(png).flatten({ background: "#0D141C" }).toFile(test);
else {
  await sharp(png).webp({ quality: 74, alphaQuality: 100 }).toFile("public/clips/line.webp");
  await sharp(png).resize(840).webp({ quality: 70, alphaQuality: 100 }).toFile("public/clips/line-840.webp"); // phones
}
await browser.close();
