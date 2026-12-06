# Lights On wave 1 — hs1 LEAD (Claude Code): repo, skeleton, live link, lanes, home page shell — $0
Read prompts/_lightson-rules.md first. Folder: ~/Hackathons/Hackstead (home).
1. CHECK DATE: `date` must be on/after Dec 6, 2026 6:00 AM PT (event rule). Copy ~/Hackathons/_kit/gitignore-extra into .gitignore.
   `git init`, first commit = docs only. Create PUBLIC repo Vedu-2011/lights-on with gh (if the name is taken, use lights-on-winter
   and write it on BOARD). Push main. CHECK: repo URL opens.
2. SKELETON: Next.js 16.3+ App Router + TS + Tailwind + shadcn/ui + vitest + Playwright + @axe-core/playwright. Pages (empty but
   styled, plain words): / · /search · /county/[fips] · /home/[ccn] · /storm/[id] · /method · /for-responders. Footer on every
   page: "Not affiliated with CMS or the National Weather Service. In an emergency, call 911." Pick a calm winter look on purpose
   (frontend-design skill) — deep navy + warm amber "lights on" accent; no default AI look, no hairline borders. CHECK: build passes.
3. CONTRACTS: lib/schema/ with Zod types for Home, Citation, CountyAlert, Meta exactly matching the JSON hs3 will publish:
   public-data/homes.json, public-data/citations/<STATE>.json, public-data/meta.json, and /api/alerts response
   { asOf, source:"live"|"snapshot", counties:[{fips, events[], headline, expires}] }. Put 5 MADE-UP homes in public-data/sample/.
   CHECK: vitest parses samples.
4. DEPLOY: Vercel project from the repo (vercel CLI, scope Vedu-2011). Live link works logged out. Write it on BOARD + CLAUDE.md.
5. BRANCHES + LANES: create `next` from main, push. Make lanes:
   bash ~/Hackathons/_coord/new-lane.sh "Hackstead" claude-b feat/hs2-start next
   bash ~/Hackathons/_coord/new-lane.sh "Hackstead" codex feat/hs3-pipeline next
   bash ~/Hackathons/_coord/new-lane.sh "Hackstead" codex-b feat/hs4-alerts next
   Write "hackstead lanes ready" on BOARD. CHECK: the three folders are git worktrees.
6. HOME PAGE SHELL (on next): headline block reading meta.json + /api/alerts (sample data until hs3/hs4 merge), list view of
   counties under alerts, empty map placeholder. Works at 375px. Gate → merge into next.
Done when: public repo, live link, next branch with skeleton + contracts, three lanes exist, handoff written.
