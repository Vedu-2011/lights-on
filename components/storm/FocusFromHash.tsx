"use client";

import { useEffect } from "react";

/** After "Show all", the link ends in #row-26: move keyboard and screen-reader focus to that row, not just the scroll. */
export function FocusFromHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id.startsWith("row-")) return;
    document.getElementById(id)?.focus();
  }, []);
  return null;
}
