// station part: life. The streets and traffic around the viaduct, at real Tokyo scale (see stn/common.ts):
//  - a two-lane street along each outer face of the viaduct (asphalt with worn wheel tracks, white lane / edge lines,
//    zebra crossings, stop lines, kerbs, paver sidewalks with the yellow tactile line, white guard pipes), junctions
//    where the city's cross streets pass under (signal poles with Japanese horizontal signals, pedestrian signals, blue
//    crossing signs, overhead guide signs), concrete utility poles with crossarms, transformers, cable coils and the
//    tangle of sagging wires, street lights, vending machine groups, parked bicycles, potted plants;
//  - a Shuto-style elevated expressway at x = -55 (deck y +4.2): concrete T-piers, pale green steel girders, parapets
//    with sound walls, median barrier, lamp posts, green direction signs on gantries; a street under it;
//  - a second (narrow-gauge) elevated commuter line at x 36.4..45.6 (track bed y -2.5): rigid-frame viaduct, portal
//    catenary, 10-car silver trains with a teal stripe running both ways;
//  - moving traffic (taxis, sedans, tall kei cars, kei trucks, white vans, buses, box trucks) and pedestrians.
// Everything moving is instanced (one InstancedMesh per vehicle type) and placed by update(t) on loops that wrap at
// z = +-1400, far beyond what the cameras see. Static pieces are merged per material and 400 m chunk.
// One shared "kit" material draws almost everything: vertex colours plus a per-vertex material id (paint tinted by the
// instance colour / matte / glass / lamp / metal / fixed paint), so a whole car is one draw.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../whitedeath/ink";
import { STN, rng, photo, tex, JP } from "./common";

type Rnd = () => number;
const Y0 = STN.street;
/** the loop every moving thing runs on (and the length of the streets / expressway / second line) */
const ZA = -1400, ZB = 1400, ZL = ZB - ZA;
const wrapZ = (z: number) => ZA + ((((z - ZA) % ZL) + ZL) % ZL);
/** static clutter (poles, lights, machines) only where a camera can see it */
const ZS0 = -1150, ZS1 = 1000;
/** the two streets beside the viaduct: s = +1 east, -1 west; outer face of the viaduct, sidewalk A (face side, 3.5 m),
 *  road (7 m, two lanes), sidewalk B (2.8 m) */
const FACE = { 1: 22.2, [-1]: -22.7 } as Record<number, number>;
const SIDE = (s: 1 | -1) => { const f = FACE[s]; return { s, f, a1: f + s * 3.5, r1: f + s * 10.5, b1: f + s * 13.3, xc: f + s * 7.0 }; };
/** the street under the expressway: x -61..-49 with the pier median -56.2..-53.8, sidewalks to -63.5 / -46.5 */
const UX = { x0: -61, x1: -49, m0: -56.2, m1: -53.8, s0: -63.5, s1: -46.5 };
/** the expressway: centre x, road surface y, half width of the deck */
export const XW = { x: -55, y: 4.2, hw: 9.0 };
/** the second commuter line: track centres (x), ballast top, rail top */
export const L2 = { t: [39.1, 42.9], bed: -2.5, rail: -2.33, x0: 36.4, x1: 45.6 };
/** junctions: the city's cross streets (same seeded sequence as stn/city.ts), plus a mid-block crossing at the station */
function junctions() {
  const r = rng(29), out: { z: number; w: number }[] = [];
  for (let z = -1290; z < 1300;) {
    let w = r() < 0.3 ? 16 : 11; if (Math.abs(z - 620) < 60) { z = 620; w = 16; } if (z > 180 && z < 250) z = 252; if (z > 330 && z < 425) z = 428;
    if (!(z > -80 && z < 180)) out.push({ z, w }); z += 84 + r() * 42;
  }
  out.push({ z: 62, w: 0 });
  return out.sort((a, b) => a.z - b.z);
}

