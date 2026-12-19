# Lights On — Devpost write-up (Hackstead: Winterfest)

Ready to paste as it is. The tagline goes in Devpost's "elevator pitch" box. Everything from "Inspiration" down to the last line
goes in the "About the project" box, ending at "What's next". The links and tags at the bottom go in their own Devpost boxes. Notes for Vedhanth are in docs/DEVPOST-NOTES.md, not here.

---

**Tagline (elevator pitch box):**

When a winter storm warning goes up, Lights On shows which nursing homes inside it were cited by federal inspectors for problems with emergency power or supplies.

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
emergency power or supplies, and does the government say they were fixed?** I couldn't find a place that answers that. So I built one.

## What it does

Lights On puts two public data sets side by side: live winter storm alerts from the National Weather Service, and every US nursing
home's inspection citations from CMS (the federal agency that inspects nursing homes for Medicare and Medicaid).

- **Tonight:** the home page shows how many counties are under a winter alert right now, how many nursing homes are inside them, and
  how many were cited for problems with emergency power or supplies in the last 3 years (codes E0041 and E0015, shown in amber). It
  also gives the bigger number in words: homes with any power or emergency-supply citation, including generator tests. Each county links to its homes.
- **A county:** every nursing home in it, in the order to check first, plus tonight's forecast from the Weather Service. First come
  cited homes (E0041 or E0015) with a citation that has no correction date listed, then homes with any other power, generator or emergency-supply
  citation with no correction date listed, then the other cited homes (repeat citations first, then the newest), then homes with any
  other power or emergency-supply citation (repeats first), then the rest. Each row shows the one citation that put it there, in plain words, and
  says whether that home is in the headline count.
- **A home:** each citation with the rule CMS cited, in plain words, the inspection date, and either "CMS lists it as corrected on
  (date)" or "No correction date listed". It also lists questions to ask the home before the storm, like "Is your generator tested and
  fueled?" and "Does it run the heat, or only the lights?", and links to the home's full Medicare report.
- **Call list:** for county emergency managers and responders. Pick a county under an alert and get a printable list or a CSV of
  every home there with a power or emergency-supply citation, in the same order, with each home's beds, residents, what it was cited for, the
  home's own public phone number from the CMS file, and a blank "called / notes" column. The CSV is a spreadsheet file that opens in
  Excel or Google Sheets.
- **Storm replay:** Winter Storm Uri (Feb 2021) and Winter Storm Elliott (Dec 2022), six hours at a time. It shows how many counties
  were under alerts and how many of today's cited homes sit inside them. This means the demo works even on a night with no storms.
  A second map layer shows real power outages for those two storms: the share of each county's electric customers who were without
  power, from EAGLE-I (see "Data suggestion" below).
- **Research page and data download:** /research is written like a small study: the question, the method, every accuracy check, what
  the site can't tell you, open questions, and how to cite it. The dataset is free to download as CSV or JSON (every home, and every
  citation), with a data dictionary that explains each column.
- **How this works:** where every number comes from, what the site can't tell you, and how to check it yourself.
- **Open data API:** the same numbers as free JSON, no key needed, with docs on the /developers page, so a county's own tools can use them.

Every number on the site shows its date ("CMS data released Dec 2, 2026", "NWS alerts as of ..."). Every page says it is not
connected to CMS or the Weather Service, and that in an emergency you call 911.

**Did they fix it?** Usually CMS lists a correction date. Three numbers are easy to mix up, so here they are side by side (from the
CMS release of Dec 2, 2026, last 3 years):
- **6 homes** have an E0041 or E0015 citation that itself has no correction date listed.
- **13 homes** are cited homes (E0041 or E0015) that have any power, generator or emergency-supply citation with no correction date
  listed. These 13 sit first in the county order. The 6 are among them. The other 7 are there because of a generator or electrical
  citation (K0918 or K0911), not E0041 or E0015.
- **62 homes** have any power, generator or emergency-supply citation with no correction date listed. The 13 are among them, and
  the other 49 are not cited homes.

The site puts these homes first and says "no correction date listed". It never says a blank date means "not fixed".

**What it is NOT:** it doesn't say a home is good or bad, and it doesn't predict anything. A 2026 study of Hurricane Michael found
that emergency-planning citations didn't predict how residents did after the storm. So a citation here is a reason to call and ask,
not a grade.

## What the data shows

