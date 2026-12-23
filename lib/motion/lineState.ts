import { REST, type LinePose } from "@/components/three/line-pose";

/** One plain object between the scroll timelines (they write) and the 3D render loop (it reads). No React state. */
export const lineState: { hero: LinePose; pin: LinePose } = { hero: { ...REST }, pin: { ...REST } };

export function resetLineState(): void {
  Object.assign(lineState.hero, REST);
  Object.assign(lineState.pin, REST, { lit: 0 });
}

/** Fired when the load timeline is over (or skipped), so the 3D scene can start without janking it. */
export const INTRO_DONE_EVENT = "lo:intro-done";
/** On <html> once the live line has drawn its first frame; CSS then hides the still pictures. */
export const LINE_LIVE_CLASS = "line-live";
export const WIDE_QUERY = "(min-width: 768px)";
export const PIN_QUERY = "(min-width: 1024px) and (min-height: 620px)";
