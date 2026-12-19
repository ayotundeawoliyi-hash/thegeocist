// The steamboat's paint, in the cartoon-shorts kit's look (kit/painted_wood.ts, kit/light.ts): every wood is painted
// planking with seams, a lighter top edge, a few soft grain strokes and nails; iron is a plain blue-grey with a soft
// sheen; colours are clean and flat. Brick and grass are drawn here in the same manner (clean base, simple pattern,
// no dirt or fine noise), since the kit has no brick or grass of its own. Box projection: `metres` = one repeat.
import * as THREE from "three";
import { paintedWood, paintedMetal, flatPaint, paintedStone, type WoodOpts } from "./kit/painted_wood";
import { worldMat } from "./kit/light";

const memo = new Map<string, THREE.Material>();
const once = <M extends THREE.Material>(key: string, f: () => M) => { let m = memo.get(key); if (!m) { m = f(); memo.set(key, m); } return m as M; };
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

/** painted wood, cached by its options */
export const wood = (o: WoodOpts) => once("w" + JSON.stringify(o), () => paintedWood(o));

/** box-projected canvas material (the same trick as paintedWood: uv from the object-space position) */
const boxMat = (c: HTMLCanvasElement, metres: number, o: { rough?: number; bump?: HTMLCanvasElement; relief?: number } = {}) => {
  const mk = (cv: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const m = new THREE.MeshStandardMaterial({ map: mk(c, true), bumpMap: o.bump ? mk(o.bump, false) : null, bumpScale: o.relief ?? 1, roughness: o.rough ?? 0.85 });
  const U = { uScale: { value: 1 / metres } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = "uniform float uScale;\n" + sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      { vec3 an = abs(normal); vec2 q = an.x > an.y && an.x > an.z ? position.zy : (an.y > an.z ? position.xz : position.xy); q *= uScale;
        vMapUv = q; ${o.bump ? "vBumpMapUv = q;" : ""} }`); };
  m.customProgramCacheKey = () => "boxp" + (o.bump ? "b" : "");
  return m;
};

/** painted brick: rows of clean red-brown bricks with a ±5 % tone change, cream mortar joints (with relief), a light top edge */
export const paintedBrick = (base = "#b4553c", mortar = "#e2d3b8", seed = 4) => once(`brick${base}${seed}`, () => {
  const W = 512, rows = 8, cols = 4, bh = W / rows, bw = W / cols, j = 7, R = rnd(seed * 7919);
  const c = document.createElement("canvas"); c.width = c.height = W; const g = c.getContext("2d")!;
  const b = document.createElement("canvas"); b.width = b.height = W; const gb = b.getContext("2d")!;
  g.fillStyle = mortar; g.fillRect(0, 0, W, W); gb.fillStyle = "#000"; gb.fillRect(0, 0, W, W);
  const B = new THREE.Color(base);
  for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
    const x = k * bw + (r % 2 ? bw / 2 : 0), y = r * bh, cl = B.clone().multiplyScalar(0.95 + R() * 0.1);
    g.fillStyle = `#${cl.getHexString()}`; g.fillRect(x + j / 2, y + j / 2, bw - j, bh - j);
    g.fillStyle = "rgba(255,236,210,0.22)"; g.fillRect(x + j / 2, y + j / 2, bw - j, 5);
    g.fillStyle = "rgba(60,20,10,0.16)"; g.fillRect(x + j / 2, y + bh - j / 2 - 5, bw - j, 5);
    gb.fillStyle = "#fff"; gb.fillRect(x + j / 2, y + j / 2, bw - j, bh - j);
  }
  const bb = document.createElement("canvas"); bb.width = bb.height = W; const q = bb.getContext("2d")!; q.filter = "blur(2px)"; q.drawImage(b, 0, 0);
  return boxMat(c, 0.9, { bump: bb, relief: 1.5, rough: 0.9 });
});

