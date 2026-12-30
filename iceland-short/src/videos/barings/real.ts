// "Clean realistic" kit for the Barings short: physically based (Standard) materials with painted colour + bump
// (normal) maps, rounded-edge boxes that catch the light, soft light shafts, and a small set of canvas textures.
// The look target: bright, tidy, believable sets (true proportions, soft daylight / office light, ambient occlusion
// in the corners) with no outlines on the world, so the flat 2D cast pops on top.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// ---------------- seeded random ----------------
export const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// ---------------- textures ----------------
type Paint = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;
const TX = new Map<string, { map: THREE.Texture; normal?: THREE.Texture; rough?: THREE.Texture }>();
/** height canvas -> tangent-space normal map (Sobel) */
function heightToNormal(src: HTMLCanvasElement, strength: number) {
  const w = src.width, h = src.height, sd = src.getContext("2d")!.getImageData(0, 0, w, h).data;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d")!, out = g.createImageData(w, h), od = out.data;
  const H = (x: number, y: number) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    od[i] = (-dx / l * 0.5 + 0.5) * 255; od[i + 1] = (dy / l * 0.5 + 0.5) * 255; od[i + 2] = (1 / l * 0.5 + 0.5) * 255; od[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** colour (+ optional height -> normal) texture pair, cached by key */
export function tex(key: string, w: number, h: number, color: Paint, height?: Paint, bump = 2.0, seed = 7) {
  let e = TX.get(key);
  if (!e) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; color(cv.getContext("2d")!, w, h, rng(seed));
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
    e = { map };
    if (height) { const hc = document.createElement("canvas"); hc.width = w; hc.height = h; const hg = hc.getContext("2d")!; hg.fillStyle = "#808080"; hg.fillRect(0, 0, w, h); height(hg, w, h, rng(seed)); e.normal = heightToNormal(hc, bump); }
    TX.set(key, e);
  }
  return e;
}
export const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };

// ---------------- materials ----------------
const MATS = new Map<string, THREE.MeshStandardMaterial>();
export type MatOpt = { rough?: number; metal?: number; emissive?: string; ei?: number; side?: THREE.Side; env?: number };
/** plain PBR colour material (cached) */
export const pbr = (col: string, o: MatOpt = {}) => {
  const k = `${col}|${o.rough ?? 0.7}|${o.metal ?? 0}|${o.emissive ?? ""}|${o.ei ?? 0}|${o.side ?? 0}|${o.env ?? 1}`;
  let m = MATS.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 0, side: o.side ?? THREE.FrontSide, envMapIntensity: o.env ?? 1 }); MATS.set(k, m); }
  return m;
};
/** textured PBR material, repeat in metres (tile = metres per texture repeat) */
export const pbrTex = (t: { map: THREE.Texture; normal?: THREE.Texture }, sx: number, sy: number, o: MatOpt & { tint?: string; nScale?: number } = {}) =>
  new THREE.MeshStandardMaterial({ color: o.tint ?? "#ffffff", map: rep(t.map, sx, sy), normalMap: t.normal ? rep(t.normal, sx, sy) : null, normalScale: new THREE.Vector2(o.nScale ?? 1, o.nScale ?? 1),
    roughness: o.rough ?? 0.75, metalness: o.metal ?? 0, emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 0, side: o.side ?? THREE.FrontSide, envMapIntensity: o.env ?? 1 });

// ---------------- geometry helpers ----------------
const asM = (m: string | THREE.Material) => (typeof m === "string" ? pbr(m) : m);
export const mesh = (g: THREE.BufferGeometry, m: string | THREE.Material | THREE.Material[], cast = true, recv = true) => {
  const o = new THREE.Mesh(g, Array.isArray(m) ? m : asM(m)); o.castShadow = cast; o.receiveShadow = recv; return o;
};
/** box with its BOTTOM at y; r > 0 rounds the edges (catches a highlight on every edge, like real furniture) */
export const box = (p: THREE.Object3D, w: number, h: number, d: number, m: string | THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, r = 0, cast = true) => {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const o = mesh(g, m, cast); o.position.set(x, y + h / 2, z); p.add(o); return o;
};
export const cyl = (p: THREE.Object3D, r0: number, r1: number, h: number, m: string | THREE.Material, x = 0, y = 0, z = 0, seg = 24, cast = true) => {
  const o = mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, cast); o.position.set(x, y + h / 2, z); p.add(o); return o;
};
export const plane = (p: THREE.Object3D, w: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, ry = 0, rx = 0) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, "YXZ"); o.receiveShadow = true; p.add(o); return o;
};
export const put = <T extends THREE.Object3D>(p: THREE.Object3D, o: T, x: number, y: number, z: number, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };

/** a canvas texture (signs, screens, boards) */
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** a self-lit panel (screens, signs, light boxes); glow = emissive strength */
export const glowPanel = (p: THREE.Object3D, w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, glow = 1, ry = 0) => {
  const m = new THREE.MeshStandardMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: glow, roughness: 0.4 });
  return plane(p, w, h, m, x, y, z, ry);
};

