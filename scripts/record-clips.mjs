// Records the short silent loops of the REAL app that the home page shows. Every frame is a 2x screenshot at a scripted moment.
// Real public data only (storm replays, the CMS file, tonight's alerts). Needs a running production server and ffmpeg:
//   npx next start -p 3123   then   node scripts/record-clips.mjs [baseUrl] [only,these,names]
// Output: public/clips/<name>.mp4 (H.264, no sound) + <name>.jpg (first frame)
import { chromium } from "@playwright/test";
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const run = promisify(execFile);
const BASE = process.argv[2] ?? "http://localhost:3123";
const ONLY = process.argv[3]?.split(",");
const OUT = "public/clips";
const FPS = 24;
const TALL = { width: 400, height: 500 }, WIDE = { width: 760, height: 540 };
mkdirSync(OUT, { recursive: true });
const CLEAN = `:focus-visible{outline:none!important} .strip,.mast,.skip,.foot,nextjs-portal{display:none!important} *{animation:none!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important;scrollbar-width:none!important}`;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Each clip gets a small kit: hold(seconds), moveTo(selector or y), type(selector, words), page. */
const replay = async ({ page, hold, moveTo }) => {
  await moveTo("#replay-map, .replay, figure", true);
  const slider = page.locator("input[type=range]").first();
  const max = Number(await slider.getAttribute("max")), min = Number((await slider.getAttribute("min")) ?? 0);
  const n = Math.min(26, max - min);
  for (let i = 0; i <= n; i++) { await slider.fill(String(min + Math.round(((max - min) * i) / n))); await hold(i === n ? 1.2 : 0.2); }
};
const CLIPS = [
  { name: "uri", path: "/storm/uri-2021", view: WIDE, w: 960, go: replay },
  { name: "elliott", path: "/storm/elliott-2022", view: TALL, w: 560, go: replay },
  { name: "find", path: "/find", view: TALL, w: 560, go: async ({ page, hold, moveTo, type }) => {
    await moveTo(0, true); await hold(0.7); await type("main input[type=search], main input", "Buffalo"); await page.waitForTimeout(900); await hold(0.8); await moveTo(260); await hold(1.2); } },
  { name: "calls", path: "/for-responders", view: TALL, w: 560, go: async ({ hold, moveTo }) => {
    await moveTo("main li, main table", true); await hold(0.6); await moveTo("+520"); await hold(0.7); await moveTo("+520"); await hold(0.9); } },
  { name: "extension", path: null, view: TALL, w: 560 },
];

async function record(browser, clip) {
  const dir = mkdtempSync(join(tmpdir(), `clip-${clip.name}-`));
  const list = [];
  let n = 0;
  const ctx = await browser.newContext({ viewport: clip.view, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const shot = () => page.screenshot({ path: join(dir, `${String(n++).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 });
  const hold = async (s) => { await shot(); list.push([n - 1, s]); }; // a hold costs one screenshot
  const moveTo = async (to, jump = false) => {
    const from = await page.evaluate(() => scrollY);
    const y = await page.evaluate((t) => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const want = typeof t === "number" ? t : t.startsWith("+") ? scrollY + Number(t) : (() => { const el = document.querySelector(t); if (!el) throw new Error(`no ${t}`); return el.getBoundingClientRect().top + scrollY - 12; })();
      return Math.max(0, Math.min(max, Math.round(want)));
    }, to);
    if (jump) return page.evaluate((v) => scrollTo(0, v), y);
    for (let f = 1; f <= FPS; f++) { await page.evaluate((v) => scrollTo(0, v), from + (y - from) * ease(f / FPS)); await shot(); list.push([n - 1, 1 / FPS]); }
  };
  const type = async (sel, words) => { for (let i = 1; i <= words.length; i++) { await page.fill(sel, words.slice(0, i)); await hold(0.13); } };
  if (clip.path) {
    await page.goto(BASE + clip.path, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: CLEAN });
    await page.evaluate(() => document.fonts.ready);
    await clip.go({ page, hold, moveTo, type });
  } else {
    // the extension's own popup, with tonight's alerts from the local server and a stand-in for the browser's storage
    await page.addInitScript(() => { window.chrome = { storage: { local: { get: (_k, f) => f({}), set: (_v, f) => f?.() } } }; });
    const tonight = await (await fetch(`${BASE}/api/v1/tonight`)).json();
    await page.route("https://lights-on-theta.vercel.app/**", (r) => r.fulfill({ json: tonight, headers: { "access-control-allow-origin": "*" } }));
    await page.goto(`file://${resolve("extension/popup.html")}`);
    await page.locator("#tonight .stats").waitFor();
    await page.addStyleTag({ content: `${CLEAN} html,body{width:400px!important;background:#0D141C!important}` });
    await hold(1.6);
    const county = tonight.counties[0]; // the first on tonight's list
    await page.locator("#county-input").scrollIntoViewIfNeeded(); await moveTo("+400");
    await type("#county-input", county.fips);
    await page.click("#county-form button"); await hold(2); await moveTo(0); await hold(0.3);
  }
  await ctx.close();
  const file = (i) => `file '${join(dir, `${String(i).padStart(4, "0")}.jpg`)}'`;
  writeFileSync(join(dir, "list.txt"), list.map(([i, s]) => `${file(i)}\nduration ${s.toFixed(4)}`).join("\n") + `\n${file(n - 1)}\n`);
  const size = `scale=${clip.w}:-2:flags=lanczos`;
  const ff = (...a) => run("ffmpeg", ["-nostdin", "-loglevel", "error", "-y", ...a]);
  await ff("-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"), "-vf", `${size},fps=${FPS}`, "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", join(OUT, `${clip.name}.mp4`));
  await ff("-i", join(dir, "0000.jpg"), "-vf", size, "-q:v", "4", join(OUT, `${clip.name}.jpg`));
  console.log(`${clip.name}: ${list.reduce((a, [, s]) => a + s, 0).toFixed(1)} s`);
}

const browser = await chromium.launch();
const results = await Promise.allSettled(CLIPS.filter((c) => !ONLY || ONLY.includes(c.name)).map((c) => record(browser, c)));
await browser.close();
const bad = results.filter((r) => r.status === "rejected");
bad.forEach((r) => console.error(String(r.reason).slice(0, 400)));
process.exit(bad.length ? 1 : 0);
