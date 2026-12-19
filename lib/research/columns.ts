/**
 * The columns of the two research files, in file order. One table feeds the CSV header, the JSON "meta.columns"
 * list and the test that checks docs/DATA-DICTIONARY.md names every column. Change a column = change this table,
 * the dictionary and DATASET_SCHEMA_VERSION together.
 */
export type ColumnType = "string" | "integer" | "number" | "boolean" | "date" | "datetime" | "date-or-text";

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
  { name: "cited", type: "boolean", description: "true if cited for E0041 (emergency power) or E0015 (emergency supplies plan) in the window. This is the headline 'cited' number." },
  { name: "rank_tier", type: "integer", description: "Call-list tier 1 to 5 (1 = cited, with a citation that has no correction date listed; 5 = no power or emergency-supply citation)." },
  { name: "power_heat_citation_count", type: "integer", description: "Number of power or emergency-supply citation rows for the home in the window (any of the six tags)." },
  { name: "inspection_days_with_citation", type: "integer", description: "Number of different survey days on which the home had at least one power or emergency-supply citation." },
  { name: "latest_citation_date", type: "date", description: "Survey date of the newest power or emergency-supply citation. Empty if none." },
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

/** Past storms that have a row set in the exposure file (the replays with saved snapshots). */
export const EXPOSURE_STORMS = ["uri-2021", "elliott-2022"] as const;
export type ExposureStorm = (typeof EXPOSURE_STORMS)[number];

/** Written where a home has a row but the number is not known. Blank cells are used for unknown numbers; this text is for the status column. */
export const OUTAGE_STATUS = {
  listed: "rows listed",
  noRow: "no row listed (zero out or a gap)",
  noFile: "no outage file for this storm",
  unplaced: "home not placed in a replay county",
} as const;

/** The exposure file: one row per home per storm. Layout 1 (Dec 18, 2026). Rules: docs/EXPOSURE.md. */
export const EXPOSURE_COLUMNS = [
  { name: "storm", type: "string", description: "Saved past storm: uri-2021 (Feb 13 to 20, 2021) or elliott-2022 (Dec 21 to 26, 2022)." },
  { name: "ccn", type: "string", description: "CMS Certification Number of the home. Joins to the homes file." },
  { name: "state", type: "string", description: "Two-letter state or territory code." },
  { name: "county_fips", type: "string", description: "5-digit county code CMS gives the home (today's code)." },
  { name: "replay_county_fips", type: "string", description: "County code of the replay map the home was placed in (Connecticut old counties, Alaska 02261). Empty if the home could not be placed honestly." },
  { name: "nws_zone", type: "string", description: "NWS public forecast zone the home's CMS point sits in today (for example TXZ123). Empty if it could not be placed. The saved storm alerts are county-level, so the zone does not change exposure." },
  { name: "alert_level", type: "string", description: "Highest NWS alert level the home's county was under at any snapshot: warning, watch or advisory; 'none' if it never had one. A county that had an alert only between two 6-hour snapshots still gets its level (read from the storm's whole-storm list). Empty if the home could not be placed." },
  { name: "highest_alert", type: "string", description: "The alert name at that level that lasted the most snapshots, for example 'Winter Storm Warning'. Empty if none." },
  { name: "hours_under_warning", type: "integer", description: "Snapshots under any warning x 6. A count of 6-hour snapshots, so it can be off by up to 6 hours. Empty if the home could not be placed, or if its county had an alert only between two snapshots (27 counties in Uri): then the level is known but the hours are not." },
  { name: "hours_under_any_alert", type: "integer", description: "Same, for any alert (advisory, watch or warning). Empty in the same two cases." },
  { name: "first_alert_utc", type: "datetime", description: "First snapshot (UTC) with any alert in the county. Empty if none." },
  { name: "last_alert_utc", type: "datetime", description: "Last snapshot (UTC) with any alert in the county. The alert may have ended up to 6 hours later. Empty if none." },
  { name: "outage_status", type: "string", description: "'rows listed' = EAGLE-I has 15-minute rows for the county in the storm window. 'no row listed (zero out or a gap)' = it has none, and the file cannot tell which. 'no outage file for this storm' or 'home not placed in a replay county' otherwise. The outage columns are empty unless this says 'rows listed'." },
  { name: "county_peak_outage_pct", type: "number", description: "Worst 15-minute customers-out count in the county divided by the customers EAGLE-I models for it, in percent, cut (not rounded) to 1 decimal. Can be above 100: in some counties more customers were listed out than the model says exist. Empty if there is no row or no customer total." },
  { name: "county_peak_customers_out", type: "integer", description: "Worst 15-minute customers-out count in the county in the storm window." },
  { name: "county_customer_hours_out", type: "integer", description: "Sum of customers out x 0.25 hours over the county's listed rows. A floor: missing rows are not counted as zero or filled in (see outage_rows_listed)." },
  { name: "outage_rows_listed", type: "integer", description: "How many 15-minute rows the county has in the storm window." },
  { name: "outage_rows_expected", type: "integer", description: "How many 15-minute rows the window has room for. Fewer listed than expected = some missing." },
  { name: "cited", type: "boolean", description: "true if the home is cited for E0041 or E0015 in the CMS window (today's citations, not what inspectors knew then)." },
  { name: "cited_e0041", type: "boolean", description: "true if cited for E0041 (emergency power)." },
  { name: "cited_e0015", type: "boolean", description: "true if cited for E0015 (heat and power plan)." },
  { name: "any_power_heat_citation", type: "boolean", description: "true if the home has any power or heat citation in the window, including generator tests." },
  { name: "cms_release", type: "date", description: "CMS data release the citation columns come from." },
] as const satisfies readonly Column[];

export type ExposureRow = {
  storm: string;
  ccn: string;
  state: string;
  county_fips: string;
  replay_county_fips: string;
  nws_zone: string;
  alert_level: string;
  highest_alert: string;
  hours_under_warning: number | null;
  hours_under_any_alert: number | null;
  first_alert_utc: string | null;
  last_alert_utc: string | null;
  outage_status: string;
  county_peak_outage_pct: number | null;
  county_peak_customers_out: number | null;
  county_customer_hours_out: number | null;
  outage_rows_listed: number | null;
  outage_rows_expected: number | null;
  cited: boolean;
  cited_e0041: boolean;
  cited_e0015: boolean;
  any_power_heat_citation: boolean;
  cms_release: string;
};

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
