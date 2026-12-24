import Link from "next/link";

const LINKS = [
  { href: "/storm/uri-2021", title: "Replay Winter Storm Uri", line: "February 2021, six hours at a time" },
  { href: "/storm/elliott-2022", title: "Replay Winter Storm Elliott", line: "December 2022" },
  { href: "/for-responders", title: "Print the call list", line: "Or take it as a spreadsheet" },
  { href: "/extension", title: "Add it to Chrome", line: "See the record on the pages you already read" },
] as const;

/** The other things the site does, as plain links. */
export function More() {
  return (
    <section className="hm-part hm-more" aria-labelledby="more-title">
      <div className="wrap hm-cols">
        <h2 id="more-title">Replay a past storm, or take the list with you</h2>
        <ul>
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>
                <b>{l.title}</b>
                <span>{l.line}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
