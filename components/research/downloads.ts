export const SITE_URL = "https://lights-on-theta.vercel.app";
export const REPO_URL = "https://github.com/Vedu-2011/lights-on";
/** The site's contact path: public GitHub issues on the code repo (no personal email on the page). */
export const CONTACT_URL = `${REPO_URL}/issues/new`;

/**
 * hs3 builds /research/dataset (one row per home) and /research/dataset/citations (one row per citation),
 * plus docs/DATA-DICTIONARY.md. Set to true once those routes are on `next`, so the page never links to a 404.
 */
export const DATASET_READY = true;

export type Download = { href: string; label: string; note: string };

export function datasetDownloads(): Download[] {
  if (!DATASET_READY) return [];
  return [
    { href: "/research/dataset?format=csv", label: "Every home, one row each (CSV)", note: "Tags, the cited flag, rank step, latest citation and its dates." },
    { href: "/research/dataset?format=json", label: "Every home (JSON)", note: "Same rows, with a meta block: data version, CMS release and survey window." },
    { href: "/research/dataset/citations", label: "Every citation, one row each", note: "Tag, survey date, correction date and CMS status." },
    { href: "/research/dataset/exposure?format=csv", label: "Every home in two past storms (CSV)", note: "One row per home per storm (Uri 2021, Elliott 2022): alert level, hours under a warning, county power outage, citation flags." },
    { href: "/research/dataset/exposure?format=json", label: "Storm exposure (JSON)", note: "Same rows, with a meta block." },
    { href: `${REPO_URL}/blob/main/docs/DATA-DICTIONARY.md`, label: "Data dictionary", note: "Every column: type, source file and column, and the exact rule." },
    { href: `${REPO_URL}/blob/main/notebooks/lights-on-starter.ipynb`, label: "Starter notebook (Python)", note: "Downloads these files, repeats the site's main numbers, and has a cell for your own question." },
  ];
}

export const PROOF_DOWNLOADS: Download[] = [
  { href: "/method/proof/handcheck-all-citations.csv", label: "Care Compare check, every citation (CSV)", note: "One row per citation compared, all three rounds." },
  { href: "/method/proof/handcheck-40.csv", label: "Raw-file recount, 40 homes (CSV)", note: "One row per home, with a Care Compare link." },
  { href: "/developers", label: "Free JSON API", note: "Tonight's alerts, any county, any home, the storm replays." },
  { href: REPO_URL, label: "All code and the data pipeline (GitHub)", note: "docs/PROOF.md has the commands to re-run every check." },
];

/** APA-style citation. Same author and title form as hs3's data dictionary. */
export function citationText(cmsRelease: string, year = 2026): string {
  return (
    `Mellamputi, V. (${year}). Lights On: CMS nursing home emergency power citations matched to ` +
    `National Weather Service winter alerts (CMS release ${cmsRelease}) [Data set and website]. ${SITE_URL}/research`
  );
}
