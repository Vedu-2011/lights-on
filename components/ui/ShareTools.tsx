"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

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
 * "Show all N homes" that keeps its state in the URL (?show=all), so a copied or printed link opens the full list.
 * Without JavaScript it is a normal <details> that still opens and closes.
 */
export function ShowAll({ summary, children }: { summary: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current && wantsShowAll(window.location.search)) ref.current.open = true;
  }, []);
  const onToggle = () => {
    const open = ref.current?.open ?? false;
    const next = withShowAll(window.location.href, open);
    if (next !== window.location.href) window.history.replaceState(window.history.state, "", next);
  };
  return (
    <details ref={ref} className="all-homes" id="all-homes" onToggle={onToggle}>
      <summary>{summary}</summary>
      {children}
    </details>
  );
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
