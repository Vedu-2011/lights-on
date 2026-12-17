/**
 * Plain words for each CMS tag. The rule text itself always comes from the CMS file; these are
 * hand-written helpers (sources: docs/DATA-NOTES.md "What the CMS tags mean", hs2 prototype).
 */
export type TagInfo = { name: string; short: string; about: string; lamp: boolean };

export const TAGS: Record<string, TagInfo> = {
  E0041: {
    name: "Emergency and standby power",
    short: "Emergency power",
    about: "having backup power that keeps lights, alarms and key equipment running when the grid goes down, and testing it on a schedule.",
    lamp: true,
  },
  E0015: {
    name: "Food, water, heat and power for them",
    short: "Heat and power for food and water",
    about: "a plan for food, water, medicine, and keeping the building warm or cool enough, including the power to run it.",
    lamp: true,
  },
  K0918: {
    name: "Generator starts within 10 seconds",
    short: "Generator testing",
    about: "the generator has to kick in fast, and the home has to keep records of its monthly and yearly tests.",
    lamp: false,
  },
  K0911: {
    name: "Electrical systems",
    short: "Wiring and electrical",
    about: "the building's wiring and electrical equipment have to be put in and kept up the way the fire safety code says.",
    lamp: false,
  },
  K0916: {
    name: "Generator alarm panel",
    short: "Generator alarm panel",
    about: "a battery-powered alarm panel, where staff can see it, that warns them when the generator has a problem.",
    lamp: false,
  },
  F0584: {
    name: "Safe, clean, comfortable home",
    short: "Comfortable temperature",
    about: "residents' right to a safe, clean, comfortable place to live, including a comfortable temperature.",
    lamp: false,
  },
};

export function tagInfo(tag: string): TagInfo {
  return TAGS[tag] ?? { name: "Power or heat rule", short: "Power or heat rule", about: "", lamp: false };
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
