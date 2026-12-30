// 2D effect sprites for the Japan short (stars, sparks, rings, BANG words, sweat drops, the ghost, the autopilot
// brain, the point-say-hear icons) and the live screens (speed dial, pocket watch, lab chart). Moved out of world.ts.
import * as THREE from "three";
import { FONT } from "../yahoo/logos";
import { V3, clamp01 } from "./story";

// ---------------- 2D effect sprites ----------------
export type Fx = { key: string; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void; px?: number; p: V3; size: number; rot?: number; op?: number; top?: boolean };
export class FxPool {
  root = new THREE.Group(); private cache = new Map<string, THREE.CanvasTexture>(); private meshes: THREE.Mesh[] = [];
  private tex(r: Fx) {
    let t = this.cache.get(r.key);
    if (!t) { const n = r.px ?? 256, c = document.createElement("canvas"); c.width = c.height = n; r.draw(c.getContext("2d")!, n, n); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.cache.set(r.key, t); }
    return t;
  }
  sync(reqs: Fx[], cam: THREE.Camera) {
    let i = 0;
    for (const r of reqs) {
      while (this.meshes.length <= i) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false })); m.frustumCulled = false; m.renderOrder = 6; this.root.add(m); this.meshes.push(m); }
      const m = this.meshes[i++], mat = m.material as THREE.MeshBasicMaterial; m.visible = true;
      mat.map = this.tex(r); mat.opacity = r.op ?? 1; mat.depthTest = !r.top; mat.needsUpdate = true;
      m.position.set(...r.p); m.quaternion.copy(cam.quaternion); m.rotateZ(r.rot ?? 0); m.scale.setScalar(r.size);
    }
    for (; i < this.meshes.length; i++) this.meshes[i].visible = false;
  }
}
export const star = (col = "#ffd23a") => (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? w * 0.2 : w * 0.46; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = w * 0.05; g.strokeStyle = "#7a4a08"; g.stroke(); };
export const spark = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); const gr = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.25, "rgba(255,230,150,0.6)"); gr.addColorStop(1, "rgba(255,200,100,0)"); g.fillStyle = gr; g.fillRect(-w / 2, -w / 2, w, w);
  g.fillStyle = "#fffbe6"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? w * 0.06 : w * 0.42; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); };
export const ring = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.strokeStyle = "#ffffff"; g.lineCap = "round"; g.lineWidth = w * 0.06; for (const r of [0.2, 0.32, 0.44]) { g.beginPath(); g.arc(0, 0, w * r, -0.6, 0.6); g.stroke(); g.beginPath(); g.arc(0, 0, w * r, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); } };
export const bang = (txt: string, col: string) => (g: CanvasRenderingContext2D, w: number) => { g.font = FONT(900, w * (txt.length > 4 ? 0.26 : 0.5)); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = w * 0.07; g.strokeStyle = "#16161c"; g.strokeText(txt, w / 2, w / 2); g.fillStyle = col; g.fillText(txt, w / 2, w / 2); };
export const puff = (g: CanvasRenderingContext2D, w: number) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.6, "rgba(245,245,245,0.6)"); gr.addColorStop(1, "rgba(240,240,240,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); };
export const mote = (g: CanvasRenderingContext2D, w: number) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,240,210,0.9)"); gr.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); };

