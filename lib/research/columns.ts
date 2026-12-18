/**
 * The columns of the two research files, in file order. One table feeds the CSV header, the JSON "meta.columns"
 * list and the test that checks docs/DATA-DICTIONARY.md names every column. Change a column = change this table,
 * the dictionary and DATASET_SCHEMA_VERSION together.
 */
export type ColumnType = "string" | "integer" | "number" | "boolean" | "date" | "date-or-text";

export type Column = { name: string; type: ColumnType; description: string };

/** Bump when a column is added, removed, renamed or changes meaning. */
export const DATASET_SCHEMA_VERSION = 3;

/** The text written where CMS lists no correction date. It is not a date and says nothing about whether the work was done. */
export const NONE_LISTED = "none listed";

export const HOME_COLUMNS = [
  { name: "ccn", type: "string", description: "CMS Certification Number: the home's 6-character CMS ID." },
  { name: "state", type: "string", description: "Two-letter state or territory code." },
  { name: "county_fips", type: "string", description: "5-digit county FIPS code (state + county)." },
  { name: "old_county_fips", type: "string", description: "Connecticut only: FIPS code of the home's old county (09001 to 09015), from CMS's SSA county code. Empty in every other state. county_fips holds the new planning-region code (09110 to 09190) for these homes." },
  { name: "name", type: "string", description: "Provider name, as CMS lists it." },
  { name: "city", type: "string", description: "City or town, as CMS lists it." },
  { name: "zip", type: "string", description: "ZIP code, as CMS lists it." },
  { name: "latitude", type: "number", description: "Latitude in degrees, from CMS. Empty if CMS gives none." },
  { name: "longitude", type: "number", description: "Longitude in degrees, from CMS. Empty if CMS gives none." },
  { name: "certified_beds", type: "number", description: "Number of certified beds. Empty if CMS gives none." },
  { name: "avg_residents_per_day", type: "number", description: "Average residents per day (can be fractional). Empty if CMS gives none." },
  { name: "ownership_type", type: "string", description: "CMS 'Ownership Type', unchanged (for example 'For profit - Corporation'). Empty if the covariates file has no row for the home." },
  { name: "ownership_group", type: "string", description: "for-profit, non-profit or government: the first part of ownership_type." },
  { name: "in_chain", type: "boolean", description: "true if CMS gives the home a Chain ID (it is part of a nursing-home chain). false if CMS lists none." },
  { name: "chain_id", type: "string", description: "CMS 'Chain ID'. Empty if the home is not in a chain. Homes with the same chain_id share a chain." },
  { name: "chain_facilities", type: "integer", description: "CMS 'Number of Facilities in Chain' (all CMS-listed homes in the chain, so 2 or more). Empty if not in a chain." },
  { name: "urban", type: "boolean", description: "CMS 'Urban' flag: true = Y (urban), false = N (not urban, so rural). CMS does not say more about the rule in the file." },
  { name: "standard_surveys_in_window", type: "integer", description: "How many of the home's two standard-survey dates that CMS lists fall inside the window: 0, 1 or 2. CMS lists only two, so 2 means 2 or more. Homes inspected more often have more chances to be cited." },
  { name: "tags", type: "string", description: "Distinct power/heat tags among the home's citations in the window, sorted, joined with |. Empty if none." },
  { name: "cited", type: "boolean", description: "true if cited for E0041 (emergency power) or E0015 (heat and power plan) in the window. This is the headline 'cited' number." },
  { name: "rank_tier", type: "integer", description: "Call-list tier 1 to 5 (1 = cited, with a citation that has no correction date listed; 5 = no power or heat citation)." },
  { name: "power_heat_citation_count", type: "integer", description: "Number of power or heat citation rows for the home in the window (any of the six tags)." },
  { name: "inspection_days_with_citation", type: "integer", description: "Number of different survey days on which the home had at least one power or heat citation." },
  { name: "latest_citation_date", type: "date", description: "Survey date of the newest power or heat citation. Empty if none." },
  { name: "latest_citation_tag", type: "string", description: "Tag of that citation. If two share the date, E0041/E0015 first, then tag order. Empty if none." },
  { name: "latest_citation_correction_date", type: "date-or-text", description: "Correction date CMS lists for that citation, or the text 'none listed'. Empty if the home has no citation." },
  { name: "cms_release", type: "date", description: "CMS data release the row comes from." },
] as const satisfies readonly Column[];

