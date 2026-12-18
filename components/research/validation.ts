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
  /** True when every item was counted (not a sample), so no sampling interval applies. */
  complete?: boolean;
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
    ...(c.seed === undefined ? {} : { seed: c.seed }),
    ...(c.misses === undefined ? {} : { misses: c.misses }),
    ...(c.complete ? { complete: true } : {}),
  };
}

/** Every validation number on /research, with its denominator. */
export function loadValidation(): Check[] {
  return [...CHECKS.map(fromSource), REPLAY_CHECK];
}
