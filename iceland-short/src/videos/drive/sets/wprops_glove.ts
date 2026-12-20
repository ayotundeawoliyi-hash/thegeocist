// The inflated rubber glove (shot 24): a household latex glove blown up and knotted at the cuff, lying on its little-
// finger side with the thumb up (a thumbs-up). It is an implicit surface (smooth union of a palm, two-segment fingers,
// a thumb, the cuff, its rolled bead and the knot) meshed by marching cubes, so it stays one smooth skin in any pose.
//
//   const gl = inflatedGlove()     // THREE.Group; glove-local: lies on the ground plane y = 0, fingers toward +x, thumb +y
//   gl.shrink(k)                   // k 0..1: volume shrinks by 14 % * k (calibrated numerically on the mesh, see props.md);
//                                  //   as the rubber loses stretch the fingers droop, the thumb wilts from upright to a
//                                  //   ~40 deg "so-so" tilt and creases appear at the finger roots. It never collapses.
//   gl.volumeRatio(k)              // measured volume(k) / volume(0) of the rendered mesh
//   gl.outline                     // chalk outline decal of the glove's ORIGINAL footprint (on the ground, 1.5 cm clear)
//   gl.outlineSide                 // the original side silhouette as a chalk line on a vertical plane (z = -0.07), hidden by default
// Real physics: 68 F -> -4 F is 293 K -> 253 K, V2/V1 = 253/293 = 0.863, so 13.7 % less volume.
import * as THREE from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { cnv, ctx2, canTex, rnd, clamp01 } from "./wprops_util";

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** round cone (capsule with radius ra at a, rb at b) */
function rcone(p: V, a: V, b: V, ra: number, rb: number) {
  const ba = sub(b, a), pa = sub(p, a), L2 = dot(ba, ba), h = Math.min(1, Math.max(0, dot(pa, ba) / L2));
  const q: V = [pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h];
  return Math.hypot(q[0], q[1], q[2]) - (ra + (rb - ra) * h);
}
function ellip(p: V, c: V, r: V) { const q: V = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]]; const k0 = Math.hypot(q[0], q[1], q[2]); const k1 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]); return k1 > 0 ? (k0 * (k0 - 1)) / k1 : -Math.min(r[0], r[1], r[2]); }
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function torusX(p: V, c: V, R: number, r: number) { const q = sub(p, c); const d = Math.hypot(q[1], q[2]) - R; return Math.hypot(d, q[0]) - r; }

