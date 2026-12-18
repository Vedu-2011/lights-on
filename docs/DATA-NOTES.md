# Lights On CMS data notes

The CMS metastore was checked December 17, 2026 (Pacific). Provider Information,
Fire Safety Deficiencies, and Health Deficiencies all list release **2026-12-02**,
modified **2026-11-01**, and next scheduled update **2027-01-27**. All three
download URLs match the saved manifest, so this check did not trigger a download.

## Why the earlier counts differ

The site uses the **survey date** from **2023-12-02 through 2026-12-02,
inclusive**, then matches each citation to a current CMS provider by CMS
Certification Number (CCN) and state. Counts of homes use unique CCNs.
The three input files from the planner's research and the publisher's raw
manifest have identical SHA-256 hashes. Every qualifying citation in the
unfiltered files has a matching current provider and state in this release.

- **E0041** goes from **1,385 to 961 homes** because 424 homes with E0041 in the supplied cycles had that tag only before the site's cutoff.
- **K0918** goes from **7,565 to 5,998 homes** because 1,567 homes with K0918 in the supplied cycles had that tag only before the site's cutoff.
- **Any included tag** goes from **8,670 to 6,919 unique homes** because 1,751 homes had qualifying tags only before the cutoff. The planner's **9,297** is 627 above the reproducible all-cycle union. The findings file supplies no calculation for that figure, so its cause remains unverified.

| Tag | All supplied cycles: citations / homes / rows with no correction date | Site window: citations / homes / rows with no correction date |
| --- | ---: | ---: |
| E0041 | 1,630 / 1,385 / 5 | 1,073 / 961 / 5 |
| E0015 | 1,494 / 1,264 / 4 | 957 / 833 / 1 |
| K0918 | 11,280 / 7,565 / 59 | 7,798 / 5,998 / 52 |
| K0911 | 1,408 / 1,270 / 3 | 953 / 880 / 3 |
| K0916 | 807 / 771 / 5 | 530 / 513 / 4 |
| F0584 (heat or temperature wording) | 0 / 0 / 0 | 0 / 0 / 0 |
| Any included tag | 16,619 / 8,670 / 76 | 11,311 / 6,919 / 65 |

A home can appear under several tags. The total counts it once. The window
removes 5,308 rows before the cutoff and zero rows after the release date.

## Sources

All three CMS CSV files are the November 2026 data, released December 2, 2026.

| Input | Official catalog record | Rows |
| --- | --- | ---: |
| Provider Information | [CMS 4pq5-n9py](https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/4pq5-n9py) | 14,681 |
| Fire Safety Deficiencies (includes E tags) | [CMS ifjz-ge4w](https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/ifjz-ge4w) | 200,112 |
| Health Deficiencies | [CMS r5ix-sfxw](https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/r5ix-sfxw) | 418,221 |

