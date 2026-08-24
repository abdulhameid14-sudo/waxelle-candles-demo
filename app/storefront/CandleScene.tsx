"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { colors, sans } from "./theme";

type Scent = {
  name: string;
  label: string;
  swatch: string;
  wax: number;
  glow: number;
};

const SCENTS: Scent[] = [
  { name: "Peach Blossom & Amber", label: "Peach Signature Jar", swatch: "#eda183", wax: 0xef9f7f, glow: 0xff9a55 },
  { name: "Lavender Dream", label: "Lavender Lotion Candle", swatch: "#b9a4cd", wax: 0xb7a2cc, glow: 0xffab6a },
  { name: "Amber, Oud & Night Bloom", label: "Milky Way Jar", swatch: "#5a5c92", wax: 0x5b5d93, glow: 0xffb070 },
  { name: "Coconut Milk & Vanilla", label: "Coconut Shell Candle", swatch: "#f0e3cd", wax: 0xf1e4ce, glow: 0xffbe7d },
];

/** Radial-gradient sprite/shadow textures, generated once per module load. */
function radialTexture(stops: [number, string][], size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size / 2 - 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function labelTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fbf6ec";
  ctx.fillRect(0, 0, 512, 320);
  ctx.fillStyle = "#a8813c";
  ctx.font = 'italic 74px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = "center";
  ctx.fillText("Waxelle", 256, 168);
  ctx.fillStyle = "#9c8256";
  ctx.font = "20px Jost, sans-serif";
  ctx.fillText("B Y   M A H Y", 256, 212);
  ctx.strokeStyle = "rgba(168,129,60,.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, 460, 268);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const FLAME_VERTEX = `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 p = position;
    float k = smoothstep(0.0, 1.0, uv.y);
    p.x += sin(uTime * 2.6 + p.y * 3.0) * 0.03 * k;
    p.z += cos(uTime * 2.1 + p.y * 2.4) * 0.025 * k;
    p.xz *= 1.0 + sin(uTime * 6.0) * 0.025;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FLAME_FRAGMENT = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpen;
  void main() {
    float v = clamp(vUv.y, 0.0, 1.0);
    float halfw = 0.44 * pow(max(sin(3.14159 * pow(v, 0.58)), 0.0), 0.85);
    halfw = max(halfw, 0.0008);
    float d = abs(vUv.x - 0.5) / halfw;
    float body = smoothstep(1.0, 0.62, d);
    vec3 col = mix(vec3(1.0, 0.36, 0.04), vec3(1.0, 0.62, 0.14), smoothstep(0.05, 0.40, v));
    col = mix(col, vec3(1.0, 0.86, 0.48), smoothstep(0.40, 0.92, v));
    float core = body * smoothstep(0.85, 0.15, d) * smoothstep(0.02, 0.28, v) * smoothstep(0.95, 0.55, v);
    col = mix(col, vec3(1.0, 0.80, 0.38), core * 0.8);
    float a = body * 0.95 * smoothstep(0.0, 0.10, v) * uOpen;
    a *= 0.94 + sin(uTime * 9.0) * 0.06;
    gl_FragColor = vec4(col, a);
  }
`;

export function CandleScene() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const applyScentRef = useRef<(index: number) => void>(() => {});
  const [active, setActive] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Respect the OS-level preference rather than rendering the scene
      // and just skipping the animation loop — this candle's whole point
      // is a flickering flame and drifting particles, so "reduced motion"
      // here means no 3D scene at all, same graceful degradation as the
      // no-WebGL case below (gradient background stays, scent swatches
      // still render from the JSX below this effect).
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      // No WebGL available (old browser, disabled GPU, etc.) — leave the
      // gradient background and skip the 3D scene entirely.
      return;
    }

    const width = () => host.clientWidth || 600;
    const height = () => host.clientHeight || 700;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width(), height());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    host.appendChild(renderer.domElement);
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, width() / height(), 0.1, 100);
    camera.position.set(0, 1.4, 9.4);
    camera.lookAt(0, 0.15, 0);

    const jar = new THREE.Group();
    scene.add(jar);

    // Glass vessel.
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 1,
      thickness: 0.35,
      roughness: 0.06,
      ior: 1.5,
      metalness: 0,
      transparent: true,
      side: THREE.DoubleSide,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.2,
    });
    jar.add(new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.0, 2.25, 96, 1, true), glassMat));
    const glassBase = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.98, 0.14, 96), glassMat);
    glassBase.position.y = -1.06;
    jar.add(glassBase);
    const glassLip = new THREE.Mesh(new THREE.TorusGeometry(1.055, 0.035, 20, 96), glassMat);
    glassLip.rotation.x = Math.PI / 2;
    glassLip.position.y = 1.12;
    jar.add(glassLip);

    // Wax fill + melt pool.
    const waxMat = new THREE.MeshPhysicalMaterial({
      color: SCENTS[0].wax,
      roughness: 0.62,
      sheen: 0.6,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0xffe9cf),
      clearcoat: 0.18,
      clearcoatRoughness: 0.7,
      emissive: new THREE.Color(SCENTS[0].wax),
      emissiveIntensity: 0.06,
    });
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.955, 1.62, 96), waxMat);
    wax.position.y = -0.26;
    jar.add(wax);

    const poolMat = new THREE.MeshStandardMaterial({
      color: SCENTS[0].wax,
      roughness: 0.22,
      metalness: 0.02,
      emissive: new THREE.Color(0xffa445),
      emissiveIntensity: 0.28,
    });
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.995, 96), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.549;
    jar.add(pool);

    // Curved label band.
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(1.008, 0.982, 0.86, 64, 1, true, -0.62, 1.24),
      new THREE.MeshStandardMaterial({ map: labelTexture(), roughness: 0.85, side: THREE.DoubleSide }),
    );
    label.position.y = -0.28;
    jar.add(label);

    // Wick.
    const wick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.032, 0.66, 12),
      new THREE.MeshStandardMaterial({ color: 0x2b2219, roughness: 1 }),
    );
    wick.position.y = 0.87;
    jar.add(wick);

    // Flame — normal-blended teardrop, billboarded toward the camera.
    const flameMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: { uTime: { value: 0 }, uOpen: { value: 0 } },
      vertexShader: FLAME_VERTEX,
      fragmentShader: FLAME_FRAGMENT,
    });
    const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.05, 20, 28), flameMat);
    flame.position.y = 1.22;
    jar.add(flame);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: radialTexture([
          [0, "rgba(255,171,86,.55)"],
          [0.4, "rgba(250,146,52,.30)"],
          [1, "rgba(240,140,45,0)"],
        ]),
        transparent: true,
        blending: THREE.NormalBlending,
        depthWrite: false,
        opacity: 0,
      }),
    );
    glow.scale.set(3.4, 3.4, 1);
    glow.position.y = 1.5;
    jar.add(glow);

    // Wooden lid — lifts off, hovers, and spins as it opens.
    const lid = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xc79a63, roughness: 0.75, metalness: 0.02 });
    lid.add(new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.17, 96), woodMat));
    const lidPlug = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.99, 0.16, 96), woodMat);
    lidPlug.position.y = -0.16;
    lid.add(lidPlug);
    lid.position.y = 1.28;
    jar.add(lid);

    // Drifting scent motes.
    const MOTE_COUNT = 110;
    const motePositions = new Float32Array(MOTE_COUNT * 3);
    const moteSeeds: { angle: number; radius: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < MOTE_COUNT; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.3 + Math.random() * 2.0;
      motePositions[i * 3] = Math.cos(angle) * radius;
      motePositions[i * 3 + 1] = 0.6 + Math.random() * 3.4;
      motePositions[i * 3 + 2] = Math.sin(angle) * radius;
      moteSeeds.push({ angle, radius, speed: 0.2 + Math.random() * 0.5, phase: Math.random() * 10 });
    }
    const moteGeometry = new THREE.BufferGeometry();
    moteGeometry.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    const motes = new THREE.Points(
      moteGeometry,
      new THREE.PointsMaterial({
        color: 0xffcf95,
        size: 0.04,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    scene.add(motes);

    // Contact shadow.
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({
        map: radialTexture([
          [0, "rgba(112,88,52,.42)"],
          [0.55, "rgba(120,96,58,.16)"],
          [1, "rgba(120,96,58,0)"],
        ]),
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.14;
    scene.add(shadow);

    // Lighting.
    scene.add(new THREE.HemisphereLight(0xfff3dd, 0xd6bd94, 1.25));
    const key = new THREE.DirectionalLight(0xfff1da, 1.6);
    key.position.set(3.5, 5, 4.5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffd9ab, 0.7);
    fill.position.set(-4, 2.5, 2);
    scene.add(fill);
    const rimLight = new THREE.DirectionalLight(0xffe6c4, 0.9);
    rimLight.position.set(-2, 3, -5);
    scene.add(rimLight);
    const fire = new THREE.PointLight(SCENTS[0].glow, 0, 9, 2);
    fire.position.set(0, 1.45, 0.15);
    scene.add(fire);

    applyScentRef.current = (index: number) => {
      const s = SCENTS[index];
      waxMat.color.set(s.wax);
      waxMat.emissive.set(s.wax);
      poolMat.color.set(s.wax);
      fire.color.set(s.glow);
    };

    // Pointer-driven parallax rotation.
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove);

    const resizeObserver = new ResizeObserver(() => {
      camera.aspect = width() / height();
      camera.updateProjectionMatrix();
      renderer.setSize(width(), height());
    });
    resizeObserver.observe(host);

    const _worldQuat = new THREE.Quaternion();
    const clock = new THREE.Clock();
    let raf = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();

      // Opening sequence: lid rises + tilts away, then the wick catches.
      const open = Math.min(1, Math.max(0, (t - 0.6) / 1.8));
      const ease = 1 - Math.pow(1 - open, 3);
      lid.position.y = 1.28 + ease * 1.15 + Math.sin(t * 1.1) * 0.05 * ease;
      lid.position.x = ease;
      lid.rotation.z = ease * 0.26;
      lid.rotation.y = t * 0.5;
      const lit = Math.min(1, Math.max(0, (t - 2.1) / 1.0));

      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;
      jar.rotation.y = t * 0.16 + currentX * 0.5;
      jar.rotation.x = -currentY * 0.1;
      jar.position.y = Math.sin(t * 0.9) * 0.035;

      const flick = 0.85 + Math.sin(t * 11.3) * 0.09 + Math.sin(t * 4.1) * 0.06;
      flameMat.uniforms.uTime.value = t;
      flameMat.uniforms.uOpen.value = lit;
      jar.updateMatrixWorld();
      jar.getWorldQuaternion(_worldQuat);
      flame.quaternion.copy(camera.quaternion).premultiply(_worldQuat.clone().invert());
      flame.position.y = 1.2 + 0.42 * lit;
      (glow.material as THREE.SpriteMaterial).opacity = lit * 0.9;
      glow.scale.setScalar(3.2 * flick * (0.6 + 0.4 * lit));
      fire.intensity = 3 * flick * lit;
      poolMat.emissiveIntensity = 0.12 + 0.3 * flick * lit;

      const positions = moteGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < MOTE_COUNT; i++) {
        const seed = moteSeeds[i];
        let y = positions.getY(i) + seed.speed * 0.01;
        if (y > 4.4) y = 0.7;
        positions.setY(i, y);
        positions.setX(i, Math.cos(seed.angle + t * 0.14 + seed.phase) * seed.radius);
        positions.setZ(i, Math.sin(seed.angle + t * 0.14 + seed.phase) * seed.radius);
      }
      positions.needsUpdate = true;
      motes.material.opacity = 0.25 + 0.45 * lit;

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      host.removeChild(renderer.domElement);
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m.dispose();
        }
      });
    };
  }, []);

  return (
    <div style={{ position: "relative", width: "100%", height: "min(78vh, 780px)" }}>
      <div ref={hostRef} style={{ position: "absolute", inset: 0 }} />

      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: "4%",
          transform: "translateX(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
        }}
      >
        <div style={{ display: "flex", gap: 14 }}>
          {SCENTS.map((s, i) => (
            <button
              key={s.name}
              type="button"
              onClick={() => {
                setActive(i);
                applyScentRef.current(i);
              }}
              title={s.name}
              aria-label={`Preview ${s.name}`}
              aria-pressed={active === i}
              style={{
                width: 26,
                height: 26,
                borderRadius: "50%",
                border: `1px solid ${active === i ? colors.gold : colors.border}`,
                outline: active === i ? `1px solid ${colors.gold}` : "none",
                outlineOffset: 4,
                background: s.swatch,
                padding: 0,
                cursor: "pointer",
              }}
            />
          ))}
        </div>
        <div style={{ fontFamily: sans, fontSize: 11, letterSpacing: ".3em", color: colors.goldMuted, textAlign: "center" }}>
          {SCENTS[active].name.toUpperCase()} &middot; {SCENTS[active].label}
        </div>
      </div>
    </div>
  );
}
