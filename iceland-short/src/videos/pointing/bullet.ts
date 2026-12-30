// An original bullet train for the Japan short (N700-style), built to read like a photo of the real thing: a glossy
// white clear-coated body with sky reflections, a long low duck-bill nose, the blue band and a thin pin stripe, rows of
// small tinted windows cut through the shell (passengers sit inside and show through them), plug doors with small
// windows, car numbers and LED destination boards, full-width gangway hoods, dark grimy bogies under the skirts, a
// single-arm pantograph between side shrouds, and a real driver's desk in the cab. Train-local metres: x across
// (0 = centre line), y up from the rail top, z along the train; the nose tip is at z = 0 and the cars run toward +z.
// Repeated parts (seats, bogies, the cab desk, textures) are built once per module and shared by every car and train.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const BT = { cabFloor: 1.45, cabSeats: [[-0.42, 8.12], [0.42, 8.12]] as [number, number][], cabStand: [0.35, 7.62] as [number, number], width: 3.38, roof: 3.62, skirt: 0.42, floor: 1.25, noseL: 11, carL: 25, gap: 0.45, winY: [1.72, 2.3] as [number, number] };
const C = { white: "#f5f6f3", blue: "#1c4aa8", pin: "#2766c9", glass: "#121a24", ink: "#16161c" };

// ---------------- the cross-section ----------------
/** half profile from the skirt bottom (outer edge) up to the roof centre, (x, y) */
const HALF: [number, number][] = [[1.40, BT.skirt], [1.60, 0.70], [1.69, 1.15], [1.69, 2.55], [1.60, 3.10], [1.34, 3.45], [0.85, 3.60], [0, BT.roof]];
/** the full closed-top profile, left skirt -> roof -> right skirt, resampled evenly by arc length; v in 0..1 */
const PROFILE = (() => {
  const cr = (p0: number[], p1: number[], p2: number[], p3: number[], t: number) => p1.map((_, k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
  const half: number[][] = [];
  for (let i = 0; i < HALF.length - 1; i++) { const p0 = HALF[Math.max(0, i - 1)], p3 = HALF[Math.min(HALF.length - 1, i + 2)]; for (let k = 0; k < 24; k++) half.push(cr(p0, HALF[i], HALF[i + 1], p3, k / 24)); }
  half.push([0, BT.roof]);
  const full = [...half.map(([x, y]) => [-x, y]), ...half.slice(0, -1).reverse().map(([x, y]) => [x, y])];
  const L = [0]; for (let i = 1; i < full.length; i++) L.push(L[i - 1] + Math.hypot(full[i][0] - full[i - 1][0], full[i][1] - full[i - 1][1]));
  const N = 160, out: { x: number; y: number; v: number }[] = [];
  for (let i = 0; i <= N; i++) { const d = (i / N) * L[L.length - 1]; let j = 1; while (j < L.length - 1 && L[j] < d) j++; const u = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push({ x: full[j - 1][0] + (full[j][0] - full[j - 1][0]) * u, y: full[j - 1][1] + (full[j][1] - full[j - 1][1]) * u, v: i / N }); }
  return out;
})();
/** v of the left (x < 0) side at height y */
const vAtY = (y: number) => { for (let i = 1; i < PROFILE.length / 2; i++) { const a = PROFILE[i - 1], b = PROFILE[i]; if ((a.y - y) * (b.y - y) <= 0) return a.v + (b.v - a.v) * ((y - a.y) / (b.y - a.y || 1)); } return 0.25; };
/** |x| of the body side at height y */
const xAtY = (y: number) => { for (let i = 1; i < PROFILE.length / 2; i++) { const a = PROFILE[i - 1], b = PROFILE[i]; if ((a.y - y) * (b.y - y) <= 0) return -(a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y || 1))); } return 1.69; };

type Ring = { z: number; sx: number; sy: number; y0: number; u: number };
/** a tube along z from the profile, rings given by (z, sx, sy, y0): x scaled by sx, height above y0 scaled by sy */
function tube(rings: Ring[]) {
  const P = PROFILE, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const r of rings) for (const p of P) { pos.push(p.x * r.sx, r.y0 + (p.y - BT.skirt) * r.sy, r.z); uv.push(r.u, 1 - p.v); }
  const n = P.length;
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** a flat cross-section (end caps, the cab's back wall): the profile scaled like a ring, cut off below yMin */
function section(r: { sx: number; sy: number; y0: number }, yMin: number, inset = 0) {
  const s = new THREE.Shape(), pts = PROFILE.map((p) => [p.x * r.sx * (1 - inset), Math.max(yMin, r.y0 + (p.y - BT.skirt) * r.sy * (1 - inset))]);
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  return new THREE.ShapeGeometry(s);
}

// ---------------- a merge kit: many small parts -> one mesh per material ----------------
type Part = { geo: THREE.BufferGeometry; mat: THREE.Material };
const KEEP = ["position", "normal", "uv"];
class Kit {
  m = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private o = new THREE.Object3D();
  add(g: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    this.o.position.set(x, y, z); this.o.rotation.set(rx, ry, rz); this.o.updateMatrix();
    const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(this.o.matrix);
    for (const k of Object.keys(q.attributes)) if (!KEEP.includes(k)) q.deleteAttribute(k);
    if (!q.attributes.uv) q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((q.attributes.position.count) * 2), 2));
    const l = this.m.get(mat); if (l) l.push(q); else this.m.set(mat, [q]);
  }
  /** box by its CENTRE, rounded edges r, rotation */
  box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, r = 0, rx = 0, ry = 0, rz = 0) {
    this.add(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
  }
  cyl(r0: number, r1: number, h: number, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, seg = 20) { this.add(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z, rx, ry, rz); }
  /** a round rod from a to b */
  rod(a: number[], b: number[], r: number, mat: THREE.Material, seg = 10) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    const e = new THREE.Euler().setFromQuaternion(q), c = A.addScaledVector(d, 0.5);
    this.add(new THREE.CylinderGeometry(r, r, d.length(), seg), mat, c.x, c.y, c.z, e.x, e.y, e.z);
  }
  done(): Part[] { const out: Part[] = []; for (const [mat, l] of this.m) { const g = mergeGeometries(l, false); if (g) { g.computeBoundingSphere(); out.push({ geo: g, mat }); } } return out; }
}
/** meshes for kit parts (shared geometry, so every car / train reuses the same buffers) */
const place = (p: THREE.Object3D, parts: Part[], cast = false, z = 0) => { for (const q of parts) { const m = new THREE.Mesh(q.geo, q.mat); m.castShadow = cast; m.receiveShadow = true; m.position.z = z; p.add(m); } };

