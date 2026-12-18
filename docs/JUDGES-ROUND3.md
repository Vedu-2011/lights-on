# Lights On — mock judges, round 3 + full e2e (hs7, Thu Dec 17, 2026, ~7:30 PM PT)

Tested: a production build (`next build` + `next start -p 3025`) of **next b28763e** (the app code). Since then next moved to
f5a8b9a, but those commits only touch the README and docs/video files, so the app, DEVPOST.md and SCRIPT.md are the same.
Live NWS alerts at test time: 100 counties, 525 homes, 138 cited. These numbers change with the weather. $0 spent. No app
files changed.

The setup was the same as rounds 1 and 2. Three judges ran as fresh subagents, and none saw earlier scores: a teen organizer, a
county emergency manager (EM) and a software engineer. Each took a 60-second first look, then about 5 minutes with Playwright at
375 and 1440 wide. A fourth subagent judged docs/DEVPOST.md and docs/SCRIPT.md as the written submission. Every claim marked
"checked by hs7" I re-ran by hand.

## Scores (round 3 vs round 2, round 1)
| Judge | Creativity | Works | Explained | One line (round 3) |
|---|---|---|---|---|
| Teen organizer | **9** (8, 8) | 8 (8, 6) | 7 (7, 6) | "It answers 'who do I call first tonight' with real federal data, and it's honest about what the data can't tell you." |
| County emergency manager | 8 (8, 8) | **6** (8, 6) | 9 (9, 7) | "Finally a call list I could print at 7 PM — as long as it tells me which part of the county is actually warned." |
| Software engineer | 8 (8, 8) | **6** (8, 7) | **9** (7, 7) | "Real federal data, real joins and honest caveats. Rare for any age. But it's too slow, and it quietly fell back to old warnings while I was watching." |
| **Average** | **8.3** (8.0, 8.0) | **6.7** (8.0, 6.3) | **8.3** (7.7, 6.7) | |
| Written submission (DEVPOST + SCRIPT) | 8 (8) | 8 (8) | 7 (7) | "Honest to a fault, and backed by real numbers, but the most important paragraph reads like a rulebook." |

**What got better:** Explained went up to 8.3. The EM and the engineer both gave 9 for the honest caveats, /method, /developers and
the per-state share. All round-2 fixes I checked held:
- The call list puts Adventist Health Sonora (no correction date listed) at #1.
- `csv?county=xyz` gives 400.
- Uri opens on the worst snapshot, not on 0/0/0.
- /method has the per-state share ("71% in Nevada").
- Search says "See the 26 homes in ZIP codes that start with 981".
- Junk ids gave real 404s twice each (`/home/xyz`, `/county/99999`, `/storm/not-a-storm`, `/county/abc`).
- axe found 0 violations on 8 pages.
- No sideways scroll and no console errors.

The EM checked these counts and they agreed everywhere: headline vs /api/v1/tonight, call list vs CSV (386 rows, 138 "Yes"), and
King (47/36/44) across the home page, county page, API, dropdown and CSV.

**Why Works dropped (8.0 → 6.7):** two judges watched the site switch to a 5-hour-old saved copy of the NWS alerts, and saw slow pages.
- **Saved copy (checked by hs7):** at 03:09 and 03:11 UTC, `/api/health` said
  `"status":"degraded","source":"snapshot","ageMinutes":305,"counties":94`. At the same time, a direct `fetchNwsAlerts()` returned
  99 counties live in under a second, and parsing them passed. Once the server was quiet, it went back to live on its own (03:11:45
  UTC, `"source":"live","counties":99`).
- **Cause:** 3 judges and my own `npm run e2e` were loading one local server at once. Pages took 5–12 s, so the 8-second NWS fetch
  timed out. `resolveAlerts` then fell back to `alerts-snapshot.json` from 2:03 PM, and `"use cache"` kept that answer for about 5
  minutes. The load was unusual, but the weak spot is real: **one failed fetch shows a copy hours old**, not the last good live answer.

## Top fixes (ranked; owner lane from docs/SETUP.md)
1. **Keep the last good live alerts.** Owner: hs1 (lib/data/alerts.ts `resolveAlerts`, lib/data/cached.ts `loadAlerts`).
   - The fix: when the live fetch fails, use the last good live answer held in memory before falling back to
     public-data/alerts-snapshot.json. Retry once and log the error; it is swallowed silently today (`catch {}`).
   - What judges saw: the headline went 100/525/138 → 94/502/133, and the strip said "NWS alerts as of 2:03 PM PT (saved copy)".
   - Teen bug, likely the same cause: /county/48201 said "No winter alert here in the last saved NWS copy (2:03 PM PT). The live
     feed did not answer", while the top strip of the same page said "as of 6:56 PM PT". It happened on 2 of 2 reloads.
   - Found by the engineer and the EM; checked by hs7.
