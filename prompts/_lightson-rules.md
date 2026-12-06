# Lights On — rules every Hackstead job follows (planner, Dec 6, 2026)
- READ FIRST: ~/Hackathons/CLAUDE.md · ~/Hackathons/Hackstead/CLAUDE.md · AGENTS.md · docs/ARCHITECTURE.md (LOCKED) · docs/SETUP.md (WINS;
  your lane row says your folder and what you own) · docs/SOURCES.md · research/FINDINGS-2026-12-06.md · _coord/BOARD.md · _coord/CONTROL.md.
- You run HEADLESS: nobody answers questions. Put questions on BOARD, take the safest undoable choice, keep going. Stop only for
  deleting data, spending money, sending anything to anyone, or another lane's files. Never `rm`: move to _coord/_to_delete/.
- After EVERY numbered step: read CONTROL.md (PAUSE → commit, push, PROGRESS line, stop), commit, push your branch, add one line to
  ~/Hackathons/_coord/handoffs/<date>--hackstead--<lane>--<job>.PROGRESS.md ("step N done · <sha> · next: …").
- Stay inside the folders your SETUP row owns. Shared files (package.json, lockfile, configs, layout) = lead (hs1) only; ask on BOARD.
- Data rules: names/addresses of homes only from the CMS file at runtime; tests and samples use made-up homes. No emails, phones.
  Words: "cited for", "CMS lists it as corrected on", "no correction date listed". Never "unsafe" or "dangerous".
- CMS downloads: data.cms.gov blocks some machines. If curl gets "Access Denied", try again from the MacBook's normal shell
  (you ARE on the MacBook); never use a mirror. Send a User-Agent to api.weather.gov.
- UI: phone-first (375px), readable at 1920px, plain 6th-grade words, no thin gray hairline borders, axe 0 serious/critical.
- Gate before merging into `next`: typecheck → vitest → next build → (UI: Playwright smoke + axe on your port) →
  `codex review --base next` (1 round; a 2nd only if round 1 found a real bug you fixed — usage is tight) → MAIN LOCK on BOARD → merge → push → release. Never merge to main.
- $0 paid APIs. Credit every dataset/library in docs/CREDITS.md.
- Handoff: ~/Hackathons/_coord/handoffs/YYYY-MM-DD-HHMM--hackstead--<lane>--<job>.md (format in ~/Hackathons/CLAUDE.md), honest
  PASS/FAIL/NOT RUN. Move your BOARD row to Done.

- USAGE IS TIGHT: read only the parts of files you need (offset/limit, grep), don't re-run the full test suite after every small edit (run the tests for what you changed; full gate once at the end), keep command output short (| tail -40), no exploring outside your folders.
