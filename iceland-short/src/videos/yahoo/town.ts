// The toy-town kit in the reference look: clean saturated Lambert colours, white trims, warm lit windows with shutters
// and flower boxes, hip / gable tile roofs, a town hall with portico + clock tower + big logo sign, lamp posts with
// glowing lanterns, low-poly round trees, benches, planters, a fountain, coloured string lights, billboards and dark
// sign boards with glowing yellow text, thick flat cartoon clouds, and the painted ground (tiles, cobbles, grass).
import * as THREE from "three";
import { ctex, rng } from "../whitedeath/paint";
import { drawLogo, drawBannerLogo, FONT, rr, LogoName } from "./logos";

type V3 = [number, number, number];
const mats = new Map<string, THREE.Material>();
export const lam = (col: string, o: { emissive?: string; ei?: number; map?: THREE.Texture; side?: THREE.Side; flat?: boolean } = {}) => {
  const k = `${col}|${o.emissive ?? ""}|${o.ei ?? 0}|${o.map?.uuid ?? ""}|${o.side ?? 0}|${o.flat ? 1 : 0}`;
  let m = mats.get(k);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color: col, emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 0, map: o.map ?? null, side: o.side ?? THREE.FrontSide, flatShading: !!o.flat });
    mats.set(k, m);
  }
  return m;
};
const asMat = (m: string | THREE.Material) => (typeof m === "string" ? lam(m) : m);
export const mesh = (g: THREE.BufferGeometry, m: string | THREE.Material | THREE.Material[], cast = true) => {
  const o = new THREE.Mesh(g, Array.isArray(m) ? m : asMat(m)); o.castShadow = cast; o.receiveShadow = true; return o;
};
/** box with its BOTTOM at y */
export const box = (p: THREE.Object3D, w: number, h: number, d: number, m: string | THREE.Material, x = 0, y = 0, z = 0, cast = true) => {
  const o = mesh(new THREE.BoxGeometry(w, h, d), m, cast); o.position.set(x, y + h / 2, z); p.add(o); return o;
};
export const cyl = (p: THREE.Object3D, r0: number, r1: number, h: number, m: string | THREE.Material, x = 0, y = 0, z = 0, seg = 20) => {
  const o = mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y + h / 2, z); p.add(o); return o;
};
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** a sign face: Lambert + the same texture as emissive so it reads bright like the reference signs */
export const signMat = (t: THREE.Texture, glow = 0.35) => new THREE.MeshLambertMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: glow });
export const panel = (p: THREE.Object3D, w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, glow = 0.35, ry = 0) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(t, glow)); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = false; p.add(o); return o;
};

