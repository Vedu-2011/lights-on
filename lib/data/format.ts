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
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }).format(d);
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

/** "1 home" / "2 homes" */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}

const CAPS_KEEP = new Set(["NE", "NW", "SE", "SW", "LLC", "LLP", "LP", "INC", "II", "III", "IV", "PC", "VA", "US", "USA"]);

/** CMS names come in ALL CAPS. Make them readable: "BRIDGEWATER CENTER FOR REHAB" -> "Bridgewater Center for Rehab". */
export function titleCase(s: string): string {
  const small = new Set(["of", "the", "and", "for", "at", "in", "on", "a", "an", "to", "by"]);
  return s
    .toLowerCase()
    .split(/(\s+|-|\/)/)
    .map((w, i) => {
      if (!/[a-z]/.test(w)) return w;
      const up = w.toUpperCase().replace(/[^A-Z]/g, "");
      if (CAPS_KEEP.has(up)) return w.toUpperCase();
      if (i > 0 && small.has(w)) return w;
      // Words that start with a digit stay lower case: "35th", "1st".
      return w.replace(/^([^a-z0-9]*)([a-z])/, (_m, pre: string, c: string) => pre + c.toUpperCase());
    })
    .join("");
}

/** Collapse runs of spaces and trim: "BALLARD  CENTER " -> "BALLARD CENTER". */
export function collapseSpaces(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** A CMS home name ready to show: spaces collapsed, then title case. */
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
