import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReplayPlayer } from "@/components/storm/ReplayPlayer";
import { STORM_IDS, isStormId, loadReplay } from "@/components/storm/replay";
import styles from "@/components/storm/storm.module.css";

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => STORM_IDS.map((id) => ({ id }));

const NAMES: Record<string, string> = { "uri-2021": "Winter Storm Uri, February 2021", "elliott-2022": "Winter Storm Elliott, December 2022" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `${NAMES[id] ?? "Storm replay"} — Lights On` };
}

async function StormBody({ params }: Props) {
  const { id } = await params;
  if (!isStormId(id)) notFound();
  const replay = await loadReplay(id);
  if (!replay) {
    return (
      <div className="wrap"><div className={styles.page}>
        <h1 className={styles.title}>{NAMES[id]}</h1>
        <p className={styles.sub}>This replay is not loaded yet. Please try again later.</p>
      </div></div>
    );
  }
  const other = STORM_IDS.find((s) => s !== id)!;
  return (
    <div className="wrap"><div className={styles.page}>
      <p className={styles.crumb}><Link href="/">Lights On</Link> / Storm replays</p>
      <h1 className={styles.title}>{NAMES[id]}</h1>
      <p className={styles.label}>
        Today&rsquo;s 3-year citations placed on {id === "uri-2021" ? "Uri" : "Elliott"}&rsquo;s warning areas — not what inspectors knew in{" "}
        {id === "uri-2021" ? "2021" : "2022"}.
      </p>
      {replay.sample && <p className={styles.sub}>Counts use made-up sample homes, not real data.</p>}
      <p className={styles.sub}>
        Press play or drag the slider. Each step is a snapshot of the alerts in effect, six hours apart. Homes are counted from the CMS file released Dec 2, 2026
        (survey dates Dec 2, 2023 to Dec 2, 2026), placed by county code. Connecticut and Alaska are undercounted because county
        codes changed. <Link href="/method">How this works</Link>.
      </p>
      <ReplayPlayer frames={replay.frames} texasFocus={id === "uri-2021"} />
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
