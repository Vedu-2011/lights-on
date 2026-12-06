# Lights On wave 1 — hs4 (Codex): live winter alerts API, county join, storm replay data — $0
Read prompts/_lightson-rules.md first. Folder: ~/Hackathons/_worktrees/hackstead--codex-b If BOARD does not yet say "hackstead lanes ready", do NOT wait or poll: build your steps as standalone TS
scripts + tests in ~/Hackathons/_data/lightson/work/<lane>/ (not git), then check BOARD once per finished step; when lanes are
ready, move the work into your worktree (mv) and continue there.
1. lib/alerts/: fetch https://api.weather.gov/alerts/active (User-Agent "LightsOn (github.com/Vedu-2011/lights-on)"), keep winter
   events: Winter Storm Warning/Watch, Blizzard Warning, Ice Storm Warning, Winter Weather Advisory, Lake Effect Snow Warning,
   Extreme Cold Warning/Watch, Cold Weather Advisory, Wind Chill Warning/Advisory, Freeze Warning. SAME "0SSCCC" → FIPS "SSCCC"
   (ignore non-county SAME codes). Group by county: events, worst event, expires. Tests with saved real responses
   (tests/fixtures/, no names inside) + made-up ones (empty, malformed, NWS 503).
2. app/api/alerts/route.ts: cached 5 min (revalidate), returns the contract in lib/schema. If NWS fails → last good snapshot in
   public-data/alerts-snapshot.json with source:"snapshot" and its time. Script scripts/snapshot-alerts.ts refreshes the snapshot.
3. STORM REPLAY DATA: from Iowa Environmental Mesonet, Winter Storm Uri Feb 13–20, 2021 winter warnings → counties → public-data/
   storms/uri-2021.json (same contract + time steps by 6 hours). One more storm: the Dec 2022 "Elliott" arctic blast (Dec 21–26, 2022).
   CHECK: Uri counties include most of Texas; write counts in docs/PROOF.md.
4. lib/geo/: county FIPS → name/state, us-atlas counties topojson trimmed for the web (< 1 MB gz). Tests.
5. BENCH STUB (bench/): seeded random pick of 40 CCNs (seed 20261206) → bench/handcheck-40.csv with columns to fill
   (our tags/dates vs CMS CSV vs Medicare Care Compare page). Fill the CMS-CSV column by code; leave Care Compare column for wave 3.
6. Gate → merge into next. Handoff.