I also looked at the whole country, using only the CMS files (the exact database query for each one is on the site's "How this works" page):

- **It comes back.** 240 nursing homes were cited for emergency power or supplies (E0041 or E0015) on two or more different inspection
  days in the last 3 years. That's 14.7% of the 1,637 cited homes. A citation means an inspector wrote it up, not that anyone was hurt.
- **The state matters a lot.** In Nevada, 46 of 65 nursing homes (70.8%) were cited. Across the country it's 1,637 of 14,681
  (11.2%), and in 9 states with 50 or more homes, not one home was cited. A gap this big may come from how each state's inspectors write
  up these rules, not only from how ready the homes are. The data can't tell which, so I don't rank states.
- **Inside one state, winter counties show a higher rate, but not everywhere.** Inside the same state, homes in counties with 3+
  kinds of winter alerts were cited about 1.4 times as often as other homes in that state (19 states compared). The direction was
  not the same everywhere: higher in 9 states, lower in 6. This does not show that cold weather causes citations. ("Winter
  county" here means the Winter Storm Elliott replay lists 3 or more different alert names for it.) I compared inside states because
  the states differ so much that putting them all in one pile hides part of the gap.
- **In Winter Storm Uri, the real outages were large where cited homes are.** 23 of the 26 Texas counties that were under a winter
  warning and have a home cited for emergency power or supplies had 10% or more of their electric customers without power at the
  worst moment (EAGLE-I, 15-minute counts). Caveats: EAGLE-I's utility feeds covered about 82% to 94% of Texas customers that
  year; in 5 of the 23, the number out was bigger than the customers EAGLE-I models for the county, so their percent is not
  reliable (the other 18 are still 10% or more); and it does not say the cited homes themselves lost power.

## Research: the question, how I checked it, and how you can too

I wrote this project like a small research study, so that someone else could repeat it or take it further.

**The question.** When a winter storm warning covers a county, which nursing homes inside the warning area were cited by federal
inspectors for emergency power or supplies problems, and does CMS list the citation as corrected?

**How I checked my own work** (each number has its denominator; the result files are in the repo):
- **Against the raw CMS files:** 40 of 40 random homes matched the raw files on every tag, survey date and correction date (seed
  20261206; 21 of the 40 had citations, 44 citations in all).
- **Against Medicare's Care Compare:** a script looked up 130 homes (100 random, 20 in counties under a winter alert on Dec 17,
  and 10 with no power citation here). **203 of 203** power and generator citations matched, with the same words, survey date and
  correction date. They belong to 101 of the homes. The 10 homes with none here show none there. Care Compare also lists 55 older
  citations, all surveyed on or before Dec 1, 2023, so before my 3-year window starts. The 130 homes are 0.9% of the 14,681. And
  Care Compare is also CMS data, so this tests whether my code copies CMS correctly. It can't test whether CMS's records are right.
- **The weather side:** I asked the Weather Service which forecast zone 30 homes are in (25 random, 5 in King County, WA). All **30
  of 30** matched my own placement. For 10 random homes I label "same county, outside the warning area", the Weather Service's zone is outside the alert's zones
  too (10 of 10). 14,327 of the 14,681 homes could be placed in a zone. The other 354 stay on the plain county rule.
- **The county each home gets:** a random 100 of the 14,681 homes (seed 20261217, Dec 17) were checked against the U.S. Census
  Bureau's address lookup. The county I use matched for **99 of 100** (95% range 94.6% to 99.8%). The Census could place 90 of the
  street addresses and agreed on 89 of 90. For the other 10, the home's map pin agreed 10 of 10. The one miss is a CMS record whose
  county field says one county while the address and the pin are in the next county over. I copy CMS's county, so that is CMS's
  mismatch, not mine. No Connecticut home was in the sample.
- **"Inside the warning area":** on 4 real Weather Service alerts (3 live on Dec 17, 1 from Dec 15), my code marked **115** homes as
  inside. A separate check of all 14,681 homes against each alert's own zone shapes found **115** inside, so **115 of 115 were right,
  0 wrongly marked, 0 missed**. A plain county rule would have marked 344 homes, and 229 of those (67%) are outside every zone the
  alerts name. The Weather Service's own point lookup matched my stored zone for 344 of 344 homes in those counties. This shows I match
  the Weather Service's zone shapes. It does not show that a zone is the exact ground where power fails. None of the 4 alerts carried a
  drawn shape, so that path was not tested.

**What this can't tell you.** A citation is a record that an inspector wrote something up, not a prediction. The Hurricane Michael
study found that emergency-planning citations did not predict how residents did afterward. A blank correction date does not mean
"not fixed". The storm replays put today's citations on old alert areas. The data comes from one CMS release (Dec 2, 2026), and
CMS updates about every two months. Counts are not rates, and states may differ in how inspectors write citations. Homes that closed
before the release are not in the CMS files, so they are not here. Homes were inspected a different number of times in the 3 years, and
I don't adjust for that (I haven't counted how many had one inspection and how many had two or more). E tags (the emergency rule) and K tags
(the fire and building code) are different kinds of rules and are not added together. A winter alert is a forecast, not an outage, and the
outage layer only exists for the Uri and Elliott replays. Its source (EAGLE-I) misses some utilities, and a county with no row
could mean nobody was out or no data. The "higher in winter counties" result inside states is an average over states that disagree,
and "winter county" is a stand-in for cold and snowy places, which also differ in building age, generator rules and which inspection office
does the work. It is not a cause.

