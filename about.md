> **Earlier projects by the same builder:** Second Look won Best AI Hack at IceHacks · Wattch won an Honorable Mention at the STEM2Connect AI Hackathon 2026.

> **Try it in 60 seconds:** open https://lights-on-theta.vercel.app → click any county under a warning → press **"Print a call list"** to print or download tonight's ranked list of nursing homes to call, with each home's phone number and the citation that put it on the list.

![Tonight: homes under winter warnings, ranked call list](https://raw.githubusercontent.com/Vedu-2011/lights-on/devpost-media/g/write-up-1.png)

## Inspiration

Cynthia Pierce, a woman in her 70s, lived in an Austin assisted living facility when Winter Storm Uri cut the power in February 2021. Her only child later told the *Texas Tribune*, "we never thought she was in danger." She died of hypothermia. (Sources: [Texas Tribune, Feb 10 2022](https://www.texastribune.org/2022/02/10/texas-winter-storm-deaths/), [KUT, Sep 4 2025](https://www.kut.org/crime-justice/2025-09-04/an-austin-nursing-home-is-facing-criminal-charges-for-a-death-during-the-2021-freeze-blackout-grid).)

Assisted living is a different license from a nursing home, but the same storm hit nursing homes too. In February 2021, Winter Storm Uri knocked out power and water across Texas. A 2025 study in *JAMA Network Open* (Downer, Holland, Li and Xu,
University of Texas Medical Branch) looked at 1,174 Texas nursing homes and found that **231 of them (19.7%) reported losing power or water**.
Residents of those homes died at a slightly higher rate in the 3 to 5 weeks after the storm than residents of homes that kept both. A federal audit
counted 118 Texas nursing homes that lost power, and residents from many of them had to be moved out.

What bothered me most is that the rules already exist. Nursing homes are required to plan for backup power, and inspectors write a citation when a home falls short, but those citations sit in a federal spreadsheet that nobody opens the night a storm hits. I built Lights On so a county emergency manager can see, in one minute, which homes under tonight's warning to call first.

A nursing home can't just leave when the power goes out. Many people living there can't walk on their own, and some need machines that run on
electricity. So the backup generator really matters. The same federal audit, from April 2026, estimated that about 7 in 10 US nursing homes don't
have reliable emergency power. Inspectors already write these problems down, and the records are public. But they sit in huge government
spreadsheets, and I couldn't find anything that connects them to tonight's weather.

So I asked one question: **when a storm warning goes up tonight, which nursing homes inside it were cited for problems with emergency power or
supplies, and does the government say they were fixed?** I couldn't find a place that answers it. So I built one.

## Evaluate it in 5 minutes (a judge's map)

Live site: **https://lights-on-theta.vercel.app** · Code: **https://github.com/Vedu-2011/lights-on** · Demo video: [VEDHANTH: paste the YouTube link]

1. **0:00 — Tonight.** Open the [home page](https://lights-on-theta.vercel.app/). It shows how many counties are under a winter alert right now, how many nursing homes are inside them, and how many were cited. Every number has its date next to it.
2. **1:00 — A county.** Click any county on the map, or open [King County, WA](https://lights-on-theta.vercel.app/county/53033). Homes are listed in the order to check first, each with the one citation that put it there.
3. **2:00 — A home.** Click a home. You get each citation in plain words, the inspection date, and either "CMS lists it as corrected on (date)" or "No correction date listed", plus questions to ask the home before the storm.
4. **2:45 — The call list.** Open the [responder page](https://lights-on-theta.vercel.app/for-responders?county=53033). Print it, or download the CSV.
5. **3:30 — Replay a real storm.** Open [Winter Storm Uri, 2021](https://lights-on-theta.vercel.app/storm/uri-2021). Step through the storm. Switch on the real power-outage layer.
6. **4:15 — Check my work.** Open [/research](https://lights-on-theta.vercel.app/research) (the checks, the limits, the download) and [/method](https://lights-on-theta.vercel.app/method) (every number's database query).

**Shipped, not just demoed:**
- A live site, built on live National Weather Service alerts and the real CMS nursing home files for the whole US (14,681 homes, 11,311 power or emergency-supply citations).
- A free [open data API](https://lights-on-theta.vercel.app/developers) (JSON, no key).
- A free [dataset download](https://lights-on-theta.vercel.app/research/dataset?format=csv): every home and every citation, as CSV or JSON, with a data dictionary.
- A [starter notebook](https://github.com/Vedu-2011/lights-on/blob/main/notebooks/lights-on-starter.ipynb) so a researcher can load the data in minutes.
- An [embed card](https://lights-on-theta.vercel.app/embed/county/53033) a county can paste into its own website with one line.
- A [daily archive](https://github.com/Vedu-2011/lights-on/tree/main/archive) of tonight's alerts and the homes inside them, kept since Dec 18, so a researcher can later test how homes did in a storm.
- 632 automated tests, and an accessibility test (axe) on every main page with no serious or critical problems.

## What it does for you

![The county call list](https://raw.githubusercontent.com/Vedu-2011/lights-on/devpost-media/g/write-up-2.png)

**If you run emergency services for a county, you get a call list for tonight.** Pick a county under an alert. You get a printable list (or a CSV
for Excel or Google Sheets) of every nursing home there with a power or emergency-supply citation. It is ranked: first the homes cited for
emergency power or supplies (E0041 or E0015) with a citation that has no correction date listed, then other power, generator or supply
citations with no correction date listed, then the rest. Each row has the home's beds and residents, what it was cited for, the home's own public
phone number from the CMS file, and a blank "called / notes" column. It prints, because when the power is out, paper still works.

**If you have family in a nursing home, you can look up one home** and get questions to ask before the storm, like "Is your generator tested and
fueled?" and "Does it run the heat, or only the lights?"

## What it does

Lights On puts two public data sets side by side: live winter storm alerts from the National Weather Service, and every US nursing home's
inspection citations from CMS (the federal agency that inspects nursing homes for Medicare and Medicaid).

- **Tonight:** counties under a winter alert, homes inside them, and how many were cited for emergency power or supplies in the last 3 years (codes E0041 and E0015), plus the bigger number: homes with any power or emergency-supply citation, including generator tests.
- **A county:** every home in it, in call order, plus tonight's forecast from the Weather Service.
- **A home:** its citations in plain words, with correction dates exactly as CMS lists them.
- **Storm replay:** Winter Storm Uri (Feb 2021) and Winter Storm Elliott (Dec 2022), six hours at a time, so the demo works even on a night with no storms. A second layer shows real power outages for those storms (EAGLE-I county counts).
- **Research page, dataset, API:** written like a small study, with the question, the method, every accuracy check, what the site can't tell you, and how to cite it.

**Did they fix it?** Usually CMS lists a correction date. These three numbers are easy to mix up (CMS release of Dec 2, 2026, last 3 years):
- **6 homes** have an E0041 or E0015 citation that itself has no correction date listed.
- **13 homes** are cited homes (E0041 or E0015) that have any power, generator or emergency-supply citation with no correction date listed. They sit first in the county order. The 6 are among them.
- **62 homes** have any power, generator or emergency-supply citation with no correction date listed. The 13 are among them.

The site says "no correction date listed". It never says a blank date means "not fixed".

**What it is NOT:** it doesn't say a home is good or bad, and it doesn't predict anything. A 2026 study of Hurricane Michael found that
emergency-planning citations didn't predict how residents did after the storm. So a citation here is a reason to call and ask, not a grade.

## What the data shows

![Replay: Winter Storm Uri with the power-outage layer](https://raw.githubusercontent.com/Vedu-2011/lights-on/devpost-media/g/write-up-3.png)

Using only the CMS files (the exact database query for each is on the "How this works" page):

- **It comes back.** 240 nursing homes were cited for emergency power or supplies on two or more different inspection days in the last 3 years. That's 14.7% of the 1,637 cited homes.
- **The state matters a lot.** In Nevada, 46 of 65 homes (70.8%) were cited. Across the country it's 1,637 of 14,681 (11.2%), and in 9 states with 50 or more homes, not one home was cited. That gap may come from how each state's inspectors write up the rules, not only from how ready homes are. The data can't tell which, so I don't rank states.
- **Real outages in Uri were large where cited homes are.** 23 of the 26 Texas counties that were under a winter warning and have a cited home had 10% or more of their electric customers without power at the worst moment (EAGLE-I). In 5 of the 23 the percent is not reliable (see /research), and it does not say the cited homes themselves lost power.

## How I checked my own work

![The checks on /research](https://raw.githubusercontent.com/Vedu-2011/lights-on/devpost-media/g/write-up-4.png)

A script, not me by eye, did most of the checking. Each number has its denominator, and the result files are in the repo.
- **Against the raw CMS files:** 40 of 40 random homes matched on every tag, survey date and correction date.
- **Against Medicare's Care Compare:** a script looked up 130 homes. **203 of 203** power and generator citations matched, with the same words, survey date and correction date. Care Compare is also CMS data, so this tests whether my code copies CMS correctly, not whether CMS's records are right.
- **"Inside the warning area":** on 4 real Weather Service alerts my code marked 115 homes as inside. A separate script check of all 14,681 homes against each alert's own zone shapes also found 115. 115 of 115, 0 wrongly marked, 0 missed. A plain county rule would have marked 344, and 229 of those are outside every zone the alerts name.
- **The county each home gets:** 99 of 100 random homes matched the Census address lookup. The one miss is a CMS record whose county field disagrees with its own address.
- County and alert matching were also checked by AI reviewers, and I decided which findings to fix.

**What this can't tell you.** A citation is a record that an inspector wrote something up, not a prediction. A blank correction date does not mean
"not fixed". The storm replays put today's citations on old alert areas, and the page says so. The data is one CMS release (Dec 2, 2026). Counts are
not rates, and states may differ in how inspectors write citations. A winter alert is a forecast, not an outage.

## What experts told me, and what I changed

I wrote to researchers and advocates who study nursing homes and storms. Some wrote back. Two agreed to be quoted, by name, in this context only.
**Being quoted here is not an endorsement of the project or of any number on it.**

- **Brian Downer, PhD**, Associate Professor, Department of Population Health & Health Disparities, The University of Texas Medical Branch (he led the Uri study above): "I agree that the citations would help emergency service personnel identify which nursing homes need support first." The call list is built for exactly that job: a ranked list a county worker can start calling from.
- **Charlene Harrington, PhD, RN**, Professor Emerita, University of California San Francisco: "Unfortunately, the states do not issue strong penalties and take action against homes for non-compliance. I think informing the public about these citations is an important thing to do."
- **Data suggestion only:** Dr. Joan Casey (University of Washington) suggested the EAGLE-I power outage data. That is credit for the suggestion, not a quote and not an endorsement. I added it as the outage layer on the Uri and Elliott replays.
- A researcher asked whether I keep this information day by day. Now I do: the daily archive started Dec 18.
- After I told one expert I had "checked by hand," I corrected it: the checks were done by scripts and AI reviewers, not by me reading rows by eye. This page says it that way.

## What I did and what AI did

The Hackstead rules allow AI tools if you say which ones and what you made yourself.

**What I did:**
- I chose the problem. A planning chat (Claude) and I tested a few ideas, and I picked this one. Then I wrote the one question the site answers.
- I chose the data: the CMS nursing home files and the Weather Service alerts.
- I decided the rules. "Cited" means only two codes: E0041 (emergency and standby power) and E0015 (food, water and supplies). Generator tests and similar codes are counted separately as "any power or emergency-supply citation". I picked the 3-year window, the order homes show up in, and the words the site may use ("cited for", "no correction date listed", and never "unsafe").
- I read what the checks found and decided what had to be fixed, and I wrote to the experts.
- The video narration is an AI voice (the Mac's built-in voice) reading my script.

**What AI did:**
- **Claude Code (Anthropic)** wrote almost all of the code: the pages, the map, the call list, the research page and dataset download, the outage layer, the data checks and the tests, plus first drafts of this write-up and the video script. A planning chat (**Claude**) turned my decisions into step-by-step jobs for it.
- **Codex (OpenAI)** did 4 jobs, on Dec 6 and Dec 17: the first version of the data pipeline, the storm-alert code and the storm replay code. I turned Codex off on Dec 17, so everything after that was Claude Code.
- AI "test judges" (Claude playing judges) used the site and listed what was confusing. I chose which fixes to make.

I didn't type the code myself. I picked the question, the data and the rules, and I decided when a result was right.

## How I built it

**Data (all public):** CMS nursing home files (Provider Information, Fire Safety Deficiencies, Health Deficiencies, released Dec 2, 2026) · National Weather Service alerts API (live) · Iowa Environmental Mesonet storm warning archive (for the replays) · EAGLE-I outage counts (Oak Ridge National Laboratory) · US Census county codes, an NBER lookup table, and us-atlas map shapes.

**Code:** Next.js, React, TypeScript, Tailwind CSS, Zod, Vitest, Playwright and axe. Hosted on Vercel. There is no database: a script on my laptop builds small data files, and the site reads them. Live alerts are fetched from the Weather Service and saved for 5 minutes. If the Weather Service doesn't answer, the site shows the last saved copy with its time.

The site uses 5 citation codes. E codes are emergency-planning rules; K codes are fire-safety and building rules: E0041 (emergency and standby power), E0015 (food, water and supplies), K0918 (generator starts within 10 seconds), K0911 (electrical systems) and K0916 (generator alarm).

## Challenges I ran into

- **Counties don't match.** CMS labels each home's county with an old Social Security code. The Weather Service uses a different one (FIPS). I translated every home with a lookup table. Connecticut was the hardest because its counties were replaced by "planning regions". Every one of the 14,681 homes now has a county.
- **"No correction date" doesn't mean "not fixed."** So the site says exactly what CMS says, not more.
- **The government site blocks some computers**, so the data is built on my laptop and saved with the site.
- **Old storms, new citations.** The replay puts today's citations on Uri's 2021 map. That is NOT what inspectors knew in 2021, and the page says so in a box at the top.
- **Not scaring people.** It would be easy to write "dangerous nursing homes near you." That would be unfair and wrong, so I wrote word rules and made the site follow them everywhere.

## Accomplishments that I'm proud of

- It works on real data for the whole country, and 1,637 homes were cited for emergency power or supplies (E0041 or E0015).
- It's checked: 203 of 203 citations matched Care Compare, and the results are a CSV anyone can download.
- The replay works: during Uri, all 254 Texas counties had a Winter Storm Warning at some point. Today, 48 nursing homes in those counties were cited for emergency power or supplies, and 435 have any power or emergency-supply citation.
- Anyone can reuse the data: a free download, an API, a notebook, an embed card and a daily archive.
- It works on a phone, and every main page passes an automated accessibility test with no serious or critical problems.

## What I learned

- Joining two government data sets is mostly about the boring part: codes, dates and what a blank cell means.
- A number needs its date next to it, or it's not honest.
- Being careful with words matters as much as being right with numbers. "Cited for" and "unsafe" are very different claims.
- A good research paper can tell you what your app should NOT claim. The Hurricane Michael study is why the site doesn't rank homes by "risk".
- How to direct AI coding tools: write exact rules, have them check their own work, and check the important parts myself.

## About the builder

I'm a student at Irvington High School in Fremont, California. My earlier hackathon projects:
**Second Look**, a pill checker, won **Best AI Hack at IceHacks**, and **Wattch**, which reads the fine print of Texas power plans, won an
**Honorable Mention at the STEM2Connect AI Hackathon 2026**.

## What's next for Lights On

- Show it to a county emergency manager and a long-term care ombudsman (a state advocate for nursing home residents) and ask what they'd change.
- Add the next CMS update (Jan 27, 2027) automatically, with a check that the numbers still add up.
- Text or email alerts for one county: "a storm warning just covered 3 homes you follow."
- Test the open questions on /research (do cited homes do worse in a storm?) with a researcher who has resident-level outcome data.
- Add other places that can't easily evacuate, like assisted living and dialysis centers, if their data is public.