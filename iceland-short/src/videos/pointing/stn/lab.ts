// The research lab for shot 15 ("Japanese researchers tested it..."): a bright railway research institute lab in
// Rick's mix (realistic set, flat cast on top). Set-local metres, floor at y = 0, open front toward +z.
//   main room  x -4.6..4.6, z -3.5..7.5, ceiling 3.3: the chart board on the back wall between two columns, a low
//              cabinet under it (model train, trays), grid ceiling with lit LED panels, diffusers, sprinklers, a cable
//              tray, desks with monitors, chairs, a whiteboard, shelves, the door, water cooler, extinguisher, plants
//   sim room   behind a glazed partition on the left of the board (x -4.6..-1.15, z -9..-3.5): the driving simulator
//              (cab desk, master controller, gauges, three track screens), desks under the window, the city outside
// Same API as sets.ts buildLab(): root, the chart Live (1024 x 768 on a 2.6 x 1.95 m board at (0.6, 1.85, -3.43),
// facing +z) and blinking lamp materials. Clear floor for the cast: (-1.35, -2.75) and (2.55, -2.75), r 0.6.
// Draw calls: geometry is merged per material; every sign, screen, poster and label shares one canvas atlas.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Live, pbr, rng, tex, worldUV } from "../../barings/real";
import { NOINK } from "../../whitedeath/ink";

const JP = "IPAGothic, IPAPGothic, sans-serif", EN = "Montserrat, Inter, sans-serif";
const H = 3.3; // ceiling
export const LAB_CLEAR = [[-1.35, -2.75], [2.55, -2.75]] as const;

// ---------------- merged geometry per material ----------------
type M = THREE.Material;
class Batch {
  lists = new Map<M, THREE.BufferGeometry[]>();
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();
  add(geo: THREE.BufferGeometry, mat: M, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: [number, number, number] = [1, 1, 1]) {
    let g = geo.index ? geo.toNonIndexed() : geo; g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
    this.e.set(rx, ry, rz, "YXZ"); this.q.setFromEuler(this.e); this.m4.compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(...s)); g = g.applyMatrix4(this.m4);
    const l = this.lists.get(mat) ?? []; l.push(g); this.lists.set(mat, l); return g;
  }
  /** box with its BOTTOM at y (r > 0 rounds the edges) */
  box(w: number, h: number, d: number, mat: M, x: number, y: number, z: number, ry = 0, r = 0, rx = 0) {
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
    if (rx === 0) g.translate(0, h / 2, 0); return this.add(g, mat, x, y + (rx === 0 ? 0 : h / 2), z, rx, ry);
  }
  cyl(r0: number, r1: number, h: number, mat: M, x: number, y: number, z: number, seg = 16, rx = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(r0, r1, h, seg); if (rx === 0 && rz === 0) g.translate(0, h / 2, 0); return this.add(g, mat, x, y, z, rx, 0, rz);
  }
  flush(p: THREE.Object3D, layer = 0) {
    for (const [mat, l] of this.lists) {
      const g = mergeGeometries(l, false); if (!g) continue; g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.castShadow = layer === 0; m.receiveShadow = layer === 0; if (layer) m.layers.set(layer); p.add(m);
    }
    this.lists.clear();
  }
}

// ---------------- one canvas atlas for every printed / lit face ----------------
class Atlas {
  cv = document.createElement("canvas"); g: CanvasRenderingContext2D; tex: THREE.CanvasTexture;
  private x = 0; private y = 0; private row = 0; S = 4096;
  constructor() { this.cv.width = this.cv.height = this.S; this.g = this.cv.getContext("2d")!; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; }
  /** reserve w x h px, draw into it, return the uv rect [u0, v0, u1, v1] */
  put(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    const P = 6; if (this.x + w + P > this.S) { this.x = 0; this.y += this.row + P; this.row = 0; }
    const x = this.x, y = this.y; this.x += w + P; this.row = Math.max(this.row, h);
    const g = this.g; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    return [(x + 0.5) / this.S, 1 - (y + h - 0.5) / this.S, (x + w - 0.5) / this.S, 1 - (y + 0.5) / this.S] as const;
  }
}
type UV = readonly [number, number, number, number];
const quad = (w: number, h: number, uv: UV) => {
  const g = new THREE.PlaneGeometry(w, h), a = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
  return g;
};
const disc = (r: number, uv: UV, seg = 40) => {
  const g = new THREE.CircleGeometry(r, seg), a = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
  return g;
};

