"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const links = [
  { href: "/", label: "Tonight" },
  { href: "/search", label: "Find a home" },
  { href: "/for-responders", label: "Call list" },
  { href: "/storm/uri-2021", label: "Uri, 2021" },
  { href: "/method", label: "How this works" },
];

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/storm")) return pathname.startsWith("/storm");
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Nav({ pathname }: { pathname: string | null }) {
  return (
    <nav className="nav" aria-label="Main">
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={pathname && isCurrent(pathname, l.href) ? "page" : undefined}>
          {l.label}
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
