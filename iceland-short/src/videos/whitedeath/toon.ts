// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
/** white (Ricks Clips) heads shade to a cool lavender-grey, peach skin to a warm rose */
const shSk = (skin: string): C3 => { const n = parseInt(skin.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return Math.min(r, g, b) > 225 ? [0.86, 0.86, 0.92] : SH_SKIN; };
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  /** football kit: shorts colour + sock colour (legs drawn skin -> sock with an ink rim, short sleeves) */
  shorts?: string; socks?: string; trim?: string; gloves?: string;
  /** long white coat to the knees (dentist) */
  coat?: boolean; tie?: string; chain?: boolean; scarf?: string; yoke?: string;
  beard?: string; glasses?: "sun" | "round";
  /** kit details: shirt number (chest + shorts + back), side panels, sleeve cuffs, sock band, boot stripe, crest colours,
   *  hoops / stripes, a little flag patch on the chest, a horn colour for the vuvuzela */
  num?: string; side?: string; cuff?: string; sockBand?: string; bootTrim?: string; crest?: [string, string]; hoops?: string; stripes?: string;
  patch?: string[]; vuvu?: string; armband?: string;
  /** spacesuit bubble helmet: collar colour (glass bubble over the head + a life-support pack on the back) */
  helmet?: string;
  /** extra detail: shirt collar colour, chest pocket, police-style badge, key ring on the belt */
  collar?: string; pocket?: boolean; badge?: string; keys?: boolean;
  /** White Death: scarf over the mouth, jaw bandage, rifle with white cloth wraps / a scope */
  mask?: string; bandage?: boolean; wrap?: boolean; scope?: boolean;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 8;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  /** hand-drawn mode: amplitude (design units) of a smooth position-based wobble on every path, + a second ink pass */
  static hand = 0; static ph = 0;
  W(x: number, y: number): P2 {
    const A = Pen.hand; if (!A) return [x, y]; const q = Pen.ph * 2.1;
    return [x + A * (Math.sin(x * 0.031 + y * 0.023 + q) + 0.6 * Math.sin(y * 0.071 - x * 0.013 + 1.7 + q)),
      y + A * (Math.cos(y * 0.029 - x * 0.019 + 0.5 + q) + 0.6 * Math.sin(x * 0.067 + y * 0.011 + 2.3 + q))];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    let src = pts;
    if (Pen.hand && pts.length > 1) { // densify long segments so straight edges wobble too
      src = []; const n = pts.length, m = close ? n : n - 1;
      for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 14));
        for (let j = 0; j < k; j++) src.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]); }
      if (!close) src.push(pts[n - 1]);
    }
    src.forEach((p, i) => { const [x0, y0] = this.P(p[0], p[1]), [x, y] = this.W(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = Pen.hand ? w * 0.8 : w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke();
      if (Pen.hand && w > 2) { Pen.ph = 1; this.path(pts, true); g.lineWidth = w * 0.55; g.stroke(); Pen.ph = 0; } }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  /** bold text centred at (x, y) with an ink outline, following the pen rotation */
  text(str: string, x: number, y: number, size: number, fill: string, ol = 0, font = "900", rot = 0) {
    const g = this.g, [px, py] = this.P(x, y), a = (this.rot ? this.rot[0] : 0) + rot;
    g.save(); g.translate(px, py); if (a) g.rotate(a);
    g.font = `${font} ${size}px Inter, "DejaVu Sans", Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    if (ol) { g.lineJoin = "round"; g.lineWidth = ol; g.strokeStyle = INK; g.strokeText(str, 0, 0); }
    g.fillStyle = fill; g.fillText(str, 0, 0); g.restore();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
    this.volume(pts);
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
    this.volume(pts);
  }
  /** toy-3D volume on any filled part: a soft specular highlight up-left, a core shadow down-right, a warm bounce rim */
  volume(pts: P2[]) {
    const g = this.g; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { const [a, b] = this.P(x, y); x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); }
    const w = x1 - x0, h = y1 - y0, R = Math.max(w, h) * 0.75; if (R < 4) return;
    g.save(); this.path(pts, true); g.clip();
    const hi = g.createRadialGradient(x0 + w * 0.3, y0 + h * 0.25, 0, x0 + w * 0.35, y0 + h * 0.3, R);
    hi.addColorStop(0, "rgba(255,255,255,0.42)"); hi.addColorStop(0.45, "rgba(255,255,255,0.06)"); hi.addColorStop(0.75, "rgba(20,24,40,0.12)"); hi.addColorStop(1, "rgba(20,24,40,0.34)");
    g.fillStyle = hi; g.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
    const rim = g.createLinearGradient(x1, y1, x1 - w * 0.25, y1 - h * 0.25); rim.addColorStop(0, "rgba(255,235,215,0.22)"); rim.addColorStop(1, "rgba(255,235,215,0)");
    g.fillStyle = rim; g.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
    g.restore();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x1, y1] = this.P(x0, y0), [x, y] = this.W(x1, y1); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "sad" | "yell" | "cool" | "yawn" | "bored" | "aah" | "wink";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick" | "scream" | "yawn";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  sad: { eye: ["lid", "lid"], brow: [-5, 3], mouth: "frown" },
  yell: { eye: ["squeeze", "squeeze"], brow: [-7, -5], mouth: "scream" },
  cool: { eye: ["lid", "lid"], brow: [1, -2], mouth: "smirk" },
  yawn: { eye: ["squeeze", "squeeze"], brow: [-2, 1], mouth: "yawn" },
  bored: { eye: ["slit", "slit"], brow: [1, 0], mouth: "dash" },
  aah: { eye: ["lid", "lid"], brow: [-4, 3], mouth: "O" },
  wink: { eye: ["happy", "dot"], brow: [-2, -3], mouth: "smirk" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
    case "scream": { // huge open mouth: dark oval, teeth band on top, tongue
      p.ell(mx, my + 5 * u, 15 * u * k, 17 * u, MOUTH, 0);
      p.clip(ellPts(mx, my + 5 * u, 15 * u * k, 17 * u), () => { p.ell(mx, my - 12 * u, 16 * u * k, 6 * u, WHITE, 0); p.ell(mx + 2 * u, my + 18 * u, 9 * u * k, 7 * u, TONGUE, 0); });
      p.ell(mx, my + 5 * u, 15 * u * k, 17 * u, null, 3.4 * u);
      break;
    }
    case "yawn": p.ell(mx, my + 4 * u, 7 * u * k, 10 * u, MOUTH, 3 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};


/** a glass bubble helmet over the head: collar ring, faint glass, ink rim, two highlights */
const helmetOn = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, ow: number) => {
  if (!o.helmet) return;
  const R = 1.2 * Math.max(H.a, H.b);
  p.ell(cx, hc + R * 0.9, R * 0.74, R * 0.2, o.helmet, ow * 0.9);
  p.ell(cx, hc - R * 0.04, R, R * 1.0, "rgba(196,228,255,0.2)", ow * 0.95);
  p.ell(cx - R * 0.42, hc - R * 0.5, R * 0.26, R * 0.11, "rgba(255,255,255,0.78)", 0, 0, 360, -38);
  p.ell(cx + R * 0.55, hc - R * 0.1, R * 0.06, R * 0.2, "rgba(255,255,255,0.5)", 0, 0, 360, 15);
};


/** soft 3D toy look for the round head: a bright highlight up-left, a gentle core shadow and a bounce rim down-right */
const sphereShade = (p: Pen, hp: P2[], cx: number, hc: number, a: number) => {
  const g = p.g, [px, py] = p.P(cx, hc), [qx, qy] = p.P(cx + a, hc), R = Math.hypot(qx - px, qy - py) || a;
  g.save(); p.path(hp, true); g.clip();
  const hi = g.createRadialGradient(px - R * 0.38, py - R * 0.45, R * 0.05, px - R * 0.2, py - R * 0.25, R * 1.25);
  hi.addColorStop(0, "rgba(255,255,255,0.95)"); hi.addColorStop(0.35, "rgba(255,255,255,0.15)"); hi.addColorStop(0.7, "rgba(120,125,150,0.18)"); hi.addColorStop(1, "rgba(80,85,115,0.42)");
  g.fillStyle = hi; g.fillRect(px - R * 1.5, py - R * 1.5, R * 3, R * 3);
  const rim = g.createRadialGradient(px + R * 0.55, py + R * 0.6, 0, px + R * 0.55, py + R * 0.6, R * 0.6);
  rim.addColorStop(0, "rgba(255,240,225,0.28)"); rim.addColorStop(1, "rgba(255,240,225,0)");
  g.fillStyle = rim; g.fillRect(px - R * 1.5, py - R * 1.5, R * 3, R * 3);
  g.restore();
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat === "hood") { // the hood seen all round the face + two loose cloth tails at the back
    const u = H.a / 50, HOOD = o.cap ?? "#eef2f6";
    for (const sd of [1, -1]) {
      const x0 = cx - sd * 0.3 * H.a, y0 = hc + 0.2 * H.b, L = (sd > 0 ? 1.15 : 0.95) * H.b;
      const tail: P2[] = [[x0, y0], [x0 - sd * 0.3 * H.a, y0 + 0.5 * L], [x0 - sd * 0.5 * H.a, y0 + 0.95 * L], [x0 - sd * 0.3 * H.a, y0 + 1.0 * L], [x0 - sd * 0.05 * H.a, y0 + 0.55 * L], [x0 + sd * 0.3 * H.a, y0 + 0.1 * L]];
      p.shadedFill(tail, shade(HOOD, sd > 0 ? 0.93 : 1), mul(HOOD, SH_CLOTH), light, H.a); p.inkRing(tail, ow * 0.8, thick);
    }
    const hb = blobPts(cx, hc + 0.06 * H.b, { ...H, a: H.a * 1.2, b: H.b * 1.16, asym: 0, seed: H.seed + 3 });
    p.shadedFill(hb, HOOD, mul(HOOD, SH_CLOTH), light, H.a * 1.2); p.inkRing(hb, ow * 0.9, thick);
    void u; return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  if (o.hair && o.hat && o.hat !== "hair" && o.hat !== "cap") hatOn(p, { ...o, hat: "hair" }, hp, H, cx, hc, light, seed, facing, side);
  if (o.hat === "viking" || o.hat === "headset" || o.hat === "headmirror" || o.hat === "beanie" || o.hat === "bald" || o.hat === "beret" || o.hat === "makarapa" || o.hat === "hood" || o.hat === "ssh" || o.hat === "budenovka" || o.hat === "furazhka") { extraHat(p, o, hp, H, cx, hc, light, facing, side); return; }
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.35) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};


/** helmets, headsets, the dentist's head mirror, beanies, bald-with-fringe */
const extraHat = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u, a = H.rot;
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const s = side ? 1 : facing || 0;
  const star = (x: number, y: number, r: number, col = "#d8262b") => p.poly(Array.from({ length: 10 }, (_, k) => { const a2 = -Math.PI / 2 + (k * Math.PI) / 5, rr2 = k % 2 ? r * 0.42 : r; return [x + Math.cos(a2) * rr2, y + Math.sin(a2) * rr2] as P2; }), col, 1.4 * u);
  const domeArc = (cutK: number, k: number) => { const cut = crown + cutK * HH, n = hp.length, keep = (y: number) => y < cut;
    const st = Math.max(0, hp.findIndex(([, y], i) => keep(y) && !keep(hp[(i + n - 1) % n][1])));
    return { cut, arc: [...hp.slice(st), ...hp.slice(0, st)].filter(([, y]) => keep(y)).map(([x, y]) => [cx + (x - cx) * k, hc + (y - hc) * k] as P2) }; };
  if (o.hat === "hood") { // cloth over the crown down to the brows, with a soft fold
    const HOOD = o.cap ?? "#eef2f6", { cut, arc } = domeArc(0.27, 1.09);
    if (arc.length < 3) return;
    const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
    for (let i = 1; i < 8; i++) arc.push([x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8 + 5 * u * Math.sin((i / 8) * Math.PI)]);
    p.shadedFill(arc, HOOD, mul(HOOD, SH_CLOTH), light, H.a, 0.35); p.poly(arc, null, ow);
    p.stroke(R([[cx - 0.18 * W, crown + 0.08 * HH], [cx - 0.08 * W, cut - 8 * u]]), 2 * u, mul(HOOD, SH_CLOTH));
    p.stroke(R([[cx + 0.2 * W, crown + 0.1 * HH], [cx + 0.14 * W, cut - 10 * u]]), 2 * u, mul(HOOD, SH_CLOTH));
  } else if (o.hat === "ssh") { // Red Army SSh-36 steel helmet: deep dome, flared skirt, red star
    const col = o.cap ?? "#5d6a44", { cut, arc } = domeArc(0.27, 1.1);
    if (arc.length < 3) return;
    const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
    arc.push([x0 - 0.06 * W, y0 + 6 * u]); arc.push([x1 + 0.06 * W, y1 + 6 * u]);
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow);
    p.band(R([[cx - 0.6 * W, cut + 3 * u], [cx + 0.6 * W, cut + 3 * u]]), shade(col, 0.82), 6 * u, 1.8 * u, "round");
    p.stroke(R([[cx - 0.1 * W, crown + 0.02 * HH], [cx - 0.1 * W, cut - 2 * u]]), 3 * u, mix(col, "#ffffff", 0.25));
    star(...R([[cx + 8 * u * (s || 0.3), crown + 0.2 * HH]])[0], 9 * u);
  } else if (o.hat === "budenovka") { // pointed Red Army cloth hat, big red star on the front, buttoned flaps
    const col = o.cap ?? "#77745f", base = crown + 0.2 * HH;
    const pts: P2[] = R([[cx - 0.58 * W, base + 4 * u], [cx - 0.54 * W, base - 0.16 * HH], [cx - 0.3 * W, base - 0.36 * HH], [cx + 2 * u * s, crown - 0.3 * HH],
      [cx + 0.32 * W, base - 0.36 * HH], [cx + 0.56 * W, base - 0.16 * HH], [cx + 0.58 * W, base + 4 * u]]);
    p.shadedFill(pts, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(pts, null, ow);
    for (const k2 of [-0.3, 0.3]) p.stroke(R([[cx + 2 * u * s, crown - 0.28 * HH], [cx + k2 * W, base]]), 1.6 * u, mul(col, [0.7, 0.7, 0.75]));
    p.dot(...R([[cx + 2 * u * s, crown - 0.3 * HH]])[0], 4 * u, col);
    p.band(R([[cx - 0.6 * W, base], [cx + 0.6 * W, base]]), shade(col, 0.86), 9 * u, 1.8 * u, "round");
    star(...R([[cx + 6 * u * (s || 0.3), base - 0.17 * HH]])[0], 13 * u);
  } else if (o.hat === "furazhka") { // officer's peaked cap: khaki crown, red band, black visor, star
    const col = o.cap ?? "#6d6b4a", yb = crown + 0.28 * HH;
    const top: P2[] = R([[cx - 0.46 * W, yb], [cx - 0.62 * W, yb - 0.2 * HH], [cx - 0.2 * W, yb - 0.3 * HH], [cx + 0.25 * W, yb - 0.31 * HH], [cx + 0.66 * W, yb - 0.21 * HH], [cx + 0.46 * W, yb]]);
    p.shadedFill(top, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(top, null, ow);
    p.band(R([[cx - 0.47 * W, yb - 3 * u], [cx + 0.47 * W, yb - 3 * u]]), "#b3262b", 8 * u, 1.8 * u);
    const [px, py] = R([[cx + 4 * u * (s || 0), yb + 3 * u]])[0]; p.ell(px, py, 30 * u, 0.05 * HH, "#1d1b22", ow, 0, 180, (a * 180) / Math.PI);
    star(...R([[cx + 3 * u * (s || 0), yb - 3 * u]])[0], 6 * u, "#e8c45a");
  } else if (o.hat === "viking" || o.hat === "beanie") {
    // dome over the crown, cut at the brow line
    const cut = crown + (o.hat === "viking" ? 0.36 : 0.33) * HH, k = o.hat === "viking" ? 1.05 : 1.07;
    const n = hp.length, keep = (y: number) => y < cut;
    const st = Math.max(0, hp.findIndex(([, y], i) => keep(y) && !keep(hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(st), ...hp.slice(0, st)].filter(([, y]) => keep(y)).map(([x, y]) => [cx + (x - cx) * k, hc + (y - hc) * k] as P2);
    if (arc.length < 3) return;
    if (o.hat === "viking") {
      for (const sd of side ? [-1] : [-1, 1]) { // horns, ivory, curling up and out
        const bx = cx + sd * 0.42 * W + (side ? -6 * u : 0), by = crown + 0.22 * HH;
        const horn: P2[] = [[bx, by + 6 * u], [bx + sd * 22 * u, by - 4 * u], [bx + sd * 34 * u, by - 34 * u], [bx + sd * 30 * u, by - 44 * u],
          [bx + sd * 20 * u, by - 22 * u], [bx + sd * 2 * u, by - 10 * u]];
        p.poly(R(horn), "#f3e6c4", ow);
      }
      const col = "#9aa3ad";
      p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow);
      p.band(R([[cx - 0.5 * W, cut - 2 * u], [cx + 0.5 * W, cut - 2 * u]]), "#c9a24a", 6 * u, 1.6 * u, "round");
      for (const k2 of [-0.25, 0, 0.25]) p.dot(...R([[cx + k2 * W, cut - 2 * u]])[0], 2.2 * u, "#7a5a22");
    } else {
      const col = o.cap ?? "#2f62b5";
      p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow);
      p.band(R([[cx - 0.5 * W, cut - 4 * u], [cx + 0.5 * W, cut - 4 * u]]), "#f4f1ea", 8 * u, 1.4 * u, "round");
      const [tx, ty] = R([[cx, crown - 4 * u]])[0]; p.ell(tx, ty, 10 * u, 9 * u, "#d8343b", 2.5 * u);
    }
  } else if (o.hat === "makarapa") {
    // a decorated miner's hard hat: painted dome, brim, two big cut-out wings and a little star on the front
    const col = o.cap ?? "#f5c518", deco = o.vuvu ?? "#0a7a3d";
    for (const sd of side ? [-1] : [-1, 1]) {
      const bx = cx + sd * 0.3 * W, by = crown + 0.1 * HH;
      p.poly(R([[bx, by + 8 * u], [bx + sd * 26 * u, by - 26 * u], [bx + sd * 44 * u, by - 20 * u], [bx + sd * 36 * u, by - 46 * u], [bx + sd * 10 * u, by - 30 * u], [bx - sd * 6 * u, by - 4 * u]]), deco, ow);
      p.dot(...R([[bx + sd * 30 * u, by - 26 * u]])[0], 4 * u, col);
    }
    const dome: P2[] = []; for (let i = 0; i <= 24; i++) { const t = Math.PI + (i / 24) * Math.PI; dome.push([cx + Math.cos(t) * 0.53 * W, crown + 0.36 * HH + Math.sin(t) * 0.42 * HH]); }
    p.shadedFill(R(dome), col, mul(col, SH_FELT), light, H.a, 0.3); p.poly(R(dome), null, ow);
    p.band(R([[cx - 0.62 * W, crown + 0.36 * HH], [cx + 0.62 * W, crown + 0.36 * HH]]), col, 8 * u, 1.8 * u, "round");
    p.stroke(R([[cx, crown - 0.04 * HH], [cx, crown + 0.32 * HH]]), 4 * u, mul(col, [0.8, 0.8, 0.8]));
    const [sx, sy] = R([[cx + 10 * u * s, crown + 0.2 * HH]])[0];
    p.poly(Array.from({ length: 10 }, (_, k) => { const a2 = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 4 * u : 9 * u; return [sx + Math.cos(a2) * r, sy + Math.sin(a2) * r] as P2; }), deco, 1.4 * u);
  } else if (o.hat === "headset") {
    // band over the crown, ear cup, boom mic toward the mouth
    p.arc(cx, hc - 4 * u, H.a * 1.04, H.b * 1.02, 195, 345, 6 * u, "#2a2a33");
    const ex = side ? cx - 6 * u : cx - (facing >= 0 ? 1 : -1) * 0.48 * W, ey = hc + 4 * u, sd = side ? -1 : facing >= 0 ? -1 : 1;
    p.ell(ex, ey, 13 * u, 17 * u, "#33343f", ow);
    p.band([[ex + sd * -4 * u, ey + 10 * u], [cx + (side ? 30 : facing * 14) * u - sd * 4 * u, hc + 30 * u]], "#2a2a33", 3.2 * u, 1.2 * u, "round");
    p.ell(cx + (side ? 32 : facing * 14 - sd * 6) * u, hc + 30 * u, 6 * u, 5 * u, "#1d1d24", 1.6 * u);
  } else if (o.hat === "headmirror") {
    p.arc(cx, hc - 2 * u, H.a * 1.0, H.b * 0.42, 180, 360, 5 * u, "#3a3d47");
    const mx = cx + (side ? 26 : 6 * s) * u, my = crown + 0.2 * HH;
    p.ell(mx, my, 17 * u, 17 * u, "#dfe6ee", 3 * u);
    p.ell(mx, my, 11 * u, 11 * u, "#f7fbff", 0);
    p.ell(mx, my, 3.5 * u, 3.5 * u, "#3a3d47", 0);
    p.arc(mx - 4 * u, my - 4 * u, 9 * u, 9 * u, 200, 250, 2.4 * u, WHITE);
  } else if (o.hat === "beret") {
    const col = o.cap ?? "#22242e", [bx, by] = R([[cx + 6 * u * (s || 1), crown + 0.1 * HH]])[0];
    p.ell(bx, by, 0.56 * W, 0.17 * HH, col, ow, 0, 360, (a * 180) / Math.PI - 6);
    p.ell(bx - 4 * u, by - 0.16 * HH, 4 * u, 6 * u, col, 2.4 * u);
  } else if (o.hat === "bald") {
    const col = o.hair ?? "#c9c4bd";
    for (const sd of side ? [-1] : [-1, 1]) {
      const fx2 = cx + sd * 0.47 * W + (side ? -10 * u : 0);
      p.poly(R([[fx2, hc - 14 * u], [fx2 + sd * 7 * u, hc - 4 * u], [fx2 + sd * 6 * u, hc + 16 * u], [fx2 - sd * 6 * u, hc + 12 * u], [fx2 - sd * 4 * u, hc - 10 * u]]), col, ow * 0.8);
    }
  }
};

/** sunglasses / round glasses, beard (drawn over the face) */
const faceExtras = (p: Pen, o: Outfit, cx: number, hc: number, W: number, facing: number, side: boolean) => {
  const u = W / 100;
  if (o.beard) {
    const bx = cx + (side ? 26 : 6 * facing) * u, w = side ? 0.3 * W : 0.42 * W, y0 = hc + 10 * u;
    const pts: P2[] = [[bx - w, y0], [bx - w * 0.9, y0 + 22 * u], [bx - w * 0.5, y0 + 40 * u], [bx, y0 + 46 * u], [bx + w * 0.5, y0 + 40 * u], [bx + w * 0.9, y0 + 22 * u], [bx + w, y0],
      [bx + w * 0.55, y0 + 18 * u], [bx, y0 + 22 * u], [bx - w * 0.55, y0 + 18 * u]];
    p.poly(pts, o.beard, 3.2 * u);
  }
  if (o.glasses) {
    const fx = cx + (side ? 27 : 7 * facing) * u, ey = hc;
    const lenses = side ? [fx] : [fx - 13 * u, fx + 13 * u];
    for (const x of lenses) {
      if (o.glasses === "sun") p.poly(rrect(x - 11 * u, ey - 7 * u, x + 11 * u, ey + 8 * u, 5 * u), "#17171d", 2.4 * u);
      else p.ell(x, ey, 10 * u, 10 * u, null, 2.6 * u);
    }
    if (!side) p.stroke([[fx - 2 * u, ey - 2 * u], [fx + 2 * u, ey - 2 * u]], 2.6 * u);
    if (o.glasses === "sun") for (const x of lenses) p.stroke([[x - 6 * u, ey - 3 * u], [x - 2 * u, ey - 5 * u]], 1.8 * u, "#6f7480");
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "aim" | "hold" | "snowball" | "binoc" | "vuvuzela" | "ball" | "icecream" | "shako" | ["hammer", number] | "drill" | "mirror" | "mic" | "clipboard" | "brush" | "megaphone" | "thumb" | "phone";
/** both-arm poses: up = V over the head (k = spread), clap = hands meet over the head at k = 1, fists = bent celebration */
export type ArmPose = { kind: "up" | "clap" | "fists" | "cross" | "shrug"; k: number };

/** the clean channel style: every character has the same round white head */
const WHITE_HEAD = "#f7f5f0";
const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 168, torso: 0.76, legs: 0.95, tw: 0.7 },
  stout: { a: 142, torso: 0.92, legs: 0.98, tw: 0.9 },
  kid: { a: 130, torso: 0.68, legs: 0.78, tw: 0.7 },
};

/** limb with a thin ink rim */
const limb = (p: Pen, pts: P2[], col: string, w: number, rim: number) => { p.stroke(pts, w + 2 * rim, INK); p.stroke(pts, w, col); };
const hand = (p: Pen, at: P2, u: number, gloves?: string) => {
  if (gloves) { // keeper glove: big padded palm, three finger bumps, a dark wrist strap with a white stripe
    const [x, y] = at;
    for (const k of [-1, 0, 1]) { p.dot(x + k * 6 * u, y - 9 * u, 6.2 * u); p.dot(x + k * 6 * u, y - 9 * u, 4.4 * u, gloves); }
    p.dot(x, y, 12 * u); p.dot(x, y, 10 * u, gloves);
    p.dot(x - 2 * u, y - 2 * u, 5 * u, mix(gloves, "#ffffff", 0.45));
    p.band([[x - 9 * u, y + 9 * u], [x + 9 * u, y + 9 * u]], "#22242e", 5 * u, 1.4 * u, "round");
    p.stroke([[x - 6 * u, y + 9 * u], [x + 6 * u, y + 9 * u]], 1.6 * u, "#f4f1ea");
  } else p.dot(at[0], at[1], 5.5 * u);
};
/** props held in the right hand at (hx, hy): dental drill, dental mirror, giant toothbrush, microphone, clipboard */
const heldProp = (p: Pen, prop: string, hx: number, hy: number, u: number) => {
  if (prop === "drill") {
    p.stroke(curve([hx - 2 * u, hy + 8 * u], [hx - 16 * u, hy + 40 * u], [hx - 4 * u, hy + 80 * u]), 3 * u, "#7a8794");
    p.band([[hx - 3 * u, hy + 10 * u], [hx + 14 * u, hy - 44 * u]], "#eef2f4", 7 * u, 1.8 * u, "round");
    p.band([[hx + 14 * u, hy - 44 * u], [hx + 24 * u, hy - 47 * u]], "#9aa6b2", 4 * u, 1.4 * u, "round");
    p.stroke([[hx + 25 * u, hy - 47 * u], [hx + 31 * u, hy - 47 * u]], 1.6 * u, "#3a3d47");
  } else if (prop === "mirror") {
    p.band([[hx, hy + 6 * u], [hx + 10 * u, hy - 42 * u]], "#c9ccd2", 3.4 * u, 1.2 * u, "round");
    p.ell(hx + 12 * u, hy - 49 * u, 7 * u, 7 * u, "#e9f3fb", 2 * u);
  } else if (prop === "brush") {
    p.band([[hx - 4 * u, hy + 34 * u], [hx + 20 * u, hy - 86 * u]], "#4fa3e0", 9 * u, 2 * u, "round");
    const bx = hx + 18 * u, by = hy - 78 * u;
    p.poly([[bx, by - 4 * u], [bx + 24 * u, by - 2 * u], [bx + 22 * u, by - 32 * u], [bx - 2 * u, by - 30 * u]], "#ffffff", 2 * u);
    for (let i = 0; i < 4; i++) p.stroke([[bx + 3 * u + i * 6 * u, by - 6 * u], [bx + 3 * u + i * 6 * u, by - 28 * u]], 2.4 * u, "#9fd4ff");
  } else if (prop === "mic") {
    p.band([[hx, hy + 16 * u], [hx + 2 * u, hy - 14 * u]], "#2b2b33", 6 * u, 1.4 * u, "round");
    p.ell(hx + 2 * u, hy - 22 * u, 9 * u, 9 * u, "#3b3d48", 2 * u);
    p.stroke([[hx - 6 * u, hy - 22 * u], [hx + 10 * u, hy - 22 * u]], 1.2 * u, "#8a8d99");
  } else if (prop === "phone") { // seen from the back: dark case, camera lenses, the screen glow round the edge
    p.poly(rrect(hx - 15 * u, hy - 44 * u, hx + 15 * u, hy + 12 * u, 6 * u), "#9fd4ff", 2.2 * u);
    p.poly(rrect(hx - 12 * u, hy - 41 * u, hx + 12 * u, hy + 9 * u, 5 * u), "#2b2d36", 0);
    p.poly(rrect(hx - 9 * u, hy - 37 * u, hx + 1 * u, hy - 25 * u, 3 * u), "#16161c", 0);
    p.ell(hx - 5.5 * u, hy - 34 * u, 2.4 * u, 2.4 * u, "#5a6070", 0); p.ell(hx - 5.5 * u, hy - 28 * u, 2.4 * u, 2.4 * u, "#5a6070", 0);
  } else if (prop === "megaphone") {
    p.poly([[hx - 4 * u, hy - 12 * u], [hx + 16 * u, hy - 14 * u], [hx + 52 * u, hy - 34 * u], [hx + 56 * u, hy + 10 * u], [hx + 16 * u, hy + 4 * u], [hx - 4 * u, hy + 2 * u]], "#f4f1ea", 2.6 * u);
    p.ell(hx + 54 * u, hy - 12 * u, 6 * u, 22 * u, "#d8343b", 2.4 * u);
    p.band([[hx + 4 * u, hy + 2 * u], [hx + 6 * u, hy + 18 * u]], "#22242e", 5 * u, 1.4 * u, "round");
  } else if (prop === "thumb") {
    p.poly(rrect(hx - 8 * u, hy - 6 * u, hx + 8 * u, hy + 10 * u, 5 * u), "#ffe2c2", 2 * u);
    p.poly(rrect(hx - 4 * u, hy - 24 * u, hx + 4 * u, hy - 2 * u, 4 * u), "#ffe2c2", 2 * u);
  } else if (prop === "clipboard") {
    p.poly(rrect(hx - 26 * u, hy - 40 * u, hx + 26 * u, hy + 30 * u, 4 * u), "#b07a45", 2.4 * u);
    p.poly(rrect(hx - 21 * u, hy - 32 * u, hx + 21 * u, hy + 25 * u, 2 * u), "#f6f3ea", 1.4 * u);
    for (let i = 0; i < 4; i++) p.stroke([[hx - 15 * u, hy - 20 * u + i * 11 * u], [hx + (i % 2 ? 6 : 14) * u, hy - 20 * u + i * 11 * u]], 2 * u, "#8c93a3");
    p.poly(rrect(hx - 9 * u, hy - 45 * u, hx + 9 * u, hy - 36 * u, 2 * u), "#c9ccd2", 1.6 * u);
    p.dot(hx + 20 * u, hy + 8 * u, 5.5 * u);
  }
};
/** clothing details clipped to the torso: jersey collar + trim band, sweater yoke, coat lapels + pocket, tie, chain */
const torsoExtras = (p: Pen, o: Outfit, tcx: number, chin: number, bot: number, ta: number, HH: number, u: number, facing: number) => {
  const nx = tcx + 3 * u * facing;
  if (o.yoke) { // Icelandic sweater: patterned yoke round the shoulders
    p.band([[tcx - 1.4 * ta, chin + 0.1 * HH], [tcx + 1.4 * ta, chin + 0.1 * HH]], o.yoke, 0.3 * HH, 0);
    for (let i = -8; i <= 8; i++) {
      const x = tcx + i * 9 * u, y = chin + 0.1 * HH;
      p.poly([[x - 4 * u, y], [x, y - 6 * u], [x + 4 * u, y], [x, y + 6 * u]], "#f4f1ea", 0);
      p.dot(x + 4.5 * u, y + 11 * u, 2 * u, "#f4f1ea"); p.dot(x + 4.5 * u, y - 11 * u, 2 * u, "#f4f1ea");
    }
  }
  if (o.shorts) {
    const tc = o.trim ?? "#ffffff";
    if (o.stripes) for (let i = -4; i <= 4; i += 2) p.band([[tcx + i * 0.24 * ta, chin - 0.2 * HH], [tcx + i * 0.24 * ta, bot + 0.2 * HH]], o.stripes, 0.2 * ta, 0);
    if (o.hoops) for (let i = 0; i < 4; i++) { const y = chin + 0.22 * HH + i * 0.26 * HH; p.band([[tcx - 1.5 * ta, y], [tcx + 1.5 * ta, y]], o.hoops, 0.11 * HH, 0); }
    if (o.side) for (const sd of [-1, 1]) {
      p.band([[tcx + sd * 0.93 * ta, chin + 0.1 * HH], [tcx + sd * 0.86 * ta, bot + 0.1 * HH]], o.side, 0.2 * ta, 0);
      p.stroke([[tcx + sd * 0.8 * ta, chin + 0.16 * HH], [tcx + sd * 0.74 * ta, bot]], 1.6 * u, mix(o.side, INK, 0.5));
    }
    p.poly([[nx - 16 * u, chin - 2 * u], [nx + 16 * u, chin - 2 * u], [nx, chin + 0.17 * HH]], tc, 1.8 * u);
    p.poly([[nx - 10 * u, chin - 3 * u], [nx + 10 * u, chin - 3 * u], [nx, chin + 0.1 * HH]], WHITE_HEAD, 0);
    if (o.trim) for (const s of [-1, 1]) p.band([[tcx + s * 0.55 * ta, chin + 0.02 * HH], [tcx + s * 1.1 * ta, chin + 0.2 * HH]], o.trim, 4 * u, 0);
    // crest on the wearer's left chest (screen right), a little maker chevron on the other side, the number below
    const cy = chin + 0.3 * HH, cxr = tcx + 0.42 * ta + 2 * u * facing, cxl = tcx - 0.42 * ta + 2 * u * facing;
    if (o.crest) {
      const w = 11 * u, h = 13 * u;
      p.poly([[cxr - w, cy - h], [cxr + w, cy - h], [cxr + w, cy + 2 * u], [cxr, cy + h], [cxr - w, cy + 2 * u]], o.crest[0], 1.8 * u);
      p.poly([[cxr - w * 0.55, cy - h * 0.55], [cxr + w * 0.55, cy - h * 0.55], [cxr + w * 0.55, cy + u], [cxr, cy + h * 0.55], [cxr - w * 0.55, cy + u]], o.crest[1], 0);
      p.dot(cxr, cy - 2 * u, 2.6 * u, o.crest[0]);
    }
    if (o.patch) { // a tiny flag patch (horizontal bands)
      const w = 10 * u, h = 7 * u, n = o.patch.length;
      o.patch.forEach((c, i) => p.poly([[cxr - w, cy - h + (2 * h * i) / n], [cxr + w, cy - h + (2 * h * i) / n], [cxr + w, cy - h + (2 * h * (i + 1)) / n], [cxr - w, cy - h + (2 * h * (i + 1)) / n]], c, 0));
      p.poly([[cxr - w, cy - h], [cxr + w, cy - h], [cxr + w, cy + h], [cxr - w, cy + h]], null, 1.4 * u);
    }
    p.stroke([[cxl - 7 * u, cy - 5 * u], [cxl, cy + 2 * u], [cxl + 7 * u, cy - 5 * u]], 2.6 * u, tc);
    if (o.num) p.text(o.num, tcx + 3 * u * facing, chin + 0.62 * HH, 0.3 * HH, tc, 3.2 * u);
  }
  if (o.coat) {
    p.poly([[nx - 18 * u, chin - 2 * u], [nx + 18 * u, chin - 2 * u], [nx, chin + 0.3 * HH]], o.tie ? "#cfe4f2" : "#8fc6d8", 1.6 * u);
    for (const s of [-1, 1]) p.stroke([[nx + s * 18 * u, chin - 2 * u], [nx + s * 4 * u, chin + 0.34 * HH], [nx + s * 3 * u, bot]], 2 * u);
    p.poly(rrect(tcx + 0.25 * ta, chin + 0.28 * HH, tcx + 0.7 * ta, chin + 0.42 * HH, 2 * u), "#eef2f4", 1.6 * u);
    p.band([[tcx + 0.4 * ta, chin + 0.31 * HH], [tcx + 0.42 * ta, chin + 0.2 * HH]], "#3f6fb5", 2.2 * u, 0.8 * u);
  }
  if (o.tie) {
    if (!o.coat) p.poly([[nx - 13 * u, chin - 2 * u], [nx + 13 * u, chin - 2 * u], [nx, chin + 0.22 * HH]], "#f4f1ea", 1.6 * u);
    p.poly([[nx - 4 * u, chin + 2 * u], [nx + 4 * u, chin + 2 * u], [nx + 6 * u, chin + 0.5 * HH], [nx, chin + 0.58 * HH], [nx - 6 * u, chin + 0.5 * HH]], o.tie, 1.6 * u);
  }
  if (o.collar) for (const sd of [-1, 1]) p.poly([[nx, chin + 1 * u], [nx + sd * 17 * u, chin - 3 * u], [nx + sd * 15 * u, chin + 0.13 * HH]], o.collar, 1.6 * u);
  if (o.pocket) { const px = tcx - 0.45 * ta + 2 * u * facing, py = chin + 0.28 * HH; p.poly(rrect(px - 9 * u, py, px + 9 * u, py + 0.15 * HH, 1.5 * u), mul(o.jacket, [0.86, 0.86, 0.9]), 1.4 * u);
    p.stroke([[px - 9 * u, py + 3 * u], [px + 9 * u, py + 3 * u]], 1 * u, mul(o.jacket, [0.6, 0.6, 0.7])); p.dot(px + 5 * u, py - 2 * u, 1.6 * u, "#e8e4da"); }
  if (o.badge) { const bx = tcx + 0.45 * ta + 2 * u * facing, by = chin + 0.3 * HH, pts: P2[] = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2, r = (i % 2 ? 5 : 10) * u; pts.push([bx + r * Math.cos(a), by + r * Math.sin(a)]); }
    p.poly(pts, o.badge, 1.4 * u); p.dot(bx, by, 3 * u, mix(o.badge, "#ffffff", 0.45)); }
  if (o.keys) { const kx = tcx + 0.62 * ta, ky = bot - 0.2 * HH; p.ell(kx, ky, 6 * u, 6 * u, null, 1.8 * u);
    [[-0.5, 1], [0.1, 1.2], [0.6, 0.9]].forEach(([a, l], i) => { const x1 = kx + Math.sin(a) * 14 * u * l, y1 = ky + 6 * u + Math.cos(a) * 14 * u * l;
      p.stroke([[kx + Math.sin(a) * 5 * u, ky + 5 * u], [x1, y1]], 3.4 * u, INK); p.stroke([[kx + Math.sin(a) * 5 * u, ky + 5 * u], [x1, y1]], 1.8 * u, i % 2 ? "#e8c45a" : "#c9ccd2"); }); }
  if (o.chain) for (let i = 0; i <= 12; i++) { const a = rad(20 + i * 11.7); p.dot(nx + 22 * u * Math.cos(a), chin + 0.02 * HH + 0.24 * HH * Math.sin(a), 2.6 * u, "#f2c230"); }
};
const scarfOn = (p: Pen, col: string, tcx: number, chin: number, ta: number, HH: number, u: number, facing: number) => {
  p.band([[tcx - 0.62 * ta, chin + 2 * u], [tcx + 0.62 * ta, chin + 2 * u]], col, 0.1 * HH, 2 * u, "round");
  const s = facing || 1, x = tcx + s * 0.32 * ta;
  p.poly([[x - 7 * u, chin + 4 * u], [x + 7 * u, chin + 4 * u], [x + 9 * u, chin + 0.5 * HH], [x - 5 * u, chin + 0.5 * HH]], col, 2 * u);
  for (const k of [0.22, 0.36]) p.stroke([[x - 7 * u, chin + k * HH], [x + 8 * u, chin + k * HH]], 4 * u, "#f4f1ea");
};

/** a Mosin-Nagant from the butt to the muzzle: wooden stock, steel barrel, iron sights (front post), optional white cloth
 *  wraps (Simo's) or a scope with a glass lens */
export const rifleArt = (p: Pen, a: P2, b: P2, u: number, wrap: boolean, scope: boolean, _s = 1) => {
  const at = (k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = dy / L, ny = -dx / L;   // n = "up" side of the gun
  const off = (q: P2, d: number): P2 => [q[0] + nx * d * u, q[1] + ny * d * u];
  p.poly([off(a, 7), off(at(0.26), 4), off(at(0.26), -5), off(a, -9)], "#8a5630", 2.2 * u);           // butt
  p.band([at(0.24), at(0.8)], "#8a5630", 7 * u, 2 * u, "round");                                        // fore-stock
  p.band([off(at(0.3), 3.5), off(b, 3.5)], "#43474f", 3 * u, 1.4 * u, "round");                         // barrel
  p.poly([off(at(0.32), 6), off(at(0.42), 6), off(at(0.42), 1), off(at(0.32), 1)], "#43474f", 1.6 * u);  // receiver
  p.band([off(at(0.37), 2), off(at(0.37), -9)], "#2b2d33", 2 * u, 1 * u, "round");                       // bolt handle
  p.band([off(at(0.985), 4), off(at(0.985), 9)], "#2b2d33", 2 * u, 1 * u, "round");                      // front sight post
  p.band([off(at(0.5), 6), off(at(0.53), 6)], "#2b2d33", 3 * u, 1 * u, "round");                         // rear sight
  if (wrap) for (const k of [0.1, 0.17, 0.55, 0.64, 0.73]) p.band([off(at(k), 9), off(at(k + 0.025), -8)], "#f4f6f2", 4.5 * u, 1.4 * u, "round");
  if (scope) {
    p.band([off(at(0.3), 12), off(at(0.55), 12)], "#2b2d33", 7 * u, 1.6 * u, "round");
    const [lx, ly] = off(at(0.555), 12); p.ell(lx, ly, 2.6 * u, 5 * u, "#bfe6ff", 1.4 * u, 0, 360, (Math.atan2(dy, dx) * 180) / Math.PI);
  }
};

/** 3D props: with PROPS.on the 2D rifle / scope / binoculars / snowball / clipboard are left off the card and their
 *  design-space placement is recorded instead (cast.ts turns it into real 3D models held by the card) */
export type PropRec = { kind: "aim" | "hold" | "order" | "side" | "snowball" | "binoc" | "clipboard"; a: P2; b?: P2; hands: P2[]; u: number;
  wrap?: boolean; scope?: boolean; gloves?: string; front: boolean };
export const PROPS = { on: false, recs: [] as PropRec[] };

/** the hat alone, centred in a size x size canvas (a hat shot off a head); same geometry as bodyFront's head */
export const hatOnly = (p: Pen, o: Outfit, size: number, seed = 1, light = DEF_LIGHT) => {
  const Bd = BUILD[o.build ?? "adult"], H = headBlob(seed, Bd.a, 0), W = 2 * H.a, sc = size / (1.5 * W), g = p.g;
  g.save(); g.translate(size / 2, size / 2); g.scale(sc, sc); g.translate(-300, 1.05 * H.b);
  extraHat(p, o, blobPts(300, 0, H), H, 300, 0, light, 0, false);
  g.restore();
};
/** design-space head of a standing front-view character: centre y, crown y, hat-card centre y, head width */
export const headInfo = (o: Outfit, seed = 1) => {
  const Bd = BUILD[o.build ?? "adult"], H = headBlob(seed, Bd.a, 0), HH = 2 * H.b;
  const chin = 975 - Bd.legs * HH - Bd.torso * HH, hc = chin - H.b;
  return { hc, crown: hc - H.b, hat: hc - 1.05 * H.b, W: 2 * H.a, HH };
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number; arms?: ArmPose; tuck?: number; back?: boolean;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1, arms: armPose, tuck = 0 } = opts;
  PROPS.recs = [];
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? WHITE_HEAD, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 3.4 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol: string = "#f2f2ee";
  const legW = 4.2 * u, footW = 6.5 * u;
  /** a leg: plain dark stick, or (football kit) skin thigh + coloured sock with a thin ink rim */
  const leg = (pts: P2[]) => {
    if (!o.shorts) { p.stroke(pts, legW, legCol); return; }
    const cut = Math.floor(pts.length * 0.45);
    limb(p, pts.slice(0, cut + 1), mul(skin, shSk(skin)), 6.4 * u, 2.2 * u);
    limb(p, pts.slice(cut), o.socks ?? WHITE, 7.4 * u, 2.2 * u);
    const sb = o.sockBand ?? o.trim;
    if (sb) p.stroke(pts.slice(cut, cut + 2), 7.4 * u, sb);
  };
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      leg(curve(h, k, f));
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      leg(curve(h, k, f));
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L + tuck * 0.42 * HH;
      const hx = 300 + side * 15 * u, fx = 300 + side * (22 + 10 * tuck) * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16 + 26 * u * tuck), (hipY + fy) / 2 - up * 0.08];
      leg(curve([hx, hipY], k, [fx, fy]));
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  if (o.shorts) {
    const t0 = hipY - 0.1 * HH, b0 = hipY + (mode === "sit" ? 0.16 : 0.3) * HH, w0 = 0.33 * W, w1 = (mode === "sit" ? 0.42 : 0.37) * W;
    const sp: P2[] = [[300 - w0, t0], [300 + w0, t0], [300 + w1, b0], [300 + 3 * u, b0], [300, b0 - 0.08 * HH], [300 - 3 * u, b0], [300 - w1, b0]];
    p.gradFill(sp, o.shorts, mul(o.shorts, SH_CLOTH), light);
    if (o.trim) for (const sd of [-1, 1]) p.band([[300 + sd * (w0 - 2 * u), t0 + 3 * u], [300 + sd * (w1 - 3 * u), b0 - 2 * u]], o.trim, 3.4 * u, 0);
    if (o.num && !opts.back) p.text(o.num, 300 - 0.2 * W, b0 - 0.1 * HH, 0.13 * HH, o.trim ?? "#ffffff", 2 * u);
    p.poly(sp, null, ow * 0.8);
  }
  if (o.coat && mode !== "sit") {
    const t0 = torsoBot - 0.15 * HH, b0 = sole - 0.62 * Bd.legs * HH, w0 = 0.4 * W, w1 = 0.46 * W;
    const cp: P2[] = [[300 - w0, t0], [300 + w0, t0], [300 + w1, b0], [300 + 4 * u, b0 + 2 * u], [300 - 4 * u, b0 + 2 * u], [300 - w1, b0]];
    p.gradFill(cp, o.jacket, mul(o.jacket, SH_CLOTH), light); p.poly(cp, null, ow * 0.85);
    p.stroke([[300 + 2 * u, t0], [300 + 4 * u, b0]], 2.2 * u);
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (armPose) for (const side of [-1, 1]) {
    const S = sh(side), k = clamp(armPose.k, 0, 1);
    let E: P2, Hd: P2;
    if (armPose.kind === "up") { E = [tcx + side * (T.a * 1.05 + 10 * u + 8 * u * k), S[1] - 0.3 * HH]; Hd = [tcx + side * (T.a * 1.1 + 14 * u + 26 * u * k), S[1] - 0.74 * HH]; }
    else if (armPose.kind === "clap") { E = [tcx + side * (T.a * 1.1 + 14 * u - 12 * u * k), S[1] - 0.36 * HH]; Hd = [tcx + side * ((T.a * 1.15 + 24 * u) * (1 - k) + 5 * u * k), S[1] - 0.8 * HH - 0.06 * HH * k]; }
    else if (armPose.kind === "fists") { E = [tcx + side * (T.a * 1.2 + 16 * u), S[1] + 0.2 * HH]; Hd = [tcx + side * (T.a * 0.95 + 8 * u), S[1] - 0.2 * HH - 0.12 * HH * k]; }
    else if (armPose.kind === "cross") { E = [tcx + side * (T.a * 1.12 + 6 * u), S[1] + 0.36 * HH]; Hd = [tcx - side * 0.3 * T.a, S[1] + 0.3 * HH]; }
    else { E = [tcx + side * (T.a * 1.2 + 10 * u), S[1] + 0.3 * HH]; Hd = [tcx + side * (T.a * 1.35 + 22 * u), S[1] + 0.06 * HH - 0.06 * HH * k]; }
    arms.push({ pts: [S, E, Hd], front: armPose.kind === "cross" });
  }
  else if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else if (prop === "aim" || prop === "hold" || prop === "binoc") {
    const s = facing || 1, Sn = sh(s), Sf = sh(-s);
    if (prop === "aim") {
      arms.push({ pts: [Sf, [tcx - s * 0.1 * T.a, Sf[1] + 0.34 * HH], [tcx + s * 0.4 * T.a, chin - 0.06 * HH]], front: true });
      arms.push({ pts: [Sn, [tcx + s * (1.2 * T.a + 8 * u), Sn[1] + 0.3 * HH], [tcx + s * (1.45 * T.a + 30 * u), chin - 0.1 * HH]], front: true });
    } else if (prop === "hold") {
      arms.push({ pts: [Sf, [tcx - s * (1.0 * T.a + 6 * u), Sf[1] + 0.42 * HH], [tcx - s * 0.2 * T.a, Sf[1] + 0.62 * HH]], front: true });
      arms.push({ pts: [Sn, [tcx + s * (1.1 * T.a + 6 * u), Sn[1] + 0.32 * HH], [tcx + s * 0.55 * T.a, Sn[1] + 0.2 * HH]], front: true });
    } else {
      arms.push({ pts: [Sf, [tcx - s * (1.05 * T.a + 6 * u), Sf[1] + 0.2 * HH], [300 - 16 * u + 6 * u * s, hc + 0.14 * HH]], front: true });
      arms.push({ pts: [Sn, [tcx + s * (1.1 * T.a + 6 * u), Sn[1] + 0.2 * HH], [300 + 16 * u + 6 * u * s, hc + 0.14 * HH]], front: true });
    }
  }
  else if (prop === "snowball") arms.push({ pts: hang(-(facing || 1), 0), front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "drill" || prop === "mirror" || prop === "brush" || prop === "mic" || prop === "clipboard" || prop === "megaphone" || prop === "thumb" || prop === "vuvuzela" || prop === "ball" || prop === "phone") {
      const S = sh(1);
      const Hd: P2 = prop === "vuvuzela" ? [300 + 0.42 * W, chin - 0.55 * HH] : prop === "ball" ? [tcx + 0.2 * T.a, S[1] + 0.3 * HH] : prop === "clipboard" ? [tcx + 0.5 * T.a, S[1] + 0.42 * HH] : prop === "mic" ? [tcx + 0.3 * T.a, S[1] + 0.1 * HH] : prop === "phone" ? [tcx + 0.15 * T.a, S[1] + 0.22 * HH]
        : prop === "megaphone" ? [tcx + 0.9 * T.a + 6 * u, S[1] + 0.02 * HH] : prop === "thumb" ? [tcx + 1.15 * T.a + 14 * u, S[1] - 0.02 * HH] : [tcx + 1.1 * T.a + 12 * u, S[1] - 0.06 * HH];
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 8 * u, S[1] + 0.4 * HH], Hd], front: true });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const drawArm = (a: Arm) => {
    const pts = curve(a.pts[0], a.pts[1], a.pts[2]);
    if (o.shorts) { // short sleeve in the jersey colour, bare forearm
      const cut = Math.floor(pts.length * 0.38);
      limb(p, pts.slice(cut), mul(skin, shSk(skin)), 5.6 * u, 2 * u);
      limb(p, pts.slice(0, cut + 1), o.jacket, 10 * u, 2 * u);
      if (o.cuff) p.stroke(pts.slice(Math.max(0, cut - 1), cut + 1), 10 * u, o.cuff);
      if (o.armband && a.pts[0][0] > 300) p.stroke(pts.slice(Math.max(0, cut - 3), cut - 1), 10.5 * u, o.armband);
    } else p.stroke(pts, 5.2 * u, armCol);
    hand(p, a.pts[2], u, o.gloves);
  };
  // behind the body: rifle, sword, arms
  if (rifle && PROPS.on) PROPS.recs.push({ kind: "order", a: R0, b: R1, hands: [], u, wrap: !!o.wrap, scope: !!o.scope, front: false });
  else if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (opts.back) {
        if (o.yoke) torsoExtras(p, { ...o, shorts: undefined, coat: undefined, tie: undefined, chain: undefined }, tcx, chin, torsoBot, T.a, HH, u, facing);
        if (o.shorts && o.side) for (const sd of [-1, 1]) p.band([[tcx + sd * 0.93 * T.a, chin + 0.1 * HH], [tcx + sd * 0.86 * T.a, torsoBot + 0.1 * HH]], o.side, 0.2 * T.a, 0);
        if (o.shorts && o.num) p.text(o.num, tcx, chin + 0.5 * HH, 0.58 * HH, o.trim ?? "#ffffff", 4 * u);
        return;
      }
      torsoExtras(p, o, tcx, chin, torsoBot, T.a, HH, u, facing);
      if (o.shorts || o.yoke || o.coat || o.tie) return;
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
    if (o.scarf) scarfOn(p, o.scarf, tcx, chin, T.a, HH, u, facing);
  }
  // White Death rifle: aimed (horizontal, butt at the shoulder) or held across the body
  if (prop === "aim" || prop === "hold") {
    const s = facing || 1, [a0, a1] = arms;
    const ga = a0.pts[2], gb = a1.pts[2], dx = gb[0] - ga[0], dy = gb[1] - ga[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const butt: P2 = prop === "aim" ? [ga[0] - ux * 40 * u, ga[1] - uy * 40 * u + 4 * u] : [ga[0] - ux * 30 * u, ga[1] - uy * 30 * u];
    const muz: P2 = [gb[0] + ux * (prop === "aim" ? 120 : 90) * u, gb[1] + uy * (prop === "aim" ? 120 : 90) * u];
    if (PROPS.on) {
      for (const a of arms) p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
      PROPS.recs.push({ kind: prop, a: butt, b: muz, hands: arms.map((a) => a.pts[2]), u, wrap: !!o.wrap, scope: !!o.scope, gloves: o.gloves, front: true });
    } else {
      for (const a of arms) drawArm(a);
      rifleArt(p, butt, muz, u, !!o.wrap, !!o.scope, s);
      for (const a of arms) hand(p, a.pts[2], u, o.gloves);
    }
  }
  // in front of the body: hands holding props
  for (const a of arms) if (a.front && prop !== "aim" && prop !== "hold" && prop !== "binoc") {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "clipboard" && PROPS.on) {
      PROPS.recs.push({ kind: "clipboard", a: [hx, hy - 5 * u], hands: [[hx, hy + 18 * u]], u, gloves: o.gloves, front: true });
    } else if (typeof prop === "string") {
      heldProp(p, prop, hx, hy, u);
      if (prop !== "clipboard") hand(p, [hx, hy], u, o.gloves);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, shSk(skin)), light, H.a);
  sphereShade(p, hp, 300, hc, H.a);
  p.inkRing(hp, ow, thick);
  if (opts.back) {
    // seen from behind: hair over most of the head, no face
    const hairCol = o.hair ?? (o.hat === "hair" ? "#5a3b2a" : null);
    if (hairCol && o.hat !== "bald") {
      const cut = hc + 0.5 * H.b, n = hp.length, keep = (y: number) => y < cut;
      const st = Math.max(0, hp.findIndex(([, y], i) => keep(y) && !keep(hp[(i + n - 1) % n][1])));
      const arc = [...hp.slice(st), ...hp.slice(0, st)].filter(([, y]) => keep(y)).map(([x, y]) => [300 + (x - 300) * 1.03, hc + (y - hc) * 1.03] as P2);
      if (arc.length > 2) { p.shadedFill(arc, hairCol, mul(hairCol, SH_FELT), light, H.a, 0.35); p.poly(arc, null, ow * 0.85); }
    }
    if (o.hat && o.hat !== "hair") hatOn(p, { ...o, hair: undefined }, hp, H, 300, hc, light, seed, 0, false);
    p.rot = null;
    return;
  }
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout");
  faceExtras(p, o, 300, hc, W, facing, false);
  if (o.mask || o.bandage) { // scarf pulled up over nose + mouth (or a jaw bandage): the lower head, a soft top edge
    const top = hc + (o.bandage ? 0.42 : 0.2) * H.b, col = o.mask ?? "#fbfbf7";
    const low = hp.filter(([, y]) => y > top).map(([x, y]) => [300 + (x - 300) * 1.04, hc + (y - hc) * 1.04] as P2);
    if (low.length > 3) {
      low.sort((a2, b2) => Math.atan2(a2[1] - hc, a2[0] - 300) - Math.atan2(b2[1] - hc, b2[0] - 300));
      const sc: P2[] = [...low]; const [x0, y0] = sc[sc.length - 1], [x1, y1] = sc[0];
      for (let i = 1; i < 8; i++) sc.push([x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8 - 4 * u * Math.sin((i / 8) * Math.PI)]);
      p.shadedFill(sc, col, mul(col, SH_CLOTH), light, H.a, 0.3); p.poly(sc, null, ow * 0.85);
      for (const k2 of [0.45, 0.7]) p.stroke([[300 - 0.4 * W, hc + k2 * H.b], [300 + 0.42 * W, hc + (k2 + 0.04) * H.b]], 1.8 * u, mul(col, SH_CLOTH));
      if (o.bandage) { const tb = blobPts(300, crown + 0.04 * HH, { ...H, a: H.a * 0.9, b: 0.13 * HH, asym: 0, seed: H.seed + 4 }); p.shadedFill(tb, col, mul(col, SH_CLOTH), light, H.a); p.poly(tb, null, ow * 0.8); }
    }
  }
  if (prop === "snowball") { // a hand bringing a snowball up to the mouth
    const s = facing || 1, S = sh(s), Hd: P2 = [300 + 10 * u * s, hc + 0.58 * H.b];
    p.stroke(curve(S, [tcx + s * (1.2 * T.a + 10 * u), S[1] + 0.25 * HH], Hd), 5.2 * u, armCol);
    if (PROPS.on) PROPS.recs.push({ kind: "snowball", a: [Hd[0] + 4 * u * s, Hd[1] - 7 * u], hands: [[Hd[0] - 4 * u * s, Hd[1] + 2 * u]], u, gloves: o.gloves, front: true });
    else { p.ell(Hd[0] + 4 * u * s, Hd[1] - 7 * u, 11 * u, 10 * u, "#ffffff", 2.2 * u); p.ell(Hd[0] + 1 * u * s, Hd[1] - 10 * u, 3 * u, 3 * u, "#d6e4f2", 0); }
    hand(p, [Hd[0] - 4 * u * s, Hd[1] + 2 * u], u, o.gloves);
  }
  if (prop === "binoc") { // binoculars up to the eyes
    const ey = hc - 0.02 * HH, bx = 300 + 7 * u * (facing || 0);
    if (PROPS.on) {
      for (const a of arms) p.stroke(a.pts, 5.2 * u, armCol);
      PROPS.recs.push({ kind: "binoc", a: [bx, ey + 2 * u], hands: arms.map((a) => a.pts[2]), u, gloves: o.gloves, front: true });
    } else {
      for (const sd of [-1, 1]) p.poly(rrect(bx + sd * 13 * u - 10 * u, ey - 10 * u, bx + sd * 13 * u + 10 * u, ey + 14 * u, 5 * u), "#2b2d33", 2.4 * u);
      p.band([[bx - 4 * u, ey + 2 * u], [bx + 4 * u, ey + 2 * u]], "#2b2d33", 5 * u, 1.2 * u);
      for (const a of arms) { p.stroke(a.pts, 5.2 * u, armCol); hand(p, a.pts[2], u, o.gloves); }
    }
  }
  helmetOn(p, o, H, 300, hc, ow);
  if (prop === "vuvuzela") { // a long plastic horn from the mouth up to the right, flared bell
    const M: P2 = [300 + 4 * u + 6 * u * facing, hc + 0.5 * H.b], B: P2 = [300 + 0.95 * W, hc - 1.05 * H.b];
    const dx = B[0] - M[0], dy = B[1] - M[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    const at = (k: number, w: number, sd: number): P2 => [M[0] + dx * k + nx * w * sd, M[1] + dy * k + ny * w * sd];
    const col = o.vuvu ?? "#f2c230";
    p.poly([at(0, 3 * u, 1), at(0.7, 5 * u, 1), at(1, 16 * u, 1), at(1, 16 * u, -1), at(0.7, 5 * u, -1), at(0, 3 * u, -1)], col, 2.2 * u);
    p.stroke([at(0.05, 1.5 * u, 1), at(0.68, 3 * u, 1)], 1.6 * u, mix(col, "#ffffff", 0.5));
    const [bx, by] = at(1, 0, 1); p.ell(bx, by, 6 * u, 16 * u, mix(col, INK, 0.35), 2 * u, 0, 360, (Math.atan2(dy, dx) * 180) / Math.PI);
    const hk = at(0.42, 0, 1); hand(p, hk, u, o.gloves);
  }
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push" | "run" | "kick"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  PROPS.recs = [];
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? WHITE_HEAD, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 3.4 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol: string = "#f2f2ee";
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  const run = mode === "run";
  if (mode === "march" || run) {
    const S = 370 * stride * (run ? 1.7 : 1), liftH = run ? 120 : Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = (run ? 13 : 4) + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "kick") {
    // planted far leg, near leg swings from behind (pose 0) through the ball to a high follow-through (pose 1)
    hipY = ankY - 0.97 * legLen;
    const a = rad(-40 + 125 * pose);
    legs.push({ ank: [300 - 0.06 * legLen, ankY], pitch: 0, near: false });
    legs.push({ ank: [300 + Math.sin(a) * 0.98 * legLen, hipY + Math.cos(a) * 0.98 * legLen], pitch: rad(-20 * pose), near: true });
    lean = 8 - 18 * pose;
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    if (o.shorts) {
      const sk = mul(skin, L.near ? SH_SKIN : [0.82, 0.74, 0.74]), sc = L.near ? o.socks ?? WHITE : shade(o.socks ?? WHITE, 0.8);
      limb(p, [hp0, knee], sk, 6.4 * u, 2.2 * u);
      limb(p, [lerp2(knee, L.ank, 0.15), L.ank], sc, 7.4 * u, 2.2 * u);
      const sb = o.sockBand ?? o.trim;
      if (sb) p.stroke([lerp2(knee, L.ank, 0.16), lerp2(knee, L.ank, 0.3)], 7.4 * u, L.near ? sb : shade(sb, 0.8));
      limb(p, [knee, lerp2(knee, L.ank, 0.2)], sk, 6.4 * u, 2.2 * u);
    } else p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  if (o.shorts) { p.ell(300 + 2 * u, hipY + 0.06 * HH, 0.25 * W, 0.19 * HH, o.shorts, 0); p.ell(300 + 2 * u, hipY + 0.06 * HH, 0.25 * W, 0.19 * HH, null, ow * 0.8); }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else if (run) {
    const bent = (ang: number): [P2, P2, P2] => { const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.48, S[1] + Math.cos(ang) * aLen * 0.48];
      return [S, e, [e[0] + Math.sin(ang + rad(100)) * aLen * 0.42, e[1] + Math.cos(ang + rad(100)) * aLen * 0.42]]; };
    near = bent(rad(-60) * nearFwd); far = bent(rad(60) * nearFwd);
  } else if (mode === "kick") { near = swingArm(rad(-70 + 40 * pose)); far = swingArm(rad(80 - 20 * pose)); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  const sArm = (a: [P2, P2, P2], col: string) => {
    const pts = curve(a[0], a[1], a[2]);
    if (o.shorts) { const c = Math.floor(pts.length * 0.38); limb(p, pts.slice(c), mul(skin, shSk(skin)), 5.6 * u, 2 * u); limb(p, pts.slice(0, c + 1), col === farArm ? shade(o.jacket, 0.78) : o.jacket, 10 * u, 2 * u);
      if (o.cuff) p.stroke(pts.slice(Math.max(0, c - 1), c + 1), 10 * u, col === farArm ? shade(o.cuff, 0.8) : o.cuff); }
    else p.stroke(pts, 5.2 * u, col);
    hand(p, a[2], u, o.gloves);
  };
  if (far) sArm(far, farArm);
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (o.yoke) p.band([[tcx - 1.4 * T.a, chin + 0.1 * HH], [tcx + 1.4 * T.a, chin + 0.1 * HH]], o.yoke, 0.3 * HH, 0);
    if (o.shorts && o.trim) p.band([[tcx - 1.4 * T.a, chin + 0.04 * HH], [tcx + 1.4 * T.a, chin + 0.04 * HH]], o.trim, 0.06 * HH, 0);
    if (o.shorts && o.side) p.band([[tcx + 0.05 * T.a, chin + 0.12 * HH], [tcx - 0.05 * T.a, torsoBot + 0.1 * HH]], o.side, 0.26 * T.a, 0);
    if (o.shorts && o.num) p.text(o.num, tcx - 0.55 * T.a, chin + 0.5 * HH, 0.36 * HH, o.trim ?? "#ffffff", 3 * u);
    if (!o.dress && !o.shorts && !o.yoke) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle && PROPS.on) PROPS.recs.push({ kind: "side", a: B0, b: B1, hands: [B0], u, wrap: !!o.wrap, scope: !!o.scope, gloves: o.gloves, front: true });
  else if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  sArm(near, armCol);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, shSk(skin)), light, H.a);
  sphereShade(p, hp, hx, hc, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  faceExtras(p, o, hx, hc, W, 1, true);
  helmetOn(p, o, H, hx, hc, ow);
  p.rot = null;
};

export type ProneOpts = {
  expr?: Expr; blink?: boolean | number; light?: number; seed?: number;
  /** aim: cheek on the stock, both hands on the rifle; pat: the near hand packs the snow ahead (k: 0 raised .. 1 down);
   *  snowball: the near hand holds snow at the mouth; slump: hit (k 0 .. 1: the head drops, the muzzle dips) */
  act?: "aim" | "pat" | "snowball" | "slump"; k?: number;
};
/** design layout of the prone card: rifle line x, butt y, rifle length (design units), head centre */
export const PRONE = { rifleX: 194, butt: 440, len: 565, headX: 138 };
/** design-space head centre and eye of the prone card (act "aim") */
export const proneHeadAt = (o: Outfit, seed = 1) => {
  const Bd = BUILD[o.build ?? "adult"], H = headBlob(seed, Bd.a, 1), W = 2 * H.a, HH = 2 * H.b, u = W / 100, ankY = 975 - 4 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, chin = ankY - legLen * 0.995 + 0.12 * HH - Bd.torso * HH, hy = chin - 0.36 * HH, th = rad(-84);
  return { head: [PRONE.headX, hy] as P2, eye: [PRONE.headX + 27 * u * Math.cos(th), hy + 27 * u * Math.sin(th)] as P2, HH, chin };
};
/** a prone rifleman drawn "standing" on the card with design +x = world DOWN and design -y = world FORWARD (toward the
 *  target); cast.ts rolls the card -90 deg so the body lies flat in the snow. The head is drawn turned on its own so the
 *  face looks along the sights; the 3D rifle and gloved hands are recorded (PROPS) like the other poses. */
export const bodyProne = (p: Pen, o: Outfit, opts: ProneOpts) => {
  const { expr = "stern", blink = false, light = DEF_LIGHT, seed = 1, act = "aim", k = 0 } = opts;
  PROPS.recs = [];
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? WHITE_HEAD, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, ankY = 975 - 4 * u;
  const thick = thickAngle(light), ow = 3.4 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, hipY = ankY - legLen * 0.995;
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots ?? "#f2f2ee";
  p.rot = null;
  // legs stretched out behind, lying on the snow (design x ~ 340 = a hand above the ground), toes dug in
  for (const [dx, near] of [[30, false], [44, true]] as const) {
    const hp0: P2 = [300 + (near ? 4 : -4) * u, hipY], ank: P2 = [300 + dx, ankY - 8 * u], knee: P2 = [300 + dx * 0.75 + 5 * u, (hipY + ankY) / 2];
    p.stroke([hp0, knee, ank], 5.8 * u, near ? nearCol : farCol);
    footStroke(p, [ank[0] - 3 * u, ank[1] + 2 * u], [ank[0] + 13 * u, ank[1] + 5 * u], 7.5 * u, near ? footCol : shade(footCol, 0.82));
  }
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.06, asym: 0.04,
    rot: rad(-3), noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.02 * T.a, chin + 0.12 * HH], Sf: P2 = [S[0] - 6 * u, S[1] - 6 * u];
  // the rifle line (dips into the snow when he is hit)
  const dip = act === "slump" ? 120 * k : 0;
  const butt: P2 = [PRONE.rifleX + 0.25 * dip, PRONE.butt], muz: P2 = [PRONE.rifleX + dip, PRONE.butt - PRONE.len];
  const onR = (s: number, d = 0): P2 => [butt[0] + (muz[0] - butt[0]) * s + d, butt[1] + (muz[1] - butt[1]) * s];
  const ground = 362;
  const hFar = onR(0.5, 14), eFar: P2 = [ground - 8 * u, chin - 0.3 * HH];
  let hNear = onR(0.25, 9), eNear: P2 = [ground - 6 * u, chin + 0.02 * HH];
  // head: centre, turn (face along the sights = -90 deg) and the transform used to draw it
  const hx0 = 300 + 4 * u, hc0 = chin - H.b;
  let hx = PRONE.headX, hy = chin - 0.36 * HH, th = rad(-84);
  if (act === "pat") { th = rad(-62); hx += 10; }
  if (act === "snowball") th = rad(-80);
  if (act === "slump") { th = rad(-84 + 66 * k); hx += 70 * k; hy -= 30 * k; }
  const headRot = [th, hx0, hc0, hx - hx0, hy - hc0];
  const HP = (x: number, y: number) => { p.rot = headRot; const r = p.P(x, y); p.rot = null; return r; };
  const mouthAt = HP(hx0 + 35 * u, hc0 + 21 * u);
  if (act === "pat") { const lift = 1 - k; hNear = [ground - 4 * u - 70 * lift, chin - 0.95 * HH]; eNear = [ground - 10 * u - 30 * lift, chin - 0.35 * HH]; }
  if (act === "snowball") { hNear = [mouthAt[0] + 6 * u, mouthAt[1] - 4 * u]; eNear = [ground - 8 * u, chin - 0.12 * HH]; }
  const arm = (s: P2, e: P2, h: P2, col: string) => { p.stroke(curve(s, e, h), 5.2 * u, col); hand(p, h, u, o.gloves); };
  arm(Sf, eFar, hFar, farArm);
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => { if (o.belt) p.band([[tcx - 1.3 * T.a, torsoBot - 0.1 * HH], [tcx + 1.3 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u); });
  p.inkRing(tp, ow, thick);
  if (PROPS.on) {
    PROPS.recs.push({ kind: "side", a: butt, b: muz, hands: [hNear, hFar], u, wrap: !!o.wrap, scope: !!o.scope, gloves: o.gloves, front: true });
    if (act === "snowball") PROPS.recs.push({ kind: "snowball", a: [mouthAt[0] + 4 * u, mouthAt[1] - 8 * u], hands: [], u, front: true });
  } else rifleArt(p, butt, muz, u, !!o.wrap, !!o.scope);
  // ---- head (turned to look along the rifle) ----
  p.rot = headRot;
  hatBehind(p, o, H, hx0, hc0, light, thick, ow, true);
  const hp = blobPts(hx0, hc0, H);
  p.shadedFill(hp, skin, mul(skin, shSk(skin)), light, H.a);
  sphereShade(p, hp, hx0, hc0, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx0, hc0, light, seed, 1, true);
  faceSide(p, hx0, hc0, W, expr, lid, false, skin, o.moustache, o.build === "stout");
  faceExtras(p, o, hx0, hc0, W, 1, true);
  if (o.mask && act !== "snowball") { // the white scarf over the nose and mouth, seen from the side
    const top = hc0 + 0.18 * H.b, low = hp.filter(([x, y]) => y > top && x > hx0 - 0.35 * H.a).map(([x, y]) => [hx0 + (x - hx0) * 1.04, hc0 + (y - hc0) * 1.04] as P2);
    if (low.length > 3) {
      low.sort((a2, b2) => Math.atan2(a2[1] - hc0, a2[0] - hx0) - Math.atan2(b2[1] - hc0, b2[0] - hx0));
      const sc: P2[] = [...low]; const [x0, y0] = sc[sc.length - 1], [x1, y1] = sc[0];
      for (let i = 1; i < 8; i++) sc.push([x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8 - 3 * u * Math.sin((i / 8) * Math.PI)]);
      p.shadedFill(sc, o.mask, mul(o.mask, SH_CLOTH), light, H.a, 0.3); p.poly(sc, null, ow * 0.85);
      for (const k2 of [0.45, 0.7]) p.stroke([[hx0 - 0.1 * W, hc0 + k2 * H.b], [hx0 + 0.45 * W, hc0 + (k2 + 0.04) * H.b]], 1.8 * u, mul(o.mask, SH_CLOTH));
    }
  }
  p.rot = null;
  // the near (trigger) arm over the body and the stock
  arm(S, eNear, hNear, armCol);
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

// ---------------- Iceland short extras ----------------
/** a fluffy Icelandic sheep on the 600 x 1000 character card (soles at 975), facing screen-left/right via the card mirror */
export const sheep = (p: Pen, seed: number, chew: number, light = DEF_LIGHT) => {
  const thick = thickAngle(light), cx = 300, cy = 790;
  for (const [dx, k] of [[-70, 1], [-30, 0], [40, 1], [80, 0]] as const) p.stroke([[cx + dx, cy + 40], [cx + dx + (k ? 3 : -3), 972]], 15, "#2b2230");
  const wool = "#f6f2e8", woolS = "#d9d2c6";
  const body = blobPts(cx, cy, { a: 150, b: 95, nTop: 2, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.004, seed: seed + 50 });
  p.shadedFill(body, wool, woolS, light, 150);
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; p.ell(cx + Math.cos(a) * 140, cy + Math.sin(a) * 86, 30, 26, wool, 0); }
  p.inkRing(body.map(([x, y]) => [cx + (x - cx) * 1.12, cy + (y - cy) * 1.12] as P2), 10, thick);
  for (let k = 0; k < 9; k++) p.arc(cx - 100 + k * 25, cy - 30 + 20 * Math.sin(k * 1.7 + seed), 12, 10, 200, 340, 4, "#c9c1b4");
  // head: dark face, white topknot, ears
  const hx = cx + 150, hy = cy - 60;
  p.ell(hx + 14, hy - 22, 18, 9, "#3a2f3a", 6, 0, 360, -30); p.ell(hx - 30, hy - 26, 18, 9, "#3a2f3a", 6, 0, 360, 30);
  p.ell(hx, hy, 44, 54, "#4a3c46", 9);
  p.ell(hx, hy - 46, 30, 18, wool, 6);
  p.dot(hx - 14, hy - 6, 6, "#f6f2e8"); p.dot(hx + 14, hy - 6, 6, "#f6f2e8"); p.dot(hx - 14, hy - 5, 3.4); p.dot(hx + 14, hy - 5, 3.4);
  p.arc(hx, hy + 26 + chew * 4, 10, 5, 20, 160, 4, "#f6f2e8");
};

/** confetti flake on a 64 x 64 canvas */
export const fxConfetti = (p: Pen, c: string) => { p.poly(rrect(8, 20, 56, 44, 4), c, 3); };
/** four-point sparkle on a 256 x 256 canvas; t 0..1 */
export const fxSparkle = (p: Pen, t: number, col = "#fff6c0") => {
  const s = Math.sin(Math.PI * Math.min(1, t)) * 1.0 + 0.05, c = 128, R = 118 * s, r = 22 * s;
  p.poly([[c, c - R], [c + r, c - r], [c + R, c], [c + r, c + r], [c, c + R], [c - r, c + r], [c - R, c], [c - r, c - r]], col, 7);
  p.ell(c, c, 14 * s, 14 * s, WHITE, 0);
};
/** banknote (no lettering): green paper, oval portrait panel, corner rosettes, 256 x 128 */
export const fxMoney = (p: Pen) => {
  p.poly(rrect(6, 10, 250, 118, 8), "#9fd49a", 6);
  p.poly(rrect(20, 22, 236, 106, 6), "#7fc27a", 3);
  p.ell(128, 64, 34, 30, "#c8ecc4", 4);
  p.ell(128, 60, 12, 12, "#5a9a55", 0);
  for (const [x, y] of [[40, 38], [216, 38], [40, 90], [216, 90]]) p.ell(x, y, 10, 10, "#5a9a55", 2);
};
/** shout lines: radiating strokes round a mouth, 512 x 512; t animates the length */
export const fxShout = (p: Pen, t: number) => {
  for (let k = 0; k < 9; k++) {
    const a = rad(-170 + k * 20), r0 = 150 + 20 * Math.sin(t * 9 + k), r1 = r0 + 70 + 40 * Math.sin(t * 7 + k * 2);
    p.stroke([[256 + Math.cos(a) * r0, 300 + Math.sin(a) * r0], [256 + Math.cos(a) * r1, 300 + Math.sin(a) * r1]], 16);
  }
};
/** flying sheet of paper, 160 x 200 */
export const fxSheet = (p: Pen) => {
  p.poly(rrect(10, 10, 150, 190, 4), "#f7f5ee", 5);
  for (let i = 0; i < 6; i++) p.stroke([[30, 46 + i * 24], [i % 2 ? 110 : 130, 46 + i * 24]], 6, "#9aa0ae");
};
/** big smiling tooth that pops out with a sparkle (the "ding" of a clean tooth), 300 x 300 */
export const fxTooth = (p: Pen) => {
  p.poly([[80, 70], [220, 70], [240, 130], [214, 260], [182, 270], [166, 200], [134, 200], [118, 270], [86, 260], [60, 130]], "#ffffff", 9);
  p.dot(124, 128, 9); p.dot(176, 128, 9); p.arc(150, 160, 24, 14, 20, 160, 7);
};

/** the face alone (for the 3D toy heads): drawn flat onto the head texture, eyes on the centre line */
export const faceDecal = (p: Pen, cx: number, cy: number, W: number, expr: Expr, lid: number, moustache?: string) =>
  faceFront(p, cx, cy, W, expr, 0, 0, lid, false, WHITE_HEAD, moustache);
