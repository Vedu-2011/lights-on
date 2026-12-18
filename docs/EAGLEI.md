# EAGLE-I outage data (round 8, hs4) — status and how to run

Source: EAGLE-I Power Outage Data, Oak Ridge National Laboratory (ORNL) for DOE CESER. County, every 15 minutes, customers without power.
Suggested by Dr. Joan Casey (University of Washington) — data-suggestion credit only, not an endorsement.

## Status: downloaded and computed (Dec 18, hs4)
The data is the public EAGLE-I release on figshare (Brelsford et al. 2024, Scientific Data, doi:10.1038/s41597-024-03095-5; data doi:10.6084/m9.figshare.24237376, CC BY 4.0). No Globus login needed. Raw files are in `~/Hackathons/_data/lightson/eaglei/` (never committed); `MANIFEST.md` there lists each file's figshare id, size, MD5 and SHA256.
Files used: `eaglei_outages_2021.csv`, `eaglei_outages_2022.csv`, `MCC.csv` (modeled customers per county), `coverage_history.csv`, `DQI.csv`.
Download note: figshare returns 403 to a browser-style User-Agent; use a plain one (`curl -A "LightsOn-student-research/1.0"`).

## What the files really look like (checked on the real data)
- Columns: `fips_code,county,state,customers_out,run_start_time`. Times are UTC, 15 minutes apart.
- A county with nobody out has NO row. So a missing row means zero out OR a gap in collection; the file cannot say which.
- Some rows have an empty `customers_out` (about 4% of 2021; 23,624 inside the Uri window; none in the Elliott window). They are skipped and counted (`emptyCountRowsInWindow` in the output).
- `MCC.csv` is `County_FIPS,Customers`, with a byte-order mark and a "Grand Total" row. It is modeled and uneven: in 87 counties nationwide (55 in Texas) Uri's peak customers out is bigger than the modeled total. The site shows those as "50% or more", counts them as 10%+, and the number in FINDINGS.md reports how many there were.
- Coverage (`coverage_history.csv`, lowest and highest seen in the calendar year): Texas 2021 = 82% to 94%; nationwide 2021 = 86% to 92%, 2022 = 89% to 92%. Output: `lib/data/outages/coverage.json` (`bench/eaglei/coverage.ts`).

## What is built
`bench/eaglei/compute.ts`, tests in `tests/bench/eaglei.test.ts`. For one replay it writes `lib/data/outages/<storm>.json` (committed: uri-2021, elliott-2022): per county peak customers out, customer-hours, peak share, hours at 10%+, and one digit per replay snapshot (0 no row, 1 under 1%, 2 1-10%, 3 10-50%, 4 50%+ of the worst 15-minute count in the 6 hours up to that snapshot).
```
npx vite-node --script bench/eaglei/compute.ts -- --storm uri-2021 --files <eaglei csv>[,more.csv] --customers <MCC.csv> --doi 10.6084/m9.figshare.24237376
```
Takes 3 to 4 minutes (about 25 million rows a year, streamed).

## Where it shows
`/storm/<id>` (layer toggle, legend, source line, coverage caveat), `/home/<ccn>` ("This county in past storms"), `GET /api/v1/storm/<id>` (`outage` and `exposure` per county). Rules for storm to county: `docs/EXPOSURE.md`. Number: `docs/FINDINGS.md` finding 5.

## Not done
- Jan 2024 cold wave has no outage file (2024 files are not in this figshare release; they are on the ORNL Globus site).
- DQI (data quality index) is downloaded but not shown; only the coverage history is used.
- "Days with a big outage" winter note: not built.
