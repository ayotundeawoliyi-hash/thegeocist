// The footballs of the short, built as real panelled spheres. A ball "scheme" is a set of face normals n_i with
// plane distances h_i (a polyhedron); a direction belongs to the face whose plane the ray hits first (max n.d / h),
// i.e. the gnomonic projection of the polyhedron onto the sphere. That gives the classic 32-panel ball exactly
// (truncated icosahedron: 12 pentagons + 20 hexagons) and, with a smooth warp of the direction, the curved panels of
// the 2010 ball (8, from the cube corners) and the 6-panel ball of 2014 (cube faces, pinwheel warp).
// Each ball: an equirect texture painted per pixel from the same panel function (base colours, grooves, stitches,
// motifs, grip dots) + an icosphere split per panel (so panels can fly apart / assemble) + a seam-glow shell.
import * as THREE from "three";
import { twoTone } from "./shade";
import { ctex } from "./paint";
import { cheapBallTex } from "./art2010";

export type BallKind = "jab" | "gold" | "classic" | "six" | "cheap";
type Scheme = { n: THREE.Vector3[]; h: number[]; warp: number; twist: number };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map(([x, y, z]) => V(x, y, z));
const DOD = (() => {
  const out: THREE.Vector3[] = [], a = 1 / PHI;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) out.push(V(x, y, z));
  for (const s of [-1, 1]) for (const t of [-1, 1]) { out.push(V(0, s * a, t * PHI)); out.push(V(s * a, t * PHI, 0)); out.push(V(s * PHI, 0, t * a)); }
  return out;
})();
const CORNERS = (() => { const o: THREE.Vector3[] = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) o.push(V(x, y, z)); return o; })();
const AXES = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)];
export const SCHEMES: Record<"classic" | "jab" | "six", Scheme> = {
  classic: { n: [...ICO, ...DOD], h: [...ICO.map(() => 2.32744), ...DOD.map(() => 2.26728)], warp: 0, twist: 0 },
  jab: { n: CORNERS, h: CORNERS.map(() => 1), warp: 0.2, twist: 0.0 },
  six: { n: AXES, h: AXES.map(() => 1), warp: 0.0, twist: 0.62 },
};
const tmp = new THREE.Vector3();
/** panel index + margin (0 on a seam, larger inside the panel) for a unit direction */
export const panelOf = (sc: Scheme, x: number, y: number, z: number) => {
  let dx = x, dy = y, dz = z;
  if (sc.warp) { // smooth wobble of the direction: curved seams
    const k = sc.warp;
    dx += k * Math.sin(2.6 * y + 1.1) * Math.cos(1.7 * z); dy += k * Math.sin(2.6 * z + 0.4) * Math.cos(1.7 * x); dz += k * Math.sin(2.6 * x + 2.2) * Math.cos(1.7 * y);
  }
  if (sc.twist) { // pinwheel: rotate about each axis by an amount that grows away from the axis
    const t = sc.twist;
    const ax = t * y * z, ay = t * z * x, az = t * x * y;
    let X = dx, Y = dy * Math.cos(ax) - dz * Math.sin(ax), Z = dy * Math.sin(ax) + dz * Math.cos(ax);
    let X2 = X * Math.cos(ay) + Z * Math.sin(ay), Z2 = -X * Math.sin(ay) + Z * Math.cos(ay); X = X2; Z = Z2;
    X2 = X * Math.cos(az) - Y * Math.sin(az); const Y2 = X * Math.sin(az) + Y * Math.cos(az); dx = X2; dy = Y2; dz = Z;
  }
  const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L;
  let b = -1e9, b2 = -1e9, bi = 0;
  for (let i = 0; i < sc.n.length; i++) {
    const n = sc.n[i], s = (n.x * dx + n.y * dy + n.z * dz) / sc.h[i];
    if (s > b) { b2 = b; b = s; bi = i; } else if (s > b2) b2 = s;
  }
  return { i: bi, m: b - b2 };
};