// ---------------- light shafts ----------------
const BEAM_T = (() => { let t: THREE.Texture | null = null; return () => t ?? (t = canvasTex(64, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, "rgba(0,0,0,1)"); gx.addColorStop(0.2, "rgba(0,0,0,0)"); gx.addColorStop(0.8, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, 64, 256); })); })();
/** a soft sunbeam: a crossed pair of additive gradient planes from `from` along `dir` */
export function beam(p: THREE.Object3D, from: THREE.Vector3, dir: THREE.Vector3, w: number, len: number, col = "#fff3d6", opacity = 0.22) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: BEAM_T(), color: col, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const a of [0, Math.PI / 2]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, len), m); pl.position.y = -len / 2; pl.rotation.y = a; pl.renderOrder = 5; g.add(pl); }
  g.position.copy(from); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize()); p.add(g); return g;
}

// ---------------- texture library ----------------
const noise = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, a: number, s = 2) => {
  for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${a * r()})`; g.fillRect(r() * w, r() * h, s, s); }
};
export const T = {
  /** low-pile office / trading-floor carpet (blue-grey), subtle loop texture */
  carpet: (base = "#4a5a78") => tex(`carpet|${base}`, 512, 512, (g, w, h, r) => { g.fillStyle = base; g.fillRect(0, 0, w, h); noise(g, w, h, r, 26000, 0.08, 2); },
    (g, w, h, r) => noise(g, w, h, r, 30000, 0.5, 2), 1.2),
  /** polished stone floor tiles (terrazzo-ish) */
  terrazzo: (base = "#d9d4cb") => tex(`terrazzo|${base}`, 1024, 1024, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const c = ["#bdb6aa", "#e8e3da", "#a89f92", "#f2efe9", "#8f8a82"][Math.floor(r() * 5)]; g.fillStyle = c; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3.5, 0, 7); g.fill(); }
    g.fillStyle = "rgba(90,84,76,0.55)"; for (let k = 0; k <= 2; k++) { g.fillRect(k * 512 - 1, 0, 3, h); g.fillRect(0, k * 512 - 1, w, 3); }
  }, (g, w, h) => { g.fillStyle = "#404040"; for (let k = 0; k <= 2; k++) { g.fillRect(k * 512 - 2, 0, 4, h); g.fillRect(0, k * 512 - 2, w, 4); } }, 3),
  /** white suspended ceiling tiles with fissures */
  ceiling: () => tex("ceiling", 512, 512, (g, w, h, r) => { g.fillStyle = "#eceae4"; g.fillRect(0, 0, w, h); noise(g, w, h, r, 9000, 0.06, 2); g.fillStyle = "#c9c6bf"; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); },
    (g, w, h, r) => { g.fillStyle = "#303030"; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); noise(g, w, h, r, 6000, 0.6, 2); }, 2),
  /** light wood veneer */
  wood: (base = "#a8774a") => tex(`wood|${base}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(60,30,10,${0.05 + r() * 0.09})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4); g.stroke(); }
  }, (g, w, h, r) => { for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(0,0,0,${0.2 * r()})`; g.lineWidth = 2; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.lineTo(w, y + 6); g.stroke(); } }, 1.5),
  /** pale Portland stone blocks for the bank front */
  stone: () => tex("stone", 1024, 1024, (g, w, h, r) => {
    g.fillStyle = "#e4ddcf"; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const x = i * 300 + (j % 2) * 150, y = j * 128; g.fillStyle = `rgba(${200 + r() * 30},${192 + r() * 28},${176 + r() * 26},0.55)`; g.fillRect(x + 3, y + 3, 294, 122); }
    noise(g, w, h, r, 30000, 0.07, 2); g.fillStyle = "rgba(120,110,95,0.6)";
    for (let j = 0; j <= 8; j++) g.fillRect(0, j * 128 - 2, w, 4); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) g.fillRect(i * 300 + (j % 2) * 150 - 2, j * 128, 4, 128);
  }, (g, w, h, r) => { g.fillStyle = "#202020"; for (let j = 0; j <= 8; j++) g.fillRect(0, j * 128 - 3, w, 6); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) g.fillRect(i * 300 + (j % 2) * 150 - 3, j * 128, 6, 128); noise(g, w, h, r, 20000, 0.4, 3); }, 2.5),
  /** London stock brick */
  brick: (base = "#a8674a") => tex(`brick|${base}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = "#cfc6b8"; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const k = 0.85 + r() * 0.3, c = new THREE.Color(base).multiplyScalar(k); g.fillStyle = `#${c.getHexString()}`; g.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); }
    noise(g, w, h, r, 12000, 0.08, 2);
  }, (g, w, h) => { g.fillStyle = "#c0c0c0"; for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) g.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26); }, 3),
  /** asphalt */
  asphalt: () => tex("asphalt", 512, 512, (g, w, h, r) => { g.fillStyle = "#56585c"; g.fillRect(0, 0, w, h); noise(g, w, h, r, 40000, 0.14, 2); },
    (g, w, h, r) => noise(g, w, h, r, 40000, 0.7, 2), 1.5),
  /** square paving slabs */
  slabs: () => tex("slabs", 512, 512, (g, w, h, r) => {
    g.fillStyle = "#b9b6b0"; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 196 + r() * 18; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
    noise(g, w, h, r, 16000, 0.08, 2);
  }, (g, w, h, r) => { g.fillStyle = "#b8b8b8"; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); noise(g, w, h, r, 9000, 0.3, 2); }, 3),
  /** marble (banking hall) */
  marble: (base = "#ece8e1", vein = "#9a9286") => tex(`marble|${base}|${vein}`, 1024, 1024, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.strokeStyle = vein; g.globalAlpha = 0.1 + r() * 0.25; g.lineWidth = 0.6 + r() * 2.2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 30; k++) { x += (r() - 0.3) * 50; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = "rgba(120,110,100,0.35)"; for (let k = 0; k <= 2; k++) { g.fillRect(k * 512 - 1, 0, 2, h); g.fillRect(0, k * 512 - 1, w, 2); }
  }, (g, w, h) => { g.fillStyle = "#505050"; for (let k = 0; k <= 2; k++) { g.fillRect(k * 512 - 2, 0, 4, h); g.fillRect(0, k * 512 - 2, w, 4); } }, 2),
  /** painted plaster wall */
  plaster: (base = "#efece6") => tex(`plaster|${base}`, 512, 512, (g, w, h, r) => { g.fillStyle = base; g.fillRect(0, 0, w, h); noise(g, w, h, r, 14000, 0.035, 3); },
    (g, w, h, r) => noise(g, w, h, r, 14000, 0.25, 3), 0.8),
};

