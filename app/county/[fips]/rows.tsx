import Link from "next/link";
import { OutsideNote } from "@/components/live/LiveAlerts";
import {
  formatPhone,
  homeName,
  isCitedTag,
  phoneFor,
  residentsText,
  telHref,
  titleCase,
  TIER_WORDS,
} from "@/lib/data";
import type { Home } from "@/lib/schema";
import type { Rank, Tier } from "@/lib/data/rank";

const NO_DATE = "no correction date listed";

export type Row = { home: Home; n: number; r: Rank };

/** Everything a row shows, worked out once, so the React row and the HTML-string row can't drift apart. */
function rowParts({ home, n, r }: Row) {
  const noDate = r.reason.endsWith(NO_DATE);
  const phone = phoneFor(home);
  const residents = residentsText(home.residents);
  return {
    href: `/home/${home.ccn}`,
    rank: String(n).padStart(2, "0"),
    name: homeName(home.name),
    where: `${titleCase(home.city)}${residents ? ` · ${residents}` : ""}`,
    kind: !r.setBy ? "m" : isCitedTag(r.setBy.tag) ? "a" : "c",
    noDate,
    main: noDate ? r.reason.slice(0, -NO_DATE.length).replace(/,\s*$/, "") : r.reason,
    tel: telHref(phone),
    phone: formatPhone(phone),
  };
}

export function HomeRow(row: Row) {
  const p = rowParts(row);
  return (
    <li>
      <Link href={p.href}>
        <span className="rk">{p.rank}</span>
        <span className="nm">{p.name}</span>
        <span className="wh">
          {p.where}
          <OutsideNote ccn={row.home.ccn} fips={row.home.countyFips} />
        </span>
        <span className={`st ${p.kind}`}>
          <span className="sr-only">Why it is here: </span>
          {p.main}
          {p.noDate ? (
            <>
              {" · "}
              <span className="alert">{NO_DATE}</span>
            </>
          ) : null}
        </span>
      </Link>
      {p.tel ? (
        <a className="tel" href={p.tel}>
          Call <span className="sr-only">{p.name} at </span>
          {p.phone}
        </a>
      ) : null}
    </li>
  );
}

/** Group heading inside the list: the first group says "Call first", the rest "Then" (same words as the call list). */
const groupHeading = (tier: Tier, first: boolean) => `${first ? "Call first" : "Then"} · ${TIER_WORDS[tier]}`;

/** Rows in runs of the same rank group. `after` = the tier shown just before, so a run that continues it gets no heading. */
function runsOf(rows: Row[], after: Tier | null) {
  const runs: Row[][] = [];
  for (const row of rows) {
    const last = runs[runs.length - 1];
    if (last && last[0].r.tier === row.r.tier) last.push(row);
    else runs.push([row]);
  }
  return runs.map((run) => ({
    run,
    heading: run[0] === rows[0] && after === run[0].r.tier ? null : groupHeading(run[0].r.tier, run[0].n === 1),
  }));
}

/** Rows in runs of the same rank group, each run under its own heading. */
export function Groups({ rows, after }: { rows: Row[]; after: Tier | null }) {
  return (
    <>
      {runsOf(rows, after).map(({ run, heading }) => (
        <div key={run[0].n}>
          {heading === null ? null : <h3 className="grp">{heading}</h3>}
          <ol className="homes" start={run[0].n}>
            {run.map((row) => (
              <HomeRow key={row.home.ccn} {...row} />
            ))}
          </ol>
        </div>
      ))}
    </>
  );
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" };

/** The same escaping React uses for text and attribute values. */
export const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

function rowHtml(row: Row): string {
  const p = rowParts(row);
  const why = p.noDate ? `${esc(p.main)} · <span class="alert">${NO_DATE}</span>` : esc(p.main);
  const call = p.tel
    ? `<a class="tel" href="${esc(p.tel)}">Call <span class="sr-only">${esc(p.name)} at </span>${esc(p.phone ?? "")}</a>`
    : "";
  return (
    `<li><a href="${esc(p.href)}">` +
    `<span class="rk">${esc(p.rank)}</span>` +
    `<span class="nm">${esc(p.name)}</span>` +
    `<span class="wh">${esc(p.where)}<span data-outside="${esc(row.home.ccn)}"></span></span>` +
    `<span class="st ${p.kind}"><span class="sr-only">Why it is here: </span>${why}</span>` +
    `</a>${call}</li>`
  );
}

/**
 * The same markup as <Groups>, as one string, for the rows hidden under "Show all" (PERF-R10 fix 1). React hydrates a
 * string as one node instead of ~10 nodes per home, so a big county (Harris: 100+ homes) stops blocking the phone
 * after load. Every value from the CMS file goes through `esc`. Hidden-row links are plain links (no prefetch).
 */
export function groupsHtml(rows: Row[], after: Tier | null): string {
  return runsOf(rows, after)
    .map(
      ({ run, heading }) =>
        `<div>${heading === null ? "" : `<h3 class="grp">${esc(heading)}</h3>`}` +
        `<ol class="homes" start="${esc(String(run[0].n))}">${run.map(rowHtml).join("")}</ol></div>`,
    )
    .join("");
}
