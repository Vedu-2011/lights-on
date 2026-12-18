import { dataSource } from "./files";
import { homeByCcn } from "./homes";
import { isKnownPlace } from "./places";
import { isStormId } from "@/components/storm/replay";

/** Longest search the site renders; longer /search/<q> links are cut to this before the page (and its cache file) is made. */
export const MAX_QUERY = 80;
const SEARCH_PATH = /^\/search\/([^/]+)\/?$/;
const STORM_PATH = /^\/storm\/([^/]+)\/?$/;

const HOME_PATH = /^\/home\/([^/]+)\/?$/;
const COUNTY_PATH = /^\/county\/([^/]+)\/?$/;
const CCN = /^[0-9A-Za-z]{6}$/;
const FIPS = /^\d{5}$/;

/**
 * True when a /home/<ccn> or /county/<fips> link points at nothing in the data, so the proxy can answer a real 404
 * before the page starts streaming. Only answers when the real CMS file is readable; if it is not (sample data, or the
 * file missing on the server) it returns false and the page shows its own not-found message, so a real home never 404s.
 */
export function isMissingPage(pathname: string): boolean {
  const storm = STORM_PATH.exec(pathname);
  if (storm) return !isStormId(storm[1]);
  const home = HOME_PATH.exec(pathname);
  const county = COUNTY_PATH.exec(pathname);
  if (!home && !county) return false;
  let id: string;
  try {
    id = decodeURIComponent((home ?? county)![1]);
  } catch {
    return true;
  }
  if (home && !CCN.test(id)) return true;
  if (county && !FIPS.test(id)) return true;
  if (dataSource() !== "real") return false;
  try {
    return home ? homeByCcn(id) === null : !isKnownPlace(id);
  } catch {
    return false;
  }
}

/**
 * For a /search/<q> link longer than MAX_QUERY letters, the shorter link to send the visitor to; otherwise null.
 * A 300-letter query used to make Next write a cache file whose name is too long for the disk (ENAMETOOLONG).
 */
export function shortSearchPath(pathname: string): string | null {
  const m = SEARCH_PATH.exec(pathname);
  if (!m) return null;
  let q: string;
  try {
    q = decodeURIComponent(m[1]);
  } catch {
    q = m[1];
  }
  const letters = Array.from(q);
  if (letters.length <= MAX_QUERY) return null;
  return `/search/${encodeURIComponent(letters.slice(0, MAX_QUERY).join("").trim() || "search")}`;
}
