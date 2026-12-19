/** Counts the peak pick needs from one replay snapshot. */
export type PeakFrame = {
  counties: number;
  citedHomes: number;
  homes: number;
  texasWarn?: { counties: number; citedHomes: number; homes: number };
};

/**
 * Pure: the snapshot the replay opens on. Uri (Texas focus) = most Texas homes cited for emergency power or supplies
 * under a warning, then most Texas warning counties. Otherwise = most cited homes under any alert, then most counties.
 * Ties go to the earliest snapshot. Empty list → 0.
 */
export function peakIndex(frames: PeakFrame[], texasFocus: boolean): number {
  const key = (f: PeakFrame): [number, number, number] =>
    texasFocus && f.texasWarn
      ? [f.texasWarn.citedHomes, f.texasWarn.counties, f.texasWarn.homes]
      : [f.citedHomes, f.counties, f.homes];
  let best = 0;
  for (let i = 1; i < frames.length; i++) {
    const a = key(frames[i]!);
    const b = key(frames[best]!);
    const d = a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    if (d > 0) best = i;
  }
  return best;
}

/** Most digits a `?t=` snapshot number can have (replays have well under 1,000 snapshots). */
const MAX_T_DIGITS = 3;

/**
 * Pure: the snapshot a "share this frame" link asks for. `?t=` is the 1-based snapshot number shown on the page
 * ("Snapshot 13 of 40" → ?t=13). Returns the 0-based index, or null when missing, not a whole number, or out of range.
 */
export function frameFromParam(raw: string | null | undefined, count: number): number | null {
  if (!raw || !new RegExp(`^\\d{1,${MAX_T_DIGITS}}$`).test(raw.trim())) return null;
  const n = Number(raw.trim());
  return n >= 1 && n <= count ? n - 1 : null;
}

/** Pure: the `?t=` link for one snapshot (0-based index in, 1-based number out). */
export function frameHref(pathname: string, index: number): string {
  return `${pathname}?t=${index + 1}`;
}
