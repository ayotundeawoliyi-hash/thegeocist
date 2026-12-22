// The vodka short's night lake: a clinker rowboat full of pipe, two villages asleep on the two shores, border markers
// down the middle, a watchtower sweeping its searchlight. Warm lantern light against deep blue and violet.
import * as THREE from "three";
import { staticFile } from "remotion";
import { Ctx, V3 } from "../core";
import { LakeWater } from "./wlake_water";
import { needTex, phMat, wbox } from "./winterTown";
import { needPH, ph } from "./phProps";
import { canvasTex, glowTex } from "./vkit";
import { needPuppets, Puppet } from "./puppet";
needTex(["oak_veneer_01", "dark_wooden_planks", "roof_slates_02"]);
needPH(["wooden_lantern_01", "wooden_crate_01", "wine_bottles_01", "wooden_bucket_01"]);
needPuppets(["planner", "partner", "guard", "brother", "customer"]);
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
let NRM: THREE.Texture; PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/wlake/waternormals.jpg")).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; NRM = t; }));

const rnd = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o }); m.userData.noInk = true; return m; };
const add = (P: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.castShadow = o.receiveShadow = sh; o.userData.noInk = true; P.add(o); return o; };
export const glow = (P: THREE.Object3D, p: V3, s: number, c: string, op: number) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, opacity: op, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.position.set(...p); o.scale.setScalar(s); o.renderOrder = 4; o.userData.noInk = true; P.add(o); return o; };

/** where the lake view looks from the boat: the far view is composed round this azimuth */
export const AZ = Math.atan2(-4.9, -3.9);
export const PIPE = "#3fa7a0";

// ------------------------------------------------------------------------------------------------ the rowboat
const HL = 1.9, bx = (s: number) => 0.7 * (1 - Math.pow(Math.max(0, s), 2.5) * 0.975) * (1 - Math.pow(Math.max(0, -s), 2) * 0.3);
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
  // oars shipped across the gunwales, blades out over the water
  for (const sg of [1, -1]) { const o = new THREE.Group(); add(o, new THREE.CylinderGeometry(0.02, 0.025, 2.0, 10).rotateX(Math.PI / 2), hull, [0, 0, 0.1]); const bl = add(o, new THREE.SphereGeometry(0.5, 20, 10), red, [0, 0, 1.25]); bl.scale.set(0.17, 0.03, 0.62); add(o, new THREE.CylinderGeometry(0.034, 0.034, 0.2, 10).rotateX(Math.PI / 2), dark, [0, 0, -0.8]);
    o.position.set(0.25, top(0.13) + 0.07, sg * 0.72); o.rotation.set(0.16, sg > 0 ? -0.55 : Math.PI + 0.55, 0); if (sg < 0) o.rotation.set(-0.16, Math.PI + 0.55, 0, "YXZ"); else o.rotation.set(0.16, -0.55, 0, "YXZ"); B.add(o); }
  return B;
}

/** one loose coil of pipe, slightly irregular */
function coil(n: number, r0: number, y: number, rad: number, mat: THREE.Material, seed = 1) {
  const R = rnd(seed * 911), pts: THREE.Vector3[] = []; for (let i = 0; i <= n * 20; i++) { const a = (i / 20) * Math.PI * 2, k = Math.floor(i / 20); pts.push(V(Math.cos(a) * (r0 + Math.sin(a * 0.37 + k) * 0.045), y + (i / 20) * rad * 1.75 + Math.sin(a * 1.7) * 0.012, Math.sin(a) * (r0 + Math.cos(a * 0.53 + k * 2) * 0.045))); } void R;
  const e = pts[pts.length - 1]; if (seed === 2) pts.push(V(e.x - 0.03, e.y - 0.06, e.z + 0.12), V(e.x - 0.12, e.y - 0.2, e.z + 0.14));   // tuck the loose end down
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 36, rad, 12);
}

