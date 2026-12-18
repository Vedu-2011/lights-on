# Lights On dataset: data dictionary

Version **2026-12-02.2** (CMS release 2026-12-02, column layout 2). Written Dec 17, 2026.

Two files, both free to download, no sign-up:

| File | One row per | Rows | CSV | JSON |
| --- | --- | ---: | --- | --- |
| Homes | nursing home | 14,681 | `/research/dataset` | `/research/dataset?format=json` |
| Citations | power or heat citation | 11,311 | `/research/dataset/citations` | `/research/dataset/citations?format=json` |

CSV is the default. It has one header row, no comment lines, CRLF line ends, UTF-8, RFC 4180 quoting, no byte-order mark (in Excel use Data > From Text/CSV and pick UTF-8; pandas and R read it as is). Empty cell = no value.
One safety rule: a text cell that starts with `=`, `+`, `-` or `@` gets a leading `'` so a spreadsheet cannot run it as a formula. Numbers are never touched, and no cell in release 2026-12-02 starts that way (a test checks), so every `name` and `description` is exactly CMS's text.
JSON (about 8.8 MB homes, 5.4 MB citations, sent in pieces) is `{ "meta": {...}, "rows": [...] }`; `meta` repeats the version, CMS release, window, sources (with SHA-256), column list and how to cite.
Both responses also send `X-Lights-On-Dataset-Version` and `X-Lights-On-CMS-Release` headers. Join the two files on `ccn`.

## What is in the data

- **Source:** three CMS nursing-home files, release **2026-12-02** (CMS processed them 2026-11-01): Provider Information
  (`4pq5-n9py`), Fire Safety Deficiencies (`ifjz-ge4w`), Health Deficiencies (`r5ix-sfxw`). URLs and SHA-256 hashes are in
  `public-data/meta.json` and in the JSON `meta.sources`. Pages: <https://data.cms.gov/provider-data/dataset/4pq5-n9py>,
  <https://data.cms.gov/provider-data/dataset/ifjz-ge4w>, <https://data.cms.gov/provider-data/dataset/r5ix-sfxw>.
- **Window:** survey dates **2023-12-02 through 2026-12-02**, both days included (three years, the span CMS publishes).
- **Which citations:** only these CMS tags. `E0041` (emergency power), `E0015` (heat and power plan, the plan for food,
  water, medicine and keeping the building safe), `K0918` (generator tests), `K0911` (electrical wiring), `K0916`
  (generator alarm panel), and `F0584` (comfortable environment) only when the CMS description mentions heat, heating or
  temperature. Of 618,333 citation rows in the two CMS files, 11,311 are kept.
- **Homes:** all 14,681 homes in Provider Information. Nothing is dropped; a home with no matching citation still has a row.
- **County:** CMS's SSA county code turned into a 5-digit FIPS code with the NBER SSA-FIPS crosswalk (14,481 homes);
  10 homes by state and county name against the Census list; 190 Connecticut homes by planning-region name.
  Every home has a county (0 missing). Details: `docs/DATA-NOTES.md`.

## Words used the same way everywhere

- **cited** = cited for `E0041` or `E0015` in the window. This is the headline count: **1,637** homes.
- **any power or heat citation** = at least one row in the citations file: **6,919** homes (this includes generator tests, wiring,
  alarm panel and heat). Never call this "cited" on its own.
- **none listed** = CMS lists no correction date for that citation. It does not mean the problem is still there, and a date
  does not prove the repair was done.

## Homes file columns