export const CITATION_COLUMNS = [
  { name: "ccn", type: "string", description: "CMS Certification Number of the home. Joins to the homes file." },
  { name: "state", type: "string", description: "Two-letter state or territory code." },
  { name: "county_fips", type: "string", description: "5-digit county FIPS code of the home." },
  { name: "tag", type: "string", description: "CMS deficiency tag (E0041, E0015, K0918, K0911, K0916, or F0584 when the text is about heat or temperature)." },
  { name: "tag_label", type: "string", description: "Plain-word label for the tag, written for this project (not CMS wording)." },
  { name: "cited_tag", type: "boolean", description: "true if the tag is E0041 or E0015 (counts toward the headline 'cited' number)." },
  { name: "survey_date", type: "date", description: "Date of the inspection (survey) that wrote the citation." },
  { name: "inspection_cycle", type: "integer", description: "CMS inspection cycle number. 1 is the newest standard survey cycle." },
  { name: "scope_severity", type: "string", description: "CMS scope and severity letter, A to L." },
  { name: "correction_date", type: "date-or-text", description: "Correction date CMS lists, or the text 'none listed'. Not a statement about whether the work was done." },
  { name: "correction_before_survey", type: "boolean", description: "true if the correction date CMS lists is earlier than survey_date. CMS data as published; we did not change it. false if the date is on or after survey_date or none is listed." },
  { name: "correction_in_future", type: "boolean", description: "true if the correction date CMS lists is after cms_release (CMS lists a date that had not happened yet). false if the date is on or before the release or none is listed." },
  { name: "cms_correction_status", type: "string", description: "CMS 'Deficiency Corrected' text, unchanged." },
  { name: "listed_as_corrected", type: "boolean", description: "true if CMS status is 'Deficient, Provider has date of correction' and the date is on or before the release date." },
  { name: "standard_survey", type: "boolean", description: "true if CMS marks it a standard deficiency." },
  { name: "complaint_survey", type: "boolean", description: "true if CMS marks it a complaint deficiency." },
  { name: "description", type: "string", description: "CMS deficiency description text, unchanged." },
  { name: "cms_release", type: "date", description: "CMS data release the row comes from." },
] as const satisfies readonly Column[];

export type HomeRow = {
  ccn: string;
  state: string;
  county_fips: string;
  old_county_fips: string;
  name: string;
  city: string;
  zip: string;
  latitude: number | null;
  longitude: number | null;
  certified_beds: number | null;
  avg_residents_per_day: number | null;
  ownership_type: string;
  ownership_group: string;
  in_chain: boolean | null;
  chain_id: string;
  chain_facilities: number | null;
  urban: boolean | null;
  standard_surveys_in_window: number | null;
  tags: string;
  cited: boolean;
  rank_tier: number;
  power_heat_citation_count: number;
  inspection_days_with_citation: number;
  latest_citation_date: string | null;
  latest_citation_tag: string | null;
  latest_citation_correction_date: string | null;
  cms_release: string;
};

export type CitationRow = {
  ccn: string;
  state: string;
  county_fips: string;
  tag: string;
  tag_label: string;
  cited_tag: boolean;
  survey_date: string;
  inspection_cycle: number;
  scope_severity: string;
  correction_date: string;
  correction_before_survey: boolean;
  correction_in_future: boolean;
  cms_correction_status: string;
  listed_as_corrected: boolean;
  standard_survey: boolean;
  complaint_survey: boolean;
  description: string;
  cms_release: string;
};
