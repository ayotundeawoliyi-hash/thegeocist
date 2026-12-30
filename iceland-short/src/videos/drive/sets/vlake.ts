// The vodka short's night lake: a clinker rowboat full of pipe, two villages asleep on the two shores, border markers
// down the middle, a watchtower sweeping its searchlight. Warm lantern light against deep blue and violet.
import * as THREE from "three";
import { staticFile } from "remotion";
import { Ctx, V3 } from "../core";
import { LakeWater } from "./wlake_water";
import { needTex, phMat, wbox } from "./winterTown";
import { needPH, ph } from "./phProps";
import { PRESETS, V, add, bake, box, kit, canvasTex, clean, hang, glow, mood, rnd, std } from "./vkit";
import { needPuppets, Puppet } from "./puppet";
import { birch, church, flags, gableHouse, ivangorod, izba, narva, redTower, spire } from "./vnation";
needPH(["metal_jug"]);
needTex(["oak_veneer_01", "dark_wooden_planks", "roof_slates_02"]);
needPH(["wooden_lantern_01", "wooden_crate_01", "wine_bottles_01", "wooden_bucket_01"]);
needPuppets(["planner", "partner", "guard", "brother", "customer", "guard2", "oldman"]);
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
let NRM: THREE.Texture; PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/wlake/waternormals.jpg")).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; NRM = t; }));

/** where the lake view looks from the boat: the far view is composed round this azimuth */
export const AZ = Math.atan2(-4.9, -3.9);
export const PIPE = "#3fa7a0";

