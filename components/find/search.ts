/** Client-safe search over the compact /find/index list. No fs, no server imports. */

/** One home on the wire: [ccn, name, city, state, zip, cited 0|1, newest power tag or "", newest date or ""] */
export type FindRowWire = [string, string, string, string, string, 0 | 1, string, string];

export type FindRow = {
  ccn: string;
  name: string;
  city: string;
  state: string;
  zip: string;
  cited: boolean;
  newestTag: string | null;
  newestDate: string | null;
  /** Search words for name + city, lower case, short forms unified (Mount -> mt). */
  words: string[];
  cityKey: string;
  nameKey: string;
};

export const MIN_QUERY = 2;
export const MAX_QUERY = 80;
export const PAGE_SIZE = 25;

const SAME_WORD: Record<string, string> = { mount: "mt", saint: "st", sainte: "ste", fort: "ft" };

/** Lower case, "&" -> "and", no punctuation, single spaces. */
export function plainKey(s: string): string {
  return s.toLowerCase().replace(/&/g, " and ").replace(/[.,'’()]/g, "").replace(/[-/]/g, " ").replace(/\s+/g, " ").trim();
}

const LONG_FORM: Record<string, string> = Object.fromEntries(Object.entries(SAME_WORD).map(([long, short]) => [short, long]));

function canon(word: string): string {
  return SAME_WORD[word] ?? word;
}

/** "mount st anna" and "mt st anna" give the same text. */
function canonKey(key: string): string {
  return key.split(" ").map(canon).join(" ");
}

const COLLATOR = new Intl.Collator("en-US");

export function toRow(w: FindRowWire): FindRow {
  const [ccn, name, city, state, zip, cited, newestTag, newestDate] = w;
  const nameKey = plainKey(name);
  const cityKey = plainKey(city);
  // Both spellings are kept ("mount" and "mt"), so "moun", "mount" and "mt" all find Mount homes.
  const words = [...new Set(`${nameKey} ${cityKey}`.split(" ").filter(Boolean).flatMap((x) => [x, canon(x), LONG_FORM[x] ?? x]))];
  return {
    ccn,
    name,
    city,
    state,
    zip,
    cited: cited === 1,
    newestTag: newestTag || null,
    newestDate: newestDate || null,
    words,
    cityKey: canonKey(cityKey),
    nameKey: canonKey(nameKey),
  };
}

/** Rows ready to search: made once at load and sorted by name, so each keystroke only filters and ranks. */
export function prepareRows(wire: FindRowWire[]): FindRow[] {
  return wire.map(toRow).sort((a, b) => COLLATOR.compare(a.name, b.name));
}

export type FindResult = { total: number; rows: FindRow[] };

/** Cut to MAX_QUERY letters without splitting an emoji or other two-part character. */
export function clampQuery(q: string): string {
  return Array.from(q).slice(0, MAX_QUERY).join("");
}

/**
 * Name, city or ZIP. ZIPs match from the start: 3 to 5 digits, or a ZIP+4 (only the first 5 digits count). Otherwise
 * every typed word must start a word in the home's name or city, so "pines care" and "mt st vin" both work.
 * `all` must come from prepareRows (sorted by name). Exact city matches come first, then names that start with the query.
 * If nothing matches and the last word is two letters ("Yakima WA"), it is tried as the state code.
 */
export function findHomes(all: FindRow[], query: string, limit: number): FindResult {
  const typed = clampQuery(query).trim();
  const digitsOnly = /^\d[\d\s-]*$/.test(typed);
  if (digitsOnly) {
    const zip = typed.replace(/\D/g, "").slice(0, 5);
    if (zip.length < 3) return { total: 0, rows: [] };
    const hits = all.filter((r) => r.zip.startsWith(zip));
    return { total: hits.length, rows: hits.slice(0, limit) };
  }
  const q = plainKey(typed);
  if (q.length < MIN_QUERY) return { total: 0, rows: [] };
  const found = findByWords(all, q, limit, null);
  // "Yakima WA" / "Yakima, WA": when nothing matches and the last word is two letters, try it as the state.
  const words = q.split(" ");
  const last = words[words.length - 1]!;
  const rest = words.slice(0, -1).join(" ");
  if (found.total > 0 || rest.length < MIN_QUERY || !/^[a-z]{2}$/.test(last)) return found;
  return findByWords(all, rest, limit, last.toUpperCase());
}

function findByWords(all: FindRow[], q: string, limit: number, state: string | null): FindResult {
  const qCanon = canonKey(q);
  const tokens = q.split(" ");
  const buckets: FindRow[][] = [[], [], []];
  let total = 0;
  for (const r of all) {
    if (state && r.state !== state) continue;
    if (!tokens.every((t) => r.words.some((w) => w.startsWith(t) || w.startsWith(canon(t))))) continue;
    total += 1;
    buckets[r.cityKey === qCanon ? 0 : r.nameKey.startsWith(qCanon) ? 1 : 2].push(r);
  }
  return { total, rows: buckets.flat().slice(0, limit) };
}