// ---------------- the kit material ----------------
/** material ids (the aMat vertex attribute) */
const PAINT = 0, MATTE = 1, GLASS = 2, LAMP = 3, METAL = 4, FIXED = 5;
let KIT: THREE.MeshStandardMaterial | null = null;
function kit() {
  if (KIT) return KIT;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aMat;\nvarying float vMat;")
      .replace("#include <color_vertex>", `vMat = aMat;
#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	if ( aMat < 0.5 ) vColor.xyz *= instanceColor.xyz;
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vMat;")
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
	float vmId = floor( vMat + 0.5 );
	if ( vmId == 1.0 ) roughnessFactor = 0.82; else if ( vmId == 2.0 ) roughnessFactor = 0.05; else if ( vmId == 3.0 ) roughnessFactor = 0.4; else if ( vmId == 4.0 ) roughnessFactor = 0.3; else if ( vmId == 5.0 ) roughnessFactor = 0.42;`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
	if ( vmId == 1.0 || vmId == 3.0 ) metalnessFactor = 0.0; else if ( vmId == 2.0 ) metalnessFactor = 0.15; else if ( vmId == 4.0 ) metalnessFactor = 0.85; else if ( vmId == 5.0 ) metalnessFactor = 0.2;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
	if ( vmId == 3.0 ) totalEmissiveRadiance += diffuseColor.rgb * 1.6;`);
  };
  m.customProgramCacheKey = () => "life-kit";
  return (KIT = m);
}

// ---------------- geometry helpers (kit pieces: colour + material id baked in) ----------------
const _c = new THREE.Color();
function paint(g: THREE.BufferGeometry, col: string, mat: number) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n);
  _c.set(col).convertSRGBToLinear();
  for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; a[i] = mat; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("aMat", new THREE.BufferAttribute(a, 1));
  return g;
}
type Taper = { f?: number; b?: number; s?: number };
/** a box, bottom at y; a taper pulls the top face's front (+z) / back edges in and narrows it (windscreens) */
function B(w: number, h: number, d: number, x: number, y: number, z: number, col: string, mat: number, tp?: Taper) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (tp) {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const zz = p.getZ(i); p.setZ(i, zz > 0 ? zz - (tp.f ?? 0) : zz + (tp.b ?? 0)); p.setX(i, p.getX(i) * (1 - (tp.s ?? 0))); }
    g.computeVertexNormals();
  }
  g.translate(x, y + h / 2, z); return paint(g, col, mat);
}
/** a cylinder, bottom at y (axis y) */
function C(r0: number, r1: number, h: number, x: number, y: number, z: number, col: string, mat: number, seg = 8) {
  const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(x, y + h / 2, z); return paint(g, col, mat);
}
/** a wheel (axis x) centred at (x, y, z) */
function W(r: number, w: number, x: number, y: number, z: number, col: string, mat: number, seg = 10) {
  const g = new THREE.CylinderGeometry(r, r, w, seg); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return paint(g, col, mat);
}
const _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion();
/** a rod from a to b */
function Rd(a: THREE.Vector3, b: THREE.Vector3, r: number, col: string, mat: number, seg = 5) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(_q.setFromUnitVectors(_up, d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return paint(g, col, mat);
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** merge kit pieces into one geometry (all indexed or all not) */
function merge(gs: THREE.BufferGeometry[]) {
  const anyNon = gs.some((g) => !g.index), list = gs.map((g) => { let q = anyNon && g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv", "color", "aMat"].includes(k)) q.deleteAttribute(k); if (!q.attributes.uv) q.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.clearGroups(); return q; });
  return mergeGeometries(list)!;
}
/** world-metre box UVs (planar by the dominant normal), for tiling photo / canvas materials on merged geometry */
function worldUV(g: THREE.BufferGeometry, tile: number) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g;
}

/** a photo material (texture repeat 1: the geometry's UVs carry the scale) whose mean colour is the given linear
 *  albedo, neutral grey whatever the photo's own cast */
const MU: Record<string, [number, number, number]> = { concrete_floor_01: [0.192, 0.156, 0.106], gravel_stones: [0.08, 0.079, 0.074] };
function realM(name: string, alb: [number, number, number], o: { rough?: number; nScale?: number } = {}) {
  const m = photo({ name, tile: 1, rough: o.rough ?? 0.95, nScale: o.nScale ?? 0.6 }, 1, 1), mu = MU[name];
  m.color.setRGB(alb[0] / mu[0], alb[1] / mu[1], alb[2] / mu[2]); return m;
}

// ---------------- static batches: one mesh per material per 700 m chunk ----------------
class Bake {
  m = new Map<THREE.Material, { cast: boolean; noink: boolean; chunks: Map<number, THREE.BufferGeometry[]> }>();
  add(mat: THREE.Material, g: THREE.BufferGeometry, o: { cast?: boolean; noink?: boolean } = {}) {
    let e = this.m.get(mat); if (!e) { e = { cast: o.cast ?? true, noink: o.noink ?? false, chunks: new Map() }; this.m.set(mat, e); }
    g.computeBoundingBox(); const z = (g.boundingBox!.min.z + g.boundingBox!.max.z) / 2, k = Math.floor((z - ZA) / 700);
    if (!e.chunks.has(k)) e.chunks.set(k, []); e.chunks.get(k)!.push(g);
  }
  flush(R: THREE.Object3D) {
    let calls = 0, verts = 0;
    for (const [mat, e] of this.m) for (const gs of e.chunks.values()) {
      const g = merge(gs); const o = new THREE.Mesh(g, mat); o.castShadow = e.cast; o.receiveShadow = true; if (e.noink) o.layers.set(NOINK);
      R.add(o); calls++; verts += g.attributes.position.count; gs.forEach((q) => q.dispose());
    }
    return { calls, verts };
  }
}

// ---------------- textures ----------------
/** interlocking concrete pavers (20 x 10 cm, running bond, grey with a few buff blocks), 2 m per repeat */
const paverTex = () => tex("life-pavers", 512, 512, (g, w, h, r) => {
  g.fillStyle = "#77746e"; g.fillRect(0, 0, w, h);
  const bw = 51.2, bh = 25.6;
  for (let j = 0; j < 20; j++) for (let i = -1; i < 11; i++) {
    const x = i * bw + (j % 2) * bw / 2, y = j * bh, v = r();
    const base = v < 0.08 ? [176, 160, 136] : v < 0.14 ? [140, 132, 124] : [168, 166, 160];
    const k = 0.9 + r() * 0.16; g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
  }
  for (let n = 0; n < 9000; n++) { g.fillStyle = r() < 0.5 ? "rgba(60,58,54,0.16)" : "rgba(235,232,226,0.14)"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  for (let n = 0; n < 14; n++) { g.fillStyle = `rgba(50,46,42,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 26, 4 + r() * 16, r() * 3, 0, 7); g.fill(); }
}, (g, w, h) => { g.fillStyle = "#c8c8c8"; const bw = 51.2, bh = 25.6; for (let j = 0; j < 20; j++) for (let i = -1; i < 11; i++) g.fillRect(i * bw + (j % 2) * bw / 2 + 2, j * bh + 2, bw - 4, bh - 4); }, 2.5);
/** the sidewalk guide line: yellow 30 cm blocks with four raised bars (u across, v along) */
const guideTex = () => tex("life-guide", 128, 128, (g, w, h, r) => {
  g.fillStyle = "#d9ad1c"; g.fillRect(0, 0, w, h); g.fillStyle = "#b48d12"; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
  for (let i = 0; i < 4; i++) { g.fillStyle = "#ecc63a"; g.fillRect(14 + i * 28, 8, 16, h - 16); }
  for (let n = 0; n < 900; n++) { g.fillStyle = r() < 0.5 ? "rgba(80,60,20,0.18)" : "rgba(255,240,200,0.15)"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
}, (g, w, h) => { g.fillStyle = "#ffffff"; for (let i = 0; i < 4; i++) g.fillRect(14 + i * 28, 8, 16, h - 16); }, 2.5);

/** narrow-gauge track: concrete sleepers every 0.6 m on grey ballast (u across 2.2 m, v along one sleeper pitch) */
const sleeperTex = () => tex("life-sleepers", 128, 64, (g, w, h, r) => {
  g.fillStyle = "#8f8a82"; g.fillRect(0, 0, w, h);
  for (let n = 0; n < 1600; n++) { const v = 90 + r() * 90; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
  g.fillStyle = "#b5b1a8"; g.fillRect(6, 20, w - 12, 24); g.fillStyle = "rgba(90,70,50,0.35)"; g.fillRect(w * 0.25, 20, w * 0.5, 24);
  g.fillStyle = "#3a3632"; for (const u of [0.257, 0.743]) g.fillRect(u * w - 4, 22, 8, 20);
}).map;
/** sign / face atlas (2048 x 2048): vending fronts, expressway signs, guide signs, pole adverts, road signs */
class Atlas {
  S = 2048; cv = document.createElement("canvas"); g: CanvasRenderingContext2D; x = 4; y = 4; row = 0; tex: THREE.CanvasTexture;
  constructor() { this.cv.width = this.cv.height = this.S; this.g = this.cv.getContext("2d")!; this.g.fillStyle = "#808080"; this.g.fillRect(0, 0, this.S, this.S); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; }
  cell(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): [number, number, number, number] {
    if (this.x + w + 4 > this.S) { this.x = 4; this.y += this.row + 8; this.row = 0; }
    const x = this.x, y = this.y; this.x += w + 8; this.row = Math.max(this.row, h);
    const g = this.g; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    return [(x + 0.5) / this.S, 1 - (y + h - 0.5) / this.S, (x + w - 0.5) / this.S, 1 - (y + 0.5) / this.S];
  }
}
/** a plane mapped to an atlas cell, facing +z, bottom at y */
function face(w: number, h: number, rc: number[], x: number, y: number, z: number, ry = 0) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, rc[0] + uv.getX(i) * (rc[2] - rc[0]), rc[1] + uv.getY(i) * (rc[3] - rc[1]));
  g.translate(0, h / 2, 0); g.rotateY(ry); g.translate(x, y, z); return g;
}
const fit = (g: CanvasRenderingContext2D, t: string, x: number, y: number, maxW: number, px: number, font = JP, weight = "bold") => {
  let p = px; g.font = `${weight} ${p}px ${font}`; while (g.measureText(t).width > maxW && p > 6) { p -= 1; g.font = `${weight} ${p}px ${font}`; } g.fillText(t, x, y);
};
function buildAtlas() {
  const A = new Atlas(), r = rng(311);
  // vending machine fronts (drinks behind glass, prices, the dark pickup bay below)
  const cols = ["#e8443a", "#2f7be0", "#f2c230", "#3bb36a", "#f08a2a", "#8a4ad6", "#ffffff", "#1f9ec9", "#6b3d24", "#e9e2c9"];
  const vend = [0, 1, 2, 3].map((v) => A.cell(200, 360, (g, w, h) => {
    const top = ["#d9332b", "#1d5fc0", "#ffffff", "#2a9a52"][v];
    g.fillStyle = top; g.fillRect(0, 0, w, h); g.fillStyle = "#eef4f9"; g.fillRect(10, 14, w - 20, 200);
    for (let row = 0; row < 3; row++) {
      const y0 = 18 + row * 66; g.fillStyle = "#c9d6e2"; g.fillRect(12, y0 + 52, w - 24, 6);
      for (let i = 0; i < 7; i++) { const bx = 16 + i * 25; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.roundRect(bx, y0 + 12, 17, 38, 5); g.fill(); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(bx + 3, y0 + 16, 3, 28); g.fillStyle = "#e33"; g.fillRect(bx + 2, y0 + 54, 13, 4); }
    }
    g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.moveTo(10, 14); g.lineTo(80, 14); g.lineTo(10, 140); g.fill();
    g.fillStyle = v === 2 ? "#1d5fc0" : "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, ["つめたい", "あったか〜い", "おいしい水", "やすらぎ茶"][v], w / 2, 232, w - 30, 20);
    g.fillStyle = "#26282b"; g.fillRect(0, 250, w, 110); g.fillStyle = "#3d4044"; g.fillRect(24, 300, 120, 44); g.fillStyle = "#9aa0a6"; g.fillRect(156, 262, 26, 40); g.fillStyle = "#33c06a"; g.fillRect(160, 266, 18, 8);
  }));
  // green expressway direction signs (made-up places)
  const xsig = [["桜浜", "Sakurahama", "北原", "Kitahara", "2 km"], ["東湊", "Higashiminato", "緑ヶ丘", "Midorigaoka", "出口 EXIT 600m"], ["中央環状", "Central Loop", "若葉", "Wakaba", "1.5 km"]].map(([a, ar, b, br, d]) => A.cell(512, 220, (g, w, h) => {
    g.fillStyle = "#1f6b45"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f2f2f2"; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = "#f4f4f2"; g.textAlign = "left"; g.textBaseline = "middle";
    fit(g, a, 30, 58, 200, 62); fit(g, ar, 30, 104, 210, 24, "sans-serif", "600"); fit(g, b, 270, 58, 200, 62); fit(g, br, 270, 104, 210, 24, "sans-serif", "600");
    g.fillRect(30, 132, w - 60, 4); g.textAlign = "center"; fit(g, d, w / 2, 176, w - 80, 46, "sans-serif");
    g.beginPath(); g.moveTo(w - 64, 70); g.lineTo(w - 34, 40); g.lineTo(w - 34, 100); g.fill();
  }));
  // blue street guide signs (made-up places)
  const guide = [["若葉通り", "Wakaba-dori", "桜浜 →", "← 東湊"], ["北原 ↑", "Kitahara", "中町 →", "← 西口"]].map(([a, ar, b, c]) => A.cell(420, 200, (g, w, h) => {
    g.fillStyle = "#1c4f9c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f2f2f2"; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = "#f6f6f4"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, a, w / 2, 50, w - 40, 50); fit(g, ar, w / 2, 90, w - 60, 22, "sans-serif", "600");
    g.fillRect(24, 112, w - 48, 3); g.textAlign = "left"; fit(g, c, 26, 156, 180, 40); g.textAlign = "right"; fit(g, b, w - 26, 156, 180, 40);
  }));
  // vertical adverts on utility poles (made-up clinics / shops / estate agents)
  const ads = ["さくら内科", "みどり歯科", "山田不動産", "こばやし眼科", "中町クリニック", "はなまる塾", "大森接骨院", "青空保育園"].map((t, i) => A.cell(64, 256, (g, w, h) => {
    const bg = ["#f3d21c", "#1f5fb0", "#ffffff", "#2e8a4c", "#e8eef2", "#d8382c", "#f1e9d2", "#6fb8e8"][i], fg = ["#1a1a1a", "#ffffff", "#1d3f86", "#ffffff", "#1a4a8a", "#ffffff", "#7a2a1a", "#10305a"][i];
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.fillRect(0, h - 40, w, 40);
    g.fillStyle = bg === "#ffffff" || bg === "#e8eef2" || bg === "#f1e9d2" ? fg : fg; g.textAlign = "center"; g.textBaseline = "middle";
    const fs = Math.min(40, 200 / t.length); g.font = `bold ${fs}px ${JP}`; for (let k = 0; k < t.length; k++) g.fillText(t[k], w / 2, 14 + fs / 2 + k * fs * 1.02);
    g.fillStyle = bg; g.font = `bold 15px sans-serif`; g.fillText(`${(i * 37 + 120) % 900}m →`, w / 2, h - 20);
  }));
  // road signs: pedestrian crossing (blue square, white triangle, figures), 40 km/h limit, no parking
  const cross = A.cell(128, 128, (g, w, h) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f56b8"; g.fillRect(5, 5, w - 10, h - 10);
    g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(w / 2, 16); g.lineTo(w - 14, h - 18); g.lineTo(14, h - 18); g.fill();
    g.fillStyle = "#1a1a1a"; g.beginPath(); g.arc(w / 2 - 4, 50, 7, 0, 7); g.fill(); g.fillRect(w / 2 - 9, 58, 10, 22); g.fillRect(w / 2 - 14, 80, 5, 18); g.fillRect(w / 2 - 2, 80, 5, 18);
    g.beginPath(); g.arc(w / 2 + 14, 62, 5, 0, 7); g.fill(); g.fillRect(w / 2 + 10, 67, 8, 16); g.fillRect(w / 2 + 9, 82, 4, 13); g.fillRect(w / 2 + 15, 82, 4, 13);
    for (let i = 0; i < 6; i++) g.fillRect(24 + i * 14, h - 30, 8, 6);
  });
  const limit = A.cell(128, 128, (g, w, h) => {
    g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(w / 2, h / 2, 62, 0, 7); g.fill();
    g.strokeStyle = "#d42a1f"; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, h / 2, 54, 0, 7); g.stroke();
    g.fillStyle = "#1f56b8"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 58px sans-serif"; g.fillText("40", w / 2, h / 2 + 3);
  });
  const nopark = A.cell(128, 128, (g, w, h) => {
    g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, w, h); g.fillStyle = "#d42a1f"; g.beginPath(); g.arc(w / 2, h / 2, 62, 0, 7); g.fill();
    g.fillStyle = "#1f56b8"; g.beginPath(); g.arc(w / 2, h / 2, 48, 0, 7); g.fill();
    g.strokeStyle = "#d42a1f"; g.lineWidth = 11; g.beginPath(); g.moveTo(w / 2 - 34, h / 2 - 34); g.lineTo(w / 2 + 34, h / 2 + 34); g.stroke();
  });
  // a white kilometre / route plate for the expressway gantries
  const route = A.cell(128, 128, (g, w, h) => {
    g.fillStyle = "#1f6b45"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; g.beginPath();
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; g.lineTo(w / 2 + Math.cos(a) * 54, h / 2 + Math.sin(a) * 54); } g.fill();
    g.fillStyle = "#1f6b45"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 60px sans-serif"; g.fillText("7", w / 2, h / 2 + 4);
  });
  return { A, vend, xsig, guide, ads, cross, limit, nopark, route };
}

