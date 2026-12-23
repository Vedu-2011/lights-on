"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const TILES = [
  { clip: "uri", href: "/storm/uri-2021", title: "Replay Winter Storm Uri", line: "February 2021, hour by hour" },
  { clip: "find", href: "/find", title: "Look up one home", line: "By name, city or ZIP" },
  { clip: "calls", href: "/for-responders", title: "Print the call list", line: "Or take it as a spreadsheet" },
  { clip: "elliott", href: "/storm/elliott-2022", title: "Replay Winter Storm Elliott", line: "December 2022" },
  { clip: "extension", href: "/extension", title: "Add it to Chrome", line: "See the record on the pages you already read" },
] as const;

/** A short silent loop of the real app. Its first frame shows until it is on screen, and it stays a picture with reduced motion. */
function Clip({ name, paused }: { name: string; paused: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void v.play().catch(() => undefined); // autoplay refused: the picture stays
      else v.pause();
    }, { threshold: 0.3 });
    io.observe(v);
    return () => { io.disconnect(); v.pause(); };
  }, [paused]);
  return (
    <video ref={ref} poster={`/clips/${name}.jpg`} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}>
      <source src={`/clips/${name}.mp4`} type="video/mp4" />
    </video>
  );
}

/** A row of the app's own pages, moving. Each one opens the page it shows. */
export function Tiles() {
  const [paused, setPaused] = useState(false);
  return (
    <section className="hm-tiles" aria-labelledby="tiles-title">
      <div className="wrap hm-tiles-top">
        <h2 id="tiles-title">See it work on two real storms, or on one home</h2>
        <button type="button" className="hm-pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
          {paused ? "Play the clips" : "Pause the clips"}
        </button>
      </div>
      <ul className="hm-row">
        {TILES.map((t) => (
          <li key={t.clip} data-tile className={`is-${t.clip}`}>
            <Link href={t.href}>
              <span className="hm-clip">
                <Clip name={t.clip} paused={paused} />
              </span>
              <b>{t.title}</b>
              <span>{t.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