// ---------------- materials ----------------
const MATS = new Map<string, THREE.MeshStandardMaterial>();
const mat = (col: string, rough = 0.7, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) => {
  const k = `${col}|${rough}|${metal}|${JSON.stringify(Object.keys(extra))}|${extra.emissive ?? ""}`;
  let m = MATS.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal, ...extra }); MATS.set(k, m); }
  return m;
};
const canvasT = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** the glossy painted body: a clear coat over white paint, so the sky and the canopy slide over it */
const bodyMat = (map: THREE.Texture, alpha?: THREE.Texture) => new THREE.MeshPhysicalMaterial({ map, alphaMap: alpha ?? null, alphaTest: alpha ? 0.5 : 0, roughness: 0.32, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.7 });
/** tinted window glass: kept only inside the cut-outs (alpha mask) on the shell's own surface */
const glassMat = (alpha: THREE.Texture, col = "#1b2733", op = 0.34) => new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: op, alphaMap: alpha, alphaTest: 0.1, roughness: 0.02, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.6, depthWrite: false, side: THREE.DoubleSide });

// ---------------- paint (canvas textures in the tube's u, v) ----------------
type Paint = (g: CanvasRenderingContext2D, W: number, H: number, vy: (y: number) => number) => void;
const layer = (w: number, h: number, p: Paint, bg: string, srgb: boolean) => canvasT(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); p(g, w, h, (y) => vAtY(y) * h); }, srgb);
/** both sides: draw a band at heights y0..y1 over u range */
const band = (g: CanvasRenderingContext2D, H: number, vy: (y: number) => number, x0: number, x1: number, y0: number, y1: number) => {
  const a = vy(y1), b = vy(y0); g.fillRect(x0, a, x1 - x0, b - a); g.fillRect(x0, H - b, x1 - x0, b - a);
};
const rrect = (g: CanvasRenderingContext2D, H: number, vy: (y: number) => number, x0: number, x1: number, y0: number, y1: number, r: number, stroke = false) => {
  for (const flip of [false, true]) { const a = vy(y1), b = vy(y0); const top = flip ? H - b : a; g.beginPath(); g.roundRect(x0, top, x1 - x0, b - a, r); if (stroke) g.stroke(); else g.fill(); }
};
/** soft dirt: darker low down (road spray), a faint grey roof */
function grime(g: CanvasRenderingContext2D, w: number, h: number, vy: (y: number) => number) {
  for (const flip of [false, true]) {
    const Y = (y: number) => (flip ? h - vy(y) : vy(y));
    let gr = g.createLinearGradient(0, Y(1.05), 0, Y(0.42)); gr.addColorStop(0, "rgba(110,112,112,0)"); gr.addColorStop(1, "rgba(96,92,86,0.42)"); g.fillStyle = gr; g.fillRect(0, Math.min(Y(1.05), Y(0.42)), w, Math.abs(Y(0.42) - Y(1.05)));
    gr = g.createLinearGradient(0, Y(3.0), 0, Y(3.62)); gr.addColorStop(0, "rgba(150,152,150,0)"); gr.addColorStop(1, "rgba(150,150,146,0.35)"); g.fillStyle = gr; g.fillRect(0, Math.min(Y(3.0), Y(3.62)), w, Math.abs(Y(3.62) - Y(3.0)));
  }
}

