import type { Column } from "./columns";

type Cell = string | number | boolean | null;

/**
 * One CSV cell (RFC 4180 quoting). Text that starts with = + - or @ gets a leading ' so a spreadsheet
 * never runs it as a formula. No cell in the 2026-12-02 release starts that way (checked by the tests).
 */
export function csvCell(value: Cell): string {
  const text = value === null ? "" : String(value);
  // Numbers and booleans are never text a spreadsheet could run: "-87.736" must stay a number.
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Header row + one line per row, columns in the order given, CRLF line ends, no comment lines (opens cleanly in Excel and pandas). */
export function toCsv<R extends Record<string, Cell>>(columns: readonly Column[], rows: readonly R[]): string {
  const head = columns.map((c) => csvCell(c.name)).join(",");
  const lines = rows.map((row) => columns.map((c) => csvCell(row[c.name] ?? null)).join(","));
  return [head, ...lines].join("\r\n") + "\r\n";
}
