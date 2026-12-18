# Lights On — demo video script v5 (Hackstead: Winterfest)

- **Timed at 130 words per minute** (a normal reading speed). Spoken words: **522** ≈ 4:01 of talking. With about 1.5 s per row for
  clicks and breaths, the video is **4:31**. Without the FORECAST row: **4:17**. Without FORECAST and "Notice the words": **4:07**.
  All three fit the event's 3–5 minutes. If a take runs long, cut the FORECAST row first, then "Notice the words". Never cut the
  honesty line, the findings caveat, the proof line or the CHECK IT YOURSELF beat.
- **v5 (round 8):** one new 10-second row, CHECK IT YOURSELF (19 words). Rows before it are unchanged. docs/video/VOICEOVER.md,
  SHOTLIST.md and the cut video still match v4: the new row needs one more voice clip and one more screen clip before the video is re-cut.
- **Hook:** the first number is spoken by second 3, and the full headline by about second 15.
- **Voice:** your own voice or an AI voice, the words are the same. The AI-voice version (one clip per row, same start times) is
  docs/video/VOICEOVER.md. Screen clips: docs/video/SHOTLIST.md. Say "I", never "we".
- Record at 1920×1080, browser zoom 125%, bookmarks and other tabs hidden. Phone shot = Chrome device mode 375px.
- 🔄 = say the number you see on screen that day. Fill in the box under the table before pressing record.
- Every outside fact here is in docs/FACTS.md. Don't add new ones while recording.

| Time | Say (spoken) | Show (screen) |
|---|---|---|
| **0:00–0:22 HOOK** | In 2021, a winter storm knocked out power at 118 nursing homes in Texas. Right now, 🔄 [N] counties are under a winter alert. Inside them are 🔄 [M] nursing homes, and 🔄 [K] were cited by inspectors for problems with emergency power or heat. | Home page "/" already open. Slow zoom on the headline sentence and the map. Mouse still. |
| 0:22–0:27 | I'm Vedhanth, and this is Lights On. | Logo top left. Hover the data-date strip at the very top. |
| **0:27–0:47 WHY** | A federal audit estimated that about 7 in 10 US nursing homes don't have reliable emergency power. Inspectors write these problems down, and it's public. But nothing I could find connects it to tonight's weather. So I built it. | Quick full-screen shot of the OIG report page (oig.hhs.gov) with "118 nursing homes in Texas lost power" highlighted. Back to "/". |
| **0:47–1:05 TONIGHT** | The storm alerts are live from the National Weather Service, as of 🔄 [time]. The citations come from CMS, the agency that inspects nursing homes, from their December 2nd data. I'll open 🔄 [county name]. | Point at the strip: "NWS alerts as of …" and "CMS inspection data released Dec 2, 2026". Scroll to the county list. Click the chosen county (one with a Winter Storm Warning and 3 or more cited homes). |
| **1:05–1:27 COUNTY** | Here's every nursing home in 🔄 [county name], in the order to check first. Cited homes with no correction date listed come first, then other power problems with no date, then other cited homes. Each row shows the one citation that put it there. | /county/[fips]. Hover the alert banner, then rows 1 and 2 and the plain-words line under each (the citation that set its place). |
| **1:27–1:41 FORECAST** | And here's tonight's forecast from the Weather Service: 🔄 [lows of X to Y degrees]. Who was cited, and how cold it gets, on one screen. | Hover the forecast line on the county page. Skip this row if it says "Tonight's forecast is unavailable right now". |
| 1:41–1:51 | Notice the words. It says "cited for", not "unsafe". And "no correction date listed", not "never fixed". | Point at a "No correction date listed" label, then a "CMS lists it as corrected on …" label. |
| **1:51–2:17 ONE HOME** | I'll open one. 🔄 [home name] was cited for 🔄 [tag in plain words] on 🔄 [date], and CMS lists it as 🔄 [corrected on date / no correction date listed]. Below are questions to ask before the storm, like: is your generator tested and fueled, and does it run the heat, or only the lights? | Click the top home → /home/[ccn]. Hover the first citation, its date, its status. Scroll to "If you're calling before the storm". |
| **2:17–2:38 CALL LIST** | For responders, every county has a call list: every home with a power or heat citation, with its beds, residents, phone number, and a blank column for notes. Print it, or download a spreadsheet. When the power's out, paper still works. | Click "Call list for this county" → /for-responders?county=[fips]. Hover the phone column and the "Called / notes" column. Click Print (show the preview 2 s), close. Hover "Download CSV". |
| **2:38–3:04 URI REPLAY** | On a calm night, the demo still works. This is Winter Storm Uri, six hours at a time. All 254 Texas counties had a Winter Storm Warning. Today, 🔄 [48] nursing homes in them are cited for emergency power or heat. That's today's data on Uri's map, not what inspectors knew in 2021. | Nav "Uri, 2021" → /storm/uri-2021. Point at the box "Today's 3-year citations placed on Uri's warning areas — not what inspectors knew in 2021." Press Play, let 4–5 frames run, pause. Hold on the Texas line (48 cited, 254 counties). |
| **3:04–3:33 WHAT THE DATA SHOWS** | I also looked at the whole country. 240 nursing homes were cited for emergency power or heat on two or more different days. And the state matters. In Nevada, 46 of 65 homes were cited. Nationwide, it's about 1 in 9. That gap may come from how each state's inspectors write things up. The data can't tell which. | Back to "/", scroll to "What the data shows". Hover finding 1 (240), then finding 2 (Nevada) and its caveat line. |
| **3:33–3:58 HONEST + PROOF** | A 2026 study of Hurricane Michael found emergency-planning citations didn't predict how residents did. So Lights On doesn't predict anything. A citation is a reason to call and ask. To test my data, a script looked up 130 homes on Medicare's Care Compare site. All 203 power citations matched. | Nav "How this works" → /method. Hold on "What this cannot tell you", then scroll to "How I checked it" and hover "203 of 203". |
| **3:58–4:08 CHECK IT YOURSELF** | You don't have to trust me. The data is public, so anyone can download it and check my work. | On /method, hover the download link for the Care Compare results CSV. Then the repo's public-data folder on GitHub for 2 s. |
| **4:08–4:31 HOW + CLOSE** | I picked the problem, the data and the rules. AI coding tools, Claude Code and Codex, wrote the code while I directed them. Other apps can use this data too, through a free API. Lights On: when the storm comes, know who to call first. | Phone view (375px) of "/" for 3 s on the AI line. Then /developers, hover the first endpoint, on the API line. End on the home page headline, then a card with lights-on-theta.vercel.app. |

