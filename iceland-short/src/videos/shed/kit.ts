// Shed short kit: extra PBR textures (striped lawn, close-board fence, shiplap cladding, roof felt, slate, soil,
// gravel, leaves, chalkboard), and garden props built from them (trees, shrubs, fence runs, fairy-light strings,
// wheelie bins, a kettle barbecue, a washing line, a trampoline, a garden sofa, bistro furniture).
import * as THREE from "three";
import { tex, pbr, pbrTex, box, cyl, plane, rng, mesh } from "../barings/real";

const noise = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, a: number, s = 2) => {
  for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${a * r()})`; g.fillRect(r() * w, r() * h, s, s); }
};
export const TK = {
  /** a mown lawn: blades of several greens, a few daisies; stripes are done with two tints */
  grass: (base = "#5f8f3a") => tex(`grass|${base}`, 1024, 1024, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const cols = ["#4f7d2e", "#6f9f44", "#86b354", "#3f6a26", "#7aa84a", "#a4c46a"];
    for (let i = 0; i < 60000; i++) { const x = r() * w, y = r() * h, l = 3 + r() * 7, a = -Math.PI / 2 + (r() - 0.5) * 0.9;
      g.strokeStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.55 + r() * 0.45; g.lineWidth = 1 + r() * 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.globalAlpha = 1; for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h; g.fillStyle = "#f6f4ea"; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + Math.cos(k) * 2.2, y + Math.sin(k) * 2.2, 1.4, 0, 7); g.fill(); } g.fillStyle = "#f2c230"; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
  }, (g, w, h, r) => noise(g, w, h, r, 90000, 0.8, 2), 2.2),
  /** close-board fence: vertical feather-edge boards, treated wood */
  fence: (base = "#8a5a36") => tex(`fence|${base}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { const c = new THREE.Color(base).multiplyScalar(0.86 + r() * 0.26); g.fillStyle = `#${c.getHexString()}`; g.fillRect(i * 32 + 1, 0, 30, h);
      for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(50,25,10,${0.08 + r() * 0.12})`; g.lineWidth = 1; g.beginPath(); const x = i * 32 + 3 + r() * 26; g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 4, h); g.stroke(); }
      g.fillStyle = "rgba(30,15,5,0.55)"; g.fillRect(i * 32 + 30, 0, 2, h); }
    noise(g, w, h, r, 8000, 0.06, 2);
  }, (g, w, h) => { g.fillStyle = "#404040"; for (let i = 0; i < 16; i++) g.fillRect(i * 32 + 30, 0, 2, h); for (let i = 0; i < 16; i++) { const gr = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); gr.addColorStop(0, "#9a9a9a"); gr.addColorStop(1, "#707070"); g.fillStyle = gr; g.fillRect(i * 32, 0, 30, h); } }, 2.5),
  /** shiplap cladding: horizontal boards with a shadowed lap */
  shiplap: (base = "#b27a44") => tex(`shiplap|${base}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) { const c = new THREE.Color(base).multiplyScalar(0.9 + r() * 0.2); g.fillStyle = `#${c.getHexString()}`; g.fillRect(0, j * 64, w, 60);
      for (let k = 0; k < 22; k++) { g.strokeStyle = `rgba(70,35,10,${0.06 + r() * 0.12})`; g.lineWidth = 1 + r(); g.beginPath(); const y = j * 64 + 4 + r() * 52; g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.03 + k) * 2); g.stroke(); }
      for (let k = 0; k < 2; k++) { const x = r() * w, y = j * 64 + 18 + r() * 26; g.fillStyle = "rgba(70,35,12,0.35)"; g.beginPath(); g.ellipse(x, y, 7, 4, 0, 0, 7); g.fill(); }
      g.fillStyle = "rgba(25,12,4,0.6)"; g.fillRect(0, j * 64 + 58, w, 6); }
  }, (g, w, h) => { for (let j = 0; j < 8; j++) { const gr = g.createLinearGradient(0, j * 64, 0, j * 64 + 64); gr.addColorStop(0, "#b0b0b0"); gr.addColorStop(0.85, "#808080"); gr.addColorStop(0.9, "#202020"); gr.addColorStop(1, "#303030"); g.fillStyle = gr; g.fillRect(0, j * 64, w, 64); } }, 3),
  /** mineral roof felt (sand-grained, dark grey-green) */
  felt: () => tex("felt", 512, 512, (g, w, h, r) => { g.fillStyle = "#3d4440"; g.fillRect(0, 0, w, h); noise(g, w, h, r, 60000, 0.25, 2); g.fillStyle = "rgba(0,0,0,0.35)"; for (let j = 1; j < 4; j++) g.fillRect(0, j * 128, w, 3); },
    (g, w, h, r) => { noise(g, w, h, r, 60000, 0.9, 2); g.fillStyle = "#202020"; for (let j = 1; j < 4; j++) g.fillRect(0, j * 128, w, 4); }, 2),
  /** Welsh slate roof */
  slate: () => tex("slate", 512, 512, (g, w, h, r) => { g.fillStyle = "#4a4f58"; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const v = 62 + r() * 26; g.fillStyle = `rgb(${v},${v + 4},${v + 12})`; g.fillRect(i * 64 + (j % 2) * 32 + 1, j * 32 + 1, 62, 30); }
    g.fillStyle = "rgba(0,0,0,0.5)"; for (let j = 0; j < 16; j++) g.fillRect(0, j * 32 + 29, w, 3); noise(g, w, h, r, 12000, 0.08, 2); },
    (g, w, h) => { for (let j = 0; j < 16; j++) { const gr = g.createLinearGradient(0, j * 32, 0, j * 32 + 32); gr.addColorStop(0, "#909090"); gr.addColorStop(0.9, "#b0b0b0"); gr.addColorStop(1, "#202020"); g.fillStyle = gr; g.fillRect(0, j * 32, w, 32); } }, 3),
  soil: () => tex("soil", 512, 512, (g, w, h, r) => { g.fillStyle = "#4a3426"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v < 0.5 ? "rgba(30,18,10,0.5)" : "rgba(110,84,60,0.45)"; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); g.fill(); } },
    (g, w, h, r) => { for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "#303030" : "#d0d0d0"; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); g.fill(); } }, 2),
  gravel: () => tex("gravel", 512, 512, (g, w, h, r) => { g.fillStyle = "#a89c8a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 14000; i++) { const v = 130 + r() * 100; g.fillStyle = `rgb(${v},${v - 8},${v - 20})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 3, 1.5 + r() * 2, r() * 3, 0, 7); g.fill(); } },
    (g, w, h, r) => { for (let i = 0; i < 14000; i++) { g.fillStyle = `rgb(${120 + r() * 120},0,0)`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 3, 1.5 + r() * 2, r() * 3, 0, 7); g.fill(); } }, 2.5),
  /** leaf mass for trees and shrubs */
  leaves: (a = "#4f7f2e", b = "#7aa63e") => tex(`leaves|${a}|${b}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = new THREE.Color(a).multiplyScalar(0.55).getStyle(); g.fillRect(0, 0, w, h);
    const ca = new THREE.Color(a), cb = new THREE.Color(b);
    for (let i = 0; i < 5200; i++) { const c = ca.clone().lerp(cb, r()).multiplyScalar(0.7 + r() * 0.5); g.fillStyle = c.getStyle(); g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, 5 + r() * 6, 2.5 + r() * 3, 0, 0, 7); g.fill(); g.restore(); }
  }, (g, w, h, r) => { for (let i = 0; i < 5200; i++) { g.fillStyle = `rgb(${150 + r() * 100},0,0)`; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, 5 + r() * 6, 2.5 + r() * 3, 0, 0, 7); g.fill(); g.restore(); } }, 4),
  bark: () => tex("bark", 256, 512, (g, w, h, r) => { g.fillStyle = "#5a4a3c"; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "30,22,16" : "120,104,88"},0.5)`; g.lineWidth = 1 + r() * 3; g.beginPath(); const x = r() * w; g.moveTo(x, 0); for (let y = 0; y <= h; y += 32) g.lineTo(x + (r() - 0.5) * 8, y); g.stroke(); } },
    (g, w, h, r) => { for (let i = 0; i < 160; i++) { g.strokeStyle = r() < 0.5 ? "#202020" : "#e0e0e0"; g.lineWidth = 1 + r() * 3; g.beginPath(); const x = r() * w; g.moveTo(x, 0); for (let y = 0; y <= h; y += 32) g.lineTo(x + (r() - 0.5) * 8, y); g.stroke(); } }, 3),
  /** bare plywood / OSB board for the shed's inside */
  osb: () => tex("osb", 512, 512, (g, w, h, r) => { g.fillStyle = "#c9a26a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2400; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(150,105,55,${0.3 + r() * 0.4})` : `rgba(225,190,130,${0.3 + r() * 0.4})`; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); g.fillRect(-9, -3, 14 + r() * 14, 5 + r() * 4); g.restore(); } },
    (g, w, h, r) => { for (let i = 0; i < 2400; i++) { g.fillStyle = r() < 0.5 ? "#6a6a6a" : "#a0a0a0"; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); g.fillRect(-9, -3, 14 + r() * 14, 5 + r() * 4); g.restore(); } }, 1.5),
};

