import { formatCount, formatDay } from "@/lib/data/format";
import type { OpenQuestion } from "./questions";
import type { Source } from "./sources";
import { lowerBoundAllAgree, wilson95, type Check } from "./validation";
import type { Download } from "./downloads";
import styles from "./research.module.css";

/** Floors, so an "at least" bound never claims more than it showed. */
const pct1 = (x: number) => `${(Math.floor(x * 1000) / 10).toFixed(1)}%`;
/** Rounds to nearest, for a two-sided range (matches README and DEVPOST). */
const pctRound = (x: number) => `${(Math.round(x * 1000) / 10).toFixed(1)}%`;

export function SourceList({ sources }: { sources: Source[] }) {
  return (
    <ul className={styles.cards}>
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

export function CheckList({ checks }: { checks: Check[] }) {
  return (
    <ul className={styles.cards}>
      {checks.map((c) => {
        const all = c.agreed === c.total && c.total > 0;
        const [lo, hi] = wilson95(c.agreed, c.total);
        return (
          <li key={c.id} className={styles.card}>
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
              {all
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
