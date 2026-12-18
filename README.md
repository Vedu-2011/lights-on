# Lights On

When a winter storm warning goes up, Lights On shows which nursing homes inside it were cited by federal inspectors for problems
with emergency power or heat, and whether CMS lists the problem as corrected. Built solo for **Hackstead: Winterfest** (Dec 2026).

**Live site: https://lights-on-theta.vercel.app**

> **In an emergency, call 911.** Not affiliated with CMS or the National Weather Service. A citation is a reason to call and ask,
> not a prediction of what will happen in a storm.

## What you can do on it

| Page | What it shows |
|---|---|
| `/` | Tonight: every county under a winter alert right now (live from the National Weather Service), with how many homes are cited. |
| `/county/{fips}` | Every nursing home in one county, in the order to check first, with the one citation that put it there and tonight's forecast low. |
| `/home/{ccn}` | One home: each power or heat citation, the date, and "CMS lists it as corrected on …" or "no correction date listed", plus questions to ask before the storm. |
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

The 5 citation codes it uses: E0041 (emergency and standby power), E0015 (food, water and heat), K0918 (generator starts within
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
| `GET /api/v1/home/{ccn}` | One home and each of its power or heat citations with CMS's correction status. |
| `GET /api/v1/storm/{id}` | `uri-2021` or `elliott-2022`: the counties that storm covered, joined to today's citations. |

## Credits and AI tools

- Libraries: Next.js, React, TypeScript, Tailwind CSS, Zod, d3-geo, topojson-client, us-atlas, Vitest, Playwright, axe-core.
  Fonts: Newsreader and Public Sans (SIL Open Font License). Full list: [docs/CREDITS.md](docs/CREDITS.md).
- **AI tools, honestly:** I picked the problem, the data, the rules (which citations count, the call order, the words the site may
  use) and checked the results. AI coding tools wrote the code while I directed them: **Claude Code** (Anthropic) wrote the site,
  data contracts, pages, tests and docs, and **Codex** (OpenAI) wrote the data pipeline and the alerts and replay code and
  reviewed code. The demo video's voice may be an AI voice (macOS text-to-speech); if so, the Devpost text says so.

## Not affiliated

Lights On is a student project. It is not affiliated with or endorsed by CMS, Medicare, the National Weather Service or any nursing
home. Data can be out of date; always check with the home and with local officials. **In an emergency, call 911.**
