# SETUP — Hackstead: Winterfest (Lights On). Planner, Dec 6, 2026. WINS over the "Three lanes" section in ~/Hackathons/CLAUDE.md.

## Lanes (hidden runners; lane names in _coord/lanes.txt)
| Runner lane | Builder | Worktree lane | Folder | Port | Owns |
|---|---|---|---|---|---|
| hs1 | Claude Code | claude (LEAD) | ~/Hackathons/Hackstead (home) | 3020 | app/ (except below) components/ lib/ui/ tests/ui/ + shared files (package.json, lockfile, configs, app/layout.tsx) |
| hs2 | Claude Code | claude-b | ~/Hackathons/_worktrees/hackstead--claude-b | 3022 | app/storm/ app/method/ app/for-responders/ components/storm/ components/method/ docs/DEVPOST.md docs/SCRIPT.md |
| hs3 | Codex | codex | ~/Hackathons/_worktrees/hackstead--codex | 3021 | pipeline/ scripts/ public-data/ tests/pipeline/ docs/DATA-NOTES.md |
| hs4 | Codex | codex-b | ~/Hackathons/_worktrees/hackstead--codex-b | 3024 | app/api/ lib/alerts/ lib/geo/ bench/ tests/api/ tests/bench/ docs/PROOF.md |
Lanes are made by the lead with `bash ~/Hackathons/_coord/new-lane.sh "Hackstead" <claude-b|codex|codex-b> <branch> next`.

## Ports
- claude: 3020
- codex: 3021
- claude-b: 3022
- codex-b: 3024
Never more than 2 dev servers across ALL hackathons (Owed uses 3000–3005, By the Book 3010–3013).

## Agent team
- Off.

## Stack
- See docs/ARCHITECTURE.md. Data pipeline runs on the MacBook (data.cms.gov blocks some cloud IPs). Site reads committed JSON.

## Plugins / skills / MCPs
- Same as BUILD 4 ALL: ECC, Codex plugin, frontend-design, webapp-testing, next-devtools-mcp. Nothing new.

## Special rules
1. Everything built Dec 6 6:00 AM PT or later (event rule). Planning docs written before that are fine.
2. No private person ever. Nursing home names/addresses come only from the CMS file at runtime — never typed by hand into code,
   tests or samples (use made-up names in tests). No emails or phone numbers in code or data.
3. Words: "cited for", "CMS lists it as corrected", never "unsafe/dangerous". Every number shows its data date.
4. Every page footer: "Not affiliated with CMS or the National Weather Service. In an emergency, call 911."
5. $0 paid APIs. Send a User-Agent to api.weather.gov.
6. Credit every dataset, library and AI tool in docs/CREDITS.md (event requires listing tools).
7. Never contact anyone. Submit only on Vedhanth's word.

## Merge gate
- `main` = live site, `next` = integration (own preview). Lanes merge into `next` after: typecheck → vitest → next build →
  Playwright smoke + axe (0 serious/critical) on your port → `codex review --base next` (max 3 rounds) → MAIN LOCK → merge → push → release.
- `next` → `main` only when Vedhanth says "merge" (the lead's first-day skeleton may go straight to main).
