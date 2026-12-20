"use client";
import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import Lenis from "lenis";

/**
 * One motion system for the whole site (docs/DESIGN-DIRECTION.md, round 2).
 * - Lenis smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in sync.
 * - Data attributes do the work, so server components only add an attribute:
 *   [data-reveal]  rise + un-blur on load (hero) — hidden by CSS only while html.motion is set
 *   [data-split]   SplitText word rise (decorative text only; reverted when done so the DOM is plain again)
 *   [data-count]   count up from 0 to the number already printed in the element
 *   [data-draw]    row wipes in from the left (clip-path) when it scrolls into view; value = delay in s
 *   [data-rise]    fades up when it scrolls into view
 *   [data-magnetic] follows the pointer a little (fine pointers only)
 *   [data-scene-in] the hero's power line eases in during the intro
 *   [data-wire]     the small power-line motif by the main button draws itself, then its bead lights up
 *   [data-fill]     big statement: words fill from dim to bright as you scroll (scrubbed)
 *   [data-tilt]     tiles tilt toward the pointer (fine pointers only)
 *   [data-num]      inside the pinned steps: the number counts up as its step arrives (scrubbed)
 * - Reduced motion: none of this runs and nothing is ever hidden (html.motion is never set).
 * - Every load animation ends by 2.5 s so screenshots and screen recordings always look finished.
 */

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create("board", "0.65,0,0.35,1");
CustomEase.create("enter", "0.23,1,0.32,1");
CustomEase.create("rise", "0.16,1,0.3,1");

/** Where the preloader wipe (globals.css, html.pre) is far enough along for the hero to start, in seconds after load. */
const PRE_HANDOFF = 0.8;
const PRE_CLEAR_MS = 1800;

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/** Seconds to wait so the hero starts as the preloader wipe clears (0 when there is no preloader). */
function introDelay(): number {
  if (!document.documentElement.classList.contains("pre")) return 0;
  return Math.max(0, PRE_HANDOFF - performance.now() / 1000);
}

/** Drops html.pre once the wipe and nav fade are over, so coming back to the home page never replays the preloader. */
function clearPreloader() {
  const html = document.documentElement;
  if (!html.classList.contains("pre")) return;
  window.setTimeout(() => html.classList.remove("pre"), Math.max(0, PRE_CLEAR_MS - performance.now()));
}

/**
 * Hero intro: ONE timeline, about 2 s after it starts.
 * 0.00 giant number + word rise and un-blur, number counts up · 0.25 second line · 0.45 power line eases in ·
 * 0.80 main button · 0.95 the wire motif draws, then its bead lights. Everything is final by ~2.1 s.
 */
function heroIntro(root: HTMLElement) {
  const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
  if (reveals.length === 0) return;
  gsap.set(reveals, { autoAlpha: 0, y: 28, filter: "blur(8px)" });
  document.documentElement.classList.add("motion-live");
  clearPreloader();
  const tl = gsap.timeline({ defaults: { ease: "rise" }, delay: introDelay() });
  reveals.forEach((el, i) => {
    const at = Number(el.dataset.reveal) || i * 0.12;
    const split = el.hasAttribute("data-split") ? SplitText.create(el, { type: "words", mask: "words" }) : null;
    if (split) {
      tl.set(el, { autoAlpha: 1, y: 0, filter: "none" }, at);
      tl.from(
        split.words,
        { yPercent: 115, rotate: 3, filter: "blur(12px)", duration: 1.0, stagger: 0.08, clearProps: "filter", onComplete: () => split.revert() },
        at,
      );
    } else {
      tl.to(el, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.9, clearProps: "filter,transform" }, at);
    }
    el.querySelectorAll<HTMLElement>("[data-count]").forEach((n) => tl.add(countTween(n), at + 0.1));
  });
  gsap.utils.toArray<HTMLElement>("[data-scene-in]", root).forEach((el) => {
    tl.fromTo(el, { autoAlpha: 0, x: 80, scale: 1.08 }, { autoAlpha: 1, x: 0, scale: 1, duration: 1.4, ease: "enter", clearProps: "transform,opacity,visibility" }, 0.45);
  });
  gsap.utils.toArray<SVGElement>("[data-wire]", root).forEach((wire) => {
    const path = wire.querySelector<SVGPathElement>("path");
    const bead = wire.querySelector<SVGElement>("circle");
    if (!path) return;
    tl.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: "board" }, 0.95);
    if (bead) tl.fromTo(bead, { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.4, ease: "back.out(3)" }, 1.6);
  });
}

