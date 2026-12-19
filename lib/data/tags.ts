/**
 * Plain words for each CMS tag. The rule text itself always comes from the CMS file; these are
 * hand-written helpers (sources: docs/DATA-NOTES.md "What the CMS tags mean", hs2 prototype).
 */
/**
 * ONE label per tag, used by every page, the call list and the CSV (planner decision 4, Dec 17).
 * `label` is the only name a page shows for a tag. `countsInHeadline` = this tag alone makes a home "cited" (amber) and counted in the headline. K0918 and the other tags are false: shown, never counted.
 */
export type TagInfo = { label: string; about: string; countsInHeadline: boolean };

export const TAGS: Record<string, TagInfo> = {
  E0041: {
    label: "Emergency power",
    about: "having backup power that keeps lights, alarms and key equipment running when the grid goes down, and testing it on a schedule.",
    countsInHeadline: true,
  },
  E0015: {
    // CMS's own words for E0015: "Address subsistence needs for staff and patients" (docs/FACTS.md F5). Not a heat rule:
    // no heat-specific tag (F0584 heat) has any rows in the CMS file, so no label or headline says "heat" (JUDGES-PROF #3).
    label: "Emergency supplies plan",
    about: "a plan for the basic needs of staff and residents in an emergency, like food, water and supplies. CMS calls it \"Address subsistence needs for staff and patients.\"",
    countsInHeadline: true,
  },
  K0918: {
    label: "Generator testing",
    about: "the generator has to kick in within 10 seconds, and the home has to keep records of its monthly and yearly tests.",
    countsInHeadline: false,
  },
  K0911: {
    label: "Electrical wiring",
    about: "the building's wiring and electrical equipment have to be put in and kept up the way the fire safety code says.",
    countsInHeadline: false,
  },
  K0916: {
    label: "Generator alarm panel",
    about: "a battery-powered alarm panel, where staff can see it, that warns them when the generator has a problem.",
    countsInHeadline: false,
  },
  F0584: {
    label: "Comfortable temperature",
    about: "residents' right to a safe, clean, comfortable place to live, including a comfortable temperature.",
    countsInHeadline: false,
  },
};

const UNKNOWN_TAG: TagInfo = { label: "Power or supply rule", about: "", countsInHeadline: false };

export function tagInfo(tag: string): TagInfo {
  return TAGS[tag] ?? UNKNOWN_TAG;
}

/** The plain label for a tag code ("K0918" -> "Generator testing"). */
export function tagLabel(tag: string): string {
  return tagInfo(tag).label;
}

/** CMS scope/severity letters in plain words. */
export const SEVERITY: Record<string, string> = {
  A: "one place, no actual harm, could cause minimal harm",
  B: "a pattern, no actual harm, could cause minimal harm",
  C: "widespread, no actual harm, could cause minimal harm",
  D: "one place, no actual harm, could cause more than minimal harm",
  E: "a pattern, no actual harm, could cause more than minimal harm",
  F: "widespread, no actual harm, could cause more than minimal harm",
  G: "one place, actual harm",
  H: "a pattern, actual harm",
  I: "widespread, actual harm",
  J: "one place, residents' health or safety put in immediate jeopardy",
  K: "a pattern, residents' health or safety put in immediate jeopardy",
  L: "widespread, residents' health or safety put in immediate jeopardy",
};