// ---------------- vehicles (kit geometry, +z = forward, y = 0 on the road) ----------------
const TYRE = "#161616", BUMP = "#2b2c2e", CHROME = "#b4b8bc", HEAD = "#eef1f4", TAIL = "#a4141a", GLASSC = "#1a2128";
function sedan(taxi: boolean) {
  const P = [
    B(1.69, 0.6, 4.62, 0, 0.3, 0, "#fff", PAINT),
    B(1.5, 0.5, 2.4, 0, 0.9, -0.25, GLASSC, GLASS, { f: 0.45, b: 0.32, s: 0.06 }),
    B(1.42, 0.06, 1.62, 0, 1.4, -0.32, "#fff", PAINT),
    B(1.52, 0.5, 0.12, 0, 0.9, -0.3, "#fff", PAINT, { s: 0.06 }),
    B(1.71, 0.2, 0.14, 0, 0.28, 2.31, BUMP, MATTE), B(1.71, 0.2, 0.14, 0, 0.28, -2.31, BUMP, MATTE),
    B(0.8, 0.16, 0.04, 0, 0.58, 2.32, CHROME, METAL),
    B(0.3, 0.15, 0.04, 0.62, 0.62, 2.32, HEAD, FIXED), B(0.3, 0.15, 0.04, -0.62, 0.62, 2.32, HEAD, FIXED),
    B(0.32, 0.16, 0.04, 0.6, 0.66, -2.32, TAIL, FIXED), B(0.32, 0.16, 0.04, -0.6, 0.66, -2.32, TAIL, FIXED),
    B(1.2, 0.08, 0.04, 0, 0.72, -2.32, CHROME, METAL),
    B(1.72, 0.05, 2.2, 0, 0.52, -0.1, BUMP, MATTE),
  ];
  for (const x of [0.74, -0.74]) for (const z of [1.42, -1.42]) { P.push(W(0.31, 0.2, x, 0.31, z, TYRE, MATTE)); P.push(W(0.17, 0.21, x, 0.31, z, CHROME, METAL)); }
  if (taxi) { P.push(B(0.34, 0.16, 0.13, 0, 1.46, -0.3, "#f6ecc8", LAMP)); for (const x of [0.72, -0.72]) P.push(B(0.06, 0.12, 0.08, x, 0.92, 1.75, BUMP, MATTE)); }
  else for (const x of [0.82, -0.82]) P.push(B(0.12, 0.1, 0.1, x, 0.95, 0.55, BUMP, MATTE));
  return merge(P);
}
function keiCar() {
  const P = [
    B(1.47, 0.62, 3.38, 0, 0.26, 0, "#fff", PAINT),
    B(1.42, 0.8, 2.55, 0, 0.88, -0.35, GLASSC, GLASS, { f: 0.42, b: 0.03, s: 0.04 }),
    B(1.38, 0.06, 2.1, 0, 1.68, -0.55, "#fff", PAINT),
    B(1.45, 0.8, 0.1, 0, 0.88, -0.25, "#fff", PAINT, { s: 0.04 }),
    B(1.48, 0.2, 0.12, 0, 0.24, 1.66, BUMP, MATTE), B(1.48, 0.2, 0.12, 0, 0.24, -1.66, BUMP, MATTE),
    B(0.28, 0.14, 0.04, 0.5, 0.66, 1.69, HEAD, FIXED), B(0.28, 0.14, 0.04, -0.5, 0.66, 1.69, HEAD, FIXED),
    B(0.14, 0.3, 0.04, 0.62, 0.85, -1.69, TAIL, FIXED), B(0.14, 0.3, 0.04, -0.62, 0.85, -1.69, TAIL, FIXED),
  ];
  for (const x of [0.64, -0.64]) for (const z of [1.15, -1.15]) { P.push(W(0.27, 0.18, x, 0.27, z, TYRE, MATTE)); P.push(W(0.14, 0.19, x, 0.27, z, CHROME, METAL)); }
  return merge(P);
}
function keiTruck() {
  const P = [
    B(1.47, 0.78, 1.36, 0, 0.3, 1.0, "#fff", PAINT),
    B(1.42, 0.6, 1.26, 0, 1.08, 1.02, GLASSC, GLASS, { f: 0.14, s: 0.03 }),
    B(1.4, 0.06, 1.12, 0, 1.68, 0.95, "#fff", PAINT),
    B(1.2, 0.26, 3.2, 0, 0.2, 0, "#2a2a2a", MATTE),
    B(1.47, 0.08, 1.98, 0, 0.66, -0.68, "#fff", PAINT),
    B(0.04, 0.3, 1.98, 0.715, 0.74, -0.68, "#fff", PAINT), B(0.04, 0.3, 1.98, -0.715, 0.74, -0.68, "#fff", PAINT), B(1.47, 0.3, 0.04, 0, 0.74, -1.66, "#fff", PAINT),
    B(1.38, 0.56, 0.05, 0, 0.9, 0.31, "#55595d", METAL),
    B(1.48, 0.16, 0.1, 0, 0.3, 1.7, BUMP, MATTE),
    B(0.24, 0.13, 0.04, 0.5, 0.66, 1.69, HEAD, FIXED), B(0.24, 0.13, 0.04, -0.5, 0.66, 1.69, HEAD, FIXED),
    B(0.14, 0.12, 0.04, 0.6, 0.5, -1.69, TAIL, FIXED), B(0.14, 0.12, 0.04, -0.6, 0.5, -1.69, TAIL, FIXED),
  ];
  for (const x of [0.62, -0.62]) for (const z of [1.08, -1.0]) P.push(W(0.26, 0.17, x, 0.26, z, TYRE, MATTE));
  return merge(P);
}
function van() {
  const P = [
    B(1.69, 0.76, 4.68, 0, 0.32, 0, "#fff", PAINT),
    B(1.69, 0.88, 3.5, 0, 1.08, -0.59, "#fff", PAINT),
    B(1.66, 0.88, 1.2, 0, 1.08, 1.74, GLASSC, GLASS, { f: 0.55, s: 0.03 }),
    B(1.66, 0.05, 4.05, 0, 1.96, -0.31, "#fff", PAINT),
    B(1.5, 0.5, 0.03, 0, 1.3, -2.35, GLASSC, GLASS),
    B(1.705, 0.14, 2.8, 0, 1.3, -0.8, "#2b8a4a", FIXED),
    B(1.705, 0.05, 2.8, 0, 1.47, -0.8, "#f0c020", FIXED),
    B(1.71, 0.2, 0.12, 0, 0.3, 2.34, BUMP, MATTE), B(1.71, 0.2, 0.12, 0, 0.3, -2.34, BUMP, MATTE),
    B(0.3, 0.16, 0.04, 0.6, 0.7, 2.35, HEAD, FIXED), B(0.3, 0.16, 0.04, -0.6, 0.7, 2.35, HEAD, FIXED),
    B(0.14, 0.34, 0.04, 0.72, 0.62, -2.35, TAIL, FIXED), B(0.14, 0.34, 0.04, -0.72, 0.62, -2.35, TAIL, FIXED),
  ];
  for (const x of [0.73, -0.73]) for (const z of [1.55, -1.45]) { P.push(W(0.3, 0.2, x, 0.3, z, TYRE, MATTE)); P.push(W(0.16, 0.21, x, 0.3, z, CHROME, METAL)); }
  return merge(P);
}
function bus() {
  const P = [
    B(2.49, 1.05, 10.5, 0, 0.32, 0, "#fff", PAINT),
    B(2.5, 0.28, 10.52, 0, 0.5, 0, "#2c7a52", FIXED),
    B(2.5, 0.06, 10.52, 0, 0.82, 0, "#e8b02a", FIXED),
    B(2.5, 1.32, 9.7, 0, 1.37, -0.38, GLASSC, GLASS),
    B(2.32, 1.5, 0.06, 0, 1.22, 5.24, GLASSC, GLASS),
    B(2.49, 0.36, 10.5, 0, 2.69, 0, "#fff", PAINT),
    B(2.3, 0.08, 10.3, 0, 3.05, 0, "#d9dbd9", MATTE),
    B(1.9, 0.3, 3.2, 0, 3.08, -1.2, "#d0d3d2", MATTE),
    B(1.6, 0.26, 0.05, 0, 2.74, 5.26, "#ff9a26", LAMP),
    B(0.9, 0.2, 0.05, 0.75, 2.74, -5.26, "#ff9a26", LAMP),
    B(0.05, 2.1, 1.0, 1.25, 0.4, 3.95, GLASSC, GLASS), B(0.05, 2.1, 1.0, 1.25, 0.4, -0.4, GLASSC, GLASS),
    B(2.52, 0.26, 0.14, 0, 0.28, 5.24, BUMP, MATTE), B(2.52, 0.26, 0.14, 0, 0.28, -5.24, BUMP, MATTE),
    B(0.32, 0.16, 0.04, 0.9, 0.72, 5.27, HEAD, FIXED), B(0.32, 0.16, 0.04, -0.9, 0.72, 5.27, HEAD, FIXED),
    B(0.2, 0.4, 0.04, 1.0, 0.75, -5.27, TAIL, FIXED), B(0.2, 0.4, 0.04, -1.0, 0.75, -5.27, TAIL, FIXED),
  ];
  for (let z = -4.6; z < 4.8; z += 1.55) P.push(B(2.52, 1.32, 0.1, 0, 1.37, z, "#fff", PAINT));
  for (const x of [1.04, -1.04]) for (const z of [3.0, -2.3]) { P.push(W(0.5, 0.3, x, 0.5, z, TYRE, MATTE)); P.push(W(0.28, 0.31, x, 0.5, z, CHROME, METAL)); }
  return merge(P);
}
function truck() {
  const P = [
    B(2.2, 1.55, 1.75, 0, 0.62, 3.0, "#fff", PAINT),
    B(2.1, 0.82, 0.08, 0, 1.3, 3.87, GLASSC, GLASS),
    B(2.22, 0.66, 0.9, 0, 1.36, 3.25, GLASSC, GLASS),
    B(2.0, 0.35, 1.2, 0, 2.17, 3.0, "#fff", PAINT, { f: 0.3 }),
    B(2.3, 2.4, 5.9, 0, 0.98, -0.95, "#c9ccce", METAL),
    B(2.32, 0.06, 5.92, 0, 3.32, -0.95, "#a9adb0", METAL),
    B(1.0, 0.32, 7.6, 0, 0.42, 0, "#252628", MATTE),
    B(2.25, 0.3, 0.16, 0, 0.42, 3.86, BUMP, MATTE),
    B(0.3, 0.18, 0.04, 0.8, 0.82, 3.89, HEAD, FIXED), B(0.3, 0.18, 0.04, -0.8, 0.82, 3.89, HEAD, FIXED),
    B(0.3, 0.12, 0.04, 0.9, 0.85, -3.92, TAIL, FIXED), B(0.3, 0.12, 0.04, -0.9, 0.85, -3.92, TAIL, FIXED),
  ];
  for (const x of [0.98, -0.98]) for (const z of [3.05, -2.25, -3.25]) P.push(W(0.47, 0.3, x, 0.47, z, TYRE, MATTE));
  return merge(P);
}
/** a 20 m narrow-gauge commuter car, y = 0 at the rail top */
function commuterCar(stripe: string, pin: string) {
  const SIL = "#fff", DOOR = "#a9b0b5";
  const P = [
    B(2.6, 0.55, 15, 0, 0.5, 0, "#2a2c2e", MATTE),
    B(2.3, 0.72, 2.6, 0, 0.1, 6.9, "#1e1f21", MATTE), B(2.3, 0.72, 2.6, 0, 0.1, -6.9, "#1e1f21", MATTE),
    B(2.95, 2.55, 19.5, 0, 1.05, 0, SIL, PAINT),
    B(2.7, 0.12, 19.3, 0, 3.6, 0, "#8c9194", MATTE),
    B(2.0, 0.36, 2.4, 0, 3.7, 5.0, "#c4c7c9", MATTE), B(2.0, 0.36, 2.4, 0, 3.7, -5.0, "#c4c7c9", MATTE),
    B(2.97, 0.22, 19.52, 0, 1.52, 0, stripe, FIXED),
    B(2.97, 0.05, 19.52, 0, 1.79, 0, pin, FIXED),
    B(2.0, 2.2, 0.27, 0, 1.15, 9.87, "#2f3133", MATTE), B(2.0, 2.2, 0.27, 0, 1.15, -9.87, "#2f3133", MATTE),
  ];
  for (const [zc, len] of [[0, 3.3], [4.9, 3.3], [-4.9, 3.3], [8.8, 1.3], [-8.8, 1.3]]) P.push(B(2.968, 0.9, len, 0, 1.95, zc, GLASSC, GLASS));
  for (const zc of [2.45, -2.45, 7.35, -7.35]) {
    P.push(B(2.962, 1.86, 1.3, 0, 1.05, zc, DOOR, FIXED));
    for (const dz of [0.33, -0.33]) P.push(B(2.972, 0.8, 0.42, 0, 2.0, zc + dz, GLASSC, GLASS));
  }
  return merge(P);
}
/** the cab end of a commuter train (attached at the car end, facing +z) */
function cabFace(stripe: string) {
  return merge([
    B(2.9, 1.3, 0.14, 0, 2.0, 0.07, GLASSC, GLASS),
    B(2.9, 0.95, 0.16, 0, 1.05, 0.08, "#fff", PAINT),
    B(2.92, 0.22, 0.18, 0, 1.52, 0.09, stripe, FIXED),
    B(2.9, 0.28, 0.14, 0, 3.32, 0.07, "#fff", PAINT),
    B(1.1, 0.22, 0.05, 0, 3.0, 0.16, "#ffa53a", LAMP),
    B(0.26, 0.14, 0.05, 1.05, 1.24, 0.18, "#fff6e0", LAMP), B(0.26, 0.14, 0.05, -1.05, 1.24, 0.18, "#fff6e0", LAMP),
    B(0.2, 0.12, 0.05, 0.72, 1.25, 0.18, "#5a1414", FIXED), B(0.2, 0.12, 0.05, -0.72, 1.25, 0.18, "#5a1414", FIXED),
    B(1.7, 0.45, 0.4, 0, 0.45, 0.2, "#1c1d1f", MATTE),
    B(0.08, 1.3, 0.05, 0.3, 2.0, 0.16, "#2a2d30", MATTE),
  ]);
}
function pedestrian() {
  return merge([
    B(0.13, 0.82, 0.15, 0.09, 0, 0, "#2a2c33", MATTE), B(0.13, 0.82, 0.15, -0.09, 0, 0, "#2a2c33", MATTE),
    B(0.14, 0.06, 0.24, 0.09, 0, 0.04, "#151515", MATTE), B(0.14, 0.06, 0.24, -0.09, 0, 0.04, "#151515", MATTE),
    B(0.4, 0.62, 0.24, 0, 0.8, 0, "#fff", PAINT, { s: 0.08 }),
    B(0.09, 0.6, 0.11, 0.245, 0.78, 0, "#fff", PAINT), B(0.09, 0.6, 0.11, -0.245, 0.78, 0, "#fff", PAINT),
    C(0.05, 0.05, 0.1, 0, 1.4, 0, "#d6ab8e", MATTE, 6),
    paint(new THREE.SphereGeometry(0.105, 8, 6).scale(1, 1.15, 1).translate(0, 1.6, 0), "#d9b294", MATTE),
    paint(new THREE.SphereGeometry(0.11, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 1.15, 1).translate(0, 1.62, -0.01), "#16130f", MATTE),
    B(0.08, 0.3, 0.32, 0.31, 0.62, 0.02, "#1d1d1f", MATTE),
  ]);
}
function bicycle() {
  const F = "#fff", T = "#111", M = "#9ea3a8";
  const tor = (z: number) => paint(new THREE.TorusGeometry(0.33, 0.025, 4, 14).rotateY(Math.PI / 2).translate(0, 0.34, z), T, MATTE);
  return merge([
    tor(0.53), tor(-0.53),
    Rd(V(0, 0.34, -0.53), V(0, 0.36, -0.05), 0.018, F, PAINT), Rd(V(0, 0.36, -0.05), V(0, 0.88, -0.2), 0.02, F, PAINT),
    Rd(V(0, 0.36, -0.05), V(0, 0.82, 0.38), 0.022, F, PAINT), Rd(V(0, 0.88, -0.2), V(0, 0.34, -0.53), 0.014, F, PAINT),
    Rd(V(0, 0.34, 0.53), V(0, 1.0, 0.4), 0.018, M, METAL), Rd(V(-0.28, 1.02, 0.38), V(0.28, 1.02, 0.38), 0.014, M, METAL),
    B(0.15, 0.06, 0.25, 0, 0.9, -0.22, "#141414", MATTE), B(0.34, 0.22, 0.28, 0, 0.78, 0.66, M, METAL),
    B(0.14, 0.02, 0.32, 0, 0.8, -0.46, M, METAL), B(0.05, 0.02, 0.5, 0, 0.66, 0.52, M, METAL), B(0.05, 0.02, 0.5, 0, 0.66, -0.54, M, METAL),
  ]);
}
function plant() {
  return merge([
    C(0.22, 0.16, 0.36, 0, 0, 0, "#fff", PAINT, 10), C(0.2, 0.2, 0.02, 0, 0.34, 0, "#3b2c20", MATTE, 10),
    paint(new THREE.SphereGeometry(0.34, 8, 6).scale(1, 0.95, 1).translate(0, 0.62, 0), "#4b7339", MATTE),
    paint(new THREE.SphereGeometry(0.2, 6, 5).translate(0.12, 0.9, 0.05), "#5a8544", MATTE),
  ]);
}

