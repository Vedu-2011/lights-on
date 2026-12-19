# Final check on production (hs7, Sat Dec 19, 2026)

Site tested: https://lights-on-theta.vercel.app

## IMPORTANT: which build was tested
The 10 AM redeploy had **not happened** by 12:10 PM PT (the page's JavaScript file names never changed while I watched
from 9:50 AM). So everything below is the **older production build** (it already has /find, /embed, /research,
/county; it does not have /notebook, and not the 10:59 AM phone-nav change on `next`).
**After the deploy, re-run these two commands (about 4 and 3 minutes) and replace the numbers here:**

```
BASE_URL=https://lights-on-theta.vercel.app E2E_RESEARCH_REQUIRED=1 npx playwright test -c playwright.e2e.config.ts --workers=2
npx -y lighthouse@12 <url> --form-factor=mobile --chrome-flags="--headless=new --no-sandbox"
```

## Results (older build, 9:55–10:30 AM PT)

| Check | Result |
|---|---|
| Full e2e + axe, phone 375 + desktop 1440, `E2E_RESEARCH_REQUIRED=1`, against production | **59 passed, 10 skipped, 1 failed** on first run. The failure was a test problem (below); fixed and re-run: pass. |
| Link crawl (every internal link answers 200) | PASS (3.4 min) |
| axe (serious/critical) | 0 on every page tested, both widths |
| `/research` and dataset downloads (`E2E_RESEARCH_REQUIRED=1`) | PASS, nothing skipped for a 404 |

The 10 skips are by design (same as round 10): "junk link answers a real 404" (9) and the print view (1) run at 1440 only.

### Lighthouse, phone, production

| Page | Speed | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| `/` | 92 | 100 | 100 | 100 | 2.4 s | 30 ms | **0.151** |
| `/county/48201` | 99 | 100 | 100 | 100 | 2.0 s | 20 ms | 0.018 |
| `/find` | 93 | 100 | 100 | 100 | 2.6 s | 230 ms | 0.011 |
| `/research` | 97 | 100 | 100 | 100 | 2.5 s | 40 ms | 0 |

## The one test I changed
`tests/e2e/research.spec.ts` "an unknown proof file answers a real 404": the sneaky URL `handcheck-40.csv%00.txt` (a hidden
NUL byte) gets **400** from Vercel's edge before the app runs; the app itself answers 404. Both mean "not served". The test now
accepts 404 or 400 (never 200 or 500). Also: `playwright.e2e.config.ts` now takes `BASE_URL=` to test a live site.
No app code was touched.

## Real issue found (not fixed, routed)
- **Home page layout shift (CLS 0.151 on a phone, above the 0.1 "good" line).** Something on `/` moves after it first paints.
  Owner: hs1 / hs2 (home page + Masthead). Speed score is still 92, so this is polish, not a blocker. Not seen on the other three pages.

## Not run
- Anything on the build that is deployed after 10 AM (see top).
- NWS-down run and `tests/ui` smoke (local-build only; not meaningful against production).