/** one car's body: paint (stripe band, pin stripe, doors, LED board, grime), the window cut, the window glass mask */
function carPaint(L: number) {
  const W = 4096, H = 512, px = W / L, wins: [number, number][] = [];
  for (let z = 2.6; z < L - 2.6; z += 1.04) wins.push([z, z + 0.62]);
  const doors = [0.6, L - 1.6];
  const col: Paint = (g, w, h, vy) => {
    grime(g, w, h, vy);
    g.fillStyle = C.blue; band(g, h, vy, 0, w, 1.18, 1.52);
    g.fillStyle = C.pin; band(g, h, vy, 0, w, 1.62, 1.68);
    // window surrounds: a dark rubber frame a little bigger than the hole
    g.fillStyle = "#1a1f27"; for (const [a, b] of wins) rrect(g, h, vy, a * px - 5, b * px + 5, BT.winY[0] - 0.035, BT.winY[1] + 0.035, 12);
    for (const z of doors) {
      // plug door: a fine dark seam with a light edge, a small window, a grab recess, the red door lamp above
      g.lineWidth = 3; g.strokeStyle = "#7d848c"; rrect(g, h, vy, z * px, (z + 1.0) * px, 0.98, 2.78, 10, true);
      g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,0.8)"; rrect(g, h, vy, z * px + 3, (z + 1.0) * px - 3, 1.0, 2.76, 8, true);
      g.fillStyle = "#1a1f27"; rrect(g, h, vy, (z + 0.33) * px, (z + 0.67) * px, 1.9, 2.5, 10);
      g.fillStyle = "#2c3a4c"; rrect(g, h, vy, (z + 0.35) * px, (z + 0.65) * px, 1.93, 2.47, 8);
      g.fillStyle = "rgba(255,255,255,0.18)"; rrect(g, h, vy, (z + 0.37) * px, (z + 0.47) * px, 2.1, 2.44, 4);
      g.fillStyle = "#b9bec4"; band(g, h, vy, (z + 0.86) * px, (z + 0.9) * px, 1.75, 2.05);
      g.fillStyle = "#c0281e"; band(g, h, vy, (z + 0.42) * px, (z + 0.58) * px, 2.9, 2.96);
    }
    // LED destination board beside the front door
    const lz = 1.75; g.fillStyle = "#101214"; rrect(g, h, vy, lz * px, (lz + 0.62) * px, 2.38, 2.6, 4);
    g.fillStyle = "#ff9a2a"; for (const flip of [0, 1]) for (let i = 0; i < 16; i++) { if (i % 6 === 5) continue; const yy = flip ? h - vy(2.49) : vy(2.49); g.fillRect((lz + 0.05 + i * 0.033) * px, yy - 2.5, 0.022 * px, 5); }
  };
  const cut: Paint = (g, w, h, vy) => { g.fillStyle = "#000"; for (const [a, b] of wins) rrect(g, h, vy, a * px, b * px, BT.winY[0], BT.winY[1], 9); };
  const glass: Paint = (g, w, h, vy) => { g.fillStyle = "#fff"; for (const [a, b] of wins) rrect(g, h, vy, a * px, b * px, BT.winY[0], BT.winY[1], 9); };
  return { map: layer(W, H, col, C.white, true), alpha: layer(W, H, cut, "#fff", false), glass: layer(W, H, glass, "#000", false), wins };
}

