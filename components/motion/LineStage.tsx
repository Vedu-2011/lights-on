"use client";
import { useEffect, useRef } from "react";
import { INTRO_DONE_EVENT, LINE_LIVE_CLASS, WIDE_QUERY } from "@/lib/motion/lineState";

/** The canvas for the live 3D power line. Wide screens with motion on get it after the load timeline; everyone else keeps the still picture. */
export function LineStage() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !window.matchMedia(WIDE_QUERY).matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const root = document.documentElement;
    // the graphics chip can drop the canvas at any time: go back to the still pictures for good
    const lost = () => { stop?.(); stop = undefined; root.classList.remove(LINE_LIVE_CLASS); };
    canvas.addEventListener("webglcontextlost", lost);
    const start = async () => {
      try {
        const { startLine } = await import("../three/live-line");
        if (gone) return;
        stop = startLine(canvas, () => root.classList.add(LINE_LIVE_CLASS));
      } catch { /* no WebGL here: the still picture stays */ }
    };
    // the intro may already be over by the time this mounts
    if (root.classList.contains("mw")) window.addEventListener(INTRO_DONE_EVENT, start, { once: true });
    else void start();
    return () => {
      gone = true;
      canvas.removeEventListener("webglcontextlost", lost);
      window.removeEventListener(INTRO_DONE_EVENT, start);
      stop?.();
      root.classList.remove(LINE_LIVE_CLASS);
    };
  }, []);
  return <canvas ref={ref} className="hm-canvas" aria-hidden="true" />;
}
