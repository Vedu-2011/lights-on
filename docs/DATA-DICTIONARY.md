# Lights On dataset: data dictionary

Version **2026-12-02.3** (CMS release 2026-12-02, column layout 3). Written Dec 17, 2026; layout 3 added Dec 18, 2026.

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
| `old_county_fips` | text, 5 digits, or empty | **Connecticut only** (190 homes): the FIPS code of the home's old county, `09001` to `09015`, from CMS's `Provider SSA County Code` (`000` to `070`, eight old counties; see the Connecticut note under Known limits). Empty for every other state. `county_fips` keeps the new planning-region code (`09110` to `09190`) for these homes, so you can join to either map. Keep as text. |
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
| `standard_surveys_in_window` | integer 0, 1 or 2 | How many of the home's standard-survey dates that CMS lists fall inside the window. CMS lists only two dates, so `2` means "2 or more". Homes inspected more often have more chances to be cited, so adjust for it. Counts in release 2026-12-02: 0 = 286 homes, 1 = 2,574, 2 = 11,821 (pinned by `tests/research/dataset.test.ts`). Never empty in the published files; a home missing from `covariates.json` would show empty. |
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
| `scope_severity` | letter A to L | `Scope Severity Code`. A to C: no actual harm, minimal harm possible; D to F: more than minimal harm possible; G to I: actual harm; J to L: immediate jeopardy. Within each group the three letters mean isolated, pattern, widespread, in that order. So **F** = widespread, no actual harm, but could cause more than minimal harm (1,415 of the 2,030 E0041/E0015 rows); **G** = one place, actual harm (1 of those rows; G or higher is 3). Source for the letter wording: the CMS State Operations Manual, Chapter 7 (Rev. 244, 06-26-26), section 7203.3.2, the scope and severity matrix: level 1 = A to C, level 2 = D to F (no actual harm, potential for more than minimal harm), level 3 = G to I (actual harm that is not immediate jeopardy), level 4 = J to L (immediate jeopardy); the columns are isolated, pattern, widespread. Section 7410.2 says the Life Safety Code deficiencies in the Fire Safety file (where E0041 and E0015 live) use the same four levels and scope words. <https://www.cms.gov/Regulations-and-Guidance/Guidance/Manuals/downloads/som107c07pdf.pdf> (SHA-256 726dca2acd3ffaca3d5f8153761ab60626801678dc0300fea90495bec7363d90). We could not read CMS's own `NH_Data_Dictionary.pdf` from our machine (data.cms.gov answered Access Denied), so the letter meanings come from the manual, not from that file. The split of all rows is in `docs/FINDINGS.md`. |
| `correction_date` | date or `none listed` | `Correction Date`; `none listed` if blank. 65 rows. Some dates are after the release date (16 rows, up to 2027-09-30): CMS lists them as written. |
| `correction_before_survey` | `true`/`false` | `true` when the correction date CMS lists is earlier than `survey_date` (155 of 11,311 rows). CMS data as published; we did not change it, and we do not know why CMS lists it that way. `false` when the date is on or after `survey_date` or none is listed. |
| `correction_in_future` | `true`/`false` | `true` when the correction date CMS lists is after the CMS release date 2026-12-02: a date that had not happened yet (16 rows; 12 are in 2027 and 4 are later in Dec 2026). Same rule as `listed_as_corrected`. `false` when the date is on or before the release or none is listed. |
| `cms_correction_status` | text | `Deficiency Corrected`, unchanged. Values seen: `Deficient, Provider has date of correction` (11,040); `Deficient, Provider has plan of correction` (128); `Waiver has been granted` (89); `Deficient, Provider has no plan of correction` (32); `No revisit needed` (14); `Past Non-Compliance` (8). |
| `listed_as_corrected` | `true`/`false` | `true` only when the status is `Deficient, Provider has date of correction` **and** the date is on or before 2026-12-02. Plans of correction, waivers and future dates are `false`. |
| `standard_survey` | `true`/`false` | `Standard Deficiency` = `Y`: written on the home's regular (standard) inspection. A row can be both standard and complaint (3 E0041/E0015 rows, 8 of all 11,311). |
| `complaint_survey` | `true`/`false` | `Complaint Deficiency` = `Y`: written while investigating a complaint (36 of the 2,030 E0041/E0015 rows, 143 of all 11,311). |
| `description` | text | `Deficiency Description`, unchanged CMS text (may contain commas and quotes; the CSV quotes them). |
| `cms_release` | date | `2026-12-02`. |

