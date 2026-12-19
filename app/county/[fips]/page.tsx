import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertLine } from "@/components/ui/AlertLine";
import { CountyForecast } from "@/components/ui/CountyForecast";
import { ShareTools } from "@/components/ui/ShareTools";
import { ShowAll } from "@/components/ui/ShowAll";
import { MapKey, StormMap } from "@/components/ui/StormMap";
import { loadAlertsWithAreas } from "@/app/api/v1/_lib/alerts";
import { insideFor } from "@/lib/geo/inside";
import type { CountyArea } from "@/lib/alerts/areas";
import {
  citationsFor,
  countySummary,
  dataSource,
  loadHomes,
  formatCount,
  formatStamp,
  formatPhone,
  homeName,
  insideCounts,
  isCitedTag,
  plural,
  rankHome,
  TIER_WORDS,
  phoneFor,
  isKnownPlace,
  place,
  residentsText,
  telHref,
  titleCase,
  ANY_POWER_HEAT_WORDS,
  CITED_WORDS,
} from "@/lib/data";
import type { Home } from "@/lib/schema";
import type { Rank, Tier } from "@/lib/data/rank";
import { countyMap } from "@/lib/ui/map";

const NO_DATE = "no correction date listed";

type Props = { params: Promise<{ fips: string }> };

const FIPS = /^\d{5}$/;

export async function generateMetadata({ params }: Props) {
  const { fips } = await params;
  if (!FIPS.test(fips)) return { title: "County not found — Lights On" };
  const p = place(fips);
  return { title: `${p.countyFull}, ${p.stateName} — Lights On` };
}

/** Alt-text sentence for the amber dots (homes in an alerted county and cited, anywhere in the map's box). */
const amberWords = (n: number) =>
  n === 0
    ? `No amber dots: no home on this map is both in an alerted county and ${CITED_WORDS}.`
    : `${n === 1 ? "One amber dot is a home" : `${formatCount(n)} amber dots are homes`} in an alerted county and ${CITED_WORDS}.`;

/** How many homes the county list shows before "Show all". */
const FIRST_ROWS = 10;

/** `outside` = the county has an alert, but this home's point is outside the zones or shape it names. */
type Row = { home: Home; n: number; r: Rank; outside: boolean };

function HomeRow({ home, n: rank, r, outside }: Row) {
  const kind = !r.setBy ? "m" : isCitedTag(r.setBy.tag) ? "a" : "c";
  const noDate = r.reason.endsWith(NO_DATE);
  const main = noDate ? r.reason.slice(0, -NO_DATE.length).replace(/,\s*$/, "") : r.reason;
  const phone = phoneFor(home);
  const tel = telHref(phone);
  const residents = residentsText(home.residents);
  return (
    <li>
      <Link href={`/home/${home.ccn}`}>
        <span className="rk">{String(rank).padStart(2, "0")}</span>
        <span className="nm">{homeName(home.name)}</span>
        <span className="wh">
          {titleCase(home.city)}
          {residents ? ` · ${residents}` : ""}
          {outside ? " · outside the alert area" : ""}
        </span>
        <span className={`st ${kind}`}>
          <span className="sr-only">Why it is here: </span>
          {main}
          {noDate ? (
            <>
              {" · "}
              <span className="alert">{NO_DATE}</span>
            </>
          ) : null}
        </span>
      </Link>
      {tel ? (
        <a className="tel" href={tel}>
          Call <span className="sr-only">{homeName(home.name)} at </span>
          {formatPhone(phone)}
        </a>
      ) : null}
    </li>
  );
}

/** Group heading inside the list: the first group says "Call first", the rest "Then" (same words as the call list). */
const groupHeading = (tier: Tier, first: boolean) => `${first ? "Call first" : "Then"} · ${TIER_WORDS[tier]}`;

