// THE NINJA SHORT · paintings for the shogun's hall, drawn on canvases by code (deterministic by seed).
// Gold leaf laid in squares, gold mist bands, a great Kano-style pine, plum / bamboo / cherry screens, coffer flowers,
// a carved and painted transom (with a matching relief map), red-laced armour plates, paper, brocade and a crest.
import * as THREE from "three";
import { rng } from "../barings/real";

export type G2 = CanvasRenderingContext2D;
export type R = () => number;
type P2 = [number, number];

const CACHE = new Map<string, THREE.CanvasTexture>();
/** a cached sRGB canvas texture (repeat wrapping) */
export function paint(key: string, w: number, h: number, draw: (g: G2, w: number, h: number, r: R) => void, seed = 1) {
  const hit = CACHE.get(key); if (hit) return hit;
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h, rng(seed));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  CACHE.set(key, t); return t;
}

// ------------------------------------------------------------------ gold, mist, ground, rocks
/** gold leaf: squares laid in brick rows, each a little lighter or darker, thin seams, warmer toward the bottom */
export function gold(g: G2, w: number, h: number, r: R, cell: number) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#f0c65c"); gr.addColorStop(0.55, "#dea944"); gr.addColorStop(1, "#c98e2c");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let j = 0; j * cell < h; j++) for (let x = (j % 2) * (-cell / 2); x < w; x += cell) {
    const k = (r() - 0.5) * 0.2; g.fillStyle = k > 0 ? `rgba(255,242,185,${k})` : `rgba(110,60,0,${-k * 0.8})`; g.fillRect(x, j * cell, cell, cell);
    g.strokeStyle = "rgba(140,88,18,0.22)"; g.lineWidth = 1; g.strokeRect(x + 0.5, j * cell + 0.5, cell - 1, cell - 1);
  }
}
/** a band of gold mist (suyari-gasumi): a long rounded band with round lobes on top, lighter gold, gold-dust sprinkle, thin outline */
export function cloud(g: G2, r: R, x: number, y: number, len: number, th: number) {
  const lobes: [number, number, number][] = [[x + th / 2, y + th / 2, th / 2], [x + len - th / 2, y + th / 2, th / 2]];
  const n = Math.max(1, Math.floor(len / (th * 2.4)));
  for (let i = 0; i < n; i++) lobes.push([x + th + ((i + 0.25 + r() * 0.5) * (len - 2 * th)) / n, y + th * 0.18, th * (0.36 + r() * 0.22)]);
  const path = () => { g.beginPath(); g.rect(x + th / 2, y, len - th, th); for (const [cx, cy, rr] of lobes) { g.moveTo(cx + rr, cy); g.arc(cx, cy, rr, 0, Math.PI * 2); } };
  g.save(); path(); const gr = g.createLinearGradient(0, y - th * 0.4, 0, y + th); gr.addColorStop(0, "#f8dc8a"); gr.addColorStop(1, "#eec462"); g.fillStyle = gr; g.fill("nonzero");
  g.clip(); for (let i = 0; i < (len * th) / 22; i++) { g.fillStyle = `rgba(255,250,220,${0.3 + r() * 0.5})`; g.fillRect(x + r() * len, y - th * 0.5 + r() * th * 1.5, 1.6, 1.6); }
  g.restore(); g.save(); path(); g.strokeStyle = "rgba(150,98,26,0.5)"; g.lineWidth = 2; g.stroke(); g.restore();
}
/** green banks along the bottom with a wavy top, moss dabs and grass tufts */
export function ground(g: G2, r: R, w: number, h: number, y0: number) {
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, y0);
  for (let x = 0; x <= w + 40; x += 40) g.lineTo(x, y0 + Math.sin(x * 0.005 + 1) * h * 0.035 + Math.sin(x * 0.017) * h * 0.012);
  g.lineTo(w, h); g.closePath();
  const gr = g.createLinearGradient(0, y0 - h * 0.05, 0, h); gr.addColorStop(0, "#6aa652"); gr.addColorStop(1, "#2f6a3a"); g.fillStyle = gr; g.fill();
  g.strokeStyle = "#1f3a1c"; g.lineWidth = 3; g.stroke();
  for (let i = 0; i < w / 6; i++) { const x = r() * w, y = y0 + h * 0.03 + r() * (h - y0); g.fillStyle = r() < 0.5 ? "rgba(40,90,44,0.6)" : "rgba(150,200,110,0.35)"; g.beginPath(); g.ellipse(x, y, 3 + r() * 6, 2 + r() * 3, 0, 0, 7); g.fill(); }
  g.strokeStyle = "#24502a"; g.lineWidth = 1.6;
  for (let i = 0; i < w / 18; i++) { const x = r() * w, y = y0 + Math.sin(x * 0.005 + 1) * h * 0.035 + 4; g.beginPath(); for (let k = 0; k < 5; k++) { g.moveTo(x + k * 2, y); g.lineTo(x + k * 2 + (r() - 0.5) * 10, y - 8 - r() * 10); } g.stroke(); }
}
/** a blue-green mineral-pigment rock: jittered outline, lighter top facet, texture strokes */
export function rock(g: G2, r: R, cx: number, cy: number, rw: number, rh: number) {
  const pts: P2[] = []; for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI, j = 0.8 + r() * 0.3; pts.push([cx + Math.cos(a) * rw * j, cy + Math.sin(a) * rh * j]); }
  const path = () => { g.beginPath(); g.moveTo(cx - rw, cy + rh * 0.3); for (const p of pts) g.lineTo(p[0], p[1]); g.lineTo(cx + rw, cy + rh * 0.3); g.closePath(); };
  path(); const gr = g.createLinearGradient(0, cy - rh, 0, cy + rh * 0.3); gr.addColorStop(0, "#5aaab4"); gr.addColorStop(1, "#1d5262"); g.fillStyle = gr; g.fill();
  g.save(); path(); g.clip(); g.fillStyle = "rgba(170,225,215,0.35)"; g.beginPath(); g.ellipse(cx - rw * 0.2, cy - rh * 0.75, rw * 0.5, rh * 0.25, -0.2, 0, 7); g.fill();
  g.strokeStyle = "rgba(15,40,45,0.55)"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = cx + (r() - 0.5) * rw * 1.4, y = cy - rh * (0.1 + r() * 0.7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rw * 0.18, y + rh * 0.08); g.stroke(); }
  g.restore(); path(); g.strokeStyle = "#13262a"; g.lineWidth = 3.5; g.stroke();
}

