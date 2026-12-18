# Lights On — Devpost write-up (draft for Hackstead: Winterfest)

Paste-ready. Every outside fact is in docs/FACTS.md with its source; every number of ours is in FACTS.md Part 2.
🔄 = check or refresh on submit day. Vedhanth: read it out loud once and change any sentence that doesn't sound like you.

---

**Tagline (Devpost "elevator pitch", 200 characters max):**
When a winter storm warning goes up, Lights On shows which nursing homes inside it were cited by federal inspectors for problems with emergency power or heat.

---

## Inspiration

In February 2021, Winter Storm Uri knocked out power across Texas. A federal audit later counted 118 Texas nursing homes that lost
power, and residents from many of them had to be moved out.

A nursing home can't just leave when the power goes out. Many people living there can't walk on their own, and some need machines
that run on electricity. So the backup generator really matters.

The same audit, from April 2026, estimated that about 7 in 10 US nursing homes don't have reliable emergency power. And inspectors
already write down these problems, and the records are public. But they're huge government spreadsheets, and I couldn't find
anything that connects them to tonight's weather.

So I asked one question: **when a storm warning goes up tonight, which nursing homes inside it were cited for problems with
emergency power or heat, and does the government say they were fixed?** I couldn't find a place that answers that. So I built one.

## What it does

Lights On puts two public data sets side by side: live winter storm alerts from the National Weather Service, and every US nursing
home's inspection citations from CMS (the federal agency that inspects nursing homes for Medicare and Medicaid).

- **Tonight:** the home page shows how many counties are under a winter alert right now, how many nursing homes are inside them, and
  how many were cited for problems with emergency power or heat in the last 3 years (codes E0041 and E0015, shown in amber). It
  also gives the bigger number in words: homes with any power or heat citation, including generator tests. Each county links to its homes.
- **A county:** every nursing home in it, in the order to check first, and each home has a plain-words line about its citations. 🔄 (Say "says why it's there" only if the group reason is on the live page.) First come
  homes cited for emergency power or heat with no correction date listed, then homes with the same power or heat citation in two or more
  inspections, then serious citations (CMS level G or worse), then cited homes CMS lists as corrected, then homes with other power or heat citations
  (like generator tests), then the rest.
- **A home:** each citation with the rule CMS cited, in plain words, the inspection date, and either "CMS lists it as corrected on
  (date)" or "No correction date listed". It also lists questions to ask the home before the storm, like "Is your generator tested and
  fueled?" and "Does it run the heat, or only the lights?", and links to the home's full Medicare report.
