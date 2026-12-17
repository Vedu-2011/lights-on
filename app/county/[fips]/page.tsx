import Link from "next/link";
import { AlertLine } from "@/components/ui/AlertLine";
import { CountyForecast } from "@/components/ui/CountyForecast";
import { MapKey, StormMap } from "@/components/ui/StormMap";
import { loadAlerts } from "@/lib/data/cached";
import {
  citationsFor,
  countySummary,
  dataSource,
  loadHomes,
  formatCount,
  isKnownPlace,
  place,
  titleCase,
} from "@/lib/data";
import type { Home } from "@/lib/schema";
import { buildMap } from "@/lib/ui/map";
import { homeStatus } from "@/lib/ui/status";

type Props = { params: Promise<{ fips: string }> };

const FIPS = /^\d{5}$/;

export async function generateMetadata({ params }: Props) {
  const { fips } = await params;
  if (!FIPS.test(fips)) return { title: "County not found — Lights On" };
  const p = place(fips);
  return { title: `${p.countyFull}, ${p.stateName} — Lights On` };
}

function HomeRow({ home, rank }: { home: Home; rank: number }) {
  const s = homeStatus(home, citationsFor(home));
  const [main, fix] = s.noDate
    ? [s.text.replace(" · no correction date listed", ""), true]
    : [s.text, false];
  return (
    <li>
      <Link href={`/home/${home.ccn}`}>
        <span className="rk">{String(rank).padStart(2, "0")}</span>
        <span className="nm">{titleCase(home.name)}</span>
        <span className="wh">
          {titleCase(home.city)}
          {home.residents != null
            ? ` · about ${formatCount(Math.round(home.residents))} residents`
            : ""}
        </span>
        <span className={`st ${s.kind}`}>
          {main}
          {fix ? (
            <>
              {" · "}
              <span className="alert">no correction date listed</span>
            </>
          ) : null}
        </span>
      </Link>
    </li>
  );
}

function NotFound({ fips }: { fips: string }) {
  return (
    <section className="title">
      <div className="wrap">
        <p className="crumb">
          <Link href="/">Tonight</Link>
        </p>
        <h1>No nursing homes found here</h1>
        <p className="sub">
          I could not find any nursing homes for county code{" "}
          {FIPS.test(fips) ? fips : "that you typed"}. Try{" "}
          <Link href="/search">finding a home by name, city or ZIP</Link>, or go
          back to <Link href="/">tonight&apos;s list</Link>.
        </p>
      </div>
    </section>
  );
}

async function County({ params }: Props) {
  const { fips } = await params;
  if (!FIPS.test(fips)) return <NotFound fips={fips} />;
  const alerts = await loadAlerts();
  const alert = alerts.counties.find((c) => c.fips === fips) ?? null;
  const c = countySummary(fips, alert);
  if (c.homes.length === 0 && !alert && !isKnownPlace(fips))
    return <NotFound fips={fips} />;
  const saved = alerts.source === "snapshot";
  const noAlert =
    alerts.source === "live" || alerts.source === "sample"
      ? "No winter alert here right now."
      : saved
        ? "No winter alert here in the last saved NWS copy. The live feed did not answer, so this may have changed."
        : "The NWS alert feed is not answering right now, so I can't say if there is an alert here.";
  const partial = c.residentsReported < c.homes.length;
  const alertFips = alerts.counties.map((a) => a.fips);
  const map = buildMap({
    alertFips,
    focus: [fips],
    selected: fips,
    labelFips: [fips],
    padFrac: 1.5,
  });

  return (
    <>
      <section className="title">
        <div className="wrap">
          <p className="crumb">
            <Link href="/">Tonight</Link> / {c.stateName}
          </p>
          {alert ? (
            <AlertLine alert={alert} saved={saved} />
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
              emergency power or heat. Counting generator tests and wiring too,{" "}
              <strong>{formatCount(c.anyCited)}</strong>{" "}
              {c.anyCited === 1 ? "has" : "have"} at least one power citation.
            </p>
          )}
          {c.homes.length > 0 ? (
            <CountyForecast
              fips={fips}
              names={Object.fromEntries(c.homes.map((h) => [h.ccn, titleCase(h.name)]))}
            />
          ) : null}
        </div>
      </section>

      {c.homes.length === 0 ? null : (
        <section className="wrap split home">
          <div id="list">
            <p className="label">Who to call first</p>
            <p className="sorted">
              Sorted by what inspectors found: first, emergency power or heat
              with no correction date listed. Then the same rule cited at two or
              more inspection cycles. Then serious findings (CMS severity G to
              L). Then emergency power or heat that CMS lists as corrected. Then
              all other power citations. Same group: more residents first. The
              order says who to check first, not who is safe.
            </p>
            {dataSource() === "sample" ? (
              <p className="sample">Sample data: these homes are made up.</p>
            ) : null}
            <ol className="homes">
              {c.homes.map((h, i) => (
                <HomeRow key={h.ccn} home={h} rank={i + 1} />
              ))}
            </ol>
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