The catalog records link directly to the CSVs. The snapshot manifest
(`public-data/meta.json`) records the exact download URLs and SHA-256 hashes.
[CMS data dictionary](https://data.cms.gov/provider-data/sites/default/files/data_dictionaries/nursing_home/NH_Data_Dictionary.pdf)

County codes use the FY2026 SSA–FIPS crosswalk and the Census Bureau's 2020
county and county-equivalent names. [NBER crosswalk](https://doi.org/10.60592/rpkm-8m05),
[Census 2020 county file](https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt)

## What the CMS tags mean

These are plain-English summaries of the CMS `Deficiency Description` text in
the Fire Safety and Health CSV files.

| Tag | Meaning |
| --- | --- |
| E0041 | Put emergency and standby power systems in place. |
| E0015 | Plan for the basic needs of staff and patients during an emergency. |
| K0918 | Have a generator or another power source that can supply service within 10 seconds. |
| K0911 | Meet the rules for installing and maintaining electrical systems. |
| K0916 | Have a battery-powered remote alarm panel where operating staff can reach it. |
| F0584 | Protect residents' right to a safe, clean, comfortable place to live and to safely receive care and daily support. Lights On includes this broad tag only when CMS's description explicitly mentions heat, heating, heaters, or temperature. None of the 9,059 F0584 rows in this release meets that rule. |

## Citation order

Each cited home goes into the first group it matches. The order helps readers
decide which records to check first. It does not predict safety or outcomes.

1. **6 homes** had E0041 or E0015 with no correction date listed.
2. **1,719 homes** had the same included tag in two or more CMS inspection cycles.
3. **5 homes** had an included citation with a CMS scope and severity code of G through L.
4. **1,046 homes** had E0041 or E0015 listed by CMS as corrected by the release date.
5. **4,143 homes** had other qualifying citations, including 14 homes moved from group 4 because their dates alone did not confirm a correction.

The 7,762 homes without a qualifying citation follow the cited homes. Within a
group, homes with more average daily residents come first. Missing resident
counts sort last within the group. CCN breaks remaining ties. A blank
correction date means **no correction date listed**. It does not establish
whether a citation is still open. The citation file preserves both CMS's
status text and date. The `corrected` flag requires CMS's explicit
provider-has-date-of-correction status and a date on or before the
release. Plans of correction, waivers and dates after release do not
support a claim of completed repair.
[CMS data dictionary, fire safety citations](https://data.cms.gov/provider-data/sites/default/files/data_dictionaries/nursing_home/NH_Data_Dictionary.pdf#page=17)

## County join

| Match method | Homes |
| --- | ---: |
| State-scoped CMS SSA code through the NBER crosswalk | 14,481 |
| State and county name to Census, when an unambiguous match was available | 10 |
| Connecticut planning-region name to current NBER FIPS | 190 |
| No county FIPS match | 0 |
| Total | 14,681 |

The Connecticut planning-region name is checked when the SSA code does not
resolve. No resolved SSA match disagreed with a resolved name fallback.
The 100% match rate measures provider-to-county coverage. The live NWS alert
geography join is a separate check.

## State and territory totals

Counts below use CMS data released **2026-12-02**. The last column counts
citation rows with no correction date listed. A single home can account for
several rows in that column.

| State or territory | Homes | Cited homes | Citations | Citations with no correction date listed |
| --- | ---: | ---: | ---: | ---: |
| AK | 20 | 7 | 11 | 0 |
| AL | 224 | 25 | 27 | 1 |
| AR | 221 | 31 | 36 | 0 |
| AZ | 140 | 35 | 48 | 0 |
| CA | 1,164 | 880 | 1,604 | 5 |
| CO | 210 | 103 | 136 | 2 |
| CT | 190 | 93 | 127 | 1 |
| DC | 16 | 3 | 3 | 0 |
| DE | 44 | 3 | 3 | 0 |
| FL | 694 | 246 | 328 | 2 |
| GA | 355 | 34 | 38 | 0 |
| GU | 1 | 1 | 3 | 0 |
| HI | 43 | 12 | 17 | 4 |
| IA | 387 | 219 | 337 | 0 |
| ID | 80 | 41 | 59 | 0 |
| IL | 663 | 356 | 661 | 6 |
| IN | 507 | 262 | 572 | 2 |
| KS | 297 | 168 | 220 | 3 |
| KY | 266 | 114 | 152 | 0 |
| LA | 265 | 37 | 44 | 0 |
| MA | 341 | 246 | 525 | 0 |
| MD | 221 | 188 | 299 | 1 |
| ME | 78 | 54 | 93 | 0 |
| MI | 422 | 247 | 395 | 1 |
| MN | 336 | 191 | 294 | 7 |
| MO | 486 | 211 | 310 | 3 |
| MS | 202 | 25 | 28 | 0 |
| MT | 62 | 46 | 94 | 0 |
| NC | 418 | 266 | 400 | 6 |
| ND | 72 | 20 | 28 | 0 |
| NE | 180 | 94 | 222 | 1 |
| NH | 73 | 46 | 69 | 0 |
| NJ | 348 | 225 | 355 | 0 |
| NM | 68 | 40 | 66 | 0 |
| NV | 65 | 55 | 183 | 0 |
| NY | 592 | 292 | 432 | 9 |
| OH | 924 | 439 | 585 | 1 |
| OK | 285 | 53 | 64 | 0 |
| OR | 128 | 79 | 122 | 0 |
| PA | 656 | 317 | 588 | 1 |
| PR | 9 | 7 | 14 | 0 |
| RI | 71 | 27 | 35 | 0 |
| SC | 187 | 32 | 47 | 0 |
| SD | 96 | 14 | 14 | 0 |
| TN | 303 | 115 | 152 | 0 |
| TX | 1,177 | 435 | 639 | 5 |
| UT | 97 | 13 | 14 | 0 |
| VA | 289 | 40 | 43 | 0 |
| VT | 33 | 1 | 1 | 0 |
| WA | 193 | 153 | 330 | 0 |
| WI | 323 | 207 | 349 | 4 |
| WV | 123 | 47 | 53 | 0 |
| WY | 36 | 24 | 42 | 0 |
| **Total** | 14,681 | 6,919 | 11,311 | 65 |

`public-data/stats.json` carries the release date and the same count fields
nationally and in each `byState` entry. `citedForE0041OrE0015` counts a home
with both tags once. `noCorrectionDateHomes` counts each home with at least
one such citation once. `noCorrectionDateCitations` counts the citation rows.

## Rebuild and verify

Run from the repository root with the locked npm dependencies installed and
Python 3.11 or newer. The CSV files and build staging stay outside the repo.

```sh
lightson_data="$HOME/Hackathons/_data/lightson"
export DATA_DIR="$lightson_data/raw"
stage="$(mktemp -d "$lightson_data/work/hs3/publish.XXXXXX")"
./node_modules/.bin/vite-node --script scripts/publish.ts 2026-12-02 \
  "$lightson_data/reference/national_county2020.txt" \
  "$lightson_data/reference/ssa_fips_state_county_2026.csv" \
  "$stage/release"
./node_modules/.bin/vite-node --script scripts/verify-snapshot.ts "$stage/release"
```

Use the same runner with `pipeline/download.ts` to fetch a new release from
the official CMS metastore. Wait for the download to write its verified
release manifest before running the publisher. The publisher verifies each
source's checksum and row count against the manifest before writing output.
For republishing, compare
the staged output to the current files, then promote the homes, metadata,
stats and complete citation set together. Keep the prior files available for
rollback. Review changes to the list of states and territories before
promoting the citation directory.

The publisher validates the homes, citation shards and metadata using the
site schemas. An unmatched county stops publication before it writes files,
since the site requires a five-digit FIPS code. The published stats have
their own schema in `pipeline/contracts.ts`. The verifier reads all 56
outputs back from disk and reconciles tags, priorities, and counts across
them. This snapshot totals **7,518,018 bytes**, with **3,982,044 bytes** for
`homes.json`. The publisher and verifier enforce a 4,000,000-byte limit
for that file and a 5,000,000-byte limit for each other file.

`npm run data:publish -- <args>` and `npm run data:verify -- <dir>` run the same
two commands (arguments pass through after `--`). `data:verify` with no
directory checks the committed `public-data`.
The verifier defaults to the committed `public-data` when called without a
directory.

## Raw spot check (December 17, 2026)

Run `DATA_DIR="$HOME/Hackathons/_data/lightson/raw" python3 scripts/verify-raw.py 20261218`
from the repository root. The script samples 10 CCNs from the sorted
provider list using Python's seeded random generator. All **10 homes** and
all **7** qualifying citation rows for them matched the raw CMS CSVs. It
checked provider identity, address, coordinates, beds and resident counts,
plus citation tags, dates, descriptions, severity codes, correction fields,
cycles and survey flags.

Sample CCNs: `025031`, `045427`, `165603`, `175376`, `17E470`, `235728`,
`265871`, `365517`, `525318`, `675417`.

The same script independently verifies the three raw file hashes and row
counts, and recalculates the headline totals from the raw files across all
53 state and territory entries.

## Phone numbers and the any-citation count (December 17, 2026)

`public-data/phones.json` maps each CCN to the home's own public business phone,
taken from the "Telephone Number" column of the CMS Provider Info file (10 digits,
no punctuation; blank or malformed numbers are left out). All 14,681 homes have
one. It is a separate file because `homes.json` is 3,982,044 bytes against a
4,000,000-byte cap. `stats.json` now also has `anyPowerOrHeatCitationHomes`
(6,919 nationally, same as `citedHomes`, because every kept citation is a power
or heat one), so pages name the broader count in words and never recompute it.
"Cited" in the amber headline still means only E0041 or E0015 (1,637 homes).
`verify-raw.py` checks every phone against the raw CMS column.

## Findings (December 17, 2026)

`docs/FINDINGS.md` and `public-data/findings.json` hold four findings that use only
the CMS files. Two scripts compute them separately and must agree exactly:

- `npx vite-node --script scripts/findings.ts` reads the published snapshot
  (`homes.json`, `citations/*.json`, `storms/elliott-2022.json`) and writes both files.
- `python3 -I scripts/verify-findings.py` ignores the snapshot, rebuilds every number
  from the raw CMS CSVs (SHA-256 checked) with its own code, and compares to `findings.json`.

Choices: "cited" is E0041 or E0015 only. "Separate inspections" means different survey
dates (counting distinct CMS inspection cycles gives 238 homes; 236 are in both counts). "No correction date
listed" means a blank Correction Date column. A "winter county" is one the Elliott
replay lists with 3 or more different alert names (1,460 of 2,950 counties). Homes
reach a replay county through `replayCounty` (script 1) and through the SSA crosswalk,
with a Census name match for the few leftovers (script 2); no Connecticut replay county
has 3 alert names, so Connecticut homes are "other" in both. The winter-county list itself comes from the same replay JSON in both scripts (storm alerts are not in the CMS files). No Census population file
is in the project data, so there is no homes-per-10,000-people number.
