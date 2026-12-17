# Lights On — demo video script (Hackstead: Winterfest)

- **Hook:** the first number is spoken by second 3 and the full headline by second 12–16.
- **Length rule:** 3–5 minutes (Devpost overview, read Dec 17). Target **3:30–4:00**. Spoken words: see the count at the bottom
  (~150 words per minute, plus pauses while clicking).
- Voice: Vedhanth's own voice (ask before any AI voice). Say "I", never "we".
- Record at 1920×1080, browser zoom 125% so the text is readable. Hide bookmarks and other tabs. Phone shot = Chrome device mode 375px.
- 🔄 = say the number you see on screen that day. Never read an old number. Write the day's numbers in the box at the bottom first.
- Every outside fact here is in docs/FACTS.md. Don't add new ones while recording.

| Time | Say (spoken) | Show (screen) |
|---|---|---|
| **0:00–0:20 HOOK** | In 2021, a winter storm knocked out power at 118 nursing homes in Texas. Right now, 🔄 **[N] counties** are under a winter alert. Inside them are 🔄 **[M] nursing homes**, and 🔄 **[K]** of them were cited by federal inspectors for backup power, generator or heat problems. | Home page "/" already open. Slow zoom on the headline sentence and the map. Mouse still. |
| 0:20–0:23 | I'm Vedhanth, and this is Lights On. | Logo top left. Hover the data-date strip at the very top. |
| **0:23–0:57 WHY** | That storm was Winter Storm Uri. A federal audit says residents from many of those 118 homes had to be moved out. The same audit, this April, estimated about 7 in 10 US nursing homes don't have reliable emergency power. | Quick full-screen shot of the OIG report page (oig.hhs.gov) with "118 nursing homes in Texas lost power" highlighted. |
| | Inspectors already write these problems down, and it's public. But it's in huge spreadsheets, Medicare's website shows one home at a time, and nothing connects it to tonight's weather. So I built the thing that does. | Back to "/". |
| **0:57–1:22 TONIGHT** | The storm alerts are live from the National Weather Service, as of 🔄 **[time]**. The citations come from CMS, the agency that inspects nursing homes. Their newest data is from December 2nd. | Point at the strip: "NWS alerts as of …" and "CMS inspection data released Dec 2, 2026". |
| | Every county under an alert is on the map, and the list is sorted with the most cited homes first. I'll open 🔄 **[county name]**. | Scroll to the county list. Click the chosen county (pick one with 3+ cited homes and a Winter Storm Warning). |
| **1:22–1:52 COUNTY** | Here's every nursing home in 🔄 **[county]**. The ones to check first are at the top: homes with a power or heat citation and no correction date listed, then homes cited for the same problem in two or more inspections. | /county/[fips]. Hover the alert banner, then the first two rows. |
| | Notice the words. It says "cited for", not "unsafe". It says "no correction date listed", not "never fixed". The site only says what the government record says. | Point at a "No correction date listed" or "CMS lists it as corrected on…" label. |
| **1:52–2:24 ONE HOME** | I'll open one. 🔄 **[home name]** was cited for 🔄 **[tag in plain words, e.g. "its generator not starting within 10 seconds"]** on 🔄 **[date]**. Here's the rule CMS cited, in plain words, and CMS lists it as 🔄 **[corrected on date / no correction date listed]**. | Click the top home → /home/[ccn]. Hover the first citation, its date, its status. |
| | If you're a family member or a county worker, here are the questions to ask before the storm. Like: does your generator run the heat, or only the lights? And this link opens the home's full Medicare report. | Scroll to "If you're calling before the storm" list. Hover the Care Compare link (don't click away). |
| **2:24–2:43 CALL LIST** | For first responders, there's a call list. Pick the county, and you get every cited home with its beds and residents, and a blank column for notes. You can print it or download it. When the power's out, paper still works. | Nav "Call list" → /for-responders → pick the same county → Show list. Click Print (show the print preview 2 s), close. Hover "Download CSV". |
| **2:43–3:16 URI REPLAY** | And if it's a calm night, the demo still works. This is Winter Storm Uri, replayed six hours at a time. During Uri, every one of Texas's 254 counties had a Winter Storm Warning. Today, those counties hold 1,177 nursing homes, and 435 of them have a power or heat citation. To be fair, these are today's citations on Uri's map, not what inspectors knew in 2021. The page says that at the top. | Nav "Uri, 2021" → /storm/uri-2021 → press Play, let 4–5 frames run → pause. Point at the blue box "Today's 3-year citations placed on Uri's warning areas — not what inspectors knew in 2021." |
| **3:16–3:46 HONEST + PROOF** | Here's how it works and what it can't tell you. A 2026 study of Hurricane Michael found emergency-planning citations didn't predict how residents did after the storm. So Lights On doesn't predict anything. A citation is a reason to call and ask. And the data is checked: a script compared 40 random homes with Medicare's Care Compare site, and 44 of 44 power citations matched. | Nav "How this works" → /method. Scroll to the limits part, then to the proof / "check it yourself" part. |
| **3:46–4:06 HOW + CLOSE** | I picked the problem, the data and the rules, and I tested it. AI coding tools, Claude Code and Codex, wrote the code while I directed them. Everything is in my description. Lights On: when the storm comes, know who to call first. | Phone view (375px) of "/" for 3 s. End on the home page headline. Then a card with the URL lights-on-theta.vercel.app 🔄. |

## Lines that need fresh numbers on recording day (🔄)
Fill this box before pressing record. Read each one off the live site, not from this file.
| Line | Where to read it | Value on recording day |
|---|---|---|
| [N] counties under an alert | "/" headline | |
| [M] nursing homes inside | "/" headline | |
| [K] cited for power/generator/heat | "/" headline | |
| [time] of the NWS alerts | top strip "NWS alerts as of" | |
| [county] to open | "/" county list (has a Winter Storm Warning + 3 or more cited homes) | |
| [home name], [tag], [date], [status] | top home on that county page | |
| Live URL | main after "merge" | |

**If there are 0 alerts that day:** say "Tonight is calm: no winter alerts right now, so the page says so." Show that state for
3 seconds, then skip straight to the Uri replay, and do the county + home part on the replay's Texas counties instead
(use /county/[fips] for a Texas county from Uri). Total time stays inside 3–5 minutes.

**If the Weather Service is down:** the strip says "(saved copy)" with its time. Say "The Weather Service isn't answering, so
the site shows its last saved copy, with the time." That's a feature, keep it in.

## Fixed numbers in this script (all from docs/FACTS.md)
- 118 Texas nursing homes lost power in Uri (residents from many were moved out); about 7 in 10 (73%) of US homes lack reliable emergency power — HHS OIG A-02-23-01022 (F1).
- Hurricane Michael study: preparedness citations did not predict outcomes — Festa et al., BMJ Public Health 2026 (F3).
- 254 (= all Texas counties) / 1,177 / 435 Uri replay — docs/PROOF.md on next (FACTS Part 2).
- 44 of 44 power citations matched Care Compare for 40 random homes — ~/Hackathons/_data/lightson/work/hs6/RESULT.md (FACTS Part 2).
- CMS data released Dec 2, 2026 (FACTS Part 2).

## Word count
Spoken words (everything in the "Say" column, counted by script on Dec 17): **548 words ≈ 3:39 at 150 words/min**. Times in the table add
~12% for clicks and pauses → **about 4:06**. If a take runs long, cut the second WHY line ("Inspectors already write…") first, never the honesty line.