// ------------------------------------------------------------------------------------------------ the two shores
const tree = () => { const g: THREE.BufferGeometry[] = []; for (let k = 0; k < 5; k++) { const c = new THREE.ConeGeometry(0.3 - k * 0.048, 0.36, 9, 1); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const j = 1 + 0.3 * Math.sin(i * 7.3 + k * 2.1); p.setX(i, p.getX(i) * j); p.setZ(i, p.getZ(i) * j); p.setY(i, y - 0.05 * Math.sin(i * 3.1)); } } c.translate(0, 0.24 + k * 0.165, 0); g.push(c); } return g; };
function shores(R: THREE.Group) {
  const r = rnd(77), D = 88;
  // rolling hills all round, darker and bluer with distance
  for (const [rad, h, c, sd] of [[250, 46, "#33408c", 3], [175, 27, "#232d6c", 8], [118, 11, "#161d4c", 21]] as [number, number, string, number][]) {
    const pos: number[] = [], idx: number[] = [], n = 240; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, y = h * (0.42 + 0.3 * Math.sin(a * 5 + sd) + 0.18 * Math.sin(a * 11 + sd * 2) + 0.1 * Math.sin(a * 23 + sd)); pos.push(Math.sin(a) * rad, -1, Math.cos(a) * rad, Math.sin(a) * rad * 1.06, Math.max(1.5, y), Math.cos(a) * rad * 1.06); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false }); m.userData.noInk = true; add(R, g, m, [0, 0, 0], false);
  }
  const bank = new THREE.Mesh(new THREE.RingGeometry(D - 6, 190, 120, 1).rotateX(-Math.PI / 2), std("#1c2550", { roughness: 1 })); bank.position.y = 0.35; bank.userData.noInk = true; R.add(bank);
  // firs
  const parts = tree(), mat = std("#22386a", { roughness: 1 }), N = 760; const o = new THREE.Object3D();
  parts.forEach((g) => { const im = new THREE.InstancedMesh(g, mat, N); im.userData.noInk = true; const q = rnd(31); for (let i = 0; i < N; i++) { const a = q() * 6.2832, d = D + 3 + q() * q() * 46, h = 5 + q() * 7, c = q(); let da = Math.abs(((a - AZ + 9.42478) % 6.2832) - Math.PI); da = Math.min(Math.abs(da - 0.13), Math.abs(da - 0.13)); o.position.set(Math.sin(a) * d, 0.2, Math.cos(a) * d); o.scale.set(h * 0.85, da < 0.085 && d < D + 14 ? 0.001 : h, h * 0.85); o.rotation.y = c * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.frustumCulled = false; R.add(im); });
  // villages: small gabled houses with lit windows; an onion dome on the Russian side (left), a slim spire on the Estonian (right)
  const roof = std("#5a3560"), win = new THREE.MeshBasicMaterial({ color: "#ffc872", fog: false }); win.userData.noInk = true;
  const walls = ["#8a6a8e", "#75608f", "#9a7484", "#6a6496"].map((c) => std(c));
  const house = (a: number, d: number, w: number, h: number, k: number) => { const g = new THREE.Group(); g.position.set(Math.sin(a) * d, 0.3, Math.cos(a) * d); g.lookAt(0, 0.3, 0); R.add(g); add(g, new THREE.BoxGeometry(w, h, w * 0.8), walls[k % 4], [0, h / 2, 0], false);
    const s = new THREE.Shape(); s.moveTo(-w * 0.6, 0); s.lineTo(0, w * 0.55); s.lineTo(w * 0.6, 0); const rg = new THREE.ExtrudeGeometry(s, { depth: w * 0.92, bevelEnabled: false }); add(g, rg, roof, [0, h, -w * 0.46], false); add(g, new THREE.BoxGeometry(w * 0.13, w * 0.4, w * 0.13), walls[1], [w * 0.28, h + w * 0.4, 0], false);
    for (let i = 0; i < 2; i++) if ((k + i) % 5 !== 0) { add(g, new THREE.PlaneGeometry(w * 0.2, h * 0.36), win, [(i - 0.5) * w * 0.5, h * 0.55, w * 0.405], false); } glow(g, [0, h * 0.5, w * 0.6], w * 1.9, "#ff9a3c", 0.34); return g; };
  for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) house(AZ - sd * (0.055 + i * 0.022 + r() * 0.006), D + 1 + (i % 3) * 4, 2.3 + r() * 1.3, 1.7 + r() * 0.9, i + (sd > 0 ? 3 : 0));
  const church = (a: number, onion: boolean) => { const g = new THREE.Group(); g.position.set(Math.sin(a) * (D + 11), 0.4, Math.cos(a) * (D + 11)); g.lookAt(0, 0.4, 0); R.add(g); const wall = std("#a996b8"), gold = std("#e8a544", { metalness: 0.35, roughness: 0.35, emissive: "#8a4a10", emissiveIntensity: 0.5 });
    add(g, new THREE.BoxGeometry(4, 4.4, 5), wall, [0, 2.2, 0], false); add(g, new THREE.CylinderGeometry(1.15, 1.25, 4.2, 10), wall, [0, 6.2, 0], false); add(g, new THREE.PlaneGeometry(0.55, 1.4), win, [0, 6.3, 1.26], false); add(g, new THREE.PlaneGeometry(0.7, 1.7), win, [-1, 2.4, 2.52], false); add(g, new THREE.PlaneGeometry(0.7, 1.7), win, [1, 2.4, 2.52], false);
    if (onion) { const pr = [[0.95, 0], [1.4, 0.5], [1.5, 1.0], [1.15, 1.7], [0.5, 2.4], [0.12, 3.1], [0.06, 3.9], [0, 3.95]].map(([x, y]) => new THREE.Vector2(x, y)); add(g, new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(40), 28), gold, [0, 8.3, 0], false); for (const x of [-1.6, 1.6]) add(g, new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(30), 20).scale(0.45, 0.45, 0.45), gold, [x, 4.4, 1.6], false); }
    else { add(g, new THREE.ConeGeometry(1.5, 6.2, 8), roof, [0, 11.4, 0], false); add(g, new THREE.SphereGeometry(0.2, 10, 8), gold, [0, 14.6, 0], false); }
    glow(g, [0, 5, 2.6], 9, "#ffae5a", 0.3); };
  church(AZ + 0.095, true); church(AZ - 0.1, false);
}

