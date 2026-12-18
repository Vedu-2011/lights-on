# Professor mock panel (round 8, Dec 17, 2026)

**What this is.** Three fresh AI subagents each role-played one reviewer and read the local production build
(`npm run build && next start -p 3036`, branch `next` at 4fb1dc8) plus `docs/`. They were told to be skeptical, to
recompute at least 3 numbers, and to give 5 concrete fixes. **These are simulated readers, not real professors.**
The scores are a way to find weak spots, not evidence of how a real researcher would react. Do not quote them
anywhere public.

**What was NOT in the build they read:** `/research`, the dataset download (`/research/dataset`) and EAGLE-I.
Those are hs2 / hs3 / hs4 work in progress (both routes answered 404). So "usefulness" and "collaborate" scores are
low partly because the research page does not exist yet. Re-run this panel after hs2 + hs3 + hs4 merge.

## Scores (1–10)

| Reviewer | Rigor | Honesty | Usefulness | Would collaborate |
|---|---|---|---|---|
| Nursing-home health-services researcher | 6 | 6 | 5 | 6 |
| Climate / power-outage epidemiologist | 5 | 6 | 4 | 5 |
| Data journalist | 7 | 6 | 6 | 7 |
| **Average** | **6.0** | **6.0** | **5.0** | **6.0** |

What all three liked: pinned CMS dataset IDs + release date + SHA-256 in `public-data/meta.json`; a written 3-year
window; "Careful:" notes on every finding ("cited is not tonight's outage", "no correction date is not unfixed",
compare inside one state); the 40-home hand-check CSV and 203 of 203 Care Compare matches; docs that correct themselves
(`DATA-NOTES.md` on why E0041 went 1,385 → 961 homes).

## Fixes, merged and ranked

"Checked" = I (hs7) re-read the site, API or repo file myself after the reviewers said it. "Reviewer only" = I have not
re-checked it; treat it as a lead.

