"use client";

import { useEffect } from "react";

/** Opens the print dialog once, after the full call list has loaded (reached from the Print button on the short list). */
export function PrintOnLoad() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      // Drop ?print=1 so a reload or a shared link does not print again.
      const url = new URL(window.location.href);
      url.searchParams.delete("print");
      window.history.replaceState(null, "", url);
      window.print();
    }, 300);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