/** the guards' tower on the left shore: a timber lattice, a lit cabin, a searchlight that sweeps the water */
function tower(R: THREE.Group) {
  const G = new THREE.Group(), a = AZ + 0.155, d = 46, w = std("#4a3a56"), H = 8.2; G.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); G.lookAt(0, 0, 0); R.add(G);
  const isl = add(G, new THREE.SphereGeometry(4.6, 32, 12), std("#1d2754", { roughness: 1 }), [0, -0.5, -0.5]); isl.scale.set(1.3, 0.24, 1);
  const beam = (p: THREE.Vector3, q: THREE.Vector3, r: number) => { const m = add(G, new THREE.CylinderGeometry(r, r, p.distanceTo(q), 6), w); m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); };
  const c = (i: number, y: number) => { const k = 1.5 - (y / H) * 0.6; return V([-1, 1, 1, -1][i] * k, y, [-1, -1, 1, 1][i] * k); };
  for (let i = 0; i < 4; i++) { beam(c(i, 0), c(i, H), 0.11); for (let k = 0; k < 4; k++) { const y0 = (k * H) / 4, y1 = ((k + 1) * H) / 4, j = (i + 1) % 4; beam(c(i, y1), c(j, y1), 0.07); beam(c(i, y0), c(j, y1), 0.05); beam(c(j, y0), c(i, y1), 0.05); } }
  add(G, new THREE.BoxGeometry(2.7, 0.16, 2.7), w, [0, H, 0]); add(G, new THREE.BoxGeometry(2, 0.85, 2), std("#5c4a68"), [0, H + 0.5, 0]); const lit = new THREE.MeshBasicMaterial({ color: "#ffbe66", fog: false }); lit.userData.noInk = true; add(G, new THREE.BoxGeometry(1.86, 0.8, 1.86), lit, [0, H + 1.3, 0], false);
  for (let i = 0; i < 4; i++) add(G, new THREE.BoxGeometry(0.12, 0.85, 0.12), w, [[-1, 1, 1, -1][i] * 0.95, H + 1.3, [-1, -1, 1, 1][i] * 0.95]); add(G, new THREE.ConeGeometry(2.05, 1.05, 4).rotateY(Math.PI / 4), std("#3f2c4c"), [0, H + 2.2, 0]); glow(G, [0, H + 1.3, 1.4], 6, "#ff9d42", 0.5);
  const S = new THREE.Group(); S.position.set(0, H + 1.05, 1.5); G.add(S); const L = 60, cg = new THREE.CylinderGeometry(3.6, 0.16, L, 40, 1, true).translate(0, L / 2, 0).rotateX(Math.PI / 2);
  const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, vertexShader: "varying float d; varying vec3 n; varying vec3 e; void main(){ d = position.z / 60.0; vec4 m = modelViewMatrix * vec4(position,1.0); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
    fragmentShader: "varying float d; varying vec3 n; varying vec3 e; void main(){ float r = pow(abs(dot(n, e)), 1.6); gl_FragColor = vec4(vec3(1.0,0.93,0.72) * r * pow(1.0 - d, 1.5) * 0.55, 1.0); }" });
  const cone = add(S, cg, cm, [0, 0, 0], false); cone.renderOrder = 4; glow(S, [0, 0, 0.2], 5.5, "#fff0c0", 0.95); S.name = "search"; return S;
}

