// character · hats and hair: PAINTED volumes (2-3 tones with a brush edge and a light sheen patch) with a thick ink shell (sheet §7).
// Head coordinates: origin at its centre, +y up, +z the face, unit D. Built once and cloned.
import * as THREE from "three";
import { paintMat, inkMat, INK } from "./paint";
import type { V3 } from "./skeleton";

export type Hat =
  | { t: "straw"; color: string; band: string }
  | { t: "tricorn"; color: string; trim: string };
/** Hair: a cap that reaches `theta` at the front (rad from the crown) with a spiky fringe and covers down to the nape at the back; `tufts` = spikes with volume; `fall` = long lock that drops over one eye.
 *  With `style` the hair is built from LOCKS instead: tapered clumps with volume lying over a dark under-cap, each with its own ink shell,
 *  painted in 2-3 tones with strand strokes and a highlight streak (see makeLockHair). */
export interface Hair {
  color: string; theta: number; amp?: number; spikes?: number; tufts?: number; vol?: number; fall?: { phi: number; width: number; length: number };
  style?: HairStyle;
  dark?: string; light?: string;   // under-tone and highlight streak (derived from color when missing)
  part?: number;                   // the parting's phi (rad, + = the character's left); side-part styles
  sideburns?: number;              // how far down the sideburns reach (theta from the crown, ~1.9-2.2)
  quiff?: number;                  // quiff height (D)
  temple?: number;                 // hairline theta at the temples (default theta + 0.55)
  lift?: number;                   // overall volume scale of the locks (1 = default)
  seed?: number;
}
export type HairStyle = "quiff" | "side" | "slick" | "wild" | "crop" | "tousled";

const cache = new Map<string, THREE.Object3D>();
type P2 = [number, number];
type Mod = (r: number, y: number, phi: number) => P2;

/** Solid of revolution from an (r, y) profile, from the top outwards; the seam is at the back (u = 0.5 at the front). `mod` deforms by angle. */
function lathe(profile: P2[], seg: number, mod?: Mod): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = profile.length, W = seg + 1;
  for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
    const phi = (j / seg) * Math.PI * 2 - Math.PI; let [r, y] = profile[i]; if (mod) [r, y] = mod(r, y, phi);
    pos.push(r * Math.sin(phi), y, r * Math.cos(phi)); uv.push(j / seg, 1 - i / (n - 1));
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * W + j, b = a + W, c = a + 1, d = b + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Profile inflated outwards by T: the ink shell. */
const inflate = (p: P2[], T: number): P2[] => p.map((q, i) => {
  const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
  return [Math.max(0, q[0] - ty * T), q[1] + tx * T] as P2;
});
const painted = (color: string, light: V3, shade: [number, number, number] = [0.74, 0.6, 0.62]) => paintMat({ color, shade, bright: 0.04, rim: 0.1, sheen: 0.5, paint: 1, light, side: THREE.DoubleSide });

const STRAW: P2[] = [[0, 0.4], [0.14, 0.395], [0.27, 0.365], [0.36, 0.3], [0.415, 0.2], [0.43, 0.08], [0.44, 0.045], [0.52, 0.03], [0.66, 0.022], [0.78, 0.034], [0.83, 0.03], [0.8, 0.005], [0.66, -0.008], [0.44, 0.0], [0, 0.0]];
const TRI: P2[] = [[0, 0.25], [0.2, 0.24], [0.33, 0.19], [0.4, 0.08], [0.42, 0.01], [0.5, 0.0], [0.65, 0.0], [0.8, 0.0], [0.85, -0.012], [0.8, -0.028], [0.6, -0.03], [0.42, -0.03], [0, -0.03]];
/** Tricorn: the brim turns up on three sides (front and ±120°) and leaves three points. */
const modTri: Mod = (r, y, phi) => { const b = Math.min(1, Math.max(0, (r - 0.42) / 0.43)), l = 0.5 + 0.5 * Math.cos(3 * phi); return [r <= 0.42 ? r : 0.42 + (r - 0.42) * (1 - 0.42 * l), y + 0.34 * Math.pow(b, 1.3) * l]; };