// ---------------- the nose ----------------
const ease = (u: number, k: number) => 1 - Math.pow(1 - u, k);
/** nose rings: s = 0 at the tip, 1 at the joint with the body; a rounded tip, a long low slope, the cab hump */
function noseRings(L: number) {
  const out: Ring[] = [];
  const N = 80, s0 = 0.05;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    out.push({ z: s * L, ...noseScale(s), u: s });
  }
  return out;
}
function noseScale(s: number) {
  const s0 = 0.05; let sx: number, sy: number;
  if (s < s0) { const e = Math.sqrt(1 - (1 - s / s0) ** 2); sx = 0.56 * e; sy = 0.17 * e; }
  else {
    // a long flat duck bill, then a quick rise to the cab: the roof is ~90 % of full height where the driver sits
    const u = (s - s0) / (1 - s0), t = Math.min(1, Math.max(0, (u - 0.15) / 0.57)), st = t * t * (3 - 2 * t);
    sx = 0.56 + 0.44 * ease(u, 2.4); sy = 0.17 + 0.83 * (0.25 * u + 0.75 * st) + 0.025 * Math.exp(-(((u - 0.74) / 0.1) ** 2));
  }
  return { sx: Math.max(sx, 0.002), sy: Math.min(1, Math.max(sy, 0.002)), y0: BT.skirt + 0.25 * (1 - ease(s, 3)) };
}
/** the windshield outline in the nose texture; inset (px) shrinks it for the see-through cut so a dark frame stays */
function visor(g: CanvasRenderingContext2D, w: number, h: number, vy: (y: number) => number, inset: number) {
  const top = vy(2.22) + inset, bot = h - vy(2.22) - inset, mid = h / 2, x0 = 0.63 * w + inset, x1 = 0.855 * w - inset, xf = 0.6 * w + inset;
  g.beginPath(); g.moveTo(x1, top); g.lineTo(x0 + 30, top);
  g.bezierCurveTo(x0 - 10, top, xf, mid - (mid - top) * 0.5, xf, mid); g.bezierCurveTo(xf, mid + (bot - mid) * 0.5, x0 - 10, bot, x0 + 30, bot);
  g.lineTo(x1, bot); g.quadraticCurveTo(x1 + 18, mid, x1, top); g.closePath();
}
/** the headlight housings: long teardrops on the bill's shoulders, pointed toward the tip */
function lampPath(g: CanvasRenderingContext2D, w: number, h: number, vy: (y: number) => number, flip: boolean, grow: number) {
  const Y = (y: number) => (flip ? h - vy(y) : vy(y)), x0 = 0.1 * w - grow, x1 = 0.255 * w + grow, ya = Y(2.95), yb = Y(3.42), ym = (ya + yb) / 2, hh = Math.abs(yb - ya) / 2 + grow;
  g.beginPath(); g.moveTo(x0, ym + hh * 0.35); g.bezierCurveTo(x0 + 0.04 * w, ym - hh * 1.1, x1 - 0.03 * w, ym - hh * 1.05, x1, ym - hh * 0.2);
  g.bezierCurveTo(x1 + 0.006 * w, ym + hh * 0.7, x1 - 0.03 * w, ym + hh * 1.05, x0 + 0.05 * w, ym + hh * 0.95); g.closePath();
}
function nosePaint() {
  const W = 2048, H = 512;
  const col: Paint = (g, w, h, vy) => {
    grime(g, w, h, vy);
    // the blue band sweeps down toward the tip; the windshield sits on the hump; headlights on the shoulders
    g.fillStyle = C.blue; g.beginPath();
    for (const flip of [false, true]) {
      const Y = (v: number) => (flip ? h - v : v);
      g.moveTo(0.06 * w, Y(vy(0.62))); g.bezierCurveTo(0.35 * w, Y(vy(0.9)), 0.7 * w, Y(vy(1.18)), w, Y(vy(1.18)));
      g.lineTo(w, Y(vy(1.52))); g.bezierCurveTo(0.7 * w, Y(vy(1.52)), 0.3 * w, Y(vy(1.1)), 0.03 * w, Y(vy(0.75))); g.closePath();
    }
    g.fill();
    g.fillStyle = C.pin; band(g, h, vy, 0.62 * w, w, 1.62, 1.68);
    // windshield: a wraparound visor over the cab, its front edge reaching furthest forward at the roof centre
    g.fillStyle = C.glass; visor(g, w, h, vy, 0); g.fill();
    g.strokeStyle = "#0b0f16"; g.lineWidth = 6; visor(g, w, h, vy, 0); g.stroke();
    // headlight housings: dark glass with the lamps inside
    for (const flip of [false, true]) {
      g.fillStyle = "#1b222b"; lampPath(g, w, h, vy, flip, 6); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 2; lampPath(g, w, h, vy, flip, 7); g.stroke();
      g.fillStyle = "#dfe3e6"; lampPath(g, w, h, vy, flip, -7); g.fill();
    }
    // the coupler cover on the tip: a fine seam around a hatch, two small hinge marks
    g.strokeStyle = "#8a9096"; g.lineWidth = 3; g.beginPath(); g.moveTo(0.012 * w, vy(0.75)); g.bezierCurveTo(0.075 * w, vy(1.6), 0.085 * w, h * 0.4, 0.085 * w, h / 2);
    g.bezierCurveTo(0.085 * w, h * 0.6, 0.075 * w, h - vy(1.6), 0.012 * w, h - vy(0.75)); g.stroke();
    g.fillStyle = "#9aa0a6"; for (const v of [0.43, 0.57]) g.fillRect(0.079 * w, v * h - 3, 0.01 * w, 6);
    // the crew door behind the cab on each side: seam, small window, grab handle
    g.lineWidth = 3; g.strokeStyle = "#7d848c"; rrect(g, h, vy, 0.885 * w, 0.95 * w, 1.0, 2.6, 8, true);
    g.fillStyle = C.glass; rrect(g, h, vy, 0.895 * w, 0.94 * w, 1.95, 2.45, 8);
    g.fillStyle = "#b9bec4"; band(g, h, vy, 0.944 * w, 0.947 * w, 1.6, 1.9);
  };
  const alpha: Paint = (g, w, h, vy) => { g.fillStyle = "#000"; visor(g, w, h, vy, 7); g.fill(); };
  // the glass: only inside the windshield cut (white there, black elsewhere), drawn on the shell's own surface
  const glass: Paint = (g, w, h, vy) => { g.fillStyle = "#fff"; visor(g, w, h, vy, 6); g.fill(); };
  // the lamps (lit by the `heads` material): the inner part of each housing
  const lamps: Paint = (g, w, h, vy) => { g.fillStyle = "#fff"; for (const flip of [false, true]) { lampPath(g, w, h, vy, flip, -9); g.fill(); } };
  return { map: layer(W, H, col, C.white, true), alpha: layer(W, H, alpha, "#fff", false), glass: layer(W, H, glass, "#000", false), lamps: layer(W, H, lamps, "#000", false) };
}

