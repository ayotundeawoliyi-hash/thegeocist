// Painted textures for the bullet-train sets, after the look of the Rick's Clips train short: hand-painted ballast
// stones, concrete sleepers, saturated painted panels, tiles and bricks, a big painted sky with clouds and Mount Fuji.
// Every texture is a cached canvas (colour + a height-derived normal map where the surface has relief).
import * as THREE from "three";
import { tex, rng } from "../barings/real";

type G = CanvasRenderingContext2D;
const hsl = (h: number, s: number, l: number) => `hsl(${h},${s}%,${l}%)`;
const dots = (g: G, w: number, h: number, r: () => number, n: number, cols: string[], rmin: number, rmax: number, a = 1) => {
  g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.arc(r() * w, r() * h, rmin + r() * (rmax - rmin), 0, 7); g.fill(); } g.globalAlpha = 1;
};
const strokes = (g: G, w: number, h: number, r: () => number, n: number, col: string, len: number, width: number, a: number, horiz = true) => {
  g.strokeStyle = col; g.lineCap = "round"; g.globalAlpha = a; g.lineWidth = width;
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = len * (0.5 + r()); g.beginPath(); g.moveTo(x, y); if (horiz) g.lineTo(x + l, y + (r() - 0.5) * 4); else g.lineTo(x + (r() - 0.5) * 4, y + l); g.stroke(); }
  g.globalAlpha = 1;
};

