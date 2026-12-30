// A single-stroke hand-lettering font for chalk (and anything else that must be "written" stroke by stroke).
// Glyphs are polylines on a cap-height grid (y up: 0 = baseline, 1 = cap height). layoutStrokes() turns a string into
// pen strokes in canvas pixels (with a seeded hand wobble), and drawStrokes() draws them up to a pen length, so text
// can be written letter by letter, stroke by stroke, and the chalk tip position is known for every frame.
type P = [number, number];
type Glyph = { w: number; s: P[][] };
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 0): P[] => {
  const N = n || Math.max(6, Math.round(Math.abs(a1 - a0) / 12)), o: P[] = [];
  for (let i = 0; i <= N; i++) { const a = ((a0 + (a1 - a0) * (i / N)) * Math.PI) / 180; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  return o;
};
const G: Record<string, Glyph> = {
  A: { w: 0.66, s: [[[0, 0], [0.33, 1], [0.66, 0]], [[0.13, 0.38], [0.53, 0.38]]] },
  B: { w: 0.6, s: [[[0, 0], [0, 1]], [[0, 1], [0.32, 1], ...arc(0.32, 0.755, 0.24, 0.245, 90, -90), [0, 0.51]], [[0, 0.51], [0.34, 0.51], ...arc(0.34, 0.255, 0.26, 0.255, 90, -90), [0, 0]]] },
  C: { w: 0.62, s: [arc(0.34, 0.5, 0.34, 0.5, 42, 318)] },
  D: { w: 0.64, s: [[[0, 0], [0, 1]], [[0, 1], [0.22, 1], ...arc(0.22, 0.5, 0.4, 0.5, 90, -90), [0, 0]]] },
  E: { w: 0.56, s: [[[0.56, 1], [0, 1], [0, 0], [0.56, 0]], [[0, 0.52], [0.44, 0.52]]] },
  F: { w: 0.54, s: [[[0.54, 1], [0, 1], [0, 0]], [[0, 0.52], [0.42, 0.52]]] },
  G: { w: 0.66, s: [[...arc(0.34, 0.5, 0.34, 0.5, 40, 345), [0.67, 0.44], [0.4, 0.44]]] },
  H: { w: 0.62, s: [[[0, 1], [0, 0]], [[0.62, 1], [0.62, 0]], [[0, 0.52], [0.62, 0.52]]] },
  I: { w: 0.32, s: [[[0, 1], [0.32, 1]], [[0.16, 1], [0.16, 0]], [[0, 0], [0.32, 0]]] },
  J: { w: 0.5, s: [[[0.5, 1], [0.5, 0.26], ...arc(0.25, 0.26, 0.25, 0.26, 0, -180)]] },
  K: { w: 0.6, s: [[[0, 1], [0, 0]], [[0.58, 1], [0, 0.38]], [[0.2, 0.58], [0.62, 0]]] },
  L: { w: 0.52, s: [[[0, 1], [0, 0], [0.52, 0]]] },
  M: { w: 0.76, s: [[[0, 0], [0, 1], [0.38, 0.3], [0.76, 1], [0.76, 0]]] },
  N: { w: 0.62, s: [[[0, 0], [0, 1], [0.62, 0], [0.62, 1]]] },
  O: { w: 0.72, s: [arc(0.36, 0.5, 0.36, 0.5, 100, 465)] },
  P: { w: 0.58, s: [[[0, 0], [0, 1]], [[0, 1], [0.32, 1], ...arc(0.32, 0.745, 0.26, 0.255, 90, -90), [0, 0.49]]] },
  Q: { w: 0.74, s: [arc(0.36, 0.5, 0.36, 0.5, 100, 465), [[0.44, 0.24], [0.76, -0.06]]] },
  R: { w: 0.6, s: [[[0, 0], [0, 1]], [[0, 1], [0.32, 1], ...arc(0.32, 0.745, 0.26, 0.255, 90, -90), [0, 0.49]], [[0.3, 0.49], [0.62, 0]]] },
  S: { w: 0.58, s: [[...arc(0.29, 0.75, 0.28, 0.25, 15, 270), ...arc(0.29, 0.25, 0.3, 0.25, 90, -165)]] },
  T: { w: 0.62, s: [[[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]] },
  U: { w: 0.62, s: [[[0, 1], [0, 0.31], ...arc(0.31, 0.31, 0.31, 0.31, 180, 360), [0.62, 1]]] },
  V: { w: 0.64, s: [[[0, 1], [0.32, 0], [0.64, 1]]] },
  W: { w: 0.86, s: [[[0, 1], [0.21, 0], [0.43, 0.72], [0.65, 0], [0.86, 1]]] },
  X: { w: 0.62, s: [[[0, 1], [0.62, 0]], [[0.62, 1], [0, 0]]] },
  Y: { w: 0.62, s: [[[0, 1], [0.31, 0.5], [0.62, 1]], [[0.31, 0.5], [0.31, 0]]] },
  Z: { w: 0.6, s: [[[0, 1], [0.6, 1], [0, 0], [0.6, 0]]] },
  "0": { w: 0.6, s: [arc(0.3, 0.5, 0.3, 0.5, 95, 460)] },
  "1": { w: 0.42, s: [[[0.06, 0.78], [0.3, 1], [0.3, 0]], [[0.04, 0], [0.5, 0]]] },
  "2": { w: 0.6, s: [[...arc(0.3, 0.7, 0.3, 0.3, 158, -35), [0, 0], [0.62, 0]]] },
  "3": { w: 0.58, s: [[...arc(0.29, 0.76, 0.27, 0.24, 155, -90), ...arc(0.29, 0.26, 0.3, 0.26, 90, -155)]] },
  "4": { w: 0.64, s: [[[0.48, 0], [0.48, 1], [0, 0.32], [0.66, 0.32]]] },
  "5": { w: 0.58, s: [[[0.56, 1], [0.08, 1], [0.03, 0.56], ...arc(0.29, 0.32, 0.3, 0.32, 128, -152)]] },
  "6": { w: 0.6, s: [[...arc(0.33, 0.5, 0.33, 0.5, 68, 198), ...arc(0.31, 0.3, 0.3, 0.3, 180, 545)]] },
  "7": { w: 0.6, s: [[[0, 1], [0.6, 1], [0.2, 0]]] },
  "8": { w: 0.6, s: [arc(0.3, 0.765, 0.25, 0.235, 270, 630), arc(0.3, 0.265, 0.3, 0.265, 90, 450)] },
  "9": { w: 0.6, s: [[...arc(0.3, 0.7, 0.29, 0.3, 0, 365), [0.58, 0.55], [0.48, 0.18], [0.3, 0]]] },
  $: { w: 0.6, s: [[...arc(0.3, 0.75, 0.28, 0.24, 15, 270), ...arc(0.3, 0.26, 0.3, 0.25, 90, -165)], [[0.3, 1.14], [0.3, -0.14]]] },
  ":": { w: 0.22, s: [[[0.11, 0.72], [0.11, 0.7]], [[0.11, 0.12], [0.11, 0.1]]] },
  "'": { w: 0.18, s: [[[0.1, 1.02], [0.07, 0.74]]] },
  "°": { w: 0.36, s: [arc(0.16, 0.86, 0.14, 0.14, 90, 450)] },
  "-": { w: 0.42, s: [[[0, 0.48], [0.42, 0.48]]] },
  "=": { w: 0.54, s: [[[0, 0.64], [0.54, 0.64]], [[0, 0.34], [0.54, 0.34]]] },
  "→": { w: 0.78, s: [[[0, 0.48], [0.74, 0.48]], [[0.52, 0.7], [0.76, 0.48], [0.52, 0.26]]] },
  ">": { w: 0.5, s: [[[0, 0.86], [0.5, 0.48], [0, 0.1]]] },
  ".": { w: 0.18, s: [[[0.09, 0.03], [0.09, 0.01]]] },
  ",": { w: 0.2, s: [[[0.12, 0.05], [0.05, -0.14]]] },
  "!": { w: 0.2, s: [[[0.1, 1], [0.1, 0.3]], [[0.1, 0.03], [0.1, 0.01]]] },
  "?": { w: 0.56, s: [[...arc(0.28, 0.72, 0.28, 0.28, 160, -60), [0.28, 0.3]], [[0.28, 0.03], [0.28, 0.01]]] },
  "/": { w: 0.5, s: [[[0, -0.04], [0.5, 1.04]]] },
  "+": { w: 0.54, s: [[[0, 0.48], [0.54, 0.48]], [[0.27, 0.2], [0.27, 0.76]]] },
  " ": { w: 0.42, s: [] },
};
export type Stroke = { pts: P[]; len: number };
export type TextLine = { text: string; x: number; y: number; cap: number; align?: "left" | "center"; slant?: number; spacing?: number; seed?: number };
/** a seeded wobble generator (deterministic) */
const rnd = (seed: number) => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
export function lineWidth(l: TextLine) { let w = 0; const sp = l.spacing ?? 0.2; for (const ch of l.text) w += ((G[ch] ?? G[" "]).w + sp) * l.cap; return w - sp * l.cap; }
/** Pen strokes for a line of text, in canvas pixels (y down). x, y = left (or centre) of the baseline. */
export function layoutStrokes(l: TextLine): Stroke[] {
  const r = rnd(l.seed ?? 7), sp = l.spacing ?? 0.2, sl = l.slant ?? 0.08, out: Stroke[] = [];
  let x = (l.align ?? "left") === "center" ? l.x - lineWidth(l) / 2 : l.x;
  for (const ch of l.text) {
    const g = G[ch] ?? G[" "], bob = (r() - 0.5) * 0.06 * l.cap, sz = 1 + (r() - 0.5) * 0.06, rot = (r() - 0.5) * 0.05;
    for (const s of g.s) {
      const pts: P[] = s.map(([gx, gy]) => { const ax = gx * sz, ay = gy * sz; const rx = ax * Math.cos(rot) - ay * Math.sin(rot), ry = ax * Math.sin(rot) + ay * Math.cos(rot);
        return [x + (rx + ry * sl) * l.cap + (r() - 0.5) * 0.018 * l.cap, l.y - ry * l.cap + bob + (r() - 0.5) * 0.018 * l.cap]; });
      let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      out.push({ pts, len: Math.max(len, 0.02 * l.cap) });
    }
    x += (g.w + sp) * l.cap;
  }
  return out;
}
export const totalLen = (ss: Stroke[]) => ss.reduce((a, s) => a + s.len, 0);
/** Draw strokes up to pen length L (pixels; Infinity = all). Returns the pen tip (canvas px) or null when finished. */
export function drawStrokes(g: CanvasRenderingContext2D, ss: Stroke[], L = Infinity): P | null {
  let left = L; let tip: P | null = null;
  for (const s of ss) {
    if (left <= 0) break;
    g.beginPath(); g.moveTo(s.pts[0][0], s.pts[0][1]);
    if (s.pts.length === 1 || s.len <= 0) { g.lineTo(s.pts[0][0] + 0.01, s.pts[0][1]); }
    let acc = 0;
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1], b = s.pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (acc + d >= left) { const k = (left - acc) / Math.max(1e-6, d); tip = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; g.lineTo(tip[0], tip[1]); acc = left; break; }
      g.lineTo(b[0], b[1]); acc += d;
    }
    if (s.pts.length === 2 && s.pts[0][0] === s.pts[1][0] && Math.abs(s.pts[0][1] - s.pts[1][1]) < 3) g.lineTo(s.pts[1][0] + 0.5, s.pts[1][1]);
    g.stroke(); left -= s.len;
    if (left > 0) tip = null;
  }
  return left > 0 ? null : tip;
}
