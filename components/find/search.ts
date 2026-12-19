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

function canon(word: string): string {
  return SAME_WORD[word] ?? word;
}

export function toRow(w: FindRowWire): FindRow {
  const [ccn, name, city, state, zip, cited, newestTag, newestDate] = w;
  const nameKey = plainKey(name);
  const cityKey = plainKey(city);
  return {
    ccn,
    name,
    city,
    state,
    zip,
    cited: cited === 1,
    newestTag: newestTag || null,
    newestDate: newestDate || null,
    words: `${nameKey} ${cityKey}`.split(" ").filter(Boolean).map(canon),
    cityKey,
    nameKey,
  };
}

export type FindResult = { total: number; rows: FindRow[] };

/**
 * Name, city or ZIP. ZIPs (3 to 5 digits) match from the start. Otherwise every typed word must start a word
 * in the home's name or city, so "pines care" and "mt st vin" both work. Cities that match exactly come first.
 */
export function findHomes(all: FindRow[], query: string, limit: number): FindResult {
  const q = plainKey(query.slice(0, MAX_QUERY));
  if (q.length < MIN_QUERY) return { total: 0, rows: [] };
  const isZip = /^\d{3,5}$/.test(q);
  const tokens = q.split(" ").map(canon);
  const hits = all.filter((r) => (isZip ? r.zip.startsWith(q) : tokens.every((t) => r.words.some((w) => w.startsWith(t)))));
  const rank = (r: FindRow) => (r.cityKey === q ? 0 : r.nameKey.startsWith(q) ? 1 : 2);
  const sorted = [...hits].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  return { total: hits.length, rows: sorted.slice(0, limit) };
}