export const P = {
  /** railway ballast: packed painted stones (grey, brown, rust), each with a dark edge and a light top */
  gravel: () => tex("pt-gravel", 1024, 1024, (g, w, h, r) => {
    g.fillStyle = "#5d5650"; g.fillRect(0, 0, w, h);
    const cols = ["#8d8580", "#a49a8e", "#7b726b", "#b4a898", "#9a7b62", "#86705e", "#c2b6a6", "#6f6a66", "#a8826a"];
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, rx = 7 + r() * 13, ry = rx * (0.55 + r() * 0.35), a = r() * Math.PI;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = "rgba(30,24,22,0.55)"; g.beginPath(); g.ellipse(1.5, 2.5, rx + 1.5, ry + 1.5, 0, 0, 7); g.fill();
      g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
      g.fillStyle = "rgba(255,248,235,0.28)"; g.beginPath(); g.ellipse(-rx * 0.25, -ry * 0.3, rx * 0.5, ry * 0.4, 0, 0, 7); g.fill();
      g.restore();
    }
  }, (g, w, h, r) => { g.fillStyle = "#303030"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, rr = 7 + r() * 13; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, "#e0e0e0"); gr.addColorStop(1, "rgba(48,48,48,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } }, 4.0, 11),
  /** concrete (sleepers, slab track, viaduct walls): light grey with speckle and soft stains */
  concrete: (base = "#c9c6bf") => tex(`pt-concrete|${base}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    dots(g, w, h, r, 40, ["rgba(90,84,76,0.10)", "rgba(255,255,255,0.12)"], 20, 60);
    dots(g, w, h, r, 9000, ["rgba(60,56,52,0.35)", "rgba(255,255,255,0.35)"], 0.6, 1.6);
  }, (g, w, h, r) => dots(g, w, h, r, 6000, ["#606060", "#a0a0a0"], 0.6, 1.8), 1.2, 12),
  /** painted steel panels (cab walls): flat colour, faint brush strokes, panel seams and rivet rows */
  panel: (base: string, seam = "rgba(20,30,40,0.45)") => tex(`pt-panel|${base}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    strokes(g, w, h, r, 260, "rgba(255,255,255,0.10)", 60, 6, 1); strokes(g, w, h, r, 200, "rgba(0,0,0,0.06)", 60, 6, 1);
    g.strokeStyle = seam; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    g.fillStyle = "rgba(20,30,40,0.5)"; for (let i = 0; i < 8; i++) for (const x of [12, w / 2 - 10, w / 2 + 10, w - 12]) { g.beginPath(); g.arc(x, 24 + i * 64, 3.5, 0, 7); g.fill(); }
    g.fillStyle = "rgba(255,255,255,0.35)"; for (let i = 0; i < 8; i++) for (const x of [12, w / 2 - 10, w / 2 + 10, w - 12]) { g.beginPath(); g.arc(x - 1, 23 + i * 64, 1.5, 0, 7); g.fill(); }
  }, (g, w, h) => { g.strokeStyle = "#303030"; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); }, 1.5, 13),
  /** ribbed rubber floor with round studs */
  studs: (base = "#2d4fc8") => tex(`pt-studs|${base}`, 256, 256, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); dots(g, w, h, r, 1500, ["rgba(255,255,255,0.05)", "rgba(0,0,0,0.07)"], 1, 3);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = 16 + i * 32 + (j % 2) * 16, y = 16 + j * 32; g.fillStyle = "rgba(0,0,30,0.35)"; g.beginPath(); g.arc(x + 1.5, y + 2, 7, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.16)"; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); }
  }, (g, w, h) => { g.fillStyle = "#ffffff"; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 7, 0, 7); g.fill(); } }, 2.0, 14),
  /** square tiles with grout (platform floor, ceilings) */
  tiles: (base: string, grout: string, n = 4, vary = 6) => tex(`pt-tiles|${base}|${grout}|${n}`, 512, 512, (g, w, h, r) => {
    const s = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = new THREE.Color(base).offsetHSL(0, 0, (r() - 0.5) * vary / 100); g.fillStyle = `#${c.getHexString()}`; g.fillRect(i * s, j * s, s, s); }
    dots(g, w, h, r, 3000, ["rgba(0,0,0,0.08)", "rgba(255,255,255,0.10)"], 0.6, 1.6);
    g.strokeStyle = grout; g.lineWidth = 5; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  }, (g, w, h) => { const s = w / n; g.strokeStyle = "#202020"; g.lineWidth = 6; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } }, 1.5, 15),
  /** yellow tactile paving: raised dots (warning) */
  tactile: () => tex("pt-tactile", 256, 256, (g, w, h, r) => {
    g.fillStyle = "#f6c513"; g.fillRect(0, 0, w, h); dots(g, w, h, r, 800, ["rgba(255,255,255,0.12)", "rgba(120,80,0,0.10)"], 1, 3);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = 26 + i * 51, y = 26 + j * 51; g.fillStyle = "rgba(140,90,0,0.45)"; g.beginPath(); g.arc(x + 2, y + 3, 13, 0, 7); g.fill(); g.fillStyle = "#ffd94a"; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
    g.strokeStyle = "rgba(120,80,0,0.6)"; g.lineWidth = 4; g.strokeRect(0, 0, w, h);
  }, (g) => { g.fillStyle = "#ffffff"; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(26 + i * 51, 26 + j * 51, 12, 0, 7); g.fill(); } }, 3, 16),
  /** the Rick's office brick: bright green painted bricks with lighter mortar */
  brick: (base = "#8fd07a", mortar = "#c9e8b4") => tex(`pt-brick|${base}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h); const bh = w / 8, bw = w / 4;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const x = i * bw + (j % 2) * bw / 2, c = new THREE.Color(base).offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.06); g.fillStyle = `#${c.getHexString()}`; g.beginPath(); g.roundRect(x + 4, j * bh + 4, bw - 8, bh - 8, 6); g.fill(); }
    strokes(g, w, h, r, 300, "rgba(255,255,255,0.12)", 30, 4, 1);
  }, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); const bh = w / 8, bw = w / 4; g.fillStyle = "#ffffff"; for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { g.beginPath(); g.roundRect(i * bw + (j % 2) * bw / 2 + 4, j * bh + 4, bw - 8, bh - 8, 6); g.fill(); } }, 2.5, 17),
  /** office carpet tiles: deep saturated blue, a faint checker of tiles */
  carpet: (base = "#2449c4") => tex(`pt-carpet|${base}`, 512, 512, (g, w, h, r) => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = new THREE.Color(base).offsetHSL(0, 0, (i + j) % 2 ? 0.025 : -0.015); g.fillStyle = `#${c.getHexString()}`; g.fillRect(i * w / 2, j * h / 2, w / 2, h / 2); }
    dots(g, w, h, r, 22000, ["rgba(255,255,255,0.06)", "rgba(0,0,20,0.10)"], 0.6, 1.4);
    g.strokeStyle = "rgba(0,0,30,0.25)"; g.lineWidth = 2; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2);
  }, (g, w, h, r) => dots(g, w, h, r, 20000, ["#707070", "#909090"], 0.6, 1.4), 1, 18),
  /** a painted building face: a base colour, a grid of windows (some lit), balconies, a roofline */
  facade: (base: string, seed: number, lit = 0.3, night = false) => tex(`pt-facade|${base}|${seed}|${night}`, 256, 512, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); strokes(g, w, h, r, 120, "rgba(255,255,255,0.10)", 40, 5, 1, false);
    const cols = 4, rows = 9, ww = w / cols, hh = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const on = r() < lit, x = i * ww + ww * 0.18, y = j * hh + hh * 0.22, a = ww * 0.64, b = hh * 0.5;
      g.fillStyle = on ? (night ? (r() < 0.6 ? "#ffd27a" : "#fff0c0") : "#cfe8ff") : night ? "#1c2a50" : "#4a6080"; g.fillRect(x, y, a, b);
      g.fillStyle = "rgba(255,255,255,0.35)"; if (!night) g.fillRect(x, y, a * 0.3, b);
      g.strokeStyle = "rgba(20,20,30,0.55)"; g.lineWidth = 3; g.strokeRect(x, y, a, b);
      g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(i * ww + 4, j * hh + hh * 0.78, ww - 8, 5);
    }
  }),
  /** wood (benches, the lab desk, clipboards) */
  wood: (base = "#b07a46") => tex(`pt-wood|${base}`, 512, 512, (g, w, h, r) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const y = r() * h; g.strokeStyle = r() < 0.5 ? "rgba(70,40,15,0.25)" : "rgba(255,230,190,0.18)"; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 3); g.stroke(); }
  }, (g, w, h, r) => { for (let i = 0; i < 90; i++) { const y = r() * h; g.strokeStyle = "#303030"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, 1, 19),
};

