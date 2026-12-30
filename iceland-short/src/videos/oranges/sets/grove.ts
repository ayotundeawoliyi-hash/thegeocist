// The orchard set for "To Save His Oranges, He Covered Them in Ice": the ground (sandy soil under the rows, mowed
// grass middles with a frost crust, the rutted dirt lane, driveways), the farmer's grove (x < 0) and the neighbour's
// (x > 0) of real-looking citrus trees with oranges, the ice system (glaze, ice shells on the fruit, icicles), the
// frost damage on the neighbour's side, the post-and-rail fence on x = 0, two farmhouses across the lane, a barn,
// a water tower, poles, windbreaks, far fields and hills. Layout numbers come from ../common (GROVE).
//
// Cost model (SwiftShader): every row of 8 trees is ONE merged canopy mesh and ONE merged wood mesh (unique,
// rng-seeded trees, frustum-culled per row); oranges, calyxes, ice shells and icicles are InstancedMeshes per row.
// setIce / setFrost / crack only change shader uniforms, material scalars and ~10 hero transforms (O(1) per frame).
// Trypophobia rules: no pores, dots, holes, gravel or bubble textures; canopies are solid lumpy hulls with a painted
// overlapping-leaf texture (no alpha cut-outs); fruit is smooth; icicles are cones.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GROVE, rng, photo, canvasTex, pbr } from "../common";

export type Grove = {
  root: THREE.Group;
  /** farmer's grove ice 0..1 (glaze on canopies and leaves, clear shells on every orange, icicles grow) */
  setIce(u: number): void;
  /** neighbour's grove frost damage 0..1 (dull pale frosted shrivelled oranges, dark dull frosted leaves) */
  setFrost(u: number): void;
  /** the hero orange's ice shell: 0 whole, 0..0.15 cracks open, then 5 shards split and fall, 1 gone */
  crack(u: number): void;
  hero: { orange: THREE.Object3D; pos: THREE.Vector3 };
  trees: { p: THREE.Vector3; farmer: boolean }[];
};

const V = THREE.Vector3;
type V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------- noise ----------------
const fract = (x: number) => x - Math.floor(x);
const hash3 = (x: number, y: number, z: number) => fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const h = (i: number, j: number, k: number) => hash3(xi + i, yi + j, zi + k), L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (x: number, y: number, z: number, o = 3) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };
const smax = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

// ---------------- shared uniforms (the setters only touch these) ----------------
const U = { ice: { value: 0 }, frost: { value: 0 }, gfrost: { value: 0.35 }, glow: { value: 1 } };
type Sh = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };
/** add a world-space normal varying vWN (instancing aware) */
function withWN(sh: Sh) {
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWN;").replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
  #ifdef USE_INSTANCING
    vWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
  #else
    vWN = normalize(mat3(modelMatrix) * objectNormal);
  #endif`);
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWN;");
}

// ---------------- canopy shape: a union of lumpy leaf clumps around a core, with a skirt and a hollow underside ----------------
type Clump = { c: V3; r: number };
type Shape = { yc: number; top: number; clumps: Clump[]; rim: number[]; yu: number; rs: number; ns: number; amp: number; dent?: { d: V3; k: number; w: number } };
/** clumps for a crown from `base` (skirt) to `top`, half-width Rh */
function makeShape(seed: number, base: number, top: number, Rh: number, o: { side?: number; lower?: number; tops?: number; amp?: number; yu?: number } = {}): Shape {
  const r = rng(seed), H = top - base, yc = base + H * 0.42, clumps: Clump[] = [];
  clumps.push({ c: new V(0, H * 0.05, 0), r: Math.min(Rh, H * 0.5) * 0.74 });
  const ring = (n: number, f: (i: number, a: number) => Clump) => { const a0 = r() * TAU; for (let i = 0; i < n; i++) clumps.push(f(i, a0 + (i / n) * TAU + (r() - 0.5) * 0.55)); };
  ring(o.side ?? 7, (_, a) => { const rr = Rh * (0.44 + r() * 0.12), d = Rh * (0.96 + r() * 0.08) - rr; return { c: new V(Math.cos(a) * d, (r() - 0.4) * H * 0.22, Math.sin(a) * d), r: rr }; });
  ring(o.lower ?? 5, (_, a) => { const rr = Rh * (0.34 + r() * 0.1), d = Rh * (0.88 + r() * 0.08) - rr; return { c: new V(Math.cos(a) * d, base + rr * (0.95 + r() * 0.25) - yc, Math.sin(a) * d), r: rr }; });
  ring(o.tops ?? 4, (_, a) => { const rr = Rh * (0.38 + r() * 0.12), d = Rh * (0.12 + r() * 0.38); return { c: new V(Math.cos(a) * d, top - rr * (1.0 + r() * 0.12) - yc, Math.sin(a) * d), r: rr }; });
  if (H > Rh * 2.6) ring(5, (_, a) => { const rr = Rh * (0.42 + r() * 0.12), d = Rh * (0.9 + r() * 0.1) - rr; return { c: new V(Math.cos(a) * d, H * (0.2 + r() * 0.2), Math.sin(a) * d), r: rr }; });
  const rim: number[] = []; for (let i = 0; i < 16; i++) rim.push(base + r() * 0.16 * (Rh / 1.75));
  return { yc, top, clumps, rim, yu: o.yu ?? base + 0.6 * (Rh / 1.75), rs: Rh * 0.86, ns: (seed % 997) * 0.731, amp: o.amp ?? 0.05 };
}
const rimAt = (s: Shape, phi: number) => {
  const n = s.rim.length, t = (((phi / TAU) % 1) + 1) % 1 * n, i = Math.floor(t) % n, f = t - Math.floor(t), e = f * f * (3 - 2 * f);
  return s.rim[i] + (s.rim[(i + 1) % n] - s.rim[i]) * e;
};
/** the outer canopy point in direction d from the crown centre (tree-local); returns how far it was lifted onto the
 *  hollow underside (> 0 = underside) */
function surf(s: Shape, d: V3, out: V3): number {
  let R = 0, first = true;
  for (const k of s.clumps) {
    const b = d.x * k.c.x + d.y * k.c.y + d.z * k.c.z, disc = b * b - k.c.lengthSq() + k.r * k.r;
    if (disc < 0) continue; const t = b + Math.sqrt(disc); R = first ? t : smax(R, t, 0.2); first = false;
  }
  R *= 1 + s.amp * 2 * (fbm(d.x * 2.4 + s.ns, d.y * 2.4, d.z * 2.4 - s.ns, 3) - 0.5);
  if (s.dent) R *= 1 - s.dent.k * Math.exp(-(1 - d.dot(s.dent.d)) / s.dent.w);
  out.set(d.x * R, s.yc + d.y * R, d.z * R);
  const rho = Math.hypot(out.x, out.z), rim = rimAt(s, Math.atan2(out.z, out.x));
  const yb = rim + (s.yu - rim) * Math.pow(Math.max(0, 1 - rho / s.rs), 1.4), lift = yb - out.y;
  out.y = smax(out.y, yb, 0.12);
  return lift;
}
type Canopy = { geo: THREE.BufferGeometry; P: Float32Array; N: Float32Array; lift: Float32Array; index: ArrayLike<number> };
/** the hull mesh (tree-local -> world by m), fake AO in vertex colours, per-face box-projected leaf UVs in metres */
function canopyGeo(s: Shape, detail: number, tile: number, tint: THREE.Color, m: THREE.Matrix4): Canopy {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g);
  const P = g.attributes.position as THREE.BufferAttribute, n = P.count, lift = new Float32Array(n), d = new V(), p = new V();
  for (let i = 0; i < n; i++) { d.fromBufferAttribute(P, i).normalize(); lift[i] = surf(s, d, p); P.setXYZ(i, p.x, p.y, p.z); }
  g.computeVertexNormals();
  const N = g.attributes.normal as THREE.BufferAttribute, col = new Float32Array(n * 3), nn = new V(), rad = new V(), H = s.top;
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(P, i); nn.fromBufferAttribute(N, i); rad.set(p.x, p.y - s.yc, p.z).normalize();
    const crease = clamp01(nn.dot(rad)), h = clamp01((p.y - 0.3) / (H - 0.3));
    let ao = (0.42 + 0.58 * Math.pow(crease, 1.6)) * (0.6 + 0.4 * h);
    if (lift[i] > -0.02) ao *= 0.42;
    const v = 0.9 + 0.2 * vnoise(p.x * 1.7 + s.ns, p.y * 1.7, p.z * 1.7);
    col[i * 3] = tint.r * ao * v; col[i * 3 + 1] = tint.g * ao * v; col[i * 3 + 2] = tint.b * ao * (0.9 + 0.2 * v);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.applyMatrix4(m);
  const idx = g.index!.array, Pw = (g.attributes.position.array as Float32Array).slice(), Nw = (g.attributes.normal.array as Float32Array).slice();
  const ng = g.toNonIndexed(), Q = ng.attributes.position as THREE.BufferAttribute, uv = new Float32Array(Q.count * 2);
  const a = new V(), b = new V(), c = new V(), fn = new V();
  for (let t = 0; t < Q.count; t += 3) {
    a.fromBufferAttribute(Q, t); b.fromBufferAttribute(Q, t + 1); c.fromBufferAttribute(Q, t + 2);
    fn.crossVectors(b.clone().sub(a), c.clone().sub(a)); const ax = Math.abs(fn.x), ay = Math.abs(fn.y), az = Math.abs(fn.z);
    for (let k = 0; k < 3; k++) { const q = k === 0 ? a : k === 1 ? b : c;
      const [u, w] = ax >= ay && ax >= az ? [q.z, q.y] : ay >= az ? [q.x, q.z] : [q.x, q.y];
      uv[(t + k) * 2] = u / tile; uv[(t + k) * 2 + 1] = w / tile; }
  }
  ng.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return { geo: ng, P: Pw, N: Nw, lift, index: idx };
}

