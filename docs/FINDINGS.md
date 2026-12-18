# Findings from the CMS data

CMS release 2026-12-02. Made by `npx vite-node --script scripts/findings.ts`; re-computed from the raw CMS files by `python3 scripts/verify-findings.py` (a second, separate script). The numbers below are copied from `public-data/findings.json`, never typed by hand.

A citation says a federal inspector wrote it up. It does not say anyone was harmed.

## How the words are used

- Cited = CMS lists the home with tag E0041 (emergency and standby power) or E0015 (planning for staff and patients in an emergency) on a survey from 2023-12-02 through 2026-12-02.
- Separate inspections = different survey dates (days an inspector visited). The count by CMS inspection round is in the note under finding 1.
- No correction date listed = the CMS Correction Date column is blank. It is not the same as still not fixed.
- Winter county = the storm replay lists 3 or more different alert names for it.
- All numbers come from the CMS nursing-home files only. No outside numbers.

## 1. Cited more than once  ⭐ one of the 2 strongest

**240 nursing homes were cited for emergency power or emergency planning (tags E0041 or E0015) on two or more different inspection days in the last three years, so a citation like that came up again.**

Careful: That is 14.7% of the 1,637 cited homes. A citation says an inspector wrote it up; it does not say anyone was hurt. The two tags can be mixed: E0041 on one day and E0015 on another counts. Counting CMS inspection rounds instead of days, 238 cited homes were cited in two or more rounds, and 236 homes are in both counts. 19 homes were cited on three or more days. Most repeats are in Indiana (43), California (36), Illinois (32), and Nevada (29).

Exact query:

```sql
SELECT COUNT(*) FROM homes h WHERE (SELECT COUNT(DISTINCT c.survey_date) FROM citations c WHERE c.ccn = h.ccn AND c.tag IN ('E0041', 'E0015') AND c.survey_date BETWEEN '2023-12-02' AND '2026-12-02') >= 2;
```

## 2. Where the citations are  ⭐ one of the 2 strongest

**In Nevada, 46 of 65 nursing homes (70.8%) were cited for emergency power or emergency planning (tags E0041 or E0015), but in Connecticut, Mississippi, North Carolina, North Dakota, New Hampshire, Oklahoma, Rhode Island, Utah, and West Virginia (9 states with 50+ homes) not one home was.**

Careful: Across the country 11.2% of homes (1,637 of 14,681) were cited. A gap this big may come from how each state's inspectors write up these rules, not only from how ready the homes are. This data cannot tell which. 13 places had zero cited homes (CT, DC, DE, GU, MS, NC, ND, NH, OK, RI, UT, VT, WV). The sentence only names states with 50+ homes. No Census population file was in the project data, so there is no homes-per-10,000-people number.

Exact query:

```sql
SELECT h.state, COUNT(*) AS homes, COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM citations c WHERE c.ccn = h.ccn AND c.tag IN ('E0041', 'E0015') AND c.survey_date BETWEEN '2023-12-02' AND '2026-12-02')) AS cited FROM homes h GROUP BY h.state ORDER BY cited * 1.0 / COUNT(*) DESC;
```

## 3. No correction date listed

**6 nursing homes were cited for emergency power or emergency planning (tags E0041 or E0015) and CMS lists no correction date for it; 62 homes have some power or heat citation (including generator tests) with no correction date listed.**

Careful: "No correction date listed" is not the same as "still not fixed". It only means the date column is blank in the CMS file, and a recent inspection may not have a date yet. E0041/E0015 homes are in Hawaii, Minnesota, Missouri, Nebraska, New York, and Texas. The 62-home count (any power or heat citation) is in 20 states; the biggest are New York (8), Minnesota (7), Illinois (6), and North Carolina (6). Counts only, no home names.

Exact query:

```sql
SELECT COUNT(DISTINCT c.ccn) FROM citations c WHERE c.tag IN ('E0041', 'E0015') AND c.correction_date IS NULL AND c.survey_date BETWEEN '2023-12-02' AND '2026-12-02';  (any power or heat citation: drop the tag filter and keep the other two conditions)
```

