import type { Citation, Home } from "@/lib/schema";
import { isLampCited, LAMP_TAGS, tagInfo } from "@/lib/data";

export type Status = { kind: "a" | "c" | "m"; text: string; noDate: boolean };

const TIMES = ["", "", "twice", "3 times", "4 times", "5 times"];
const monthYear = (d: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", year: "numeric" }).format(new Date(`${d}T00:00:00Z`));

/** One plain line for a home row: the most important tag, how often, and whether CMS lists it as corrected. */
export function homeStatus(home: Pick<Home, "tags">, cites: Citation[]): Status {
  if (cites.length === 0 && home.tags.length === 0) {
    return { kind: "m", text: "No power or heat citations in the last 3 years", noDate: false };
  }
  const lamp = isLampCited(home);
  const pool = lamp ? cites.filter((c) => (LAMP_TAGS as readonly string[]).includes(c.tag)) : cites;
  const counts = new Map<string, number>();
  for (const c of pool) counts.set(c.tag, (counts.get(c.tag) ?? 0) + 1);
  const order = lamp ? [...LAMP_TAGS] : [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
  const tag = order.find((t) => counts.has(t)) ?? home.tags[0];
  const n = counts.get(tag) ?? 0;
  const mine = pool.filter((c) => c.tag === tag);
  const noDate = pool.some((c) => !c.correctionDate);
  const latestFix = mine.map((c) => c.correctionDate).filter((d): d is string => !!d).sort().pop();
  const times = n >= 2 ? `, cited ${TIMES[n] ?? `${n} times`}` : "";
  const fix = noDate ? "no correction date listed" : latestFix ? `corrected ${monthYear(latestFix)}` : "corrected";
  return { kind: lamp ? "a" : "c", text: `${tagInfo(tag).short}${times} · ${fix}`, noDate };
}