// ------------------------------------------------------------------------------------------------ the rowboat
const HL = 1.9; const bx = (s: number) => 0.7 * (1 - Math.pow(Math.max(0, s), 2.5) * 0.975) * (1 - Math.pow(Math.max(0, -s), 2) * 0.3);
const top = (s: number) => 0.44 + 0.2 * Math.pow(Math.max(0, s), 2.2) + 0.06 * s * s, keel = (s: number) => -0.18 + 0.3 * Math.pow(Math.max(0, s), 4) + 0.05 * s * s;
const sect = (s: number, v: number): [number, number] => { const a = (v * Math.PI) / 2; return [bx(s) * Math.pow(Math.sin(a), 0.72), keel(s) + (top(s) - keel(s)) * (0.25 * v + 0.75 * (1 - Math.cos(a)))]; };
function strip(rows: (s: number) => THREE.Vector3[], n = 44, uvS = 2.4) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; const m = rows(0).length;
  for (let i = 0; i <= n; i++) { const s = -1 + (2 * i) / n; rows(s).forEach((p, k) => { pos.push(p.x, p.y, p.z); uv.push(k * 0.13, (i / n) * uvS); }); }
  for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + m; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function rowboat() {
  const B = new THREE.Group(), wood = (c: string, r = 0.55) => { const m = phMat("oak_veneer_01", 1, { color: c, rough: r, nscale: 0.8 }); m.side = THREE.DoubleSide; return m; };
  const hull = wood("#c9a27a"), dark = wood("#9a7658"), red = wood("#3f8f96", 0.42), cream = wood("#f4ead6", 0.5), inner = wood("#c4a484", 0.7), trim = wood("#8a6248", 0.45), iron = std("#2c2a30", { metalness: 0.7, roughness: 0.4 });
  for (const sg of [1, -1]) {
    for (let k = 0; k < 6; k++) {   // six overlapping planks a side: each one stands proud of the one below
      const v0 = k / 6 - (k ? 0.012 : 0), v1 = (k + 1) / 6, m = k === 5 ? red : k === 4 ? cream : k % 2 ? hull : dark;
      add(B, strip((s) => { const [a, ya] = sect(s, v0), [b, yb] = sect(s, v1), f = Math.min(1, bx(s) * 5); return [V(s * HL, ya - 0.004, sg * a), V(s * HL, ya - 0.004, sg * (a + 0.026 * f)), V(s * HL, (ya + yb) / 2, sg * ((a + b) / 2 + 0.02 * f)), V(s * HL, yb, sg * (b + 0.008 * f))]; }), k % 2 && k < 4 ? hull : m);
    }
    add(B, strip((s) => [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => { const [z, y] = sect(s, v); return V(s * HL, y + 0.01, sg * Math.max(0, z - 0.016)); })), inner);
    const rail = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => { const s = -1 + i / 12; return V(s * HL, top(s) + 0.012, sg * (bx(s) + 0.012)); }));
    const rg = new THREE.TubeGeometry(rail, 60, 0.034, 8); add(B, rg, trim);
    for (let k = 0; k < 9; k++) { const s = -0.86 + k * 0.205, c = new THREE.CatmullRomCurve3([0.1, 0.35, 0.6, 0.8, 0.98].map((v) => { const [z, y] = sect(s, v); return V(s * HL, y + 0.02, sg * Math.max(0, z - 0.03)); })); add(B, new THREE.TubeGeometry(c, 12, 0.02, 6), trim); }
    const lock = add(B, new THREE.TorusGeometry(0.05, 0.012, 8, 20, Math.PI), iron, [0.25, top(0.13) + 0.09, sg * (bx(0.13) + 0.02)]); lock.rotation.set(Math.PI, Math.PI / 2, 0);
  }
  // transom, stem, floor, seats
  const tr = new THREE.Shape(); for (let i = 0; i <= 12; i++) { const [z, y] = sect(-1, i / 12); i ? tr.lineTo(z, y) : tr.moveTo(z, y); } for (let i = 12; i >= 0; i--) { const [z, y] = sect(-1, i / 12); tr.lineTo(-z, y); }
  const tg = new THREE.ExtrudeGeometry(tr, { depth: 0.05, bevelEnabled: false }); tg.rotateY(-Math.PI / 2); add(B, tg, red, [-HL + 0.02, 0, 0]);
  const stem = new THREE.CatmullRomCurve3([V(HL * 0.93, -0.12, 0), V(HL * 1.0, 0.1, 0), V(HL * 1.03, 0.4, 0), V(HL * 1.035, 0.82, 0)]); add(B, new THREE.TubeGeometry(stem, 20, 0.042, 8), trim); add(B, new THREE.SphereGeometry(0.05, 16, 12), cream, [HL * 1.035, 0.84, 0]);
  const fl = new THREE.Shape(); const N = 30; for (let i = 0; i <= N; i++) { const s = -0.98 + (1.86 * i) / N, z = bx(s) * 0.7; i ? fl.lineTo(s * HL, z) : fl.moveTo(s * HL, z); } for (let i = N; i >= 0; i--) { const s = -0.98 + (1.86 * i) / N; fl.lineTo(s * HL, -bx(s) * 0.7); }
  const fg = new THREE.ShapeGeometry(fl); fg.rotateX(-Math.PI / 2); const fm = phMat("dark_wooden_planks", 1.2, { color: "#b98a5e" }); fm.side = THREE.DoubleSide; add(B, fg, fm, [0, 0.06, 0]);
  for (const x of [-1.45, 0.3, 1.25]) add(B, wbox(x > 1 ? 0.3 : 0.26, 0.035, 2 * bx(x / HL) - 0.05), cream, [x, 0.33, 0]);
  // joinery: knees under the seats, a breasthook in the bow, quarter knees, floor slats, keel, copper rivets along the laps
  for (const x of [-1.45, 0.3, 1.25]) for (const sg of [-1, 1]) { const b = bx(x / HL), k = new THREE.Shape(); k.moveTo(0, 0); k.lineTo(0.2, 0); k.quadraticCurveTo(0.05, 0.03, 0.02, 0.16); k.lineTo(0, 0.16); add(B, new THREE.ExtrudeGeometry(k, { depth: 0.045, bevelEnabled: false }).rotateY(sg > 0 ? Math.PI / 2 : -Math.PI / 2), trim, [x + (sg > 0 ? -0.022 : 0.022), 0.35, sg * (b - 0.05)]); box(B, 0.05, 0.27, 0.05, trim, [x, 0.19, sg * b * 0.42]); }
  const bh = new THREE.Shape(); bh.moveTo(0, 0); bh.quadraticCurveTo(-0.3, 0.05, -0.42, 0.27); bh.quadraticCurveTo(-0.3, 0, -0.42, -0.27); bh.quadraticCurveTo(-0.3, -0.05, 0, 0); add(B, new THREE.ExtrudeGeometry(bh, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2), trim, [HL * 0.985, 0.64, 0]);
  for (let k = -3; k <= 3; k++) box(B, 2.5 - Math.abs(k) * 0.22, 0.022, 0.085, k % 2 ? inner : hull, [-0.15, 0.076, k * 0.118]); for (let k = 0; k < 5; k++) box(B, 0.06, 0.02, 0.84, trim, [-1.15 + k * 0.5, 0.066, 0]);
  const cop = std("#c98a5a", { metalness: 0.4, roughness: 0.55 }), rv: THREE.Matrix4[] = []; for (const sg of [-1, 1]) for (let k = 1; k < 6; k++) for (let i = 0; i < 13; i++) { const s = -0.93 + i * 0.145, [z, y] = sect(s, k / 6 + 0.012); rv.push(new THREE.Matrix4().makeTranslation(s * HL, y + 0.006, sg * (z + 0.026 * Math.min(1, bx(s) * 5)))); } const rm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0085, 8, 6), cop, rv.length); rv.forEach((m, i) => rm.setMatrixAt(i, m)); rm.userData.noInk = true; rm.frustumCulled = false; B.add(rm);
  // her name on both bows, a mooring ring with its painter, two cleats, a baling tin
  const nt = canvasTex(512, 128, (g) => { g.clearRect(0, 0, 512, 128); g.fillStyle = "#fff4da"; g.textAlign = "center"; g.font = 'italic 900 104px "DejaVu Serif", "DejaVu Sans", serif'; g.fillText("Катя", 256, 100); }); for (const sg of [-1, 1]) { const s0 = 0.5, a = V(s0 * HL, 0, bx(s0)), b = V((s0 + 0.2) * HL, 0, bx(s0 + 0.2)), n = add(B, new THREE.PlaneGeometry(0.42, 0.105), std("#ffffff", { map: nt, transparent: true, roughness: 0.8 }), [(a.x + b.x) / 2, 0.435, sg * ((a.z + b.z) / 2 + 0.036)], false); n.rotation.y = sg > 0 ? Math.atan2(a.z - b.z, b.x - a.x) : Math.PI - Math.atan2(a.z - b.z, b.x - a.x); n.renderOrder = 1; }
  const rp = std("#d9a860", { roughness: 1 }); add(B, new THREE.TorusGeometry(0.045, 0.01, 8, 20), iron, [HL * 1.045, 0.5, 0]).rotation.y = Math.PI / 2; add(B, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(HL * 1.06, 0.47, 0.01), V(HL * 1.09, 0.34, 0.05), V(HL * 1.0, 0.4, 0.17), V(HL * 0.9, 0.655, 0.2), V(HL * 0.86, 0.5, 0.09), V(1.36, 0.385, 0.06)]), 50, 0.016, 8), rp); for (const sg of [-1, 1]) { const x = -1.55, z = sg * bx(x / HL); box(B, 0.05, 0.05, 0.04, iron, [x, top(x / HL) + 0.05, z]); add(B, new THREE.CapsuleGeometry(0.014, 0.13, 4, 10).rotateZ(Math.PI / 2), iron, [x, top(x / HL) + 0.08, z]); }
  add(B, new THREE.CylinderGeometry(0.075, 0.065, 0.12, 20, 1, true), std("#a8a4b0", { metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }), [-1.62, 0.14, 0.2]);
  // two oars: stowed along the seats, or out on their locks and pulling
  const oars = [1, -1].map((sg) => { const o = new THREE.Group(); add(o, new THREE.CylinderGeometry(0.021, 0.025, 1.9, 12).rotateX(Math.PI / 2), hull, [0, 0, 0.35]); const bl = add(o, new THREE.SphereGeometry(0.5, 24, 12), cream, [0, 0, 1.5]); bl.scale.set(0.2, 0.035, 0.6); const tp = add(o, new THREE.SphereGeometry(0.5, 24, 12, 0, 7, 0, 7), red, [0, 0, 1.66]); tp.scale.set(0.185, 0.04, 0.3); add(o, new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12).rotateX(Math.PI / 2), dark, [0, 0, 0]); add(o, new THREE.CylinderGeometry(0.02, 0.026, 0.2, 12).rotateX(Math.PI / 2), trim, [0, 0, -0.62]); o.userData.sg = sg; B.add(o); return o; }); B.userData.oars = oars;
  return B;
}

/** one loose coil of pipe, slightly irregular */
function coil(n: number, r0: number, y: number, rad: number, mat: THREE.Material, seed = 1) {
  const R = rnd(seed * 911), pts: THREE.Vector3[] = []; for (let i = 0; i <= n * 20; i++) { const a = (i / 20) * Math.PI * 2, k = Math.floor(i / 20); pts.push(V(Math.cos(a) * (r0 + Math.sin(a * 0.37 + k) * 0.045), y + (i / 20) * rad * 1.75 + Math.sin(a * 1.7) * 0.012, Math.sin(a) * (r0 + Math.cos(a * 0.53 + k * 2) * 0.045))); } void R;
  const e = pts[pts.length - 1]; if (seed === 2) pts.push(V(e.x - 0.03, e.y - 0.06, e.z + 0.12), V(e.x - 0.12, e.y - 0.2, e.z + 0.14));   // tuck the loose end down
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 36, rad, 12);
}

