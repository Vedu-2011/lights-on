"use client";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { INTRO_DONE_EVENT, PIN_QUERY, WIDE_QUERY, lineState, resetLineState } from "./lineState";

/**
 * Everything that moves on the home page. Rules: never tween opacity on text (axe reads it as low contrast); use transform,
 * clip-path, visibility and text-fill-color. The page is right without any of this.
 */
const RISE = "lo-rise", OUT = "lo-out";
const BASE_WITH_SHEET = 0.36, BASE_PLAIN = 0.05;
/** The three-step scene's script, in timeline seconds (the scroll scrubs through it). */
const T = { zoom: 0.75, list: 1.95, end: 3.1 } as const;
const FILL = {
  ice: { dim: "rgb(13 20 28 / .16)", lit: "rgb(13 20 28 / 1)" },
  night: { dim: "rgb(243 239 230 / .2)", lit: "rgb(243 239 230 / 1)" },
} as const;

const one = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const all = <T extends HTMLElement = HTMLElement>(s: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(s));

/** Odometer wheels laid over the number: they roll and stop on it. The real number stays in the page the whole time. */
function wheels(num: HTMLElement): { box: HTMLElement; strips: HTMLElement[] } {
  const box = document.createElement("span");
  box.className = "hm-wheels";
  box.setAttribute("aria-hidden", "true");
  const strips: HTMLElement[] = [];
  for (const ch of num.textContent ?? "") {
    const cell = document.createElement("span");
    if (/\d/.test(ch)) {
      const strip = document.createElement("span");
      const turns = 10 + Number(ch);
      for (let i = turns; i >= 0; i--) {
        const d = document.createElement("span");
        d.textContent = String(i % 10);
        strip.append(d);
      }
      strip.dataset.rows = String(turns + 1);
      cell.append(strip);
      strips.push(strip);
    } else cell.textContent = ch;
    box.append(cell);
  }
  const parent = num.offsetParent as HTMLElement;
  // one property at a time: the "font" shorthand can read back empty
  const { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing } = getComputedStyle(num);
  Object.assign(box.style, { left: `${num.offsetLeft}px`, top: `${num.offsetTop}px`, height: `${num.offsetHeight}px`, fontFamily, fontSize, fontWeight, fontStyle: "normal", lineHeight, letterSpacing });
  parent.append(box);
  return { box, strips };
}

/** The first 2.5 s as ONE timeline: the snow sheet wipes away, the lines rise, the number rolls, the power line draws in, the button lands. */
function heroIntro(): () => void {
  const root = document.documentElement;
  if (!root.classList.contains("mw")) return () => {}; // too late (or a phone): the page already shows its final state
  root.classList.add("mr"); // running: the safety timer stands down
  const splits: SplitText[] = [];
  let box: HTMLElement | undefined;
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    splits.forEach((s) => s.revert());
    box?.remove();
    root.classList.remove("mw", "pl", "mr");
    window.dispatchEvent(new Event(INTRO_DONE_EVENT));
  };
  const base = root.classList.contains("pl") ? BASE_WITH_SHEET : BASE_PLAIN;
  const tl = gsap.timeline({ defaults: { ease: OUT }, onComplete: finish });
  const sheet = one(".hm-sheet");
  if (sheet && root.classList.contains("pl")) {
    tl.fromTo(sheet, { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)" }, { clipPath: "polygon(0% 0%, 100% 0%, 100% -30%, 0% 0%)", duration: 0.75, ease: RISE }, 0.05);
  }
  const rise = (sel: string, at: number, stagger: number) => {
    const el = one(`.hm-hero ${sel}`);
    if (!el) return;
    const s = SplitText.create(el, { type: "lines", mask: "lines", aria: "none", linesClass: "hm-ln" });
    splits.push(s);
    tl.set(el, { visibility: "visible" }, at).from(s.lines, { yPercent: 128, duration: 0.85, stagger }, at);
  };
  rise(".hm-setup", base, 0.09);
  const num = one(".hm-hero .hm-num");
  if (num) {
    const w = wheels(num);
    box = w.box;
    tl.set(box, { visibility: "visible" }, base + 0.1);
    w.strips.forEach((s, i) => {
      const rows = Number(s.dataset.rows);
      tl.fromTo(s, { yPercent: (-100 * (rows - 1)) / rows }, { yPercent: 0, duration: 1.15 + i * 0.14, ease: "power4.out" }, base + 0.1);
    });
    tl.from(box, { clipPath: "inset(100% 0% 0% 0%)", duration: 0.5 }, base + 0.1);
  }
  rise(".hm-claim", base + 0.3, 0.11);
  const art = one(".hm-hero .hm-line img");
  if (art) {
    tl.set(art, { visibility: "visible" }, base + 0.1)
      .fromTo(art, { "--cut": "100%" }, { "--cut": "0%", duration: 1.15, ease: RISE, clearProps: "--cut" }, base + 0.1) // moves the soft edge of the mask, so the glow never shows a hard side
      .from(art, { xPercent: 9, duration: 1.3, clearProps: "transform" }, base + 0.1);
  }
  const act = one(".hm-hero .go");
  if (act) tl.set(act, { visibility: "visible" }, base + 0.75).from(act, { clipPath: "inset(0% 100% 0% 0%)", x: -36, duration: 0.6, clearProps: "transform,clipPath" }, base + 0.75);
  const late = one(".hm-hero .after");
  if (late) tl.set(late, { visibility: "visible" }, base + 0.5);
  return () => { tl.kill(); finish(); };
}