/** a cartoon steam cloud: four big soft lobes, white with a grey underside and an ink outline */
export const steam = (g: CanvasRenderingContext2D, w: number) => {
  const L: [number, number, number][] = [[0.36, 0.58, 0.2], [0.56, 0.5, 0.24], [0.5, 0.33, 0.19], [0.7, 0.64, 0.17]];
  const shape = (grow: number) => { g.beginPath(); for (const [x, y, r] of L) { g.moveTo(w * (x + r) + grow, w * y); g.arc(w * x, w * y, w * r + grow, 0, Math.PI * 2); } };
  g.fillStyle = "#24242c"; shape(w * 0.035); g.fill();
  const gr = g.createLinearGradient(0, w * 0.15, 0, w * 0.85); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.6, "#f1f1f4"); gr.addColorStop(1, "#c9c9d3");
  g.fillStyle = gr; shape(0); g.fill();
};
/** a red cross and a green tick (the lab test): thick strokes with an ink outline */
export const mark = (ok: boolean) => (g: CanvasRenderingContext2D, w: number) => {
  const path = () => { g.beginPath(); if (ok) { g.moveTo(w * 0.2, w * 0.52); g.lineTo(w * 0.42, w * 0.74); g.lineTo(w * 0.8, w * 0.28); } else { g.moveTo(w * 0.24, w * 0.24); g.lineTo(w * 0.76, w * 0.76); g.moveTo(w * 0.76, w * 0.24); g.lineTo(w * 0.24, w * 0.76); } };
  g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = "#16161c"; g.lineWidth = w * 0.2; path(); g.stroke();
  g.strokeStyle = ok ? "#3fd36b" : "#ff4a4a"; g.lineWidth = w * 0.12; path(); g.stroke();
};
export const sweat = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.beginPath(); g.moveTo(0, -w * 0.4); g.bezierCurveTo(w * 0.28, -w * 0.05, w * 0.3, w * 0.38, 0, w * 0.4); g.bezierCurveTo(-w * 0.3, w * 0.38, -w * 0.28, -w * 0.05, 0, -w * 0.4); g.fillStyle = "#8fd3ff"; g.fill(); g.lineWidth = w * 0.06; g.strokeStyle = "#16161c"; g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(-w * 0.08, w * 0.12, w * 0.05, w * 0.1, 0.3, 0, 7); g.fill(); };
export const ghost = (g: CanvasRenderingContext2D, w: number) => { g.translate(w / 2, w / 2); g.beginPath(); g.moveTo(-w * 0.3, w * 0.38); g.lineTo(-w * 0.3, -w * 0.05); g.arc(0, -w * 0.05, w * 0.3, Math.PI, 0); g.lineTo(w * 0.3, w * 0.38);
  for (let i = 0; i < 4; i++) g.quadraticCurveTo(w * (0.3 - 0.15 * i - 0.075), w * (i % 2 ? 0.46 : 0.3), w * (0.3 - 0.15 * (i + 1)), w * 0.38); g.closePath(); g.fillStyle = "#f6f8ff"; g.fill(); g.lineWidth = w * 0.04; g.strokeStyle = "#16161c"; g.stroke();
  g.fillStyle = "#16161c"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * w * 0.1, -w * 0.06, w * 0.045, w * 0.07, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(0, w * 0.1, w * 0.06, w * 0.08, 0, 0, 7); g.fill(); };