// ---------------- small textures ----------------
/** cab screens: dark glass with a soft blue / green UI (speed tape, a route strip, status blocks) */
function screenTex(kind: number) {
  return canvasT(256, 192, (g) => {
    g.fillStyle = "#0a1118"; g.fillRect(0, 0, 256, 192);
    const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, "#10273a"); gr.addColorStop(1, "#081520"); g.fillStyle = gr; g.fillRect(8, 8, 240, 176);
    g.fillStyle = "#1d4a6e"; g.fillRect(8, 8, 240, 18);
    g.fillStyle = "#8fd3ff"; g.font = "bold 12px sans-serif"; g.fillText(kind === 0 ? "ATC" : kind === 1 ? "SPEED" : "UNIT", 14, 21);
    if (kind === 1) {
      g.strokeStyle = "#2b6f99"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 64, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
      g.strokeStyle = "#5fe0a8"; g.beginPath(); g.arc(128, 128, 64, Math.PI * 0.8, Math.PI * 1.25); g.stroke();
      g.fillStyle = "#d8f4ff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("0", 128, 142); g.font = "12px sans-serif"; g.fillText("km/h", 128, 160);
    } else if (kind === 0) {
      for (let i = 0; i < 6; i++) { g.fillStyle = i < 4 ? "#3fbf8a" : "#2b5e7a"; g.fillRect(20 + i * 37, 40, 30, 22); }
      g.strokeStyle = "#6cc8ff"; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 140); for (let x = 16; x < 240; x += 8) g.lineTo(x, 140 - 30 * Math.max(0, Math.sin((x - 16) / 50))); g.stroke();
      g.fillStyle = "#88a9bd"; for (let i = 0; i < 3; i++) g.fillRect(20, 76 + i * 14, 120 + 30 * (i % 2), 6);
    } else {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 5 === 0 ? "#d9b84a" : "#2f8a66"; g.fillRect(18 + i * 56, 36 + j * 36, 48, 26); }
    }
  });
}
/** a round gauge face: white dial, ticks, a red needle */
function dialTex(kind: number) {
  return canvasT(256, 256, (g) => {
    g.fillStyle = "#15171b"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#f3f1ea"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    g.strokeStyle = "#1b1b1b"; g.lineCap = "round";
    for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.75 + 1.5 * i / 20), r0 = i % 5 ? 92 : 80; g.lineWidth = i % 5 ? 3 : 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); g.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); g.stroke(); }
    g.strokeStyle = "#c62a1e"; g.lineWidth = 7; const a = Math.PI * (kind ? 1.35 : 1.05); g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86); g.stroke();
    g.fillStyle = "#222"; g.beginPath(); g.arc(128, 128, 12, 0, 7); g.fill();
  });
}
/** the car number plate by the front door ("3号車") */
function numTex(n: number) {
  return canvasT(160, 80, (g) => {
    g.fillStyle = "#f7f7f4"; g.fillRect(0, 0, 160, 80); g.strokeStyle = "#2a2f36"; g.lineWidth = 4; g.strokeRect(3, 3, 154, 74);
    g.fillStyle = "#111"; g.textBaseline = "middle"; g.textAlign = "center"; g.font = "bold 54px IPAGothic, IPAPGothic, sans-serif"; g.fillText(`${n}号車`, 80, 44);
  });
}
/** the gangway hood: dark rubber folds */
function hoodTex() {
  return canvasT(64, 16, (g) => { for (let i = 0; i < 64; i++) { const k = 0.5 + 0.5 * Math.cos((i / 64) * Math.PI * 2 * 5); const v = Math.round(34 + 26 * k); g.fillStyle = `rgb(${v},${v + 1},${v + 4})`; g.fillRect(i, 0, 1, 16); } });
}

