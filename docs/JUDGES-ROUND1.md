# Lights On — mock judges + bug hunt, round 1 (hs7, Thu Dec 17, 2026)

Tested: a production build (`next build` + `next start -p 3025`) of **next 3cbc36e** (Dec 17, ~2:05 PM PT).
`next` then moved to **3dde8bd** (23 commits) before I finished, so I rebuilt 3dde8bd and **rechecked every bug below on it**
(~3:20 PM PT). Each line says which build shows it. No files of other lanes were changed. $0 spent.

## Scores (three fresh subagents, Playwright at 375 and 1440, "60 seconds" then "5 minutes", on 3cbc36e)
| Judge | Creativity | Works | Explained | One line |
|---|---|---|---|---|
| Teen organizer | 8 | 6 | 6 | "Joining live weather alerts to federal generator citations is genuinely surprising." First phone screen = wall of text. |
| County emergency manager | 8 | 6 | 7 | "I'd open it at the start of an EOC activation." Wording is fair everywhere ("cited for", "CMS lists it as corrected on"); never saw "unsafe". |
| Software engineer | 8 | 7 | 7 | "Feels technically real, not a template." Fast (0.3–0.5 s), 0 console errors; numbers disagree between pages. |
| **Average** | **8.0** | **6.3** | **6.7** | |

All three said the same #1 thing: **the word "cited" means two different things on different pages**, so the numbers don't match.

## Top fixes (ranked; owner lane from docs/SETUP.md paths; all still true on 3dde8bd unless marked)
1. **One meaning of "cited" everywhere** — hs1 + hs2. `/` and `/county` count only E0041/E0015 (King 36, Alameda 9).
   `/for-responders`, its CSV and the Uri replay count any power citation (`citationCount > 0` in components/storm/*):
   King 44, Alameda 53; Uri "5,593 cited". Pick one, or give the second number its own name ("any power citation") on every page.
2. **Explain why #1 is #1 on the county list** — hs1 (app/county, lib/data sort). `/county/53033` #1 is Providence Mount
   St Vincent with only K0918 (generator testing), ranked above the 36 homes cited for the headline rule. Show each home's group
   in one short line, or sort by the headline rule first.
3. **/method shows a hardcoded old check** — hs2 (app/method/page.tsx:34): "Checked Dec 17, 2026 at 12:48 PM PST, it listed
   91 counties" while the footer says 102 counties at 3:21 PM. Read the time and count from the live alerts (or say "example").
4. **Call list + CSV look raw** — hs2 (components/storm/responders.ts, app/for-responders/csv). CMS ALL CAPS names next to
   Title Case ("PROVIDENCE MOUNT ST VINCENT"), double spaces ("BALLARD  CENTER"), decimal residents ("108.3"), raw tag codes
   ("K0918") instead of the plain words. Add street address, CMS number / Care Compare link, the alert and when it ends, and the
   correction date. (Judges asked for phone numbers; our rules say no phones in code or data — planner to decide, see BOARD.)
5. **Call list uses its own alert loader** — hs2 (components/storm/data.ts `loadAlerts`). Its body time can differ from the header
   (3:05 vs 3:20 PM on 3cbc36e), and with NWS down its body says "Alerts as of … 1:13 PM PT" with no "saved copy" label
   (header and every other page do say "saved copy"). Use lib/data/alerts.ts like the other pages.
6. **Same tag, different words** — hs1 (lib/data, one shared label table) + hs2 uses it. K0918 = "Generator testing" (county),
   "Generator starts within 10 seconds" (home), "Generator start time" (call list); E0015 = "Heat and power for food and water"
   vs "Emergency needs plan".
7. **Phone first screen has no map and no button** — hs1 (app/page.tsx). At 375 the whole first screen is the headline sentence.
   Put "See the worst county tonight" (or the small map) above the fold.
8. **Very long county pages** — hs1 (app/county). Harris County (48201) lists 97 homes, page is 15,611 px tall at 375. Show the
   first 10 + "Show all".
9. **Flag is broad; say what it means** — hs1/hs2 + planner. King 36 of 47 homes (77%) cited; the EM judge counted 6,919 of
   14,681 homes (47%) with any power citation from /method numbers. Lead with homes with **no correction date listed** and
   severity G–L, and say on /method that how often a state's inspectors write E-tags varies (engineer's guess, not checked by me).
