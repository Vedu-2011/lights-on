import Link from "next/link";
import { STORM_AREA, STORM_NAMES } from "@/components/storm/names";
import { STORM_IDS } from "@/components/storm/replay";
import { loadStormView } from "@/components/storm/view";
import styles from "@/components/storm/storm.module.css";
import { pageMeta } from "@/lib/ui/page-meta";

export const metadata = pageMeta({
  title: "Storm replays — Lights On",
  description: "Past winter storms, replayed from saved National Weather Service alerts, with the nursing homes inside them.",
  path: "/storm",
});

const fmt = (n: number) => n.toLocaleString("en-US");

/** Index for /storm (the replay pages' "Storm replays" crumb and the phone nav point here). Built once, static. */
export default async function StormIndex() {
  const storms = await Promise.all(STORM_IDS.map(async (id) => ({ id, view: await loadStormView(id) })));
  return (
    <section className="title">
      <div className="wrap">
        <p className="crumb">
          <Link href="/">Tonight</Link> / Storm replays
        </p>
        <h1>Storm replays</h1>
        <p className="sub">
          Past winter storms, replayed from saved National Weather Service alerts, with the nursing homes inside them
          and what inspectors cited them for. Pick one to watch it, six hours at a time.
        </p>
        <ul className={styles.stormList}>
          {storms.map(({ id, view }) => (
            <li key={id}>
              <Link className={styles.stormCard} href={`/storm/${id}`}>
                <span className={styles.stormName}>{STORM_NAMES[id]}</span>
                <span className={styles.stormArea}>{STORM_AREA[id]} · a snapshot every 6 hours</span>
                {view && (
                  <span className={styles.stormNums}>
                    <span>
                      <b>{fmt(view.total.homes)}</b> homes under an alert
                    </span>
                    <span>
                      <b className={styles.lamp}>{fmt(view.total.citedHomes)}</b> cited for emergency power or supplies
                    </span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
