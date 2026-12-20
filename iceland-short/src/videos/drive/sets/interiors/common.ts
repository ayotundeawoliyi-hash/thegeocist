// Shared joinery for the shop interiors (room space: open front at z = 0, back wall at z = -D, x across, y up).
// Everything here is modelled furniture with real proportions (plinths, overhanging tops, panel grooves, framed glass);
// the merchandise on it is Poly Haven models placed by each shop's dress().
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { phMat } from "../winterTown";
import { cm, paint, steel, brass, chrome, glassMat, wboxT, addMesh, bx, cy, canvasTex, FONT, rnd, pickR } from "../wmain_util";

export const wood = (c = "#6b4a32") => cm("iwood" + c, () => phMat("oak_veneer_01", 1.2, { color: c, rough: 0.55, env: 0.6 }));
export const darkWood = () => cm("idwood", () => phMat("dark_wooden_planks", 1.5, { color: "#8a6a50", rough: 0.6, env: 0.5 }));
export const laminate = (c: string) => cm("ilam" + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.8 }));
export const leather = (c: string) => cm("ilea" + c, () => phMat("fabric_leather_02", 0.5, { color: c, rough: 0.45, env: 0.7 }));

/** Shop counter: recessed plinth, panelled front (facing +z), overhanging top. Origin = floor centre of its footprint. */
export function counter(p: THREE.Object3D, x: number, z: number, w: number, d: number, h: number, body: THREE.Material, top: THREE.Material, ry = 0) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; p.add(G);
  bx(G, w - 0.08, 0.1, d - 0.08, paint("#1d1f22", 0.7), 0, 0.05, 0.02);
  addMesh(G, wboxT(w, h - 0.14, d, 1.2), body, 0, 0.1 + (h - 0.14) / 2, 0);
  const np = Math.max(1, Math.round(w / 0.9));
  for (let i = 0; i < np; i++) { const px = -w / 2 + (w / np) * (i + 0.5); bx(G, w / np - 0.16, h - 0.44, 0.02, body, px, 0.1 + (h - 0.14) / 2, d / 2 + 0.01); }
  addMesh(G, wboxT(w + 0.06, 0.05, d + 0.08, 1), top, 0, h - 0.025, 0.02);
  return G;
}
/** Glass display case on a wooden base, steel-framed, with one glass shelf; returns the shelf heights. */
export function glassCase(p: THREE.Object3D, x: number, z: number, w: number, d: number, body: THREE.Material) {
  const G = new THREE.Group(); G.position.set(x, 0, z); p.add(G);
  addMesh(G, wboxT(w, 0.55, d, 1.2), body, 0, 0.275, 0); bx(G, w + 0.02, 0.04, d + 0.02, steel("#c8ccd0", 0.3), 0, 0.57, 0);
  const gm = glassMat("#e6eef2", 0.12), H = 0.62;
  for (const [gw, gd, gx, gz, ry] of [[w, 0.008, 0, d / 2, 0], [w, 0.008, 0, -d / 2, 0], [d, 0.008, -w / 2, 0, Math.PI / 2], [d, 0.008, w / 2, 0, Math.PI / 2]] as number[][]) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(gw, H, gd), gm); g.position.set(gx, 0.59 + H / 2, gz); g.rotation.y = ry; g.renderOrder = 4; g.userData.keep = true; G.add(g); }
  const tg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.01, d), gm); tg.position.set(0, 0.59 + H, 0); tg.renderOrder = 4; G.add(tg);
  const sh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.01, d - 0.04), gm); sh.position.set(0, 0.59 + 0.32, 0); sh.renderOrder = 4; G.add(sh);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(G, 0.025, H, 0.025, steel("#c8ccd0", 0.3), sx * w / 2, 0.59 + H / 2, sz * d / 2);
  for (const sz of [-1, 1]) bx(G, w, 0.025, 0.025, steel("#c8ccd0", 0.3), 0, 0.59 + H, sz * d / 2);
  return { G, y0: 0.59, y1: 0.59 + 0.325 };
}
/** Wall shelving: uprights + planks on the wall at z (front toward +z), levels from y0 every dy. */
export function wallShelves(p: THREE.Object3D, x: number, z: number, w: number, d: number, levels: number, y0: number, dy: number, m: THREE.Material) {
  const ys: number[] = [];
  for (const sx of [-1, 1]) bx(p, 0.04, y0 + dy * (levels - 1) + 0.1, d, m, x + sx * (w / 2 - 0.02), (y0 + dy * (levels - 1) + 0.1) / 2, z);
  for (let i = 0; i < levels; i++) { const y = y0 + dy * i; addMesh(p, wboxT(w, 0.03, d, 1.2), m, x, y, z); ys.push(y + 0.015); }
  addMesh(p, wboxT(w, y0 + dy * (levels - 1) + 0.1, 0.02, 1.2), m, x, (y0 + dy * (levels - 1) + 0.1) / 2, z - d / 2 + 0.01, false);
  return ys;
}
/** A row of modelled books standing on a shelf from x0 to x1 at height y, spines facing +z at z. */
const BOOKC = ["#7a1f22", "#1f3a5a", "#2f4a2f", "#b8862a", "#3a2a4a", "#a54a2a", "#e8dcc0", "#2a2a2e", "#5a7a8a", "#8a3a5a", "#c9b48a", "#4a6a3a"];
export function books(p: THREE.Object3D, x0: number, x1: number, y: number, z: number, depth: number, seed: number, maxH = 0.3) {
  const r = rnd(seed), byMat = new Map<string, THREE.BufferGeometry[]>();
  let x = x0 + 0.01;
  while (x < x1 - 0.03) {
    const t = 0.018 + r() * 0.04, h = maxH * (0.62 + r() * 0.38), dd = depth * (0.75 + r() * 0.25), c = pickR(r, BOOKC);
    if (r() < 0.06 && x + h < x1) { // a book lying flat
      const g = new THREE.BoxGeometry(h, t, dd); g.translate(x + h / 2, y + t / 2, z - dd / 2); (byMat.get(c) ?? byMat.set(c, []).get(c)!).push(g); x += h + 0.01; continue; }
    const lean = r() < 0.08 ? 0.18 : 0, g = new THREE.BoxGeometry(t, h, dd); g.translate(0, h / 2, 0); if (lean) g.rotateZ(-lean); g.translate(x + t / 2, y, z - dd / 2);
    (byMat.get(c) ?? byMat.set(c, []).get(c)!).push(g); x += t + 0.002 + (lean ? 0.05 : 0);
  }
  for (const [c, gs] of byMat) { const m = mergeGeometries(gs); if (m) addMesh(p, m, bookMat(c), 0, 0, 0, false); }
}
const bookMat = (c: string) => cm("book" + c, () => { const t = canvasTex("bookspine", 64, 256, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 256); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 22, 64, 5); g.fillRect(0, 230, 64, 5);
    g.fillStyle = "rgba(255,240,200,0.75)"; for (let i = 0; i < 5; i++) g.fillRect(18, 70 + i * 22, 28, 9); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 0, 6, 256); });
  return new THREE.MeshStandardMaterial({ map: t, color: c, roughness: 0.7 }); });

