import Link from "next/link";
import { HomeFindings } from "@/components/ui/HomeFindings";
import { MapKey, StormMap } from "@/components/ui/StormMap";
import { loadAlerts } from "@/lib/data/cached";
import {
  dataSource,
  formatCount,
  formatDay,
  formatShortStamp,
  formatStamp,
  joinAlerts,
  loadMeta,
  plural,
  type CountySummary,
  type LoadedAlerts,
  type Tonight,
  tagLabel,
  ANY_POWER_HEAT_WORDS,
} from "@/lib/data";
import { describeOffMap, hasShape, homeMaps } from "@/lib/ui/map";

const TOP_ROWS = 8;

function CountyRow({ c }: { c: CountySummary }) {
  return (
    <li>
      <Link href={`/county/${c.fips}`}>
        <span className="cn">
          {c.county}, {c.stateCode}
        </span>
        <span className="ev">
          {c.alert.headline}
          {c.alert.events.length > 1 ? " and more · last ends " : " until "}
          {formatShortStamp(c.alert.expires)} PT · {plural(c.homes, "home")}
        </span>
        <span className="num">
          <b className={c.lampCited === 0 ? "zero" : undefined}>{formatCount(c.lampCited)}</b>
          <span>cited</span>
        </span>
      </Link>
    </li>
  );
}

/** One line saying who the site is for (judges round 2). */
const FOR_WHO = "For emergency managers, first responders and families with someone in a nursing home.";

/** Above the fold on a phone: the 3 counties with the most cited homes, the first as the big button. */
function TopCountyButton({ tonight }: { tonight: Tonight }) {
  const top = tonight.counties.filter((c) => c.homes > 0).slice(0, 3);
  if (top.length === 0) return null;
  const why = (c: CountySummary) => (c.lampCited > 0 ? plural(c.lampCited, "cited home") : plural(c.homes, "home"));
  const [first, ...rest] = top;
  return (
    <>
      <p className="go">
        <Link className="btn" href={`/county/${first.fips}`}>
          Start with {first.county}, {first.stateCode} <span className="go-n">· {why(first)}</span>
        </Link>
        <a className="go-map" href="#tonight-map">
          See the map
        </a>
      </p>
      {rest.length ? (
        <p className="go-next">
          Then:{" "}
          {rest.map((c, i) => (
            <span key={c.fips}>
              {i ? " · " : ""}
              <Link href={`/county/${c.fips}`}>
                {c.county}, {c.stateCode}
              </Link>
              {/* no-break space: "(9 cited homes)" never sits alone on a line; long county names can still wrap */}
              {"\u00a0"}
              <span className="nowrap">({why(c)})</span>
            </span>
          ))}
        </p>
      ) : null}
    </>
  );
}

function Headline({ alerts, tonight, release }: { alerts: LoadedAlerts; tonight: Tonight; release: string }) {
  const t = tonight.totals;
  const when = alerts.asOf ? (
    <>
      Alerts as of {formatStamp(alerts.asOf)}
      {alerts.source === "snapshot" ? <span className="saved"> (saved copy)</span> : null}
      . Inspections from CMS data released {formatDay(release)}.
    </>
  ) : null;
  if (alerts.source === "none") {
    return (
      <section className="lede">
        <div className="wrap">
          <h1>The National Weather Service alert feed is not answering right now.</h1>
          <p className="after">
            You can still <Link href="/search">look up any nursing home</Link> or see how{" "}
            <Link href="/storm/uri-2021">Winter Storm Uri</Link> lines up with today&apos;s inspection records.
          </p>
        </div>
      </section>
    );
  }
  const saved = alerts.source === "snapshot";
  const savedNote = saved ? (
    <p className="after" style={{ marginTop: 0, fontSize: 15 }}>
      <span className="saved">The live NWS feed did not answer, so this is the last saved copy.</span> Some of these alerts
      may have ended, and new ones may have started.
    </p>
  ) : null;
  if (t.counties === 0) {
    return (
      <section className="lede">
        <div className="wrap">
          <h1>{saved ? "The last saved NWS copy showed no winter weather alerts." : "No winter weather alerts are active right now."}</h1>
          <p className="after">
            {when} See how <Link href="/storm/uri-2021">Winter Storm Uri</Link> lines up with today&apos;s inspection
            records.
          </p>
        </div>
      </section>
    );
  }
  return (
    <section className="lede">
      <div className="wrap">
        <p className="for">{FOR_WHO}</p>
        <h1>
          {saved ? <>In the last saved NWS copy, </> : null}
          <strong>{plural(t.counties, "county", "counties")}</strong>{" "}
          {saved ? (t.counties === 1 ? "was" : "were") : t.counties === 1 ? "is" : "are"} under winter weather alerts.{" "}
          <strong>{formatCount(t.homes)}</strong> nursing{" "}
          {saved ? (t.homes === 1 ? "home was" : "homes were") : t.homes === 1 ? "home is" : "homes are"} inside them. <em>{formatCount(t.lampCited)}</em> {t.lampCited === 1 ? "was" : "were"} cited by federal
          inspectors for problems with emergency power or heat.
        </h1>
        <TopCountyButton tonight={tonight} />
        <p className="after">
          Cited means an inspector wrote it up in the last three years. It doesn&apos;t mean a home will lose heat
          tonight. <b>It tells you who to call first.</b>
        </p>
        <p className="after" style={{ marginTop: 0, fontSize: 15 }}>
          {when}
        </p>
        {savedNote}
      </div>
    </section>
  );
}