/** the painted sky panorama: deep blue zenith to a pale horizon, big soft cartoon clouds, Mount Fuji ahead-right.
 *  Equirectangular for a three SphereGeometry seen from inside: u = 0.75 looks down -z (along the line), u = 0.5 is +x. */
export function skyTex(kind: "day" | "morning" | "golden" | "night") {
  return tex(`pt-sky|${kind}`, 2048, 1024, (g, w, h, r) => {
    const P = {
      day: ["#1f5fd0", "#4f8fe6", "#9cc9f4", "#e4f2fb"], morning: ["#2a63c8", "#6fa2e4", "#f3c9a0", "#ffe6c4"],
      golden: ["#2b4aa0", "#7a78c0", "#f2a06a", "#ffd090"], night: ["#060c2a", "#0e1c58", "#22388a", "#3c56a8"],
    }[kind];
    const gr = g.createLinearGradient(0, 0, 0, h * 0.5); gr.addColorStop(0, P[0]); gr.addColorStop(0.45, P[1]); gr.addColorStop(0.82, P[2]); gr.addColorStop(1, P[3]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.5); g.fillStyle = P[3]; g.fillRect(0, h * 0.5, w, h * 0.5);
    if (kind === "night") { for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,240,${0.3 + r() * 0.7})`; g.beginPath(); g.arc(r() * w, r() * h * 0.42, 0.6 + r() * 1.6, 0, 7); g.fill(); }
      g.fillStyle = "#fff6d6"; g.beginPath(); g.arc(w * 0.62, h * 0.2, 26, 0, 7); g.fill(); g.fillStyle = "rgba(255,246,214,0.18)"; g.beginPath(); g.arc(w * 0.62, h * 0.2, 60, 0, 7); g.fill(); }
    // Mount Fuji, ahead and a little right of the line
    const fx = w * 0.70, base = h * 0.5, fw = w * 0.085, fh = h * 0.095;
    const fc = kind === "night" ? ["#1a2a66", "#c8d4f0"] : kind === "golden" ? ["#7a6aa8", "#ffe8e0"] : ["#5f7fc0", "#ffffff"];
    g.fillStyle = fc[0]; g.beginPath(); g.moveTo(fx - fw * 1.4, base + 2); g.quadraticCurveTo(fx - fw * 0.6, base - fh * 0.3, fx - fw * 0.22, base - fh); g.lineTo(fx + fw * 0.22, base - fh); g.quadraticCurveTo(fx + fw * 0.6, base - fh * 0.3, fx + fw * 1.4, base + 2); g.closePath(); g.fill();
    g.fillStyle = fc[1]; g.beginPath(); g.moveTo(fx - fw * 0.22, base - fh); g.lineTo(fx + fw * 0.22, base - fh);
    for (let i = 0; i <= 8; i++) { const t = i / 8, x = fx + fw * 0.5 - fw * t, y = base - fh * 0.62 + (i % 2 ? fh * 0.1 : 0); g.lineTo(x, y); } g.closePath(); g.fill();
    g.strokeStyle = "rgba(20,20,40,0.35)"; g.lineWidth = 3; g.stroke();
    // clouds: clusters of overlapping round puffs, lit tops, cooler bellies
    const cl = kind === "night" ? ["rgba(70,90,160,0.55)", "rgba(40,55,120,0.55)"] : kind === "golden" ? ["#fff1dc", "#d9a0a0"] : kind === "morning" ? ["#ffffff", "#e6c4c4"] : ["#ffffff", "#b9cde6"];
    for (let k = 0; k < 26; k++) {
      const cx = r() * w, cy = h * (0.16 + r() * 0.26), cw = 80 + r() * 200, n = 6 + Math.floor(r() * 6);
      for (let i = 0; i < n; i++) { const x = cx + (r() - 0.5) * cw, y = cy + (r() - 0.5) * cw * 0.18, rr = cw * (0.12 + r() * 0.14);
        g.fillStyle = cl[1]; g.beginPath(); g.arc(x, y + rr * 0.25, rr, 0, 7); g.fill(); }
      for (let i = 0; i < n; i++) { const x = cx + (r() - 0.5) * cw * 0.9, y = cy - cw * 0.03 + (r() - 0.5) * cw * 0.14, rr = cw * (0.1 + r() * 0.12);
        g.fillStyle = cl[0]; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
    }
  }).map;
}
export { rng };
