import { CHECKS, type Check as SourceCheck } from "@/lib/research/validation";

/**
 * Validation numbers for /research. The numbers come from hs3's lib/research/validation.ts (one source of truth;
 * tests/research/validation.test.ts recomputes the Care Compare ones from the proof CSV). This file only adds the
 * storm replay check, which lives in docs/PROOF.md, and the exact interval helper.
 */
export type Check = {
  id: string;
  /** What was compared, in plain words, without a final period. */
  what: string;
  agreed: number;
  total: number;
  /** The unit being counted ("citations", "homes", "snapshots"). */
  unit: string;
  /** Day the check was run (YYYY-MM-DD, Pacific). */
  date: string;
  /** What the check does NOT show. */
  limit: string;
  /** Repo file a reader can open to see the raw result. */
  file: string;
  /** Random seed, when the items were a random sample. */
  seed?: number;
  /** Things that went wrong, in plain words ("0 wrongly marked, 0 missed"). */
  misses?: string;
};

/** Third replay recount (docs/PROOF.md, "Third replay"). Not in hs3's list because it checks the replays, not the dataset. */
const REPLAY_CHECK: Check = {
  id: "replay",
  what: "Storm replay snapshots (Jan 2024 cold wave) whose county list matches an independent recount",
  agreed: 24,
  total: 24,
  unit: "snapshots",
  date: "2026-12-17",
  limit: "Recounted from the 17,297 joined county and alert intervals in the archive file. It checks the join, not the alerts.",
  file: "docs/PROOF.md (Third replay)",
};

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
    total: 100,
    unit: "homes",
    date: "2026-12-17",
    seed: 20261217,
    misses:
      "1 miss: CMS's own county field names one Georgia county while the address and the map pin are both in the next county over. I copy CMS's county, so this is CMS's mismatch carried through, not a join error.",
    limit:
      "The Census placed 90 of the 100 addresses and agreed on 89; the other 10 agree by map pin (10 of 10). No Connecticut home was in the sample. The Census is a second opinion, not the truth.",
    file: VALIDATION_2_FILE,
  },
  {
    id: "alert-inside",
    what: "Homes my code marks as inside the warning area on 4 real Weather Service alerts (3 live on Dec 17, 1 from Dec 15), checked again by a separate test that places all 14,681 homes against each alert's own zone shapes",
    agreed: 115,
    total: 115,
    unit: "homes",
    date: "2026-12-17",
    misses:
      "0 wrongly marked inside, 0 missed. A plain county rule would have marked 344 homes; 229 of those (67%) are outside every zone the alerts name.",
    limit:
      "It shows my code matches the Weather Service's zone shapes. It does not show that a zone is the exact ground where power fails. One alert (Washington Cascades) had no homes inside; the code correctly marked none of the 100 homes in its counties.",
    file: VALIDATION_2_FILE,
  },
  {
    id: "alert-points",
    what: "Homes in those 4 alerts' counties: the Weather Service's own point lookup of each home's forecast zone against the zone I stored",
    agreed: 344,
    total: 344,
    unit: "homes",
    date: "2026-12-17",
    misses: "0 lookups failed.",
    limit: "My zone file is the Weather Service's April 16, 2026 release; the lookup used today's zones.",
    file: VALIDATION_2_FILE,
  },
];

/**
 * 95% Wilson score interval for x agreeing out of n. Used when not every item agreed (the "all agree" case uses the
 * exact bound below, which is more careful at the top end).
 */
export function wilson95(x: number, n: number): [number, number] {
  if (n <= 0) return [0, 0];
  const z = 1.959964;
  const p = x / n;
  const z2n = (z * z) / n;
  const centre = (p + z2n / 2) / (1 + z2n);
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2n / (4 * n))) / (1 + z2n);
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

/**
 * Lower edge of an exact (Clopper–Pearson) 95% interval when every one of n checks agreed.
 * With x = n the interval is [(0.025)^(1/n), 1].
 */
export function lowerBoundAllAgree(n: number): number {
  if (n <= 0) return 0;
  return Math.pow(0.025, 1 / n);
}

function fromSource(c: SourceCheck): Check {
  return {
    id: c.id,
    what: c.what.replace(/\.\s*$/, ""),
    agreed: c.agreed,
    total: c.of,
    unit: c.unit,
    date: c.date,
    limit: c.limit,
    file: c.source,
  };
}

/** Every validation number on /research, with its denominator. */
export function loadValidation(): Check[] {
  return [...CHECKS.map(fromSource), ...VALIDATION_2, REPLAY_CHECK];
}