// ---------------- wood: tapered tubes along curves ----------------
function tube(pts: V3[], rads: number[], seg: number, tile: number, steps = 3) {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal"), n = Math.max(2, (pts.length - 1) * steps);
  const P: number[] = [], N: number[] = [], UV: number[] = [], I: number[] = [], nrm = new V(), B = new V();
  let len = 0, prev = curve.getPoint(0); const circ = TAU * rads[0];
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = curve.getPoint(t), T = curve.getTangent(t).normalize();
    if (i === 0) nrm.crossVectors(T, Math.abs(T.y) < 0.9 ? new V(0, 1, 0) : new V(1, 0, 0)).normalize();
    else { nrm.sub(T.clone().multiplyScalar(nrm.dot(T))).normalize(); len += c.distanceTo(prev); }
    prev = c; B.crossVectors(T, nrm);
    const f = t * (rads.length - 1), k = Math.min(rads.length - 2, Math.floor(f)), r = rads[k] + (rads[k + 1] - rads[k]) * (f - k);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * TAU, ca = Math.cos(a), sa = Math.sin(a), nx = nrm.x * ca + B.x * sa, ny = nrm.y * ca + B.y * sa, nz = nrm.z * ca + B.z * sa;
      P.push(c.x + nx * r, c.y + ny * r, c.z + nz * r); N.push(nx, ny, nz); UV.push(((j / seg) * circ) / tile, len / tile);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); return g;
}
type Seg = { a: V3; b: V3; r: number };
/** a citrus trunk splitting into 3-4 limbs with secondary branches (tree-local); segs = visible branch pieces */
function citrusWood(seed: number, s: Shape, hi: boolean) {
  const r = rng(seed * 7 + 3), hs = 0.42 + r() * 0.16, lx = (r() - 0.5) * 0.08, lz = (r() - 0.5) * 0.08, sp = new V(lx, hs, lz);
  const seg = hi ? 8 : 5, geos: THREE.BufferGeometry[] = [], segs: Seg[] = [];
  geos.push(tube([new V(0, -0.08, 0), new V(lx * 0.4, hs * 0.5, lz * 0.4), sp], [0.095, 0.078, 0.07], seg + 1, 0.45, 2));
  const k = 3 + (r() < 0.55 ? 1 : 0), a0 = r() * TAU;
  for (let i = 0; i < k; i++) {
    const a = a0 + (i / k) * TAU + (r() - 0.5) * 0.6, out = 0.75 + r() * 0.35, up = 1.25 + r() * 0.45, ca = Math.cos(a), sa = Math.sin(a);
    const p1 = sp.clone().add(new V(ca * 0.16, 0.22, sa * 0.16)), p2 = sp.clone().add(new V(ca * out * 0.55, up * 0.55, sa * out * 0.55)), p3 = sp.clone().add(new V(ca * out, up, sa * out));
    geos.push(tube([sp.clone().add(new V(0, -0.05, 0)), p1, p2, p3], [0.058, 0.05, 0.034, 0.014], seg, 0.45, 2));
    segs.push({ a: p1, b: p2, r: 0.04 });
    for (const side of [-1, 1]) {
      if (!hi && side > 0) continue;
      const b0 = p1.clone().lerp(p2, 0.35 + r() * 0.3), a2 = a + side * (0.5 + r() * 0.5), L = 0.55 + r() * 0.4;
      const e = b0.clone().add(new V(Math.cos(a2) * L, 0.05 + r() * 0.25, Math.sin(a2) * L)), m = b0.clone().lerp(e, 0.5).add(new V(0, 0.06, 0));
      geos.push(tube([b0, m, e], [0.024, 0.016, 0.007], hi ? 6 : 4, 0.45, 2)); segs.push({ a: b0, b: e, r: 0.018 });
    }
  }
  void s;
  return { geo: mergeGeometries(geos), segs };
}

// ---------------- textures painted here ----------------
type LeafTex = { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };
let LEAF: LeafTex | null = null;
/** a seamless tile of overlapping glossy citrus leaves (colour, normal from a painted height, roughness) */
function leafTextures(): LeafTex {
  if (LEAF) return LEAF;
  const S = 1024, r = rng(4242), leaves: { x: number; y: number; a: number; L: number; W: number; c: number; k: number }[] = [];
  for (let i = 0; i < 620; i++) leaves.push({ x: r() * S, y: r() * S, a: r() * TAU, L: 84 + r() * 52, W: 0.4 + r() * 0.1, c: r(), k: i / 620 });
  const pal = [[30, 74, 26], [36, 86, 30], [42, 96, 34], [27, 66, 24], [48, 104, 38], [64, 118, 44], [38, 92, 40]];
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };
  const path = (g: CanvasRenderingContext2D, L: number, W: number) => { g.beginPath(); g.moveTo(0, -L / 2); g.bezierCurveTo(W * 0.64, -L * 0.3, W * 0.56, L * 0.24, 0, L / 2); g.bezierCurveTo(-W * 0.56, L * 0.24, -W * 0.64, -L * 0.3, 0, -L / 2); g.closePath(); };
  const each = (l: (typeof leaves)[0], f: () => void, g: CanvasRenderingContext2D) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const x = l.x + ox, y = l.y + oy; if (x < -l.L || x > S + l.L || y < -l.L || y > S + l.L) continue;
      g.save(); g.translate(x, y); g.rotate(l.a); f(); g.restore();
    }
  };
  const cc = mk(), g = cc.getContext("2d")!; g.fillStyle = "#0f240e"; g.fillRect(0, 0, S, S);
  const hc = mk(), h = hc.getContext("2d")!; h.fillStyle = "#000"; h.fillRect(0, 0, S, S);
  const rc = mk(), q = rc.getContext("2d")!; q.fillStyle = "rgb(0,215,0)"; q.fillRect(0, 0, S, S);
  for (const l of leaves) {
    const W = l.L * l.W, p = pal[Math.min(pal.length - 1, Math.floor(Math.pow(l.c, 1.3) * pal.length))], sc = (k: number) => `rgb(${Math.round(p[0] * k)},${Math.round(p[1] * k)},${Math.round(p[2] * k)})`;
    each(l, () => {
      g.shadowColor = "rgba(0,0,0,0.5)"; g.shadowBlur = 7; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
      const gr = g.createLinearGradient(-W / 2, 0, W / 2, 0); gr.addColorStop(0, sc(0.72)); gr.addColorStop(0.38, sc(1.02)); gr.addColorStop(0.5, sc(1.12)); gr.addColorStop(0.62, sc(0.98)); gr.addColorStop(1, sc(0.66));
      path(g, l.L, W); g.fillStyle = gr; g.fill(); g.shadowColor = "transparent";
      const gl = g.createLinearGradient(0, -l.L / 2, 0, l.L / 2); gl.addColorStop(0, "rgba(0,0,0,0.18)"); gl.addColorStop(0.5, "rgba(0,0,0,0)"); gl.addColorStop(1, "rgba(255,255,220,0.06)");
      g.fillStyle = gl; g.fill();
      g.strokeStyle = sc(1.55); g.globalAlpha = 0.55; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -l.L * 0.46); g.lineTo(0, l.L * 0.44); g.stroke();
      g.globalAlpha = 0.28; g.lineWidth = 0.9; for (let v = -0.3; v <= 0.3; v += 0.15) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, v * l.L); g.quadraticCurveTo(sd * W * 0.2, v * l.L + l.L * 0.04, sd * W * 0.36, v * l.L + l.L * 0.12); g.stroke(); }
      g.globalAlpha = 1; g.strokeStyle = sc(0.5); g.lineWidth = 1.1; path(g, l.L, W); g.stroke();
    }, g);
    each(l, () => {
      const base = 70 + 150 * l.k, hg = h.createLinearGradient(-W / 2, 0, W / 2, 0);
      hg.addColorStop(0, `rgb(${base * 0.7},${base * 0.7},${base * 0.7})`); hg.addColorStop(0.45, `rgb(${base},${base},${base})`); hg.addColorStop(0.55, `rgb(${base},${base},${base})`); hg.addColorStop(1, `rgb(${base * 0.7},${base * 0.7},${base * 0.7})`);
      path(h, l.L, W); h.fillStyle = hg; h.fill();
      h.strokeStyle = `rgb(${base * 0.82},${base * 0.82},${base * 0.82})`; h.lineWidth = 2; h.beginPath(); h.moveTo(0, -l.L * 0.46); h.lineTo(0, l.L * 0.44); h.stroke();
    }, h);
    each(l, () => { path(q, l.L, W); q.fillStyle = `rgb(0,${Math.round(70 + l.c * 40)},0)`; q.fill(); }, q);
  }
  // height -> tangent-space normal (wrapped Sobel)
  const sd = h.getImageData(0, 0, S, S).data, nc = mk(), ng = nc.getContext("2d")!, out = ng.createImageData(S, S), od = out.data, st = 2.2 / 255;
  const Hh = (x: number, y: number) => sd[((((y + S) % S) * S + ((x + S) % S)) << 2)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (Hh(x + 1, y) - Hh(x - 1, y)) * st * 4, dy = (Hh(x, y + 1) - Hh(x, y - 1)) * st * 4, l = Math.hypot(dx, dy, 1), i = (y * S + x) << 2;
    od[i] = (-dx / l * 0.5 + 0.5) * 255; od[i + 1] = (dy / l * 0.5 + 0.5) * 255; od[i + 2] = (1 / l * 0.5 + 0.5) * 255; od[i + 3] = 255;
  }
  ng.putImageData(out, 0, 0);
  const T = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; };
  LEAF = { map: T(cc, true), normal: T(nc, false), rough: T(rc, false) };
  return LEAF;
}
/** one citrus leaf for the modelled leaves (veins, glossy midrib) */
const leafCardTex = () => canvasTex(128, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "#1d4a18"); gr.addColorStop(0.42, "#2f6e25"); gr.addColorStop(0.5, "#3a7c2c"); gr.addColorStop(0.58, "#2f6e25"); gr.addColorStop(1, "#1b4516");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "rgba(150,190,90,0.75)"; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 250); g.stroke();
  g.strokeStyle = "rgba(120,170,80,0.32)"; g.lineWidth = 1.4;
  for (let v = 24; v < 230; v += 22) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, v); g.quadraticCurveTo(64 + s * 26, v + 8, 64 + s * 54, v + 30); g.stroke(); }
});
/** an orange's peel: very fine, very soft undulation (no pores, no dots), used at low normal strength */
const peelNormal = () => {
  const S = 256, cv = document.createElement("canvas"); cv.width = cv.height = S; const g = cv.getContext("2d")!, im = g.createImageData(S, S), d = im.data;
  const Hf = (x: number, y: number) => { const u = (x / S) * TAU, v = (y / S) * TAU; return fbm(Math.cos(u) * 2.2 + 9, Math.sin(u) * 2.2, Math.cos(v) * 2.2 + Math.sin(v) * 1.3, 3); };
  const hs = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) hs[y * S + x] = Hf(x, y);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const H = (a: number, b: number) => hs[((b + S) % S) * S + ((a + S) % S)], dx = (H(x + 1, y) - H(x - 1, y)) * 14, dy = (H(x, y + 1) - H(x, y - 1)) * 14, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
};
/** a warm lit window: interior glow, a picture on the back wall, curtains */
const windowTex = (seed: number) => canvasTex(192, 256, (g) => {
  const r = rng(seed), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#ffe2a4"); gr.addColorStop(0.55, "#ffbf6a"); gr.addColorStop(1, "#e88a3e");
  g.fillStyle = gr; g.fillRect(0, 0, 192, 256);
  const rg = g.createRadialGradient(96 + (r() - 0.5) * 60, 90, 5, 96, 90, 120); rg.addColorStop(0, "rgba(255,250,225,0.9)"); rg.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = rg; g.fillRect(0, 0, 192, 256);
  g.fillStyle = "rgba(120,60,30,0.35)"; g.fillRect(60 + r() * 30, 60, 50, 38);
  g.fillStyle = "rgba(90,40,20,0.25)"; g.fillRect(0, 200, 192, 56);
  for (const s of [0, 1]) { const cg = g.createLinearGradient(s ? 192 : 0, 0, s ? 140 : 52, 0); cg.addColorStop(0, "#b2452c"); cg.addColorStop(0.5, "#d4643a"); cg.addColorStop(1, "#a63c26"); g.fillStyle = cg; g.fillRect(s ? 140 : 0, 0, 52, 256); }
  g.fillStyle = "#c8553a"; g.fillRect(0, 0, 192, 16);
});

// ---------------- geometry helpers ----------------
/** box geometry (centred) with UVs in metres / tile; mode: "nat" natural projection, "long" texture v along the
 *  longest axis, "horiz" texture v along the horizontal axis of every side face (lap siding) */