export function makeHat(o: Hat, light: V3): THREE.Object3D {
  const k = JSON.stringify([o, light]); const y = cache.get(k); if (y) return y.clone();
  const g = new THREE.Group(), inner = inkMat(INK, THREE.BackSide), ink = inkMat(INK);
  if (o.t === "straw") {
    g.add(new THREE.Mesh(lathe(STRAW, 56), painted(o.color, light, [0.8, 0.62, 0.5])), new THREE.Mesh(lathe(inflate(STRAW, 0.04), 56), inner));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.428, 0.445, 0.11, 48, 1, true), painted(o.band, light)); band.position.y = 0.13; g.add(band);
    for (const [yy, rr] of [[0.185, 0.426], [0.075, 0.448]]) { const a = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.012, 6, 56).rotateX(Math.PI / 2), ink); a.position.y = yy; g.add(a); }
    g.position.y = 0.235; g.rotation.x = -0.13;
  } else {
    g.add(new THREE.Mesh(lathe(TRI, 72, modTri), painted(o.color, light, [0.66, 0.6, 0.78])), new THREE.Mesh(lathe(inflate(TRI, 0.04), 72, modTri), inner));
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 72; i++) { const phi = (i / 72) * Math.PI * 2, [r, yy] = modTri(0.845, -0.006, phi); pts.push(new THREE.Vector3(r * Math.sin(phi), yy, r * Math.cos(phi))); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 144, 0.026, 6, true), painted(o.trim, light, [0.8, 0.62, 0.45])));
    g.position.y = 0.225; g.rotation.x = -0.1;
  }
  cache.set(k, g); return g.clone();
}

/** How much "behind" an angle is: 0 at the front and the sides (|phi| ≤ 90°), 1 from ~115° to the nape. Seen from the front nothing changes. */
export function backness(phi: number): number {
  const d = Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi))), x = Math.min(1, Math.max(0, (d - 1.51) / 0.45)); // starts at 86.5°: seen from behind the drop line stays on the far side of the outline
  return 1 - (1 - x) * (1 - x); // starts sharply at 90° (seen from behind no thread of skin is left on the edge) and eases into the nape
}
/** Point on the head ellipsoid; `vol` only swells the crown (it fades towards the equator so the outline does not get fatter). */
function capPoint(R: number, RY: number, theta: number, phi: number, extra: number, vol: number, low?: [number, number, number]): [number, number, number] {
  // low = [t0, t1, e]: below t0-t1 the ink shell thins down to e, so the thin outline of the head does not get fatter
  let ex = extra; if (low) { const k = Math.min(1, Math.max(0, (theta - low[0]) / (low[1] - low[0]))); ex = extra + (low[2] - extra) * k * k * (3 - 2 * k); }
  const x = Math.min(1, Math.max(0, (theta - 1.1) / 0.4)), v = vol * (1 - x * x * (3 - 2 * x)) + ex;
  return [(R + v) * Math.sin(theta) * Math.sin(phi), (RY + v) * Math.cos(theta), (R + v) * Math.sin(theta) * Math.cos(phi)];
}
export interface CapOpts { extra?: number; more?: number; seg?: number; rows?: number; phi0?: number; vTot?: number; vol?: number; low?: [number, number, number] }
/** Cap over the head from the crown down to lim(phi) (rad): used for hair and the bandana, which drop down to the nape at the back.
 *  phi = u·2π + phi0 (0 = the face); v = 1 at the top and 0 at the edge, or 1 − theta/vTot if vTot is given. */
