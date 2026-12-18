# EAGLE-I outage data (round 8, hs4) — status and how to run

Source: EAGLE-I Power Outage Data, Oak Ridge National Laboratory (ORNL) for DOE CESER. County, every 15 minutes, customers without power.
Suggested by Dr. Joan Casey (University of Washington) — data-suggestion credit only, not an endorsement.

## Status: data NOT downloaded
Every yearly file is offered only through Globus (free login). Without a login the Globus API returns 401, so nothing could be fetched on Dec 17.
No mirror was used and no outage number in this repo comes from EAGLE-I yet. Links and Globus paths: `~/Hackathons/_data/lightson/eaglei/MANIFEST.md`.

| What | DOI |
|---|---|
| 2014–2022 (covers Uri 2021 and Elliott 2022) | 10.13139/ORNLNCCS/1975202 |
| 2023 | 10.13139/OLCF/2297398 |
| 2024 (covers the Jan 2024 cold wave) | 10.13139/OLCF/2500278 |
| 2025 | 10.13139/ORNLNCCS/3012826 |
| Metadata | 10.13139/ORNLNCCS/1975203 |
| County customer counts, Fall 2025 | 10.13139/ORNLNCCS/3022751 |

## What is built (works on a made-up fixture only)
`bench/eaglei/compute.ts`, tests in `tests/bench/eaglei.test.ts`. For one replay (window = first to last snapshot in `public-data/storms/<id>.json`) it gives, per county FIPS:
peak customers out · customer-hours out (sum of customers out × 0.25 h) · peak share and hours with 10% or more of customers out (only when a customer-count file is given; otherwise raw counts only and those two are null).

```
npx vite-node --script bench/eaglei/compute.ts -- --storm uri-2021 --files <eaglei csv>[,more.csv] [--customers <county customers csv>] [--doi <doi>]
```
Writes `lib/data/outages/<storm>.json` (small; commit it, never the raw files). Reads the CSV as a stream.

## Not verified (check on the real files before trusting any number)
- Column names are matched by name from this list: fips_code/fips, customers_out, run_start_time/timestamp; customers file: county_fips/fips + customers/total_customers/max_customer_count. A different header stops the script with a plain message — it never guesses.
- Time zone of `run_start_time` is assumed UTC (see the metadata DOI). A county with nobody out has no row (assumed) — so customer-hours is a lower bound if rows were dropped.
- The customer-count file is from Fall 2025; using it for 2021–2022 is an approximation, and Connecticut (planning regions since 2022) and Alaska county codes may not match the replay's old boundaries.

## Left to do once the files exist (job d8-hs4-eaglei steps 1, 3, 4, 5)
Download + manifest · county layer and per-home peak outage on the replay pages · winter "days with a big outage" note · one number for the method page with its exact query in docs/FINDINGS.md (use `countOverShare`).