// ------------------------------------------------------------------ trees
export function wander(r: R, x: number, y: number, ang: number, len: number, n: number, wob: number, lift = 0): P2[] {
  const pts: P2[] = [[x, y]]; const st = len / n;
  for (let i = 0; i < n; i++) { ang += (r() - 0.5) * wob + lift; x += Math.cos(ang) * st; y += Math.sin(ang) * st; pts.push([x, y]); }
  return pts;
}
/** a limb along `pts`, tapering r0 -> r1: dark outline, bark fill, a light top edge and bark plates */
export function limb(g: G2, r: R, pts: P2[], r0: number, r1: number, bark = "#6b4428", dark = "#1e120a", lite = "rgba(196,146,90,0.5)") {
  g.lineCap = "round"; g.lineJoin = "round";
  const rad = (i: number) => r0 + ((r1 - r0) * i) / (pts.length - 1);
  for (const pass of [0, 1, 2]) for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], rr = rad(i);
    if (pass < 2) { g.strokeStyle = pass ? bark : dark; g.lineWidth = 2 * rr + (pass ? 0 : Math.max(3, rr * 0.22)); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); continue; }
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1; let ux = dy / l, uy = -dx / l; if (uy > 0) { ux = -ux; uy = -uy; }
    g.strokeStyle = lite; g.lineWidth = rr * 0.32; g.beginPath(); g.moveTo(ax + ux * rr * 0.5, ay + uy * rr * 0.5); g.lineTo(bx + ux * rr * 0.5, by + uy * rr * 0.5); g.stroke();
    const k = Math.max(1, Math.round((l * rr) / 90));
    g.strokeStyle = "rgba(28,14,6,0.7)"; g.lineWidth = Math.max(1.2, rr * 0.08);
    for (let j = 0; j < k; j++) { const t = r(), s = (r() - 0.5) * 1.4 * rr, px = ax + dx * t + ux * s, py = ay + dy * t + uy * s, L2 = rr * (0.3 + r() * 0.45);
      g.beginPath(); g.moveTo(px - (dx / l) * L2 * 0.5, py - (dy / l) * L2 * 0.5); g.quadraticCurveTo(px + ux * L2 * 0.35, py + uy * L2 * 0.35, px + (dx / l) * L2 * 0.5, py + (dy / l) * L2 * 0.5); g.stroke(); }
  }
}
/** a pad of pine needles: a dark green flat mass covered in fans of needles */
export function needles(g: G2, r: R, cx: number, cy: number, pw: number, ph: number) {
  g.fillStyle = "rgba(22,56,30,0.95)"; g.beginPath(); g.ellipse(cx, cy, pw / 2, ph / 2, 0, 0, 7); g.fill();
  g.strokeStyle = "#0f2414"; g.lineWidth = 2; g.stroke();
  const n = Math.round((pw * ph) / 180);
  for (let i = 0; i < n; i++) {
    const fx = cx + (r() - 0.5) * pw * 0.88, fy = cy + (r() - 0.3) * ph * 0.62, R0 = ph * (0.16 + r() * 0.14);
    g.strokeStyle = r() < 0.65 ? "#2f6d39" : "#6aa955"; g.lineWidth = 1.5;
    g.beginPath(); for (let k = 0; k <= 12; k++) { const a = Math.PI + (k / 12) * Math.PI; g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * R0, fy + Math.sin(a) * R0 * 0.8); } g.stroke();
  }
}
export function blossom(g: G2, r: R, x: number, y: number, s: number, col: string) {
  const rot = r() * 6;
  for (let k = 0; k < 5; k++) { const a = rot + (k * Math.PI * 2) / 5; g.fillStyle = col; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.48, 0, 7); g.fill(); g.strokeStyle = "rgba(130,40,50,0.45)"; g.lineWidth = 1; g.stroke(); }
  g.fillStyle = "#c4303c"; g.beginPath(); g.arc(x, y, s * 0.24, 0, 7); g.fill(); g.fillStyle = "#f2c440"; for (let k = 0; k < 5; k++) { const a = rot + k * 1.26 + 0.6; g.fillRect(x + Math.cos(a) * s * 0.3 - 1, y + Math.sin(a) * s * 0.3 - 1, 2, 2); }
}
export function leaf(g: G2, x: number, y: number, ang: number, L: number) {
  const wd = L * 0.15; g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.4, -wd * 1.4, L, 0); g.quadraticCurveTo(L * 0.4, wd * 1.4, 0, 0);
  g.fillStyle = "#2d6c33"; g.fill(); g.strokeStyle = "#163818"; g.lineWidth = 1.6; g.stroke();
  g.strokeStyle = "rgba(170,215,125,0.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(L * 0.05, 0); g.lineTo(L * 0.85, 0); g.stroke(); g.restore();
}

