# Uri power outage number (kept apart: docs/FINDINGS.md is rewritten by scripts/findings.ts, which drops hand-added sections)

## 5. Power outages in Uri (EAGLE-I)

**In Winter Storm Uri, 23 of the 26 Texas counties that were under a winter warning and have a home cited for emergency power or heat had 10% or more of their customers without power at the worst moment.**

Careful: Outage counts are EAGLE-I's (Brelsford et al. 2024, doi:10.1038/s41597-024-03095-5; data doi:10.6084/m9.figshare.24237376, CC BY 4.0), not CMS. "10% or more" means the biggest customers-out count in any 15-minute row from Feb 13 00:00 UTC to Feb 20 18:00 UTC, divided by the customers EAGLE-I models for that county (MCC.csv). In 5 of the 23 the count out was bigger than the modeled total itself, so their percent is unreliable (the other 18 are still 10% or more). A county with no row means zero out or a gap, and none of the 26 were missing. EAGLE-I's utility feeds covered about 82% to 94% of Texas customers that year, and customers it could not see are not counted. Those percents are the lowest and highest over the whole year, not just during the storm. The citations are today's (CMS, Dec 2, 2026) laid over a 2021 storm, not what inspectors knew then. It does not say the cited homes lost power.

Exact query (the same code the page uses is `bigOutageFinding` in `lib/alerts/outage-finding.ts`, pinned by `tests/hs2/outage-layer.test.ts`):

```sql
-- footprint: Texas counties (FIPS 48xxx) with any alert event ending in "Warning" in any Uri snapshot (254 counties)
-- cited home = CMS tag E0041 or E0015, survey 2023-12-02 to 2026-12-02; home placed in its replay county (lib/geo/replay-county.ts)
-- peak_share = MAX(customers_out) over run_start_time 2021-02-13 00:00 to 2021-02-20 18:00 UTC / MCC.csv Customers
SELECT COUNT(*) AS counties_with_cited_home,
       COUNT(*) FILTER (WHERE peak_share >= 0.10) AS peak_10_percent_or_more,
       COUNT(*) FILTER (WHERE peak_share > 1.0)   AS peak_over_modeled_total
FROM warned_texas_counties w
JOIN (SELECT replay_fips FROM homes_in_replay_county WHERE cited GROUP BY 1) c ON c.replay_fips = w.fips
LEFT JOIN uri_outage_peak o ON o.fips = w.fips;
-- result: 26 | 23 | 5
```

Rebuild: `npx vite-node --script bench/eaglei/compute.ts -- --storm uri-2021 --files eaglei_outages_2021.csv --customers MCC.csv --doi 10.6084/m9.figshare.24237376`.

