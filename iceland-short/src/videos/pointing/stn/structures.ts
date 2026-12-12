// station part: structures (see stn/common.ts for the shared layout): on each island platform a stairway down to the
// concourse in the floor hole (steps, two-tier stainless handrails, white enclosure walls with glass screens, a taller
// end wall, the yellow edge marking and warning blocks at the mouth, the well fading to dark below the slab), a glass
// waiting room 待合室 (aluminium frame, sliding doors on the long sides, benches, a lit ceiling, an air-con unit on
// the flat roof) and a glass-and-steel lift shaft up to the canopy (P1 and P2).
// Static pieces are merged per material (one mesh each) and the steps are instanced, to keep draw calls low.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "../../whitedeath/ink";
import { STN, PLATS, P1_ZONES, canvasTex, tex, rep, photo, signTex, tactile, JP, NAVY } from "./common";

type V3 = [number, number, number];

// ---------------- a merge batch: pieces collected per material, one mesh per material at the end ----------------
const UP = new THREE.Vector3(0, 1, 0);
class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private tiles = new Map<THREE.Material, number>();
  /** transform applied to every piece added (a local frame for a room or a lift) */
  base = new THREE.Matrix4();
  /** world-mapped UVs (metres / tile) for this material's pieces */
  uv<T extends THREE.Material>(m: T, tile: number) { this.tiles.set(m, tile); return m; }
  addM(m: THREE.Material, g: THREE.BufferGeometry, mat: THREE.Matrix4) {
    const ng = g.index ? g.toNonIndexed() : g.clone();
    ng.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.base, mat));
    for (const k of Object.keys(ng.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") ng.deleteAttribute(k);
    ng.clearGroups();
    let a = this.parts.get(m); if (!a) { a = []; this.parts.set(m, a); } a.push(ng); g.dispose();
  }
  add(m: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, "YXZ"));
    this.addM(m, g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)));
  }
  /** box with its bottom at y; r > 0 rounds the edges */
  box(m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, r = 0, ry = 0) {
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
    this.add(m, g, x, y + h / 2, z, ry);
  }
  /** an axis-aligned box from corner a to corner b */
  span(m: THREE.Material, a: V3, b: V3) {
    this.box(m, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]), (a[0] + b[0]) / 2, Math.min(a[1], b[1]), (a[2] + b[2]) / 2);
  }
  cyl(m: THREE.Material, r: number, h: number, x: number, y: number, z: number, seg = 12) { this.add(m, new THREE.CylinderGeometry(r, r, h, seg), x, y + h / 2, z); }
  rod(m: THREE.Material, a: V3, b: V3, r: number, seg = 10) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
    this.addM(m, new THREE.CylinderGeometry(r, r, L, seg, 1, true), new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), q, new THREE.Vector3(1, 1, 1)));
  }
  /** a polyline of rods with round joints (handrails) */
  rail(m: THREE.Material, pts: V3[], r: number) {
    for (let i = 0; i + 1 < pts.length; i++) this.rod(m, pts[i], pts[i + 1], r);
    for (const p of pts) this.add(m, new THREE.SphereGeometry(r, 10, 6), p[0], p[1], p[2]);
  }
  plane(m: THREE.Material, w: number, h: number, x: number, y: number, z: number, ry = 0, rx = 0) { this.add(m, new THREE.PlaneGeometry(w, h), x, y, z, ry, rx); }
  flush(p: THREE.Object3D) {
    for (const [m, gs] of this.parts) {
      const g = mergeGeometries(gs); if (!g) continue;
      const t = this.tiles.get(m); if (t) worldUV(g, t);
      const o = new THREE.Mesh(g, m), clear = m.transparent;
      o.castShadow = !clear; o.receiveShadow = true;
      if (clear) { o.layers.set(NOINK); o.renderOrder = 3; }
      p.add(o);
    }
    this.parts.clear();
  }
}
/** box-mapped UVs from world position (by the dominant normal axis), metres / tile */
function worldUV(g: THREE.BufferGeometry, tile: number) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay >= ax && ay >= az) uv.setXY(i, x / tile, z / tile); else if (ax >= az) uv.setXY(i, z / tile, y / tile); else uv.setXY(i, x / tile, y / tile);
  }
  uv.needsUpdate = true;
}

