"use client";
import { useEffect } from "react";
import { INTRO_DONE_EVENT, WIDE_QUERY } from "@/lib/motion/lineState";

/**
 * Inline script at the top of the home page. On wide screens with motion on, it hides the intro pieces until GSAP shows them
 * ("mw"), adds the wipe on the first visit of a browser session ("pl"), and lets the CSS pin the three-step scene ("pins").
 * A 2.6 s timer shows everything in its plain layout if the scripts never come.
 */
export const INTRO_WAIT_SCRIPT =
  "try{var d=document.documentElement;if(matchMedia('(min-width:768px)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('mw','pins');setTimeout(function(){if(d.classList.contains('mw')&&!d.classList.contains('mr')){d.classList.remove('mw','pl','pins');dispatchEvent(new Event('" + INTRO_DONE_EVENT + "'))}},2600);if(!sessionStorage.getItem('lo-pl')){d.classList.add('pl');sessionStorage.setItem('lo-pl','1')}}}catch(e){}";

/** Loads the home page's motion. Reduced motion: nothing loads and everything shows its final state. */
export function HomeMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | undefined;
    let gone = false;
    let started = false;
    const start = async () => {
      if (started) return;
      started = true;
      try {
        const { startHome } = await import("@/lib/motion/home");
        if (!gone) stop = startHome();
      } catch {
        // the scripts did not come or broke: show the complete plain page, never a hidden headline
        document.documentElement.classList.remove("mw", "pl", "mr", "pins");
        window.dispatchEvent(new Event(INTRO_DONE_EVENT));
      }
    };
    // phones have no load timeline, so the scripts wait for the first scroll or touch and the page loads light
    const wide = window.matchMedia(WIDE_QUERY).matches;
    const wake = ["scroll", "touchstart", "pointerdown", "keydown"] as const;
    if (wide) void start();
    else wake.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
    return () => {
      gone = true;
      wake.forEach((e) => window.removeEventListener(e, start));
      stop?.();
    };
  }, []);
  return null;
}
