import type { StormId } from "./replay";

/** Page titles for each storm replay, used by /storm and /storm/[id]. */
export const STORM_NAMES: Record<StormId, string> = {
  "uri-2021": "Winter Storm Uri, February 2021",
  "elliott-2022": "Winter Storm Elliott, December 2022",
};

/** Where each replay's map looks (matches STORM_VIEW: Uri = Texas, Elliott = the whole US). */
export const STORM_AREA: Record<StormId, string> = {
  "uri-2021": "Map of Texas",
  "elliott-2022": "Map of the whole US",
};