/** the great pine on gold behind the shogun's seat */
export function pinePainting(g: G2, w: number, h: number, r: R) {
  gold(g, w, h, r, Math.round(h / 20));
  cloud(g, r, w * 0.56, h * 0.05, w * 0.4, h * 0.07); cloud(g, r, -w * 0.04, h * 0.15, w * 0.28, h * 0.06);
  ground(g, r, w, h, h * 0.87);
  rock(g, r, w * 0.1, h * 0.93, w * 0.07, h * 0.1); rock(g, r, w * 0.49, h * 0.94, w * 0.045, h * 0.07); rock(g, r, w * 0.86, h * 0.91, w * 0.08, h * 0.12);
  const tr = h * 0.07, trunk: P2[] = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; trunk.push([w * (0.29 + 0.03 * Math.sin(t * 5.4) - 0.025 * t), h * (0.98 - 0.62 * t)]); }
  const top = trunk[16];
  const armR = wander(r, top[0], top[1] + h * 0.03, -0.1, w * 0.62, 22, 0.24, 0.006);
  const armR2 = wander(r, trunk[9][0], trunk[9][1], 0.08, w * 0.3, 11, 0.3, -0.012);
  const armL = wander(r, trunk[11][0], trunk[11][1], Math.PI + 0.22, w * 0.24, 10, 0.28, -0.012);
  const up = wander(r, top[0], top[1], -Math.PI / 2 + 0.35, h * 0.2, 6, 0.3);
  limb(g, r, trunk, tr, tr * 0.68); limb(g, r, armL, tr * 0.5, tr * 0.16); limb(g, r, armR2, tr * 0.46, tr * 0.16); limb(g, r, armR, tr * 0.6, tr * 0.16); limb(g, r, up, tr * 0.42, tr * 0.18);
  const twigs: P2[][] = [];
  for (const arm of [armR, armR2, armL]) for (let i = 3; i < arm.length; i += 3) twigs.push(wander(r, arm[i][0], arm[i][1], -Math.PI / 2 + (r() - 0.5) * 1.6, h * 0.08, 3, 0.4));
  for (const t of twigs) limb(g, r, t, tr * 0.14, tr * 0.08);
  for (const arm of [armR, armR2, armL, up]) for (let i = 1; i < arm.length; i += 2) { const [x, y] = arm[i]; needles(g, r, x + (r() - 0.5) * 30, y - h * 0.035, h * (0.2 + r() * 0.14), h * (0.08 + r() * 0.04)); }
  for (const t of twigs) { const [x, y] = t[t.length - 1]; needles(g, r, x, y - h * 0.02, h * (0.14 + r() * 0.08), h * (0.06 + r() * 0.03)); }
  cloud(g, r, w * 0.12, h * 0.75, w * 0.3, h * 0.06); cloud(g, r, w * 0.62, h * 0.67, w * 0.32, h * 0.055);
}
/** a gnarled plum with straight young shoots and red and white blossoms */
export function plumPainting(g: G2, w: number, h: number, r: R) {
  gold(g, w, h, r, Math.round(h / 20)); cloud(g, r, w * 0.45, h * 0.08, w * 0.5, h * 0.08); ground(g, r, w, h, h * 0.9);
  rock(g, r, w * 0.75, h * 0.93, w * 0.08, h * 0.08);
  const tr = h * 0.05, trunk = wander(r, w * 0.12, h * 0.98, -Math.PI / 2 + 0.35, h * 0.5, 10, 0.55);
  limb(g, r, trunk, tr, tr * 0.5, "#3d2b20", "#120a06", "rgba(150,110,80,0.4)");
  const tip = trunk[trunk.length - 1], arm = wander(r, tip[0], tip[1], -0.2, w * 0.62, 12, 0.55, 0.012);
  limb(g, r, arm, tr * 0.5, tr * 0.12, "#3d2b20", "#120a06", "rgba(150,110,80,0.4)");
  const pts = [...trunk.slice(5), ...arm];
  for (let i = 0; i < 16; i++) { const [x, y] = pts[Math.floor(r() * pts.length)], a = -Math.PI / 2 + (r() - 0.5) * 1.3, L = h * (0.12 + r() * 0.2);
    g.strokeStyle = "#24170f"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    for (let k = 0; k < 4; k++) { const t = 0.3 + r() * 0.7; blossom(g, r, x + Math.cos(a) * L * t, y + Math.sin(a) * L * t, h * 0.019, r() < 0.5 ? "#fbf4ef" : "#ee8ea4"); } }
  for (let i = 0; i < 34; i++) { const [x, y] = pts[Math.floor(r() * pts.length)]; blossom(g, r, x + (r() - 0.5) * 40, y + (r() - 0.5) * 30, h * 0.021, r() < 0.5 ? "#fbf4ef" : "#ee8ea4"); }
  cloud(g, r, w * 0.05, h * 0.7, w * 0.35, h * 0.06);
}
/** a grove of green bamboo with drooping leaves */
export function bambooPainting(g: G2, w: number, h: number, r: R) {
  gold(g, w, h, r, Math.round(h / 20)); cloud(g, r, w * 0.1, h * 0.1, w * 0.6, h * 0.07); ground(g, r, w, h, h * 0.9);
  const n = Math.max(3, Math.round(w / (h * 0.32)));
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n + (r() - 0.5) * 0.06), lean = (r() - 0.5) * 0.1, sw = h * (0.02 + r() * 0.012); let y = h * 1.0; const nodes: P2[] = [];
    while (y > -20) { const seg = h * (0.13 + r() * 0.05), x0 = x + lean * (h - y), x1 = x + lean * (h - y + seg);
      const gr = g.createLinearGradient(x0 - sw, 0, x0 + sw, 0); gr.addColorStop(0, "#86c262"); gr.addColorStop(0.5, "#4f9a48"); gr.addColorStop(1, "#2a6634");
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - sw, y); g.lineTo(x1 - sw, y - seg); g.lineTo(x1 + sw, y - seg); g.lineTo(x0 + sw, y); g.closePath(); g.fill();
      g.strokeStyle = "#1b3a1a"; g.lineWidth = 2; g.stroke();
      g.strokeStyle = "#1f4a22"; g.lineWidth = 4; g.beginPath(); g.moveTo(x1 - sw - 3, y - seg); g.lineTo(x1 + sw + 3, y - seg); g.stroke();
      nodes.push([x1, y - seg]); y -= seg; }
    for (const [nx, ny] of nodes) if (r() < 0.6 && ny < h * 0.78) { const side = r() < 0.5 ? -1 : 1; const m = 3 + Math.floor(r() * 3);
      for (let k = 0; k < m; k++) leaf(g, nx, ny, side > 0 ? 0.15 + r() * 0.95 : Math.PI - 0.15 - r() * 0.95, h * (0.07 + r() * 0.05)); }
  }
  cloud(g, r, w * 0.45, h * 0.72, w * 0.5, h * 0.06);
}
/** a cherry tree in full bloom: pale pink clouds of flowers on dark branches */
export function cherryPainting(g: G2, w: number, h: number, r: R) {
  gold(g, w, h, r, Math.round(h / 20)); cloud(g, r, w * 0.05, h * 0.06, w * 0.45, h * 0.07); ground(g, r, w, h, h * 0.9);
  const tr = h * 0.055, trunk = wander(r, w * 0.85, h * 0.98, -Math.PI / 2 - 0.4, h * 0.5, 10, 0.4);
  limb(g, r, trunk, tr, tr * 0.55, "#4a3028", "#160c08", "rgba(170,120,100,0.4)");
  const tip = trunk[trunk.length - 1], arms = [wander(r, tip[0], tip[1], Math.PI + 0.15, w * 0.55, 12, 0.45, -0.01), wander(r, trunk[6][0], trunk[6][1], Math.PI - 0.2, w * 0.35, 8, 0.45, 0.01)];
  for (const a of arms) limb(g, r, a, tr * 0.5, tr * 0.12, "#4a3028", "#160c08", "rgba(170,120,100,0.4)");
  for (const a of arms) for (let i = 1; i < a.length; i++) { const [x, y] = a[i];
    for (let k = 0; k < 26; k++) { const px = x + (r() - 0.5) * h * 0.2, py = y - h * 0.03 + (r() - 0.5) * h * 0.12, s = h * (0.012 + r() * 0.01);
      g.fillStyle = ["#f9d4dc", "#f4b6c4", "#fff0f2", "#eea0b2"][Math.floor(r() * 4)]; g.beginPath(); g.arc(px, py, s, 0, 7); g.fill(); g.strokeStyle = "rgba(170,70,90,0.35)"; g.lineWidth = 1; g.stroke(); } }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(250,200,210,0.85)"; g.beginPath(); g.ellipse(r() * w, h * (0.6 + r() * 0.35), 4, 2.5, r() * 3, 0, 7); g.fill(); }
}
export const SCREENS = { pine: pinePainting, plum: plumPainting, bamboo: bambooPainting, cherry: cherryPainting };

