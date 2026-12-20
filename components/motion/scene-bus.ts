/**
 * Shared, per-frame state between the scroll code and the 3D power line. Written on scroll, read inside the render loop,
 * so it is a single mutable object on purpose (React state would re-render 60 times a second).
 * - opacity: how visible the 3D layer is (1 in the hero, dim behind the map, back up behind "How it works", 0 after)
 * - lit: how many of the three cables carry a light, 0..3 (the lights come back on step by step)
 * - turn: extra rotation of the rig, grows as you scroll so the object moves with the page
 */
export type SceneState = { opacity: number; lit: number; turn: number };

export const sceneBus: SceneState = { opacity: 1, lit: 3, turn: 0 };

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Reads the page position and returns the scene state for it. Pure: same scroll position, same answer. */
export function sceneForScroll(scrollY: number, vh: number, pin: DOMRect | null): SceneState {
  const hero = clamp(scrollY / vh);
  let opacity = 1 - hero * 0.86;
  let lit = 3 * (1 - hero);
  let turn = hero * 0.5;
  if (pin) {
    const enter = clamp(1 - pin.top / vh);
    const run = Math.max(1, pin.height - vh);
    const progress = clamp(-pin.top / run);
    const exit = clamp((vh - pin.bottom) / (vh * 0.6));
    if (enter > 0) {
      opacity = Math.max(opacity, enter * 0.9) * (1 - exit);
      // Four steps: step 1 dark, then one more cable lights up at each step.
      const step = progress * 4;
      lit = enter < 1 ? lit * (1 - enter) : clamp(step - 0.6, 0, 3);
      turn = 0.5 + progress * 1.1;
    }
  }
  return { opacity: clamp(opacity), lit: clamp(lit, 0, 3), turn };
}