/** Rows in runs of the same rank group, each run under its own heading. `after` = the tier shown just before. */
function Groups({ rows, after }: { rows: Row[]; after: Tier | null }) {
  const runs: Row[][] = [];
  for (const row of rows) {
    const last = runs[runs.length - 1];
    if (last && last[0].r.tier === row.r.tier) last.push(row);
    else runs.push([row]);
  }
  return (
    <>
      {runs.map((run) => {
        const tier = run[0].r.tier;
        const continued = run[0] === rows[0] && after === tier;
        return (
          <div key={run[0].n}>
            {continued ? null : <h3 className="grp">{groupHeading(tier, run[0].n === 1)}</h3>}
            <ol className="homes" start={run[0].n}>
              {run.map((row) => (
                <HomeRow key={row.home.ccn} {...row} />
              ))}
            </ol>
          </div>
        );
      })}
    </>
  );
}

function HomeList({ rows }: { rows: Row[] }) {
  const first = rows.slice(0, FIRST_ROWS);
  const rest = rows.slice(FIRST_ROWS);
  return (
    <>
      <Groups rows={first} after={null} />
      {rest.length ? (
        <ShowAll summary={`Show all ${formatCount(rows.length)} homes`}>
          <Groups rows={rest} after={first[first.length - 1]?.r.tier ?? null} />
        </ShowAll>
      ) : null}
    </>
  );
}

/**
 * Homes inside the alert's own zones or shape vs every home in the county (JUDGES-PROF round 2, King County WA:
 * a Cascades-only warning covers none of Seattle's homes). Same count as the home page and /api/v1/county.
 */
function InsideLine({ homes, area, county }: { homes: Home[]; area: CountyArea | undefined; county: string }) {
  const inside = insideCounts(homes, area);
  const all = homes.length;
  const data = { "data-testid": "county-inside", "data-inside": inside.homes, "data-homes": all, "data-inside-cited": inside.lampCited };
  if (inside.homes === all) {
    return (
      <p className="inside-line" {...data}>
        {area?.whole ? "The alert covers the whole county, so " : ""}
        {all === 1 ? "the home here counts" : `all ${formatCount(all)} homes here count`} as inside the alert area.
      </p>
    );
  }
  const out = all - inside.homes;
  return (
    <p className="inside-line" {...data}>
      Inside the alert area: <strong>{formatCount(inside.homes)}</strong> of {plural(all, "home")}
      {inside.homes > 0 ? (
        <>
          , <em>{formatCount(inside.lampCited)}</em> cited
        </>
      ) : null}
      . The other {formatCount(out)} {out === 1 ? "is" : "are"} in {county} but outside the forecast zones or map shape
      the alert names.
    </p>
  );
}