## Exposure file columns (past storms)

`GET /research/dataset/exposure?format=csv` (or `json`): **one row per home per saved storm**, Uri (Feb 2021) and Elliott (Dec 2022): 14,681 homes x 2 = 29,362 rows, sorted by storm, then `ccn`. It joins to the homes file on `ccn`. The rules for alert level, hours and which county a home sits in are in `docs/EXPOSURE.md`; the outage rules are in `docs/EAGLEI.md`.

Read this before using it:
- **Citations are today's.** The cited flags come from the CMS release in `cms_release`, laid over a 2021 or 2022 storm. They are not what inspectors knew then.
- **Empty is not zero.** An empty outage cell means the number is not known (EAGLE-I has no row for that county, or no customer total). The file never writes 0 for it. `outage_status` says which case it is. `county_customer_hours_out` adds up only the rows EAGLE-I lists, so it is a floor.
- **Hours are counts of 6-hour snapshots**, so they can be off by up to 6 hours. All times are UTC.
- A home in Connecticut or Alaska that could not be placed honestly in a replay county has empty alert and outage cells (`outage_status` = "home not placed in a replay county").
- Outage data: EAGLE-I, Brelsford et al. 2024 (doi 10.1038/s41597-024-03095-5; data doi 10.6084/m9.figshare.24237376, CC BY 4.0). Alerts: NWS saved snapshots.

