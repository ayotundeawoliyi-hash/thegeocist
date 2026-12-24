// Helpers for the "roads" sets (UK roundabout + motorway): world-scale UV boxes, a local placement frame for batched
// pieces, London terraced houses / shops, street furniture, painted road decals and UK signs.
import * as THREE from "three";
import { Batch, std, stdMap, ctex, fit, LAT, lit, litMap, brickTex, plasterTex, rbox, panel, channelTex, metal, jit, rng } from "../kit";

export const TAU = Math.PI * 2;
export const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** BoxGeometry whose UVs are in metres / tile (so one material tiles evenly on any size) */
const buv = new Map<string, THREE.BufferGeometry>();
export const boxUV = (w: number, h: number, d: number, tile = 3) => {
  const key = [w, h, d, tile].map((v) => v.toFixed(3)).join("|"); let g = buv.get(key); if (g) return g;
  g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, (uv.getX(k) * dims[f][0]) / tile, (uv.getY(k) * dims[f][1]) / tile); }
  buv.set(key, g); return g;
};
/** a local frame (origin x,z + yaw) that drops pieces into a Batch: local +z = the facade's outward normal */
export class Frame {
  c: number; s: number;
  constructor(public bt: Batch, public x: number, public z: number, public ry: number, public y0 = 0) { this.c = Math.cos(ry); this.s = Math.sin(ry); }
  w(lx: number, lz: number): [number, number] { return [this.x + lx * this.c + lz * this.s, this.z - lx * this.s + lz * this.c]; }
  add(g: THREE.BufferGeometry, m: THREE.Material, lx: number, ly: number, lz: number, lry = 0) { const [x, z] = this.w(lx, lz); this.bt.add(g, m, x, this.y0 + ly, z, this.ry + lry); }
}
const tilted = new Map<string, THREE.BufferGeometry>();
export const tilt = (key: string, g: THREE.BufferGeometry, rx: number, rz = 0) => { let o = tilted.get(key); if (!o) { o = g.clone().rotateX(rx).rotateZ(rz); tilted.set(key, o); } return o; };

// ---------------- textures ----------------
export const slateTex = (base = "#4b4f5c") => ctex("rd_slate" + base, 512, 512, (g, r) => {
  g.fillStyle = "#2c2f38"; g.fillRect(0, 0, 512, 512);
  for (let y = 0, row = 0; y < 512; y += 32, row++) for (let x = row % 2 ? -24 : 0; x < 512; x += 48) { g.fillStyle = jit(r, base, 0.12, 4, 0.1); g.fillRect(x + 1.5, y + 1.5, 45, 29); g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(x + 1.5, y + 1.5, 45, 4); }
});
export const tileTex = () => ctex("rd_rooftile", 512, 512, (g, r) => {
  g.fillStyle = "#6e2f20"; g.fillRect(0, 0, 512, 512);
  for (let y = 0, row = 0; y < 512; y += 28, row++) for (let x = row % 2 ? -16 : 0; x < 512; x += 32) { g.fillStyle = jit(r, "#b45a3a", 0.14, 5, 0.1); g.beginPath(); g.roundRect(x + 1, y + 1, 30, 26, [0, 0, 10, 10]); g.fill(); }
});
/** shop fascia sign */
export const fasciaTex = (text: string, bg: string, fg = "#ffffff", sub = "") => ctex("rd_fascia" + text + bg, 1024, 192, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 192); g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 172);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, text, 512, sub ? 80 : 98, 118, 900, '"DejaVu Serif", Georgia, serif', "900");
  if (sub) { g.font = `700 40px ${LAT}`; g.fillText(sub, 512, 156); }
});
export const awningTex = (a: string, b: string) => ctex("rd_awn" + a + b, 256, 128, (g) => { for (let x = 0; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? a : b; g.fillRect(x, 0, 32, 128); } g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 110, 256, 18); });
/** a lit shop window: shelves, goods, warm light */
export const shopWinTex = (seed: number) => ctex("rd_shopwin" + seed, 512, 256, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#fff1c8"); gr.addColorStop(1, "#e9b870"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let y = 50; y < 256; y += 62) { g.fillStyle = "#8a5a32"; g.fillRect(0, y + 40, 512, 8); for (let x = 8; x < 500; x += 18 + r() * 14) { g.fillStyle = pickc(r); const h = 14 + r() * 26; g.fillRect(x, y + 40 - h, 10 + r() * 8, h); } }
  g.fillStyle = "rgba(60,40,20,0.5)"; g.fillRect(0, 0, 512, 6);
});
const pickc = (r: () => number) => ["#d8342c", "#2f6fd0", "#f2c531", "#3aa357", "#ffffff", "#e8762a", "#8a3fc0"][Math.floor(r() * 7)];
/** a glowing window (curtains, warm room) for dusk / night */
export const roomTex = (k: number) => ctex("rd_room" + k, 128, 160, (g, r) => {
  const gr = g.createRadialGradient(64, 70, 10, 64, 80, 110); gr.addColorStop(0, k % 2 ? "#fff0c0" : "#ffe2a8"); gr.addColorStop(1, k % 3 ? "#e8a050" : "#d98a5a"); g.fillStyle = gr; g.fillRect(0, 0, 128, 160);
  g.fillStyle = ["#b0303a", "#2d5a9a", "#3c7a3c", "#8a5fb0"][k % 4]; g.fillRect(0, 0, 26, 160); g.fillRect(102, 0, 26, 160);
  if (k % 2) { g.fillStyle = "rgba(60,30,20,0.55)"; g.beginPath(); g.ellipse(64 + (r() - 0.5) * 30, 120, 18, 30, 0, 0, 7); g.fill(); g.beginPath(); g.arc(64 + (r() - 0.5) * 20, 80, 12, 0, 7); g.fill(); }
});

