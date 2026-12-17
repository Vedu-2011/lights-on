import counties from "./counties.json";

export type CountyInfo = { name: string; state: string };

const byFips: Readonly<Record<string, CountyInfo>> = {
  ...counties,
  // The replay geometry still includes this former borough.
  "02261": { name: "Former Valdez-Cordova Census Area", state: "AK" },
};

export function countyInfo(fips: string): CountyInfo | undefined {
  return /^\d{5}$/.test(fips) ? byFips[fips] : undefined;
}
