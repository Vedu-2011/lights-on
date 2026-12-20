"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { sceneBus, sceneForScroll } from "./scene-bus";

/**
 * The signature object (DESIGN-GUIDE section 6, Lights On): a power line in a storm. Three clay cables sag from a pole,
 * a bead of lamp-amber light runs along each one, a soft storm cell drifts above, snow falls. It turns toward the
 * cursor and tilts as you scroll. Pure decoration: aria-hidden, pointer-events none, never covers the main action.
 * Round 3: the layer is fixed to the viewport and follows the page. It dims behind the map, comes back behind
 * "How it works", and its cables light up one by one as the steps go by (sceneBus). When it first appears, a surge of
 * light runs down the wires.
 */

/** Seconds the opening surge lasts (beads run fast and bright, then settle). */
const SURGE_SECONDS = 1.6;

const LAMP = "#F5B544";
const STEEL = "#4E6B85";
const CABLE_SEGMENTS = 96;
const SNOW_COUNT = 420;

type Pointer = { x: number; y: number };

function catenary(from: THREE.Vector3, to: THREE.Vector3, sag: number): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const p = from.clone().lerp(to, t);
    p.y -= sag * 4 * t * (1 - t);
    pts.push(p);
  }
  return new THREE.CatmullRomCurve3(pts);
}

function glowTexture(): THREE.Texture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,220,150,1)");
  grad.addColorStop(0.25, "rgba(245,181,68,.55)");
  grad.addColorStop(1, "rgba(245,181,68,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type CableProps = { curve: THREE.CatmullRomCurve3; speed: number; offset: number; glow: THREE.Texture; index: number };

function Cable({ curve, speed, offset, glow, index }: CableProps) {
  const bead = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const travel = useRef(offset);
  const power = useRef(0);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, CABLE_SEGMENTS, 0.045, 12, false), [curve]);
  useFrame(({ clock }, dt) => {
    if (!bead.current) return;
    const surge = Math.max(0, 1 - clock.elapsedTime / SURGE_SECONDS);
    travel.current = (travel.current + dt * speed * (1 + surge * 5)) % 1;
    bead.current.position.copy(curve.getPointAt(travel.current));
    // This cable is lit when sceneBus.lit passes its index; ease toward it so lights fade on and off.
    const want = THREE.MathUtils.clamp(sceneBus.lit - index, 0, 1);
    power.current = THREE.MathUtils.lerp(power.current, want, 0.08);
    const s = (0.75 + Math.sin(clock.elapsedTime * 6 + offset * 10) * 0.12 + surge * 0.6) * power.current;
    bead.current.scale.setScalar(Math.max(0.0001, s));
    if (light.current) light.current.intensity = 2.2 * power.current * (1 + surge);
  });
  return (
    <group>
      <mesh geometry={geo}>
        <meshPhysicalMaterial color={STEEL} roughness={0.42} metalness={0.05} clearcoat={0.7} clearcoatRoughness={0.3} sheen={0.6} sheenColor={LAMP} />
      </mesh>
      <group ref={bead}>
        <mesh>
          <sphereGeometry args={[0.08, 24, 24]} />
          <meshBasicMaterial color="#FFE3A6" toneMapped={false} />
        </mesh>
        <sprite scale={[1.3, 1.3, 1.3]}>
          <spriteMaterial map={glow} color={LAMP} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
        <pointLight ref={light} color={LAMP} intensity={2.2} distance={2.4} decay={2} />
      </group>
    </group>
  );
}

function Pole() {
  const clay = <meshPhysicalMaterial color="#2A3A4B" roughness={0.55} clearcoat={0.4} sheen={0.5} sheenColor={LAMP} />;
  return (
    <group position={[2.2, -0.35, 0]}>
      <mesh position={[0, -1.2, 0]}>
        <capsuleGeometry args={[0.13, 4.6, 8, 24]} />
        {clay}
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <capsuleGeometry args={[0.08, 1.9, 8, 16]} />
        {clay}
      </mesh>
      {[-0.85, 0, 0.85].map((x) => (
        <mesh key={x} position={[x === 0 ? 0 : x, 1.22, x === 0 ? 0.12 : 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.26, 20]} />
          <meshPhysicalMaterial color="#D9E4EE" roughness={0.1} transmission={0.6} thickness={0.4} clearcoat={1} />
        </mesh>
      ))}
    </group>
  );
}

