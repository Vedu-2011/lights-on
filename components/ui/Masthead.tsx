"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

/** Four links (DESIGN-GUIDE: max 4). "Tonight" is the logo; "Research" is in the footer. */
const links: NavLink[] = [
  { href: "/find", label: "Find a home", short: "Find", also: ["/search"] },
  { href: "/for-responders", label: "Call list", short: "Call list" },
  { href: "/storm", label: "Storm replays", short: "Storms" },
  { href: "/method", label: "How I got this", short: "Method" },
];

type NavLink = { href: string; label: string; short: string; also?: string[] };

const under = (pathname: string, href: string): boolean => pathname === href || pathname.startsWith(`${href}/`);

/** "Find" stays lit on /search too: /find is the search page, /search/<q> shows its results without JavaScript. */
function isCurrent(pathname: string, link: NavLink): boolean {
  if (link.href === "/") return pathname === "/";
  return [link.href, ...(link.also ?? [])].some((h) => under(pathname, h));
}

function Nav({ pathname }: { pathname: string | null }) {
  return (
    <nav className="nav" aria-label="Main">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={pathname && isCurrent(pathname, l) ? "page" : undefined}
        >
          {/* Short words on phones keep the nav on one line at 375px. Only the shown word is read (the other is display:none), so the name matches what you see. */}
          {l.short === l.label ? (
            l.label
          ) : (
            <>
              <span className="nav-long">{l.label}</span>
              <span className="nav-short">{l.short}</span>
            </>
          )}
        </Link>
      ))}
    </nav>
  );
}

function CurrentNav() {
  return <Nav pathname={usePathname()} />;
}

export function Masthead() {
  return (
    <header className="mast">
      {/* One floating capsule: logo chip + four links (VEDHANTH-TASTE rule 5). */}
      <div className="capsule">
        <Link className="mark" href="/">
          <i aria-hidden="true" />
          Lights On
        </Link>
        <Suspense fallback={<Nav pathname={null} />}>
          <CurrentNav />
        </Suspense>
      </div>
    </header>
  );
}