function OffMapNote({ fips, tonight }: { fips: string[]; tonight: Tonight }) {
  const off = tonight.counties.filter((c) => fips.includes(c.fips));
  if (off.length === 0) return null;
  const homes = off.reduce((s, c) => s + c.homes, 0);
  const lamp = off.reduce((s, c) => s + c.lampCited, 0);
  return (
    <p className="map-note">
      Not on this map: {describeOffMap(fips)} ({plural(homes, "home")}
      {homes ? `, ${lamp === 0 ? "none" : formatCount(lamp)} cited for emergency power or heat` : ""}). They are in the
      list.
    </p>
  );
}

/**
 * Two server-drawn views, switched by two radio buttons and CSS only (works with JavaScript off):
 * the region with most alerts (default) and the whole US with the Alaska and Hawaii insets.
 */
function MapBlock({ alerts, tonight }: { alerts: LoadedAlerts; tonight: Tonight }) {
  const { alertFips, focus, region, offMap, labelFips, regionMap: map, usMap: us } = homeMaps(tonight);
  if (!map) return null;
  const v = encodeURIComponent(alerts.asOf ?? "");
  const top = labelFips.map((f) => tonight.counties.find((c) => c.fips === f)?.county).filter(Boolean);
  const label = `Map of the ${region.toLowerCase()}. ${plural(focus.length, "county", "counties")} under alerts are shaded lighter blue. ${plural(map.counts.lamp, "amber dot")} mark homes inside an alert that were cited for emergency power or heat${top.length ? `; the most are in ${top.join(", ")}` : ""}.`;
  const usLabel = us
    ? `Map of the whole United States, with Alaska and Hawaii in boxes at the lower left. Counties under winter alerts are shaded lighter blue. ${plural(us.counts.lamp, "amber dot")} mark homes inside an alert that were cited for emergency power or heat.`
    : "";
  const stamp = (
    <>
      Winter alerts · <b>{alerts.asOf ? formatStamp(alerts.asOf) : ""}</b>
      {alerts.source === "snapshot" ? " · saved copy" : ""}
    </>
  );
  return (
    <div className="mapviews">
      {us ? (
        <fieldset className="viewpick">
          <legend className="sr-only">Map view</legend>
          <input type="radio" name="mapview" id="mv-region" defaultChecked />
          <label htmlFor="mv-region">{region}</label>
          <input type="radio" name="mapview" id="mv-us" />
          <label htmlFor="mv-us">Whole US</label>
        </fieldset>
      ) : null}
      <div className="mv mv-region">
        <figure className="map" style={{ margin: 0 }}>
          <div className="tag">
            <span>{stamp}</span>
            <span>{region}</span>
          </div>
          <StormMap map={map} label={label} src={`/map/region.svg?v=${v}`} />
        </figure>
        <OffMapNote fips={offMap} tonight={tonight} />
        <MapKey />
      </div>
      {us ? (
        <div className="mv mv-us">
          <figure className="map" style={{ margin: 0 }}>
            <div className="tag">
              <span>{stamp}</span>
              <span>Whole US</span>
            </div>
            <StormMap map={us} label={usLabel} src={`/map/us.svg?v=${v}`} lazy />
          </figure>
          <OffMapNote fips={alertFips.filter((f) => !hasShape(f))} tonight={tonight} />
          <MapKey dim={false} />
        </div>
      ) : null}
    </div>
  );
}

export default async function Home() {
  const alerts = await loadAlerts();
  const meta = loadMeta();
  const tonight = joinAlerts(alerts.counties);
  const rows = tonight.counties;
  return (
    <>
      <Headline alerts={alerts} tonight={tonight} release={meta.release} />

      {rows.length ? (
        <section className="wrap split" id="tonight-map" aria-label="Map and county list">
          <MapBlock alerts={alerts} tonight={tonight} />
          <div>
            {dataSource() === "sample" ? (
              <p className="sample">Sample data: these counties and homes are made up.</p>
            ) : null}
            <h2 className="label">Counties under alerts, most cited homes first</h2>
            <ul className="counties">
              {rows.slice(0, TOP_ROWS).map((c) => (
                <CountyRow key={c.fips} c={c} />
              ))}
            </ul>
            {rows.length > TOP_ROWS ? (
              <details className="all-counties">
                <summary>All {formatCount(rows.length)} counties</summary>
                <ul className="counties">
                  {rows.slice(TOP_ROWS).map((c) => (
                    <CountyRow key={c.fips} c={c} />
                  ))}
                </ul>
              </details>
            ) : null}
            <p className="more">
              <Link href="/for-responders">Print a call list</Link> · <Link href="/search">Find a home by name</Link>
            </p>
            <p className="sevkey">
              &ldquo;Cited&rdquo; here = {tagLabel("E0041").toLowerCase()} (tag E0041) or {tagLabel("E0015").toLowerCase()} (tag
              E0015). {formatCount(tonight.totals.anyCited)} of the {formatCount(tonight.totals.homes)} homes have{" "}
              {ANY_POWER_HEAT_WORDS}.
              Each county page shows them all.
            </p>
          </div>
        </section>
      ) : null}

      <HomeFindings />

      <section className="band">
        <div className="wrap cols">
          <div>
            <h2>Why I built this</h2>
            <p>
              When a storm knocks out power, a nursing home runs on its generator. Federal inspectors check those
              generators and write down what they find. That record is public, but you have to look up one home at a
              time, and it says nothing about the weather.
            </p>
            <p>
              Lights On puts the two together: tonight&apos;s National Weather Service alerts, and three years of
              inspection records about power and heat, for every nursing home in the country.
            </p>
          </div>
          <div>
            <h2>What it can&apos;t tell you</h2>
            <p>
              A citation is a warning sign, not a prediction. A home with none can still have trouble. I don&apos;t rate
              homes or call any of them unsafe. I show what CMS wrote, the date, and whether CMS lists it as corrected.
            </p>
            <p>
              <Link href="/method">How I check the data</Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
