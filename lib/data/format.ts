const TZ = "America/Los_Angeles";

/** "Thu Dec 17, 12:48 PM PT" */
export function formatStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(d);
  return `${day.replace(",", "")}, ${time} PT`;
}

/** "Thu 5:45 PM" — short form for list rows. */
export function formatShortStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(d);
  return `${day} ${time}`;
}

/** "Dec 2, 2026" from "2026-12-02" (no time zone shift). */
export function formatDay(isoDay: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDay);
  if (!m) return isoDay;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(year, month - 1, day));
  // An impossible day (2026-02-31) would roll over to a different real day: show the raw text instead.
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return isoDay;
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }).format(d);
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

/** "1 home" / "2 homes" */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}

const CAPS_KEEP = new Set([
  "NE", "NW", "SE", "SW", "LLC", "LLP", "LP", "INC", "II", "III", "IV", "PC", "VA", "US", "USA",
  // Care words CMS writes in caps: "D/P SNF" (distinct part skilled nursing facility), long-term care, ICF.
  "SNF", "LTC", "ICF",
]);
const SMALL = new Set(["of", "the", "and", "for", "at", "in", "on", "a", "an", "to", "by"]);
/** Small words that are often part of a name ("Pine On Maple"): lower case only when "the", "a" or "an" comes next ("Manor on the Lake"). */
const SMALL_ONLY_BEFORE_ARTICLE = new Set(["on", "by"]);
const ARTICLES = new Set(["the", "a", "an"]);

function capWord(w: string): string {
  // One letter then an apostrophe is a name prefix: "o'brien" -> "O'Brien", "d'angelo" -> "D'Angelo" ("mary's" stays).
  const prefixed = /^([a-z])'([a-z]{2,})/.exec(w);
  if (prefixed) return `${prefixed[1].toUpperCase()}'${prefixed[2][0].toUpperCase()}${w.slice(3)}`;
  // Words that start with a digit stay lower case: "35th", "1st".
  return w.replace(/^([^a-z0-9]*)([a-z])/, (_m, pre: string, c: string) => pre + c.toUpperCase());
}

/**
 * CMS names are all caps: "PINE ON MAPLE CARE CENTER" -> "Pine On Maple Care Center". Small words stay lower case
 * except first and last, "on"/"by" only before the/a/an; a few care abbreviations stay in caps.
 */
export function titleCase(s: string): string {
  const parts = s.toLowerCase().split(/(\s+|-|\/)/);
  const wordAt = parts.flatMap((w, i) => (/[a-z]/.test(w) ? [i] : []));
  const last = wordAt.at(-1) ?? -1;
  // The next word, only when it is not the last one (a last word is always capitalized: "Care On The").
  const nextWord = (i: number): string => {
    const j = wordAt.find((k) => k > i) ?? last;
    return j < last ? parts[j] : "";
  };
  const staysSmall = (w: string, i: number): boolean =>
    i > 0 && i < last && SMALL.has(w) && (!SMALL_ONLY_BEFORE_ARTICLE.has(w) || ARTICLES.has(nextWord(i)));
  return parts
    .map((w, i) => {
      if (!/[a-z]/.test(w)) return w;
      const up = w.toUpperCase().replace(/[^A-Z]/g, "");
      if (CAPS_KEEP.has(up)) return w.toUpperCase();
      if (staysSmall(w, i)) return w;
      return capWord(w);
    })
    .join("");
}

/** Collapse runs of spaces and trim: "BALLARD  CENTER " -> "BALLARD CENTER". */
export function collapseSpaces(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** A CMS home name ready to show: spaces collapsed, then title case. No per-name fixes (no business names in code). */
export function homeName(name: string): string {
  return titleCase(collapseSpaces(name));
}

/** CMS gives an average residents per day (108.3). Show a whole number, or null when unknown. */
export function wholeResidents(n: number | null | undefined): number | null {
  if (n == null || !Number.isFinite(n)) return null;
  const r = Math.round(n);
  return r >= 1 ? r : null;
}

/** "about 108 residents" (CMS gives a daily average); "" when unknown. */
export function residentsText(n: number | null | undefined): string {
  const r = wholeResidents(n);
  return r === null ? "" : `about ${plural(r, "resident")}`;
}

/** Ten-digit US phone -> "(206) 555-0100". Anything else -> null. */
export function formatPhone(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : null;
}

/** tel: link for a ten-digit US phone, or null. */
export function telHref(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return d.length === 10 ? `tel:+1${d}` : null;
}