/** The count-up as a tween, so it can sit inside the intro timeline. */
function countTween(el: HTMLElement): gsap.core.Tween {
  const target = Number(el.dataset.count);
  const state = { v: 0 };
  // While SplitText has the number wrapped in mask/word divs, write into the innermost one so it still rises.
  const leaf = () => {
    let n: Element = el;
    while (n.firstElementChild) n = n.firstElementChild;
    return n;
  };
  return gsap.to(state, {
    v: Number.isFinite(target) ? target : 0,
    duration: 1.3,
    ease: "power3.out",
    onStart: () => {
      leaf().textContent = "0";
    },
    onUpdate: () => {
      leaf().textContent = fmt(state.v);
    },
    onComplete: () => {
      el.textContent = fmt(target);
    },
  });
}

/** Big statement: each word goes from dim to bright as the paragraph scrolls through the screen. */
function fillText(root: HTMLElement) {
  gsap.utils.toArray<HTMLElement>("[data-fill]", root).forEach((el) => {
    // aria "none": the words stay real text in the <p>, so no aria-label is put on an element that may not have one.
    const split = SplitText.create(el, { type: "words", aria: "none" });
    gsap.fromTo(
      split.words,
      { color: "#6B7D91" },
      { color: (_i: number, w: Element) => (w.closest("b") ? "#F5B544" : "#EEF2F5"), stagger: 0.1, ease: "none", scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 50%", scrub: 0.5 } },
    );
  });
}

function tilt(root: HTMLElement): () => void {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
  const offs: Array<() => void> = [];
  gsap.utils.toArray<HTMLElement>("[data-tilt]", root).forEach((el) => {
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power3.out" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 7);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
    };
    const leave = () => {
      rx(0);
      ry(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    offs.push(() => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    });
  });
  return () => offs.forEach((off) => off());
}

/**
 * Findings slide in from the side and un-blur as they travel up the screen, tied to the scroll position.
 * Position and blur only, never opacity, so the text keeps full contrast. Wide screens only: on a phone the
 * sideways start would make the page scroll sideways.
 */
function scrubIn(root: HTMLElement) {
  if (!window.matchMedia("(min-width: 900px)").matches) return;
  gsap.utils.toArray<HTMLElement>("[data-scrub-in]", root).forEach((el, i) => {
    gsap.fromTo(
      el,
      { x: i % 2 ? 90 : -90, filter: "blur(5px)" },
      { x: 0, filter: "blur(0px)", ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 62%", scrub: 0.6 } },
    );
  });
}

function scrollReveals(root: HTMLElement) {
  gsap.utils.toArray<HTMLElement>("[data-draw]", root).forEach((el) => {
    gsap.fromTo(
      el,
      { clipPath: "inset(0 100% 0 0)" },
      {
        clipPath: "inset(0 0% 0 0)",
        duration: 0.9,
        delay: Number(el.dataset.draw) || 0,
        ease: "board",
        clearProps: "clipPath",
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
      },
    );
  });
  gsap.utils.toArray<HTMLElement>("[data-rise]", root).forEach((el) => {
    gsap.from(el, { autoAlpha: 0, y: 40, duration: 0.9, ease: "enter", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });
  scrubIn(root);
  gsap.utils.toArray<HTMLElement>("[data-parallax]", root).forEach((el) => {
    const amount = Number(el.dataset.parallax) || 10;
    gsap.fromTo(
      el,
      { yPercent: -amount },
      { yPercent: amount, ease: "none", scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true } },
    );
  });
}

/** Wide screens only: pin "How it works" and step through its four panels as you scroll. Phones keep the stacked list. */
function pinSteps(root: HTMLElement): gsap.MatchMedia {
  const mm = gsap.matchMedia();
  const section = root.querySelector<HTMLElement>("[data-pin]");
  if (!section) return mm;
  mm.add("(min-width: 900px)", () => {
    const steps = gsap.utils.toArray<HTMLElement>("[data-step]", section);
    const bars = gsap.utils.toArray<HTMLElement>("[data-bar]", section);
    if (steps.length < 2) return;
    section.classList.add("is-pinned");
    gsap.set(steps.slice(1), { autoAlpha: 0, y: 48 });
    gsap.set(bars, { scaleX: 0, transformOrigin: "left center" });
    gsap.set(bars[0], { scaleX: 1 });
    const tl = gsap.timeline({
      defaults: { ease: "board", duration: 1 },
      scrollTrigger: { trigger: section, start: "top top", end: () => `+=${window.innerHeight * (steps.length - 1) * 0.9}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
    });
    // Step 1's rows slide in once when the section arrives; later steps animate inside the scrubbed timeline.
    gsap.from(steps[0].querySelectorAll("[data-row]"), { autoAlpha: 0, x: -36, stagger: 0.08, duration: 0.7, ease: "enter", scrollTrigger: { trigger: section, start: "top 65%", once: true } });
    const nums = gsap.utils.toArray<HTMLElement>("[data-num]", section);
    steps.slice(1).forEach((step, i) => {
      const at = i * 1.4;
      tl.to(steps[i], { autoAlpha: 0, y: -48, filter: "blur(6px)" }, at)
        .fromTo(step, { filter: "blur(6px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)" }, at + 0.35)
        .to(bars[i + 1], { scaleX: 1 }, at);
      step.querySelectorAll<HTMLElement>("[data-num]").forEach((n) => {
        const target = Number(n.dataset.num);
        const state = { v: 0 };
        n.textContent = "0";
        tl.to(state, { v: target, duration: 0.9, ease: "power2.out", onUpdate: () => { n.textContent = fmt(state.v); } }, at + 0.4);
      });
      tl.from(step.querySelectorAll("[data-row]"), { autoAlpha: 0, x: -30, stagger: 0.08, duration: 0.6 }, at + 0.55);
    });
    tl.to({}, { duration: 0.4 });
    return () => {
      section.classList.remove("is-pinned");
      nums.forEach((n) => {
        n.textContent = fmt(Number(n.dataset.num));
      });
    };
  });
  return mm;
}

function magnetic(root: HTMLElement): () => void {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
  const offs: Array<() => void> = [];
  gsap.utils.toArray<HTMLElement>("[data-magnetic]", root).forEach((el) => {
    const x = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - (r.left + r.width / 2)) * 0.25);
      y((e.clientY - (r.top + r.height / 2)) * 0.35);
    };
    const leave = () => {
      x(0);
      y(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    offs.push(() => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    });
  });
  return () => offs.forEach((off) => off());
}

/** Smooth scroll for the whole session. Anchor links (#tonight-map) still work. */
function useLenis() {
  useEffect(() => {
    if (reduced()) return;
    const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.12 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
}

/** Layout-level: smooth scroll only. Mounted once in app/layout.tsx. */
export function Motion() {
  useLenis();
  return null;
}

/**
 * Page-level: reveals, count-ups, draws and magnetic buttons for the page it sits in. It must be rendered INSIDE the
 * page, so its effect runs only after that page has hydrated (running from the layout raced hydration and caused a
 * text mismatch on the count-up).
 */
export function PageMotion() {
  // No usePathname here: the page remounts this on navigation, and reading the URL outside Suspense blocks streaming.
  useEffect(() => {
    if (reduced()) {
      document.documentElement.classList.remove("motion");
      return;
    }
    const root = document.getElementById("main");
    if (!root) return;
    let off = () => {};
    let mm: gsap.MatchMedia | null = null;
    let alive = true;
    const ctx = gsap.context(() => {});
    // Wait for the fonts so word sizes are final before splitting; never wait past 600 ms.
    const fonts = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 600))]);
    fonts.then(() => {
      if (!alive) return;
      // The pin goes first so the triggers below it measure the page with the pin's extra scroll space.
      mm = pinSteps(root);
      ctx.add(() => {
        heroIntro(root);
        scrollReveals(root);
        fillText(root);
      });
      const offMagnetic = magnetic(root);
      const offTilt = tilt(root);
      off = () => {
        offMagnetic();
        offTilt();
      };
      ScrollTrigger.refresh();
    });
    return () => {
      alive = false;
      off();
      mm?.revert();
      ctx.revert();
    };
  }, []);
  return null;
}