/** the brain: a cartoon brain with two folded halves, a train driver's cap and a face; asleep (closed eyes, Zzz) or wide awake */
export const brain = (awake: boolean) => (g: CanvasRenderingContext2D, w: number) => {
  const S = w / 512; g.scale(S, S);
  const INK = "#16161c", cx = 256, cy = 290;
  // the two halves: each a union of round lobes around an oval core, so the outline gets the cauliflower bumps and a notch on top
  const lobes: [number, number, number][] = [], cores: [number, number, number, number][] = [];
  for (const s of [-1, 1]) {
    const hx = cx + s * 84, hy = cy, ax = 104, ay = 124;
    cores.push([hx, hy, ax - 30, ay - 28]);
    const N = 9;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + (s > 0 ? 0.2 : -0.2), r = 50 + 4 * Math.sin(i * 2.7 + (s > 0 ? 1.3 : 0));
      lobes.push([hx + Math.cos(a) * (ax - r * 0.78) * s, hy + Math.sin(a) * (ay - r * 0.8), r]);
    }
  }
  const shape = (grow: number) => { g.beginPath(); for (const [x, y, r] of lobes) { g.moveTo(x + r + grow, y); g.arc(x, y, r + grow, 0, Math.PI * 2); } for (const [x, y, rx, ry] of cores) { g.moveTo(x + rx + grow, y); g.ellipse(x, y, rx + grow, ry + grow, 0, 0, Math.PI * 2); } };
  // awake: a warm glow behind it
  if (awake) { const gl = g.createRadialGradient(cx, cy, 60, cx, cy, 250); gl.addColorStop(0, "rgba(255,236,140,0.75)"); gl.addColorStop(0.6, "rgba(255,214,90,0.28)"); gl.addColorStop(1, "rgba(255,214,90,0)"); g.fillStyle = gl; g.fillRect(0, 0, 512, 512); }
  // ink outline, then the pink body
  g.fillStyle = INK; shape(11); g.fill();
  const body = g.createRadialGradient(cx - 70, cy - 90, 20, cx, cy + 10, 230);
  if (awake) { body.addColorStop(0, "#ffd9e6"); body.addColorStop(0.45, "#ffa6c6"); body.addColorStop(1, "#e2689a"); }
  else { body.addColorStop(0, "#f6cbd9"); body.addColorStop(0.45, "#e9a0b9"); body.addColorStop(1, "#c46d8f"); }
  g.fillStyle = body; shape(0); g.fill();
  g.save(); shape(0); g.clip();
  // one soft light from the upper left (no per-lobe shading: small round patches read as holes)
  // underside in shade
  const low = g.createLinearGradient(0, cy + 20, 0, cy + 140); low.addColorStop(0, "rgba(120,30,70,0)"); low.addColorStop(1, "rgba(120,30,70,0.38)"); g.fillStyle = low; g.fillRect(0, cy + 20, 512, 200);
  // the folds (gyri): a dark groove with a light ridge beside it; kept off the face
  const folds: number[][] = [
    [96, 250, 120, 200, 180, 188, 214, 212],
    [86, 318, 116, 300, 140, 300, 156, 318],
    [104, 380, 126, 362, 150, 366, 164, 386],
  ];
  const groove = (pts: number[], dx: number, dy: number, col: string, lw: number) => {
    g.beginPath(); g.moveTo(pts[0] + dx, pts[1] + dy);
    for (let i = 2; i + 5 < pts.length; i += 6) g.bezierCurveTo(pts[i] + dx, pts[i + 1] + dy, pts[i + 2] + dx, pts[i + 3] + dy, pts[i + 4] + dx, pts[i + 5] + dy);
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.lineJoin = "round"; g.stroke();
  };
  for (const s of [-1, 1]) {
    g.save(); if (s > 0) { g.translate(512, 0); g.scale(-1, 1); g.translate(0, 6); }
    for (const f of folds) groove(f, 0, 0, awake ? "rgba(200,70,120,0.32)" : "rgba(160,70,105,0.3)", 7);
    g.restore();
  }
  // a shine on the upper left of each half
  g.fillStyle = "rgba(255,255,255,0.55)";
  for (const [x, y, rx, ry, a] of [[150, 200, 30, 12, -0.5], [344, 196, 20, 9, -0.35]] as number[][]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); g.fill(); }
  g.restore();
  // the deep groove between the halves (seen above the face)
  g.strokeStyle = INK; g.lineWidth = 8; g.lineCap = "round";
  g.beginPath(); g.moveTo(cx, 168); g.bezierCurveTo(cx - 8, 188, cx + 8, 204, cx - 2, 224); g.bezierCurveTo(cx - 8, 236, cx + 4, 246, cx, 256); g.stroke();
  // face
  const ey = cy + 18, ex = 48;
  g.fillStyle = awake ? "rgba(255,92,140,0.55)" : "rgba(220,90,130,0.35)";
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 86, ey + 40, 22, 12, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = "round";
  if (awake) {
    for (const s of [-1, 1]) {
      g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(cx + s * ex, ey, 31, 37, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 7; g.stroke();
      g.fillStyle = INK; g.beginPath(); g.ellipse(cx + s * ex + s * 3, ey + 4, 15, 19, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(cx + s * ex + s * 3 - 5, ey - 4, 5.5, 0, Math.PI * 2); g.fill();
      g.lineWidth = 9; g.beginPath(); g.moveTo(cx + s * (ex - 28), ey - 52); g.quadraticCurveTo(cx + s * ex, ey - 68, cx + s * (ex + 28), ey - 56); g.stroke();
    }
    // a big open smile, solid black
    g.fillStyle = INK; g.beginPath(); g.moveTo(cx - 40, ey + 46); g.quadraticCurveTo(cx, ey + 54, cx + 40, ey + 46); g.quadraticCurveTo(cx + 34, ey + 96, cx, ey + 98); g.quadraticCurveTo(cx - 34, ey + 96, cx - 40, ey + 46); g.closePath(); g.fill();
    // little pop lines at the sides
    g.strokeStyle = INK; g.lineWidth = 8;
    for (const s of [-1, 1]) for (const [a, r0, r1] of [[-0.55, 214, 244], [-0.2, 218, 244], [0.15, 214, 240]] as number[][]) { const aa = s > 0 ? a : Math.PI - a; g.beginPath(); g.moveTo(cx + Math.cos(aa) * r0, cy + Math.sin(aa) * r0 * 0.8); g.lineTo(cx + Math.cos(aa) * r1, cy + Math.sin(aa) * r1 * 0.8); g.stroke(); }
  } else {
    for (const s of [-1, 1]) {
      g.lineWidth = 8; g.beginPath(); g.arc(cx + s * ex, ey - 6, 24, 0.25, Math.PI - 0.25); g.stroke();
      g.lineWidth = 8; g.beginPath(); g.moveTo(cx + s * (ex - 26), ey - 40); g.lineTo(cx + s * (ex + 26), ey - 36); g.stroke();
    }
    // a small open sleepy mouth and a bit of drool
    g.fillStyle = INK; g.beginPath(); g.ellipse(cx + 4, ey + 58, 14, 11, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#bfe6ff"; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + 16, ey + 62); g.quadraticCurveTo(cx + 26, ey + 84, cx + 18, ey + 92); g.quadraticCurveTo(cx + 9, ey + 86, cx + 16, ey + 62); g.fill(); g.stroke();
    // Zzz
    g.font = FONT(900, 64); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    for (const [x, y, sz] of [[404, 150, 64], [446, 100, 48], [478, 62, 36]] as number[][]) { g.font = FONT(900, sz); g.lineWidth = sz * 0.2; g.strokeStyle = INK; g.strokeText("Z", x, y); g.fillStyle = "#ffffff"; g.fillText("Z", x, y); }
  }
  // the train driver's cap, tipped a little (over the eyes when asleep)
  g.save(); g.translate(cx - 8, awake ? 156 : 170); g.rotate(awake ? -0.14 : 0.1);
  g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.moveTo(-78, 20); g.lineTo(-96, -34); g.quadraticCurveTo(-100, -62, -60, -66); g.quadraticCurveTo(0, -78, 60, -66); g.quadraticCurveTo(100, -62, 96, -34); g.lineTo(78, 20); g.closePath();
  const cg = g.createLinearGradient(-90, -70, 80, 20); cg.addColorStop(0, "#3a4f86"); cg.addColorStop(1, "#18224a"); g.fillStyle = cg; g.fill(); g.stroke();
  g.fillStyle = "#0f1330"; g.fillRect(-82, 0, 164, 20); g.strokeRect(-82, 0, 164, 20);
  g.strokeStyle = "#e3b84a"; g.lineWidth = 4; g.beginPath(); g.moveTo(-80, 10); g.lineTo(80, 10); g.stroke();
  // badge: gold wings with a wheel
  g.fillStyle = "#f0c44c"; g.strokeStyle = INK; g.lineWidth = 4;
  g.beginPath(); g.moveTo(-34, -24); g.quadraticCurveTo(-16, -40, 0, -28); g.quadraticCurveTo(16, -40, 34, -24); g.quadraticCurveTo(16, -14, 0, -18); g.quadraticCurveTo(-16, -14, -34, -24); g.fill(); g.stroke();
  g.beginPath(); g.arc(0, -24, 10, 0, Math.PI * 2); g.fill(); g.stroke();
  // shiny black peak
  g.fillStyle = "#121216"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(-84, 18); g.quadraticCurveTo(0, 62, 84, 18); g.quadraticCurveTo(0, 30, -84, 18); g.fill(); g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 4; g.beginPath(); g.moveTo(-50, 30); g.quadraticCurveTo(-10, 44, 30, 36); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.ellipse(-46, -46, 30, 10, -0.2, 0, Math.PI * 2); g.fill();
  g.restore();
};
/** a round badge with an icon: eye, hand, mouth, ear; ok = a green ring and tick */
export const icon = (kind: string, ok: boolean) => (g: CanvasRenderingContext2D, w: number) => {
  g.translate(w / 2, w / 2); const R = w * 0.4;
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = w * 0.06; g.strokeStyle = ok ? "#2fbf5a" : "#16161c"; g.stroke();
  g.strokeStyle = "#16161c"; g.fillStyle = "#16161c"; g.lineWidth = w * 0.045; g.lineCap = "round"; g.lineJoin = "round";
  if (kind === "eye") { g.beginPath(); g.moveTo(-R * 0.65, 0); g.quadraticCurveTo(0, -R * 0.6, R * 0.65, 0); g.quadraticCurveTo(0, R * 0.6, -R * 0.65, 0); g.stroke(); g.beginPath(); g.arc(0, 0, R * 0.2, 0, 7); g.fill(); }
  if (kind === "hand") { g.beginPath(); g.moveTo(-R * 0.5, R * 0.1); g.lineTo(R * 0.55, R * 0.1); g.stroke(); g.beginPath(); g.roundRect(-R * 0.55, -R * 0.05, R * 0.6, R * 0.5, R * 0.15); g.fillStyle = "#f4f1ea"; g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, R * 0.08); g.lineTo(R * 0.6, R * 0.08); g.lineWidth = w * 0.07; g.stroke(); }
  if (kind === "mouth") { g.beginPath(); g.ellipse(0, R * 0.05, R * 0.45, R * 0.32, 0, 0, 7); g.fillStyle = "#7a1a2a"; g.fill(); g.stroke(); g.fillStyle = "#ff7a8a"; g.beginPath(); g.ellipse(0, R * 0.22, R * 0.22, R * 0.1, 0, 0, 7); g.fill(); }
  if (kind === "ear") { g.beginPath(); g.moveTo(-R * 0.2, R * 0.5); g.bezierCurveTo(-R * 0.7, -R * 0.1, -R * 0.1, -R * 0.8, R * 0.35, -R * 0.4); g.bezierCurveTo(R * 0.6, -R * 0.1, R * 0.2, R * 0.1, R * 0.1, R * 0.3); g.stroke(); g.beginPath(); g.arc(0, -R * 0.15, R * 0.15, 3.5, 6); g.stroke(); }
  if (ok) { g.translate(R * 0.62, R * 0.62); g.beginPath(); g.arc(0, 0, R * 0.36, 0, 7); g.fillStyle = "#2fbf5a"; g.fill(); g.lineWidth = w * 0.04; g.strokeStyle = "#16161c"; g.stroke(); g.strokeStyle = "#ffffff"; g.lineWidth = w * 0.06; g.beginPath(); g.moveTo(-R * 0.16, 0); g.lineTo(-R * 0.02, R * 0.14); g.lineTo(R * 0.2, -R * 0.14); g.stroke(); }
};


export function dialDraw(g: CanvasRenderingContext2D, w: number, h: number, v: number) {
  const cx = w / 2, cy = h / 2, R = w * 0.46;
  g.fillStyle = "#f8f6ef"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  const ang = (s: number) => Math.PI * 0.75 + (s / 120) * Math.PI * 1.5;
  g.strokeStyle = "#e23d3d"; g.lineWidth = 18; g.beginPath(); g.arc(cx, cy, R * 0.86, ang(95), ang(120)); g.stroke();
  g.strokeStyle = "#16161c"; g.fillStyle = "#16161c";
  for (let s = 0; s <= 120; s += 5) { const a = ang(s), l = s % 20 === 0 ? 34 : 16; g.lineWidth = s % 20 === 0 ? 7 : 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6)); g.lineTo(cx + Math.cos(a) * (R - 6 - l), cy + Math.sin(a) * (R - 6 - l)); g.stroke();
    if (s % 20 === 0) { g.font = FONT(900, s === 60 ? 58 : 44); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = s === 60 ? "#e23d3d" : "#16161c"; g.fillText(String(s), cx + Math.cos(a) * (R - 82), cy + Math.sin(a) * (R - 82)); } }
  g.font = FONT(800, 30); g.fillStyle = "#5a6270"; g.textAlign = "center"; g.fillText("km/h", cx, cy + R * 0.42);
  const a = ang(v); g.strokeStyle = "#ff6a1a"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(cx - Math.cos(a) * 30, cy - Math.sin(a) * 30); g.lineTo(cx + Math.cos(a) * (R - 40), cy + Math.sin(a) * (R - 40)); g.stroke();
  g.fillStyle = "#16161c"; g.beginPath(); g.arc(cx, cy, 22, 0, 7); g.fill();
}
export function watchDraw(g: CanvasRenderingContext2D, w: number, h: number, sec: number) {
  const cx = w / 2, cy = h / 2, R = w * 0.48;
  g.fillStyle = "#fbf4dc"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.fillStyle = "#16161c"; g.font = FONT(800, 30); g.textAlign = "center"; g.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; g.fillText(String(i), cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); }
  const hand = (a: number, l: number, wd: number, c: string) => { g.strokeStyle = c; g.lineWidth = wd; g.lineCap = "round"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - Math.PI / 2) * l, cy + Math.sin(a - Math.PI / 2) * l); g.stroke(); };
  hand(((8 + sec / 3600) / 12) * Math.PI * 2, R * 0.45, 9, "#16161c"); hand((sec / 3600) * Math.PI * 2, R * 0.68, 6, "#16161c"); hand((sec / 60) * Math.PI * 2, R * 0.72, 3, "#e23d3d");
  g.fillStyle = "#16161c"; g.beginPath(); g.arc(cx, cy, 7, 0, 7); g.fill();
}
export function nameDraw(g: CanvasRenderingContext2D, w: number, h: number, name: string) {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "#2fae5a"; g.fillRect(0, h * 0.72, w, h * 0.12);
  g.font = FONT(900, 120); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#16161c"; g.fillText(name, w / 2, h * 0.38);
  g.font = FONT(800, 34); g.fillStyle = "#4a5260"; g.textAlign = "left"; g.fillText("< UENO", 24, h * 0.93); g.textAlign = "right"; g.fillText("KANDA >", w - 24, h * 0.93);
}
export function boardDraw(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#0b0d12"; g.fillRect(0, 0, w, h); g.font = FONT(800, 34); g.textBaseline = "middle";
  const rows = [["08:00", "LOCAL", "#3ad06b"], ["08:04", "RAPID", "#ff8a3a"], ["08:07", "LOCAL", "#3ad06b"]];
  rows.forEach((r, i) => { const y = 50 + i * 75; g.textAlign = "left"; g.fillStyle = "#ffb03a"; g.fillText(r[0], 24, y); g.fillStyle = r[2]; g.fillText(r[1], 180, y); g.fillStyle = "#f4f1ea"; g.fillText("SAKURA", 330, y); });
}
export function chartDraw(g: CanvasRenderingContext2D, w: number, h: number, k0: number, k: number) {
  g.fillStyle = "#f8fafc"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c8d0d8"; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(80, 90 + i * 120); g.lineTo(w - 40, 90 + i * 120); g.stroke(); }
  g.font = FONT(900, 64); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#16161c"; g.fillText("MISTAKES", w / 2, 60);
  const base = h - 110, full = base - 140, bh = (v: number) => full * v;
  const v1 = k0, v2 = k0 * (1 - 0.85 * k);
  g.fillStyle = "#e23d3d"; g.fillRect(200, base - bh(v1), 230, bh(v1)); g.fillStyle = k > 0 ? "#2fbf5a" : "#e23d3d"; g.fillRect(600, base - bh(v2), 230, bh(v2));
  g.strokeStyle = "#16161c"; g.lineWidth = 6; g.strokeRect(200, base - bh(v1), 230, bh(v1)); g.strokeRect(600, base - bh(v2), 230, bh(v2));
  g.font = FONT(800, 44); g.fillStyle = "#3a4250"; g.fillText("JUST LOOK", 315, base + 50); g.fillText("POINT + CALL", 715, base + 50);
  if (k > 0.3) { g.save(); g.globalAlpha = clamp01((k - 0.3) / 0.3); g.font = FONT(900, 120); g.fillStyle = "#2fbf5a"; g.strokeStyle = "#16161c"; g.lineWidth = 10; g.strokeText("-85%", 715, base - bh(v2) - 110); g.fillText("-85%", 715, base - bh(v2) - 110); g.restore(); }
}
