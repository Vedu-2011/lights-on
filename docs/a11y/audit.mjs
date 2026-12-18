// Run: PORT=3025 node docs/a11y/audit.mjs > docs/a11y/audit-output.json   (report-only; reads pages, changes nothing)
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const base = `http://localhost:${process.env.PORT ?? 3025}`;
const paths = ["/", "/search", "/search/seattle", "/search/zzqq", "/county/53033", "/county/06003", "/county/00000", "/home/505182", "/home/ZZZZZZ", "/storm/uri-2021", "/method", "/for-responders", "/developers", "/es"];
const out = { axe: {}, structure: {}, keyboard: {}, zoom: {}, motion: {}, print: {}, mapImages: {} };
const b = await chromium.launch();
for (const w of [375, 1440]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage();
  for (const p of paths) {
    const r = await page.goto(base + p).catch((e) => null);
    if (!r) { out.axe[`${p}@${w}`] = "load-fail"; continue; }
    const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    out.axe[`${p}@${w}`] = res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes[0]?.target?.join(" ").slice(0, 80) }));
    if (w === 375) {
      out.structure[p] = await page.evaluate(() => {
        const q = (s) => [...document.querySelectorAll(s)];
        const heads = q("h1,h2,h3,h4,h5,h6").map((h) => +h.tagName[1]);
        const jumps = heads.filter((h, i) => i > 0 && h - heads[i - 1] > 1).length;
        return {
          lang: document.documentElement.lang, title: document.title,
          landmarks: { main: q("main,[role=main]").length, nav: q("nav").length, header: q("header").length, footer: q("footer").length },
          h1: q("h1").length, headingJumps: jumps, headings: q("h1,h2,h3").map((h) => h.tagName + ":" + h.textContent.trim().slice(0, 50)),
          imgsNoAlt: q("img:not([alt])").length,
          imgs: q("img").map((i) => ({ alt: i.alt, src: i.getAttribute("src")?.slice(0, 40) })),
          svgs: q("svg").map((s) => ({ role: s.getAttribute("role"), label: s.getAttribute("aria-label"), hidden: s.getAttribute("aria-hidden") })),
          skip: q("a[href='#main']").length, linksNoName: q("a").filter((a) => !(a.textContent.trim() || a.getAttribute("aria-label"))).length,
        };
      });
      // keyboard walk: tab through, record focus order + whether a visible outline/box-shadow exists
      await page.goto(base + p);
      const seq = [];
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press("Tab");
        const f = await page.evaluate(() => {
          const e = document.activeElement; if (!e || e === document.body) return null;
          const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
          return { tag: e.tagName.toLowerCase(), name: (e.getAttribute("aria-label") || e.textContent || e.getAttribute("href") || "").trim().slice(0, 40),
            outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0, shadow: cs.boxShadow !== "none", inView: r.bottom > 0 && r.top < innerHeight, w: Math.round(r.width), h: Math.round(r.height) };
        });
        if (!f) break; seq.push(f);
        if (seq.length > 2 && seq[0].name === f.name && seq.length > 5) break;
      }
      out.keyboard[p] = { stops: seq.length, noVisibleFocus: seq.filter((s) => !s.outline && !s.shadow).map((s) => s.tag + ":" + s.name), first: seq.slice(0, 3).map((s) => s.name), small: seq.filter((s) => s.w < 24 || s.h < 24).map((s) => s.tag + ":" + s.name + `(${s.w}x${s.h})`) };
    }
  }
  await ctx.close();
}
// 200% zoom (== 640 CSS px wide at 1280) and 400% (320px): horizontal overflow
for (const [label, w] of [["200%", 640], ["400%", 320]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 } }); const page = await ctx.newPage();
  out.zoom[label] = {};
  for (const p of paths) { await page.goto(base + p); out.zoom[label][p] = await page.evaluate(() => ({ overflowPx: document.documentElement.scrollWidth - innerWidth })); }
  await ctx.close();
}
// reduced motion: anything still animating/transitioning on the replay?
{
  const ctx = await b.newContext({ viewport: { width: 375, height: 900 }, reducedMotion: "reduce" }); const page = await ctx.newPage();
  await page.goto(base + "/storm/uri-2021");
  out.motion.replay = await page.evaluate(() => ({
    autoplay: !!document.querySelector("[aria-pressed=true]"), anims: document.getAnimations().length,
    controls: [...document.querySelectorAll("button,input")].map((e) => e.tagName + ":" + (e.getAttribute("aria-label") || e.textContent.trim()).slice(0, 30)),
  }));
  await page.goto(base + "/");
  out.motion.home = await page.evaluate(() => ({ anims: document.getAnimations().length }));
  await ctx.close();
}
// print
{
  const ctx = await b.newContext({ viewport: { width: 800, height: 1000 } }); const page = await ctx.newPage();
  for (const p of ["/", "/county/53033", "/home/505182", "/for-responders"]) {
    await page.goto(base + p); await page.emulateMedia({ media: "print" });
    out.print[p] = await page.evaluate(() => ({ overflowPx: document.documentElement.scrollWidth - innerWidth, hiddenNav: getComputedStyle(document.querySelector("nav,.nav") ?? document.body).display, bg: getComputedStyle(document.body).backgroundColor, text: getComputedStyle(document.body).color, openDetails: document.querySelectorAll("details:not([open])").length }));
  }
  await ctx.close();
}
await b.close();
console.log(JSON.stringify(out, null, 1));
