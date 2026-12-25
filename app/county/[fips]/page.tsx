import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CountyAlert, CountyInside, CountyMap, HiddenRows } from "@/components/live/LiveAlerts";
import { CountyForecast } from "@/components/ui/CountyForecast";
import { ShareTools } from "@/components/ui/ShareTools";
import { ShowAll } from "@/components/ui/ShowAll";
import { MapKey } from "@/components/ui/StormMap";
import {
  citationsFor,
  countySummary,
  dataSource,
  formatCount,
  homeName,
  rankHome,
  TIER_WORDS,
  isKnownPlace,
  place,
  ANY_POWER_HEAT_WORDS,
  CITED_WORDS,
} from "@/lib/data";
import type { Tier } from "@/lib/data/rank";
import { countyMapFrame } from "@/lib/ui/map";
import { Groups, groupsHtml, type Row } from "./rows";
import { pageMeta } from "@/lib/ui/page-meta";

type Props = { params: Promise<{ fips: string }> };

const FIPS = /^\d{5}$/;

export async function generateMetadata({ params }: Props) {
  const { fips } = await params;
  if (!FIPS.test(fips)) return { title: "County not found — Lights On" };
  const p = place(fips);
  const name = `${p.countyFull}, ${p.stateName}`;
  return pageMeta({
    title: `${name} — Lights On`,
    description: `Nursing homes in ${name}, with their emergency power and supply citations and any winter alert there now.`,
    path: `/county/${fips}`,
    ownImage: true,
  });
}

/** How many homes the county list shows before "Show all". */
const FIRST_ROWS = 10;

function HomeList({ rows, fips }: { rows: Row[]; fips: string }) {
  const first = rows.slice(0, FIRST_ROWS);
  const rest = rows.slice(FIRST_ROWS);
  return (
    <>
      <Groups rows={first} after={null} />
      {rest.length ? (
        <ShowAll summary={`Show all ${formatCount(rows.length)} homes`}>
          <HiddenRows fips={fips} html={groupsHtml(rest, first[first.length - 1]?.r.tier ?? null)} />
        </ShowAll>
      ) : null}
    </>
  );
}

async function County({ params }: Props) {
  const { fips } = await params;
  if (!FIPS.test(fips)) notFound();
  const c = countySummary(fips, null);
  if (c.homes.length === 0 && !isKnownPlace(fips)) notFound();
  const partial = c.residentsReported < c.homes.length;
  const map = countyMapFrame(fips);
  const rows: Row[] = c.homes.map((home, i) => ({
    home,
    n: i + 1,
    r: rankHome(home, citationsFor(home)),
  }));
  const noDateCount = rows.filter((row) => row.r.tier <= 2).length;

  return (
    <>
      <section className="title">
        <div className="wrap">
          <p className="crumb">
            <Link href="/">Tonight</Link> / {c.stateName}
          </p>
          <CountyAlert fips={fips} />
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
          {c.homes.length > 0 ? <CountyInside fips={fips} county={c.countyFull} /> : null}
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
            <HomeList rows={rows} fips={fips} />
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
                  <CountyMap
                    fips={fips}
                    viewBox={map.viewBox}
                    cited={map.citedByCounty}
                    label={`Close-up map around ${c.countyFull}, ${c.stateName}. The county is the lighter area.`}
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

/** The page waits for its (in-memory) data and arrives whole, so it reads fine with JavaScript off. */
export const instant = false;

/** Made fresh for each visit and never saved, like /home/[ccn]. */
export default async function Page(props: Props) {
  await connection();
  return <County {...props} />;
}