export function capGeo(R: number, RY: number, lim: (phi: number) => number, o: CapOpts = {}): THREE.BufferGeometry {
  const SEG = o.seg ?? 96, ROWS = o.rows ?? 28, W = SEG + 1, ex = o.extra ?? 0, vol = o.vol ?? 0, phi0 = o.phi0 ?? -Math.PI;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= SEG; j++) {
    const phi = (j / SEG) * Math.PI * 2 + phi0, t = ((lim(phi) + (o.more ?? 0)) * i) / ROWS, q = capPoint(R, RY, t, phi, ex, vol, o.low);
    const n = new THREE.Vector3(q[0] / (R * R), q[1] / (RY * RY), q[2] / (R * R)).normalize();
    pos.push(q[0], q[1], q[2]); nor.push(n.x, n.y, n.z); uv.push(j / SEG, o.vTot ? 1 - t / o.vTot : 1 - i / ROWS);
  }
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < SEG; j++) { const a = i * W + j, b = a + W, c = a + 1, d = b + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
/** Ink line of constant thickness along the edge lim(phi) (also where the edge drops almost vertically towards the nape). */
export function edgeGeo(R: number, RY: number, lim: (phi: number) => number, o: { extra?: number; radius: number; vol?: number; n?: number }): THREE.BufferGeometry {
  const n = o.n ?? 240, pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { const phi = (i / n) * Math.PI * 2 - Math.PI; pts.push(new THREE.Vector3(...capPoint(R, RY, lim(phi), phi, o.extra ?? 0, o.vol ?? 0))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), n * 2, o.radius, 6, true);
}

const HAIR_R = 0.513, HAIR_RY = 0.479, HAIR_NAPE = 2.9;
/** Hair: painted cap that leaves the face free at the front (hairline at `theta`, with spikes) and covers the whole head down to the nape at the back;
 *  at 90° half the head shows hair and, with a hat, it peeks out underneath at the back. */
export function makeHair(p: Hair, light: V3): THREE.Object3D {
  if (p.style) return makeLockHair(p, light);
  const k = JSON.stringify([p, light]); const y = cache.get(k); if (y) return y.clone();
  const vol = p.vol ?? 0, g = new THREE.Group();
  const lim = (phi: number) => {
    const s = backness(phi), u = ((((phi / (2 * Math.PI)) * (p.spikes ?? 0)) % 1) + 1) % 1, zig = Math.abs(u * 2 - 1) * 2 - 1;
    let t = p.theta + (p.amp ?? 0) * zig * (1 - s);
    if (p.fall) { let d = Math.abs(phi - p.fall.phi); if (d > Math.PI) d = 2 * Math.PI - d; if (d < p.fall.width) t += p.fall.length * (0.5 + 0.5 * Math.cos((Math.PI * d) / p.fall.width)); }
    return t + (HAIR_NAPE - p.theta) * s;
  };
  // sheenBack: seen from behind, the cap's sheen is the same soft narrow patch that shows from the front (not a huge light patch on the nape)
  const mat = paintMat({ color: p.color, shade: [0.62, 0.64, 0.74], bright: 0.05, rim: 0.1, sheen: 0.45, sheenBack: 1, paint: 1, light, side: THREE.DoubleSide }), inner = inkMat(INK, THREE.BackSide);
  const spikeMat = (phi: number) => paintMat({ color: p.color, shade: [0.62, 0.64, 0.74], bright: 0.05, rim: 0.1, sheen: 0.45 * (1 - 0.6 * backness(phi)), paint: 1, light, side: THREE.DoubleSide }); // the cones do not carry the cap's u
  g.add(new THREE.Mesh(capGeo(HAIR_R, HAIR_RY, lim, { seg: 176, vol }), mat), new THREE.Mesh(capGeo(HAIR_R, HAIR_RY, lim, { seg: 176, vol, extra: 0.04, more: 0.05, low: [1.05, 1.4, 0.008] }), inner));
  g.add(new THREE.Mesh(edgeGeo(HAIR_R, HAIR_RY, (phi) => lim(phi) + 0.023, { extra: 0.004, radius: 0.0145, vol, n: 352 }), inkMat(INK))); // ink line along the hairline
  // short spikes only on the crown (top silhouette), same material as the cap
  const n = p.tufts ?? 0, cone = new THREE.ConeGeometry(0.085, 0.17, 20), coneInk = new THREE.ConeGeometry(0.12, 0.245, 20), Y = new THREE.Vector3(0, 1, 0), R = HAIR_R + vol, RY = HAIR_RY + vol;
  for (let i = 0; i < n; i++) {
    const phi = i === 0 ? 0.5 : -Math.PI + ((i - 0.5) * 2 * Math.PI) / (n - 1) + 0.25 * Math.sin(i * 2.1), theta = i === 0 ? 0.04 : 0.34;
    const q = capPoint(HAIR_R, HAIR_RY, theta, phi, 0, vol), nor = new THREE.Vector3(q[0] / R, q[1] / RY, q[2] / R).normalize(), dir = nor.clone().add(new THREE.Vector3(0, 0.4, 0)).normalize();
    const m = new THREE.Group(); m.position.set(q[0], q[1], q[2]).addScaledVector(dir, 0.045); m.quaternion.setFromUnitVectors(Y, dir); m.scale.setScalar(0.85 + (0.3 * ((i * 5) % 4)) / 3);
    const h = new THREE.Mesh(coneInk, inner); h.position.y = 0.012; m.add(new THREE.Mesh(cone, spikeMat(phi)), h); g.add(m);
  }
  cache.set(k, g); return g.clone();
}

// ======================= lock-built hair =======================
// Hair = a dark under-cap (the scalp is never seen between clumps) + LOCKS: tapered clumps with volume that follow the head,
// each with its own thin ink shell (the ink between clumps reads as hair, not as a cap), painted in 2-3 tones with strand strokes
// along the lock and a light streak across it. A lock is a list of control points [theta, phi, lift] (head coordinates: theta from
// the crown, phi = 0 at the face, + = the character's left; lift in D above the scalp), a half-width w and a half-thickness h.
interface Lock { pts: [number, number, number][]; w: number; h?: number }
const hexRGB = (h: string) => { const c = parseInt(h.slice(1), 16); return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; };
const rgbHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
export const darker = (h: string, f: number) => { const [r, g, b] = hexRGB(h); return rgbHex(r * f, g * f, b * Math.min(1, f * 1.12)); };
export const lighter = (h: string, f: number) => { const [r, g, b] = hexRGB(h); return rgbHex(r + (255 - r) * f, g + (255 - g) * f, b + (255 - b) * f * 0.85); };
const rnd = (s: number, i: number) => { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };

/** Lock texture: u goes around the clump (top at u = 0.25, underside at 0.75), v along it (root at v = 0). */
function lockTex(base: string, dark: string, light: string, seed: number): THREE.Texture {
  const W = 256, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!;
  const Yv = (v: number) => (1 - v) * H;
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, Yv(0), 0, Yv(0.34)); g.addColorStop(0, dark); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);   // dark roots
  const gs = x.createLinearGradient(0, 0, W, 0); gs.addColorStop(0, "rgba(0,0,0,0.18)"); gs.addColorStop(0.25, "rgba(0,0,0,0)"); gs.addColorStop(0.5, "rgba(0,0,0,0.25)"); gs.addColorStop(0.75, "rgba(0,0,0,0.42)"); gs.addColorStop(1, "rgba(0,0,0,0.18)");
  x.globalAlpha = 0.9; x.fillStyle = gs; x.fillRect(0, 0, W, H); x.globalAlpha = 1;   // sides and underside of the clump a little darker
  const taper = (u: number, v0: number, v1: number, w: number, sway: number) => {   // a stroke along the lock, thin at both ends
    const x0 = u * W, ya = Yv(v0), yb = Yv(v1), ym = (ya + yb) / 2;
    x.beginPath(); x.moveTo(x0, ya); x.quadraticCurveTo(x0 + sway + w, ym, x0 + sway * 0.5, yb); x.quadraticCurveTo(x0 + sway - w, ym, x0, ya); x.closePath(); x.fill();
  };
  // strand strokes: long thin dark lines along the lock
  x.fillStyle = dark;
  for (let i = 0; i < 16; i++) { const u = 0.03 + 0.94 * rnd(seed, i), v0 = 0.04 + 0.3 * rnd(seed, i + 40), v1 = Math.min(0.97, v0 + 0.4 + 0.4 * rnd(seed, i + 80)); taper(u, v0, v1, W * (0.006 + 0.006 * rnd(seed, i + 9)), W * 0.03 * (rnd(seed, i + 3) - 0.5)); }
  // highlight streak across the top of the clump: tapered light strokes with ragged ends (a band that breaks into strands)
  x.fillStyle = light;
  for (let i = 0; i < 9; i++) { const u = 0.1 + 0.32 * (i / 8) + 0.02 * (rnd(seed, i + 120) - 0.5), vc = 0.47 + 0.06 * (rnd(seed, i + 140) - 0.5), l = 0.09 + 0.1 * rnd(seed, i + 160); taper(u, vc - l, vc + l, W * (0.018 + 0.012 * rnd(seed, i + 180)), W * 0.02 * (rnd(seed, i + 200) - 0.5)); }
  x.globalAlpha = 0.7; for (let i = 0; i < 5; i++) taper(0.12 + 0.28 * rnd(seed, i + 220), 0.62, 0.8 + 0.12 * rnd(seed, i + 240), W * 0.008, W * 0.02); x.globalAlpha = 1;   // a few light strands towards the tip
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