// ---------------- drawings ----------------
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, o: { font?: string; w?: string; align?: CanvasTextAlign } = {}) => {
  g.font = `${o.w ?? "bold"} ${Math.round(px)}px ${o.font ?? JP}`; g.textAlign = o.align ?? "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(s, x, y);
};
/** a data screen: dark UI with a line plot, bars and a header */
function graphScreen(seed: number, light = false) {
  return (g: CanvasRenderingContext2D, w: number, h: number) => {
    const r = rng(seed), bg = light ? "#f3f6f9" : "#10161f", fg = light ? "#24303c" : "#cfe3f5", grid = light ? "#d3dbe3" : "#22303f";
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = light ? "#2a5c9a" : "#1d2b3c"; g.fillRect(0, 0, w, h * 0.09);
    txt(g, ["指差呼称 実験データ", "ERROR RATE / TRIAL", "反応時間 ms", "注視点 分析"][seed % 4], 14, h * 0.045, h * 0.055, "#ffffff", { align: "left" });
    const x0 = w * 0.08, x1 = w * 0.62, y0 = h * 0.16, y1 = h * 0.88;
    g.strokeStyle = grid; g.lineWidth = 1; for (let i = 0; i <= 5; i++) { const y = y0 + (y1 - y0) * i / 5; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
    const cols = ["#ff5a4e", "#36d07a", "#4aa8ff", "#ffc23a"];
    for (let k = 0; k < 3; k++) { g.strokeStyle = cols[k]; g.lineWidth = 3; g.beginPath(); let v = 0.3 + r() * 0.4;
      for (let i = 0; i <= 30; i++) { v = Math.min(0.95, Math.max(0.05, v + (r() - 0.5) * 0.12 - (k === 1 ? 0.012 : 0))); const x = x0 + (x1 - x0) * i / 30, y = y1 - (y1 - y0) * v; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    // bars on the right, a table under them
    for (let i = 0; i < 6; i++) { const v = 0.2 + r() * 0.7; g.fillStyle = cols[i % 4]; g.fillRect(w * 0.67 + i * w * 0.05, h * 0.52 - h * 0.34 * v, w * 0.035, h * 0.34 * v); }
    g.fillStyle = fg; for (let j = 0; j < 6; j++) { g.globalAlpha = 0.55; g.fillRect(w * 0.67, h * 0.6 + j * h * 0.055, w * 0.12, h * 0.022); g.fillRect(w * 0.82, h * 0.6 + j * h * 0.055, w * 0.1, h * 0.022); } g.globalAlpha = 1;
  };
}
/** the cab-camera view: track running to the horizon, sleepers, masts, a signal, the city, a speed readout */
function trackView(seed: number, hud = true) {
  return (g: CanvasRenderingContext2D, w: number, h: number) => {
    const r = rng(seed), hz = h * 0.46, cx = w * (0.5 + (r() - 0.5) * 0.08);
    const sk = g.createLinearGradient(0, 0, 0, hz); sk.addColorStop(0, "#6fa8e0"); sk.addColorStop(1, "#d6e8f4"); g.fillStyle = sk; g.fillRect(0, 0, w, hz);
    for (let i = 0; i < 26; i++) { const bw = w * (0.03 + r() * 0.06), bh = h * (0.04 + r() * 0.16), x = r() * w; g.fillStyle = ["#9fb2c4", "#b9c6d2", "#8ea2b6", "#c9d2da"][i % 4]; g.fillRect(x, hz - bh, bw, bh); }
    const gr = g.createLinearGradient(0, hz, 0, h); gr.addColorStop(0, "#9a9a86"); gr.addColorStop(1, "#6f6a5c"); g.fillStyle = gr; g.fillRect(0, hz, w, h - hz);
    g.fillStyle = "#857e70"; g.beginPath(); g.moveTo(cx - 6, hz); g.lineTo(cx + 6, hz); g.lineTo(cx + w * 0.42, h); g.lineTo(cx - w * 0.42, h); g.fill();
    g.strokeStyle = "#4c463e"; for (let i = 1; i < 40; i++) { const t = Math.pow(i / 40, 2.2), y = hz + (h - hz) * t, hw = 4 + w * 0.3 * t; g.lineWidth = 1 + 6 * t; g.beginPath(); g.moveTo(cx - hw, y); g.lineTo(cx + hw, y); g.stroke(); }
    g.strokeStyle = "#e4e6e8"; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 3, hz); g.lineTo(cx + s * w * 0.22, h); g.stroke(); }
    g.strokeStyle = "#555c64"; for (let i = 0; i < 6; i++) { const t = Math.pow((i + 1) / 7, 1.8), x = cx - w * 0.45 * t - 6, y = hz + (h - hz) * t; g.lineWidth = 1 + 5 * t; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h * 0.62 * t - 10); g.stroke(); g.beginPath(); g.moveTo(x, y - h * 0.55 * t - 8); g.lineTo(cx + 4, y - h * 0.55 * t - 8); g.stroke(); }
    g.strokeStyle = "#2a2e33"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, hz - 18); g.lineTo(cx, h * 0.02); g.stroke();
    const sx = cx + w * 0.07, sy = hz - h * 0.05; g.fillStyle = "#333840"; g.fillRect(sx - 1, sy, 3, h * 0.07); g.fillStyle = "#15171b"; g.fillRect(sx - 7, sy - 26, 15, 28); g.fillStyle = "#3dff86"; g.beginPath(); g.arc(sx, sy - 6, 4, 0, 7); g.fill();
    if (hud) { g.fillStyle = "rgba(10,14,20,0.65)"; g.fillRect(w * 0.03, h * 0.04, w * 0.2, h * 0.13); txt(g, "45 km/h", w * 0.13, h * 0.105, h * 0.065, "#8fffb0", { font: EN, w: "800" });
      txt(g, "SIM 03  東都線 下り", w * 0.97, h * 0.07, h * 0.04, "#ffffff", { align: "right" }); }
  };
}
const dial = (kind: number) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  const c = w / 2; g.fillStyle = kind === 2 ? "#f6f4ee" : "#14161a"; g.fillRect(0, 0, w, h);
  const fg = kind === 2 ? "#1a1a1a" : "#f2f2f2"; g.strokeStyle = fg; g.fillStyle = fg;
  const n = kind === 2 ? 12 : 13;
  for (let i = 0; i < (kind === 2 ? 60 : 49); i++) { const a = kind === 2 ? i / 60 * Math.PI * 2 : -Math.PI * 1.25 + i / 48 * Math.PI * 1.5, big = kind === 2 ? i % 5 === 0 : i % 4 === 0;
    g.lineWidth = big ? w * 0.02 : w * 0.007; g.beginPath(); g.moveTo(c + Math.sin(a) * w * (big ? 0.36 : 0.41), c - Math.cos(a) * w * (big ? 0.36 : 0.41)); g.lineTo(c + Math.sin(a) * w * 0.45, c - Math.cos(a) * w * 0.45); g.stroke(); }
  for (let i = 0; i < n; i++) { const a = kind === 2 ? (i + 1) / 12 * Math.PI * 2 : -Math.PI * 1.25 + i / 12 * Math.PI * 1.5; const v = kind === 2 ? String(i + 1) : String(i * 10);
    txt(g, v, c + Math.sin(a) * w * 0.28, c - Math.cos(a) * w * 0.28, w * (kind === 2 ? 0.1 : 0.07), fg, { font: EN, w: "800" }); }
  if (kind !== 2) txt(g, kind === 0 ? "km/h" : "kPa", c, c + w * 0.22, w * 0.07, "#ffb03a", { font: EN, w: "800" });
  const hand = (a: number, len: number, lw: number, col: string) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a) * len, c - Math.cos(a) * len); g.stroke(); };
  if (kind === 2) { hand(Math.PI * 2 * (10.2 / 12), w * 0.24, w * 0.035, "#1a1a1a"); hand(Math.PI * 2 * 0.17, w * 0.36, w * 0.022, "#1a1a1a"); hand(Math.PI * 2 * 0.62, w * 0.38, w * 0.008, "#d8343b"); }
  else { hand(-Math.PI * 1.25 + (kind === 0 ? 0.36 : 0.55) * Math.PI * 1.5, w * 0.38, w * 0.025, "#ff5a3a"); if (kind === 1) hand(-Math.PI * 1.25 + 0.3 * Math.PI * 1.5, w * 0.32, w * 0.02, "#ffd23a"); }
  g.fillStyle = kind === 2 ? "#1a1a1a" : "#c8ccd2"; g.beginPath(); g.arc(c, c, w * 0.035, 0, 7); g.fill();
};
const poster = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f8a4c"; g.fillRect(0, 0, w, h * 0.16); txt(g, "安全推進ポスター", w / 2, h * 0.08, h * 0.06, "#ffffff");
  // a pointing hand (simple glove shape) and the call
  g.save(); g.translate(w * 0.46, h * 0.43); g.fillStyle = "#ffffff"; g.strokeStyle = "#1a1a1a"; g.lineWidth = w * 0.02;
  g.beginPath(); g.roundRect(-w * 0.28, -h * 0.07, w * 0.3, h * 0.17, 30); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(-w * 0.02, -h * 0.065, w * 0.36, h * 0.055, 20); g.fill(); g.stroke();
  for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(-w * 0.02, -h * 0.005 + i * h * 0.035, w * 0.1, h * 0.035, 12); g.fill(); g.stroke(); }
  g.restore(); g.strokeStyle = "#e23d3d"; g.lineWidth = w * 0.015; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(w * 0.85, h * 0.37 + i * h * 0.03); g.lineTo(w * 0.95, h * 0.34 + i * h * 0.045); g.stroke(); }
  txt(g, "指差確認", w / 2, h * 0.67, w * 0.19, "#d8231f", { w: "bold" }); txt(g, "ヨシ!", w / 2, h * 0.8, w * 0.13, "#1a1a1a");
  g.fillStyle = "#ffd23a"; g.fillRect(0, h * 0.89, w, h * 0.11); txt(g, "目で見て 指で差して 声に出す", w / 2, h * 0.945, w * 0.055, "#1a1a1a");
};
const whiteboard = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#f7f8f6"; g.fillRect(0, 0, w, h); const r = rng(9);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,130,140,${0.03 + r() * 0.03})`; g.fillRect(r() * w, r() * h, 60 + r() * 200, 6 + r() * 20); } // ghost of old marker
  const blue = "#1f4fa8", red = "#c8282c", blk = "#22262b", hand = (s: string, x: number, y: number, px: number, col: string, a = -0.02) => { g.save(); g.translate(x, y); g.rotate(a); txt(g, s, 0, 0, px, col, { w: "normal", align: "left" }); g.restore(); };
  hand("指差呼称の効果 (実験 No.3)", w * 0.04, h * 0.09, h * 0.065, blk);
  hand("誤り率  P = e / n", w * 0.05, h * 0.22, h * 0.055, blue, 0); hand("何もしない : 2.38 %", w * 0.06, h * 0.33, h * 0.05, blk, 0);
  hand("指差 + 呼称 : 0.38 %", w * 0.06, h * 0.43, h * 0.05, blk, 0); hand("Δ = (0.38 − 2.38) / 2.38 ≈ −0.84", w * 0.06, h * 0.55, h * 0.05, red, 0);
  hand("t = 4.21,  p < 0.01,  n = 120", w * 0.06, h * 0.66, h * 0.045, blue, 0);
  hand("→ 目 + 手 + 口 + 耳 = 確認 UP!", w * 0.05, h * 0.8, h * 0.05, red);
  g.strokeStyle = red; g.lineWidth = 5; g.beginPath(); g.ellipse(w * 0.27, h * 0.55, w * 0.23, h * 0.075, -0.02, 0, 7); g.stroke();
  // a little bar sketch on the right
  g.strokeStyle = blk; g.lineWidth = 4; g.beginPath(); g.moveTo(w * 0.62, h * 0.18); g.lineTo(w * 0.62, h * 0.62); g.lineTo(w * 0.94, h * 0.62); g.stroke();
  g.fillStyle = "rgba(200,40,44,0.75)"; g.fillRect(w * 0.66, h * 0.24, w * 0.09, h * 0.38); g.fillStyle = "rgba(31,79,168,0.75)"; g.fillRect(w * 0.81, h * 0.55, w * 0.09, h * 0.07);
  hand("見るだけ", w * 0.655, h * 0.68, h * 0.04, blk, 0); hand("指差呼称", w * 0.8, h * 0.68, h * 0.04, blk, 0);
  // sticky notes and a magnet
  ([["#ffe66a", 0.66, 0.78, "要確認"], ["#ff9ec4", 0.8, 0.8, "次回 夜間"], ["#9fe7ff", 0.9, 0.06, "会議 15:00"]] as const).forEach(([c, x, y, s]) => { g.save(); g.translate(w * x, h * y); g.rotate(0.04); g.fillStyle = c; g.fillRect(0, 0, w * 0.09, w * 0.09); txt(g, s, w * 0.045, w * 0.045, w * 0.016, "#333", { w: "normal" }); g.restore(); });
};
const label = (s: string, bg = "#ffffff", fg = "#1a1a1a", sub = "") => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
  txt(g, s, w / 2, sub ? h * 0.38 : h / 2, Math.min(h * (sub ? 0.36 : 0.5), (w * 1.6) / Math.max(2, s.length)), fg); if (sub) txt(g, sub, w / 2, h * 0.75, h * 0.2, fg, { font: EN, w: "800" });
};
const keyboard = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#1c1e22"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a3e45";
  for (let j = 0; j < 5; j++) for (let i = 0; i < 15; i++) g.fillRect(6 + i * (w - 12) / 15, 6 + j * (h - 12) / 5, (w - 12) / 15 - 4, (h - 12) / 5 - 4);
};
const calendar = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#fdfcf8"; g.fillRect(0, 0, w, h); txt(g, "2026  12月", w / 2, h * 0.08, h * 0.06, "#1a1a1a");
  g.fillStyle = "#cfd8dc"; g.fillRect(w * 0.05, h * 0.15, w * 0.9, h * 0.35);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const d = j * 7 + i - 1; if (d >= 1 && d <= 31) txt(g, String(d), w * (0.1 + i * 0.13), h * (0.58 + j * 0.085), h * 0.045, i === 0 ? "#d8343b" : i === 6 ? "#2f62c9" : "#333", { font: EN, w: "800" }); }
};