function mbox(w: number, h: number, d: number, tile: number, mode: "nat" | "long" | "horiz" = "nat") {
  const g = new THREE.BoxGeometry(w, h, d), P = g.attributes.position, N = g.attributes.normal, UVa = g.attributes.uv as THREE.BufferAttribute;
  const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i));
    let a: number, b: number, aa: number;
    if (nx > 0.5) { a = z; b = y; aa = 2; } else if (ny > 0.5) { a = x; b = z; aa = 0; } else { a = x; b = y; aa = 0; }
    if (mode === "long" && aa === long) [a, b] = [b, a];
    if (mode === "horiz" && ny <= 0.5) [a, b] = [b, a];
    UVa.setXY(i, a / tile, b / tile);
  }
  return g;
}
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new V(1, 1, 1)));
const meshOf = (g: THREE.BufferGeometry, m: THREE.Material, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
/** merge (bottom-at-y) boxes into one mesh */
class Boxes {
  geos: THREE.BufferGeometry[] = [];
  constructor(public tile: number, public mode: "nat" | "long" | "horiz" = "nat") {}
  add(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) { this.geos.push(at(mbox(w, h, d, this.tile, this.mode), x, y + h / 2, z, ry, rx, rz)); return this; }
  mesh(m: THREE.Material, cast = true) { return meshOf(mergeGeometries(this.geos), m, cast); }
}

// ---------------- oranges ----------------
const OR = 0.04; // radius (8 cm fruit)
/** a real orange: slightly squashed, slightly irregular, a shallow dimple at the stem end; deep orange darker toward
 *  the bottom (vertex colour); smooth normals without a seam */
function orangeGeo(ws: number, hs: number, seed: number, irr = 0.028) {
  const g = new THREE.SphereGeometry(1, ws, hs), P = g.attributes.position as THREE.BufferAttribute, d = new V(), s = seed * 1.37;
  const base = new THREE.Color("#f0700c"), col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    d.fromBufferAttribute(P, i).normalize();
    const a = Math.acos(THREE.MathUtils.clamp(d.y, -1, 1)), dip = 0.075 * Math.exp(-((a / 0.24) ** 2)), nav = 0.03 * Math.exp(-(((Math.PI - a) / 0.3) ** 2));
    const k = (1 + irr * 2 * (fbm(d.x * 1.3 + s, d.y * 1.3, d.z * 1.3 - s, 2) - 0.5)) * (1 - dip - nav);
    P.setXYZ(i, d.x * OR * k, d.y * OR * 0.9 * k, d.z * OR * k);
    const dark = 1 - 0.26 * sstep(0.25, -1, d.y), top = 0.06 * sstep(0.55, 1, d.y);
    col[i * 3] = base.r * dark * (1 + top * 0.2); col[i * 3 + 1] = base.g * dark * (1 + top * 1.6); col[i * 3 + 2] = base.b * dark;
  }
  // smooth normals across the UV seam: compute on a welded copy, copy back by position
  const w = new THREE.BufferGeometry(); w.setAttribute("position", P.clone()); const wm = mergeVertices(w); wm.computeVertexNormals();
  const key = (x: number, y: number, z: number) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`, map = new Map<string, number>();
  const WP = wm.attributes.position, WN = wm.attributes.normal; for (let i = 0; i < WP.count; i++) map.set(key(WP.getX(i), WP.getY(i), WP.getZ(i)), i);
  const N = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const j = map.get(key(P.getX(i), P.getY(i), P.getZ(i))); if (j !== undefined) N.setXYZ(i, WN.getX(j), WN.getY(j), WN.getZ(j)); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}
/** the green five-point star calyx with a short stub stem, sitting in the dimple */
function calyxGeo(hi: boolean) {
  const sh = new THREE.Shape(), n = 5, R = 0.0105, r0 = 0.0042;
  for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * TAU + Math.PI / 2, rr = i % 2 ? r0 : R; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y); }
  const star = new THREE.ShapeGeometry(sh, 2); star.rotateX(-Math.PI / 2);
  const P = star.attributes.position; for (let i = 0; i < P.count; i++) { const rr = Math.hypot(P.getX(i), P.getZ(i)); P.setY(i, 0.0016 * (1 - (rr / R) ** 2) - 0.0004); }
  star.computeVertexNormals(); star.deleteAttribute("uv");
  const top = OR * 0.9 * (1 - 0.075) - 0.0004;
  star.translate(0, top, 0);
  const stem = new THREE.CylinderGeometry(0.0019, 0.0026, hi ? 0.008 : 0.006, hi ? 7 : 5, 1); stem.deleteAttribute("uv"); stem.translate(0, top + 0.004, 0);
  const g = mergeGeometries([star.toNonIndexed(), stem.toNonIndexed()]); return g;
}

// ---------------- ice materials ----------------
const ICE_FRAG = /* glsl */ `
  float nvI = saturate(dot(normal, geometryViewDir));
  float fresI = pow(1.0 - nvI, 3.0);
  vec3 spI = totalSpecular;
  #ifdef USE_CLEARCOAT
    spI += (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;
  #endif
  float glowI = 0.0;
  #if NUM_DIR_LIGHTS > 0
    float fsI = pow(saturate(dot(-geometryViewDir, directionalLights[0].direction)), 5.0);
    vec3 gI = directionalLights[0].color * (0.07 + 0.9 * fsI) * uGlow;
    outgoingLight += gI * diffuseColor.rgb;
    glowI = max(max(gI.r, gI.g), gI.b);
  #endif
  outgoingLight += vec3(0.5, 0.62, 0.75) * fresI * 0.05;
  float aI = saturate(diffuseColor.a + fresI * 0.5 + max(max(spI.r, spI.g), spI.b) * 0.9 + glowI * 0.3);
  gl_FragColor = vec4(outgoingLight, aI);
`;
function iceMat(kind: "shell" | "icicle" | "static", o: { color?: string; opacity?: number; side?: THREE.Side; envB?: number } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.color ?? "#d6ecff", roughness: 0.035, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: o.opacity ?? 0.2, depthWrite: false, ior: 1.31, specularIntensity: 1, side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = (sh: Sh) => {
    sh.uniforms.uIce = U.ice; sh.uniforms.uGlow = U.glow; sh.uniforms.uEnvB = { value: o.envB ?? 3.0 };
    sh.vertexShader = `uniform float uIce;\n${kind === "icicle" ? "attribute float aOn;\n" : ""}` + sh.vertexShader;
    if (kind === "shell") sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
      float hrI = fract(sin(float(gl_InstanceID) * 12.9898 + 4.1) * 43758.5453);
      vec3 dnI = normalize(position);
      float thI = uIce * (0.003 + 0.004 * hrI) + uIce * uIce * (0.002 + 0.004 * hrI);
      transformed = dnI * vec3(0.0424, 0.0392, 0.0424) + dnI * thI;
      transformed.y -= uIce * (0.004 + 0.012 * hrI) * pow(max(-dnI.y, 0.0), 6.0);`);
    if (kind === "icicle") sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
      float gI = smoothstep(aOn, aOn + 0.42, uIce);
      transformed.y *= gI;
      transformed.xz *= smoothstep(0.0, 0.18, gI) * (0.4 + 0.6 * gI);`);
    sh.fragmentShader = "uniform float uIce;\nuniform float uGlow;\nuniform float uEnvB;\n" + sh.fragmentShader
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= uEnvB;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= uEnvB;\n#endif")
      .replace("#include <opaque_fragment>", ICE_FRAG);
  };
  m.customProgramCacheKey = () => `grove-ice-${kind}`;
  return m;
}
/** an icicle: a slightly rippled cone from y = 0 (root) down to y = -1 (tip), radius 1 at the root */
function icicleGeo(seg: number, rings: number) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= rings; i++) { const t = i / rings, rr = Math.pow(1 - t, 1.15) * (1 + (i > 0 && i < rings ? (i % 2 ? 0.06 : -0.05) : 0)); pts.push(new THREE.Vector2(Math.max(rr, i === rings ? 0 : 0.02), -t)); }
  pts.reverse(); const g = new THREE.LatheGeometry(pts, seg); g.deleteAttribute("uv"); return g;
}

// ---------------- materials (built once per buildGrove) ----------------
function materials() {
  const LT = leafTextures();
  const canopy = (farmer: boolean) => {
    const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: LT.map, normalMap: LT.normal, roughnessMap: LT.rough, roughness: 1, vertexColors: true, clearcoat: 0.18, clearcoatRoughness: 0.42 });
    m.onBeforeCompile = (sh: Sh) => {
      withWN(sh); sh.uniforms.uIce = U.ice; sh.uniforms.uFrost = U.frost;
      sh.fragmentShader = "uniform float uIce;\nuniform float uFrost;\n" + sh.fragmentShader;
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", farmer ? /* glsl */ `#include <color_fragment>
        float upC = smoothstep(-0.3, 0.95, vWN.y);
        float lumC = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.64, 0.8) * (0.35 + lumC * 2.6), uIce * (0.14 + 0.5 * upC));` : /* glsl */ `#include <color_fragment>
        float upC = smoothstep(0.05, 0.95, vWN.y);
        float lumC = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        vec3 deadC = vec3(lumC) * vec3(1.15, 1.02, 0.62) * 0.72;
        diffuseColor.rgb = mix(diffuseColor.rgb, deadC, uFrost * 0.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.64, 0.68) * (0.5 + lumC * 2.0), uFrost * upC * 0.38);`)
        .replace("#include <roughnessmap_fragment>", farmer ? "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.09, uIce * 0.8);"
          : "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, uFrost);");
      if (farmer) sh.fragmentShader = sh.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= 1.0 + 2.5 * uIce;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= 1.0 + 2.5 * uIce;\n#endif");
    };
    m.customProgramCacheKey = () => (farmer ? "grove-canopyF" : "grove-canopyN");
    return m;
  };
  const peel = peelNormal();
  const orange = (farmer: boolean) => {
    const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.2, normalMap: peel, normalScale: new THREE.Vector2(0.12, 0.12), sheen: 0 });
    if (!farmer) {
      m.onBeforeCompile = (sh: Sh) => {
        withWN(sh); sh.uniforms.uFrost = U.frost;
        sh.vertexShader = "uniform float uFrost;\n" + sh.vertexShader.replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
          vec3 dnF = normalize(position); float idF = float(gl_InstanceID);
          float wrF = sin(dot(dnF, vec3(2.3, 1.7, -1.9)) * 2.6 + idF) * sin(dot(dnF, vec3(-1.4, 2.1, 1.3)) * 2.2 + idF * 1.7);
          transformed *= 1.0 - uFrost * (0.07 + 0.03 * wrF);`);
        sh.fragmentShader = "uniform float uFrost;\n" + sh.fragmentShader.replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
          float upF = smoothstep(-0.3, 1.0, vWN.y);
          float lF = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          vec3 paleF = mix(diffuseColor.rgb, vec3(lF), 0.5) * vec3(1.05, 0.86, 0.7) + vec3(0.07, 0.05, 0.035);
          diffuseColor.rgb = mix(diffuseColor.rgb, paleF, uFrost);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.82, 0.86), uFrost * (0.16 + 0.4 * upF));`)
          .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.78, uFrost);");
      };
      m.customProgramCacheKey = () => "grove-orangeN";
    }
    return m;
  };
  const leafCard = new THREE.MeshPhysicalMaterial({ map: leafCardTex(), roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.25, side: THREE.DoubleSide });
  leafCard.onBeforeCompile = (sh: Sh) => {
    withWN(sh); sh.uniforms.uIce = U.ice; sh.fragmentShader = "uniform float uIce;\n" + sh.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat upL = smoothstep(-0.3, 0.95, abs(vWN.y));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.64, 0.8) * (0.3 + dot(diffuseColor.rgb, vec3(0.3,0.59,0.11)) * 2.4), uIce * (0.12 + 0.4 * upL));")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.06, uIce * 0.85);");
  };
  leafCard.customProgramCacheKey = () => "grove-leafcard";
  const bark = photo({ name: "trident_maple_bark", tint: "#c4ab92", tile: 1, nScale: 1.3 }, 1, 1);
  const bgLeaf = new THREE.MeshStandardMaterial({ color: "#ffffff", map: LT.map, normalMap: LT.normal, roughness: 0.75, vertexColors: true });
  return {
    canopyF: canopy(true), canopyN: canopy(false), orangeF: orange(true), orangeN: orange(false), leafCard, bark, bgLeaf,
    calyx: pbr("#3f6a22", { rough: 0.55 }),
    shell: iceMat("shell", { opacity: 0.16 }), icicle: iceMat("icicle", { opacity: 0.34, color: "#dcefff" }),
    iceStatic: iceMat("static", { opacity: 0.16, side: THREE.DoubleSide }), iceSolid: iceMat("static", { opacity: 0.32, color: "#dcefff" }),
  };
}
type Mats = ReturnType<typeof materials>;

// ---------------- the ground ----------------
const RUT = (x: number, z: number) => {
  const r1 = z - 8.95 - 0.09 * Math.sin(x * 0.11) - 0.035 * Math.sin(x * 0.37 + 1.0), r2 = z - 10.55 - 0.09 * Math.sin(x * 0.11 + 0.3) - 0.035 * Math.sin(x * 0.31 + 2.0);
  return (Math.exp(-(r1 * r1) / 0.028) + Math.exp(-(r2 * r2) / 0.028)) * sstep(7.3, 7.8, z) * (1 - sstep(11.2, 11.7, z));
};
const hill = (x: number, z: number) => { const d = Math.hypot(x, (z + 10) * 0.9); return sstep(140, 430, d) * (5 + 18 * fbm(x * 0.006 + 3, 0.5, z * 0.006, 3)); };
function groundMat() {
  const ps = photo({ name: "dirt_aerial_03", tile: 1 }, 1, 1), pg = photo({ name: "sparse_grass", tile: 1 }, 1, 1), pl = photo({ name: "dirt_floor", tile: 1 }, 1, 1);
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
  m.onBeforeCompile = (sh: Sh) => {
    Object.assign(sh.uniforms, { tS: { value: ps.map }, tSN: { value: ps.normalMap }, tG: { value: pg.map }, tGN: { value: pg.normalMap }, tL: { value: pl.map }, tLN: { value: pl.normalMap }, uGF: U.gfrost, uIce: U.ice });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;\nvarying vec3 vWNg;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;")
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvWNg = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", /* glsl */ `#include <common>
      varying vec3 vWP; varying vec3 vWNg;
      uniform sampler2D tS, tSN, tG, tGN, tL, tLN; uniform float uGF, uIce;
      float gh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gnoise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(gh(i), gh(i + vec2(1.0, 0.0)), u.x), mix(gh(i + vec2(0.0, 1.0)), gh(i + vec2(1.0, 1.0)), u.x), u.y); }
      float wS, wL, rutG, farmG;`)
      .replace("#include <map_fragment>", /* glsl */ `
      vec2 wp = vWP.xz; vec2 tc = vec2(wp.x, -wp.y);
      float ax = abs(wp.x);
      float n1 = gnoise(wp * 0.23), n2 = gnoise(wp * 1.1 + 7.3), n3 = gnoise(wp * 0.045 + 3.1), n4 = gnoise(wp * 0.011 + 1.7);
      float eN = (n1 - 0.5) * 0.8 + (n2 - 0.5) * 0.3;
      float dRow = abs(mod(ax - 1.0, 6.0) - 3.0);
      float inZ = smoothstep(-42.6, -41.2, wp.y + eN) * (1.0 - smoothstep(5.6, 6.5, wp.y + eN));
      float inX = smoothstep(1.5, 2.3, ax + eN * 0.3) * (1.0 - smoothstep(36.4, 37.6, ax + eN));
      wS = (1.0 - smoothstep(1.15, 1.7, dRow + eN * 0.45)) * inZ * inX;
      float zl = wp.y + eN * 0.45;
      wL = smoothstep(6.8, 7.3, zl) * (1.0 - smoothstep(11.7, 12.2, zl));
      float dw1 = (1.0 - smoothstep(1.2, 1.7, abs(wp.x + 26.0 + 0.3 * sin(wp.y * 0.4)) + eN * 0.4)) * smoothstep(11.0, 11.5, wp.y) * (1.0 - smoothstep(16.8, 17.6, wp.y));
      float dw2 = (1.0 - smoothstep(1.2, 1.7, abs(wp.x - 24.0 + 0.3 * sin(wp.y * 0.37)) + eN * 0.4)) * smoothstep(11.0, 11.5, wp.y) * (1.0 - smoothstep(18.8, 19.6, wp.y));
      float r1 = wp.y - 8.95 - 0.09 * sin(wp.x * 0.11) - 0.035 * sin(wp.x * 0.37 + 1.0);
      float r2 = wp.y - 10.55 - 0.09 * sin(wp.x * 0.11 + 0.3) - 0.035 * sin(wp.x * 0.31 + 2.0);
      rutG = (exp(-r1 * r1 / 0.028) + exp(-r2 * r2 / 0.028)) * smoothstep(7.3, 7.8, wp.y) * (1.0 - smoothstep(11.2, 11.7, wp.y));
      float hump = 1.0 - smoothstep(0.22, 0.5, abs(wp.y - 9.75 - 0.09 * sin(wp.x * 0.11 + 0.15)));
      wL *= 1.0 - hump * 0.8 * (0.55 + 0.45 * n2) * (1.0 - rutG);
      wL = max(wL, max(dw1, dw2));
      farmG = (1.0 - smoothstep(-1.6, -0.9, wp.x)) * smoothstep(-37.0, -36.0, wp.x) * inZ;
      vec3 cS = texture2D(tS, tc / 5.0).rgb * vec3(0.66, 0.6, 0.55) * (0.82 + 0.36 * n1);
      vec3 cG = texture2D(tG, tc / 2.6).rgb * vec3(0.95, 1.05, 0.82) * (0.8 + 0.4 * n3) * mix(vec3(1.0), vec3(1.08, 1.0, 0.8), n4);
      vec3 cL = texture2D(tL, tc / 3.2).rgb * vec3(0.86, 0.78, 0.68) * (0.86 + 0.28 * n1);
      float lumG = dot(cG, vec3(0.3, 0.59, 0.11));
      float fr = uGF * (0.5 + 0.5 * n2);
      cG = mix(cG, vec3(0.8, 0.86, 0.94) * (0.4 + lumG * 1.6), fr * 0.7);
      cS = mix(cS, vec3(0.72, 0.76, 0.84) * 0.6, fr * 0.16);
      cL = mix(cL * mix(1.0, 0.6, rutG), vec3(0.75, 0.8, 0.88) * 0.7, fr * 0.14 * (1.0 - rutG));
      vec3 gcol = mix(mix(cG, cS, wS), cL, wL);
      gcol = mix(gcol, gcol * vec3(0.72, 0.8, 0.95), uIce * farmG * 0.5);
      diffuseColor.rgb *= gcol;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(mix(0.95, 0.92, wS), mix(0.9, 0.6, rutG), wL), 0.22, uIce * farmG * 0.75);")
      .replace("#include <normal_fragment_maps>", /* glsl */ `
      vec3 nS = texture2D(tSN, tc / 5.0).xyz * 2.0 - 1.0;
      vec3 nG = texture2D(tGN, tc / 2.6).xyz * 2.0 - 1.0;
      vec3 nL = texture2D(tLN, tc / 3.2).xyz * 2.0 - 1.0;
      vec3 nT = mix(mix(nG, nS, wS), nL, wL);
      vec3 wnG = normalize(vWNg + vec3(nT.x, 0.0, -nT.y) * 0.85);
      normal = normalize((viewMatrix * vec4(wnG, 0.0)).xyz);`);
  };
  m.customProgramCacheKey = () => "grove-ground";
  return m;
}
function buildGround(R: THREE.Group) {
  const m = groundMat(), geos: THREE.BufferGeometry[] = [];
  const flat = (x0: number, x1: number, z0: number, z1: number, sx: number, sz: number, f?: (x: number, z: number) => number) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, sx, sz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    if (f) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, f(P.getX(i), P.getZ(i))); g.computeVertexNormals(); }
    return g;
  };
  // near: the grove block, the lane band (fine, with real rut grooves), the house side
  geos.push(flat(-64, 64, -64, 6, 32, 14));
  for (let i = 0; i < 4; i++) geos.push(flat(-64 + i * 32, -32 + i * 32, 6, 13, 32, 70, (x, z) => -0.05 * RUT(x, z) + 0.02 * (1 - sstep(0.2, 0.5, Math.abs(z - 9.75))) * sstep(7.5, 8.5, z) * (1 - sstep(11, 12, z))));
  geos.push(flat(-64, 64, 13, 32, 32, 5));
  const near = meshOf(mergeGeometries(geos), m, false); near.name = "ground-near"; R.add(near);
  // far: fields to the horizon, rising into gentle hills (cells inside the near block skipped)
  const fg = new THREE.PlaneGeometry(1280, 1280, 80, 80); fg.rotateX(-Math.PI / 2);
  const P = fg.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, hill(P.getX(i), P.getZ(i)));
  const idx = fg.index!.array, keep: number[] = [];
  for (let t = 0; t < idx.length; t += 3) { const cx = (P.getX(idx[t]) + P.getX(idx[t + 1]) + P.getX(idx[t + 2])) / 3, cz = (P.getZ(idx[t]) + P.getZ(idx[t + 1]) + P.getZ(idx[t + 2])) / 3;
    if (cx > -64 && cx < 64 && cz > -64 && cz < 32) continue; keep.push(idx[t], idx[t + 1], idx[t + 2]); }
  fg.setIndex(keep); fg.computeVertexNormals();
  const far = meshOf(fg, m, false); far.name = "ground-far"; R.add(far);
}

