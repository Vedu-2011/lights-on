import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { LinePose } from "./line-pose";

/**
 * A strain insulator: the string of glass discs that holds a live power line on its tower. The long axis is x.
 * The discs light up one by one as the power comes through. Everything is built in code, so there is no model to download.
 */
export const DISCS = 6;
export const LINE_LENGTH = 8.4; // hardware to hardware; the cables run on past both ends
const SPACING = 1.02;
const FIRST = -((DISCS - 1) * SPACING) / 2;
const WIRE_REACH = 13;

/** Small repeatable random numbers, so the still picture and the live line grow the same ice. */
function dice(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Lathe profiles are [radius, height]; they spin around y, then get laid along x. */
function lathe(points: [number, number][], segments = 96, smooth = 0): THREE.BufferGeometry {
  const v = points.map(([r, y]) => new THREE.Vector2(r, y));
  const pts = smooth ? new THREE.SplineCurve(v).getPoints(smooth) : v;
  const g = new THREE.LatheGeometry(pts, segments);
  g.rotateZ(-Math.PI / 2);
  return g;
}

function shellGeometry(): THREE.BufferGeometry {
  const top: [number, number][] = [[0.26, 0.16], [0.36, 0.13], [0.52, 0.06], [0.74, -0.05], [0.93, -0.19], [1.0, -0.29], [0.985, -0.35], [0.93, -0.35]];
  const under: [number, number][] = [
    [0.93, -0.35], [0.88, -0.27], [0.83, -0.22], [0.78, -0.24], [0.75, -0.38], [0.71, -0.42], [0.67, -0.38], [0.64, -0.2], [0.58, -0.16],
    [0.53, -0.2], [0.5, -0.38], [0.46, -0.42], [0.42, -0.38], [0.39, -0.16], [0.3, -0.12], [0.12, -0.12],
  ];
  const a = lathe(top, 112, 40), b = lathe(under, 112, 70);
  return mergeGeometries([a, b]);
}

const capGeometry = () => lathe([[0, 0.52], [0.15, 0.52], [0.2, 0.48], [0.21, 0.4], [0.29, 0.36], [0.33, 0.28], [0.34, 0.12], [0.36, 0.09], [0.36, 0.04], [0.3, 0.02]], 48);
const pinGeometry = () => lathe([[0.1, -0.1], [0.085, -0.16], [0.085, -0.46], [0.14, -0.49], [0.14, -0.56], [0, -0.58]], 32);

/** Seven strands of aluminum twisted around each other, following the path. */
function cableGeometry(path: THREE.Curve<THREE.Vector3>, length: number): THREE.BufferGeometry {
  const STRANDS = 7, R = 0.062, OFF = 0.088;
  const frames = path.computeFrenetFrames(500, false);
  const strands = Array.from({ length: STRANDS }, (_, k) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 500; i++) {
      const t = i / 500, a = (k / STRANDS) * Math.PI * 2 + t * length * 2.5;
      const p = path.getPointAt(t);
      pts.push(p.addScaledVector(frames.normals[i], Math.cos(a) * OFF).addScaledVector(frames.binormals[i], Math.sin(a) * OFF));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 620, R, 6);
  });
  return mergeGeometries(strands);
}

/** One icicle, tip down, with a slightly wavy side like real ones. */
function icicle(rand: () => number, length: number, width: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const wave = 5 + rand() * 4, off = rand() * 6;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const r = width * Math.pow(1 - t, 0.72) * (1 + 0.13 * Math.sin(t * wave * 2 + off));
    pts.push(new THREE.Vector2(Math.max(r, 0.0015), -t * length));
  }
  return new THREE.LatheGeometry(pts, 10);
}

/** Lumpy snow lying along the top of a path between t0 and t1. */
function snowGeometry(path: THREE.Curve<THREE.Vector3>, rand: () => number, t0: number, t1: number, r: number, lift: number): THREE.BufferGeometry {
  const N = 90, pts: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) pts.push(path.getPointAt(t0 + (t1 - t0) * (i / N)).add(new THREE.Vector3(0, lift, 0)));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, r, 12);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const lumps = Array.from({ length: N + 1 }, (_, i) => {
    const end = Math.min(1, Math.min(i, N - i) / 6);
    return Math.sqrt(end) * (0.78 + 0.26 * Math.sin(i * 0.7 + t0 * 40) * Math.sin(i * 0.23) + rand() * 0.2);
  });
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / 13), c = pts[Math.min(ring, N)];
    const k = lumps[Math.min(ring, N)];
    pos.setXYZ(i, pos.getX(i), c.y + (pos.getY(i) - c.y) * k * 0.85, c.z + (pos.getZ(i) - c.z) * k);
  }
  g.computeVertexNormals();
  return g;
}

function glowTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,150,40,.6)");
  g.addColorStop(0.3, "rgba(240,110,20,.22)");
  g.addColorStop(0.65, "rgba(220,90,20,.05)");
  g.addColorStop(1, "rgba(220,90,20,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Glass that looks clear face-on and bright at its edges, the way thick glass does. Amber light can fill it from inside. */
function glassMaterial(): THREE.MeshPhysicalMaterial & { userData: { lit: { value: number } } } {
  const lit = { value: 0 };
  const m = new THREE.MeshPhysicalMaterial({
    color: "#4fa7a3", roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.52,
    transparent: true, opacity: 1, side: THREE.DoubleSide, envMapIntensity: 1.25, specularIntensity: 1,
  });
  m.userData.lit = lit;
  m.onBeforeCompile = (s) => {
    s.uniforms.uLit = lit;
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uLit;")
      .replace("#include <opaque_fragment>", `
        float facing = abs(dot(normalize(vViewPosition), normal));
        float edge = pow(1.0 - facing, 1.7);
        vec3 deep = mix(vec3(0.006, 0.075, 0.085), vec3(0.18, 0.62, 0.62), edge);
        vec3 fire = mix(vec3(1.25, 0.42, 0.03), vec3(0.62, 0.12, 0.0), edge);
        outgoingLight = outgoingLight * mix(0.62, 0.8, edge) * mix(vec3(1.0), vec3(0.62, 0.34, 0.16), uLit) + deep * (1.0 - uLit * 0.8) * 0.55 + fire * uLit * (0.35 + 0.75 * facing);
        diffuseColor.a = mix(mix(0.58, 0.97, edge), 0.96, uLit * 0.8);
        #include <opaque_fragment>`);
  };
  return m as THREE.MeshPhysicalMaterial & { userData: { lit: { value: number } } };
}

export interface PowerLine { group: THREE.Group; update: (pose: LinePose, time: number) => void; }

export function createLine(): PowerLine {
  const group = new THREE.Group();
  const roll = new THREE.Group(); // the hardware turns; the ice does not, it always hangs down
  group.add(roll);
  const steel = new THREE.MeshStandardMaterial({ color: "#8d99a5", metalness: 0.96, roughness: 0.34 });
  const dark = new THREE.MeshStandardMaterial({ color: "#46515d", metalness: 0.9, roughness: 0.48 });
  const wire = new THREE.MeshStandardMaterial({ color: "#a9b4bf", metalness: 0.92, roughness: 0.36 });
  const ice = new THREE.MeshPhysicalMaterial({ color: "#dff1fb", roughness: 0.08, metalness: 0, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.5 });
  const snow = new THREE.MeshStandardMaterial({ color: "#eef6fc", roughness: 0.92, metalness: 0 });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = roll) => { const o = new THREE.Mesh(g, m); parent.add(o); return o; };

  const shell = shellGeometry(), cap = capGeometry(), pin = pinGeometry();
  const glow = glowTexture();
  const discs = Array.from({ length: DISCS }, (_, i) => {
    const x = FIRST + i * SPACING;
    const glass = glassMaterial();
    const back = glass.clone(); // the far side first, then the near side, so the see-through layers stack the right way
    back.onBeforeCompile = glass.onBeforeCompile;
    back.side = THREE.BackSide; glass.side = THREE.FrontSide;
    const a = mesh(shell, back), b = mesh(shell, glass);
    a.renderOrder = 2 + i * 2; b.renderOrder = 3 + i * 2;
    const c = mesh(cap, i % 2 ? steel : dark), p = mesh(pin, steel);
    [a, b, c, p].forEach((o) => { o.position.x = x; });
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
    halo.position.set(x - 0.15, 0, -1.2);
    halo.scale.setScalar(5.6);
    halo.renderOrder = 0;
    group.add(halo);
    return { lit: glass.userData.lit, halo };
  });

  // both ends: a clevis, a bolt and the clamp the cable sits in
  const ends = [-1, 1].map((s) => {
    const g = new THREE.Group();
    const near = s < 0 ? FIRST - 0.72 : FIRST + (DISCS - 1) * SPACING + 0.66;
    const plate = new THREE.BoxGeometry(0.72, 0.34, 0.07, 1, 1, 1);
    [-0.13, 0.13].forEach((z) => { const o = mesh(plate, steel, g); o.position.set(s * 0.16, 0, z); });
    [-0.08, 0.38].forEach((dx) => { const bolt = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 6), dark, g); bolt.rotation.x = Math.PI / 2; bolt.position.x = s * dx; });
    const clamp = mesh(new THREE.CapsuleGeometry(0.19, 0.95, 8, 24), dark, g); clamp.rotation.z = Math.PI / 2; clamp.position.x = s * 0.95;
    [0.66, 1.0, 1.32].forEach((dx) => { const u = mesh(new THREE.TorusGeometry(0.21, 0.035, 10, 32), steel, g); u.rotation.y = Math.PI / 2; u.position.x = s * dx; });
    g.position.x = near;
    roll.add(g);
    return near + s * 1.5;
  });

  // the cables sag away from both ends
  const cable = (from: number, s: number, drop: number) => new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return new THREE.Vector3(from + s * t * WIRE_REACH, -drop * (1 - Math.pow(1 - t, 2)), 0);
  }));
  const left = cable(ends[0] + 0.3, -1, 1.7), right = cable(ends[1] - 0.3, 1, 0.9);
  [left, right].forEach((c) => mesh(cableGeometry(c, WIRE_REACH), wire, group));

  const rand = dice(2021);
  const iceParts: THREE.BufferGeometry[] = [];
  const hang = (x: number, y: number, z: number, len: number, w: number) => iceParts.push(icicle(rand, len, w).translate(x, y, z));
  for (let i = 0; i < DISCS; i++) {
    const x = FIRST + i * SPACING - 0.33;
    const n = 7;
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.2 + rand() * 0.6) / n - 0.5) * 1.5;
      hang(x, -Math.cos(a) * 0.965, Math.sin(a) * 0.965, (0.16 + rand() * 0.5) * (1 - Math.abs(a) * 0.45), 0.032 + rand() * 0.03);
    }
  }
  [left, right].forEach((c, side) => {
    for (let t = 0.02; t < 0.62; t += 0.009 + rand() * 0.024) {
      const p = c.getPointAt(t);
      hang(p.x, p.y - 0.1, (rand() - 0.5) * 0.08, 0.1 + Math.pow(rand(), 2.2) * 0.85, 0.024 + rand() * 0.034);
    }
    [[0.05, 0.19], [0.215, 0.3], [0.33, 0.52], [0.56, 0.7]].forEach(([a, b]) => mesh(snowGeometry(c, rand, a, b, 0.13 + side * 0.01, 0.1), snow, group));
  });
  const frozen = mesh(mergeGeometries(iceParts), ice, group);
  frozen.renderOrder = 20;

  const warm = new THREE.PointLight("#ff9d2e", 0, 7, 1.6);
  group.add(warm);

  return {
    group,
    update(pose, time) {
      roll.rotation.x = pose.turn;
      const front = pose.lit * DISCS;
      discs.forEach(({ lit, halo }, i) => {
        const on = THREE.MathUtils.smoothstep(front, i + 0.05, i + 0.95);
        const live = on * (0.93 + 0.07 * Math.sin(time * 2.4 - i * 0.9));
        lit.value = live;
        halo.material.opacity = live * 0.5;
      });
      warm.position.set(FIRST + Math.max(0, front - 1) * SPACING, 0.3, 1.5);
      warm.intensity = Math.min(1, front) * 9;
    },
  };
}