// ---------------- shared assets (built once, used by every train) ----------------
const F = BT.cabFloor;
let ASSETS: ReturnType<typeof buildAssets> | null = null;
function buildAssets() {
  const nose = nosePaint(), noseGeo = tube(noseRings(BT.noseL));
  const lead = carPaint(BT.carL - BT.noseL), car = carPaint(BT.carL);
  const leadGeo = tube([{ z: BT.noseL, sx: 1, sy: 1, y0: BT.skirt, u: 0 }, { z: BT.carL, sx: 1, sy: 1, y0: BT.skirt, u: 1 }]);
  const carGeo = tube([{ z: 0, sx: 1, sy: 1, y0: BT.skirt, u: 0 }, { z: BT.carL, sx: 1, sy: 1, y0: BT.skirt, u: 1 }]);
  const hood = hoodTex(); hood.wrapS = THREE.RepeatWrapping;
  const hoodGeo = tube([{ z: 0, sx: 0.985, sy: 0.99, y0: BT.skirt + 0.02, u: 0 }, { z: BT.gap, sx: 0.985, sy: 0.99, y0: BT.skirt + 0.02, u: 1 }]);
  const M = {
    outerNose: bodyMat(nose.map, nose.alpha), outerLead: bodyMat(lead.map, lead.alpha), outerCar: bodyMat(car.map, car.alpha),
    innerNose: new THREE.MeshStandardMaterial({ color: "#c9ccca", alphaMap: nose.alpha, alphaTest: 0.5, side: THREE.BackSide, roughness: 0.8 }),
    innerLead: new THREE.MeshStandardMaterial({ color: "#ebe6da", alphaMap: lead.alpha, alphaTest: 0.5, side: THREE.BackSide, roughness: 0.85 }),
    innerCar: new THREE.MeshStandardMaterial({ color: "#ebe6da", alphaMap: car.alpha, alphaTest: 0.5, side: THREE.BackSide, roughness: 0.85 }),
    windshield: glassMat(nose.glass, "#22303f", 0.3), glassLead: glassMat(lead.glass), glassCar: glassMat(car.glass),
    hood: new THREE.MeshStandardMaterial({ map: hood, roughness: 0.85, side: THREE.DoubleSide }),
  };
  // ---- a passenger car's inside: 3 + 2 blue seats per window row with white head covers, racks, a light strip
  const seatK = (wins: [number, number][], z0: number, L: number) => {
    const k = new Kit(), blue = mat("#2d57ad", 0.9), white = mat("#f2f1ec", 0.9), grey = mat("#8d9298", 0.5, 0.4), FL = BT.floor;
    for (const [a] of wins) for (const x of [-1.15, -0.7, -0.25, 0.72, 1.17]) {
      const z = z0 + a;
      k.box(0.44, 0.12, 0.46, blue, x, FL + 0.38, z + 0.24, 0.04);
      k.box(0.44, 0.72, 0.1, blue, x, FL + 0.8, z + 0.52, 0.04, 0.1);
      k.box(0.3, 0.17, 0.012, white, x, FL + 1.04, z + 0.49, 0, 0.1);
      k.box(0.05, 0.05, 0.4, grey, x + 0.235, FL + 0.6, z + 0.3);
    }
    for (const s of [-1, 1]) k.box(0.38, 0.03, L - 1.2, grey, s * 1.38, 2.52, z0 + L / 2);
    k.box(3.2, 0.06, L - 0.2, mat("#cfc8b8", 0.85), 0, FL - 0.03, z0 + L / 2);
    k.box(0.5, 0.03, L - 1, mat("#fffaf0", 0.5, 0, { emissive: "#fff3dc", emissiveIntensity: 0.9 }), 0, 3.25, z0 + L / 2);
    k.box(3.0, 2.0, 0.08, mat("#d9d4c8", 0.8), 0, FL + 1.0, z0 + L - 0.1);
    k.box(3.0, 2.0, 0.08, mat("#d9d4c8", 0.8), 0, FL + 1.0, z0 + 0.1);
    return k.done();
  };
  // ---- under the floor: smooth dark covers between the bogies
  const underK = (z0: number, z1: number) => { const k = new Kit(); k.box(2.66, 0.86, z1 - z0, mat("#34373c", 0.75), 0, 0.36 + 0.43, (z0 + z1) / 2, 0.05); return k.done(); };
  // ---- a bogie: two wheelsets, side frames, axle boxes, springs, brake discs; dark with road grime
  const bogie = (() => {
    const k = new Kit(), frame = mat("#3a3733", 0.85, 0.2), steel = mat("#77797c", 0.45, 0.8), rust = mat("#5a4636", 0.9, 0.1), blk = mat("#1d1e20", 0.7);
    for (const z of [-1.25, 1.25]) {
      for (const x of [-0.75, 0.75]) { k.cyl(0.43, 0.43, 0.12, steel, x, 0.43, z, 0, 0, Math.PI / 2, 28); k.cyl(0.3, 0.3, 0.14, rust, x * 0.72, 0.43, z, 0, 0, Math.PI / 2, 20); }
      k.cyl(0.08, 0.08, 1.7, frame, 0, 0.43, z, 0, 0, Math.PI / 2, 12);
      for (const x of [-1.02, 1.02]) { k.box(0.26, 0.26, 0.38, blk, x, 0.43, z, 0.03); k.cyl(0.11, 0.11, 0.26, rust, x, 0.68, z, 0, 0, 0, 14); }
    }
    for (const x of [-1.02, 1.02]) k.box(0.2, 0.26, 3.3, frame, x, 0.9, 0, 0.04);
    k.box(2.2, 0.28, 0.5, frame, 0, 0.82, 0, 0.04);
    for (const x of [-1.2, 1.2]) k.rod([x, 0.8, -1.0], [x, 0.92, 0.9], 0.05, blk);
    return k.done();
  })();
  // ---- the pantograph car's roof: single-arm pantograph on insulators between two body-colour shrouds, a cable cover
  const panto = (() => {
    const k = new Kit(), R = BT.roof, metal = mat("#5b6068", 0.4, 0.7), ins = mat("#b7ada0", 0.45), shroud = new THREE.MeshPhysicalMaterial({ color: C.white, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.7 }), dark = mat("#2b2e33", 0.6);
    for (const x of [-0.45, 0.45]) for (const z of [-0.5, 0.5]) k.cyl(0.07, 0.09, 0.3, ins, x, R + 0.12, z, 0, 0, 0, 12);
    k.box(1.1, 0.08, 1.3, metal, 0, R + 0.3, 0, 0.02);
    k.box(0.3, 0.14, 0.3, dark, 0, R + 0.4, -0.45, 0.03);
    k.rod([0, R + 0.42, -0.45], [0, R + 1.0, 0.95], 0.045, metal); k.rod([0.12, R + 0.42, -0.45], [0.12, R + 0.75, 0.3], 0.02, metal);
    k.rod([0, R + 1.0, 0.95], [0, R + 1.45, -0.2], 0.035, metal); k.rod([0.0, R + 1.0, 0.95], [0.25, R + 1.44, -0.2], 0.018, metal); k.rod([0.0, R + 1.0, 0.95], [-0.25, R + 1.44, -0.2], 0.018, metal);
    k.box(1.0, 0.07, 0.14, dark, 0, R + 1.47, -0.2, 0.02);
    for (const s of [-1, 1]) { k.rod([s * 0.5, R + 1.47, -0.2], [s * 0.82, R + 1.4, -0.2], 0.02, metal); k.rod([s * 0.82, R + 1.4, -0.2], [s * 0.92, R + 1.27, -0.2], 0.02, metal); }
    // side shrouds (noise barriers), leaning in a little, with rounded ends
    for (const s of [-1, 1]) k.box(0.06, 0.55, 3.4, shroud, s * 1.12, R - 0.02 + 0.2, 0.2, 0.025, 0, 0, -s * 0.16);
    k.box(0.36, 0.1, 7.0, mat("#a5aaaf", 0.5, 0.3), 0, R + 0.02, 5.6, 0.04);
    return k.done();
  })();
  // ---- low equipment covers on the other roofs
  const roofK = (zs: number[]) => { const k = new Kit(), m = mat("#d6d9db", 0.45, 0.1); for (const z of zs) k.box(1.25, 0.16, 2.2, m, 0, BT.roof + 0.03, z, 0.07); return k.done(); };
  return { nose, noseGeo, lead, car, leadGeo, carGeo, hoodGeo, M, bogie, panto, cab: cabKit(),
    seatsLead: seatK(lead.wins, BT.noseL, BT.carL - BT.noseL), seatsCar: seatK(car.wins, 0, BT.carL),
    underLead: underK(12.6, 20), underCar: underK(4.8, 20.2), roofLead: roofK([20.5]), roofCar: roofK([3.2, 21.8]),
    endCap: section({ sx: 0.99, sy: 0.99, y0: BT.skirt }, BT.skirt), nums: [1, 2, 3, 4, 5, 6, 7, 8].map(numTex) };
}

