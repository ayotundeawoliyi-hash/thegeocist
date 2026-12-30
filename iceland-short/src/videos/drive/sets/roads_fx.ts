// Extra helpers for the "roads" sets: the whip / fly-through camera move (no hard cuts), soft road-wear decals,
// zebra crossing + LOOK RIGHT paint, bus-stop box, manholes, Belisha beacons, tyre smoke and skid marks, light streaks.
import * as THREE from "three";
import { V3, lerp, lerp3, ease, ease5, cl } from "../core";
import { ctex, fit, LAT, std, lit, metal } from "../kit";
import { TAU } from "./roads_kit";

// ---------------- the whip move: fly between two camera poses while the view swings round (in, through glass, out) ----------------
export type Pose4 = { p: V3; l: V3; f: number; r: number };
/** pos eases A->B; the view direction swings from A's to B's (shortest way round). late = the swing happens in the
 *  second half (flying INTO the car then turning), else in the first half (turning inside, then flying OUT). */
export function whip(t: number, t0: number, t1: number, A: Pose4, B: Pose4, late: boolean): Pose4 {
  const u = cl((t - t0) / (t1 - t0)), k = ease5(u), p = lerp3(A.p, B.p, k);
  const dA = [A.l[0] - A.p[0], A.l[1] - A.p[1], A.l[2] - A.p[2]], dB = [B.l[0] - B.p[0], B.l[1] - B.p[1], B.l[2] - B.p[2]];
  const yA = Math.atan2(dA[2], dA[0]), yB = Math.atan2(dB[2], dB[0]), pA = Math.atan2(dA[1], Math.hypot(dA[0], dA[2])), pB = Math.atan2(dB[1], Math.hypot(dB[0], dB[2]));
  let dy = yB - yA; dy = ((dy % TAU) + TAU * 1.5) % TAU - Math.PI;
  const rk = late ? ease(cl((u - 0.38) / 0.62)) : ease(cl(u / 0.62));
  const y = yA + dy * rk, pt = lerp(pA, pB, rk), L = lerp(Math.hypot(dA[0], dA[1], dA[2]), Math.hypot(dB[0], dB[1], dB[2]), rk);
  return { p, l: [p[0] + Math.cos(pt) * Math.cos(y) * L, p[1] + Math.sin(pt) * L, p[2] + Math.cos(pt) * Math.sin(y) * L], f: lerp(A.f, B.f, k), r: lerp(A.r, B.r, k) };
}

// ---------------- painted textures ----------------
/** soft road wear: tar seams, crack lines and patched rectangles (transparent, faint) */
export const wearTex = (seed: number) => ctex("rd_wear" + seed, 512, 512, (g, r) => {
  g.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(28,28,34,${0.14 + r() * 0.08})`; const w = 60 + r() * 120, h = 40 + r() * 90; g.fillRect(r() * (512 - w), r() * (512 - h), w, h); }
  for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(14,14,18,${0.32 + r() * 0.15})`; g.lineWidth = 2 + r() * 2.5; g.lineCap = "round"; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y);
    for (let j = 0; j < 9; j++) { x += (r() - 0.5) * 90; y += (r() - 0.2) * 60; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 2; i++) { g.strokeStyle = "rgba(18,18,22,0.28)"; g.lineWidth = 7; g.beginPath(); const y = r() * 512; g.moveTo(0, y); g.bezierCurveTo(170, y + (r() - 0.5) * 30, 340, y + (r() - 0.5) * 30, 512, y + (r() - 0.5) * 20); g.stroke(); }
});
export const softDecal = (t: THREE.Texture, opacity = 1) => { const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); m.userData.noInk = true; return m; };
/** round cast-iron manhole cover */
export const manholeTex = () => ctex("rd_manhole", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.fillStyle = "#3b3c40"; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill(); g.fillStyle = "#55565c"; g.beginPath(); g.arc(128, 128, 108, 0, TAU); g.fill();
  g.strokeStyle = "#2c2d31"; g.lineWidth = 7; for (let i = -100; i <= 100; i += 22) { g.beginPath(); g.moveTo(128 + i, 30); g.lineTo(128 + i, 226); g.stroke(); g.beginPath(); g.moveTo(30, 128 + i); g.lineTo(226, 128 + i); g.stroke(); }
  g.fillStyle = "#3b3c40"; g.beginPath(); g.arc(128, 128, 30, 0, TAU); g.fill(); g.fillStyle = "#77787e"; g.font = `900 24px ${LAT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("W", 128, 129);
});
/** LOOK RIGHT painted at the kerb end of a crossing */
export const lookRightTex = () => ctex("rd_lookright", 1024, 256, (g) => {
  g.clearRect(0, 0, 1024, 256); g.fillStyle = "#f4f4ee"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "LOOK RIGHT", 430, 132, 190, 760, LAT, "900");
  g.beginPath(); g.moveTo(830, 92); g.lineTo(930, 92); g.lineTo(930, 44); g.lineTo(1012, 130); g.lineTo(930, 214); g.lineTo(930, 168); g.lineTo(830, 168); g.closePath(); g.fill();
});
export const busStopTex = () => ctex("rd_busstop2", 512, 1024, (g) => {
  g.clearRect(0, 0, 512, 1024); g.fillStyle = "#f2c531"; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(256, 512); g.scale(1, 3.4);
  fit(g, "BUS STOP", 0, 0, 120, 490, LAT, "900"); g.restore();
});
export const softPuffTex = () => ctex("rd_puff", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.5, "rgba(245,242,250,0.55)"); gr.addColorStop(1, "rgba(240,236,246,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
/** additive light pool (radial) */
export const poolTex = (rgb: string) => ctex("rd_pool2" + rgb, 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.45, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
/** light streak: bright head (v = 1) fading to a clear tail (v = 0) */
export const streakTex = () => ctex("rd_streak", 16, 256, (g) => { const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.75, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,1)"); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); });
/** a thin crossed-ribbon streak geometry 1 m long along -z (head at -z) */
export const streakGeo = (w = 0.05, h = 0.04) => {
  const a = new THREE.PlaneGeometry(w, 1).rotateX(-Math.PI / 2), b = new THREE.PlaneGeometry(h, 1).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2);
  const g = new THREE.BufferGeometry(); const pa = [...(a.toNonIndexed().attributes.position.array as Float32Array), ...(b.toNonIndexed().attributes.position.array as Float32Array)];
  const ua = [...(a.toNonIndexed().attributes.uv.array as Float32Array), ...(b.toNonIndexed().attributes.uv.array as Float32Array)];
  g.setAttribute("position", new THREE.Float32BufferAttribute(pa, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(ua, 2)); return g;
};

// ---------------- Belisha beacon (black/white pole, amber globe) ----------------
export function belisha(p: THREE.Object3D, x: number, z: number, y0: number, globes: THREE.Mesh[]) {
  const blk = std("#18181c", 0.4), wht = std("#f4f4f0", 0.4);
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 12), i % 2 ? blk : wht); m.position.set(x, y0 + 0.15 + i * 0.3, z); m.castShadow = true; p.add(m); }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), metal("#2a2c30", 0.4)); cap.position.set(x, y0 + 2.43, z); p.add(cap);
  const gl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), lit("#ffae2a", 1.8)); gl.position.set(x, y0 + 2.66, z); gl.userData.noInk = true; p.add(gl); globes.push(gl);
}
