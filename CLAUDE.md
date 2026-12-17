# CLAUDE.md — Hackstead: Winterfest (Lights On)

The rules in ~/Hackathons/CLAUDE.md apply here too. This file adds what's specific to this event.
Planner for this event = the main Hackathons chat (master planner). Runner lanes hs1–hs4 (see docs/SETUP.md).

## The event (live page read Dec 6, 2026)
- Link: https://hackstead.devpost.com
- Dates: submissions Dec 6, 2026 6:00 AM PT → deadline Sun Dec 20, 2026, 2:00 PM PT (4:00 PM CST). Our target: Sat Dec 19, 2 PM PT.
- Theme: Winter Emergency Services — a website or app that helps individuals, communities and first responders prepare for,
  manage and respond to winter-related emergencies.
- Judging: Hackstead organizers — creativity, how well it works, how clearly it's explained.
- Submit: working project, demo video 3–5 MINUTES (not 2:30), public code repo, live link, description (what it does,
  tools used, what you learned). Ages 13–18, teams 1–4.
- Rules that matter: everything built during the event (planning before is fine); AI tools allowed — say which ones and what you wrote.
- Prizes: $300 / $100 / $30 + Arcway subscriptions.

## The project — Lights On (LOCKED Dec 6, 12:47 AM PT)
Tonight's winter storm warnings, joined to every US nursing home's federal citations for emergency power, generators and
heat. "Which nursing homes in tonight's storm area were cited for generator or emergency-power problems, and did they fix it?"
See docs/ARCHITECTURE.md, docs/SOURCES.md, docs/JUDGES.md, research/FINDINGS-2026-12-06.md.

## Files
- prompts/ — jobs written by the planner. HANDOFF.md history; handoffs go to ~/Hackathons/_coord/handoffs/.
- docs/ — ARCHITECTURE, SETUP (wins), SOURCES, JUDGES, PLAN, IDEAS.

## Live site (Dec 17, 2026)
- Production: https://lights-on-theta.vercel.app (Vercel project "lights-on", deployed with `vercel deploy --prod`; the Git auto-deploy link failed, see handoff).
- Repo: https://github.com/Vedu-2011/lights-on · branches: main (live) · next (integration).
