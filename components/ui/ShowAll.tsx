import type { ReactNode } from "react";
import { ShowAllSync } from "@/components/ui/ShareTools";

/**
 * "Show all N homes". A plain server <details>, so without JavaScript it still opens and closes, and the list is sent once.
 * <ShowAllSync /> adds the ?show=all link behaviour.
 */
export function ShowAll({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="all-homes" id="all-homes">
      <summary>{summary}</summary>
      {children}
      <ShowAllSync />
    </details>
  );
}