/** The light: a dark blue night with cold soft boxes, so the glass and steel have something to reflect. */
export function lightScene(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#0b1520");
  const panel = (color: string, power: number, w: number, h: number, at: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at); m.lookAt(0, 0, 0); room.add(m);
  };
  panel("#e8f5ff", 9, 7, 2.2, [-3, 7, 4]);
  panel("#bfe2f7", 5, 1.6, 7, [8, 2, 3]);
  panel("#7fb4d6", 3.2, 10, 2, [0, -6, 4]);
  panel("#ffffff", 9, 10, 0.4, [1, 6, -3]);
  panel("#9cc3de", 4, 1.6, 5, [-8, 1, -2]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.02).texture;
  scene.environmentIntensity = 0.95;
  pmrem.dispose();
  const key = new THREE.DirectionalLight("#dcefff", 2.1);
  key.position.set(-4, 9, 7);
  scene.add(key);
}

export const FOV = 16;
export const CAMERA_Z = 34;

export function makeRenderer(canvas: HTMLCanvasElement, pixelRatio: number): THREE.WebGLRenderer {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  r.setPixelRatio(pixelRatio);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.1;
  r.setClearColor(0x000000, 0);
  return r;
}

/** The line's resting angle on the page: seen a little from below and from the right, so the ribs under the glass show. */
export function restAngle(group: THREE.Group): void { group.rotation.set(0.1, 0.42, 0.13); }
