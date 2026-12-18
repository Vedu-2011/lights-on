# Lights On — demo video script v3 (Hackstead: Winterfest)

- **Hook:** the first number is spoken by second 3, and the full headline by about second 15.
- **Length rule:** 3–5 minutes (Devpost overview, read Dec 17). Target **3:30–4:30**. Word count and time are at the bottom.
- **Voice:** Vedhanth picks, his own voice or an AI voice (the Hackstead rules allow AI tools; see docs/JUDGES.md). The words are the
  same either way. The AI-voice version, with exact timings, is docs/video/VOICEOVER.md. The screen clips are listed in docs/video/SHOTLIST.md.
  Say "I", never "we".
- Record at 1920×1080, browser zoom 125% so the text is readable. Hide bookmarks and other tabs. Phone shot = Chrome device mode 375px.
- 🔄 = say the number you see on screen that day. Never read an old number. Fill in the box at the bottom first.
- Every outside fact here is in docs/FACTS.md. Don't add new ones while recording.

| Time | Say (spoken) | Show (screen) |
|---|---|---|
| **0:00–0:17 HOOK** | In 2021, a winter storm knocked out power at 118 nursing homes in Texas. Right now, 🔄 **[N] counties** are under a winter alert. Inside them are 🔄 **[M] nursing homes**, and 🔄 **[K]** were cited by inspectors for problems with emergency power or heat. | Home page "/" already open. Slow zoom on the headline sentence and the map. Mouse still. |
| 0:17–0:20 | I'm Vedhanth, and this is Lights On. | Logo top left. Hover the data-date strip at the very top. |
| **0:20–0:42 WHY** | A federal audit says residents from many of those homes had to be moved out. The same audit estimated about 7 in 10 US nursing homes don't have reliable emergency power. Inspectors write these problems down, and it's public, but I couldn't find anything that connects it to tonight's weather. So I built one. | Quick full-screen shot of the OIG report page (oig.hhs.gov) with "118 nursing homes in Texas lost power" highlighted. Back to "/". |
| **0:42–1:03 TONIGHT** | The storm alerts are live from the National Weather Service, as of 🔄 **[time]**. The citations come from CMS, the agency that inspects nursing homes. Their newest data is from December 2nd. Every county under an alert is on the map. I'll open 🔄 **[county name]**. | Point at the strip: "NWS alerts as of …" and "CMS inspection data released Dec 2, 2026". Scroll to the county list. Click the chosen county (pick one with 3+ cited homes and a Winter Storm Warning). |
| **1:03–1:28 COUNTY** | Here's every nursing home in 🔄 **[county]**. The ones to check first are at the top: homes cited for emergency power or heat with no correction date listed, then homes with the same power or heat problem written up in two or more inspections. | /county/[fips]. Hover the alert banner, then the first two rows and the plain-words line under each (🔄 if the page shows each home's group reason, hover that). |
| **1:28–1:44 FORECAST** | And here's tonight's forecast from the Weather Service, near these homes: 🔄 **[lows X to Y]**. So you see who was cited and how cold it will get tonight, on one screen. | Hover the forecast line under the alert ("Tonight near these homes: …  · NWS forecast issued …"). 🔄 Only if hs1 has placed it on the county page; otherwise skip this row (−16 s). |
| 1:44–1:58 | Notice the words. It says "cited for", not "unsafe". It says "no correction date listed", not "never fixed". | Point at a "No correction date listed" or "CMS lists it as corrected on…" label. |
| **1:58–2:28 ONE HOME** | I'll open one. 🔄 **[home name]** was cited for 🔄 **[tag in plain words]** on 🔄 **[date]**. Here's the rule CMS cited, and CMS lists it as 🔄 **[corrected on date / no correction date listed]**. And here are questions a family or a county worker can ask before the storm, like: is your generator tested and fueled, and does it run the heat, or only the lights? | Click the top home → /home/[ccn]. Hover the first citation, its date, its status. Hover the forecast line for this building 🔄 (if placed). Scroll to "If you're calling before the storm". |
| **2:28–2:52 CALL LIST** | For first responders, every county has a call list. One click, and you get every home with a power or heat citation, in the order to check first, with its beds and residents, what it was cited for, 🔄 its phone number, and a blank column for notes. Print it, or download a spreadsheet. When the power's out, paper still works. | On the single-home page (/home/[ccn]) click "Call list for this county" → /for-responders?county=[fips]. Hover the "Called / notes" column. Click Print (show the print preview 2 s), close. Hover "Download CSV". |
| **2:52–3:20 URI REPLAY** | And if it's a calm night, the demo still works. This is Winter Storm Uri, replayed six hours at a time. All 254 Texas counties had a Winter Storm Warning. Today those counties hold 1,177 nursing homes. 🔄 48 were cited for emergency power or heat. 435 have any power or heat citation, including generator tests. That's today's data on Uri's map, not what inspectors knew in 2021. | Nav "Uri, 2021" → /storm/uri-2021 → press Play, let 4–5 frames run → pause. Point at the blue box "Today's 3-year citations placed on Uri's warning areas — not what inspectors knew in 2021." |
| **3:20–3:46 WHAT THE DATA SHOWS** | I also looked at the whole country. 240 nursing homes were cited for emergency power or heat on two or more different inspection days. And the state matters. In Nevada, 46 of 65 homes were cited. Nationwide, it's about 1 in 9. The gap may come from how each state's inspectors write things up, not only the homes. The data can't tell which. | 🔄 If the home page "/" now has a findings block (hs1 round 5), scroll to it and hover each finding instead of the cards (keep 26 s). Otherwise: Title card 1 (big type, 5 s): "240 homes cited on 2 or more different days (2023–2026)". Title card 2 (6 s): "Nevada: 46 of 65 homes cited · Whole US: 1,637 of 14,681 (about 1 in 9)" with a small line "May reflect how each state's inspectors write things up. The data can't tell which." Then 🔄 docs/FINDINGS.md on GitHub (main, after "merge"): scroll to "Exact query" under finding 2 (4 s). Source line on both cards: "CMS data released Dec 2, 2026". |
| **3:46–4:06 HONEST + PROOF** | A 2026 study of Hurricane Michael found emergency-planning citations didn't predict how residents did after the storm. So Lights On doesn't predict anything. A citation is a reason to call and ask. To test my data, a script compared 120 homes with Medicare's own Care Compare site. All 203 power citations matched. | Nav "How this works" → /method. Scroll to the limits part, then to the proof / "check it yourself" part. 🔄 If /method still says "44 of 44", don't hover the proof part: show a title card "203 of 203 power citations matched Care Compare · 120 homes · checked by a script" instead. |
| **4:06–4:28 HOW + CLOSE** | I picked the problem, the data and the rules. AI coding tools, Claude Code and Codex, wrote the code while I directed them. Other apps can use this data too, through a free API explained on the developers page. Lights On: when the storm comes, know who to call first. | Phone view (375px) of "/" for 3 s while the AI line plays. Then /developers for 3 s (hover the first endpoint) on the API line. End on the home page headline for the last line, then a card with the URL lights-on-theta.vercel.app 🔄. |