// ---------------- UK signs ----------------
/** blue circle with three white arrows going clockwise (mandatory roundabout) */
export const rbSignTex = () => ctex("rd_rbsign", 256, 256, (g) => {
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill(); g.fillStyle = "#1f5fbf"; g.beginPath(); g.arc(128, 128, 116, 0, TAU); g.fill();
  g.strokeStyle = "#fff"; g.fillStyle = "#fff"; g.lineWidth = 18; g.lineCap = "butt";
  for (let i = 0; i < 3; i++) { const a0 = (i / 3) * TAU - Math.PI / 2 + 0.25, a1 = a0 + 1.45; g.beginPath(); g.arc(128, 128, 62, a0, a1); g.stroke();
    const hx = 128 + Math.cos(a1) * 62, hy = 128 + Math.sin(a1) * 62, tx = -Math.sin(a1), ty = Math.cos(a1); g.beginPath();
    g.moveTo(hx + tx * 26, hy + ty * 26); g.lineTo(hx + Math.cos(a1) * 24 - tx * 4, hy + Math.sin(a1) * 24 - ty * 4); g.lineTo(hx - Math.cos(a1) * 24 - tx * 4, hy - Math.sin(a1) * 24 - ty * 4); g.fill(); }
});
/** red-bordered give-way triangle (point down) */
export const giveWayTex = () => ctex("rd_giveway", 256, 256, (g) => {
  g.fillStyle = "#d4182a"; g.beginPath(); g.moveTo(10, 24); g.lineTo(246, 24); g.lineTo(128, 236); g.closePath(); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(46, 46); g.lineTo(210, 46); g.lineTo(128, 192); g.closePath(); g.fill();
  g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "GIVE", 128, 78, 34, 120, LAT, "900"); fit(g, "WAY", 128, 112, 34, 90, LAT, "900");
});
/** black/white roundabout chevrons pointing LEFT (traffic goes clockwise) */
export const chevronTex = () => ctex("rd_chev", 512, 192, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 192); g.fillStyle = "#141414";
  for (let i = 0; i < 4; i++) { const x = 70 + i * 120; g.beginPath(); g.moveTo(x + 50, 20); g.lineTo(x - 20, 96); g.lineTo(x + 50, 172); g.lineTo(x + 92, 172); g.lineTo(x + 22, 96); g.lineTo(x + 92, 20); g.closePath(); g.fill(); }
  g.strokeStyle = "#141414"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 182);
});
/** keep-left bollard face: blue disc, white arrow down-left */
export const keepLeftTex = () => ctex("rd_keepleft", 256, 256, (g) => {
  g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#1f5fbf"; g.beginPath(); g.arc(128, 128, 96, 0, TAU); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 22; g.lineCap = "round"; g.beginPath(); g.moveTo(166, 90); g.lineTo(100, 156); g.stroke();
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(80, 176); g.lineTo(84, 116); g.lineTo(140, 172); g.closePath(); g.fill();
});
/** white painted arrow decal (left + ahead) for an approach lane, on transparent */
export const laneArrowTex = (kind: "left" | "ahead" | "leftahead") => ctex("rd_arrow" + kind, 128, 512, (g) => {
  g.fillStyle = "#f2f2ea"; g.fillRect(52, 160, 24, 352); g.beginPath(); g.moveTo(64, 30); g.lineTo(16, 170); g.lineTo(112, 170); g.closePath();
  if (kind !== "left") g.fill();
  if (kind !== "ahead") { g.beginPath(); g.moveTo(64, 300); g.quadraticCurveTo(40, 220, 18, 210); g.lineTo(18, 190); g.lineTo(-10, 240); g.lineTo(28, 262); g.lineTo(26, 236); g.quadraticCurveTo(40, 240, 52, 320); g.closePath(); g.fill(); }
});
/** inverted give-way triangle road marking (outline) */
export const triMarkTex = () => ctex("rd_trimark", 256, 512, (g) => {
  g.strokeStyle = "#f2f2ea"; g.lineWidth = 22; g.lineJoin = "miter"; g.beginPath(); g.moveTo(24, 20); g.lineTo(232, 20); g.lineTo(128, 490); g.closePath(); g.stroke();
});
/** big painted word on the road (e.g. SLOW), letters stretched along the road */
export const roadWordTex = (word: string) => ctex("rd_word" + word, 512, 1024, (g) => {
  g.fillStyle = "#f2f2ea"; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(256, 512); g.scale(1, 3.2); g.font = `900 150px ${LAT}`; g.fillText(word, 0, 0); g.restore();
});
export const decalMat = (t: THREE.Texture, rough = 0.7) => { const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: rough, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData.noInk = true; return m; };

