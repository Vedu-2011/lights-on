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

const CAPS_KEEP = new Set(["LLC", "LLP", "LP", "INC", "II", "III", "IV", "PC", "VA", "US", "USA"]);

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
      return w.replace(/^([^a-z]*)([a-z])/, (_m, pre: string, c: string) => pre + c.toUpperCase());
    })
    .join("");
}