// ---------------- the fence (post and rail, x = 0) ----------------
function buildFence(R: THREE.Group) {
  const r = rng(77), wood = photo({ name: "rough_wood", tint: "#c9b49c", tile: 1, nScale: 1.2 }, 1, 1);
  const posts = new Boxes(0.7, "long"), rails = new Boxes(0.7, "long");
  const zs: number[] = []; for (let z = 8; z >= -40.01; z -= 2.4) zs.push(z);
  zs.forEach((z, i) => { posts.add(0.13, 1.32, 0.13, (r() - 0.5) * 0.04, -0.12, z, (r() - 0.5) * 0.3, (r() - 0.5) * 0.04, (r() - 0.5) * 0.04);
    if (i === 0) return; const z0 = zs[i - 1];
    for (const [y, h] of [[0.32, 0.12], [0.7, 0.12], [1.06, 0.13]] as [number, number][]) {
      const sag = (r() - 0.5) * 0.03, L = z0 - z + 0.18;
      rails.add(0.05, h, L, -0.095 + (r() - 0.5) * 0.01, y + sag, (z + z0) / 2, 0, (r() - 0.5) * 0.02, 0);
    } });
  R.add(posts.mesh(wood), rails.mesh(wood));
}

// ---------------- farmhouses, barn, water tower, poles ----------------
function buildHouse(R: THREE.Group, x: number, z: number, o: { siding: string; trim: string; roof: string; door: string; ceil: string; seed: number }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); R.add(g);
  const W = 11.5, D = 8, fy = 0.6, wh = 2.75, rise = 2.1, ov = 0.45;
  const siding = photo({ name: "white_planks_clean", tint: o.siding, tile: 1, nScale: 0.8 }, 1, 1), roof = photo({ name: "worn_corrugated_iron", tint: o.roof, tile: 1, rough: 0.9, metal: 0.35 }, 1, 1);
  const wood = photo({ name: "rough_wood", tint: "#b49a80", tile: 1 }, 1, 1), trim = pbr(o.trim, { rough: 0.55 }), dark = pbr("#3a3632", { rough: 0.9 });
  // body
  const walls = new Boxes(1.2, "horiz");
  walls.add(W, wh, 0.16, 0, fy, -D / 2 + 0.08).add(W, wh, 0.16, 0, fy, D / 2 - 0.08).add(0.16, wh, D - 0.32, -W / 2 + 0.08, fy, 0).add(0.16, wh, D - 0.32, W / 2 - 0.08, fy, 0);
  g.add(walls.mesh(siding));
  // gable triangles
  const gab = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rise)]), gg: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) { const t = new THREE.ShapeGeometry(gab); const U2 = t.attributes.uv; for (let i = 0; i < U2.count; i++) U2.setXY(i, t.attributes.position.getY(i) / 1.2, t.attributes.position.getX(i) / 1.2);
    t.rotateY(s * Math.PI / 2); t.translate(s * (W / 2 - 0.02), fy + wh, 0); gg.push(t); }
  g.add(meshOf(mergeGeometries(gg), siding));
  const skirt = new Boxes(1); skirt.add(W - 0.1, fy, D - 0.1, 0, 0, 0); g.add(skirt.mesh(dark));
  // roof: two corrugated slopes, ridge cap, fascia
  const sl = Math.hypot(D / 2 + ov, rise + ov * (rise / (D / 2))), ang = Math.atan2(rise, D / 2), rf = new Boxes(1);
  for (const s of [-1, 1]) rf.geos.push(at(mbox(W + 0.9, 0.06, sl, 1), 0, fy + wh + rise / 2 - 0.02 - ov * Math.tan(ang) / 2 + 0.05, s * ((D / 2 + ov) / 2 - 0.05), 0, s * ang, 0));
  g.add(rf.mesh(roof));
  const tr = new Boxes(1); tr.add(W + 0.95, 0.12, 0.22, 0, fy + wh + rise - 0.06, 0);
  for (const s of [-1, 1]) tr.add(W + 0.9, 0.16, 0.05, 0, fy + wh - ov * Math.tan(ang) - 0.12, s * (D / 2 + ov - 0.02));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tr.add(0.18, wh, 0.18, sx * (W / 2 - 0.02), fy, sz * (D / 2 - 0.02));
  // porch (front faces -z): deck, posts, shed roof, rails, steps
  const pd = 2.5, pz = -D / 2 - pd / 2, deck = new Boxes(0.8, "long");
  deck.add(W, 0.12, pd, 0, fy - 0.12, pz);
  for (let i = 0; i < 3; i++) deck.add(2.0, 0.2, 0.34, 0, (fy - 0.12) * (i / 3), -D / 2 - pd - 0.17 - (2 - i) * 0.3);
  g.add(deck.mesh(wood));
  const ph = 2.5, pr = new Boxes(1);
  for (let i = 0; i < 5; i++) tr.add(0.14, ph, 0.14, -W / 2 + 0.25 + (i * (W - 0.5)) / 4, fy, -D / 2 - pd + 0.15);
  const psl = Math.hypot(pd + 0.4, 0.45), pa = Math.atan2(0.45, pd + 0.4);
  pr.geos.push(at(mbox(W + 0.4, 0.05, psl, 1), 0, fy + ph + 0.27, -D / 2 - (pd + 0.4) / 2 + 0.1, 0, -pa, 0));
  g.add(pr.mesh(roof));
  const ceil = new Boxes(1); ceil.add(W, 0.03, pd + 0.3, 0, fy + ph + 0.12, pz); g.add(ceil.mesh(pbr(o.ceil, { rough: 0.7 })));
  tr.add(W, 0.18, 0.12, 0, fy + ph - 0.05, -D / 2 - pd + 0.15);
  for (const s of [-1, 1]) {
    const x0 = s * 1.15, x1 = s * (W / 2 - 0.25), L = Math.abs(x1 - x0), cx = (x0 + x1) / 2;
    tr.add(L, 0.07, 0.09, cx, fy + 0.86, -D / 2 - pd + 0.15).add(L, 0.06, 0.07, cx, fy + 0.1, -D / 2 - pd + 0.15);
    for (let b = 0.14; b < L - 0.05; b += 0.16) tr.add(0.045, 0.72, 0.045, x0 + s * b, fy + 0.14, -D / 2 - pd + 0.15);
  }
  // door, windows (lit), frames
  const fz = -D / 2 - 0.005;
  tr.add(1.25, 2.3, 0.06, 0, fy, fz - 0.02);
  const door = new Boxes(1); door.add(0.98, 2.1, 0.05, 0, fy, fz - 0.05); g.add(door.mesh(pbr(o.door, { rough: 0.45 })));
  const lit = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 1.6, roughness: 0.25 });
  const glass = pbr("#28323e", { rough: 0.06, metal: 0.6 }), wins: [number, number, number, number, boolean][] = [];
  for (const wx of [-3.9, -2.1, 2.1, 3.9]) wins.push([wx, fz, 0, 1, true]);
  for (const s of [-1, 1]) for (const wz of [-1.6, 1.6]) wins.push([s * (W / 2 + 0.005), wz, s * Math.PI / 2, 1, wz < 0 ? true : s > 0]);
  const panes: THREE.BufferGeometry[] = [], dpanes: THREE.BufferGeometry[] = [];
  wins.forEach(([wx, wz, ry, , on], i) => {
    const pg = new THREE.PlaneGeometry(1.0, 1.4); at(pg, wx, fy + 1.55, wz, ry === 0 ? Math.PI : ry); (on ? panes : dpanes).push(pg);
    const fr = new Boxes(1), c = Math.cos(ry), sn = Math.sin(ry), off = (dx: number, dz: number) => [wx + dx * c + dz * sn, wz - dx * sn + dz * c];
    for (const [dx, y, w, h] of [[0, 0.78, 1.18, 0.09], [0, 2.32, 1.18, 0.09], [-0.55, 0.85, 0.08, 1.45], [0.55, 0.85, 0.08, 1.45], [0, 0.85, 0.04, 1.45], [0, 1.55, 1.0, 0.04]] as number[][]) {
      const [px, pz2] = off(dx, -0.03); fr.add(ry === 0 ? w : 0.06, h, ry === 0 ? 0.06 : w, px, fy + y - 0.78 + 0.78, pz2);
    }
    const [sx2, sz2] = off(0, -0.08); fr.add(ry === 0 ? 1.3 : 0.16, 0.06, ry === 0 ? 0.16 : 1.3, sx2, fy + 0.8, sz2);
    tr.geos.push(...fr.geos); void i;
  });
  g.add(meshOf(mergeGeometries(panes), lit(windowTex(o.seed)), false), meshOf(mergeGeometries(dpanes), glass, false));
  const tran = new THREE.PlaneGeometry(0.9, 0.22); at(tran, 0, fy + 2.12 + 0.12, fz - 0.06, Math.PI); g.add(meshOf(tran, lit(windowTex(o.seed + 5)), false));
  // chimney
  const ch = new Boxes(1); ch.add(0.7, 3.2, 0.7, W / 2 - 1.6, fy + wh + 0.2, 1.4); ch.add(0.82, 0.12, 0.82, W / 2 - 1.6, fy + wh + 3.4, 1.4); g.add(ch.mesh(pbr("#8a4a36", { rough: 0.85 })));
  // porch lamp (warm practical) beside the door + porch dressing
  const lamp = new Boxes(1); lamp.add(0.16, 0.26, 0.16, 0.85, fy + 1.85, fz - 0.12); g.add(lamp.mesh(new THREE.MeshStandardMaterial({ color: "#ffe2a8", emissive: "#ffc070", emissiveIntensity: 4, roughness: 0.3 }), false));
  tr.add(0.2, 0.05, 0.2, 0.85, fy + 2.11, fz - 0.12).add(0.04, 0.12, 0.1, 0.85, fy + 1.95, fz - 0.03);
  const pl = new THREE.PointLight("#ffb466", 7, 16, 2); pl.position.set(0.85, fy + 1.95, fz - 0.6); pl.userData.porchLamp = true; g.add(pl);
  const bench = new Boxes(0.8, "long"); bench.add(1.6, 0.06, 0.45, -3.0, fy + 0.42, -D / 2 - 0.45).add(1.6, 0.45, 0.06, -3.0, fy + 0.45, -D / 2 - 0.22);
  for (const s of [-1, 1]) bench.add(0.06, 0.42, 0.4, -3.0 + s * 0.72, fy, -D / 2 - 0.45);
  g.add(bench.mesh(wood));
  const pots = new Boxes(1); for (const px of [-1.4, 1.4]) pots.add(0.34, 0.36, 0.34, px, fy, -D / 2 - pd + 0.45); g.add(pots.mesh(pbr("#a8563a", { rough: 0.8 })));
  g.add(meshOf(mergeGeometries(tr.geos), trim));
  return { group: g, potsAt: [new V(x - 1.4, fy + 0.36, z - D / 2 - pd + 0.45), new V(x + 1.4, fy + 0.36, z - D / 2 - pd + 0.45)] };
}
function buildBarn(R: THREE.Group, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = 0.15; R.add(g);
  const W = 12, D = 16, h = 5;
  const boards = photo({ name: "white_planks_clean", tint: "#b8402c", tile: 1, nScale: 1 }, 1, 1), roof = photo({ name: "worn_corrugated_iron", tint: "#9aa0a4", tile: 1, rough: 0.9, metal: 0.3 }, 1, 1);
  const w = new Boxes(1.3); w.add(W, h, D, 0, 0, 0); g.add(w.mesh(boards));
  const gab = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 4, 2.6), new THREE.Vector2(0, 3.4), new THREE.Vector2(-W / 4, 2.6)]), gg: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) { const t = new THREE.ShapeGeometry(gab); t.translate(0, h, s * D / 2); gg.push(t); }
  g.add(meshOf(mergeGeometries(gg), boards));
  const rf = new Boxes(1);
  for (const s of [-1, 1]) { rf.geos.push(at(mbox(Math.hypot(W / 4, 2.6) + 0.3, 0.06, D + 0.6, 1), s * W * 0.375, h + 1.3, 0, 0, 0, -s * Math.atan2(2.6, W / 4)));
    rf.geos.push(at(mbox(Math.hypot(W / 4, 0.8) + 0.3, 0.06, D + 0.6, 1), s * W * 0.125, h + 3.0, 0, 0, 0, -s * Math.atan2(0.8, W / 4))); }
  g.add(rf.mesh(roof));
  const t = new Boxes(1), wt = pbr("#efe9dc", { rough: 0.6 });
  t.add(4.2, 4.0, 0.08, 0, 0, -D / 2 - 0.04);
  g.add(t.mesh(pbr("#8c2e20", { rough: 0.7 })));
  const tx = new Boxes(1); tx.add(4.4, 0.16, 0.1, 0, 3.95, -D / 2 - 0.1).add(0.16, 4.1, 0.1, -2.1, 0, -D / 2 - 0.1).add(0.16, 4.1, 0.1, 2.1, 0, -D / 2 - 0.1).add(0.16, 4.1, 0.1, 0, 0, -D / 2 - 0.1);
  for (const s of [-1, 1]) tx.geos.push(at(mbox(0.14, Math.hypot(2.0, 3.9), 0.08, 1), s * 1.05, 2.0, -D / 2 - 0.12, 0, 0, s * Math.atan2(2.0, 3.9)));
  g.add(tx.mesh(wt));
}
function buildTower(R: THREE.Group, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); R.add(g);
  const steel = pbr("#9aa6b0", { rough: 0.5, metal: 0.5 }), parts: THREE.BufferGeometry[] = [], H = 22;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push(tube([new V(sx * 3.6, 0, sz * 3.6), new V(sx * 2.7, H, sz * 2.7)], [0.22, 0.17], 8, 1, 1));
  for (const y of [6, 12, 18]) { const k = 3.6 - (0.9 * y) / H; for (const [a, b] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]] as number[][][]) parts.push(tube([new V(a[0] * k, y, a[1] * k), new V(b[0] * k, y, b[1] * k)], [0.07, 0.07], 5, 1, 1)); }
  const tank = new THREE.CylinderGeometry(4.2, 4.2, 6, 32, 1); tank.translate(0, H + 3, 0); parts.push(tank);
  const cone = new THREE.ConeGeometry(4.4, 2.4, 32, 1); cone.translate(0, H + 7.2, 0); parts.push(cone);
  const bot = new THREE.SphereGeometry(4.2, 32, 8, 0, TAU, Math.PI / 2, Math.PI / 2); bot.scale(1, 0.35, 1); bot.translate(0, H, 0); parts.push(bot);
  const rail = new THREE.TorusGeometry(4.7, 0.05, 4, 48); rail.rotateX(Math.PI / 2); rail.translate(0, H + 1.0, 0); parts.push(rail);
  const walk = new THREE.CylinderGeometry(4.75, 4.75, 0.1, 32, 1, true); walk.translate(0, H - 0.05, 0); parts.push(walk);
  g.add(meshOf(mergeGeometries(parts.map((p) => { const q = p.index ? p.toNonIndexed() : p; if (q.attributes.uv) q.deleteAttribute("uv"); return q; })), steel, false));
}
function buildPoles(R: THREE.Group) {
  const wood = pbr("#5e4a3a", { rough: 0.9 }), parts: THREE.BufferGeometry[] = [], wires: THREE.BufferGeometry[] = [], xs = [-105, -75, -45, -15, 15, 45, 75, 105], zP = 13.6, top = 8.6;
  for (const x of xs) { const p = new THREE.CylinderGeometry(0.11, 0.15, top + 1.2, 8); p.translate(x, (top + 1.2) / 2 - 1.2, zP); parts.push(p.toNonIndexed());
    const a = mbox(0.1, 0.1, 2.2, 1); at(a, x, top - 0.6, zP); parts.push(a.toNonIndexed()); }
  for (let i = 0; i + 1 < xs.length; i++) for (const dz of [-0.95, 0.95, 0]) {
    const a = new V(xs[i], top - (dz === 0 ? 0.0 : 0.5), zP + dz), b = new V(xs[i + 1], a.y, zP + dz), pts: V3[] = [];
    for (let k = 0; k <= 12; k++) { const u = k / 12, v = a.clone().lerp(b, u); v.y -= 0.9 * 4 * u * (1 - u); pts.push(v); }
    const w = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 4); w.deleteAttribute("uv"); wires.push(w.toNonIndexed());
  }
  parts.forEach((p) => p.deleteAttribute("uv"));
  R.add(meshOf(mergeGeometries(parts), wood, false), meshOf(mergeGeometries(wires), pbr("#1e1c1a", { rough: 0.6 }), false));
}
function buildMailbox(R: THREE.Group, x: number, z: number, col: string) {
  const p = new Boxes(1); p.add(0.1, 1.05, 0.1, x, 0, z).add(0.24, 0.05, 0.5, x, 1.05, z);
  R.add(p.mesh(pbr("#6a5644", { rough: 0.9 })));
  const b = new THREE.CylinderGeometry(0.11, 0.11, 0.48, 16, 1, false, 0, Math.PI); b.rotateX(Math.PI / 2); b.rotateZ(Math.PI / 2); b.translate(x, 1.1, z);
  const s = mbox(0.22, 0.1, 0.48, 1); at(s, x, 1.1, z); s.deleteAttribute("uv"); b.deleteAttribute("uv");
  R.add(meshOf(mergeGeometries([b.toNonIndexed(), s.toNonIndexed()]), pbr(col, { rough: 0.4, metal: 0.3 })));
}