/** the border: striped posts with little red lamps, running away down the middle of the lake */
function border(R: THREE.Group) {
  const lamp = new THREE.MeshBasicMaterial({ color: "#ff5040", fog: false }); lamp.userData.noInk = true; const a = AZ + 0.0, tx = canvasTex(32, 128, (g) => { for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? "#f4ead8" : "#d23c30"; g.fillRect(0, k * 21.4, 32, 22); } }); const m = std("#ffffff", { map: tx, roughness: 0.6, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: 0.16 }), fl = std("#c8442e", { roughness: 0.5 }), out: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) { const d = 9 + i * 8, off = 0.6 + i * 0.28, g = new THREE.Group(); g.position.set(Math.sin(a) * d + Math.cos(a) * -off, 0, Math.cos(a) * d - Math.sin(a) * -off); R.add(g); out.push(g); add(g, new THREE.CylinderGeometry(0.07, 0.07, 1.7, 14), m, [0, 0.85, 0]); add(g, new THREE.CylinderGeometry(0.3, 0.24, 0.26, 24), fl, [0, 0.05, 0]); add(g, new THREE.SphereGeometry(0.09, 16, 12), lamp, [0, 1.78, 0], false); glow(g, [0, 1.78, 0], 1.3, "#ff3a2a", 0.8); }
  return out;
}

