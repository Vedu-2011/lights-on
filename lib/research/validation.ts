/**
 * Every validation number the project has actually measured, with its denominator, date and where to re-check it.
 * Nothing here is estimated. If a number changes, change it here, in the method page and in docs/DATA-DICTIONARY.md together.
 * tests/research/validation.test.ts recomputes the Care Compare numbers from public-data/proof/handcheck-all-citations.csv.
 */
export type Check = {
  id: string;
  /** What was compared, in one plain sentence. */
  what: string;
  /** Items that agreed. */
  agreed: number;
  /** Items compared (the denominator). */
  of: number;
  /** What one item is ("citations", "homes", ...). */
  unit: string;
  /** Day the check was run (Pacific). */
  date: string;
  /** How to repeat it, or where the numbers live. */
  source: string;
  /** What the check does NOT show. */
  limit: string;
  /** Random seed, when the items were a random sample. */
  seed?: number;
  /** What went wrong, in plain words ("0 wrongly marked, 0 missed"). */
  misses?: string;
  /** True when every item was counted (not a sample), so no sampling interval applies. */
  complete?: boolean;
};

/** Medicare Care Compare, read by a script (not by hand), against our citations. Care Compare said "Data last updated: December 2, 2026". */
export const CARE_COMPARE = {
  date: "2026-12-17",
  homesLookedUp: 130,
  rounds: [
    { id: "r1", homes: 40, citationsMatched: 44, citationsChecked: 44, how: "40 random homes, seed 20261206" },
    { id: "r3", homes: 20, citationsMatched: 55, citationsChecked: 55, how: "20 homes in counties under a winter alert on Dec 17" },
    { id: "r4", homes: 70, citationsMatched: 104, citationsChecked: 104, how: "60 random homes (seed 20261218) plus 10 homes with no power citation here" },
  ],
  citationsMatched: 203,
  citationsChecked: 203,
  homesWithCitations: 101,
  zeroCitationHomesConfirmed: 10,
  zeroCitationHomesChecked: 10,
  olderRowsOnPage: 55,
  missingInWindow: 0,
  source: "public-data/proof/handcheck-all-citations.csv; docs/PROOF.md (40-home check); docs/FACTS.md",
  limit:
    "A match means the same words, survey date and correction date. Care Compare shows text, not tag numbers, so tags were matched by text and date. 100 of the 130 homes were random; 20 were picked because they sat under a winter alert and 10 because we list no power citation for them. The heat tag F0584 was not checked there. Both sides come from CMS, so this checks our reading and joining of the files, not CMS's inspections.",
} as const;

/**
 * hs6 VALIDATION-2 (Dec 17, 2026, about 8:00-8:50 PM PT; live alert feed Dec 18 04:29 UTC). The raw run notes and scripts
 * are kept with hs6's scratch work outside the repo; the same numbers are in README.md (Validation table) and
 * docs/DEVPOST.md ("The county each home gets", "Inside the warning area").
 */
const VALIDATION_2_FILE = "README.md (Research, check table); docs/DEVPOST.md (Research: how I checked it)";
const VALIDATION_2: Check[] = [
  {
    id: "census-county",
    what: "Random homes: the county I give each home against the U.S. Census Bureau's own county for its street address (or, when the address could not be placed, for its CMS map pin)",
    agreed: 99,
    of: 100,
    unit: "homes",
    date: "2026-12-17",
    seed: 20261217,
    misses:
      "1 miss: CMS's own county field names one Georgia county while the address and the map pin are both in the next county over. I copy CMS's county, so this is CMS's mismatch carried through, not a join error.",
    limit:
      "The Census placed 90 of the 100 addresses and agreed on 89; the other 10 agree by map pin (10 of 10). No Connecticut home was in the sample. The Census is a second opinion, not the truth.",
    source: VALIDATION_2_FILE,
  },
  {
    id: "alert-inside",
    what: "Homes my code marks as inside the warning area on 4 real Weather Service alerts (3 live on Dec 17, 1 from Dec 15), checked again by a separate test that places all 14,681 homes against each alert's own zone shapes",
    agreed: 115,
    of: 115,
    unit: "homes",
    date: "2026-12-17",
    misses:
      "0 wrongly marked inside, 0 missed. A plain county rule would have marked 344 homes; 229 of those (67%) are outside every zone the alerts name.",
    limit:
      "It shows my code matches the Weather Service's zone shapes. It does not show that a zone is the exact ground where power fails. One alert (Washington Cascades) had no homes inside; the code correctly marked none of the 100 homes in its counties.",
    source: VALIDATION_2_FILE,
  },
  {
    id: "alert-points",
    what: "Homes in those 4 alerts' counties: the Weather Service's own point lookup of each home's forecast zone against the zone I stored",
    agreed: 344,
    of: 344,
    unit: "homes",
    date: "2026-12-17",
    misses: "0 lookups failed.",
    limit: "My zone file is the Weather Service's April 16, 2026 release; the lookup used today's zones.",
    source: VALIDATION_2_FILE,
  },
];

/**
 * hs6 VALIDATION-3 (Dec 18, 2026). Scripts in hs6's scratch folder (v3/within_state.py, v3/threats.py), run on the raw CMS
 * CSVs of release 2026-12-02 after checking their SHA-256 against raw/2026-12-02/meta.json.
 */