// ------------------------------------------------------------------------------------------------ the two shores
/** a spruce with n skirts of drooping boughs */
const sprig = () => { const g: THREE.BufferGeometry[] = [], n = 9; for (let k = 0; k < n; k++) { const u = k / (n - 1), R0 = 0.3 * (1 - u * 0.86), H = 0.2, c = new THREE.ConeGeometry(R0, H, 44, 4, true), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), d = 0.5 - y / H, w = 0.5 + 0.5 * Math.cos(a * 11 + k * 1.7), v = 0.5 + 0.5 * Math.cos(a * 4 + k * 2.3), j = 1 + d * d * (0.16 * w + 0.14 * v - 0.12); p.setX(i, x * j); p.setZ(i, z * j); p.setY(i, y - d * d * (0.035 + 0.035 * w)); } c.computeVertexNormals(); c.translate(0, 0.2 + u * 0.72, 0); g.push(c); } const tr = new THREE.CylinderGeometry(0.018, 0.028, 0.2, 10); tr.translate(0, 0.08, 0); g.push(tr); return g; };
const tree = () => { const g: THREE.BufferGeometry[] = []; for (let k = 0; k < 5; k++) { const c = new THREE.ConeGeometry(0.3 - k * 0.048, 0.36, 18, 3, true); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), d = 0.5 - y / 0.36, j = 1 + 0.2 * d * Math.cos(a * 9 + k); p.setX(i, x * j); p.setZ(i, z * j); p.setY(i, y - 0.05 * d * d * Math.cos(a * 9 + k) - 0.03 * d * d); } c.computeVertexNormals(); c.translate(0, 0.24 + k * 0.165, 0); g.push(c); } return g; };
function shores(R: THREE.Group) {
  const r = rnd(77), D = 88;
  // rolling hills all round, darker and bluer with distance
  for (const [rad, h, c, sd] of [[250, 46, "#3c495e", 3], [175, 27, "#2c3a48", 8], [118, 11, "#1f2c33", 21]] as [number, number, string, number][]) {
    const pos: number[] = [], idx: number[] = [], n = 240; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, y = h * (0.42 + 0.3 * Math.sin(a * 5 + sd) + 0.18 * Math.sin(a * 11 + sd * 2) + 0.1 * Math.sin(a * 23 + sd)); pos.push(Math.sin(a) * rad, -1, Math.cos(a) * rad, Math.sin(a) * rad * 1.06, Math.max(1.5, y), Math.cos(a) * rad * 1.06); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false }); m.userData.noInk = true; add(R, g, m, [0, 0, 0], false);
  }
  const bank = new THREE.Mesh(new THREE.RingGeometry(D - 6, 190, 120, 1).rotateX(-Math.PI / 2), std("#2f3a34", { roughness: 1 })); bank.position.y = 0.35; bank.userData.noInk = true; R.add(bank);
  // firs
  const parts = tree(), mat = std("#3c5a4c", { roughness: 1, side: THREE.DoubleSide }), N = 760; const o = new THREE.Object3D();
  parts.forEach((g) => { const im = new THREE.InstancedMesh(g, mat, N); im.userData.noInk = true; const q = rnd(31); for (let i = 0; i < N; i++) { const a = q() * 6.2832, d = D + 3 + q() * q() * 46, h = 5 + q() * 7, c = q(); let da = Math.abs(((a - AZ + 9.42478) % 6.2832) - Math.PI); da = Math.abs(da - 0.15); o.position.set(Math.sin(a) * d, 0.2, Math.cos(a) * d); o.scale.set(h * 0.85, da < 0.14 && d < D + 26 ? 0.001 : h, h * 0.85); o.rotation.y = c * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.frustumCulled = false; R.add(im); });
  // Russia on the left, Estonia on the right
  const at = (a: number, d: number): V3 => [Math.sin(a) * d, 0.35, Math.cos(a) * d], face = (a: number) => a + Math.PI; let k = 0;
  for (const [o, d] of [[0.05, 3], [0.082, 1], [0.118, 5], [0.2, 2], [0.235, 5], [0.27, 2]]) izba(R, at(AZ + o, D + d), face(AZ + o) + (r() - 0.5) * 0.5, 0.86, ["#9a6a4a", "#a8785a", "#86604e"][k % 3], ["#3f86a8", "#4a9a78", "#b0584a"][k++ % 3]);
  church(R, at(AZ + 0.1, D + 13), face(AZ + 0.1), 1.0); ivangorod(R, at(AZ + 0.19, D + 17), face(AZ + 0.19), 1.05);
  for (const [o, d] of [[0.035, 2], [0.066, 0], [0.1, 1], [0.137, 0], [0.215, 0], [0.252, 1]]) birch(R, at(AZ + o, D + d - 1.5), 4.2 + r() * 1.6, k++);
  narva(R, at(AZ - 0.1, D + 9), face(AZ - 0.1), 1.0); for (const [o, d, c, st] of [[0.05, 4, "#e0b48a", 1], [0.158, 4, "#c98a7c", 0], [0.19, 6, "#d8c08a", 1], [0.222, 4, "#8fb0b8", 0], [0.255, 6, "#cf9a90", 1]] as [number, number, string, number][]) gableHouse(R, at(AZ - o, D + d), face(AZ - o), 0.85, c, !!st); redTower(R, at(AZ - 0.142, D + 12), 1.3, 5); spire(R, at(AZ - 0.205, D + 20), 0.8);
  // little landing stages with a lamp, boats pulled up beside them, along both shores
  for (const o of [0.075, 0.16, -0.06, -0.15]) { const g = new THREE.Group(); g.position.set(...at(AZ + o, D - 5)); g.rotation.y = face(AZ + o); R.add(g); const w = kit("planks", "#7a6656"); box(g, 1.6, 0.14, 6, w, [0, 0.35, -1]); for (const x of [-0.7, 0.7]) for (const z of [-2, 0, 1.8]) box(g, 0.16, 1.4, 0.16, w, [x, 0.1, z]); box(g, 0.08, 1.7, 0.08, w, [0.7, 1.2, 1.8]); add(g, new THREE.SphereGeometry(0.13, 12, 8), std("#ffd890", { emissive: "#ffc060", emissiveIntensity: 2 }), [0.7, 2.1, 1.8], false); glow(g, [0.7, 2.1, 1.9], 2.6, "#ffa448", 0.6); const b = add(g, new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std(o > 0 ? "#a8604c" : "#4f7a98", { side: THREE.DoubleSide }), [-2, 0.4, 0.6]); b.scale.set(0.55, 0.45, 1.6); }
}

