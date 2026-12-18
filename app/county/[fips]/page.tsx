import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertLine } from "@/components/ui/AlertLine";
import { CountyForecast } from "@/components/ui/CountyForecast";
import { ShareTools, ShowAll } from "@/components/ui/ShareTools";
import { MapKey, StormMap } from "@/components/ui/StormMap";
import { loadAlerts } from "@/lib/data/cached";
import {
  citationsFor,
  countySummary,
  dataSource,
  loadHomes,
  formatCount,
  formatStamp,
  formatPhone,
  homeName,
  HEADLINE_IN,
  HEADLINE_OUT,
  isCitedTag,
  rankHome,
  phoneFor,
  isKnownPlace,
  place,
  residentsText,
  telHref,
  titleCase,
  ANY_POWER_HEAT_WORDS,
} from "@/lib/data";
import type { Home } from "@/lib/schema";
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

/** How many homes the county list shows before "Show all". */
const FIRST_ROWS = 10;

function HomeRow({ home, rank }: { home: Home; rank: number }) {
  const r = rankHome(home, citationsFor(home));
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
        {r.tier < 5 ? (
          <span className="why">
            <span className={`hl ${r.inHeadline ? "in" : "out"}`}>{r.inHeadline ? HEADLINE_IN : HEADLINE_OUT}</span>
          </span>
        ) : null}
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

function HomeList({ homes }: { homes: Home[] }) {
  const first = homes.slice(0, FIRST_ROWS);
  const rest = homes.slice(FIRST_ROWS);
  return (
    <>
      <ol className="homes">
        {first.map((h, i) => (
          <HomeRow key={h.ccn} home={h} rank={i + 1} />
        ))}
      </ol>
      {rest.length ? (
        <ShowAll summary={`Show all ${formatCount(homes.length)} homes`}>
          <ol className="homes" start={FIRST_ROWS + 1}>
            {rest.map((h, i) => (
              <HomeRow key={h.ccn} home={h} rank={FIRST_ROWS + i + 1} />
            ))}
          </ol>
        </ShowAll>
      ) : null}
    </>
  );
}

async function County({ params }: Props) {
  const { fips } = await params;
  if (!FIPS.test(fips)) notFound();
  const alerts = await loadAlerts();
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

  return (
    <>
      <section className="title">
        <div className="wrap">
          <p className="crumb">
            <Link href="/">Tonight</Link> / {c.stateName}
          </p>
          {alert ? (
            <AlertLine alert={alert} savedAt={saved ? alerts.asOf : null} />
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
              . Inspectors cited <em>{formatCount(c.lampCited)}</em> of them for
              emergency power or heat. <strong>{formatCount(c.anyCited)}</strong>{" "}
              {c.anyCited === 1 ? "has" : "have"} {ANY_POWER_HEAT_WORDS}.
            </p>
          )}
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
            <p className="label">Who to call first</p>
            <p className="sorted">
              Homes with a citation that has <strong>no correction date
              listed</strong> come first: homes in the headline count (cited for
              emergency power or heat), then the rest. Next, the other homes in
              the headline count, then everyone else with a power, generator or
              heat citation. Repeats and newer citations go higher. Each row
              shows the one citation that put it there. The order says who to
              check first, not who is safe.
            </p>
            {dataSource() === "sample" ? (
              <p className="sample">Sample data: these homes are made up.</p>
            ) : null}
            <HomeList homes={c.homes} />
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
                    label={`Close-up map around ${c.countyFull}, ${c.stateName}. The county is the lighter area. Amber dots are homes cited for emergency power or heat.`}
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
