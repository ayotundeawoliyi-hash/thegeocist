// station part: city. The Tokyo around the elevated station, at real scale on the street (y = STN.street):
// mid-rise tiled / concrete / apartment blocks with rooftop units, water tanks and Japanese rooftop signs, glass
// office towers in clusters (the main business district far down +z, behind the film's wide shot), a construction
// site with a yellow tower crane, the red/white lattice tower far down -z, avenues and side streets with markings,
// an elevated expressway across the far +z end and a made-up cider billboard on a roof near (95, 215).
// Layout: buildings only at x > 80 or x < -95 (the viaduct corridor stays clear), z -1300..1300.
// Cheap to render: one merged mesh per material per 400 m chunk; only the chunks near the station cast shadows.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { STN, rng, photo, JP } from "./common";
import { facadeTex, glassTex, type FacadeStyle } from "../../yahoo/city";
import { FONT } from "../../yahoo/logos";
import { NOINK } from "../../whitedeath/ink";

type V3 = [number, number, number];
type Rect = [number, number, number, number];
type Rnd = () => number;
/** distance (m, ground plane) to the station's centre line x = 0, z = end..pend */
const dStn = (x: number, z: number) => Math.hypot(x, z < STN.end ? z - STN.end : z > STN.pend ? z - STN.pend : 0);
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const pick = <T,>(r: Rnd, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];