/** the guards' tower on the left shore: a timber lattice, a lit cabin, a searchlight that sweeps the water */
function tower(R: THREE.Group) {
  const G = new THREE.Group(), a = AZ + 0.155, d = 46, w = kit("planks", "#8a7058"), H = 8.2; G.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); G.lookAt(0, 0, 0); R.add(G);
  const isl = add(G, new THREE.SphereGeometry(4.6, 32, 12), std("#38443c", { roughness: 1 }), [0, -0.5, -0.5]); isl.scale.set(1.3, 0.24, 1);
  const beam = (p: THREE.Vector3, q: THREE.Vector3, r: number) => { const m = add(G, new THREE.CylinderGeometry(r, r, p.distanceTo(q), 6), w); m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); };
  const c = (i: number, y: number) => { const k = 1.5 - (y / H) * 0.6; return V([-1, 1, 1, -1][i] * k, y, [-1, -1, 1, 1][i] * k); };
  for (let i = 0; i < 4; i++) { beam(c(i, 0), c(i, H), 0.11); for (let k = 0; k < 4; k++) { const y0 = (k * H) / 4, y1 = ((k + 1) * H) / 4, j = (i + 1) % 4; beam(c(i, y1), c(j, y1), 0.07); beam(c(i, y0), c(j, y1), 0.05); beam(c(j, y0), c(i, y1), 0.05); } }
  add(G, new THREE.BoxGeometry(2.7, 0.16, 2.7), w, [0, H, 0]); add(G, new THREE.BoxGeometry(2, 0.85, 2), kit("planks", "#7a6a58"), [0, H + 0.5, 0]); const lit = new THREE.MeshBasicMaterial({ color: "#ffbe66", fog: false }); lit.userData.noInk = true; add(G, new THREE.BoxGeometry(1.86, 0.8, 1.86), lit, [0, H + 1.3, 0], false);
  for (let i = 0; i < 4; i++) add(G, new THREE.BoxGeometry(0.12, 0.85, 0.12), w, [[-1, 1, 1, -1][i] * 0.95, H + 1.3, [-1, -1, 1, 1][i] * 0.95]); add(G, new THREE.ConeGeometry(2.05, 1.05, 4).rotateY(Math.PI / 4), kit("slate", "#7a4a40"), [0, H + 2.2, 0]); glow(G, [0, H + 1.3, 1.4], 6, "#ff9d42", 0.5);
  const S = new THREE.Group(); S.position.set(0, H + 1.05, 1.5); G.add(S); const L = 60, cg = new THREE.CylinderGeometry(3.6, 0.16, L, 40, 1, true).translate(0, L / 2, 0).rotateX(Math.PI / 2);
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, vertexShader: "varying float d; varying vec3 n; varying vec3 e; void main(){ d = position.z / 60.0; vec4 m = modelViewMatrix * vec4(position,1.0); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
    fragmentShader: "varying float d; varying vec3 n; varying vec3 e; void main(){ float r = pow(abs(dot(n, e)), 1.6); gl_FragColor = vec4(vec3(1.0,0.93,0.72) * r * pow(1.0 - d, 1.5) * 0.55, 1.0); }" });
  const cone = add(S, cg, cm, [0, 0, 0], false); cone.renderOrder = 4; glow(S, [0, 0, 0.2], 5.5, "#fff0c0", 0.95); S.name = "search"; return S;
}

/** the border: striped posts with little red lamps, running away down the middle of the lake */
function border(R: THREE.Group) {
  const lamp = new THREE.MeshBasicMaterial({ color: "#ff5040", fog: false }); lamp.userData.noInk = true; const a = AZ + 0.0, tx = canvasTex(32, 128, (g) => { for (let k = 0; k < 6; k++) { g.fillStyle = ["#d23c30", "#3f9a58"][k % 2]; g.fillRect(0, k * 21.4, 32, 22); } g.fillStyle = "#f4ead8"; for (let k = 1; k < 6; k++) g.fillRect(0, k * 21.4 - 2, 32, 4); }), te = canvasTex(32, 128, (g) => { for (let k = 0; k < 6; k++) { g.fillStyle = ["#3a86d0", "#22202c", "#f4ead8"][k % 3]; g.fillRect(0, k * 21.4, 32, 22); } }), mk = (x: THREE.Texture) => std("#ffffff", { map: x, roughness: 0.7, emissive: "#ffffff", emissiveMap: x, emissiveIntensity: 0.16 }), ms = [mk(tx), mk(te)], fl = std("#c8442e", { roughness: 0.7 }), out: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) { const d = 9 + i * 8, off = 0.6 + i * 0.28, g = new THREE.Group(); g.position.set(Math.sin(a) * d + Math.cos(a) * -off, 0, Math.cos(a) * d - Math.sin(a) * -off); R.add(g); out.push(g); add(g, new THREE.CylinderGeometry(0.075, 0.075, 1.7, 16), ms[i % 2], [0, 0.85, 0]); add(g, new THREE.CylinderGeometry(0.3, 0.24, 0.26, 24), fl, [0, 0.05, 0]); add(g, new THREE.SphereGeometry(0.09, 16, 12), lamp, [0, 1.78, 0], false); glow(g, [0, 1.78, 0], 1.3, "#ff3a2a", 0.8); }
  return out;
}

