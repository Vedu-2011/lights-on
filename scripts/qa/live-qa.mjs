// Live-site QA (hs1, Dec 19 2026). Read-only: only GET requests against the site you point it at.
//   node scripts/qa/live-qa.mjs [baseUrl] [outDir]
// 1) Crawls every internal link (href/src) from the main pages, 3 levels deep, and records non-200s.
//    Dynamic pages (/home/*, /county/*) are sampled so the crawl stays polite.
// 2) Checks every external link once (GET, 15 s timeout).
// 3) Opens one or more pages per route in Chromium at 375 and 1440 wide: console errors, page errors,
//    failed requests, load time, side scroll, text cut off at the right edge, and text boxes that overlap.
// Writes <outDir>/report.json and full-page screenshots.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = (process.argv[2] ?? "https://lights-on-theta.vercel.app").replace(/\/$/, "");
const OUT = process.argv[3] ?? "/tmp/lights-on-liveqa";
const UA = "LightsOn-LiveQA/1.0 (hackathon site check)";
const MAX_URLS = 500;
const SAMPLE_PER_PATTERN = 6;
const SLOW_MS = 4000;
// Some sites (medicare.gov) start answering 403 after a few hundred quick requests. Check a few links per site only.
const EXTERNAL_PER_HOST = 5;
const START = ["/", "/search", "/search/seattle", "/find", "/map", "/method", "/research", "/developers",
  "/for-responders", "/for-responders/brief", "/storm", "/embed/county/53033", "/does-not-exist-qa"];

fs.mkdirSync(path.join(OUT, "shots"), { recursive: true });

function pattern(p) {
  return p.replace(/^\/(home|county|search|storm|embed\/county|api\/v1\/home|api\/v1\/county|api\/v1\/storm)\/[^/?]+/, "/$1/*").replace(/\?.*$/, "?…");
}

function linksIn(html, from) {
  const internal = [], external = [];
  for (const m of html.matchAll(/\s(?:href|src|content)="([^"]+)"/g)) {
    const raw = m[1].replace(/&amp;/g, "&");
    if (/^(mailto:|tel:|javascript:|data:|#)/i.test(raw)) continue;
    if (!/^(\/|https?:)/.test(raw)) continue;
    const u = new URL(raw, BASE + from);
    if (u.origin !== new URL(BASE).origin) { if (/^https?:/.test(u.protocol)) external.push(u.href); continue; }
    if (u.pathname.startsWith("/_next/")) continue;
    internal.push(u.pathname + u.search);
  }
  return { internal, external };
}

async function get(url, opts = {}) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow", signal: AbortSignal.timeout(opts.timeout ?? 30000) });
    const type = res.headers.get("content-type") ?? "";
    const body = type.includes("text/html") ? await res.text() : (await res.arrayBuffer(), "");
    return { code: res.status, html: body, ms: Date.now() - t0, type };
  } catch (e) {
    return { code: 0, html: "", ms: Date.now() - t0, err: String(e.message ?? e) };
  }
}

async function crawl() {
  const seen = new Map(), perPattern = new Map(), bad = [], slow = [], externals = new Map();
  let level = START.map((u) => ({ url: u, from: "(start)" }));
  START.forEach((u) => seen.set(u, "(start)"));
  for (let depth = 0; depth < 3 && level.length; depth++) {
    const next = [];
    for (const { url, from } of level) {
      const r = await get(BASE + url);
      const expected = url === "/does-not-exist-qa" ? 404 : 200;
      if (r.code !== expected) bad.push({ code: r.code, url, from, err: r.err });
      if (r.ms > SLOW_MS) slow.push({ url, ms: r.ms });
      const { internal, external } = linksIn(r.html, url);
      external.forEach((e) => { if (!externals.has(e)) externals.set(e, url); });
      if (depth === 2) continue;
      for (const link of internal) {
        if (seen.has(link) || seen.size >= MAX_URLS) continue;
        const pat = pattern(link);
        const n = perPattern.get(pat) ?? 0;
        if (pat.includes("*") && n >= SAMPLE_PER_PATTERN) continue;
        perPattern.set(pat, n + 1);
        seen.set(link, url);
        next.push({ url: link, from: url });
      }
    }
    level = next;
  }
  const extBad = [], perHost = new Map();
  for (const [href, from] of externals) {
    const host = new URL(href).host;
    const n = perHost.get(host) ?? 0;
    if (n >= EXTERNAL_PER_HOST) continue;
    perHost.set(host, n + 1);
    const r = await get(href, { timeout: 15000 });
    if (r.code < 200 || r.code >= 400) extBad.push({ code: r.code, href, from, err: r.err });
  }
  return { crawled: [...seen.keys()], patterns: Object.fromEntries(perPattern), bad, slow, externalCount: externals.size, extBad };
}

