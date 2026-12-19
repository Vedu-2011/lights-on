# Speed check, round 10 (Dec 18, 2026, hs7)

Tool: Lighthouse 12.8.2 (headless Chrome, MacBook). Build: `next build && next start -p 3036` on `next` at c20a9de
(production build, local server, so no network lag to the server: every page has about 450 ms before the first byte under
Lighthouse's "slow phone" throttling and about 0 ms in real life on the same laptop).
One run per row (a second run can move TBT by about 100 ms). Mobile = Lighthouse default phone (slow 4G, 4x slower CPU).
Desktop = Lighthouse desktop preset. Raw JSON is not committed (it is 1 MB per run); the numbers below are copied from it.

## Scores (0–100)

| Page | Phone speed | Desktop speed | Accessibility | Best practices | SEO |
|---|---|---|---|---|---|
| `/` | **87** | 100 | 100 | 100 | 100 |
| `/storm/uri-2021` | **86** | 100 | 100 | 100 | 100 |
| `/research` | **95** | 100 | 100 | 100 | 100 |
| `/county/48201` (Harris, TX: the biggest page) | **69** | 100 | 100 | 100 | 100 |

Accessibility, best practices and SEO are 100 on all 8 runs.

## The numbers behind the phone scores

| Page | First paint | Biggest paint (LCP) | Blocked time (TBT) | Layout jump (CLS) | Page weight |
|---|---|---|---|---|---|
| `/` | 0.9 s | 2.9 s | 350 ms | 0 | 455 KiB |
| `/storm/uri-2021` | 1.1 s | 3.0 s | 340 ms | 0 | 419 KiB |
| `/research` | 1.1 s | 3.0 s | 0 ms | 0 | 402 KiB |
| `/county/48201` | 0.9 s | 3.3 s | **1,030 ms** | 0.035 | 468 KiB |

Desktop: every page paints in 0.2–0.4 s, biggest paint 0.7–0.8 s, 0 ms blocked. Nothing to fix on desktop.
The biggest paint on every page is plain text (the heading or the first sentence), not an image. No page loads a slow picture.

## Top 5 fixes (most speed first). I only own tests and perf checks, so every fix below belongs to another lane.

| # | Fix | Why (what I saw) | Gain | Owner |
|---|---|---|---|---|
| 1 | **County page: stop sending the whole home list through a client component.** `ShowAll` (`components/ui/ShareTools.tsx`) is a client component that wraps the full "Show all N homes" list, so the browser downloads the list twice (once as HTML, once inside the React data) and then re-builds it. Make the `<details>` a normal server element and keep only the tiny "open if the link says `?show=all`" effect as a client piece. | `/county/48201` blocks the phone for 1,030 ms; its HTML is 248 KB vs 38 KB for a small county; 1,013 page elements, most of them the list. Lighthouse's start-up time list puts the page document itself (`48201`) at 771 ms, more than any script file. | Estimate only (not tested): TBT 1,030 → about 300 ms, phone score 69 → about 85 | **hs2** (county page) with hs1 (ShareTools) |
| 2 | **Same fix on the home page and storm pages.** `/` has the same "all homes" list (1,196 page elements, 350 ms blocked) and `/storm/uri-2021` (340 ms blocked, 466 ms long task in the main script). | Same cause as fix 1. | Estimate only: TBT 350 → under 200 ms, phone score 87 → about 92 | **hs1** (home), **hs2** (storm) |
| 3 | **Map pictures: cache them for a year.** `/map/region.svg` (34 KB) and `/map/<fips>.svg` (29 KB) are served with `max-age=60`, but their address already carries `?v=<data time>`, so a changed map gets a new address anyway. | Lighthouse "cache" check: 62 KiB wasted on every repeat visit; a returning judge re-downloads both maps each minute. | Repeat visits: 62 KiB less; no change on first visit | **hs1** (the `/map` route or `next.config.ts` headers) |
| 4 | **Page style files block the first paint.** Two or three small CSS files load before anything shows (7 KB global + one per page, 2 KB each). Try `experimental: { inlineCss: true }` in `next.config.ts` and measure. | Render-blocking check: 100–300 ms saved on every page under phone throttling. | First paint and biggest paint about 0.1–0.3 s sooner | **hs1** (`next.config.ts` is a shared file) |
| 5 | **Old-browser code in the shared script.** 13 KiB of polyfills for browsers older than any phone a judge has; plus 29–61 KiB of script the first screen never runs (unused-JS check; biggest on `/` and the county page). Set `browserslist` in `package.json` to current phones, and load the forecast widget (`components/forecast/TonightForecast.tsx`) only when it scrolls into view. | Legacy-JS check: 13 KiB on every page. Unused-JS: 61 KiB on `/`, 47 KiB on county, 29–30 KiB on storm and research. | About 20–60 KiB less script on first load | **hs1** (`package.json`, layout) |

Not worth doing before the deadline: the 0.035 layout jump on the county page is far under the 0.1 "good" line; fonts are already
preloaded and self-hosted; images are not used for the big paint.

## What I changed

Nothing in the app. I own only tests and perf checks, and every fix above touches pages, the layout or shared config. If the
planner wants fixes 1 and 2 done, they are one change in one component (`ShowAll`), then re-run:

```
npx next build && npx next start -p 3036
npx -y lighthouse@12 http://localhost:3036/county/48201 --chrome-flags="--headless=new --no-sandbox"   # phone
npx -y lighthouse@12 http://localhost:3036/county/48201 --preset=desktop --chrome-flags="--headless=new --no-sandbox"
```

(Lighthouse is run with `npx`, so nothing was added to `package.json`.)

## Not checked

- Only one run per page and size, no median of three.
- Real phone on real mobile data: not tested. The live site on Vercel: not tested (no deploys allowed today; this is a local build).
- Pages not in this list (`/method`, `/check`-style pages, other counties, other storms) were not run through Lighthouse. The e2e sweep (see TEST-SWEEP-R10.md) covers them for errors and accessibility, not speed.

## After the fixes (Dec 18, hs7, branch `feat/hs7-perf`)

Done: fix 1+2 (county "Show all" list is now a server `<details>`; only a tiny client piece opens it for `?show=all`),
fix 3 (versioned map pictures cached a year), fix 4 (`experimental.inlineCss`), fix 5a (`browserslist` = phones from 2023 on).
Not done: fix 5b (load the forecast widget only when scrolled into view). It changes the home page layout and the load was too
high to measure it safely; left for the planner.

Same Lighthouse phone preset, local `next build && next start -p 3037`. The MacBook was busy (load 50–130), so TBT jumps a lot
between runs; the first run of `/storm/uri-2021` (50) and `/research` (68) hit a busy moment, the rerun is shown.

| Page | Phone speed before → after | Biggest paint before → after | Blocked time before → after |
|---|---|---|---|
| `/` | 87 → **91** | 2.9 s → 1.8 s | 350 ms → 350 ms |
| `/storm/uri-2021` | 86 → **90** (rerun) | 3.0 s → 3.0 s | 340 ms → 240 ms |
| `/research` | 95 → **93** (rerun; noise, TBT 140 ms) | 3.0 s → 3.0 s | 0 ms → 140 ms |
| `/county/48201` | 69 → **83** | 3.3 s → 2.0 s | 1,030 ms → 650 ms |

Map picture header now `max-age=31536000, immutable`. Page styles are inside the HTML (no blocking style links).
Checks: tsc clean; vitest 403/404 (the 1 miss is `tests/hs2/research.test.ts` "survey-count groups" timing out at the default 5 s
under load; passes with `--testTimeout=30000`, unrelated to these changes); `next build` OK.
One run per row, so treat gains under about 5 points as noise.