type Seg = { a: V; b: V; ra: number; rb: number };
/** the glove's primitives for a shrink k (s = radius scale from the volume calibration) */
function prims(k: number, s: number) {
  const segs: Seg[] = [];
  const droop = k, deg = Math.PI / 180;
  // fingers leave the palm's front edge, stacked from index (top) to little finger (bottom); slight natural curl
  const F = [{ y: 0.122, L1: 0.052, L2: 0.046, r: 0.0172, c: -4, z: 0.006 }, { y: 0.087, L1: 0.056, L2: 0.05, r: 0.0178, c: 4, z: 0.003 }, { y: 0.052, L1: 0.053, L2: 0.047, r: 0.017, c: 10, z: 0.0 }, { y: 0.0175, L1: 0.044, L2: 0.038, r: 0.0155, c: 3, z: -0.004 }];
  F.forEach((f) => {
    // fingers fan out (index slightly up, little finger down) and curl a little; they droop as the rubber relaxes
    const a1 = -(f.c + 8 * droop) * deg, a2 = a1 - (8 + 12 * droop) * deg, base: V = [0.044, f.y, f.z];
    const j: V = [base[0] + Math.cos(a1) * f.L1, base[1] + Math.sin(a1) * f.L1, base[2]];
    let tip: V = [j[0] + Math.cos(a2) * f.L2, j[1] + Math.sin(a2) * f.L2, j[2]];
    if (tip[1] < f.r * s * 0.95) tip = [tip[0], f.r * s * 0.95, tip[2]];   // rests on the ground, never through it
    segs.push({ a: base, b: j, ra: f.r * 1.05, rb: f.r }, { a: j, b: tip, ra: f.r, rb: f.r * 0.92 });
  });
  // thumb: up from the top of the palm; wilts backward and sideways as it loses stretch
  const tb: V = [-0.006, 0.13, 0.014], tilt = (6 + 36 * k) * deg, side = 10 * k * deg, bend = (4 + 18 * k) * deg;
  const d1: V = [-Math.sin(tilt), Math.cos(tilt) * Math.cos(side), Math.cos(tilt) * Math.sin(side)];
  const tj: V = [tb[0] + d1[0] * 0.05, tb[1] + d1[1] * 0.05, tb[2] + d1[2] * 0.05];
  const t2 = tilt + bend, d2: V = [-Math.sin(t2), Math.cos(t2) * Math.cos(side), Math.cos(t2) * Math.sin(side)];
  const tt: V = [tj[0] + d2[0] * 0.042, tj[1] + d2[1] * 0.042, tj[2] + d2[2] * 0.042];
  segs.push({ a: tb, b: tj, ra: 0.021, rb: 0.0195 }, { a: tj, b: tt, ra: 0.0195, rb: 0.0175 });
  // cuff: tapers back to the knot, resting on the ground
  segs.push({ a: [-0.045, 0.06, 0], b: [-0.118, 0.03, 0], ra: 0.046, rb: 0.024 }, { a: [-0.118, 0.03, 0], b: [-0.142, 0.02, 0], ra: 0.024, rb: 0.013 });
  return { segs, palmR: [0.06, 0.07 * (1 - 0.03 * k), 0.043 * (1 - 0.1 * k)] as V, palmC: [0.0, 0.073, 0] as V };
}
function sdf(p: V, P: ReturnType<typeof prims>, k: number, s: number) {
  // palm, thumb and cuff blend smoothly; each finger blends into the palm but meets its neighbours with a crease
  let d = ellip(p, P.palmC, [P.palmR[0] * s, P.palmR[1] * s, P.palmR[2] * s]);
  for (let i = 8; i < P.segs.length; i++) { const g = P.segs[i]; d = smin(d, rcone(p, g.a, g.b, g.ra * s, g.rb * s), 0.016); }
  let fingers = 1e9;
  for (let i = 0; i < 8; i += 2) { const A = P.segs[i], B = P.segs[i + 1]; const f = smin(rcone(p, A.a, A.b, A.ra * s, A.rb * s), rcone(p, B.a, B.b, B.ra * s, B.rb * s), 0.008); fingers = smin(fingers, f, 0.0025); }
  d = smin(d, fingers, 0.012);
  // knot + rolled bead at the cuff mouth (fixed size: not inflated)
  d = smin(d, ellip(p, [-0.152, 0.02, 0], [0.013, 0.012, 0.014]), 0.008);
  d = Math.min(d, torusX(p, [-0.141, 0.02, 0], 0.0115, 0.0032));
  d = Math.min(d, ellip(p, [-0.166, 0.009, 0.006], [0.009, 0.005, 0.011]));
  // creases where the fingers meet the palm, growing as tension drops
  if (k > 0) { const cr = 0.0011 * k * Math.sin((p[1] - 0.015) * 180) * Math.exp(-(((p[0] - 0.056) / 0.012) ** 2)); d += cr; }
  return d;
}
const C: V = [-0.005, 0.08, 0], HS = 0.18;   // marching-cubes box: centre + half size (m)
function fill(mc: MarchingCubes, k: number, s: number) {
  const N = mc.resolution, P = prims(k, s), f = mc.field; mc.reset(); mc.isolation = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p: V = [C[0] + ((x - N / 2) / (N / 2)) * HS, C[1] + ((y - N / 2) / (N / 2)) * HS, C[2] + ((z - N / 2) / (N / 2)) * HS];
    // quick reject far from the glove
    if (p[1] < -0.02 || p[1] > 0.28 || Math.abs(p[2]) > 0.08 || p[0] > 0.2 || p[0] < -0.19) { f[x + y * N + z * N * N] = -0.05; continue; }
    f[x + y * N + z * N * N] = -sdf(p, P, k, s);
  }
  mc.update();
}
function meshVolume(mc: MarchingCubes) {
  const a = mc.positionArray, n = mc.count; let v = 0;
  for (let i = 0; i < n; i += 3) { const o = i * 3; const ax = a[o], ay = a[o + 1], az = a[o + 2], bx = a[o + 3], by = a[o + 4], bz = a[o + 5], cx = a[o + 6], cy = a[o + 7], cz = a[o + 8];
    v += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6; }
  return Math.abs(v) * HS * HS * HS;
}
/** chalk line along the edge of a 2D mask canvas (white = inside), offset outward by `off` px */
function chalkOutline(mask: HTMLCanvasElement, off: number) {
  const W = mask.width, H = mask.height, a = cnv(W, H), g = ctx2(a);
  g.filter = `blur(${off}px)`; g.drawImage(mask, 0, 0); g.filter = "none";
  const d = g.getImageData(0, 0, W, H), r = rnd(9), out = g.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { const v = d.data[i * 4] / 255, band = Math.exp(-(((v - 0.12) / 0.045) ** 2)); const grain = r() < 0.82 ? 1 : 0.25;
    out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = 248; out.data[i * 4 + 3] = Math.min(255, band * grain * 300); }
  g.putImageData(out, 0, 0); return a;
}
export function inflatedGlove(o: { res?: number; chalk?: THREE.ColorRepresentation } = {}) {
  const G = new THREE.Group(); G.name = "inflatedGlove";
  const res = o.res ?? 88;
  const mat = new THREE.MeshPhysicalMaterial({ color: "#f3c51c", roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.4, sheenColor: new THREE.Color("#fff2b0"), sheenRoughness: 0.5,
    transparent: true, opacity: 0.93, emissive: new THREE.Color("#5a3a00"), emissiveIntensity: 0.18, envMapIntensity: 0.9 });
  mat.userData.noInk = true;
  const mc = new MarchingCubes(res, mat, false, false, 160000); mc.position.set(C[0], C[1], C[2]); mc.scale.setScalar(HS); mc.castShadow = true; mc.receiveShadow = true; mc.frustumCulled = false; mc.userData.noInk = true;
  G.add(mc);
  // radius scale per k so the mesh volume follows 1 - 0.14 k. Measured with calibrate() (bisection on the marching-cubes
  // mesh's signed volume) and stored, so a render does not pay for it; call gl.calibrate() to re-measure after edits.
  let SC = [1, 0.9881, 0.9752, 0.9625, 0.949];   // re-measure if prims() changes
  const cal = new MarchingCubes(56, mat, false, false, 60000); let V0 = 0;
  const calibrate = () => { fill(cal, 0, 1); V0 = meshVolume(cal); const out = [1]; for (const k of [0.25, 0.5, 0.75, 1]) { let lo = 0.8, hi = 1.02; for (let it = 0; it < 10; it++) { const m = (lo + hi) / 2; fill(cal, k, m); (meshVolume(cal) / V0 > 1 - 0.14 * k) ? (hi = m) : (lo = m); } out.push((lo + hi) / 2); } SC = out; return out; };
  const scaleAt = (k: number) => { const x = clamp01(k) * 4, i = Math.min(3, Math.floor(x)), f = x - i; return SC[i] + (SC[i + 1] - SC[i]) * f; };
  let lastK = -1;
  const shrink = (k: number) => { k = clamp01(k); if (Math.abs(k - lastK) < 1e-4) return; lastK = k; fill(mc, k, scaleAt(k)); };
  const volumeRatio = (k: number) => { if (!V0) { fill(cal, 0, 1); V0 = meshVolume(cal); } fill(cal, k, scaleAt(k)); return meshVolume(cal) / V0; };
  shrink(0);
  // chalk outline of the original footprint (top view) and of the original side silhouette
  const OW = 512, ext = 0.24, top = cnv(OW, OW), tg = ctx2(top), side = cnv(OW, OW), sg = ctx2(side); tg.fillStyle = sg.fillStyle = "#000"; tg.fillRect(0, 0, OW, OW); sg.fillRect(0, 0, OW, OW);
  { const P = prims(0, 1), ti = tg.createImageData(OW, OW), si = sg.createImageData(OW, OW);
    for (let j = 0; j < OW; j++) for (let i = 0; i < OW; i++) {
      const x = -ext + (i / OW) * 2 * ext, zz = -ext + (j / OW) * 2 * ext; let inT = false, inS = false;
      for (let y = 0; y < 0.25 && !inT; y += 0.006) if (sdf([x, y, zz], P, 0, 1) < 0) inT = true;
      const yy = ext - (j / OW) * 2 * ext + 0.1; for (let z = -0.06; z < 0.06 && !inS; z += 0.006) if (sdf([x, yy, z], P, 0, 1) < 0) inS = true;
      const o2 = (j * OW + i) * 4; ti.data[o2] = ti.data[o2 + 1] = ti.data[o2 + 2] = inT ? 255 : 0; ti.data[o2 + 3] = 255; si.data[o2] = si.data[o2 + 1] = si.data[o2 + 2] = inS ? 255 : 0; si.data[o2 + 3] = 255; }
    tg.putImageData(ti, 0, 0); sg.putImageData(si, 0, 0); }
  const chalkMat = (c: HTMLCanvasElement) => { const m = new THREE.MeshStandardMaterial({ color: o.chalk ?? "#ffffff", map: canTex(chalkOutline(c, 7)), transparent: true, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); m.userData.noInk = true; return m; };
  const outline = new THREE.Mesh(new THREE.PlaneGeometry(2 * ext, 2 * ext), chalkMat(top)); outline.rotation.x = -Math.PI / 2; outline.position.y = 0.0015; outline.receiveShadow = true; outline.userData.noInk = true; G.add(outline);
  const outlineSide = new THREE.Mesh(new THREE.PlaneGeometry(2 * ext, 2 * ext), chalkMat(side)); outlineSide.position.set(0, 0.1, -0.07); outlineSide.visible = false; outlineSide.userData.noInk = true; G.add(outlineSide);
  // the tied knot's loose tail of rubber is part of the surface; a contact patch keeps it grounded in soft light
  const cs = (() => { const c = cnv(128, 64), g = ctx2(c), gr = g.createRadialGradient(64, 32, 2, 64, 32, 60); gr.addColorStop(0, "rgba(0,0,0,0.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); return canTex(c); })();
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshBasicMaterial({ map: cs, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); contact.rotation.x = -Math.PI / 2; contact.position.set(-0.02, 0.001, 0); contact.userData.noInk = true; G.add(contact);
  G.userData.shrink = shrink;
  return Object.assign(G, { shrink, volumeRatio, calibrate, outline, outlineSide, mesh: mc, get scaleTable() { return SC; } });
}
