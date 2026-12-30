// Real 3D props for "The White Death", held by the flat character cards (cast.ts maps the toon's recorded grips into
// the world): the Mosin-Nagant rifle (Simo's iron-sight M/28-30 with white cloth wraps, the Soviet snipers' PU-scoped
// 91/30 with a glass lens), binoculars, a snowball, a clipboard, the round ink hands that grip them; the bullet with
// its trail and shock rings, snow / earth / felt debris, a tear-off calendar and a frosty thermometer.
// Everything is pooled; world.ts calls begin(), add() per pose from Stage.props, end().
import * as THREE from "three";
import { twoTone } from "./shade";
import { ctex } from "./paint";
import { NOINK } from "./ink";

type V3 = [number, number, number];
export type PropPose =
  | { k: "rifle"; o: V3; x: V3; y: V3; len: number; wrap: boolean; scope: boolean; pov?: boolean; bolt?: number }
  | { k: "ball"; at: V3; r: number; col: string; lumpy?: boolean }
  | { k: "binoc"; at: V3; right: V3; n: V3; s: number }
  | { k: "clip"; at: V3; right: V3; up: V3; n: V3; s: number }
  | { k: "bullet"; at: V3; dir: V3; len: number; trail: number }
  | { k: "chunk"; at: V3; r: number; col: string; rot: number }
  | { k: "calendar"; at: V3; yaw: number; s: number; page: string; tear?: { page: string; u: number }; post?: number }
  | { k: "thermo"; at: V3; yaw: number; s: number; temp: number; post?: number }
  | { k: "case"; at: V3; dir: V3; s: number }
  | { k: "tube"; a: V3; b: V3; r: number; col: string };
export type CalPage = { day: string; month: string; year: string; wd: string; fi: string; mark?: boolean };