// ---------------- the city outside ----------------
function city(p: THREE.Object3D, look: THREE.Vector3, side: "back" | "left") {
  const wt = new THREE.CanvasTexture((() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!;
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64); const gr = g.createLinearGradient(0, 8, 0, 44); gr.addColorStop(0, "#8faac4"); gr.addColorStop(1, "#5d7896"); g.fillStyle = gr; g.fillRect(8, 10, 48, 34);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(8, 10, 48, 5); g.fillStyle = "#c9ced3"; g.fillRect(31, 10, 2, 34); return c; })());
  wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: wt, vertexColors: true }); const b = new Batch(), r = rng(side === "back" ? 41 : 43);
  const haze = new THREE.Color("#cfe0ee"), cols = ["#e9e4da", "#d6dde4", "#c9d1cf", "#efe9e0", "#b9c4d0", "#ddd2c4", "#f2f2ee", "#a9b6c4"].map((c) => new THREE.Color(c));
  const G = -22; // street level below the lab floor (the lab is on the 6th floor)
  for (let i = 0; i < 150; i++) {
    const dist = 55 + Math.pow(r(), 1.3) * 320, ang = (r() - 0.5) * 1.9, w = 8 + r() * 22, d = 8 + r() * 18;
    // low blocks close by (their roofs sit below the window), towers further out: a skyline, not a wall
    const tall = dist > 130 && r() < 0.3 ? 35 + r() * 75 : 6 + r() * (dist < 100 ? 14 : 28), top = G + tall;
    const dir = side === "back" ? new THREE.Vector3(Math.sin(ang), 0, -Math.cos(ang)) : new THREE.Vector3(-Math.cos(ang), 0, Math.sin(ang));
    const c = look.clone().addScaledVector(dir, dist); const geo = new THREE.BoxGeometry(w, top - G, d);
    // uv in floors / bays: one window per 3.2 m across, 3.6 m up; roofs get the plain wall corner
    const uv = geo.attributes.uv as THREE.BufferAttribute, nrm = geo.attributes.normal as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) { const ax = Math.abs(nrm.getX(k)), ay = Math.abs(nrm.getY(k)); if (ay > 0.5) { uv.setXY(k, 0.02, 0.02); continue; } uv.setXY(k, uv.getX(k) * (ax > 0.5 ? d : w) / 3.2, uv.getY(k) * (top - G) / 3.6); }
    const base = cols[Math.floor(r() * cols.length)].clone(), k0 = Math.min(1, dist / 380) * 0.75;
    const col = new Float32Array(uv.count * 3);
    for (let k = 0; k < uv.count; k++) { const sh = Math.abs(nrm.getY(k)) > 0.5 ? 1.08 : Math.abs(nrm.getX(k)) > 0.5 ? 0.82 : 1.0; const cc = base.clone().multiplyScalar(sh).lerp(haze, k0); col[k * 3] = cc.r; col[k * 3 + 1] = cc.g; col[k * 3 + 2] = cc.b; }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.translate(0, (top - G) / 2, 0);
    b.add(geo, mat, c.x, G, c.z, 0, ang * 0.3);
    if (r() < 0.4 && dist < 160) { const t = new THREE.CylinderGeometry(1.2, 1.2, 2.4, 10); t.translate(0, 1.2, 0); const n = t.toNonIndexed(); const cc = new Float32Array(n.attributes.position.count * 3).fill(0.75); n.setAttribute("color", new THREE.BufferAttribute(cc, 3)); const a = n.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < a.count; k++) a.setXY(k, 0.02, 0.02); b.add(n, mat, c.x + (r() - 0.5) * w * 0.5, top, c.z + (r() - 0.5) * d * 0.4); }
  }
  // the ground far below
  const gg = new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2).toNonIndexed(); gg.setAttribute("color", new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count * 3).fill(0.32), 3));
  { const a = gg.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < a.count; k++) a.setXY(k, 0.02, 0.02); } b.add(gg, mat, look.x, G, look.z);
  b.flush(p, 0);
}
/** painted sky with soft clouds on a big curved band outside the windows */
function sky(p: THREE.Object3D) {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 512; const g = c.getContext("2d")!, r = rng(5);
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#5f9ee0"); gr.addColorStop(0.55, "#a9cdee"); gr.addColorStop(0.8, "#dbe9f3"); gr.addColorStop(1, "#e8eef0"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 40; i++) { const x = r() * 2048, y = 60 + r() * 220, s = 30 + r() * 90; for (let k = 0; k < 7; k++) { const rg = g.createRadialGradient(x + k * s * 0.5, y + Math.sin(k) * s * 0.2, 0, x + k * s * 0.5, y + Math.sin(k) * s * 0.2, s); rg.addColorStop(0, "rgba(255,255,255,0.55)"); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(x - s * 2, y - s * 2, s * 8, s * 4); } }
  // a hazy far skyline and a far tower
  g.fillStyle = "rgba(170,190,210,0.75)"; for (let x = 0; x < 2048;) { const w = 10 + r() * 40, h = 10 + r() * 50; g.fillRect(x, 470 - h, w, h + 42); x += w + r() * 6; }
  g.fillRect(1240, 340, 6, 130); g.fillRect(1232, 400, 22, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(700, 700, 420, 48, 1, true, Math.PI * 0.6, Math.PI * 1.0), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.position.set(-2, 150, -4); m.renderOrder = -9; m.userData.noqa = true; p.add(m);
}

// ---------------- the lab ----------------
export function buildLab2(): { root: THREE.Group; chart: Live; lamps: THREE.MeshStandardMaterial[] } {
  const root = new THREE.Group(), B = new Batch(), A = new Atlas(), GL = new Batch();
  const paper = new THREE.MeshStandardMaterial({ map: A.tex, roughness: 0.6, emissive: "#ffffff", emissiveMap: A.tex, emissiveIntensity: 0.14 });
  const screen = new THREE.MeshStandardMaterial({ map: A.tex, roughness: 0.22, emissive: "#ffffff", emissiveMap: A.tex, emissiveIntensity: 0.95 });
  const P = (w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, m: M, x: number, y: number, z: number, ry = 0, rx = 0) =>
    B.add(quad(w, h, A.put(px, Math.round(px * h / w), draw)), m, x, y, z, rx, ry);

  // ---- materials
  const floorT = tex("lab-vinyl", 512, 512, (g, w, h, r) => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = (i + j) % 2 ? "#cfccc4" : "#c5c8c3"; g.fillStyle = c; g.fillRect(i * 256, j * 256, 256, 256);
      for (let n = 0; n < 2600; n++) { g.fillStyle = r() < 0.5 ? "rgba(120,124,120,0.16)" : "rgba(255,255,255,0.35)"; g.fillRect(i * 256 + r() * 256, j * 256 + r() * 256, 1 + r() * 3, 1 + r() * 2); } }
    g.fillStyle = "rgba(90,92,90,0.35)"; for (let k = 0; k <= 2; k++) { g.fillRect(k * 256 - 1, 0, 2, h); g.fillRect(0, k * 256 - 1, w, 2); }
  }, (g, w, h) => { g.fillStyle = "#303030"; for (let k = 0; k <= 2; k++) { g.fillRect(k * 256 - 1, 0, 2, h); g.fillRect(0, k * 256 - 1, w, 2); } }, 2);
  const floor = worldUV(new THREE.MeshStandardMaterial({ map: floorT.map, normalMap: floorT.normal!, roughness: 0.48, envMapIntensity: 0.6 }), 1 / 1.2);
  const ceilT = tex("lab-ceil", 512, 512, (g, w, h, r) => {
    g.fillStyle = "#f1f1ee"; g.fillRect(0, 0, w, h); for (let n = 0; n < 9000; n++) { g.fillStyle = `rgba(150,150,145,${0.1 + r() * 0.2})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1); }
    g.fillStyle = "#d4d6d6"; for (let k = 0; k <= 2; k++) { g.fillRect(k * 256 - 4, 0, 8, h); g.fillRect(0, k * 256 - 4, w, 8); }
  }, (g, w, h, r) => { g.fillStyle = "#e0e0e0"; for (let k = 0; k <= 2; k++) { g.fillRect(k * 256 - 4, 0, 8, h); g.fillRect(0, k * 256 - 4, w, 8); } for (let n = 0; n < 5000; n++) { g.fillStyle = "#404040"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1); } }, 2);
  const ceil = worldUV(new THREE.MeshStandardMaterial({ map: ceilT.map, normalMap: ceilT.normal!, roughness: 0.9, emissive: "#ffffff", emissiveMap: ceilT.map, emissiveIntensity: 0.16 }), 1 / 1.2);
  const wallT = tex("lab-wall", 512, 512, (g, w, h, r) => { g.fillStyle = "#eef0ee"; g.fillRect(0, 0, w, h); for (let n = 0; n < 12000; n++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "120,125,120"},0.05)`; g.fillRect(r() * w, r() * h, 2, 2); } },
    (g, w, h, r) => { for (let n = 0; n < 14000; n++) { g.fillStyle = `rgba(0,0,0,${0.2 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, 0.8);
  const wall = worldUV(new THREE.MeshStandardMaterial({ map: wallT.map, normalMap: wallT.normal!, roughness: 0.88, emissive: "#ffffff", emissiveMap: wallT.map, emissiveIntensity: 0.06 }), 1 / 1.5);
  const wallB = worldUV(new THREE.MeshStandardMaterial({ map: wallT.map, normalMap: wallT.normal!, roughness: 0.88, color: "#dfe6ea", emissive: "#ffffff", emissiveMap: wallT.map, emissiveIntensity: 0.05 }), 1 / 1.5);
  const skirt = pbr("#6b7074", { rough: 0.5 }), alu = pbr("#c7ccd1", { metal: 0.75, rough: 0.3 }), aluD = pbr("#8d949b", { metal: 0.7, rough: 0.35 });
  const blackP = pbr("#1d1f23", { rough: 0.4 }), greyP = pbr("#3a3f46", { rough: 0.5 }), white = pbr("#f4f5f2", { rough: 0.45 }), deskTop = pbr("#e3e1da", { rough: 0.45 });
  const steel = pbr("#d8dbd6", { metal: 0.25, rough: 0.45 }), chairF = pbr("#2d4b6e", { rough: 0.92 }), chrome = pbr("#d9dde2", { metal: 0.95, rough: 0.15 });
  const leaf = pbr("#3f7f3c", { rough: 0.8 }), leaf2 = pbr("#5c9a44", { rough: 0.8 }), pot = pbr("#efede6", { rough: 0.55 }), soil = pbr("#4a3a2c", { rough: 1 });
  const lightM = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fffaf0", emissiveIntensity: 2.4, roughness: 0.4 });
  const winGlass = new THREE.MeshStandardMaterial({ color: "#e6f2f8", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.12, depthWrite: false, envMapIntensity: 1.6, side: THREE.DoubleSide });
  const partGlass = new THREE.MeshStandardMaterial({ color: "#dff0ee", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 1.4, side: THREE.DoubleSide });
  const lamps = ["#2dff7a", "#ffc22e", "#ff3b2f", "#2dbaff"].map((c) => new THREE.MeshStandardMaterial({ color: "#222", emissive: c, emissiveIntensity: 0.3, roughness: 0.3 }));

  // ---- shell: floor, ceiling, walls, skirting
  const X0 = -4.6, X1 = 4.6, Z0 = -3.5, Z1 = 7.5, BZ = -9.0, PX = -1.15; // PX: right end of the glazed partition
  B.box(X1 - X0, 0.06, Z1 - BZ + 0.2, floor, 0, -0.06, (Z1 + BZ) / 2);
  B.box(X1 - X0, 0.06, Z1 - BZ + 0.2, ceil, 0, H, (Z1 + BZ) / 2);
  B.box(X1 - PX, H, 0.1, wall, (X1 + PX) / 2, 0, Z0 - 0.005); // back wall right of the partition (face at z -3.455)
  B.box(0.1, H, Z1 - Z0, wall, X1 + 0.05, 0, (Z1 + Z0) / 2);
  // left (outside) wall: solid below and above a ribbon window that runs z Z0 + 0.5 .. Z1 - 0.5
  B.box(0.1, 0.82, Z1 - BZ, wall, X0 - 0.05, 0, (Z1 + BZ) / 2); B.box(0.1, H - 2.9, Z1 - BZ, wall, X0 - 0.05, 2.9, (Z1 + BZ) / 2);
  B.box(0.1, 2.08, Z0 + 0.5 - BZ, wall, X0 - 0.05, 0.82, (Z0 + 0.5 + BZ) / 2); B.box(0.1, 2.08, 0.5, wall, X0 - 0.05, 0.82, Z1 - 0.25);
  B.box(0.1, H, Z0 - BZ, wallB, PX + 0.2, 0, (Z0 + BZ) / 2); // sim room's right wall (behind the board)
  for (const [x, z, w, d] of [[(X1 + PX) / 2, Z0 + 0.06, X1 - PX, 0.02], [X1 - 0.015, (Z1 + Z0) / 2, 0.02, Z1 - Z0], [X0 + 0.015, (Z1 + Z0) / 2, 0.02, Z1 - Z0]] as const) B.box(w + 0.01, 0.09, d + 0.01, skirt, x, 0, z);
  // columns either side of the board
  for (const cx of [-1.0, 2.2]) { B.box(0.3, H, 0.24, wall, cx, 0, Z0 + 0.07); B.box(0.32, 0.09, 0.26, skirt, cx, 0, Z0 + 0.07); }
  // ceiling: LED panels, square diffusers, sprinklers, smoke detectors, speakers
  const panels: [number, number][] = [];
  for (const z of [-2.2, 0.2, 2.6, 5.0]) for (const x of [-3.0, -1.2, 0.6, 2.4, 4.0]) panels.push([x, z]);
  for (const z of [-5.0, -7.4]) for (const x of [-3.6, -2.0]) panels.push([x, z]);
  for (const [x, z] of panels) { B.box(0.62, 0.02, 0.62, white, x, H - 0.02, z); B.box(0.56, 0.012, 0.56, lightM, x, H - 0.032, z); }
  const diff = A.put(128, 128, (g, w) => { g.fillStyle = "#e8eae8"; g.fillRect(0, 0, w, w); g.strokeStyle = "#8d9296"; g.lineWidth = 5; for (let k = 1; k < 6; k++) { const s = k * 10; g.strokeRect(s, s, w - 2 * s, w - 2 * s); } g.fillStyle = "#555a5e"; g.fillRect(56, 56, 16, 16); });
  for (const [x, z] of [[-2.1, -1.0], [1.5, -1.0], [-2.1, 3.8], [1.5, 3.8], [-2.8, -6.2]]) { B.add(quad(0.5, 0.5, diff), paper, x, H - 0.0135, z, Math.PI / 2); B.box(0.56, 0.012, 0.56, white, x, H - 0.012, z); }
  for (const [x, z] of [[-2.1, -2.2], [-0.3, -2.2], [1.5, -2.2], [3.2, -2.2], [-2.1, 1.4], [-0.3, 1.4], [1.5, 1.4], [3.2, 1.4], [-0.3, 3.8], [-0.3, -0.4], [-3.0, -6.9], [-1.8, -8.0]]) {
    B.cyl(0.012, 0.012, 0.05, chrome, x, H - 0.05, z, 8); B.cyl(0.035, 0.035, 0.006, chrome, x, H - 0.056, z, 14); B.cyl(0.03, 0.03, 0.01, white, x, H - 0.012, z, 14); }
  for (const [x, z] of [[0.6, -1.3], [-1.6, 2.6], [-3.0, -7.4]]) { B.cyl(0.07, 0.07, 0.035, white, x, H - 0.035, z, 20); lampDot(B, lamps[2], x + 0.03, H - 0.037, z, 0.006, Math.PI / 2); }
  for (const [x, z] of [[2.4, -1.0], [-1.2, 3.6]]) { B.cyl(0.11, 0.11, 0.015, white, x, H - 0.015, z, 24); B.cyl(0.085, 0.085, 0.002, greyP, x, H - 0.017, z, 24); }
  // cable tray hung from rods along the left side, cables in it
  { const x = -1.85, y = 3.02, z0 = -3.4, z1 = 6.0, L = z1 - z0, zc = (z0 + z1) / 2;
    for (const s of [-1, 1]) B.box(0.02, 0.07, L, aluD, x + s * 0.15, y, zc);
    for (let z = z0 + 0.1; z < z1; z += 0.3) B.box(0.3, 0.015, 0.03, aluD, x, y, z);
    for (let z = z0 + 0.4; z < z1; z += 1.5) for (const s of [-1, 1]) B.cyl(0.006, 0.006, H - y, aluD, x + s * 0.17, y, z, 6);
    for (let k = 0; k < 6; k++) B.cyl(0.013, 0.013, L, [blackP, greyP, pbr("#3a6fb0", { rough: 0.5 }), pbr("#e8e2d0", { rough: 0.6 })][k % 4], x - 0.11 + k * 0.045, y + 0.03, zc, 8, Math.PI / 2);
    // drop down the left column into the wall
    B.box(0.12, H - y, 0.08, aluD, x, y, z0 + 0.05); }

  // ---- the chart board between the columns (aluminium frame, marker tray, magnets)
  const chart = new Live(1024, 768);
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.95), new THREE.MeshStandardMaterial({ map: chart.tex, emissive: "#ffffff", emissiveMap: chart.tex, emissiveIntensity: 0.5, roughness: 0.35 }));
  cm.position.set(0.6, 1.85, -3.43); cm.userData.text = "chart"; root.add(cm);
  B.box(2.66, 2.01, 0.015, white, 0.6, 0.845, -3.447);
  for (const [w, h, x, y] of [[2.72, 0.035, 0.6, 2.825], [2.72, 0.035, 0.6, 0.84], [0.035, 1.95, -0.7175, 0.875], [0.035, 1.95, 1.9175, 0.875]]) B.box(w, h, 0.035, alu, x, y, -3.43, 0, 0.006);
  B.box(1.5, 0.025, 0.07, alu, 0.6, 0.79, -3.405, 0, 0.005); B.box(1.5, 0.04, 0.012, alu, 0.6, 0.79, -3.37);
  for (const [x, c] of [[0.1, "#1f4fa8"], [0.22, "#c8282c"], [0.31, "#1a1a1a"]] as const) B.cyl(0.009, 0.009, 0.13, pbr(c, { rough: 0.4 }), x, 0.825, -3.405, 10, 0, Math.PI / 2);
  B.box(0.12, 0.035, 0.05, pbr("#3b3f46", { rough: 0.8 }), 1.05, 0.815, -3.405, 0, 0.01); // eraser
  // a sign over the board and a wall clock
  P(0.66, 0.2, 512, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1f8a4c"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = "#1f8a4c"; const c = h / 2, s = h * 0.32; g.fillRect(h * 0.5 - s * 0.32, c - s, s * 0.64, s * 2); g.fillRect(h * 0.5 - s, c - s * 0.32, s * 2, s * 0.64); txt(g, "安全第一", w * 0.58, h / 2, h * 0.56, "#1a1a1a"); }, paper, -0.15, 3.05, -3.44);
  B.box(0.68, 0.22, 0.012, white, -0.15, 2.94, -3.448);
  B.add(disc(0.135, A.put(256, 256, dial(2))), paper, 1.55, 3.05, -3.418); B.add(new THREE.TorusGeometry(0.14, 0.014, 10, 40), white, 1.55, 3.05, -3.42); B.cyl(0.145, 0.145, 0.03, white, 1.55, 3.05, -3.435, 32, Math.PI / 2);
  // the low cabinet under the board: sliding doors, a model train on a display track, trays, a small plant
  { const x0 = -0.5, x1 = 1.7, d = 0.42, z = -3.45 + d / 2, h = 0.58;
    B.box(x1 - x0, h, d, pbr("#e9e8e2", { rough: 0.5 }), (x0 + x1) / 2, 0.05, z, 0, 0.01); B.box(x1 - x0 - 0.04, 0.05, d - 0.04, skirt, (x0 + x1) / 2, 0, z);
    for (let i = 0; i < 3; i++) { const w = (x1 - x0) / 3, cx = x0 + w * (i + 0.5); B.box(w - 0.02, h - 0.06, 0.012, pbr("#f2f1ec", { rough: 0.45 }), cx, 0.08, z + d / 2 + 0.002); B.box(0.12, 0.018, 0.02, alu, cx + w * 0.3, 0.48, z + d / 2 + 0.01); }
    const top = 0.05 + h;
    // the model: a display base, rails, one silver commuter car with a green stripe
    B.box(0.7, 0.03, 0.12, pbr("#2a2018", { rough: 0.5 }), 0.15, top, z + 0.05); B.box(0.68, 0.012, 0.07, pbr("#8b7f70", { rough: 1 }), 0.15, top + 0.03, z + 0.05);
    for (const s of [-1, 1]) B.box(0.68, 0.006, 0.005, chrome, 0.15, top + 0.042, z + 0.05 + s * 0.017);
    B.box(0.5, 0.075, 0.06, pbr("#d3d7dc", { metal: 0.6, rough: 0.3 }), 0.15, top + 0.05, z + 0.05, 0, 0.012); B.box(0.5, 0.012, 0.062, pbr("#2fae5a", { rough: 0.4 }), 0.15, top + 0.075, z + 0.05);
    B.box(0.44, 0.018, 0.0625, blackP, 0.15, top + 0.095, z + 0.05);
    P(0.16, 0.026, 256, label("モデル 1000形", "#2a2018", "#e9d9a0"), paper, 0.15, top + 0.015, z + 0.111);
    // document trays and a small plant
    for (let k = 0; k < 3; k++) { B.box(0.26, 0.012, 0.33, pbr("#2f62c9", { rough: 0.5 }), 1.25, top + k * 0.05, z, 0, 0.003); B.box(0.21, 0.01, 0.29, white, 1.25, top + 0.012 + k * 0.05, z); }
    plant(B, 1.58, top, z, 0.17, pot, soil, leaf, leaf2, 3); }

  // ---- left of the board: the glazed partition into the simulator room
  { const xs = [X0, -3.42, -2.28, PX], y0 = 0.0;
    B.box(PX - X0, 0.09, 0.08, aluD, (X0 + PX) / 2, y0, Z0); B.box(PX - X0, 0.07, 0.08, aluD, (X0 + PX) / 2, H - 0.07, Z0);
    for (const x of xs) B.box(0.06, H, 0.1, alu, x, 0, Z0);
    GL.add(new THREE.PlaneGeometry(PX - X0, H - 0.16), partGlass, (X0 + PX) / 2, H / 2, Z0);
    // the frosted band with the room name on each pane
    for (let i = 0; i < 3; i++) { const cx = (xs[i] + xs[i + 1]) / 2, w = xs[i + 1] - xs[i] - 0.06;
      P(w, 0.16, 512, (g, ww, hh) => { g.fillStyle = "#eef3f3"; g.fillRect(0, 0, ww, hh); g.fillStyle = "#2a5c9a"; g.fillRect(0, hh * 0.86, ww, hh * 0.14); txt(g, i === 1 ? "運転シミュレータ室" : "DRIVING SIM LAB", ww / 2, hh * 0.45, hh * 0.46, "#2a3c52", { font: i === 1 ? JP : EN, w: i === 1 ? "bold" : "800" }); }, paper, cx, 1.3, Z0 + 0.006); }
    // the door into it (a glass door with a push bar) on the far left pane
    B.box(0.03, 2.1, 0.06, alu, -3.42 - 0.9, 0, Z0 + 0.02); B.box(0.9, 0.03, 0.06, alu, -3.87, 2.1, Z0 + 0.02); B.cyl(0.012, 0.012, 0.6, chrome, -3.55, 0.7, Z0 + 0.07, 10); }

  // ---- the simulator room behind the glass
  { // ribbon windows on the far (outside) wall, blinds, sill, perimeter unit
    const wy0 = 0.82, wy1 = 2.9, mx = [X0, -3.4, -2.2, PX + 0.15];
    B.box(PX + 0.15 - X0, wy0, 0.12, wallB, (X0 + PX + 0.15) / 2, 0, BZ - 0.06); B.box(PX + 0.15 - X0, H - wy1, 0.12, wallB, (X0 + PX + 0.15) / 2, wy1, BZ - 0.06);
    for (const x of mx) B.box(0.07, wy1 - wy0, 0.14, alu, x, wy0, BZ - 0.05);
    B.box(PX + 0.15 - X0, 0.05, 0.14, alu, (X0 + PX + 0.15) / 2, wy0 - 0.02, BZ - 0.05); B.box(PX + 0.15 - X0, 0.05, 0.14, alu, (X0 + PX + 0.15) / 2, wy1 - 0.03, BZ - 0.05);
    B.box(PX + 0.15 - X0, 0.03, 0.26, pbr("#e6e3dc", { rough: 0.4 }), (X0 + PX + 0.15) / 2, wy0, BZ + 0.08);
    GL.add(new THREE.PlaneGeometry(PX + 0.15 - X0, wy1 - wy0), winGlass, (X0 + PX + 0.15) / 2, (wy0 + wy1) / 2, BZ - 0.06);
    for (let k = 0; k < 9; k++) B.box(PX + 0.15 - X0, 0.012, 0.05, white, (X0 + PX + 0.15) / 2, wy1 - 0.08 - k * 0.028, BZ + 0.02, 0, 0, -0.5);
    B.box(PX + 0.15 - X0, 0.07, 0.07, white, (X0 + PX + 0.15) / 2, wy1 - 0.02, BZ + 0.03);
    B.box(PX + 0.15 - X0 - 0.2, 0.55, 0.22, pbr("#e4e2dc", { rough: 0.5 }), (X0 + PX + 0.15) / 2, 0.06, BZ + 0.13, 0, 0.02);
    const grille = A.put(512, 64, (g, w, h) => { g.fillStyle = "#d9d7d0"; g.fillRect(0, 0, w, h); g.fillStyle = "#8e8c86"; for (let i = 4; i < w - 4; i += 9) g.fillRect(i, 8, 4, h - 16); });
    B.add(quad(PX + 0.15 - X0 - 0.3, 0.12, grille), paper, (X0 + PX + 0.15) / 2, 0.612, BZ + 0.13, -Math.PI / 2);
    // window desks: desks along the window with monitors facing the room, chairs pulled up
    for (const [cx, s] of [[-3.75, 0], [-2.35, 1]] as const) {
      const z = BZ + 0.75; desk(B, cx, z, 1.25, 0.7, deskTop, steel);
      for (const dx of [-0.28, 0.28]) monitor(B, A, paper, screen, blackP, cx + dx, 0.72, z - 0.08, 0.52, 0.31, s ? (dx < 0 ? trackView(31, false) : graphScreen(4)) : (dx < 0 ? graphScreen(2) : graphScreen(3, true)), dx * -0.4);
      B.add(quad(0.44, 0.15, A.put(512, 176, keyboard)), paper, cx, 0.737, z + 0.17, -Math.PI / 2); B.box(0.45, 0.015, 0.16, blackP, cx, 0.72, z + 0.17);
      B.box(0.06, 0.025, 0.1, greyP, cx + 0.32, 0.72, z + 0.18, 0, 0.012);
      chair(B, cx, z + 0.7, s ? 0.3 : -0.2, chairF, blackP, chrome);
    }
    // the driving simulator: a cab desk with the master controller, brake, gauges, three track screens
    const sx = -3.0, sz = -6.1; const cab = pbr("#4a535b", { rough: 0.45 }), cabD = pbr("#2a3036", { rough: 0.45 });
    // a raised floor platform with yellow-black edge tape
    B.box(2.1, 0.12, 2.2, pbr("#7d858c", { rough: 0.6 }), sx, 0, sz + 0.6, 0, 0.01);
    const tape = A.put(512, 32, (g, w, h) => { g.fillStyle = "#ffd23a"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a1a1a"; for (let i = -2; i < w / 16; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } });
    B.add(quad(2.1, 0.05, tape), paper, sx, 0.06, sz + 1.702); B.add(quad(2.2, 0.05, tape), paper, sx + 1.052, 0.06, sz + 0.6, 0, Math.PI / 2);
    B.box(1.5, 0.72, 0.6, cab, sx, 0.12, sz, 0, 0.02);
    B.box(1.54, 0.03, 0.64, cabD, sx, 0.84, sz, 0, 0.01);
    // the instrument hood across the back of the desk: gauges and indicator lamps, tilted toward the seat
    B.box(1.5, 0.26, 0.12, cabD, sx, 0.86, sz - 0.24, 0, 0.015, -0.25);
    for (const [dx, k] of [[-0.35, 0], [0.0, 1], [0.35, 0]] as const) { const r = k === 1 ? 0.09 : 0.075, y = 0.99, z = sz - 0.24 + 0.064;
      B.add(disc(r, A.put(256, 256, dial(k))), screen, sx + dx, y, z, -0.25); B.add(new THREE.TorusGeometry(r, 0.009, 8, 32), chrome, sx + dx, y, z + 0.002, -0.25); }
    for (let i = 0; i < 4; i++) lampDot(B, lamps[i], sx - 0.66 + i * 0.07, 0.94, sz - 0.24 + 0.068, 0.014, -0.25);
    for (let i = 0; i < 6; i++) B.cyl(0.016, 0.016, 0.02, pbr(["#d8343b", "#2fbf8a", "#ffd23a", "#f2f2f2", "#2f62c9", "#1a1a1a"][i], { rough: 0.4 }), sx + 0.45 + (i % 3) * 0.07, 0.9 + Math.floor(i / 3) * 0.04, sz + 0.12 - Math.floor(i / 3) * 0.06, 12);
    // the one-handle master controller on the left, the brake on the right
    B.box(0.16, 0.08, 0.3, cabD, sx - 0.5, 0.84, sz + 0.12, 0, 0.02); B.cyl(0.018, 0.018, 0.2, chrome, sx - 0.5, 0.9, sz + 0.1, 10, 0.4); B.box(0.24, 0.035, 0.045, pbr("#d8d2c0", { rough: 0.4 }), sx - 0.5, 1.07, sz + 0.03, 0, 0.012);
    B.box(0.14, 0.08, 0.24, cabD, sx + 0.25, 0.84, sz + 0.14, 0, 0.02); B.cyl(0.015, 0.015, 0.16, chrome, sx + 0.25, 0.9, sz + 0.14, 10, -0.3); B.cyl(0.03, 0.03, 0.07, blackP, sx + 0.25, 1.04, sz + 0.19, 12, 0, Math.PI / 2);
    // the screens: a wide centre one and two angled wings
    for (const [dx, ry] of [[0, 0], [-0.98, 0.5], [0.98, -0.5]] as const) {
      const w = 0.95, h = 0.56, x = sx + dx, z = sz - 0.46 + Math.abs(dx) * 0.22, y = 1.16;
      B.box(w + 0.05, h + 0.05, 0.05, blackP, x, y - 0.025, z - 0.03, ry, 0.01);
      B.add(quad(w, h, A.put(768, Math.round(768 * h / w), trackView(11 + Math.round(dx * 10), dx === 0))), screen, x + Math.sin(ry) * 0.0, y + h / 2, z, 0, ry);
      B.cyl(0.03, 0.03, y - 0.12, aluD, x, 0.12, z - 0.06, 10);
    }
    // the driver's seat behind the desk
    { const g = sz + 0.85; B.cyl(0.04, 0.05, 0.42, chrome, sx - 0.1, 0.12, g, 10); B.box(0.5, 0.09, 0.48, pbr("#2f5a8a", { rough: 0.85 }), sx - 0.1, 0.54, g, 0, 0.04); B.box(0.5, 0.62, 0.1, pbr("#2f5a8a", { rough: 0.85 }), sx - 0.1, 0.62, g + 0.26, 0, 0.04, 0.12); B.box(0.3, 0.16, 0.08, pbr("#2f5a8a", { rough: 0.85 }), sx - 0.1, 1.27, g + 0.33, 0, 0.03); }
    // a timetable card on a clip and a pocket-watch holder on the desk
    P(0.16, 0.22, 256, (g, w, h) => { g.fillStyle = "#f6f2e4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a8590"; g.lineWidth = 2; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(8, i * h / 10); g.lineTo(w - 8, i * h / 10); g.stroke(); } g.fillStyle = "#3a4050"; for (let i = 1; i < 10; i++) { g.fillRect(14, i * h / 10 - 18, 60, 10); g.fillRect(100, i * h / 10 - 18, 40, 10); } }, paper, sx - 0.25, 0.98, sz + 0.01, 0, -0.5);
    // the instructor's desk to the right of the cab, monitor turned to the camera side
    // a rack of recorder equipment with blinking lamps in the corner by the window
    B.box(0.6, 1.9, 0.6, pbr("#24282d", { rough: 0.5 }), -4.25, 0, -6.9, 0, 0.01);
    for (let k = 0; k < 6; k++) { B.box(0.5, 0.12, 0.01, greyP, -4.25, 0.35 + k * 0.22, -6.595); for (let i = 0; i < 4; i++) lampDot(B, lamps[(i + k) % 4], -4.46 + i * 0.03, 0.43 + k * 0.22, -6.588, 0.007); }
    plant(B, -1.55, 0, -8.3, 0.45, pot, soil, leaf, leaf2, 7);
  }

  // ---- right of the board: poster, wall shelves with binders and labelled boxes, calendar
  P(0.62, 0.88, 512, poster, paper, 2.75, 2.3, -3.444); B.box(0.64, 0.9, 0.006, white, 2.75, 1.86, -3.449);
  P(0.22, 0.32, 256, poster, paper, 2.2, 2.15, Z0 + 0.193);
  P(0.24, 0.34, 256, (g, w, h) => { g.fillStyle = "#fff6e0"; g.fillRect(0, 0, w, h); g.fillStyle = "#d8231f"; g.fillRect(0, 0, w, h * 0.2); txt(g, "ヒヤリ・ハット", w / 2, h * 0.1, h * 0.09, "#ffffff"); txt(g, "報告は", w / 2, h * 0.4, h * 0.12, "#1a1a1a"); txt(g, "すぐに!", w / 2, h * 0.58, h * 0.14, "#d8231f"); txt(g, "安全管理課", w / 2, h * 0.86, h * 0.07, "#555"); }, paper, -1.0, 2.15, Z0 + 0.193);
  { const sx0 = 3.4, sx1 = 4.5;
    for (const y of [2.15, 2.62]) { B.box(sx1 - sx0, 0.025, 0.3, steel, (sx0 + sx1) / 2, y, -3.3); for (const x of [sx0 + 0.05, sx1 - 0.05]) B.box(0.02, 0.2, 0.25, steel, x, y - 0.2, -3.33); }
    const bc = ["#2f5d9e", "#c63c3c", "#e8e4d8", "#3a8a5a", "#e0b23a", "#2f5d9e", "#2f5d9e"].map((c) => pbr(c, { rough: 0.55 })), r = rng(3);
    for (let i = 0; i < 12; i++) { const h = 0.3, x = sx0 + 0.08 + i * 0.065; B.box(0.055, h, 0.26, bc[Math.floor(r() * bc.length)], x, 2.175, -3.3, 0, 0.006); B.box(0.035, 0.07, 0.003, white, x, 2.36, -3.169); }
    for (let i = 0; i < 3; i++) { const x = sx0 + 0.2 + i * 0.36; B.box(0.32, 0.22, 0.27, pbr("#c6a272", { rough: 0.85 }), x, 2.645, -3.3, 0, 0.004); P(0.16, 0.08, 256, label(["運転記録", "ATS ログ", "試験 No.3"][i], "#ffffff", "#1a1a1a", ["2024", "2025", "2026"][i]), paper, x, 2.75, -3.163); }
    P(0.42, 0.6, 256, calendar, paper, 3.75, 1.45, -3.444); }

  // ---- main room furniture (mostly off the shot's sides, for other angles): desks with monitors, chairs, shelving,
  //      a mobile whiteboard, the door, water cooler, extinguisher, plants, a hanging room sign
  for (const [x, z, ry, sc] of [[-3.6, 0.6, Math.PI / 2, 0], [-3.6, 2.2, Math.PI / 2, 1], [3.7, 0.9, -Math.PI / 2, 2], [3.7, 2.5, -Math.PI / 2, 3]] as const) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld();
    const sub = new Batch(); desk(sub, 0, 0, 1.4, 0.7, deskTop, steel);
    monitor(sub, A, paper, screen, blackP, -0.3, 0.72, -0.12, 0.55, 0.33, sc % 2 ? trackView(50 + sc) : graphScreen(sc + 6, sc === 2), 0.15);
    monitor(sub, A, paper, screen, blackP, 0.32, 0.72, -0.12, 0.55, 0.33, graphScreen(sc + 9, sc !== 2), -0.15);
    sub.add(quad(0.44, 0.15, A.put(512, 176, keyboard)), paper, 0, 0.737, 0.15, -Math.PI / 2); sub.box(0.45, 0.015, 0.16, blackP, 0, 0.72, 0.15);
    sub.box(0.08, 0.1, 0.08, pbr(["#ffffff", "#d8343b", "#2f62c9", "#ffd23a"][sc], { rough: 0.4 }), 0.55, 0.72, 0.1, 0, 0.02);
    chair(sub, 0.05, 0.7, 0.25, chairF, blackP, chrome);
    for (const [mat, l] of sub.lists) for (const geo of l) B.add(geo.applyMatrix4(g.matrixWorld), mat);
  }
  { // steel shelving with binders and labelled boxes on the right wall
    const x = 4.35, z0 = -2.9, L = 1.8; for (const y of [0.1, 0.55, 1.0, 1.45, 1.9]) B.box(0.4, 0.025, L, steel, x, y, z0 + L / 2);
    for (const dz of [0, L]) for (const dx of [-0.18, 0.18]) B.box(0.03, 2.0, 0.03, steel, x + dx, 0, z0 + dz);
    const bc = ["#2f5d9e", "#c63c3c", "#e8e4d8", "#3a8a5a", "#e0b23a"].map((c) => pbr(c, { rough: 0.55 })), r = rng(8);
    for (const y of [0.125, 0.575, 1.025]) for (let i = 0; i < 22; i++) B.box(0.26, 0.3, 0.06, bc[Math.floor(r() * 5)], x, y, z0 + 0.1 + i * 0.075, 0, 0.006);
    for (let i = 0; i < 4; i++) { B.box(0.34, 0.26, 0.38, pbr("#c6a272", { rough: 0.85 }), x, 1.475, z0 + 0.25 + i * 0.43, 0, 0.004); P(0.2, 0.1, 256, label(["計測器", "ケーブル", "予備品", "資料"][i], "#ffffff", "#1a1a1a", "LAB-" + (i + 1)), paper, x - 0.172, 1.6, z0 + 0.25 + i * 0.43, -Math.PI / 2); } }
  { // a mobile whiteboard turned toward the room, left side
    const g = new THREE.Group(); g.position.set(-3.7, 0, 4.2); g.rotation.y = Math.PI / 2 - 0.35; g.updateMatrixWorld(); const sub = new Batch();
    sub.add(quad(1.6, 0.95, A.put(1024, 608, whiteboard)), paper, 0, 1.45, 0.015); sub.box(1.66, 1.01, 0.025, alu, 0, 0.945, 0, 0, 0.008);
    for (const s of [-1, 1]) { sub.box(0.04, 1.9, 0.04, alu, s * 0.85, 0.06, 0); sub.box(0.05, 0.03, 0.55, aluD, s * 0.85, 0.06, 0); for (const t of [-1, 1]) sub.cyl(0.03, 0.03, 0.05, blackP, s * 0.85, 0.0, t * 0.24, 10); }
    for (const [mat, l] of sub.lists) for (const geo of l) B.add(geo.applyMatrix4(g.matrixWorld), mat); }
  { // the door with a vision window on the right wall, the exit sign over it, extinguisher, water cooler
    const dz = 4.2, x = X1 - 0.06;
    B.box(0.06, 2.15, 1.0, pbr("#cfd6dc", { rough: 0.4, metal: 0.2 }), x, 0, dz); B.box(0.08, 2.25, 0.06, aluD, x, 0, dz - 0.53); B.box(0.08, 2.25, 0.06, aluD, x, 0, dz + 0.53); B.box(0.08, 0.06, 1.12, aluD, x, 2.19, dz);
    GL.add(new THREE.PlaneGeometry(0.22, 0.8), winGlass, x - 0.035, 1.45, dz - 0.2, 0, -Math.PI / 2); B.box(0.07, 0.86, 0.04, alu, x, 1.02, dz - 0.33); B.box(0.07, 0.86, 0.04, alu, x, 1.02, dz - 0.07);
    B.box(0.07, 0.03, 0.3, alu, x, 1.02, dz - 0.2); B.box(0.07, 0.03, 0.3, alu, x, 1.85, dz - 0.2);
    B.box(0.06, 0.04, 0.16, chrome, x - 0.06, 1.0, dz + 0.36, 0, 0.01);
    P(0.4, 0.15, 256, (g, w, h) => { g.fillStyle = "#1f9a4c"; g.fillRect(0, 0, w, h); txt(g, "非常口  EXIT", w / 2, h / 2, h * 0.5, "#ffffff"); }, screen, x - 0.04, 2.45, dz, -Math.PI / 2);
    B.cyl(0.075, 0.075, 0.48, pbr("#d0201a", { rough: 0.35 }), x - 0.12, 0.05, -0.75, 16); B.cyl(0.02, 0.03, 0.08, blackP, x - 0.12, 0.53, -0.75, 10); B.box(0.2, 0.05, 0.2, pbr("#d0201a"), x - 0.12, 0, -0.75);
    P(0.2, 0.1, 128, label("消火器", "#d0201a", "#ffffff"), paper, x - 0.035, 0.85, -0.75, -Math.PI / 2);
    // water cooler
    const wx = x - 0.25, wz = 5.4; B.box(0.32, 1.0, 0.32, white, wx, 0, wz, 0, 0.03); B.box(0.2, 0.12, 0.05, greyP, wx - 0.17, 0.72, wz, 0, 0.01);
    const bottle = new THREE.MeshStandardMaterial({ color: "#9fd0f0", roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }); GL.add(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 20).translate(0, 0.21, 0), bottle, wx, 1.02, wz);
    plant(B, 4.2, 0, -0.05, 0.5, pot, soil, leaf, leaf2, 11); plant(B, -4.2, 0, -0.9, 0.55, pot, soil, leaf, leaf2, 13); }
  // the hanging room sign over the left of the room
  { const x = -0.45, z = 0.9; for (const s of [-1, 1]) B.cyl(0.004, 0.004, 0.42, aluD, x + s * 0.5, H - 0.42, z, 6);
    B.box(1.12, 0.22, 0.03, white, x, H - 0.64, z); for (const s of [1, -1]) P(1.08, 0.18, 1024, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a5c9a"; g.fillRect(0, 0, h * 0.9, h); txt(g, "3F", h * 0.45, h / 2, h * 0.5, "#ffffff", { font: EN, w: "800" }); txt(g, "ヒューマンファクター研究室", w * 0.55, h * 0.38, h * 0.32, "#1a1a1a"); txt(g, "HUMAN FACTORS LAB", w * 0.55, h * 0.77, h * 0.2, "#2a5c9a", { font: EN, w: "800" }); }, paper, x, H - 0.53, z + s * 0.017, s > 0 ? 0 : Math.PI); }
  // floor: outlet boxes, green walkway lines with a painted 通路 mark, a yellow cable protector crossing to the sim room
  const green = pbr("#3f9a5a", { rough: 0.6 });
  for (const x of [-0.62, 1.82]) B.box(0.05, 0.003, 9.2, green, x, 0, 2.6);
  P(0.9, 0.3, 512, (g, w, h) => { g.fillStyle = "#c8cac5"; g.fillRect(0, 0, w, h); txt(g, "通 路", w / 2, h / 2, h * 0.8, "#3f9a5a"); }, paper, 0.6, 0.004, 4.6, 0, -Math.PI / 2);
  { const cp = A.put(512, 32, (g, w, h) => { g.fillStyle = "#e8c21e"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a1a1a"; for (let i = 0; i < w / 16; i++) g.fillRect(i * 32, 0, 16, h); });
    B.box(3.0, 0.02, 0.14, pbr("#2a2c30", { rough: 0.8 }), -2.1, 0, 0.8, 0, 0.008); B.add(quad(3.0, 0.06, cp), paper, -2.1, 0.0205, 0.8, -Math.PI / 2); }
  B.box(0.18, 0.012, 0.18, alu, -0.4, 0, 1.2, 0, 0.004); B.box(0.18, 0.012, 0.18, alu, 2.0, 0, -0.4, 0, 0.004);

  // the outside: the city below and the sky beyond both window walls
  city(root, new THREE.Vector3(-2.5, 0, BZ - 10), "back"); city(root, new THREE.Vector3(X0 - 10, 0, 0), "left");
  sky(root);
  // left wall windows (the main room's outside wall) for other angles
  { const wy0 = 0.82, wy1 = 2.9; GL.add(new THREE.PlaneGeometry(Z1 - Z0 - 1.0, wy1 - wy0), winGlass, X0 - 0.11, (wy0 + wy1) / 2, (Z1 + Z0) / 2, 0, Math.PI / 2);
    for (let z = Z0 + 0.5; z <= Z1 - 0.5 + 0.01; z += 1.25) B.box(0.14, wy1 - wy0, 0.07, alu, X0 + 0.02, wy0, z); }

  A.tex.needsUpdate = true;
  B.flush(root); GL.flush(root, NOINK);
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.layers.mask === 1 << NOINK) { o.castShadow = false; o.receiveShadow = false; } });
  return { root, chart, lamps };
}

// ---------------- furniture helpers (into a Batch) ----------------
function lampDot(B: Batch, m: M, x: number, y: number, z: number, r: number, rx = 0) { B.add(new THREE.CircleGeometry(r, 12), m, x, y, z + 0.001, rx); }
function desk(B: Batch, x: number, z: number, w: number, d: number, top: M, leg: M) {
  B.box(w, 0.03, d, top, x, 0.69, z, 0, 0.01);
  for (const s of [-1, 1]) { B.box(0.05, 0.69, d - 0.1, leg, x + s * (w / 2 - 0.06), 0, z); B.box(0.05, 0.04, d - 0.06, leg, x + s * (w / 2 - 0.06), 0, z); }
  B.box(w - 0.1, 0.3, 0.02, leg, x, 0.36, z - d / 2 + 0.04);
  B.box(0.4, 0.6, d - 0.12, pbr("#cfd2cf", { rough: 0.5 }), x + w / 2 - 0.3, 0.05, z, 0, 0.01); // drawer pedestal
  for (let k = 0; k < 3; k++) B.box(0.2, 0.014, 0.02, pbr("#8f959b", { metal: 0.6, rough: 0.4 }), x + w / 2 - 0.3, 0.2 + k * 0.18, z + d / 2 - 0.05);
}
function monitor(B: Batch, A: Atlas, paper: M, screen: M, frame: M, x: number, y: number, z: number, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.updateMatrixWorld(); const sub = new Batch();
  sub.box(0.22, 0.012, 0.16, frame, 0, 0, 0, 0, 0.005); sub.box(0.04, 0.16, 0.03, frame, 0, 0, -0.03);
  sub.box(w + 0.02, h + 0.02, 0.025, frame, 0, 0.12, -0.015, 0, 0.006);
  sub.add(quad(w, h, A.put(512, Math.round(512 * h / w), draw)), screen, 0, 0.13 + h / 2, -0.001);
  for (const [mat, l] of sub.lists) for (const geo of l) B.add(geo.applyMatrix4(g.matrixWorld), mat);
  void paper;
}
function chair(B: Batch, x: number, z: number, ry: number, fab: M, base: M, metal: M) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(); const sub = new Batch();
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; sub.box(0.3, 0.03, 0.04, base, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, -a); sub.cyl(0.025, 0.025, 0.05, base, Math.cos(a) * 0.3, 0.0, Math.sin(a) * 0.3, 8); }
  sub.cyl(0.025, 0.025, 0.36, metal, 0, 0.08, 0, 10); sub.box(0.48, 0.08, 0.46, fab, 0, 0.44, 0, 0, 0.035);
  sub.box(0.05, 0.3, 0.04, base, 0, 0.47, 0.25); sub.box(0.46, 0.52, 0.07, fab, 0, 0.6, 0.26, 0, 0.035, -0.08);
  for (const s of [-1, 1]) { sub.box(0.04, 0.2, 0.04, base, s * 0.24, 0.52, 0.0); sub.box(0.06, 0.03, 0.26, base, s * 0.24, 0.72, -0.02, 0, 0.01); }
  for (const [mat, l] of sub.lists) for (const geo of l) B.add(geo.applyMatrix4(g.matrixWorld), mat);
}
/** a potted plant: a pot, soil and a crown of long leaves (stretched spheres at random angles) */
function plant(B: Batch, x: number, y: number, z: number, s: number, pot: M, soil: M, l1: M, l2: M, seed: number) {
  const r = rng(seed), pr = s * 0.32;
  B.cyl(pr, pr * 0.8, s * 0.6, pot, x, y, z, 18); B.cyl(pr * 0.95, pr * 0.95, 0.01, soil, x, y + s * 0.56, z, 18);
  const n = Math.round(10 + s * 30);
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, tilt = 0.25 + r() * 0.9, len = s * (0.35 + r() * 0.45);
    const g = new THREE.SphereGeometry(1, 8, 6); g.scale(len * 0.16, len * 0.5, len * 0.04); g.translate(0, len * 0.5, 0);
    const h = s * 0.55 + r() * s * 0.5 * (s > 0.3 ? 1.2 : 0.4);
    B.add(g, r() < 0.5 ? l1 : l2, x, y + h, z, tilt, a, 0); }
  if (s > 0.3) B.cyl(0.015, 0.02, s * 0.9, pbr("#6a5238", { rough: 0.9 }), x, y + s * 0.5, z, 6);
}
