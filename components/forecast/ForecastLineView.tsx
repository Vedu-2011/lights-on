import type { ForecastLine } from "@/lib/forecast/format";
import { UNAVAILABLE_TEXT } from "@/lib/forecast/format";

export type ForecastViewState =
  | { kind: "loading" }
  | { kind: "unavailable" }
  | { kind: "ok"; line: ForecastLine; extra?: string | null };

interface ForecastLineViewProps {
  state: ForecastViewState;
  className?: string;
}

/** Plain one-line forecast. Cold bar on the left (amber stays for citations only). No borders. */
export function ForecastLineView({ state, className = "" }: ForecastLineViewProps) {
  const box = `m-0 pl-3 text-[15px] leading-snug text-muted tabular-nums shadow-[inset_4px_0_0_var(--color-cold)] ${className}`;

  if (state.kind === "loading") {
    return (
      <p className={box} aria-live="polite" aria-busy="true" data-forecast="loading">
        Checking tonight&apos;s forecast…
      </p>
    );
  }
  if (state.kind === "unavailable") {
    return (
      <p className={box} aria-live="polite" data-forecast="unavailable">
        {UNAVAILABLE_TEXT}
      </p>
    );
  }

  const { line, extra } = state;
  return (
    <div className={box} aria-live="polite" data-forecast="ok">
      <p className="m-0">
        <span className="font-semibold text-paper">{line.main}</span>
        <span aria-hidden="true"> · </span>
        <span>{line.source}</span>
      </p>
      {extra ? <p className="m-0">{extra}</p> : null}
      {line.note ? <p className="m-0 text-[14px]">{line.note}</p> : null}
    </div>
  );
}