// ---------------- textures ----------------
export const TEX = {
  /** decorative plaza paving: a terracotta diamond lattice on sandstone, gold rosettes at the centres */
  ornate: () => ctex("y_ornate", 1024, 1024, (g, r) => {
    g.fillStyle = "#e6cfae"; g.fillRect(0, 0, 1024, 1024);
    const C = 256;
    for (let j = -1; j <= 4; j++) for (let i = -1; i <= 4; i++) {
      const cx = i * C + C / 2, cy = j * C + C / 2, alt = (i + j) % 2 === 0;
      g.fillStyle = alt ? "#efdcbf" : "#dcbb92"; g.beginPath(); g.moveTo(cx, cy - C / 2 + 10); g.lineTo(cx + C / 2 - 10, cy); g.lineTo(cx, cy + C / 2 - 10); g.lineTo(cx - C / 2 + 10, cy); g.closePath(); g.fill();
      g.strokeStyle = "#a9533a"; g.lineWidth = 9; g.beginPath(); g.moveTo(cx, cy - C / 2 + 22); g.lineTo(cx + C / 2 - 22, cy); g.lineTo(cx, cy + C / 2 - 22); g.lineTo(cx - C / 2 + 22, cy); g.closePath(); g.stroke();
      // rosette
      const pr = alt ? 46 : 34;
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; g.fillStyle = k % 2 ? "#c98a2e" : "#e0aa44"; g.beginPath(); g.ellipse(cx + Math.cos(a) * pr * 0.55, cy + Math.sin(a) * pr * 0.55, pr * 0.42, pr * 0.2, a, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = "#a9533a"; g.beginPath(); g.arc(cx, cy, pr * 0.28, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f3d27a"; g.beginPath(); g.arc(cx, cy, pr * 0.12, 0, Math.PI * 2); g.fill();
    }
    // corner dots where the diamonds meet + faint wear
    for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) { g.fillStyle = "#8a3f2c"; g.beginPath(); g.arc(i * C, j * C, 16, 0, Math.PI * 2); g.fill(); g.fillStyle = "#e0aa44"; g.beginPath(); g.arc(i * C, j * C, 7, 0, Math.PI * 2); g.fill(); }
    for (let k = 0; k < 1400; k++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(60,30,10,0.05)"; g.fillRect(r() * 1024, r() * 1024, 4, 4); }
  }),
  /** casino-style carpet: wine red, gold lattice, cream flowers */
  carpet: () => ctex("y_carpet", 1024, 1024, (g) => {
    g.fillStyle = "#7c1f2c"; g.fillRect(0, 0, 1024, 1024);
    const C = 128;
    g.strokeStyle = "#d9a441"; g.lineWidth = 6;
    for (let k = -8; k <= 16; k++) { g.beginPath(); g.moveTo(k * C, 0); g.lineTo(k * C + 1024, 1024); g.stroke(); g.beginPath(); g.moveTo(k * C, 1024); g.lineTo(k * C + 1024, 0); g.stroke(); }
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const cx = i * C + C / 2, cy = j * C;
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; g.fillStyle = "#f0d48a"; g.beginPath(); g.ellipse(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13, 12, 7, a, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = "#3a8a5a"; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#a83444"; g.beginPath(); g.arc(i * C, j * C + C / 2, 9, 0, Math.PI * 2); g.fill();
    }
  }),
  /** damask-ish wallpaper: deep purple, gold diamonds + fleurs */
  paper: () => ctex("y_paper", 512, 512, (g) => {
    g.fillStyle = "#4b2170"; g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 4; k++) { g.fillStyle = "rgba(255,255,255,0.035)"; g.fillRect(k * 128 + 58, 0, 12, 512); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const cx = i * 128 + (j % 2) * 64 + 32, cy = j * 128 + 64;
      g.fillStyle = "#d9a441"; g.beginPath(); g.moveTo(cx, cy - 34); g.lineTo(cx + 16, cy); g.lineTo(cx, cy + 34); g.lineTo(cx - 16, cy); g.closePath(); g.fill();
      g.fillStyle = "#4b2170"; g.beginPath(); g.moveTo(cx, cy - 20); g.lineTo(cx + 8, cy); g.lineTo(cx, cy + 20); g.lineTo(cx - 8, cy); g.closePath(); g.fill();
      g.fillStyle = "#e9be5a"; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(cx + sx * 22, cy - 10, 9, 4, sx * 0.7, 0, Math.PI * 2); g.fill(); }
    }
  }),
  tiles: () => ctex("y_tiles", 1024, 1024, (g, r) => {
    g.fillStyle = "#c9bba5"; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const v = Math.floor(r() * 3), cols = ["#e7ddcc", "#e2d7c4", "#ebe2d3"];
      g.fillStyle = cols[v]; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
      g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 8);
    }
  }),
  slabs: () => ctex("y_slabs", 1024, 1024, (g, r) => {
    g.fillStyle = "#b9b5ad"; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 214 + Math.floor(r() * 10); g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(i * 256 + 4, j * 256 + 4, 248, 248); }
  }),
  cobble: () => ctex("y_cobble", 1024, 1024, (g, r) => {
    g.fillStyle = "#5f5a53"; g.fillRect(0, 0, 1024, 1024);
    const n = 9, s = 1024 / n;
    for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) {
      const x = i * s + (j % 2) * s * 0.5, y = j * s, v = Math.floor(r() * 4), cols = ["#a39d93", "#ada79c", "#98928a", "#b3ada2"];
      rr(g, x + 6, y + 6, s - 12, s - 12, s * 0.28); g.fillStyle = cols[v]; g.fill();
      rr(g, x + 12, y + 10, s - 30, (s - 12) * 0.35, s * 0.2); g.fillStyle = "rgba(255,255,255,0.12)"; g.fill();
    }
  }),
  grass: () => ctex("y_grass", 512, 512, (g, r) => {
    g.fillStyle = "#4fb33d"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,210,90,0.35)" : "rgba(40,120,40,0.3)"; g.fillRect(r() * 512, r() * 512, 2, 5 + r() * 5); }
  }),
  asphalt: () => ctex("y_asph", 512, 512, (g, r) => {
    g.fillStyle = "#57535c"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3000; i++) { const v = 70 + Math.floor(r() * 30); g.fillStyle = `rgba(${v},${v},${v + 6},0.5)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  }),
  roof: (col: string) => ctex("y_roof" + col, 512, 512, (g) => {
    g.fillStyle = col; g.fillRect(0, 0, 512, 512);
    const dk = shade(col, 0.72), lt = shade(col, 1.12);
    for (let j = 0; j < 16; j++) {
      g.fillStyle = lt; g.fillRect(0, j * 32, 512, 6);
      g.fillStyle = dk; g.fillRect(0, j * 32 + 28, 512, 4);
      for (let i = 0; i < 9; i++) g.fillRect(i * 64 + (j % 2) * 32, j * 32 + 6, 3, 22);
    }
  }),
  shutter: (col: string) => ctex("y_shut" + col, 128, 256, (g) => {
    g.fillStyle = col; g.fillRect(0, 0, 128, 256);
    g.fillStyle = shade(col, 0.8); for (let j = 0; j < 16; j++) g.fillRect(10, 14 + j * 14, 108, 4);
    g.strokeStyle = shade(col, 0.6); g.lineWidth = 6; g.strokeRect(3, 3, 122, 250);
  }),
  stripes: (a: string, b: string) => ctex("y_str" + a + b, 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 64); } }),
  brick: () => ctex("y_brick", 512, 512, (g, r) => {
    g.fillStyle = "#d9cfc4"; g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const v = Math.floor(r() * 3), c = ["#b5473a", "#a8402f", "#bf5243"][v]; g.fillStyle = c; g.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26); }
  }),
  glass: () => ctex("y_glass", 512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, "#9fd2f2"); gr.addColorStop(1, "#4d8fc4");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#eef3f6"; for (let i = 0; i <= 4; i++) g.fillRect(i * 128 - 6, 0, 12, 512); for (let j = 0; j <= 4; j++) g.fillRect(0, j * 128 - 5, 512, 10);
    g.fillStyle = "rgba(255,255,255,0.25)"; g.beginPath(); g.moveTo(40, 0); g.lineTo(160, 0); g.lineTo(0, 300); g.lineTo(0, 120); g.closePath(); g.fill();
  }),
};
export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k >= 1 ? c + (255 - c) * (k - 1) : c * k)));
  return "#" + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
}
export const repTex = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.needsUpdate = true; return c; };

/** flat ground patch (x, z centre, w x d metres) with a texture tiled every `tile` metres */
export function patch(p: THREE.Object3D, t: THREE.Texture, x: number, z: number, w: number, d: number, tile: number, y = 0, col = "#ffffff") {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: col, map: repTex(t, w / tile, d / tile) }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; p.add(m); return m;
}

// ---------------- windows, doors, roofs ----------------
export type WinOpts = { lit?: boolean; shutter?: string; flowers?: boolean; frame?: string; panes?: 2 | 4 };
const FLOWER = ["#ff5a5a", "#ffd23f", "#ff8ad8", "#ffffff", "#ff7b2e"];
/** a window on a wall facing +z (origin = window centre on the wall plane) */
export function windowW(w: number, h: number, o: WinOpts = {}, seed = 1) {
  const g = new THREE.Group(), fr = o.frame ?? "#ffffff", f = 0.08;
  const glass = o.lit ? lam("#f8e7a2", { emissive: "#f3cf72", ei: 0.75 }) : lam("#2d3846");
  box(g, w, h, 0.04, glass, 0, -h / 2, 0.0, false);
  box(g, w + 2 * f, f, 0.12, fr, 0, h / 2, 0.02); box(g, w + 2 * f, f, 0.12, fr, 0, -h / 2 - f, 0.02);
  box(g, f, h, 0.12, fr, -w / 2 - f / 2, -h / 2, 0.02); box(g, f, h, 0.12, fr, w / 2 + f / 2, -h / 2, 0.02);
  box(g, 0.05, h, 0.08, fr, 0, -h / 2, 0.02, false);
  if ((o.panes ?? 4) === 4) box(g, w, 0.05, 0.08, fr, 0, -0.025 + h * 0.08, 0.02, false);
  box(g, w + 0.3, 0.07, 0.22, fr, 0, -h / 2 - f - 0.07, 0.06);
  if (o.shutter) {
    const sm = lam("#ffffff", { map: TEX.shutter(o.shutter) });
    for (const s of [-1, 1]) box(g, w * 0.52, h + 0.1, 0.05, sm, s * (w / 2 + f + w * 0.27), -h / 2 - 0.05, 0.03);
  }
  if (o.flowers) {
    const fy = -h / 2 - f - 0.36;
    box(g, w + 0.25, 0.24, 0.26, "#f7f5ee", 0, fy, 0.16);
    const r = rng(seed * 17 + 3), sg = new THREE.SphereGeometry(0.075, 10, 8);
    for (let i = 0; i < 6; i++) {
      const fl = mesh(sg, lam(FLOWER[Math.floor(r() * FLOWER.length)]), false); fl.position.set(-w / 2 + (i + 0.5) * (w / 6), fy + 0.3, 0.16 + (r() - 0.5) * 0.08); g.add(fl);
      const lf = mesh(sg, lam("#3f9a37"), false); lf.scale.setScalar(0.8); lf.position.set(-w / 2 + (i + 0.9) * (w / 6), fy + 0.25, 0.1); g.add(lf);
    }
  }
  return g;
}
export function door(w: number, h: number, col: string, frame = "#ffffff") {
  const g = new THREE.Group();
  box(g, w, h, 0.08, col, 0, 0, 0.02);
  const f = 0.1; box(g, w + 2 * f, f, 0.14, frame, 0, h, 0.02); box(g, f, h, 0.14, frame, -w / 2 - f / 2, 0, 0.02); box(g, f, h, 0.14, frame, w / 2 + f / 2, 0, 0.02);
  for (const y of [0.25, 0.62]) box(g, w * 0.7, h * 0.26, 0.03, shade(col, 0.85), 0, h * y, 0.07, false);
  const k = mesh(new THREE.SphereGeometry(0.05, 10, 8), lam("#e8c04a")); k.position.set(w * 0.32, h * 0.48, 0.1); g.add(k);
  return g;
}
/** hip roof over a w x d footprint (eaves at y = 0), ridge along the longer side; tiled texture runs up each slope */
export function hipRoof(w: number, d: number, h: number, col: string, over = 0.35) {
  const W = w / 2 + over, D = d / 2 + over, along = W >= D, r = along ? W - D : D - W;
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const c = [P(-W, 0, D), P(W, 0, D), P(W, 0, -D), P(-W, 0, -D)];
  const t0 = along ? P(-r, h, 0) : P(0, h, D - (D - r)), t1 = along ? P(r, h, 0) : P(0, h, -(D - (D - r)));
  const ra = along ? [t0, t1] : [P(0, h, r), P(0, h, -r)];
  const faces: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3 | null][] = along
    ? [[c[0], c[1], ra[1], ra[0]], [c[2], c[3], ra[0], ra[1]], [c[1], c[2], ra[1], null], [c[3], c[0], ra[0], null]]
    : [[c[0], c[1], ra[0], null], [c[2], c[3], ra[1], null], [c[1], c[2], ra[1], ra[0]], [c[3], c[0], ra[0], ra[1]]];
  void t0; void t1;
  const pos: number[] = [], uv: number[] = [];
  const S = 1.2; // metres per texture repeat
  for (const [a, b, e, f] of faces) {
    const ex = b.clone().sub(a), len = ex.length(), ux = ex.clone().normalize();
    const up = (q: THREE.Vector3) => { const v = q.clone().sub(a); return [v.dot(ux) / S, Math.hypot(v.clone().sub(ux.clone().multiplyScalar(v.dot(ux))).length()) / S]; };
    const tri = (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3) => { for (const q of [p0, p1, p2]) { pos.push(q.x, q.y, q.z); uv.push(...up(q)); } };
    if (f) { tri(a, b, e); tri(a, e, f); } else tri(a, b, e);
    void len;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const t = repTex(TEX.roof(col), 1, 1);
  const g = new THREE.Group(); g.add(mesh(geo, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })));
  box(g, w + 2 * over + 0.1, 0.16, d + 2 * over + 0.1, shade(col, 0.8), 0, -0.16, 0); // fascia
  return g;
}
/** gable roof with the ridge along x (sloped faces toward +z / -z), eaves at y = 0 */
export function gableRoof(w: number, d: number, h: number, col: string, over = 0.35) {
  const D = d / 2 + over, W = w + 2 * over, g = new THREE.Group();
  const slope = Math.hypot(D, h), ang = Math.atan2(h, D), t = repTex(TEX.roof(col), W / 1.2, slope / 1.2), m = new THREE.MeshLambertMaterial({ map: t });
  for (const s of [-1, 1]) {
    const pl = mesh(new THREE.BoxGeometry(W, 0.12, slope), m); pl.position.set(0, h / 2, s * D / 2); pl.rotation.x = s * ang; g.add(pl);
  }
  const shp = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h * (d / 2) / D)]);
  for (const s of [-1, 1]) { const gb = mesh(new THREE.ShapeGeometry(shp), "#f4f2ea"); gb.rotation.y = s * Math.PI / 2; gb.position.x = s * w / 2; g.add(gb); }
  box(g, W + 0.05, 0.14, 0.14, shade(col, 0.7), 0, h - 0.05, 0);
  return g;
}

// ---------------- buildings ----------------
export type HallOpts = { w?: number; d?: number; h?: number; wall: string; roof: string; door: string; logo: LogoName; rank?: string; trim?: string; accent?: string };
/** the town hall / company HQ (reference: cream walls, purple hip roof, white portico, big logo sign, clock tower) */
export function townHall(o: HallOpts) {
  const g = new THREE.Group(), W = o.w ?? 14, D = o.d ?? 8, H = o.h ?? 7, tr = o.trim ?? "#ffffff";
  box(g, W + 0.4, 0.45, D + 0.4, "#d9d3c9", 0, 0, 0);
  box(g, W, H - 0.45, D, o.wall, 0, 0.45, 0);
  box(g, W + 0.12, 0.16, D + 0.12, tr, 0, 3.6, 0);
  box(g, W + 0.5, 0.38, D + 0.5, tr, 0, H, 0);
  const roof = hipRoof(W + 0.2, D + 0.2, 3.0, o.roof, 0.3); roof.position.y = H + 0.38; g.add(roof);
  // windows: two floors on the front, the centre bay is the portico
  const cols = 6, bay = W / cols;
  for (let f = 0; f < 2; f++) for (let i = 0; i < cols; i++) {
    if (f === 0 && (i === 2 || i === 3)) continue;
    const wn = windowW(1.0, 1.45, { lit: true, panes: 4 }, i + f * 7); wn.position.set(-W / 2 + bay * (i + 0.5), f ? 5.35 : 2.05, D / 2 + 0.01); g.add(wn);
  }
  for (const s of [-1, 1]) for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) {
    const wn = windowW(0.95, 1.4, { lit: true }, i + 11); wn.rotation.y = s * Math.PI / 2; wn.position.set(s * (W / 2 + 0.01), f ? 5.35 : 2.05, -D / 2 + (D / 3) * (i + 0.5)); g.add(wn);
  }
  // portico: steps, 4 columns, canopy, door
  for (let k = 0; k < 3; k++) box(g, 5.6 - k * 0.3, 0.16, 1.9 - k * 0.45, "#e4e0d8", 0, 0.45 + k * 0.16 - 0.16, D / 2 + 1.1 - k * 0.2);
  const colG = new THREE.CylinderGeometry(0.26, 0.3, 3.3, 20);
  for (let i = 0; i < 4; i++) {
    const x = -2.1 + i * 1.4, c = mesh(colG, tr); c.position.set(x, 0.55 + 1.65, D / 2 + 1.55); g.add(c);
    box(g, 0.75, 0.18, 0.75, tr, x, 0.45, D / 2 + 1.55); box(g, 0.75, 0.18, 0.75, tr, x, 3.85, D / 2 + 1.55);
  }
  box(g, 6.4, 0.38, 2.5, tr, 0, 4.0, D / 2 + 1.0);
  const dr = door(1.25, 2.4, o.door, tr); dr.position.set(0, 0.45, D / 2 + 0.01); g.add(dr);
  // the big logo sign over the portico
  const sw = 8.2, sh = 2.1;
  box(g, sw + 0.3, sh + 0.3, 0.3, tr, 0, 4.5, D / 2 + 0.15);
  panel(g, sw, sh, canvasTex(1640, 420, (c) => { c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, 1640, 420); drawLogo(c, o.logo, 120, 40, 1400, 340); }), 0, 4.65 + sh / 2, D / 2 + 0.31, 0.45);
  // clock tower on the ridge
  const tw = 2.6, tH = 4.6, ty = H + 1.8;
  box(g, tw, tH, tw, o.wall, 0, ty, 0);
  box(g, tw + 0.3, 0.25, tw + 0.3, tr, 0, ty + tH, 0); box(g, tw + 0.2, 0.2, tw + 0.2, tr, 0, ty + 1.6, 0);
  const tr2 = new THREE.Mesh(new THREE.ConeGeometry((tw + 0.5) * 0.72, 1.7, 4), new THREE.MeshLambertMaterial({ map: repTex(TEX.roof(o.roof), 2, 2) }));
  tr2.rotation.y = Math.PI / 4; tr2.position.y = ty + tH + 0.25 + 0.85; tr2.castShadow = true; g.add(tr2);
  const clock = canvasTex(512, 512, (c) => {
    c.fillStyle = "#fbfaf4"; c.beginPath(); c.arc(256, 256, 250, 0, Math.PI * 2); c.fill();
    c.lineWidth = 26; c.strokeStyle = "#d9b23a"; c.stroke();
    c.fillStyle = "#3a3a3a"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.save(); c.translate(256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200); c.rotate(a); c.fillRect(-6, -20, 12, 40); c.restore(); }
    c.lineCap = "round"; c.strokeStyle = "#2a2a2a"; c.lineWidth = 16; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + 90, 256 - 60); c.stroke();
    c.lineWidth = 10; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 - 20, 256 - 170); c.stroke();
  });
  const cl = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), signMat(clock, 0.3)); cl.position.set(0, ty + tH - 1.25, tw / 2 + 0.02); g.add(cl);
  if (o.rank) {
    const rk = canvasTex(512, 384, (c) => { c.fillStyle = "#3b1d55"; c.fillRect(0, 0, 512, 384); c.lineWidth = 22; c.strokeStyle = "#e8c04a"; c.strokeRect(11, 11, 490, 362); c.font = FONT(900, 190); c.fillStyle = "#ffd84a"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o.rank!, 256, 200); });
    box(g, 1.5, 1.12, 0.1, "#2a1a3a", 0, ty + 0.25, tw / 2); panel(g, 1.36, 1.0, rk, 0, ty + 0.81, tw / 2 + 0.06, 0.7);
  }
  return g;
}

export type HouseOpts = { w?: number; d?: number; floors?: number; wall: string; roof: string; shutter: string; door: string; lit?: boolean[]; balcony?: boolean; chimney?: boolean; gable?: boolean };
export function house(o: HouseOpts, seed = 1) {
  const g = new THREE.Group(), W = o.w ?? 7, D = o.d ?? 5, F = o.floors ?? 2, fh = 3.0, H = F * fh + 0.3;
  box(g, W, H, D, o.wall, 0, 0, 0);
  box(g, W + 0.1, 0.25, D + 0.1, "#dcd8cf", 0, 0, 0);
  for (let f = 1; f < F; f++) box(g, W + 0.08, 0.12, D + 0.08, "#ffffff", 0, f * fh + 0.15, 0);
  const r = rng(seed * 7 + 1), n = Math.max(2, Math.round(W / 2.3)), bay = W / n;
  for (let f = 0; f < F; f++) for (let i = 0; i < n; i++) {
    if (f === 0 && i === Math.floor(n / 2)) { const dd = door(1.1, 2.3, o.door); dd.position.set(-W / 2 + bay * (i + 0.5), 0.25, D / 2 + 0.01); g.add(dd); continue; }
    const wn = windowW(0.95, 1.35, { lit: o.lit ? o.lit[(f * n + i) % o.lit.length] : r() < 0.35, shutter: o.shutter, flowers: f === 0 || r() < 0.6, panes: 4 }, seed * 10 + i + f * 3);
    wn.position.set(-W / 2 + bay * (i + 0.5), f * fh + 1.85, D / 2 + 0.01); g.add(wn);
  }
  if (o.balcony && F > 1) {
    const bx = -W / 2 + bay * (Math.floor(n / 2) + 0.5);
    box(g, 2.2, 0.15, 0.9, "#ffffff", bx, fh + 0.2, D / 2 + 0.45);
    for (let k = 0; k <= 8; k++) box(g, 0.05, 0.85, 0.05, "#3a3236", bx - 1.05 + k * 0.2625, fh + 0.35, D / 2 + 0.86, false);
    box(g, 2.2, 0.06, 0.06, "#3a3236", bx, fh + 1.2, D / 2 + 0.86);
  }
  const roof = o.gable === false ? hipRoof(W, D, 2.0, o.roof) : gableRoof(W, D, 2.1, o.roof); roof.position.y = H; g.add(roof);
  if (o.chimney) { box(g, 0.6, 1.6, 0.6, "#b5473a", W * 0.28, H + 0.6, -D * 0.15); box(g, 0.75, 0.15, 0.75, "#8a3329", W * 0.28, H + 2.2, -D * 0.15); }
  return g;
}

/** flat-roofed shop block (the purple blocks around the reference plaza) with a striped awning */
export function shop(o: { w: number; d: number; h: number; wall: string; trim?: string; awning?: [string, string]; lit?: boolean }, seed = 1) {
  const g = new THREE.Group(), tr = o.trim ?? "#f5e08a";
  box(g, o.w, o.h, o.d, o.wall, 0, 0, 0);
  box(g, o.w + 0.25, 0.22, o.d + 0.25, "#f4f1ea", 0, o.h, 0);
  box(g, o.w + 0.06, 0.12, o.d + 0.06, tr, 0, o.h * 0.48, 0);
  const n = Math.max(2, Math.round(o.w / 2.4));
  for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) {
    const wn = windowW(1.05, f ? 1.3 : 1.6, { lit: f === 0 || !!o.lit, panes: 2, frame: "#f7f4ea" }, seed + i); wn.position.set(-o.w / 2 + (o.w / n) * (i + 0.5), f ? o.h * 0.48 + 1.4 : 1.25, o.d / 2 + 0.01); g.add(wn);
  }
  if (o.awning) {
    const aw = mesh(new THREE.BoxGeometry(o.w * 0.9, 0.08, 1.2), new THREE.MeshLambertMaterial({ map: repTex(TEX.stripes(o.awning[0], o.awning[1]), o.w * 0.9 / 1.0, 1) }));
    aw.position.set(0, 2.55, o.d / 2 + 0.55); aw.rotation.x = 0.28; g.add(aw);
    box(g, o.w * 0.9, 0.22, 0.06, o.awning[0], 0, 2.25, o.d / 2 + 1.12);
  }
  return g;
}

/** glass office tower with a logo sign on top */
export function tower(o: { w: number; d: number; h: number; logo: LogoName; base: string }) {
  const g = new THREE.Group(), gt = TEX.glass();
  const gm = new THREE.MeshLambertMaterial({ map: repTex(gt, o.w / 4, o.h / 4), emissive: "#9fd2f2", emissiveIntensity: 0.12 });
  const gs = new THREE.MeshLambertMaterial({ map: repTex(gt, o.d / 4, o.h / 4), emissive: "#9fd2f2", emissiveIntensity: 0.12 });
  box(g, o.w + 0.4, 1.0, o.d + 0.4, o.base, 0, 0, 0);
  box(g, o.w, o.h, o.d, [gs, gs, lam(o.base), lam(o.base), gm, gm] as unknown as THREE.Material, 0, 1.0, 0);
  box(g, o.w + 0.3, 0.4, o.d + 0.3, "#e9edf1", 0, o.h + 1.0, 0);
  const st = canvasTex(1600, 400, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1600, 400); drawLogo(c, o.logo, 80, 50, 1440, 300); });
  box(g, o.w * 0.86, o.w * 0.22, 0.2, "#ffffff", 0, o.h + 1.4, o.d / 2 - 0.3);
  panel(g, o.w * 0.84, o.w * 0.21, st, 0, o.h + 1.4 + o.w * 0.11, o.d / 2 - 0.19, 0.5);
  return g;
}

// ---------------- props ----------------
export function lampPost(h = 3.2) {
  const g = new THREE.Group(), k = "#26332d";
  cyl(g, 0.16, 0.2, 0.35, k); cyl(g, 0.055, 0.065, h, k, 0, 0.35); cyl(g, 0.1, 0.1, 0.12, k, 0, h * 0.62);
  box(g, 0.9, 0.06, 0.06, k, 0, h * 0.86);
  const ly = h + 0.35;
  cyl(g, 0.17, 0.12, 0.1, k, 0, ly - 0.1);
  const lan = mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.5, 6), lam("#ffe7a8", { emissive: "#ffcf6b", ei: 1.6 }), false); lan.position.y = ly + 0.25; g.add(lan);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const b = box(g, 0.03, 0.52, 0.03, k, Math.cos(a) * 0.18, ly, Math.sin(a) * 0.18, false); b.rotation.y = -a; }
  const cap = mesh(new THREE.ConeGeometry(0.3, 0.3, 6), k); cap.position.y = ly + 0.65; g.add(cap);
  cyl(g, 0.03, 0.03, 0.15, k, 0, ly + 0.78);
  return g;
}
export function tree(seed = 1, s = 1, col = "#5cb04a") {
  const g = new THREE.Group(), r = rng(seed * 31 + 7);
  cyl(g, 0.11 * s, 0.15 * s, 1.3 * s, "#7a5235", 0, 0, 0, 8);
  const n = 3 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    // smooth round blob (indexed sphere, one gentle low-frequency bulge): no cracks, no facet lines
    const geo = new THREE.SphereGeometry(0.75 * s * (0.8 + r() * 0.45), 24, 16), p = geo.attributes.position as THREE.BufferAttribute;
    const f1 = r() * 6, f2 = r() * 6;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), L = Math.hypot(x, y, z) || 1;
      const w = 1 + 0.06 * Math.sin((x / L) * 2.2 + f1) * Math.cos((z / L) * 2.0 + f2) + 0.04 * Math.sin((y / L) * 2.5 + f2);
      p.setXYZ(k, x * w, y * w * 0.92, z * w); }
    geo.computeVertexNormals();
    const b = mesh(geo, lam(i % 2 ? col : shade(col, 0.9))), a = (i / n) * Math.PI * 2;
    b.position.set(i === 0 ? 0 : Math.cos(a) * 0.5 * s, (1.6 + (i === 0 ? 0.55 : r() * 0.4)) * s, i === 0 ? 0 : Math.sin(a) * 0.5 * s); g.add(b);
  }
  return g;
}
export function bench() {
  const g = new THREE.Group(), wd = "#a06c3c", k = "#3a2f2b";
  for (let i = 0; i < 3; i++) box(g, 1.8, 0.06, 0.14, wd, 0, 0.45, -0.18 + i * 0.17);
  for (let i = 0; i < 2; i++) { const b = box(g, 1.8, 0.14, 0.05, wd, 0, 0.62 + i * 0.2, -0.3); b.rotation.x = -0.12; }
  for (const x of [-0.75, 0.75]) { box(g, 0.08, 0.45, 0.5, k, x, 0, 0); box(g, 0.08, 0.5, 0.06, k, x, 0.45, -0.3); }
  return g;
}
export function planter(col: string, withTree = true, seed = 1) {
  const g = new THREE.Group();
  box(g, 1.3, 0.55, 1.3, col, 0, 0, 0); box(g, 1.45, 0.08, 1.45, shade(col, 1.15), 0, 0.55, 0); box(g, 1.15, 0.05, 1.15, "#5a3d2a", 0, 0.58, 0, false);
  if (withTree) { const t = tree(seed, 0.75); t.position.y = 0.6; g.add(t); }
  else { const r = rng(seed), sg = new THREE.SphereGeometry(0.1, 10, 8); for (let i = 0; i < 9; i++) { const f = mesh(sg, lam(FLOWER[Math.floor(r() * 5)]), false); f.position.set((r() - 0.5) * 0.9, 0.7, (r() - 0.5) * 0.9); g.add(f); } }
  return g;
}
export function fountain() {
  const g = new THREE.Group(), st = "#eeeae2";
  const ring = mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.55, 40, 1, true), lam(st, { side: THREE.DoubleSide })); ring.position.y = 0.275; g.add(ring);
  const lip = mesh(new THREE.TorusGeometry(2.45, 0.12, 8, 48), st); lip.rotation.x = Math.PI / 2; lip.position.y = 0.55; g.add(lip);
  const water = mesh(new THREE.CircleGeometry(2.4, 40), lam("#4fb8e8", { emissive: "#3aa0d8", ei: 0.25 }), false); water.rotation.x = -Math.PI / 2; water.position.y = 0.42; g.add(water);
  cyl(g, 0.45, 0.6, 1.4, st, 0, 0.4); cyl(g, 1.0, 0.5, 0.25, st, 0, 1.75);
  const w2 = mesh(new THREE.CircleGeometry(0.9, 30), lam("#4fb8e8", { emissive: "#3aa0d8", ei: 0.25 }), false); w2.rotation.x = -Math.PI / 2; w2.position.y = 1.98; g.add(w2);
  return g;
}
const BULBS = ["#ffd84a", "#ff6fb0", "#b06bff", "#5fe08a", "#ff8a3a", "#5ab8ff"];
/** a sagging cable of coloured bulbs between two points */
export function stringLights(a: V3, b: V3, sag = 0.6, n = 14, seed = 1) {
  const g = new THREE.Group(), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const pt = (t: number) => A.clone().lerp(B, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0));
  const pts = Array.from({ length: 17 }, (_, i) => pt(i / 16));
  const cable = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.012, 5, false), lam("#2b2b30"), false); g.add(cable);
  const sg = new THREE.SphereGeometry(0.075, 10, 8), r = rng(seed);
  for (let i = 1; i < n; i++) {
    const c = BULBS[(i + Math.floor(r() * 2)) % BULBS.length], p = pt(i / n);
    const bl = mesh(sg, lam(c, { emissive: c, ei: 1.1 }), false); bl.position.copy(p).add(new THREE.Vector3(0, -0.08, 0)); g.add(bl);
  }
  return g;
}
/** big billboard on two posts: yellow-framed dark board + content drawn by `draw` + the channel banner on top */
export function billboard(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, banner = true) {
  const g = new THREE.Group(), k = "#3b2f2b", py = 2.0;
  for (const s of [-1, 1]) box(g, 0.22, py + 0.3, 0.22, k, s * w * 0.32, 0, -0.05);
  box(g, w + 0.3, h + 0.3, 0.25, "#26232b", 0, py, -0.1);
  const W = 1600, H = Math.round((1600 * h) / w);
  panel(g, w, h, canvasTex(W, H, (c) => {
    c.fillStyle = "#1c1a22"; c.fillRect(0, 0, W, H);
    c.lineWidth = W * 0.012; c.strokeStyle = "#ffcf2e"; c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, W - c.lineWidth, H - c.lineWidth);
    draw(c, W, H);
  }), 0, py + 0.15 + h / 2 - 0.15, 0.04, 0.55);
  if (banner) {
    const bw = w * 0.46, bh = bw / 3.4;
    for (const s of [-1, 1]) box(g, 0.08, 0.5, 0.08, k, s * bw * 0.3, py + h + 0.1, -0.05);
    box(g, bw + 0.12, bh + 0.12, 0.12, "#f4f1f6", 0, py + h + 0.45, -0.05);
    panel(g, bw, bh, canvasTex(1360, 400, (c) => drawBannerLogo(c, 0, 0, 1360, 400)), 0, py + h + 0.51 + bh / 2, 0.02, 0.5);
  }
  return g;
}
/** small dark sign board with glowing text (reference "10 AGENTS", "TO DO") on two posts */
export function signBoard(w: number, h: number, lines: { t: string; col?: string; size?: number }[], post = 1.6) {
  const g = new THREE.Group(), k = "#2b2724";
  for (const s of [-1, 1]) box(g, 0.12, post + h, 0.12, k, s * (w / 2 - 0.15), 0, -0.04);
  box(g, w + 0.16, h + 0.16, 0.12, "#e9e4da", 0, post - 0.08, -0.02);
  const W = 1200, H = Math.round((1200 * h) / w);
  panel(g, w, h, canvasTex(W, H, (c) => {
    c.fillStyle = "#1f3a2b"; c.fillRect(0, 0, W, H);
    const tot = lines.reduce((a, l) => a + (l.size ?? 0.36) * H, 0); let y = (H - tot) / 2;
    for (const l of lines) { const fs = (l.size ?? 0.36) * H; c.font = FONT(900, fs * 0.86); c.fillStyle = l.col ?? "#ffd84a"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(l.t, W / 2, y + fs / 2); y += fs; }
  }), 0, post + h / 2 - 0.08, 0.045, 0.8);
  return g;
}
export function flag(logo: LogoName, h = 5) {
  const g = new THREE.Group();
  cyl(g, 0.05, 0.06, h, "#d9dde2", 0, 0, 0, 10);
  const geo = new THREE.PlaneGeometry(1.6, 1.0, 12, 4), p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.8; p.setZ(i, Math.sin(x * 2.6) * 0.07 * x); }
  geo.computeVertexNormals();
  const fl = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: canvasTex(640, 400, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 640, 400); drawLogo(c, logo, 60, 60, 520, 280); }), side: THREE.DoubleSide }));
  fl.position.set(0.82, h - 0.6, 0); fl.castShadow = true; g.add(fl);
  return g;
}
export function lawnChair(col: string) {
  const g = new THREE.Group(), fr = "#f4f2ec", st = new THREE.MeshLambertMaterial({ map: repTex(TEX.stripes(col, "#ffffff"), 1.5, 1) });
  for (const s of [-1, 1]) { box(g, 0.05, 0.42, 0.05, fr, s * 0.3, 0, 0.25); box(g, 0.05, 0.95, 0.05, fr, s * 0.3, 0, -0.25); box(g, 0.05, 0.05, 0.55, fr, s * 0.3, 0.62, 0); }
  const seat = mesh(new THREE.BoxGeometry(0.56, 0.04, 0.5), st); seat.position.set(0, 0.42, 0); g.add(seat);
  const back = mesh(new THREE.BoxGeometry(0.56, 0.6, 0.04), st); back.position.set(0, 0.75, -0.28); back.rotation.x = -0.15; g.add(back);
  return g;
}

// ---------------- sky + clouds ----------------
export function skyDome(top = "#3d86dc", mid = "#7fb8ee", hor = "#c7e3f8") {
  const m = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, hor: { value: new THREE.Color(hor) } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 top, mid, hor; varying vec3 vP; void main(){ float e = clamp(vP.y, 0.0, 1.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, e)); c = mix(c, top, smoothstep(0.18, 0.7, e)); gl_FragColor = vec4(c, 1.0); }",
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), m); s.renderOrder = -1; s.frustumCulled = false; s.layers.set(3);
  return s;
}
/** a thick flat cartoon cloud (union of bumps on a flat base, extruded) */
export function cloud(seed: number, w = 14) {
  const r = rng(seed), bumps: [number, number, number][] = [], n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const x = -w / 2 + w * ((i + 0.5) / n) + (r() - 0.5) * w * 0.08, rad = w * (0.13 + r() * 0.1) * (1 - Math.abs(i / (n - 1) - 0.5) * 0.7); bumps.push([x, rad * 0.35, rad]); }
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k <= 80; k++) {
    const x = -w / 2 - w * 0.05 + (w * 1.1 * k) / 80; let y = 0;
    for (const [bx, by, br] of bumps) { const dx = x - bx; if (Math.abs(dx) < br) y = Math.max(y, by + Math.sqrt(br * br - dx * dx)); }
    pts.push(new THREE.Vector2(x, y));
  }
  const shp = new THREE.Shape([new THREE.Vector2(pts[pts.length - 1].x, 0), new THREE.Vector2(pts[0].x, 0), ...pts]);
  const geo = new THREE.ExtrudeGeometry(shp, { depth: w * 0.18, bevelEnabled: true, bevelThickness: w * 0.03, bevelSize: w * 0.03, bevelSegments: 3, curveSegments: 6 });
  geo.translate(0, 0, -w * 0.09);
  // white tops, cool grey-blue undersides (like the reference's thick cartoon clouds); unlit so they stay bright
  geo.computeBoundingBox();
  const bb = geo.boundingBox!, p = geo.attributes.position as THREE.BufferAttribute, nn = geo.attributes.normal as THREE.BufferAttribute, col = new Float32Array(p.count * 3);
  const top = new THREE.Color("#ffffff"), bot = new THREE.Color("#b9c9e3"), side = new THREE.Color("#dfe7f3"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - bb.min.y) / Math.max(1e-3, bb.max.y - bb.min.y);
    c.copy(bot).lerp(top, Math.min(1, Math.pow(t, 0.6) * 1.15));
    if (Math.abs(nn.getZ(i)) < 0.5) c.lerp(side, 0.35);
    if (nn.getY(i) < -0.6) c.copy(bot);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  m.layers.set(3); m.frustumCulled = false;
  return m;
}