/** Leaving the first screen: the last discs light up, the number sinks slower than the page, the claim slides. */
function heroOut(wide: boolean): void {
  const hero = one(".hm-hero");
  if (!hero) return;
  const scrub = () => ({ trigger: hero, start: "top top", end: "bottom top", scrub: 0.4 });
  gsap.fromTo(".hm-hero .hm-num", { y: 0 }, { y: () => window.innerHeight * 0.12, ease: "none", immediateRender: false, scrollTrigger: scrub() });
  gsap.fromTo(".hm-hero .hm-claim", { x: 0 }, { x: () => window.innerWidth * -0.05, ease: "none", immediateRender: false, scrollTrigger: scrub() });
  if (!wide) return;
  gsap.to(lineState.hero, { lit: 1, turn: 0.9, ease: "none", scrollTrigger: { ...scrub(), end: "bottom 35%" } });
  gsap.fromTo(".hm-hero .hm-line", { xPercent: 0 }, { xPercent: -10, ease: "none", scrollTrigger: scrub() });
}

/** Words fill from pale to full as the line crosses the screen. */
function fillWords(el: HTMLElement, tone: keyof typeof FILL, splits: SplitText[]): void {
  const s = SplitText.create(el, { type: "words", aria: "none" });
  splits.push(s);
  gsap.set(s.words, { webkitTextFillColor: FILL[tone].dim });
  gsap.to(s.words, { webkitTextFillColor: FILL[tone].lit, stagger: 0.08, ease: "none", duration: 0.3, scrollTrigger: { trigger: el, start: "top 84%", end: "bottom 56%", scrub: 0.5 } });
}

/**
 * Wide screens: the CSS keeps the scene on screen (sticky) for three more screens, and this scrubs it. The map zooms from the
 * whole region into one county, then the call list slides over it, while the discs light two by two.
 */
