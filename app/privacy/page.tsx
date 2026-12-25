import Link from "next/link";
import { REPO_URL } from "@/components/research/downloads";
import { pageMeta } from "@/lib/ui/page-meta";
import styles from "./privacy.module.css";

export const metadata = pageMeta({
  title: "Privacy — Lights On",
  description: "What Lights On and its Chrome extension see when you use them, where it goes, and what they never ask for.",
  path: "/privacy",
});

const UPDATED = "December 25, 2026";
const ISSUES_URL = `${REPO_URL}/issues`;
const VERCEL_PRIVACY = "https://vercel.com/legal/privacy-policy";

export default function PrivacyPage() {
  return (
    <div className="wrap">
      <article className={styles.page}>
        <h1 className={styles.title}>Privacy</h1>
        <p className={styles.lede}>
          Lights On has no accounts, no ads and no visitor tracking. I don&rsquo;t ask who you are, and the site has no database that
          could save it.
        </p>

        <h2 className={styles.h2}>What the site sees</h2>
        <ul className={styles.list}>
          <li>
            <b>Searching on <Link href="/find">Find a home</Link>.</b> The page loads the full list of homes, and your browser searches it
            as you type. What you type isn&rsquo;t sent to me.
          </li>
          <li>
            <b>The plain search page.</b> On <Link href="/search">/search</Link>, on the &ldquo;page not found&rdquo; page, or with
            JavaScript off, the words you search for go in the page&rsquo;s address and reach the server. It uses them to find homes. My
            code doesn&rsquo;t save them.
          </li>
          <li>
            <b>Pages you open.</b> The address says which home or county you picked, so the server sees that too. If you pick a county
            on the call list, its code goes in the address. To make links open faster, your browser may also ask for pages linked from
            the one you are on, but not for your matches on Find a home.
          </li>
        </ul>
        <p>So please search for homes and places, not for a resident&rsquo;s name. The site has no information about residents as people.</p>

        <h2 className={styles.h2}>Who else sees it</h2>
        <ul className={styles.list}>
          <li>
            <b>Vercel</b> runs the computers this site lives on. Like any web host, it gets your IP address, the address of each page or
            file you ask for, the time, and basic facts your browser sends, like its name and version. That is how the page gets
            to you. Vercel decides how long it keeps its records, and its{" "}
            <a href={VERCEL_PRIVACY}>privacy policy</a> explains them.
          </li>
          <li>
            <b>The National Weather Service</b> gets requests from my server for alerts and forecasts. They hold a map location for a
            nursing home or its county, and nothing about you.
          </li>
          <li>
            <b>Sites I link to,</b> like Medicare, only hear from you if you click. They can see that you came from this site, but not
            from which page.
          </li>
        </ul>
        <p>I don&rsquo;t sell or share anything about visitors. The pictures, fonts and scripts on these pages all come from this site.</p>

        <h2 className={styles.h2}>What stays on your device</h2>
        <p>
          The site sets no cookies and saves nothing about you in your browser. Your browser may keep copies of pages it has opened, as
          it does with every site. The copy buttons put text on your clipboard only when you press them.
        </p>

        <h2 className={styles.h2}>The Chrome extension</h2>
        <ul className={styles.list}>
          <li>
            On a Medicare Care Compare page for a nursing home, it reads the home&rsquo;s id from the page&rsquo;s address and sends
            that id to this site to get its citations. This happens by itself each time you open a home&rsquo;s page. It sends
            nothing else from the page.
          </li>
          <li>Opening the toolbar button asks this site for tonight&rsquo;s counts.</li>
          <li>
            If you save a county, it is kept in the extension&rsquo;s storage on your device. It is sent only when you press
            &ldquo;Print a call list,&rdquo; because that opens the call list for your county.
          </li>
          <li>Vercel gets your IP address with these requests, the same as when you visit the site.</li>
        </ul>
        <p>Removing the extension deletes the saved county.</p>

        <h2 className={styles.h2}>The county card and the open data</h2>
        <p>
          Other sites can show my county card or read my <Link href="/developers">open data</Link>. When they do, your browser may ask this
          site for it, and Vercel gets the same basic facts as above. The card has no scripts and sets no cookies.
        </p>

        <h2 className={styles.h2}>Young visitors</h2>
        <p>
          Anyone can use this site without giving a name, an age or an email. There is no place to sign up or to post anything.
        </p>

        <h2 className={styles.h2}>Questions, or something removed</h2>
        <p>
          I have no saved record of you to look up or delete. If you have a question or something here looks wrong, write to me on the{" "}
          <a href={ISSUES_URL}>project&rsquo;s GitHub page</a>. Anyone can read what is posted there, so leave out private details.
        </p>

        <p className={styles.muted}>Last updated {UPDATED}. If the site changes what it does, I will change this page.</p>
      </article>
    </div>
  );
}
