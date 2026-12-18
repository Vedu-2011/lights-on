import fs from "node:fs";
import path from "node:path";

export const PROOF_CSV = "handcheck-all-citations.csv";

export type RoundCount = { round: string; homes: number; matched: number; citations: number };

export type ProofCounts = {
  /** Our power citations that Care Compare showed with the same words and dates. */
  matched: number;
  /** Our power citations that were checked (matched + not found + different date). */
  checked: number;
  /** Homes that had at least one of our power citations. */
  homesWithCitations: number;
  /** Homes with no power citations here that Care Compare also showed none for. */
  zeroConfirmed: number;
  /** Items on Care Compare that are older than the three-year window. */
  olderOnPage: number;
  /** Items on Care Compare inside the window that we do not have (should be 0). */
  missingInWindow: number;
  rounds: RoundCount[];
};

const CHECKED = new Set(["MATCH", "NOT_FOUND", "DIFFERENT_DATE", "DIFFERENT_CORRECTION_DATE"]);
const ON_PAGE_ONLY = new Set(["ON_PAGE_NOT_IN_OURS", "ON_PAGE_BEFORE_WINDOW"]);

/** Count the hand-check CSV (round,ccn,state,status,tag,our_survey_date,…). windowStart = first survey day kept. */
export function countProof(csv: string, windowStart: string): ProofCounts {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  const cols = header.split(",");
  const at = (name: string) => cols.indexOf(name);
  const [iRound, iCcn, iStatus, iDate] = [at("round"), at("ccn"), at("status"), at("our_survey_date")];
  // Plain comma split: only the last column (note) can hold quoted commas, and it is never read here.
  const rows = lines.map((l) => l.split(","));
  const roundsSeen = [...new Set(rows.map((r) => r[iRound]))];
  const homesWith = (rs: string[][]) => new Set(rs.filter((r) => CHECKED.has(r[iStatus])).map((r) => r[iCcn])).size;
  const onPage = rows.filter((r) => ON_PAGE_ONLY.has(r[iStatus]));
  return {
    matched: rows.filter((r) => r[iStatus] === "MATCH").length,
    checked: rows.filter((r) => CHECKED.has(r[iStatus])).length,
    homesWithCitations: homesWith(rows),
    zeroConfirmed: new Set(rows.filter((r) => r[iStatus] === "ZERO_CONFIRMED").map((r) => r[iCcn])).size,
    olderOnPage: onPage.filter((r) => r[iDate] < windowStart).length,
    missingInWindow: onPage.filter((r) => r[iDate] >= windowStart).length,
    rounds: roundsSeen.map((round) => {
      const rs = rows.filter((r) => r[iRound] === round);
      return {
        round,
        homes: new Set(rs.map((r) => r[iCcn])).size,
        matched: rs.filter((r) => r[iStatus] === "MATCH").length,
        citations: rs.filter((r) => CHECKED.has(r[iStatus])).length,
      };
    }),
  };
}

/** The saved hand-check results, or null if the file is missing. */
export function loadProof(windowStart = "2023-12-02"): ProofCounts | null {
  try {
    const csv = fs.readFileSync(path.join(process.cwd(), "public-data/proof/handcheck-all-citations.csv"), "utf8");
    return countProof(csv, windowStart);
  } catch {
    return null;
  }
}
