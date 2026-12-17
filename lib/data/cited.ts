import type { Citation, Home } from "@/lib/schema";
import { SEVERITY, tagLabel } from "./tags";

/**
 * What "cited" means on every page (planner decision 1, Dec 17): the home was cited for E0041 (emergency power)
 * or E0015 (heat and power plan) in the last 3 years. The amber number always uses this.
 */
export const CITED_TAGS = ["E0041", "E0015"] as const;
const CITED = new Set<string>(CITED_TAGS);

/** Words for the amber number. */
export const CITED_WORDS = "cited for emergency power or heat";
/** Words for the broader count. Never call this one "cited" on its own. */
export const ANY_POWER_HEAT_WORDS = "any power or heat citation (including generator tests)";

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

type Group = 1 | 2 | 3 | 4 | 5;

/** Short plain reason for each priority group (docs/ARCHITECTURE.md order), when we only know the group. */
export const GROUP_REASON: Record<Group, string> = {
  1: "Cited for emergency power or heat, no correction date listed",
  2: "Repeat power or heat citation, in two or more inspections",
  3: "Power or heat citation marked as actual harm or worse",
  4: "Cited for emergency power or heat, CMS lists it as corrected",
  5: "Other power or heat citations, none repeated or marked as harm",
};

const NO_CITATIONS = "No power or heat citations in the last 3 years";

const listLabels = (tags: readonly string[]) => {
  const labels = [...new Set(tags.map((t) => tagLabel(t).toLowerCase()))];
  return labels.length <= 1 ? labels.join("") : `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
};
const distinct = (tags: readonly string[]) => new Set(tags).size;

/**
 * Why a home sits where it does on the call list, in plain words. Uses the home's citations when given so the
 * line names the rule ("Cited for emergency power, no correction date listed"); falls back to GROUP_REASON.
 * "Cited for" is only used for E0041/E0015; other tags read "citation for". Never says "still open" or
 * "not fixed": a missing correction date is only a missing date.
 */
export function groupReason(home: Pick<Home, "orderGroup">, cites?: readonly Citation[]): string {
  const g = home.orderGroup as Group | null;
  if (g === null) return NO_CITATIONS;
  if (!cites || cites.length === 0) return GROUP_REASON[g];
  if (g === 1) {
    const tags = cites.filter((c) => isCitedTag(c.tag) && !c.correctionDate).map((c) => c.tag);
    return tags.length ? `Cited for ${listLabels(tags)}, no correction date listed` : GROUP_REASON[1];
  }
  if (g === 2) {
    const cycles = new Map<string, Set<number>>();
    for (const c of cites) cycles.set(c.tag, (cycles.get(c.tag) ?? new Set()).add(c.cycle));
    const tags = [...cycles].filter(([, s]) => s.size > 1).map(([t]) => t);
    return tags.length ? `Repeat citation for ${listLabels(tags)}, in two or more inspections` : GROUP_REASON[2];
  }
  if (g === 3) {
    const worst = cites.filter((c) => /^[G-L]$/.test(c.scopeSeverity)).sort((a, b) => b.scopeSeverity.localeCompare(a.scopeSeverity))[0];
    if (!worst) return GROUP_REASON[3];
    const harm = /^[J-L]$/.test(worst.scopeSeverity) ? "immediate jeopardy" : "actual harm";
    return `Citation for ${tagLabel(worst.tag).toLowerCase()} marked as ${harm} (severity ${worst.scopeSeverity})`;
  }
  if (g === 4) {
    const tags = cites.filter((c) => isCitedTag(c.tag) && c.corrected).map((c) => c.tag);
    if (!tags.length) return GROUP_REASON[4];
    return `Cited for ${listLabels(tags)}, CMS lists ${distinct(tags) > 1 ? "them" : "it"} as corrected`;
  }
  // Group 5 can still hold an E0041/E0015 citation that has a date but is not listed as corrected.
  const eTags = cites.filter((c) => isCitedTag(c.tag)).map((c) => c.tag);
  if (eTags.length) return `Cited for ${listLabels(eTags)}, not listed as corrected`;
  return `Citation for ${listLabels(cites.map((c) => c.tag))} only`;
}

/** Severity letter in words, for tooltips and the CSV. */
export function severityWords(code: string): string {
  return SEVERITY[code] ?? "";
}
