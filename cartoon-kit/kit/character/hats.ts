// character · hats and hair: PAINTED volumes (2-3 tones with a brush edge and a light sheen patch) with a thick ink shell (sheet §7).
// Head coordinates: origin at its centre, +y up, +z the face, unit D. Built once and cloned.
import * as THREE from "three";
import { paintMat, inkMat, INK } from "./paint";
import type { V3 } from "./skeleton";

export type Hat =
  | { t: "straw"; color: string; band: string }
  | { t: "tricorn"; color: string; trim: string }
  | { t: "hard"; color: string }
  | { t: "helmet"; color: string; stripe: string; visor: string };   // flight helmet: smooth dome down to the brow and the ears, a centre stripe, a raised visor on the front   // construction hard hat: round dome, centre ridge, short brim with a longer front peak
/** Hair: a cap that reaches `theta` at the front (rad from the crown) with a spiky fringe and covers down to the nape at the back; `tufts` = spikes with volume; `fall` = long lock that drops over one eye. */
export interface Hair { color: string; theta: number; amp?: number; spikes?: number; tufts?: number; vol?: number; fall?: { phi: number; width: number; length: number } }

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

const HARD: P2[] = [[0, 0.4], [0.13, 0.392], [0.26, 0.362], [0.36, 0.305], [0.435, 0.225], [0.48, 0.13], [0.5, 0.05], [0.505, 0.02], [0.56, 0.008], [0.6, -0.004], [0.6, -0.026], [0.55, -0.032], [0.5, -0.02], [0, -0.02]];
/** Hard hat: the brim sticks out further at the front (a peak) and a little at the back. */
const modHard: Mod = (r, y, phi) => { if (r <= 0.505) return [r, y]; const f = Math.pow(Math.max(0, Math.cos(phi)), 2); return [0.505 + (r - 0.505) * (1 + 1.5 * f), y + 0.03 * f * (r - 0.505) / 0.1]; };