| Column | Type | Source and exact rule |
| --- | --- | --- |
| `ccn` | text, 6 characters | Provider Info `CMS Certification Number (CCN)`, unchanged. Letters can appear (for example `17E470`). Keep it as text so leading zeros survive. |
| `state` | text | Provider Info `State`. |
| `county_fips` | text, 5 digits | Derived from `Provider SSA County Code` (+ state) and `County/Parish` as described above. Keep as text. |
| `name` | text | Provider Info `Provider Name`, unchanged. |
| `city` | text | Provider Info `City/Town`. |
| `zip` | text | Provider Info `ZIP Code`. |
| `latitude` | number | Provider Info `Latitude`, degrees. Empty if CMS gives none. |
| `longitude` | number | Provider Info `Longitude`, degrees. Empty if CMS gives none. |
| `certified_beds` | number | Provider Info `Number of Certified Beds`. |
| `avg_residents_per_day` | number | Provider Info `Average Number of Residents per Day`. Can have a decimal. |
| `ownership_type` | text | Provider Info `Ownership Type`, unchanged. 13 values in the 2026-12-02 release (4 for profit, 3 non profit, 6 government kinds, for example `For profit - Corporation`). |
| `ownership_group` | text | The first word group of `ownership_type`: `for-profit`, `non-profit` or `government`. Empty if CMS writes something else. |
| `in_chain` | `true`/`false` | `true` when Provider Info `Chain ID` is filled in. 10,277 homes are in a chain (613 chains); 4,404 are not. |
| `chain_id` | text | Provider Info `Chain ID`, unchanged. Empty when the home is not in a chain. Keep as text. |
| `chain_facilities` | integer | Provider Info `Number of Facilities in Chain`. Empty when the home is not in a chain. |
| `urban` | `true`/`false` | Provider Info `Urban`: `Y` is `true`, `N` is `false`. CMS marks 10,677 homes `Y` and 4,004 `N`. The file gives no other rural/urban rule, so `false` means CMS did not mark it urban. |
| `tags` | text | Distinct tags among the home's kept citations, sorted, joined with `\|`. Example `E0041\|K0911\|K0918`. Empty if none. |
| `cited` | `true`/`false` | `true` when `tags` contains `E0041` or `E0015`. |
| `rank_tier` | integer 1 to 5 | The call-list tier (`lib/data/rank.ts`). 1 = cited home with a citation that has no correction date listed; 2 = any other power or heat citation with no correction date listed; 3 = cited, CMS lists a correction date; 4 = other power or heat citation, correction date listed; 5 = no power or heat citation. Counts: tier 1 = 13 homes, tier 2 = 49, tier 3 = 1,624, tier 4 = 5,233, tier 5 = 7,762 (14,681 in all; tiers 1 and 2 together are the 62 homes with a citation CMS lists no correction date for). A sort aid, not a score of safety. (The older pipeline field `orderGroup` in `public-data/homes.json` is a different, coarser grouping and is not in this file.) |
| `power_heat_citation_count` | integer | Number of rows for this home in the citations file. |
| `inspection_days_with_citation` | integer | Number of different `survey_date` values among those rows. A home cited twice on one day counts 1. |
| `latest_citation_date` | date `YYYY-MM-DD` | Newest `survey_date` among the home's citations. Empty if none. |
| `latest_citation_tag` | text | Tag of that citation. If two share the date, `E0041` or `E0015` wins, then tag order. |
| `latest_citation_correction_date` | date or the text `none listed` | The `Correction Date` CMS lists for that one citation; `none listed` if blank. Empty if the home has no citation. |
| `cms_release` | date | CMS release date, `2026-12-02`. Same on every row. |

## Citations file columns

