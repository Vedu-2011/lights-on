import Link from "next/link";
import styles from "./extension.module.css";
import { pageMeta } from "@/lib/ui/page-meta";

export const metadata = pageMeta({
  title: "Chrome extension — Lights On",
  description: "A small Chrome extension. On a Medicare Care Compare nursing home page, it shows if CMS cited the home for emergency power or supplies.",
  path: "/extension",
});

const ZIP = "/lights-on-extension.zip";

export default function ExtensionPage() {
  return (
    <div className="wrap">
      <article className={styles.page}>
        <h1 className={styles.title}>Lights On for Chrome</h1>
        <p className={styles.lede}>
          Lights On follows you to the page you are already reading: a nursing home on Medicare Care Compare.
        </p>
        <ul className={styles.three}>
          <li>
            <b>On a home&rsquo;s Care Compare page,</b> a panel at the top lists its emergency power and emergency supply citations
            (date, what CMS wrote, and whether CMS lists it as corrected), or says plainly that it has none.
          </li>
          <li>
            <b>It also says if the home&rsquo;s county has a winter alert right now,</b> from live National Weather Service alerts.
          </li>
          <li>
            <b>The toolbar button shows tonight&rsquo;s counts</b> and opens a printable call list for a county you save.
          </li>
        </ul>
        <p>
          <a className={styles.btn} href={ZIP} download>
            Download the extension (.zip)
          </a>
        </p>
        <p className={styles.muted}>Chrome, Edge and Brave on a computer. It is not in the Chrome Web Store, so you add it by hand:</p>

        <h2 className={styles.h2}>Add it in 4 steps</h2>
        <ol className={styles.steps}>
          <li>Download the .zip above and unzip it. You get a folder.</li>
          <li>
            In Chrome, go to <span className={styles.mono}>chrome://extensions</span>.
          </li>
          <li>Turn on <b>Developer mode</b> (top right).</li>
          <li>
            Click <b>Load unpacked</b> and pick the unzipped folder. Open any nursing home on Medicare Care Compare to see the panel.
          </li>
        </ol>

        <h2 className={styles.h2}>Privacy</h2>
        <p className={styles.privacy}>
          No accounts, no tracking, no analytics. When you open a home&rsquo;s page on Care Compare, it reads the home&rsquo;s id from
          the address and sends only that id to this site, to get that home&rsquo;s public data. Your saved county stays in your
          browser until you press the print button, which opens the call list for that county. The code is plain JavaScript you can
          read: open the unzipped folder. <Link href="/privacy">More about privacy</Link>
        </p>
        <p className={styles.muted}>
          A citation is a place to start asking, not a prediction. In an emergency, call 911.
        </p>
      </article>
    </div>
  );
}