// ---------------- textures ----------------
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = (c: string): [number, number, number] => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const TET = [V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)];
const JAB_COLS = ["#e0262b", "#f28c28", "#f6c33b", "#7dc242", "#1f9d55", "#16a3b8", "#2a6fdb", "#38389e", "#8e44ad", "#d6336c", "#1d1d1d"].map(hex);
const frameOf = (c: THREE.Vector3) => {
  const up = Math.abs(c.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const e1 = new THREE.Vector3().crossVectors(up, c).normalize(), e2 = new THREE.Vector3().crossVectors(c, e1);
  return [e1, e2];
};
const TETF = TET.map(frameOf);
/** paint an equirect ball texture: f(dir, u, v) -> rgb (0..255) */
const paintBall = (key: string, W: number, H: number, f: (x: number, y: number, z: number) => [number, number, number]) => ctex(key, W, H, (g) => {
  const im = g.createImageData(W, H), d = im.data;
  for (let py = 0; py < H; py++) {
    const lat = (0.5 - (py + 0.5) / H) * Math.PI, cl = Math.cos(lat), y = Math.sin(lat);
    for (let px = 0; px < W; px++) {
      const lon = ((px + 0.5) / W - 0.5) * Math.PI * 2, x = cl * Math.sin(lon), z = cl * Math.cos(lon);
      const c = f(x, y, z), i = (py * W + px) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
});
const mixc = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** the 2010 ball: white, four curved-triangle motifs in eleven colours, aero grooves along the 8 panel seams, fine grip */
const jabColour = (gold: boolean) => (x: number, y: number, z: number): [number, number, number] => {
  const base: [number, number, number] = gold ? [222, 178, 74] : [246, 246, 242];
  let c = base;
  // motif
  let bk = 0, bd = -2;
  for (let k = 0; k < 4; k++) { const t = TET[k], dd = t.x * x + t.y * y + t.z * z; if (dd > bd) { bd = dd; bk = k; } }
  const rho = Math.acos(Math.min(1, bd)), [e1, e2] = TETF[bk];
  const th = Math.atan2(e2.x * x + e2.y * y + e2.z * z, e1.x * x + e1.y * y + e1.z * z);
  const R = 0.66 * (1 + 0.2 * Math.cos(3 * th + bk)) * (1 - 0.06 * Math.cos(6 * th)), q = rho / R;
  const gcols = gold ? [hex("#7a5a14"), hex("#1d1d1d"), hex("#f7e7aa"), hex("#a8781e")] : [JAB_COLS[(bk * 3) % 11], JAB_COLS[(bk * 3 + 4) % 11], JAB_COLS[(bk * 3 + 7) % 11], JAB_COLS[(bk * 3 + 9) % 11]];
  const band = (a: number, b: number, col: [number, number, number]) => { if (q >= a && q < b) c = mixc(c, col, smooth(a, a + 0.012, q) * (1 - smooth(b - 0.012, b, q))); };
  band(0.84, 1.0, gcols[0]); band(0.68, 0.8, gcols[1]); band(0.5, 0.64, gcols[2]);
  // triangle lobes reaching out at the corners (thin tips)
  const tip = Math.cos(3 * th + bk);
  if (tip > 0.86 && q > 1.0 && q < 1.0 + 0.6 * (tip - 0.86) / 0.14) c = mixc(c, gcols[3], 0.95);
  if (q < 0.32 && q > 0.24) c = mixc(c, gcols[3], 0.9);
  // seams + grooves
  const { m } = panelOf(SCHEMES.jab, x, y, z);
  const groove = 1 - smooth(0.004, 0.009, m);
  if (groove > 0) c = mixc(c, gold ? [96, 70, 20] : [150, 156, 166], groove * 0.9);
  if (m > 0.012 && m < 0.08 && ((m * 520) % 1) < 0.18) c = mixc(c, gold ? [180, 140, 50] : [214, 218, 224], 0.6); // aero ridges by the seams
  // grip texture: a fine dot field
  const gx = Math.sin(x * 260) * Math.sin(y * 260) * Math.sin(z * 260);
  if (gx > 0.6) c = mixc(c, [0, 0, 0], 0.05);
  return c;
};
const classicColour = (x: number, y: number, z: number): [number, number, number] => {
  const { i, m } = panelOf(SCHEMES.classic, x, y, z);
  let c: [number, number, number] = i < 12 ? [14, 14, 20] : [246, 246, 240];
  const seam = 1 - smooth(0.0025, 0.006, m);
  c = mixc(c, [55, 55, 62], seam);
  // stitches just inside each seam: short dashes
  if (m > 0.006 && m < 0.012 && Math.sin((x * 1.3 + y * 1.7 + z) * 230) > 0.2) c = mixc(c, i < 12 ? [120, 120, 130] : [150, 150, 158], 0.8);
  // soft wear near the seams (puffed panel read)
  c = mixc(c, [0, 0, 0], 0.12 * (1 - smooth(0.006, 0.05, m)));
  return c;
};
const SIX_COLS = ["#f28c28", "#2a6fdb", "#1f9d55", "#f28c28", "#2a6fdb", "#1f9d55"].map(hex);
const sixColour = (x: number, y: number, z: number): [number, number, number] => {
  const { i, m } = panelOf(SCHEMES.six, x, y, z);
  let c: [number, number, number] = [247, 247, 244];
  if (m > 0.03 && m < 0.17) c = mixc(c, SIX_COLS[i], 0.95 * smooth(0.03, 0.04, m) * (1 - smooth(0.16, 0.17, m)));
  if (m > 0.2 && m < 0.23) c = mixc(c, [20, 20, 26], 0.85);
  c = mixc(c, [110, 116, 126], 1 - smooth(0.004, 0.01, m));
  const gx = Math.sin(x * 210) * Math.sin(y * 210) * Math.sin(z * 210);
  if (gx > 0.45) c = mixc(c, [0, 0, 0], 0.1); // big grip nubs
  return c;
};
export const ballTexture = (k: BallKind) => {
  if (k === "cheap") return cheapBallTex();
  const t = k === "jab" ? paintBall("ball_jab", 2048, 1024, jabColour(false)) : k === "gold" ? paintBall("ball_gold", 2048, 1024, jabColour(true))
    : k === "classic" ? paintBall("ball_classic", 2048, 1024, classicColour) : paintBall("ball_six", 2048, 1024, sixColour);
  t.anisotropy = 16;
  return t;
};
/** seam-only glow map (white where the seams are, black elsewhere) for the heat-bonding shell */
const seamGlow = (k: "jab" | "classic" | "six") => paintBall("seam_" + k, 1024, 512, (x, y, z) => {
  const { m } = panelOf(SCHEMES[k], x, y, z), v = 255 * (1 - smooth(0.012, 0.06, m));
  return [v, v * 0.55, v * 0.2];
});

// ---------------- geometry ----------------
const uvOf = (x: number, y: number, z: number) => [0.5 + Math.atan2(x, z) / (Math.PI * 2), 0.5 + Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI];
/** icosphere triangles grouped by panel; positions on the unit sphere (puffed a little inside each panel) */
const panelGeos = (sc: Scheme | null, detail: number, puff: number) => {
  const src = new THREE.IcosahedronGeometry(1, detail).toNonIndexed(), P = src.attributes.position as THREE.BufferAttribute;
  const groups = new Map<number, { p: number[]; n: number[]; uv: number[] }>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < P.count; t += 3) {
    a.fromBufferAttribute(P, t).normalize(); b.fromBufferAttribute(P, t + 1).normalize(); c.fromBufferAttribute(P, t + 2).normalize();
    tmp.copy(a).add(b).add(c).normalize();
    const id = sc ? panelOf(sc, tmp.x, tmp.y, tmp.z).i : 0;
    let gr = groups.get(id); if (!gr) { gr = { p: [], n: [], uv: [] }; groups.set(id, gr); }
    const uvs = [a, b, c].map((v) => uvOf(v.x, v.y, v.z));
    const us = uvs.map((q) => q[0]);
    if (Math.max(...us) - Math.min(...us) > 0.5) uvs.forEach((q) => { if (q[0] < 0.5) q[0] += 1; });
    [a, b, c].forEach((v, k) => {
      const r = sc && puff ? 1 + puff * smooth(0.0, 0.05, panelOf(sc, v.x, v.y, v.z).m) : 1;
      gr!.p.push(v.x * r, v.y * r, v.z * r); gr!.n.push(v.x, v.y, v.z); gr!.uv.push(uvs[k][0], uvs[k][1]);
    });
  }
  const out: { id: number; geo: THREE.BufferGeometry }[] = [];
  for (const [id, gr] of groups) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(gr.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(gr.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(gr.uv, 2));
    g.computeBoundingSphere(); out.push({ id, geo: g });
  }
  return out;
};
const mats = new Map<string, THREE.Material>();
export const ballMaterial = (k: BallKind) => {
  let m = mats.get(k);
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial({ side: THREE.DoubleSide, map: ballTexture(k), specular: new THREE.Color(k === "gold" ? "#ffe9a0" : "#ffffff").multiplyScalar(k === "gold" ? 0.8 : k === "classic" ? 0.15 : 0.3), shininess: k === "gold" ? 70 : 45 }));
    mats.set(k, m);
  }
  return m;
};
/** a single-mesh ball (match ball, props): radius r */
export const ballMesh = (k: BallKind, r: number, detail = 24) => {
  const geo = panelGeos(null, detail, 0)[0].geo;
  const m = new THREE.Mesh(geo, ballMaterial(k));
  m.scale.setScalar(r); m.castShadow = true;
  return m;
};