// ---------------- props ----------------
/** a lumpy leaf blob: an icosphere with its vertices pushed in and out */
export function blob(r: number, seed: number, m: THREE.Material, squash = 1) {
  const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position as THREE.BufferAttribute, rr = rng(seed);
  const ph = [rr() * 6, rr() * 6, rr() * 6];
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), n = v.clone().normalize();
    const k = 1 + 0.12 * Math.sin(n.x * 5 + ph[0]) * Math.sin(n.y * 4 + ph[1]) + 0.08 * Math.sin(n.z * 7 + ph[2]);
    v.copy(n.multiplyScalar(r * k)); v.y *= squash; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return mesh(g, m);
}
const leafM = (a: string, b: string, s = 2) => pbrTex(TK.leaves(a, b), s, s, { rough: 0.85, nScale: 1.4 });
/** a deciduous tree: bark trunk, a few limbs, a crown of leaf blobs */
export function tree(p: THREE.Object3D, x: number, z: number, h: number, seed: number, cols: [string, string] = ["#4a7a2c", "#86ad46"], fruit?: string) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const r = rng(seed);
  const bark = pbrTex(TK.bark(), 1, Math.max(1, h / 3), { rough: 0.95 });
  const tr = cyl(g, h * 0.035, h * 0.05, h * 0.55, bark, 0, 0, 0, 12); tr.rotation.z = (r() - 0.5) * 0.08;
  const lm = leafM(cols[0], cols[1]);
  const n = 7 + Math.floor(r() * 5), cy = h * 0.66, R = h * 0.3;
  for (let i = 0; i < n; i++) { const a = r() * 6.3, d = r() * R * 0.75, y = cy + (r() - 0.35) * R * 0.9;
    const b = blob(R * (0.45 + r() * 0.3), seed * 31 + i, lm, 0.85); b.position.set(Math.cos(a) * d, y, Math.sin(a) * d); g.add(b);
    if (i < 4) { const l = cyl(g, h * 0.012, h * 0.022, R * 0.9, bark, 0, h * 0.42, 0, 8); l.rotation.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7); } }
  if (fruit) { const fm = pbr(fruit, { rough: 0.4 }); for (let i = 0; i < 26; i++) { const a = r() * 6.3, e = (r() - 0.3) * 1.2, rad = R * 0.95; const s = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), fm); s.position.set(Math.cos(a) * Math.cos(e) * rad, cy + Math.sin(e) * rad * 0.8, Math.sin(a) * Math.cos(e) * rad); s.castShadow = true; g.add(s); } }
  return g;
}
export function shrub(p: THREE.Object3D, x: number, z: number, s: number, seed: number, cols: [string, string] = ["#3f6f2a", "#78a040"], flowers?: string) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const r = rng(seed), lm = leafM(cols[0], cols[1], 1);
  for (let i = 0; i < 3; i++) { const b = blob(s * (0.5 + r() * 0.3), seed * 7 + i, lm, 0.8); b.position.set((r() - 0.5) * s, s * 0.45, (r() - 0.5) * s * 0.6); g.add(b); }
  if (flowers) { const fm = pbr(flowers, { rough: 0.6, emissive: flowers, ei: 0.08 }); for (let i = 0; i < 30; i++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.04 + r() * 0.03, 0), fm); const a = r() * 6.3; f.position.set(Math.cos(a) * s * 0.7, s * (0.4 + r() * 0.6), Math.sin(a) * s * 0.45 + s * 0.15); g.add(f); } }
  return g;
}
/** a run of close-board fence from a to b (posts every 1.8 m, gravel board, capping rail) */
export function fenceRun(p: THREE.Object3D, a: [number, number], b: [number, number], h = 1.8, col = "#8a5a36") {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), g = new THREE.Group(); g.position.set(a[0], 0, a[1]); g.rotation.y = Math.atan2(-dz, dx); p.add(g);
  box(g, L, h, 0.04, pbrTex(TK.fence(col), L / 1.5, h / 1.5, { rough: 0.85 }), L / 2, 0.15, 0, 0);
  box(g, L, 0.15, 0.05, pbr("#6f6a62", { rough: 0.9 }), L / 2, 0, 0, 0);
  const post = pbr(new THREE.Color(col).multiplyScalar(0.75).getStyle(), { rough: 0.85 });
  for (let i = 0; i <= Math.ceil(L / 1.8); i++) box(g, 0.1, h + 0.2, 0.1, post, Math.min(L, i * 1.8), 0, 0.03, 0.01);
  box(g, L, 0.05, 0.1, post, L / 2, h + 0.15, 0, 0.01);
  for (const y of [0.45, h - 0.2]) box(g, L, 0.08, 0.04, post, L / 2, y, -0.04, 0);
  return g;
}
/** fairy lights: catenary strings of small warm bulbs (one InstancedMesh, per-bulb colour = on/off) and a dark wire */
export class Fairy {
  root = new THREE.Group(); bulbs: THREE.InstancedMesh; order: number[] = []; private on = new THREE.Color(); private off = new THREE.Color("#6a6458");
  constructor(p: THREE.Object3D, spans: [THREE.Vector3, THREE.Vector3, number][], per = 0.32) {
    p.add(this.root); const pts: THREE.Vector3[] = [], wire = pbr("#1c1a18", { rough: 0.6 });
    for (const [a, b, sag] of spans) {
      const L = a.distanceTo(b), n = Math.max(2, Math.round(L / per)), curve: THREE.Vector3[] = [];
      for (let i = 0; i <= n; i++) { const u = i / n, v = a.clone().lerp(b, u); v.y -= sag * 4 * u * (1 - u); curve.push(v); if (i > 0 && i < n) pts.push(v.clone().add(new THREE.Vector3(0, -0.035, 0))); }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), n * 2, 0.006, 4), wire); this.root.add(tube);
    }
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, fog: false }), pts.length);
    const m = new THREE.Matrix4(); pts.forEach((v, i) => { m.makeScale(1, 1.35, 1).setPosition(v); this.bulbs.setMatrixAt(i, m); this.bulbs.setColorAt(i, this.off); this.order.push(i); });
    this.bulbs.frustumCulled = false; this.root.add(this.bulbs);
  }
  /** k = share of bulbs lit (in string order), glow = HDR brightness of a lit bulb */
  set(k: number, glow = 5) {
    const n = this.order.length; this.on.setRGB(1.0 * glow, 0.72 * glow, 0.34 * glow);
    for (let i = 0; i < n; i++) this.bulbs.setColorAt(i, i < k * n ? this.on : this.off);
    this.bulbs.instanceColor!.needsUpdate = true;
  }
}
export function wheelieBin(p: THREE.Object3D, x: number, z: number, col: string, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const m = pbr(col, { rough: 0.55 });
  box(g, 0.58, 0.95, 0.72, m, 0, 0.05, 0, 0.04); box(g, 0.62, 0.06, 0.78, m, 0, 1.0, 0.02, 0.02); cyl(g, 0.02, 0.02, 0.5, pbr("#222"), 0, 0.98, -0.4, 6).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const w = cyl(g, 0.1, 0.1, 0.06, pbr("#1a1a1a"), s * 0.25, 0, -0.36, 14); w.rotation.z = Math.PI / 2; w.position.y = 0.1; }
  return g;
}
export function bbq(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const m = pbr("#1c1d20", { rough: 0.35, metal: 0.3 });
  for (let i = 0; i < 3; i++) { const l = cyl(g, 0.015, 0.015, 0.75, pbr("#8a8a8a", { metal: 0.8, rough: 0.3 }), Math.cos(i * 2.1) * 0.18, 0, Math.sin(i * 2.1) * 0.18, 6); l.rotation.set(Math.sin(i * 2.1) * 0.25, 0, -Math.cos(i * 2.1) * 0.25); }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m); bowl.position.y = 0.78; bowl.castShadow = true; g.add(bowl);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), m); lid.position.y = 0.79; lid.castShadow = true; g.add(lid);
  cyl(g, 0.03, 0.03, 0.04, pbr("#c0c0c0", { metal: 1, rough: 0.3 }), 0, 1.09, 0, 8);
  return g;
}
/** an old three-seat sofa (dragged into the garden) facing +z */
/** furniture sized for the cartoon cast (seat 0.32 m, table top 0.56 m): a seated card's soles on the floor, bum on the seat */
export const SEAT = 0.32, TABLE_H = 0.56;
export function sofa(p: THREE.Object3D, x: number, z: number, col = "#7a3a2c", ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const m = pbr(col, { rough: 0.9 }), d = pbr(new THREE.Color(col).multiplyScalar(0.8).getStyle(), { rough: 0.9 });
  box(g, 2.3, 0.16, 0.8, d, 0, 0.06, 0, 0.05); for (let i = 0; i < 3; i++) box(g, 0.68, 0.1, 0.62, m, -0.71 + i * 0.71, 0.22, 0.07, 0.05);
  box(g, 2.3, 0.5, 0.2, d, 0, 0.18, -0.3, 0.07); for (let i = 0; i < 3; i++) box(g, 0.66, 0.36, 0.14, m, -0.71 + i * 0.71, 0.3, -0.17, 0.06);
  for (const s of [-1, 1]) box(g, 0.2, 0.34, 0.8, d, s * 1.15, 0.06, 0, 0.07);
  for (const [sx, sz] of [[-1.05, 0.33], [1.05, 0.33], [-1.05, -0.33], [1.05, -0.33]]) cyl(g, 0.03, 0.025, 0.06, pbr("#2a1a10"), sx, 0, sz, 8);
  return g;
}
/** a small garden table (w x d), top at TABLE_H */
export function bistroSet(p: THREE.Object3D, x: number, z: number, col = "#2a4a3a", w = 1.25, d = 0.62) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const m = pbr(col, { rough: 0.4, metal: 0.6 });
  box(g, w, 0.03, d, m, 0, TABLE_H - 0.03, 0, 0.01);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, 0.03, TABLE_H - 0.03, 0.03, m, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06));
  return g;
}
/** a folding chair facing +z (before ry) */
export function chair(p: THREE.Object3D, x: number, z: number, ry: number, col = "#2a4a3a") {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const m = pbr(col, { rough: 0.4, metal: 0.6 });
  box(g, 0.4, 0.03, 0.36, m, 0, SEAT - 0.03, 0, 0.01); box(g, 0.4, 0.36, 0.03, m, 0, SEAT + 0.02, -0.17, 0.01);
  for (const [sx, sz] of [[-0.18, 0.16], [0.18, 0.16], [-0.18, -0.16], [0.18, -0.16]]) box(g, 0.025, SEAT - 0.03, 0.025, m, sx, 0, sz);
  return g;
}
export function washingLine(p: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, seed: number) {
  const r = rng(seed), g = new THREE.Group(); p.add(g); const pole = pbr("#d0d0d0", { metal: 0.6, rough: 0.3 });
  for (const v of [a, b]) cyl(g, 0.025, 0.025, v.y, pole, v.x, 0, v.z, 8);
  const L = a.distanceTo(b), n = 7, cols = ["#e85d5d", "#f4f2ec", "#4fb3d9", "#ffd23a", "#2fbf8a", "#f4f2ec", "#a45cff"];
  const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const u = i / 8, v = a.clone().lerp(b, u); v.y -= 0.25 * 4 * u * (1 - u); return v; })), 16, 0.005, 4), pbr("#ececec")); g.add(line);
  for (let i = 0; i < n; i++) { const u = (i + 0.7) / (n + 0.4), v = a.clone().lerp(b, u); v.y -= 0.25 * 4 * u * (1 - u);
    const w = 0.35 + r() * 0.3, h = 0.4 + r() * 0.35, c = plane(g, w, h, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.9, side: THREE.DoubleSide }), v.x, v.y - h / 2, v.z, Math.atan2(-(b.z - a.z), b.x - a.x)); c.castShadow = true; }
  void L; return g;
}
export function trampoline(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 40), pbr("#2a6ad0", { rough: 0.5 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.8; ring.castShadow = true; g.add(ring);
  const mat = new THREE.Mesh(new THREE.CircleGeometry(1.45, 40).rotateX(-Math.PI / 2), pbr("#1a1a1e", { rough: 0.8 })); mat.position.y = 0.79; mat.receiveShadow = true; g.add(mat);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; cyl(g, 0.025, 0.025, 2.4, pbr("#b0b4bc", { metal: 0.7, rough: 0.3 }), Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5, 6); }
  const net = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.5, 40, 1, true), new THREE.MeshStandardMaterial({ color: "#20242c", transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); net.position.y = 1.6; g.add(net);
  return g;
}
export { pbr, pbrTex, box, cyl, plane, rng };