// ---------------- materials (real surfaces: brushed stainless, anodised aluminium, glass, painted panels) ----------------
const brushed = () => tex("stn-brushed", 256, 256, (g, w, h, r) => {
  g.fillStyle = "#c9ced3"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const v = 150 + r() * 105; g.fillStyle = `rgba(${v},${v + 3},${v + 6},0.35)`; g.fillRect(0, r() * h, w, 1); }
}, (g, w, h, r) => { for (let i = 0; i < 500; i++) { const v = Math.floor(100 + r() * 60); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, r() * h, w, 1); } }, 0.6);
let MAT: ReturnType<typeof makeMats> | null = null;
function makeMats(B: Batch) {
  const steel = (col: string, rough: number, metal: number, tile = 0.8) => { const t = brushed(); return B.uv(new THREE.MeshStandardMaterial({ color: col, map: t.map, normalMap: t.normal ?? null, normalScale: new THREE.Vector2(0.25, 0.25), roughness: rough, metalness: metal, envMapIntensity: 1.3 }), tile); };
  // white painted steel panels with a joint every 1.2 m
  const pan = tex("stn-panel", 512, 512, (g, w, h, r) => {
    g.fillStyle = "#e7e8e6"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { const v = r() < 0.5 ? 255 : 150; g.fillStyle = `rgba(${v},${v},${v},${0.05 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(80,70,60,0.06)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#a4a8aa"; g.fillRect(0, 0, 3, h);
  }, (g, w, h) => { g.fillStyle = "#303030"; g.fillRect(0, 0, 4, h); }, 3);
  const panel = B.uv(new THREE.MeshStandardMaterial({ map: pan.map, normalMap: pan.normal ?? null, roughness: 0.45, metalness: 0.05, envMapIntensity: 0.8 }), 1.2);
  const glass = new THREE.MeshStandardMaterial({ color: "#cfe3ea", transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.15, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });
  const glassTint = new THREE.MeshStandardMaterial({ color: "#b9d4dc", transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.15, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });
  // the safety band on the glass (frosted dots at eye height)
  const dots = canvasTex(256, 32, (g) => { g.clearRect(0, 0, 256, 32); g.fillStyle = "rgba(255,255,255,0.85)"; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(8 + i * 16, 16, 5, 0, 7); g.fill(); } });
  dots.wrapS = THREE.RepeatWrapping;
  const frost = (len: number) => new THREE.MeshStandardMaterial({ map: rep(dots, len / 0.25, 1), transparent: true, roughness: 0.6, depthWrite: false, side: THREE.DoubleSide });
  // treads: speckled light terrazzo over the concrete's real relief
  const tread = photo({ name: "concrete_floor_01", tile: 2.4, rough: 0.85, nScale: 0.4 }, 1, 1);
  tread.color.setRGB(2.3, 2.34, 2.45);
  return {
    steel: steel("#f2f4f6", 0.3, 0.55), alu: steel("#e2e5e8", 0.38, 0.45), frame: steel("#bcc2c8", 0.45, 0.4, 1.0), panel, glass, glassTint, frost, tread,
    dark: new THREE.MeshBasicMaterial({ color: "#101114" }),
    rubber: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 }),
    roof: B.uv(photo({ name: "concrete_floor_01", tint: "#ffffff", tile: 1.5, rough: 0.7, nScale: 0.3 }, 1, 1), 1.5),
    fascia: new THREE.MeshStandardMaterial({ color: "#eceeee", roughness: 0.4, metalness: 0.2, envMapIntensity: 1.0 }),
    seat: new THREE.MeshStandardMaterial({ color: "#3e5f8a", roughness: 0.55, metalness: 0.0 }),
    acBody: new THREE.MeshStandardMaterial({ color: "#e6e4dc", roughness: 0.5, metalness: 0.1 }),
    acDark: new THREE.MeshStandardMaterial({ color: "#2a2c30", roughness: 0.6, metalness: 0.3 }),
    light: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff6e6", emissiveIntensity: 0.9, roughness: 0.5 }),
  };
}
/** a vertical gradient (top light, bottom near black) for the well's lining; `knee` = where it is half dark (0..1 from top) */
const wellMat = (knee: number) => new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(8, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#d9dad7"); gr.addColorStop(knee * 0.6, "#b7b8b5"); gr.addColorStop(knee, "#55575a"); gr.addColorStop(Math.min(1, knee + 0.3), "#17181b"); gr.addColorStop(1, "#101114");
  g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
}) });

// ---------------- the stairways ----------------
const T = 0.3, RZ = 0.17, DEEP = -1.42, NSTEP = 9, WALL = 0.1;
const STAIRS = [[-18.92, -15.52, 48.5, 55.5], P1_ZONES.stair, [10.96, 14.36, 48.5, 55.5]] as const;
function stairs(R: THREE.Object3D, B: Batch) {
  const M = MAT!;
  const W = STAIRS[0][1] - STAIRS[0][0] - 0.04;
  // the steps (instanced across all three wells): a tread box and a dark anti-slip nosing on each, darker as they go down
  const stepGeo = new THREE.BoxGeometry(W, 2 * RZ, T); worldUV(stepGeo, 1.2);
  const steps = new THREE.InstancedMesh(stepGeo, M.tread, STAIRS.length * NSTEP);
  const nose = new THREE.InstancedMesh(new THREE.BoxGeometry(W - 0.06, 0.03, 0.06), M.rubber, STAIRS.length * NSTEP);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  let k = 0;
  for (const [x0, x1, z0] of STAIRS) {
    const cx = (x0 + x1) / 2;
    for (let i = 0; i < NSTEP; i++, k++) {
      const top = -(i + 1) * RZ, zf = z0 + i * T;
      m4.makeTranslation(cx, top - RZ, zf + T / 2); steps.setMatrixAt(k, m4);
      const f = THREE.MathUtils.clamp(1 - (-top - 0.25) / 1.3, 0.12, 1);
      steps.setColorAt(k, c.setRGB(f, f, f));
      m4.makeTranslation(cx, top - 0.024, zf + 0.027); nose.setMatrixAt(k, m4);
      nose.setColorAt(k, i === 0 ? c.set("#e8b818").multiplyScalar(Math.max(f, 0.6)) : c.set("#3b3d40").multiplyScalar(0.4 + 0.6 * f));
    }
  }
  for (const im of [steps, nose]) { im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; R.add(im); }

  const sideLining = wellMat(0.45), endLining = wellMat(0.3);
  const hazard = canvasTex(512, 16, (g) => { g.fillStyle = "#f0c419"; g.fillRect(0, 0, 512, 16); g.fillStyle = "#151515"; for (let x = -16; x < 512; x += 24) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 12, 16); g.lineTo(x + 24, 0); g.lineTo(x + 12, 0); g.fill(); } });
  const tac = tactile(), tacM = new THREE.MeshStandardMaterial({ map: rep(tac.map, 11, 1), normalMap: tac.normal ? rep(tac.normal, 11, 1) : null, roughness: 0.6 });
  const hazM = new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.6 });
  for (const [x0, x1, z0, z1] of STAIRS) {
    const cx = (x0 + x1) / 2, L = z1 - z0, za = z0 - 0.3;
    // the well: side linings and end face (light at the floor, dark below), a dark floor beyond the last visible step
    for (const [x, ry] of [[x0 + 0.01, Math.PI / 2], [x1 - 0.01, -Math.PI / 2]] as const) B.plane(sideLining, L, -DEEP, x, DEEP / 2, z0 + L / 2, ry);
    B.plane(endLining, x1 - x0, -DEEP, cx, DEEP / 2, z1 - 0.01, Math.PI);
    B.box(M.fascia, x1 - x0 - 0.02, 0.05, 0.08, cx, -0.5, z1 - 0.05);
    const zs = z0 + (NSTEP - 1) * T;
    B.plane(M.dark, x1 - x0, z1 - zs, cx, DEEP, (zs + z1) / 2, 0, -Math.PI / 2);
    // the mouth: yellow/black edge strip and a row of warning blocks
    B.plane(hazM, x1 - x0, 0.1, cx, 0.004, z0 - 0.05, 0, -Math.PI / 2);
    B.plane(tacM, 3.3, 0.3, cx, 0.004, z0 - 0.45, 0, -Math.PI / 2);
    // side walls (white panels, a stainless top rail) with glass screens above, a taller end wall
    for (const s of [-1, 1]) {
      const xw = s < 0 ? x0 - WALL / 2 : x1 + WALL / 2;
      B.span(M.panel, [xw - WALL / 2, 0, za], [xw + WALL / 2, 1.05, z1]);
      B.rod(M.steel, [xw, 1.085, za], [xw, 1.085, z1], 0.035, 14);
      B.box(M.steel, 0.12, 1.12, 0.12, xw, 0, za, 0.04);
      B.plane(M.glass, z1 - za, 0.98, xw, 1.12 + 0.49, (za + z1) / 2, Math.PI / 2);
      B.span(M.steel, [xw - 0.02, 2.1, za], [xw + 0.02, 2.14, z1]);
      const n = Math.round((z1 - za) / 1.25);
      for (let i = 0; i <= n; i++) B.span(M.steel, [xw - 0.025, 1.1, za + (i * (z1 - za)) / n - (i === n ? 0.05 : i === 0 ? -0.05 : 0.025)], [xw + 0.025, 2.14, za + (i * (z1 - za)) / n + (i === n ? 0 : i === 0 ? 0.0 : 0.025)]);
      B.box(M.frame, 0.11, 0.08, z1 - za, xw, 0, (za + z1) / 2); // a dark kick at the floor
      // the wall-side handrails, two tiers, on brackets
      const xr = s < 0 ? x0 + 0.08 : x1 - 0.08;
      for (const h of [0.85, 0.65]) {
        const pts: V3[] = [[xr, h, za + 0.05], [xr, h, z0], [xr, h - 0.567 * 4.6, z0 + 4.6]];
        B.rail(M.steel, pts, 0.02);
        for (const zb of [za + 0.15, z0 + 1.2, z0 + 2.4]) { const yb = zb <= z0 ? h : h - 0.567 * (zb - z0); B.rod(M.steel, [xr, yb, zb], [s < 0 ? x0 : x1, yb, zb], 0.012, 6); }
      }
    }
    B.span(M.panel, [x0 - WALL, 0, z1], [x1 + WALL, 2.4, z1 + 0.12]);
    B.span(M.steel, [x0 - WALL - 0.01, 2.4, z1 - 0.01], [x1 + WALL + 0.01, 2.44, z1 + 0.13]);
    B.box(M.frame, x1 - x0 + 2 * WALL, 0.08, 0.13, cx, 0, z1 + 0.06);
    // the centre handrail (two tiers) on stainless posts
    for (const h of [0.85, 0.65]) B.rail(M.steel, [[cx, h, za + 0.05], [cx, h, z0], [cx, h - 0.567 * 4.6, z0 + 4.6]], 0.022);
    B.cyl(M.steel, 0.03, 0.88, cx, 0, za + 0.05, 12);
    for (const i of [1, 5]) { const zp = z0 + i * T + T / 2, yp = -(i + 1) * RZ; B.cyl(M.steel, 0.025, 0.85 - 0.567 * (zp - z0) - yp + 0.02, cx, yp, zp, 10); }
  }
}

// ---------------- the waiting rooms ----------------
const WR = { w: 3.0, z0: P1_ZONES.waiting[2], z1: P1_ZONES.waiting[3], H: 2.6, door: 1.5 };
function waitingTex() {
  return canvasTex(512, 96, (g) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, 512, 96);
    // pictogram: a seated figure on a bench
    g.fillStyle = "#ffffff"; g.fillRect(10, 10, 76, 76); g.fillStyle = NAVY;
    g.beginPath(); g.arc(44, 24, 7, 0, 7); g.fill(); g.fillRect(36, 33, 14, 24); g.fillRect(36, 50, 28, 9); g.fillRect(56, 50, 9, 26); g.fillRect(22, 60, 52, 5); g.fillRect(24, 40, 5, 22);
    g.fillStyle = "#ffffff"; g.textBaseline = "middle"; g.textAlign = "left";
    g.font = `bold 50px ${JP}`; g.fillText("待合室", 104, 38);
    g.font = `bold 22px "Helvetica Neue", Arial, sans-serif`; g.fillText("Waiting Room", 106, 76);
  });
}
function waitingRoom(B: Batch, cx: number, signM: THREE.Material) {
  const M = MAT!, { w, z0, z1, H } = WR, x0 = cx - w / 2, x1 = cx + w / 2, zc = (z0 + z1) / 2, L = z1 - z0, dh = WR.door / 2;
  const P = 0.08;
  // kick plate, corner posts, sill and transom
  for (const x of [x0, x1]) { B.span(M.steel, [x - 0.04, 0, z0], [x + 0.04, 0.14, z1]); B.span(M.alu, [x - 0.04, 2.2, z0], [x + 0.04, 2.28, z1]); }
  for (const z of [z0, z1]) { B.span(M.steel, [x0, 0, z - 0.04], [x1, 0.14, z + 0.04]); B.span(M.alu, [x0, 2.2, z - 0.04], [x1, 2.28, z + 0.04]); }
  for (const x of [x0, x1]) for (const z of [z0, z1]) B.box(M.alu, P, H, P, x, 0, z, 0.015);
  // long sides: mullions, glass, the sliding doors in the middle
  for (const x of [x0, x1]) {
    const s = x === x0 ? -1 : 1;
    for (const z of [z0 + (L / 2 - dh) / 2, zc - dh, zc + dh, z1 - (L / 2 - dh) / 2]) B.box(M.alu, 0.06, H, 0.07, x, 0, z);
    for (const [za, zb] of [[z0, zc - dh], [zc + dh, z1]]) {
      B.plane(M.glass, zb - za, H - 0.14, x, 0.14 + (H - 0.14) / 2, (za + zb) / 2, Math.PI / 2);
      B.plane(M.frost(zb - za), zb - za, 0.07, x + s * 0.004, 1.2, (za + zb) / 2, Math.PI / 2);
    }
    B.plane(M.glass, WR.door, H - 2.28, x, 2.28 + (H - 2.28) / 2, zc, Math.PI / 2);
    // the door leaves (closed), a hair proud of the wall, and the operator box above
    for (const d of [-1, 1]) {
      const zl = zc + d * dh / 2, xl = x + s * 0.05;
      B.plane(M.glass, dh - 0.08, 2.0, xl, 0.12 + 1.0, zl, Math.PI / 2);
      B.plane(M.frost(dh), dh - 0.08, 0.07, xl + s * 0.004, 1.2, zl, Math.PI / 2);
      for (const e of [-1, 1]) B.box(M.alu, 0.04, 2.12, 0.045, xl, 0.04, zl + e * (dh / 2 - 0.022));
      B.box(M.alu, 0.04, 0.1, dh, xl, 0.04, zl); B.box(M.alu, 0.04, 0.06, dh, xl, 2.1, zl);
    }
    B.box(M.alu, 0.14, 0.24, WR.door + 0.16, x + s * 0.06, 2.2, zc, 0.01);
    B.box(M.acDark, 0.02, 0.04, 0.14, x + s * 0.135, 2.24, zc);
  }
  // short ends: a mullion in the middle, glass
  for (const z of [z0, z1]) {
    B.box(M.alu, 0.07, H, 0.06, cx, 0, z);
    B.plane(M.glass, w, H - 0.14, cx, 0.14 + (H - 0.14) / 2, z, 0);
    B.plane(M.frost(w), w, 0.07, cx, 1.2, z + (z === z0 ? -0.004 : 0.004), 0);
  }
  // the flat roof with a fascia, the lit ceiling, the signs on the fascia
  B.span(M.fascia, [x0 - 0.06, H, z0 - 0.06], [x1 + 0.06, H + 0.26, z1 + 0.06]);
  B.span(M.roof, [x0 - 0.02, H + 0.26, z0 - 0.02], [x1 + 0.02, H + 0.3, z1 + 0.02]);
  B.plane(M.light, w - 0.5, L - 0.8, cx, H - 0.006, zc, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    B.plane(signM, 1.25, 0.23, cx + s * (w / 2 + 0.065), H + 0.13, zc, s * Math.PI / 2);
    B.plane(signM, 1.25, 0.23, cx, H + 0.13, s < 0 ? z0 - 0.065 : z1 + 0.065, s < 0 ? Math.PI : 0);
  }
  // benches inside: two rows back to back, seats facing the long glass walls
  for (const zb of [z0 + 1.45, z1 - 1.45]) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const z = zb - 0.75 + i * 0.5;
        B.box(M.seat, 0.44, 0.06, 0.46, cx + s * 0.27, 0.42, z, 0.025);
        B.box(M.seat, 0.05, 0.42, 0.46, cx + s * 0.07, 0.5, z, 0.02);
      }
      B.span(M.steel, [cx + s * 0.08, 0.36, zb - 1.0], [cx + s * 0.42, 0.42, zb + 1.0]);
    }
    for (const e of [-1, 1]) B.span(M.steel, [cx - 0.35, 0, zb + e * 0.9 - 0.03], [cx + 0.35, 0.42, zb + e * 0.9 + 0.03]);
  }
  // the air-con outdoor unit on the roof (on two rails), with its fan grille
  const ya = H + 0.3, za = z1 - 1.4;
  for (const e of [-1, 1]) B.span(M.frame, [cx - 0.5, ya, za + e * 0.12 - 0.03], [cx + 0.5, ya + 0.08, za + e * 0.12 + 0.03]);
  B.box(M.acBody, 0.85, 0.62, 0.3, cx, ya + 0.08, za, 0.02);
  B.add(M.acDark, new THREE.CircleGeometry(0.21, 28), cx - 0.12, ya + 0.39, za - 0.152, Math.PI);
  for (let i = -2; i <= 2; i++) B.span(M.alu, [cx - 0.12 - 0.21, ya + 0.39 + i * 0.07 - 0.006, za - 0.162], [cx - 0.12 + 0.21, ya + 0.39 + i * 0.07 + 0.006, za - 0.155]);
  B.span(M.acDark, [cx + 0.24, ya + 0.2, za - 0.16], [cx + 0.38, ya + 0.6, za - 0.15]);
}

// ---------------- the lifts ----------------
const LF = { x0: P1_ZONES.lift[0], x1: P1_ZONES.lift[1], z0: P1_ZONES.lift[2], z1: P1_ZONES.lift[3] };
function liftSignTex() {
  return canvasTex(512, 112, (g) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, 512, 112);
    g.fillStyle = "#ffffff"; g.fillRect(10, 10, 92, 92); g.fillStyle = NAVY; g.fillRect(22, 22, 68, 70); g.fillStyle = "#ffffff";
    g.beginPath(); g.moveTo(56, 28); g.lineTo(68, 44); g.lineTo(44, 44); g.fill(); g.beginPath(); g.moveTo(56, 86); g.lineTo(68, 70); g.lineTo(44, 70); g.fill();
    g.beginPath(); g.arc(56, 53, 4, 0, 7); g.fill(); g.fillRect(52, 58, 8, 8);
    g.textBaseline = "middle"; g.textAlign = "left";
    g.font = `bold 50px ${JP}`; g.fillText("エレベーター", 118, 42);
    g.font = `bold 24px "Helvetica Neue", Arial, sans-serif`; g.fillText("Elevator", 120, 86);
  });
}
function callPanelTex() {
  return canvasTex(64, 160, (g) => {
    g.fillStyle = "#b9bec3"; g.fillRect(0, 0, 64, 160);
    g.fillStyle = "#1e2024"; g.fillRect(12, 14, 40, 26); g.fillStyle = "#ff9a2a"; g.font = "bold 20px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("▼", 32, 28);
    g.fillStyle = "#6f757b"; g.beginPath(); g.arc(32, 82, 17, 0, 7); g.fill(); g.fillStyle = "#e9ecef"; g.beginPath(); g.arc(32, 82, 13, 0, 7); g.fill();
    g.fillStyle = "#1e2024"; g.beginPath(); g.moveTo(32, 90); g.lineTo(39, 78); g.lineTo(25, 78); g.fill();
    g.fillStyle = "#1f5fd0"; g.fillRect(18, 116, 28, 28); g.fillStyle = "#fff"; g.font = "bold 22px Arial"; g.fillText("♿", 32, 131);
  });
}
/** a lift shaft in a local frame where its doors face +x; the batch's base matrix places it */
function liftShaft(B: Batch, signM: THREE.Material, panelM: THREE.Material) {
  const M = MAT!, W = LF.x1 - LF.x0, D = LF.z1 - LF.z0, hx = W / 2, hz = D / 2, TOP = STN.roof, P = 0.14, TR = 2.55;
  // steel frame: corner columns, mid mullions, base, transom and the solid head band under the canopy
  for (const x of [-hx, hx]) for (const z of [-hz, hz]) B.box(M.frame, P, TOP, P, x, 0, z, 0.02);
  for (const z of [-hz / 2, hz / 2]) B.box(M.frame, 0.08, TOP, 0.1, -hx, 0, z);
  for (const x of [-hx, hx]) { B.span(M.frame, [x - 0.06, 0, -hz], [x + 0.06, 0.2, hz]); B.span(M.frame, [x - 0.06, TR, -hz], [x + 0.06, TR + 0.1, hz]); B.span(M.frame, [x - 0.07, TOP - 0.4, -hz], [x + 0.07, TOP, hz]); }
  for (const z of [-hz, hz]) { B.span(M.frame, [-hx, 0, z - 0.06], [hx, 0.2, z + 0.06]); B.span(M.frame, [-hx, TR, z - 0.06], [hx, TR + 0.1, z + 0.06]); B.span(M.frame, [-hx, TOP - 0.4, z - 0.07], [hx, TOP, z + 0.07]); }
  // glass on every face (the door face keeps its stainless surround)
  for (const [y0, y1] of [[0.2, TR], [TR + 0.1, TOP - 0.4]]) {
    const yc = (y0 + y1) / 2, h = y1 - y0;
    B.plane(M.glassTint, D, h, -hx, yc, 0, Math.PI / 2);
    for (const z of [-hz, hz]) B.plane(M.glassTint, W, h, 0, yc, z, 0);
    if (y0 > 1) B.plane(M.glassTint, D, h, hx, yc, 0, Math.PI / 2);
  }
  const ds = 0.85;
  for (const [za, zb] of [[-hz, -ds], [ds, hz]]) B.plane(M.glassTint, zb - za, TR - 0.2, hx, 0.2 + (TR - 0.2) / 2, (za + zb) / 2, Math.PI / 2);
  // the entrance: stainless surround, two centre-opening doors with slim windows, the sign and the call panel
  B.span(M.steel, [hx - 0.05, 0, -ds], [hx + 0.05, TR, -0.55]);
  B.span(M.steel, [hx - 0.05, 0, 0.55], [hx + 0.05, TR, ds]);
  B.span(M.steel, [hx - 0.05, 2.15, -0.55], [hx + 0.05, TR, 0.55]);
  for (const d of [-1, 1]) {
    const zc = d * 0.275;
    B.span(M.steel, [hx - 0.02, 0, zc - 0.272], [hx + 0.02, 2.15, zc + 0.272]);
    B.plane(M.dark, 0.08, 1.2, hx + 0.021, 1.15, zc + d * 0.12, Math.PI / 2);
  }
  B.span(M.acDark, [hx + 0.02, 0, -0.004], [hx + 0.024, 2.15, 0.004]);
  B.span(M.frame, [hx - 0.02, 0, -0.62], [hx + 0.12, 0.012, 0.62]); // the sill
  B.plane(signM, 1.5, 0.33, hx + 0.072, TR + 0.32, 0, Math.PI / 2);
  B.span(M.frame, [hx, TR + 0.12, -0.8], [hx + 0.07, TR + 0.52, 0.8]);
  B.plane(panelM, 0.12, 0.3, hx + 0.052, 1.15, 0.72, Math.PI / 2);
  // a projecting blade sign at the near end (reads from down the platform)
  B.span(M.frame, [-0.03, TR + 0.3, -hz - 0.6], [0.03, TR + 0.36, -hz]);
  for (const s of [-1, 1]) B.plane(signM, 1.3, 0.29, s * 0.032, TR + 0.12, -hz - 0.72, s * Math.PI / 2);
  B.span(M.frame, [-0.03, TR - 0.03, -hz - 1.38], [0.03, TR + 0.3, -hz - 0.06]);
  // inside: the car at platform level (stainless lower walls, glass above, a lit ceiling), guide rails, ropes, machine
  const cw = 0.8, cd = 0.68;
  for (const z of [-cw, cw]) { B.span(M.steel, [-cd, 0, z - 0.02], [cd, 1.0, z + 0.02]); B.plane(M.glass, 2 * cd, 1.2, 0, 1.6, z, 0); B.span(M.steel, [-cd, 1.0, z - 0.025], [cd, 1.04, z + 0.025]); }
  B.span(M.steel, [-cd - 0.02, 0, -cw], [-cd + 0.02, 2.25, cw]);
  B.span(M.alu, [-cd, 2.2, -cw], [cd, 2.32, cw]);
  B.plane(M.light, 1.1, 1.3, 0, 2.195, 0, 0, Math.PI / 2);
  for (const z of [-cw, cw]) for (const x of [-cd, cd]) B.box(M.alu, 0.05, 2.2, 0.05, x, 0, z);
  B.span(M.frame, [-cd - 0.05, 2.32, -0.08], [cd + 0.05, 2.44, 0.08]);
  for (const z of [-cw - 0.12, cw + 0.12]) B.span(M.frame, [-0.04, 0, z - 0.05], [0.04, TOP - 0.4, z + 0.05]);
  for (const z of [-0.05, 0.0, 0.05]) B.rod(M.acDark, [0, 2.44, z], [0, TOP - 0.75, z], 0.008, 5);
  B.span(M.acDark, [-0.35, TOP - 0.75, -0.3], [0.35, TOP - 0.42, 0.3]);
}

// ---------------- build ----------------
export function build(R: THREE.Object3D) {
  const B = new Batch(); MAT = makeMats(B);
  stairs(R, B);
  const wsign = new THREE.MeshStandardMaterial({ map: waitingTex(), emissive: "#ffffff", emissiveMap: waitingTex(), emissiveIntensity: 0.25, roughness: 0.4 });
  for (const p of PLATS) waitingRoom(B, (p.x0 + p.x1) / 2, wsign);
  const lsT = liftSignTex(), lsign = new THREE.MeshStandardMaterial({ map: lsT, emissive: "#ffffff", emissiveMap: lsT, emissiveIntensity: 0.25, roughness: 0.4 });
  const cpT = callPanelTex(), cpanel = new THREE.MeshStandardMaterial({ map: cpT, roughness: 0.3, metalness: 0.5 });
  const lc = (LF.z0 + LF.z1) / 2;
  // P1's lift (doors toward track A, +x) and P2's (doors toward us, -x)
  for (const [x, ry] of [[(LF.x0 + LF.x1) / 2, 0], [(PLATS[2].x0 + PLATS[2].x1) / 2, Math.PI]] as const) {
    B.base.compose(new THREE.Vector3(x, 0, lc), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(1, 1, 1));
    liftShaft(B, lsign, cpanel);
  }
  B.base.identity();
  B.flush(R);
  MAT = null;
}