// ---------------- moving things ----------------
type Mover = { mesh: THREE.InstancedMesh; i: number; x: number; y: number; z0: number; v: number; dir: 1 | -1 };
const MOVERS: Mover[] = [];
type TrainRun = { mesh: THREE.InstancedMesh; cab: THREE.InstancedMesh; i0: number; c0: number; x: number; z0: number; v: number; dir: 1 | -1; cars: number };
const TRAINS: TrainRun[] = [];
const _o = new THREE.Object3D();
function inst(R: THREE.Object3D, g: THREE.BufferGeometry, n: number, cast = true) {
  const m = new THREE.InstancedMesh(g, kit(), n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false;
  for (let i = 0; i < n; i++) { m.setColorAt(i, _c.set("#ffffff")); m.setMatrixAt(i, new THREE.Matrix4()); }
  R.add(m); return m;
}

// ---------------- build ----------------
export function build(R: THREE.Object3D) {
  const root = new THREE.Group(); root.name = "life"; R.add(root);
  const bake = new Bake(), K = kit(), r = rng(808), JN = junctions();
  const at = buildAtlas();
  const signM = new THREE.MeshStandardMaterial({ map: at.A.tex, roughness: 0.5, emissive: "#ffffff", emissiveMap: at.A.tex, emissiveIntensity: 0.12 });
  const litM = new THREE.MeshStandardMaterial({ map: at.A.tex, roughness: 0.15, emissive: "#ffffff", emissiveMap: at.A.tex, emissiveIntensity: 0.55 });
  const conc = realM("concrete_floor_01", [0.36, 0.355, 0.34]), concDark = realM("concrete_floor_01", [0.26, 0.26, 0.25]);
  const asph = realM("concrete_floor_01", [0.085, 0.087, 0.092], { rough: 0.9, nScale: 1.0 });
  asph.vertexColors = true; asph.polygonOffset = true; asph.polygonOffsetFactor = -2; asph.polygonOffsetUnits = -8;
  const pv = paverTex(), pave = new THREE.MeshStandardMaterial({ map: pv.map, normalMap: pv.normal, roughness: 0.92 });
  const gd = guideTex(), guideM = new THREE.MeshStandardMaterial({ map: gd.map, normalMap: gd.normal, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const lineM = new THREE.MeshStandardMaterial({ color: "#e9e9e4", roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 });
  const wireM = new THREE.MeshStandardMaterial({ color: "#1c1c1c", roughness: 0.6 });
  /** signal lamps are kit pieces too: lit = LAMP id (self-lit), dark = matte */
  const SIG = { go: ["#3dffd0", LAMP], stop: ["#ff4a30", LAMP], off: ["#2a2c2e", MATTE], pgo: ["#5ae0ff", LAMP], pstop: ["#ff4a30", LAMP] } as Record<string, [string, number]>;
  const add = (g: THREE.BufferGeometry, mat: THREE.Material = K, o?: { cast?: boolean; noink?: boolean }) => bake.add(mat, g, o);
  const yS = Y0; // street level
  const nearJ = (z: number, m: number) => JN.some((j) => Math.abs(z - j.z) < j.w / 2 + m);

  // ---- road surfaces: asphalt strips (lane wear in vertex colours), kerbs, sidewalks, guide lines, paint ----
  const asphalt = (x0: number, x1: number, z0: number, z1: number, lanes: number[], y = yS + 0.035) => {
    const P: number[] = [], Cc: number[] = [], U: number[] = [], N = Math.max(2, Math.round((x1 - x0) / 0.5));
    const shade = (x: number) => { let k = 1; for (const lx of lanes) { const d = Math.abs(x - lx); if (d < 0.35) k *= 0.84 + d * 0.3; } for (let i = 0; i + 1 < lanes.length; i += 2) if (Math.abs(x - (lanes[i] + lanes[i + 1]) / 2) < 0.3) k *= 0.9; if (Math.min(x - x0, x1 - x) < 0.5) k *= 0.88; return k; };
    for (let i = 0; i < N; i++) {
      const xa = x0 + ((x1 - x0) * i) / N, xb = x0 + ((x1 - x0) * (i + 1)) / N, ka = shade(xa), kb = shade(xb);
      for (const [x, z, k] of [[xa, z0, ka], [xa, z1, ka], [xb, z1, kb], [xa, z0, ka], [xb, z1, kb], [xb, z0, kb]]) { P.push(x, y, z); Cc.push(k, k, k); U.push(x / 3.2, z / 3.2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    add(g, asph, { cast: false });
  };
  /** a painted line on the ground from a to b (x, z), w wide */
  const gline = (ax: number, az: number, bx: number, bz: number, w: number, y = yS + 0.04) => {
    const L = Math.hypot(bx - ax, bz - az), g = new THREE.PlaneGeometry(w, L); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(bx - ax, bz - az)); g.translate((ax + bx) / 2, y, (az + bz) / 2); add(g, lineM, { cast: false });
  };
  const stripe = (x: number, z: number, w: number, d: number, y = yS + 0.04) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, y, z); add(g, lineM, { cast: false }); };
  const sidewalk = (x0: number, x1: number, z0: number, z1: number, kerbAt: number[], guideX?: number) => {
    if (z1 - z0 < 1) return;
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), 0.15, z1 - z0); g.translate((x0 + x1) / 2, yS + 0.075, (z0 + z1) / 2); worldUV(g, 2); add(g, pave, { cast: false });
    for (const kx of kerbAt) { const k = new THREE.BoxGeometry(0.2, 0.19, z1 - z0); k.translate(kx, yS + 0.095, (z0 + z1) / 2); worldUV(k, 1.5); add(k, conc, { cast: false }); }
    if (guideX !== undefined) { const t = new THREE.PlaneGeometry(0.3, z1 - z0); t.rotateX(-Math.PI / 2); t.translate(guideX, yS + 0.152, (z0 + z1) / 2); const uv = t.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * (z1 - z0)) / 0.3); add(t, guideM, { cast: false }); }
  };
  /** spans of z between junction boxes (sidewalks break where a cross street passes) */
  const spans = (gap: (j: { z: number; w: number }) => number) => {
    const out: [number, number][] = []; let z = ZA;
    for (const j of JN) { if (gap(j) <= 0.05) continue; const a = j.z - gap(j), b = j.z + gap(j); if (a > z) out.push([z, a]); z = b; }
    out.push([z, ZB]); return out;
  };
  const roads: { xc: number; x0: number; x1: number; s: number; kind: "side" | "under" }[] = [];
  for (const s of [1, -1] as const) {
    const S = SIDE(s), xr0 = Math.min(S.a1, S.r1), xr1 = Math.max(S.a1, S.r1);
    roads.push({ xc: S.xc, x0: xr0, x1: xr1, s, kind: "side" });
    for (const [z0, z1] of spans((j) => j.w / 2)) asphalt(xr0, xr1, z0, z1, [S.xc + 1.75 - 0.75, S.xc + 1.75 + 0.75, S.xc - 1.75 - 0.75, S.xc - 1.75 + 0.75]);
    for (const [z0, z1] of spans((j) => j.w / 2 + 0.01)) {
      sidewalk(S.f, S.a1, z0, z1, [S.a1 - s * 0.1], S.f + s * 2.2);
      sidewalk(S.r1, S.b1, z0, z1, [S.r1 + s * 0.1], S.r1 + s * 1.3);
    }
  }
  roads.push({ xc: -55, x0: UX.x0, x1: UX.x1, s: -1, kind: "under" });
  for (const [z0, z1] of spans((j) => j.w / 2)) {
    asphalt(UX.x0, UX.m0, z0, z1, [-58.6 - 0.75, -58.6 + 0.75]); asphalt(UX.m1, UX.x1, z0, z1, [-51.4 - 0.75, -51.4 + 0.75]);
    sidewalk(UX.s0, UX.x0, z0, z1, [UX.x0 - 0.1], UX.s0 + 1.0); sidewalk(UX.x1, UX.s1, z0, z1, [UX.x1 + 0.1], UX.s1 - 1.0);
    // the median under the piers: a raised kerbed island
    const g = new THREE.BoxGeometry(UX.m1 - UX.m0, 0.18, z1 - z0); g.translate(-55, yS + 0.09, (z0 + z1) / 2); worldUV(g, 1.5); add(g, concDark, { cast: false });
  }
  // lane paint: edge lines (solid), centre line (dashed 5 / 5), crossings, stop lines
  for (const rd of roads) {
    for (const [z0, z1] of spans((j) => j.w / 2 + 6)) {
      const L = z1 - z0, zm = (z0 + z1) / 2; if (L < 2) continue;
      if (rd.kind === "side") {
        stripe(rd.x0 + 0.35, zm, 0.15, L); stripe(rd.x1 - 0.35, zm, 0.15, L);
        for (let z = z0 + 2; z + 5 < z1; z += 10) stripe(rd.xc, z + 2.5, 0.15, 5);
      } else { stripe(rd.x0 + 0.3, zm, 0.15, L); stripe(UX.m0 - 0.3, zm, 0.15, L); stripe(UX.m1 + 0.3, zm, 0.15, L); stripe(rd.x1 - 0.3, zm, 0.15, L); }
    }
    for (const j of JN) {
      if (rd.kind === "under" && j.w === 0) continue;
      for (const side of [-1, 1]) {
        const zc = j.z + side * (j.w / 2 + 2.3);
        // zebra: bars along z, 0.45 wide every 0.9 m across the road
        for (let x = rd.x0 + 0.5; x < rd.x1 - 0.3; x += 0.9) if (!(rd.kind === "under" && x > UX.m0 - 0.2 && x < UX.m1 + 0.2)) stripe(x + 0.22, zc, 0.45, 4.0, yS + 0.045);
        // stop line for the lane arriving at this side (+z traffic stops on the -z side, on the +x half)
        const half = side < 0 ? [rd.xc, rd.x1] : [rd.x0, rd.xc];
        if (rd.kind === "under") { if (side < 0) { half[0] = UX.m1; } else { half[1] = UX.m0; } }
        stripe((half[0] + half[1]) / 2, j.z + side * (j.w / 2 + 5.4), half[1] - half[0] - 0.4, 0.45, yS + 0.045);
        // the diamond warning (two chevron pairs) ahead of the crossing
        if (rd.kind === "side") { const lx = side < 0 ? rd.xc + 1.75 : rd.xc - 1.75, dz = j.z + side * (j.w / 2 + 30); const D: [number, number][] = [[0, -3], [0.85, 0], [0, 3], [-0.85, 0], [0, -3]]; for (let q = 0; q < 4; q++) gline(lx + D[q][0], dz + D[q][1], lx + D[q + 1][0], dz + D[q + 1][1], 0.15); }
      }
      // crosswalks over the cross street, in line with the sidewalks
      if (j.w > 0 && rd.kind === "side") {
        const S = SIDE(rd.s as 1 | -1);
        for (const [xa, xb] of [[S.f + rd.s * 0.3, S.a1 - rd.s * 0.3], [S.r1 + rd.s * 0.3, S.b1 - rd.s * 0.2]]) for (let z = j.z - j.w / 2 + 0.6; z < j.z + j.w / 2 - 0.4; z += 0.9) stripe((xa + xb) / 2, z + 0.22, Math.abs(xb - xa), 0.45, yS + 0.045);
      }
    }
  }

  // ---- guard pipes (white steel posts + two rails) along the sidewalk kerbs, broken at crossings ----
  for (const s of [1, -1] as const) {
    const S = SIDE(s);
    for (const xg of [S.a1 - s * 0.35, S.r1 + s * 0.35]) for (const [z0, z1] of spans((j) => j.w / 2 + 6.5)) {
      if (z1 < ZS0 || z0 > ZS1) continue; const a = Math.max(z0, ZS0), b = Math.min(z1, ZS1);
      const P: THREE.BufferGeometry[] = [];
      for (let z = a; z <= b; z += 2.0) P.push(C(0.03, 0.03, 0.8, xg, yS + 0.15, z, "#eef0ee", FIXED, 5));
      for (const y of [0.55, 0.93]) P.push(Rd(V(xg, yS + y, a), V(xg, yS + y, b), 0.024, "#eef0ee", FIXED, 5));
      add(merge(P));
    }
  }

  // ---- utility poles on sidewalk B, the wires, service drops across the street ----
  const wires: THREE.BufferGeometry[] = [];
  const wire = (a: THREE.Vector3, b: THREE.Vector3, sag: number, rad: number) => {
    const pts: THREE.Vector3[] = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(a.clone().lerp(b, t).add(V(0, -4 * sag * t * (1 - t), 0))); }
    wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, rad, 3, false));
  };
  for (const s of [1, -1] as const) {
    const S = SIDE(s), xp = S.b1 - s * 0.5, poles: number[] = [];
    for (let z = ZS0 + r() * 10; z < ZS1; z += 28 + r() * 8) { if (nearJ(z, 3.5)) z += 8; poles.push(z); }
    const tops = (z: number, k: number) => {
      // crossarm points: 3 high-voltage, 2 low-voltage, 3 telecom cables, per pole (x offsets along the arm)
      const jit = (k * 0.137) % 0.2;
      return [[-1.0, 11.25], [0.0, 11.45], [1.0, 11.25], [-0.6, 10.1], [0.6, 10.1], [-0.28 - jit, 6.7], [0.24, 6.3], [-0.22, 5.8]].map(([dx, y]) => V(xp + dx, yS + y, z));
    };
    poles.forEach((z, k) => {
      const P: THREE.BufferGeometry[] = [];
      P.push(C(0.135, 0.2, 12.2, xp, yS + 0.15, z, "#a6a49e", MATTE, 10));
      P.push(B(2.3, 0.09, 0.09, xp, yS + 11.05, z, "#6c6f72", METAL), B(1.4, 0.08, 0.08, xp, yS + 9.95, z, "#6c6f72", METAL));
      for (const [dx, y] of [[-1.0, 11.14], [0, 11.34], [1.0, 11.14], [-0.6, 10.03], [0.6, 10.03]]) P.push(C(0.045, 0.06, 0.16, xp + dx, yS + y - 0.02, z, "#e7e3da", FIXED, 6));
      P.push(Rd(V(xp - 0.9, yS + 11.05, z), V(xp, yS + 10.5, z), 0.02, "#6c6f72", METAL), Rd(V(xp + 0.9, yS + 11.05, z), V(xp, yS + 10.5, z), 0.02, "#6c6f72", METAL));
      if (k % 3 === 1) { // pole transformer with its bracket and bushings
        const tx = xp - s * 0.42; P.push(C(0.3, 0.3, 1.05, tx, yS + 8.1, z, "#9aa0a3", FIXED, 10), C(0.32, 0.32, 0.06, tx, yS + 9.15, z, "#8a8f92", FIXED, 10), B(0.5, 0.08, 0.1, xp - s * 0.2, yS + 8.6, z, "#6c6f72", METAL));
        for (const dz of [-0.12, 0.12]) P.push(C(0.03, 0.04, 0.22, tx, yS + 9.2, z + dz, "#d8d4cc", FIXED, 5));
        wire(V(tx, yS + 9.4, z - 0.12), V(xp - 0.6, yS + 10.1, z), 0.02, 0.012); wire(V(tx, yS + 9.4, z + 0.12), V(xp + 0.6, yS + 10.1, z), 0.02, 0.012);
      }
      if (k % 2 === 0) P.push(paint(new THREE.TorusGeometry(0.38, 0.035, 4, 14).translate(xp - s * 0.25, yS + 6.0, z + 0.12), "#141414", MATTE)); // slack cable coil
      P.push(B(0.36, 0.22, 0.3, xp - s * 0.22, yS + 6.35, z, "#3a3b3d", MATTE)); // telecom closure
      P.push(B(0.05, 0.05, 0.36, xp, yS + 6.7, z, "#6c6f72", METAL));
      for (let y = 2.0; y < 9.5; y += 0.45) P.push(B(0.03, 0.03, 0.22, xp, yS + y, z + ((y * 2.2) % 0.9 > 0.45 ? 0.1 : -0.1), "#5c5f62", METAL)); // step bolts
      if (k % 4 !== 3) { const rc = at.ads[(k + (s > 0 ? 0 : 3)) % at.ads.length]; add(face(0.36, 1.3, rc, xp - s * 0.215, yS + 1.9, z, s > 0 ? -Math.PI / 2 : Math.PI / 2), signM, { cast: false }); add(face(0.36, 1.3, rc, xp - s * 0.2, yS + 1.9, z, s > 0 ? Math.PI / 2 : -Math.PI / 2), signM, { cast: false }); P.push(B(0.012, 1.32, 0.38, xp - s * 0.207, yS + 1.89, z, "#c9ccce", FIXED)); }
      if (k % 5 === 2) { P.push(Rd(V(xp, yS + 7.5, z), V(xp, yS + 0.15, z + 3.2), 0.012, "#55585b", METAL, 4)); P.push(B(0.12, 1.8, 0.12, xp, yS + 0.15, z + 3.1, "#e4c21c", FIXED)); }
      add(merge(P));
      // wires to the next pole (all levels), drops across the street to the viaduct piers
      if (k + 1 < poles.length) {
        const a = tops(z, k), b = tops(poles[k + 1], k + 1);
        a.forEach((p, i) => wire(p, b[i], i < 5 ? 0.28 + r() * 0.12 : 0.45 + r() * 0.25, i < 3 ? 0.011 : i < 5 ? 0.014 : i === 5 ? 0.03 : 0.022));
        if (r() < 0.5) wire(a[6].clone().add(V(0, -0.15, 0)), b[6].clone().add(V(0, -0.25, 0)), 0.7 + r() * 0.4, 0.016);
      }
      if (r() < 0.55) {
        const pz = Math.round((z - 5) / 10) * 10 + 5, px = s > 0 ? 21.45 : -22.25, n = 1 + Math.floor(r() * 3);
        for (let q = 0; q < n; q++) wire(V(xp - s * 0.2, yS + 6.4 - q * 0.25, z), V(px, yS + 4.6 + q * 0.2, pz + (q - 1) * 0.15), 0.35 + r() * 0.4, 0.012);
        add(B(0.06, 0.4, 0.3, px - s * 0.03, yS + 4.4, pz, "#7a7d80", METAL));
      }
    });
  }

  // ---- street lights (sidewalk A by the kerb), arm over the road ----
  for (const s of [1, -1] as const) {
    const S = SIDE(s), x = S.a1 - s * 0.55;
    for (let z = ZS0 + 14; z < ZS1; z += 32) {
      if (nearJ(z, 4)) continue;
      add(merge([
        C(0.07, 0.11, 7.6, x, yS + 0.15, z, "#8b9095", FIXED, 8),
        Rd(V(x, yS + 7.5, z), V(x + s * 1.6, yS + 7.85, z), 0.05, "#8b9095", FIXED, 6),
        B(0.7, 0.12, 0.3, x + s * 1.85, yS + 7.75, z, "#7d8287", FIXED),
        B(0.6, 0.02, 0.24, x + s * 1.85, yS + 7.74, z, "#f4f1e6", LAMP),
        B(0.3, 0.35, 0.3, x, yS + 0.15, z, "#8b9095", FIXED),
      ]));
    }
  }

  // ---- junction furniture: signal poles + heads, pedestrian signals, crossing signs, guide signs ----
  const carHead = (x: number, y: number, z: number, ry: number, lit: 0 | 2) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const P: THREE.BufferGeometry[] = [B(1.28, 0.44, 0.22, 0, -0.22, 0, "#7c8287", FIXED), B(1.34, 0.5, 0.03, 0, -0.25, -0.12, "#2a2c2e", MATTE)];
    for (let i = 0; i < 3; i++) P.push(B(0.36, 0.04, 0.24, -0.42 + i * 0.42, 0.14, 0.2, "#6f7479", FIXED));
    g.updateMatrixWorld(true); const M = g.matrixWorld;
    add(merge(P).applyMatrix4(M));
    ["go", "off", "stop"].forEach((k, i) => {
      const lm = i === 0 ? (lit === 0 ? SIG.go : SIG.off) : i === 2 ? (lit === 2 ? SIG.stop : SIG.off) : SIG.off;
      const c = new THREE.CircleGeometry(0.15, 14); c.translate(-0.42 + i * 0.42, 0, 0.115); c.applyMatrix4(M); add(paint(c, lm[0], lm[1]));
    });
  };
  const pedHead = (x: number, y: number, z: number, ry: number, walk: boolean) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.updateMatrixWorld(true); const M = g.matrixWorld;
    add(merge([B(0.34, 0.72, 0.2, 0, 0, 0, "#7c8287", FIXED), B(0.3, 0.04, 0.16, 0, 0.36, 0.16, "#6f7479", FIXED), B(0.3, 0.04, 0.16, 0, 0.72, 0.16, "#6f7479", FIXED)]).applyMatrix4(M));
    for (const [yy, on, m] of [[0.54, !walk, SIG.pstop], [0.18, walk, SIG.pgo]] as const) { const c = new THREE.PlaneGeometry(0.26, 0.28); c.translate(0, yy, 0.105); c.applyMatrix4(M); const q = on ? m : SIG.off; add(paint(c, q[0], q[1])); }
  };
  JN.forEach((j, ji) => {
    if (j.z < ZS0 || j.z > ZS1) return;
    for (const rd of roads) {
      if (rd.kind === "under" && j.w === 0) continue;
      // +z traffic: pole on the far (+z) side by the +x kerb, arm to -x; -z traffic: near side by the -x kerb, arm to +x
      for (const dir of [1, -1] as const) {
        const px = dir > 0 ? rd.x1 + 0.55 : rd.x0 - 0.55, pz = j.z + dir * (j.w / 2 + 5.0), lane = rd.kind === "under" ? (dir > 0 ? -51.4 : -58.6) : rd.xc + dir * 1.75;
        const armEnd = rd.kind === "under" ? lane : lane;
        add(merge([
          C(0.11, 0.14, 6.4, px, yS + 0.15, pz, "#8b9095", FIXED, 8),
          Rd(V(px, yS + 5.9, pz), V(armEnd, yS + 5.9, pz), 0.07, "#8b9095", FIXED, 6),
          Rd(V(px, yS + 5.2, pz), V(px - dir * 1.6, yS + 5.9, pz), 0.035, "#8b9095", FIXED, 5),
          B(0.3, 0.3, 0.3, px, yS + 0.15, pz, "#8b9095", FIXED),
        ]));
        carHead(armEnd, yS + 5.85, pz, dir > 0 ? Math.PI : 0, 0);
        if (j.w > 0) carHead(px, yS + 4.6, pz + dir * 0.3, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 2);
        pedHead(px + dir * 0.0, yS + 2.3, pz - dir * 0.25, dir > 0 ? Math.PI : 0, true);
        pedHead(px - dir * 0.25, yS + 2.3, pz, dir > 0 ? -Math.PI / 2 : Math.PI / 2, false);
        add(face(0.6, 0.6, at.cross, px, yS + 3.3, pz - dir * 0.16, dir > 0 ? Math.PI : 0), signM, { cast: false });
        add(face(0.6, 0.6, at.cross, px, yS + 3.3, pz - dir * 0.15, dir > 0 ? 0 : Math.PI), signM, { cast: false });
        if (rd.kind === "side" && dir > 0 && ji % 2 === 0) {
          // an overhead blue guide sign on its own mast arm
          const gx = (rd.x0 + rd.x1) / 2, gz = pz + 9;
          add(merge([C(0.12, 0.15, 7.6, px, yS + 0.15, gz, "#8b9095", FIXED, 8), Rd(V(px, yS + 7.1, gz), V(gx - 1.2, yS + 7.1, gz), 0.08, "#8b9095", FIXED, 6), B(3.9, 1.95, 0.1, gx, yS + 6.2, gz + 0.06, "#7c8287", FIXED)]));
          add(face(3.8, 1.85, at.guide[ji % 2], gx, yS + 6.25, gz - 0.0, Math.PI), signM, { cast: false });
        }
        if (dir < 0 && (ji % 3 === 0)) add(face(0.6, 0.6, at.limit, px, yS + 3.95, pz + 0.12, 0), signM, { cast: false });
      }
    }
  });
  // no-parking signs on short posts along sidewalk A
  for (const s of [1, -1] as const) { const S = SIDE(s); for (let z = ZS0 + 50; z < ZS1; z += 90) { if (nearJ(z, 8)) continue; const x = S.a1 - s * 0.45; add(C(0.03, 0.03, 2.6, x, yS + 0.15, z, "#a9adb1", FIXED, 6)); add(face(0.6, 0.6, at.nopark, x, yS + 2.2, z + 0.04, s > 0 ? Math.PI / 2 + 0.3 : -Math.PI / 2 - 0.3), signM, { cast: false }); } }

  // ---- vending machine groups against the viaduct line (sidewalk A), facing the street ----
  const vendSpots: number[] = [];
  for (const s of [1, -1] as const) {
    const S = SIDE(s);
    for (let z = ZS0 + 40 + r() * 30; z < ZS1; z += 55 + r() * 70) {
      if (nearJ(z, 6)) continue; vendSpots.push(z * s);
      const n = 2 + Math.floor(r() * 3), x = S.f + s * 0.55, ry = s > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (let i = 0; i < n; i++) {
        const zz = z + (i - (n - 1) / 2) * 1.04, v = Math.floor(r() * 4), body = ["#d9332b", "#1d5fc0", "#f1f1ee", "#2a9a52"][v];
        const g = new THREE.Group(); g.position.set(x, yS + 0.15, zz); g.rotation.y = ry; g.updateMatrixWorld(true); const M = g.matrixWorld;
        add(merge([B(1.0, 1.83, 0.72, 0, 0, 0, body, FIXED), B(1.02, 0.06, 0.78, 0, 1.83, 0.02, "#d8dadc", FIXED), B(0.7, 0.16, 0.05, 0, 0.12, 0.37, "#1a1a1e", MATTE)]).applyMatrix4(M));
        const f = face(0.9, 1.62, at.vend[v], 0, 0.18, 0.365); f.applyMatrix4(M); add(f, litM, { cast: false });
      }
      // recycling bin beside the group
      const bz = z + ((n + 1) / 2) * 1.04;
      add(merge([B(0.42, 0.9, 0.5, x - s * 0.05, yS + 0.15, bz, "#c3c7cb", FIXED), B(0.3, 0.12, 0.02, x + s * 0.21, yS + 0.8, bz, "#2a6fd0", FIXED)]));
    }
  }

  // ---- bicycles (instanced): rows against the viaduct line and in the under-viaduct bike park by the station ----
  const bikes: THREE.Matrix4[] = [], bikeCols: string[] = [];
  const BC = ["#e9e9e6", "#2d2f33", "#c23a33", "#e9e9e6", "#3b6fb0", "#c8c2b2", "#e8b82c", "#2f7a4a", "#9aa0a6"];
  const bike = (x: number, z: number, ry: number) => { _o.position.set(x, yS + 0.15, z); _o.rotation.set(0, ry, (r() - 0.5) * 0.05); _o.scale.setScalar(1); _o.updateMatrix(); bikes.push(_o.matrix.clone()); bikeCols.push(BC[Math.floor(r() * BC.length)]); };
  for (const s of [1, -1] as const) {
    const S = SIDE(s);
    for (let z = ZS0 + 20; z < ZS1; z += 40 + r() * 90) {
      if (nearJ(z, 10) || vendSpots.some((v) => Math.sign(v) === s && Math.abs(Math.abs(v) - z) < 8)) continue;
      const n = 3 + Math.floor(r() * 12);
      for (let i = 0; i < n; i++) bike(S.f + s * 0.95, z + i * 0.6 + (r() - 0.5) * 0.1, (s > 0 ? Math.PI / 2 : -Math.PI / 2) + 0.35 + (r() - 0.5) * 0.2);
      z += n * 0.6;
    }
    // under the viaduct by the station: a covered bicycle park (two rows facing each other)
    for (let z = -30; z < 150; z += 0.62) for (const dx of [1.6, 4.0]) {
      if (Math.abs(((z + 5) % 10 + 10) % 10 - 5) > 4.2) continue; // keep clear of the pier lines
      if (r() < 0.12) continue;
      bike(S.f - s * dx, z, (dx < 2 ? (s > 0 ? -Math.PI / 2 : Math.PI / 2) : (s > 0 ? Math.PI / 2 : -Math.PI / 2)) + (r() - 0.5) * 0.15);
    }
    // the bike park's racks and its sign
    add(merge([B(0.08, 0.3, 180, S.f - s * 2.8, yS + 0.15, 60, "#9aa0a6", METAL), B(0.25, 0.08, 180, S.f - s * 0.6, yS + 0.15, 60, "#e8c21c", FIXED)]));
  }
  {
    const m = inst(root, bicycle(), bikes.length);
    bikes.forEach((M, i) => { m.setMatrixAt(i, M); m.setColorAt(i, _c.set(bikeCols[i])); });
  }

  // ---- potted plants along the outer sidewalks (clusters, as outside the small shops and houses) ----
  {
    const pts: THREE.Matrix4[] = [], cs: string[] = [];
    for (const s of [1, -1] as const) {
      const S = SIDE(s);
      for (let z = ZS0 + 10; z < ZS1; z += 25 + r() * 60) {
        if (nearJ(z, 6)) continue; const n = 1 + Math.floor(r() * 5);
        for (let i = 0; i < n; i++) { _o.position.set(S.b1 - s * (0.3 + r() * 0.25), yS + 0.15, z + i * 0.55); const k = 0.7 + r() * 0.8; _o.scale.set(k, k * (0.8 + r() * 0.6), k); _o.rotation.set(0, r() * 6, 0); _o.updateMatrix(); pts.push(_o.matrix.clone()); cs.push(["#a65a36", "#b86b42", "#e8e6e0", "#3a5f8a", "#6b6f72", "#8a4a2a"][Math.floor(r() * 6)]); }
      }
      // a few by the vending machines
      for (const v of vendSpots) if (Math.sign(v) === s && r() < 0.4) { _o.position.set(S.f + s * 0.4, yS + 0.15, Math.abs(v) - 2.6); _o.scale.setScalar(1); _o.updateMatrix(); pts.push(_o.matrix.clone()); cs.push("#b86b42"); }
    }
    const m = inst(root, plant(), pts.length); pts.forEach((M, i) => { m.setMatrixAt(i, M); m.setColorAt(i, _c.set(cs[i])); });
  }

  // ---- the expressway (Shuto style) ----
  {
    const X = XW.x, Yd = XW.y, hw = XW.hw, girderM = new THREE.MeshStandardMaterial({ color: "#8fa39a", roughness: 0.55, metalness: 0.25 });
    for (let z0 = ZA; z0 < ZB; z0 += 200) {
      const L = 200, zm = z0 + L / 2;
      const slab = new THREE.BoxGeometry(hw * 2, 0.32, L); slab.translate(X, Yd - 0.16, zm); worldUV(slab, 3); add(slab, concDark, { cast: true });
      for (const gx of [-6.6, -2.2, 2.2, 6.6]) { const g = new THREE.BoxGeometry(0.9, 1.75, L); g.translate(X + gx, Yd - 0.32 - 0.875, zm); add(g, girderM); }
      for (const s of [-1, 1]) {
        // parapet (concrete, outer face with a drip line) and the sound wall panels on H posts
        const p = new THREE.BoxGeometry(0.45, 1.15, L); p.translate(X + s * (hw - 0.225), Yd + 0.575, zm); worldUV(p, 2.5); add(p, conc);
        const f = new THREE.BoxGeometry(0.3, 1.1, L); f.translate(X + s * (hw - 0.05), Yd - 0.85, zm); worldUV(f, 2.5); add(f, conc);
        add(B(0.06, 1.35, L, X + s * (hw - 0.3), Yd + 1.15, zm, "#cdd3d3", MATTE));
        add(B(0.08, 0.1, L, X + s * (hw - 0.3), Yd + 2.5, zm, "#8b9095", METAL));
        const posts: THREE.BufferGeometry[] = []; for (let z = z0; z < z0 + L; z += 4) posts.push(B(0.16, 1.45, 0.16, X + s * (hw - 0.22), Yd + 1.15, z, "#8b9095", METAL)); add(merge(posts));
      }
      // median barrier
      const mb = new THREE.BoxGeometry(0.6, 0.85, L); mb.translate(X, Yd + 0.425, zm); worldUV(mb, 2.5); add(mb, conc);
    }
    // road surface (asphalt at deck height, in 200 m pieces)
    for (let z = ZA; z < ZB; z += 200) for (const s of [-1, 1]) {
      const xa = s < 0 ? X - hw + 0.45 : X + 0.3, xb = s < 0 ? X - 0.3 : X + hw - 0.45;
      asphalt(xa, xb, z, z + 200, [2.6, 6.0].flatMap((d) => [X + s * d - 0.75, X + s * d + 0.75]), Yd + 0.002);
    }
    // lane paint on the deck
    for (let z = ZA; z < ZB; z += 400) for (const s of [-1, 1]) {
      const zm = z + 200;
      const ln = (x: number, w: number, L: number, zc: number) => { const g = new THREE.PlaneGeometry(w, L); g.rotateX(-Math.PI / 2); g.translate(x, Yd + 0.012, zc); add(g, lineM, { cast: false }); };
      ln(X + s * 0.75, 0.15, 400, zm); ln(X + s * (hw - 0.95), 0.2, 400, zm);
      for (let zz = z; zz < z + 400; zz += 20) ln(X + s * 4.45, 0.15, 8, zz + 4);
    }
    // piers: concrete column + cap beam every 40 m (shifted off the junctions), drain pipes
    for (let z = ZA + 20; z < ZB; z += 40) {
      let pz = z; const j = JN.find((q) => Math.abs(pz - q.z) < q.w / 2 + 3); if (j) pz = j.z + Math.sign(pz - j.z || 1) * (j.w / 2 + 3);
      const col = new THREE.BoxGeometry(2.2, Yd - 2.4 - yS, 2.2); col.translate(X, (yS + Yd - 2.4) / 2, pz); worldUV(col, 2.5); add(col, conc);
      const cap = new THREE.BoxGeometry(hw * 2 - 1.2, 1.7, 2.4); const cp = cap.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < cp.count; i++) if (cp.getY(i) < 0 && Math.abs(cp.getX(i)) > 2) cp.setY(i, cp.getY(i) + (Math.abs(cp.getX(i)) - 2) * 0.12);
      cap.computeVertexNormals(); cap.translate(X, Yd - 0.32 - 1.75 - 0.85, pz); worldUV(cap, 2.5); add(cap, conc);
      add(merge([C(0.1, 0.1, Yd - 2.5 - yS, X + 1.16, yS, pz + 0.6, "#6f7479", FIXED, 6), C(0.2, 0.25, 0.3, X, yS + 0.15, pz, "#7a7d80", MATTE, 8)]));
      { // a lamp post on the median every 40 m
        add(merge([C(0.08, 0.12, 7.5, X, Yd + 0.85, pz, "#9aa0a5", FIXED, 8), Rd(V(X, Yd + 8.2, pz), V(X + 2.0, Yd + 8.6, pz), 0.05, "#9aa0a5", FIXED, 6), Rd(V(X, Yd + 8.2, pz), V(X - 2.0, Yd + 8.6, pz), 0.05, "#9aa0a5", FIXED, 6), B(0.7, 0.14, 0.32, X + 2.2, Yd + 8.5, pz, "#8a8f94", FIXED), B(0.7, 0.14, 0.32, X - 2.2, Yd + 8.5, pz, "#8a8f94", FIXED)]));
      }
    }
    // green direction signs on gantries, both carriageways
    [-900, -520, -180, 260, 700].forEach((gz, k) => {
      const dir = k % 2 === 0 ? 1 : -1, xs = X + dir * 4.5, zf = gz;
      add(merge([
        B(0.4, 7.5, 0.4, X + dir * (hw - 0.2), Yd, zf, "#8b9095", FIXED), B(0.4, 7.5, 0.4, X + dir * 0.6, Yd + 0.85, zf, "#8b9095", FIXED),
        B(hw - 0.4, 0.5, 0.5, X + dir * (hw / 2 + 0.2), Yd + 6.6, zf, "#8b9095", FIXED),
        B(6.6, 3.0, 0.12, xs, Yd + 3.9, zf - dir * 0.35, "#4d5357", FIXED),
      ]));
      add(face(6.4, 2.8, at.xsig[k % 3], xs, Yd + 4.0, zf - dir * 0.42, dir > 0 ? Math.PI : 0), signM, { cast: false });
      add(face(0.9, 0.9, at.route, X + dir * (hw - 0.2), Yd + 2.5, zf - dir * 0.22, dir > 0 ? Math.PI : 0), signM, { cast: false });
    });
  }

  // ---- the second commuter line: rigid-frame viaduct, ballast + rails, portal catenary ----
  {
    const xm = (L2.x0 + L2.x1) / 2, wd = L2.x1 - L2.x0, SB = L2.bed - 0.95;
    const slM = new THREE.MeshStandardMaterial({ map: sleeperTex(), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    const ballM = realM("gravel_stones", [0.2, 0.19, 0.18], { rough: 1, nScale: 1.2 });
    for (let z0 = ZA; z0 < ZB; z0 += 200) {
      const L = 200, zm = z0 + L / 2;
      const slab = new THREE.BoxGeometry(wd, 0.85, L); slab.translate(xm, SB + 0.425, zm); worldUV(slab, 3); add(slab, conc);
      for (const s of [-1, 1]) { const w = new THREE.BoxGeometry(0.25, 1.35, L); w.translate(s > 0 ? L2.x1 - 0.125 : L2.x0 + 0.125, L2.bed - 0.4 + 0.675, zm); worldUV(w, 2.5); add(w, conc); }
      const b = new THREE.BoxGeometry(wd - 0.5, 0.1, L); b.translate(xm, L2.bed - 0.05, zm); worldUV(b, 2.2); add(b, ballM, { cast: false });
      const rails: THREE.BufferGeometry[] = [];
      for (const tx of L2.t) for (const d of [-0.5335, 0.5335]) rails.push(B(0.065, 0.15, L, tx + d, L2.rail - 0.15, zm, "#5f564e", METAL));
      for (const tx of L2.t) { const t = new THREE.PlaneGeometry(2.2, L); t.rotateX(-Math.PI / 2); t.translate(tx, L2.bed + 0.004, zm); const uv = t.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * L) / 0.6); add(t, slM, { cast: false }); }
      add(merge(rails), K, { cast: false });
    }
    for (let z = ZA + 5; z < ZB; z += 10) {
      const P: THREE.BufferGeometry[] = [];
      for (const x of [L2.x0 + 0.6, L2.x1 - 0.6]) { const c = new THREE.BoxGeometry(0.85, SB - yS, 0.85); c.translate(x, (yS + SB) / 2, z); worldUV(c, 2.5); P.push(c); }
      const tb = new THREE.BoxGeometry(wd - 0.6, 0.6, 0.7); tb.translate(xm, SB - 0.3, z); worldUV(tb, 2.5); P.push(tb);
      add(mergeGeometries(P.map((g) => { g.deleteAttribute("color"); return g; }))!, conc);
    }
    for (let z = ZA + 30; z < ZB; z += 50) {
      const top = L2.rail + 6.0;
      add(merge([
        B(0.3, top - L2.bed, 0.25, L2.x0 + 0.45, L2.bed, z, "#9aa0a3", METAL), B(0.3, top - L2.bed, 0.25, L2.x1 - 0.45, L2.bed, z, "#9aa0a3", METAL),
        B(wd - 0.6, 0.35, 0.3, xm, top - 0.5, z, "#9aa0a3", METAL),
        ...L2.t.flatMap((tx) => [C(0.045, 0.045, 0.3, tx, top - 1.0, z, "#6e4634", FIXED, 6), Rd(V(tx, top - 0.7, z), V(tx, L2.rail + 5.3, z), 0.015, "#55585b", METAL, 4)]),
      ]));
    }
    for (const tx of L2.t) for (const [y, rad] of [[L2.rail + 5.0, 0.008], [L2.rail + 5.6, 0.01]] as const) {
      const g = new THREE.CylinderGeometry(rad, rad, ZL, 4, 1, true); g.rotateX(Math.PI / 2); g.translate(tx, y, 0); wires.push(g);
    }
  }

  // wires: one mesh, no ink, no shadows
  for (let k = 0; k < wires.length; k += 400) { const g = mergeGeometries(wires.slice(k, k + 400).map((w) => { w.deleteAttribute("uv"); return w; }))!; const m = new THREE.Mesh(g, wireM); m.layers.set(NOINK); m.castShadow = false; root.add(m); }

  const st = bake.flush(root);

  // ---- moving traffic ----
  const types = {
    taxi: { g: sedan(true), len: 4.7, cols: ["#121314", "#121314", "#1b2340", "#1b2340", "#e3bb2a", "#e07a28", "#2f7a4a", "#efe3c0", "#f2f2ee"] },
    sedan: { g: sedan(false), len: 4.7, cols: ["#f2f2f0", "#f2f2f0", "#e8e6df", "#b8bcc0", "#7d8186", "#151618", "#151618", "#1f2a44", "#5a1f22"] },
    kei: { g: keiCar(), len: 3.4, cols: ["#f2f2f0", "#e8e6df", "#b8bcc0", "#151618", "#d9c9a8", "#9fb8c8", "#c4d0b0", "#e9b8b0"] },
    keitruck: { g: keiTruck(), len: 3.4, cols: ["#f3f3ef", "#f3f3ef", "#f3f3ef", "#b8bcc0"] },
    van: { g: van(), len: 4.7, cols: ["#f4f4f1", "#f4f4f1", "#ececea", "#b8bcc0"] },
    bus: { g: bus(), len: 10.5, cols: ["#f1f1ea", "#eef0ec"] },
    truck: { g: truck(), len: 7.9, cols: ["#f2f2ee", "#2a4f8a", "#f2f2ee", "#3a7a4a", "#d0d4d6"] },
  };
  type TK = keyof typeof types;
  const plan: { t: TK; x: number; y: number; z0: number; v: number; dir: 1 | -1; col: string }[] = [];
  const lane = (x: number, y: number, dir: 1 | -1, v: number, mix: [TK, number][], gapMin: number, gapMean: number) => {
    const tot = mix.reduce((a, [, w]) => a + w, 0);
    let z = ZA + r() * 30;
    while (z < ZB - 20) {
      let u = r() * tot, t: TK = mix[0][0]; for (const [k, w] of mix) { if ((u -= w) <= 0) { t = k; break; } }
      const T = types[t]; plan.push({ t, x: x + (r() - 0.5) * 0.25, y, z0: z + T.len / 2, v, dir, col: T.cols[Math.floor(r() * T.cols.length)] });
      z += T.len + gapMin - Math.log(1 - r() * 0.98) * gapMean;
    }
  };
  const streetMix: [TK, number][] = [["taxi", 4], ["sedan", 4], ["kei", 3], ["keitruck", 1.2], ["van", 1.8], ["bus", 0.5], ["truck", 0.3]];
  for (const s of [1, -1] as const) {
    const S = SIDE(s);
    lane(S.xc + 1.75, yS + 0.035, 1, 9.5 + r() * 2, streetMix, 7, 26);
    lane(S.xc - 1.75, yS + 0.035, -1, 9 + r() * 2, streetMix, 7, 26);
  }
  lane(-51.4, yS + 0.035, 1, 11, streetMix, 7, 30); lane(-58.6, yS + 0.035, -1, 10.5, streetMix, 7, 30);
  const xwMix: [TK, number][] = [["sedan", 5], ["taxi", 2], ["kei", 1.5], ["van", 2], ["truck", 2.5], ["bus", 0.4], ["keitruck", 0.3]];
  for (const [dx, v] of [[2.6, 19], [6.0, 16.5]] as const) { lane(XW.x + dx, XW.y, 1, v, xwMix, 12, 40); lane(XW.x - dx, XW.y, -1, v + 0.8, xwMix, 12, 40); }
  for (const t of Object.keys(types) as TK[]) {
    const list = plan.filter((p) => p.t === t); if (!list.length) continue;
    const m = inst(root, types[t].g, list.length);
    list.forEach((p, i) => { m.setColorAt(i, _c.set(p.col)); MOVERS.push({ mesh: m, i, x: p.x, y: p.y, z0: p.z0, v: p.v, dir: p.dir }); });
  }

  // ---- pedestrians on the sidewalks ----
  {
    const peds: { x: number; z0: number; v: number; dir: 1 | -1; col: string }[] = [];
    const PC = ["#1e2330", "#23262b", "#f0f0ec", "#e8e4da", "#3a4250", "#6b5a48", "#c8b89a", "#2a2a2a", "#8a9aa8", "#7a2a2a", "#f0f0ec"];
    const walk = (x0: number, x1: number, n: number) => { for (let i = 0; i < n; i++) peds.push({ x: x0 + (x1 - x0) * (0.2 + r() * 0.6), z0: ZA + r() * ZL, v: 1.0 + r() * 0.6, dir: r() < 0.5 ? 1 : -1, col: PC[Math.floor(r() * PC.length)] }); };
    for (const s of [1, -1] as const) { const S = SIDE(s); walk(S.f + s * 1.4, S.a1 - s * 0.6, 60); walk(S.r1 + s * 0.6, S.b1 - s * 0.7, 40); }
    walk(UX.s0, UX.x0, 20); walk(UX.x1, UX.s1, 20);
    const m = inst(root, pedestrian(), peds.length);
    peds.forEach((p, i) => { m.setColorAt(i, _c.set(p.col)); MOVERS.push({ mesh: m, i, x: p.x, y: yS + 0.15, z0: p.z0, v: p.v, dir: p.dir }); });
  }

  // ---- commuter trains on the second line: 10 cars, three each way ----
  {
    const stripeC = "#0d8f86", pinC = "#9ccc3c", CARS = 10, runs: { x: number; z0: number; v: number; dir: 1 | -1 }[] = [];
    for (let k = 0; k < 3; k++) { runs.push({ x: L2.t[1], z0: -620 + k * (ZL / 3), v: 19, dir: 1 }); runs.push({ x: L2.t[0], z0: 420 + k * (ZL / 3), v: 20.5, dir: -1 }); }
    const cars = inst(root, commuterCar(stripeC, pinC), runs.length * CARS), cabs = inst(root, cabFace(stripeC), runs.length * 2);
    runs.forEach((q, k) => {
      for (let c = 0; c < CARS; c++) cars.setColorAt(k * CARS + c, _c.set("#d3d7da"));
      for (let c = 0; c < 2; c++) cabs.setColorAt(k * 2 + c, _c.set("#d3d7da"));
      TRAINS.push({ mesh: cars, cab: cabs, i0: k * CARS, c0: k * 2, x: q.x, z0: q.z0, v: q.v, dir: q.dir, cars: CARS });
    });
  }
  update(0);
  console.log(`life: static ${st.calls} meshes / ${st.verts} verts, ${MOVERS.length} movers, ${TRAINS.length} trains, ${wires.length} wires, ${JN.length} junctions`);
}

