import type { GeometryCollection, Topology } from "topojson-specification";
import atlas from "us-atlas/counties-albers-10m.json";

/** State FIPS -> [postal code, name]. 50 states, DC and territories CMS lists homes in. */
export const STATES: Record<string, [string, string]> = {
  "01": ["AL", "Alabama"], "02": ["AK", "Alaska"], "04": ["AZ", "Arizona"], "05": ["AR", "Arkansas"],
  "06": ["CA", "California"], "08": ["CO", "Colorado"], "09": ["CT", "Connecticut"], "10": ["DE", "Delaware"],
  "11": ["DC", "District of Columbia"], "12": ["FL", "Florida"], "13": ["GA", "Georgia"], "15": ["HI", "Hawaii"],
  "16": ["ID", "Idaho"], "17": ["IL", "Illinois"], "18": ["IN", "Indiana"], "19": ["IA", "Iowa"],
  "20": ["KS", "Kansas"], "21": ["KY", "Kentucky"], "22": ["LA", "Louisiana"], "23": ["ME", "Maine"],
  "24": ["MD", "Maryland"], "25": ["MA", "Massachusetts"], "26": ["MI", "Michigan"], "27": ["MN", "Minnesota"],
  "28": ["MS", "Mississippi"], "29": ["MO", "Missouri"], "30": ["MT", "Montana"], "31": ["NE", "Nebraska"],
  "32": ["NV", "Nevada"], "33": ["NH", "New Hampshire"], "34": ["NJ", "New Jersey"], "35": ["NM", "New Mexico"],
  "36": ["NY", "New York"], "37": ["NC", "North Carolina"], "38": ["ND", "North Dakota"], "39": ["OH", "Ohio"],
  "40": ["OK", "Oklahoma"], "41": ["OR", "Oregon"], "42": ["PA", "Pennsylvania"], "44": ["RI", "Rhode Island"],
  "45": ["SC", "South Carolina"], "46": ["SD", "South Dakota"], "47": ["TN", "Tennessee"], "48": ["TX", "Texas"],
  "49": ["UT", "Utah"], "50": ["VT", "Vermont"], "51": ["VA", "Virginia"], "53": ["WA", "Washington"],
  "54": ["WV", "West Virginia"], "55": ["WI", "Wisconsin"], "56": ["WY", "Wyoming"], "60": ["AS", "American Samoa"],
  "66": ["GU", "Guam"], "69": ["MP", "Northern Mariana Islands"], "72": ["PR", "Puerto Rico"], "78": ["VI", "U.S. Virgin Islands"],
};

export const topology = atlas as unknown as Topology<{
  counties: GeometryCollection<{ name: string }>;
  states: GeometryCollection<{ name: string }>;
  nation: GeometryCollection;
}>;

let names: Map<string, string> | null = null;
function countyNames(): Map<string, string> {
  if (!names) {
    names = new Map(
      topology.objects.counties.geometries.map((g) => [String(g.id).padStart(5, "0"), (g.properties as { name?: string } | undefined)?.name ?? ""]),
    );
  }
  return names;
}

/** Words some county names already end with, so we don't say "Juneau City and Borough County". */
const HAS_KIND = /\b(County|Parish|Borough|Census Area|Municipality|City and Borough|city|Planning Region)$/i;

export type Place = { fips: string; county: string; countyFull: string; stateCode: string; stateName: string };

/** "King" -> { county: "King", countyFull: "King County", stateCode: "WA", stateName: "Washington" }. */
export function place(fips: string): Place {
  const [stateCode, stateName] = STATES[fips.slice(0, 2)] ?? ["", ""];
  const raw = countyNames().get(fips);
  if (!raw) {
    const county = stateCode ? `County ${fips}` : `Sample county ${fips}`;
    return { fips, county, countyFull: county, stateCode: stateCode || "ZZ", stateName: stateName || "Sample state" };
  }
  const kind = stateCode === "LA" ? "Parish" : stateCode === "AK" ? "" : "County";
  const countyFull = HAS_KIND.test(raw) || !kind ? raw : `${raw} ${kind}`;
  return { fips, county: raw, countyFull, stateCode, stateName };
}
