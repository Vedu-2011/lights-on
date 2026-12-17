import counties from "./counties.json";

export type CountyInfo = { name: string; state: string };

const byFips: Readonly<Record<string, CountyInfo>> = counties;

export function countyInfo(fips: string): CountyInfo | undefined {
  return /^\d{5}$/.test(fips) ? byFips[fips] : undefined;
}
