/**
 * The small county card that other sites put in an iframe (/embed/county/<fips>).
 * Pure string building (no React, no layout) so the page is a complete, tiny HTML document with no cookies and no scripts.
 * Every piece of text that comes from data goes through esc().
 */

export const SITE_URL = "https://lights-on-theta.vercel.app";

export type EmbedTheme = "auto" | "light" | "dark";

export type EmbedCardData = {
  fips: string;
  countyFull: string;
  stateName: string;
  /** Homes the CMS file lists in this county. */
  homeCount: number;
  /** Homes cited for emergency power or supplies (the amber number everywhere on the site). */
  citedCount: number;
  /** Headline of the alert covering the county, or null. */
  alertHeadline: string | null;
  /** Plain end time for the alert (latest end across all its events), already formatted. */
  alertUntil: string | null;
  /** Other events active in the county besides the headline one. */
  otherEvents?: string[];
  /** Set when the alert comes from the last saved NWS copy (the live feed did not answer): "Dec 18, 6:30 PM PT". */
  savedAt?: string | null;
  /** Sentence shown when there is no alert (says if the feed was down). */
  noAlertText: string;
  /** False when the NWS feed gave nothing at all (no live, saved or sample copy). Default true. */
  feedAnswered?: boolean;
  sample: boolean;
};

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ESC[ch]);

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export function parseTheme(value: string | null | undefined): EmbedTheme {
  return value === "light" || value === "dark" ? value : "auto";
}

const LIGHT = "--bg:#F3EFE6;--fg:#0D141C;--muted:#4A5560;--lamp:#8A5A00;--alert:#A3361A;--tint:#E6E0D3;--link:#0D141C";
const DARK = "--bg:#0D141C;--fg:#F3EFE6;--muted:#B3BECA;--lamp:#F5B544;--alert:#FF8A5B;--tint:#18222E;--link:#9CC3DE";

function css(theme: EmbedTheme): string {
  const root =
    theme === "dark"
      ? `:root{${DARK}}`
      : theme === "light"
        ? `:root{${LIGHT}}`
        : `:root{${LIGHT}}@media (prefers-color-scheme:dark){:root{${DARK}}}`;
  return (
    `${root}` +
    `*{box-sizing:border-box}html,body{margin:0}` +
    `body{background:var(--bg);color:var(--fg);font:16px/1.45 Barlow,system-ui,-apple-system,"Segoe UI",sans-serif;padding:16px}` +
    `.card{max-width:520px;margin:0 auto;background:var(--tint);border-radius:8px;padding:16px;box-shadow:0 1px 6px rgba(0,0,0,.15)}` +
    `.kick{margin:0 0 4px;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}` +
    `h1{margin:0 0 8px;font:700 22px/1.2 "Barlow Condensed","Arial Narrow",sans-serif}` +
    `.alert{margin:0 0 12px;font-weight:600;color:var(--alert)}.quiet{margin:0 0 12px;color:var(--muted)}` +
    `.nums{display:flex;gap:24px;margin:0 0 12px;padding:0;list-style:none}` +
    `.nums b{display:block;font:700 34px/1 "Barlow Condensed","Arial Narrow",sans-serif}` +
    `.nums .c b{color:var(--lamp)}.nums span{font-size:14px;color:var(--muted)}` +
    `.note{margin:0 0 12px;font-size:13px;color:var(--muted)}` +
    `a{color:var(--link);font-weight:600}a:focus-visible{outline:3px solid var(--lamp);outline-offset:2px}`
  );
}

/** The whole HTML document for one county. */
export function renderEmbedCard(d: EmbedCardData, theme: EmbedTheme = "auto"): string {
  const place = `${d.countyFull}, ${d.stateName}`;
  const href = `${SITE_URL}/county/${encodeURIComponent(d.fips)}`;
  const others = d.otherEvents ?? [];
  const article = d.alertHeadline && /^[AEIOU]/i.test(d.alertHeadline) ? "an" : "a";
  const until = d.alertUntil ? (others.length ? ` · the last one ends ${esc(d.alertUntil)}` : ` until ${esc(d.alertUntil)}`) : "";
  const alsoText = others.length ? ` · also ${others.map(esc).join(", ")}` : "";
  const saved = d.savedAt ? ` · from the last saved NWS copy (${esc(d.savedAt)}), may have ended` : "";
  const alertLine = d.alertHeadline
    ? `<p class="alert">Under ${article} ${esc(d.alertHeadline)}${alsoText}${until}${saved}</p>`
    : `<p class="quiet">${esc(d.noAlertText)}</p>`;
  // With no alert and no live feed we cannot count homes inside an alert, so show a dash, not a measured 0.
  const feedKnown = d.alertHeadline !== null || d.feedAnswered !== false;
  const nums = d.homeCount
    ? `<ul class="nums"><li><b>${d.alertHeadline ? d.homeCount.toLocaleString("en-US") : feedKnown ? "0" : "–"}</b><span>${
        d.alertHeadline ? (d.homeCount === 1 ? "nursing home inside the alert now" : "nursing homes inside the alert now") : feedKnown ? "homes inside an alert now" : "homes inside an alert: not known right now"
      }</span></li><li class="c"><b>${d.citedCount.toLocaleString("en-US")}</b><span>${
        d.citedCount === 1 ? "was" : "were"
      } cited for emergency power or supplies</span></li></ul>`
    : `<p class="quiet">The CMS file lists no Medicare or Medicaid nursing homes in this county.</p>`;
  const sample = d.sample ? `<p class="note">Sample data: these homes are made up.</p>` : "";
  const summary = d.homeCount
    ? `${plural(d.homeCount, "nursing home", "nursing homes")} in ${place}; ${plural(d.citedCount, "was", "were")} cited for emergency power or supplies.`
    : `No nursing homes listed in ${place}.`;
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="robots" content="noindex">` +
    `<meta name="color-scheme" content="${theme === "auto" ? "light dark" : theme}">` +
    `<title>${esc(place)} — Lights On</title><style>${css(theme)}</style></head><body>` +
    `<article class="card" aria-label="${esc(summary)}">` +
    `<p class="kick">Lights On</p><h1>${esc(place)}</h1>${alertLine}${nums}${sample}` +
    `<p class="note">Federal CMS inspection data, last 3 years. A citation is not a verdict on who is safe.</p>` +
    `<a href="${esc(href)}" target="_blank" rel="noopener">See every home in ${esc(d.countyFull)} on Lights On</a>` +
    `</article></body></html>`
  );
}

/** Small page for a county code that does not exist. */
export function renderEmbedNotFound(theme: EmbedTheme = "auto"): string {
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="robots" content="noindex"><title>County not found — Lights On</title><style>${css(theme)}</style></head><body>` +
    `<article class="card"><p class="kick">Lights On</p><h1>County not found</h1>` +
    `<p class="quiet">That county code is not in the data. It should be five digits, like 53033.</p>` +
    `<a href="${SITE_URL}/find" target="_blank" rel="noopener">Find a county on Lights On</a></article></body></html>`
  );
}