async function County({ params }: Props) {
  const { fips } = await params;
  if (!FIPS.test(fips)) notFound();
  // Same alerts AND areas as / and /api/v1/county, so "inside" means the same thing everywhere.
  const alerts = await loadAlertsWithAreas();
  const alert = alerts.counties.find((c) => c.fips === fips) ?? null;
  const c = countySummary(fips, alert);
  if (c.homes.length === 0 && !alert && !isKnownPlace(fips)) notFound();
  const saved = alerts.source === "snapshot";
  const noAlert =
    alerts.source === "live" || alerts.source === "sample"
      ? "No winter alert here right now."
      : saved
        ? `No winter alert here in the last saved NWS copy${alerts.asOf ? ` (${formatStamp(alerts.asOf)})` : ""}. The live feed did not answer, so this may have changed.`
        : "The NWS alert feed is not answering right now, so I can't say if there is an alert here.";
  const partial = c.residentsReported < c.homes.length;
  const alertFips = alerts.counties.map((a) => a.fips);
  const map = countyMap(alertFips, fips);
  const area = alert ? alerts.areas[fips] : undefined;
  const rows: Row[] = c.homes.map((home, i) => ({
    home,
    n: i + 1,
    r: rankHome(home, citationsFor(home)),
    outside: alert != null && insideFor(home, area).inside === "county-only",
  }));
  const noDateCount = rows.filter((row) => row.r.tier <= 2).length;
  const amber = map?.counts.lamp ?? 0;

  return (
    <>
      <section className="title">
        <div className="wrap">
          <p className="crumb">
            <Link href="/">Tonight</Link> / {c.stateName}
          </p>
          {alert ? (
            <AlertLine alert={alert} prefix="All or part of this county is under a " savedAt={saved ? alerts.asOf : null} />
          ) : (
            <p className="alertline">{noAlert}</p>
          )}
          <h1>
            {c.countyFull}, {c.stateName}
          </h1>
          {c.homes.length === 0 ? (
            <p className="count-sentence">
              The CMS file lists no Medicare or Medicaid nursing homes in{" "}
              {c.countyFull}. Try{" "}
              <Link href="/search">searching by city or ZIP</Link> for homes
              nearby.
            </p>
          ) : (
            <p className="count-sentence">
              {c.countyFull} has <strong>{formatCount(c.homes.length)}</strong>{" "}
              {c.homes.length === 1 ? "nursing home" : "nursing homes"}
              {c.residentsReported > 0 ? (
                <>
                  , with about <strong>{formatCount(c.residents)}</strong>{" "}
                  people living in{" "}
                  {partial
                    ? `the ${formatCount(c.residentsReported)} that report it`
                    : "them"}{" "}
                  on an average day
                </>
              ) : null}
              . <em>{formatCount(c.lampCited)}</em> of them {c.lampCited === 1 ? "was" : "were"} {CITED_WORDS}.{" "}
              <strong>{formatCount(c.anyCited)}</strong>{" "}
              {c.anyCited === 1 ? "has" : "have"} {ANY_POWER_HEAT_WORDS}.
            </p>
          )}
          {alert && c.homes.length > 0 ? <InsideLine homes={c.homes} area={area} county={c.countyFull} /> : null}
          <ShareTools />
          {c.homes.length > 0 ? (
            <CountyForecast
              fips={fips}
              names={Object.fromEntries(c.homes.map((h) => [h.ccn, homeName(h.name)]))}
            />
          ) : null}
        </div>
      </section>

      {c.homes.length === 0 ? null : (
        <section className="wrap split home">
          <div id="list">
            <h2 className="label">Who to call first</h2>
            <p className="sorted">
              <strong>{formatCount(noDateCount)}</strong> {noDateCount === 1 ? "home here has" : "homes here have"} a
              power, generator or supplies citation with <strong>no correction date listed</strong>.
              {noDateCount === 0 ? "" : noDateCount === 1 ? " That home comes first." : " Those come first."}
            </p>
            <details className="how">
              <summary>How the order works</summary>
              <ol>
                {([1, 2, 3, 4, 5] as Tier[]).map((tier) => (
                  <li key={tier}>{TIER_WORDS[tier]}.</li>
                ))}
              </ol>
              <p>
                Inside each group, repeats and newer citations go higher. Each row shows the one citation that put it
                there. The order says who to check first, not who is safe.
              </p>
            </details>
            {dataSource() === "sample" ? (
              <p className="sample">Sample data: these homes are made up.</p>
            ) : null}
            <HomeList rows={rows} />
            <p className="more">
              <Link href={`/for-responders?county=${fips}`}>
                Print a call list
              </Link>
            </p>
          </div>
          <div>
            {map ? (
              <>
                <figure className="map" style={{ marginBottom: 0 }}>
                  <div className="tag">
                    <span>{c.countyFull}, lighter blue</span>
                    <span>{c.stateName}</span>
                  </div>
                  <StormMap
                    map={map}
                    label={`Close-up map around ${c.countyFull}, ${c.stateName}. The county is the lighter area. ${amberWords(amber)}`}
                    src={`/map/${fips}.svg?v=${encodeURIComponent(alerts.asOf ?? "")}`}
                  />
                </figure>
                <MapKey dim={false} />
              </>
            ) : (
              <p className="sevkey">
                {fips.startsWith("09")
                  ? "No map for this area yet: the county map I use is from before Connecticut switched to planning regions."
                  : "No map shape for this area yet."}
              </p>
            )}
          </div>
        </section>
      )}
    </>
  );
}

/** One example so the route builds; every other page renders on first visit, then is cached like the alerts. */
export function generateStaticParams() {
  return [{ fips: loadHomes()[0]?.countyFips ?? "53033" }];
}

/** Cached whole-page render: the HTML arrives complete, so the page reads fine with JavaScript off. */
export default async function Page(props: Props) {
  "use cache";
  return <County {...props} />;
}
