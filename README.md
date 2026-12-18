# Lights On

When a winter storm warning goes up, Lights On shows which nursing homes inside it were cited by federal inspectors for problems
with emergency power or supplies, and whether CMS lists the problem as corrected. Built solo for **Hackstead: Winterfest** (Dec 2026).

**Live site: https://lights-on-theta.vercel.app**

> **In an emergency, call 911.** Not affiliated with CMS or the National Weather Service. A citation is a reason to call and ask,
> not a prediction of what will happen in a storm.

## What you can do on it

| Page | What it shows |
|---|---|
| `/` | Tonight: every county under a winter alert right now (live from the National Weather Service), with how many homes are cited. |
| `/county/{fips}` | Every nursing home in one county, in the order to check first, with the one citation that put it there and tonight's forecast low. |
| `/home/{ccn}` | One home: each power or emergency-supply citation, the date, and "CMS lists it as corrected on …" or "no correction date listed", plus questions to ask before the storm. |
| `/for-responders` | A call list per county (beds, residents, phone, a blank notes column). Prints well, or download it as a spreadsheet. |
| `/storm/uri-2021`, `/storm/elliott-2022` | Replays of past storms, 6 hours at a time, joined to today's citations, so the demo works on a calm night too. |
| `/search` | Find a home or county by name. |
| `/method` | How it works, the words it uses on purpose, and the hand-check results. |
| `/developers` | The free API. |

## Screenshots

| Tonight (phone) | County (desktop) | Call list (phone) |
|---|---|---|
| <img src="docs/shots/tonight-375.png" alt="Tonight page on a phone" width="220"> | <img src="docs/shots/county-1440.png" alt="County page on a laptop" width="420"> | <img src="docs/shots/for-responders-375.png" alt="Call list on a phone" width="220"> |

| Winter Storm Uri replay | How this works |
|---|---|
| <img src="docs/shots/storm-uri-1440.png" alt="Uri replay page" width="420"> | <img src="docs/shots/method-1440.png" alt="How this works page" width="420"> |

More in [docs/shots](docs/shots).

## Data (all public)

- **CMS** (the federal agency that inspects nursing homes), Provider Data Catalog, released Dec 2, 2026: Provider Information,
  Fire Safety Deficiencies (emergency power K-tags and emergency-preparedness E-tags) and Health Deficiencies (heat, F0584; it counts only when the text mentions heat, and this
  release has none).
  14,681 homes; the last 3 years of citations.