// ---------------- background trees (windbreaks, treelines, shade oaks): merged, low detail ----------------
function buildBackTrees(R: THREE.Group, M: Mats) {
  const can: THREE.BufferGeometry[] = [], wood: THREE.BufferGeometry[] = [], r = rng(901), m4 = new THREE.Matrix4();
  const tree = (x: number, z: number, kind: "pine" | "oak" | "round", s: number, detail: number) => {
    const sd = Math.floor(r() * 1e6), q = rng(sd), ry = q() * TAU;
    let base: number, top: number, Rh: number;
    if (kind === "pine") { top = (13 + q() * 5) * s; base = top * (0.5 + q() * 0.12); Rh = (2.6 + q() * 1.0) * s; }
    else if (kind === "oak") { top = (10 + q() * 3) * s; base = 2.6 * s; Rh = (6 + q() * 2) * s; }
    else { top = (8 + q() * 4) * s; base = 1.8 * s; Rh = (3 + q() * 1.2) * s; }
    const sh = makeShape(sd, base, top, Rh, { side: kind === "pine" ? 5 : 7, lower: kind === "pine" ? 3 : 5, tops: kind === "pine" ? 2 : 4, amp: 0.08, yu: base + Rh * 0.25 });
    const tint = new THREE.Color(kind === "pine" ? "#4a6a3a" : kind === "oak" ? "#5a7a40" : "#557a3e").multiplyScalar(0.62 + q() * 0.22);
    m4.makeRotationY(ry).setPosition(x, 0, z);
    const cg = canopyGeo(sh, detail, 1.6 * s, tint, m4).geo; can.push(cg);
    const tw = kind === "pine" ? 0.22 * s : kind === "oak" ? 0.45 * s : 0.25 * s;
    const tp = [new V(0, -0.2, 0), new V((q() - 0.5) * 0.4, base * 0.5, (q() - 0.5) * 0.4), new V((q() - 0.5) * 0.6, base + (top - base) * 0.4, (q() - 0.5) * 0.6)];
    const tg = tube(tp, [tw * 1.2, tw, tw * 0.6], 6, 0.9, 1); tg.applyMatrix4(m4); wood.push(tg);
    if (kind === "oak") for (let i = 0; i < 4; i++) { const a = q() * TAU, L = Rh * 0.6; const lg = tube([new V(0, base * 0.9, 0), new V(Math.cos(a) * L * 0.5, base + 1.0, Math.sin(a) * L * 0.5), new V(Math.cos(a) * L, base + 2.2, Math.sin(a) * L)], [tw * 0.55, tw * 0.4, tw * 0.2], 5, 0.9, 1); lg.applyMatrix4(m4); wood.push(lg); }
  };
  // windbreak behind the groves (z -48..-62)
  for (let x = -150; x <= 150; x += 7 + r() * 2) { const far = Math.abs(x) > 70; tree(x + (r() - 0.5) * 2, -50.5 + (r() - 0.5) * 2.5, r() < 0.7 ? "pine" : "round", 1, far ? 2 : 3); }
  for (let x = -146; x <= 150; x += 8 + r() * 3) tree(x, -58 + (r() - 0.5) * 3, r() < 0.6 ? "pine" : "round", 1.1, 2);
  // side treelines
  for (const sx of [-1, 1]) for (let zz = -44; zz <= 1; zz += 6.5 + r() * 2) tree(sx * (51 + r() * 3), zz, r() < 0.5 ? "round" : "pine", 0.9, 3);
  // behind the houses
  for (let x = -160; x <= 160; x += 9 + r() * 4) tree(x, 66 + r() * 14, r() < 0.5 ? "oak" : r() < 0.5 ? "pine" : "round", 0.9 + r() * 0.3, 2);
  // shade oaks by the farmhouses and in the fields
  for (const [x, z, s] of [[-39, 29, 1], [-11, 35, 0.9], [38, 31, 1], [12, 36, 0.85], [-70, 14, 1.1], [72, 20, 1.0], [-58, 58, 1.1]] as number[][]) tree(x, z, "oak", s, 4);
  R.add(meshOf(mergeGeometries(can), M.bgLeaf, false), meshOf(mergeGeometries(wood), M.bark, false));
}