**Get the data and check my work.** The site's /research page has the dataset as a free download, no sign-up: every nursing home
(14,681 rows) and every power or emergency-supply citation (11,311 rows), as CSV or JSON, with a data dictionary that explains each column
and how to cite it. The cleaned files behind the site (the storm replays and the findings too) are in the public repo:
github.com/Vedu-2011/lights-on/tree/main/public-data. Its `meta.json` lists the three raw CMS
files with their download links, SHA-256 hashes and row counts. The raw CMS files are on data.cms.gov (Provider Data Catalog IDs
4pq5-n9py, ifjz-ge4w, r5ix-sfxw). The API at /developers gives the same numbers as JSON. The Care Compare results are CSV files
on the "How this works" page. Each finding on that page shows the exact database query.

**Open questions a study could test:**
1. Do homes cited for E0041 or E0015 do worse in a storm? The Michael study said no for one hurricane. Uri and Elliott could be tested
   the same way. It needs resident-level outcomes (deaths, hospital transfers), which are not public in the files I used.
2. Do the big differences between states (Nevada 46 of 65 homes cited, nine states with 50 or more homes and none) come from how
   inspectors write citations or from how ready homes are? It needs independent readiness data, such as generator test records. The
   same question applies inside a state: winter counties were cited more often in 9 states and less often in 6, and that mix could be
   inspection offices, not weather.
3. Does "corrected on (date)" mean the fix held? It needs later inspection visits for the same homes.
4. Do homes in counties with large real outages differ from the rest? The EAGLE-I layer on the Uri and Elliott replays is a first
   look (23 of 26 counties had 10% or more of customers out in Uri). Testing it properly needs more storms and a way to handle the
   gaps in EAGLE-I.
5. What do the 240 homes cited on two or more different days have in common? It needs facts the three files don't have, such as who owns the home.

**Data suggestion:** EAGLE-I Power Outage Data (Oak Ridge National Laboratory, for the Department of Energy's Office of
Cybersecurity, Energy Security, and Emergency Response). It has the number of customers without power in each county every 15
minutes. It was suggested by Dr. Joan Casey, University of Washington. That is credit for the data suggestion only, not an
endorsement of this project. I added it to the Uri and Elliott replays as a second map layer. The files I used are the public 2021
and 2022 EAGLE-I release (Brelsford et al. 2024, Scientific Data, doi:10.1038/s41597-024-03095-5; data doi:10.6084/m9.figshare.24237376,
CC BY 4.0), not the 2025 file. Not done yet: the January 2024 cold wave (those files are not in that release).

**What a researcher said.** Brian Downer, PhD, Associate Professor, Department of Population Health & Health Disparities, The
University of Texas Medical Branch, agreed to be quoted here: "I agree that the citations would help emergency service personnel
identify which nursing homes need support first." He is quoted by his own permission. That is not an endorsement of every number on
the site.

## What I did and what AI did

The Hackstead rules allow AI tools if you say which ones and what you made yourself.

**What I did:**
- I chose the problem. A planning chat (Claude) and I tested a few ideas, and I picked this one. Then I wrote the one question the
  site answers.
