# Lights On wave 2 — hs1 LEAD (Claude Code): the real map, county page, home page, search — $0
Read prompts/_lightson-rules.md first. Folder: ~/Hackathons/Hackstead. Start from `next` with hs3 + hs4 merged (check BOARD/git log;
if one is missing, use public-data/sample and leave a BOARD note).
1. HOME (/): headline sentence from live data: "Right now, N counties are under winter weather alerts. M nursing homes are inside
   them. K were cited for emergency-power or generator problems in the last 3 years." + data dates. Map (counties under alerts
   shaded by worst event, home dots colored by ORDER group) + the same info as a plain list below. If no alerts: say so, show the
   last snapshot time, and a big "Replay Winter Storm Uri" button. CHECK: 375px + 1440px screenshots in docs/screenshots/w2/.
2. COUNTY (/county/[fips]): ranked list (ORDER group, then residents/day). Each row: home name, city, beds, the power/heat tags in
   plain words, "Corrected on <date>" or "No correction date listed". "Print storm list" + "Download CSV" buttons.
3. HOME (/home/[ccn]): every power/heat citation, word for word (CMS description), date, severity letter explained in plain words,
   correction status, link to the home's Medicare Care Compare page (built from CCN). "Why this matters" box with the OIG fact
   (docs/SOURCES.md) and the honesty line.
4. SEARCH: name/city/ZIP in the browser (MiniSearch or similar over homes.json).
5. Playwright: home → county → home → print; search; no-alerts state; axe 0 serious/critical. Gate → merge into next. Handoff.
