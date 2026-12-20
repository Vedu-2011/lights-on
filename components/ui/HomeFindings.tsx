import Link from "next/link";
import { dataSource, readJson } from "@/lib/data/files";
import { strongestFindings } from "@/lib/ui/findings";

/** "What the data shows": the two strongest findings from public-data/findings.json, calm and with their caveats. */
export function HomeFindings() {
  if (dataSource() !== "real") return null;
  let findings: ReturnType<typeof strongestFindings>;
  try {
    findings = strongestFindings(readJson("findings.json"));
  } catch {
    return null;
  }
  if (findings.length === 0) return null;
  return (
    <section className="wrap findings" aria-labelledby="findings-title">
      <h2 id="findings-title" className="label">
        What the data shows
      </h2>
      <ul>
        {findings.map((f, i) => (
          <li key={f.id} data-parallax={i % 2 ? "14" : "6"} data-tilt="" data-scrub-in="">
            <p>{f.sentence}</p>
            <p className="caution">{f.caution}</p>
          </li>
        ))}
      </ul>
      <p className="more">
        <Link href="/method#findings">All findings and how I counted them</Link>
      </p>
    </section>
  );
}
