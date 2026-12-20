import Link from "next/link";
import { ALERT_LEVELS, formatCount, plural, tagLabel, type Tonight } from "@/lib/data";
import { LEVEL_WORDS } from "./AlertTypes";

const PANEL_COUNTIES = 3;

/**
 * "How it works": four steps, each next to a piece of the real app UI filled with tonight's real numbers.
 * Plain server markup. On desktop with motion on, PageMotion pins this section and steps through the panels;
 * on phones, without JavaScript, or with reduced motion, the four steps simply stack.
 */
export function HowItWorks({ tonight }: { tonight: Tonight }) {
  const t = tonight.totals;
  const top = tonight.counties.slice(0, PANEL_COUNTIES);
  const steps = [
    {
      title: "Read tonight's alerts",
      body: "I read every winter alert the National Weather Service has out right now.",
      panel: (
        <ul className="how-levels">
          {ALERT_LEVELS.map((l) => (
            <li key={l} data-level={l}>
              <i aria-hidden="true" />
              <b>{LEVEL_WORDS[l].many}</b>
              <span>{plural(tonight.byLevel[l].counties, "county", "counties")}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: "Find the homes inside",
      body: "I put every nursing home on the map and keep the ones inside an alert's area.",
      panel: (
        <p className="how-big">
          <b>{formatCount(t.inside.homes)}</b>
          <span>homes inside the alert areas, out of {formatCount(t.homes)} in the {plural(t.counties, "county", "counties")}</span>
        </p>
      ),
    },
    {
      title: "Check their inspections",
      body: "I look up three years of federal inspections for generator and emergency-power citations.",
      panel: (
        <div className="how-big">
          <b className="lamp">{formatCount(t.inside.lampCited)}</b>
          <span>of them cited for</span>
          <ul className="how-tags">
            <li>{tagLabel("E0041")} (E0041)</li>
            <li>{tagLabel("E0015")} (E0015)</li>
          </ul>
        </div>
      ),
    },
    {
      title: "Hand over a call list",
      body: "Responders get a printable list for each county, with what inspectors wrote and when.",
      panel: (
        <div className="how-calls">
          <ul>
            {top.map((c) => (
              <li key={c.fips}>
                <span>
                  {c.county}, {c.stateCode}
                </span>
                <b>{formatCount(c.inside.lampCited)} cited inside</b>
              </li>
            ))}
          </ul>
          <Link href="/for-responders">Open the call list</Link>
        </div>
      ),
    },
  ];
  return (
    <section className="how" data-pin="" aria-labelledby="how-title">
      <div className="wrap">
        <h2 id="how-title">How it works</h2>
        <div className="how-bar" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s.title}>
              <i data-bar={i} />
            </span>
          ))}
        </div>
        <ol className="how-steps">
          {steps.map((s, i) => (
            <li key={s.title} data-step={i}>
              <div className="how-copy">
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
              <div className="how-panel">{s.panel}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