// ---------------- materials ----------------
const mats = new Map<string, THREE.Material>();
const phong = (key: string, p: () => THREE.MeshPhongMaterialParameters) => {
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshPhongMaterial(p())); mats.set(key, m); }
  return m as THREE.MeshPhongMaterial;
};
const lamb = (key: string, p: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(p())); mats.set(key, m); }
  return m as THREE.MeshLambertMaterial;
};
/** walnut / birch stock: warm red-brown, long grain streaks, darker figure lines */
const woodTex = () => ctex("rifleWood2", 1024, 256, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#7c4526"); gr.addColorStop(0.45, "#6a3920"); gr.addColorStop(1, "#784226");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 9; i++) { const y = r() * 256, h = 18 + r() * 40, bg = g.createLinearGradient(0, y - h, 0, y + h); // broad soft figure bands
    bg.addColorStop(0, "rgba(60,24,8,0)"); bg.addColorStop(0.5, `rgba(${r() > 0.5 ? "60,24,8" : "190,120,70"},${0.08 + r() * 0.07})`); bg.addColorStop(1, "rgba(60,24,8,0)"); g.fillStyle = bg; g.fillRect(0, y - h, 1024, 2 * h); }
  for (let i = 0; i < 90; i++) { // fine grain, gently waving along the stock
    const y = r() * 256, a = 0.03 + r() * 0.08, w = 0.5 + r() * 0.8;
    g.strokeStyle = r() > 0.3 ? `rgba(52,20,6,${a})` : `rgba(214,140,82,${a * 0.7})`; g.lineWidth = w;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 24) g.lineTo(x, y + Math.sin(x / 90 + i * 0.7) * (1.5 + r() * 2.5)); g.stroke();
  }
  for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(48,18,6,${0.05 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * 1024, r() * 256, 30 + r() * 60, 2 + r() * 3, 0, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(30,12,4,${r() * 0.06})`; g.fillRect(r() * 1024, r() * 256, 2, 1); } // pores
  for (let i = 0; i < 0; i++) { g.strokeStyle = `rgba(40,16,6,${0.15 + r() * 0.2})`; g.lineWidth = 0.8; const x = r() * 1024, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 30, y + (r() - 0.5) * 6); g.stroke(); } // dings
});
const clothTex = () => ctex("wrapCloth", 128, 128, (g, r) => {
  g.fillStyle = "#e2dfd6"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) { g.fillStyle = `rgba(150,150,140,${0.08 + r() * 0.08})`; g.fillRect(0, i, 128, 1.5); g.fillRect(i, 0, 1.2, 128); }
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(160,150,130,${0.06 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * 128, r() * 128, 6 + r() * 14, 3 + r() * 6, r() * 3, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "rgba(120,118,108,0.25)"; g.lineWidth = 1.5; for (let y = 10; y < 128; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + 14); g.stroke(); }
});
const lensTex = () => ctex("scopeLens", 128, 128, (g) => {
  const gr = g.createRadialGradient(46, 42, 4, 64, 64, 64);
  gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.18, "#d9f4ff"); gr.addColorStop(0.55, "#3f86b8"); gr.addColorStop(1, "#0d2440");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.ellipse(84, 88, 10, 5, -0.6, 0, Math.PI * 2); g.fill();
});
// guns get a fuller cosine falloff (lamb 0.8) than the flat world so they read round and real; varnish + blued steel
const gun = (key: string, q: () => THREE.MeshPhongMaterialParameters) => { let m = mats.get(key); if (!m) { m = twoTone(new THREE.MeshPhongMaterial(q()), 0.15, 0.8, true); mats.set(key, m); } return m as THREE.MeshPhongMaterial; };
const WOOD = () => gun("pWood3", () => ({ map: woodTex(), specular: "#7a5638", shininess: 38 }));
const STEEL = () => gun("pSteel3", () => ({ color: "#33373e", specular: "#d4dae2", shininess: 60 }));
const BRASS = () => gun("pBrass3", () => ({ color: "#c69c45", specular: "#fff0b8", shininess: 70 }));
const CLOTH = () => { let m = mats.get("pCloth3"); if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ map: clothTex() }), 0.5, 0.6, true); mats.set("pCloth3", m); } return m as THREE.MeshLambertMaterial; };
const LENS = () => { let m = mats.get("pLens"); if (!m) { m = new THREE.MeshBasicMaterial({ map: lensTex() }); mats.set("pLens", m); } return m; };
const COPPER = () => phong("pCopper", () => ({ color: "#c7773a", specular: "#ffd6a8", shininess: 80 }));
const BLACK = () => gun("pBlack3", () => ({ color: "#1d1f24", specular: "#9aa2b0", shininess: 60 }));
const colMat = (c: string) => lamb("pc" + c, () => ({ color: c }));
/** hands / mitts: a soft rounded gradient (no hard two-tone split across the ball) */
const ballMat = (c: string) => { let m = mats.get("pb" + c); if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ color: c }), 0.35, 1, true); mats.set("pb" + c, m); } return m as THREE.MeshLambertMaterial; };

// ---------------- the rifle (unit length along +x, butt at 0, bore axis at y = 0, top +y, width along z) ----------------
// Mosin-Nagant 91/30 proportions (1232 mm): straight-wrist stock, receiver 0.30-0.41, tangent rear sight 0.43-0.495,
// upper handguard to the front band, nose cap at 0.935, 80 mm of bare barrel, front post at 0.98, cleaning rod below.
const ROD = (r0: number, r1: number, x0: number, x1: number, y: number, z = 0, n = 16) =>
  new THREE.CylinderGeometry(r1, r0, x1 - x0, n).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, z);
const BOX = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** smooth solid lofted along +x: superellipse sections between top(x) / bot(x), half-width hw(x); capped ends */
const loft = (xs: number[], top: (x: number) => number, bot: (x: number) => number, hw: (x: number) => number, pw = 2.6, n = 20) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], e = 2 / pw;
  const ring = (x: number) => { const t = top(x), b = bot(x), cy = (t + b) / 2, ry = (t - b) / 2, rz = hw(x), r: number[][] = [];
    for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); r.push([x, cy + ry * Math.sign(s) * Math.abs(s) ** e, rz * Math.sign(c) * Math.abs(c) ** e]); }
    return { r, cy }; };
  xs.forEach((x) => ring(x).r.forEach((p, j) => { pos.push(...p); uv.push(x * 3, j / n); }));
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const [x, dir] of [[xs[0], -1], [xs[xs.length - 1], 1]] as const) {
    const R = ring(x), c0 = pos.length / 3; pos.push(x, R.cy, 0); uv.push(x * 3, 0.5);
    R.r.forEach((p) => { pos.push(...p); uv.push(x * 3 + p[1] * 3, 0.5 + p[2] * 3); });
    for (let j = 0; j < n; j++) dir < 0 ? idx.push(c0, c0 + 1 + j, c0 + 2 + j) : idx.push(c0, c0 + 2 + j, c0 + 1 + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
};
const span = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** stock profile (side view): comb / bottom line and half-width along the rifle */
const STOCK = {
  top: (x: number) => x < 0.27 ? -0.052 + 0.036 * sm(0, 0.27, x) - 0.004 * Math.sin((x / 0.27) * Math.PI)
    : x < 0.31 ? -0.016 + 0.004 * sm(0.27, 0.31, x) : x < 0.43 ? -0.012 : 0.0035 - 0.0155 * (1 - sm(0.43, 0.47, x)),
  bot: (x: number) => x < 0.27 ? -0.152 + 0.097 * sm(0, 0.27, x) ** 0.8 : x < 0.43 ? -0.055 + 0.013 * sm(0.27, 0.34, x) : -0.036 + 0.014 * sm(0.43, 0.935, x),
  hw: (x: number) => x < 0.27 ? 0.0195 - 0.0045 * sm(0.12, 0.27, x) : x < 0.43 ? 0.015 + 0.0045 * sm(0.28, 0.34, x) : 0.0175 - 0.0035 * sm(0.45, 0.935, x),
};
const HG = { x0: 0.497, x1: 0.8, top: 0.0165, bot: -0.0015, hw: 0.0135 };
const RG = (() => {
  const stock = loft([...span(0, 0.27, 16), ...span(0.28, 0.43, 8).slice(1), ...span(0.44, 0.935, 14).slice(1)], STOCK.top, STOCK.bot, STOCK.hw, 2.4, 22);
  const plateXs = [-0.0045, 0.0015];
  const butt = loft(plateXs, () => STOCK.top(0) + 0.001, () => STOCK.bot(0) - 0.001, () => STOCK.hw(0) + 0.001, 2.4, 22);
  const hguard = loft(span(HG.x0, HG.x1, 6), (x) => HG.top - 0.002 * sm(0.7, 0.8, x), () => HG.bot, () => HG.hw, 2.2, 16);
  const handleZ = 0.058;
  return {
    stock, butt, hguard,
    // receiver: round body with a flat-sided front ring, the tang down the wrist
    receiver: ROD(0.0145, 0.0145, 0.3, 0.392, 0.0, 0, 18).scale(1, 1, 0.92),
    ring: ROD(0.0165, 0.0165, 0.392, 0.413, 0.0, 0, 6),
    tang: BOX(0.262, 0.302, -0.02, -0.011, -0.006, 0.006),
    barrel: ROD(0.0125, 0.0088, 0.413, 1.0, 0.0, 0, 18),
    crown: ROD(0.0094, 0.0094, 0.992, 1.0015, 0.0, 0, 18),
    bore: new THREE.CircleGeometry(0.0043, 12).rotateY(Math.PI / 2).translate(1.0017, 0, 0),
    // bolt: body behind the receiver, cocking knob, the handle (straight on Simo's, bent down on the sniper rifles)
    bolt: ROD(0.0095, 0.0095, 0.27, 0.39, 0.0015), // runs on inside the receiver: shows when the bolt is drawn back
    knobC: new THREE.SphereGeometry(0.0115, 14, 10).scale(1, 1, 1).translate(0.268, 0.0015, 0),
    handle: new THREE.CylinderGeometry(0.0045, 0.005, handleZ, 10).rotateX(Math.PI / 2).translate(0.31, 0.0, handleZ / 2 + 0.008),
    knob: new THREE.SphereGeometry(0.0095, 14, 10).translate(0.31, 0.0, handleZ + 0.01),
    handleB: new THREE.CylinderGeometry(0.0045, 0.005, 0.05, 10).rotateX(Math.PI / 2).rotateX(0.9).translate(0.31, -0.016, 0.026),
    knobB: new THREE.SphereGeometry(0.0095, 14, 10).translate(0.31, -0.034, 0.042),
    // tangent rear sight: base on the barrel, side ramps, the leaf and the slider with its notch
    rbase: BOX(0.43, 0.482, 0.009, 0.019, -0.0125, 0.0125),
    rampL: BOX(0.44, 0.478, 0.019, 0.025, 0.0085, 0.0125), rampR: BOX(0.44, 0.478, 0.019, 0.025, -0.0125, -0.0085),
    leaf: BOX(0.436, 0.497, 0.019, 0.0235, -0.0075, 0.0075),
    slideL: BOX(0.464, 0.474, 0.0235, 0.0335, 0.0019, 0.0085), slideR: BOX(0.464, 0.474, 0.0235, 0.0335, -0.0085, -0.0019),
    slideB: BOX(0.464, 0.474, 0.0235, 0.0275, -0.0019, 0.0019),
    // the sight picture (POV): only a thin U-notch on a slim stem, so the target stays clear
    pnL: BOX(0.466, 0.47, 0.0262, 0.0335, 0.0019, 0.0042), pnR: BOX(0.466, 0.47, 0.0262, 0.0335, -0.0042, -0.0019),
    pnB: BOX(0.466, 0.47, 0.0262, 0.0275, -0.0019, 0.0019), pnS: BOX(0.466, 0.47, 0.012, 0.0262, -0.0016, 0.0016),
    // front sight: base, post (+ protective ears on the Finnish rifle, a hood on the Soviet sniper rifle)
    fbase: BOX(0.968, 0.99, 0.006, 0.0125, -0.0052, 0.0052),
    post: BOX(0.976, 0.982, 0.0125, 0.0325, -0.0016, 0.0016),
    earL: BOX(0.969, 0.989, 0.009, 0.039, 0.0066, 0.0094), earR: BOX(0.969, 0.989, 0.009, 0.039, -0.0094, -0.0066),
    hood: new THREE.CylinderGeometry(0.0145, 0.0145, 0.026, 16, 1, true, -Math.PI * 0.75, Math.PI * 1.5).rotateZ(-Math.PI / 2).translate(0.979, 0.02, 0),
    // furniture: barrel bands, nose cap, magazine, trigger guard + trigger, cleaning rod
    band1: loft([0.56, 0.575], () => HG.top + 0.0025, (x) => STOCK.bot(x) - 0.0025, () => Math.max(HG.hw, STOCK.hw(0.567)) + 0.0025, 2.4, 18),
    band2: loft([0.792, 0.808], () => HG.top + 0.0015, (x) => STOCK.bot(x) - 0.0025, () => Math.max(HG.hw, STOCK.hw(0.8)) + 0.0025, 2.4, 18),
    cap: loft([0.915, 0.936], () => 0.0135, (x) => STOCK.bot(x) - 0.002, () => STOCK.hw(0.925) + 0.002, 2.4, 18),
    mag: loft(span(0.335, 0.418, 4), () => -0.04, (x) => -0.074 + 0.006 * sm(0.39, 0.418, x), (x) => 0.0125 - 0.003 * sm(0.4, 0.418, x), 3.2, 16),
    guard: BOX(0.296, 0.336, -0.058, -0.053, -0.006, 0.006),
    loop: new THREE.TorusGeometry(0.0165, 0.0028, 8, 18, Math.PI * 1.05).rotateZ(Math.PI * 0.98).translate(0.316, -0.056, 0),
    trig: new THREE.TorusGeometry(0.012, 0.0022, 6, 12, Math.PI * 0.55).rotateZ(Math.PI * 1.15).translate(0.322, -0.047, 0),
    rod: ROD(0.003, 0.003, 0.62, 0.99, -0.0175, 0, 8),
    rodTip: ROD(0.0052, 0.0052, 0.99, 1.0, -0.0175, 0, 10),
    slot1: BOX(0.11, 0.142, -0.128, -0.096, -0.021, 0.021), slot2: BOX(0.84, 0.866, -0.03, -0.016, -0.0165, 0.0165),
    // PU scope (91/30 sniper): tube over the receiver, eye-piece and objective bells, turrets, rings + side mount
    tube: ROD(0.0118, 0.0118, 0.26, 0.5, 0.058),
    eye: ROD(0.0165, 0.0122, 0.215, 0.268, 0.058),
    obj: ROD(0.0122, 0.0175, 0.475, 0.545, 0.058),
    turret: new THREE.CylinderGeometry(0.0098, 0.0098, 0.022, 16).translate(0.38, 0.074, 0),
    turret2: new THREE.CylinderGeometry(0.0088, 0.0088, 0.02, 16).rotateX(Math.PI / 2).translate(0.38, 0.058, 0.016),
    ring1: ROD(0.0142, 0.0142, 0.3, 0.315, 0.058), ring2: ROD(0.0142, 0.0142, 0.44, 0.455, 0.058),
    mount1: BOX(0.298, 0.317, 0.012, 0.05, -0.0065, 0.0065), mount2: BOX(0.438, 0.457, 0.012, 0.05, -0.0065, 0.0065),
    rail: BOX(0.3, 0.455, 0.0, 0.014, -0.019, -0.012),
    lens: new THREE.CircleGeometry(0.0158, 24).rotateY(Math.PI / 2).translate(0.5455, 0.058, 0),
    lensB: new THREE.CircleGeometry(0.0148, 24).rotateY(-Math.PI / 2).translate(0.2145, 0.058, 0),
  };
})();
/** white cloth strips wound round the stock, handguard and butt (Simo's winter rifle): rings that hug the real section */
const WRAPS = (() => {
  const gs: THREE.BufferGeometry[] = [];
  const wrap = (x: number, w: number, tw: number, onHG: boolean) => {
    const top = (onHG ? HG.top : x > 0.43 ? Math.max(STOCK.top(x), 0.0095) : STOCK.top(x)) + 0.004, bot = STOCK.bot(x) - 0.004, hw = Math.max(STOCK.hw(x), onHG ? HG.hw : 0) + 0.004;
    gs.push(loft(span(x - w / 2, x + w / 2, 3), (xx) => top + 0.0016 * Math.sin(((xx - x) / w) * Math.PI), () => bot, () => hw, 2.3, 18)
      .translate(-x, 0, 0).rotateX(tw).translate(x, 0, 0));
  };
  for (const [x, w, tw] of [[0.535, 0.05, 0.1], [0.68, 0.075, -0.08], [0.88, 0.05, 0.1]]) wrap(x, w, tw, x > 0.5 && x < 0.79);
  for (const [x, w, tw] of [[0.1, 0.07, 0.05]]) wrap(x, w, tw, false);
  return gs;
})();

/** the bore sits this far (x length) above the recorded grip line */
export const RIFLE_UP = 0.022;
/** working the bolt: b runs 0 -> 1 (0-0.22 lift the handle, 0.22-0.5 draw back, 0.5-0.78 push home, 0.78-1 turn down) */
export const BOLT_LIFT = 1.45, BOLT_DRAW = 0.085;
export const boltPhase = (b: number) => {
  const c = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  if (b <= 0 || b >= 1) return { lift: 0, back: 0 };
  return b < 0.5 ? { lift: c(b / 0.22), back: c((b - 0.22) / 0.28) } : { lift: c((1 - b) / 0.22), back: c((0.78 - b) / 0.28) };
};
type RifleObj = { g: THREE.Group; bg: THREE.Group; scope: THREE.Object3D[]; wraps: THREE.Object3D[]; fin: THREE.Object3D[]; sov: THREE.Object3D[]; rear: THREE.Object3D[]; pov: THREE.Object3D[] };
const makeRifle = (): RifleObj => {
  const g = new THREE.Group(), bg = new THREE.Group(); bg.matrixAutoUpdate = false; g.add(bg);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, to: THREE.Group = g) => { const me = new THREE.Mesh(geo, m); me.castShadow = true; to.add(me); return me; };
  add(RG.stock, WOOD()); add(RG.hguard, WOOD());
  const rear = (["rbase", "rampL", "rampR", "leaf", "slideL", "slideR", "slideB"] as const).map((k) => add(RG[k], STEEL()));
  const pov = (["pnL", "pnR", "pnB", "pnS"] as const).map((k) => add(RG[k], STEEL()));
  for (const k of ["butt", "receiver", "ring", "tang", "barrel", "crown",
    "fbase", "post", "band1", "band2", "cap", "mag", "guard", "loop", "trig", "rod", "rodTip"] as const) add(RG[k], STEEL());
  add(RG.bore, BLACK()); add(RG.slot1, BLACK()); add(RG.slot2, BLACK());
  add(RG.bolt, STEEL(), bg); add(RG.knobC, STEEL(), bg); // the bolt group turns (lift) and slides (draw) on the bore axis
  const fin = [add(RG.handle, STEEL(), bg), add(RG.knob, STEEL(), bg), add(RG.earL, STEEL()), add(RG.earR, STEEL())];
  const sov = [add(RG.handleB, STEEL(), bg), add(RG.knobB, STEEL(), bg), add(RG.hood, STEEL())];
  const scope = [add(RG.tube, BLACK()), add(RG.eye, BLACK()), add(RG.obj, BLACK()), add(RG.turret, BLACK()), add(RG.turret2, BLACK()),
    add(RG.ring1, STEEL()), add(RG.ring2, STEEL()), add(RG.mount1, STEEL()), add(RG.mount2, STEEL()), add(RG.rail, STEEL()), add(RG.lens, LENS()), add(RG.lensB, LENS())];
  const wraps = WRAPS.map((w) => add(w, CLOTH()));
  g.matrixAutoUpdate = false;
  return { g, bg, scope, wraps, fin, sov, rear, pov };
};

// ---------------- small things ----------------
const lumpy = (() => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + 0.08 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  g.computeVertexNormals(); return g; })();
const SPHERE = new THREE.SphereGeometry(1, 32, 22);
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 20, 1).translate(0, 0.5, 0);
const binocGeo = (() => ({
  barrel: new THREE.CylinderGeometry(1, 1.05, 2.2, 16).rotateX(Math.PI / 2), // along z (toward the camera)
  bell: new THREE.CylinderGeometry(1.18, 1.18, 0.5, 16).rotateX(Math.PI / 2).translate(0, 0, 1.15),
  eyecup: new THREE.CylinderGeometry(0.75, 0.75, 0.5, 14).rotateX(Math.PI / 2).translate(0, 0, -1.25),
  bridge: new THREE.BoxGeometry(1.6, 0.7, 1.2),
  glass: new THREE.CircleGeometry(0.95, 18).translate(0, 0, 1.41),
}))();
const clipGeo = { board: new THREE.BoxGeometry(1, 1, 0.04), paper: new THREE.PlaneGeometry(0.86, 0.84), clip: new THREE.BoxGeometry(0.36, 0.12, 0.08) };
const paperTex = () => ctex("clipPaper", 256, 256, (g, r) => {
  g.fillStyle = "#f6f3ea"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9; i++) { g.fillStyle = "#8c93a3"; g.fillRect(24, 34 + i * 22, 90 + r() * 110, 5); }
});
const bulletGeo = (() => {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(0.4, 0), new THREE.Vector2(0.5, 0.12), new THREE.Vector2(0.5, 1.4)];
  for (let i = 1; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector2(Math.max(0.015, 0.5 * Math.cos((k * Math.PI) / 2) ** 0.75), 1.4 + 2.0 * k)); }
  return new THREE.LatheGeometry(pts, 20).translate(0, -1.7, 0).rotateZ(-Math.PI / 2); // axis +x, centred
})();
const trailGeo = new THREE.CylinderGeometry(1, 0, 1, 14, 1, true).translate(0, -0.5, 0).rotateZ(Math.PI / 2); // tip at -x
const ringGeo = new THREE.TorusGeometry(1, 0.05, 6, 32).rotateY(Math.PI / 2);
const chunkGeo = new THREE.IcosahedronGeometry(1, 0);
/** 7.62x54R empty case (metres, axis +x, rim at 0): rimmed, tapered body, shoulder, neck, open mouth */
const caseGeo = (() => {
  const pts = [[0, 0], [0.0072, 0], [0.0072, 0.0016], [0.0061, 0.0024], [0.0061, 0.0034], [0.0072, 0.0036], [0.0066, 0.039], [0.0047, 0.0448], [0.0043, 0.0455], [0.0043, 0.0536], [0.0038, 0.0536], [0.0038, 0.05]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 18).translate(0, -0.027, 0).rotateZ(-Math.PI / 2);
})();

// ---------------- calendar + thermometer ----------------
export const calTex = (c: CalPage) => ctex(`cal|${c.day}|${c.month}|${c.year}|${c.mark ? 1 : 0}`, 512, 640, (g, r) => {
  g.fillStyle = "#f4efe2"; g.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,100,70,${r() * 0.05})`; g.fillRect(r() * 512, r() * 640, 2, 2); }
  g.fillStyle = "#b3262b"; g.fillRect(0, 0, 512, 150);
  g.fillStyle = "#f4efe2"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 70px 'Bebas Neue', 'Arial Black', Impact, sans-serif"; g.fillText(c.month, 256, 62);
  g.font = "700 34px Georgia, 'Times New Roman', serif"; g.fillText(`${c.fi}  ·  ${c.year}`, 256, 122);
  g.fillStyle = "#1c1a1e"; g.font = "900 300px Georgia, 'Times New Roman', serif"; g.fillText(c.day, 256, 360);
  g.fillStyle = "#b3262b"; g.font = "800 44px Georgia, 'Times New Roman', serif"; g.fillText(c.wd, 256, 560);
  g.fillStyle = "#1c1a1e"; g.font = "700 44px Georgia, 'Times New Roman', serif"; g.fillText(c.year, 256, 612);
  if (c.mark) { g.strokeStyle = "rgba(196,26,32,0.9)"; g.lineWidth = 14; g.beginPath(); g.ellipse(258, 365, 170, 150, -0.08, 0.2, Math.PI * 2.1); g.stroke(); }
  for (const x of [120, 256, 392]) { g.fillStyle = "#3a3436"; g.beginPath(); g.arc(x, 14, 9, 0, Math.PI * 2); g.fill(); }
});
const thermoTex = () => ctex("thermoBoard", 160, 640, (g, r) => {
  g.fillStyle = "#f2f2ec"; g.fillRect(0, 0, 160, 640);
  g.fillStyle = "#1c1a1e"; g.textAlign = "right"; g.textBaseline = "middle";
  // +30 at y 70 ... -50 at y 560 (matches T_Y below)
  for (let v = 30; v >= -50; v -= 2) {
    const y = 70 + ((30 - v) / 80) * 490, big = v % 10 === 0;
    g.fillRect(big ? 88 : 98, y - 1.5, big ? 30 : 18, 3);
    if (big) { g.font = `800 ${v === -40 ? 34 : 26}px Arial, sans-serif`; g.fillStyle = v === -40 ? "#b3262b" : "#1c1a1e"; g.fillText(v > 0 ? "+" + v : String(v).replace("-", "−"), 82, y); g.fillStyle = "#1c1a1e"; }
  }
  g.textAlign = "center"; g.font = "800 30px Arial, sans-serif"; g.fillText("°C", 80, 32);
  g.fillStyle = "#3b5ea8"; g.fillRect(0, 600, 160, 40);
  // frost creeping in from the edges
  for (let i = 0; i < 260; i++) { const e = r() < 0.5 ? r() * 26 : 160 - r() * 26, y = r() * 640; g.fillStyle = `rgba(230,242,255,${0.3 + r() * 0.5})`; g.beginPath(); g.arc(r() < 0.5 ? e : r() * 160, r() < 0.7 ? y : (r() < 0.5 ? r() * 30 : 610 + r() * 30), 1 + r() * 4, 0, Math.PI * 2); g.fill(); }
});
const calGeo = { back: new THREE.BoxGeometry(1.14, 1.4, 0.06), stack: new THREE.BoxGeometry(1, 1.25, 0.16), page: new THREE.PlaneGeometry(1, 1.25, 4, 4), bar: new THREE.BoxGeometry(1.06, 0.12, 0.2) };
const pageMat = new Map<string, THREE.MeshLambertMaterial>();
const pageOf = (key: string, c?: CalPage) => { let m = pageMat.get(key); if (!m) { m = twoTone(new THREE.MeshLambertMaterial({ map: calTex(c!), side: THREE.DoubleSide })); pageMat.set(key, m); } return m; };
export const CAL: Record<string, CalPage> = {};
export const calPage = (key: string, c: CalPage) => { CAL[key] = c; return key; };

