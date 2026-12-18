# Test sweep, round 9 (Dec 18, 2026, hs7)

Tested: branch `next` at 60ada0c merged into `feat/hs7-prof` (merge 8a6f581), production build (`next build && next start`), MacBook.
Every page was checked at **375 px and 1440 px** with axe (0 serious/critical), no console errors, no sideways scroll.

## Results

| Run | Command | Result |
|---|---|---|
| Typecheck | `npx tsc --noEmit` | PASS |
| Unit | `npx vitest run` | PASS 347/347 (44 files) |
| e2e + axe, both widths | `E2E_RESEARCH_REQUIRED=1 npx playwright test -c playwright.e2e.config.ts` | 56 pass, **2 fail**, 10 skipped |
| e2e with NWS down | `E2E_NWS_DOWN=1 npx playwright test -c playwright.e2e.config.ts` | PASS 16/16 |
| UI smoke + axe (`tests/ui`) | `PORT=3028 npx playwright test` | 71 pass, 1 timeout (flaky, see row 2) |

The 10 skips are by design (status and print checks run at 1440 only; "no counties under alerts" days skip number checks).

## Failures (one row each)

| # | Failure | Cause | Owner lane | Status |
|---|---|---|---|---|
| 1 | `research.spec.ts` "/research loads clean, names its sources, links the data download" and "/research does not promise more than the data says" (desktop-1440) | `/research` answers **404** on `next`. `app/research/` has only `dataset/` (hs3 routes). The page itself (hs2 job `800-hackstead-research-page`) has not merged. | **hs2** | OPEN at 60ada0c. Rerun with `E2E_RESEARCH_REQUIRED=1 npx playwright test -c playwright.e2e.config.ts research.spec.ts` after hs2 merges. Text and axe checks have not run yet. |
| 2 | `tests/ui/smoke.spec.ts:19` "without JavaScript, search form submits and shows results": timed out at 30 s waiting for "Who to call first" on the county page | Flake under load: the whole suite hit one server at once. Alone it passes 3 of 3 in about 3 s. | tests (hs7) | FIXED: test timeout raised to 60 s. Not an app bug. |

## Update, same day: hs2 merged `/research` into `next` (d5af1ae), re-tested on c4978bc

- `E2E_RESEARCH_REQUIRED=1 research.spec.ts`: **14 of 14 pass** (the two `/research` tests, axe included, and all dataset checks). Failure row 1 is **closed**.
- I added `/research` to the page list in `pages.spec.ts`: loads clean at **375 and 1440** (200, no console errors, no side scroll, axe 0 serious/critical).
- The rest of the suite was not re-run after this merge (it changed docs, `/research` and `/method` text only). Run `npm run e2e:full` once more before the planner's production deploy.

## Passing, for the record

- All 13 pages in `pages.spec.ts` (home, search, long junk search, 2 counties, 2 homes, 2 storms, method, for-responders, with county): 200, axe clean, no side scroll, at 375 and 1440.
- Junk ids (`/home/ZZZZZZ`, `/county/abc`, `/storm/not-a-storm`, bad proof file, bad map file) answer a real 404 with the friendly page.
- Link crawl: every internal link answers 200.
- Dataset routes from hs3 (`/research/dataset`, `/research/dataset/citations`, csv + json) and all hand-check CSVs under `/method/proof/` match the repo files (6 research dataset checks ran, none skipped).
- NWS down: county, responders, home and search pages show the saved copy and its time; `/api/alerts` serves the saved copy.

## Note for whoever deploys

Running `tests/ui` rewrites the tracked screenshots in `docs/screenshots/r7/`. I put them back with `git checkout`; do not commit those diffs.
