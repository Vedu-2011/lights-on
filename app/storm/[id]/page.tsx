import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReplayMap } from "@/components/storm/ReplayMap";
import { ReplayPlayer } from "@/components/storm/ReplayPlayer";
import { STORM_NAMES } from "@/components/storm/names";
import { STORM_IDS, STORM_VIEW, isStormId } from "@/components/storm/replay";
import { loadStormView } from "@/components/storm/view";
import { OUTAGE_SOURCE } from "@/lib/alerts/outage";
import styles from "@/components/storm/storm.module.css";
import { pageMeta } from "@/lib/ui/page-meta";

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => STORM_IDS.map((id) => ({ id }));

const NAMES: Record<string, string> = STORM_NAMES;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isStormId(id)) return { title: "Storm replay — Lights On" };
  return pageMeta({
    title: `${NAMES[id]} — Lights On`,
    description: `${NAMES[id]}, replayed every 6 hours from saved National Weather Service alerts, with the nursing homes inside it.`,
    path: `/storm/${id}`,
    ownImage: true,
  });
}

async function StormBody({ params }: Props) {
  const { id } = await params;
  if (!isStormId(id)) notFound();
  const replay = await loadStormView(id);
  if (!replay) {
    return (
      <div className="wrap"><div className={styles.page}>
        <h1 className={styles.title}>{NAMES[id]}</h1>
        <p className={styles.sub}>This replay is not loaded yet. Please try again later.</p>
      </div></div>
    );
  }
  const other = STORM_IDS.find((s) => s !== id)!;
  const view = STORM_VIEW[id];
  const fmt = (n: number) => n.toLocaleString("en-US");
  const isUri = id === "uri-2021";
  const wsw = replay.stormWarningCounties;
  return (
    <div className="wrap"><div className={styles.page}>
      <p className={styles.crumb}><Link href="/">Lights On</Link> / Storm replays</p>
      <h1 className={styles.title}>{NAMES[id]}</h1>
      <p className={styles.headline}>
        <b>{fmt(replay.total.homes)}</b> nursing homes across the US were in counties under a winter alert during this storm.{" "}
        <b className={styles.lamp}>{fmt(replay.total.citedHomes)}</b> of them were cited for emergency power or supplies in the 3 years up
        to Dec 2, 2026. Press play to watch the alerts spread.
      </p>
      <p className={styles.label}>
        Today&rsquo;s 3-year citations placed on {id === "uri-2021" ? "Uri" : "Elliott"}&rsquo;s warning areas — not what inspectors knew in{" "}
        {id === "uri-2021" ? "2021" : "2022"}.
      </p>
      {replay.sample && <p className={styles.sub}>Counts use made-up sample homes, not real data.</p>}
      <ReplayPlayer
        frames={replay.frames}
        cells={replay.cells}
        texasFocus={isUri}
        start={replay.start}
        outage={
          replay.outage && {
            cells: replay.outage.cells,
            citedByFips: replay.outage.citedByFips,
            key: (
              <p className={styles.key}>
                <span><i className={`${styles.sw} ${styles.swNone}`} />No data (no row listed)</span>
                <span><i className={`${styles.sw} ${styles.swOut1}`} />Under 1% of customers out</span>
                <span><i className={`${styles.sw} ${styles.swOut2}`} />1% to 10%</span>
                <span><i className={`${styles.sw} ${styles.swOut3}`} />10% to 50%</span>
                <span><i className={`${styles.sw} ${styles.swOut4}`} />50% or more</span>
                <span><i className={`${styles.sw} ${styles.swDot}`} />Home cited for emergency power or supplies, in a county with 10% or more out</span>
              </p>
            ),
          }
        }
        map={<ReplayMap map={replay.map} label={isUri ? "Map of Texas counties under an alert at this snapshot" : "Map of US counties under an alert at this snapshot"} />}
        mapKey={
          <p className={styles.key}>
            <span><i className={`${styles.sw} ${styles.swAlert}`} />Advisory or watch</span>
            <span><i className={`${styles.sw} ${styles.swWarn}`} />Warning</span>
            <span><i className={`${styles.sw} ${styles.swDot}`} />Home cited for emergency power or supplies, inside an alert</span>
            <span><i className={`${styles.sw} ${styles.swDim}`} />Same, no alert now</span>
          </p>
        }
      />
      <h2 className={styles.h2}>The whole storm</h2>
      <div className={styles.facts}>
        <div className={styles.fact}>
          <b>{fmt(replay.total.homes)}</b>
          <span>nursing homes in counties under a winter alert at some point</span>
        </div>
        <div className={styles.fact}>
          <b className={styles.lamp}>{fmt(replay.total.citedHomes)}</b>
          <span>of them cited for emergency power or supplies (E0041 or E0015) in the last 3 years</span>
        </div>
        <div className={styles.fact}>
          <b>{fmt(replay.total.anyHomes)}</b>
          <span>with any power or emergency-supply citation (including generator tests)</span>
        </div>
        {replay.texasTotal && (
          <div className={styles.fact}>
            <b>{fmt(replay.texasTotal.citedHomes)}</b>
            <span>
              homes cited for emergency power or supplies, out of {fmt(replay.texasTotal.homes)} nursing homes in the{" "}
              {fmt(replay.texasTotal.counties)} Texas counties that got a warning ({fmt(replay.texasTotal.anyHomes)} with any power or
              emergency-supply citation, including generator tests).{" "}
              {wsw === replay.texasTotal.counties
                ? `Every one of these ${fmt(wsw)} counties had a Winter Storm Warning at some point in the storm.`
                : `${fmt(wsw)} of them had a Winter Storm Warning at some point in the storm.`}
            </span>
          </div>
        )}
      </div>
      <p className={styles.sub}>
        Each step is a snapshot of the alerts in effect, six hours apart. Times are {view.zoneName}
        {isUri ? " (most of Texas; El Paso is one hour earlier)" : " (the East Coast)"}. Homes are counted from the CMS file released Dec 2, 2026 (survey dates Dec 2, 2023
        to Dec 2, 2026). Each home is counted once, in the county it sits in, and the{" "}
        <Link href="/developers">storm API</Link> gives these same totals. <Link href="/method">How this works</Link>.
      </p>
      {replay.outage && (
        <>
          <h2 className={styles.h2}>About the power outage layer</h2>
          <p className={styles.sub}>
            Outage counts are from EAGLE-I, a record of how many customers had no power, county by county, every 15 minutes. Source:
            Brelsford et al., <i>Scientific Data</i> 2024 (<a href={OUTAGE_SOURCE.paperUrl}>doi:{OUTAGE_SOURCE.paperDoi}</a>); data{" "}
            <a href={OUTAGE_SOURCE.dataUrl}>doi:{OUTAGE_SOURCE.dataDoi}</a>, CC BY 4.0. Each county shows its worst 15-minute count in the 6 hours up
            to the snapshot, divided by the number of customers the dataset models for that county.
          </p>
          <p className={styles.sub}>
            {replay.outage.coverageWords} A county with no row is shown as no data, not as zero: the file leaves out a county when nobody is out and also when collection failed, and cannot tell which. In some
            counties the count listed out is bigger than the modeled number of customers, so the map shows those as 50% or more. The citations on
            the homes are today&rsquo;s, laid over this storm.
          </p>
          <p className={styles.sub}>
            <b>{replay.outage.finding.over10}</b> of the <b>{replay.outage.finding.counties}</b>{" "}
            {isUri ? "Texas counties in the warning area" : "counties under an alert"} that have a home cited for emergency power or supplies had 10% or
            more of customers out at the worst moment.
          </p>
        </>
      )}
      {replay.boundaryNote && (
        <p className={styles.sub}>
          County lines changed in Connecticut (2022) and Alaska (2019), and this storm map uses the older lines. I put Connecticut
          homes in their old county by their map location, and Alaska homes in the old area their new county came from.
        </p>
      )}
      <div className={styles.others}>
        <Link href={`/storm/${other}`}>See {NAMES[other]}</Link>
      </div>
    </div></div>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<p>Loading the replay…</p>}>
      <StormBody {...props} />
    </Suspense>
  );
}
