import * as THREE from "three";
import { gsap } from "gsap";
import { lineState } from "@/lib/motion/lineState";
import { CAMERA_Z, FOV, LINE_LENGTH, createLine, lightScene, makeRenderer, restAngle } from "./line";

const MAX_PIXEL_RATIO = 1.75;
const MARGIN = 220; // px outside the screen where the line still draws (its ice and cables stick out of the slot)

/**
 * Draws the power line on one see-through canvas that covers the screen, glued to whichever [data-line-slot] is in view.
 * Slots are measured every frame, so scrolling, resizing and late fonts can't make it drift. Returns a cleanup.
 */
export function startLine(canvas: HTMLCanvasElement, onFirstFrame: () => void): () => void {
  const slots = Array.from(document.querySelectorAll<HTMLElement>("[data-line-slot]"));
  const renderer = makeRenderer(canvas, Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);
  camera.position.z = CAMERA_Z;
  lightScene(renderer, scene);
  const line = createLine();
  scene.add(line.group);

  let unit = 1; // world units per CSS pixel
  let vw = 0, vh = 0;
  const resize = () => {
    vw = canvas.clientWidth; vh = canvas.clientHeight;
    if (!vw || !vh) return;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    unit = (2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360)) / vh;
  };
  resize();
  window.addEventListener("resize", resize);

  const lean = { x: 0, y: 0 };
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const leanX = gsap.quickTo(lean, "x", { duration: 1, ease: "power3.out" });
  const leanY = gsap.quickTo(lean, "y", { duration: 1, ease: "power3.out" });
  const move = (e: PointerEvent) => { leanX(e.clientX / window.innerWidth - 0.5); leanY(e.clientY / window.innerHeight - 0.5); };
  if (fine) window.addEventListener("pointermove", move, { passive: true });

  const near = (r: DOMRect) => r.width > 0 && r.bottom > -MARGIN && r.top < vh + MARGIN;
  const t0 = performance.now();
  let first = true, drewLast = false;

  const tick = () => {
    if (!vw || !vh) return;
    const time = (performance.now() - t0) / 1000;
    const slot = slots.find((s) => near(s.getBoundingClientRect()));
    line.group.visible = !!slot;
    if (slot) {
      const r = slot.getBoundingClientRect();
      const pose = slot.dataset.lineSlot === "pin" ? lineState.pin : lineState.hero;
      const wind = Math.min(1, time / 3); // starts still, exactly like the picture it replaces
      line.group.position.set((r.left + r.width / 2 - vw / 2) * unit, (vh / 2 - r.top - r.height / 2) * unit + Math.sin(time * 0.9) * 0.05 * wind, 0);
      line.group.scale.setScalar((r.width * unit) / LINE_LENGTH);
      restAngle(line.group);
      line.group.rotation.x += lean.y * 0.22;
      line.group.rotation.y += lean.x * 0.4;
      line.group.rotation.z += Math.sin(time * 0.7) * 0.012 * wind;
      line.update(pose, time * wind);
    }
    if (slot || drewLast) renderer.render(scene, camera); // one last empty frame clears the canvas
    drewLast = !!slot;
    if (first) { first = false; onFirstFrame(); }
  };
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", move);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      o.geometry.dispose();
      const m = o.material as THREE.Material & { map?: THREE.Texture | null };
      m.map?.dispose();
      m.dispose();
    });
    scene.environment?.dispose();
    renderer.dispose();
  };
}
