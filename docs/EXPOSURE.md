# How a storm is tied to a county and a home (hs4)

One place for the rules. The code: `lib/alerts/exposure.ts` (per county), `lib/alerts/storm-numbers.ts` (counts), `lib/geo/replay-county.ts` (which county a home sits in).

## Which county a home is in
- The replay maps use 2020 county lines. A home goes in the county CMS gives it, except:
  - Connecticut (counties became planning regions in 2022): the home goes into its old county by its map position (nearest old county if the point is just off the outline; the Census town table if there are no coordinates).
  - Alaska: homes in the two new areas that came from the old Valdez-Cordova area go to that old area (02261).
- A home that cannot be placed honestly is left out of the county counts ("unassigned") rather than guessed.
- The API, the `/storm` page and the written numbers all use this same crosswalk (fix #2, Dec 18).

## Which alerts count
- Source: the saved NWS alerts for the storm (`public-data/storms/<id>.json`), one snapshot every 6 hours (Uri: 32 snapshots, Feb 13 00:00 to Feb 20 18:00 UTC; Elliott: 24, Dec 21 00:00 to Dec 26 18:00 UTC).
- Level of an alert is its last word: ...Warning = **warning**, ...Watch = **watch**, ...Advisory = **advisory**. Ranking: warning > watch > advisory. Other alert names are ignored.
- A county is "under a warning" at a snapshot if any of its alerts is a warning.

## Fields per county (and so per home)
| Field | Meaning |
|---|---|
| `level` | Highest level the county was under in any snapshot |
| `highestEvent` | The alert name at that level that lasted the most snapshots, e.g. "Winter Storm Warning" |
| `warningHours` | Snapshots under a warning x 6 |
| `alertHours` | Snapshots under any alert x 6 |
| `firstAlert`, `lastAlert` | First and last snapshot (UTC) with any alert. The alert may have ended up to 6 hours after `lastAlert` |

Hours are counts of snapshots, so they can be off by up to 6 hours. A county is not "under an alert" in between snapshots we do not have.

## Citations are today's
The citations come from the CMS file released Dec 2, 2026 (surveys Dec 2, 2023 to Dec 2, 2026). They are laid over a 2021 or 2022 storm. They are not what inspectors knew then, and a home may have been cited after the storm. Say "cited for", never that a home failed or was unsafe.

## Counting rules (one function: `stormNumbers`)
- Counties = counties under any alert at some snapshot. Homes = homes in them. Cited = E0041 or E0015. Any = any power or heat citation.
- Texas in Uri: **254** counties had a warning at some point (every one a Winter Storm Warning). **252** is the number with a Winter Storm Warning at the single worst snapshot. Both are right; the page says which.
- `tests/api/storm-numbers.test.ts` fails if the API, the page and `docs/FACTS.md` disagree.

## Outages (EAGLE-I)
See `docs/EAGLEI.md`. A county's share = its worst 15-minute customers-out count / the customers EAGLE-I models for it. Over 100% happens and is shown as such.

## The exposure file (one row per home per storm)
`GET /research/dataset/exposure?format=csv|json` (code: `lib/research/exposure-rows.ts`, columns in `lib/research/columns.ts`, dictionary in `docs/DATA-DICTIONARY.md`). It repeats the rules above for every home: `alert_level`, `hours_under_warning`, first/last alert from `buildExposure()`; county placement from `replayCounty()`; outages from the EAGLE-I summary. A home whose county never had an alert is `none` with 0 hours (the snapshots show no alert). A home that cannot be placed has empty cells, not zeros. Outage cells are empty when EAGLE-I has no row (missing is not zero).
