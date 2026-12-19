"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const links = [
  { href: "/", label: "Tonight", short: "Tonight" },
  { href: "/search", label: "Find a home", short: "Find" },
  { href: "/for-responders", label: "Call list", short: "Call list" },
  { href: "/storm", label: "Storm replays", short: "Storms" },
  { href: "/research", label: "Research", short: "Research" },
  { href: "/method", label: "How this works", short: "Method" },
];

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Nav({ pathname }: { pathname: string | null }) {
  return (
    <nav className="nav" aria-label="Main">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={pathname && isCurrent(pathname, l.href) ? "page" : undefined}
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
      <div className="wrap">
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