## 4. Homes in counties with 3 or more kinds of winter alerts

**In the Winter Storm Elliott replay, 5,647 nursing homes were in counties with 3 or more kinds of winter alerts, and 12.8% of them were cited for E0041 or E0015, which is a bit higher than the 10.1% of homes everywhere else (different states, so not a cause).**

Careful: 724 of 5,647 homes in 1,460 winter counties, against 913 of 9,034 elsewhere. The alerts do not cause the citations. They are only two lists put side by side, and the two groups are different states. Counting any power or heat citation (including generator tests), it is 48.4% in the winter counties and 46.3% elsewhere. "Kinds of alerts" means different alert names the replay lists for a county (like Wind Chill Warning and Winter Storm Warning).

Exact query:

```sql
SELECT COUNT(*) AS homes, COUNT(*) FILTER (WHERE cited) AS cited FROM homes h JOIN replay_counties r ON r.fips = replay_county(h) WHERE r.replay = 'elliott-2022' AND CARDINALITY(r.events) >= 3;  (events = public-data/storms/elliott-2022.json counties[].events)
```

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

## How serious the citations were, and how they were found

Counts are citation rows, not homes. CMS release 2026-12-02, surveys from 2023-12-02 through 2026-12-02.

| Which rows | Rows | By CMS letter | Letter F | Letter G or higher | Complaint-driven |
| --- | ---: | --- | ---: | ---: | ---: |
| E0041 or E0015 (the headline "cited") | 2,030 | C 280, D 185, E 147, F 1,415, G 1, K 1, L 1 | 1,415 (69.7%) | 3 | 36 (1.8%) |
| Any power or heat tag | 11,311 | B 12, C 672, D 1,613, E 1,160, F 7,846, G 1, J 2, K 1, L 4 | 7,846 (69.4%) | 8 | 143 (1.3%) |

**Of 2,030 E0041/E0015 citations, 1,415 are letter F and 3 are G or higher. 36 came from a complaint investigation (3 of them also marked standard).**

What the letters mean (CMS scope and severity grid): the letter has two parts, how many residents could be touched (one place, a pattern, or widespread) and how bad. F means widespread, no actual harm, but the inspector found it could cause more than minimal harm. G means one place, and actual harm happened. Letters G to I are actual harm; J to L are immediate jeopardy. Source: the CMS Provider Data Catalog data dictionary, https://data.cms.gov/provider-data/sites/default/files/data_dictionaries/nursing_home/NH_Data_Dictionary.pdf (field "Scope Severity Code").

Careful: a letter is the inspector's judgment on one day. Most power and heat citations are F, so F alone does not tell two homes apart. A complaint row was written during an investigation of a complaint; a standard row was written during the home's regular inspection.

Exact query:

```sql
SELECT c.scope_severity,
       COUNT(*) AS citations,
       SUM(c.complaint_survey) AS complaint_rows,
       SUM(c.standard_survey AND c.complaint_survey) AS both_rows
FROM citations c
WHERE c.tag IN ('E0041', 'E0015') AND c.survey_date BETWEEN '2023-12-02' AND '2026-12-02'
GROUP BY c.scope_severity ORDER BY c.scope_severity;
```

Run it on the `/research/dataset/citations?format=csv` file (columns `scope_severity`, `standard_survey`, `complaint_survey`). For all power and heat rows, drop the `tag` filter.

## State table (share of homes cited for E0041 or E0015)