// ---------------- the cab: a driver's desk, two seats, a back wall with a door ----------------
function cabKit() {
  const k = new Kit();
  const body = mat("#474c53", 0.6), top = mat("#5a6068", 0.45, 0.1), dash = mat("#2a2e33", 0.85), bez = mat("#15181c", 0.4);
  const wall = mat("#c4c7c6", 0.8), floor = mat("#3c4045", 0.9), seat = mat("#2a55ad", 0.85), pole = mat("#7a7f86", 0.4, 0.6), blk = mat("#141518", 0.5);
  // floor, side consoles under the side windows
  k.box(2.5, 0.06, 3.5, floor, 0, F - 0.03, 8.15);
  for (const s of [-1, 1]) { k.box(0.16, 0.62, 2.2, wall, s * 1.32, F + 0.31, 8.2, 0.02); k.box(0.2, 0.04, 2.2, top, s * 1.3, F + 0.64, 8.2, 0.01); }
  // the desk body and the flat work surface in front of the driver
  k.box(2.36, 0.74, 0.86, body, 0, F + 0.37, 6.95, 0.03);
  k.box(2.4, 0.045, 0.34, top, 0, F + 0.76, 7.2, 0.015);
  // the sloped instrument panel rising toward the glass, a dark anti-glare top
  const a = 0.62, back = new THREE.Vector3(0, F + 0.78, 7.05), dir = new THREE.Vector3(0, Math.sin(a), -Math.cos(a)), nrm = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
  const on = (d: number, lift: number) => back.clone().addScaledVector(dir, d).addScaledVector(nrm, lift);
  let p = on(0.32, -0.03); k.box(2.36, 0.06, 0.66, body, 0, p.y, p.z, 0.02, a);
  p = on(0.66, -0.05); k.box(2.3, 0.05, 0.36, dash, 0, p.y + 0.02, p.z - 0.12, 0.02, 0.1);
  // three recessed screens in bezels with a small hood above, centred on the driver (seat 0)
  const scr = [0, 1, 2].map((i) => new THREE.MeshStandardMaterial({ map: screenTex(i), emissiveMap: screenTex(i), emissive: "#ffffff", emissiveIntensity: 0.75, roughness: 0.15, metalness: 0.1 }));
  const plane = new THREE.PlaneGeometry(1, 1);
  [-0.94, -0.42, 0.1].forEach((x, i) => {
    let q = on(0.3, 0.012); k.box(0.48, 0.03, 0.36, bez, x, q.y, q.z, 0.01, a);
    q = on(0.3, 0.03); const g = plane.clone().scale(0.42, 0.3, 1); k.add(g, scr[i], x, q.y, q.z, a - Math.PI / 2);
    q = on(0.5, 0.05); k.box(0.5, 0.012, 0.08, bez, x, q.y, q.z, 0.004, a + 0.5);
  });
  // two round gauges (speed, brake pressure) on the right of the screens
  [0.52, 0.8].forEach((x, i) => {
    let q = on(0.3, 0.01); k.cyl(0.11, 0.11, 0.03, bez, x, q.y, q.z, a, 0, 0, 28);
    q = on(0.3, 0.028); k.cyl(0.092, 0.092, 0.012, new THREE.MeshStandardMaterial({ map: dialTex(i), roughness: 0.2 }), x, q.y, q.z, a, Math.PI, 0, 28);
  });
  // master controller (left hand) and brake handle (right hand) on the work surface, a row of small buttons
  const yT = F + 0.785;
  k.box(0.16, 0.05, 0.22, bez, -0.82, yT + 0.02, 7.2, 0.015); k.rod([-0.82, yT + 0.03, 7.24], [-0.82, yT + 0.2, 7.16], 0.014, pole); k.cyl(0.035, 0.035, 0.12, blk, -0.82, yT + 0.21, 7.155, 0, 0, Math.PI / 2, 14);
  k.box(0.16, 0.05, 0.22, bez, -0.02, yT + 0.02, 7.2, 0.015); k.rod([-0.02, yT + 0.03, 7.24], [-0.02, yT + 0.22, 7.13], 0.016, pole); k.box(0.16, 0.035, 0.04, mat("#9aa0a6", 0.4, 0.5), -0.02, yT + 0.225, 7.125, 0.012);
  const btn = ["#d33a2c", "#3fae5a", "#e8c13a", "#eeeeea", "#3a7bd5", "#eeeeea"];
  btn.forEach((c, i) => k.cyl(0.018, 0.02, 0.016, mat(c, 0.35, 0, { emissive: c, emissiveIntensity: 0.25 }), -0.6 + i * 0.075, yT + 0.008, 7.3, 0, 0, 0, 12));
  btn.forEach((c, i) => k.cyl(0.018, 0.02, 0.016, mat(c, 0.35, 0, { emissive: c, emissiveIntensity: 0.25 }), 0.25 + i * 0.075, yT + 0.008, 7.3, 0, 0, 0, 12));
  // sun visors: smoked panels hanging under the top of the glass, on a rail
  const smoke = new THREE.MeshStandardMaterial({ color: "#1d2329", roughness: 0.3, transparent: true, opacity: 0.8 });
  for (const x of [-0.42, 0.42]) k.box(0.78, 0.012, 0.34, smoke, x, 3.0, 6.98, 0.004, 1.0);
  k.box(1.8, 0.03, 0.03, pole, 0, 3.12, 6.88);
  // two driver seats on pedestals: cushion, backrest, headrest, armrests
  for (const x of [-0.42, 0.42]) {
    k.cyl(0.07, 0.11, 0.3, pole, x, F + 0.15, 8.48, 0, 0, 0, 14);
    k.box(0.5, 0.13, 0.5, seat, x, F + 0.36, 8.46, 0.05);
    k.box(0.5, 0.7, 0.12, seat, x, F + 0.8, 8.78, 0.05, 0.12);
    k.box(0.32, 0.18, 0.1, seat, x, F + 1.24, 8.85, 0.04, 0.12);
    for (const s of [-1, 1]) k.box(0.05, 0.05, 0.34, blk, x + s * 0.27, F + 0.62, 8.6, 0.02);
  }
  // the back wall (mid grey) with a door and a small window
  const r = noseScale(9.75 / BT.noseL), bulk = section(r, F - 0.05, 0.02);
  k.add(bulk, mat("#8c9196", 0.75, 0, { side: THREE.DoubleSide }), 0, 0, 9.75);
  k.box(0.72, 1.9, 0.04, mat("#a3a8ad", 0.6), 0.1, F + 0.95, 9.72, 0.02);
  k.box(0.26, 0.36, 0.02, mat("#1b2430", 0.2, 0.3), 0.1, F + 1.55, 9.69, 0.01);
  k.box(0.03, 0.14, 0.04, pole, 0.38, F + 1.0, 9.69, 0.01);
  return k.done();
}

