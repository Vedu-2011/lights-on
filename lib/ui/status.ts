import type { Citation, Home } from "@/lib/schema";
import { formatDay, isLampCited, LAMP_TAGS, tagInfo } from "@/lib/data";

export type Status = { kind: "a" | "c" | "m"; text: string; noDate: boolean };
export type Correction = { kind: "c" | "n" | "s"; text: string };

const TIMES = ["", "", "twice", "3 times", "4 times", "5 times"];
const monthYear = (d: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", year: "numeric" }).format(new Date(`${d}T00:00:00Z`));

/** CMS status text without the "Deficient, " prefix, lower-cased: "provider has plan of correction". */
function plainStatus(status: string): string {
  return status.replace(/^Deficient,\s*/i, "").toLowerCase();
}

/**
 * What CMS says about fixing one citation. Only `corrected` (CMS's "date of correction" status, dated on or
 * before the release) counts as corrected; plans, waivers and other statuses are shown as CMS words them.
 */
export function correctionLine(c: Citation): Correction {
  if (c.corrected && c.correctionDate) return { kind: "c", text: `CMS lists it as corrected on ${formatDay(c.correctionDate)}` };
  if (!c.correctionDate) return { kind: "n", text: "No correction date listed" };
  return { kind: "s", text: `Not listed as corrected. CMS status: ${plainStatus(c.correctionStatus)}, dated ${formatDay(c.correctionDate)}` };
}

type Fix = "none" | "open" | "done";
function fixState(list: Citation[]): Fix {
  if (list.some((c) => !c.correctionDate)) return "none";
  if (list.some((c) => !c.corrected)) return "open";
  return "done";
}
const FIX_RANK: Record<Fix, number> = { none: 0, open: 1, done: 2 };

/** One plain line for a home row: the most important tag, how often, and what CMS lists about fixing that tag. */
export function homeStatus(home: Pick<Home, "tags">, cites: Citation[]): Status {
  if (cites.length === 0) {
    return { kind: "m", text: "No power or heat citations in the last 3 years", noDate: false };
  }
  const lamp = isLampCited(home) && cites.some((c) => (LAMP_TAGS as readonly string[]).includes(c.tag));
  const pool = lamp ? cites.filter((c) => (LAMP_TAGS as readonly string[]).includes(c.tag)) : cites;
  const byTag = new Map<string, Citation[]>();
  for (const c of pool) byTag.set(c.tag, [...(byTag.get(c.tag) ?? []), c]);
  const lampRank = (t: string) => (LAMP_TAGS as readonly string[]).indexOf(t);
  // Missing dates first, then unconfirmed, then most cited; E0041 before E0015 on ties.
  const [tag, mine] = [...byTag.entries()].sort(
    ([ta, a], [tb, b]) =>
      FIX_RANK[fixState(a)] - FIX_RANK[fixState(b)] || b.length - a.length || lampRank(ta) - lampRank(tb) || ta.localeCompare(tb),
  )[0];
  const state = fixState(mine);
  const times = mine.length >= 2 ? `, cited ${TIMES[mine.length] ?? `${mine.length} times`}` : "";
  const latestFix = mine
    .map((c) => c.correctionDate)
    .filter((d): d is string => !!d)
    .sort()
    .pop();
  const fix =
    state === "none" ? "no correction date listed" : state === "open" ? "not listed as corrected" : `CMS lists it corrected ${monthYear(latestFix ?? "")}`;
  return { kind: lamp ? "a" : "c", text: `${tagInfo(tag).label}${times} · ${fix}`, noDate: state === "none" };
}
