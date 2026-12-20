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
 * - Reduced motion: none of this runs and nothing is ever hidden (html.motion is never set).
 * - Every load animation ends by 2.5 s so screenshots and screen recordings always look finished.
 */

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create("board", "0.65,0,0.35,1");
CustomEase.create("enter", "0.23,1,0.32,1");

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

function countUp(el: HTMLElement, delay: number) {
  const target = Number(el.dataset.count);
  if (!Number.isFinite(target)) return;
  const state = { v: 0 };
  el.textContent = "0";
  gsap.to(state, {
    v: target,
    duration: 1.4,
    delay,
    ease: "power3.out",
    onUpdate: () => {
      el.textContent = fmt(state.v);
    },
    onComplete: () => {
      el.textContent = fmt(target);
    },
  });
}

/** Hero intro: reveals in order, all finished by about 2.2 s. */
function heroIntro(root: HTMLElement) {
  const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
  if (reveals.length === 0) return;
  gsap.set(reveals, { autoAlpha: 0, y: 28, filter: "blur(8px)" });
  document.documentElement.classList.add("motion-live");
  const tl = gsap.timeline({ defaults: { ease: "enter" } });
  reveals.forEach((el, i) => {
    const at = Number(el.dataset.reveal) || i * 0.12;
    const split = el.hasAttribute("data-split") ? SplitText.create(el, { type: "words", mask: "words" }) : null;
    if (split) {
      tl.set(el, { autoAlpha: 1, y: 0, filter: "none" }, at);
      tl.from(split.words, { yPercent: 110, duration: 0.9, stagger: 0.07, onComplete: () => split.revert() }, at);
    } else {
      tl.to(el, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.9, clearProps: "filter,transform" }, at);
    }
    el.querySelectorAll<HTMLElement>("[data-count]").forEach((n) => countUp(n, at + 0.15));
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
    steps.slice(1).forEach((step, i) => {
      const at = i * 1.4;
      tl.to(steps[i], { autoAlpha: 0, y: -48 }, at)
        .to(step, { autoAlpha: 1, y: 0 }, at + 0.35)
        .to(bars[i + 1], { scaleX: 1 }, at);
    });
    tl.to({}, { duration: 0.4 });
    return () => section.classList.remove("is-pinned");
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
      });
      off = magnetic(root);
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
