# Lights On — SOURCES (every number traces here). Planner, Dec 6, 2026.
## Data
- CMS Provider Data Catalog, Nursing homes: Provider Info 4pq5-n9py · Fire Safety Deficiencies ifjz-ge4w · Health Deficiencies r5ix-sfxw.
  Metastore: https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/<id> (gives the current CSV downloadURL).
  Released 2026-12-02, next update 2027-01-27. Data dictionary: NH_Data_Dictionary.pdf (linked from metastore).
- NWS active alerts: https://api.weather.gov/alerts/active (geocode.SAME = county FIPS with leading 0).
- Historical warnings: Iowa Environmental Mesonet, https://mesonet.agron.iastate.edu (VTEC archive).
- County FIPS: Census national_county2020.txt. County shapes: us-atlas (topojson). SSA→FIPS: NBER crosswalk.
## Tags used (prefix + number)
- E0041 emergency and standby power systems · E0015 subsistence needs (food, water, heat, power for them) ·
  K0918 generator/alternate power within 10 s (maintenance, testing) · K0911 electrical systems · K0916 generator remote alarm.
- F0584 (health) is broad (environment incl. temperature) — show it only as "other" unless the description mentions heat/temperature.
## Facts for the write-up (checked by research Dec 6; re-open links before quoting)
- HHS OIG A-02-23-01022 (Apr 28, 2026): est. 73% of 15,115 homes inadequate/unreliable emergency power; Winter Storm Uri knocked out power at 118 Texas homes.
- Downer, Holland, Li, Xu, JAMA Network Open 2025 (pubmed 40198067): 231 of 1,174 Texas nursing homes (19.7%) reported power or water outages in Uri (corrected Dec 17 from the published abstract; see FACTS.md F2); long-stay residents in those homes had higher weekly mortality.
- Festa et al., BMJ Public Health 2026;4(1):e003148 (Hurricane Michael): EP/K-tag compliance did not improve outcome prediction → our honesty line.
- ProPublica Nursing Home Inspect: updated Nov 2026; deficiencies from last 3 cycles; not storm-aware.
