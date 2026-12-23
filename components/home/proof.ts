import type { AlertAreas } from "@/lib/alerts/areas";
import { citationsFor, formatDay, homeName, homesInCounty, isCitedTag, isLampCited, place, sortByPriority, tagLabel, titleCase, type Tonight } from "@/lib/data";
import { insideFor } from "@/lib/geo/inside";
import type { Citation, Home } from "@/lib/schema";
import { countyMap, type MapData } from "@/lib/ui/map";
import { correctionLine } from "@/lib/ui/status";
import { fixOrdinals, toRow } from "@/components/storm/responders";

/** The homes behind the headline number: cited, and inside tonight's alert areas (same rule as lib/data/tonight). */
export function citedInside(tonight: Tonight, areas: AlertAreas): Home[] {
  return tonight.counties
    .filter((c) => c.inside.lampCited > 0)
    .flatMap((c) => homesInCounty(c.fips).filter((h) => isLampCited(h) && insideFor(h, areas[c.fips]).inside === "yes"));
}

export type Proof = { ccn: string; fips: string; name: string; where: string; tag: string; label: string; date: string; fix: string };

/**
 * One real record behind the headline number: the newest citation, among homes where CMS lists every one of these citations as
 * corrected. Corrected on purpose: it shows how the record works without pointing at a home with an open problem.
 */
export function proofRecord(homes: Home[]): Proof | null {
  let best: { home: Home; c: Citation } | null = null;
  for (const home of homes) {
    const mine = citationsFor(home).filter((c) => isCitedTag(c.tag));
    if (mine.length === 0 || mine.some((c) => correctionLine(c).kind !== "c")) continue;
    const c = mine.reduce((a, b) => (b.date > a.date ? b : a));
    if (!best || c.date > best.c.date || (c.date === best.c.date && home.ccn < best.home.ccn)) best = { home, c };
  }
  if (!best) return null;
  const { home, c } = best;
  return {
    ccn: home.ccn,
    fips: home.countyFips,
    name: fixOrdinals(homeName(home.name)),
    where: `${titleCase(home.city)}, ${home.state} · ${place(home.countyFips).countyFull}`,
    tag: c.tag,
    label: tagLabel(c.tag),
    date: formatDay(c.date),
    fix: correctionLine(c).text,
  };
}

export type CallRow = { ccn: string; name: string; where: string; why: string; fix: string };

/** Cited homes inside the alert areas, sorted by the same rule as /for-responders (that page also lists homes outside them). */
export function callRows(homes: Home[], n: number): CallRow[] {
  return sortByPriority(homes).slice(0, n).map((h) => {
    const r = toRow(h, citationsFor(h), null);
    return { ccn: r.ccn, name: r.name, where: `${r.city}, ${r.state}`, why: r.setBy ? `${r.setBy.label}, ${r.setBy.date}` : r.chip, fix: r.setBy?.fix ?? "" };
  });
}

/** Where a county sits on a map picture, in percent from its left and top. Null when it is not on that picture. */
export function spotOn(map: MapData, alertFips: string[], fips: string): { x: number; y: number } | null {
  const at = countyMap(alertFips, fips)?.labels[0];
  if (!at) return null;
  const [x0, y0, w, h] = map.viewBox.split(" ").map(Number);
  const x = ((at.x - x0) / w) * 100, y = ((at.y - y0) / h) * 100;
  return x > 2 && x < 98 && y > 2 && y < 98 ? { x, y } : null;
}