function pinScene(sec: HTMLElement): () => void {
  const stick = one(".hm-stick", sec)!;
  const steps = all("[data-step]", sec);
  const [region, close, list] = all("[data-panel]", sec);
  const zoomed = one("[data-mapzoom]", close), wide = one("[data-mapzoom]", region);
  if (!close || !list || !zoomed || !wide) return () => {};
  let active = -1;
  const setActive = (i: number) => {
    if (i === active) return;
    const down = i > active;
    active = i;
    steps.forEach((s, k) => s.classList.toggle("is-on", k === i));
    const words = one(".hm-step-text", steps[i]);
    if (words) gsap.fromTo(words.children, { y: down ? 40 : -40, clipPath: down ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)" }, { y: 0, clipPath: "inset(-10% -10% -10% -10%)", duration: 0.36, ease: OUT, stagger: 0.03, overwrite: true, clearProps: "transform,clipPath" });
  };
  setActive(0);
  const at = getComputedStyle(zoomed);
  const scale = Number(at.getPropertyValue("--zoom")) || 2.6;
  const origin = `${at.getPropertyValue("--zx")} ${at.getPropertyValue("--zy")}`;
  gsap.set(wide, { transformOrigin: origin });
  // cut away, not visibility:hidden, so the Tab key and screen readers still find what is inside
  gsap.set([close, list], { clipPath: "inset(100% 0% 0% 0%)" });
  gsap.fromTo(region, { y: 220, rotate: 4 }, { y: 0, rotate: 0, ease: "none", scrollTrigger: { trigger: sec, start: "top 90%", end: "top top", scrub: 0.5 } });
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
    trigger: sec, start: "top top", end: "bottom bottom", scrub: 0.6,
    onUpdate: () => { const t = tl.time(); setActive(t < T.zoom + 0.15 ? 0 : t < T.list + 0.2 ? 1 : 2); },
  } });
  const card = one(".hm-pinned", close), rows = all("li", list);
  tl.fromTo(lineState.pin, { lit: 0 }, { lit: 0.34, duration: 0.6 }, 0.05)
    .to(wide, { scale, duration: 0.8, ease: "power2.inOut" }, T.zoom - 0.3)
    .set(close, { clipPath: "inset(0% 0% 0% 0%)" }, T.zoom + 0.5)
    .to(lineState.pin, { lit: 0.67, duration: 0.6 }, T.zoom + 0.2)
    .to(list, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power2.inOut" }, T.list)
    .fromTo(rows, { y: 26 }, { y: 0, stagger: -0.04, duration: 0.35, ease: "power2.out" }, T.list + 0.1)
    .to(lineState.pin, { lit: 1, turn: -0.5, duration: 0.7 }, T.list + 0.2)
    .to({}, { duration: 0.01 }, T.end);
  if (card) tl.fromTo(card, { yPercent: 160 }, { yPercent: 0, duration: 0.35, ease: "power3.out" }, T.zoom + 0.5);
  // Tab key: scroll to the moment the focused panel is on screen
  const arrive = [0, T.zoom + 0.9, T.end];
  const focus = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    const i = steps.findIndex((s) => s.contains(el));
    const st = tl.scrollTrigger;
    stick.scrollTop = 0;
    if (i < 0 || !st || !el.matches(":focus-visible")) return;
    window.scrollTo({ top: st.start + (arrive[i] / tl.duration()) * (st.end - st.start) - 2 });
  };
  sec.addEventListener("focusin", focus);
  return () => { sec.removeEventListener("focusin", focus); steps.forEach((s) => s.classList.remove("is-on")); };
}

/** Phones and tablets: the steps stay stacked and each panel wipes up as it comes in. */
function stackedPanels(): void {
  all("[data-panel]").forEach((el) => {
    gsap.fromTo(el, { y: 70, clipPath: "inset(0% 0% 45% 0% round 14px)" }, { y: 0, clipPath: "inset(0% 0% 0% 0% round 14px)", ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 55%", scrub: 0.5 } });
  });
}

/** The rest of the page: each block gets one move of its own, so no stretch of it sits still. */
function lowerPage(wide: boolean, splits: SplitText[]): void {
  const map = one("#tonight-map .mapviews");
  if (map && wide) gsap.fromTo(map, { y: 130 }, { y: 0, ease: "none", scrollTrigger: { trigger: map, start: "top bottom", end: "top 45%", scrub: 0.5 } });
  const rows = all("#tonight-map .counties").slice(0, 1).flatMap((ul) => all(".num b", ul));
  if (rows.length) gsap.from(rows, { yPercent: 90, clipPath: "inset(0% 0% 100% 0%)", duration: 0.7, ease: OUT, stagger: 0.06, clearProps: "transform,clipPath", scrollTrigger: { trigger: rows[0], start: "top 86%", once: true } });
  all("[data-tile]").forEach((el, i) => {
    gsap.fromTo(el, { y: wide ? 90 + (i % 3) * 110 : 50 }, { y: 0, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: wide ? "top 30%" : "top 60%", scrub: 0.4 + i * 0.12 } });
  });
  all(".findings li > p:first-child").forEach((el) => fillWords(el, "night", splits));
  const word = one("[data-bgword]");
  if (word) gsap.fromTo(word, { xPercent: 16 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: word.parentElement, start: "top bottom", end: "bottom bottom", scrub: 0.6 } });
  const close = one("[data-close]");
  if (close) {
    const s = SplitText.create(close, { type: "lines", mask: "lines", aria: "none", linesClass: "hm-ln" });
    splits.push(s);
    gsap.from(s.lines, { yPercent: 128, duration: 0.95, ease: OUT, stagger: 0.12, scrollTrigger: { trigger: close, start: "top 84%", once: true } });
  }
}

