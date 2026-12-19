# Final check on production (hs7, Sat Dec 19, 2026)

Site tested: https://lights-on-theta.vercel.app — **the build deployed at about 12:13 PM PT** (the 10 AM redeploy slipped; I
detected it by the page's JavaScript file names changing). I also ran everything once on the older build at 9:55–10:30 AM
(table at the bottom), so you can see nothing got worse.

## Results on the new build (12:25–12:40 PM PT)

| Check | Result |
|---|---|
| Full e2e + axe, phone 375 + desktop 1440, `E2E_RESEARCH_REQUIRED=1`, against production, 1 worker | **PASS: 60 passed, 0 failed, 10 skipped** (7.5 min) |
| Link crawl (every internal link answers 200) | PASS |
| axe serious/critical | 0 on every page tested, both widths |
| `/research` + dataset downloads | PASS, nothing skipped for a 404 |

The 10 skips are by design (same as round 10): the "junk link answers a real 404" checks (9) and the print view (1) run at 1440 only.

### Lighthouse, phone, production (new build)

The Mac was busy with other lanes (load 15–33), so Lighthouse sometimes warned "slow CPU" and gave bad blocking-time numbers.
I re-ran the pages that looked bad; both runs are shown. Accessibility, best practices and SEO were **100 on every run**.

| Page | Speed | LCP | Blocking time | Layout shift | Note |
|---|---|---|---|---|---|
| `/` | 96 | 2.7 s | 40 ms | 0.001 | first run; layout shift fixed (was 0.151 on old build) |
| `/county/48201` | 97 (best) / 87 / 72 (busy Mac) | 1.8 s | 60 ms (best) / 410 / 1,680 | 0.018 | busy-Mac runs flagged "slow CPU" |
| `/find` | 95 (best) / 88 | 2.6 s | 140 ms / 380 ms | 0.011 / 0 | first run was 77 on a busy Mac |
| `/research` | 100 / 97 | 1.9–2.5 s | 0 / 90 ms | 0 | first run was 85 on a busy Mac |

Read the speed numbers as "good, with some noise from a shared Mac". Nothing here points to a real regression: the same page
swings 72 → 97 on the same deploy depending on machine load. Re-run on a quiet machine if you want a number for the write-up.

## Things to know
- **Vercel Security Checkpoint (important).** Right after the new deploy, my first test run (2 browsers at once, about 70 requests
  in a few minutes) was answered with **403 + `x-vercel-mitigated: challenge`** on every page, from this Mac. It cleared by itself
  within ~5 minutes and everything was 200 again. A normal visitor or judge clicking around will not trigger this, and I did not
  try to get around it (I slowed to 1 browser and it passed). But planner: if you turned on Vercel "Attack Challenge Mode" or
  bot protection for the final day, be aware that **scripted tools (curl, embed fetchers, link checkers, the `/embed` card on
  other sites) can be challenged**. Worth a look in the Vercel dashboard (Firewall) before submitting.
- `/notebook` is not a route on the live site (404); the notebook is files in the repo. Not a bug; the crawl found no broken links.

## The one test I changed
`tests/e2e/research.spec.ts` "an unknown proof file answers a real 404": the sneaky URL `handcheck-40.csv%00.txt` (a hidden
NUL byte) gets **400** from Vercel's edge before the app runs; the app itself answers 404. Both mean "not served". The test now
accepts 404 or 400 (never 200 or 500). Also: `playwright.e2e.config.ts` now takes `BASE_URL=` to test a live site
(`BASE_URL=https://lights-on-theta.vercel.app E2E_RESEARCH_REQUIRED=1 npx playwright test -c playwright.e2e.config.ts --workers=1`).
No app code was touched.

## Real bugs found
None open. (The home-page layout shift of 0.151 seen on the older build is gone on the new build: 0.001.)

## Older build, for comparison (9:55–10:30 AM PT)
e2e: 59 passed, 10 skipped, 1 failed (the NUL-byte test above, fixed). Lighthouse: `/` 92, `/county/48201` 99, `/find` 93,
`/research` 97; accessibility/best practices/SEO all 100.

## Not run
- NWS-down run and `tests/ui` smoke: they need a local build, not meaningful against production.
- A second full e2e on any build after 12:40 PM. If `next` is deployed again, re-run the command above (about 8 min).
