# Test sweep, round 10 (Dec 18, 2026, hs7)

Tested: branch `next` at c20a9de (merged into `feat/hs7-prof`; no app code of mine on top), production build
(`next build && next start`), MacBook. Every page checked at **375 px and 1440 px** with axe (0 serious/critical),
no console errors, no sideways scroll.

## Results

| Run | Command | Result |
|---|---|---|
| Typecheck | `npx tsc --noEmit` | PASS |
| Unit | `npx vitest run` | PASS 404/404 (50 files) |
| e2e + axe, both widths | `E2E_RESEARCH_REQUIRED=1 npm run e2e:full` | **PASS: 60 passed, 0 failed, 10 skipped** (1.5 min) |
| e2e with NWS down | `E2E_NWS_DOWN=1 npx playwright test -c playwright.e2e.config.ts` | PASS 16/16 |
| Speed (Lighthouse) | see `docs/PERF-R10.md` | accessibility, best practices, SEO = 100 on all 8 runs; phone speed 69–95 |

The 10 skips are by design: the "junk link answers a real 404" checks (9) and the print-view check (1) run at 1440 px only,
so the phone-375 copy skips. `/research` is now on `next`, so `E2E_RESEARCH_REQUIRED=1` no longer skips or fails anything.

## Failures

None. Round 9 had two (`/research` 404 before hs2 merged; a no-JS search timeout under load). Both are closed:
`/research` passes at both widths (axe included), and the no-JS test passed in this run.

## Not run

- `tests/ui` Playwright smoke (`PORT=… npx playwright test`) was not re-run this round; the e2e suite above covers every page.
- The live site on Vercel (no deploys today; all checks are against a local production build).
- Not a failure but open: the speed fixes in `docs/PERF-R10.md` (top item: county page blocks a phone for about 1 s). Owners are listed there.
