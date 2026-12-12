// The Japan short's station: an elevated afternoon platform where the bullet train stops, in Rick's mix of real
// surfaces (photo concrete, gravel, corrugated metal) and cartoon colour, with ink on the 3D edges and a little
// Japanese on the signs (like the calligraphy scroll in the reference office).
// World metres: the platform top is y = 0, its edge is x = 0 and it runs along z; the train's track is at +x and the
// train stops with its nose tip at z = STN.tip, pointing at -z (the way it travels). The open end of the platform
// (z < STN.canopy0) is under the sky; a canopy covers the rest.
import * as THREE from "three";
import { pbr, box, cyl, plane, canvasTex, rng, tex, pbrTex, rep } from "../barings/real";
import { facadeTex, type FacadeStyle } from "../yahoo/city";
import { NOINK } from "../whitedeath/ink";
import { photo, skySphere } from "./ptex";
import { bulletTrain, BT, type Train } from "./bullet";

export const STN = { rail: -1.25, bed: -1.5, t1: 1.86, t2: 6.3, back: -9.0, street: -8.5, tip: -4.0, canopy0: 22, canopy1: 112, roof: 4.4, end: -46, len: 600 };
/** the direction toward the sun (afternoon, ~48 deg up, from behind the platform's left shoulder) */
export const SUN_DIR = new THREE.Vector3(-0.45, 0.8, 0.55).normalize();
const JP = "IPAGothic, IPAPGothic, sans-serif";
const NAVY = "#1d2f5c", CREAM = "#efe9dc", STEEL = "#a9b0b7";

// ---------------- signs ----------------
type Line = { t: string; x: number; y: number; size: number; col?: string; font?: string; align?: CanvasTextAlign; weight?: string };
/** a sign face: background, optional bands, text lines (canvas px; the canvas is 256 px per metre) */
function signTex(wm: number, hm: number, bg: string, lines: Line[], bands: { y: number; h: number; col: string }[] = []) {
  const W = Math.round(wm * 256), H = Math.round(hm * 256);
  return canvasTex(W, H, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (const b of bands) { g.fillStyle = b.col; g.fillRect(0, b.y * H, W, b.h * H); }
    for (const l of lines) {
      g.fillStyle = l.col ?? "#111"; g.textAlign = l.align ?? "center"; g.textBaseline = "middle";
      g.font = `${l.weight ?? "bold"} ${Math.round(l.size * H)}px ${l.font ?? JP}`; g.fillText(l.t, l.x * W, l.y * H);
    }
  });
}
/** a double-sided board on its own frame: front faces +z (rotate the group to aim it) */
function board(p: THREE.Object3D, w: number, h: number, t: THREE.Texture, frame = "#d9dde2") {
  const g = new THREE.Group(); p.add(g);
  box(g, w + 0.1, h + 0.1, 0.08, pbr(frame, { rough: 0.5, metal: 0.3 }), 0, -0.05, 0, 0.02);
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.08 });
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); f.position.set(0, h / 2, s * 0.045); f.rotation.y = s > 0 ? 0 : Math.PI; f.receiveShadow = true; g.add(f); }
  return g;
}

// ---------------- props ----------------
/** the platform floor: 60 cm light grey tiles with a faint speckle, 4 x 4 tiles = 2.4 m per repeat */
const tiles = () => tex("jp-tiles", 512, 512, (g, w, h, r) => {
  g.fillStyle = "#b8b4ac"; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = 0.96 + r() * 0.07; g.fillStyle = new THREE.Color("#dcd9d2").multiplyScalar(k).getStyle(); g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
  for (let n = 0; n < 9000; n++) { const v = r(); g.fillStyle = v < 0.5 ? "rgba(90,86,80,0.18)" : "rgba(255,255,255,0.22)"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
}).map;
/** platform tactile blocks: yellow tiles with raised dots (the edge warning line every Japanese platform has) */
const tactile = () => tex("jp-tactile", 256, 256, (g, w, h) => {
  g.fillStyle = "#f0c419"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c99f10"; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = 28 + i * 50, y = 28 + j * 50; const gr = g.createRadialGradient(x - 4, y - 4, 1, x, y, 15); gr.addColorStop(0, "#ffe06a"); gr.addColorStop(1, "#e0b414"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
}, (g) => { g.fillStyle = "#fff"; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(28 + i * 50, 28 + j * 50, 14, 0, 7); g.fill(); } }, 3);

