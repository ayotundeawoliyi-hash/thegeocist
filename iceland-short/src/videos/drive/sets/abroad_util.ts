// Shared helpers for the "abroad" postcards (India, Japan, Australia): sagging cables, bead garlands, sign painters,
// a burst-then-creep camera with roll, and small prop builders. Owned by the abroad set builder.
import * as THREE from "three";
import { ctex, fit, LAT, Batch, asphaltTex } from "../kit";
import { V3, Cam, bc, lerp, lerp3 } from "../core";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** a sagging cable from a to b as a thin tube (quadratic curve; the midpoint hangs `sag` metres low) */
export const cable = (a: THREE.Vector3, b: THREE.Vector3, sag: number, r = 0.014, seg = 14) => {
  const c = a.clone().lerp(b, 0.5); c.y -= sag * 2;
  return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, c, b), seg, r, 4, false);
};
/** n points along a sagging line from a to b (garlands, lantern strings, bunting) */
export const swag = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) => {
  const c = a.clone().lerp(b, 0.5); c.y -= sag * 2; const q = new THREE.QuadraticBezierCurve3(a, c, b), out: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) out.push(q.getPoint(n === 1 ? 0.5 : i / (n - 1))); return out;
};
/** triangle bunting flags hanging under a sagging string (one merged double-sided mesh, no ink) */
export const bunting = (p: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, sag: number, cols: string[], size = 0.32) => {
  const n = Math.max(3, Math.floor(a.distanceTo(b) / (size * 1.25))), pts = swag(a, b, sag, n + 1), pos: number[] = [], col: number[] = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) { const p0 = pts[i], p1 = pts[i + 1], m = p0.clone().lerp(p1, 0.5); m.y -= size * 1.1; c.set(cols[i % cols.length]).convertSRGBToLinear();
    pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, m.x, m.y, m.z); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 })); o.userData.noInk = true; o.castShadow = true; p.add(o); return o;
};
/** painted sign board: title + optional sub line, border, on a coloured ground */
export const signTex = (key: string, title: string, sub: string, bg: string, fg: string, o: { w?: number; h?: number; border?: string; sub2?: string; fam?: string; sh?: string } = {}) => {
  const W = o.w ?? 1024, H = o.h ?? 256;
  return ctex("ab_sign_" + key, W, H, (g, r) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,255,255,0.18)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.16)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = Math.max(8, H * 0.05); g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1); }
    g.textAlign = "center"; g.textBaseline = "middle"; const fam = o.fam ?? LAT;
    if (o.sh) { g.fillStyle = o.sh; fit(g, title, W / 2 + H * 0.025, (sub ? H * 0.4 : H * 0.52) + H * 0.025, sub ? H * 0.46 : H * 0.6, W * 0.9, fam, "900"); }
    g.fillStyle = fg; fit(g, title, W / 2, sub ? H * 0.4 : H * 0.52, sub ? H * 0.46 : H * 0.6, W * 0.9, fam, "900");
    if (sub) { g.fillStyle = fg; fit(g, sub, W / 2, H * 0.78, H * 0.2, W * 0.85, fam, "800"); }
    if (o.sub2) { g.font = `800 ${H * 0.12}px ${fam}`; g.textAlign = "right"; g.fillText(o.sub2, W - H * 0.12, H * 0.14); }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,30,20" : "255,255,255"},${0.03 + r() * 0.05})`; g.fillRect(r() * W, r() * H, 2 + r() * 10, 2 + r() * 6); }
  });
};
/** road strip texture (like kit roadTex) with LIGHT tyre tracks (the kit's 18 strips at 0.10 darken each lane ~60%):
 *  4 faint track strips, patched-tar rectangles, 3 faint cracks, oil drips at the lane centres, then the paint lines. */
