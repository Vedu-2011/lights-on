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
    what: "Homes where we list no power or heat citation: Care Compare also showed none inside the three-year window.",
    agreed: CARE_COMPARE.zeroCitationHomesConfirmed,
    of: CARE_COMPARE.zeroCitationHomesChecked,
    unit: "homes",
    date: CARE_COMPARE.date,
    source: CARE_COMPARE.source,
    limit: "Ten homes is a small sample for the 7,762 homes with no power or heat citation.",
  },
  {
    id: "app-vs-raw-40",
    what: "40 random homes (seed 20261206): the app's citations against the raw CMS files, on tag, survey date, correction date, corrected flag and CMS status.",
    agreed: 40,
    of: 40,
    unit: "homes",
    date: "2026-12-17",
    source: "docs/PROOF.md (40-home check); bench/generate-handcheck.py; tests/bench/handcheck.test.ts",
    limit: "21 of the 40 had a power or heat citation (44 distinct citations). Same CMS files on both sides.",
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
] as const;

/** Things we know about the data and did not fix. Plain words, for the dataset page and the dictionary. */
export const LIMITATIONS: readonly string[] = [
  "A citation is a reason to ask, not a prediction. The files say what inspectors wrote down, not what happened to residents.",
  "'None listed' means CMS lists no correction date. It does not mean the problem is still there.",
  "The window is three years (2023-12-02 through 2026-12-02), the span CMS publishes. Older inspections are not in the files.",
  "States write up these rules differently, so differences between states may come from inspectors, not from homes.",
  "Care Compare is not independent of the CMS files. Checking against it tests our code, not CMS's inspections.",
];