const LR = 0.513, LRY = 0.479;
const dirOf = (th: number, ph: number) => new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
/** Geometry of one lock (extra > 0 = its ink shell). Root and tip close to a point; the root is round, the tip pointed. */
function lockGeo(L: Lock, extra: number, M = 22, K = 12): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(L.pts.map(([th, ph]) => dirOf(th, ph)), false, "centripetal"), n = L.pts.length, h0 = L.h ?? L.w * 0.36;
  const liftAt = (t: number) => { const f = t * (n - 1), i = Math.min(n - 2, Math.floor(f)), r = f - i; return L.pts[i][2] * (1 - r) + L.pts[i + 1][2] * r; };
  // round root, widest at a quarter, then a long taper to a sharp tip (a clump of hair, not a sausage)
  const prof = (t: number) => Math.pow(Math.sin((Math.min(1, t / 0.12) * Math.PI) / 2), 0.5) * (t < 0.26 ? 1 : Math.pow(Math.max(0, 1 - (t - 0.26) / 0.74), 1.15));
  const C: THREE.Vector3[] = [], N: THREE.Vector3[] = [], WD: number[] = [], HT: number[] = [];
  for (let i = 0; i < M; i++) {
    const t = i / (M - 1), d = curve.getPoint(t).normalize(), S = new THREE.Vector3(LR * d.x, LRY * d.y, LR * d.z), nn = new THREE.Vector3(d.x / LR, d.y / LRY, d.z / LR).normalize();
    const pr = prof(t), wd = L.w * pr + extra, ht = h0 * pr + extra;
    C.push(S.addScaledVector(nn, liftAt(t) + h0 * pr * 0.85)); N.push(nn); WD.push(wd); HT.push(ht);
  }
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < M; i++) {
    const T = C[Math.min(M - 1, i + 1)].clone().sub(C[Math.max(0, i - 1)]).normalize(), B = new THREE.Vector3().crossVectors(T, N[i]).normalize(), Np = new THREE.Vector3().crossVectors(B, T).normalize();
    for (let k = 0; k <= K; k++) { const a = (2 * Math.PI * k) / K, p = C[i].clone().addScaledVector(B, Math.cos(a) * WD[i]).addScaledVector(Np, Math.sin(a) * HT[i]); pos.push(p.x, p.y, p.z); uv.push(k / K, i / (M - 1)); }
  }
  for (let i = 0; i < M - 1; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** The locks of each style. Every style also gets back locks from the crown to the nape and short locks above the ears.
 *  Lock tips reach a little past the under-cap's edge: the hairline is made of points (hair), not one clean edge (a cap). */
function lockLayout(p: Hair): { locks: Lock[]; part?: [number, number][] } {
  const sd = p.seed ?? 3, r = (i: number) => rnd(sd, i), lf = p.lift ?? 1, th = p.theta, tt = p.temple ?? th + 0.5, out: Lock[] = [];
  const L = (pts: [number, number, number][], w: number, h?: number) => out.push({ pts: pts.map(([a, b, c]) => [a, b, c * lf]), w, h });
  // back: a fan from the crown to the nape, only on the back half (locks at the sides reaching below the ears read as a bob)
  const nb = 7;
  for (let i = 0; i < nb; i++) { const ph = Math.PI + (i - (nb - 1) / 2) * 0.36 + 0.08 * (r(i) - 0.5), len = 2.3 + 0.25 * r(i + 30), sw = (i - (nb - 1) / 2) * 0.05;
    L([[0.22, ph - sw, 0.05], [1.1, ph + sw * 0.5, 0.045], [len, ph + sw, 0.01]], 0.2 + 0.03 * r(i + 60), 0.07); }
  // above the ears: hugging the head down to the temple line
  for (const sg of [-1, 1]) { L([[0.5, sg * 1.5, 0.03], [0.95, sg * 1.58, 0.025], [tt + 0.06, sg * 1.62, 0.0]], 0.19, 0.06); L([[0.5, sg * 1.95, 0.035], [1.15, sg * 2.0, 0.03], [1.8, sg * 2.06, 0.0]], 0.2, 0.065); }
  let part: [number, number][] | undefined;
  if (p.style === "side" || p.style === "slick") {
    const pp = p.part ?? 0.55, sg = Math.sign(pp) || 1, lo = p.style === "slick" ? 0.55 : 1;
    part = [[th - 0.06, pp], [0.5, pp + sg * 0.06], [0.22, pp + sg * 0.2]];
    // big side: the front lock sweeps across the forehead to the far temple, the others go over the top and down the far side
    L([[th - 0.06, pp + sg * 0.03, 0.045 * lo], [th - 0.02, pp - sg * 0.5, 0.085 * lo], [th + 0.16, pp - sg * 1.0, 0.055 * lo], [tt + 0.02, pp - sg * 1.42, 0.0]], 0.22, 0.075);
    L([[0.55, pp + sg * 0.05, 0.05 * lo], [0.62, pp - sg * 0.7, 0.08 * lo], [0.95, pp - sg * 1.4, 0.045 * lo], [tt + 0.05, pp - sg * 1.85, 0.0]], 0.21, 0.075);
    L([[0.33, pp + sg * 0.14, 0.05 * lo], [0.48, pp - sg * 1.0, 0.07 * lo], [0.95, pp - sg * 1.95, 0.04 * lo], [1.45, pp - sg * 2.45, 0.0]], 0.21, 0.075);
    // small side: down from the parting to the near temple
    L([[th - 0.05, pp + sg * 0.08, 0.04 * lo], [th + 0.05, pp + sg * 0.48, 0.055 * lo], [tt - 0.02, pp + sg * 0.92, 0.0]], 0.17, 0.065);
    L([[0.45, pp + sg * 0.2, 0.04 * lo], [0.75, pp + sg * 0.8, 0.05 * lo], [tt + 0.06, pp + sg * 1.2, 0.0]], 0.18, 0.065);
  } else if (p.style === "quiff") {
    const q = p.quiff ?? 0.2;
    // the quiff: a big clump brushed up from the forehead that flicks up and back, two smaller ones beside it
    L([[0.3, 0.06, 0.04], [0.62, 0.02, q * 0.4], [th - 0.04, -0.04, q * 0.9], [th - 0.26, -0.12, q * 1.25]], 0.21, 0.08);
    for (const sg of [-1, 1]) L([[0.36, sg * 0.5, 0.04], [0.68, sg * 0.42, q * 0.35], [th + 0.02, sg * 0.36, q * 0.6], [th - 0.14, sg * 0.24, q * 0.85]], 0.17, 0.07);
    // top: from behind the quiff back over the crown
    L([[0.45, 0.0, q * 0.35], [0.2, Math.PI, 0.07], [0.95, Math.PI, 0.045], [1.6, Math.PI, 0.0]], 0.21, 0.075);
    for (const sg of [-1, 1]) L([[0.5, sg * 0.75, q * 0.3], [0.55, sg * 1.5, 0.06], [1.0, sg * 2.2, 0.04], [1.5, sg * 2.6, 0.0]], 0.2, 0.075);
    // sides brushed back from the temples
    for (const sg of [-1, 1]) L([[tt + 0.02, sg * 0.95, 0.0], [tt - 0.2, sg * 1.4, 0.025], [tt - 0.12, sg * 2.0, 0.02], [tt + 0.05, sg * 2.45, 0.0]], 0.17, 0.055);
  } else if (p.style === "wild") {
    // wild and shaggy: clumps from the crown in every direction, high volume, tips flicking out; big tufts over the ears
    const n = 15;
    for (let i = 0; i < n; i++) { const ph = (i / n) * 2 * Math.PI + 0.3 * (r(i + 300) - 0.5), len = (Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))) < 0.9 ? th + 0.3 : 1.3) + 0.25 * r(i + 320), tw = 0.5 * (r(i + 340) - 0.5);
      L([[0.12, ph, 0.07], [len * 0.5, ph + tw * 0.4, 0.11 + 0.04 * r(i + 360)], [len, ph + tw, 0.09 + 0.06 * r(i + 380)], [len + 0.18, ph + tw * 1.4, 0.17 + 0.08 * r(i + 400)]], 0.17 + 0.03 * r(i + 420), 0.07); }
    for (const sg of [-1, 1]) for (let j = 0; j < 3; j++) { const ph = sg * (1.4 + 0.28 * j), a = 1.0 + 0.1 * j;
      L([[a, ph, 0.04], [a + 0.35, ph + sg * 0.05, 0.08], [a + 0.65, ph + sg * 0.12, 0.13 + 0.03 * j]], 0.15, 0.06); }
    for (let i = 0; i < 4; i++) { const ph = -0.75 + 0.5 * i + 0.1 * (r(i + 500) - 0.5); L([[0.2, ph * 0.5, 0.08], [0.15, ph, 0.18], [0.05 + 0.05 * i, ph * 1.3 + 0.3, 0.3 + 0.06 * r(i + 520)]], 0.14, 0.055); }   // a few clumps standing up on top
  } else if (p.style === "crop") {
    // short cropped hair: short clumps from the crown with lifted, pointed tips (spiky)
    const rings: [number, number, number][] = [[0.12, 5, 0.0], [0.45, 9, 0.3], [0.8, 11, 0.1]];
    let q = 0;
    for (const [a, n, off] of rings) for (let i = 0; i < n; i++) { q++; const ph = ((i + off) / n) * 2 * Math.PI, front = Math.max(0, Math.cos(ph)), b = front > 0.5 ? Math.min(a + 0.5, th + 0.1) : a + 0.5;
      L([[a, ph, 0.03], [(a + b) / 2, ph + 0.05, 0.055], [b, ph + 0.1, 0.1 + 0.06 * r(q)]], 0.17, 0.06); }
  } else {   // tousled: medium clumps falling every which way, a fringe of three over the forehead, side clumps flicking out over the ears
    for (const [ph, d] of [[-0.42, 0.14], [-0.04, -0.12], [0.36, 0.16]] as const) L([[0.28, ph * 0.6, 0.07], [th - 0.08, ph, 0.08], [th + 0.24, ph + d, 0.02]], 0.2, 0.072);
    const n = 9;
    for (let i = 0; i < n; i++) { const ph = 0.9 + (i / (n - 1)) * (2 * Math.PI - 1.8), tw = 0.35 * (r(i + 600) - 0.5); L([[0.2, ph * 0.9, 0.07], [0.8, ph + tw * 0.5, 0.085], [1.3 + 0.12 * r(i + 620), ph + tw, 0.07 + 0.05 * r(i + 640)]], 0.19, 0.07); }
    for (const sg of [-1, 1]) L([[0.75, sg * 1.15, 0.05], [1.1, sg * 1.3, 0.06], [1.42, sg * 1.42, 0.1]], 0.15, 0.06);
  }
  if (p.sideburns) for (const sg of [-1, 1]) L([[tt - 0.15, sg * 1.3, 0.008], [(tt + p.sideburns) / 2, sg * 1.37, 0.01], [p.sideburns, sg * 1.4, 0.0]], 0.075, 0.028);
  return { locks: out, part };
}