// ---------------- canvas textures ----------------
function ctx(w: number, h: number, draw: (g: CanvasRenderingContext2D, r: Rnd) => void, seed = 1) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!, rng(seed));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const speck = (g: CanvasRenderingContext2D, r: Rnd, w: number, h: number, n: number, a = 0.06) => {
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
};
/** glass pane: sky reflection gradient, a seeded mix of dark / lit / blinds */
function pane(g: CanvasRenderingContext2D, r: Rnd, x: number, y: number, w: number, h: number, glass: string) {
  const k = 0.85 + r() * 0.3, gr = g.createLinearGradient(x, y, x + w * 0.4, y + h);
  gr.addColorStop(0, shade(glass, 1.35 * k)); gr.addColorStop(1, shade(glass, 0.8 * k)); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const v = r();
  if (v < 0.3) { const bh = h * (0.2 + r() * 0.8); g.fillStyle = "rgba(226,228,226,0.85)"; g.fillRect(x, y, w, bh); g.fillStyle = "rgba(0,0,0,0.07)"; for (let s = 3; s < bh; s += 3) g.fillRect(x, y + s, w, 1); }
  else if (v < 0.42) { g.fillStyle = "rgba(255,240,205,0.55)"; g.fillRect(x + 1, y + 1, w - 2, h - 2); }
  else if (v < 0.55) { g.fillStyle = "rgba(20,26,34,0.45)"; g.fillRect(x, y, w, h); }
}
/** apartment block (12 m x 12 m, floors 3 m): balconies with railings, sliding doors, curtains, AC units */
function mansionTex(wall: string, rail: 0 | 1 | 2, railCol: string, seed: number) {
  return ctx(512, 512, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, 512, 512); speck(g, r, 512, 512, 1600);
    for (let f = 0; f < 4; f++) {
      const y = f * 128;
      g.fillStyle = shade(wall, 0.5); g.fillRect(0, y, 512, 94);
      for (let u = 0; u < 4; u++) {
        const x = u * 128;
        g.fillStyle = "#b9bfc4"; g.fillRect(x + 12, y + 10, 104, 80);
        pane(g, r, x + 16, y + 13, 47, 74, "#5a6f84"); pane(g, r, x + 65, y + 13, 47, 74, "#5a6f84");
        if (r() < 0.5) { g.fillStyle = pick(r, ["#e9e2d0", "#dde3e8", "#e8d8cc", "#e2e2da"]); const cw = 12 + r() * 30; g.fillRect(r() < 0.5 ? x + 16 : x + 112 - cw, y + 13, cw, 74); }
        if (r() < 0.55) { const ax = x + (r() < 0.5 ? 14 : 76); g.fillStyle = "#e3e5e3"; g.fillRect(ax, y + 66, 38, 28); g.fillStyle = "#7d858b"; g.beginPath(); g.arc(ax + 14, y + 80, 9, 0, 7); g.fill(); }
        if (r() < 0.12) { g.fillStyle = "#b8bcc0"; g.fillRect(x + 14, y + 24, 100, 2); for (let i = 0; i < 4; i++) { g.fillStyle = pick(r, ["#f2f2ee", "#8aa9c8", "#d8b8c0", "#e0d6a8", "#a9c4ad"]); g.fillRect(x + 20 + i * 22 + r() * 6, y + 26, 14, 16 + r() * 14); } }
      }
      for (let u = 0; u <= 2; u++) { g.fillStyle = "#dcdedb"; g.fillRect(u * 256 - 6, y + 4, 12, 90); }
      const ry = y + 94;
      if (rail === 0) { g.fillStyle = "rgba(196,208,216,0.9)"; g.fillRect(0, ry, 512, 28); g.fillStyle = "#d6d9db"; g.fillRect(0, ry - 3, 512, 5); for (let i = 0; i < 8; i++) g.fillRect(i * 64, ry, 3, 28); }
      else if (rail === 1) { g.fillStyle = railCol; g.fillRect(0, ry - 3, 512, 31); g.fillStyle = "rgba(0,0,0,0.07)"; for (let s = 0; s < 31; s += 4) g.fillRect(0, ry - 3 + s, 512, 1); }
      else { g.fillStyle = shade(wall, 0.42); g.fillRect(0, ry, 512, 28); g.fillStyle = railCol; g.fillRect(0, ry - 3, 512, 5); for (let i = 0; i < 128; i++) g.fillRect(i * 4, ry, 1.6, 28); }
      if (r() < 0.3) { const fx = r() * 430; g.fillStyle = pick(r, ["#e8e4dc", "#c9d6e4", "#e6cfd4", "#d9e2c8"]); g.fillRect(fx, ry - 6, 64, 42); g.fillStyle = "rgba(0,0,0,0.08)"; for (let s = 0; s < 64; s += 8) g.fillRect(fx + s, ry - 6, 3, 42); }
      g.fillStyle = shade(wall, 1.05); g.fillRect(0, y + 122, 512, 6);
    }
  }, seed);
}
/** office (12 m x 15 m, floors 3.75 m): tiled spandrels, ribbon windows with mullions every 1.5 m, blinds */
function officeTex(wall: string, glass: string, frame: string, seed: number) {
  return ctx(512, 512, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, 512, 512); speck(g, r, 512, 512, 1200, 0.05);
    g.fillStyle = "rgba(0,0,0,0.05)"; for (let y = 0; y < 512; y += 5) g.fillRect(0, y, 512, 1);
    for (let f = 0; f < 4; f++) {
      const y = f * 128 + 48, h = 68;
      g.fillStyle = frame; g.fillRect(0, y - 4, 512, h + 8);
      for (let p = 0; p < 8; p++) pane(g, r, p * 64 + 3, y, 58, h, glass);
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, y - 4, 512, 3);
      g.fillStyle = shade(wall, 1.1); g.fillRect(0, y + h + 4, 512, 5);
    }
  }, seed);
}
/** punched windows (12 m x 12 m, 4 bays x 4 floors of 3 m): recessed frames, sills, varied panes */
function punchTex(wall: string, glass: string, frame: string, tall: boolean, seed: number) {
  return ctx(512, 512, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, 512, 512); speck(g, r, 512, 512, 1800, 0.05);
    g.fillStyle = "rgba(0,0,0,0.04)"; for (let y = 0; y < 512; y += 6) g.fillRect(0, y, 512, 1);
    for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
      const ww = tall ? 52 : 84, wh = tall ? 88 : 64, x = b * 128 + (128 - ww) / 2, y = f * 128 + (tall ? 16 : 26);
      g.fillStyle = shade(wall, 0.62); g.fillRect(x - 6, y - 6, ww + 12, wh + 12);
      g.fillStyle = frame; g.fillRect(x - 3, y - 3, ww + 6, wh + 6);
      pane(g, r, x, y, ww / 2 - 1, wh, glass); pane(g, r, x + ww / 2 + 1, y, ww / 2 - 1, wh, glass);
      g.fillStyle = shade(frame, 0.9); g.fillRect(x + ww / 2 - 1, y, 2, wh);
      g.fillStyle = shade(wall, 1.12); g.fillRect(x - 8, y + wh + 6, ww + 16, 5);
      if (!tall && r() < 0.25) { g.fillStyle = "#dcdedd"; g.fillRect(x + ww - 30, y + wh - 22, 26, 20); }
    }
  }, seed);
}
/** curtain wall (6 m x 16 m: 4 panes of 1.5 m x 4 floors of 4 m) */
function curtainTex(tint: string, frame: string, seed: number, band: boolean) {
  return ctx(512, 512, (g, r) => {
    for (let f = 0; f < 4; f++) for (let p = 0; p < 4; p++) pane(g, r, p * 128, f * 128, 128, 128, tint);
    for (let f = 0; f < 4; f++) { g.fillStyle = band ? frame : shade(tint, 0.55); g.fillRect(0, f * 128 + (band ? 96 : 106), 512, band ? 32 : 22); }
    g.fillStyle = frame; for (let p = 0; p <= 4; p++) g.fillRect(p * 128 - 3, 0, 6, 512); for (let f = 0; f <= 4; f++) g.fillRect(0, f * 128 - 2, 512, 4);
  }, seed);
}
/** ground floor shops (48 m x 4.5 m): fascia boards with names, shop windows, shutters, entrances */
const SHOPS = ["らーめん", "喫茶", "クリーニング", "薬局", "不動産", "焼鳥", "そば", "ベーカリー", "花屋", "歯科", "美容室", "書店", "眼鏡", "居酒屋", "弁当", "酒店", "コーヒー", "中華"];
function shopTex(wall: string, seed: number) {
  return ctx(2048, 256, (g, r) => {
    g.fillStyle = shade(wall, 0.85); g.fillRect(0, 0, 2048, 256);
    let x = 0;
    while (x < 2048) {
      let w = 170 + Math.floor(r() * 230); if (2048 - x - w < 140) w = 2048 - x;
      const x0 = x + 12, ww = w - 12, kind = r(), bg = pick(r, ["#efeeea", "#2d3d55", "#7a2a22", "#e9e2cf", "#3b5f3f", "#202226", "#c9c3b8"]);
      g.fillStyle = shade(wall, 0.72); g.fillRect(x, 0, 12, 256);
      g.fillStyle = bg; g.fillRect(x0, 10, ww, 52);
      const t = pick(r, SHOPS); g.fillStyle = bg === "#efeeea" || bg === "#e9e2cf" || bg === "#c9c3b8" ? pick(r, ["#b0261e", "#1d3f7a", "#1f1f1f"]) : "#f4f1e8";
      g.font = `bold ${Math.min(40, (ww * 0.8) / t.length)}px ${JP}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, x0 + ww / 2, 37);
      if (kind < 0.22) { g.fillStyle = "#a9aeb2"; g.fillRect(x0, 70, ww, 186); g.fillStyle = "rgba(0,0,0,0.12)"; for (let s = 70; s < 256; s += 6) g.fillRect(x0, s, ww, 2); }
      else if (kind < 0.4) { g.fillStyle = "#3a3f45"; g.fillRect(x0, 70, ww, 186); g.fillStyle = "#26303a"; g.fillRect(x0 + 10, 84, ww - 20, 172); g.fillStyle = "#9aa2a8"; g.fillRect(x0 + ww / 2 - 2, 84, 4, 172); }
      else {
        g.fillStyle = "#e9e1cf"; g.fillRect(x0, 70, ww, 186);
        for (let s = 0; s < 4; s++) { g.fillStyle = "#c7bba4"; g.fillRect(x0 + 6, 100 + s * 38, ww - 12, 4); for (let i = 0; i < ww / 14; i++) { g.fillStyle = pick(r, ["#c0392b", "#2a6fb0", "#e0a030", "#3b8a50", "#ddd", "#8a5a3a"]); g.fillRect(x0 + 8 + i * 14, 84 + s * 38, 10, 16); } }
        g.fillStyle = "rgba(160,190,210,0.25)"; g.fillRect(x0, 70, ww, 186);
        g.fillStyle = "#8f979d"; for (let m = 0; m <= 3; m++) g.fillRect(x0 + (m * (ww - 5)) / 3, 70, 5, 186);
        if (r() < 0.4) { const c = pick(r, ["#7a2a22", "#2d4a6b", "#3b5f3f", "#6b5a3a"]); for (let s = 0; s < ww; s += 24) { g.fillStyle = (s / 24) % 2 ? "#ece8de" : c; g.fillRect(x0 + s, 62, 24, 26); } }
      }
      x += w;
    }
  }, seed);
}

// ---------------- the sign atlas (one texture for every sign, tank panel, helipad, sheet ...) ----------------
class Atlas {
  S = 2048; SH = 4096; cv = document.createElement("canvas"); g: CanvasRenderingContext2D; x = 6; y = 6; row = 0; tex: THREE.CanvasTexture;
  constructor() { this.cv.width = this.S; this.cv.height = this.SH; this.g = this.cv.getContext("2d")!; this.g.fillStyle = "#ffffff"; this.g.fillRect(0, 0, this.S, this.SH); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; }
  cell(w: number, h: number, bg: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): Rect {
    if (this.x + w + 6 > this.S) { this.x = 6; this.y += this.row + 12; this.row = 0; }
    if (this.y + h > this.SH) console.warn("city atlas full");
    const x = this.x, y = this.y, g = this.g; this.x += w + 12; this.row = Math.max(this.row, h);
    g.save(); g.fillStyle = bg; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
    const S = this.S, T = this.SH; return [(x + 1) / S, 1 - (y + h - 1) / T, (x + w - 1) / S, 1 - (y + 1) / T];
  }
}
const fitText = (g: CanvasRenderingContext2D, t: string, x: number, y: number, maxW: number, px: number, font: (px: number) => string) => {
  g.font = font(px); const m = g.measureText(t).width; if (m > maxW) g.font = font((px * maxW) / m); g.fillText(t, x, y);
};
const ROOF: [string, string, string, string?][] = [
  ["ラーメン", "#c8322a", "#ffffff", "とんこつ"], ["ホテル", "#1d3f86", "#ffffff", "HOTEL"], ["銀行", "#1f7550", "#ffffff"], ["電気", "#e8b92c", "#1a1a1a", "家電・パソコン"],
  ["薬", "#f4f2ec", "#c8322a", "ドラッグ"], ["カメラ", "#c8322a", "#ffffff"], ["不動産", "#f4f2ec", "#1d3f86", "賃貸・売買"], ["歯科", "#f4f2ec", "#1f7550", "DENTAL"],
  ["カラオケ", "#6a3a9a", "#ffffff"], ["焼肉", "#1c1c1c", "#e8b92c"], ["寿司", "#f4f2ec", "#1c1c1c", "回転"], ["学習塾", "#d9782a", "#ffffff"], ["英会話", "#2a76b8", "#ffffff", "ENGLISH"],
  ["居酒屋", "#a8322a", "#f6ecd6"], ["証券", "#132c62", "#ffffff"], ["中華料理", "#b8282a", "#f2d23a"], ["整骨院", "#f4f2ec", "#2a6a3a"], ["ビジネスホテル", "#f4f2ec", "#b02a24"], ["家具", "#33602a", "#ffffff"], ["メガネ", "#f4f2ec", "#132c62"],
];
const VERT = ["麻雀", "歯科", "居酒屋", "美容室", "カフェ", "焼鳥", "内科", "眼科", "整体", "塾", "ネイル", "スナック", "鍼灸", "ラーメン", "カラオケ", "質", "英会話", "バー"];

export function build(R: THREE.Object3D) {
  const root = new THREE.Group(); root.name = "city"; root.position.y = STN.street; R.add(root);
  const r = rng(29), A = new Atlas();
  const WHITE = A.cell(8, 8, "#ffffff", () => undefined);
  const roofCells = ROOF.map(([t, bg, fg, sub]) => A.cell(384, 96, bg, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.globalAlpha = 0.5; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    if (sub) { fitText(g, t, w * 0.4, h * 0.52, w * 0.66, h * 0.66, (p) => `bold ${p}px ${JP}`); g.font = `bold ${h * 0.22}px ${JP}`; fitText(g, sub, w * 0.84, h * 0.52, w * 0.26, h * 0.22, (p) => `bold ${p}px ${JP}`); }
    else fitText(g, t, w / 2, h * 0.53, w * 0.86, h * 0.7, (p) => `bold ${p}px ${JP}`);
    speck(g, rng(t.length * 7), w, h, 200, 0.05);
  }));
  const vertCells = Array.from({ length: 12 }, (_, i) => A.cell(80, 448, "#eeeeea", (g, w, h) => {
    const rr = rng(i * 17 + 3); let y = 0; const n = 2 + Math.floor(rr() * 3);
    for (let k = 0; k < n; k++) {
      const ph = k === n - 1 ? h - y : Math.floor(h / n), bg = pick(rr, ["#f2f0ea", "#c8322a", "#1d3f86", "#e8b92c", "#1c1c1c", "#2a6a3a", "#6a3a9a", "#d9782a"]);
      g.fillStyle = bg; g.fillRect(0, y, w, ph); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, y + ph - 3, w, 3);
      const t = pick(rr, VERT).replace("ー", "｜"), fs = Math.min(w * 0.72, (ph * 0.85) / t.length);
      g.fillStyle = bg === "#f2f0ea" || bg === "#e8b92c" ? "#1c1c1c" : "#ffffff"; g.font = `bold ${fs}px ${JP}`; g.textAlign = "center"; g.textBaseline = "middle";
      for (let c = 0; c < t.length; c++) g.fillText(t[c], w / 2, y + ph / 2 + (c - (t.length - 1) / 2) * fs * 1.05);
      y += ph;
    }
  }));
  const TANK = A.cell(256, 256, "#d9d6cb", (g) => {
    g.fillStyle = "#d9d6cb"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const gr = g.createRadialGradient(i * 64 + 32, j * 64 + 32, 4, i * 64 + 32, j * 64 + 32, 44); gr.addColorStop(0, "#e6e3d9"); gr.addColorStop(1, "#c4c1b6"); g.fillStyle = gr; g.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); }
    g.fillStyle = "#a9a69c"; for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 2, 0, 4, 256); g.fillRect(0, i * 64 - 2, 256, 4); }
  });
  const LOUVRE = A.cell(256, 256, "#b9bcbd", (g) => { g.fillStyle = "#c4c7c8"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) { g.fillStyle = "#8f9395"; g.fillRect(0, y + 5, 256, 3); } g.fillStyle = "#a2a6a8"; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 4, 256); });
  const AC = A.cell(128, 96, "#e2e3e0", (g) => { g.fillStyle = "#e2e3e0"; g.fillRect(0, 0, 128, 96); g.fillStyle = "#5d6468"; g.beginPath(); g.arc(46, 48, 34, 0, 7); g.fill(); g.strokeStyle = "#9aa1a5"; g.lineWidth = 3; for (let k = 8; k < 34; k += 7) { g.beginPath(); g.arc(46, 48, k, 0, 7); g.stroke(); } g.fillStyle = "#b9bdbd"; g.fillRect(92, 14, 26, 68); });
  const heli = (ch: string) => A.cell(256, 256, "#6d7378", (g) => { g.fillStyle = "#6d7378"; g.fillRect(0, 0, 256, 256); speck(g, rng(5), 256, 256, 600, 0.06); g.strokeStyle = "#e9c63a"; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke(); g.fillStyle = "#f0f0ec"; g.font = `900 150px ${JP}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, 128, 136); });
  const HELI = [heli("H"), heli("R")];
  const SHEET = A.cell(512, 256, "#d6d9d6", (g) => { g.fillStyle = "#d4d8d6"; g.fillRect(0, 0, 512, 256); for (let x = 0; x < 512; x += 32) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, 0, 2, 256); } for (let y = 0; y < 256; y += 3) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, y, 512, 1); } g.fillStyle = "rgba(60,70,70,0.25)"; for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 512, 3); });
  const BANNER = A.cell(512, 128, "#ffffff", (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#2a8a3a"; g.fillRect(24, 24, 80, 80); g.fillStyle = "#fff"; g.fillRect(56, 34, 16, 60); g.fillRect(34, 56, 60, 16); g.fillStyle = "#1c1c1c"; g.font = `bold 78px ${JP}`; g.textBaseline = "middle"; g.fillText("安全第一", 130, 68); });
  const FENCE = A.cell(512, 128, "#eef0ee", (g) => { g.fillStyle = "#eef0ee"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#2a7a46"; g.fillRect(0, 10, 512, 14); g.fillRect(0, 104, 512, 6); g.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 2, 128); g.fillStyle = "#1d3f86"; g.font = `bold 40px ${JP}`; g.textBaseline = "middle"; g.fillText("山中建設", 40, 64); g.fillStyle = "#c8322a"; g.fillText("工事中", 330, 64); });
  // a made-up rooftop ad: "Aozora Cider" (no real brand)
  const AD = A.cell(1024, 384, "#58a6e6", (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#2f86d6"); gr.addColorStop(1, "#b8e0fa"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.85)"; for (const [cx, cy, s] of [[640, 300, 70], [720, 320, 90], [820, 300, 70], [930, 330, 80]]) { g.beginPath(); g.arc(cx, cy, s, 0, 7); g.fill(); }
    g.save(); g.translate(170, 40); g.fillStyle = "#cfeee0"; g.beginPath(); g.moveTo(30, 0); g.lineTo(70, 0); g.lineTo(70, 60); g.quadraticCurveTo(120, 90, 120, 150); g.lineTo(120, 300); g.quadraticCurveTo(120, 320, 100, 320); g.lineTo(0, 320); g.quadraticCurveTo(-20, 320, -20, 300); g.lineTo(-20, 150); g.quadraticCurveTo(-20, 90, 30, 60); g.closePath(); g.fill();
    g.fillStyle = "#1d5fb0"; g.fillRect(-20, 170, 140, 90); g.fillStyle = "#fff"; g.font = `bold 36px ${JP}`; g.textAlign = "center"; g.fillText("サイダー", 50, 228); g.fillStyle = "#d8302a"; g.fillRect(28, -16, 44, 20);
    g.fillStyle = "rgba(255,255,255,0.6)"; g.fillRect(0, 80, 12, 220); g.restore();
    g.fillStyle = "rgba(255,255,255,0.75)"; for (let i = 0; i < 26; i++) { const rr = rng(i + 9); g.beginPath(); g.arc(80 + rr() * 260, 40 + rr() * 320, 4 + rr() * 9, 0, 7); g.fill(); }
    g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = `bold 96px ${JP}`; g.strokeStyle = "#123a74"; g.lineWidth = 12; g.strokeText("青空サイダー", 350, 150); g.fillStyle = "#ffffff"; g.fillText("青空サイダー", 350, 150);
    g.font = `bold 52px ${JP}`; g.fillStyle = "#d8302a"; g.fillText("シュワッと、夏。", 360, 262); g.font = FONT(900, 30); g.fillStyle = "#123a74"; g.fillText("AOZORA CIDER", 745, 262);
    g.fillStyle = "#d8302a"; g.beginPath(); g.arc(930, 70, 56, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = `bold 34px ${JP}`; g.textAlign = "center"; g.fillText("新発売", 930, 72);
  });
  const adCell = (c1: string, c2: string, title: string, sub: string, acc: string, art: (g: CanvasRenderingContext2D) => void) => A.cell(1024, 384, c2, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h); art(g);
    g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = `bold 92px ${JP}`; g.strokeStyle = "rgba(0,0,0,0.55)"; g.lineWidth = 10;
    g.strokeText(title, 380, 140); g.fillStyle = "#ffffff"; g.fillText(title, 380, 140); g.font = `bold 50px ${JP}`; g.fillStyle = acc; g.fillText(sub, 384, 262);
  });
  const ADS = [AD,
    adCell("#1f8fc9", "#9fe3ea", "ひとっ飛び、南の島へ。", "夏の旅、はじめよう", "#ffe14a", (g) => { g.fillStyle = "#e9d7a8"; g.fillRect(0, 300, 380, 84); g.fillStyle = "#2a8a5a"; g.beginPath(); g.ellipse(170, 300, 150, 40, 0, Math.PI, 0); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(60, 120); g.lineTo(300, 90); g.lineTo(310, 104); g.lineTo(70, 132); g.fill(); g.fillRect(170, 70, 18, 70); }),
    adCell("#c9541e", "#f2b04a", "カレーの日。", "じっくり煮込んだ、うまさ", "#fff3c4", (g) => { g.fillStyle = "#f4f1ea"; g.beginPath(); g.ellipse(190, 230, 160, 90, 0, 0, 7); g.fill(); g.fillStyle = "#8a4a1a"; g.beginPath(); g.ellipse(230, 225, 100, 60, 0, 0, 7); g.fill(); g.fillStyle = "#fbfaf4"; g.beginPath(); g.ellipse(130, 230, 70, 50, 0, 0, 7); g.fill(); }),
  ];
  const KONBINI = A.cell(768, 288, "#f6f6f2", (g, w, h) => {
    g.fillStyle = "#f6f6f2"; g.fillRect(0, 0, w, h); for (const [y, c] of [[70, "#e8862a"], [84, "#2f9a4a"], [98, "#d8302a"]] as const) { g.fillStyle = c; g.fillRect(0, y, w, 12); }
    g.fillStyle = "#2f9a4a"; g.font = `bold 52px ${JP}`; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText("まちかどマート", 30, 38); g.fillStyle = "#e8862a"; g.font = FONT(900, 44); g.fillText("24H", w - 120, 38);
    g.fillStyle = "#fbf8ee"; g.fillRect(0, 112, w, h - 112);
    for (let s = 0; s < 4; s++) { g.fillStyle = "#d9d2c0"; g.fillRect(10, 140 + s * 34, w - 220, 4); const rr = rng(s + 3); for (let i = 0; i < (w - 230) / 12; i++) { g.fillStyle = pick(rr, ["#d8302a", "#2a6fb0", "#e8b92c", "#3b8a50", "#f2f2f2", "#8a5a3a", "#e86aa0"]); g.fillRect(14 + i * 12, 124 + s * 34, 9, 15); } }
    g.fillStyle = "rgba(170,200,220,0.22)"; g.fillRect(0, 112, w, h - 112); g.fillStyle = "#8f979d"; for (let m = 0; m < 6; m++) g.fillRect(m * ((w - 200) / 5), 112, 5, h - 112);
    g.fillStyle = "#3a4650"; g.fillRect(w - 190, 120, 170, h - 120); g.fillStyle = "#b9d3e4"; g.fillRect(w - 180, 130, 72, h - 130); g.fillRect(w - 102, 130, 72, h - 130);
  });
  const PACHI = A.cell(512, 512, "#b8141e", (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#d01c2a"); gr.addColorStop(0.5, "#f0a020"); gr.addColorStop(1, "#7a1aa8"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { g.save(); g.translate(w / 2, h * 0.42); g.rotate((i / 14) * Math.PI * 2); g.fillStyle = i % 2 ? "rgba(255,240,120,0.35)" : "rgba(255,255,255,0.18)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, -420); g.lineTo(40, -420); g.fill(); g.restore(); }
    g.fillStyle = "#fff7c8"; for (let x = 8; x < w; x += 16) { g.beginPath(); g.arc(x, 8, 4, 0, 7); g.fill(); g.beginPath(); g.arc(x, h - 8, 4, 0, 7); g.fill(); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = `bold 150px ${JP}`; g.strokeStyle = "#3a0a10"; g.lineWidth = 14; g.strokeText("銀河", w / 2, h * 0.4); g.fillStyle = "#ffe14a"; g.fillText("銀河", w / 2, h * 0.4);
    g.font = `bold 52px ${JP}`; g.fillStyle = "#ffffff"; g.fillText("パチンコ・スロット", w / 2, h * 0.66); g.fillStyle = "#1c1c1c"; g.fillRect(0, h * 0.76, w, h * 0.12); g.fillStyle = "#ffe14a"; g.font = `bold 46px ${JP}`; g.fillText("新台入替 10時開店", w / 2, h * 0.82);
  });
  A.tex.needsUpdate = true;

  // ---------------- materials ----------------
  const PAINT = new THREE.MeshStandardMaterial({ map: A.tex, vertexColors: true, roughness: 0.78 });
  const STEELM = new THREE.MeshStandardMaterial({ map: A.tex, vertexColors: true, roughness: 0.5, metalness: 0.45 });
  const LIGHT = new THREE.MeshStandardMaterial({ color: "#ff4030", emissive: "#ff2a1a", emissiveIntensity: 1.1 });
  /** lit signs (neon-ish boxes): the sign art glows a little */
  const LIT = new THREE.MeshStandardMaterial({ map: A.tex, emissiveMap: A.tex, emissive: "#ffffff", emissiveIntensity: 0.4, vertexColors: true, roughness: 0.55 });
  const MEAN: Record<string, string> = { rectangular_facade_tiles: "0.099,0.093,0.078", concrete_floor_01: "0.197,0.161,0.111" };
  /** a facade material on world-metre UVs (su x sv metres per texture), real photo detail (tiles or concrete) on top */
  type Fac = { mat: THREE.MeshStandardMaterial; su: number; sv: number; bay: number; floor: number; wall: string; glass: boolean };
  const fac = (t: THREE.Texture, su: number, sv: number, bay: number, floor: number, wall: string, det: "tiles" | "concrete" | null, glass = false): Fac => {
    const map = t.clone(); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.needsUpdate = true;
    const m = new THREE.MeshStandardMaterial({ map, roughness: glass ? 0.1 : 0.85, metalness: glass ? 0.55 : 0, envMapIntensity: glass ? 1.8 : 1 });
    if (det) {
      const name = det === "tiles" ? "rectangular_facade_tiles" : "concrete_floor_01", ph = photo({ name, tile: det === "tiles" ? 1.4 : 3 }, su, sv);
      m.normalMap = ph.normalMap; m.normalScale.set(0.6, 0.6); const dt = ph.map!;
      m.onBeforeCompile = (s) => {
        s.uniforms.tDet = { value: dt };
        s.fragmentShader = "uniform sampler2D tDet;\n" + s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
  diffuseColor.rgb *= mix(vec3(1.0), clamp(texture2D(tDet, vNormalMapUv).rgb / vec3(${MEAN[name]}), 0.0, 2.2), 0.4);`);
      };
      m.customProgramCacheKey = () => "cityDet" + name;
    }
    return { mat: m, su, sv, bay, floor, wall, glass };
  };
  const YS: [FacadeStyle, "tiles" | "concrete"][] = [
    [{ wall: "#ddd6c8", win: "grid", frame: "#e4e2dc", glass: "#3f4b57", lit: 0 }, "tiles"], [{ wall: "#c3c6c8", win: "ribbon", frame: "#d6d8da", glass: "#3c4855", lit: 0 }, "concrete"],
    [{ wall: "#b8a68f", win: "tall", frame: "#e6e0d4", glass: "#4a5d70", lit: 0 }, "tiles"], [{ wall: "#d7c9bb", win: "square", frame: "#efede8", glass: "#536a80", lit: 0 }, "tiles"],
    [{ wall: "#a8977f", win: "grid", frame: "#dcd5c8", glass: "#43566a", lit: 0 }, "tiles"],
  ];
  const MID: Fac[] = [
    ...YS.slice(0, 2).map(([s, d], i) => fac(facadeTex(s, 40 + i * 7), 12, 12, 3, 3, s.wall, d)),
    fac(punchTex("#d9d2c4", "#4d5e6e", "#e9e7e1", false, 61), 12, 12, 3, 3, "#d9d2c4", "tiles"), fac(punchTex("#b3a48e", "#46576a", "#ddd8cd", true, 62), 12, 12, 3, 3, "#b3a48e", "tiles"),
    fac(punchTex("#c4c6c6", "#4a5b6c", "#d8dadb", false, 63), 12, 12, 3, 3, "#c4c6c6", "concrete"), fac(punchTex("#9c8f80", "#3f4f60", "#d4cfc6", false, 64), 12, 12, 3, 3, "#9c8f80", "tiles"),
    fac(punchTex("#e3e1db", "#52667a", "#bfc5ca", true, 65), 12, 12, 3, 3, "#e3e1db", "concrete"),
    fac(mansionTex("#e4e2dc", 0, "", 11), 12, 12, 3, 3, "#e4e2dc", "concrete"), fac(mansionTex("#cdbba0", 1, "#bba88c", 12), 12, 12, 3, 3, "#cdbba0", "tiles"),
    fac(mansionTex("#c9ccce", 2, "#5d666e", 13), 12, 12, 3, 3, "#c9ccce", "concrete"), fac(mansionTex("#d8cdbd", 1, "#ecebe6", 14), 12, 12, 3, 3, "#d8cdbd", "tiles"),
    fac(officeTex("#cfc3ad", "#4f6a84", "#d9d7d2", 21), 12, 15, 1.5, 3.75, "#cfc3ad", "tiles"), fac(officeTex("#a5a9ac", "#465f78", "#cfd2d5", 22), 12, 15, 1.5, 3.75, "#a5a9ac", "concrete"),
    fac(officeTex("#e2e0da", "#5b7690", "#b9c0c6", 23), 12, 15, 1.5, 3.75, "#e2e0da", "concrete"),
  ];
  const GLASS: Fac[] = [
    fac(curtainTex("#5a7d9e", "#c9cfd4", 31, false), 6, 16, 1.5, 4, "#c9cfd4", null, true), fac(curtainTex("#5b8186", "#c2c9cc", 32, false), 6, 16, 1.5, 4, "#c2c9cc", null, true),
    fac(curtainTex("#7d8b98", "#e2e6e8", 33, true), 6, 16, 1.5, 4, "#e2e6e8", null, true), fac(curtainTex("#3f566e", "#8d98a3", 34, false), 6, 16, 1.5, 4, "#8d98a3", null, true),
    fac(glassTex("#4c6d8c", "#d6dde2"), 6, 6, 1.5, 1.5, "#d6dde2", null, true), fac(glassTex("#62808f", "#e4e8ea"), 6, 6, 1.5, 1.5, "#e4e8ea", null, true),
  ];
  const SHOP = [shopTex("#bdb6aa", 51), shopTex("#a9adb0", 52), shopTex("#c9bfae", 53)].map((t) => { const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); return m; });

  // ---------------- merged batches (per material, per 400 m chunk) ----------------
  const parts = new Map<string, { mat: THREE.Material; g: THREE.BufferGeometry[]; cast: boolean }>();
  const M = new THREE.Matrix4(); let chunk = "", cast = false;
  const at = (x: number, y: number, z: number, ry = 0) => { M.makeRotationY(ry).setPosition(x, y, z); chunk = `${x < 0 ? "L" : "R"}${Math.floor((z + 1400) / 400)}`; cast = dStn(x, z) < 200; };
  const put = (mat: THREE.Material, g: THREE.BufferGeometry, L?: THREE.Matrix4) => {
    if (L) g.applyMatrix4(L); g.applyMatrix4(M);
    const k = `${mat.uuid}|${chunk}|${cast}`; let e = parts.get(k); if (!e) parts.set(k, (e = { mat, g: [], cast })); e.g.push(g);
  };
  const _c = new THREE.Color();
  const tint = (g: THREE.BufferGeometry, hex: string) => {
    const n = g.attributes.position.count, a = new Float32Array(n * 3); _c.set(hex);
    for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g;
  };
  const uvRect = (g: THREE.BufferGeometry, rc: Rect, from = 0, n = g.attributes.uv.count) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = from; i < from + n; i++) uv.setXY(i, rc[0] + uv.getX(i) * (rc[2] - rc[0]), rc[1] + uv.getY(i) * (rc[3] - rc[1])); return g; };
  /** plain / atlas-mapped box, bottom at y; faces: +x -x +y -y +z -z */
  const bx = (w: number, h: number, d: number, x: number, y: number, z: number, col: string, faces: (Rect | undefined)[] = []) => {
    const g = new THREE.BoxGeometry(w, h, d); for (let f = 0; f < 6; f++) uvRect(g, faces[f] ?? WHITE, f * 4, 4);
    g.translate(x, y + h / 2, z); return tint(g, col);
  };
  const _q = new THREE.Quaternion(), _u = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
  const beam = (a: V3, b: V3, t: number, col: string) => {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length(), g = new THREE.BoxGeometry(t, L, t); uvRect(g, WHITE);
    g.applyQuaternion(_q.setFromUnitVectors(_u, _d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return tint(g, col);
  };
  const cy = (r0: number, r1: number, h: number, x: number, y: number, z: number, col: string, seg = 12) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); uvRect(g, WHITE); g.translate(x, y + h / 2, z); return tint(g, col); };
  const face = (w: number, h: number, rc: Rect, x: number, y: number, z: number, ry = 0) => { const g = new THREE.PlaneGeometry(w, h); uvRect(g, rc); g.rotateY(ry); g.translate(x, y + h / 2, z); return tint(g, "#ffffff"); };
  /** facade shell: 4 sides (no top / bottom) with world-metre UVs; u0 per face snapped to bays, v0 to floors */
  const shell = (w: number, h: number, d: number, y: number, f: { su: number; sv: number; bay: number; floor: number }, rr: Rnd, vStart = 0) => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute, lens = [d, d, w, w, w, w];
    for (const k of [0, 1, 4, 5]) { const u0 = (Math.floor(rr() * 16) * f.bay) / f.su; for (let i = k * 4; i < k * 4 + 4; i++) uv.setXY(i, u0 + (uv.getX(i) * lens[k]) / f.su, vStart + (uv.getY(i) * h) / f.sv); }
    const ix = Array.from(g.index!.array); g.setIndex([...ix.slice(0, 12), ...ix.slice(24, 36)]);
    g.translate(0, y + h / 2, 0); return tint(g, "#ffffff");
  };

  // ---------------- streets ----------------
  const AVE: [number, number][] = [[31, 8], [120, 18], [235, 12], [350, 14], [470, 12], [590, 12], [710, 12], [-32, 8], [-125, 18], [-240, 12], [-355, 14], [-475, 12], [-595, 12], [-715, 12]];
  const CROSS: [number, number][] = [];
  for (let z = -1290; z < 1300;) { let w = r() < 0.3 ? 16 : 11; if (Math.abs(z - 620) < 60) { z = 620; w = 16; } if (z > 180 && z < 250) z = 252; if (z > 330 && z < 425) z = 428; CROSS.push([z, w]); z += 84 + r() * 42; }
  const roadTex = (lanes: number) => ctx(256, 1024, (g, rr) => {
    g.fillStyle = "#5e6166"; g.fillRect(0, 0, 256, 1024); speck(g, rr, 256, 1024, 5000, 0.05);
    g.fillStyle = "#e9e9e4"; g.fillRect(8, 0, 5, 1024); g.fillRect(243, 0, 5, 1024);
    if (lanes === 4) { for (const u of [70, 186]) for (let v = 0; v < 1024; v += 256) g.fillRect(u, v, 4, 128); g.fillStyle = "#e0b43a"; g.fillRect(122, 0, 4, 1024); g.fillRect(130, 0, 4, 1024); }
    else { for (let v = 0; v < 1024; v += 256) g.fillRect(126, v, 4, 128); }
  }, lanes);
  const ROAD = [roadTex(4), roadTex(2)].map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  const strip = (x0: number, x1: number, z0: number, z1: number, alongZ: boolean, k: number) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0.02, (z0 + z1) / 2);
    const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); uv.setXY(i, alongZ ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0), (alongZ ? z : x) / 24); }
    M.identity(); chunk = "road" + Math.floor((z0 + 1400) / 400); cast = false; put(ROAD[k], tint(g, "#ffffff"));
  };
  for (const [ax, aw] of AVE) strip(ax - aw / 2, ax + aw / 2, -1300, 1300, true, aw > 15 ? 0 : 1);
  for (const [cz, cw] of CROSS) {
    const spans: [number, number][] = [[-800, -26], [26, 800]];
    for (const [a, b] of spans) {
      let x = a; const cuts = AVE.map(([ax, aw]) => [ax - aw / 2, ax + aw / 2]).filter(([p, q]) => p > a && q < b).sort((u, v) => u[0] - v[0]);
      for (const [p, q] of cuts) { if (p > x) strip(x, p, cz - cw / 2, cz + cw / 2, false, cw > 15 ? 0 : 1); x = q; }
      if (b > x) strip(x, b, cz - cw / 2, cz + cw / 2, false, cw > 15 ? 0 : 1);
    }
  }
  // the ground: asphalt-grey photo concrete; blocks get light pavement slabs with a 15 cm kerb
  const gm = photo({ name: "concrete_floor_01", tint: "#8a8e94", tile: 6, rough: 0.95 }, 2800, 3000);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2800, 3000), gm); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.06; ground.receiveShadow = true; root.add(ground);
  const PAVE = photo({ name: "concrete_floor_01", tint: "#d4d4d0", tile: 4, rough: 0.95 }, 4, 4);
  // the side streets beside the viaduct (|x| < 36) and the street under the expressway (x -64..-46) belong to stn/life.ts:
  // pavement slabs stop short of them
  const slab = (x0: number, x1: number, z0: number, z1: number) => {
    let parts: [number, number][] = [[x0, x1]];
    for (const [c0, c1] of [[-36, 36], [-64, -46]]) parts = parts.flatMap(([a, b]): [number, number][] => (b <= c0 || a >= c1 ? [[a, b]] : ([[a, Math.min(b, c0)], [Math.max(a, c1), b]] as [number, number][]).filter(([p, q]) => q - p > 1)));
    for (const [a, b] of parts) slabPart(a, b, z0, z1);
  };
  const slabPart = (x0: number, x1: number, z0: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0, g = new THREE.BoxGeometry(w, 0.15, d), uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 8; i < 12; i++) uv.setXY(i, (uv.getX(i) * w) / 4, (uv.getY(i) * d) / 4);
    g.translate((x0 + x1) / 2, 0.075, (z0 + z1) / 2); at((x0 + x1) / 2, 0, (z0 + z1) / 2); M.identity(); put(PAVE, tint(g, "#ffffff"));
  };

  // ---------------- buildings ----------------
  const CLUSTERS: [number, number, number, number][] = [[270, 690, 190, 0.85], [-340, 560, 170, 0.6], [310, -560, 180, 0.6], [-320, -680, 170, 0.55], [-330, 170, 140, 0.3], [340, 100, 140, 0.3], [380, 980, 220, 0.5], [-380, 1000, 200, 0.45], [300, -1000, 220, 0.4], [-300, -1050, 200, 0.4]];
  const towerP = (x: number, z: number) => { if (dStn(x, z) < 300) return 0; let p = 0.04; for (const [cx, cz, s, a] of CLUSTERS) p = Math.max(p, a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s))); return p; };
  /** reserved lots (special builds go there) */
  const RES: Rect[] = [[82, 202, 108, 230], [132, 342, 198, 420], [-250, -600, -170, -520]];
  const toStation = (x: number, z: number) => { const a = Math.atan2(-x, 55 - z); return Math.round(a / (Math.PI / 2)) * (Math.PI / 2); };
  let nB = 0, nT = 0;

  const roofStuff = (w: number, d: number, H: number, det: number, rr: Rnd, wall: string, x: number, z: number, signOk: boolean) => {
    const pc = shade(wall, 1.12), roofC = pick(rr, ["#a9adad", "#9fa8a2", "#b6b4ae", "#8f9a94"]);
    if (det >= 2) {
      put(PAINT, bx(w - 0.4, 0.2, d - 0.4, 0, H, 0, roofC));
      for (const [ww, dd, xx, zz] of [[w, 0.25, 0, d / 2 - 0.125], [w, 0.25, 0, -d / 2 + 0.125], [0.25, d - 0.5, w / 2 - 0.125, 0], [0.25, d - 0.5, -w / 2 + 0.125, 0]]) put(PAINT, bx(ww, 1.0, dd, xx, H, zz, pc));
    } else put(PAINT, bx(w + 0.2, 0.7, d + 0.2, 0, H, 0, pc));
    if (det < 1) return;
    const sx = rr() < 0.5 ? 1 : -1, sz = rr() < 0.5 ? 1 : -1;
    if (w * d > 140) { const pw = 3 + rr() * 2.5, pd = 3.5 + rr() * 3, ph = 3; put(PAINT, bx(pw, ph, pd, sx * (w / 2 - pw / 2 - 1), H, sz * (d / 2 - pd / 2 - 1), shade(wall, 1.02))); put(PAINT, bx(pw + 0.3, 0.3, pd + 0.3, sx * (w / 2 - pw / 2 - 1), H + ph, sz * (d / 2 - pd / 2 - 1), pc)); }
    if (rr() < 0.5) { // FRP panel water tank on a steel stand
      const tw = 2 + rr() * 2, td = 2 + rr() * 1.5, th = 1.5 + rr() * 1.2, tx = -sx * (w / 2 - tw / 2 - 1.5), tz = sz * (d / 2 - td / 2 - 1.5);
      if (tw < w - 3 && td < d - 3) { put(STEELM, bx(tw + 0.2, 0.15, td + 0.2, tx, H + 0.7, tz, "#7d8489")); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(STEELM, bx(0.15, 0.7, 0.15, tx + a * tw / 2, H, tz + b * td / 2, "#7d8489")); put(PAINT, bx(tw, th, td, tx, H + 0.85, tz, "#ffffff", [TANK, TANK, TANK, TANK, TANK, TANK])); }
    } else if (rr() < 0.3) { const tx = -sx * (w / 4), tz = -sz * (d / 4); put(PAINT, cy(1.1, 1.1, 2.2, tx, H + 1.2, tz, "#d6d4cc", 14)); for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) put(STEELM, bx(0.12, 1.2, 0.12, tx + a, H, tz + b, "#6f767b")); }
    if (det >= 2) {
      const n = 2 + Math.floor(rr() * 6), ax = (rr() - 0.5) * (w - 4), az = -sz * (d / 2 - 1.6);
      for (let i = 0; i < n && Math.abs(ax + i * 1.05) < w / 2 - 1; i++) put(PAINT, bx(0.95, 0.8, 0.36, ax + i * 1.05, H + 0.2, az, "#ffffff", [WHITE, WHITE, WHITE, WHITE, AC, AC]));
      if (rr() < 0.3) { const mx = (rr() - 0.5) * (w - 3), mz = (rr() - 0.5) * (d - 3); put(STEELM, cy(0.05, 0.05, 5, mx, H, mz, "#9aa0a5", 5)); for (let k = 0; k < 3; k++) put(STEELM, bx(1.6 - k * 0.3, 0.05, 0.05, mx, H + 3 + k * 0.6, mz, "#9aa0a5")); }
    }
    if (signOk && rr() < (dStn(x, z) < 200 ? 0.5 : 0.3)) { // rooftop sign facing the station, on a steel frame
      const ry = toStation(x, z), along = Math.abs(Math.sin(ry)) > 0.5 ? d : w, sw = Math.min(along * 0.85, 7 + rr() * 6), sh = sw / 4, y0 = H + 1.6 + rr() * 1.2;
      const L = new THREE.Matrix4().makeRotationY(ry), cell = pick(rr, roofCells);
      put(dStn(x, z) < 200 && rr() < 0.6 ? LIT : PAINT, face(sw, sh, cell, 0, y0, 0.3), L); put(PAINT, bx(sw + 0.2, sh + 0.2, 0.2, 0, y0 - 0.1, 0, "#8c9196"), L);
      for (let k = 0; k <= 3; k++) { const xx = -sw / 2 + 0.3 + (k * (sw - 0.6)) / 3; put(STEELM, bx(0.14, y0 - H + sh, 0.14, xx, H, -0.3, "#6d7378"), L); put(STEELM, beam([xx, H, -2.2], [xx, y0 + sh * 0.6, -0.35], 0.1, "#6d7378"), L); }
      put(STEELM, bx(sw, 0.12, 0.12, 0, y0 - 0.3, -0.3, "#6d7378"), L);
    }
  };
  const vsign = (w: number, d: number, H: number, rr: Rnd, x: number) => {
    const fx = x > 0 ? -w / 2 : w / 2, vz = (rr() - 0.5) * (d - 3), vh = Math.min(H - 6, 6 + rr() * 8), cell = pick(rr, vertCells);
    const vx = fx + Math.sign(fx) * 0.75; put(PAINT, bx(1.0, vh, 0.3, vx, 4.8, vz, "#d9dadb"));
    put(LIT, face(1.0, vh, cell, vx, 4.8, vz + 0.17)); put(LIT, face(1.0, vh, cell, vx, 4.8, vz - 0.17, Math.PI));
    for (const yy of [5.2, 4.8 + vh - 0.6]) put(STEELM, bx(0.5, 0.08, 0.08, fx + Math.sign(fx) * 0.25, yy, vz, "#6d7378"));
  };
  const midrise = (x: number, z: number, w: number, d: number, H: number, f: Fac, rr: Rnd, det: number) => {
    at(x, 0.15, z); nB++;
    const shop = det >= 1 && !f.glass && rr() < 0.75 ? pick(rr, SHOP) : null, y0 = shop ? 4.5 : 0;
    if (shop) put(shop, shell(w, 4.5, d, 0, { su: 48, sv: 4.5, bay: 3, floor: 4.5 }, rr));
    put(f.mat, shell(w, H - y0, d, y0, f, rr, Math.floor(rr() * 4) * (f.floor / f.sv)));
    if (shop) put(PAINT, bx(w + 0.5, 0.25, d + 0.5, 0, 4.4, 0, shade(f.wall, 0.9)));
    roofStuff(w, d, H, det, rr, f.wall, x, z, det >= 1 && dStn(x, z) < 700);
    const near = dStn(x, z) < 170;
    if (det >= 2 && H > 14 && rr() < (near ? 0.7 : 0.3)) vsign(w, d, H, rr, x);
    if (near && det >= 2 && H > 20 && rr() < 0.35) vsign(w, d, H, rr, x);
    const fr = x > 0 ? -Math.PI / 2 : Math.PI / 2, fxx = x > 0 ? -w / 2 - 0.08 : w / 2 + 0.08, q = rr();
    if (near && q < 0.12) put(LIT, face(Math.min(d, 13), 4.4, KONBINI, fxx, 0.05, 0, fr));
    else if (near && q < 0.2 && H > 12) { put(LIT, face(Math.min(d, 14), 11, PACHI, fxx - Math.sign(fxx) * 0.1, 1.0, 0, fr)); }
    if (det >= 2 && rr() < (near ? 0.14 : 0.05) && w > 12 && d > 12) {
      const ry = toStation(x, z), L = new THREE.Matrix4().makeRotationY(ry), BW = 11, BH = 4.1, y1 = H + 2.2;
      put(PAINT, face(BW, BH, pick(rr, ADS), 0, y1, 0.35), L); put(PAINT, bx(BW + 0.3, BH + 0.3, 0.25, 0, y1 - 0.15, 0, "#b9bdc1"), L);
      for (let k = 0; k <= 3; k++) { const xx = -BW / 2 + 0.5 + k * ((BW - 1) / 3); put(STEELM, bx(0.18, y1 + BH - H, 0.18, xx, H, -0.3, "#5f666c"), L); put(STEELM, beam([xx, H, -3], [xx, y1 + BH * 0.6, -0.35], 0.12, "#5f666c"), L); }
    }
  };
  /** an octagonal (chamfered) prism: shell with world-metre UVs, or a closed cap */
  const oct = (w: number, h: number, d: number, y: number, f: Fac | null, rr: Rnd, vStart = 0, col = "#ffffff") => {
    const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, h, 8, 1, !!f); g.rotateY(Math.PI / 8);
    const k = 1 / (2 * Math.SQRT1_2 * Math.cos(Math.PI / 8)); g.scale(w * k, 1, d * k);
    const uv = g.attributes.uv as THREE.BufferAttribute, per = (w + d) * 1.66;
    if (f) { const u0 = Math.floor(rr() * 8) * f.bay / f.su; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (uv.getX(i) * per) / f.su, vStart + (uv.getY(i) * h) / f.sv); } else uvRect(g, WHITE);
    g.translate(0, y + h / 2, 0); return tint(g, col);
  };
  const tower = (x: number, z: number, w: number, d: number, H: number, rr: Rnd, big = false) => {
    at(x, 0.15, z); nT++;
    const f = rr() < (big ? 0.88 : 0.78) ? pick(rr, GLASS) : pick(rr, MID.slice(-3)), stone = pick(rr, ["#cfc8bb", "#b9b6b0", "#d9d5cc", "#8d8f91"]);
    const octo = big && rr() < 0.35, ph = 7 + Math.floor(rr() * 3) * 3.5;
    put(PAINT, bx(w + 8, 5, d + 8, 0, 0, 0, "#2f3a45")); put(PAINT, bx(w + 8.4, ph - 5, d + 8.4, 0, 5, 0, stone)); put(PAINT, bx(w + 8.8, 0.5, d + 8.8, 0, ph, 0, shade(stone, 1.08)));
    const tiers = big ? 1 + Math.floor(rr() * 3) : H > 105 ? 3 : H > 78 ? 2 : 1; let y = ph + 0.5, ww = w, dd = d;
    for (let t = 0; t < tiers; t++) {
      const hh = t === tiers - 1 ? H - y : (H - ph) * (tiers === 2 ? 0.66 : t === 0 ? 0.55 : 0.27);
      if (octo) { put(f.mat, oct(ww, hh, dd, y, f, rr, y / f.sv)); y += hh; put(PAINT, oct(ww + 0.5, 0.8, dd + 0.5, y, null, rr, 0, f.wall)); }
      else {
        put(f.mat, shell(ww, hh, dd, y, f, rr, y / f.sv));
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(PAINT, bx(0.6, hh, 0.6, a * ww / 2, y, b * dd / 2, f.wall));
        y += hh; put(PAINT, bx(ww + 0.5, 0.8, dd + 0.5, 0, y, 0, f.wall));
      }
      if (t < tiers - 1) { ww *= 0.78; dd *= 0.78; }
    }
    y += 0.8;
    const crown = rr();
    if (crown < 0.3) { const ps = Math.min(ww, dd) * 0.6, pg = new THREE.PlaneGeometry(ps, ps); uvRect(pg, pick(rr, HELI)); pg.rotateX(-Math.PI / 2); pg.translate(-ww * 0.1, y + 0.03, -dd * 0.1); put(PAINT, tint(pg, "#ffffff")); put(PAINT, bx(ww * 0.3, 3.5, dd * 0.25, ww * 0.3, y, dd * 0.33, shade(f.wall, 0.95))); }
    else if (crown < 0.55) { const cw = ww * 0.72, cd = dd * 0.72; put(PAINT, bx(cw, 6, cd, 0, y, 0, "#ffffff", [LOUVRE, LOUVRE, WHITE, WHITE, LOUVRE, LOUVRE])); put(PAINT, bx(cw + 0.3, 0.4, cd + 0.3, 0, y + 6, 0, f.wall)); y += 6.4; }
    else if (crown < 0.75) { let sw = ww * 0.8, sd = dd * 0.8; for (let k = 0; k < 3; k++) { put(f.mat, shell(sw, 4.5, sd, y, f, rr, y / f.sv)); put(PAINT, bx(sw + 0.3, 0.5, sd + 0.3, 0, y + 4.5, 0, f.wall)); y += 5; sw *= 0.72; sd *= 0.72; } }
    else { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(PAINT, bx(0.8, 7, 0.8, a * (ww / 2 - 0.4), y, b * (dd / 2 - 0.4), f.wall)); for (const s of [-1, 1]) { put(PAINT, bx(ww, 0.8, 0.8, 0, y + 6.2, s * (dd / 2 - 0.4), f.wall)); put(PAINT, bx(0.8, 0.8, dd, s * (ww / 2 - 0.4), y + 6.2, 0, f.wall)); } put(PAINT, bx(ww * 0.4, 4, dd * 0.4, 0, y, 0, "#c9cccd")); y += 7; }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(LIGHT, bx(0.4, 0.4, 0.4, a * (ww / 2 - 0.5), y, b * (dd / 2 - 0.5), "#ffffff"));
    if (big && rr() < 0.4) { const mh = 18 + rr() * 22; put(STEELM, cy(0.35, 0.7, mh, 0, y, 0, "#c9cdd0", 8)); for (let k = 1; k < 4; k++) put(STEELM, bx(3 - k * 0.6, 0.15, 0.15, 0, y + (mh * k) / 4, 0, "#c9cdd0")); put(LIGHT, bx(0.6, 0.6, 0.6, 0, y + mh, 0, "#ffffff")); }
  };

  const xs = (s: number) => AVE.filter(([x]) => Math.sign(x) === s).sort((a, b) => s * (a[0] - b[0]));
  // ---------------- the skyline: big towers (120-250 m) in business districts, one per chosen block ----------------
  const BIGB = new Set<string>();
  {
    const blocks: { key: string; x0: number; z0: number; x1: number; z1: number }[] = [];
    for (const s of [1, -1]) {
      const av = xs(s);
      for (let i = 0; i < av.length; i++) {
        const xa = av[i][0] + s * av[i][1] / 2, xb = i + 1 < av.length ? av[i + 1][0] - s * av[i + 1][1] / 2 : s * 790;
        for (let j = 0; j + 1 < CROSS.length; j++) blocks.push({ key: `${s}|${i}|${j}`, x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: CROSS[j][0] + CROSS[j][1] / 2, z1: CROSS[j + 1][0] - CROSS[j + 1][1] / 2 });
      }
    }
    const DIST: [number, number, number, number][] = [[280, 700, 150, 14], [-300, 660, 140, 9], [-360, -720, 150, 12], [300, -700, 140, 9], [-450, 130, 120, 7], [460, 60, 120, 7]];
    for (const [dx, dz, sg, n] of DIST) {
      const cand = blocks.filter((b) => !BIGB.has(b.key) && b.x1 - b.x0 > 55 && b.z1 - b.z0 > 55 && dStn((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) > 260 && !RES.some(([p, q, u, v]) => b.x0 < u && b.x1 > p && b.z0 < v && b.z1 > q))
        .map((b) => ({ b, k: Math.hypot((b.x0 + b.x1) / 2 - dx, (b.z0 + b.z1) / 2 - dz) / sg + r() * 0.9 })).sort((a, c) => a.k - c.k).slice(0, n);
      for (const { b } of cand) {
        BIGB.add(b.key); const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, rr = rng(Math.floor(cx * 13 + cz * 3 + 777)), dd = dStn(cx, cz);
        slab(b.x0, b.x1, b.z0, b.z1);
        const H = Math.max(120, Math.min(250, 80 + 0.3 * dd, 120 + 130 * rr() ** 1.3));
        tower(cx, cz, Math.min(b.x1 - b.x0 - 18, 30 + rr() * 20), Math.min(b.z1 - b.z0 - 18, 30 + rr() * 20), H, rr, true);
      }
    }
  }
  // blocks between the avenues and cross streets, cut into lots
  for (const s of [1, -1]) {
    const av = xs(s);
    for (let i = 0; i < av.length; i++) {
      const xa = av[i][0] + s * av[i][1] / 2, xb = i + 1 < av.length ? av[i + 1][0] - s * av[i + 1][1] / 2 : s * 790;
      const bx0 = Math.min(xa, xb), bx1 = Math.max(xa, xb);
      for (let j = 0; j + 1 < CROSS.length; j++) {
        const bz0 = CROSS[j][0] + CROSS[j][1] / 2, bz1 = CROSS[j + 1][0] - CROSS[j + 1][1] / 2;
        if (bz1 - bz0 < 20) continue;
        const cxm = (bx0 + bx1) / 2, czm = (bz0 + bz1) / 2, dc = dStn(cxm, czm), tp = towerP(cxm, czm);
        at(cxm, 0, czm); M.identity(); slab(bx0, bx1, bz0, bz1);
        const lotMax = tp > 0.3 ? 46 : dc < 160 ? 19 : dc < 350 ? 24 : dc < 750 ? 32 : 44;
        if (BIGB.has(`${s}|${i}|${j}`)) continue;
        const lots: Rect[] = [];
        const split = (a: Rect, k: number) => {
          const w = a[2] - a[0], d = a[3] - a[1];
          if ((w <= lotMax && d <= lotMax) || k > 7) { lots.push(a); return; }
          if (w > d) { const m = a[0] + w * (0.32 + 0.36 * r()); split([a[0], a[1], m, a[3]], k + 1); split([m, a[1], a[2], a[3]], k + 1); }
          else { const m = a[1] + d * (0.32 + 0.36 * r()); split([a[0], a[1], a[2], m], k + 1); split([a[0], m, a[2], a[3]], k + 1); }
        };
        split([bx0 + 2.5, bz0 + 2.5, bx1 - 2.5, bz1 - 2.5], 0);
        for (const [x0, z0, x1, z1] of lots) {
          if (RES.some(([p, q, u, v]) => x0 < u && x1 > p && z0 < v && z1 > q)) continue;
          const g0 = 0.6 + r() * 1.4, w0 = x1 - x0 - 2 * g0, d0 = z1 - z0 - 2 * g0;
          if (w0 < 7 || d0 < 7) continue;
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, dd = dStn(cx, cz), rr = rng(Math.floor(cx * 31 + cz * 7 + 9999));
          if (rr() < 0.03 && dd < 600) continue; // a gap: coin parking / a small open lot
          const det = dd < 330 ? 2 : dd < 800 ? 1 : 0;
          if (rr() < towerP(cx, cz) && Math.min(w0, d0) >= 22) {
            const cap = Math.min(145, 10 + 0.17 * dd), H = Math.max(60, cap * (0.55 + 0.45 * rr()));
            tower(cx, cz, Math.min(w0 - 6, 44), Math.min(d0 - 6, 44), H, rr); continue;
          }
          const glassy = dd > 120 && rr() < 0.18;
          const f = glassy ? pick(rr, GLASS.slice(0, 4)) : pick(rr, MID);
          let cap = Math.min(dd > 400 ? 70 : 52, 15 + 0.22 * dd);
          { // keep the cider billboard (95, 215) clear from the wide camera (-7.6, -22): lower the lots in front of it
            const ux = 102.6 / 258, uz = 237 / 258, px = cx + 7.6, pz = cz + 22, t = px * ux + pz * uz, lat = Math.abs(px * uz - pz * ux);
            if (t > 20 && t < 248 && lat < 16) cap = Math.min(cap, 8 + (t * 21) / 258);
          }
          const floors = Math.max(dd < 160 ? 4 : 3, Math.round((cap * (0.35 + 0.65 * rr() ** 0.7)) / f.floor)), H = floors * f.floor;
          const w = Math.max(f.bay * 2, Math.floor(w0 / f.bay) * f.bay), d = Math.max(f.bay * 2, Math.floor(d0 / f.bay) * f.bay);
          midrise(cx, cz, w, d, H, f, rr, det);
        }
      }
    }
  }

  // ---------------- the cider billboard on a roof near (95, 215): top ~38 m above the street ----------------
  {
    const rr = rng(77), f = MID[3], w = 21, d = 18, H = 27; midrise(95, 215, w, d, H, f, rr, 1);
    const ry = Math.atan2(-102.6, -237), L = new THREE.Matrix4().makeRotationY(ry), BW = 17, BH = 6.4, y0 = H + 4.2;
    at(95, 0.15, 215);
    put(PAINT, face(BW, BH, AD, 0, y0, 0.45), L); put(PAINT, bx(BW + 0.4, BH + 0.4, 0.3, 0, y0 - 0.2, -0.1, "#c9cccf"), L);
    for (let k = 0; k <= 4; k++) { const xx = -BW / 2 + 0.6 + (k * (BW - 1.2)) / 4; put(STEELM, bx(0.25, y0 + BH - H, 0.25, xx, H, -0.4, "#5f666c"), L); put(STEELM, beam([xx, H, -4.5], [xx, y0 + BH * 0.7, -0.45], 0.18, "#5f666c"), L); }
    for (const yy of [H + 1.2, y0 + 0.4, y0 + BH * 0.5]) put(STEELM, bx(BW, 0.15, 0.15, 0, yy, -0.4, "#5f666c"), L);
    put(STEELM, bx(BW, 0.08, 1.0, 0, y0 - 0.5, 0.7, "#6d7378"), L); put(STEELM, bx(BW, 0.06, 0.06, 0, y0 + 0.5, 1.15, "#6d7378"), L);
    for (let k = 0; k < 5; k++) { const xx = -BW / 2 + 1.7 + k * ((BW - 3.4) / 4); put(STEELM, beam([xx, y0 + BH + 0.2, 0], [xx, y0 + BH + 1.1, 1.3], 0.08, "#5f666c"), L); put(PAINT, bx(0.6, 0.3, 0.4, xx, y0 + BH + 0.95, 1.4, "#d8dadb"), L); }
  }

  // ---------------- construction site with a yellow tower crane (x 104..166, z 344..418) ----------------
  {
    at(165, 0.15, 381); const Y = "#e8b62c", CON = "#b7b5ae";
    for (const [w, d, x, z] of [[62, 0.15, 0, -37], [62, 0.15, 0, 37], [0.15, 74, -31, 0], [0.15, 74, 31, 0]]) put(PAINT, bx(w, 3, d, x, 0, z, "#ffffff", [FENCE, FENCE, WHITE, WHITE, FENCE, FENCE]));
    const BW = 34, BD = 26, FH = 3.6, done = 6, frame = 2;
    put(PAINT, bx(BW + 1.6, done * FH, BD + 1.6, 4, 0, 4, "#ffffff", [SHEET, SHEET, WHITE, WHITE, SHEET, SHEET]));
    put(PAINT, bx(BW * 0.5, 2.2, 0.1, 4, done * FH - 5, 4 - BD / 2 - 0.85, "#ffffff", [WHITE, WHITE, WHITE, WHITE, BANNER, BANNER]));
    for (let k = 0; k <= done + frame; k++) put(PAINT, bx(BW, 0.35, BD, 4, k * FH, 4, CON));
    for (let i = 0; i <= 5; i++) for (let j = 0; j <= 4; j++) put(PAINT, bx(0.7, frame * FH, 0.7, 4 - BW / 2 + 0.35 + (i * (BW - 0.7)) / 5, done * FH, 4 - BD / 2 + 0.35 + (j * (BD - 0.7)) / 4, CON));
    for (let i = 0; i < 6; i++) put(STEELM, bx(0.4, 6, 0.4, 4 - BW / 2 + 3 + i * 5.6, (done + frame) * FH, 4 - BD / 2 + 1, "#8a5a3a"));
    // the crane: lattice mast, turntable, cab, apex, jib, counter-jib with counterweights, trolley, hook on cables
    const cx = -22, cz = -18, Hm = 60, S = 1.9, ry = 0.45, L = new THREE.Matrix4().makeRotationY(ry).premultiply(new THREE.Matrix4().makeTranslation(cx, 0, cz));
    put(PAINT, bx(7, 1.2, 7, 0, 0, 0, CON), L);
    const C: [number, number][] = [[-S / 2, -S / 2], [S / 2, -S / 2], [S / 2, S / 2], [-S / 2, S / 2]];
    for (const [a, b] of C) put(PAINT, bx(0.22, Hm - 1.2, 0.22, a, 1.2, b, Y), L);
    for (let y = 1.2, k = 0; y < Hm - 1; y += 2.9, k++) for (let e = 0; e < 4; e++) { const p = C[e], q = C[(e + 1) % 4]; put(PAINT, beam([p[0], y, p[1]], [q[0], y, q[1]], 0.09, Y), L); put(PAINT, beam(k % 2 ? [p[0], y, p[1]] : [q[0], y, q[1]], k % 2 ? [q[0], y + 2.9, q[1]] : [p[0], y + 2.9, p[1]], 0.08, Y), L); }
    const yt = Hm + 1.4;
    put(PAINT, bx(3.2, 1.4, 3.2, 0, Hm, 0, Y), L); put(PAINT, bx(2.2, 2.4, 2.0, 1.2, yt - 0.9, 2.2, "#f0f0ea"), L); put(PAINT, bx(2.25, 1.2, 1.6, 1.25, yt - 0.1, 2.25, "#34414c"), L);
    for (const [a, b] of C) put(PAINT, beam([a, yt, b], [0, yt + 9, 0], 0.16, Y), L);
    const JL = 50, CL = 16, jh = 1.8;
    for (const s of [-0.8, 0.8]) put(PAINT, beam([1.5, yt, s], [JL, yt, s], 0.16, Y), L);
    put(PAINT, beam([1.5, yt + jh, 0], [JL - 1, yt + 0.3, 0], 0.16, Y), L);
    for (let x = 1.5, k = 0; x < JL - 2.5; x += 2.5, k++) { const t0 = yt + jh - (x - 1.5) * (jh - 0.3) / (JL - 2.5), t1 = yt + jh - (x + 1 - 1.5) * (jh - 0.3) / (JL - 2.5); for (const s of [-0.8, 0.8]) put(PAINT, beam([x + (k % 2 ? 0 : 2.5), yt, s], [x + 1.25, (t0 + t1) / 2, 0], 0.07, Y), L); put(PAINT, beam([x, yt, -0.8], [x, yt, 0.8], 0.07, Y), L); }
    for (const s of [-0.9, 0.9]) put(PAINT, beam([-1.5, yt, s], [-CL, yt, s], 0.2, Y), L);
    put(STEELM, bx(CL - 2, 0.1, 1.8, -(CL + 1.5) / 2, yt + 0.1, 0, "#8a9095"), L);
    for (let k = 0; k < 4; k++) put(PAINT, bx(0.9, 2.6, 2.2, -CL + 0.6 + k * 0.95, yt - 1.3, 0, "#a9a8a2"), L);
    put(PAINT, bx(2, 1.2, 1.4, -6, yt + 0.2, 0, "#7a8086"), L);
    put(STEELM, beam([0, yt + 9, 0], [JL * 0.62, yt + jh * 0.7, 0], 0.05, "#3d4246"), L); put(STEELM, beam([0, yt + 9, 0], [-CL + 1, yt + 0.4, 0], 0.05, "#3d4246"), L);
    const TX = 31, hy = 22; put(PAINT, bx(1.4, 0.5, 1.8, TX, yt - 0.5, 0, "#d9a92a"), L);
    for (const s of [-0.25, 0.25]) put(STEELM, beam([TX + s, yt - 0.5, 0], [TX + s, hy + 1.1, 0], 0.04, "#2e3236"), L);
    put(PAINT, bx(0.8, 1.1, 0.5, TX, hy, 0, "#d8302a"), L); put(PAINT, bx(0.2, 0.6, 0.2, TX, hy - 0.6, 0, "#2e3236"), L);
    for (const s of [-1, 1]) put(STEELM, beam([TX, hy - 0.6, 0], [TX + s * 2.5, hy - 3, 0], 0.03, "#2e3236"), L);
    for (let k = 0; k < 4; k++) put(PAINT, bx(8, 0.3, 0.3, TX, hy - 3.3 + (k % 2) * 0.3, -0.35 + (k >> 1) * 0.7, "#8a5a3a"), L);
  }

  // ---------------- the red / white lattice tower (far down -z, from the old station) ----------------
  {
    at(-210, 0.15, -560); const Hh = 190, red = "#c94a34", wht = "#ecebe6";
    put(PAINT, bx(60, 0.3, 60, 0, 0, 0, "#9aa39a"));
    const sz = (y: number) => 22 * (1 - y / Hh) ** 1.6 + 1.5;
    for (let i = 0; i < 12; i++) {
      const y0 = (i / 12) * Hh, y1 = ((i + 1) / 12) * Hh, s0 = sz(y0), s1 = sz(y1), c = i % 2 ? wht : red;
      const P = (s: number, y: number, k: number): V3 => [(k === 0 || k === 3 ? -1 : 1) * s, y, (k < 2 ? -1 : 1) * s];
      for (let k = 0; k < 4; k++) {
        put(PAINT, beam(P(s0, y0, k), P(s1, y1, k), 0.9 - i * 0.04, c));
        put(PAINT, beam(P(s1, y1, k), P(s1, y1, (k + 1) % 4), 0.35, c));
        put(PAINT, beam(P(s0, y0, k), P(s1, y1, (k + 1) % 4), 0.22, c)); put(PAINT, beam(P(s0, y0, (k + 1) % 4), P(s1, y1, k), 0.22, c));
      }
      if (i === 5) put(PAINT, bx(s1 * 2 + 7, 7, s1 * 2 + 7, 0, y1 - 3.5, 0, "#d9dcdd"));
      if (i === 8) put(PAINT, bx(s1 * 2 + 4, 4, s1 * 2 + 4, 0, y1 - 2, 0, "#d9dcdd"));
    }
    put(PAINT, cy(0.6, 1.0, 40, 0, Hh, 0, red, 8)); put(LIGHT, bx(1.2, 1.2, 1.2, 0, Hh + 40, 0, "#ffffff"));
  }

  // ---------------- elevated expressway across the far +z end (over the z = 620 cross street) ----------------
  {
    at(0, 0, 620); M.identity(); chunk = "xway"; cast = false; const yb = 18, C2 = "#a3a8a6";
    put(PAINT, bx(1600, 2.2, 19, 0, yb, 620, "#b9bcb8")); for (const s of [-1, 1]) { put(PAINT, bx(1600, 2.6, 0.4, 0, yb + 2.2, 620 + s * 9.3, "#d7d9d4")); put(PAINT, bx(1600, 1.6, 1.4, 0, yb - 1.6, 620 + s * 5, C2)); }
    for (let x = -780; x <= 780; x += 42) { if (Math.abs(x) < 34 || (x > 34 && x < 48)) continue; put(PAINT, bx(2.6, yb - 2.6, 2.6, x, 0, 620, C2)); put(PAINT, bx(3.2, 1.6, 15, x, yb - 2.6, 620, C2)); }
  }

  // ---------------- street trees along the station-side avenues (instanced) ----------------
  {
    const pts: V3[] = [];
    for (const [ax, aw] of [[120, 18], [-125, 18]]) for (const s of [-1, 1]) for (let z = -800; z < 760; z += 9 + r() * 3) { const x = ax + s * (aw / 2 + 1.4); if (CROSS.some(([cz, cw]) => Math.abs(z - cz) < cw / 2 + 2)) continue; pts.push([x, 0.15, z]); }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 2.6, 6).translate(0, 1.3, 0), new THREE.MeshStandardMaterial({ color: "#5a4a3c", roughness: 0.9 }), pts.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.1, 1).translate(0, 3.9, 0), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 }), pts.length);
    const o = new THREE.Object3D();
    pts.forEach((p, i) => { o.position.set(...p); const s = 0.8 + r() * 0.5; o.scale.set(s, s * (0.9 + r() * 0.3), s); o.rotation.y = r() * 6; o.updateMatrix(); trunk.setMatrixAt(i, o.matrix); crown.setMatrixAt(i, o.matrix); crown.setColorAt(i, _c.set(pick(r, ["#5d7a45", "#4f6e3e", "#6a8550", "#587543"]))); });
    trunk.castShadow = crown.castShadow = true; trunk.receiveShadow = crown.receiveShadow = true; root.add(trunk, crown);
  }

  // ---------------- mountains in the haze: low ranges and one snow-capped volcano, far beyond the city ----------------
  {
    const mm = new THREE.MeshBasicMaterial({ color: "#a7b8c8", fog: false, side: THREE.DoubleSide }), sn = new THREE.MeshBasicMaterial({ color: "#d9e2ea", fog: false, side: THREE.DoubleSide });
    const range = (a0: number, a1: number, D: number, hmax: number, seed: number) => {
      const rr = rng(seed), W = 2 * D * Math.tan(((a1 - a0) * Math.PI) / 360), sh = new THREE.Shape(); sh.moveTo(-W / 2, -60);
      for (let k = 0; k <= 40; k++) { const u = k / 40; sh.lineTo(-W / 2 + u * W, (Math.sin(u * Math.PI) ** 0.6) * hmax * (0.55 + 0.45 * Math.sin(u * 17 + seed) * rr())); }
      sh.lineTo(W / 2, -60); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mm), a = ((a0 + a1) * Math.PI) / 360;
      m.position.set(D * Math.sin(a), 0, 55 + D * Math.cos(a)); m.lookAt(0, 0, 55); m.layers.set(NOINK); m.renderOrder = -5; root.add(m);
    };
    range(-125, -55, 2300, 95, 1); range(-60, -8, 2500, 70, 2); range(30, 85, 2400, 60, 3);
    const a = (-32 * Math.PI) / 180, D = 2450, vol = new THREE.Shape(), cap = new THREE.Shape();
    vol.moveTo(-620, -60); vol.lineTo(-90, 160); vol.quadraticCurveTo(0, 176, 90, 160); vol.lineTo(620, -60);
    cap.moveTo(-60, 120); cap.lineTo(-90, 160); cap.quadraticCurveTo(0, 176, 90, 160); cap.lineTo(55, 118); cap.lineTo(20, 132); cap.lineTo(-10, 112); cap.lineTo(-35, 128);
    for (const [shp, m, o] of [[vol, mm, 0], [cap, sn, 1]] as const) { const v = new THREE.Mesh(new THREE.ShapeGeometry(shp), m); v.position.set(D * Math.sin(a), 0, 55 + D * Math.cos(a)); v.lookAt(0, 0, 55); v.translateZ(o); v.layers.set(NOINK); v.renderOrder = -5; root.add(v); }
  }

  // ---------------- merge ----------------
  let calls = 0, verts = 0;
  for (const e of parts.values()) {
    const g = mergeGeometries(e.g, false); if (!g) continue;
    const o = new THREE.Mesh(g, e.mat); o.castShadow = e.cast; o.receiveShadow = true; root.add(o); calls++; verts += g.attributes.position.count;
    e.g.forEach((x) => x.dispose());
  }
  console.log(`city: ${nB} blocks, ${nT} towers, ${calls} meshes, ${verts} verts`);
}