/** map a textured material's UVs from WORLD position (picked per face by its world normal: x/y on front faces, z/y on
 *  side faces, x/z on top faces) so boxes that move or grow keep their pattern fixed in space */
export function worldUV<M extends THREE.MeshStandardMaterial>(m: M, scale: number) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      vec3 wpUV = (modelMatrix * vec4(position, 1.0)).xyz;
      vec3 wnUV = abs(normalize(mat3(modelMatrix) * normal));
      vec2 wuv = (wnUV.x > 0.5 ? wpUV.zy : (wnUV.y > 0.5 ? wpUV.xz : wpUV.xy)) * ${scale.toFixed(5)};
      #ifdef USE_MAP
        vMapUv = wuv;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = wuv;
      #endif`);
  };
  m.customProgramCacheKey = () => `wuv${scale}`;
  return m;
}
/** a canvas texture redrawn only when its key changes (screens, boards, counters) */
export class Live {
  cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; private key = "";
  constructor(w: number, h: number) { this.cv = document.createElement("canvas"); this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext("2d")!; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; }
  set(key: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) { if (key === this.key) return; this.key = key; this.g.save(); draw(this.g, this.cv.width, this.cv.height); this.g.restore(); this.tex.needsUpdate = true; }
}
/** sash / casement window: stone or painted frame, glazing bars, reflective glass, dark interior behind */
export function windowUnit(p: THREE.Object3D, w: number, h: number, x: number, y: number, z: number, o: { frame?: string; bars?: [number, number]; sill?: string; depth?: number; glass?: THREE.Material; ry?: number } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.ry ?? 0; p.add(g);
  const fr = pbr(o.frame ?? "#f2efe8", { rough: 0.5 }), d = o.depth ?? 0.18, t = 0.08;
  plane(g, w, h, o.glass ?? GLASS(), 0, h / 2, -d + 0.01);
  box(g, w + 0.1, t, d + 0.04, fr, 0, 0, -d / 2, 0.01); box(g, w + 0.1, t, d + 0.04, fr, 0, h - t, -d / 2, 0.01);
  box(g, t, h, d + 0.04, fr, -w / 2, 0, -d / 2, 0.01); box(g, t, h, d + 0.04, fr, w / 2, 0, -d / 2, 0.01);
  const [bx, by] = o.bars ?? [1, 2];
  for (let i = 1; i < bx + 1; i++) if (bx > 0) box(g, 0.035, h, 0.04, fr, -w / 2 + (w * i) / (bx + 1), 0, -d + 0.04, 0, false);
  for (let j = 1; j < by + 1; j++) box(g, w, 0.035, 0.04, fr, 0, (h * j) / (by + 1), -d + 0.04, 0, false);
  if (o.sill !== "") box(g, w + 0.3, 0.09, 0.22, pbr(o.sill ?? "#e8e2d6", { rough: 0.8 }), 0, -0.09, 0.02, 0.02);
  return g;
}
let GL: THREE.MeshStandardMaterial | null = null;
/** window glass: dark, smooth, reflects the environment */
export const GLASS = () => GL ?? (GL = new THREE.MeshStandardMaterial({ color: "#3d4a5c", roughness: 0.06, metalness: 0.6, envMapIntensity: 1.6 }));