const VALIDATION_3_FILE = "docs/METHOD-LIMITS.md (items 3, 4, 6, 7); docs/DATA-NOTES.md (Closed or terminated homes)";
const VALIDATION_3: Check[] = [
  {
    id: "winter-split-rebuild",
    complete: true,
    what: "The winter-county split rebuilt from the raw CMS files by a separate script: homes and cited homes in winter counties and elsewhere (724 of 5,647 and 913 of 9,034)",
    agreed: 4,
    of: 4,
    unit: "counts",
    date: "2026-12-18",
    misses: "All four counts came out exactly the same, so the inside-each-state comparison starts from the numbers the site shows.",
    limit: "It checks the counting, not the winter-county list itself, which comes from the Winter Storm Elliott replay file.",
    source: VALIDATION_3_FILE,
  },
  {
    id: "health-ccns-in-provider",
    complete: true,
    what: "Different CMS numbers (CCNs) in the health citation file that are also in the provider file",
    agreed: 14620,
    of: 14620,
    unit: "CCNs",
    date: "2026-12-18",
    misses: "0 missing, and 0 rows whose state disagrees with the provider file.",
    limit: "CMS publishes citations only for homes open today, so closed homes are already gone. This cannot count them.",
    source: VALIDATION_3_FILE,
  },
  {
    id: "fire-ccns-in-provider",
    complete: true,
    what: "Different CMS numbers (CCNs) in the fire-safety citation file, where E0041 and E0015 are written, that are also in the provider file",
    agreed: 13904,
    of: 13904,
    unit: "CCNs",
    date: "2026-12-18",
    misses: "0 missing, and 0 rows whose state disagrees with the provider file.",
    limit: "Same as above: homes that closed or changed their CMS number were dropped by CMS before this site saw the data.",
    source: VALIDATION_3_FILE,
  },
];

export const CHECKS: readonly Check[] = [
  {
    id: "care-compare-citations",
    what: "Our power and generator citations (E0015, E0041, K0911, K0916, K0918) against Medicare Care Compare pages for 130 homes.",
    agreed: CARE_COMPARE.citationsMatched,
    of: CARE_COMPARE.citationsChecked,
    unit: "citations",
    date: CARE_COMPARE.date,
    source: CARE_COMPARE.source,
    limit: CARE_COMPARE.limit,
  },
  {
    id: "care-compare-zero",
    what: "Homes where we list no power or emergency-supply citation: Care Compare also showed none inside the three-year window.",
    agreed: CARE_COMPARE.zeroCitationHomesConfirmed,
    of: CARE_COMPARE.zeroCitationHomesChecked,
    unit: "homes",
    date: CARE_COMPARE.date,
    source: CARE_COMPARE.source,
    limit: "Ten homes is a small sample for the 7,762 homes with no power or emergency-supply citation.",
  },
  {
    id: "app-vs-raw-40",
    what: "40 random homes (seed 20261206): the app's citations against the raw CMS files, on tag, survey date, correction date, corrected flag and CMS status.",
    agreed: 40,
    of: 40,
    unit: "homes",
    date: "2026-12-17",
    source: "docs/PROOF.md (40-home check); bench/generate-handcheck.py; tests/bench/handcheck.test.ts",
    limit: "21 of the 40 had a power or emergency-supply citation (44 distinct citations). Same CMS files on both sides.",
  },
  {
    id: "raw-spot-check",
    what: "10 random homes (seed 20261218): provider fields and all 7 qualifying citation rows against the raw CMS CSVs.",
    agreed: 10,
    of: 10,
    unit: "homes",
    date: "2026-12-17",
    source: "scripts/verify-raw.py 20261218 (docs/DATA-NOTES.md, Raw spot check)",
    limit: "The same script also re-derives the national totals from the raw files for all 53 state and territory entries.",
  },
  {
    id: "county-join",
    what: "Homes matched to a county.",
    agreed: 14681,
    of: 14681,
    unit: "homes",
    date: "2026-12-17",
    source: "public-data/meta.json (counts.missingCounty = 0; countyMatches: 14,481 by SSA code, 10 by name, 190 by Connecticut planning region)",
    limit: "A match means a county code was found. It does not check that CMS's county is the right one for the building.",
  },
  {
    id: "nws-zone-points",
    what: "30 homes (25 random, 5 in King County, WA): the forecast zone from api.weather.gov/points against our zone file.",
    agreed: 30,
    of: 30,
    unit: "homes",
    date: "2026-12-17",
    source: "docs/PROOF.md (Inside the warning area); lib/geo/home-zones.json",
    limit: "14,327 of 14,681 homes were placed in a zone. The other 354 stay on the county rule and were not checked.",
  },
  {
    id: "nws-county-only",
    what: "10 random homes we call 'county only' (same county, outside the warning area): NWS's zone for the home is also not in the alert's zones.",
    agreed: 10,
    of: 10,
    unit: "homes",
    date: "2026-12-17",
    source: "docs/PROOF.md (Inside the warning area)",
    limit: "Tonight's alerts only; the answer changes with every NWS update.",
  },
  ...VALIDATION_2,
  ...VALIDATION_3,
] as const;

/** Things we know about the data and did not fix. Plain words, for the dataset page and the dictionary. */
export const LIMITATIONS: readonly string[] = [
  "A citation is a reason to ask, not a prediction. The files say what inspectors wrote down, not what happened to residents.",
  "'None listed' means CMS lists no correction date. It does not mean the problem is still there.",
  "The window is three years (2023-12-02 through 2026-12-02), the span CMS publishes. Older inspections are not in the files.",
  "States write up these rules differently, so differences between states may come from inspectors, not from homes.",
  "Care Compare is not independent of the CMS files. Checking against it tests our code, not CMS's inspections.",
];