// ------------------------------------------------------------------ ceiling
function chrysanthemum(g: G2, cx: number, cy: number, R0: number) {
  for (const [n, rr, c] of [[20, R0, "#f6efe0"], [14, R0 * 0.68, "#f2cf68"]] as [number, number, string][]) for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2; g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath(); g.ellipse(rr * 0.55, 0, rr * 0.45, rr * 0.11, 0, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = "rgba(120,80,20,0.6)"; g.lineWidth = 1.2; g.stroke(); g.restore(); }
  g.fillStyle = "#d68a26"; g.beginPath(); g.arc(cx, cy, R0 * 0.2, 0, 7); g.fill();
}
function peony(g: G2, cx: number, cy: number, R0: number) {
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2; g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath(); g.ellipse(R0 * 0.85, 0, R0 * 0.38, R0 * 0.18, 0, 0, 7); g.fillStyle = "#3f8a48"; g.fill(); g.strokeStyle = "#173a1c"; g.lineWidth = 1.5; g.stroke(); g.restore(); }
  for (const [n, rr, c] of [[8, R0 * 0.95, "#c8283a"], [7, R0 * 0.7, "#e2576a"], [6, R0 * 0.45, "#f6b8c0"]] as [number, number, string][]) for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rr; g.fillStyle = c; g.beginPath(); g.arc(cx + Math.cos(a) * rr * 0.5, cy + Math.sin(a) * rr * 0.5, rr * 0.42, 0, 7); g.fill(); g.strokeStyle = "rgba(100,20,30,0.5)"; g.lineWidth = 1.2; g.stroke(); }
  g.fillStyle = "#f2c440"; g.beginPath(); g.arc(cx, cy, R0 * 0.14, 0, 7); g.fill();
}
/** 2 x 2 coffers: lacquer-blue and green grounds, a gold frame with a red inner line, a gold ring with a peony or chrysanthemum */
export function coffers(g: G2, w: number, _h: number) {
  const s = w / 2;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const x = i * s, y = j * s, alt = (i + j) % 2, cx = x + s / 2, cy = y + s / 2;
    g.fillStyle = alt ? "#27459c" : "#2f55b4"; g.fillRect(x, y, s, s);
    g.strokeStyle = "#e3b04a"; g.lineWidth = 8; g.strokeRect(x + 18, y + 18, s - 36, s - 36);
    g.strokeStyle = "#c22c30"; g.lineWidth = 3; g.strokeRect(x + 29, y + 29, s - 58, s - 58);
    for (const [qx, qy] of [[x + 18, y + 18], [x + s - 18, y + 18], [x + 18, y + s - 18], [x + s - 18, y + s - 18]]) { g.fillStyle = "#e3b04a"; g.beginPath(); g.arc(qx, qy, 14, 0, 7); g.fill(); g.fillStyle = "#c22c30"; g.beginPath(); g.arc(qx, qy, 5, 0, 7); g.fill(); }
    g.fillStyle = "#d9ad4e"; g.beginPath(); g.arc(cx, cy, s * 0.24, 0, 7); g.fill();
    g.fillStyle = alt ? "#1f3884" : "#26479c"; g.beginPath(); g.arc(cx, cy, s * 0.21, 0, 7); g.fill();
    if (alt) chrysanthemum(g, cx, cy, s * 0.18); else peony(g, cx, cy, s * 0.155);
  }
}
/** the cove between wall and ceiling: lacquer-blue ground with gold scrolling vines, two black ribs with gold edges */
export function cove(g: G2, w: number, h: number, r: R) {
  g.fillStyle = "#33609a"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#e0ad48"; g.lineWidth = 4; g.lineCap = "round";
  for (let k = 0; k < 2; k++) { const x0 = k * w / 2 + w / 4; g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(x0 + Math.sin(y * 0.03) * w * 0.08, y); g.stroke();
    for (let y = 20; y < h; y += 60) { const x = x0 + Math.sin(y * 0.03) * w * 0.08, sd = (y / 60) % 2 ? 1 : -1; g.beginPath(); g.arc(x + sd * 16, y, 14, 0, Math.PI * 1.5 * sd, sd < 0); g.stroke();
      g.fillStyle = ["#c22c30", "#f2f0e6", "#e2576a"][Math.floor(r() * 3)]; g.beginPath(); g.arc(x + sd * 30, y - 10, 7, 0, 7); g.fill(); } }
  for (const x of [0, w / 2]) { g.fillStyle = "#3a2418"; g.fillRect(x, 0, 22, h); g.fillStyle = "#e0ad48"; g.fillRect(x + 22, 0, 3, h); g.fillRect(x - 3 < 0 ? w - 3 : x - 3, 0, 3, h); }
}