/** a hero ball made of separate panels: explode() pushes panels out along their centres, glow() lights the seams */
export class PanelBall {
  group = new THREE.Group();
  panels: { mesh: THREE.Mesh; dir: THREE.Vector3; spin: THREE.Vector3 }[] = [];
  private glowMat: THREE.MeshBasicMaterial | null = null;
  private core: THREE.Mesh;
  constructor(public kind: "jab" | "gold" | "classic" | "six", detail = 40) {
    const sc = SCHEMES[kind === "gold" ? "jab" : kind];
    const puff = kind === "classic" ? 0.018 : kind === "six" ? 0.006 : 0.004;
    const mat = ballMaterial(kind);
    for (const { id, geo } of panelGeos(sc, detail, puff)) {
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true;
      const dir = sc.n[id].clone();
      this.panels.push({ mesh, dir, spin: new THREE.Vector3((id * 0.37) % 1 - 0.5, (id * 0.61) % 1 - 0.5, (id * 0.83) % 1 - 0.5).normalize() });
      this.group.add(mesh);
    }
    // dark inner core shows through the seams when panels part
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.97, 48, 32), new THREE.MeshBasicMaterial({ color: "#16161c" }));
    this.group.add(this.core);
    if (kind !== "gold") {
      this.glowMat = new THREE.MeshBasicMaterial({ map: seamGlow(kind), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(5, 4, 3.4) });
      const shell = new THREE.Mesh(panelGeos(null, 32, 0)[0].geo, this.glowMat); // our own equirect uv
      shell.scale.setScalar(1.012);
      shell.renderOrder = 3; this.group.add(shell);
    }
  }
  /** u = 0 assembled .. 1 far apart; tumble = panel spin while apart */
  explode(u: number, dist = 1.2, tumble = 1.5) {
    for (const p of this.panels) {
      p.mesh.position.copy(p.dir).multiplyScalar(u * dist);
      p.mesh.quaternion.setFromAxisAngle(p.spin, u * tumble);
    }
    this.core.visible = u < 0.15;
  }
  glow(k: number) { if (this.glowMat) this.glowMat.opacity = k; }
}
