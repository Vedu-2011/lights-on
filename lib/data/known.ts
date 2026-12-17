import { dataSource } from "./files";
import { homeByCcn } from "./homes";
import { isKnownPlace } from "./places";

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