/** move the traffic, the pedestrians and the commuter trains to film time t (seconds) */
export function update(t: number) {
  const dirty = new Set<THREE.InstancedMesh>();
  for (const m of MOVERS) {
    _o.position.set(m.x, m.y, wrapZ(m.z0 + m.dir * m.v * t)); _o.rotation.set(0, m.dir > 0 ? 0 : Math.PI, 0); _o.scale.setScalar(1); _o.updateMatrix();
    m.mesh.setMatrixAt(m.i, _o.matrix); dirty.add(m.mesh);
  }
  for (const q of TRAINS) {
    const head = q.z0 + q.dir * q.v * t, ry = q.dir > 0 ? 0 : Math.PI;
    for (let c = 0; c < q.cars; c++) {
      _o.position.set(q.x, L2.rail, wrapZ(head - q.dir * (10 + 20 * c))); _o.rotation.set(0, ry, 0); _o.updateMatrix(); q.mesh.setMatrixAt(q.i0 + c, _o.matrix);
    }
    _o.position.set(q.x, L2.rail, wrapZ(head - q.dir * 0.25)); _o.rotation.set(0, ry, 0); _o.updateMatrix(); q.cab.setMatrixAt(q.c0, _o.matrix);
    _o.position.set(q.x, L2.rail, wrapZ(head - q.dir * (20 * q.cars - 0.25))); _o.rotation.set(0, ry + Math.PI, 0); _o.updateMatrix(); q.cab.setMatrixAt(q.c0 + 1, _o.matrix);
    dirty.add(q.mesh); dirty.add(q.cab);
  }
  for (const m of dirty) m.instanceMatrix.needsUpdate = true;
}
