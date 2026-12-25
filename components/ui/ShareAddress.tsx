"use client";

import { useEffect } from "react";
import { SITE_URL } from "@/lib/ui/page-meta";

/**
 * A phone's share menu sends the page's canonical link. The page itself names one address for every county or search,
 * so once it is open, point the link at what the reader is looking at and a shared call list keeps its county.
 */
export function ShareAddress({ path }: { path: string }) {
  useEffect(() => {
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", SITE_URL + path);
  }, [path]);
  return null;
}