// ---------------- the hero orange's ice shell, split into curved shards ----------------
const HERO_R = 0.0445, HERO_T = 0.0115; // shell inner radius, thickness at ice = 1
function heroShellDeform(d: V3, r: number) { const k = 1 + 0.05 * (fbm(d.x * 2.1 + 5, d.y * 2.1, d.z * 2.1, 2) - 0.5); const p = new V(d.x * r * k, d.y * r * 0.93 * k, d.z * r * k); p.y -= 0.016 * Math.pow(Math.max(-d.y, 0), 6) * (r / (HERO_R + HERO_T)); return p; }
function heroShell(nShards: number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 11); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g);
  const P = g.attributes.position as THREE.BufferAttribute, idx = g.index!.array, nv = P.count, dirs: V3[] = [];
  for (let i = 0; i < nv; i++) dirs.push(new V().fromBufferAttribute(P, i).normalize());
  const build = (r: number) => { const q = new THREE.BufferGeometry(), a = new Float32Array(nv * 3); dirs.forEach((d, i) => { const p = heroShellDeform(d, r); a.set([p.x, p.y, p.z], i * 3); }); q.setAttribute("position", new THREE.BufferAttribute(a, 3)); q.setIndex(Array.from(idx)); q.computeVertexNormals(); return q; };
  const outer = build(HERO_R + HERO_T), inner = build(HERO_R);
  const whole = outer.clone();
  // regions: nearest of n seed directions, warped by noise so the cracks wander
  const r = rng(31), seeds: V3[] = [new V(0.15, 1, 0.1).normalize()];
  for (let i = 1; i < nShards; i++) { const a = (i / (nShards - 1)) * TAU + r() * 0.4; seeds.push(new V(Math.cos(a), -0.28 + r() * 0.2, Math.sin(a)).normalize()); }
  const reg = new Int32Array(idx.length / 3), c = new V();
  for (let t = 0; t < reg.length; t++) {
    c.set(0, 0, 0).add(dirs[idx[t * 3]]).add(dirs[idx[t * 3 + 1]]).add(dirs[idx[t * 3 + 2]]).normalize();
    let best = -1e9, bi = 0; seeds.forEach((s, k) => { const v = c.dot(s) + 0.22 * (fbm(c.x * 3.1 + k * 7, c.y * 3.1, c.z * 3.1, 2) - 0.5); if (v > best) { best = v; bi = k; } }); reg[t] = bi;
  }
  const edges = new Map<number, number[]>(), ek = (a: number, b: number) => Math.min(a, b) * nv + Math.max(a, b);
  for (let t = 0; t < reg.length; t++) for (let e = 0; e < 3; e++) { const k = ek(idx[t * 3 + e], idx[t * 3 + ((e + 1) % 3)]); const l = edges.get(k); if (l) l.push(t); else edges.set(k, [t]); }
  const OP = outer.attributes.position, ON = outer.attributes.normal, IP = inner.attributes.position, IN = inner.attributes.normal;
  const shards: { geo: THREE.BufferGeometry; c: V3; seed: number }[] = [];
  for (let k = 0; k < nShards; k++) {
    const pos: number[] = [], nor: number[] = [];
    const push = (A: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, NA: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, flip: number) => { pos.push(A.getX(i), A.getY(i), A.getZ(i)); nor.push(NA.getX(i) * flip, NA.getY(i) * flip, NA.getZ(i) * flip); };
    for (let t = 0; t < reg.length; t++) {
      if (reg[t] !== k) continue; const a = idx[t * 3], b = idx[t * 3 + 1], cc = idx[t * 3 + 2];
      push(OP, ON, a, 1); push(OP, ON, b, 1); push(OP, ON, cc, 1);
      push(IP, IN, a, -1); push(IP, IN, cc, -1); push(IP, IN, b, -1);
      for (let e = 0; e < 3; e++) {
        const i0 = idx[t * 3 + e], i1 = idx[t * 3 + ((e + 1) % 3)], other = edges.get(ek(i0, i1))!.find((o) => o !== t);
        if (other !== undefined && reg[other] === k) continue;
        const o0 = new V().fromBufferAttribute(OP, i0), o1 = new V().fromBufferAttribute(OP, i1), n0 = new V().fromBufferAttribute(IP, i0), n1 = new V().fromBufferAttribute(IP, i1);
        const fn = new V().crossVectors(o1.clone().sub(o0), n0.clone().sub(o0)).normalize();
        for (const q of [o0, o1, n1, o0, n1, n0]) { pos.push(q.x, q.y, q.z); nor.push(fn.x, fn.y, fn.z); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.computeBoundingBox(); const cen = geo.boundingBox!.getCenter(new V()); geo.translate(-cen.x, -cen.y, -cen.z);
    shards.push({ geo, c: cen, seed: r() });
  }
  return { whole, shards };
}

// ---------------- a modelled citrus leaf (base at origin, axis +z, upper face +y) ----------------
function leafGeo(L: number, W: number, fold: number, droop: number) {
  const nS = 8, nT = 4, pos: number[] = [], uv: number[] = [], I: number[] = [];
  for (let i = 0; i <= nS; i++) { const s = i / nS, w = W * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.85);
    for (let j = 0; j <= nT; j++) { const t = (j / nT) * 2 - 1; pos.push(t * w, fold * Math.abs(t) * w - droop * s * s * L, s * L); uv.push(t * 0.5 + 0.5, s); } }
  for (let i = 0; i < nS; i++) for (let j = 0; j < nT; j++) { const a = i * (nT + 1) + j, b = a + 1, c = a + nT + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** place a leaf: base p, axis dir, upper face toward up */
function leafAt(L: number, W: number, p: V3, dir: V3, up: V3, fold: number, droop: number) {
  const z = dir.clone().normalize(), y = up.clone().sub(z.clone().multiplyScalar(up.dot(z))).normalize(), x = new V().crossVectors(y, z);
  const g = leafGeo(L, W, fold, droop); g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(p)); return g;
}

// =====================================================================================================================
export function buildGrove(): Grove {
  const root = new THREE.Group(); root.name = "grove";
  const M = materials();
  const trees: { p: V3; farmer: boolean }[] = [];
  const HP = new V(...GROVE.heroOrange), HT = new V(...GROVE.hero);
  const geoOrHi = [0, 1, 2].map((i) => orangeGeo(28, 20, 11 + i * 17)), geoOrLo = orangeGeo(12, 8, 5, 0.02), calHi = calyxGeo(true);
  const shellHi = new THREE.SphereGeometry(0.06, 22, 16), shellLo = new THREE.SphereGeometry(0.06, 12, 8);
  const icHi = icicleGeo(6, 4), icLo = icicleGeo(4, 2);
  const shells: THREE.InstancedMesh[] = [], icicles: THREE.InstancedMesh[] = [];
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UP = new V(0, 1, 0);

  buildGround(root);
  buildFence(root);

  for (const farmer of [true, false]) for (const x of farmer ? GROVE.rowsF : GROVE.rowsN) {
    const canG: THREE.BufferGeometry[] = [], woodG: THREE.BufferGeometry[] = [];
    const fruit: { hi: boolean; m: THREE.Matrix4; c: THREE.Color }[] = [];
    const ice: { hi: boolean; p: V3; len: number; rad: number; on: number; tilt: number; az: number }[] = [];
    for (const z of GROVE.trees) {
      const hero = x === GROVE.hero[0] && z === GROVE.hero[2], hi = Math.abs(x) === 4 || (z === 4 && Math.abs(x) <= 10);
      const seed = ((x + 100) * 7919 + (z + 100) * 104729) >>> 0, r = rng(seed);
      const H = hero ? 3.95 : 3.6 + r() * 0.6, W = hero ? 3.05 : 3.3 + r() * 0.45, ry = hero ? 0 : r() * TAU;
      const s = makeShape(seed, 0.42 + r() * 0.1, H, W / 2);
      const tp = new V(x, 0, z); trees.push({ p: tp.clone(), farmer });
      if (hero) { // pull the crown in a little where the hero orange hangs so it sits right at the surface
        const local = HP.clone().sub(HT), d = local.clone().setY(local.y - s.yc).normalize(), p = new V(); surf(s, d, p);
        const want = local.clone().setY(local.y - s.yc).length() - 0.03, have = p.clone().setY(p.y - s.yc).length();
        if (have > want) s.dent = { d, k: 1 - want / have, w: 0.06 };
      }
      const tm = new THREE.Matrix4().makeRotationY(ry).setPosition(tp);
      const tint = new THREE.Color(farmer ? "#3c8a2e" : "#3a842e").multiplyScalar(0.92 + r() * 0.16); tint.offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.08, 0);
      const cn = canopyGeo(s, hi ? 12 : 7, 0.8, tint, tm); canG.push(cn.geo);
      const wd = citrusWood(seed, s, hi); wd.geo.applyMatrix4(tm); woodG.push(wd.geo);
      // fruit: 8-14 per tree, spread out over the outer canopy
      const n = 8 + Math.floor(r() * 7), dirv = new V(), p = new V(), placed: V3[] = [];
      for (let tries = 0; placed.length < n && tries < 500; tries++) {
        const yy = -0.5 + 1.05 * (r() + r()) / 2, a = r() * TAU, cc = Math.sqrt(1 - yy * yy); dirv.set(Math.cos(a) * cc, yy, Math.sin(a) * cc);
        if (surf(s, dirv, p) > -0.1 || p.y < 0.8) continue;
        const rad = p.clone().setY(p.y - s.yc).normalize(), pos = p.clone().addScaledVector(rad, -0.024).applyMatrix4(tm);
        if (placed.some((o) => o.distanceTo(pos) < 0.6) || (hero && pos.distanceTo(HP) < 0.5)) continue;
        placed.push(pos);
        const sc = 0.9 + r() * 0.2, inw = rad.clone().transformDirection(tm).setY(0).multiplyScalar(-0.35), axis = UP.clone().add(inw).add(new V((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25)).normalize();
        q4.setFromUnitVectors(UP, axis).multiply(new THREE.Quaternion().setFromAxisAngle(UP, r() * TAU));
        const col = new THREE.Color(1, 0.9 + r() * 0.2, 0.85 + r() * 0.3).multiplyScalar(0.94 + r() * 0.12);
        fruit.push({ hi, m: new THREE.Matrix4().compose(pos, q4.clone(), new V(sc, sc, sc)), c: col });
        if (farmer && r() < 0.8) ice.push({ hi, p: pos.clone().add(new V(0, -OR * 0.9 * sc - 0.012, 0)), len: 0.035 + r() * 0.07, rad: 0.0045 + r() * 0.003, on: 0.3 + r() * 0.25, tilt: 0, az: 0 });
      }
      if (!farmer) continue;
      // icicles: canopy skirt and sides (random points on random faces, never a lattice), branches
      const roots: V3[] = [], tri = cn.index, NT = tri.length / 3, A = new V(), B = new V(), C = new V(), nn = new V();
      const pick = (want: number, test: (ny: number, rho: number, lift: number) => boolean, len: [number, number], rad: [number, number], on: [number, number]) => {
        for (let k = 0, got = 0; got < want && k < want * 40; k++) {
          const t = Math.floor(r() * NT), i0 = tri[t * 3], i1 = tri[t * 3 + 1], i2 = tri[t * 3 + 2];
          nn.set(cn.N[i0 * 3] + cn.N[i1 * 3] + cn.N[i2 * 3], cn.N[i0 * 3 + 1] + cn.N[i1 * 3 + 1] + cn.N[i2 * 3 + 1], cn.N[i0 * 3 + 2] + cn.N[i1 * 3 + 2] + cn.N[i2 * 3 + 2]).normalize();
          A.fromArray(cn.P, i0 * 3); B.fromArray(cn.P, i1 * 3); C.fromArray(cn.P, i2 * 3);
          let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
          const pt = A.clone().addScaledVector(B.clone().sub(A), u).addScaledVector(C.clone().sub(A), v), rho = Math.hypot(pt.x - x, pt.z - z);
          if (!test(nn.y, rho, Math.max(cn.lift[i0], cn.lift[i1], cn.lift[i2]))) continue;
          pt.addScaledVector(nn, -0.03);
          if (roots.some((o) => o.distanceTo(pt) < 0.09)) continue;
          roots.push(pt); got++;
          const L = len[0] + Math.pow(r(), 1.6) * (len[1] - len[0]);
          ice.push({ hi, p: pt, len: L, rad: Math.max(0.004, L * (rad[0] + r() * (rad[1] - rad[0]))), on: on[0] + r() * (on[1] - on[0]), tilt: (r() - 0.5) * 0.12, az: r() * TAU });
        }
      };
      const sk = hi ? 1 : 0.45;
      pick(Math.round(30 * sk), (ny, rho, lift) => ny < -0.25 && rho > W * 0.32 && lift < 0.05, [0.1, 0.42], [0.06, 0.09], [0, 0.4]);
      pick(Math.round(34 * sk), (ny) => ny >= -0.25 && ny < 0.35, [0.04, 0.17], [0.07, 0.1], [0.05, 0.5]);
      pick(Math.round(8 * sk), (ny, rho, lift) => lift > 0.02 && rho < W * 0.38, [0.06, 0.2], [0.06, 0.09], [0.1, 0.5]);
      for (const sg of wd.segs) for (let k = 0; k < (hi ? 2 : 1); k++) {
        const pt = sg.a.clone().lerp(sg.b, 0.25 + r() * 0.6).applyMatrix4(tm).add(new V(0, -sg.r * 0.8, 0)), L = 0.05 + r() * 0.16;
        if (roots.some((o) => o.distanceTo(pt) < 0.08)) continue; roots.push(pt);
        ice.push({ hi, p: pt, len: L, rad: Math.max(0.004, L * 0.08), on: 0.1 + r() * 0.45, tilt: (r() - 0.5) * 0.1, az: r() * TAU });
      }
    }
    const can = meshOf(mergeGeometries(canG), farmer ? M.canopyF : M.canopyN); can.name = `canopy ${x}`; root.add(can);
    root.add(meshOf(mergeGeometries(woodG), M.bark));
    // fruit, calyxes, ice shells (instanced per row and LOD)
    for (const hi of [true, false]) {
      const list = fruit.filter((f) => f.hi === hi); if (!list.length) continue;
      const groups = hi ? [0, 1, 2].map((k) => list.filter((_, i) => i % 3 === k)) : [list];
      groups.forEach((L, k) => {
        if (!L.length) return;
        const im = new THREE.InstancedMesh(hi ? geoOrHi[k] : geoOrLo, farmer ? M.orangeF : M.orangeN, L.length);
        L.forEach((f, i) => { im.setMatrixAt(i, f.m); im.setColorAt(i, f.c); }); im.castShadow = hi; im.receiveShadow = true; im.computeBoundingSphere(); root.add(im);
      });
      if (hi) { const cl = new THREE.InstancedMesh(calHi, M.calyx, list.length); list.forEach((f, i) => cl.setMatrixAt(i, f.m)); cl.computeBoundingSphere(); root.add(cl); }
      if (farmer) {
        const sm = new THREE.InstancedMesh(hi ? shellHi : shellLo, M.shell, list.length); list.forEach((f, i) => sm.setMatrixAt(i, f.m));
        sm.computeBoundingSphere(); sm.castShadow = false; sm.visible = false; sm.renderOrder = 2; shells.push(sm); root.add(sm);
      }
    }
    if (farmer) for (const hi of [true, false]) {
      const list = ice.filter((c) => c.hi === hi); if (!list.length) continue;
      const im = new THREE.InstancedMesh(hi ? icHi : icLo, M.icicle, list.length), on = new Float32Array(list.length);
      list.forEach((c, i) => { q4.setFromEuler(new THREE.Euler(c.tilt, c.az, c.tilt * 0.7, "YXZ")); m4.compose(c.p, q4, new V(c.rad, c.len, c.rad)); im.setMatrixAt(i, m4); on[i] = c.on; });
      im.geometry = im.geometry.clone(); im.geometry.setAttribute("aOn", new THREE.InstancedBufferAttribute(on, 1));
      im.computeBoundingSphere(); im.castShadow = false; im.visible = false; im.renderOrder = 3; icicles.push(im); root.add(im);
    }
  }

  // ---------------- the hero orange ----------------
  const heroG = new THREE.Group(); heroG.name = "hero-orange"; heroG.position.copy(HP); root.add(heroG);
  const heroGeo = orangeGeo(64, 48, 3, 0.03);
  const heroMat = M.orangeF.clone(); heroMat.clearcoat = 0.7; heroMat.clearcoatRoughness = 0.14; heroMat.normalScale.set(0.1, 0.1);
  const tilt = new THREE.Quaternion().setFromUnitVectors(UP, new V(-0.22, 1, -0.2).normalize());
  const heroOr = meshOf(heroGeo, heroMat); heroOr.scale.setScalar(1.06); heroOr.quaternion.copy(tilt); heroG.add(heroOr);
  const cal = meshOf(calyxGeo(true), M.calyx); cal.scale.setScalar(1.06); cal.quaternion.copy(tilt); heroG.add(cal);
  // twig from inside the crown to the stem, with modelled leaves around the fruit (none in front of it)
  const stemTop = new V(0, OR * 0.9 * 1.06 + 0.006, 0).applyQuaternion(tilt);
  const twigPts = [new V(-0.24, 0.3, -0.22), new V(-0.13, 0.17, -0.1), new V(-0.05, 0.085, -0.035), stemTop.clone().add(new V(0, 0.004, 0))].map((v) => v.add(HP));
  const twig = tube(twigPts, [0.0075, 0.006, 0.0042, 0.0028], 7, 0.3, 4);
  const leafGs: THREE.BufferGeometry[] = [], hr = rng(555), heroIce: { p: V3; len: number; rad: number; on: number }[] = [];
  const out = new V(0.7, 0, 0.7).normalize();
  const leafSpots: [number, V3, V3, number][] = [ // twig t, direction, up hint, size
    [0.15, new V(-0.2, 0.5, 0.9), new V(0.3, 1, -0.2), 1.0], [0.25, new V(0.9, 0.45, -0.25), new V(-0.3, 1, 0.2), 1.05], [0.38, new V(0.1, 0.75, 0.75), new V(0, 0.6, -1), 0.95],
    [0.48, new V(-0.85, 0.2, 0.55), new V(0.2, 1, 0.1), 1.0], [0.58, new V(0.95, 0.1, 0.05), new V(-0.1, 1, 0.1), 0.92], [0.68, new V(0.35, 0.95, -0.2), new V(-0.4, 0.3, 1), 0.9],
    [0.78, new V(-0.4, 0.6, -0.7), new V(0.5, 1, 0), 0.88], [0.86, new V(0.85, 0.35, 0.45), new V(-0.4, 1, 0), 0.82], [0.9, new V(-0.6, 0.15, 0.85), new V(0.3, 1, 0.2), 0.8],
  ];
  const tc = new THREE.CatmullRomCurve3(twigPts);
  for (const [t, d, up, s] of leafSpots) {
    const p = tc.getPoint(t), L = (0.085 + hr() * 0.025) * s, Wd = L * 0.42;
    leafGs.push(leafAt(L, Wd, p, d, up, 0.22, 0.25));
    const tip = p.clone().addScaledVector(d.clone().normalize(), L * 0.95); tip.y -= 0.25 * L;
    if (d.y < 0.5) heroIce.push({ p: tip, len: 0.03 + hr() * 0.05, rad: 0.0035 + hr() * 0.002, on: 0.15 + hr() * 0.3 });
  }
  // leaves lying on the crown around the fruit (behind and beside it) for the macro background
  const hs = makeShape(((GROVE.hero[0] + 100) * 7919 + (GROVE.hero[2] + 100) * 104729) >>> 0, 0.5, 3.95, 1.525);
  void hs;
  for (let i = 0, got = 0; got < 34 && i < 400; i++) {
    const a = Math.atan2(out.z, out.x) + (hr() - 0.5) * 1.3, e = (hr() - 0.45) * 0.9, dd = new V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    const dist = 1.36 + hr() * 0.08, p = HT.clone().add(new V(dd.x * dist, 1.55 + dd.y * 1.1, dd.z * dist));
    const toCam = p.clone().sub(HP); if (toCam.length() < 0.09 || toCam.length() > 0.65) continue;
    if (toCam.clone().normalize().dot(out) > 0.55 && toCam.length() < 0.25) continue;
    const nrm = new V(dd.x, 0.25, dd.z).normalize(), dir = nrm.clone().multiplyScalar(0.5).add(new V((hr() - 0.5), -0.4 - hr() * 0.4, (hr() - 0.5))).normalize();
    const L = 0.075 + hr() * 0.035; leafGs.push(leafAt(L, L * 0.42, p.clone().addScaledVector(nrm, -0.02), dir, nrm, 0.18 + hr() * 0.15, 0.2)); got++;
    if (hr() < 0.45) { const tip = p.clone().addScaledVector(dir, L * 0.9); tip.y -= 0.02; heroIce.push({ p: tip, len: 0.025 + hr() * 0.06, rad: 0.003 + hr() * 0.002, on: hr() * 0.45 }); }
  }
  root.add(meshOf(twig, M.bark), meshOf(mergeGeometries(leafGs), M.leafCard));
  {
    const im = new THREE.InstancedMesh(icHi, M.icicle, heroIce.length), on = new Float32Array(heroIce.length);
    heroIce.forEach((c, i) => { m4.compose(c.p, q4.identity(), new V(c.rad, c.len, c.rad)); im.setMatrixAt(i, m4); on[i] = c.on; });
    im.geometry = im.geometry.clone(); im.geometry.setAttribute("aOn", new THREE.InstancedBufferAttribute(on, 1)); im.computeBoundingSphere(); im.visible = false; im.renderOrder = 3; icicles.push(im); root.add(im);
  }
  // the shell: one smooth mesh while whole, five shards once cracked, plus the drip icicle under the fruit
  const SH = heroShell(5), shellG = new THREE.Group(); shellG.position.copy(HP); root.add(shellG);
  const whole = new THREE.Mesh(SH.whole, M.iceStatic.clone()); (whole.material as THREE.Material).side = THREE.FrontSide; whole.renderOrder = 2; shellG.add(whole);
  const shardG = SH.shards.map((s) => { const gg = new THREE.Group(), me = new THREE.Mesh(s.geo, M.iceStatic); me.renderOrder = 2; gg.add(me); shellG.add(gg); return gg; });
  const dripGeo = icicleGeo(8, 5); dripGeo.scale(0.0068, 0.085, 0.0068);
  const drip = new THREE.Mesh(dripGeo, M.iceSolid); drip.renderOrder = 3; shellG.add(drip);
  const dripRoot = heroShellDeform(new V(0, -1, 0), HERO_R + HERO_T).add(new V(0, 0.004, 0));
  const bottom = SH.shards.reduce((b, s, i) => (s.c.y < SH.shards[b].c.y ? i : b), 0);
  let iceU = 0, crackU = 0, frostU = 0;
  const applyHero = () => {
    const show = iceU > 0.002, s = (HERO_R + HERO_T * Math.pow(iceU, 0.75)) / (HERO_R + HERO_T);
    whole.visible = show && crackU <= 0.001; whole.scale.setScalar(s);
    const gap = 0.0016 * sstep(0, 0.12, crackU);
    SH.shards.forEach((sd, k) => {
      const g = shardG[k], dir = sd.c.clone().normalize(), delay = k === 0 ? 0 : 0.03 + ((k * 0.37 + sd.seed * 0.5) % 0.2);
      const t = clamp01((crackU - 0.14 - delay) / 0.62), te = 1 - (1 - t) * (1 - t);
      const pop = dir.clone().multiplyScalar(gap + 0.035 * te), fall = 0.5 * 9.8 * Math.pow(t * 0.64, 2);
      g.position.copy(sd.c).multiplyScalar(s).add(pop); g.position.y -= fall;
      const ax = new V().crossVectors(UP, dir); if (ax.lengthSq() < 1e-6) ax.set(1, 0, 0); ax.normalize();
      g.quaternion.setFromAxisAngle(ax, (1.6 + sd.seed) * t * t + 0.4 * te).multiply(new THREE.Quaternion().setFromAxisAngle(UP, sd.seed * 3 * t));
      g.scale.setScalar(s); g.visible = show && crackU > 0.001 && HP.y + g.position.y > 0.04;
      if (k === bottom) { drip.position.copy(dripRoot).multiplyScalar(s).sub(sd.c.clone().multiplyScalar(s)).applyQuaternion(g.quaternion).add(g.position); drip.quaternion.copy(g.quaternion); drip.scale.set(s, sstep(0.25, 1, iceU), s); drip.visible = show && iceU > 0.25 && (crackU <= 0.001 || g.visible); }
    });
  };
  const groundFrost = () => { U.gfrost.value = 0.32 + 0.5 * Math.max(iceU, frostU); };

  // ---------------- houses, barn, tower, poles, mailboxes, background ----------------
  buildHouse(root, GROVE.houseF[0], GROVE.houseF[2], { siding: "#f4ead2", trim: "#fbf8f0", roof: "#c4c8c8", door: "#2f5a3c", ceil: "#a8d4dc", seed: 3 });
  buildHouse(root, GROVE.houseN[0], GROVE.houseN[2], { siding: "#f2d27c", trim: "#fbf6ea", roof: "#b87a5a", door: "#8a2f28", ceil: "#b4dce4", seed: 9 });
  buildBarn(root, -58, 34);
  buildTower(root, -30, -100);
  buildPoles(root);
  buildMailbox(root, -23.9, 12.7, "#3a4a5a"); buildMailbox(root, 26.2, 12.7, "#b23a2c");
  buildBackTrees(root, M);

  root.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && !me.userData.keepShadowFlags) me.receiveShadow = true; });
  return {
    root,
    setIce(u: number) {
      iceU = clamp01(u); U.ice.value = iceU;
      M.canopyF.clearcoat = 0.18 + 0.82 * iceU; M.canopyF.clearcoatRoughness = 0.42 - 0.38 * iceU; M.canopyF.normalScale.setScalar(1 - 0.35 * iceU);
      M.leafCard.clearcoat = 0.45 + 0.55 * iceU; M.leafCard.clearcoatRoughness = 0.25 - 0.22 * iceU;
      M.orangeF.clearcoat = 0.55 + 0.45 * iceU; heroMat.clearcoat = 0.7 + 0.3 * iceU;
      for (const s of shells) s.visible = iceU > 0.002;
      for (const s of icicles) s.visible = iceU > 0.002;
      applyHero(); groundFrost();
    },
    setFrost(u: number) {
      frostU = clamp01(u); U.frost.value = frostU;
      M.canopyN.clearcoat = 0.18 * (1 - frostU); M.canopyN.normalScale.setScalar(1 + 0.6 * frostU);
      M.orangeN.clearcoat = 0.55 * (1 - frostU); M.orangeN.clearcoatRoughness = 0.2 + 0.5 * frostU;
      groundFrost();
    },
    crack(u: number) { crackU = clamp01(u); applyHero(); },
    hero: { orange: heroG, pos: HP.clone() },
    trees,
  };
}