type CalObj = { g: THREE.Group; page: THREE.Mesh; tear: THREE.Mesh; pivot: THREE.Group; post: THREE.Mesh };
type ThermoObj = { g: THREE.Group; col: THREE.Mesh; stake: THREE.Mesh };

export class Props3D {
  private root: THREE.Group;
  private rifles: RifleObj[] = []; private ri = 0;
  private balls: THREE.Mesh[] = []; private bi = 0;
  private tubes: THREE.Mesh[] = []; private tbi = 0;
  private binocs: THREE.Group[] = []; private ni = 0;
  private clips: THREE.Group[] = []; private ci = 0;
  private bullets: { g: THREE.Group; trail: THREE.Mesh; r1: THREE.Mesh; r2: THREE.Mesh }[] = []; private ui = 0;
  private cals: CalObj[] = []; private ki = 0;
  private thermos: ThermoObj[] = []; private ti = 0;
  private cases: THREE.Mesh[] = []; private si = 0;
  private chunks: THREE.InstancedMesh; private hi = 0;
  private m = new THREE.Matrix4(); private sh = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private c = new THREE.Color();
  private X = new THREE.Vector3(); private Y = new THREE.Vector3(); private Z = new THREE.Vector3(); private P = new THREE.Vector3();

  constructor(parent: THREE.Object3D) {
    this.root = new THREE.Group(); parent.add(this.root);
    this.chunks = new THREE.InstancedMesh(chunkGeo, lamb("pChunk", () => ({ color: "#ffffff" })), 1500);
    this.chunks.count = 0; this.chunks.frustumCulled = false; this.chunks.castShadow = false;
    this.chunks.setColorAt(0, this.c.set("#ffffff"));
    this.root.add(this.chunks);
  }
  begin() { this.tbi = 0; this.ri = this.bi = this.ni = this.ci = this.ui = this.ki = this.ti = this.hi = this.si = 0; }
  private basis(o: V3, x: V3, y: V3, s: number) {
    this.X.set(...x).normalize(); this.Y.set(...y); this.Y.addScaledVector(this.X, -this.Y.dot(this.X)).normalize(); this.Z.crossVectors(this.X, this.Y);
    this.m.makeBasis(this.X, this.Y, this.Z).scale(this.P.set(s, s, s)).setPosition(o[0], o[1], o[2]);
    return this.m;
  }
  add(p: PropPose) {
    switch (p.k) {
      case "rifle": {
        if (this.ri >= this.rifles.length) { const r = makeRifle(); this.root.add(r.g); this.rifles.push(r); }
        const r = this.rifles[this.ri++];
        r.g.visible = true; r.g.matrix.copy(this.basis(p.o, p.x, p.y, p.len)); r.g.matrix.multiply(this.sh.makeTranslation(0, RIFLE_UP, 0));
        if (p.pov) r.g.matrix.multiply(this.sh.makeScale(1, 1, 0.55)); // down the sights: a slimmer stock, so the target stays clear
        const bp = boltPhase(p.bolt ?? 0);
        r.bg.matrix.makeRotationX(-bp.lift * BOLT_LIFT).setPosition(-bp.back * BOLT_DRAW, 0, 0);
        r.g.matrixWorldNeedsUpdate = true;
        for (const s of r.scope) s.visible = p.scope;
        for (const w of r.wraps) w.visible = p.wrap && !p.pov;
        for (const s of r.rear) s.visible = !p.pov;
        for (const s of r.pov) s.visible = !!p.pov;
        for (const s of r.fin) s.visible = !p.scope;
        for (const s of r.sov) s.visible = p.scope;
        break;
      }
      case "tube": { // a sleeve / arm: a rounded tube from a to b
        if (this.tbi >= this.tubes.length) { const m = new THREE.Mesh(TUBE, ballMat("#000")); m.castShadow = true; this.root.add(m); this.tubes.push(m); }
        const m = this.tubes[this.tbi++], A = new THREE.Vector3(...p.a), D = new THREE.Vector3(...p.b).sub(A), L = D.length();
        m.visible = true; m.material = ballMat(p.col); m.position.copy(A);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); m.scale.set(p.r, L, p.r);
        break;
      }
      case "ball": {
        if (this.bi >= this.balls.length) { const b = new THREE.Mesh(SPHERE, colMat("#000")); b.castShadow = true; this.root.add(b); this.balls.push(b); }
        const b = this.balls[this.bi++];
        b.visible = true; b.geometry = p.lumpy ? lumpy : SPHERE; b.material = p.lumpy ? colMat(p.col) : ballMat(p.col);
        b.position.set(...p.at); b.scale.setScalar(p.r); b.rotation.set(p.r * 40, p.r * 70, 0);
        break;
      }
      case "binoc": {
        if (this.ni >= this.binocs.length) {
          const g = new THREE.Group();
          for (const sd of [-1, 1]) {
            for (const [geo, m] of [[binocGeo.barrel, BLACK()], [binocGeo.bell, BLACK()], [binocGeo.eyecup, colMat("#2b2420")], [binocGeo.glass, LENS()]] as [THREE.BufferGeometry, THREE.Material][]) {
              const me = new THREE.Mesh(geo, m); me.position.x = sd * 1.25; g.add(me);
            }
          }
          g.add(new THREE.Mesh(binocGeo.bridge, BLACK()));
          g.matrixAutoUpdate = false; this.root.add(g); this.binocs.push(g);
        }
        const g = this.binocs[this.ni++];
        this.Y.set(...p.right); this.Z.set(...p.n); this.X.copy(this.Y); this.Y.crossVectors(this.Z, this.X).normalize();
        g.matrix.makeBasis(this.X, this.Y, this.Z).scale(this.P.setScalar(p.s)).setPosition(...p.at); g.matrixWorldNeedsUpdate = true; g.visible = true;
        break;
      }
      case "clip": {
        if (this.ci >= this.clips.length) {
          const g = new THREE.Group();
          g.add(new THREE.Mesh(clipGeo.board, colMat("#a8713f")));
          const pp = new THREE.Mesh(clipGeo.paper, lamb("pPaper", () => ({ map: paperTex() }))); pp.position.set(0, -0.04, 0.025); g.add(pp);
          const cl = new THREE.Mesh(clipGeo.clip, STEEL()); cl.position.set(0, 0.47, 0.04); g.add(cl);
          g.matrixAutoUpdate = false; this.root.add(g); this.clips.push(g);
        }
        const g = this.clips[this.ci++];
        this.X.set(...p.right); this.Y.set(...p.up); this.Z.set(...p.n);
        g.matrix.makeBasis(this.X, this.Y, this.Z).scale(this.P.set(p.s, p.s * 1.32, p.s)).setPosition(...p.at); g.matrixWorldNeedsUpdate = true; g.visible = true;
        break;
      }
      case "bullet": {
        if (this.ui >= this.bullets.length) {
          const g = new THREE.Group();
          const b = new THREE.Mesh(bulletGeo, COPPER()); b.castShadow = true; g.add(b);
          const tm = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.42, depthWrite: false, fog: false });
          const trail = new THREE.Mesh(trailGeo, tm); trail.layers.set(NOINK); g.add(trail);
          const rm = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false, fog: false });
          const r1 = new THREE.Mesh(ringGeo, rm), r2 = new THREE.Mesh(ringGeo, rm); r1.layers.set(NOINK); r2.layers.set(NOINK); g.add(r1, r2);
          this.root.add(g); this.bullets.push({ g, trail, r1, r2 });
        }
        const B = this.bullets[this.ui++], L = p.len;
        B.g.visible = true; B.g.position.set(...p.at);
        B.g.quaternion.setFromUnitVectors(this.X.set(1, 0, 0), this.Y.set(...p.dir).normalize());
        B.g.children[0].scale.setScalar(L / 3.4);
        B.trail.scale.set(p.trail, L * 0.16, L * 0.16); B.trail.position.set(-L * 0.4, 0, 0);
        B.r1.position.set(-L * 1.4, 0, 0); B.r1.scale.setScalar(L * 0.22);
        B.r2.position.set(-L * 3.2, 0, 0); B.r2.scale.setScalar(L * 0.34);
        break;
      }
      case "case": {
        if (this.si >= this.cases.length) { const m = new THREE.Mesh(caseGeo, BRASS()); m.castShadow = true; this.root.add(m); this.cases.push(m); }
        const m = this.cases[this.si++];
        m.visible = true; m.position.set(...p.at); m.scale.setScalar(p.s * 1.25);
        m.quaternion.setFromUnitVectors(this.X.set(1, 0, 0), this.Y.set(...p.dir).normalize());
        break;
      }
      case "chunk": {
        if (this.hi >= 1500) return;
        this.e.set(p.rot, p.rot * 1.7, p.rot * 0.6); this.q.setFromEuler(this.e);
        this.m.compose(this.P.set(...p.at), this.q, this.X.setScalar(p.r));
        this.chunks.setMatrixAt(this.hi, this.m); this.chunks.setColorAt(this.hi, this.c.set(p.col)); this.hi++;
        break;
      }
      case "calendar": {
        if (this.ki >= this.cals.length) {
          const g = new THREE.Group();
          g.add(new THREE.Mesh(calGeo.back, WOOD()));
          const st = new THREE.Mesh(calGeo.stack, colMat("#e9e2cf")); st.position.set(0, -0.06, 0.11); g.add(st);
          const bar = new THREE.Mesh(calGeo.bar, colMat("#3a3436")); bar.position.set(0, 0.6, 0.12); g.add(bar);
          const page = new THREE.Mesh(calGeo.page, pageOf("blank", { day: "", month: "", year: "", wd: "", fi: "" })); page.position.set(0, -0.06, 0.192); g.add(page);
          const pivot = new THREE.Group(); pivot.position.set(0, 0.565, 0.2); g.add(pivot);
          const tear = new THREE.Mesh(calGeo.page, page.material); tear.position.set(0, -0.625, 0.004); pivot.add(tear);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1, 0.16).translate(0, -0.5, 0), WOOD()); post.position.set(0, -0.7, -0.02); g.add(post);
          for (const ch of [...g.children, tear]) ch.castShadow = true;
          this.root.add(g); this.cals.push({ g, page, tear, pivot, post });
        }
        const C = this.cals[this.ki++];
        C.g.visible = true; C.g.position.set(...p.at); C.g.rotation.set(0, p.yaw, 0); C.g.scale.setScalar(p.s);
        C.page.material = pageOf(p.page, CAL[p.page]);
        C.post.visible = !!p.post; if (p.post) C.post.scale.y = p.post / p.s;
        if (p.tear && p.tear.u < 1) {
          const u = p.tear.u;
          C.pivot.visible = true; (C.tear.material as THREE.Material) = pageOf(p.tear.page, CAL[p.tear.page]);
          C.pivot.rotation.set(-u * 2.4, u * 0.6, u * 0.8); C.pivot.position.set(u * 0.9, 0.565 + u * 0.7, 0.2 + u * 0.8);
        } else C.pivot.visible = false;
        break;
      }
      case "thermo": {
        if (this.ti >= this.thermos.length) {
          const g = new THREE.Group();
          const bm = lamb("pThermo", () => ({ map: thermoTex() }));
          const board = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1, 0.03), [colMat("#d9d9d2"), colMat("#d9d9d2"), colMat("#d9d9d2"), colMat("#d9d9d2"), bm, colMat("#d9d9d2")]);
          board.position.y = 0.5; g.add(board);
          const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.86, 12), new THREE.MeshPhongMaterial({ color: "#dff1ff", transparent: true, opacity: 0.35, shininess: 90, specular: "#ffffff", depthWrite: false }));
          glass.position.set(0.055, 0.52, 0.03); glass.layers.set(NOINK); g.add(glass);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), phong("pRed", () => ({ color: "#d22a2a", specular: "#ffb0b0", shininess: 80 }))); bulb.position.set(0.055, 0.075, 0.03); g.add(bulb);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 1, 8).translate(0, 0.5, 0), phong("pRed", () => ({ color: "#d22a2a" }))); col.position.set(0.055, 0.09, 0.03); g.add(col);
          const stake = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.12).translate(0, -0.5, 0), WOOD()); stake.position.set(0, 0.1, -0.08); g.add(stake);
          for (const ch of g.children) ch.castShadow = true;
          this.root.add(g); this.thermos.push({ g, col, stake });
        }
        const T = this.thermos[this.ti++];
        T.g.visible = true; T.g.position.set(...p.at); T.g.rotation.set(0, p.yaw, 0.02); T.g.scale.setScalar(p.s);
        T.stake.scale.y = ((p.post ?? 0.4) + 0.1 * p.s) / p.s;
        // board texture: +30 at 70 px ... -50 at 560 px of 640 (top = board y 1)
        const top = 1 - (70 + ((30 - p.temp) / 80) * 490) / 640;
        T.col.scale.y = Math.max(0.005, top - 0.09);
        break;
      }
    }
  }
  end() {
    for (let i = this.ri; i < this.rifles.length; i++) this.rifles[i].g.visible = false;
    for (let i = this.bi; i < this.balls.length; i++) this.balls[i].visible = false;
    for (let i = this.tbi; i < this.tubes.length; i++) this.tubes[i].visible = false;
    for (let i = this.ni; i < this.binocs.length; i++) this.binocs[i].visible = false;
    for (let i = this.ci; i < this.clips.length; i++) this.clips[i].visible = false;
    for (let i = this.ui; i < this.bullets.length; i++) this.bullets[i].g.visible = false;
    for (let i = this.ki; i < this.cals.length; i++) this.cals[i].g.visible = false;
    for (let i = this.ti; i < this.thermos.length; i++) this.thermos[i].g.visible = false;
    for (let i = this.si; i < this.cases.length; i++) this.cases[i].visible = false;
    this.chunks.count = this.hi; this.chunks.instanceMatrix.needsUpdate = true; if (this.chunks.instanceColor) this.chunks.instanceColor.needsUpdate = true;
  }
}