| # | Fix | Said by | Checked? | Owner lane |
|---|---|---|---|---|
| 1 | **The home-page headline says more than the data does.** Home page: "525 nursing homes are inside them. 138 were cited…". `/api/v1/tonight` `totals` says only **104** homes (10 cited) are inside the warned forecast zones; **421** are "county-only". The reviewers also say King County, WA ("36 cited") has 0 of 47 homes inside the warned zone. Lead with the inside number, label the county number "in an alerted county", and re-sort the county list by inside count. | all 3 | Yes for 525/138 vs 104/10/421 (page text and API read Dec 17, 8:26 PM PT build). King = 0 inside: reviewer only. | hs1 (hero, county list), hs4 (API copy) |
| 2 | **Uri numbers disagree between surfaces.** `/api/v1/storm/uri-2021` returns 11,854 homes / 5,500 any-citation / 1,262 cited; `/storm/uri-2021` shows 12,046 / 5,593 (`docs/PROOF.md:93` explains: the page uses the replay crosswalk, the API does not). Make the API, page and FACTS come from one function, and add a test that fails if they diverge. Also the page says Texas has 252 counties in one place and 254 in another (reviewer only). | NH researcher | Yes for the 11,854 vs 12,046 gap | hs4 (storm data), hs6 (the test) |
| 3 | **"Heat" label on E0015.** `lib/data/tags.ts:18` labels E0015 "Heat and power plan"; `docs/FACTS.md:88` quotes the CMS text as "Address subsistence needs for staff and patients". Naming a facility "cited for heat" because of an E0015 row can overstate it. Rename to something like "Emergency plan: food, water, supplies", and drop "or heat" from headline wording unless a heat-specific tag has rows. | journalist | Yes for the label and the CMS wording; "F0584 matched 0 rows" is reviewer only | hs1 (`lib/data/tags.ts`, wording), hs2 (`/home` pages) |
| 4 | **No severity, scope or complaint flag.** Reviewer says 1,415 of 2,030 E0041/E0015 citations are scope/severity F and only 3 are G or higher, 36 complaint-driven. The CSV/API/call list do not show severity next to each citation. Add severity + standard-vs-complaint to the dataset and the home page, and one sentence on what "F" means. | NH researcher, journalist | `/api/v1/home` exposes severity (journalist). The 1,415 / 3 / 36 split: reviewer only | hs3 (pipeline, columns), hs1 (UI) |
| 5 | **Exposure is not defined for the replays.** Uri "inside" = any alert at any time, advisories included = 11,854 of 14,681 homes (81%), so there is nothing to compare. Add per home or county: highest alert level, hours under warning, alert start and end. Document the storm-to-county rules (2020 county lines, CT/AK handling, IEM alert types, hour resolution) in `/method` and say today's citations are laid over a 2021 / 2022 / 2024 storm. | epidemiologist | 81% yes (11,854 / 14,681). The rest: reviewer only | hs4 (data), hs5 (write-up) |
| 6 | **The pooled "12.8% vs 10.1%" winter-county finding is confounded** (different states, and the site itself shows inspector practice varies 0 to 71% by state). Drop it, or show it within each state, and add covariates CMS already has (residents per day, ownership, chain, rural/urban). | epidemiologist | Not re-checked | hs6 (validation), hs3 (covariates) |
| 7 | **Dataset and cite line.** Needs: versioned CSV/JSON of homes and citations (CCN, tag, survey date, severity, correction date, zone flag, CMS release + hash), data dictionary, license, permalink / DOI, "how to cite". Also **rename `stats.json` `citedHomes`**: it is 6,919 (any power or heat tag) while the site's "cited" means 1,637 (E0041 or E0015). A reporter will mix them up. | all 3 | 6,919 vs 1,637: yes (`docs/FACTS.md` (the 6,919 "any power or heat" row and the 1,637 "cited" row)) | hs3 (dataset, field names), hs2 (`/research` page) |
| 8 | **Threats to validity missing on `/method`.** Only homes currently in the CMS file are counted (closed homes and ownership changes drop out); no word on survey-cycle timing (one survey vs two in 3 years); no discussion of E-tag vs K-tag (Life Safety Code) practice; E0041/E0015 are recent tags (reviewer says 2016–17). Add a plain "limits" list and one pre-stated testable question. | NH researcher, epidemiologist | Not re-checked | hs2 (page), hs5 (write-up), hs6 (checks) |
| 9 | **State table invites "Nevada is worst" headlines.** Full state table is sorted highest first. Sort alphabetically or add a bold note that it reflects inspector coding. Ask one state survey agency or CMS regional office how E0041 is used (hs8 may draft only; sending anything needs Vedhanth). | journalist | Not re-checked | hs5 (wording), hs8 (outreach draft) |
| 10 | **`docs/METHOD-DRAFT.md` is stale** against live `/method` (order section numbers, county and alert counts). Fold the draft into the site or delete it from the repo's reading path. Alert counts also differ across docs (94 vs 99 counties): date every figure. | NH researcher | Not re-checked | hs5 |
| 11 | **No outage layer yet.** EAGLE-I county outage counts (15 min) and a home-by-storm analysis table are not built. Table spec from the reviewer: CCN, FIPS, zone, alert level, hours under alert, citation tags with survey dates, plus a codebook with units, nulls and the denominator rule. | epidemiologist | Known (hs4 prompt `d8-hs4-eaglei.md`) | hs4 |

## Order I would do them in
1 → 3 → 2 (these three are where a careful reader says "that is wrong" in the first five minutes), then 7 → 4 → 8
(what a researcher needs to pick the project up), then 5 → 11 → 6, then 9 → 10.

## Tests added by this job

`tests/e2e/research.spec.ts` (run: `npx playwright test -c playwright.e2e.config.ts research.spec.ts`):
- **Run today (8 pass):** the four `/method/proof/*.csv` files (200, CSV type, attachment name, header has `ccn`, bytes equal
  the file in `public-data/proof/`, every row as wide as the header); `handcheck-40.csv` has exactly 40 distinct homes; unknown
  proof file → 404; `/for-responders/csv` (200, CSV, columns, bad county → 400); `/api/v1/tonight` meta.
- **Wait for the routes (6 skipped on `next` 4fb1dc8 because they answer 404):** `/research` (200, axe 0 serious/critical,
  no side scroll, credits CMS + NWS + IEM, has a limits section, links to the dataset, no "unsafe"/"dangerous"),
  `/research/dataset?format=csv` and `/research/dataset/citations?format=csv` (200, CSV, `ccn` header, one row per home =
  `homes.json` length, cited count = `homes.json`), `/research/dataset?format=json` (meta names CMS release 2026-12-02),
  and a made-up format. The skips print in the test list. Once hs2 + hs3 have merged, run with `E2E_RESEARCH_REQUIRED=1` (a 404 then fails instead of skipping) and put that in the merge gate; without it a deleted route would just skip. The column and parameter names
  follow `prompts/d8-hs3-dataset.md`; whoever merges hs2 / hs3 should re-run and adjust the names if they differ.