10. **Say what I built vs what tools did** — hs2 (docs/DEVPOST.md, /method). The teen judge found nothing on the site about it;
   the event's judging text asks for it.

## Bug hunt
| # | Page | Steps | What happens | Build | Owner |
|---|---|---|---|---|---|
| B1 | `/search/<500 letters>` (also `/find?q=<long>`) | search one very long word at 375 | page scrolls sideways 500 px (query echo doesn't wrap) | both | hs1 |
| B2 | `/search?q=houston` | open the URL | 0 results; only `/find?q=` → `/search/<q>` works. Redirect `?q=` to `/search/<q>` | both | hs1 |
| B3 | `/search` | type "providence mt st vincent" | nothing found (real name uses "Mount"); no mt/st/saint matching | both | hs1 |
| B4 | masthead at 375 | look at the nav | "How this works" ends at x=480 on a 375 screen; nav must be scrolled to find it | both | hs1 |
| B5 | `/` skip link | Tab, Enter on "Skip to the main part" | URL gets `#main` but focus stays on BODY (main has no tabindex="-1") | both | hs1 (layout) |
| B6 | `/county/53033` print | print preview | the nav bar prints (display:flex in print) | both | hs1 |
| B7 | `/for-responders` (NWS down) | block api.weather.gov | body says "Alerts as of … 1:13 PM PT" with no "saved copy" (fix 5) | 3cbc36e | hs2 |
| B8 | `/` on slow 3G (400 ms, 500 kbps) | load at 375 | 9.3 s, 814 KB to "load" (commit 1df7946 moved maps to cached SVG — not re-measured) | 3cbc36e | hs1 |
| B9 | `/county/00000` etc. | open a made-up county/home | was HTTP 200 + tab title "Sample county 00000, Sample state"; **FIXED on 3dde8bd** (real 404 with the site look, axe clean) | 3cbc36e only | — |
| B10 | `/storm/uri-2021` | open it | opened on "Texas, Winter Storm Warning: 0 counties"; on Feb 16 (blackout) Texas was under Wind Chill Warnings so it showed 0. **FIXED on 3dde8bd** (now "435 cited homes in the 254 Texas counties that got a warning") | 3cbc36e only | — |
| B11 | 404 page | any unknown URL | was Next's default page (no footer, 5–6 axe color-contrast). **FIXED on 3dde8bd** | 3cbc36e only | — |

## What passed
- 30 URLs × 375 and 1440 (incl. `<script>` in search, 3,000-letter query, `?county=junk` on `/` and `/for-responders`,
  `<b>` in county param, junk on `/api/forecast`): no 500s, no console errors, no sideways scroll except B1, every page has the
  911 footer, **axe 0 serious/critical on every real page** (3cbc36e). APIs answer 400 with plain messages for junk input.
- Keyboard only: every link and the Uri Play button + slider ("Storm time, six-hour steps") reachable, 3 px focus outline.
- No JavaScript: `/`, county, home, Uri, call list render; search works through the form (`/search/seattle`, 19 homes).
- **NWS down** (fetch to api.weather.gov blocked on a second server): after the 5-minute cache ran out, every page switched to
  "NWS alerts as of Thu Dec 17, 1:13 PM PT (saved copy)" + "The live NWS feed did not answer, so this is the last saved copy.
  Some of these alerts may have ended…"; county and home alert lines add "from the last saved NWS copy, may have ended".
  `/api/forecast` answers `status: "unavailable"` (fails soft). Only gap: B7.
- Wording: no "unsafe" / "dangerous" seen by any judge; "cited for" and "CMS lists it as corrected on" used.
- Print (white page, dark text) for county, home and call list.

## Not tested
- Real phones / Safari; screen-reader audio (only axe names); the live Vercel URL (local build only); Elliott replay in depth;
  Uri Play/drag by mouse; slow-3G re-measure on 3dde8bd.
