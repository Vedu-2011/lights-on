# Daily archive (since Dec 18, 2026)

A researcher asked us on Dec 18, 2026 whether we keep this information day by day. Now we do. The archive is a dated, append-only record of tonight's winter alerts and the nursing homes inside them,
so a researcher can later test whether homes cited for emergency power did worse during a storm.

- Folder: `archive/` in the public repo (https://github.com/Vedu-2011/lights-on; the 6-hour job pushes to branch `data/archive`, see below) (public data only: NWS alerts, CMS citation flags).
- One file per run: `archive/YYYY-MM-DD/HHMM-tonight.json` (date and time in **UTC**). Over 1 MB it is saved as `.json.gz` instead.
- Append-only: a run never edits or deletes an old file. It refuses to write if the file name already exists.
- Runs every 6 hours on the Mac (see "Run it every 6 hours"), or by hand: `npm run archive:snapshot`.

## What is in one file

| Field | Meaning |
|---|---|
| `schema` | `lights-on-archive/1`. A new number means a field was renamed or removed; adding a field keeps the number. |
| `capturedAt` | When we fetched NWS (ISO, UTC). |
| `nws.updated` | The `updated` time NWS put on its alert list. `winterAlertsKept` = alerts we recorded, `skipped` = malformed alerts NWS sent. |
| `cms.release`, `cms.files[]` | The CMS release the homes and citations come from, with the SHA-256 of each CMS file (same values as `public-data/meta.json`). |
| `code.commit`, `code.dirty` | The git commit of the code that made the file. `dirty: true` = code in `lib/`, `pipeline/`, `scripts/` or `public-data/` had uncommitted edits. |
| `counts` | `counties`, `homesInAlertedCounties`, `homesInside`, `citedInside` (E0041 or E0015), `anyCitationInside` (any of the six power or heat tags). |
| `alerts[]` | Every active winter alert: `id` (NWS alert id), `event`, `messageType`, `sent`, `effective`, `expires`, `ends` (ISO UTC or null), `counties` (FIPS), `zones` (NWS forecast zones it names). |
| `homes[]` | Every home the site calls "inside" (see below), one row each. |

### `homes[]` row

| Field | Meaning |
|---|---|
| `ccn` | CMS Certification Number. Join to the CMS files or to `public-data/homes.json` for name and address. No names are stored in the archive. |
| `state`, `countyFips` | State code and 5-digit county FIPS (Connecticut uses the CMS planning-region code, same as the site). |
| `zone` | NWS forecast zone the home's CMS latitude/longitude falls in, or `null` if it could not be placed. |
| `by` | How "inside" was decided: `alert-shape` (the alert's drawn shape), `forecast-zone`, `whole-county` (county-coded alert) or `county-rule` (could not tell, so the county counts). |
| `alertIds` | The ids of the alerts whose own area holds the home. Match to `alerts[].id`. |
| `cited` | `true` = CMS cited the home for E0041 (emergency power) or E0015 (emergency supplies plan) in the last 3 years. Same rule as the amber number on the site. |
| `tags`, `citationCount` | Every power or heat tag CMS cited the home for, and how many. `citationCount > 0` = any power or heat citation. |

"Inside" is the exact rule the site uses (`lib/geo/inside.ts`): the home's point is in the alert's shape or named zone, or the alert covers its whole county.
Homes in an alerted county but outside the warned zones are not listed (their count is `homesInAlertedCounties - homesInside`).
A file is a snapshot of what NWS listed at `capturedAt`; alerts that ended before that are not in it. Missing runs are gaps, not zeros.

## Limits to keep in mind
- Cited means cited in CMS data up to the release in `cms.release`, not at the time of the storm. For "cited before the storm", compare the citation dates in the CMS files to the alert `sent` time.
- NWS drops alerts after they expire, so the six-hour spacing can miss a short alert. Use `sent` and `ends` to see what a gap could hide.
- This file records exposure (who was under an alert), not outcomes. Outcomes (outages, evacuations, deaths) need another source joined on `ccn` and time.

## Run it every 6 hours (planner installs this, not the builder)
Use a **separate clone** so the job never touches a working branch. It merges the latest `main` (so the code and CMS data are current), saves one file, commits only `archive/`, and pushes to the branch `data/archive` (never `main`; the planner merges that branch into `main` when wanted):
1. `git clone https://github.com/Vedu-2011/lights-on.git ~/Hackathons/_data/lightson-archive && cd ~/Hackathons/_data/lightson-archive && git checkout -b data/archive origin/main && npm ci`
2. Copy `scripts/archive/com.lightson.archive.plist` to `~/Library/LaunchAgents/`, then replace `REPO_PATH` (the clone above) and `NODE_BIN_DIR` (the folder from `dirname $(which node)`).
3. `plutil -lint ~/Library/LaunchAgents/com.lightson.archive.plist && launchctl load ~/Library/LaunchAgents/com.lightson.archive.plist`
4. Check: `tail /tmp/lightson-archive.log /tmp/lightson-archive.err`, and a new file appears in `archive/` every 6 hours.
5. Stop it: `launchctl unload ~/Library/LaunchAgents/com.lightson.archive.plist`.
The Mac must be awake. The job commits only the `archive/` folder. If NWS is down it saves nothing and exits with an error (no empty files).

## For /research (hs2 places this text)
> **Daily archive (since Dec 18, 2026).** Every six hours we save tonight's winter alerts and every nursing home inside them, with each home's citation flags, as a dated file in the public repo: `archive/YYYY-MM-DD/HHMM-tonight.json`. Files are never edited after they are written. Field list: `docs/ARCHIVE.md`. This lets a researcher later test whether homes cited for emergency power did worse during a storm.