| Rank | State | Homes | Cited | Share |
| ---: | --- | ---: | ---: | ---: |
| 1 | NV | 65 | 46 | 70.8% |
| 2 | WA | 193 | 93 | 48.2% |
| 3 | NE | 180 | 70 | 38.9% |
| 4 | IN | 507 | 177 | 34.9% |
| 5 | MA | 341 | 101 | 29.6% |
| 6 | IL | 663 | 166 | 25% |
| 7 | CA | 1,164 | 284 | 24.4% |
| 8 | ME | 78 | 19 | 24.4% |
| 9 | PR | 9 | 2 | 22.2% |
| 10 | AK | 20 | 4 | 20% |
| 11 | WY | 36 | 7 | 19.4% |
| 12 | MI | 422 | 77 | 18.2% |
| 13 | OR | 128 | 20 | 15.6% |
| 14 | MT | 62 | 9 | 14.5% |
| 15 | MO | 486 | 68 | 14% |
| 16 | SC | 187 | 20 | 10.7% |
| 17 | NY | 592 | 62 | 10.5% |
| 18 | AR | 221 | 23 | 10.4% |
| 19 | TN | 303 | 30 | 9.9% |
| 20 | MN | 336 | 30 | 8.9% |
| 21 | NJ | 348 | 30 | 8.6% |
| 22 | WI | 323 | 27 | 8.4% |
| 23 | KS | 297 | 23 | 7.7% |
| 24 | ID | 80 | 6 | 7.5% |
| 25 | NM | 68 | 5 | 7.4% |
| 26 | IA | 387 | 26 | 6.7% |
| 27 | OH | 924 | 60 | 6.5% |
| 28 | PA | 656 | 37 | 5.6% |
| 29 | AZ | 140 | 7 | 5% |
| 30 | FL | 694 | 34 | 4.9% |
| 31 | HI | 43 | 2 | 4.7% |
| 32 | TX | 1,177 | 48 | 4.1% |
| 33 | CO | 210 | 7 | 3.3% |
| 34 | MD | 221 | 5 | 2.3% |
| 35 | SD | 96 | 2 | 2.1% |
| 36 | VA | 289 | 5 | 1.7% |
| 37 | GA | 355 | 2 | 0.6% |
| 38 | AL | 224 | 1 | 0.4% |
| 39 | LA | 265 | 1 | 0.4% |
| 40 | KY | 266 | 1 | 0.4% |
| 41 | CT | 190 | 0 | 0% |
| 41 | DC | 16 | 0 | 0% |
| 41 | DE | 44 | 0 | 0% |
| 41 | GU | 1 | 0 | 0% |
| 41 | MS | 202 | 0 | 0% |
| 41 | NC | 418 | 0 | 0% |
| 41 | ND | 72 | 0 | 0% |
| 41 | NH | 73 | 0 | 0% |
| 41 | OK | 285 | 0 | 0% |
| 41 | RI | 71 | 0 | 0% |
| 41 | UT | 97 | 0 | 0% |
| 41 | VT | 33 | 0 | 0% |
| 41 | WV | 123 | 0 | 0% |

## Repeat homes by state (cited on 2+ inspection days)

| State | Homes |
| --- | ---: |
| IN | 43 |
| CA | 36 |
| IL | 32 |
| NV | 29 |
| WA | 22 |
| NE | 16 |
| MO | 15 |
| MA | 10 |
| TX | 7 |
| MI | 6 |
| NY | 6 |
| AR | 2 |
| NJ | 2 |
| OH | 2 |
| PA | 2 |
| SC | 2 |
| AK | 1 |
| FL | 1 |
| ID | 1 |
| KS | 1 |
| ME | 1 |
| MN | 1 |
| PR | 1 |
| WY | 1 |

## No correction date listed, by state (counts only)

| State | E0041/E0015 homes | Any power or heat citation homes |
| --- | ---: | ---: |
| NY | 1 | 8 |
| MN | 1 | 7 |
| IL | 0 | 6 |
| NC | 0 | 6 |
| CA | 0 | 5 |
| TX | 1 | 4 |
| WI | 0 | 4 |
| HI | 1 | 3 |
| KS | 0 | 3 |
| MO | 1 | 3 |
| CO | 0 | 2 |
| FL | 0 | 2 |
| IN | 0 | 2 |
| AL | 0 | 1 |
| CT | 0 | 1 |
| MD | 0 | 1 |
| MI | 0 | 1 |
| NE | 1 | 1 |
| OH | 0 | 1 |
| PA | 0 | 1 |