2. **Drop expired alerts.** Owner: hs1 (lib/data/alerts.ts or lib/alerts).
   - At 7 PM, /county/53033 and /home/505476 said "Winter Storm Warning until Thu Dec 17, 5:45 PM PT · from the last saved NWS copy …
     may have ended", and King still counted in the headline (checked by hs7).
   - The fix: filter out county alerts with `expires < now`, for the saved copy too. Found by the engineer and the EM.
3. **Say "all or part of this county" on the county page and on /.** Owner: hs1 (app/county, app/page.tsx), plus a planner decision.
   - King's warning covers only "Cascades of Snohomish and Northern King Counties; Cascades of Southern King County". Seattle homes
     show "Low 47°F" with rain.
   - The home page already says "ALL OR PART OF THIS COUNTY". The county header says just "WINTER STORM WARNING" (checked by hs7:
     no "all or part" text on /county/53033).
   - /method also reads as contradictory: "I keep only whole-county alerts, so a county can be only partly covered."
   - Planner decision: label it, or split homes in the warned zones from the rest (the engineer's version: match by UGC zone or by
     the home's point forecast). Found by the EM and the engineer.
4. **Uri numbers vs the map.** Owner: hs2 (app/storm).
   - The big numbers are national ("1,749 counties under a winter alert · 6,071 nursing homes · 721 cited"), but the map shows only
     Texas (checked by hs7).
   - The fix: add "Nationwide" above them, or show Texas numbers next to the Texas map.
   - "Opening on the worst snapshot" doesn't say worst for what: the page also says "tallest = 2,184" and "Most homes cited… 1,071".
     Name what it measures.
   - The "Advisory or watch" and "Warning" colors are almost the same dark blue.
   - Found by the teen.
5. **Speed and page weight.** Owner: hs2 (app/storm, app/for-responders).
   - Times with the server quiet (checked by hs7): /storm/uri-2021 took 4.8–8.6 s of server time (the engineer measured 12.6 s under
     load). /for-responders took 3.8–4.4 s and was 2.4 MB of HTML with 373 table rows. /storm/elliott-2022 was 1.3 MB with 3,603
     SVG paths.
   - Because of this, **axe on /storm/elliott-2022 at 1440 times out after 30 s**. It failed 3 times in a row, the last time on a
     quiet server (see e2e below).
   - The fix: build the replays at build time (they are past data), cache tonight's join for a few minutes, and send the call list
     in pages.
   - Found by the engineer and the teen.
6. **The #1 call-list row still confuses people.** Owner: hs2 (for-responders) + hs1 (county).
   - Row 1 is Adventist Health Sonora, marked "Not in the headline count" (one K0918, severity D), above 138 E-tag homes. It follows
     the rule, but both the teen and the EM read it as a mistake.
   - The fix: show the group headings inside the list (for example "No correction date listed"). Drop the phrase "headline count"
     and use a plain sentence.
7. **Make "Who to call first" one line.** Owner: hs1 (app/county).
   - It is now a 5-sentence rule. Use one line, with "How the order works" behind a toggle.
   - Add a per-county line such as "0 homes here with no correction date listed": all 10 King rows say corrected, and the EM went
     hunting for an open item.
   - Found by the teen and the EM.
8. **Name capitals.** Owner: hs1 (lib/data/format.ts `homeName`).
   - "Kin on Health Care Center" should be "Kin On", and "Adventist Health Sonora - D/P Snf" should be "D/P SNF" (checked by hs7 in
     the CSV). Also "O'brien" (engineer).
   - The fix: a short list of exceptions (SNF, D/P, LLC, On, O'B…).
9. **Small UI fixes.**
   - hs2, app/method/page.tsx:55–58: "National Weather Service alerts service.As of …" is missing a space, because a newline sits
     between `</a>.` and `<Suspense>`. Add `{" "}` (checked by hs7 in the source).
   - hs1: on phone the nav reads just "Uri" and "How". Say "Uri, 2021" or "Storm replay".
   - hs1: the "Storm replays" breadcrumb goes to /storm, which returns 404, and /map is also 404 (checked by hs7). Add a small index
     page or remove the link.
   - hs1: King shows two separate "Low 47°F" groups. Merge groups that have the same low.
10. **Written submission.** Owner: hs5 (docs/DEVPOST.md, docs/SCRIPT.md).
    - **Lines 37–41:** the call order is a 5-step rule in one bullet. Shorten it to "Homes with a power or heat citation and no
      correction date listed come first; the How this works page lists the full order."
    - **Codes:** E0041/E0015 appear at lines 35 and 83, but line 113 explains "E codes are emergency-planning rules; K codes are
      fire-safety…". Move that line up to the first mention.
    - **Line 61 and SCRIPT row 3:33:** "A 2026 study of Hurricane Michael" has no source. Name it (Festa et al., BMJ Public Health
      2026, FACTS F3). It is not on /method, and the video shows /method while this line is spoken.
    - **Line 138 and SCRIPT 2:38:** "every one of Texas's 254 counties had a Winter Storm Warning" is **true** (checked by hs7: 254
      Texas counties have "Winter Storm Warning" in at least one step of public-data/storms/uri-2021.json). But the page says
      "254 Texas counties that got a warning", and its worst snapshot shows WSW 252. Make the page say "Winter Storm Warning at some
      point" so the judge can see it.
    - **Names for E0041/E0015:** DEVPOST/home say "emergency power or heat", but /method finding 1 says "emergency power or emergency
      planning". Use one name everywhere.
    - **Smaller:** explain "free JSON" at line 52, split the 11,311 / 6,919 sentence at lines 132–133, and don't paste the editor
      note at lines 3–4.
    - **Numbers:** every fixed number matched the site. Three facts are quoted but never shown on the site: 118 Texas homes lost
      power, 73% (OIG April 2026), and the Michael study. All three are sourced in FACTS.md. Show them on /method or on screen in
      the video.
    - **Length:** 503 spoken words ≈ 3:52 at 130 wpm, about 4:21 with clicks. That is inside 3–5 minutes. No "we" anywhere.

## Bugs
| # | Page | Steps | What happens | Owner |
|---|---|---|---|---|
| R3-B1 | all pages, `/api/health` | load the server hard (3 judges + e2e) | 8 s NWS timeout → 5-hour-old saved copy pinned for ~5 min; recovers when quiet (checked by hs7) | hs1 |
| R3-B2 | `/county/53033`, `/home/505476` | open at 7 PM PT during the fallback | leads with a warning that expired at 5:45 PM, still counted (checked by hs7) | hs1 |
| R3-B3 | `/county/48201` | reload during the fallback | the note says saved copy 2:03 PM, the strip says 6:56 PM live (teen; not re-checked, likely R3-B1) | hs1 |
| R3-B4 | `/storm/elliott-2022` at 1440 | axe | times out after 30 s (3,603 SVG paths); e2e fail, 3 of 3 runs (checked by hs7) | hs2 |
| R3-B5 | `/method` | read the data sources | "alerts service.As of" has no space (checked by hs7) | hs2 |
| R3-B6 | `/storm`, `/map` | open them | 404; the breadcrumb links to /storm (checked by hs7) | hs1 |

## Full e2e (hs7, on b28763e)
| Run | Result |
|---|---|
| `npm run e2e` (tests/ui, PORT=3025, at the same time as the judges) | 48 pass, 6 fail. All 6 were 30 s timeouts on /for-responders, /storm/elliott-2022 and /method, plus the CSV fetch |
| re-run of those 6, server quiet | 5 pass. **1 still fails:** `hs2-pages.spec.ts:8` "/storm/elliott-2022 at 1440px … axe clean", where `AxeBuilder.analyze()` hit the 30 s timeout (R3-B4). Failed again on the 3rd run |
| `npm run e2e:full`, normal (`E2E_REUSE=1 E2E_PORT=3025`) | **44 pass, 0 fail**, 10 skipped (the NWS-down tests, which only run in the next row) |
| `E2E_NWS_DOWN=1 … -c playwright.e2e.config.ts` (own build on :3027) | **16 pass, 0 fail** |

To fix the one e2e failure, either speed up the Elliott page (fix 5) or give that one test `test.setTimeout(90_000)`. The second
choice only hides the slowness.

## Not tested
Real phones and Safari, screen readers, the live Vercel URL (local build only; no deploys today), the CSV in Excel, keyboard-only
use, and print view.
