# Lights On — demo video script v6 (Hackstead: Winterfest) — the FINAL video

- **Timed at 130 words per minute** (a normal reading speed). Spoken words: **417** ≈ 3:12 of talking. With 1.5 s per row for clicks
  and 0.5 s per [pause], the video is **about 3:29**. The target was 3:30 or less; the event's rules allow 3 to 5 minutes. If a take runs
  long, cut row 4 (call list) first (−13 s), then row 7 (findings) (−22 s). Never cut the honest-limits row, the Hurricane Michael
  line, or the builder line in the close.
- **What changed from v5 (4:31):** one line for the problem up front, then the live site (alerts → county → one home → call list), then
  the Uri replay with the new power-outage layer, then the research page with its checks and the data download, the findings with
  their caveats, the limits, and the close. Cut: the forecast row and the 7-in-10 audit line. The 7-in-10 line is still in
  DEVPOST (FACTS F1), so nothing is lost for judges who read.
- **Hook:** the problem is said by about second 14; the headline numbers by second 27. Row 1 is the only row that shows the OIG page.
- **Voice:** your own voice or an AI voice, the words are the same. Your rule: ask before using an AI voice. (At DSH the AI voice sounded bad.) Say "I", never "we".
- **Still v4/v5:** docs/video/VOICEOVER.md, SHOTLIST.md and the cut video still match the OLD script (13 clips). Only the V13 line there was
  corrected (the builder wording). The final video needs 9 new voice clips and new screen clips from the rows below: that is a
  separate job (the planner decides who).
- Record at 1920×1080, browser zoom 125%, bookmarks and other tabs hidden. Phone shot = Chrome device mode 375px.
- 🔄 = say the number you see on screen that day. Fill in the box under the table before pressing record.
- Every outside fact here is in docs/FACTS.md. Don't add new ones while recording.
- **Every number that shows on screen has its source in the last column.** If the page shows a different number that day, say the page's.