- **Call list:** for county emergency managers and responders. Pick a county under an alert and get a printable list or a CSV of
  every home there with a power or heat citation, in the same order, with each home's beds, residents, what it was cited for, 🔄 the home's own public phone number from the CMS file,
  and a blank "called / notes" column. (🔄 cut "phone number" if the call list doesn't show it on submit day.)
- **Storm replay:** Winter Storm Uri (Feb 2021) and Winter Storm Elliott (Dec 2022), six hours at a time. It shows how many counties
  were under alerts and how many of today's homes with power or heat citations sit inside them. 🔄 (If the Uri page now counts only E0041/E0015, write "today's cited homes".) This means the demo works even on a night with no storms.
- **How this works:** where every number comes from, what the site can't tell you, and how to check it yourself.
- **Open data API:** the same numbers as free JSON, no key needed, with docs on the /developers page, so a county's own tools can use them.

Every number on the site shows its date ("CMS data released Dec 2, 2026", "NWS alerts as of ..."). Every page says it is not
connected to CMS or the Weather Service, and that in an emergency you call 911.

**Did they fix it?** Usually CMS lists a correction date: all but 65 of the 11,311 power or heat citations (all five codes) have one. The site shows those 65
clearly, and it never says a blank date means "not fixed".

**What it is NOT:** it doesn't say a home is good or bad, and it doesn't predict anything. A 2026 study of Hurricane Michael found
that emergency-planning citations didn't predict how residents did after the storm. So a citation here is a reason to call and ask,
not a grade.

## What the data shows

I also looked at the whole country, using only the CMS files (exact queries in docs/FINDINGS.md in the repo):

- **It comes back.** 240 nursing homes were cited for emergency power or heat (E0041 or E0015) on two or more different inspection
  days in the last 3 years. That's 14.7% of the 1,637 cited homes. A citation means an inspector wrote it up, not that anyone was hurt.
- **The state matters a lot.** In Nevada, 46 of 65 nursing homes (70.8%) were cited. Across the country it's 1,637 of 14,681
  (11.2%), and in 9 states with 50 or more homes, not one home was cited. A gap this big may come from how each state's inspectors write
  up these rules, not only from how ready the homes are. The data can't tell which, so I don't rank states.

## What I did and what AI did

The Hackstead rules allow AI tools if you say which ones and what you made yourself.

**What I did:**
- I chose the problem. A planning chat (Claude) and I tested a few ideas, and I picked this one. Then I wrote the one question the
  site answers. 🔄 (Vedhanth: change this if you came up with the idea yourself.)
- I chose the data: the CMS nursing home files and the Weather Service alerts.
- I decided the rules. The planning chat suggested some, and I said yes or no to each. "Cited" means only two codes: E0041 (emergency and standby power) and E0015 (food, water and heat). The other
  three codes, like generator tests, are counted separately as "any power or heat citation". I also picked the 3-year window,
  the order homes show up in, and the words the site may use ("cited for", "no correction date listed", and never "unsafe").
- I checked the results. I had scripts compare the site with the raw government files and with Medicare's Care Compare site, read
  what they found, and decided what had to be fixed. 🔄 (Vedhanth: add "I tested every page myself" only if you did.)
- I made the demo video.

**What AI did:**
- **Claude Code (Anthropic)** wrote most of the code: the pages, the map, the call list, the data checks and the tests. It also wrote
  the first drafts of this write-up and the video script. A planning chat (**Claude**) turned my decisions into step-by-step jobs for it.
- **Codex (OpenAI)** wrote the first version of the data pipeline (the scripts that download and join the CMS files) and the
  storm-alert and replay code, and reviewed code early on.
- AI "test judges" (Claude playing judges) used the site and listed what was confusing. I chose which fixes to make.
- 🔄 **Voiceover:** keep this line only if the video uses an AI voice — "The video narration is an AI voice (<tool name>) reading
  my video script." Delete it if you record your own voice.

I didn't type the code myself. I picked the question, the data and the rules, and I decided when a result was right.

## How I built it

**Data (all public):**
- CMS nursing home files: Provider Information, Fire Safety Deficiencies, Health Deficiencies (released Dec 2, 2026).
- National Weather Service alerts API (api.weather.gov), live.
- Iowa Environmental Mesonet storm warning archive (for the Uri and Elliott replays).
- US Census county codes, a lookup table from NBER (a research group) that turns CMS's Social Security county codes into the standard county numbers
  the Weather Service uses, and us-atlas county map shapes.

**Code:** Next.js and React, TypeScript, Tailwind CSS, Zod (checks the data shape), Vitest (unit tests), Playwright and axe
(browser and accessibility tests). Hosted on Vercel. There is no database: a script on my laptop builds small data files, and the
site reads them. Live alerts are fetched from the Weather Service and saved for 5 minutes at a time. If the Weather Service doesn't
answer, the site shows the last saved copy with its time.

The site uses 5 citation codes. E codes are emergency-planning rules; K codes are fire-safety and building rules. They are E0041 (emergency and standby power), E0015 (food, water and heat for residents and staff), K0918
(generator starts within 10 seconds), K0911 (electrical systems) and K0916 (generator alarm).

## Challenges I ran into

- **Counties don't match.** CMS labels each home's county with an old Social Security code. The Weather Service uses a different one
  (a 5-digit county number called FIPS). I had to translate every home with a lookup table that matches the two codes. Connecticut was the hardest because its counties were replaced by
  "planning regions," so old storm maps and new CMS data use different names. Every one of the 14,681 homes now has a county.
- **"No correction date" doesn't mean "not fixed."** A blank date can mean many things. So the site says exactly what CMS says, not
  more.
- **The government site blocks some computers.** The CMS download refused some machines, so the data is built on my laptop and
  saved with the site.
- **Old storms, new citations.** The replay puts today's citations on Uri's 2021 map. That is NOT what inspectors knew in 2021, and
  the page says so in a box at the top.
- **Not scaring people.** It would be easy to write "dangerous nursing homes near you." That would be unfair and wrong. I wrote word
  rules and made the site follow them everywhere.

## Accomplishments that I'm proud of

- It works on real data for the whole country: 14,681 nursing homes and 11,311 power or heat citations of any kind (all five codes, including generator tests) from the last 3 years.
  1,637 homes were cited for emergency power or heat (E0041 or E0015); 6,919 have any power or heat citation.
- It's checked. A script checked 120 homes against Medicare's Care Compare site: 203 of 203 power and generator citations matched, with the same
  survey date and the same correction date (100 homes picked at random, 20 from counties under a winter alert on Dec 17). A second test
  script compared 40 random homes with the raw government files: every citation code and date matched, 40 out of 40.
- The replay works: during Winter Storm Uri, every one of Texas's 254 counties had a Winter Storm Warning at some point. Those
  counties hold 1,177 nursing homes today. 48 of them were cited for emergency power or heat, and 435 have any power or heat
  citation, including generator tests, in the last 3 years. 🔄 (Say the number the Uri page shows if it differs.)
- The call list has a print button and a print layout. When the power is out, paper still works.
- It works on a phone, and every main page passes automated accessibility checks (axe) with no serious or critical problems.

## What I learned

- Joining two government data sets is mostly about the boring part: codes, dates and what a blank cell means.
- A number needs its date next to it, or it's not honest.
- Being careful with words matters as much as being right with numbers. "Cited for" and "unsafe" are very different claims, so
  the site never uses the second one.
- A good research paper can tell you what your app should NOT claim. The Hurricane Michael study is why the site doesn't rank homes
  by "risk".
- How to direct AI coding tools: write exact rules, have them check their own work, and check the important parts myself.

## What's next for Lights On

- Show it to a county emergency manager and a long-term care ombudsman (a state advocate for nursing home residents) and ask what
  they'd change.
- Add the next CMS update (Jan 27, 2027) automatically, with a check that the numbers still add up.
- Text or email alerts for one county: "a storm warning just covered 3 homes you follow."
- Add other places that can't easily evacuate, like assisted living and dialysis centers, if their data is public.

---

## Links (🔄 fill on submit day)
- Live site: https://lights-on-theta.vercel.app 🔄 (confirm the newest version is on main after Vedhanth says "merge")
- Code: https://github.com/Vedu-2011/lights-on 🔄 (must be PUBLIC — event rule)
- Video: 🔄 (YouTube, unlisted is fine; 3–5 minutes)

## Built with (Devpost tags)
next.js · react · typescript · tailwindcss · zod · vitest · playwright · vercel · national-weather-service-api · cms-data ·
claude-code · codex

## Check before pasting (🔄)
- Numbers above (14,681 / 11,311 / 1,637 / 6,919 / 40 of 40 / 203 of 203 / 120 / 240 / 14.7% / 46 of 65 / 70.8% / 11.2% / 9 states / 254 / 1,177 / 48 / 435) come from the CMS release of Dec 2, 2026. If CMS releases new
  data before submit (next scheduled: Jan 27, 2027), recheck them in FACTS.md Part 2.
- Re-read "What it does" against the live site before pasting (the forecast line is placed by hs1's wire job; cut it if it isn't live).
- The "Tonight" numbers change every hour, so they're NOT written here on purpose.
- "Cited" = E0041 or E0015 only (planner decision 1, Dec 17). The broader count is always named in words ("any power or heat
  citation"). Never call both "cited".
- The Care Compare check (203 of 203, 120 homes) was done by a script (hs6, Dec 17, 3 rounds). Never write "I checked by hand", and
  never "120 random homes" (round 3's 20 homes were picked from winter-alert counties).
- The two findings come from docs/FINDINGS.md (public-data/findings.json). Keep the Nevada caveat every time the number is used.
- 🔄 "docs/FINDINGS.md in the repo" and the /developers page must be on main (after "merge") before pasting.