| Column | Type | Source and exact rule |
| --- | --- | --- |
| `ccn` | text | Same as above. Joins to the homes file. |
| `state` | text | The home's state. |
| `county_fips` | text | The home's county FIPS. |
| `tag` | text | Deficiency file `Deficiency Prefix` + `Deficiency Tag Number` padded to 4 digits (`E` + `41` becomes `E0041`). |
| `tag_label` | text | Plain-word label written for this project (`lib/data/tags.ts`): Emergency power, Heat and power plan, Generator testing, Electrical wiring, Generator alarm panel, Comfortable temperature. Not CMS wording. |
| `cited_tag` | `true`/`false` | `true` for `E0041` and `E0015`. |
| `survey_date` | date | `Survey Date`: the inspection that wrote the citation. |
| `inspection_cycle` | integer | `Inspection Cycle`, the CMS inspection-round number. A tag in two or more different cycles is a repeat. |
| `scope_severity` | letter A to L | `Scope Severity Code`. A to C: no actual harm, minimal harm possible; D to F: more than minimal harm possible; G to I: actual harm; J to L: immediate jeopardy. Within each group the three letters mean isolated, pattern, widespread, in that order. So **F** = widespread, no actual harm, but could cause more than minimal harm (1,415 of the 2,030 E0041/E0015 rows); **G** = one place, actual harm (1 of those rows; G or higher is 3). Source: CMS data dictionary, field `Scope Severity Code`, [NH_Data_Dictionary.pdf](https://data.cms.gov/provider-data/sites/default/files/data_dictionaries/nursing_home/NH_Data_Dictionary.pdf). The split of all rows is in `docs/FINDINGS.md`. |
| `correction_date` | date or `none listed` | `Correction Date`; `none listed` if blank. 65 rows. Some dates are after the release date (16 rows, up to 2027-09-30): CMS lists them as written. |
| `cms_correction_status` | text | `Deficiency Corrected`, unchanged. Values seen: `Deficient, Provider has date of correction` (11,040); `Deficient, Provider has plan of correction` (128); `Waiver has been granted` (89); `Deficient, Provider has no plan of correction` (32); `No revisit needed` (14); `Past Non-Compliance` (8). |
| `listed_as_corrected` | `true`/`false` | `true` only when the status is `Deficient, Provider has date of correction` **and** the date is on or before 2026-12-02. Plans of correction, waivers and future dates are `false`. |
| `standard_survey` | `true`/`false` | `Standard Deficiency` = `Y`: written on the home's regular (standard) inspection. A row can be both standard and complaint (3 E0041/E0015 rows, 8 of all 11,311). |
| `complaint_survey` | `true`/`false` | `Complaint Deficiency` = `Y`: written while investigating a complaint (36 of the 2,030 E0041/E0015 rows, 143 of all 11,311). |
| `description` | text | `Deficiency Description`, unchanged CMS text (may contain commas and quotes; the CSV quotes them). |
| `cms_release` | date | `2026-12-02`. |

## Checks you can repeat

- Row counts: homes 14,681; citations 11,311; cited homes 1,637; any power or heat citation 6,919; citations with no correction date 65. Pinned by `tests/research/dataset.test.ts`.
- Validation against Medicare Care Compare and the raw CMS files, with denominators: `lib/research/validation.ts`
  (for example 203 of 203 power citations matched across 130 homes looked up, 101 of them with citations; 10 of 10 homes with none). Care Compare is also CMS data, so this checks our reading and joining, not CMS's inspections.
- Audit of every raw row: `npm run data:audit -- 2026-12-02`. Raw spot check: `scripts/verify-raw.py`.

## Known limits

- A citation says an inspector wrote it down. It does not say what happened to residents, and Lights On does not predict anything.
- States write up these rules differently (for example 9 states with 50 or more homes have zero cited homes), so a state-to-state gap can come from inspectors, not homes.
- The window is three years. Older inspections are not here.
- Resident counts and coordinates are CMS's. Some coordinates are approximate (26 homes sit up to 1.1 km outside their state on a coarse map).
- Missing in the data on purpose: phone numbers, administrators and owner names. Only the kind of owner (`ownership_type`) and the chain id are here.
- `avg_residents_per_day`, `ownership_*`, `in_chain`, `chain_*` and `urban` are CMS's own Provider Info fields. Nothing is estimated. They are there so a researcher can adjust for home size, ownership, chains and urban or rural setting.

## Versions

`2026-12-02.2` = CMS release date + column layout number. A new CMS release gives a new date (the next one is due 2027-01-27 per CMS). A column
added, removed, renamed or changed in meaning raises the layout number, and this file changes in the same commit. Old versions
stay in git history. Layout 2 (Dec 18, 2026) added `ownership_type`, `ownership_group`, `in_chain`, `chain_id`, `chain_facilities` and `urban` to the homes file; the citations file did not change. Rows are sorted by `ccn` (homes) or `ccn` then newest `survey_date` (citations), so two downloads of one version are byte-identical apart from the JSON `generatedAt`.

## How to cite

Mellamputi, V. (2026). *Lights On dataset: nursing-home emergency power and heat citations, CMS release 2026-12-02* (version 2026-12-02.2) [Data set].
<https://lights-on-theta.vercel.app/research/dataset>

Please also cite CMS: Centers for Medicare & Medicaid Services, *Nursing Home Provider Information, Fire Safety Deficiencies and Health Deficiencies*
(release 2026-12-02), <https://data.cms.gov/provider-data/topics/nursing-homes>. County codes use the NBER SSA-FIPS crosswalk and the US Census county list.
The CMS files are public data; check CMS's terms for reuse before redistributing the originals.