| Time | Say (spoken) | Show (screen) | On-screen numbers → source |
|---|---|---|---|
| **0:00–0:26 ROW 1 · HOOK** | In 2021, a winter storm knocked out power at 118 nursing homes in Texas. [pause] I couldn't find anything that shows which homes inspectors had flagged for backup power. Right now, 🔄[N] counties are under a winter alert. Inside them are 🔄[M] nursing homes, and 🔄[K] were cited for problems with emergency power or supplies. | `/` already open. Slow zoom on the headline sentence and the map. Cut for 3 s to the OIG report page (RECORDING-CHECKLIST step 4) with “118 nursing homes in Texas lost power” highlighted, then back to `/`. | 118 → HHS OIG A-02-23-01022 (FACTS F1), on the OIG card. N counties, M homes, K cited → the `/` headline: NWS alerts (api.weather.gov, time in the top strip) joined to CMS release Dec 2, 2026. |
| **0:26–0:42 ROW 2 · INTRO** | I'm Vedhanth, and this is Lights On. Alerts are live from the National Weather Service. The inspection records are from CMS, from their December 2nd data. [pause] I'll open 🔄[county name]. | Hover the logo, then the top strip (“NWS alerts as of …”, “CMS … Dec 2, 2026”). Scroll to the county list and click the chosen county (one with a Winter Storm Warning and 3 or more cited homes). | Time of the NWS alerts → top strip. “Dec 2, 2026” → top strip (CMS release). |
| **0:42–1:06 ROW 3 · COUNTY + HOME** | Here's every nursing home there, in the order to check first. Cited homes that have a power citation with no correction date listed come first. [pause] I'll open one. 🔄[home name] was cited for 🔄[tag in plain words] on 🔄[date], and CMS lists it as 🔄[corrected on date / no correction date listed]. Notice the words: "cited for", not "unsafe". | `/county/[fips]`: hover the first two rows and the plain-words line under each. Click the top home → `/home/[ccn]`: hover its first citation, its date and its status. Point at the label “No correction date listed” or “CMS lists it as corrected on …”. | Home name, tag, date, status → the home page (CMS file, release Dec 2, 2026). Order rule → lib/data/rank.ts, shown on the county page. |
| **1:06–1:19 ROW 4 · CALL LIST** | For responders, every county has a call list, with beds, phone numbers and a blank column for notes. [pause] Print it, or download a spreadsheet. | Click “Call list for this county” → `/for-responders?county=[fips]`. Hover the phone column and “Called / notes”. Click Print (hold the preview 2 s), close. Hover “Download CSV”. | Beds, residents, phone → CMS Provider Information (phone is CMS's own public number). No other number on screen. |
| **1:19–1:56 ROW 5 · URI + OUTAGES** | On a calm night, the replay still works. This is Winter Storm Uri. All 254 Texas counties had a warning, and today 🔄[48] nursing homes in them are cited for emergency power or supplies. [pause] Now switch to real power outages. In 23 of 26 warned counties with a cited home, 10 percent or more of customers were without power at the worst moment. That's today's inspection data on 2021's storm, and the outage data has gaps. | Nav “Uri, 2021” → `/storm/uri-2021`. Point at the box “Today's 3-year citations placed on Uri's warning areas — not what inspectors knew in 2021.” Press Play, let 4–5 frames run, pause on the Texas line. Click the layer button “Power outages (EAGLE-I)”; hold on the map and the legend and the line about the 23 of 26 for 5 s. | 254 counties, 48 cited → the Texas line on `/storm/uri-2021` (IEM warning archive + CMS Dec 2, 2026). 23 of 26 → the outage line on that page (EAGLE-I, Brelsford et al. 2024; FINDINGS finding 5). “Data has gaps” → the coverage note on the page (82% to 94% of Texas customers seen in 2021). |
| **1:56–2:20 ROW 6 · RESEARCH + DOWNLOAD** | I built this like a small study. The research page lists every check. All 203 citations I compared matched Medicare's Care Compare. 99 of 100 counties matched the Census. All 115 homes my code put inside a warning area were right. [pause] The whole dataset is a free download. | Nav “Research” → `/research`. Scroll to “Validation”: hold on 203 of 203, 99 of 100 and 115 of 115 (hover one to show its misses and limits). Scroll to “Download the data”; hover the CSV button. | 203 of 203 → Care Compare check, CSV on /method and /research (Dec 17). 99 of 100 → Census address check, seed 20261217. 115 of 115 → zone check on 4 real alerts. All three are in the Validation list on /research and in README. |
| **2:20–2:43 ROW 7 · FINDINGS** | 240 homes were cited on two or more different days. [pause] And inside the same state, homes in winter counties were cited about 1.4 times as often. But it's higher in 9 states and lower in 6, so it doesn't show the weather causes citations. | Back to `/` “What the data shows”, hover the 240 line. Then `/research`, hover the sentence about winter counties inside the same state (“higher in 9 states, lower in 6”). | 240 → FINDINGS finding 1 (CMS, 2023-12-02 to 2026-12-02). 1.4, 9 and 6 → /research (hs6 VALIDATION-3, Mantel-Haenszel over 19 states). Say “about”, never “1.4 times because of weather”. |
| **2:43–3:03 ROW 8 · HONEST LIMITS** | Here's what it can't tell you. A 2026 study of Hurricane Michael found these citations didn't predict how residents did. A blank correction date doesn't mean "not fixed". So Lights On predicts nothing. A citation is a reason to call and ask. | `/research` “What this can't tell you”: hold 6 s. Over the last 4 s of this row, show the two text cards (see below), no voice. | Hurricane Michael → Festa et al., BMJ Public Health 2026 (FACTS F3), named in the list. |
| **3:03–3:29 ROW 9 · CLOSE** | I picked the problem, the data and the rules. Claude Code wrote nearly all the code, and Codex wrote some of the early pipeline and replay code, while I directed them. [pause] Other apps can use the data through a free API. Lights On: when the storm comes, know who to call first. | Phone view (375 px) of `/` for 3 s on the AI line. Then `/developers`, hover the first endpoint on the API line. End on the home headline, then a card with lights-on-theta.vercel.app. | URL → main after “merge”. The AI line names the same tools as the Devpost text. |

**Two text cards, no voice, over the last 4 seconds of the honest-limits row (white text on a plain dark card, both on one card):**
> "I agree that the citations would help emergency service personnel identify which nursing homes need support first." — Brian Downer, PhD, Associate Professor, Department of Population Health & Health Disparities, The University of Texas Medical Branch (quoted with his permission)
>
> Outage data (EAGLE-I): suggested by Dr. Joan Casey, University of Washington (credit for the suggestion only, not an endorsement)

Only these two people are named. Never quote or name anyone else unless the planner says they agreed.

Word count and times were made by a script from the spoken text (spoken words only; 🔄 slots count as one word). Each row's time =
its words at 130 per minute + 0.5 s per [pause] + 1.5 s for clicks.

## Lines that need fresh numbers on recording day (🔄)
Fill this box before pressing record. Read each one off the live site, not from this file.
| Line | Where to read it | Value on recording day |
|---|---|---|
| [N] counties under a winter alert | "/" headline | |
| [M] nursing homes inside | "/" headline | |
| [K] cited for emergency power or supplies (amber number) | "/" headline | |
| [county] to open | "/" county list (has a Winter Storm Warning + 3 or more cited homes) | |
| [home name], [tag], [date], [status] | top home on that county page | |
| [48] Uri cited homes | /storm/uri-2021 Texas line. If the page shows another number, say the page's | |
| 23 of 26 and "10 percent or more" | /storm/uri-2021 outage line (it said 23 of 26 on Dec 18). If different, say the page's | |
| 203 of 203, 99 of 100, 115 of 115 | /research "Validation" (they said that on Dec 18) | |
| 240, 1.4, "higher in 9, lower in 6" | "/" "What the data shows" and /research (they said that on Dec 18). If the page shows another within-state number, say the page's | |
| phone number on the call list | /for-responders?county=[fips]. If there's no phone column, cut "phone numbers," | |
| Live URL | main after "merge" | |

**If there are 0 alerts that day:** say "Tonight is calm: no winter alerts right now, so the page says so." Show that state for
3 seconds, then skip to the Uri replay (row 5), and do the county and home part (row 3) on a Texas county from Uri (/county/[fips]).
Total time stays inside 3–5 minutes.

**If the Weather Service is down:** the strip says "(saved copy)" with its time. Say "The Weather Service isn't answering, so
the site shows its last saved copy, with the time." That's a feature, keep it in.

## Fixed numbers in this script (all from docs/FACTS.md or the repo, all on screen)
- 118 Texas nursing homes lost power in Uri — HHS OIG A-02-23-01022 (FACTS F1); shown on the OIG card in row 1. ("About 7 in 10 US homes lack reliable emergency power" is in the same report; not spoken in v6.)
- Hurricane Michael study: emergency-planning (E-tag) citations did not predict outcomes — Festa et al., BMJ Public Health 2026 (F3).
- Uri: all 254 Texas counties had a Winter Storm Warning; 48 Texas homes in them cited for E0041 or E0015 — /storm/uri-2021 Texas line.
- Uri outages: 23 of the 26 warned Texas counties that have a cited home had 10% or more of customers without power at the worst moment —
  EAGLE-I (Brelsford et al. 2024; data doi:10.6084/m9.figshare.24237376), docs/FINDINGS.md finding 5. Caveats said in the row ("the outage data has
  gaps"): 5 of the 23 have a number bigger than the modeled customers (their percent is unreliable); EAGLE-I saw about 82% to 94% of Texas customers; not a statement that the cited homes lost power.
- "Cited" = E0041 or E0015 only (planner decision 1). The bigger number is said in words: "any power or emergency-supply citation" (heat is not used: no heat tag has any rows in the CMS file).
- Order rule = lib/data/rank.ts (planner decision 5): tier 1 first = a cited home that has any power or generator citation with no correction date listed. **13 homes** (of which 6 have the E0041/E0015 citation itself without a date); **62 homes** have any such citation without a date. Not spoken in v6.
- 203 of 203 power citations matched Care Compare (script looked up 130 homes); 99 of 100 counties matched the Census address lookup; 115 of 115 homes inside 4 real alerts — /research "Validation" and README. Say "a script looked up". Never "I checked by hand", never "130 random homes".
- 240 homes cited on 2+ different survey days, 2023-12-02 to 2026-12-02 — FINDINGS finding 1.
- Within a state: winter counties cited about 1.4 times as often (19 states compared), higher in 9 states and lower in 6 — hs6 VALIDATION-3 (Mantel-Haenszel by state), worded on /research. Always with "doesn't show the weather causes citations". The old "12.8% vs 10.1%" line is gone everywhere.
- Free public API + /developers page — docs/API.md. CMS data released Dec 2, 2026 — footer strip on every page.
- Who built it (said in row 9): Claude Code wrote nearly all the code; Codex did 4 logged jobs (early pipeline, alerts and replay code, Dec 6 and Dec 17); every other job report (more than 60) is Claude Code and was turned off Dec 17. Source: ~/Hackathons/_coord/handoffs (BUILDER lines); same words as DEVPOST "What I did and what AI did".
- "Anyone can download the data": the cleaned dataset is on /research (CSV and JSON, data dictionary) and in the public repo's `public-data/`; the Care Compare CSVs are linked on /method.