- I chose the data: the CMS nursing home files and the Weather Service alerts.
- I decided the rules. The planning chat suggested some, and I said yes or no to each. "Cited" means only two codes: E0041 (emergency and standby power) and E0015 (food, water and supplies). The other
  three codes, like generator tests, are counted separately as "any power or emergency-supply citation". I also picked the 3-year window,
  the order homes show up in, and the words the site may use ("cited for", "no correction date listed", and never "unsafe").
- I checked the results. I had scripts compare the site with the raw government files and with Medicare's Care Compare site, read
  what they found, and decided what had to be fixed.
- I made the demo video.

**What AI did:**
- **Claude Code (Anthropic)** wrote almost all of it: the pages, the map, the call list, the research page and dataset download, the
  outage layer, the data checks and the tests, plus the first drafts of this write-up and the video script. Every other job report in
  my log (more than 60, in _coord/handoffs) is Claude Code's. A planning chat (**Claude**) turned my decisions into step-by-step jobs for it.
- **Codex (OpenAI)** did 4 jobs, on Dec 6 and Dec 17: the first version of the data pipeline (the scripts that download and
  join the CMS files), the storm-alert code, and the storm replay code. Some code was also reviewed with Codex before pushes. I turned Codex off on Dec 17,
  so everything after that, including all the changes to the pipeline, the replays and the checks, was Claude Code.
- AI "test judges" (Claude playing judges) used the site and listed what was confusing. I chose which fixes to make.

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

The site uses 5 citation codes. E codes are emergency-planning rules; K codes are fire-safety and building rules. They are E0041 (emergency and standby power), E0015 (food, water and supplies for residents and staff), K0918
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

- It works on real data for the whole country: 14,681 nursing homes and 11,311 power or emergency-supply citations of any kind (all five codes, including generator tests) from the last 3 years.
  1,637 homes were cited for emergency power or supplies (E0041 or E0015); 6,919 have any power or emergency-supply citation.
- It's checked. A script looked up 130 homes on Medicare's Care Compare site (100 picked at random, 20 from counties under a winter
  alert on Dec 17, and 10 with no power citations here). 203 of 203 power and generator citations matched, with the same words, the
  same survey date and the same correction date. They belong to the 101 picked homes that have any power citation here. For the 10
  homes with no power citations here, Care Compare shows none either. The results are a CSV file anyone can download from the "How this works" page.
- The replay works: during Winter Storm Uri, every one of Texas's 254 counties had a Winter Storm Warning at some point. Today, 48
  nursing homes in those counties were cited for emergency power or supplies, and 435 have any power or emergency-supply citation, including
  generator tests, in the last 3 years.
- Real power outages sit next to the alerts: on the Uri replay you can switch the map to EAGLE-I's county outage counts, and the
  page says what that data misses.
- Anyone can reuse the data. /research has the whole dataset as a free CSV or JSON download with a data dictionary, and the site's
  other checks (99 of 100 counties, 115 of 115 inside-the-warning homes) are listed with their misses and limits.
- The call list has a print button and a print layout. When the power is out, paper still works.
- It works on a phone. Every main page passes an automated accessibility test (axe, a tool that finds problems for people who use
  screen readers or a keyboard) with no serious or critical problems.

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
- Add the January 2024 cold wave to the outage layer (its EAGLE-I files are on the ORNL site, not in the release I used).
- Test the open questions above, with a researcher who has resident-level outcome data.
- Add other places that can't easily evacuate, like assisted living and dialysis centers, if their data is public.

---

**Not for the "About" box — Devpost's own boxes:**

Links ("Try it out" box):
- Live site: https://lights-on-theta.vercel.app
- Code (public repo): https://github.com/Vedu-2011/lights-on
- Demo video (Devpost's video box, 3 to 5 minutes, public or unlisted YouTube): paste the link after upload. Not made yet.

Form map (Hackstead asks for: what it does, tools used, what you learned, working project, 3 to 5 minute demo video, public repo,
live link):
- What it does → "What it does" · Tools used → "How I built it" and "What AI did" · What you learned → "What I learned"
- Inspiration, challenges, accomplishments and what's next are Devpost's standard headings and are all filled in.
- Experts: Brian Downer's quote is under "What a researcher said". Dr. Joan Casey is credited for the data suggestion only.

"Built with" box:
next.js · react · typescript · tailwindcss · d3-geo · us-atlas · zod · vitest · playwright · axe-core · vercel ·
national-weather-service-api · cms-data · iowa-environmental-mesonet · eagle-i · us-census · claude-code · codex

---
