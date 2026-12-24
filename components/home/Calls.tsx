import Link from "next/link";
import type { Tonight } from "@/lib/data";
import type { CallRow } from "./proof";

/** The top of tonight's call list: real homes, each with the citation that put it there. */
export function Calls({ tonight, rows }: { tonight: Tonight; rows: CallRow[] }) {
  return (
    <section className="hm-part hm-calls" aria-labelledby="calls-title">
      <div className="wrap hm-cols">
        <div>
          <h2 id="calls-title">Who to call first</h2>
          <p>
            Cited homes inside the alert {tonight.counties.length === 1 ? "area" : "areas"}, in the order to call. It&apos;s an order for the
            phone, not a grade.
          </p>
          <p className="hm-all">
            <Link href="/for-responders">Open the full call list</Link>
          </p>
        </div>
        <ol>
          {rows.map((r) => (
            <li key={r.ccn}>
              <Link href={`/home/${r.ccn}`}>
                <b>{r.name}</b>
                <span>{r.where}</span>
                <span>
                  {r.why}. {r.fix}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
