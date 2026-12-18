# Lights On — mock judges, round 2 (hs7, Thu Dec 17, 2026, ~5:10 PM PT)

Tested: a production build (`next build` + `next start -p 3025`) of **next 8a612e9**. Live NWS alerts at test time:
100 counties, 525 homes, 138 cited (these numbers change with the weather). $0 spent. No app files changed.
Same three judges as round 1, run as fresh subagents. None of them saw the round-1 scores. Each took a 60-second first look, then
spent 5 minutes on the site with Playwright at 375 and 1440 wide. A fourth subagent judged docs/DEVPOST.md and docs/SCRIPT.md as the
written submission.
I rechecked by hand every claim below that is marked "checked by hs7".

## Scores (round 2 vs round 1)
| Judge | Creativity | Works | Explained | One line (round 2) |
|---|---|---|---|---|
| Teen organizer | 8 (8) | **8** (6) | **7** (6) | "The only project here that made me feel a real 'oh no' — but I had to read a lot of words to feel it." |
| County emergency manager | 8 (8) | **8** (6) | **9** (7) | "I'd open this at activation … but I want the order to follow the headline number." |
| Software engineer | 8 (8) | **8** (7) | 7 (7) | "A real join of live NWS alerts and CMS citations, not a template. County-level matching makes some claims say more than they can." |
| **Average** | **8.0** (8.0) | **8.0** (6.3) | **7.7** (6.7) | |
| Written submission (DEVPOST + SCRIPT) | 8 | 8 | 7 | "Original, honest data mash-up … but the Devpost draft still has planner notes in it." (new this round) |

**What got better:** all three judges found the numbers now match across pages. King County showed 36 cited / 47 homes / 44 with
any power or heat on `/`, `/county/53033`, `/api/v1/county/53033` and the CSV. The CSV has 386 rows, 138 of them "Yes". They found
no console errors and no sideways scroll at 375. Junk ids gave real 404s, wording was fair, print was clean, and /method has
"What I built and what AI tools did".

**The #1 thing now (all three site judges):** the **call order doesn't follow the headline.** #1 on `/county/53033` and
`/for-responders` is Providence Mount St Vincent, which is *not* one of the 36/138 cited homes (CSV column = "No"). It is first
because of a repeat K0918 generator-testing citation that CMS lists as corrected. The page does say why ("Why it is here: Repeat
citation…", checked by hs7), but each judge still read it as a mismatch.

## Top fixes (ranked; owner lane from docs/SETUP.md)
1. **Call order vs headline** — hs1 (lib/data/cited.ts order) + hs2 (call list). Rank E0041/E0015-cited homes first. Or keep
   the order and mark each row "one of the 36 cited" or "not in the headline count: repeat generator test", plus one sentence
   above the list. The EM saw rows 1, 4, 6 and 8 overall as "No".
2. **The only open item is buried** — hs1 + hs2. Adventist Health Sonora is at #310 on /for-responders with "Generator
   testing (Oct 15, 2026): No correction date listed". It is the only uncorrected item. Any open power or generator citation
   with no correction date listed should be near the top, whatever its tag (EM).
3. **Row headline and reason disagree** — hs1 (app/county). On `/county/53033` #5 Bellevue Post Acute, the headline line says
   "Heat and power plan · CMS lists it corrected Nov 2024" but the reason says "Repeat citation for generator testing".
   Show the citation that set the rank (EM).
4. **Remove planner notes from DEVPOST before pasting** — hs2/hs5 (docs/DEVPOST.md). Remove every 🔄 note, every "(Vedhanth: …)"
   line, "hs1's wire job", "planner decision 1", and the "Check before pasting" section. A line like "change this if you came up with
   the idea yourself" hurts the "project has to be yours" rule (written judge).
5. **Warning label vs warm forecast** — hs1 (app/home) + planner. `/home/505182` (Seattle) says "COUNTY UNDER A WINTER STORM
   WARNING" next to "Tonight: low 48°F". The warning is probably for King's mountain zones. At least say "part of the county is
   under…". Better: use the NWS zone polygon or the home's point forecast (engineer; the limit is admitted on /method).
6. **Forecast differs between county and home** — hs1. `/home/505313` said "Tonight's forecast is unavailable right now", but
   the county page listed it under "Low 47°F". `/home/505182` said 48°F, but the county page grouped it under 47°F. Use one forecast
   source (EM; the home forecast loads in the browser, so hs7 did not re-check it by curl).
7. **Uri replay opens on an empty frame and is buried** — hs2 (app/storm). The first render says "Texas, under a warning: 0
   counties · 0 homes · 0 cited" (checked by hs7). Start on the peak frame. Put the map and Play button right under the title, with
   the stats and the Connecticut/Alaska note below (EM + teen).
8. **Call list on phone** — hs2 (app/for-responders). At 375 the page is ~108,762 px tall (386 rows), and the table's right
   column is cut off ("W… C…"). Show cards on phone, default to the top county or the first 25 + "Show more" (teen).
9. **Home page: say who it's for** — hs1 (app/page.tsx). Add one line like "For emergency managers and families with someone
   in a nursing home". Put the map or a top-3 list on the first phone screen. The nav wraps to 2 lines at 375 (teen).
10. **`/for-responders/csv?county=xyz` returns 200 + all 386 rows** — hs2 (checked by hs7: 200, 387 lines). Return 400 for a
    bad county, or filter by a real one (engineer).
11. **Why 77% in King?** — hs2 (/method) + planner. King has 36 of 47 cited, Alameda 9 of 69. Add a line on how often each
    state's inspectors write E-tags, or give the national rate (11%, 1,637 of 14,681, already on /method) next to it (engineer).
12. **Written-submission number wording** — hs2/hs5 (docs/DEVPOST.md, docs/SCRIPT.md):
    - DEVPOST says "all 44 power or heat citations … matched", but /method says "44 of 44 power and generator citations". Use the same words.
    - DEVPOST "compared the same 40 homes with the raw government files" vs /method "second check" with 20 homes. Make them match.
    - "1,177" Texas homes and "65 citations with no correction date" are sourced in FACTS.md but not shown on screen. /method
      shows "6 homes", a different measure.
    - Define "CMS level G or worse" ("where CMS found actual harm"), CSV and axe.
    - SCRIPT: "FORECAST row,," has a double comma. ~524 spoken words ≈ 4:00 at 130 words/min, ~4:30 with clicks. Re-time at 130, not 150.
13. **Small** — hs1: `/search` answers 307 to `/find`. Use 308 or one name. Search has no "did you mean" (seatle) and no
    ZIP search (94539) (teen, engineer).

## Bugs
| # | Page | Steps | What happens | Owner |
|---|---|---|---|---|
| R2-B1 | `/for-responders/csv?county=xyz` | open it | 200 + full 386-row CSV (checked by hs7) | hs2 |
| R2-B2 | `/home/505313` | open after `/county/53033` | forecast "unavailable" while the county page shows its low (EM; not re-checked) | hs1 |
| R2-B3 | `/storm/not-a-storm` | first request after start | engineer saw one 200, then 404 every time after. hs7 got 404 twice. Probably the first streamed render (see e2e note) | hs1 / hs2 |
| R2-B4 | `/storm/uri-2021` | open it | first frame = 0 counties · 0 homes (checked by hs7) | hs2 |

## Not tested
Real phones / Safari; screen readers; the live Vercel URL (local build only, no deploys today); NWS-down this round (done in the
e2e suite); Elliott replay.
