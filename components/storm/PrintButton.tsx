"use client";

/** Prints the page. On a shortened call list it first opens the full list (`fullHref`), which prints itself once loaded. */
export function PrintButton({ className, fullHref }: { className?: string; fullHref?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (fullHref) window.location.assign(fullHref);
        else window.print();
      }}
    >
      Print
    </button>
  );
}