export type Train = { root: THREE.Group; cars: THREE.Group[]; heads: THREE.MeshStandardMaterial; cab: THREE.Group; seatsAt: (car: number) => { x: number; z: number }[] };
/** n cars, the lead car with the nose; seats inside every car (passengers are cards added by the caller at seatsAt) */
export function bulletTrain(n = 4): Train {
  const A = (ASSETS ??= buildAssets()), M = A.M;
  const root = new THREE.Group(), cars: THREE.Group[] = [];
  const mesh = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, cast = false, order = 0) => { const o = new THREE.Mesh(geo, m); o.castShadow = cast; o.receiveShadow = true; o.renderOrder = order; g.add(o); return o; };
  // nose: painted shell, inner walls, the windshield glass on the shell's own surface (kept only inside the cut)
  const nose = new THREE.Group(); root.add(nose); cars.push(nose);
  mesh(nose, A.noseGeo, M.outerNose, true); mesh(nose, A.noseGeo, M.innerNose);
  mesh(nose, A.noseGeo, M.windshield, false, 3);
  const heads = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff3d6", emissiveIntensity: 2.2, alphaMap: A.nose.lamps, alphaTest: 0.5, roughness: 0.15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  mesh(nose, A.noseGeo, heads);
  const cab = new THREE.Group(); nose.add(cab); place(cab, A.cab, true);
  // the lead car's body, then the cars behind
  const body = (g: THREE.Group, i: number) => {
    const lead = i === 0, L = BT.carL, z0 = lead ? BT.noseL : 0;
    mesh(g, lead ? A.leadGeo : A.carGeo, lead ? M.outerLead : M.outerCar, true); mesh(g, lead ? A.leadGeo : A.carGeo, lead ? M.innerLead : M.innerCar);
    mesh(g, lead ? A.leadGeo : A.carGeo, lead ? M.glassLead : M.glassCar, false, 3);
    place(g, lead ? A.seatsLead : A.seatsCar); place(g, lead ? A.underLead : A.underCar);
    for (const z of lead ? [9.2, L - 3.2] : [3.2, L - 3.2]) place(g, A.bogie, false, z);
    place(g, i === 2 ? A.panto : lead ? A.roofLead : A.roofCar, true, i === 2 ? 8 : 0);
    if (i < n - 1) mesh(g, A.hoodGeo, M.hood).position.z = L;
    else mesh(g, A.endCap, mat("#d9dad6", 0.5)).position.z = L + 0.005;
    // car number plates by the front door, both sides
    const nm = new THREE.MeshStandardMaterial({ map: A.nums[i % 8], roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), nm); p.position.set(s * (xAtY(2.72) + 0.006), 2.72, z0 + 2.06); p.rotation.y = s * Math.PI / 2; g.add(p); }
  };
  body(nose, 0);
  for (let i = 1; i < n; i++) { const g = new THREE.Group(); g.position.z = i * (BT.carL + BT.gap); root.add(g); cars.push(g); body(g, i); }
  /** seat spots by the windows on the -x side (where the passengers' heads show) */
  const seatsAt = (ci: number) => { const t = ci === 0 ? A.lead : A.car, z0 = ci === 0 ? BT.noseL : 0; return t.wins.map(([a]) => ({ x: -1.15, z: z0 + a + 0.31 })); };
  return { root, cars, heads, cab, seatsAt };
}
