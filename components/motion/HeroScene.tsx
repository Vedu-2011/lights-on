"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/** The 3D power line is only fetched after first paint, on screens 768px+, with WebGL and without reduced motion. */
const PowerLine3D = dynamic(() => import("./PowerLine3D"), { ssr: false, loading: () => null });

const MIN_WIDTH = 768;
const INTRO_MS = 2400;

function canRun3D(): boolean {
  if (window.innerWidth < MIN_WIDTH) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Waits until the browser is idle after load, so the 3D never delays the headline or the main button. */
function afterFirstPaint(run: () => void): () => void {
  let idle = 0;
  let timer = 0;
  const go = () => {
    const ric = window.requestIdleCallback;
    idle = ric ? ric(run, { timeout: 1200 }) : window.setTimeout(run, 300);
  };
  // Wait for the headline intro (about 2.4 s from navigation) so the WebGL start-up never freezes it mid-move.
  const wait = Math.max(0, INTRO_MS - performance.now());
  const onLoad = () => {
    timer = window.setTimeout(go, wait);
  };
  if (document.readyState === "complete") onLoad();
  else window.addEventListener("load", onLoad, { once: true });
  return () => {
    window.removeEventListener("load", onLoad);
    window.clearTimeout(timer);
    if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
    else window.clearTimeout(idle);
  };
}

export function HeroScene() {
  const [live, setLive] = useState(false);
  const [checked, setChecked] = useState(false);
  const [drawn, setDrawn] = useState(false);
  useEffect(
    () =>
      afterFirstPaint(() => {
        setLive(canRun3D());
        setChecked(true);
      }),
    [],
  );
  const stillClass = drawn ? "hero-still is-off" : live || !checked ? "hero-still is-wait" : "hero-still";
  return (
    <div className="hero-scene" aria-hidden="true">
      {/* Static still of the same power line: phones, no WebGL, reduced motion, and until the 3D is ready. */}
      <div className={stillClass} data-scene-in="" />
      {live ? <PowerLine3D onReady={() => setDrawn(true)} /> : null}
    </div>
  );
}
