# Notes for docs/DEVPOST.md (NOT for pasting)

docs/DEVPOST.md is the paste-ready text. Everything a builder or the planner wanted Vedhanth to check lives here instead.
Every number in DEVPOST.md was read off the site built from `next` on Dec 17, 2026 (local `next build && next start`, port 3023),
pages /method, /storm/uri-2021, /for-responders and the footer strip. Sources for each number: docs/FACTS.md Part 2.

## Before you paste (submit day)
1. **New CMS data?** All CMS numbers are from the release of Dec 2, 2026. The next CMS release is scheduled Jan 27, 2027 (after the
   deadline), so they should not change. If the footer strip shows a different release date, re-check every number against /method.
2. **Merge first.** Paste only after Vedhanth says "merge" and the planner deploys production. The live site must show:
   - /method "How I checked it": 203 of 203, 101 homes, 10 homes, "130 homes in three rounds".
   - /method "What I found": 240 (14.7%), Nevada 46 of 65 (70.8%), 9 states, 6 homes and 62 homes with no correction date listed.
   - /storm/uri-2021 Texas line: 48 cited, 435 any, 254 Texas counties.
   - /for-responders: a phone column (if it's gone, delete "the home's own public phone number from the CMS file," in "Call list").
   - County page: the forecast line, and the new rank order (decision 5, hs1's lib/data/rank.ts, round 6). The "A county" bullet
     describes decision 5: each row shows the one citation that set its rank and whether it's "in the headline count". If the live
     county page doesn't show that tag yet, cut the sentence "Each row shows the one citation that put it there, in plain words, and
     says whether that home is in the headline count."
   - /method "Which homes come first" still listed the OLD 5 groups (with "CMS scope and severity code G through L") when this was
     written. hs1's round-6 job should change it to decision 5. DEVPOST no longer mentions level G at all.
3. **Repo must be PUBLIC** (event rule): https://github.com/Vedu-2011/lights-on.
4. **Video:** Devpost has its own video box. Paste the YouTube link there (unlisted is fine, 3–5 minutes).
5. **Read it out loud once** and change any sentence that doesn't sound like you.

## Questions only Vedhanth can answer (also in _coord/NEEDS-VEDHANTH.md)
- **Whose idea?** DEVPOST says: "A planning chat (Claude) and I tested a few ideas, and I picked this one." If you came up with the
  idea yourself, change that line to "I chose the problem." (Event rule: the project has to be yours.)
- **AI voice?** If the video uses an AI voice, add this line at the end of "What AI did":
  `- The video narration is an AI voice (<tool name>) reading my video script.`
  If you record your own voice, add nothing. (Your rule: ask before using an AI voice; at DSH the AI voice sounded bad.)
- **Did you test pages yourself?** If yes, you may add "I tested every page myself." under "What I did". Don't add it if not.

## Word rules (keep them if you edit)
- "Cited" = E0041 or E0015 only (planner decision 1, Dec 17). The bigger number is always named in words: "any power or heat
  citation (including generator tests)". Never call both "cited".
- The Care Compare check was done by a script (hs6, Dec 17, 3 rounds). Never write "I checked by hand". Say "130 homes" (that's
  what /method says: 40 random + 20 from alert counties + 60 random + 10 with no power citations); never "130 random homes".
- 203 citations belong to 101 homes (the /method number). Older docs said 120 homes / 104 homes; those were wrong counts.
- The old "40 of 40 against the raw government files" line was cut: the site doesn't show it, and /method's "second check" is about
  the findings (a second script re-counts them from the raw files), not about 40 homes.
- The old "1,177 Texas homes" and "65 citations with no correction date" were cut: neither is on screen. The site shows Texas as
  "254 counties · 48 cited · 435 any", and no-date as "6 cited homes / 62 homes".
- Keep the Nevada caveat every time the 46 of 65 number is used. Never "unsafe" or "dangerous".
- The "Tonight" numbers change every hour, so they are NOT in DEVPOST on purpose.