Word count and times were made by a script from the VOICEOVER text (spoken words only; 🔄 slots count as written). The v5 row and totals were added by hand: 19 words at 130 per minute = 8.8 s + 1.5 s clicks, rounded to 10 s.
Each row's time = its words at 130 per minute + 0.5 s per [pause] + 1.5 s for clicks, rounded up.

## Lines that need fresh numbers on recording day (🔄)
Fill this box before pressing record. Read each one off the live site, not from this file.
| Line | Where to read it | Value on recording day |
|---|---|---|
| [N] counties under an alert | "/" headline | |
| [M] nursing homes inside | "/" headline | |
| [K] cited for emergency power or heat (amber number) | "/" headline | |
| phone number on the call list | /for-responders?county=[fips]. If there's no phone column, cut "phone number," | |
| Uri: 48 cited | /storm/uri-2021, Texas line. If the page shows another number, say the page's | |
| [time] of the NWS alerts | top strip "NWS alerts as of" | |
| [county] to open | "/" county list (has a Winter Storm Warning + 3 or more cited homes) | |
| [lows of X to Y degrees] | county page forecast line. If it says "Tonight's forecast is unavailable right now", skip the FORECAST row | |
| [home name], [tag], [date], [status] | top home on that county page | |
| 203 of 203 and 130 homes | /method "How I checked it" (it said both on Dec 17) | |
| 240 and Nevada 46 of 65 | "/" "What the data shows" (it said both on Dec 17) | |
| Live URL | main after "merge" | |

**If there are 0 alerts that day:** say "Tonight is calm: no winter alerts right now, so the page says so." Show that state for
3 seconds, then skip straight to the Uri replay, and do the county + home part on a Texas county from Uri (/county/[fips]). Total
time stays inside 3–5 minutes (see the calm-night version in docs/video/VOICEOVER.md).

**If the Weather Service is down:** the strip says "(saved copy)" with its time. Say "The Weather Service isn't answering, so
the site shows its last saved copy, with the time." That's a feature, keep it in. The forecast line will say it's unavailable: skip the FORECAST row.

## Fixed numbers in this script (all from docs/FACTS.md, and all on screen on Dec 17)
- 118 Texas nursing homes lost power in Uri; about 7 in 10 (73%) of US homes lack reliable emergency power — HHS OIG A-02-23-01022
  (FACTS F1; sentence re-checked on the live OIG page Dec 17). Shown on screen in the OIG clip.
- Hurricane Michael study: emergency-planning (E-tag) citations did not predict outcomes — Festa et al., BMJ Public Health 2026 (F3).
- Uri: all 254 Texas counties had a Winter Storm Warning; 48 Texas homes in them cited for E0041 or E0015 — /storm/uri-2021 Texas line.
  (The 1,177 Texas homes and the 435 "any" number were cut from the spoken line: 1,177 isn't on the page.)
- "Cited" = E0041 or E0015 only (planner decision 1). The bigger number is said in words: "any power or heat citation".
- County order = planner decision 5 (lib/data/rank.ts, hs1 round 6): cited + no correction date → other power/heat + no date →
  other cited (repeats first, newest first) → other power/heat (repeats first) → none. Each row shows the one citation that set it.
- 203 of 203 power citations matched Care Compare; the script looked up 130 homes (40 + 60 random, 20 from alert counties, 10 with
  no power citations) — /method "How I checked it". Say "a script looked up". Never "I checked by hand", never "130 random homes".
- 240 homes cited on 2+ different survey days, 2023-12-02 to 2026-12-02 — "/" "What the data shows" and /method finding 1.
- Nevada 46 of 65 (70.8%) vs 11.2% nationwide ("about 1 in 9") — "/" and /method finding 2. Always say the caveat.
- Free public API + /developers page — docs/API.md. CMS data released Dec 2, 2026 — footer strip on every page.
- "Anyone can download the data": the cleaned files are in the public repo's `public-data/` folder (https://github.com/Vedu-2011/lights-on) and the Care Compare results CSVs are linked on /method. Say "download the data", not "download a dataset file" until a one-click download exists.