// ------------------------------------------------------------------ carved transom (ranma): colour pass and relief pass
/** a carved and painted wooden transom: a warm wood board with grain, small pierced openings, gold-wood cloud scrolls,
 *  painted peonies with leaves and a flying crane; `relief` draws the same shapes as heights (board mid, carving high, holes low).
 *  Both passes take the same random numbers in the same order. */
export function ranma(g: G2, w: number, h: number, r: R, relief: boolean) {
  const C = (c: string, v: number) => (relief ? `rgb(${v},${v},${v})` : c);
  g.fillStyle = C("#b47c44", 120); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { const y = r() * h, a = 0.08 + r() * 0.1, lw = 1 + r() * 2; if (relief) continue;
    g.strokeStyle = `rgba(80,40,10,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 40) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 4); g.stroke(); }
  for (let i = 0; i < Math.round(w / 34); i++) { const x = r() * w, y = h * (0.15 + r() * 0.7), rx = h * (0.03 + r() * 0.05), ry = h * (0.015 + r() * 0.025), a = r() * 3;
    g.fillStyle = C("#2a1408", 0); g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); }
  g.lineCap = "round"; g.lineJoin = "round";
  const nc = 2 + Math.floor(r() * 2);
  for (let i = 0; i < nc; i++) { const x0 = w * ((i + 0.15 + r() * 0.3) / nc), y0 = h * (0.3 + r() * 0.4), d = r() < 0.5 ? 1 : -1, R0 = h * 0.13;
    const balls: [number, number, number][] = []; for (let k = 0; k < 5; k++) balls.push([x0 + d * k * R0 * 1.25, y0 + Math.sin(k * 1.3) * R0 * 0.25, R0 * (1 - k * 0.14)]);
    g.strokeStyle = C("#6a3a14", 200); g.lineWidth = R0 * 0.32; g.beginPath(); g.moveTo(balls[4][0], balls[4][1]); g.quadraticCurveTo(balls[4][0] + d * R0 * 2, balls[4][1] + R0, balls[4][0] + d * R0 * 3.2, balls[4][1] - R0 * 0.3); g.stroke();
    g.strokeStyle = C("#e8bc6c", 235); g.lineWidth = R0 * 0.2; g.stroke();
    for (const [bx, by, br] of balls) { g.fillStyle = C("#e8bc6c", 240); g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.strokeStyle = C("#6a3a14", 200); g.lineWidth = 2.5; g.stroke();
      g.strokeStyle = C("#9a6224", 215); g.lineWidth = 2; g.beginPath(); g.arc(bx, by, br * 0.55, 0.5, 4.2); g.stroke(); } }
  const nf = 2 + Math.floor(r() * 2);
  for (let i = 0; i < nf; i++) { const cx = w * ((i + 0.5) / nf + (r() - 0.5) * 0.1), cy = h * (0.5 + (r() - 0.5) * 0.2), R0 = h * 0.2;
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + r(); g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath(); g.ellipse(R0 * 1.0, 0, R0 * 0.52, R0 * 0.22, 0, 0, 7); g.fillStyle = C("#4a9246", 215); g.fill(); g.strokeStyle = C("#1d421f", 170); g.lineWidth = 2; g.stroke();
      g.strokeStyle = C("#8cc46e", 230); g.lineWidth = 1.5; g.beginPath(); g.moveTo(R0 * 0.55, 0); g.lineTo(R0 * 1.45, 0); g.stroke(); g.restore(); }
    for (const [n, rr, c, v] of [[8, R0, "#cc3040", 235], [7, R0 * 0.72, "#ec7484", 245], [6, R0 * 0.46, "#fad0d4", 255]] as [number, number, string, number][]) for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rr; g.fillStyle = C(c, v); g.beginPath(); g.arc(cx + Math.cos(a) * rr * 0.5, cy + Math.sin(a) * rr * 0.5, rr * 0.42, 0, 7); g.fill(); g.strokeStyle = C("rgba(110,24,36,0.6)", 200); g.lineWidth = 1.5; g.stroke(); }
    g.fillStyle = C("#f2c440", 255); g.beginPath(); g.arc(cx, cy, R0 * 0.12, 0, 7); g.fill(); }
  if (r() < 0.75) { const cx = w * (0.15 + r() * 0.7), cy = h * 0.3, s = h * 0.16, d = r() < 0.5 ? 1 : -1;   // a crane in flight
    g.fillStyle = C("#f6f2e8", 255); g.strokeStyle = C("#3a2a20", 200); g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, cy, s, s * 0.3, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx - s * 0.4, cy); g.quadraticCurveTo(cx, cy - s * 1.3, cx + s * 0.9 * d, cy - s * 0.95); g.lineTo(cx + s * 0.3 * d, cy); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = C("#f6f2e8", 255); g.lineWidth = s * 0.14; g.beginPath(); g.moveTo(cx + s * d, cy); g.lineTo(cx + s * 1.6 * d, cy - s * 0.2); g.stroke();
    g.fillStyle = C("#d0202a", 255); g.beginPath(); g.arc(cx + s * 1.62 * d, cy - s * 0.24, s * 0.09, 0, 7); g.fill();
    g.strokeStyle = C("#1a1414", 150); g.lineWidth = s * 0.1; g.beginPath(); g.moveTo(cx - s * 0.6 * d, cy + s * 0.12); g.lineTo(cx - s * 1.3 * d, cy + s * 0.28); g.stroke(); }
  g.strokeStyle = C("#8a5a2e", 175); g.lineWidth = h * 0.08; g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08);
  g.strokeStyle = C("#e0ad58", 220); g.lineWidth = h * 0.015; g.strokeRect(h * 0.085, h * 0.085, w - h * 0.17, h - h * 0.17);
}

// ------------------------------------------------------------------ small things
/** tatami: rushes across the mat (fine lines), warp threads along it, cloth borders (heri) on the long sides */
export function tatami(g: G2, w: number, h: number, r: R, edge: "navy" | "white") {
  g.fillStyle = "#d8cb96"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) { const k = r(); g.fillStyle = k < 0.5 ? `rgba(244,230,165,${0.22 + 0.2 * r()})` : `rgba(118,98,46,${0.1 + 0.14 * r()})`; g.fillRect(0, y, w, 1.5); }
  g.fillStyle = "rgba(105,86,38,0.16)"; for (let x = 14; x < w; x += 16) g.fillRect(x, 0, 1, h);
  for (let i = 0; i < 6; i++) { const y = r() * h; g.fillStyle = `rgba(${r() < 0.5 ? "120,140,70" : "230,210,140"},0.07)`; g.fillRect(0, y, w, 30 + r() * 60); }
  const bw = 8;
  for (const x of [0, w - bw]) { g.fillStyle = edge === "navy" ? "#33402e" : "#ebe3d0"; g.fillRect(x, 0, bw, h);
    g.fillStyle = edge === "navy" ? "#a89a62" : "#2a2626"; for (let y = 6; y < h; y += 16) { g.beginPath(); g.moveTo(x + bw / 2, y - 4); g.lineTo(x + bw / 2 + 3, y); g.lineTo(x + bw / 2, y + 4); g.lineTo(x + bw / 2 - 3, y); g.fill(); } }
}
export function tatamiHeight(g: G2, w: number, h: number, r: R) {
  for (let y = 0; y < h; y += 3) { g.fillStyle = r() < 0.5 ? "#a8a8a8" : "#5a5a5a"; g.fillRect(0, y, w, 1.5); }
  g.fillStyle = "#303030"; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
}
/** shoji paper: warm white with faint fibres */
export function paper(g: G2, w: number, h: number, r: R) {
  g.fillStyle = "#f6efdf"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(190,175,150,0.25)"; g.lineWidth = 1; for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8 * r(), y + 6, x + 14 * (r() - 0.5), y + 14 * r()); g.stroke(); }
}
/** red silk with a small gold flower lattice (cushions) */
export function silk(g: G2, w: number, h: number, _r: R, base = "#b31e2c") {
  g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(240,190,80,0.75)";
  for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < w; x += 32) for (let k = 0; k < 4; k++) { const a = k * 1.57; g.beginPath(); g.ellipse(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.5, 2, a, 0, 7); g.fill(); }
}
/** kebiki-odoshi armour: rows of black lacquer plates under dense red lacing, white cross-knots on the bottom row */
export function lamellar(g: G2, w: number, h: number, r: R) {
  const rows = 4, rh = h / rows;
  for (let j = 0; j < rows; j++) { const y = j * rh;
    for (let x = 0; x < w; x += 6) { g.fillStyle = (x / 6) % 2 ? "#c42a30" : "#94161f"; g.fillRect(x, y, 6, rh); }
    g.fillStyle = "rgba(0,0,0,0.25)"; for (let x = 0; x < w; x += 24) g.fillRect(x, y, 2, rh);
    const pg = g.createLinearGradient(0, y, 0, y + rh * 0.24); pg.addColorStop(0, "#3a2c30"); pg.addColorStop(1, "#0f0a0c"); g.fillStyle = pg; g.fillRect(0, y, w, rh * 0.24);
    g.fillStyle = "#d8a640"; g.fillRect(0, y, w, 2); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, y + 3, w, 2);
    if (j === rows - 1) { g.strokeStyle = "#f0ece0"; g.lineWidth = 3; for (let x = 8; x < w; x += 24) { g.beginPath(); g.moveTo(x - 6, y + rh * 0.62); g.lineTo(x + 6, y + rh * 0.86); g.moveTo(x + 6, y + rh * 0.62); g.lineTo(x - 6, y + rh * 0.86); g.stroke(); } }
    void r;
  }
}
/** a crest (mitsudomoe, three commas) in gold on black lacquer */
export function crest(g: G2, w: number, h: number) {
  const cx = w / 2, cy = h / 2, R0 = w * 0.46;
  g.fillStyle = "#140c0e"; g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.fill(); g.strokeStyle = "#e2b04a"; g.lineWidth = w * 0.03; g.stroke();
  g.fillStyle = "#e8b84e"; g.strokeStyle = "#e8b84e"; g.lineCap = "round";
  for (let k = 0; k < 3; k++) { const a = (k * Math.PI * 2) / 3; const hx = cx + Math.cos(a) * R0 * 0.36, hy = cy + Math.sin(a) * R0 * 0.36;
    g.beginPath(); g.arc(hx, hy, R0 * 0.25, 0, 7); g.fill();
    for (let i = 0; i < 12; i++) { const t = i / 12, aa = a + 0.2 + t * 1.9, rr = R0 * (0.62 - 0.05 * t); g.lineWidth = R0 * 0.22 * (1 - t) + 1; g.beginPath(); g.moveTo(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr); g.lineTo(cx + Math.cos(aa + 0.16) * rr, cy + Math.sin(aa + 0.16) * rr); g.stroke(); } }
}
/** a lantern panel: warm paper with a gold frame and lattice (6 panels round a hexagonal lantern) */
export function lanternPaper(g: G2, w: number, h: number, panels: number, emissive: boolean) {
  g.fillStyle = emissive ? "#ffffff" : "#ffe2a8"; g.fillRect(0, 0, w, h);
  const pw = w / panels; g.strokeStyle = emissive ? "#000000" : "#8a6420";
  for (let i = 0; i < panels; i++) { const x = i * pw; g.lineWidth = 10; g.strokeRect(x + 5, 5, pw - 10, h - 10);
    g.lineWidth = 3; for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(x + (pw * k) / 3, 8); g.lineTo(x + (pw * k) / 3, h - 8); g.stroke(); g.beginPath(); g.moveTo(x + 8, (h * k) / 3); g.lineTo(x + pw - 8, (h * k) / 3); g.stroke(); } }
}
/** a soft round glow (additive sprites round lanterns and flames) */
export function glow(g: G2, w: number, h: number) {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.15, "rgba(255,255,255,0.55)"); gr.addColorStop(0.45, "rgba(255,255,255,0.14)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
/** a candle flame: white-yellow core, orange edge */
export function flame(g: G2, w: number, h: number) {
  const gr = g.createRadialGradient(w / 2, h * 0.68, 0, w / 2, h * 0.62, w * 0.5); gr.addColorStop(0, "rgba(255,255,235,1)"); gr.addColorStop(0.35, "rgba(255,214,120,0.95)"); gr.addColorStop(0.75, "rgba(255,130,40,0.5)"); gr.addColorStop(1, "rgba(255,90,20,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.quadraticCurveTo(w, h * 0.65, w / 2, h); g.quadraticCurveTo(0, h * 0.65, w / 2, 0); g.fill();
}

/** a gold six-petal nail cover (kugikakushi) on a transparent ground */
export function boss(g: G2, w: number, h: number) {
  const cx = w / 2, cy = h / 2, R0 = w * 0.46;
  g.lineWidth = w * 0.035; g.strokeStyle = "#5a3a10";
  for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; g.fillStyle = "#e2ae48"; g.beginPath(); g.ellipse(cx + Math.cos(a) * R0 * 0.5, cy + Math.sin(a) * R0 * 0.5, R0 * 0.5, R0 * 0.34, a, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = "#f6d27a"; g.beginPath(); g.arc(cx, cy, R0 * 0.42, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#b07a22"; g.beginPath(); g.arc(cx, cy, R0 * 0.16, 0, 7); g.fill();
}
/** a lowered bamboo blind (misu): fine slats, a brocade valance and side bindings, a dark fringe */
export function misu(g: G2, w: number, h: number) {
  g.fillStyle = "#cdb27a"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = "rgba(90,62,24,0.45)"; g.fillRect(0, y, w, 1); }
  g.fillStyle = "rgba(90,62,24,0.3)"; for (let x = 40; x < w; x += 80) g.fillRect(x, 0, 2, h);
  const vb = h * 0.26; g.fillStyle = "#2f6a4a"; g.fillRect(0, 0, w, vb); g.fillRect(0, 0, 20, h); g.fillRect(w - 20, 0, 20, h);
  g.fillStyle = "#e0b04a"; for (let x = 10; x < w; x += 28) { g.beginPath(); g.arc(x, vb / 2, vb * 0.18, 0, 7); g.fill(); } for (let y = vb; y < h; y += 22) { g.fillRect(6, y, 8, 8); g.fillRect(w - 14, y, 8, 8); }
  g.fillStyle = "#7a1a26"; g.fillRect(0, vb - 6, w, 6); g.fillStyle = "#3a2418"; g.fillRect(0, h - 8, w, 8);
}

/** the band of wall above the long beam (kokabe): gold leaf with a mist band and a pine bough or a pair of cranes */
export function kokabe(g: G2, w: number, h: number, r: R) {
  gold(g, w, h, r, Math.round(h / 9));
  cloud(g, r, w * (0.05 + r() * 0.3), h * (0.55 + r() * 0.2), w * (0.35 + r() * 0.2), h * 0.18);
  if (r() < 0.6) { const d = r() < 0.5 ? 1 : -1, x0 = d > 0 ? -w * 0.02 : w * 1.02, arm = wander(r, x0, h * (0.35 + r() * 0.3), d > 0 ? -0.1 : Math.PI + 0.1, w * (0.45 + r() * 0.25), 10, 0.3, 0);
    limb(g, r, arm, h * 0.07, h * 0.025);
    for (let i = 2; i < arm.length; i += 2) { const [x, y] = arm[i]; needles(g, r, x, y - h * 0.08, h * (0.5 + r() * 0.3), h * (0.2 + r() * 0.08)); } }
  else for (let k = 0; k < 2; k++) { const cx = w * (0.3 + k * 0.35 + (r() - 0.5) * 0.1), cy = h * (0.35 + k * 0.1), s = h * 0.16, d = k ? -1 : 1;
    g.fillStyle = "#f6f2e8"; g.strokeStyle = "#3a2a20"; g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, cy, s, s * 0.3, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx - s * 0.4, cy); g.quadraticCurveTo(cx, cy - s * 1.3, cx + s * 0.9 * d, cy - s * 0.95); g.lineTo(cx + s * 0.3 * d, cy); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#1a1414"; g.beginPath(); g.moveTo(cx + s * 0.55 * d, cy - s * 0.75); g.lineTo(cx + s * 0.9 * d, cy - s * 0.95); g.lineTo(cx + s * 0.5 * d, cy - s * 0.5); g.fill();
    g.strokeStyle = "#f6f2e8"; g.lineWidth = s * 0.14; g.beginPath(); g.moveTo(cx + s * d, cy); g.lineTo(cx + s * 1.6 * d, cy - s * 0.2); g.stroke();
    g.fillStyle = "#d0202a"; g.beginPath(); g.arc(cx + s * 1.62 * d, cy - s * 0.24, s * 0.09, 0, 7); g.fill();
    g.strokeStyle = "#1a1414"; g.lineWidth = s * 0.1; g.beginPath(); g.moveTo(cx - s * 0.6 * d, cy + s * 0.12); g.lineTo(cx - s * 1.3 * d, cy + s * 0.28); g.stroke(); }
}