function vending(p: THREE.Object3D, x: number, z: number, body: string, seed: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; p.add(g);
  box(g, 1.0, 1.83, 0.72, pbr(body, { rough: 0.4 }), 0, 0, 0, 0.03);
  const r = rng(seed), cols = ["#e8443a", "#2f7be0", "#f2c230", "#3bb36a", "#f08a2a", "#8a4ad6", "#ffffff", "#1f9ec9"];
  const t = canvasTex(400, 520, (c) => {
    c.fillStyle = "#e9f1f8"; c.fillRect(0, 0, 400, 520);
    for (let row = 0; row < 3; row++) {
      const y0 = 20 + row * 120;
      c.fillStyle = "#cfdbe6"; c.fillRect(10, y0 + 96, 380, 10);
      for (let i = 0; i < 8; i++) { const bx = 22 + i * 46, col = cols[Math.floor(r() * cols.length)]; c.fillStyle = col; c.beginPath(); c.roundRect(bx, y0 + 20, 30, 74, 8); c.fill(); c.fillStyle = "rgba(255,255,255,0.55)"; c.fillRect(bx + 5, y0 + 28, 5, 50); c.fillStyle = "#333"; c.fillRect(bx + 8, y0 + 10, 14, 12); }
      c.font = `bold 18px ${JP}`; c.textAlign = "center"; c.fillStyle = row < 2 ? "#1f5fd0" : "#e0302a";
      c.fillText(row < 2 ? "つめたい" : "あったか〜い", 200, y0 + 116);
    }
    c.fillStyle = "#222"; c.fillRect(0, 384, 400, 136); c.fillStyle = "#3a3a3a"; c.fillRect(60, 420, 280, 70);
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.12), new THREE.MeshStandardMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.2 }));
  face.position.set(0, 1.15, 0.365); g.add(face);
  box(g, 0.7, 0.18, 0.06, pbr("#1a1a1e", { rough: 0.4 }), 0, 0.16, 0.37);
  return g;
}
function bench(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; p.add(g);
  const seat = pbr("#3a7bd5", { rough: 0.5 }), leg = pbr("#b9bfc6", { rough: 0.4, metal: 0.6 });
  for (let i = 0; i < 4; i++) { box(g, 0.46, 0.06, 0.44, seat, -0.75 + i * 0.5, 0.42, 0, 0.03); box(g, 0.46, 0.42, 0.05, seat, -0.75 + i * 0.5, 0.48, -0.22, 0.03); }
  for (const xx of [-0.95, 0.95]) box(g, 0.06, 0.42, 0.4, leg, xx, 0, 0);
  box(g, 2.0, 0.05, 0.08, leg, 0, 0.36, 0);
  return g;
}
function lampPost(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  const m = pbr("#5d6670", { rough: 0.45, metal: 0.5 });
  cyl(g, 0.13, 0.15, 0.3, m, 0, 0, 0, 16); cyl(g, 0.06, 0.08, 4.6, m, 0, 0.3, 0, 12);
  const arm = box(g, 0.9, 0.06, 0.06, m, 0.4, 4.75, 0); arm.rotation.z = 0.12;
  box(g, 0.5, 0.12, 0.26, m, 0.82, 4.72, 0, 0.04);
  box(g, 0.42, 0.03, 0.2, pbr("#fffbe8", { emissive: "#fff4d6", ei: 0.6 }), 0.82, 4.7, 0, 0, false);
  return g;
}
function bin(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; p.add(g);
  const cols = ["#3a7bd5", "#2fa35a", "#e0a020"], lab = ["びん・かん", "ペットボトル", "もえるゴミ"];
  for (let i = 0; i < 3; i++) {
    box(g, 0.42, 0.9, 0.4, pbr("#c8ccd2", { rough: 0.45, metal: 0.3 }), -0.44 + i * 0.44, 0, 0, 0.03);
    const t = signTex(0.36, 0.16, cols[i], [{ t: lab[i], x: 0.5, y: 0.55, size: 0.5, col: "#fff" }]);
    plane(g, 0.36, 0.16, new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), -0.44 + i * 0.44, 0.72, 0.205);
  }
  return g;
}
/** a three-lamp signal on a mast: lamps top to bottom green / yellow / red; returns the lamp materials */
function signal(p: THREE.Object3D, x: number, y0: number, z: number, h: number, lit: 0 | 1 | 2) {
  const g = new THREE.Group(); g.position.set(x, y0, z); p.add(g);
  const m = pbr("#3b3f46", { rough: 0.5, metal: 0.4 });
  cyl(g, 0.1, 0.12, h, m, 0, 0, 0, 12);
  const head = new THREE.Group(); head.position.set(0, h - 0.4, 0.1); g.add(head);
  box(head, 0.56, 1.4, 0.16, pbr("#15171b", { rough: 0.6 }), 0, -0.7, 0, 0.06);
  box(head, 0.64, 1.48, 0.04, pbr("#f2f2f0", { rough: 0.6 }), 0, -0.74, -0.09);
  const lamps: THREE.MeshStandardMaterial[] = [];
  ["#33ff8a", "#ffb21a", "#ff3b2a"].forEach((col, i) => {
    const on = i === lit, lm = new THREE.MeshStandardMaterial({ color: on ? col : "#26282c", emissive: col, emissiveIntensity: on ? 3.2 : 0.0, roughness: 0.3 });
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), lm); l.position.set(0, -0.26 - i * 0.43, 0.085); head.add(l); lamps.push(lm);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.2, 20, 1, true, -Math.PI / 2, Math.PI), pbr("#15171b", { rough: 0.6, side: THREE.DoubleSide }));
    hood.rotation.x = Math.PI / 2; hood.rotation.z = Math.PI; hood.position.set(0, -0.26 - i * 0.43 + 0.02, 0.18); head.add(hood);
  });
  return { g, lamps };
}