function StormCell() {
  const puffs: Array<[number, number, number, number]> = [
    [0, 0, 0, 0.95],
    [0.95, -0.15, 0.2, 0.75],
    [-0.9, -0.2, 0.1, 0.7],
    [0.4, 0.45, -0.2, 0.7],
    [-0.35, 0.4, 0.1, 0.62],
    [1.65, -0.35, -0.1, 0.5],
    [-1.6, -0.4, -0.15, 0.48],
    [0.2, -0.45, 0.45, 0.62],
    [-0.6, -0.5, 0.4, 0.5],
    [1.2, 0.2, -0.4, 0.58],
    [-1.15, 0.1, -0.35, 0.55],
    [2.2, -0.5, 0.1, 0.36],
    [-2.15, -0.55, 0.05, 0.34],
  ];
  const inner = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (!inner.current) return;
    // A slow warm pulse inside the cloud, with a short brighter flicker every few seconds.
    const t = clock.elapsedTime;
    const flick = Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 7.3)) ** 6;
    inner.current.intensity = 3 + Math.sin(t * 0.7) * 1 + flick * 14;
  });
  return (
    <Float speed={0.8} rotationIntensity={0.15} floatIntensity={0.5}>
      <group position={[1.35, 1.95, -2.8]} scale={0.5}>
        <pointLight ref={inner} position={[0, -0.2, 0.9]} color="#FFC56B" distance={4} decay={2} />
        {puffs.map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[r, 40, 40]} />
            <meshStandardMaterial color="#1B2633" roughness={1} metalness={0} />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

/** Snowflake starting points, made once with a fixed seed so every visit (and every render) gets the same snowfall. */
const SNOW_POSITIONS = (() => {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  };
  const a = new Float32Array(SNOW_COUNT * 3);
  for (let i = 0; i < SNOW_COUNT; i++) {
    a[i * 3] = rand() * 12;
    a[i * 3 + 1] = rand() * 8;
    a[i * 3 + 2] = rand() * 5;
  }
  return a;
})();

function Snow() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => SNOW_POSITIONS.slice(), []);
  useFrame((_, dt) => {
    const pts = ref.current;
    if (!pts) return;
    const arr = pts.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < SNOW_COUNT; i++) {
      arr[i * 3 + 1] -= dt * (0.25 + (i % 7) * 0.04);
      arr[i * 3] += Math.sin((arr[i * 3 + 1] + i) * 0.8) * dt * 0.05;
      if (arr[i * 3 + 1] < -4) arr[i * 3 + 1] = 4;
    }
    pts.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#DCE6F0" size={0.035} sizeAttenuation transparent opacity={0.75} depthWrite={false} />
    </points>
  );
}

function Scene({ pointer }: { pointer: React.RefObject<Pointer> }) {
  const rig = useRef<THREE.Group>(null);
  const glow = useMemo(() => glowTexture(), []);
  const curves = useMemo(() => {
    const ends: Array<[number, number, number]> = [
      [-0.85, 0.95, 0],
      [0, 0.95, 0.12],
      [0.85, 0.95, 0],
    ];
    return ends.map(([dx, y, z], i) => catenary(new THREE.Vector3(-7.5, 1.4 + i * 0.12, z - 1.4 + i * 0.5), new THREE.Vector3(2.2 + dx, y + 0.03, z), 1.05 + i * 0.08));
  }, []);
  useFrame(({ clock }) => {
    const g = rig.current;
    if (!g) return;
    const p = pointer.current ?? { x: 0, y: 0 };
    const turn = sceneBus.turn;
    const sway = Math.sin(clock.elapsedTime * 0.6) * 0.04;
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, p.x * 0.28 - 0.18 - turn * 0.35, 0.05);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -p.y * 0.12 + Math.sin(turn * 1.4) * 0.1, 0.05);
    g.rotation.z = sway;
    g.position.y = THREE.MathUtils.lerp(g.position.y, -Math.sin(turn * 1.2) * 0.5, 0.06);
    g.position.x = THREE.MathUtils.lerp(g.position.x, -turn * 0.6, 0.06);
  });
  return (
    <>
      <ambientLight intensity={0.35} color="#9FB4C8" />
      <directionalLight position={[-3, 4, 5]} intensity={1.1} color="#CFE0F0" />
      {/* Warm rim light from behind: the "light left on" in the storm. */}
      <pointLight position={[1.5, 0.6, -3]} intensity={30} color={LAMP} distance={12} />
      <pointLight position={[4, -2, 2]} intensity={2.5} color="#FFBC7A" distance={10} />
      <group ref={rig}>
        <Pole />
        {curves.map((c, i) => (
          <Cable key={i} index={i} curve={c} speed={0.09 + i * 0.025} offset={i * 0.33} glow={glow} />
        ))}
        <StormCell />
      </group>
      <Snow />
    </>
  );
}

export default function PowerLine3D({ onReady }: { onReady?: () => void }) {
  const layer = useRef<HTMLDivElement>(null);
  const pointer = useRef<Pointer>({ x: 0, y: 0 });
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
    };
    const onScroll = () => {
      // The pinned "How it works" sits inside GSAP's pin-spacer; measure that so the pinned stretch counts.
      const pinned = document.querySelector<HTMLElement>(".how.is-pinned");
      const box = pinned ? (pinned.parentElement?.classList.contains("pin-spacer") ? pinned.parentElement : pinned) : null;
      const next = sceneForScroll(window.scrollY, window.innerHeight, box ? box.getBoundingClientRect() : null);
      Object.assign(sceneBus, next);
      if (layer.current) layer.current.style.opacity = next.opacity.toFixed(3);
      setVisible(next.opacity > 0.02);
    };
    onScroll();
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className={ready ? "hero-gl is-ready" : "hero-gl"}>
      <div ref={layer} className="hero-gl-layer">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0.4, 0.1, 7.2], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        onCreated={() => {
          setReady(true);
          onReady?.();
        }}
      >
        <Scene pointer={pointer} />
      </Canvas>
      </div>
    </div>
  );
}
