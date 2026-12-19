// Shared layout and helpers for the Japan short's station (Tokyo-style elevated Shinkansen station). Every part
// (stn/track.ts, stn/platforms.ts, stn/canopy.ts, stn/signs.ts, stn/props.ts, stn/structures.ts, stn/city.ts) builds
// into the same root with these numbers, so the parts meet without gaps or overlaps.
// World metres: platform tops are y = 0; our platform (P1) has its train-side edge at x = 0 and runs along z; the
// story train stands on track A (x = STN.t1) with its nose tip at z = STN.tip pointing at -z. Looking down +z, +x is
// screen-LEFT.
import * as THREE from "three";
import { pbr, box, cyl, plane, canvasTex, rng, tex, pbrTex, rep } from "../../barings/real";
import { photo } from "../ptex";
export { pbr, box, cyl, plane, canvasTex, rng, tex, pbrTex, rep, photo };

export const STN = { rail: -1.25, bed: -1.5, t1: 1.86, t2: 6.3, back: -9.0, street: -8.5, tip: -4.0, canopy0: 14, canopy1: 150, roof: 4.6, end: -46, pend: 156, len: 600 };
/** track centre lines (x) and their numbers: B behind our platform, A = the story train, C = the parked train, D */
export const TRACK_X = [-10.86, 1.86, 6.3, 19.02];
export const TRACK_NO = [15, 14, 13, 12];
/** island platforms: x0..x1, which long edges face a track ([x0 side, x1 side]), the track numbers on each side.
 *  All run z = STN.end .. STN.pend. P1 (index 1) is ours. */
export const PLATS = [
  { x0: -21.72, x1: -12.72, edges: [false, true], nos: [0, 15] },
  { x0: -9.0, x1: 0.0, edges: [true, true], nos: [15, 14] },
  { x0: 8.16, x1: 17.16, edges: [true, true], nos: [13, 12] },
] as const;
/** canopy columns: on each platform's centre line, every 10 m from canopy0 + 3 to canopy1 */
export const COLS_Z = Array.from({ length: 14 }, (_, k) => STN.canopy0 + 3 + 10 * k);
/** the cast's stage on P1 (keep it clear of props): x -6..0, z -16..10 */
export const STAGE = { x0: -6.0, x1: 0, z0: -16, z1: 10 };
/** reserved spots on P1 (x0, x1, z0, z1) so the parts do not collide */
export const P1_ZONES = {
  vending: [-5.6, -4.9, 19, 25], benchesA: [-5.2, -3.8, 29, 35], waiting: [-6.0, -3.0, 37.5, 44.5], stair: [-6.2, -2.8, 48.5, 55.5],
  benchesB: [-5.2, -3.8, 59, 65], lift: [-5.4, -3.6, 69, 73], kiosk: [-6.0, -3.0, 78, 84], benchesC: [-5.2, -3.8, 89, 95],
} as const;
/** door positions of the story train (z of each car's boarding door, from bullet.ts), for the floor queue marks */
export const DOORS_A = [8.1, 22.55, 48.0, 73.45];

/** the direction toward the sun (afternoon, ~48 deg up, from behind the platform's left shoulder) */
export const SUN_DIR = new THREE.Vector3(-0.45, 0.8, 0.55).normalize();
export const JP = "IPAGothic, IPAPGothic, sans-serif";
export const NAVY = "#1d2f5c", CREAM = "#efe9dc", STEEL = "#a9b0b7";

// ---------------- signs ----------------
export type Line = { t: string; x: number; y: number; size: number; col?: string; font?: string; align?: CanvasTextAlign; weight?: string };
/** a sign face: background, optional bands, text lines (canvas px; the canvas is 256 px per metre) */
export function signTex(wm: number, hm: number, bg: string, lines: Line[], bands: { y: number; h: number; col: string }[] = []) {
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
export function board(p: THREE.Object3D, w: number, h: number, t: THREE.Texture, frame = "#d9dde2") {
  const g = new THREE.Group(); p.add(g);
  box(g, w + 0.1, h + 0.1, 0.08, pbr(frame, { rough: 0.5, metal: 0.3 }), 0, -0.05, 0, 0.02);
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.08 });
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); f.position.set(0, h / 2, s * 0.045); f.rotation.y = s > 0 ? 0 : Math.PI; f.receiveShadow = true; g.add(f); }
  return g;
}

/** a round rod from a to b (struts, braces, wires) */
export function rod(p: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, seg = 8) {
  const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m);
  c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  c.castShadow = true; c.receiveShadow = true; p.add(c); return c;
}

// ---------------- surfaces ----------------
/** the platform floor: 60 cm light grey tiles with a faint speckle, 4 x 4 tiles = 2.4 m per repeat */
export const tiles = () => tex("jp-tiles", 512, 512, (g, w, h, r) => {
  g.fillStyle = "#b8b4ac"; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const k = 0.96 + r() * 0.07; g.fillStyle = new THREE.Color("#dcd9d2").multiplyScalar(k).getStyle(); g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
  for (let n = 0; n < 9000; n++) { const v = r(); g.fillStyle = v < 0.5 ? "rgba(90,86,80,0.18)" : "rgba(255,255,255,0.22)"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
}).map;
/** platform tactile blocks: yellow tiles with raised dots (the edge warning line every Japanese platform has) */
export const tactile = () => tex("jp-tactile", 256, 256, (g, w, h) => {
  g.fillStyle = "#f0c419"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c99f10"; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = 28 + i * 50, y = 28 + j * 50; const gr = g.createRadialGradient(x - 4, y - 4, 1, x, y, 15); gr.addColorStop(0, "#ffe06a"); gr.addColorStop(1, "#e0b414"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
}, (g) => { g.fillStyle = "#fff"; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(28 + i * 50, 28 + j * 50, 14, 0, 7); g.fill(); } }, 3);

export function vending(p: THREE.Object3D, x: number, z: number, body: string, seed: number) {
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
export function bench(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; p.add(g);
  const seat = pbr("#3a7bd5", { rough: 0.5 }), leg = pbr("#b9bfc6", { rough: 0.4, metal: 0.6 });
  for (let i = 0; i < 4; i++) { box(g, 0.46, 0.06, 0.44, seat, -0.75 + i * 0.5, 0.42, 0, 0.03); box(g, 0.46, 0.42, 0.05, seat, -0.75 + i * 0.5, 0.48, -0.22, 0.03); }
  for (const xx of [-0.95, 0.95]) box(g, 0.06, 0.42, 0.4, leg, xx, 0, 0);
  box(g, 2.0, 0.05, 0.08, leg, 0, 0.36, 0);
  return g;
}
export function lampPost(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  const m = pbr("#5d6670", { rough: 0.45, metal: 0.5 });
  cyl(g, 0.13, 0.15, 0.3, m, 0, 0, 0, 16); cyl(g, 0.06, 0.08, 4.6, m, 0, 0.3, 0, 12);
  const arm = box(g, 0.9, 0.06, 0.06, m, 0.4, 4.75, 0); arm.rotation.z = 0.12;
  box(g, 0.5, 0.12, 0.26, m, 0.82, 4.72, 0, 0.04);
  box(g, 0.42, 0.03, 0.2, pbr("#fffbe8", { emissive: "#fff4d6", ei: 0.6 }), 0.82, 4.7, 0, 0, false);
  return g;
}
export function bin(p: THREE.Object3D, x: number, z: number) {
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
export function signal(p: THREE.Object3D, x: number, y0: number, z: number, h: number, lit: 0 | 1 | 2) {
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

