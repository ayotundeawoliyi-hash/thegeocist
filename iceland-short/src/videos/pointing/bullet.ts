// An original bullet train for the Japan short: a long, low duck-bill nose, a white body with a blue band and a thin
// pin stripe, rows of small windows cut through the shell (passengers sit inside and show through them), plug doors,
// grey skirts over the bogies, gangways between cars. Train-local metres: x across (0 = centre line), y up from the
// rail top, z along the train; the nose tip is at z = 0 and the cars run toward +z.
import * as THREE from "three";
import { pbr, box, cyl } from "../barings/real";

export const BT = { cabFloor: 1.45, cabSeats: [[-0.42, 8.12], [0.42, 8.12]] as [number, number][], cabStand: [0.35, 7.62] as [number, number], width: 3.38, roof: 3.62, skirt: 0.42, floor: 1.25, noseL: 11, carL: 25, gap: 0.45, winY: [1.72, 2.3] as [number, number] };
const C = { white: "#f6f7f4", blue: "#1f4fae", pin: "#2a6fd6", glass: "#141c28", skirt: "#8f969e", door: "#e4e6e2", ink: "#16161c" };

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

/** a tube along z from the profile, rings given by (z, sx, sy, y0): x scaled by sx, height above y0 scaled by sy */
function tube(rings: { z: number; sx: number; sy: number; y0: number; u: number }[]) {
  const P = PROFILE, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const r of rings) for (const p of P) { pos.push(p.x * r.sx, r.y0 + (p.y - BT.skirt) * r.sy, r.z); uv.push(r.u, 1 - p.v); }
  const n = P.length;
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------------- paint (canvas textures in the tube's u, v) ----------------
type Paint = (g: CanvasRenderingContext2D, W: number, H: number, vy: (y: number) => number) => void;
function paint(w: number, h: number, col: Paint, alpha?: Paint) {
  const mk = (p: Paint, bg: string) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = bg; g.fillRect(0, 0, w, h);
    // v runs top-down in the canvas (uv.y = 1 - v), y -> canvas row for the left side, mirrored for the right
    p(g, w, h, (y) => vAtY(y) * h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  const map = mk(col, C.white); map.colorSpace = THREE.SRGBColorSpace;
  return { map, alpha: alpha ? mk(alpha, "#ffffff") : undefined };
}
/** both sides: draw a band at heights y0..y1 over u range */
const band = (g: CanvasRenderingContext2D, H: number, vy: (y: number) => number, x0: number, x1: number, y0: number, y1: number) => {
  const a = vy(y1), b = vy(y0); g.fillRect(x0, a, x1 - x0, b - a); g.fillRect(x0, H - b, x1 - x0, b - a);
};
const rrect = (g: CanvasRenderingContext2D, H: number, vy: (y: number) => number, x0: number, x1: number, y0: number, y1: number, r: number) => {
  for (const flip of [false, true]) { const a = vy(y1), b = vy(y0); const top = flip ? H - b : a; g.beginPath(); g.roundRect(x0, top, x1 - x0, b - a, r); g.fill(); }
};

/** one car's body texture: stripe band, pin stripe, windows (cut through), doors at both ends, a little grime low down */
function carPaint(L: number, withDoors = true, cab = false) {
  const W = 4096, H = 512, px = W / L, wins: [number, number][] = [];
  for (let z = cab ? 1.4 : 2.6; z < L - 2.6; z += 1.04) wins.push([z, z + 0.62]);
  const draw = (cut: boolean): Paint => (g, w, h, vy) => {
    if (!cut) {
      g.fillStyle = C.blue; band(g, h, vy, 0, w, 1.18, 1.52);
      g.fillStyle = C.pin; band(g, h, vy, 0, w, 1.62, 1.68);
      const gr = g.createLinearGradient(0, vy(0.9), 0, vy(0.45)); gr.addColorStop(0, "rgba(120,124,130,0)"); gr.addColorStop(1, "rgba(120,124,130,0.35)"); g.fillStyle = gr; band(g, h, vy, 0, w, 0.45, 0.9);
      if (withDoors) for (const z of [0.6, L - 1.6]) { g.strokeStyle = "#9aa0a6"; g.lineWidth = 3; for (const flip of [0, 1]) { const a = vy(2.75), b = vy(0.98), t = flip ? h - b : a; g.strokeRect(z * px, t, 1.0 * px, b - a); } g.fillStyle = "#c8ccd0"; band(g, h, vy, (z + 0.82) * px, (z + 0.88) * px, 1.7, 2.0); }
      g.fillStyle = C.glass; for (const [a, b] of wins) rrect(g, h, vy, a * px - 4, b * px + 4, BT.winY[0] - 0.03, BT.winY[1] + 0.03, 10);
      if (withDoors) for (const z of [0.6, L - 1.6]) { g.fillStyle = C.glass; rrect(g, h, vy, (z + 0.32) * px, (z + 0.68) * px, 1.95, 2.45, 8); }
    } else { g.fillStyle = "#000"; for (const [a, b] of wins) rrect(g, h, vy, a * px, b * px, BT.winY[0], BT.winY[1], 9); }
  };
  return { ...paint(W, H, draw(false), draw(true)), wins };
}

// ---------------- the nose ----------------
const ease = (u: number, k: number) => 1 - Math.pow(1 - u, k);
/** nose rings: s = 0 at the tip, 1 at the joint with the body; a rounded tip, a long low slope, the cab hump */
function noseRings(L: number) {
  const out: { z: number; sx: number; sy: number; y0: number; u: number }[] = [];
  const N = 80, s0 = 0.05;
  for (let i = 0; i <= N; i++) {
    const s = i / N; let sx: number, sy: number;
    if (s < s0) { const e = Math.sqrt(1 - (1 - s / s0) ** 2); sx = 0.56 * e; sy = 0.17 * e; }
    else {
      // a long flat duck bill, then a quick rise to the cab: the roof is ~90 % of full height where the driver sits
      const u = (s - s0) / (1 - s0), t = Math.min(1, Math.max(0, (u - 0.15) / 0.57)), st = t * t * (3 - 2 * t);
      sx = 0.56 + 0.44 * ease(u, 2.4); sy = 0.17 + 0.83 * (0.25 * u + 0.75 * st) + 0.025 * Math.exp(-(((u - 0.74) / 0.1) ** 2));
    }
    out.push({ z: s * L, sx: Math.max(sx, 0.002), sy: Math.min(1, Math.max(sy, 0.002)), y0: BT.skirt + 0.25 * (1 - ease(s, 3)), u: s });
  }
  return out;
}
/** the windshield outline in the nose texture; inset (px) shrinks it for the see-through cut so a dark frame stays */
function visor(g: CanvasRenderingContext2D, w: number, h: number, vy: (y: number) => number, inset: number) {
  const top = vy(2.45) + inset, bot = h - vy(2.45) - inset, mid = h / 2, x0 = 0.63 * w + inset, x1 = 0.855 * w - inset, xf = 0.6 * w + inset;
  g.beginPath(); g.moveTo(x1, top); g.lineTo(x0 + 30, top);
  g.bezierCurveTo(x0 - 10, top, xf, mid - (mid - top) * 0.5, xf, mid); g.bezierCurveTo(xf, mid + (bot - mid) * 0.5, x0 - 10, bot, x0 + 30, bot);
  g.lineTo(x1, bot); g.quadraticCurveTo(x1 + 18, mid, x1, top); g.closePath();
}
function nosePaint() {
  const W = 2048, H = 512;
  const col: Paint = (g, w, h, vy) => {
    // the blue band sweeps down toward the tip; the windshield sits on the hump; headlights low near the tip
    g.fillStyle = C.blue; g.beginPath();
    for (const flip of [false, true]) {
      const Y = (v: number) => (flip ? h - v : v);
      g.moveTo(0.06 * w, Y(vy(0.62))); g.bezierCurveTo(0.35 * w, Y(vy(0.9)), 0.7 * w, Y(vy(1.18)), w, Y(vy(1.18)));
      g.lineTo(w, Y(vy(1.52))); g.bezierCurveTo(0.7 * w, Y(vy(1.52)), 0.3 * w, Y(vy(1.1)), 0.03 * w, Y(vy(0.75))); g.closePath();
    }
    g.fill();
    g.fillStyle = C.pin; band(g, h, vy, 0.62 * w, w, 1.62, 1.68);
    // windshield: a wraparound visor over the cab (both sides above ~2.45 m of the unscaled profile and across the roof),
    // its front edge reaching furthest forward at the roof centre
    g.fillStyle = C.glass; visor(g, w, h, vy, 0); g.fill();
    g.strokeStyle = "#0b0f16"; g.lineWidth = 6; visor(g, w, h, vy, 0); g.stroke();
    // headlights
    for (const flip of [false, true]) { const yy = flip ? h - vy(0.78) : vy(0.78); g.fillStyle = "#2a2e36"; g.beginPath(); g.ellipse(0.13 * w, yy, 0.035 * w, 0.03 * h, 0, 0, 7); g.fill(); g.fillStyle = "#fff7dc"; g.beginPath(); g.ellipse(0.13 * w, yy, 0.022 * w, 0.018 * h, 0, 0, 7); g.fill(); }
    // a small side window for the driver on each side, behind the windshield
    g.fillStyle = C.glass; rrect(g, h, vy, 0.885 * w, 0.95 * w, 1.95, 2.4, 10);
  };
  const alpha: Paint = (g, w, h, vy) => { g.fillStyle = "#000"; visor(g, w, h, vy, 7); g.fill(); };
  // the glass: only inside the windshield cut (white there, black elsewhere), drawn on the shell's own surface
  const gc = document.createElement("canvas"); gc.width = W; gc.height = H; const gg = gc.getContext("2d")!;
  gg.fillStyle = "#000"; gg.fillRect(0, 0, W, H); gg.fillStyle = "#fff"; visor(gg, W, H, (y) => vAtY(y) * H, 6); gg.fill();
  return { ...paint(W, H, col, alpha), glass: new THREE.CanvasTexture(gc) };
}

export type Train = { root: THREE.Group; cars: THREE.Group[]; heads: THREE.MeshStandardMaterial; cab: THREE.Group; seatsAt: (car: number) => { x: number; z: number }[] };
/** n cars, the lead car with the nose; `interior` lights and seats inside every car (passengers are cards added by the
 *  caller at seatsAt) */
export function bulletTrain(n = 4): Train {
  const root = new THREE.Group(), cars: THREE.Group[] = [];
  const bodyMat = (t: { map: THREE.Texture; alpha?: THREE.Texture }) => new THREE.MeshStandardMaterial({ map: t.map, alphaMap: t.alpha ?? null, alphaTest: t.alpha ? 0.5 : 0, side: THREE.FrontSide, roughness: 0.28, metalness: 0.05, envMapIntensity: 1.3 });
  // the shell: painted outside, plain beige inside (seen through the windows), both cut by the same window holes
  const shell = (g: THREE.Group, geo: THREE.BufferGeometry, t: { map: THREE.Texture; alpha?: THREE.Texture }) => {
    const o = new THREE.Mesh(geo, bodyMat(t)); o.castShadow = true; o.receiveShadow = true; g.add(o);
    const i = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#e4dccb", alphaMap: t.alpha ?? null, alphaTest: t.alpha ? 0.5 : 0, side: THREE.BackSide, roughness: 0.85 }));
    i.receiveShadow = true; g.add(i); return o;
  };
  const inner = pbr("#e9e6dc", { rough: 0.8 }), seat = pbr("#3460b8", { rough: 0.85 }), dark = pbr("#2b2f36", { rough: 0.6 });
  const glassM = new THREE.MeshStandardMaterial({ color: "#7d9ab8", transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.4, envMapIntensity: 2.0, depthWrite: false });
  // nose
  const nose = new THREE.Group(); root.add(nose); cars.push(nose);
  const np = nosePaint(), ng = tube(noseRings(BT.noseL));
  shell(nose, ng, np);
  // windshield glass on the shell's own surface, kept only inside the cut (a shrunk copy of the whole nose pokes
  // out wherever the nose rises steeply, as grey patches)
  const glass = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({ color: "#26364a", transparent: true, opacity: 0.3, alphaMap: np.glass, alphaTest: 0.1, roughness: 0.04, metalness: 0.5, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide }));
  glass.renderOrder = 3; nose.add(glass);
  // the cab behind the windshield: dark walls, a desk, room for two cards
  const cab = new THREE.Group(); cab.position.set(0, 0, 0); nose.add(cab);
  // floor at 1.35 m (seated heads land in the middle of the visor), a console under the glass with two dials and a
  // screen, low side panels, a bulkhead at the back
  const cabF = BT.cabFloor, panel = pbr("#3a4048", { rough: 0.6 });
  box(cab, 2.4, 0.06, 3.4, dark, 0, cabF - 0.06, 8.2, 0, false);
  box(cab, 2.2, 0.62, 0.7, panel, 0, cabF, 7.05, 0.04, false); box(cab, 2.0, 0.1, 0.5, pbr("#2a2e34"), 0, cabF + 0.62, 7.1, 0.02, false);
  for (const x of [-0.5, 0.5]) { const d = cyl(cab, 0.11, 0.11, 0.03, pbr("#f4f2ea", { rough: 0.5 }), x, cabF + 0.73, 7.15, 24, false); d.rotation.x = -0.5; }
  box(cab, 0.5, 0.26, 0.04, pbr("#1b2a3a", { emissive: "#5fb0ff", ei: 0.5 }), 0, cabF + 0.72, 7.2, 0.01, false).rotation.x = -0.5;
  for (const x of [-1.25, 1.25]) box(cab, 0.06, 0.8, 2.8, panel, x, cabF, 8.3, 0, false);
  box(cab, 2.8, 2.2, 0.08, pbr("#20242a"), 0, cabF, 9.75, 0, false);
  for (const x of [-0.42, 0.42]) { box(cab, 0.5, 0.42, 0.5, seat, x, cabF, 8.45, 0.05, false); box(cab, 0.5, 0.7, 0.1, seat, x, cabF + 0.42, 8.75, 0.05, false); }
  const heads = new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#fff3d6", emissiveIntensity: 2.2 });
  // lead car body + the cars behind
  const bodyTex = carPaint(BT.carL - BT.noseL, true, true), carTex = carPaint(BT.carL);
  const mkBody = (g: THREE.Group, z0: number, L: number, t: ReturnType<typeof carPaint>) => {
    shell(g, tube([{ z: z0, sx: 1, sy: 1, y0: BT.skirt, u: 0 }, { z: z0 + L, sx: 1, sy: 1, y0: BT.skirt, u: 1 }]), t);
    // inside: floor, ceiling light, seats in pairs facing forward, an end wall
    box(g, 3.2, 0.06, L - 0.2, inner, 0, BT.floor - 0.06, z0 + L / 2, 0, false);
    box(g, 2.2, 0.03, L - 1, pbr("#fffaf0", { emissive: "#fff3dc", ei: 0.9 }), 0, 3.2, z0 + L / 2, 0, false);
    for (const [a] of t.wins) for (const x of [-1.15, -0.62, 0.62, 1.15]) { box(g, 0.48, 0.42, 0.5, seat, x, BT.floor, z0 + a + 0.25, 0.04, false); box(g, 0.48, 0.62, 0.1, seat, x, BT.floor + 0.42, z0 + a + 0.5, 0.04, false); }
    box(g, 3.2, 2.2, 0.08, inner, 0, BT.floor, z0 + L - 0.1, 0, false);
    // skirts and bogies, a gangway bellows at the back
    box(g, 3.1, 0.5, L - 0.4, pbr(C.skirt, { rough: 0.6 }), 0, -0.05, z0 + L / 2, 0.05);
    for (const zz of [z0 + 3, z0 + L - 3]) for (const x of [-0.75, 0.75]) { const w = cyl(g, 0.43, 0.43, 0.14, dark, x, 0.43, zz, 20, false); w.rotation.z = Math.PI / 2; w.position.y = 0.43; }
    box(g, 2.7, 2.9, BT.gap + 0.1, pbr("#1e2126", { rough: 0.9 }), 0, 0.7, z0 + L + BT.gap / 2, 0, false);
  };
  mkBody(nose, BT.noseL, BT.carL - BT.noseL, bodyTex);
  // windows: a faint glass sheet over the holes (keeps a reflection, still see-through)
  const gl = (g: THREE.Group, z0: number, L: number) => { for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(L, BT.winY[1] - BT.winY[0] + 0.1), glassM); p.position.set(s * 1.7, (BT.winY[0] + BT.winY[1]) / 2, z0 + L / 2); p.rotation.y = s * Math.PI / 2; p.renderOrder = 3; p.userData.noqa = true; g.add(p); } };
  gl(nose, BT.noseL, BT.carL - BT.noseL);
  for (const x of [-0.62, 0.62]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), heads); l.position.set(x, 0.86, 1.25); l.rotation.y = Math.PI + (x < 0 ? 0.5 : -0.5); nose.add(l); }
  for (let i = 1; i < n; i++) {
    const g = new THREE.Group(); g.position.z = i * (BT.carL + BT.gap); root.add(g); cars.push(g);
    mkBody(g, 0, BT.carL, carTex); gl(g, 0, BT.carL);
    // a pantograph on the second car
    if (i === 2) { const pm = pbr("#4a4e56", { metal: 0.6, rough: 0.4 }); box(g, 1.2, 0.25, 1.0, pm, 0, BT.roof, 8, 0.04); const a = box(g, 0.06, 0.06, 1.6, pm, 0, BT.roof + 0.6, 8.4); a.rotation.x = 0.6; box(g, 1.6, 0.06, 0.12, pm, 0, BT.roof + 1.1, 8.9); }
  }
  /** seat spots by the windows on the -x side (where the passengers' heads show) */
  const seatsAt = (ci: number) => { const t = ci === 0 ? bodyTex : carTex, z0 = ci === 0 ? BT.noseL : 0; return t.wins.map(([a]) => ({ x: -1.15, z: z0 + a + 0.31 })); };
  return { root, cars, heads, cab, seatsAt };
}
