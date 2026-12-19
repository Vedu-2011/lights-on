"use client";

import { useEffect, useState } from "react";

const ALL_HOMES_ID = "all-homes";

const SHOW = "show";
const ALL = "all";

/** Pure: the same URL with ?show=all added (open) or removed (closed). Other query values stay. */
export function withShowAll(href: string, open: boolean): string {
  const u = new URL(href);
  if (open) u.searchParams.set(SHOW, ALL);
  else u.searchParams.delete(SHOW);
  return u.toString();
}

export function wantsShowAll(search: string): boolean {
  return new URLSearchParams(search).get(SHOW) === ALL;
}

/**
 * Tiny client piece for the "Show all N homes" <details id="all-homes"> (the <details> itself is a server element in
 * ShowAll.tsx, so the long list is not sent to the browser a second time). It keeps the state in the URL (?show=all):
 * a copied or printed link opens the full list, and opening/closing updates the address. Renders nothing.
 */
export function ShowAllSync() {
  useEffect(() => {
    const el = document.getElementById(ALL_HOMES_ID);
    if (!(el instanceof HTMLDetailsElement)) return;
    if (wantsShowAll(window.location.search)) el.open = true;
    const onToggle = () => {
      const next = withShowAll(window.location.href, el.open);
      if (next !== window.location.href) window.history.replaceState(window.history.state, "", next);
    };
    el.addEventListener("toggle", onToggle);
    return () => el.removeEventListener("toggle", onToggle);
  }, []);
  return null;
}

type CopyState = "idle" | "copied" | "failed";

const COPY_WORDS: Record<CopyState, string> = {
  idle: "",
  copied: "Link copied.",
  failed: "Could not copy. The link is in your address bar.",
};

const RESET_MS = 4000;

/** Copy link + Print for a county page. Hidden on paper. */
export function ShareTools() {
  // `tries` makes every click a new message, so the timer restarts and screen readers hear it again.
  const [result, setResult] = useState<{ state: CopyState; tries: number }>({ state: "idle", tries: 0 });
  useEffect(() => {
    if (result.state === "idle") return;
    const t = window.setTimeout(() => setResult((r) => ({ ...r, state: "idle" })), RESET_MS);
    return () => window.clearTimeout(t);
  }, [result]);
  const copy = async () => {
    setResult((r) => ({ state: "idle", tries: r.tries }));
    let next: CopyState = "failed";
    try {
      await navigator.clipboard.writeText(window.location.href);
      next = "copied";
    } catch {
      next = "failed";
    }
    setResult((r) => ({ state: next, tries: r.tries + 1 }));
  };
  return (
    <div className="share-tools">
      <button type="button" className="tool" onClick={copy}>
        Copy link
      </button>
      <button type="button" className="tool" onClick={() => window.print()}>
        Print this page
      </button>
      <span className="tool-note" role="status" aria-live="polite">
        {COPY_WORDS[result.state]}
      </span>
    </div>
  );
}
