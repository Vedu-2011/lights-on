// Draws one still frame of the power line for scripts/line-still.mjs (phones, reduced motion and the first 2.5 s use the image).
import * as THREE from "three";
import { CAMERA_Z, FOV, LINE_LENGTH, createLine, lightScene, makeRenderer, restAngle } from "../components/three/line";
import { REST, type LinePose } from "../components/three/line-pose";

(window as unknown as { still: (w: number, h: number, slotW: number, pose?: Partial<LinePose>) => void }).still = (w, h, slotW, pose) => {
  const canvas = document.querySelector("canvas")!;
  const r = makeRenderer(canvas, 1);
  r.setSize(w, h);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(FOV, w / h, 1, 80);
  cam.position.z = CAMERA_Z;
  lightScene(r, scene);
  const unit = (2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360)) / h; // world units per pixel
  const line = createLine();
  line.group.scale.setScalar((slotW * unit) / LINE_LENGTH);
  restAngle(line.group);
  line.update({ ...REST, ...pose }, 0);
  scene.add(line.group);
  r.render(scene, cam);
};