## Lines that need fresh numbers on recording day (🔄)
Fill this box before pressing record. Read each one off the live site, not from this file.
| Line | Where to read it | Value on recording day |
|---|---|---|
| [N] counties under an alert | "/" headline | |
| [M] nursing homes inside | "/" headline | |
| [K] cited for emergency power or heat (amber number) | "/" headline | |
| phone number on the call list | /for-responders?county=[fips]. If there's no phone column, cut "its phone number" | |
| Uri: 48 cited / 435 any power or heat citation | /storm/uri-2021, Texas line. If the page shows other numbers, say the page's | |
| [time] of the NWS alerts | top strip "NWS alerts as of" | |
| [county] to open | "/" county list (has a Winter Storm Warning + 3 or more cited homes) | |
| [lows X to Y] | county page forecast line. If it says "Tonight's forecast is unavailable right now", skip the FORECAST row | |
| [home name], [tag], [date], [status] | top home on that county page | |
| /method proof part says 203 of 203 | /method "check it yourself". If it says 44 of 44, use the title card (see the PROOF row) | |
| FINDINGS.md on GitHub | github.com/Vedu-2011/lights-on/blob/main/docs/FINDINGS.md (only after "merge"; if it's not there, show only the 2 title cards) | |
| Live URL | main after "merge" | |

**If there are 0 alerts that day:** say "Tonight is calm: no winter alerts right now, so the page says so." Show that state for
3 seconds, then skip straight to the Uri replay, and do the county + home part on a Texas county from Uri (/county/[fips]). Total
time stays inside 3–5 minutes.

**If the Weather Service is down:** the strip says "(saved copy)" with its time. Say "The Weather Service isn't answering, so
the site shows its last saved copy, with the time." That's a feature, keep it in. The forecast line will say it's unavailable: skip the FORECAST row.

## Fixed numbers in this script (all from docs/FACTS.md)
- 118 Texas nursing homes lost power in Uri (residents from many were moved out); about 7 in 10 (73%) of US homes lack reliable
  emergency power — HHS OIG A-02-23-01022 (F1; sentence re-checked on the live OIG page Dec 17).
- Hurricane Michael study: emergency-planning (E-tag) citations did not predict outcomes — Festa et al., BMJ Public Health 2026 (F3).
- 254 (= all Texas counties) / 1,177 / 435 Uri replay — docs/PROOF.md on next (FACTS Part 2). 48 = Texas homes cited for E0041 or
  E0015, counted from public-data/homes.json on next 71a0984 (FACTS Part 2).
- "Cited" means E0041 or E0015 only (planner decision 1, Dec 17). The bigger number is always said in words: "any power or heat
  citation, including generator tests". Never call both "cited".
- 203 of 203 power citations matched Care Compare across 120 homes (3 rounds: 44/44 + 55/55 + 104/104) —
  ~/Hackathons/_data/lightson/work/hs6/RESULT.md (FACTS Part 2). Say "a script compared". Never "I checked by hand". Don't say
  "120 random homes": 100 were picked at random, 20 were picked from counties under a winter alert on Dec 17.
- 240 homes cited (E0041/E0015) on 2+ different survey days, 2023-12-02 to 2026-12-02 — docs/FINDINGS.md finding 1 (from
  public-data/findings.json, re-computed by scripts/verify-findings.py).
- Nevada 46 of 65 (70.8%) vs 1,637 of 14,681 nationwide (11.2%, "about 1 in 9") — docs/FINDINGS.md finding 2. Always say the
  caveat: it may be how each state's inspectors write things up; the data can't tell which.
- Free public API + /developers page — docs/API.md (hs4, on next).
- CMS data released Dec 2, 2026 (FACTS Part 2).

## Word count
Spoken words ("Say" column, counted by script Dec 17 round 5, after the teen-judge fixes): **594 words ≈ 3:58 at 150 words/min** (598 if the 🔄 slots are counted the VOICEOVER way).
Every row fits its slot at about 150 words/min. The time column adds clicks and pauses → **4:28**. Without the FORECAST row:
563 words, ~4:12. If a take runs long, cut the FORECAST row first, then the "Notice the words" row; never the honesty, findings
caveat or proof lines. **If you read it yourself** (people often read slower, about 130 words/min, as hs7's judges round 2 warned):
594 words = ~4:34 spoken, too long. Then always drop the FORECAST and "Notice the words" rows (545 words ≈ 4:12 at 130), and time
one practice take before recording. Hard limit: the finished video must stay under 5:00 (event rule 3–5 minutes).