export function makeHat(o: Hat, light: V3): THREE.Object3D {
  const k = JSON.stringify([o, light]); const y = cache.get(k); if (y) return y.clone();
  const g = new THREE.Group(), inner = inkMat(INK, THREE.BackSide), ink = inkMat(INK);
  if (o.t === "straw") {
    g.add(new THREE.Mesh(lathe(STRAW, 56), painted(o.color, light, [0.8, 0.62, 0.5])), new THREE.Mesh(lathe(inflate(STRAW, 0.04), 56), inner));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.428, 0.445, 0.11, 48, 1, true), painted(o.band, light)); band.position.y = 0.13; g.add(band);
    for (const [yy, rr] of [[0.185, 0.426], [0.075, 0.448]]) { const a = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.012, 6, 56).rotateX(Math.PI / 2), ink); a.position.y = yy; g.add(a); }
    g.position.y = 0.235; g.rotation.x = -0.13;
  } else if (o.t === "helmet") {
    const HEL: P2[] = [[0, 0.44], [0.14, 0.432], [0.27, 0.4], [0.38, 0.34], [0.47, 0.25], [0.53, 0.13], [0.55, 0.03], [0.552, -0.02], [0.53, -0.035], [0.49, -0.03]];
    const modHel: Mod = (r, y, phi) => { const b = Math.max(0, -Math.cos(phi)); return [r, y < 0.1 ? y - 0.22 * b * (0.1 - y) / 0.13 : y]; };   // a little lower at the back (over the nape)
    g.add(new THREE.Mesh(lathe(HEL, 64, modHel), painted(o.color, light, [0.86, 0.8, 0.9])), new THREE.Mesh(lathe(inflate(HEL, 0.04), 64, modHel), inner));
    // flat stripe painted along the crown, front to back: a thin shell just over the dome in two narrow wedges
    const stripeGeo = (p0: number) => { const pos: number[] = [], idx: number[] = [], prof = HEL.slice(0, 7), n = prof.length, S = 6;
      for (let i = 0; i < n; i++) for (let j = 0; j <= S; j++) { const half = 0.065 / Math.max(0.06, prof[i][0]), phi = p0 + (j / S - 0.5) * 2 * Math.min(half, 0.9), r = prof[i][0] + 0.012, y = prof[i][1] + 0.01;
        pos.push(r * Math.sin(phi), y, r * Math.cos(phi)); }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals(); return gg; };
    for (const p0 of [0, Math.PI]) g.add(new THREE.Mesh(stripeGeo(p0), paintMat({ color: o.stripe, shade: [0.8, 0.66, 0.6], bright: 0.04, rim: 0.1, paint: 1, light, side: THREE.DoubleSide })));
    // raised visor: a curved shield on the front of the dome with an ink rim
    const vis = new THREE.Group(), th0 = -0.85, th1 = 0.85, R0 = 0.57, R1 = 0.47, h = 0.17;
    const vg = new THREE.CylinderGeometry(R1, R0, h, 32, 1, true, th0, th1 - th0); vis.add(new THREE.Mesh(vg, paintMat({ color: o.visor, shade: [0.7, 0.68, 0.86], bright: 0.1, rim: 0.2, sheen: 0.9, paint: 1, light, side: THREE.DoubleSide })));
    const edge = (pts: THREE.Vector3[]) => vis.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.022, 6, false), ink));
    const arc = (R: number, y: number) => Array.from({ length: 21 }, (_, i) => { const t = th0 + ((th1 - th0) * i) / 20; return new THREE.Vector3(R * Math.sin(t), y, R * Math.cos(t)); });
    edge(arc(R0, -h / 2)); edge(arc(R1, h / 2)); edge([new THREE.Vector3(R0 * Math.sin(th0), -h / 2, R0 * Math.cos(th0)), new THREE.Vector3(R1 * Math.sin(th0), h / 2, R1 * Math.cos(th0))]); edge([new THREE.Vector3(R0 * Math.sin(th1), -h / 2, R0 * Math.cos(th1)), new THREE.Vector3(R1 * Math.sin(th1), h / 2, R1 * Math.cos(th1))]);
    vis.position.y = 0.2; g.add(vis);
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), painted(o.color, light, [0.86, 0.8, 0.9])), ei = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 12), inner);
      for (const m of [e, ei]) { m.scale.set(0.55, 1, 1); m.position.set(sd * 0.535, -0.08, 0.02); g.add(m); } }   // ear cups
    g.scale.set(1.16, 1.0, 1.12); g.position.y = 0.2; g.rotation.x = -0.08;
  } else if (o.t === "hard") {
    g.add(new THREE.Mesh(lathe(HARD, 64, modHard), painted(o.color, light, [0.82, 0.64, 0.52])), new THREE.Mesh(lathe(inflate(HARD, 0.04), 64, modHard), inner));
    // centre ridge from the peak over the crown to the back, and a thin ink line where the dome meets the brim
    const rp: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, a = -0.95 + 1.9 * t, R = 0.06, ph = a > 0 ? 0 : Math.PI; const [rr, yy] = (() => { const q = Math.abs(a); let k = 0; while (k < 5 && HARD[k + 1][0] < q * 0.5) k++; const A = HARD[k], B = HARD[k + 1], u = Math.min(1, Math.max(0, (q * 0.5 - A[0]) / Math.max(1e-6, B[0] - A[0]))); return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]; })(); rp.push(new THREE.Vector3(0, yy + 0.022 + R * 0, (ph === 0 ? 1 : -1) * rr)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 48, 0.034, 8, false), painted(o.color, light, [0.78, 0.6, 0.5])));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 48, 0.052, 8, false), inner));
    const a = new THREE.Mesh(new THREE.TorusGeometry(0.503, 0.011, 6, 64).rotateX(Math.PI / 2), ink); a.position.y = 0.035; g.add(a);
    g.scale.setScalar(1.1); g.position.y = 0.17; g.rotation.x = -0.16;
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