const PAGE_CHECK = () => {
  const vw = document.documentElement.clientWidth;
  const sideScroll = document.documentElement.scrollWidth - vw;
  const visible = (el) => { const s = getComputedStyle(el); return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05; };
  const boxes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const clipped = (el) => { for (let a = el; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a); if (/(hidden|auto|scroll|clip)/.test(o.overflowX + o.overflowY) && a.scrollWidth > a.clientWidth + 1) return true; } return false; };
  let n;
  while ((n = walker.nextNode()) && boxes.length < 1500) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el || !visible(el) || el.closest("svg,script,style,noscript,[aria-hidden=true],.sr-only")) continue;
    // Text inside a closed <details> is not drawn (Chrome still reports boxes for it).
    const shut = el.closest("details:not([open])");
    if (shut && !el.closest("summary")) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) {
      if (b.width < 2 || b.height < 2) continue;
      boxes.push({ x: b.left, y: b.top + scrollY, w: b.width, h: b.height, t: n.textContent.trim().slice(0, 40), el, inScroller: clipped(el) });
    }
  }
  // Partly off the screen only: a box fully off the screen is hidden on purpose (the skip link).
  const cutOff = boxes.filter((b) => !b.inScroller && b.x + b.w > 0 && b.x < vw && (b.x + b.w > vw + 1 || b.x < -1)).slice(0, 8).map((b) => b.t);
  boxes.sort((a, b) => a.y - b.y);
  const overlaps = [];
  for (let i = 0; i < boxes.length && overlaps.length < 10; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length && boxes[j].y < a.y + a.h; j++) {
      const b = boxes[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ix > 3 && iy > Math.min(a.h, b.h) * 0.4) overlaps.push(`${a.t} ⟷ ${b.t}`);
    }
  }
  return { sideScroll, cutOff, overlaps, title: document.title, h1: document.querySelector("h1")?.textContent?.trim().slice(0, 80) ?? null };
};

async function browse(urls) {
  const browser = await chromium.launch();
  const results = [];
  for (const width of [375, 1440]) {
    const ctx = await browser.newContext({ viewport: { width, height: width === 375 ? 812 : 900 }, userAgent: UA + " Chrome" });
    for (const url of urls) {
      const page = await ctx.newPage();
      const consoleErrors = [], pageErrors = [], failed = [];
      page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)); });
      page.on("pageerror", (e) => pageErrors.push(String(e.message).slice(0, 200)));
      page.on("response", (r) => { if (r.status() >= 400 && !r.url().includes("does-not-exist-qa")) failed.push(`${r.status()} ${r.url().slice(0, 120)}`); });
      page.on("requestfailed", (r) => { const f = r.failure()?.errorText ?? ""; if (!f.includes("ERR_ABORTED")) failed.push(`FAIL ${f} ${r.url().slice(0, 120)}`); });
      const t0 = Date.now();
      let status = 0, loadMs = 0, check = null, err = null;
      try {
        const res = await page.goto(BASE + url, { waitUntil: "load", timeout: 45000 });
        status = res?.status() ?? 0;
        loadMs = Date.now() - t0;
        await page.waitForTimeout(1200);
        check = await page.evaluate(PAGE_CHECK);
        const name = `${width}-${url.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "root"}.jpg`;
        const shot = { path: path.join(OUT, "shots", name), type: "jpeg", quality: 55 };
        // Very long pages (the full call list) are too tall to encode as one image: fall back to the first screen.
        await page.screenshot({ ...shot, fullPage: true }).catch(() => page.screenshot(shot));
      } catch (e) { err = String(e.message ?? e).slice(0, 200); }
      results.push({ width, url, status, loadMs, err, consoleErrors, pageErrors, failed, ...check });
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  return results;
}

const crawlRes = await crawl();
console.log(`crawled ${crawlRes.crawled.length} urls, ${crawlRes.bad.length} bad, ${crawlRes.externalCount} external (${crawlRes.extBad.length} bad)`);
// Browse every page-like (HTML) url: all non-dynamic routes plus up to 2 samples per dynamic pattern.
const htmlish = crawlRes.crawled.filter((u) => !/^\/(api|research\/dataset|for-responders\/csv|method\/proof|find\/index|map\/)/.test(u) && !/\.(csv|json|png|jpg|svg|ico|txt|xml|zip|ipynb|pdf)(\?|$)/.test(u));
const picked = [], taken = new Map();
for (const u of htmlish) { const p = pattern(u); const n = taken.get(p) ?? 0; if (n < (p.includes("*") ? 2 : 1)) { picked.push(u); taken.set(p, n + 1); } }
console.log(`browsing ${picked.length} pages at 375 + 1440`);
const pages = await browse(picked);
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ base: BASE, at: new Date().toISOString(), crawl: crawlRes, pages }, null, 2));
const problems = pages.filter((p) => p.err || (p.status !== 200 && !p.url.includes("does-not-exist")) || p.consoleErrors.length || p.pageErrors.length || p.failed.length || p.sideScroll > 0 || p.cutOff?.length || p.overlaps?.length || p.loadMs > SLOW_MS);
console.log(`pages with something to look at: ${problems.length}`);
for (const p of problems) console.log(JSON.stringify({ w: p.width, url: p.url, status: p.status, ms: p.loadMs, err: p.err, ce: p.consoleErrors, pe: p.pageErrors, failed: p.failed, side: p.sideScroll, cut: p.cutOff, ov: p.overlaps }));
for (const b of crawlRes.bad) console.log("BAD LINK", JSON.stringify(b));
for (const b of crawlRes.extBad) console.log("BAD EXTERNAL", JSON.stringify(b));
for (const s of crawlRes.slow) console.log("SLOW", JSON.stringify(s));
