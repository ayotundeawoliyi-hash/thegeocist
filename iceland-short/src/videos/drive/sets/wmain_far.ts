// The town around Main Street (called by sets/wmain.ts): residential streets with detached houses (clapboard walls
// with real window openings and lit rooms behind clear glass, shingle roofs carrying snow, chimneys, porches, garages,
// driveways, picket fences, mailboxes, shrubs and yard trees), back service lanes behind the shop rows, and the
// country beyond: snowy fields with rail fences and a ring of hills covered in spruce forest, so every view down a
// street or over the roofs ends in modelled terrain, not an empty plane. Also exports the procedural trees used on
// the street (bareTree) and in spring (blossom / budding).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { phMat, needTex } from "./winterTown";
import { rnd, pickR, cm, paint, brass, glassMat, addMesh, bx, cy, snowMat, mergeStatic, canvasTex } from "./wmain_util";

needTex(["bark_brown_02", "white_planks_clean", "weathered_plank_siding", "grey_roof_01", "roof_slates_02", "concrete_wall_008", "factory_brick", "asphalt_02", "asphalt_04", "sparse_grass", "withered_grass", "dirt"]);

// ---------------------------------------------------------------- trees
export type TreeMode = "winter" | "blossom" | "spring" | "bare";
type TreeGeo = { bark: THREE.BufferGeometry; tips?: THREE.BufferGeometry };
const treeCache = new Map<string, TreeGeo>();
const UP = new THREE.Vector3(0, 1, 0);
/** Recursive branching tree: trunk, limbs, branches and twigs as tapered tubes; a per-vertex `snow` attribute marks
 *  the upper sides of thicker limbs (winter); blossom / bud clusters at the twig tips in spring. */
function treeGeo(seed: number, h: number, mode: TreeMode, lod: number, shrub = false): TreeGeo {
  const key = [seed, h.toFixed(1), mode, lod, shrub].join("|"); const hit = treeCache.get(key); if (hit) return hit;
  const r = rnd(seed), parts: THREE.BufferGeometry[] = [], tips: THREE.BufferGeometry[] = [], maxD = lod >= 2 ? 5 : lod === 1 ? 4 : 3;
  const seg = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, rad: number) => {
    const L = a.distanceTo(b); if (L < 1e-3) return; const g = new THREE.CylinderGeometry(r1, r0, L, rad, 1, true); g.translate(0, L / 2, 0);
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(0.15, 2 * Math.PI * r0) / 0.6, uv.getY(i) * L / 0.6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize())); g.translate(a.x, a.y, a.z);
    const n = g.attributes.normal as THREE.BufferAttribute, sn = new Float32Array(n.count);
    if (mode === "winter") for (let i = 0; i < n.count; i++) { const ny = n.getY(i); sn[i] = Math.max(0, Math.min(1, (ny - 0.25) / 0.45)) * (r0 > 0.025 ? 1 : r0 > 0.012 ? 0.7 : 0.35); }
    g.setAttribute("snow", new THREE.BufferAttribute(sn, 1)); parts.push(g); };
  const grow = (p: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, d: number) => {
    // two sub-segments with a slight bend; thin wood droops a little
    const bend = new THREE.Vector3(r() - 0.5, r() * 0.3 - 0.1, r() - 0.5).multiplyScalar(0.25);
    const d1 = dir.clone().add(bend).normalize(); if (d > 2) d1.y -= 0.08 * (d - 2); d1.normalize();
    const m = p.clone().addScaledVector(dir, len * 0.5), e = m.clone().addScaledVector(d1, len * 0.5), rm = rad * 0.85, re = rad * 0.68;
    const rs = d === 0 ? (lod >= 1 ? 9 : 6) : d === 1 ? (lod >= 1 ? 7 : 5) : d <= 3 ? 4 : 3;
    seg(p, m, rad, rm, rs); seg(m, e, rm, re, rs);
    if (d >= maxD) { if (mode === "blossom" || mode === "spring") { const k = mode === "blossom" ? 2 : 1; for (let i = 0; i < k; i++) { const s = (mode === "blossom" ? 0.1 + r() * 0.1 : 0.04 + r() * 0.03) * (h / 6); const b = new THREE.IcosahedronGeometry(s, 0); b.translate(e.x + (r() - 0.5) * s * 2, e.y + (r() - 0.5) * s, e.z + (r() - 0.5) * s * 2); tips.push(b); } } return; }
    const kids = d === 0 ? 4 + Math.floor(r() * 2) : 2 + (r() < 0.5 ? 1 : 0);
    for (let i = 0; i < kids; i++) { const t = d === 0 ? 0.45 + 0.55 * (i / kids) : 0.55 + r() * 0.45; const at = t < 0.5 ? p.clone().lerp(m, t * 2) : m.clone().lerp(e, (t - 0.5) * 2);
      const ax = new THREE.Vector3(r() - 0.5, 0, r() - 0.5).normalize(); if (d === 0) ax.set(Math.cos((i / kids) * Math.PI * 2 + r()), 0, Math.sin((i / kids) * Math.PI * 2 + r())).cross(UP);
      const ang = (shrub ? 0.35 : d === 0 ? 0.75 : 0.45) + r() * 0.4, nd = d1.clone().applyAxisAngle(ax, ang).lerp(UP, shrub ? 0.25 : 0.12).normalize();
      grow(at, nd, len * (d === 0 ? 0.62 : 0.72) * (0.8 + r() * 0.35), Math.max(0.006, rad * (d === 0 ? 0.55 : 0.6)), d + 1); }
    if (d < 2 && !shrub) grow(e, d1.clone().lerp(UP, 0.4).normalize(), len * 0.7, re, d + 1);         // leader continues
  };
  if (shrub) { const stems = 5 + Math.floor(r() * 4); for (let i = 0; i < stems; i++) { const a = r() * 7; grow(new THREE.Vector3(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1), new THREE.Vector3(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize(), h * 0.45, 0.018, 2); } }
  else grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3((r() - 0.5) * 0.1, 1, (r() - 0.5) * 0.1).normalize(), h * 0.38, h * 0.028, 0);
  const out: TreeGeo = { bark: mergeGeometries(parts)!, tips: tips.length ? mergeGeometries(tips)! : undefined }; out.bark.computeBoundingSphere(); treeCache.set(key, out); return out;
}
/** Bark with snow on the upper sides of the limbs (vertex attribute `snow`). */
export const barkMat = (winter: boolean) => cm("bark" + winter, () => { const m = phMat("bark_brown_02", 1, { color: "#8f8274", rough: 0.9 }); if (!winter) return m; const c = m.clone(); c.userData.noInk = true;
  c.onBeforeCompile = (sh) => { sh.vertexShader = "attribute float snow;\nvarying float vSnow;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSnow = snow;");
    sh.fragmentShader = "varying float vSnow;\n" + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.92, 0.95), vSnow);"); };
  c.customProgramCacheKey = () => "barksnow"; return c; });