/** Framed board with painted lettering (menus, price boards, notices). Lines are [text, px size, colour]. */
export function board(p: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, bg: string, lines: [string, number, string][], ry = 0, frame = "#3a2a1e") {
  const key = "brd" + bg + lines.map((l) => l.join("|")).join("/");
  const tex = canvasTex(key, 512, Math.round((512 * h) / w), (g) => { const H = Math.round((512 * h) / w); g.fillStyle = bg; g.fillRect(0, 0, 512, H);
    if (bg === "#22262a" || bg === "#1d1f22") { g.fillStyle = "rgba(255,255,255,0.04)"; for (let i = 0; i < 300; i++) g.fillRect(Math.random() * 512, Math.random() * H, 30, 2); }
    // fit the lettering to the board's height as well as its width (a 120 px line on a 91 px tall board was cut off top and bottom)
    const tot0 = lines.reduce((a, l) => a + l[1] * 1.25, 0); const k = Math.min(1, (H * 0.88) / tot0);
    let yy = (H - tot0 * k) / 2 + lines[0][1] * k * 0.12;
    for (const [s, px0, c] of lines) { const px = px0 * k; g.fillStyle = c; g.font = `800 ${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "top"; let fs = px; while (g.measureText(s).width > 470 && fs > 10) { fs -= 2; g.font = `800 ${fs}px ${FONT}`; } g.fillText(s, 256, yy + (px - fs) / 2); yy += px * 1.25; } });
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }); m.userData.noInk = true;
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; p.add(G);
  addMesh(G, new THREE.PlaneGeometry(w, h), m, 0, 0, 0.012, false);
  for (const [fw, fh, fx, fy] of [[w + 0.06, 0.04, 0, h / 2 + 0.01], [w + 0.06, 0.04, 0, -h / 2 - 0.01], [0.04, h, -w / 2 - 0.01, 0], [0.04, h, w / 2 + 0.01, 0]]) bx(G, fw, fh, 0.03, paint(frame, 0.6), fx, fy, 0.012);
  return G;
}
/** Pendant light hung from the ceiling at height H: cord + Poly Haven shade, a warm emissive bulb under it. */
export function bulb(p: THREE.Object3D, x: number, y: number, z: number) {
  addMesh(p, new THREE.SphereGeometry(0.05, 12, 8), cm("ibulb", () => new THREE.MeshStandardMaterial({ color: "#fff", emissive: new THREE.Color("#ffdcaa"), emissiveIntensity: 3 })), x, y, z, false);
}
/** Where the shop door is, in room x (set by the shopfront before dress(); 0 in the room harness). */
export const DOOR = { x: 0 };
/** Entrance wear on the floor: a coir door mat with a rubber border, wet boot prints tracking in from the door, a salt-
 *  whitened, scuffed zone by the threshold and a polished traffic path down the shop. */
export function entry(p: THREE.Object3D, W: number, D: number, seed: number) {
  const x = DOOR.x, r = rnd(seed * 5 + 3);
  const matT = canvasTex("coirmat", 256, 160, (g) => { g.fillStyle = "#2a2522"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#8a6a44"; g.fillRect(14, 14, 228, 132);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${60 + Math.random() * 60},${40 + Math.random() * 40},${20 + Math.random() * 20},0.5)`; g.fillRect(14 + Math.random() * 228, 14 + Math.random() * 132, 1, 2); }
    g.fillStyle = "rgba(40,30,20,0.35)"; g.beginPath(); g.ellipse(128, 80, 70, 40, 0, 0, 7); g.fill(); });
  const mm = cm("coirM", () => new THREE.MeshStandardMaterial({ map: matT, roughness: 0.95 }));
  const mat = addMesh(p, new THREE.BoxGeometry(1.3, 0.014, 0.85), mm, x, 0.007, -0.6, false); mat.rotation.y = (r() - 0.5) * 0.06; mat.receiveShadow = true;
  // decals (stacked with polygon offset over the floor)
  const decal = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, m: THREE.MeshPhysicalMaterialParameters, px: number, pz: number, ro: number) => {
    const t = canvasTex(key, 256, Math.round(256 * h / w), (g) => { g.clearRect(0, 0, 256, Math.round(256 * h / w)); draw(g, 256, Math.round(256 * h / w)); }, false);
    const mt = cm("dec" + key, () => new THREE.MeshPhysicalMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - ro, alphaMap: t, ...m }));
    const me = addMesh(p, new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), mt, px, 0.003 + ro * 0.0005, pz, false); me.renderOrder = 1 + ro; };
  const L = Math.min(D - 0.6, 4.2);
  decal("trafficpath", 1.6, L, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); },
    { color: "#000000", roughness: 0.2, clearcoat: 0.5, opacity: 0.28 }, x, -L / 2 - 0.2, 0);
  decal("saltzone", 2.2, 1.4, (g, w, h) => { for (let i = 0; i < 1800; i++) { const a = Math.random() * 7, rr = Math.pow(Math.random(), 0.7); g.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`; g.fillRect(w / 2 + Math.cos(a) * rr * w / 2, Math.sin(a) * rr * h * 0.9 + h * 0.05, 1 + Math.random() * 3, 1 + Math.random() * 2); } },
    { color: "#e8e4da", roughness: 0.9, opacity: 0.6 }, x, -0.55, 1);
  decal("wetprints", 0.9, L, (g, w, h) => { let y = 8, left = 1; while (y < h - 10) { const fade = 1 - y / h; const px = w / 2 + (left ? -18 : 18) + (Math.random() - 0.5) * 10; g.save(); g.translate(px, y); g.rotate((Math.random() - 0.5) * 0.25);
      g.fillStyle = `rgba(255,255,255,${0.85 * fade})`; g.beginPath(); g.ellipse(0, 9, 9, 15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -14, 8, 9, 0, 0, 7); g.fill(); g.restore(); y += 30 + Math.random() * 6; left ^= 1; } },
    { color: "#1a1c1e", roughness: 0.05, clearcoat: 1, opacity: 0.5 }, x + 0.15, -L / 2 - 0.15, 2);
}
export { paint, steel, brass, chrome, glassMat, addMesh, bx, cy, rnd, pickR, cm, canvasTex, FONT };
