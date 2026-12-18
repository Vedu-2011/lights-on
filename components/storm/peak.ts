/** Counts the peak pick needs from one replay snapshot. */
export type PeakFrame = {
  counties: number;
  citedHomes: number;
  homes: number;
  texasWarn?: { counties: number; citedHomes: number; homes: number };
};

/**
 * Pure: the snapshot the replay opens on. Uri (Texas focus) = most Texas homes cited for emergency power or heat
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