const tipMat = (mode: TreeMode) => cm("tips" + mode, () => new THREE.MeshStandardMaterial({ color: mode === "blossom" ? "#f7cfdc" : "#a8c35e", roughness: 0.85, flatShading: true }));
/** A single deciduous tree (or shrub) as a Group, h metres tall. */
export function bareTree(seed: number, h: number, mode: TreeMode, lod = 2, shrub = false) {
  const G = new THREE.Group(), t = treeGeo(seed, h, mode, lod, shrub);
  const b = new THREE.Mesh(t.bark, barkMat(mode === "winter")); b.castShadow = b.receiveShadow = true; b.userData.noInk = true; G.add(b);
  if (t.tips) { const m = new THREE.Mesh(t.tips, tipMat(mode)); m.castShadow = true; m.userData.noInk = true; G.add(m); }
  return G;
}
/** Spruce: stacked jagged skirts of needles, snow lying on the upper sides (vertex colours), small trunk. */
function spruceGeo(seed: number, h: number, tiers: number, rad: number, winter: boolean) {
  const r = rnd(seed), parts: THREE.BufferGeometry[] = [], green = new THREE.Color("#2c4632"), dark = new THREE.Color("#1d3024"), snow = new THREE.Color("#eef2f6"), bark = new THREE.Color("#4a3a2e");
  const col = (g: THREE.BufferGeometry, f: (y: number, ny: number, i: number) => THREE.Color) => { const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = f(p.getY(i), n.getY(i), i); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); };
  const tr = new THREE.CylinderGeometry(h * 0.012, h * 0.02, h * 0.25, 5, 1, true); tr.translate(0, h * 0.125, 0); col(tr, () => bark); tr.deleteAttribute("uv"); parts.push(tr);
  for (let i = 0; i < tiers; i++) { const t = i / tiers, y0 = h * (0.12 + 0.8 * t), th = (h * 0.95) / tiers * 1.6, rr = rad * (1 - t * 0.85) * (0.9 + r() * 0.2), segs = rad > 1.2 ? 10 : 7;
    const g = new THREE.ConeGeometry(rr, th, segs, 2, true); g.translate(0, y0 + th / 2, 0); const p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) { const yy = p.getY(k) - y0; if (yy < th * 0.2) { const a = Math.atan2(p.getZ(k), p.getX(k)), j = 1 + 0.22 * Math.sin(a * 5 + seed + i) ; p.setX(k, p.getX(k) * j); p.setZ(k, p.getZ(k) * j); p.setY(k, p.getY(k) - Math.abs(Math.sin(a * 3 + i)) * th * 0.12); } }
    g.computeVertexNormals(); g.deleteAttribute("uv");
    col(g, (y, ny, k) => { const rel = (y - y0) / th, n = Math.sin(k * 12.9898 + i * 3.1) * 0.5 + 0.5; if (!winter) return rel < 0.3 ? dark : green; return rel > 0.18 && ny > 0.3 && n > 0.25 ? snow : rel < 0.15 ? dark : green; });
    parts.push(g); }
  const m = mergeGeometries(parts)!; m.computeBoundingSphere(); return m;
}
const spruceMat = () => cm("spruce", () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
export function spruce(seed: number, h: number, winter: boolean) { const m = new THREE.Mesh(spruceGeo(seed, h, 8, h * 0.28, winter), spruceMat()); m.castShadow = m.receiveShadow = true; m.userData.noInk = true; return m; }

// ---------------------------------------------------------------- houses
const SIDING = ["#e4ded0", "#a9bcc6", "#cdb98e", "#b25a45", "#869a82", "#f0ebe0", "#62788a", "#c09272", "#d9c9a3", "#8d8f94"];
const TRIM = ["#f4f2ec", "#f4f2ec", "#2d3a33", "#f4f2ec", "#3a2c24"];
const DOORS = ["#7a1f22", "#1f3a5a", "#2f4a2f", "#2a2a2e", "#a5642a", "#5a2a4a"];
const ROOFC = ["#6f6f6f", "#5a4c42", "#45505a", "#7a6a5e", "#3e3e40"];
/** Wall face (w x h) in the xy plane with rectangular openings, UVs in metres / tile (siding planks run horizontally). */
function wallGeo(w: number, h: number, holes: { x: number; y: number; w: number; h: number }[], tile: number, gable = 0) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); if (gable > 0) s.lineTo(0, h + gable); s.lineTo(-w / 2, h); s.closePath();
  for (const o of holes) { const p = new THREE.Path(); p.moveTo(o.x - o.w / 2, o.y); p.lineTo(o.x - o.w / 2, o.y + o.h); p.lineTo(o.x + o.w / 2, o.y + o.h); p.lineTo(o.x + o.w / 2, o.y); p.closePath(); s.holes.push(p); }
  const g = new THREE.ShapeGeometry(s); const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / tile, p.getX(i) / tile);              // rotated: the plank texture is vertical
  return g;
}
const sidingMat = (c: string) => cm("siding" + c, () => phMat("white_planks_clean", 1, { color: c, rough: 0.7 }));
const roomMats = ["#e9dcc4", "#d8e0d6", "#e8d2c2", "#d6d8e4"];
const litRoom = (c: string) => cm("litroom" + c, () => new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.9), emissiveIntensity: 0.55, roughness: 0.9 }));
const curtainTex = () => canvasTex("hcurtain", 64, 128, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 128); for (let x = 0; x < 64; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, "rgba(0,0,0,0.0)"); gr.addColorStop(0.5, "rgba(0,0,0,0.25)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x, 0, 8, 128); } });
const curtainMat = (c: string, lit: boolean) => cm("hcur" + c + lit, () => new THREE.MeshStandardMaterial({ color: c, map: curtainTex(), roughness: 0.9, emissive: lit ? new THREE.Color(c).multiplyScalar(0.5) : new THREE.Color(0), emissiveIntensity: lit ? 0.45 : 0, side: THREE.DoubleSide }));
/** Window opening (hole already cut): reveal, room box behind it (lit or dim), curtains, sash frame + muntins, glass, sill, trim. Local: wall plane z = 0, outside +z. */
function windowUnit(G: THREE.Object3D, x: number, y: number, w: number, h: number, trim: THREE.Material, r: () => number, shutter: string | null, full: boolean) {
  const lit = r() < 0.45, rc = pickR(r, roomMats), rm = lit ? litRoom(rc) : paint(new THREE.Color(rc).multiplyScalar(0.55).getStyle(), 0.9), D = 1.4;
  // reveal (wall thickness 0.16)
  const rv = paint("#d8d2c6", 0.8);
  bx(G, w, 0.01, 0.16, rv, x, y, -0.08, false); bx(G, w, 0.01, 0.16, rv, x, y + h, -0.08, false); bx(G, 0.01, h, 0.16, rv, x - w / 2, y + h / 2, -0.08, false); bx(G, 0.01, h, 0.16, rv, x + w / 2, y + h / 2, -0.08, false);
  // room behind
  const W2 = w + 1.2; addMesh(G, new THREE.PlaneGeometry(W2, h + 1.4), rm, x, y + h / 2, -0.16 - D, false);
  const side = new THREE.PlaneGeometry(D, h + 1.4); for (const s of [-1, 1]) { const m = addMesh(G, side, rm, x + s * W2 / 2, y + h / 2, -0.16 - D / 2, false); m.rotation.y = -s * Math.PI / 2; }
  const fl = addMesh(G, new THREE.PlaneGeometry(W2, D), paint("#6a4a32", 0.8), x, y - 0.7, -0.16 - D / 2, false); fl.rotation.x = -Math.PI / 2;
  const ce = addMesh(G, new THREE.PlaneGeometry(W2, D), rm, x, y + h + 0.7, -0.16 - D / 2, false); ce.rotation.x = Math.PI / 2;
  if (full) { const cc = pickR(r, ["#b85a4a", "#e8e0d0", "#5a7a6a", "#c9a874", "#6a5a8a"]); const op = 0.25 + r() * 0.25;
    for (const s of [-1, 1]) addMesh(G, new THREE.PlaneGeometry(w * op, h * 0.95), curtainMat(cc, lit), x + s * (w / 2 - w * op / 2 - 0.02), y + h / 2, -0.22, false);
    if (lit) { addMesh(G, new THREE.SphereGeometry(0.09, 10, 6), cm("hbulb", () => new THREE.MeshStandardMaterial({ color: "#fff", emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 2.5 })), x + (r() - 0.5) * w, y + h + 0.35, -0.16 - D * 0.6, false);
      addMesh(G, new THREE.ConeGeometry(0.2, 0.18, 12, 1, true), paint("#e8dcc0", 0.8), x + 0.0, y + h + 0.45, -0.16 - D * 0.6, false); } }
  // sash frame + muntins + glass
  const fw = 0.06; bx(G, w, fw, 0.06, trim, x, y + fw / 2, -0.05); bx(G, w, fw, 0.06, trim, x, y + h - fw / 2, -0.05); bx(G, fw, h, 0.06, trim, x - w / 2 + fw / 2, y + h / 2, -0.05); bx(G, fw, h, 0.06, trim, x + w / 2 - fw / 2, y + h / 2, -0.05);
  bx(G, w, 0.05, 0.07, trim, x, y + h / 2, -0.04); if (full) { bx(G, 0.025, h, 0.03, trim, x, y + h / 2, -0.05); }
  const gl = addMesh(G, new THREE.PlaneGeometry(w - 0.1, h - 0.1), glassMat("#b9c8d2", 0.16), x, y + h / 2, -0.06, false); gl.renderOrder = 2;
  // outside trim, sill, shutters
  bx(G, w + 0.24, 0.1, 0.05, trim, x, y + h + 0.05, 0.025); bx(G, 0.1, h, 0.05, trim, x - w / 2 - 0.05, y + h / 2, 0.025); bx(G, 0.1, h, 0.05, trim, x + w / 2 + 0.05, y + h / 2, 0.025);
  bx(G, w + 0.3, 0.05, 0.12, trim, x, y - 0.025, 0.05);
  if (shutter) for (const s of [-1, 1]) { const sm = paint(shutter, 0.6); bx(G, w * 0.48, h, 0.04, sm, x + s * (w / 2 + 0.12 + w * 0.24), y + h / 2, 0.03); if (full) for (let k = 1; k < 6; k++) bx(G, w * 0.42, 0.012, 0.012, sm, x + s * (w / 2 + 0.12 + w * 0.24), y + (h * k) / 6, 0.055, false); }
}
/** Low-res lumpy snow slab for roofs (w along x, d along z), thickness h, ~2 vertices per metre. */
function roofSnow(w: number, d: number, h: number, seed: number) {
  const g = new THREE.PlaneGeometry(w, d, Math.max(2, Math.round(w * 1.6)), Math.max(2, Math.round(d * 1.6))); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, r = rnd(seed), a = r() * 6;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = Math.abs(x) / (w / 2), v = Math.abs(z) / (d / 2); const e = Math.min(1, (1 - u) * 4) * Math.min(1, (1 - v) * 4);
    p.setY(i, h * Math.pow(Math.max(0, e), 0.5) * (0.8 + 0.2 * Math.sin(x * 1.3 + a) * Math.sin(z * 2.1 + a))); }
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.5, uv.getY(i) * d / 1.5);
  g.computeVertexNormals(); return g;
}
export type HouseOpts = { seed: number; spring: boolean; lite: boolean; lotW: number; setback: number; garage: number };
/** A detached house on its lot. Local origin = front lot line centre at sidewalk level (y 0.12); the house faces +z. */
export function house(o: HouseOpts): THREE.Group {
  const G = new THREE.Group(), r = rnd(o.seed), winter = !o.spring;
  const w = 7.5 + r() * 3, d = 7.5 + r() * 2.5, two = r() < 0.55, hw = two ? 5.4 : 2.9, base = 0.55, pitch = 0.55 + r() * 0.2, rise = (d / 2) * Math.tan(pitch);
  const sid = sidingMat(pickR(r, SIDING)), trimC = pickR(r, TRIM), trim = paint(trimC, 0.5), z0 = -o.setback, roofM = cm("roof" + o.seed % 5, () => phMat("grey_roof_01", 4.5, { color: ROOFC[o.seed % 5], rough: 0.85 }));
  const shutter = r() < 0.45 ? pickR(r, ["#1f2a24", "#2a2a2e", "#5a1f22", "#1f3a5a"]) : null, full = !o.lite;
  const H = new THREE.Group(); H.position.set(0, 0.12, z0); G.add(H);
  // foundation
  addMesh(H, new THREE.BoxGeometry(w + 0.12, base, d + 0.12), cm("found", () => phMat("concrete_wall_008", 2, { color: "#a9a59c" })), 0, base / 2, -d / 2);
  // front wall with windows + door, back wall, gabled side walls
  const doorX = (r() < 0.5 ? -1 : 1) * (w * 0.18), fh: { x: number; y: number; w: number; h: number }[] = [{ x: doorX, y: 0, w: 0.95, h: 2.1 }];
  const ww = 1.0, wh = 1.4, xs = [-w / 2 + 1.3, w / 2 - 1.3].map((x) => (Math.abs(x - doorX) < 1.2 ? x - Math.sign(doorX) * 0.6 : x));
  for (const x of xs) fh.push({ x, y: 0.9, w: ww, h: wh }); if (two) for (const x of [xs[0], doorX, xs[1]]) fh.push({ x, y: 3.4, w: ww, h: wh * 0.9 });
  const F = new THREE.Group(); F.position.set(0, base, 0); H.add(F);
  addMesh(F, wallGeo(w, hw, fh, 5), sid, 0, 0, 0);
  for (const hl of fh.slice(1)) windowUnit(F, hl.x, hl.y, hl.w, hl.h, trim, r, shutter, full);
  // door: reveal, panelled slab, knob, glass light, trim, wreath
  const dm = paint(pickR(r, DOORS), 0.45); const DG = new THREE.Group(); DG.position.set(doorX, 0, 0); F.add(DG);
  bx(DG, 0.95, 2.1, 0.01, paint("#d8d2c6", 0.8), 0, 1.05, -0.16, false); bx(DG, 0.01, 2.1, 0.16, paint("#d8d2c6", 0.8), -0.475, 1.05, -0.08, false); bx(DG, 0.01, 2.1, 0.16, paint("#d8d2c6", 0.8), 0.475, 1.05, -0.08, false);
  bx(DG, 0.9, 2.05, 0.05, dm, 0, 1.03, -0.1); if (full) { for (const [py, ph_] of [[0.55, 0.7], [1.45, 0.7]]) for (const px of [-0.2, 0.2]) bx(DG, 0.3, ph_, 0.02, dm, px, py, -0.07, false);
    addMesh(DG, new THREE.SphereGeometry(0.035, 10, 8), brass(), 0.34, 1.0, -0.05, false); bx(DG, 0.06, 0.16, 0.02, brass(), 0.34, 0.95, -0.065, false); }
  bx(DG, 1.2, 0.14, 0.06, trim, 0, 2.17, 0.03); bx(DG, 0.12, 2.1, 0.06, trim, -0.535, 1.05, 0.03); bx(DG, 0.12, 2.1, 0.06, trim, 0.535, 1.05, 0.03);
  if (winter && full && r() < 0.6) { const wr = addMesh(DG, new THREE.TorusGeometry(0.2, 0.06, 6, 16), paint("#2a4a2e", 0.9), 0, 1.6, -0.02); void wr; bx(DG, 0.1, 0.12, 0.03, paint("#b3141c", 0.5), 0, 1.42, 0.0); }
  // back wall + side walls
  const back = addMesh(H, wallGeo(w, hw, two ? [{ x: -w / 4, y: 3.4, w: 1, h: 1.2 }, { x: w / 4, y: 3.4, w: 1, h: 1.2 }] : [], 5), sid, 0, base, -d); back.rotation.y = Math.PI;
  if (two) for (const x of [-w / 4, w / 4]) { const B = new THREE.Group(); B.position.set(0, base, -d); B.rotation.y = Math.PI; H.add(B); bx(B, 1, 1.2, 0.02, paint("#3a3a3a", 0.3), -x, 3.4 + 0.6, -0.12, false); }
  for (const s of [-1, 1]) { const S = new THREE.Group(); S.position.set(s * w / 2, base, -d / 2); S.rotation.y = s * Math.PI / 2; H.add(S);
    const sh = [{ x: 0, y: 0.9, w: 0.9, h: 1.3 }]; if (two) sh.push({ x: 0, y: 3.4, w: 0.9, h: 1.2 }); addMesh(S, wallGeo(d, hw, sh, 5, rise), sid, 0, 0, 0);
    for (const hl of sh) windowUnit(S, hl.x, hl.y, hl.w, hl.h, trim, r, null, full);
    // corner boards + rake trim
    for (const cx of [-d / 2, d / 2]) bx(S, 0.12, hw, 0.04, trim, cx + (cx < 0 ? 0.06 : -0.06), hw / 2, 0.02);
    const rl = Math.hypot(d / 2, rise); for (const k of [-1, 1]) { const rk = bx(S, rl + 0.4, 0.18, 0.05, trim, k * d / 4, hw + rise / 2, 0.06); rk.rotation.z = -k * Math.atan2(rise, d / 2); } }
  // roof: two slopes with overhang, ridge cap, fascia, gutter + downpipes, snow, icicles
  const sl = Math.hypot(d / 2, rise) + 0.45, top = base + hw;
  for (const k of [-1, 1]) { const RS = new THREE.Group(); RS.position.set(0, top + rise / 2, -d / 2 + k * d / 4); RS.rotation.x = k * pitch; H.add(RS);
    addMesh(RS, new THREE.BoxGeometry(w + 0.7, 0.1, sl), roofM, 0, 0.08, k * 0.2);
    // undo-able UV scale: boxes get default 0..1 uv, scale so shingles stay the right size
    const rm = RS.children[RS.children.length - 1] as THREE.Mesh, uv = rm.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w + 0.7) / 4.5, uv.getY(i) * sl / 4.5);
    if (winter) addMesh(RS, roofSnow(w + 0.55, sl - 0.15, 0.22, o.seed + k), snowMat(), 0, 0.13, k * 0.24, false); }
  bx(H, w + 0.75, 0.1, 0.22, paint("#4a4a4a", 0.7), 0, top + rise + 0.06, -d / 2);
  if (winter) addMesh(H, roofSnow(w + 0.5, 0.35, 0.12, o.seed + 9), snowMat(), 0, top + rise + 0.1, -d / 2, false);
  const eaveY = top - 0.12;
  for (const k of [-1, 1]) { const ez = -d / 2 + k * (d / 2 + 0.42); bx(H, w + 0.75, 0.18, 0.04, trim, 0, eaveY + 0.05, ez + k * 0.02);
    const gut = addMesh(H, new THREE.CylinderGeometry(0.07, 0.07, w + 0.7, 8, 1, true, 0, Math.PI), paint("#e8e6e0", 0.5), 0, eaveY - 0.02, ez + k * 0.09, false); gut.rotation.z = Math.PI / 2; gut.rotation.x = Math.PI;
    for (const sx of [-1, 1]) cy(H, 0.04, 0.04, top - 0.1, paint("#e8e6e0", 0.5), sx * (w / 2 + 0.25), (top - 0.1) / 2, ez + k * 0.06, 6);
    if (winter && full) { const n = Math.floor(w * 1.6); const geo: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) if (r() < 0.6) { const L = 0.08 + Math.pow(r(), 2) * 0.5; const c = new THREE.ConeGeometry(0.025 + L * 0.06, L, 5); c.rotateX(Math.PI); c.translate(-w / 2 + (i + r()) * (w / n), eaveY - 0.1 - L / 2, ez + k * 0.1); geo.push(c); }
      if (geo.length) addMesh(H, mergeGeometries(geo)!, cm("hice", () => new THREE.MeshPhysicalMaterial({ color: "#e6f2fb", roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.85 })), 0, 0, 0, false); } }
  // chimney
  if (r() < 0.75) { const cx = (r() < 0.5 ? -1 : 1) * (w / 2 - 0.9), ch = top + rise + 1.1; addMesh(H, new THREE.BoxGeometry(0.75, ch - top + 0.6, 0.75), cm("chimbrick", () => phMat("factory_brick", 1.2, { color: "#9a7a6a" })), cx, top - 0.3 + (ch - top + 0.6) / 2, -d * 0.62);
    bx(H, 0.9, 0.1, 0.9, paint("#7a7670", 0.8), cx, ch + 0.35, -d * 0.62); cy(H, 0.09, 0.1, 0.3, paint("#9a5a3a", 0.8), cx, ch + 0.52, -d * 0.62, 8);
    if (winter) addMesh(H, roofSnow(0.8, 0.8, 0.1, o.seed + 3), snowMat(), cx, ch + 0.4, -d * 0.62, false);
    H.userData.chim = new THREE.Vector3(cx, ch + 0.75, -d * 0.62); }
  // porch: deck, steps, posts, rail, shed roof, porch light, house number
  const P = new THREE.Group(); P.position.set(doorX, 0, 0); H.add(P); const deck = cm("deck", () => phMat("weathered_plank_siding", 2, { color: "#b5a58f" }));
  addMesh(P, new THREE.BoxGeometry(2.6, 0.12, 1.7), deck, 0, base - 0.06, 0.85); addMesh(P, new THREE.BoxGeometry(2.6, base - 0.12, 0.1), trim, 0, (base - 0.12) / 2, 1.68, false);
  for (let k = 0; k < 3; k++) addMesh(P, new THREE.BoxGeometry(1.2, 0.18, 0.3), deck, 0, base - 0.18 - k * 0.18 + 0.0 - 0.05, 1.85 + k * 0.28);
  for (const sx of [-1, 1]) { bx(P, 0.12, 2.5, 0.12, trim, sx * 1.2, base + 1.25, 1.6); if (full) { bx(P, 0.6, 0.06, 0.06, trim, sx * 0.9, base + 0.9, 1.6); for (let k = 0; k < 5; k++) bx(P, 0.03, 0.85, 0.03, trim, sx * (0.68 + k * 0.1), base + 0.45, 1.6, false); } }
  const PR = new THREE.Group(); PR.position.set(0, base + 2.6, 0.85); PR.rotation.x = 0.28; P.add(PR); addMesh(PR, new THREE.BoxGeometry(2.9, 0.08, 2.0), roofM, 0, 0, 0); bx(PR, 2.9, 0.16, 0.04, trim, 0, -0.06, 1.0);
  if (winter) addMesh(PR, roofSnow(2.8, 1.9, 0.15, o.seed + 5), snowMat(), 0, 0.04, 0, false);
  if (full) { bx(P, 0.1, 0.12, 0.08, paint("#1d1f22", 0.4), 0.7, base + 2.0, 0.04); addMesh(P, new THREE.BoxGeometry(0.12, 0.2, 0.12), cm("plamp", () => new THREE.MeshStandardMaterial({ color: "#fff3d8", emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 1.6, roughness: 0.3 })), 0.7, base + 1.85, 0.12, false);
    bx(P, 0.36, 0.14, 0.02, paint("#1d1f22", 0.4), -0.75, base + 1.95, 0.03, false); }
  // attached garage with a sectional door and a driveway to the street
  if (o.garage) { const gw = 3.6, gd = 6.5, gh = 2.9, gx = o.garage * (w / 2 + gw / 2), gz = -0.5;
    const GA = new THREE.Group(); GA.position.set(gx, base * 0.3, gz); H.add(GA);
    addMesh(GA, wallGeo(gw, gh, [{ x: 0, y: 0, w: 2.8, h: 2.2 }], 5), sid, 0, 0, 0);
    addMesh(GA, new THREE.BoxGeometry(gw, gh, gd), sid, 0, gh / 2, -gd / 2 - 0.01).scale.set(0.999, 1, 1);
    const gdM = paint("#ecebe6", 0.5); bx(GA, 2.8, 2.2, 0.05, gdM, 0, 1.1, -0.1); for (let k = 1; k < 4; k++) bx(GA, 2.8, 0.025, 0.02, paint("#c8c6c0", 0.5), 0, k * 0.55, -0.07, false);
    if (full) for (let k = 0; k < 4; k++) bx(GA, 0.5, 0.25, 0.01, glassMat("#2a3036", 0.6), -1.05 + k * 0.7, 1.85, -0.065, false);
    bx(GA, 3.0, 0.12, 0.06, trim, 0, 2.26, 0.03);
    const gr = new THREE.Group(); gr.position.set(0, gh, -gd / 2); gr.rotation.x = 0; GA.add(gr); addMesh(gr, new THREE.BoxGeometry(gw + 0.5, 0.12, gd + 0.6), roofM, 0, 0.06, 0); if (winter) addMesh(gr, roofSnow(gw + 0.4, gd + 0.4, 0.25, o.seed + 7), snowMat(), 0, 0.11, 0, false);
    // driveway (cleared, darker wet concrete) with plowed snow ridges along its edges
    const dl = o.setback + 0.4; const dw = addMesh(G, new THREE.PlaneGeometry(3.2, dl).rotateX(-Math.PI / 2), cm("drive" + o.spring, () => phMat("asphalt_04", 2.5, { color: o.spring ? "#8a8884" : "#6a6864", rough: o.spring ? 0.5 : 0.7 })), gx, 0.125, z0 / 2 - 0.2, false); void dw;
    if (winter) for (const s of [-1, 1]) addMesh(G, roofSnow(0.7, dl - 0.6, 0.35, o.seed + s), snowMat("#f2f2ee"), gx + s * 1.9, 0.1, z0 / 2, false); }
  // front walk to the porch
  addMesh(G, new THREE.PlaneGeometry(1.2, o.setback - 1.9).rotateX(-Math.PI / 2), cm("walkH", () => phMat("asphalt_04", 1.5, { color: "#9a9890" })), doorX, 0.126, -(o.setback - 1.9) / 2, false);
  // yard: picket fence along the lot line (gaps for the walk and the driveway), mailbox, shrubs, a tree
  if (full && r() < 0.65) { const gaps = [[doorX - 0.7, doorX + 0.7]]; if (o.garage) { const gx = o.garage * (w / 2 + 1.8); gaps.push([gx - 1.8, gx + 1.8]); }
    const pk: THREE.BufferGeometry[] = []; for (let x = -o.lotW / 2 + 0.1; x < o.lotW / 2; x += 0.14) { if (gaps.some(([a, b]) => x > a && x < b)) continue; const g = new THREE.BoxGeometry(0.08, 0.95, 0.02); g.translate(x, 0.6, -0.4); pk.push(g); const tip = new THREE.ConeGeometry(0.057, 0.08, 4); tip.rotateY(Math.PI / 4); tip.scale(1, 1, 0.25); tip.translate(x, 1.11, -0.4); pk.push(tip); }
    for (const yy of [0.35, 0.85]) { let a = -o.lotW / 2; for (const [g0, g1] of [...gaps, [o.lotW / 2, o.lotW / 2]].sort((p, q) => p[0] - q[0])) { if (g0 > a) { const g = new THREE.BoxGeometry(g0 - a, 0.07, 0.04); g.translate((a + g0) / 2, yy, -0.43); pk.push(g); } a = Math.max(a, g1); } }
    if (pk.length) addMesh(G, mergeGeometries(pk.map((g) => g.index ? g.toNonIndexed() : g))!, paint("#f2f0ea", 0.6), 0, 0.12, 0);
    if (winter) addMesh(G, roofSnow(o.lotW, 0.6, 0.3, o.seed + 11), snowMat(), 0, 0.1, -0.7, false); }
  if (full) { const mx = doorX + (doorX > 0 ? -1.3 : 1.3); cy(G, 0.04, 0.05, 1.05, paint("#3a2c24", 0.8), mx, 0.64, -0.15, 6); const mb = new THREE.Group(); mb.position.set(mx, 1.22, -0.15); G.add(mb);
    bx(mb, 0.2, 0.16, 0.45, paint(pickR(r, ["#1d1f22", "#2f4a2f", "#7a1f22", "#c8ccd0"]), 0.4), 0, 0, 0); const top_ = addMesh(mb, new THREE.CylinderGeometry(0.1, 0.1, 0.45, 12, 1, false, 0, Math.PI), paint("#1d1f22", 0.4), 0, 0.08, 0); top_.rotation.x = Math.PI / 2; top_.rotation.z = Math.PI / 2;
    bx(mb, 0.02, 0.14, 0.03, paint("#c0161e", 0.5), 0.11, 0.12, -0.1); if (winter) addMesh(mb, roofSnow(0.22, 0.45, 0.06, o.seed), snowMat(), 0, 0.18, 0, false); }
  return G;
}