/** Buttons marked [data-magnetic] pull a little toward the mouse; [data-tilt] panels lean. Mouse only. */
function pointerFeel(): () => void {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
  const offs = all("[data-magnetic], [data-tilt]").map((el) => {
    const pull = el.hasAttribute("data-magnetic");
    if (!pull) gsap.set(el, { transformPerspective: 1100 });
    const a = gsap.quickTo(el, pull ? "x" : "rotationY", { duration: 0.5, ease: "power3.out" });
    const b = gsap.quickTo(el, pull ? "y" : "rotationX", { duration: 0.5, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      if (pull) { a(dx * 14); b(dy * 10); } else { a(dx * 9); b(dy * -8); }
    };
    const leave = () => { a(0); b(0); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  });
  return () => offs.forEach((f) => f());
}

export function startHome(): () => void {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
  CustomEase.create(RISE, "0.65,0,0.35,1");
  CustomEase.create(OUT, "0.23,1,0.32,1");
  resetLineState();

  const lenis = new Lenis({ autoRaf: false, lerp: 0.11, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  // the menu steps aside while you read down the page, and comes back on the first scroll up
  const bar = one("header.mast");
  lenis.on("scroll", (l: Lenis) => { if (l.direction) bar?.classList.toggle("is-away", l.direction > 0 && l.scroll > window.innerHeight * 0.03); });
  const raf = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  const endIntro = heroIntro();
  // a slow first load or an in-app link home arrives without "pins": still pin the scene if the reader hasn't reached it yet
  const ahead = one("[data-pin]");
  if (ahead && ahead.getBoundingClientRect().top > window.innerHeight) document.documentElement.classList.add("pins");
  const mm = gsap.matchMedia();
  mm.add({ pin: PIN_QUERY, flow: `not all and ${PIN_QUERY}` }, (c) => {
    const pin = !!c.conditions?.pin && document.documentElement.classList.contains("pins");
    const wide = window.matchMedia(WIDE_QUERY).matches;
    const splits: SplitText[] = [];
    heroOut(wide);
    all("[data-fill='ice']").forEach((el) => fillWords(el, "ice", splits));
    const rec = one(".hm-record");
    if (rec) gsap.from(rec, { y: 150, rotate: 5, ease: "none", scrollTrigger: { trigger: rec, start: "top bottom", end: "top 58%", scrub: 0.5 } });
    const scene = one("[data-pin]");
    const off = pin && scene ? pinScene(scene) : undefined;
    if (!off) stackedPanels();
    lowerPage(wide, splits);
    return () => { off?.(); splits.forEach((s) => s.revert()); };
  });
  const offFeel = pointerFeel();
  ScrollTrigger.refresh();
  lenis.resize();
  document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {});

  return () => {
    offFeel();
    mm.revert();
    endIntro();
    gsap.ticker.remove(raf);
    lenis.destroy();
    bar?.classList.remove("is-away");
    // "pins" stays on: it only styles this page, and Back needs the same page height to land where the reader left
    resetLineState();
  };
}