// ---------------- the city ----------------
/** a building on the street (base at y = 0 of the group): a facade box, a parapet, rooftop units, sometimes a sign */
function building(o: { w: number; d: number; h: number; style: FacadeStyle; seed: number; sign?: string; signCol?: [string, string]; tank?: boolean }) {
  const g = new THREE.Group(), r = rng(o.seed * 7 + 3);
  const fm = (len: number) => new THREE.MeshStandardMaterial({ map: rep(facadeTex(o.style, o.seed), len / 12, o.h / 12), roughness: 0.75 });
  const top = pbr("#b8b4ae", { rough: 0.9 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), [fm(o.d), fm(o.d), top, top, fm(o.w), fm(o.w)]); m.position.y = o.h / 2; m.castShadow = m.receiveShadow = true; g.add(m);
  box(g, o.w + 0.3, 0.5, o.d + 0.3, pbr("#e8e5de", { rough: 0.8 }), 0, o.h, 0);
  for (let i = 0; i < 3; i++) box(g, 1.2 + r() * 1.4, 0.9 + r() * 0.8, 1.0 + r() * 1.2, pbr(["#d9dde2", "#c4c9cf", "#aeb4bb"][i], { rough: 0.6 }), (r() - 0.5) * (o.w - 3), o.h + 0.5, (r() - 0.5) * (o.d - 3));
  if (o.tank) { cyl(g, 1.0, 1.0, 1.8, pbr("#e6e2d8", { rough: 0.6 }), o.w * 0.25, o.h + 1.6, -o.d * 0.2, 20); for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) box(g, 0.1, 1.1, 0.1, pbr(STEEL), o.w * 0.25 + a, o.h + 0.5, -o.d * 0.2 + b); }
  if (o.sign) {
    const sw = Math.min(o.w * 0.8, 1.6 + o.sign.length * 1.6), sh = 2.4;
    const t = signTex(sw, sh, o.signCol?.[0] ?? "#e2342b", [{ t: o.sign, x: 0.5, y: 0.53, size: 0.72, col: o.signCol?.[1] ?? "#fff" }]);
    const b = board(g, sw, sh, t, "#c9ccd1"); b.position.set(0, o.h + 1.4, 0); b.rotation.y = o.d > o.w ? Math.PI / 2 : 0;
    for (const s of [-1, 1]) box(g, 0.12, 1.4, 0.12, pbr(STEEL), s * sw * 0.35, o.h + 0.2, 0);
  }
  return g;
}
const STYLES: FacadeStyle[] = [
  { wall: "#e9e3d6", win: "grid", frame: "#ffffff", glass: "#5d7d9c", lit: 0 },
  { wall: "#d4d8dc", win: "ribbon", frame: "#f4f6f8", glass: "#4d6f92", lit: 0 },
  { wall: "#f1ede4", win: "square", frame: "#d9d4ca", glass: "#58789a", lit: 0, balcony: true },
  { wall: "#c9b8a2", win: "tall", frame: "#f3efe6", glass: "#4f6f8f", lit: 0 },
  { wall: "#a9c2d6", win: "ribbon", frame: "#eef3f6", glass: "#3f6c96", lit: 0 },
  { wall: "#e7d2c2", win: "grid", frame: "#ffffff", glass: "#5a7898", lit: 0, balcony: true },
];
const ROOF_SIGNS: [string, string, string][] = [["ラーメン", "#e2342b", "#fff"], ["ホテル", "#1d4fa8", "#fff"], ["銀行", "#1f8f5a", "#fff"], ["電気", "#f2c230", "#1a1a1a"], ["薬", "#ffffff", "#e2342b"], ["カメラ", "#e2342b", "#fff"]];
function city(p: THREE.Object3D) {
  const g = new THREE.Group(); g.position.y = STN.street; p.add(g);
  const r = rng(29);
  let k = 0;
  for (const side of [-1, 1]) {
    for (let z = -560; z < 240; z += 0) {
      const d = 14 + r() * 16, w = 16 + r() * 22, near = side < 0 ? -95 : 80;
      const x = near + side * (w / 2 + r() * 40), tall = r() < 0.15, h = tall ? 60 + r() * 50 : 18 + r() * 26;
      const sign = !tall && r() < 0.45 ? ROOF_SIGNS[k++ % ROOF_SIGNS.length] : undefined;
      const b = building({ w, d, h, style: STYLES[Math.floor(r() * STYLES.length)], seed: 40 + Math.floor(r() * 1000), sign: sign?.[0], signCol: sign ? [sign[1], sign[2]] : undefined, tank: r() < 0.35 });
      b.position.set(x, 0, z + d / 2); g.add(b);
      z += d + 6 + r() * 14;
    }
  }
  // the street under the viaduct, and a far lattice tower in the haze (red and white, like any aviation mast)
  plane(g, 400, 900, pbr("#80838a", { rough: 0.95 }), 0, 0, -80, 0, -Math.PI / 2);
  const tw = new THREE.Group(); tw.position.set(-210, 0, -560); g.add(tw);
  const H = 190, red = pbr("#e0482f", { rough: 0.6 }), wht = pbr("#f2f0ea", { rough: 0.6 });
  for (let i = 0; i < 12; i++) {
    const y0 = (i / 12) * H, y1 = ((i + 1) / 12) * H, s0 = 22 * (1 - y0 / H) ** 1.6 + 1.5, s1 = 22 * (1 - y1 / H) ** 1.6 + 1.5, m = i % 2 ? wht : red;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, Math.hypot(y1 - y0, (s0 - s1) * 1.41), 6), m); leg.position.set(a * (s0 + s1) / 2, (y0 + y1) / 2, b * (s0 + s1) / 2); leg.lookAt(a * s1, y1, b * s1); leg.rotateX(Math.PI / 2); tw.add(leg); }
    box(tw, s1 * 2, 0.6, s1 * 2, m, 0, y1 - 0.3, 0);
    if (i === 6) box(tw, s1 * 2 + 6, 6, s1 * 2 + 6, wht, 0, y1 - 3, 0);
  }
  cyl(tw, 0.6, 1.0, 40, red, 0, H, 0, 8);
}

