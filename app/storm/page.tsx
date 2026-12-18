import Link from "next/link";
import { STORM_IDS } from "@/components/storm/replay";
import { loadStorm } from "@/lib/data/storms";

export const metadata = { title: "Storm replays — Lights On" };

/** Index for /storm (the replay pages' "Storm replays" crumb and the phone nav point here). Built once, static. */
export default function StormIndex() {
  const storms = STORM_IDS.map((id) => ({ id, title: loadStorm(id)?.title ?? "Storm replay" }));
  return (
    <section className="title">
      <div className="wrap">
        <p className="crumb">
          <Link href="/">Tonight</Link> / Storm replays
        </p>
        <h1>Storm replays</h1>
        <p className="sub">
          Past winter storms, replayed from saved National Weather Service alerts, with the nursing homes inside them
          and what inspectors cited them for.
        </p>
        <ul className="counties">
          {storms.map((s) => (
            <li key={s.id}>
              <Link href={`/storm/${s.id}`}>
                <span className="cn">{s.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