function sky(R: THREE.Group) {
  const d = V(Math.sin(AZ + 0.12) * Math.cos(0.31), Math.sin(0.31), Math.cos(AZ + 0.12) * Math.cos(0.31));
  const m = new THREE.Mesh(new THREE.SphereGeometry(2000, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { moon: { value: d } }, vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec3 p; uniform vec3 moon; float h(vec3 q){ return fract(sin(dot(q, vec3(12.98,78.23,37.72))) * 43758.5453); }
      float ns(vec3 q){ vec3 i=floor(q), f=fract(q); f=f*f*(3.0-2.0*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 d=normalize(p); float y=max(d.y,0.0); vec3 c=mix(vec3(0.47,0.22,0.42), vec3(0.17,0.16,0.50), smoothstep(0.0,0.13,y)); c=mix(c, vec3(0.045,0.075,0.33), smoothstep(0.1,0.42,y)); c=mix(c, vec3(0.015,0.02,0.13), smoothstep(0.4,1.0,y));
        vec3 q=d*170.0; vec3 id=floor(q); float r=h(id); float s=smoothstep(0.32,0.05,length(fract(q)-0.5))*step(0.986,r)*(0.4+1.6*h(id+3.0)); c+=vec3(0.8,0.88,1.0)*s*smoothstep(0.05,0.22,y);
        float n=ns(vec3(d.x*7.0,d.y*26.0,d.z*7.0))*0.6+ns(vec3(d.x*17.0,d.y*60.0,d.z*17.0))*0.4; float cl=smoothstep(0.5,0.8,n)*smoothstep(0.03,0.12,y)*(1.0-smoothstep(0.3,0.6,y)); c=mix(c, vec3(0.36,0.31,0.62), cl*0.6);
        float k=dot(d,moon); c+=vec3(0.55,0.62,1.0)*(pow(max(k,0.0),60.0)*0.22+pow(max(k,0.0),700.0)*0.4); float disc=smoothstep(0.99905,0.9992,k); float cr=ns(d*90.0)*0.6+ns(d*190.0)*0.4; c=mix(c, vec3(1.0,0.96,0.84)*(0.86+0.24*smoothstep(0.35,0.65,cr)), disc); gl_FragColor=vec4(c,1.0); }` }));
  m.renderOrder = -9; m.frustumCulled = false; m.userData.noInk = true; R.add(m); return { m, d };
}
function reeds(seed: number) {
  const r = rnd(seed * 131), G = new THREE.Group(), pos: number[] = [], idx: number[] = []; const gm = std("#3d5a4a", { side: THREE.DoubleSide, roughness: 0.9 }), br = std("#6b4028", { roughness: 0.95 });
  for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 0.7, z = (r() - 0.5) * 0.4, h = 0.6 + r() * 0.8, le = (r() - 0.5) * 0.7, w = 0.012 + r() * 0.01, b = pos.length / 3; for (let s = 0; s <= 6; s++) { const k = s / 6; pos.push(x + le * k * k * h - w * (1 - k), h * k, z, x + le * k * k * h + w * (1 - k), h * k, z + 0.01); if (s) { const a = b + (s - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(G, g, gm);
  for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * 0.5, h = 0.9 + r() * 0.5; const s = add(G, new THREE.CylinderGeometry(0.006, 0.009, h, 6), gm, [x, h / 2, 0]); s.rotation.z = (r() - 0.5) * 0.1; add(G, new THREE.CapsuleGeometry(0.026, 0.15, 6, 12), br, [x, h, 0]); } return G;
}
const mapTex = () => canvasTex(512, 420, (g) => { g.fillStyle = "#f3e2b8"; g.fillRect(0, 0, 512, 420); g.fillStyle = "rgba(170,130,70,0.28)"; g.fillRect(128, 0, 128, 420); g.fillRect(384, 0, 128, 420); g.fillStyle = "#6fb4cc"; g.strokeStyle = "#1a1420"; g.lineWidth = 12; g.beginPath(); g.ellipse(250, 205, 150, 105, -0.1, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = "#c8352b"; g.lineWidth = 17; g.setLineDash([30, 24]); g.beginPath(); g.moveTo(70, 320); g.quadraticCurveTo(230, 90, 420, 100); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(400, 60); g.lineTo(460, 130); g.moveTo(460, 60); g.lineTo(400, 130); g.stroke(); g.strokeStyle = "#1a1420"; g.lineWidth = 26; g.strokeRect(0, 0, 512, 420); });

export type Lake = { root: THREE.Group; boat: THREE.Group; hero: Puppet; partner: Puppet; water: LakeWater; update: (c: Ctx) => void };
export function buildLake(root: THREE.Group): Lake {
  const R = new THREE.Group(); root.add(R); const SK = sky(R); shores(R); const search = tower(R), posts = border(R);
  const water = new LakeWater({ size: 4000, normals: NRM, deep: "#0a2350", waveScale: 0.12, distortion: 2.6 }); (water.uni.skyAmb.value as THREE.Color).set("#4a62c0"); R.add(water);
  const boat = new THREE.Group(); R.add(boat); boat.add(rowboat());
  // cargo: the great coil of pipe, rope, a crate of bottles, the lantern on its pole
  const pm = std(PIPE, { roughness: 0.28, metalness: 0.05, side: THREE.DoubleSide }), rope = std("#d9a860", { roughness: 1 }), iron = std("#2c2a30", { metalness: 0.6, roughness: 0.45 });
  const C = new THREE.Group(); C.position.set(-0.45, 0.12, 0); boat.add(C); add(C, coil(6, 0.44, 0, 0.05, pm, 2), pm); add(C, coil(4, 0.33, 0.06, 0.05, pm, 5), pm); add(boat, coil(5, 0.15, 0.37, 0.02, rope, 3), rope, [1.28, 0, 0.1]);
  const cr = ph(boat, "wooden_crate_01", 0.62, 0.07, 0.28, { ry: 0.3, s: 0.72 }); cr.traverse((o) => { if (/lid/.test(o.name)) o.visible = false; }); for (let i = 0; i < 4; i++) { const b = ph(boat, "wine_bottles_01", 0.46 + i * 0.11, 0.1, 0.24 + (i % 2) * 0.09, { s: 1.05 }); b.traverse((o) => { if (/wine_bottles_01_/.test(o.name) && !/bordeaux/.test(o.name)) o.visible = false; else if (/bordeaux/.test(o.name)) o.position.set(0, 0, 0); }); }
  const LP: V3 = [0.12, 1.62, -0.42]; add(boat, new THREE.CylinderGeometry(0.022, 0.028, 1.75, 10), std("#6b4228"), [LP[0] - 0.2, 0.95, LP[2]]); const arm = new THREE.CatmullRomCurve3([V(LP[0] - 0.2, 1.78, LP[2]), V(LP[0] - 0.12, 1.93, LP[2]), V(LP[0], 1.96, LP[2]), V(LP[0], 1.9, LP[2])]); add(boat, new THREE.TubeGeometry(arm, 20, 0.012, 8), iron);
  const lan = new THREE.Group(); lan.position.set(LP[0], 1.9, LP[2]); boat.add(lan); ph(lan, "wooden_lantern_01", 0, -0.4, 0, { ry: 0.6, shadow: false }); const fl = new THREE.MeshBasicMaterial({ color: "#ffd890", fog: false }); fl.userData.noInk = true; const fm = add(lan, new THREE.SphereGeometry(0.075, 16, 12), fl, [0, -0.3, 0], false); fm.scale.y = 1.5; const halo = glow(lan, [0, -0.36, 0.05], 1.5, "#ff9c3a", 0.75);
  const light = new THREE.PointLight("#ffbe82", 6, 12, 1.7); light.position.set(0, -0.36, 0.1); lan.add(light); const fill = new THREE.PointLight("#ffd0a0", 3, 7, 1.6); fill.position.set(1.2, 1.5, 1.7); boat.add(fill);
  // people
  const hero = new Puppet("planner"), partner = new Puppet("partner"); boat.add(hero, partner); hero.position.set(0.95, 0.07, 0.02); partner.position.set(-1.25, 0.07, 0.05);
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.36), (() => { const m = new THREE.MeshBasicMaterial({ map: mapTex(), side: THREE.DoubleSide }); m.userData.noInk = true; return m; })()); mp.position.set(0.02, 0.2, -0.012); mp.rotation.z = 0.12; mp.castShadow = true; mp.userData.noInk = true; hero.socket("L").add(mp);
  // the pipe out of the coil, through his hands, over the stern and down into the lake
  const run = add(R, new THREE.BufferGeometry(), pm); run.frustumCulled = false;
  for (const [x, z, k, h] of [[1.55, 3.0, 1, 0.62], [1.2, 3.35, 2, 0.8], [3.35, 0.95, 3, 0.5], [3.75, 0.55, 4, 0.62]]) { const g = reeds(k); g.scale.setScalar(h); g.position.set(x, -0.08, z); g.rotation.y = 0.7; R.add(g); }
  // mist lying on the water
  const mist: THREE.Sprite[] = []; const mt = canvasTex(256, 128, (g) => { const q = rnd(9); for (let i = 0; i < 26; i++) { const x = 40 + q() * 176, y = 52 + q() * 30, s = 18 + q() * 30, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, "rgba(255,255,255,0.16)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } });
  { const q = rnd(5); for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, color: "#8c96e8", transparent: true, opacity: 0.34, depthWrite: false, fog: false })), d = 9 + q() * 60, a = AZ + (q() - 0.5) * 0.9; s.position.set(Math.sin(a) * d, 0.4 + d * 0.012, Math.cos(a) * d); s.scale.set(9 + d * 0.3, 1.6 + d * 0.05, 1); s.userData = { x: s.position.x, z: s.position.z, k: q() * 6, noInk: true }; s.renderOrder = 3; mist.push(s); R.add(s); } }
  R.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).transparent && m !== water && !m.renderOrder) m.renderOrder = 2; });
  let scene: THREE.Scene | null = null; const hide: THREE.Object3D[] = []; const moonC = new THREE.Color("#a8b8ff").multiplyScalar(0.32), w = V(0, 0, 0);
  const update = (c: Ctx) => {
    const t = c.t; if (!scene) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; scene = o as THREE.Scene; for (const g of scene.children) { let own = false; g.traverse((q) => { if (q === root) own = true; }); if ((g as THREE.Group).isGroup && !own) hide.push(g); } } hide.forEach((g) => { g.visible = false; });
    scene.fog = new THREE.Fog("#2c2f74", 24, 210); (scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.5;
    scene.traverse((o) => { const h = o as THREE.HemisphereLight, d = o as THREE.DirectionalLight; if (h.isHemisphereLight) { h.color.set("#7f8cf0"); h.groundColor.set("#3a2a5c"); h.intensity = 1.25; } if (d.isDirectionalLight) { d.color.set("#b4c0ff"); d.intensity = 1.5; if (d.shadow) d.shadow.radius = 4; } });
    c.cam.getWorldPosition(SK.m.position); water.tick(t, SK.d, moonC); water.setRipple(0, 0, 0, 0.07, 0); water.setRipple(1, -2.5, 0.22, 0.16, 1);
    boat.position.y = Math.sin(t * 1.15) * 0.018; boat.rotation.set(Math.sin(t * 0.95) * 0.018, 0, Math.sin(t * 1.3 + 1) * 0.012); posts.forEach((p, i) => { p.position.y = Math.sin(t * 1.2 + i) * 0.03; p.rotation.z = Math.sin(t * 1.05 + i * 1.7) * 0.05; });
    const f = 1 + 0.06 * Math.sin(t * 13) + 0.05 * Math.sin(t * 21.7); light.intensity = 6 * f; halo.scale.setScalar(1.5 * f); lan.rotation.z = Math.sin(t * 1.5) * 0.05; search.rotation.set(0.17, Math.sin(t * 0.5 + 0.9) * 0.42, 0);
    mist.forEach((s) => { s.position.x = s.userData.x + Math.sin(t * 0.12 + s.userData.k) * 1.5; });
    boat.updateWorldMatrix(true, true); const pull = (Math.sin(t * 3.1) * 0.5 + 0.5), P = [V(-0.09, 0.52, -0.02), V(-0.13, 0.6, 0.18), V(-0.5, 0.78, 0.22), V(-0.98 - pull * 0.05, 0.86 + pull * 0.03, 0.12), V(-1.42 - pull * 0.05, 0.84 + pull * 0.02, 0.1), V(-1.88, 0.66, 0.14), V(-2.3, 0.3, 0.2)].map((p) => boat.localToWorld(p)); P.push(V(-2.52, 0, 0.22), V(-2.75, -0.5, 0.24));
    run.geometry.dispose(); run.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 70, 0.05, 12);
    if (!partner.pose.L || partner.userData.pipe !== false) { partner.pose.front = 0.16; partner.pose.R = P[3].clone(); partner.pose.L = P[4].clone(); } void w;
    hero.update(t, c.cam); partner.update(t, c.cam);
  };
  return { root: R, boat, hero, partner, water, update };
}
