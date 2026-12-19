import { APPENDIX_Z_NAME, APPENDIX_Z_URL, BACKUP_QUESTIONS } from "./backupQuestions";
import styles from "./find.module.css";

/** "Questions to ask a nursing home about backup power", each with the CMS rule behind it. Plain server HTML. */
export function Questions() {
  return (
    <section className={styles.questions} aria-labelledby="ask-title">
      <h2 id="ask-title" className={styles.h2}>
        Questions to ask a nursing home about backup power
      </h2>
      <p className={styles.lede}>
        You can ask any home these, whether or not it has been cited. A home that has a good plan can usually answer them
        in a few minutes. Under each question is what CMS requires. If a home is vague, ask for the answer in writing.
      </p>
      <ol className={styles.qlist}>
        {BACKUP_QUESTIONS.map((q) => (
          <li key={q.id} className={styles.q}>
            <p className={styles.ask}>{q.ask}</p>
            <p className={styles.rule}>
              <span className={styles.code}>
                {q.tag} · {q.section}
              </span>{" "}
              <b>What CMS requires:</b> {q.rule}
            </p>
          </li>
        ))}
      </ol>
      <p className={styles.source}>
        Source: <a href={APPENDIX_Z_URL}>{APPENDIX_Z_NAME}</a>. Tag E-0015 is on PDF pages 32 to 33 and tag E-0041 is on PDF
        pages 97 to 101. The rule text is in 42 CFR §483.73. This is a list of questions, not legal advice, and a home with no
        citation is not proof of a good plan.
      </p>
    </section>
  );
}