// ---------------- London terraced houses ----------------
type HouseMats = { brick: THREE.Material[]; stucco: THREE.Material; slate: THREE.Material; frame: THREE.Material; glass: THREE.Material; sill: THREE.Material; rooms: THREE.Material[]; doors: THREE.Material[];
  chimney: THREE.Material; pot: THREE.Material; rail: THREE.Material; hedge: THREE.Material; step: THREE.Material; gutter: THREE.Material };
let HM: HouseMats | null = null;
export const houseMats = (): HouseMats => HM ??= {
  brick: [["#a3543a", "#d8cbb8"], ["#c79a5e", "#e6dcc6"], ["#8e4630", "#d0c2ae"], ["#b8713f", "#ddd0bc"]].map(([b, m]) => stdMap(brickTex(b, m, "rd" + b), { roughness: 0.92 })),
  stucco: stdMap(plasterTex("#f3ece0", "rd"), { roughness: 0.9 }), slate: stdMap(slateTex(), { roughness: 0.7 }),
  frame: std("#f7f5ef", 0.5), glass: new THREE.MeshPhysicalMaterial({ color: "#1d2c45", roughness: 0.08, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.6 }), sill: std("#e3ddd0", 0.8),
  rooms: [0, 1, 2, 3, 4, 5].map((k) => litMap(roomTex(k), 1.05)),
  doors: ["#b0202a", "#1f3f7a", "#24603a", "#16161a", "#e0b020", "#2f8a8a"].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1 })),
  chimney: stdMap(brickTex("#9a4c34", "#cdbfaa", "rdch"), { roughness: 0.9 }), pot: std("#b5643e", 0.8), rail: std("#18181c", 0.4), hedge: std("#3f8a2c", 0.95), step: std("#d9d4c8", 0.85), gutter: std("#1d1e22", 0.5),
};
/** one terraced house at frame f (facade on local z=0 facing +z, x in [-w/2, w/2]); returns the facade top height */
export function house(f: Frame, w: number, H: number, D: number, seed: number, o: { stuccoGround?: boolean; lights?: number; shop?: boolean; garden?: boolean } = {}) {
  const M = houseMats(), r = rng(seed * 17 + 3), brick = M.brick[seed % M.brick.length];
  f.add(boxUV(w, H, D, 2.6), brick, 0, H / 2, -D / 2);
  if (o.stuccoGround && !o.shop) f.add(boxUV(w + 0.02, 3.4, 0.14, 3), M.stucco, 0, 1.7, 0.02);
  // cornice + parapet line + string course
  f.add(boxUV(w + 0.04, 0.32, 0.36, 2), M.sill, 0, H - 0.1, 0.12); f.add(boxUV(w + 0.02, 0.16, 0.2, 2), M.sill, 0, 3.55, 0.06);
  // roof: two slate slabs + ridge
  const pitch = 0.62, half = D / 2, rise = half * Math.tan(pitch), L = half / Math.cos(pitch) + 0.35;
  f.add(tilt("rf" + w + L, boxUV(w + 0.08, 0.14, L, 2.2), pitch), M.slate, 0, H + rise / 2 + 0.05, -half / 2 + 0.12);
  f.add(tilt("rb" + w + L, boxUV(w + 0.08, 0.14, L, 2.2), -pitch), M.slate, 0, H + rise / 2 + 0.05, -half * 1.5 - 0.12);
  f.add(boxUV(w + 0.1, 0.16, 0.22, 1), M.gutter, 0, H + rise + 0.07, -half);
  f.add(boxUV(w + 0.1, 0.14, 0.18, 1), M.gutter, 0, H - 0.02, 0.32);
  // chimney stack on the party wall with pots
  if (seed % 2 === 0) { f.add(boxUV(1.0, 1.7, 1.2, 1.5), M.chimney, w / 2, H + rise + 0.55, -half); f.add(boxUV(1.12, 0.14, 1.32, 1), M.sill, w / 2, H + rise + 1.42, -half);
    for (const k of [-0.25, 0.22]) f.add(new THREE.CylinderGeometry(0.13, 0.16, 0.5, 10), M.pot, w / 2 + k, H + rise + 1.72, -half); }
  // upper windows: 2 per floor (sash windows: frame, glass or lit room, glazing bars, sill, lintel)
  const win = (x: number, y: number, ww: number, wh: number, litK: number) => {
    f.add(boxUV(ww + 0.2, wh + 0.2, 0.12, 1), M.frame, x, y, 0.04);
    f.add(new THREE.PlaneGeometry(ww, wh), litK >= 0 ? M.rooms[litK % M.rooms.length] : M.glass, x, y, 0.105);
    f.add(boxUV(0.06, wh, 0.05, 1), M.frame, x, y, 0.13); f.add(boxUV(ww, 0.07, 0.05, 1), M.frame, x, y + 0.04, 0.13);
    f.add(boxUV(ww + 0.34, 0.1, 0.3, 1), M.sill, x, y - wh / 2 - 0.15, 0.14); f.add(boxUV(ww + 0.3, 0.2, 0.08, 1), M.sill, x, y + wh / 2 + 0.2, 0.08);
  };
  const lightsK = o.lights ?? 0.35;
  for (const x of [-w * 0.24, w * 0.24]) win(x, 5.2, 1.0, 1.55, r() < lightsK ? Math.floor(r() * 6) : -1);
  if (o.shop) return;
  // ground floor: a bay window + front door with fanlight and step
  const dx = seed % 2 ? -w * 0.28 : w * 0.28, bx = -dx;
  f.add(boxUV(2.0, 2.6, 0.6, 2), M.stucco, bx, 1.35, 0.3); f.add(boxUV(2.2, 0.2, 0.8, 1), M.sill, bx, 2.72, 0.32);
  f.add(new THREE.PlaneGeometry(1.6, 1.5), r() < lightsK + 0.15 ? M.rooms[seed % 6] : M.glass, bx, 1.6, 0.61); f.add(boxUV(0.07, 1.5, 0.05, 1), M.frame, bx - 0.4, 1.6, 0.63); f.add(boxUV(0.07, 1.5, 0.05, 1), M.frame, bx + 0.4, 1.6, 0.63);
  f.add(boxUV(1.75, 0.09, 0.08, 1), M.frame, bx, 2.37, 0.62); f.add(boxUV(1.75, 0.09, 0.08, 1), M.frame, bx, 0.83, 0.62);
  f.add(boxUV(1.3, 2.5, 0.1, 1), M.frame, dx, 1.3, 0.02); f.add(boxUV(1.05, 2.0, 0.08, 1), M.doors[(seed * 7) % M.doors.length], dx, 1.12, 0.07);
  f.add(new THREE.PlaneGeometry(0.95, 0.32), M.rooms[(seed + 2) % 6], dx, 2.36, 0.08); f.add(new THREE.SphereGeometry(0.05, 8, 6), metal("#d9b44a", 0.3), dx + 0.36, 1.1, 0.14);
  f.add(boxUV(1.5, 0.16, 0.5, 1), M.step, dx, 0.08, 0.25);
  // front garden: low wall + black railings + a little hedge
  if (o.garden !== false) {
    f.add(boxUV(w - 1.6, 0.4, 0.28, 1.5), brick, -0.8 * Math.sign(dx) * 0 - (dx > 0 ? 0.8 : -0.8), 0.2, 1.9);
    for (let x = -w / 2 + 0.2; x < w / 2 - 0.1; x += 0.24) if (Math.abs(x - dx) > 0.75) f.add(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 5), M.rail, x, 0.75, 1.9);
    f.add(boxUV(w - 1.7, 0.05, 0.05, 1), M.rail, dx > 0 ? -0.8 : 0.8, 1.08, 1.9);
    f.add(boxUV(w * 0.4, 0.6, 0.7, 1), M.hedge, bx, 0.3, 1.3);
  }
}
/** a ground-floor shop: lit window, fascia sign (own texture), striped awning, door */
export function shopFront(p: THREE.Object3D, f: Frame, w: number, name: string, bg: string, seed: number, aw: [string, string]) {
  const M = houseMats(); const [x, z] = f.w(0, 0);
  f.add(boxUV(w, 3.3, 0.3, 2), new THREE.MeshPhysicalMaterial({ color: bg, roughness: 0.3, clearcoat: 0.6 }), 0, 1.65, 0.1);
  const g = new THREE.Group(); g.position.set(x, f.y0, z); g.rotation.y = f.ry; p.add(g);
  panel(g, w - 0.4, 0.62, new THREE.MeshStandardMaterial({ map: fasciaTex(name, bg), roughness: 0.5, emissive: "#ffffff", emissiveMap: fasciaTex(name, bg), emissiveIntensity: 0.25 }), 0, 3.0, 0.27);
  const win = panel(g, w * 0.58, 1.9, litMap(shopWinTex(seed), 1.0), -w * 0.14, 1.45, 0.26); win.userData.noInk = true;
  const dr = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 0.06), M.glass); dr.position.set(w * 0.34, 1.1, 0.26); g.add(dr);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.06, 1.3), [std("#888"), std("#888"), new THREE.MeshStandardMaterial({ map: awningTex(...aw), roughness: 0.8 }), std(aw[0]), new THREE.MeshStandardMaterial({ map: awningTex(...aw) }), std(aw[0])]);
  awn.position.set(0, 2.62, 0.85); awn.rotation.x = 0.32; awn.castShadow = true; g.add(awn);
  return g;
}

// ---------------- street furniture ----------------
/** UK street lamp: grey-green column, swan-neck arm, glowing head; facing local +z */
export function lampPost(bt: Batch, x: number, z: number, ry: number, h = 7.5, y0 = 0) {
  const f = new Frame(bt, x, z, ry, y0), col = std("#3c4a44", 0.5), head = std("#d7dbdf", 0.4);
  f.add(new THREE.CylinderGeometry(0.09, 0.15, h, 10), col, 0, h / 2, 0); f.add(new THREE.CylinderGeometry(0.2, 0.22, 0.6, 10), col, 0, 0.3, 0);
  f.add(boxUV(0.12, 0.12, 1.5, 1), col, 0, h - 0.05, 0.7); f.add(boxUV(0.5, 0.16, 0.8, 1), head, 0, h - 0.05, 1.4);
  f.add(new THREE.BoxGeometry(0.4, 0.04, 0.62), lit("#ffe6a8", 2.6), 0, h - 0.15, 1.4);
}
export const LAMP_GLOW = (k = 2.6) => lit("#ffe6a8", k);
