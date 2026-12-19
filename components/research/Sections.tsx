import { formatCount, formatDay } from "@/lib/data/format";
import type { OpenQuestion } from "./questions";
import type { Source } from "./sources";
import { lowerBoundAllAgree, wilson95, type Check } from "./validation";
import type { Download } from "./downloads";
import m from "@/components/method/method.module.css";
import styles from "./research.module.css";

/** Short row names for the summary table. A check without one falls back to its full sentence. */
const SHORT: Record<string, string> = {
  "care-compare-citations": "Citations vs Medicare Care Compare",
  "care-compare-zero": "No-citation homes vs Care Compare",
  "app-vs-raw-40": "Site vs the raw CMS files",
  "raw-spot-check": "Raw CSV spot check",
  "county-join": "Homes given a county code",
  "nws-zone-points": "Forecast zone vs Weather Service",
  "nws-county-only": "“County only” homes vs Weather Service",
  "census-county": "Home’s county vs Census address lookup",
  "alert-inside": "“Inside the warning area”, 4 real alerts",
  "alert-points": "Stored zone vs Weather Service point lookup",
  replay: "Storm replay recount (Jan 2024)",
};

/** Floors, so an "at least" bound never claims more than it showed. */
const pct1 = (x: number) => `${(Math.floor(x * 1000) / 10).toFixed(1)}%`;
/** Rounds to nearest, for a two-sided range (matches README and DEVPOST). */
const pctRound = (x: number) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;

export function SourceList({ sources }: { sources: Source[] }) {
  return (
    <ul className={`${styles.cards} ${styles.grid2}`}>
      {sources.map((s) => (
        <li key={s.id} className={styles.card}>
          <h3>
            {s.name}
            {s.status === "proposed" && <span className={styles.pill}>Not used yet</span>}
          </h3>
          <p className={styles.meta}>
            {s.publisher} · {s.version}
          </p>
          <p className={styles.small}>
            {s.use}{" "}
            {s.doi ? (
              <>
                DOI <a href={`https://doi.org/${s.doi}`}>{s.doi}</a>
                {" · "}
              </>
            ) : null}
            <a href={s.url}>{s.doi ? "landing page" : "source"}</a>
          </p>
        </li>
      ))}
    </ul>
  );
}

export function CheckTable({ checks }: { checks: Check[] }) {
  return (
    <div className={m.tableWrap} role="region" aria-label="Every check at a glance" tabIndex={0}>
      <table className={`${m.table} ${styles.checkTable}`}>
        <caption className={m.muted}>Every check at a glance. Each row links to its details below.</caption>
        <thead>
          <tr>
            <th scope="col">Check</th>
            <th scope="col">Agreed</th>
            <th scope="col">Out of</th>
            <th scope="col">Date</th>
          </tr>
        </thead>
        <tbody>
          {checks.map((c) => (
            <tr key={c.id}>
              <th scope="row">
                <a href={`#check-${c.id}`}>{SHORT[c.id] ?? c.what}</a>
              </th>
              <td>{formatCount(c.agreed)}</td>
              <td>
                {formatCount(c.total)} {c.unit}
              </td>
              <td>{formatDay(c.date)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CheckList({ checks }: { checks: Check[] }) {
  return (
    <ul className={`${styles.cards} ${styles.grid2}`}>
      {checks.map((c) => {
        const all = c.agreed === c.total && c.total > 0;
        const [lo, hi] = wilson95(c.agreed, c.total);
        return (
          <li key={c.id} id={`check-${c.id}`} className={styles.card}>
            <p className={styles.checkHead}>
              <span className={styles.big}>
                {formatCount(c.agreed)} of {formatCount(c.total)}
              </span>
              <span className={styles.small}>{c.unit}</span>
            </p>
            <p>{c.what}.</p>
            {c.misses && <p className={styles.misses}>{c.misses}</p>}
            <p className={styles.small}>
              Checked {formatDay(c.date)}
              {c.seed ? `, random seed ${c.seed}` : ""}. {c.limit}
              {c.complete
                ? " This counted every item, not a sample, so there is no sampling range."
                : all
                ? ` Even with every one agreeing, ${formatCount(c.total)} checks only show the true agreement rate is likely at least ${pct1(lowerBoundAllAgree(c.total))} (95% exact interval).`
                : ` The true agreement rate is likely between ${pctRound(lo)} and ${pctRound(hi)} (95% Wilson interval).`}
            </p>
            <p className={styles.small}>
              Raw result: <span className={styles.mono}>{c.file}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function QuestionList({ questions }: { questions: OpenQuestion[] }) {
  return (
    <ol className={styles.cards}>
      {questions.map((q, i) => (
        <li key={q.id} id={`q-${q.id}`} className={styles.card}>
          <h3>
            {i + 1}. {q.question}
          </h3>
          <p className={styles.small}>{q.why}</p>
          <p className={styles.small}>
            <b>Data it needs:</b>
          </p>
          <ul className={styles.needs}>
            {q.data.map((d) => (
              <li key={d.name}>
                <span className={styles.tag}>{d.access === "public" ? "Public" : "Needs approved access"}</span>
                {d.name}
              </li>
            ))}
          </ul>
          <p className={styles.small}>
            <b>A simple design:</b> {q.design}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function DownloadList({ items }: { items: Download[] }) {
  return (
    <ul>
      {items.map((d) => (
        <li key={d.href}>
          <a href={d.href}>{d.label}</a> — {d.note}
        </li>
      ))}
    </ul>
  );
}