export function makeLockHair(p: Hair, light: V3): THREE.Object3D {
  const k = JSON.stringify(["lock", p, light]); const y = cache.get(k); if (y) return y.clone();
  const g = new THREE.Group(), dark = p.dark ?? darker(p.color, 0.62), hi = p.light ?? lighter(p.color, 0.45), sd = p.seed ?? 3;
  const th = p.theta - 0.04, tt = (p.temple ?? p.theta + 0.5) - 0.08, sb = p.sideburns ?? 0;   // the under-cap stops a little above the lock tips
  // under-cap: hairline at theta at the front, lower at the temples, a dip for the sideburns, down to the nape behind
  const lim = (phi: number) => {
    const a = Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi))), side = Math.min(1, Math.max(0, (a - 0.35) / 0.9)), e = side * side * (3 - 2 * side);
    let t = th + (tt - th) * e; if (sb) { const d = Math.abs(a - 1.38); if (d < 0.14) t += (sb - 0.05 - t) * (0.5 + 0.5 * Math.cos((Math.PI * d) / 0.14)); }
    return t + (HAIR_NAPE - t) * backness(phi);
  };
  const capMat = paintMat({ color: dark, shade: [0.7, 0.68, 0.8], bright: 0.03, rim: 0.06, paint: 1, light, side: THREE.DoubleSide }), inner = inkMat(INK, THREE.BackSide);
  g.add(new THREE.Mesh(capGeo(HAIR_R - 0.004, HAIR_RY - 0.004, lim, { seg: 160 }), capMat), new THREE.Mesh(capGeo(HAIR_R, HAIR_RY, lim, { seg: 160, extra: 0.03, more: 0.04, low: [1.05, 1.4, 0.006] }), inner));
  g.add(new THREE.Mesh(edgeGeo(HAIR_R, HAIR_RY, (phi) => lim(phi) + 0.01, { extra: 0.0, radius: 0.009, n: 320 }), inkMat(INK)));
  const mat = paintMat({ map: lockTex(p.color, dark, hi, sd), shade: [0.66, 0.64, 0.78], bright: 0.07, rim: 0.14, sheen: p.style === "slick" ? 0.55 : 0.35, paint: 1, light });
  const { locks, part } = lockLayout(p);
  for (const L of locks) g.add(new THREE.Mesh(lockGeo(L, 0), mat), new THREE.Mesh(lockGeo(L, 0.017), inner));
  if (part) {   // the parting: an ink line on the scalp between the two sides
    const pts = part.map(([a, b]) => { const d = dirOf(a, b); return new THREE.Vector3(LR * d.x, LRY * d.y, LR * d.z).multiplyScalar(1.012); });
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.011, 6, false), inkMat(INK)));
  }
  cache.set(k, g); return g.clone();
}
