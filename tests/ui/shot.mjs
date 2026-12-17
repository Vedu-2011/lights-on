import { chromium } from "@playwright/test";
const [,, url, out, w] = process.argv;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: Number(w), height: 900 } });
await p.goto(url, { waitUntil: "networkidle" }); await p.screenshot({ path: out, fullPage: true }); await b.close();
