import { loadMeta } from "@/lib/data/meta";

/**
 * Every data source named on /research. Dates and links were opened on Dec 17, 2026:
 * CMS = public-data/meta.json · NWS zones = docs/PROOF.md · IEM = docs/PROOF.md "IEM download log" ·
 * us-atlas = GitHub release page (published 2023-04-19) · EAGLE-I = osti.gov/biblio/3012826 (published 2026-02-19).
 */
export type Source = {
  id: string;
  name: string;
  publisher: string;
  /** The version or date of the copy used, in plain words. */
  version: string;
  url: string;
  doi?: string;
  /** What the site uses it for. */
  use: string;
  /** "used" = the site reads it now; "proposed" = named only for the open questions below. */
  status: "used" | "proposed";
};

const cmsMeta = (id: string) => `https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/${id}`;

const CMS_FILES: { id: string; name: string; use: string }[] = [
  { id: "4pq5-n9py", name: "Nursing Home Provider Information", use: "Which homes exist, where they are, and how many residents they have." },
  { id: "ifjz-ge4w", name: "Fire Safety Citations", use: "Emergency preparedness (E) and building (K) citations, including E0041, E0015 and generator tags." },
  { id: "r5ix-sfxw", name: "Health Citations", use: "Heat and temperature citations (F0584, only when the CMS text names heat)." },
];

const OTHER: Source[] = [
  {
    id: "nws-alerts",
    name: "Active weather alerts (api.weather.gov)",
    publisher: "National Weather Service",
    version: "Live. A saved copy is kept, with its time, for when the service is down.",
    url: "https://www.weather.gov/documentation/services-web-alerts",
    use: "Which counties are under a winter alert right now.",
    status: "used",
  },
  {
    id: "nws-zones",
    name: "Public Forecast Zones and zone–county correlation file",
    publisher: "National Weather Service",
    version: "z_16ap26 and bp16ap26, both effective Apr 16, 2026",
    url: "https://www.weather.gov/gis/PublicZones",
    use: "Places each home inside a forecast zone, so a zone alert counts only homes really inside it.",
    status: "used",
  },
  {
    id: "iem",
    name: "Archived watch, warning and advisory shapes",
    publisher: "Iowa Environmental Mesonet, Iowa State University",
    version: "Downloaded Dec 17, 2026 for Feb 2021, Dec 2022 and Jan 2024",
    url: "https://mesonet.agron.iastate.edu/request/gis/watchwarn.phtml",
    use: "Past alert areas for the three storm replays.",
    status: "used",
  },
  {
    id: "crosswalk",
    name: "SSA to FIPS county crosswalk, FY2026",
    publisher: "NBER",
    version: "FY2026",
    url: "https://doi.org/10.60592/rpkm-8m05",
    doi: "10.60592/rpkm-8m05",
    use: "Turns the county code in the CMS file into a standard county code.",
    status: "used",
  },
  {
    id: "census",
    name: "County codes (national_county2020.txt)",
    publisher: "US Census Bureau",
    version: "2020 county list",
    url: "https://www2.census.gov/geo/docs/reference/codes2020/national_county2020.txt",
    use: "County names and codes.",
    status: "used",
  },
  {
    id: "us-atlas",
    name: "us-atlas county shapes",
    publisher: "Mike Bostock (TopoJSON)",
    version: "v3.0.1, released Apr 19, 2023",
    url: "https://github.com/topojson/us-atlas",
    use: "County outlines for the maps and replays.",
    status: "used",
  },
  {
    id: "eagle-i-2014-2022",
    name: "EAGLE-I county outages, 2014–2022",
    publisher: "Oak Ridge National Laboratory, for the US Department of Energy (Brelsford et al., Scientific Data 2024)",
    version: "figshare files, CC BY 4.0",
    url: "https://doi.org/10.6084/m9.figshare.24237376",
    doi: "10.6084/m9.figshare.24237376",
    use: "Customers without power in each county, every 15 minutes. Laid over the Uri 2021 and Elliott 2022 replays. Paper: doi 10.1038/s41597-024-03095-5.",
    status: "used",
  },
  {
    id: "eagle-i",
    name: "EAGLE-I Power Outage Data 2025",
    publisher: "Oak Ridge National Laboratory, for DOE CESER",
    version: "2025 file published Feb 19, 2026. Earlier years (2014–2022, 2023, 2024) are linked from the same page.",
    url: "https://www.osti.gov/biblio/3012826",
    doi: "10.13139/ORNLNCCS/3012826",
    use: "Customers without power in each county, every 15 minutes. This newer file is not used yet; the replays use the 2014–2022 files above. Metadata: DOI 10.13139/ORNLNCCS/1975203.",
    status: "proposed",
  },
];

/** CMS files come from public-data/meta.json, so the release date and row counts follow the data. */
export function researchSources(): Source[] {
  const meta = loadMeta();
  const cms: Source[] = CMS_FILES.map((f) => {
    const file = meta.files.find((m) => m.id === f.id);
    const rows = file?.rows ? `, ${file.rows.toLocaleString("en-US")} rows` : "";
    return {
      id: f.id,
      name: `CMS ${f.name} (${f.id})`,
      publisher: "Centers for Medicare & Medicaid Services",
      version: `Released ${file?.release ?? meta.release}${rows}`,
      url: cmsMeta(f.id),
      use: f.use,
      status: "used",
    };
  });
  return [...cms, ...OTHER];
}

/** Credit line for the EAGLE-I suggestion. A data suggestion only, never an endorsement (d8-research-goal.md). */
export const EAGLE_I_CREDIT = "Suggested by Dr. Joan Casey (University of Washington) as a data source.";