// ---------------------------------------------------------------- terrain and the town around Main Street
const CX = 0, CZ = -60, AX = 175, AZ = 300;
function noise(x: number, z: number) { return Math.sin(x * 1.3 + 0.5) * Math.cos(z * 1.1 + 1.3) * 0.5 + Math.sin(x * 2.9 - z * 2.3 + 2) * 0.3 + Math.sin(x * 6.1 + z * 5.3) * 0.2; }
export function groundH(x: number, z: number) { const e = Math.hypot((x - CX) / AX, (z - CZ) / AZ); if (e < 1) return -0.05; const t = e - 1;
  return (1 - Math.exp(-t * 2.4)) * (38 + 28 * noise(x * 0.006, z * 0.006)) + 5 * noise(x * 0.03, z * 0.03) * Math.min(1, t * 3) - 0.05; }
type FarOut = { update?: (t: number) => void };
export function buildFar(R: THREE.Group, o: { spring: boolean; cross?: number[]; crossW?: number }): FarOut {
  const F = new THREE.Group(); F.name = "far"; R.add(F); const winter = !o.spring, r = rnd(77), cross = o.cross ?? [50, -90], cw = o.crossW ?? 11;
  // terrain: flat town basin rising into hills (high-res near the rim, snow or spring grass)
  const tg = new THREE.PlaneGeometry(2600, 2600, 160, 160); tg.rotateX(-Math.PI / 2); tg.translate(CX, 0, CZ);
  { const p = tg.attributes.position as THREE.BufferAttribute, uv = tg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { p.setY(i, groundH(p.getX(i), p.getZ(i)) - 0.02); uv.setXY(i, p.getX(i) / (winter ? 1.5 : 3), p.getZ(i) / (winter ? 1.5 : 3)); } tg.computeVertexNormals(); }
  const terr = new THREE.Mesh(tg, winter ? snowMat() : cm("grassF", () => phMat("sparse_grass", 3, { rough: 0.95 }))); terr.receiveShadow = true; terr.userData.noInk = true; F.add(terr);
  // residential streets: two parallel to Main Street (x = +-52) and the cross streets carried out to them
  const roadM = cm("resroad" + winter, () => phMat("asphalt_02", 3, { rough: winter ? 0.75 : 0.45, bright: 1.1 }));
  const slushM = cm("resslush", () => { const t = canvasTex("resslush", 128, 512, (g) => { const im = g.createImageData(128, 512), d = im.data; for (let j = 0; j < 512; j++) for (let i = 0; i < 128; i++) { const x = i / 128 * 8 - 4, ax = Math.abs(x), n = noise(x * 3, j * 0.15);
      const tr = Math.min(Math.abs(ax - 0.9), Math.abs(ax - 2.5)); let a = ax > 3.3 ? 0.95 : tr < 0.3 ? 0.1 : 0.55 + 0.3 * n; a = Math.max(0, Math.min(1, a)); const k = (j * 128 + i) * 4; d[k] = 228 - n * 20; d[k + 1] = 228 - n * 22; d[k + 2] = 232 - n * 26; d[k + 3] = a * 255; } g.putImageData(im, 0, 0); });
    t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); });
  const walkM = cm("reswalk", () => phMat("asphalt_04", 1.5, { color: "#c4c1b9" }));
  const road = (x: number, z: number, len: number, alongX: boolean) => { const g = new THREE.PlaneGeometry(8, len); g.rotateX(-Math.PI / 2); if (alongX) g.rotateY(Math.PI / 2); addMesh(F, g, roadM, x, 0.015, z, false);
    if (winter) { const s = new THREE.PlaneGeometry(8, len); const uv = s.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 40); s.rotateX(-Math.PI / 2); if (alongX) s.rotateY(Math.PI / 2); addMesh(F, s, slushM, x, 0.02, z, false).renderOrder = 3; }
    for (const sd of [-1, 1]) { const g2 = new THREE.BoxGeometry(alongX ? len : 1.6, 0.12, alongX ? 1.6 : len); addMesh(F, g2, walkM, x + (alongX ? 0 : sd * 5.2), 0.06, z + (alongX ? sd * 5.2 : 0), false); } };
  for (const sx of [-1, 1]) road(sx * 56, -55, 420, false);
  // back service lanes behind the shop rows: gravel + snow, chainlink fence, bins
  const laneM = cm("lane" + winter, () => phMat(winter ? "dirt" : "dirt", 2, { color: winter ? "#cfcac2" : "#8a7a68" }));
  for (const sx of [-1, 1]) { addMesh(F, new THREE.PlaneGeometry(5, 340).rotateX(-Math.PI / 2), laneM, sx * 25.75, 0.01, -52, false);
    if (winter) addMesh(F, new THREE.PlaneGeometry(5, 340).rotateX(-Math.PI / 2), slushM, sx * 25.75, 0.02, -52, false).renderOrder = 3; }
  const fencePosts: THREE.BufferGeometry[] = [], fenceRails: THREE.BufferGeometry[] = [];
  const chainTex = canvasTex("chainlink", 64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = "rgba(200,205,210,1)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }, false);
  chainTex.wrapS = chainTex.wrapT = THREE.RepeatWrapping;
  const chainM = cm("chain", () => new THREE.MeshStandardMaterial({ color: "#b8bcc0", metalness: 0.6, roughness: 0.4, alphaMap: chainTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: true }));
  const fence = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 3); for (let i = 0; i <= n; i++) { const t = i / n, g = new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6); g.translate(x0 + (x1 - x0) * t, 0.95, z0 + (z1 - z0) * t); fencePosts.push(g); }
    const rl = new THREE.CylinderGeometry(0.02, 0.02, L, 5); rl.rotateZ(Math.PI / 2); rl.rotateY(-Math.atan2(z1 - z0, x1 - x0)); rl.translate((x0 + x1) / 2, 1.88, (z0 + z1) / 2); fenceRails.push(rl);
    const mesh = new THREE.PlaneGeometry(L, 1.85); const uv = mesh.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 0.06, uv.getY(i) * 1.85 / 0.06);
    const m = addMesh(F, mesh, chainM, (x0 + x1) / 2, 0.95, (z0 + z1) / 2, false); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); };
  for (const sx of [-1, 1]) for (const [a, b] of [[118, cross[0] + cw / 2 + 1], [cross[0] - cw / 2 - 1, cross[1] + cw / 2 + 1], [cross[1] - cw / 2 - 1, -222]]) { if (sx > 0 && a > -26 && b < -76) { fence(sx * 28.4, a, sx * 28.4, -24); fence(sx * 28.4, -78, sx * 28.4, b); continue; } fence(sx * 28.4, a, sx * 28.4, b); }
  if (fencePosts.length) { addMesh(F, mergeGeometries(fencePosts)!, paint("#9aa0a6", 0.4), 0, 0, 0); addMesh(F, mergeGeometries(fenceRails)!, paint("#9aa0a6", 0.4), 0, 0, 0); }
  // houses: lots along the parallel streets, the cross streets and the ends of Main Street
  const H = new THREE.Group(); const lots: { x: number; z: number; ry: number; lite: boolean }[] = [];
  const clearCross = (z: number, pad: number) => cross.every((c) => Math.abs(z - c) > cw / 2 + pad);
  for (const sx of [-1, 1]) for (const sd of [-1, 1]) { const X = sx * 56 + sd * 6.0; for (let z = 150; z > -255; z -= 15) { if (!clearCross(z, 9)) continue; if (sx > 0 && sd < 0 && z < -20 && z > -82) continue; lots.push({ x: X, z, ry: sd > 0 ? -Math.PI / 2 : Math.PI / 2, lite: false }); } }
  for (const c of cross) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let x = 37; x < 175; x += 15) { if (Math.abs(x - 56) < 12) continue; lots.push({ x: sx * x, z: c + sz * (cw / 2 + 0.8), ry: sz > 0 ? Math.PI : 0, lite: x > 110 }); }
  for (const sx of [-1, 1]) for (const [z0, z1] of [[128, 205], [-232, -325]]) for (let z = z0; z0 > 0 ? z < z1 : z > z1; z += z0 > 0 ? 15 : -15) lots.push({ x: sx * 11.5, z, ry: sx > 0 ? -Math.PI / 2 : Math.PI / 2, lite: z < -280 || z > 180 });
  const yardTrees: { x: number; z: number; k: number; s: number; spruce: boolean }[] = [];
  lots.forEach((l, i) => { const g = house({ seed: i * 13 + 5, spring: o.spring, lite: l.lite, lotW: 14, setback: 6.5 + (i % 3) * 0.8, garage: i % 3 === 0 ? 0 : i % 2 ? 1 : -1 }); g.position.set(l.x, 0, l.z); g.rotation.y = l.ry; H.add(g);
    const rr = rnd(i * 3 + 1); // a yard tree behind / beside the house
    const lx = (rr() < 0.5 ? -1 : 1) * (5.5 + rr()), lz = -6.5 - 9 - rr() * 6; const c = Math.cos(l.ry), s = Math.sin(l.ry);
    yardTrees.push({ x: l.x + lx * c + lz * s, z: l.z - lx * s + lz * c, k: i % 6, s: 0.8 + rr() * 0.5, spruce: rr() < 0.35 });
    if (rr() < 0.7) { const fx = (rr() - 0.5) * 6, fz = -1.5; yardTrees.push({ x: l.x + fx * c + fz * s, z: l.z - fx * s + fz * c, k: 6 + (i % 4), s: 1, spruce: false }); } });
  F.add(mergeStatic(H));
  // trees: instanced bare/blossom trees (yards, field edges), shrubs by the houses, spruces in yards and on the hills
  const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  const mode: TreeMode = winter ? "winter" : "blossom";
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, pts: { x: number; z: number; s: number; ry: number }[], cast = true) => { if (!pts.length) return; const im = new THREE.InstancedMesh(geo, mat, pts.length);
    pts.forEach((p, i) => { tm.compose(pv.set(p.x, Math.max(0.12, groundH(p.x, p.z)), p.z), q.setFromAxisAngle(UP, p.ry), sv.setScalar(p.s)); im.setMatrixAt(i, tm); }); im.castShadow = cast; im.receiveShadow = true; im.userData.noInk = true; im.computeBoundingSphere(); F.add(im); };
  for (let k = 0; k < 6; k++) { const pts = yardTrees.filter((t) => !t.spruce && t.k === k).map((t) => ({ x: t.x, z: t.z, s: t.s, ry: r() * 6 })); const tg2 = treeGeo(100 + k, 8 + k * 0.8, mode, 1);
    inst(tg2.bark, barkMat(winter), pts); if (tg2.tips) inst(tg2.tips, tipMat(mode), pts); }
  for (let k = 6; k < 10; k++) { const pts = yardTrees.filter((t) => t.k === k).map((t) => ({ x: t.x, z: t.z, s: t.s, ry: r() * 6 })); const sg = treeGeo(200 + k, 1.3, winter ? "winter" : "spring", 1, true); inst(sg.bark, barkMat(winter), pts); if (sg.tips) inst(sg.tips, tipMat("spring"), pts); }
  const sp = [spruceGeo(11, 9, 8, 2.6, winter), spruceGeo(12, 12, 9, 3.0, winter), spruceGeo(13, 7, 7, 2.2, winter)];
  sp.forEach((g, k) => inst(g, spruceMat(), yardTrees.filter((t) => t.spruce && t.k % 3 === k).map((t) => ({ x: t.x, z: t.z, s: t.s, ry: r() * 6 }))));
  // hills: spruce forest in patches, bare trees along the field edges
  const nearP: { x: number; z: number; s: number; ry: number }[][] = [[], [], []], farP: { x: number; z: number; s: number; ry: number }[][] = [[], []], edgeP: { x: number; z: number; s: number; ry: number }[] = [];
  for (let i = 0; i < 26000 && nearP.flat().length + farP.flat().length < 6500; i++) { const a = r() * Math.PI * 2, e = 1.03 + Math.pow(r(), 1.3) * 2.2, x = CX + Math.cos(a) * AX * e, z = CZ + Math.sin(a) * AZ * e;
    const dens = noise(x * 0.012, z * 0.012) + 0.35 * noise(x * 0.05, z * 0.05); if (dens < -0.05) continue; const p = { x, z, s: 0.8 + r() * 0.7, ry: r() * 6 };
    if (e < 1.45) nearP[Math.floor(r() * 3)].push(p); else farP[Math.floor(r() * 2)].push(p); }
  for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, e = 0.92 + r() * 0.18, x = CX + Math.cos(a) * AX * e, z = CZ + Math.sin(a) * AZ * e; if (Math.abs(x) < 70) continue; edgeP.push({ x, z, s: 0.9 + r() * 0.6, ry: r() * 6 }); }
  sp.forEach((g, k) => inst(g, spruceMat(), nearP[k]));
  const spF = [spruceGeo(21, 11, 4, 3.0, winter), spruceGeo(22, 14, 5, 3.4, winter)]; spF.forEach((g, k) => inst(g, spruceMat(), farP[k], false));
  const eg = treeGeo(300, 10, mode, 0); inst(eg.bark, barkMat(winter), edgeP, false); if (eg.tips) inst(eg.tips, tipMat(mode), edgeP, false);
  // rail fences across the fields beyond the houses
  const rails: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 14; k++) { const a = r() * Math.PI * 2, e0 = 0.85 + r() * 0.1, x0 = CX + Math.cos(a) * AX * e0, z0 = CZ + Math.sin(a) * AZ * e0; if (Math.abs(x0) < 75 && Math.abs(z0 - CZ) < 280) continue; const dir = a + Math.PI / 2 + (r() - 0.5) * 0.4, L = 40 + r() * 60;
    for (let s = 0; s < L; s += 2.5) { const x = x0 + Math.cos(dir) * s, z = z0 + Math.sin(dir) * s, y = groundH(x, z); const p = new THREE.BoxGeometry(0.12, 1.3, 0.12); p.translate(x, y + 0.65, z); rails.push(p);
      for (const yy of [0.55, 1.1]) { const b = new THREE.BoxGeometry(2.5, 0.08, 0.05); b.rotateY(-dir); b.translate(x + Math.cos(dir) * 1.25, y + yy, z + Math.sin(dir) * 1.25); rails.push(b); } } }
  if (rails.length) addMesh(F, mergeGeometries(rails)!, cm("railwood", () => phMat("weathered_plank_siding", 2, { color: "#8a7a6a" })), 0, 0, 0, false);
  return {};
}
void bx; void cy;
