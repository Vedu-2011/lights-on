import counties from "@/lib/geo/counties.json";
import { dataSource } from "@/lib/data/files";
import { loadHomes as loadSiteHomes } from "@/lib/data/homes";
import type { Home } from "@/lib/schema";

/** Same homes (and the same real-or-sample choice) as lib/data and the API, so every surface counts the same homes. */
export async function loadHomes(): Promise<{ homes: Home[]; sample: boolean }> {
  try {
    return { homes: loadSiteHomes(), sample: dataSource() !== "real" };
  } catch (err) {
    console.error("storm page: could not load the homes file", err);
    return { homes: [], sample: true };
  }
}

export async function loadCountyNames(): Promise<Record<string, { name: string; state: string }>> {
  return counties;
}

export function countyLabel(names: Record<string, { name: string; state: string }>, fips: string): string {
  const c = names[fips];
  return c ? `${c.name}, ${c.state}` : `County ${fips}`;
}

/** Cited homes first (by order group, then bigger first), like the rest of the site. */
export function sortHomes(homes: Home[]): Home[] {
  return [...homes].sort(
    (a, b) =>
      (a.orderGroup ?? 99) - (b.orderGroup ?? 99) ||
      (b.residents ?? -1) - (a.residents ?? -1) ||
      a.ccn.localeCompare(b.ccn),
  );
}
