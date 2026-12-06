# Lights On wave 3 — hs4 (Codex): proof — hand check, join check, timing, numbers for the write-up — $0
Read prompts/_lightson-rules.md first. Folder: ~/Hackathons/_worktrees/hackstead--codex-b (rebase on next).
1. 40-home check: for bench/handcheck-40.csv, compare our page data vs the raw CMS rows by code (tags, dates, correction) → must be
   40/40; any miss = a bug: fix with a test, rerun. Leave the "Care Compare page" column for Vedhanth/planner to spot-check 10.
2. Join check: county from SSA/FIPS vs county from ZIP (HUD ZIP–county crosswalk if reachable; else Census ZCTA relationship
   file). Report agreement % and list disagreements by CCN.
3. Live numbers: run scripts/snapshot-alerts.ts 3 times on different days if the job spans them (or once) and record N/M/K with times.
   Uri replay numbers. All into docs/PROOF.md with file dates.
4. Timing: time the app from opening a county to a printable list (Playwright, median of 5). Do NOT invent a by-hand time; write
   the exact manual steps a person would take in Care Compare so the planner can time one by hand.
5. Gate → merge into next. Handoff.