- **National Weather Service API** (api.weather.gov): live winter alerts by county, and tonight's forecast low and wind chill.
- **Iowa Environmental Mesonet** (Iowa State University): archived storm warnings for the Uri and Elliott replays.
- **NBER** SSA-to-FIPS county crosswalk, **US Census** county codes (and Connecticut's planning regions), **us-atlas** county shapes.

The 5 citation codes it uses: E0041 (emergency and standby power), E0015 (emergency supplies plan: "address subsistence needs for staff and patients"), K0918 (generator starts within
10 seconds), K0911 (electrical systems), K0916 (generator alarm). Full list of sources: [docs/SOURCES.md](docs/SOURCES.md).

## How it's checked

- **203 of 203.** A script looked up 130 homes on Medicare's Care Compare site (100 at random, 20 under a winter alert on Dec 17,
  10 with no power citations here). All 203 power and generator citations in the 101 homes that have any matched: same words,
  same survey date, same correction date. The 10 homes with none here show none there either. Download the results as a CSV on
  [/method](https://lights-on-theta.vercel.app/method#checked) (files in `public-data/proof/`).
- **Words are rules.** The site says "cited for", "CMS lists it as corrected on" and "no correction date listed". It never says
  "unsafe" or "dangerous". Tests check this.
- **Tests:** Vitest unit tests (`npm test`) and Playwright browser tests (`npm run e2e`). The full browser run
  (`npm run e2e:full`) also runs axe accessibility checks on the main pages at phone (375px) and desktop (1440px) widths:
  0 serious or critical problems.
- `npm run data:verify` checks the saved data files against their schemas.

## Research

**The question.** When a winter storm warning covers a county, which nursing homes inside the warning area were cited by federal
inspectors for emergency power or supplies problems, and does CMS list the citation as corrected?

**Validation** (numbers and denominators from [docs/PROOF.md](docs/PROOF.md); the comparison results are in `public-data/proof/`):

| Check | Result |
|---|---|
| App vs the raw CMS files, random homes (seed 20261206) | 40 of 40 homes match (44 citations) |
| Script vs Medicare's Care Compare: power and generator citations | 203 of 203 match, in 101 of 130 homes looked up (100 random, 20 in alert counties, 10 with no power citation here) |
| Homes with no power citation here, on Care Compare | 10 of 10 show none |
| Older Care Compare rows not in my file | 55, all surveyed on or before 2023-12-01 (before the 3-year window) |
| Home's forecast zone vs the Weather Service's own answer | 30 of 30 match (25 random, 5 in King County, WA) |
| "Same county, outside the warning area" homes, 10 random | 10 of 10 also outside the alert's zones |
| Homes placed in a forecast zone | 14,327 of 14,681 (the other 354 use the county rule) |
| Home's county vs the Census address lookup, random 100 homes (seed 20261217, Dec 17) | 99 of 100 match (95% range 94.6%–99.8%); Census placed 90 addresses and agreed on 89; the other 10 agree by map pin, 10 of 10. The 1 miss is a CMS county mismatch (no Connecticut home in the sample) |
| Homes marked "inside the warning area" on 4 real alerts (3 live Dec 17, 1 from Dec 15) vs the alerts' own zone shapes, all 14,681 homes | 115 of 115 right, 0 wrongly marked, 0 missed (a plain county rule would mark 344, and 229 of those are outside every zone) |
| Weather Service point lookup vs my stored zone, homes in those alerts' counties | 344 of 344 match |

Care Compare is also CMS data, so these checks show my code copies CMS correctly. They can't show that CMS's records are right.
The 130 homes are 0.9% of the 14,681.

**Limits.** A citation is not a prediction (a 2026 study of Hurricane Michael found emergency-planning citations did not predict
outcomes). A blank correction date is "no correction date listed", not "not fixed". Replays put today's citations on old alert
areas. One CMS release (Dec 2, 2026) is used. Counts are not rates. Homes that closed before the release are not in the CMS files.
Inspection counts per home differ and are not adjusted for. E tags and K tags are different rules and are not added. None of the 4 checked
alerts carried a drawn shape, so that path was not tested. Fuller list with sources: [docs/METHOD-LIMITS.md](docs/METHOD-LIMITS.md). See [docs/FACTS.md](docs/FACTS.md) for every outside fact.

**Get the data.** Cleaned files: [`public-data/`](public-data) (homes, citations by state, storm replays, findings). `meta.json`
there lists the three raw CMS files with URLs, SHA-256 hashes and row counts (Provider Data Catalog IDs `4pq5-n9py`, `ifjz-ge4w`,
`r5ix-sfxw`; release 2026-12-02; survey window 2023-12-02 to 2026-12-02). Column and rule details: [docs/DATA-NOTES.md](docs/DATA-NOTES.md).
Every finding's exact query: [docs/FINDINGS.md](docs/FINDINGS.md). The same numbers as JSON: the API below.

**Open questions a study could test**
1. Do homes cited for E0041 or E0015 do worse in a storm? Needs resident-level outcomes (not in these files).
2. Do state differences (Nevada 46 of 65 homes cited; 9 states with 50+ homes and none) come from how inspectors write citations
   or from how ready homes are? Needs independent readiness data.
3. Does "corrected on (date)" mean the fix held? Needs later inspection visits.
4. Do homes in counties with large real outages differ from the rest? Needs outage data such as EAGLE-I (below).
5. What do the 240 homes cited on 2+ different days have in common? Needs facts the three files lack, such as ownership.

**Data suggestion:** EAGLE-I Power Outage Data (Oak Ridge National Laboratory, for DOE CESER): customers without power by county every
15 minutes. 2025 file: [DOI 10.13139/ORNLNCCS/3012826](https://www.osti.gov/biblio/3012826). Suggested by Dr. Joan Casey, University
of Washington. This is credit for the data suggestion only, not an endorsement of this project.

## Run it locally

Needs Node 20+. No API keys and no database: the data files are already in `public-data/`.

```bash
npm install
npm run dev          # http://localhost:3020
npm test             # unit tests
npm run build && npm start -- -p 3020
```

Live alerts come straight from api.weather.gov. If it doesn't answer, the site shows the last saved copy with its time.
Rebuilding the data from the CMS downloads: `npm run data:publish` (CMS blocks some computers; see docs/SOURCES.md).

## API

Free, no key, JSON. Details and examples: [docs/API.md](docs/API.md) or `/developers` on the site.

| Endpoint | Returns |
|---|---|
| `GET /api/v1/tonight` | Counties under a winter alert now, with homes, cited homes and residents. |
| `GET /api/v1/county/{fips}` | Every home in the county in call order, with the reason and public phone. |
| `GET /api/v1/home/{ccn}` | One home and each of its power or emergency-supply citations with CMS's correction status. |
| `GET /api/v1/storm/{id}` | `uri-2021` or `elliott-2022`: the counties that storm covered, joined to today's citations. |

## Credits and AI tools

- Libraries: Next.js, React, TypeScript, Tailwind CSS, Zod, d3-geo, topojson-client, us-atlas, Vitest, Playwright, axe-core.
  Fonts: Newsreader and Public Sans (SIL Open Font License). Full list: [docs/CREDITS.md](docs/CREDITS.md).
- **AI tools, honestly:** I picked the problem, the data, the rules (which citations count, the call order, the words the site may
  use) and checked the results. AI coding tools wrote the code while I directed them. **Claude Code** (Anthropic) wrote almost all of it: the site, pages, data
  checks, research page, outage layer, tests and docs (every job report in my log but 4). **Codex** (OpenAI) did those 4
  jobs, on Dec 6 and Dec 17: the first data pipeline, the storm-alert code and the replay code. It also reviewed one Claude Code branch. I turned Codex off
  on Dec 17; everything after that is Claude Code. The demo video's voice may be an AI voice (macOS text-to-speech); if so, the Devpost text says so.

## Not affiliated

Lights On is a student project. It is not affiliated with or endorsed by CMS, Medicare, the National Weather Service or any nursing
home. Data can be out of date; always check with the home and with local officials. **In an emergency, call 911.**