export const abRoadTex = (key: string, lines: [number, number, string, number, number][], base = "#606168", texH = 2048) => ctex("ab_road_" + key, 512, texH, (g, r) => {
  const a = asphaltTex(base).image as HTMLCanvasElement; for (let y = 0; y < texH; y += 512) g.drawImage(a, 0, y);
  for (let i = 0; i < 4; i++) { g.fillStyle = "rgba(20,20,24,0.025)"; g.fillRect(512 * (0.2 + 0.1 * (i % 2)) + (r() - 0.5) * 16, 0, 28, texH); g.fillRect(512 * (0.7 - 0.1 * (i % 2)) + (r() - 0.5) * 16, 0, 28, texH); }
  for (let i = 0; i < 7; i++) { const w = 40 + r() * 120, h = 60 + r() * 220, x = 30 + r() * (452 - w), y = r() * (texH - h); g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x, y, w, h); g.strokeStyle = "rgba(20,20,24,0.16)"; g.lineWidth = 2; g.strokeRect(x, y, w, h); }
  for (let i = 0; i < 3; i++) { g.strokeStyle = "rgba(15,15,20,0.2)"; g.lineWidth = 1.4; g.beginPath(); let x = 40 + r() * 430, y = r() * texH; g.moveTo(x, y); for (let j = 0; j < 9; j++) { x += (r() - 0.5) * 40; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
  for (const u of [0.25, 0.75]) for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(18,16,20,${0.06 + r() * 0.08})`; g.beginPath(); g.ellipse(u * 512 + (r() - 0.5) * 30, r() * texH, 6 + r() * 16, 10 + r() * 30, 0, 0, 7); g.fill(); }
  for (const [u, w, col, dash, gap] of lines) { g.fillStyle = col; const x = u * 512 - (w * 512) / 2, ww = Math.max(3, w * 512);
    if (!dash) g.fillRect(x, 0, ww, texH); else for (let y = 0; y < texH; y += dash + gap) g.fillRect(x, y, ww, dash);
    g.fillStyle = "rgba(0,0,0,0.06)"; for (let i = 0; i < 400; i++) g.fillRect(x + r() * ww, r() * texH, 2, 2); }
});
/** camera: burst-then-creep from A to B with a roll change (Ricks beat), on absolute time [t0, t0 + dur] */
export const burst = (t0: number, dur: number, p0: V3, p1: V3, l0: V3, l1: V3, f0: number, f1: number, r0: number, r1: number) => (_u: number, t: number): Cam => {
  const k = bc((t - t0) / dur); return { pos: lerp3(p0, p1, k), look: lerp3(l0, l1, k), fov: lerp(f0, f1, k), roll: lerp(r0, r1, k) };
};
/** a batch helper that adds an axis-aligned box by min corner-free centre (cheap BoxGeometry, ink-able) */
const boxes = new Map<string, THREE.BoxGeometry>();
export const bx = (w: number, h: number, d: number) => { const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`; let g = boxes.get(k); if (!g) { g = new THREE.BoxGeometry(w, h, d); boxes.set(k, g); } return g; };
/** local-frame batch: adds geometry in a frame at (ox, oz) rotated by ry0 (facades facing the street) */
export class LB {
  constructor(public bt: Batch, public ox: number, public oz: number, public ry0: number, public oy = 0) {}
  add(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0, rz = 0, rx = 0, s = 1) {
    const c = Math.cos(this.ry0), sn = Math.sin(this.ry0);
    if (rx || rz) { const gg = g.clone(); gg.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); this.bt.add(gg, m, this.ox + x * c + z * sn, this.oy + y, this.oz - x * sn + z * c, this.ry0, 0, 0, s); return; }
    this.bt.add(g, m, this.ox + x * c + z * sn, this.oy + y, this.oz - x * sn + z * c, this.ry0 + ry, 0, 0, s);
  }
  pt(x: number, y: number, z: number) { const c = Math.cos(this.ry0), sn = Math.sin(this.ry0); return V(this.ox + x * c + z * sn, this.oy + y, this.oz - x * sn + z * c); }
}
/** a seated character card in a car (same rule as cars.ts seated(): head centre ~1.9*s above the card's feet) */
export const seatAct = (car: THREE.Object3D | null, k: string, s = 0.7, who: "driver" | "passenger" = "driver") => {
  if (!car) return null; const ud = car.userData, p = (who === "driver" ? ud.driverSeat : ud.passengerSeat) as THREE.Vector3 | undefined; if (!p) return null;
  const head = ud.eye ? (ud.eye as THREE.Vector3).y + 0.05 : p.y + 0.6;
  return { k, f: car, x: p.x - 0.05, y: head - 1.9 * s, z: p.z, s, shadow: false };
};