| Column | Type | Rule |
| --- | --- | --- |
| `storm` | text | Saved past storm: uri-2021 (Feb 13 to 20, 2021) or elliott-2022 (Dec 21 to 26, 2022). |
| `ccn` | text | CMS Certification Number of the home. Joins to the homes file. |
| `state` | text | Two-letter state or territory code. |
| `county_fips` | text | 5-digit county code CMS gives the home (today's code). |
| `replay_county_fips` | text | County code of the replay map the home was placed in (Connecticut old counties, Alaska 02261). Empty if the home could not be placed honestly. |
| `nws_zone` | text | NWS public forecast zone the home's CMS point sits in today (for example TXZ123). Empty if it could not be placed. The saved storm alerts are county-level, so the zone does not change exposure. |
| `alert_level` | text | Highest NWS alert level the home's county was under at any snapshot: warning, watch or advisory; 'none' if it never had one. A county that had an alert only between two 6-hour snapshots still gets its level (read from the storm's whole-storm list). Empty if the home could not be placed. |
| `highest_alert` | text | The alert name at that level that lasted the most snapshots, for example 'Winter Storm Warning'. Empty if none. |
| `hours_under_warning` | whole number | Snapshots under any warning x 6. A count of 6-hour snapshots, so it can be off by up to 6 hours. Empty if the home could not be placed, or if its county had an alert only between two snapshots (27 counties in Uri): then the level is known but the hours are not. |
| `hours_under_any_alert` | whole number | Same, for any alert (advisory, watch or warning). Empty in the same two cases. |
| `first_alert_utc` | UTC date and time | First snapshot (UTC) with any alert in the county. Empty if none. |
| `last_alert_utc` | UTC date and time | Last snapshot (UTC) with any alert in the county. The alert may have ended up to 6 hours later. Empty if none. |
| `outage_status` | text | 'rows listed' = EAGLE-I has 15-minute rows for the county in the storm window. 'no row listed (zero out or a gap)' = it has none, and the file cannot tell which. 'no outage file for this storm' or 'home not placed in a replay county' otherwise. The outage columns are empty unless this says 'rows listed'. |
| `county_peak_outage_pct` | number | Worst 15-minute customers-out count in the county divided by the customers EAGLE-I models for it, in percent, cut (not rounded) to 1 decimal. Can be above 100: in some counties more customers were listed out than the model says exist. Empty if there is no row or no customer total. |
| `county_peak_customers_out` | whole number | Worst 15-minute customers-out count in the county in the storm window. |
| `county_customer_hours_out` | whole number | Sum of customers out x 0.25 hours over the county's listed rows. A floor: missing rows are not counted as zero or filled in (see outage_rows_listed). |
| `outage_rows_listed` | whole number | How many 15-minute rows the county has in the storm window. |
| `outage_rows_expected` | whole number | How many 15-minute rows the window has room for. Fewer listed than expected = some missing. |
| `cited` | true / false | true if the home is cited for E0041 or E0015 in the CMS window (today's citations, not what inspectors knew then). |
| `cited_e0041` | true / false | true if cited for E0041 (emergency power). |
| `cited_e0015` | true / false | true if cited for E0015 (heat and power plan). |
| `any_power_heat_citation` | true / false | true if the home has any power or heat citation in the window, including generator tests. |
| `cms_release` | date | CMS data release the citation columns come from. |

## Checks you can repeat

- Row counts: homes 14,681; citations 11,311; cited homes 1,637; any power or heat citation 6,919; citations with no correction date 65. Pinned by `tests/research/dataset.test.ts`.
- Validation against Medicare Care Compare and the raw CMS files, with denominators: `lib/research/validation.ts`
  (for example 203 of 203 power citations matched across 130 homes looked up, 101 of them with citations; 10 of 10 homes with none). Care Compare is also CMS data, so this checks our reading and joining, not CMS's inspections.
- Audit of every raw row: `npm run data:audit -- 2026-12-02`. Raw spot check: `scripts/verify-raw.py`.

## How to reproduce

Start from the three CMS files below, run the pipeline, and the CSV you download from `/research/dataset` is rebuilt from them. Check each input with `shasum -a 256` first; if a hash differs, CMS changed the file and your numbers can differ.

| Input | Where it comes from | SHA-256 |
| --- | --- | --- |
| Provider Information (`4pq5-n9py`, 14,681 rows) | https://data.cms.gov/provider-data/sites/default/files/resources/9922f04cf94ba3989edb593db05b27b8_1795025715/NH_ProviderInfo_Nov2026.csv | `7f7cbd6fb5a100d56e51bfd771c6ad8282aaebfb4e750c2d415239a64c12a69d` |
| Fire Safety Citations (`ifjz-ge4w`, 200,112 rows) | https://data.cms.gov/provider-data/sites/default/files/resources/0001411ef4695994d165b35117cd14c3_1795025711/NH_FireSafetyCitations_Nov2026.csv | `dc8e315c0c4b967dde5a682696ab31bc65ea6c363578baef242b807cd911fba9` |
| Health Citations (`r5ix-sfxw`, 418,221 rows) | https://data.cms.gov/provider-data/sites/default/files/resources/605fbe37c48be0436ffe91deb5749b69_1795025712/NH_HealthCitations_Nov2026.csv | `3453fd86feb6dd016a177f68978c72ec43566ec60df6ce70ca4c7ad024785b35` |
| NBER SSA-FIPS county crosswalk (`ssa_fips_state_county_2026.csv`) | https://data.nber.org/ssa-fips-state-county-crosswalk/2026/ssa_fips_state_county_2026.csv | `8c2c6ec03a355a6c53a641bea893c40299c49aca046f953b68cc312013f2207d` |
| US Census county list (`national_county2020.txt`) | https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt | `9f6e5f6eb6ac2f5e9a36d5fd01dec77991bddc75118f748a069441a4782970d6` |

The three CMS hashes are the ones in `public-data/meta.json`; the two county-file hashes are of the copies we used (CMS and NBER can replace a file in place, so a later download may differ).

1. `npm install`
2. `npm run data:refresh -- --force` downloads the CMS files for the current release into `~/Hackathons/_data/lightson/raw/<release>/` (or the folder in `DATA_DIR`), checks them, and rebuilds `public-data/`. To rebuild from files you already have, run `npm run data:publish -- 2026-12-02 <Census county file> <NBER CSV> <fresh output directory>` instead (see `docs/DATA-NOTES.md`).
3. `npx vite-node --script scripts/covariates.ts` rebuilds `public-data/covariates.json` (ownership, chain, urban, standard-survey count) from the saved Provider Information file.
4. `npm run data:verify` reads every output back and checks the counts.
5. `npm run dev`, then download `http://localhost:3000/research/dataset` and `http://localhost:3000/research/dataset/citations`. The row counts above are pinned by `tests/research/dataset.test.ts`.

Everything is deterministic: the same inputs give byte-identical files (apart from the JSON `generatedAt`).

## Known limits

- A citation says an inspector wrote it down. It does not say what happened to residents, and Lights On does not predict anything.
- States write up these rules differently (for example 9 states with 50 or more homes have zero cited homes), so a state-to-state gap can come from inspectors, not homes.
- The window is three years. Older inspections are not here.
- Resident counts and coordinates are CMS's. Some coordinates are approximate (26 homes sit up to 1.1 km outside their state on a coarse map).
- Connecticut: CMS still gives each Connecticut home one of the 8 old county codes, but Connecticut now uses 9 planning regions. `county_fips` holds the new planning-region code and `old_county_fips` holds the old county's code (Census 2010 FIPS). How the 190 Connecticut homes were matched to planning regions is in `docs/DATA-NOTES.md`.
- Missing in the data on purpose: phone numbers, administrators and owner names. Only the kind of owner (`ownership_type`) and the chain id are here.
- `avg_residents_per_day`, `ownership_*`, `in_chain`, `chain_*` and `urban` are CMS's own Provider Info fields. Nothing is estimated. They are there so a researcher can adjust for home size, ownership, chains and urban or rural setting.

## Versions

`2026-12-02.3` = CMS release date + column layout number. A new CMS release gives a new date (the next one is due 2027-01-27 per CMS). A column
added, removed, renamed or changed in meaning raises the layout number, and this file changes in the same commit. Old versions
stay in git history. The exposure file (Dec 18, 2026) is new and has its own layout 1; it did not change the homes or citations files. Layout 2 (Dec 18, 2026) added `ownership_type`, `ownership_group`, `in_chain`, `chain_id`, `chain_facilities` and `urban` to the homes file; the citations file did not change. Layout 3 (Dec 18, 2026) added `old_county_fips` and `standard_surveys_in_window` to the homes file and `correction_before_survey` and `correction_in_future` to the citations file; no existing column changed. Rows are sorted by `ccn` (homes) or `ccn` then newest `survey_date` (citations), so two downloads of one version are byte-identical apart from the JSON `generatedAt`.

## How to cite

Mellamputi, V. (2026). *Lights On dataset: nursing-home emergency power and heat citations, CMS release 2026-12-02* (version 2026-12-02.3) [Data set].
<https://lights-on-theta.vercel.app/research/dataset>

Please also cite CMS: Centers for Medicare & Medicaid Services, *Nursing Home Provider Information, Fire Safety Deficiencies and Health Deficiencies*
(release 2026-12-02), <https://data.cms.gov/provider-data/topics/nursing-homes>. County codes use the NBER SSA-FIPS crosswalk and the US Census county list.
The CMS files are public data; check CMS's terms for reuse before redistributing the originals.
