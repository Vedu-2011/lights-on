import type { StormId } from "./replay";

/** Page titles for each storm replay, used by /storm and /storm/[id]. */
export const STORM_NAMES: Record<StormId, string> = {
  "uri-2021": "Winter Storm Uri, February 2021",
  "elliott-2022": "Winter Storm Elliott, December 2022",
};

/** What each storm card says about its map (STORM_VIEW: Uri = Texas, Elliott = the whole US); the counts are always every US county under an alert. */
export const STORM_AREA: Record<StormId, string> = {
  "uri-2021": "Texas map, counts for every US county under an alert",
  "elliott-2022": "Map and counts for every US county under an alert",
};
