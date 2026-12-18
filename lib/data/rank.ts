import type { Citation, Home } from "@/lib/schema";
import { isCited, isCitedTag } from "./cited";
import { citationsFor } from "./citations";
import { formatDay } from "./format";
import { tagLabel } from "./tags";

/**
 * Rank order used everywhere (planner decision 5, Dec 17): county page, call list, CSV, API.
 * 1 "cited" home (E0041/E0015) with any power/heat citation that has no correction date listed
 * 2 any other home with a power/generator/heat citation that has no correction date listed
 * 3 other "cited" homes: repeat first, then newest first
 * 4 everyone else with a power/heat citation: repeat first, then newest first
 * 5 no power/heat citation
 * Same place: more residents first (unknown last), then CCN.
 */
export type Tier = 1 | 2 | 3 | 4 | 5;

export type Rank = {
  tier: Tier;
  /** True when the home counts in the amber "cited" number (E0041 or E0015). */
  inHeadline: boolean;
  /** The one citation that set the rank. Null when the home has none (or its citation file is missing). */
  setBy: Citation | null;
  /** How many inspection cycles the setting tag was cited in (2+ = repeat). */
  cycles: number;
  /** One plain line naming that citation. */
  reason: string;
};

/** orderGroup (from the pipeline) is only used when a home's citation file is missing. */
type Ranked = Pick<Home, "tags" | "citationCount"> & Partial<Pick<Home, "orderGroup">>;

export const HEADLINE_IN = "In the headline count";
export const HEADLINE_OUT = "Not in the headline count";

/** Plain words for each tier, for the list's own explainer and tests. */
export const TIER_WORDS: Record<Tier, string> = {
  1: "Cited for emergency power or heat, with a citation that has no correction date listed",
  2: "Other power, generator or heat citation with no correction date listed",
  3: "Cited for emergency power or heat, CMS lists a correction date",
  4: "Other power, generator or heat citation, CMS lists a correction date",
  5: "No power or heat citations in the last 3 years",
};

const NO_CITATIONS = TIER_WORDS[5];

const newestFirst = (a: Citation, b: Citation) =>
  b.date.localeCompare(a.date) || Number(isCitedTag(b.tag)) - Number(isCitedTag(a.tag)) || a.tag.localeCompare(b.tag);

const cyclesOf = (cites: readonly Citation[], tag: string) => new Set(cites.filter((c) => c.tag === tag).map((c) => c.cycle)).size;

/** Repeat tag with the most cycles wins; else the newest citation. Returns the newest citation of the winning tag. */
function pickSetter(pool: readonly Citation[], all: readonly Citation[]): { setBy: Citation; cycles: number } {
  const sorted = [...pool].sort(newestFirst);
  let best = { setBy: sorted[0], cycles: cyclesOf(all, sorted[0].tag) };
  for (const c of sorted) {
    const n = cyclesOf(all, c.tag);
    if (n > best.cycles) best = { setBy: c, cycles: n };
  }
  return best;
}

const label = (tag: string) => tagLabel(tag).toLowerCase();

function fixWords(c: Citation): string {
  if (!c.correctionDate) return "no correction date listed";
  if (c.corrected) return `CMS lists it as corrected on ${formatDay(c.correctionDate)}`;
  return `CMS status: ${c.correctionStatus.replace(/^Deficient,\s*/i, "").toLowerCase()}, dated ${formatDay(c.correctionDate)}`;
}

function reasonFor(tier: Tier, setBy: Citation | null, cycles: number): string {
  if (!setBy && tier === 1) return "Cited for emergency power or heat, no correction date listed";
  if (!setBy) return tier === 3 ? "Cited for emergency power or heat" : tier === 4 ? "Power or heat citation" : NO_CITATIONS;
  const lead = isCitedTag(setBy.tag) ? "Cited for" : "Citation for";
  if (cycles >= 2) return `Repeat: ${lead.toLowerCase()} ${label(setBy.tag)} in ${cycles} inspections, newest ${formatDay(setBy.date)}, ${fixWords(setBy)}`;
  if (!setBy.correctionDate) return `${lead} ${label(setBy.tag)}, no correction date listed`;
  return `${lead} ${label(setBy.tag)} on ${formatDay(setBy.date)}, ${fixWords(setBy)}`;
}

/** Where one home ranks, and the one citation that put it there. */
export function rankHome(home: Ranked, cites: readonly Citation[]): Rank {
  const inHeadline = isCited(home);
  const make = (tier: Tier, pool: readonly Citation[]): Rank => {
    if (pool.length === 0) return { tier, inHeadline, setBy: null, cycles: 0, reason: reasonFor(tier, null, 0) };
    const { setBy, cycles } = pickSetter(pool, cites);
    return { tier, inHeadline, setBy, cycles, reason: reasonFor(tier, setBy, cycles) };
  };
  const noDate = cites.filter((c) => !c.correctionDate);
  if (noDate.length) {
    // Prefer the E0041/E0015 citation when a cited home has one without a date.
    const citedNoDate = noDate.filter((c) => isCitedTag(c.tag));
    return make(inHeadline ? 1 : 2, citedNoDate.length ? citedNoDate : noDate);
  }
  // No citation file for this home: trust the pipeline's group (1 = E0041/E0015 with no correction date).
  if (cites.length === 0 && home.citationCount > 0 && inHeadline && home.orderGroup === 1) return make(1, []);
  if (inHeadline) {
    const own = cites.filter((c) => isCitedTag(c.tag));
    return make(3, own.length ? own : cites);
  }
  if (cites.length || home.citationCount > 0) return make(4, cites);
  return make(5, []);
}

/** Homes in rank order. `citesOf` defaults to the real citation files. */
export function rankHomes<T extends Home>(homes: readonly T[], citesOf: (h: T) => readonly Citation[] = citationsFor): T[] {
  const ranked = homes.map((h) => ({ h, r: rankHome(h, citesOf(h)) }));
  ranked.sort((x, y) => compareRanks(x.r, y.r) || byResidents(x.h, y.h));
  return ranked.map((x) => x.h);
}

function compareRanks(a: Rank, b: Rank): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  const ra = a.cycles >= 2 ? 1 : 0;
  const rb = b.cycles >= 2 ? 1 : 0;
  if (ra !== rb) return rb - ra;
  return (b.setBy?.date ?? "").localeCompare(a.setBy?.date ?? "");
}

function byResidents(a: Home, b: Home): number {
  const ra = a.residents ?? -1;
  const rb = b.residents ?? -1;
  return rb - ra || a.ccn.localeCompare(b.ccn);
}

/**
 * Why a home sits where it does on the call list, in plain words: the one citation that set its rank.
 * "Cited for" is only used for E0041/E0015; other tags read "citation for". Never says "still open" or
 * "not fixed": a missing correction date is only a missing date.
 */
export function groupReason(home: Ranked, cites: readonly Citation[] = []): string {
  return rankHome(home, cites).reason;
}
