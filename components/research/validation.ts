import fs from "node:fs";
import path from "node:path";
import { countProof } from "@/components/method/proof";

// TODO(hs2): when hs3's lib/research/validation.ts is on `next`, read these numbers from there instead.

export type Check = {
  id: string;
  /** What was compared, in plain words. */
  what: string;
  agreed: number;
  total: number;
  /** The unit being counted ("citations", "homes", "snapshots"). */
  unit: string;
  how: string;
  /** Repo file a reader can open to see the raw result. */
  file: string;
};

export type Validation = { checks: Check[]; careCompare: { matched: number; checked: number; homes: number } | null };

const WINDOW_START = "2023-12-02";
const CSV = "public-data/proof/handcheck-all-citations.csv";

/**
 * Lower edge of an exact (Clopper–Pearson) 95% interval when every one of n checks agreed.
 * With x = n the interval is [(0.025)^(1/n), 1].
 */
export function lowerBoundAllAgree(n: number): number {
  if (n <= 0) return 0;
  return Math.pow(0.025, 1 / n);
}

/** Homes in the CSV whose check was "no citations here, none on Care Compare" (any ZERO_* status). */
export function countZeroHomes(csv: string): { checked: number; confirmed: number } {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const cols = header.split(",");
  const [iCcn, iStatus] = [cols.indexOf("ccn"), cols.indexOf("status")];
  const rows = lines.map((l) => l.split(","));
  const zero = rows.filter((r) => r[iStatus]?.startsWith("ZERO_"));
  return {
    checked: new Set(zero.map((r) => r[iCcn])).size,
    confirmed: new Set(zero.filter((r) => r[iStatus] === "ZERO_CONFIRMED").map((r) => r[iCcn])).size,
  };
}

/** Checks from docs/PROOF.md (written by hs4/hs3 with the commands to re-run them). */
const FROM_PROOF_DOC: Check[] = [
  {
    id: "raw-recount",
    what: "Homes whose citations on the site match a fresh read of the raw CMS files (tag, survey date, correction date, status)",
    agreed: 40,
    total: 40,
    unit: "homes",
    how: "40 homes drawn with a fixed seed (20261206). The script refuses to run unless the raw file hashes match public-data/meta.json.",
    file: "docs/PROOF.md (40-home check) · bench/generate-handcheck.py",
  },
  {
    id: "zones",
    what: "Homes placed in the same forecast zone that the Weather Service's own point lookup gives",
    agreed: 30,
    total: 30,
    unit: "homes",
    how: "25 random homes plus 5 in King County, WA, each checked against api.weather.gov/points.",
    file: "docs/PROOF.md (Inside the warning area)",
  },
  {
    id: "replay",
    what: "Storm replay snapshots (Jan 2024 cold wave) whose county list matches an independent recount",
    agreed: 24,
    total: 24,
    unit: "snapshots",
    how: "Recounted from the 17,297 joined county and alert intervals in the archive file.",
    file: "docs/PROOF.md (Third replay)",
  },
];

/** Every validation number on /research, with its denominator. Care Compare numbers are counted from the CSV at build time. */
export function loadValidation(): Validation {
  let csv: string | null = null;
  try {
    csv = fs.readFileSync(path.join(process.cwd(), CSV), "utf8");
  } catch {
    csv = null;
  }
  if (!csv) return { checks: FROM_PROOF_DOC, careCompare: null };
  const proof = countProof(csv, WINDOW_START);
  const zero = countZeroHomes(csv);
  const careChecks: Check[] = [
    {
      id: "care-compare",
      what: "Power and generator citations that Medicare Care Compare shows with the same words, survey date and correction date",
      agreed: proof.matched,
      total: proof.checked,
      unit: "citations",
      how: `From ${proof.homesWithCitations} homes in three rounds: two random draws and one round of homes under a live alert. A script opened one page every 5 seconds.`,
      file: CSV,
    },
    {
      id: "zero-homes",
      what: "Homes with no power citation here that Care Compare also shows none for, in the same three years",
      agreed: zero.confirmed,
      total: zero.checked,
      unit: "homes",
      how: "Picked from homes with no power or heat citation on this site.",
      file: CSV,
    },
  ];
  return {
    checks: [...careChecks, ...FROM_PROOF_DOC],
    careCompare: { matched: proof.matched, checked: proof.checked, homes: proof.homesWithCitations },
  };
}
