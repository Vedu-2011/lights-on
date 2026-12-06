# Lights On wave 1 — hs3 (Codex): CMS data pipeline → published JSON — $0
Read prompts/_lightson-rules.md first. Folder: ~/Hackathons/_worktrees/hackstead--codex If BOARD does not yet say "hackstead lanes ready", do NOT wait or poll: build your steps as standalone TS
scripts + tests in ~/Hackathons/_data/lightson/work/<lane>/ (not git), then check BOARD once per finished step; when lanes are
ready, move the work into your worktree (mv) and continue there.
1. DOWNLOAD (pipeline/download.ts): read each dataset's metastore (4pq5-n9py, ifjz-ge4w, r5ix-sfxw), download the CSV named in
   distribution[0].downloadURL into DATA_DIR=~/Hackathons/_data/lightson/raw/<release>/ (gitignored). Save meta (release, modified,
   nextUpdateDate, sha256, row counts). CHECK: counts match research/FINDINGS-2026-12-06.md (200,112 fire-safety rows,
   14,681 homes for the Nov2026 release) or explain the difference.
2. COUNTY FIPS (pipeline/county.ts): SSA county code → FIPS via the NBER SSA–FIPS crosswalk (download it; credit it), fallback
   state+county-name match against Census national_county2020.txt (handle Saint/St., Parish, Borough, independent cities).
   CHECK: unmatched homes < 0.5% (planner's name-only join missed 263 of 14,681); list misses in docs/DATA-NOTES.md (CCN only).
3. TAGS (pipeline/tags.ts): join prefix+number (E0041, E0015, K0918, K0911, K0916; F0584 only when description mentions heat or
   temperature). Per home: each citation (tag, date, scope_severity, corrected?, correction date, cycle, standard/complaint), and
   the ORDER group from ARCHITECTURE §How it works. Unit tests with MADE-UP rows for every group + edge cases (blank correction
   date, repeat tag across cycles, missing county).
4. PUBLISH (scripts/publish.ts): public-data/homes.json, citations/<STATE>.json, meta.json matching lib/schema (hs1's contracts on
   next — rebase first). Keep each file < 5 MB (split if needed). CHECK: Zod parses all; spot-check 10 random homes against the raw CSV by code.
5. NUMBERS: docs/DATA-NOTES.md — homes per group, per state; homes with E0041/E0015 and no correction date; all with file dates.
6. Gate → merge into next. Handoff.
