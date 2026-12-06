# Lights On — ARCHITECTURE (LOCKED by Vedhanth Dec 6, 2026, 12:47 AM PT; written by the planner Dec 6, 1:30 AM PT)

## One sentence
When a winter storm warning goes up, Lights On shows every nursing home inside it that federal inspectors cited for
emergency power, generator or heat problems in the last 3 years — with the exact citation, the date, and whether CMS
says it was corrected — so families, ombudsmen and county emergency managers know who to check on first.

## Who uses it (real owners)
- County emergency managers / first responders: "storm list" of homes to call before the roads close.
- California State Long-Term Care Ombudsman offices (and other states'): which homes to check during a storm.
- Families: type a home's name or ZIP → its power and heat record in plain words.

## The wow (15 seconds for a judge)
Home page = live map. Top line, computed live: "Right now, N counties are under winter weather alerts. M nursing homes are
inside them. K were cited for emergency-power or generator problems." Click a county → ranked list → click a home →
the citations, word for word, with dates and "Corrected on <date>" / "No correction date listed".
Second wow: "Replay Winter Storm Uri (Feb 2021)" — the same map for the storm that knocked out power at 118 Texas homes (OIG).

## Honesty rules (on the page, not hidden)
- A citation is a warning sign, not a prediction. A 2026 BMJ Public Health study (Festa et al., Hurricane Michael) found
  emergency-preparedness compliance did not predict outcomes. Say so on the method page.
- Never say "unsafe" or "dangerous". Say "cited for", "CMS lists it as corrected on", "no correction date listed".
- Data date shown next to every number ("CMS data released Dec 2, 2026"; "NWS alerts as of 1:15 AM PT").
- Not affiliated with CMS or NWS. In an emergency, call 911.

## How it works (code decides; no AI needed for the core)
1. pipeline/ (Node+TS scripts, run on the MacBook — data.cms.gov blocks some cloud IPs; Vercel cron may fail, so commit data):
   - download CMS Provider Info, Fire Safety Deficiencies, Health Deficiencies (CSV URLs read from the metastore API each run).
   - county FIPS per home: SSA→FIPS crosswalk (NBER ssa_fips_state_county crosswalk) with name-match fallback; report misses (target < 0.5%).
   - power/heat tag set (docs/SOURCES.md §Tags) → per-home record: tags, dates, severity code, corrected?, cycles.
   - risk ORDER (not a score shown as safety): 1) E0041 or E0015 with no correction date, 2) repeat across cycles,
     3) severity G+ , 4) E0041/E0015 corrected, 5) K-tags only. Ties → more residents first.
   - publish public-data/homes.json (CCN, name, address, county FIPS, lat/lon if in file, beds, residents/day, tags summary)
     + public-data/citations/<state>.json + public-data/meta.json (dates, counts). Small enough for static hosting.
2. app/api/alerts (Next.js route handler): fetch api.weather.gov/alerts/active (User-Agent header), filter winter events
   (list in SOURCES), SAME codes → county FIPS, cache 5 min. If NWS is down → last saved snapshot with its time shown.
3. Map: county shapes (us-atlas topojson, 10m counties) + home dots. Plain lists work without the map (accessibility, phones).
4. Storm replay: Iowa Environmental Mesonet historical warnings → saved JSON for Uri (Feb 13–20, 2021) + 1 more storm.
   NOTE: replay uses TODAY's 3-year citation window, so it is "where today's cited homes sit in Uri's footprint", not
   what inspectors knew in 2021 — label it that way.
5. Optional AI (only if time; cap $2): none needed. Plain-English tag explanations are written by hand from CMS tag text.

## Pages
/ (live map + headline) · /county/[fips] · /home/[ccn] · /storm/uri-2021 · /search (name/ZIP/city) · /method (data, limits,
sources, how to check it yourself in 5 minutes) · /for-responders (printable storm list, CSV download).

## Proof (blueprint §4)
- Hand check: 40 random homes (seeded) — every tag/date on our page matches the CMS row AND Medicare Care Compare page. Publish the sheet.
- Join check: county assignment vs ZIP→county for all homes; misses listed.
- Comparison with the simple way: ProPublica Nursing Home Inspect / Care Compare need one home at a time and know nothing
  about storms. Time to list the cited homes in a warning area: Lights On ~2 s vs by hand (planner estimates hours) — measure
  by timing a manual run for ONE county in Care Compare and say exactly what was timed.
- Real case: one real past storm (Uri) + tonight's live storm screenshots saved with timestamps.

## Stack
Next.js 16.3+ App Router + TS + Tailwind + shadcn/ui, Vercel (Vedu-2011). vitest, Playwright + axe. MapLibre GL or d3-geo
(lead picks; must work at 375px). No database needed. No Redis unless a feature needs it.