/** painted grass: a clean green with big soft lighter and darker patches and short darker blade strokes in tufts */
export const paintedGrass = (base = "#6cb24a", metres = 6, seed = 2) => once(`grass${base}${metres}${seed}`, () => {
  const W = 1024, R = rnd(seed * 7919), B = new THREE.Color(base);
  const c = document.createElement("canvas"); c.width = c.height = W; const g = c.getContext("2d")!;
  g.fillStyle = base; g.fillRect(0, 0, W, W);
  const tone = (k: number, a: number) => { const q = B.clone().multiplyScalar(k); return `rgba(${Math.round(q.r * 255)},${Math.round(q.g * 255)},${Math.round(q.b * 255)},${a})`; };
  for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * W, rx = 60 + R() * 140, ry = 40 + R() * 90, k = R() < 0.5 ? 0.86 : 1.1;
    for (const dx of [0, -W, W]) for (const dy of [0, -W, W]) { g.fillStyle = tone(k, 0.35); g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, R() * 3, 0, 7); g.fill(); } }
  g.lineCap = "round";
  for (let t = 0; t < 420; t++) { const x = R() * W, y = R() * W, n = 3 + Math.floor(R() * 4), k = R() < 0.7 ? 0.72 : 1.18;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.32 + (R() - 0.5) * 0.2, L = 10 + R() * 10;
      for (const dx of [0, -W, W]) for (const dy of [0, -W, W]) { g.strokeStyle = tone(k, 0.55); g.lineWidth = 3; g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * L, y + dy + Math.sin(a) * L); g.stroke(); } } }
  return boxMat(c, metres, { rough: 0.95 });
});

/** the paint box: one call per material, cached */
export const K = {
  white: () => once("white", () => flatPaint("#f4efe4", 0.62)),
  red: () => once("red", () => flatPaint("#c8402e", 0.55)),
  green: () => once("green", () => flatPaint("#2f7a4f", 0.6)),
  navy: () => once("navy", () => flatPaint("#24365e", 0.55)),
  iron: () => once("iron", () => paintedMetal("#5a6676", { rough: 0.45, metal: 0.15 })),
  ironDk: () => once("ironDk", () => paintedMetal("#363d49", { rough: 0.5, metal: 0.12 })),
  stack: () => once("stack", () => paintedMetal("#2a2f38", { rough: 0.55, metal: 0.08 })),
  brass: () => once("brass", () => new THREE.MeshStandardMaterial({ color: "#e0aa3e", roughness: 0.36, metalness: 0.45 })),
  brassDk: () => once("brassDk", () => new THREE.MeshStandardMaterial({ color: "#b07e2c", roughness: 0.42, metalness: 0.4 })),
  lead: () => once("lead", () => paintedMetal("#80848e", { rough: 0.6, metal: 0.1 })),
  gold: () => once("gold", () => new THREE.MeshStandardMaterial({ color: "#f6c23c", roughness: 0.3, metalness: 0.4, emissive: new THREE.Color("#6a3c00"), emissiveIntensity: 0.3 })),
  coal: () => once("coal", () => flatPaint("#2e2e36", 0.5)),
  glass: () => once("glass", () => new THREE.MeshStandardMaterial({ color: "#3e6f9c", roughness: 0.12, metalness: 0.2 })),
  canvas: () => once("canvas", () => worldMat("#d9b98a")),
  rope: () => once("rope", () => worldMat("#7a5430")),
  fire: () => once("fire", () => new THREE.MeshStandardMaterial({ color: "#ffa040", emissive: new THREE.Color("#ff7a1a"), emissiveIntensity: 3.2, roughness: 0.6 })),
  brick: () => paintedBrick(),
  /** planking: honey deck, oak furniture, crate pine, barrel staves */
  deck: () => wood({ base: "#dcb27a", metres: 1.8, width: 0.2, len: 2.6, grain: 1, variation: 0.08, edge: 0.18, knots: 3, vertical: true }),
  hullWhite: () => wood({ base: "#f2ede2", metres: 2, width: 0.24, len: 3.2, grain: 0.25, edge: 0.14, seamWidth: 0.012, relief: 1.6, seed: 5 }),
  siding: () => wood({ base: "#f5f1e8", metres: 1.5, width: 0.16, len: 0, nails: false, grain: 0.15, edge: 0.12, seed: 9 }),
  oak: (base = "#8a5530") => wood({ base, metres: 1, width: 0.12, len: 0.9, grain: 1, edge: 0.16, seamWidth: 0.008, nails: false, seed: 11 }),
  pine: (base = "#d2a466") => wood({ base, metres: 0.8, width: 0.16, len: 0, grain: 1.2, edge: 0.18, seamWidth: 0.008, nails: true, seed: 13 }),
  board: (base = "#a8703c") => wood({ base, metres: 1.4, vertical: true, width: 0.35, len: 0, nails: false, grain: 0.7 }),
  bank: () => once("bank", () => paintedStone({ base: "#b59466", metres: 6, cracks: 6, seed: 8 })),
};
