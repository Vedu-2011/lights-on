import type { Home } from "@/lib/schema";
import { SEVERITY } from "./tags";

/**
 * What "cited" means on every page (planner decision 1, Dec 17): the home was cited for E0041 (emergency power)
 * or E0015 (emergency supplies plan: food, water and supplies for staff and residents) in the last 3 years. The amber number always uses this.
 */
export const CITED_TAGS = ["E0041", "E0015"] as const;
const CITED = new Set<string>(CITED_TAGS);

/** Words for the amber number. */
export const CITED_WORDS = "cited for emergency power or supplies";
/** Words for the broader count. Never call this one "cited" on its own. */
export const ANY_POWER_HEAT_WORDS = "any power or emergency-supply citation (including generator tests)";

export function isCitedTag(tag: string): boolean {
  return CITED.has(tag);
}

/** Cited for E0041 or E0015. */
export function isCited(home: Pick<Home, "tags">): boolean {
  return home.tags.some(isCitedTag);
}

/** Any power or heat citation at all (E0041, E0015, K0918, K0911, K0916, F0584 heat). */
export function anyPowerHeat(home: Pick<Home, "citationCount">): boolean {
  return home.citationCount > 0;
}

/** Severity letter in words, for tooltips and the CSV. */
export function severityWords(code: string): string {
  return SEVERITY[code] ?? "";
}