// ---------------- the station ----------------
export class Station {
  root = new THREE.Group();
  train: Train;
  /** the signal the trainer points at (ahead of the nose) */
  sig: { g: THREE.Group; lamps: THREE.MeshStandardMaterial[] };
  /** the stop marker beside the cab */
  stop = new THREE.Vector3();
  sky: THREE.Mesh;
  constructor() {
    const R = this.root, L = STN.len, z0 = -L / 2 + 60, zc = z0 + L / 2;
    // --- sky (sun in the picture turned to SUN_DIR) and a light haze
    const yaw = Math.atan2(-0.59, 0.81) - Math.atan2(SUN_DIR.z, SUN_DIR.x);
    this.sky = skySphere(yaw); this.sky.traverse((o) => o.layers.set(NOINK)); R.add(this.sky);

    // --- the track bed: gravel, sleepers, rails, for both tracks
    const pl = STN.back - 0.5, bedW = 10.4;
    const ballast = plane(R, bedW, L, photo({ name: "gravel_stones", tint: "#e6e0d6", tile: 1.6, nScale: 1.3 }, bedW, L), -0.35 + bedW / 2, STN.bed, zc, 0, -Math.PI / 2);
    ballast.receiveShadow = true;
    const slp = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.16, 0.26), photo({ name: "concrete_floor_01", tint: "#c8c5bf", tile: 1.2 }, 2.4, 0.26), 2 * Math.ceil(L / 0.62));
    const M4 = new THREE.Matrix4(); let n = 0;
    for (const tx of [STN.t1, STN.t2]) for (let z = z0; z < z0 + L; z += 0.62) { M4.makeTranslation(tx, STN.bed + 0.08, z); slp.setMatrixAt(n++, M4); }
    slp.count = n; slp.castShadow = slp.receiveShadow = true; R.add(slp);
    const railM = pbr("#6e6a66", { rough: 0.55, metal: 0.6 }), headM = pbr("#d3d7dc", { rough: 0.25, metal: 0.95 });
    for (const tx of [STN.t1, STN.t2]) for (const s of [-0.7175, 0.7175]) { box(R, 0.07, 0.15, L, railM, tx + s, STN.bed + 0.1, zc); box(R, 0.075, 0.035, L, headM, tx + s, STN.rail - 0.035, zc, 0, false); }

    // --- the platform: slab, light stone coping, a dark recess under the lip, the yellow tactile line
    const PL = STN.canopy1 - STN.end + 6, pz = (STN.canopy1 + STN.end) / 2, pw = -STN.back - 0.35;
    const floor = photo({ name: "concrete_floor_01", tile: 2.4, nScale: 0.35, rough: 0.9 }, pw, PL); floor.map = rep(tiles(), pw / 2.4, PL / 2.4);
    box(R, pw, 1.5, PL, floor, STN.back + pw / 2, -1.5, pz);
    box(R, 0.38, 0.22, PL, photo({ name: "concrete_floor_01", tint: "#f4f2ec", tile: 1.0, nScale: 0.6 }, 0.38, PL), -0.19, -0.22, pz);
    plane(R, PL, 1.3, pbr("#5f636a", { rough: 0.9 }), -0.36, -0.87, pz, Math.PI / 2);
    plane(R, 0.3, PL, pbrTex(tactile(), 1, PL / 0.3, { rough: 0.6, nScale: 1.2 }), -1.0, 0.004, pz, 0, -Math.PI / 2);
    // the platform's end: a fence with a no-entry sign
    for (let x = -8.6; x <= -0.6; x += 0.5) box(R, 0.05, 1.2, 0.05, pbr("#c9cdd2", { rough: 0.4, metal: 0.5 }), x, 0, STN.end + 0.3);
    box(R, 8.2, 0.06, 0.08, pbr("#c9cdd2", { rough: 0.4, metal: 0.5 }), -4.6, 1.2, STN.end + 0.3);
    const ne = board(R, 1.2, 0.5, signTex(1.2, 0.5, "#ffffff", [{ t: "立入禁止", x: 0.5, y: 0.42, size: 0.5, col: "#d0201a" }, { t: "NO ENTRY", x: 0.5, y: 0.82, size: 0.2, col: "#d0201a", font: "sans-serif" }], [{ y: 0, h: 0.06, col: "#d0201a" }, { y: 0.94, h: 0.06, col: "#d0201a" }]));
    ne.position.set(-2.2, 0.55, STN.end + 0.36);
    // the back parapet with a handrail (the city shows over it)
    box(R, 0.25, 1.15, PL, photo({ name: "rectangular_facade_tiles", tint: "#dfe3e6", tile: 2.0, nScale: 0.7 }, PL, 1.15), STN.back - 0.12, 0, pz);
    box(R, 0.08, 0.06, PL, pbr("#c3c8ce", { rough: 0.35, metal: 0.7 }), STN.back - 0.05, 1.18, pz);
    // the far side of the viaduct: a noise wall past the second track; the deck under it all
    box(R, 0.3, 2.1, L, photo({ name: "concrete_floor_01", tint: "#d1ccc2", tile: 2.5 }, L, 2.1), 9.3, STN.bed, zc);
    box(R, 0.3, 0.9, -STN.end + 260, photo({ name: "concrete_floor_01", tint: "#d1ccc2", tile: 2.5 }, 300, 0.9), -0.5, STN.bed, (STN.end - 260 + STN.end) / 2);
    box(R, 20, 1.2, L, pbr("#a8a59e", { rough: 0.9 }), 0, -2.7, zc, 0, false);
    city(R);

    // --- catenary: masts between the tracks, booms, contact and messenger wires
    const mast = pbr(STEEL, { rough: 0.5, metal: 0.5 }), wire = pbr("#3b3a38", { rough: 0.5, metal: 0.6 });
    for (let z = -140; z < 200; z += 50) { box(R, 0.32, 7.6, 0.32, mast, 4.08, STN.bed, z); box(R, 6.9, 0.2, 0.2, mast, 4.08, 5.4, z); for (const tx of [STN.t1, STN.t2]) box(R, 0.05, 1.1, 0.05, mast, tx, 4.3, z); }
    for (const tx of [STN.t1, STN.t2]) for (const [y, r] of [[STN.rail + 4.85, 0.012], [STN.rail + 5.75, 0.014]] as const) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 5), wire); c.rotation.x = Math.PI / 2; c.position.set(tx, y, zc); c.castShadow = true; R.add(c);
    }

    // --- the canopy over the far part of the platform: cream columns, beams, a light ceiling with strip lights,
    //     corrugated roof, a white fascia with a blue line
    const CL = STN.canopy1 - STN.canopy0, cz = (STN.canopy0 + STN.canopy1) / 2, cw = -STN.back + 1.0, cx = STN.back + cw / 2 - 0.2;
    for (let z = STN.canopy0 + 3; z < STN.canopy1; z += 13) { cyl(R, 0.17, 0.19, STN.roof, pbr(CREAM, { rough: 0.5 }), -4.6, 0, z, 20); box(R, 0.24, 0.5, 0.24, pbr(CREAM), -4.6, STN.roof - 0.5, z); }
    for (let z = STN.canopy0; z <= STN.canopy1; z += 6.5) box(R, cw, 0.3, 0.16, pbr(CREAM, { rough: 0.5 }), cx, STN.roof - 0.3, z);
    const ceil = plane(R, cw, CL, pbr("#ebe8e1", { rough: 0.85 }), cx, STN.roof, cz, 0, Math.PI / 2); ceil.castShadow = true;
    box(R, cw + 0.2, 0.28, CL + 0.2, photo({ name: "corrugated_iron", tint: "#aab3bb", tile: 2.0, metal: 0.4, rough: 0.5 }, cw, CL), cx, STN.roof, cz);
    for (const x of [-2.2, -6.8]) box(R, 0.16, 0.06, CL - 2, pbr("#ffffff", { emissive: "#fff6e4", ei: 1.6 }), x, STN.roof - 0.07, cz, 0, false);
    box(R, 0.12, 0.6, CL, pbr("#f5f5f2", { rough: 0.5 }), cx + cw / 2 + 0.05, STN.roof - 0.25, cz);
    box(R, 0.13, 0.1, CL, pbr("#2a5fc0", { rough: 0.5 }), cx + cw / 2 + 0.06, STN.roof - 0.05, cz, 0, false);
    // hanging signs under the canopy: the track number + direction, and the exit
    const hang = (z: number, t: THREE.Texture, x: number, w: number) => { const b = board(R, w, 0.55, t, "#1a1c22"); b.position.set(x, STN.roof - 1.05, z); for (const s of [-1, 1]) box(R, 0.03, 0.5, 0.03, pbr("#9aa0a6", { metal: 0.6, rough: 0.4 }), x + s * w * 0.4, STN.roof - 0.5, z); return b; };
    hang(STN.canopy0 + 1.2, signTex(2.6, 0.55, NAVY, [{ t: "14", x: 0.1, y: 0.52, size: 0.78, col: "#ffd23a", font: "Montserrat, sans-serif" }, { t: "番線  東京方面", x: 0.56, y: 0.4, size: 0.42, col: "#fff" }, { t: "Track 14  for Tokyo", x: 0.56, y: 0.8, size: 0.2, col: "#cfe0ff", font: "sans-serif" }], []), -2.6, 2.6);
    const ex = hang(STN.canopy0 + 1.2, signTex(1.4, 0.55, "#f2c419", [{ t: "出口", x: 0.36, y: 0.42, size: 0.5, col: "#1a1a1a" }, { t: "Exit", x: 0.36, y: 0.82, size: 0.2, col: "#1a1a1a", font: "sans-serif" }, { t: "→", x: 0.82, y: 0.5, size: 0.7, col: "#1a1a1a", font: "sans-serif" }]), -6.8, 1.4);
    void ex;

    // --- the open end: lamp posts, the station name board, benches, vending machines, bins
    for (let z = STN.canopy0 - 6; z > STN.end + 4; z -= 12) lampPost(R, -7.9, z);
    const name = signTex(3.4, 1.3, "#ffffff", [
      { t: "しんこう", x: 0.5, y: 0.13, size: 0.11, col: "#333" },
      { t: "新港", x: 0.5, y: 0.38, size: 0.34, col: "#111" },
      { t: "Shinkō", x: 0.5, y: 0.6, size: 0.1, col: "#333", font: "sans-serif" },
      { t: "← 本町 Honmachi", x: 0.04, y: 0.86, size: 0.09, col: "#fff", align: "left" },
      { t: "東港 Higashi-Minato →", x: 0.96, y: 0.86, size: 0.09, col: "#fff", align: "right" },
    ], [{ y: 0.74, h: 0.26, col: "#2a5fc0" }]);
    const nb = board(R, 3.4, 1.3, name, "#d0d4d9"); nb.position.set(-5.9, 1.35, 6.0);
    for (const s of [-1, 1]) box(R, 0.1, 1.4, 0.1, pbr("#c9cdd2", { rough: 0.4, metal: 0.5 }), -5.9 + s * 1.45, 0, 6.0);
    const nb2 = board(R, 3.4, 1.3, name, "#d0d4d9"); nb2.position.set(-4.4, STN.roof - 1.55, STN.canopy0 + 0.4);
    for (const s of [-1, 1]) box(R, 0.04, 0.95, 0.04, pbr("#9aa0a6", { metal: 0.6, rough: 0.4 }), -4.4 + s * 1.4, STN.roof - 0.25 - 0.95 + 0.25, STN.canopy0 + 0.4);
    bench(R, -7.6, -1.0); bench(R, -7.6, -16); vending(R, -8.5, 13.0, "#d83a32", 3); vending(R, -8.5, 14.1, "#2f6fd0", 5); bin(R, -8.55, 11.3);
    // a safety poster on a column (the reference office has SAFETY FIRST on its board)
    const poster = signTex(0.6, 0.85, "#fffdf2", [{ t: "安全第一", x: 0.5, y: 0.3, size: 0.14, col: "#1d7a3a" }, { t: "指差確認", x: 0.5, y: 0.56, size: 0.11, col: "#c0201a" }, { t: "☝", x: 0.5, y: 0.8, size: 0.2, col: "#222", font: "sans-serif" }], [{ y: 0, h: 0.08, col: "#1d7a3a" }]);
    plane(R, 0.6, 0.85, new THREE.MeshStandardMaterial({ map: poster, roughness: 0.6 }), -4.6, 1.55, STN.canopy0 + 3 - 0.2, Math.PI);

    // --- the stop marker beside the cab, car door markers on the floor
    const cabZ = STN.tip + BT.cabSeats[0][1];
    this.stop.set(-0.75, 0, cabZ);
    box(R, 0.08, 1.55, 0.08, pbr("#e8eaec", { rough: 0.4, metal: 0.4 }), -0.75, 0, cabZ);
    const stopT = signTex(0.45, 0.45, "#f2c419", [{ t: "16", x: 0.5, y: 0.52, size: 0.62, col: "#1a1a1a", font: "Montserrat, sans-serif" }]);
    const sb = board(R, 0.45, 0.45, stopT, "#1a1a1a"); sb.position.set(-0.75, 1.5, cabZ);
    const stopL = board(R, 0.45, 0.16, signTex(0.45, 0.16, "#ffffff", [{ t: "停止位置", x: 0.5, y: 0.55, size: 0.62, col: "#c0201a" }]), "#1a1a1a"); stopL.position.set(-0.75, 1.28, cabZ);
    for (let c = 0; c < 3; c++) {
      const zz = c === 0 ? STN.tip + BT.noseL + 0.6 + 0.5 : STN.tip + BT.carL + BT.gap + (c - 1) * (BT.carL + BT.gap) + 0.6 + 0.5;
      const t = signTex(0.5, 0.5, "#ffffff", [{ t: `${c + 1}`, x: 0.5, y: 0.42, size: 0.5, col: "#fff", font: "Montserrat, sans-serif" }, { t: `${c + 1}号車`, x: 0.5, y: 0.84, size: 0.18, col: "#fff" }], [{ y: 0, h: 1, col: "#2a5fc0" }]);
      plane(R, 0.5, 0.5, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), -1.45, 0.005, zz, Math.PI / 2, -Math.PI / 2);
    }

    // --- the departure signal ahead of the nose (green), and the other track's (red)
    this.sig = signal(R, -0.95, STN.bed, STN.end - 8, 5.6, 0);
    signal(R, 9.0, STN.bed, STN.end - 22, 5.6, 2);

    // --- the train, stopped at the marker
    this.train = bulletTrain(4); this.train.root.position.set(STN.t1, STN.rail, STN.tip); R.add(this.train.root);
    R.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && o.layers.mask !== 1 << NOINK) { if (m.receiveShadow === false && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) m.receiveShadow = true; } });
  }
  /** the standing spot in the cab (between the console and the seats) */
  cabStand() { const [x, z] = BT.cabStand; return new THREE.Vector3(STN.t1 + x, STN.rail + BT.cabFloor, this.train.root.position.z + z); }
  /** cab seat spots in world metres (x, floor y, z) */
  cabSpot(i: number) { const [x, z] = BT.cabSeats[i]; return new THREE.Vector3(STN.t1 + x, STN.rail + BT.cabFloor, this.train.root.position.z + z); }
  /** world spot of passenger window seat k of car c */
  seat(c: number, k: number) { const s = this.train.seatsAt(c)[k]; const car = this.train.cars[c]; return new THREE.Vector3(STN.t1 + s.x, STN.rail + BT.floor, this.train.root.position.z + car.position.z + s.z); }
}