/** a row or two of firs along x (land scenes) */
export function firs(R: THREE.Object3D, n: number, x0: number, x1: number, seed: number, z: number, wide: boolean, front = false) {
  const mat = std("#46644e", { roughness: 1, side: THREE.DoubleSide }), bark = std("#6a5444", { roughness: 1 }), o = new THREE.Object3D(); sprig().forEach((g, gi, all) => { const im = new THREE.InstancedMesh(g, gi === all.length - 1 ? bark : mat, n), q = rnd(seed); for (let i = 0; i < n; i++) { const u = q(), h = 4 + q() * 5; o.position.set(wide ? -34 + u * 68 : x0 + u * (x1 - x0) * 1.9, 0, front ? z + q() * 14 : z - q() * q() * 22); o.scale.set(h * 0.85, h, h * 0.85); o.rotation.y = q() * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.castShadow = false; im.userData.noInk = true; im.frustumCulled = false; R.add(im); });
}
export function sky(R: THREE.Group, dir?: THREE.Vector3) {
  const d = dir ?? V(Math.sin(AZ + 0.12) * Math.cos(0.31), Math.sin(0.31), Math.cos(AZ + 0.12) * Math.cos(0.31)), dawn = { value: 0 }, time = { value: 0 };
  const m = new THREE.Mesh(new THREE.SphereGeometry(2000, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { moon: { value: d }, dawn, time }, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec3 p; uniform vec3 moon; uniform float dawn, time; float h(vec3 q){ return fract(sin(dot(q, vec3(12.98,78.23,37.72))) * 43758.5453); }
      float ns(vec3 q){ vec3 i=floor(q), f=fract(q); f=f*f*(3.0-2.0*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 d=normalize(p); float y=max(d.y,0.0); vec3 c=mix(vec3(0.52,0.34,0.27), vec3(0.17,0.21,0.32), smoothstep(0.0,0.13,y)); c=mix(c, vec3(0.06,0.10,0.20), smoothstep(0.1,0.42,y)); c=mix(c, vec3(0.025,0.045,0.10), smoothstep(0.4,1.0,y));
        vec3 dw=mix(vec3(1.0,0.74,0.42), vec3(0.90,0.56,0.40), smoothstep(0.0,0.14,y)); dw=mix(dw, vec3(0.50,0.46,0.54), smoothstep(0.1,0.36,y)); dw=mix(dw, vec3(0.20,0.27,0.42), smoothstep(0.34,0.8,y)); c=mix(c,dw,dawn); vec3 q=d*170.0; vec3 id=floor(q); float r=h(id); float s=smoothstep(0.32,0.05,length(fract(q)-0.5))*step(0.986,r)*(0.4+1.6*h(id+3.0)); c+=vec3(0.8,0.88,1.0)*s*smoothstep(0.05,0.22,y)*(1.0-dawn*0.8);
        float w=time*0.05; float n=ns(vec3(d.x*7.0+w,d.y*26.0,d.z*7.0-w*0.6))*0.6+ns(vec3(d.x*17.0+w*2.2,d.y*60.0,d.z*17.0))*0.4; float cl=smoothstep(0.5,0.8,n)*smoothstep(0.03,0.12,y)*(1.0-smoothstep(0.3,0.6,y)); c=mix(c, vec3(0.36,0.38,0.47), cl*0.6);
        float k=dot(d,moon); c+=vec3(0.70,0.76,0.86)*(pow(max(k,0.0),60.0)*0.22+pow(max(k,0.0),700.0)*0.4); float disc=smoothstep(0.99905,0.9992,k); float cr=ns(d*90.0)*0.6+ns(d*190.0)*0.4; c=mix(c, vec3(1.0,0.96,0.84)*(0.86+0.24*smoothstep(0.35,0.65,cr)), disc); gl_FragColor=vec4(c,1.0); }` }));
  m.renderOrder = -9; m.frustumCulled = false; m.userData.noInk = true; R.add(m); return { m, d, dawn, time };
}
export function reeds(seed: number) {
  const r = rnd(seed * 131), G = new THREE.Group(), pos: number[] = [], idx: number[] = []; const gm = std("#3d5a4a", { side: THREE.DoubleSide, roughness: 0.9 }), br = std("#6b4028", { roughness: 0.95 });
  for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 0.7, z = (r() - 0.5) * 0.4, h = 0.6 + r() * 0.8, le = (r() - 0.5) * 0.7, w = 0.012 + r() * 0.01, b = pos.length / 3; for (let s = 0; s <= 6; s++) { const k = s / 6; pos.push(x + le * k * k * h - w * (1 - k), h * k, z, x + le * k * k * h + w * (1 - k), h * k, z + 0.01); if (s) { const a = b + (s - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(G, g, gm);
  for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * 0.5, h = 0.9 + r() * 0.5; const s = add(G, new THREE.CylinderGeometry(0.006, 0.009, h, 6), gm, [x, h / 2, 0]); s.rotation.z = (r() - 0.5) * 0.1; add(G, new THREE.CapsuleGeometry(0.026, 0.15, 6, 12), br, [x, h, 0]); } return G;
}
/** the smuggler's own map: both towns, depths, bridges, notes, folds, stains and torn edges */
export const mapTex = () => canvasTex(2560, 2080, (g) => { g.scale(2, 2); drawMap(g); });
export const drawMap = (g: CanvasRenderingContext2D) => {
  const r = rnd(29), X = 1280, Y = 1040, ink = "#2a1c22", F = '"DejaVu Sans", sans-serif'; g.clearRect(0, 0, X, Y); g.beginPath(); const e: [number, number][] = []; for (let i = 0; i <= 40; i++) e.push([18 + (i / 40) * (X - 36), 16 + r() * 13]); for (let i = 1; i <= 32; i++) e.push([X - 16 - r() * 13, 16 + (i / 32) * (Y - 32)]); for (let i = 39; i >= 0; i--) e.push([18 + (i / 40) * (X - 36), Y - 16 - r() * 13]); for (let i = 31; i > 0; i--) e.push([16 + r() * 13, 16 + (i / 32) * (Y - 32)]); e.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.save(); g.clip();
  const pg = g.createRadialGradient(560, 440, 120, 640, 520, 880); pg.addColorStop(0, "#f7e8c2"); pg.addColorStop(0.7, "#ecd4a0"); pg.addColorStop(1, "#c99c62"); g.fillStyle = pg; g.fillRect(0, 0, X, Y); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${120 + r() * 60},${80 + r() * 40},40,${0.04 + r() * 0.05})`; g.fillRect(r() * X, r() * Y, 3 + r() * 26, 1.5); }
  // land tints: Russia left, Estonia right; the lake between them
  g.fillStyle = "rgba(210,90,70,0.16)"; g.fillRect(0, 0, 470, Y); g.fillStyle = "rgba(70,130,190,0.16)"; g.fillRect(810, 0, 480, Y);
  const lake = () => { g.beginPath(); g.moveTo(440, 60); g.bezierCurveTo(330, 190, 430, 300, 330, 420); g.bezierCurveTo(250, 540, 380, 640, 350, 760); g.bezierCurveTo(340, 900, 520, 960, 640, 950); g.bezierCurveTo(800, 960, 940, 890, 930, 760); g.bezierCurveTo(1010, 640, 880, 560, 940, 430); g.bezierCurveTo(980, 300, 850, 230, 860, 70); g.bezierCurveTo(740, 110, 560, 20, 440, 60); g.closePath(); };
  lake(); g.fillStyle = "#86c0cc"; g.fill(); g.save(); lake(); g.clip(); g.lineWidth = 3; for (let k = 1; k < 5; k++) { g.save(); g.translate(645, 510); g.scale(1 - k * 0.17, 1 - k * 0.17); g.translate(-645, -510); lake(); g.strokeStyle = `rgba(36,96,124,${0.5 - k * 0.06})`; g.lineWidth = 4; g.stroke(); g.restore(); } g.strokeStyle = "rgba(255,255,255,0.65)"; g.lineWidth = 4; for (let i = 0; i < 22; i++) { const x = 380 + r() * 500, y = 110 + r() * 780; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 11, x + 24, y); g.quadraticCurveTo(x + 36, y + 11, x + 48, y); g.stroke(); } g.restore(); lake(); g.lineWidth = 9; g.strokeStyle = ink; g.stroke();
  g.strokeStyle = ink; g.lineCap = "round"; for (let i = 0; i < 26; i++) { const L = i % 2 === 0, x = L ? 60 + r() * 210 : 1000 + r() * 210, y = 330 + r() * 560; if (Math.abs(y - 610) < 110) continue; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 14); g.stroke(); g.fillStyle = "#5f8f62"; g.beginPath(); g.moveTo(x - 17, y - 12); g.lineTo(x, y - 54); g.lineTo(x + 17, y - 12); g.closePath(); g.fill(); g.lineWidth = 4; g.stroke(); }
  // border line, the secret route, start and X
  g.setLineDash([8, 20]); g.lineWidth = 8; g.strokeStyle = "#5a3a7a"; g.beginPath(); g.moveTo(650, 40); g.bezierCurveTo(610, 330, 690, 640, 640, 990); g.stroke(); g.setLineDash([46, 27]); g.lineWidth = 19; g.strokeStyle = "#c8302a"; g.beginPath(); g.moveTo(330, 640); g.bezierCurveTo(480, 520, 560, 700, 690, 540); g.bezierCurveTo(780, 430, 850, 470, 960, 420); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(306, 652, 24, 0, 7); g.fillStyle = "#c8302a"; g.fill(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); for (const [w, c] of [[34, ink], [22, "#c8302a"]] as [number, string][]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(955, 370); g.lineTo(1045, 462); g.moveTo(1045, 370); g.lineTo(955, 462); g.stroke(); }
  // onion church and castle tower
  g.lineWidth = 6; g.strokeStyle = ink; g.fillStyle = "#f6ead2"; g.fillRect(110, 560, 110, 80); g.strokeRect(110, 560, 110, 80); for (const [x, y, s] of [[165, 560, 1.15], [122, 560, 0.7], [208, 560, 0.7]]) { g.fillStyle = s > 1 ? "#e8a83c" : "#3f6ac0"; g.beginPath(); g.moveTo(x - 17 * s, y); g.bezierCurveTo(x - 42 * s, y - 34 * s, x - 8 * s, y - 48 * s, x, y - 78 * s); g.bezierCurveTo(x + 8 * s, y - 48 * s, x + 42 * s, y - 34 * s, x + 17 * s, y); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = "#f6ead2"; g.fillRect(1090, 500, 58, 140); g.strokeRect(1090, 500, 58, 140); g.fillRect(1148, 575, 74, 65); g.strokeRect(1148, 575, 74, 65); g.fillStyle = "#c8503c"; g.beginPath(); g.moveTo(1078, 500); g.lineTo(1119, 440); g.lineTo(1160, 500); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = ink; g.textAlign = "center"; g.font = `900 62px ${F}`; g.fillText("РОССИЯ", 205, 175, 290); g.fillText("EESTI", 1085, 175); g.font = `700 38px ${F}`; g.fillText("Ивангород", 180, 700, 210); g.fillText("Narva", 1140, 700); g.save(); g.translate(520, 330); g.rotate(-0.22); g.fillStyle = "#1c5a78"; g.font = `italic 700 46px ${F}`; g.fillText("Narva Lake", 0, 0, 230); g.restore(); g.save(); g.translate(770, 640); g.rotate(-0.28); g.fillStyle = "#c8302a"; g.font = `900 60px ${F}`; g.fillText("2 km!", 0, 0); g.restore();
  g.save(); g.translate(1085, 850); g.lineWidth = 6; g.strokeStyle = ink; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.stroke(); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = k === 3 ? "#c8302a" : ink; g.beginPath(); g.moveTo(-14, 0); g.lineTo(0, -88); g.lineTo(14, 0); g.fill(); } g.fillStyle = ink; g.font = `900 40px ${F}`; g.fillText("N", 0, -98); g.restore();
  // guard tower, note, folds, coffee ring, tape
  g.save(); g.translate(500, 850); g.rotate(-0.06); g.fillStyle = "#fff2a8"; g.fillRect(-118, -52, 236, 104); g.lineWidth = 4; g.strokeRect(-118, -52, 236, 104); g.fillStyle = ink; g.font = `700 36px ${F}`; g.fillText("guards look", 0, -8, 210); g.fillText("UP here", 0, 34, 210); g.restore(); for (const x of [430, 850]) { const f = g.createLinearGradient(x - 40, 0, x + 40, 0); f.addColorStop(0, "rgba(90,50,20,0)"); f.addColorStop(0.48, "rgba(90,50,20,0.28)"); f.addColorStop(0.52, "rgba(255,250,225,0.5)"); f.addColorStop(1, "rgba(255,250,225,0)"); g.fillStyle = f; g.fillRect(x - 40, 0, 80, Y); } { const f = g.createLinearGradient(0, 480, 0, 560); f.addColorStop(0, "rgba(90,50,20,0)"); f.addColorStop(0.48, "rgba(90,50,20,0.25)"); f.addColorStop(0.52, "rgba(255,250,225,0.45)"); f.addColorStop(1, "rgba(255,250,225,0)"); g.fillStyle = f; g.fillRect(0, 480, X, 80); }
  g.lineWidth = 12; g.strokeStyle = "rgba(120,66,24,0.34)"; g.beginPath(); g.arc(215, 890, 78, 0.3, 6.1); g.stroke(); g.restore(); e.forEach(([x, y], i) => (i ? g.lineTo(x, y) : (g.beginPath(), g.moveTo(x, y)))); g.closePath(); g.lineWidth = 15; g.strokeStyle = "#1a1420"; g.lineJoin = "round"; g.stroke();
};
/** a sheet of paper that curls a little and flutters at the free corner */
export function mapSheet(w: number, h: number) { const g = new THREE.PlaneGeometry(w, h, 18, 14), b = new Float32Array(g.attributes.position.array), m = new THREE.MeshBasicMaterial({ map: mapTex(), side: THREE.DoubleSide, alphaTest: 0.5 }); m.userData.noInk = true; const o = new THREE.Mesh(g, m); o.castShadow = true; o.userData.noInk = true; const p = g.attributes.position; return { o, tick: (t: number) => { for (let i = 0; i < p.count; i++) { const x = b[i * 3] / w, y = b[i * 3 + 1] / h, fr = Math.max(0, -x + 0.5) * (0.5 + Math.max(0, y)); p.setZ(i, 0.05 * Math.cos(x * 5) * 0.4 + 0.02 * fr * Math.sin(t * 5 + y * 5 + x * 3)); p.setY(i, b[i * 3 + 1] + 0.008 * fr * Math.sin(t * 4.3 + x * 4)); } p.needsUpdate = true; } }; }

export type Lake = { root: THREE.Group; boat: THREE.Group; hero: Puppet; partner: Puppet; water: LakeWater; mode: { row: boolean; pipe: number; map: boolean }; posts: THREE.Group[]; hose: THREE.Mesh; fore: THREE.Group; tangle: (k: number) => void; heap: (on: boolean) => void; dim: (k: number) => void; update: (c: Ctx) => void };
export function buildLake(root: THREE.Group): Lake {
  const R = new THREE.Group(); root.add(R); const SK = sky(R); shores(R); const search = tower(R), posts = border(R);
  const moonW = new THREE.Color("#8f9aa6").multiplyScalar(0.62); const water = new LakeWater({ size: 4000, normals: NRM, deep: "#143040", waveScale: 0.12, distortion: 2.6 }); (water.uni.skyAmb.value as THREE.Color).set("#54708c"); R.add(water);
  const boat = new THREE.Group(); R.add(boat); { const h = rowboat(); boat.add(h); boat.userData.oars = h.userData.oars; }
  // cargo: the great coil of pipe, rope, a crate of bottles, the lantern on its pole
  const pm = std(PIPE, { roughness: 0.6, side: THREE.DoubleSide }), rope = std("#d9a860", { roughness: 1 }), iron = std("#2c2a30", { metalness: 0.6, roughness: 0.45 });
  const C = new THREE.Group(); C.position.set(-0.45, 0.12, 0); boat.add(C); add(C, coil(6, 0.44, 0, 0.05, pm, 2), pm); add(C, coil(4, 0.33, 0.06, 0.05, pm, 2), pm); add(boat, coil(5, 0.15, 0.37, 0.02, rope, 3), rope, [1.28, 0, 0.1]);
  const cr = ph(boat, "wooden_crate_01", 0.62, 0.07, 0.28, { ry: 0.3, s: 0.72 }); cr.traverse((o) => { if (/lid/.test(o.name)) o.visible = false; }); for (let i = 0; i < 4; i++) { const b = ph(boat, "wine_bottles_01", 0.46 + i * 0.11, 0.1, 0.24 + (i % 2) * 0.09, { s: 1.05 }); b.traverse((o) => { if (/wine_bottles_01_/.test(o.name) && !/bordeaux/.test(o.name)) o.visible = false; else if (/bordeaux/.test(o.name)) o.position.set(0, 0, 0); }); }
  const LP: V3 = [0.12, 1.62, -0.42]; add(boat, new THREE.CylinderGeometry(0.022, 0.028, 1.75, 10), std("#6b4228"), [LP[0] - 0.2, 0.95, LP[2]]); const arm = new THREE.CatmullRomCurve3([V(LP[0] - 0.2, 1.78, LP[2]), V(LP[0] - 0.12, 1.93, LP[2]), V(LP[0], 1.96, LP[2]), V(LP[0], 1.9, LP[2])]); add(boat, new THREE.TubeGeometry(arm, 20, 0.012, 8), iron);
  const lan = new THREE.Group(); lan.position.set(LP[0], 1.9, LP[2]); boat.add(lan); ph(lan, "wooden_lantern_01", 0, -0.4, 0, { ry: 0.6, shadow: false }); const fl = new THREE.MeshBasicMaterial({ color: "#ffd890", fog: false }); fl.userData.noInk = true; const fm = add(lan, new THREE.SphereGeometry(0.075, 16, 12), fl, [0, -0.3, 0], false); fm.scale.y = 1.5; const halo = glow(lan, [0, -0.36, 0.05], 1.5, "#ff9c3a", 0.75);
  const light = new THREE.PointLight("#ffc894", 6, 12, 1.7); light.position.set(0, -0.36, 0.1); lan.add(light); const fill = new THREE.PointLight("#ffd0a0", 3, 7, 1.6); fill.position.set(1.2, 1.5, 1.7); boat.add(fill);
  // people
  const hero = new Puppet("planner"), partner = new Puppet("partner"); boat.add(hero, partner); hero.position.set(0.95, 0.07, 0.02); partner.position.set(-1.25, 0.07, 0.05);
  const MP = mapSheet(0.62, 0.5), mp = MP.o; mp.position.set(0.04, 0.24, -0.012); mp.rotation.z = 0.1; mp.name = "map"; hero.socket("L").add(mp); const MP2 = mapSheet(0.62, 0.5), mp2 = MP2.o; mp2.position.set(0.24, 0.1, -0.012); mp2.rotation.z = -0.06; mp2.name = "map2"; partner.socket("R").add(mp2);
  // the pipe out of the coil, through his hands, over the stern and down into the lake
  const run = add(R, new THREE.BufferGeometry(), pm); run.frustumCulled = false;
  for (const [x, z, k, h] of [[1.55, 3.0, 1, 0.62], [1.2, 3.35, 2, 0.8], [3.35, 0.95, 3, 0.5], [3.75, 0.55, 4, 0.62]]) { const g = reeds(k); g.scale.setScalar(h); g.position.set(x, -0.08, z); g.rotation.y = 0.7; g.userData.reed = true; R.add(g); }
  const fore = new THREE.Group(); R.add(fore); R.children.filter((o) => o.userData.reed).forEach((o) => fore.add(o));
  // loops of hose round the partner for the tangle; a mountain of coils for the "two kilometres" shot
  const TG = new THREE.Group(); boat.add(TG); for (let k = 0; k < 4; k++) { const pts: THREE.Vector3[] = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; pts.push(V(Math.cos(a) * (0.36 + k * 0.03), 0.72 + k * 0.13 + Math.sin(a * 2 + k) * 0.05 + Math.cos(a + k * 2) * 0.05, Math.sin(a) * 0.3)); } const m = add(TG, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 90, 0.045, 12), pm); m.rotation.z = (k - 1.5) * 0.12; }
  const HP = new THREE.Group(); HP.position.set(-0.4, 0.12, 0); boat.add(HP); for (let k = 0; k < 4; k++) add(HP, coil(5, 0.52 - k * 0.09, 0.42 + k * 0.4, 0.05, pm, 3 + k), pm, [Math.sin(k * 2) * 0.05, 0, Math.cos(k * 3) * 0.04]);
  // mist lying on the water
  const mist: THREE.Sprite[] = []; const mt = canvasTex(256, 128, (g) => { const q = rnd(9); for (let i = 0; i < 26; i++) { const x = 40 + q() * 176, y = 52 + q() * 30, s = 18 + q() * 30, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, "rgba(255,255,255,0.16)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } });
  { const q = rnd(5); for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, color: "#a4aec0", transparent: true, opacity: 0.34, depthWrite: false, fog: false })), d = 9 + q() * 60, a = AZ + (q() - 0.5) * 0.9; s.position.set(Math.sin(a) * d, 0.4 + d * 0.012, Math.cos(a) * d); s.scale.set(9 + d * 0.3, 1.6 + d * 0.05, 1); s.userData = { x: s.position.x, z: s.position.z, k: q() * 6, noInk: true }; s.renderOrder = 3; mist.push(s); R.add(s); } }
  R.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).transparent && m !== water && !m.renderOrder) m.renderOrder = 2; });
  R.userData.vroot = true; const moonC = new THREE.Color("#a8b8ff").multiplyScalar(0.21), w = V(0, 0, 0);
  clean(R);
  const mode = { row: false, pipe: 1, map: true };
  const update = (c: Ctx) => {
    const t = c.t; mood(root, PRESETS.nightLake);
    c.cam.getWorldPosition(SK.m.position); water.tick(t, SK.d, moonW); water.setRipple(0, 0, 0, 0.07, 0); water.setRipple(1, -2.5, 0.22, 0.16, 1);
const row = mode.row; boat.position.set(row ? -1.4 + (t - 11.75) * 0.75 : 0, Math.sin(t * 1.15) * 0.024, 0); boat.rotation.set(Math.sin(t * 0.95) * 0.028, Math.sin(t * 0.37) * 0.02, Math.sin(t * 1.3 + 1) * 0.02);
    (boat.userData.oars as THREE.Group[]).forEach((o) => { const sg = o.userData.sg as number; if (row) { const a = t * 4.2, sw = Math.sin(a) * 0.42, dip = Math.cos(a) > 0 ? 0.3 : 0.12; o.position.set(0.25, top(0.13) + 0.09, sg * (bx(0.13) + 0.02)); o.rotation.set(sg * (dip * sg), sg > 0 ? sw : Math.PI - sw, 0, "YXZ"); } else { o.position.set(0.32, 0.54, sg * 0.69); o.rotation.set(0.012, -Math.PI / 2 + sg * 0.02, 0, "YXZ"); } });
    posts.forEach((p, i) => { p.position.y = Math.sin(t * 1.2 + i) * 0.03; p.rotation.z = Math.sin(t * 1.05 + i * 1.7) * 0.05; });
    const f = 1 + 0.06 * Math.sin(t * 13) + 0.05 * Math.sin(t * 21.7); light.intensity = 6 * f; halo.scale.setScalar(1.5 * f); lan.rotation.z = Math.sin(t * 1.5) * 0.05; search.rotation.set(0.13, -1.25 + t * 0.62, 0, "YXZ"); SK.time.value = t; flags(t);
    mist.forEach((s) => { s.position.x = s.userData.x + Math.sin(t * 0.12 + s.userData.k) * 1.5; });
    boat.updateWorldMatrix(true, true); // he feeds the hose hand over hand; the slack behind him follows a moment later
    const pl = (d: number) => { const a = (t - d) * 3.1; return [Math.sin(a) * 0.5 + 0.5, Math.cos(a) * 0.5 + 0.5]; }, k0 = pl(0), k1 = pl(0.12), k2 = pl(0.26), k3 = pl(0.42), sk = mode.pipe; run.visible = sk > 0; hero.visible = true;
    // coil -> right hand -> left hand -> over the stern -> into the lake; every free span sags with its own slack
    const A0 = V(-0.42, 0.5, 0.36), A1 = V(-0.98 - k0[0] * 0.1, 0.9 + k0[1] * 0.07, 0.14), A2 = V(-1.42 - k0[1] * 0.1, 0.88 + k0[0] * 0.06, 0.13), A3 = V(-1.93, 0.66 + k1[1] * 0.02, 0.17), A4 = V(-2.5 - k2[0] * 0.03, 0, 0.2);
    const P = [V(-0.12, 0.5, 0.42), ...hang(A0, A1, 0.13 + k2[1] * 0.09, 6, 0.05, t * 2), ...hang(A1, A2, 0.03 + Math.abs(k0[0] - k0[1]) * 0.05, 4), ...hang(A2, A3, -0.015 + k1[0] * 0.03, 4), ...hang(A3, A4, -0.13 - k3[0] * 0.03, 5, 0.03, t * 2.4)].map((p) => boat.localToWorld(p)); P.push(V(A4.x, -0.05, 0.2), V(A4.x - 0.12, -0.6, 0.24));
    run.geometry.dispose(); run.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 120, 0.057, 16); C.rotation.y = -t * 0.22; C.rotation.x = Math.sin(t * 3.1 - 1.2) * 0.012; MP.tick(t), MP2.tick(t); mp2.visible = mode.row, mp.visible = mode.map;
    if (mode.pipe) { partner.pose.front = 0.2; partner.pose.R = boat.localToWorld(A1.clone()); partner.pose.L = boat.localToWorld(A2.clone()); } if (row) { const os = boat.userData.oars as THREE.Group[], g = (o: THREE.Group) => o.localToWorld(V(0, 0, -0.62)); os.forEach((o) => o.updateWorldMatrix(true, false)); hero.pose.R = g(os[c.cam.position.x > boat.position.x ? 1 : 0]); hero.pose.L = g(os[c.cam.position.x > boat.position.x ? 0 : 1]); }
    hero.update(t, c.cam); partner.update(t, c.cam);
  };
  return { root: R, boat, hero, partner, water, mode, posts, hose: run, fore, update, tangle: (k: number) => { TG.visible = k > 0; TG.scale.set(1.9 - 0.9 * k, 0.25 + 0.75 * k, 1.9 - 0.9 * k); TG.position.set(partner.position.x, 0.07, 0.05); TG.rotation.y = Math.sin(performance.now() * 0) * 0; TG.rotation.z = ((partner.pose.lean ?? 0) * -Math.PI) / 260; }, heap: (on: boolean) => { HP.visible = on; }, dim: (k: number) => { light.intensity *= 1 - k * 0.92; fill.intensity = 3 * (1 - k * 0.8); halo.material.opacity = 0.75 * (1 - k * 0.85); fl.color.set("#ffd890").multiplyScalar(1 - k * 0.8); } };
}
