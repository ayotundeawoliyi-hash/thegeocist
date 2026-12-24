// set module "sky": a German twin-engine night bomber (Gotha-style biplane in night lozenge camouflage, pusher props,
// a pilot in the open cockpit) over a moonlit painted map of the Seine (the same geography as the HQ map: river.ts).
// The river is a glossy silver ribbon that catches the moon; the real Paris and the decoy are clouds of light points
// that switch on/off (blackout wave, decoy pop-on, a light "train" chase, red furnace flicker); bombs drop and burst.
import * as THREE from "three";
import { SetModule, V3, Cam, ck, cl, lerp, lerp3, ease, pp } from "../core";
import type { Act } from "../cast";
import { B, cyl, mesh, std, stdMap, ctex, rng, LAT } from "../wwkit";
import { river, riverPts, PARIS, DECOY, RAILS, TOWNS, UV } from "../river";
import { sticker, channelTex, panel } from "../../drive/kit";

const T = 5000;                                    // the map is T x T metres
const W = (u: number, v: number, y = 0): V3 => [(u - 0.5) * T, y, (v - 0.5) * T];
const ALT = 350, G = 414, VEL = 30;                // bomber altitude, cartoon bomb gravity, bomber speed

// ---------------- textures ----------------
const groundTex = () => ctex("fp_night_ground", 4096, 4096, (g, r) => {
  const S = 4096, X = (u: number) => u * S;
  g.fillStyle = "#2a2f3a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) { g.save(); g.translate(r() * S, r() * S); g.rotate((r() - 0.5) * 0.6); g.fillStyle = ["#30363f", "#262b35", "#343a44", "#2b303a", "#363a3e"][i % 5]; g.fillRect(-60, -40, 60 + r() * 140, 40 + r() * 90); g.restore(); }
  for (let i = 0; i < 90; i++) { const cx = r() * S, cy = r() * S, n = 20 + Math.floor(r() * 30); g.fillStyle = "#1c2028"; for (let k = 0; k < n; k++) { g.beginPath(); g.arc(cx + (r() - 0.5) * 260, cy + (r() - 0.5) * 180, 10 + r() * 18, 0, 7); g.fill(); } }
  g.strokeStyle = "rgba(90,104,130,0.45)"; g.lineWidth = 3; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(r() * S, r() * S); g.quadraticCurveTo(r() * S, r() * S, r() * S, r() * S); g.stroke(); }
  // city blocks (visible under the moon even when blacked out)
  const city = ([u, v]: UV, rad: number, n: number) => { for (let i = 0; i < n; i++) { const a = r() * 7, d = Math.sqrt(r()) * rad; g.fillStyle = ["#3a4660", "#444f68", "#323d55"][i % 3]; g.fillRect(X(u + Math.cos(a) * d), X(v + Math.sin(a) * d * 1.1), 8 + r() * 14, 8 + r() * 14); } };
  city(PARIS, 0.085, 2600); city(DECOY, 0.055, 700); for (const [u, v, s] of TOWNS) city([u, v], s, 160);
  // rails
  g.strokeStyle = "#5a6478"; g.lineWidth = 5; for (const rl of RAILS) { g.beginPath(); rl.forEach(([u, v], i) => (i ? g.lineTo(X(u), X(v)) : g.moveTo(X(u), X(v)))); g.stroke(); }
  // river bank shading (the glossy ribbon sits on top)
  g.strokeStyle = "#1e2533"; g.lineWidth = 110; g.lineJoin = g.lineCap = "round"; g.beginPath(); riverPts(900).forEach(([u, v], i) => (i ? g.lineTo(X(u), X(v)) : g.moveTo(X(u), X(v)))); g.stroke();
});
const lozengeTex = () => ctex("fp_lozenge", 512, 512, (g, r) => {
  const cols = ["#6c74a6", "#806c9e", "#5f8290", "#9080aa", "#5f7aa0"]; g.fillStyle = cols[0]; g.fillRect(0, 0, 512, 512);
  const s = 64; for (let y = -1; y < 10; y++) for (let x = -1; x < 10; x++) { const cx = x * s + (y % 2) * s / 2, cy = y * s * 0.86; g.fillStyle = cols[Math.floor(r() * cols.length)];
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * s * 0.58, cy + Math.sin(a) * s * 0.58); } g.fill(); }
});
const crossTex = () => ctex("fp_cross", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.fillStyle = "#f4f0e6"; g.fillRect(8, 8, 240, 240); g.fillStyle = "#16161a";
  // cross pattee: four flared arms
  const arm = (rot: number) => { g.save(); g.translate(128, 128); g.rotate(rot); g.beginPath(); g.moveTo(-22, 0); g.lineTo(-58, -112); g.lineTo(58, -112); g.lineTo(22, 0); g.closePath(); g.fill(); g.restore(); };
  for (let k = 0; k < 4; k++) arm((k * Math.PI) / 2); g.fillRect(104, 104, 48, 48);
});
const dotTex = () => ctex("fp_dot", 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.85)"); gr.addColorStop(0.6, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const puffTex = () => ctex("fp_puff", 256, 160, (g, r) => { g.clearRect(0, 0, 256, 160); for (let i = 0; i < 22; i++) { const x = 40 + r() * 176, y = 70 + (r() - 0.5) * 40, rad = 18 + r() * 34, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); } });
const dialTex = (kind: "compass" | "alt") => ctex("fp_dial" + kind, 256, 256, (g) => {
  g.fillStyle = "#f2ead6"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = "#1e1e22"; g.lineWidth = 10; g.stroke(); g.fillStyle = "#1e1e22"; g.textAlign = "center"; g.textBaseline = "middle";
  if (kind === "compass") { g.font = `900 46px ${LAT}`; [["N", 0], ["O", 90], ["S", 180], ["W", 270]].forEach(([l, a]) => { const r2 = ((a as number) - 90) * Math.PI / 180; g.fillText(l as string, 128 + Math.cos(r2) * 82, 128 + Math.sin(r2) * 82); });
    g.fillStyle = "#c81e1e"; g.beginPath(); g.moveTo(128, 50); g.lineTo(142, 128); g.lineTo(114, 128); g.fill(); g.fillStyle = "#1e1e22"; g.beginPath(); g.moveTo(128, 206); g.lineTo(142, 128); g.lineTo(114, 128); g.fill(); }
  else { g.font = `800 30px ${LAT}`; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2; g.fillText(String(k), 128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); }
    g.strokeStyle = "#1e1e22"; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(-0.5) * 70, 128 + Math.sin(-0.5) * 70); g.stroke(); }
});

// ---------------- the bomber ----------------
/** a lofted fuselage / nacelle: rounded-box cross sections (x = along the body, w/h per station) */
function loft(st: [number, number, number, number][], seg = 16) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  st.forEach(([x, w, h, yc], i) => { for (let k = 0; k <= seg; k++) { const a = (k / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.35;
    const px = Math.sign(c) * Math.pow(Math.abs(c), e), py = Math.sign(s) * Math.pow(Math.abs(s), e); pos.push(x, yc + py * h / 2, px * w / 2); uv.push(k / seg, i / (st.length - 1)); } });
  for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }   // outward-facing winding
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
type Bomber = { g: THREE.Group; props: THREE.Object3D[]; bombs: THREE.Object3D[]; rim: number };
function bomber(): Bomber {
  const g = new THREE.Group(); const loz = lozengeTex(); loz.wrapS = loz.wrapT = THREE.RepeatWrapping;
  const wingM = stdMap(loz, { roughness: 0.75 }), bodyT = loz.clone(); bodyT.repeat.set(3, 1); bodyT.needsUpdate = true; const bodyM = stdMap(bodyT, { roughness: 0.7 });
  const dark = std("#22222a", 0.5), wood = std("#6e4c2c", 0.6), strut = std("#3a3442", 0.6), metal = std("#8a8e98", 0.35);
  // fuselage
  const fus = mesh(loft([[-7.6, 0.18, 0.3, 0.35], [-5.5, 0.6, 0.8, 0.3], [-2.5, 1.15, 1.4, 0.15], [0, 1.35, 1.6, 0], [3.4, 1.35, 1.6, 0], [5.0, 1.1, 1.3, 0.0], [5.7, 0.7, 0.8, 0.0]]), bodyM, 0, 0, 0, g); fus.userData.ink = 0.004;
  // cockpit rim + windscreen, nose gunner ring + gun
  const rim = 0.8, CX = 3.0; const cr = mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 24), std("#3a2a20", 0.6), CX, rim, 0, g); cr.rotation.x = Math.PI / 2; cr.scale.set(1.3, 1, 1);
  const ws = mesh(new THREE.PlaneGeometry(0.8, 0.32), new THREE.MeshStandardMaterial({ color: "#a8c0e0", roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.45 }), CX + 0.75, rim + 0.18, 0, g); ws.rotation.y = Math.PI / 2; ws.rotation.x = -0.4; ws.userData.noInk = true;
  const gr = mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 20), metal, 4.75, 0.5, 0, g); gr.rotation.x = Math.PI / 2;
  const gun = cyl(g, 0.05, 0.05, 1.2, dark, 5.1, 0.8, 0.25, 8); gun.rotation.z = Math.PI / 2 - 0.25;
  // dials on the coaming (seen in the cockpit close-ups)
  for (const [k, z] of [["compass", -0.28], ["alt", 0.28]] as ["compass" | "alt", number][]) { const d = mesh(new THREE.CircleGeometry(0.11, 24), new THREE.MeshBasicMaterial({ map: dialTex(k) }), CX + 0.42, rim + 0.07, z, g); d.rotation.y = -Math.PI / 2; d.rotation.z = 0; d.rotateX(-0.5); d.userData.noInk = true; }
  // wings
  const wing = (span: number, ch: number, y: number, x: number) => { const w = mesh(new THREE.BoxGeometry(ch, 0.16, span), wingM, x, y, 0, g); w.userData.ink = 0.003;
    for (const s of [-1, 1]) { const tip = mesh(new THREE.CylinderGeometry(ch / 2, ch / 2, 0.16, 16, 1, false, 0, Math.PI), wingM, x, y, s * span / 2, g); tip.rotation.y = s > 0 ? 0 : Math.PI; tip.scale.set(1, 1, 0.5); } };
  wing(24, 2.7, 2.55, 0.5); wing(22, 2.5, -0.55, 0.7);
  for (const s of [-1, 1]) for (const z of [2.9, 6.6, 10.2]) for (const dx of [-0.7, 0.9]) cyl(g, 0.05, 0.05, 3.1, strut, 0.5 + dx, 1.0, s * z, 6);
  const wm = std("#2a2a30", 0.5); for (const s of [-1, 1]) for (const [z0, z1] of [[2.9, 6.6], [6.6, 10.2]]) { const L = Math.hypot(z1 - z0, 3.1), w = mesh(new THREE.CylinderGeometry(0.012, 0.012, L, 3), wm, 0.6, 1.0, s * (z0 + z1) / 2, g); w.rotation.x = s * Math.atan2(z1 - z0, 3.1); w.userData.noInk = true;
    const w2 = mesh(new THREE.CylinderGeometry(0.012, 0.012, L, 3), wm, 0.6, 1.0, s * (z0 + z1) / 2, g); w2.rotation.x = -s * Math.atan2(z1 - z0, 3.1); w2.userData.noInk = true; }
  // engine nacelles + pusher props + radiators + undercarriage
  const props: THREE.Object3D[] = [];
  for (const s of [-1, 1]) { const z = s * 3.7;
    mesh(loft([[-1.6, 0.3, 0.3, 0], [-1.1, 0.85, 1.0, 0], [1.6, 0.95, 1.1, 0], [2.5, 0.8, 0.95, 0.05]], 12), bodyM, 0, 1.0, z, g);
    B(g, 0.15, 0.9, 0.8, std("#5a5a62", 0.4), 2.55, 1.05, z, 0.04);
    for (const dx of [-0.6, 0.8]) { cyl(g, 0.045, 0.045, 1.7, strut, dx, 1.9, z, 6); cyl(g, 0.045, 0.045, 1.1, strut, dx, 0.0, z, 6); }
    const hub = new THREE.Group(); hub.position.set(-1.75, 1.0, z); g.add(hub); props.push(hub);
    cyl(hub, 0.14, 0.14, 0.25, dark, 0, 0, 0, 10).rotation.z = Math.PI / 2;
    for (const k of [0, 1]) { const bl = mesh(new THREE.BoxGeometry(0.08, 3.6, 0.28), wood, -0.05, 0, 0, hub); bl.rotation.x = k * Math.PI; bl.position.y = 0; bl.geometry.translate(0, 0, 0); }
    const disc = mesh(new THREE.CircleGeometry(1.85, 32), new THREE.MeshBasicMaterial({ color: "#c8ccd8", transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }), -0.12, 0, 0, hub); disc.rotation.y = Math.PI / 2; disc.userData.noInk = true;
    for (const dz of [-0.45, 0.45]) { const wl = cyl(g, 0.48, 0.48, 0.16, dark, 0.9, -1.6, z + dz, 18); wl.rotation.x = Math.PI / 2; }
    for (const dx of [0.4, 1.4]) { const l = cyl(g, 0.045, 0.045, 1.3, strut, dx, -1.05, z, 6); l.rotation.z = (dx - 0.9) * 0.6; } }
  // tail
  const hs = (y: number) => { const t = mesh(new THREE.BoxGeometry(1.5, 0.1, 5.2), wingM, -6.9, y, 0, g); t.userData.ink = 0.003; }; hs(0.55); hs(1.55);
  for (const z of [-1.2, 1.2]) cyl(g, 0.04, 0.04, 1.0, strut, -6.9, 1.05, z, 6);
  const fin = mesh(new THREE.BoxGeometry(1.4, 1.5, 0.08), wingM, -7.3, 1.25, 0, g); fin.userData.ink = 0.003;
  // markings: crosses on the wings (top + bottom), fuselage sides, fin
  const cm = new THREE.MeshBasicMaterial({ map: crossTex(), transparent: true, alphaTest: 0.1, color: new THREE.Color(0.8, 0.8, 0.82) });
  for (const s of [-1, 1]) { const c = mesh(new THREE.PlaneGeometry(2.0, 2.0), cm, 0.5, 2.64, s * 9.4, g); c.rotation.x = -Math.PI / 2; c.userData.noInk = true;
    const c2 = mesh(new THREE.PlaneGeometry(1.9, 1.9), cm, 0.7, -0.64, s * 8.6, g); c2.rotation.x = Math.PI / 2; c2.userData.noInk = true;
    const c3 = mesh(new THREE.PlaneGeometry(0.9, 0.9), cm, -4.5, 0.32, s * 0.47, g); c3.rotation.y = s > 0 ? 0 : Math.PI; c3.userData.noInk = true;
    const c4 = mesh(new THREE.PlaneGeometry(1.0, 1.0), cm, -7.35, 1.3, s * 0.05, g); c4.rotation.y = s > 0 ? 0 : Math.PI; c4.userData.noInk = true; }
  // bombs on the rack under the belly
  const bombs: THREE.Object3D[] = [];
  for (const [dx, dz] of [[0.2, -0.32], [0.2, 0.32], [1.3, -0.32], [1.3, 0.32]]) { const b = new THREE.Group(); b.position.set(dx, -0.95, dz); g.add(b); bombs.push(b);
    const body = mesh(new THREE.SphereGeometry(0.2, 14, 10), std("#4a4e3a", 0.5), 0, 0, 0, b); body.scale.set(3.2, 1, 1);
    for (let k = 0; k < 4; k++) { const f = B(b, 0.3, 0.02, 0.36, std("#4a4e3a", 0.5), -0.75, 0, 0); f.rotation.x = (k * Math.PI) / 4; } }
  return { g, props, bombs, rim };
}

// ---------------- the light points ----------------
type Lights = { pts: THREE.Points; base: Float32Array; uv: UV[]; col: THREE.BufferAttribute; size: number };
function lights(p: THREE.Object3D, uvs: UV[], color: string, size: number, y = 6): Lights {
  const n = uvs.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = new Float32Array(n * 3), c = new THREE.Color(color), r = rng(n);
  uvs.forEach(([u, v], i) => { const w = W(u, v, y); pos.set(w, i * 3); const k = 0.6 + r() * 0.6; base.set([c.r * k, c.g * k, c.b * k], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const ca = new THREE.BufferAttribute(col, 3); g.setAttribute("color", ca);
  const m = new THREE.PointsMaterial({ size: size * 0.42, sizeAttenuation: false, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.noInk = true; pts.renderOrder = 3; p.add(pts); return { pts, base, uv: uvs, col: ca, size };
}
const setL = (L: Lights, f: (i: number, uv: UV) => number) => { const a = L.col.array as Float32Array; for (let i = 0; i < L.uv.length; i++) { const k = f(i, L.uv[i]); a[i * 3] = L.base[i * 3] * k; a[i * 3 + 1] = L.base[i * 3 + 1] * k; a[i * 3 + 2] = L.base[i * 3 + 2] * k; } L.col.needsUpdate = true; };
const nearRiver = (u: number, v: number, pts: UV[], d: number) => pts.some(([a, b]) => Math.hypot(a - u, b - v) < d);
const cityUV = (c: UV, rad: number, n: number, seed: number, rp: UV[]) => { const r = rng(seed), out: UV[] = [];
  while (out.length < n) { const a = r() * 7, d = Math.pow(r(), 0.7) * rad, u = c[0] + Math.cos(a) * d, v = c[1] + Math.sin(a) * d * 1.1; if (!nearRiver(u, v, rp, 0.011)) out.push([u, v]); } return out; };

// ---------------- the flight plan (where the bomber is at time t, per shot) ----------------
type Fl = { a: number; b: number; p: (t: number) => V3; h: (t: number) => number; show: boolean };
const head = (fx: number, fz: number) => Math.atan2(-fz, fx);
const fwd = (h: number): V3 => [Math.cos(h), 0, -Math.sin(h)];
const line = (p0: V3, h: number, t0: number) => (t: number): V3 => { const d = fwd(h), k = (t - t0) * VEL; return [p0[0] + d[0] * k, p0[1], p0[2] + d[2] * k]; };
const DEC = W(DECOY[0], DECOY[1]), PAR = W(PARIS[0], PARIS[1]);
const H1 = Math.PI * 0.94, REL1 = 2.95, R1: V3 = [DEC[0] - fwd(H1)[0] * VEL * 1.3 + 30, ALT, DEC[2] - fwd(H1)[2] * VEL * 1.3 + 20];
const H2 = head(PAR[0] - 1600, PAR[2] + 1900), P2: V3 = [1600, ALT, -1900];
const H11 = Math.PI * 1.06, REL11 = 49.7, R11: V3 = [DEC[0] - fwd(H11)[0] * VEL * 1.3 - 20, ALT, DEC[2] - fwd(H11)[2] * VEL * 1.3 - 10];
// river follow (shot "seine"): s from 0.56 down to 0.36, upstream towards the Paris loop
const sAt = (t: number) => lerp(0.56, 0.37, ease(cl((t - 10.4) / 2.58)));
const rivP = (t: number): V3 => { const [u, v] = river(sAt(t)); return W(u, v, ALT); };
const rivH = (t: number) => { const [u0, v0] = river(sAt(t) + 0.01), [u1, v1] = river(sAt(t) - 0.01); return head(u1 - u0, v1 - v0); };
const PC: V3 = [900, ALT, 600]; const HC = head(PAR[0] - 900, PAR[2] - 600);
const FLIGHT: Fl[] = [
  { a: 2.38, b: 4.58, p: line(R1, H1, REL1), h: () => H1, show: true },
  { a: 4.58, b: 7.0, p: line(P2, H2, 4.58), h: () => H2, show: true },
  { a: 8.9, b: 10.4, p: line(PC, HC, 8.9), h: () => HC, show: true },
  { a: 10.4, b: 12.98, p: rivP, h: rivH, show: true },
  { a: 38.06, b: 44.08, p: line(PC, HC, 38.06), h: () => HC, show: true },
  { a: 49.58, b: 51.34, p: line(R11, H11, REL11), h: () => H11, show: true },
];
const flightAt = (t: number) => FLIGHT.find((f) => t >= f.a - 1e-6 && t < f.b) ?? null;
/** a point given in the bomber's local frame (x forward, y up, z right) -> world, at time t */
const rel = (t: number, o: V3): V3 => { const f = flightAt(t); if (!f) return o; const p = f.p(t), h = f.h(t), c = Math.cos(h), s = Math.sin(h);
  return [p[0] + o[0] * c + o[2] * s, p[1] + o[1], p[2] - o[0] * s + o[2] * c]; };
/** a bomb released at tr from the belly: carried forward, falling with cartoon gravity */
const bombAt = (tr: number, t: number, o: V3, fl: Fl): V3 => { const p = fl.p(tr), h = fl.h(tr), c = Math.cos(h), s = Math.sin(h), d = fwd(h), dt = Math.max(0, t - tr);
  return [p[0] + o[0] * c + o[2] * s + d[0] * VEL * dt, Math.max(0, p[1] + o[1] - 0.5 * G * dt * dt), p[2] - o[0] * s + o[2] * c + d[2] * VEL * dt]; };
const HIT = Math.sqrt((2 * (ALT - 0.95)) / G);   // fall time

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const r = rng(9), rp = riverPts(500);
  // ground
  const gm = new THREE.MeshStandardMaterial({ map: groundTex(), roughness: 0.92, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.0 });
  (gm as THREE.MeshStandardMaterial).emissiveMap = gm.map; gm.emissiveIntensity = 0.32;
  const gr = mesh(new THREE.PlaneGeometry(T, T), gm, 0, 0, 0, R); gr.rotation.x = -Math.PI / 2; gr.userData.noInk = true; gr.receiveShadow = false;
  const out = mesh(new THREE.PlaneGeometry(T * 4, T * 4), std("#252b38", 0.95), 0, -2, 0, R); out.rotation.x = -Math.PI / 2; out.userData.noInk = true;
  // the river ribbon (catches the moon)
  const ribbon = (pts: UV[], w: number, y: number, m: THREE.Material) => { const pos: number[] = [], idx: number[] = [];
    pts.forEach(([u, v], i) => { const [a, b] = pts[Math.min(i + 1, pts.length - 1)], [c, d] = pts[Math.max(i - 1, 0)], tx = a - c, tz = b - d, L = Math.hypot(tx, tz) || 1, nx = -tz / L * w / 2, nz = tx / L * w / 2;
      const p = W(u, v, y); pos.push(p[0] + nx * T, y, p[2] + nz * T, p[0] - nx * T, y, p[2] - nz * T); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = mesh(g, m, 0, 0, 0, R); o.userData.noInk = true; return o; };
  const rivM = new THREE.MeshStandardMaterial({ color: "#b8c2d4", roughness: 0.14, metalness: 0.8, emissive: new THREE.Color("#5e6a82"), emissiveIntensity: 0.55, side: THREE.DoubleSide });
  ribbon(riverPts(1200), 0.009, 1.5, rivM);
  const railM = new THREE.MeshStandardMaterial({ color: "#7a8296", roughness: 0.5, metalness: 0.4, emissive: new THREE.Color("#ffd27a"), emissiveIntensity: 0, side: THREE.DoubleSide });
  for (const rl of RAILS) { const pts: UV[] = []; for (let i = 0; i < rl.length - 1; i++) for (let k = 0; k < 20; k++) pts.push([lerp(rl[i][0], rl[i + 1][0], k / 20), lerp(rl[i][1], rl[i + 1][1], k / 20)]); pts.push(rl[rl.length - 1]); ribbon(pts, 0.0014, 1.2, railM); }
  // light points: the real Paris, the decoy, towns, the decoy's light train + furnaces
  const paris = lights(R, cityUV(PARIS, 0.085, 3600, 3, rp), "#ffd590", 20);
  const fake = lights(R, cityUV(DECOY, 0.055, 1800, 4, rp), "#ffd590", 20);
  const towns = lights(R, TOWNS.flatMap(([u, v, s], i) => cityUV([u, v], s, 50, 20 + i, rp)), "#ffc880", 14);
  const trainUV: UV[] = []; { const rl = RAILS[2]; for (let i = 0; i < rl.length - 1; i++) for (let k = 0; k < 30; k++) trainUV.push([lerp(rl[i][0], rl[i + 1][0], k / 30) + 0.0035, lerp(rl[i][1], rl[i + 1][1], k / 30)]); }
  const train = lights(R, trainUV, "#fff0b8", 24);
  const furnUV: UV[] = Array.from({ length: 40 }, () => [DECOY[0] - 0.03 + r() * 0.025, DECOY[1] - 0.02 + r() * 0.04] as UV);
  const furn = lights(R, furnUV, "#ff4a1a", 30);
  const halo = (c: UV, s: number) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: "#ff9a40", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
    const w = W(c[0], c[1], 40); sp.position.set(...w); sp.scale.set(s, s, 1); sp.userData.noInk = true; R.add(sp); return sp; };
  const hP = halo(PARIS, 1400), hF = halo(DECOY, 950);
  // searchlights round Paris
  const beams: THREE.Mesh[] = [];
  for (let k = 0; k < 4; k++) { const bg = new THREE.ConeGeometry(70, 1600, 24, 1, true); bg.translate(0, -800, 0); bg.rotateX(Math.PI);
    const b = mesh(bg, new THREE.MeshBasicMaterial({ color: "#9fb4e8", transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), PAR[0] + (k - 1.5) * 380, 2, PAR[2] + (k % 2 ? 300 : -260), R);
    b.userData.noInk = true; beams.push(b); }
  // clouds at bomber height
  const ct = puffTex(); for (let i = 0; i < 150; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, color: "#8e97aa", transparent: true, opacity: 0.55, depthWrite: false }));
    s.position.set((r() - 0.5) * T * 1.1, 260 + r() * 300, (r() - 0.5) * T * 1.1); const sc = 120 + r() * 220; s.scale.set(sc, sc * 0.55, 1); s.userData.noInk = true; R.add(s); }
  // explosions (bursts on the decoy)
  const bursts: THREE.Sprite[] = []; const bmat = () => new THREE.SpriteMaterial({ map: dotTex(), color: "#ffb040", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(bmat()); s.visible = false; s.userData.noInk = true; R.add(s); bursts.push(s); }
  const smoke: THREE.Sprite[] = []; for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, color: "#3a3440", transparent: true, depthWrite: false })); s.visible = false; s.userData.noInk = true; R.add(s); smoke.push(s); }
  // moonlight fill so the bomber reads against the night (only lights while this set is visible)
  const fill = new THREE.HemisphereLight("#b6bfd0", "#34333c", 1.1); R.add(fill);
  // the bomber
  const bm = bomber(); R.add(bm.g); plane = bm.g;
  // a hidden subscribe sticker on the fuselage side + the channel name on a crate strapped in the rear gunner pit
  sticker(bm.g, 0.6, -2.0, 0.35, 0.69, 0); { const pl = panel(bm.g, 0.9, 0.34, new THREE.MeshStandardMaterial({ map: channelTex("#4a3a2a", "#f3ead8"), roughness: 0.8 }), -2.0, 0.35, -0.69, Math.PI); pl.userData.noInk = true; }
  const bombOff = bm.bombs.map((b) => b.position.toArray() as V3);

  return { root: R, update: ({ t, shot, cam }: { t: number; shot: { key: string }; cam: THREE.Camera }) => {
    const fl = flightAt(t); bm.g.visible = !!fl?.show && shot.key !== "pov";
    if (fl) { const p = fl.p(t); bm.g.position.set(...p); bm.g.rotation.set(0, fl.h(t), 0.03 * Math.sin(t * 1.3)); bm.g.position.y += 1.2 * Math.sin(t * 0.9); }
    bm.props.forEach((h, i) => (h.rotation.x = t * 47 + i));
    // bombs: drop in the two bomb runs
    const rel0 = fl && fl.a === 2.38 ? REL1 : fl && fl.a === 49.58 ? REL11 : null;
    bm.bombs.forEach((b, i) => { const tr = rel0 == null ? 1e9 : rel0 + i * 0.07;
      if (t < tr || !fl) { if (b.parent !== bm.g) bm.g.add(b); b.position.set(...bombOff[i]); b.rotation.set(0, 0, 0); b.visible = true; return; }
      if (b.parent !== R) R.add(b); const q = bombAt(tr, t, bombOff[i], fl); b.position.set(...q); b.rotation.set(0, fl.h(tr), -Math.min(1.2, (t - tr) * 1.6)); b.visible = q[1] > 1; });
    // bursts where they land
    bursts.forEach((s, i) => { const fl2 = FLIGHT[t < 30 ? 0 : 5], rr = t < 30 ? REL1 : REL11, tr = rr + (i % 4) * 0.07, th = tr + HIT, d = t - th;
      const q = bombAt(tr, th, bombOff[i % 4], fl2); const on = d >= 0 && d < 1.4 && ((t > 3 && t < 4.58) || (t > 49 && t < 51.34));
      s.visible = on; smoke[i].visible = on && d > 0.15; if (!on) return; const k = i < 4 ? 1 : 0.6, sz = (40 + 160 * Math.min(1, d / 0.25)) * k;
      s.position.set(q[0] + (i >= 4 ? 30 : 0), 25 + 40 * d, q[2] + (i >= 4 ? -25 : 0)); s.scale.set(sz, sz, 1); s.material.opacity = Math.max(0, 1 - d / 1.2); s.material.color.set(d < 0.12 ? "#fff3c8" : "#ff9a30");
      smoke[i].position.set(q[0], 40 + 70 * d, q[2]); smoke[i].scale.set(140 + 120 * d, 90 + 70 * d, 1); smoke[i].material.opacity = 0.7 * Math.max(0, 1 - d / 1.4); });
    // the lights
    const pOn = (uv: UV) => { if (t < 4.58) return 0; if (t < 8.9) return 1; if (t < 38.0) return 0; if (t < 46.3) return 1;
      const d = Math.hypot(uv[0] - PARIS[0], uv[1] - PARIS[1]); return d > (t - 46.4) * 0.11 ? 1 : 0; };
    const fOn = (uv: UV) => { if (t < 4.58) return 1; if (t < 47.92) return 0; const d = Math.hypot(uv[0] - DECOY[0], uv[1] - DECOY[1]); return d < (t - 48.0) * 0.09 ? 1 : 0; };
    const boost = t >= 45.52 && t < 46.3 ? 1.6 : 1;
    let np = 0, nf = 0; setL(paris, (_i, uv) => { const k = pOn(uv); np += k; return k * boost; }); setL(fake, (_i, uv) => { const k = fOn(uv); nf += k; return k; });
    const hk = cl((cam.position.y - 300) / 700);
    hP.material.opacity = 0.32 * hk * np / paris.uv.length; hF.material.opacity = 0.38 * hk * nf / fake.uv.length; setL(towns, () => 0.55 * boost);
    const fakeLive = fOn(DECOY) > 0;
    setL(train, (i) => (fakeLive && ((i - Math.floor(t * 18)) % 9 + 9) % 9 < 4 ? 1 : 0));
    setL(furn, (i) => (fakeLive ? 0.6 + 0.4 * Math.sin(t * 19 + i * 1.7) : 0));
    // highlights: river (44.08), rails (44.9)
    rivM.emissiveIntensity = 0.55 + (t >= 44.08 && t < 46.3 ? 1.1 * Math.max(0, 1 - Math.abs(t - 44.4) / 0.6) : 0);
    railM.emissiveIntensity = t >= 44.9 && t < 46.3 ? 1.8 * Math.max(0.2, 1 - Math.abs(t - 45.2) / 0.5) : 0;
    beams.forEach((b, k) => { b.rotation.set(0.35 * Math.sin(t * 0.5 + k * 1.7), 0, 0.3 * Math.cos(t * 0.37 + k)); b.visible = t < 13 || (t > 38 && t < 46.3); });
  } };
}
let plane: THREE.Object3D | null = null;

// ---------------- the pilot ----------------
const pilot = (t: number, pose: Parameters<typeof pp>[1], face: Parameters<typeof pp>[2], s = 0.72): Act => {
  const f = flightAt(t); const rimY = (f ? f.p(t)[1] + 1.2 * Math.sin(t * 0.9) : ALT) + 0.82;
  return { ...pp("pilot", pose, face, t, 5), x: 3.0, y: 0.1, z: 0, s, f: plane ?? undefined, clipLo: rimY, shadow: false };
};

// ---------------- cameras ----------------
const relCam = (o0: V3, o1: V3, l0: V3, l1: V3, fov: number, e: (u: number) => number = (u) => u, roll = 0) => (u: number, t: number): Cam => {
  const k = e(u); return { pos: rel(t, lerp3(o0, o1, k)), look: rel(t, lerp3(l0, l1, k)), fov, roll };
};
const bc = (u: number) => 0.8 * (1 - Math.pow(1 - cl(u * 2.2), 3)) + 0.2 * cl(u);
const NIGHT = { tod: "night" as const, fog: [1400, 7000] as [number, number], shadowR: 30, sunEl: 40 };

const SHOTS: SetModule["shots"] = [
  // "just so the Germans would bomb it." — under the bomber as the bombs drop...
  { key: "drop", a: 2.38, ...NIGHT, cam: relCam([-30, -9, -24], [-22, -12, -19], [1, -2, 0], [3, -5, 0], 46, bc, 0.06),
    cast: (t) => [pilot(t, "drive", "grin")] },
  // ...and fall with them onto the glowing city: bursts
  { key: "fall", a: 3.46, ...NIGHT, cam: (_u, t) => { const fl = FLIGHT[0], q = bombAt(REL1, Math.min(t, REL1 + HIT - 0.05), [0.2, -0.95, -0.32], fl); const y = Math.max(q[1] + 55, 120);
      return { pos: [q[0] + 30, y, q[2] + 70], look: [q[0] - 8, q[1] * 0.35, q[2] - 10], fov: 50, roll: 0.04 }; } },
  // "You see, German bombers attack at night," — side track, the moon behind
  { key: "side", a: 4.58, ...NIGHT, cam: relCam([6, 3.5, -44], [-2, 4.5, -38], [0, 1.8, 0], [-1, 2.0, 0], 40, bc),
    cast: (t) => [pilot(t, [[4.58, "drive"], [6.0, "wave"]], [[4.58, "content"], [6.0, "grin"]])] },
  // "but the pilots just follow" — cockpit close-up; he points down
  { key: "cockpit", a: 8.9, ...NIGHT, dof: 1.0, near: 0.05, cam: relCam([7.2, 3.4, -3.4], [6.0, 3.0, -2.8], [3.0, 1.25, 0], [3.0, 1.2, 0], 38, bc, -0.03),
    focus: (t) => rel(t, [3.0, 1.1, 0]), cast: (t) => [pilot(t, [[8.9, "drive"], [9.92, "point"]], [[8.9, "smirk"], [9.92, "grin"]])] },
  // "the river Seine to the loop where Paris sits." — behind the bomber, the silver river leads to the dark loop
  { key: "seine", a: 10.4, ...NIGHT, cam: (u, t) => { const k = ease(u); return { pos: rel(t, [lerp(-42, -55, k), lerp(24, 60, k), lerp(6, 3, k)]), look: rel(t, [lerp(70, 140, k), lerp(-45, -110, k), 0]), fov: 50, roll: 0.03 }; },
    cast: (t) => [pilot(t, "drive", "content")] },
  // "Well, it's called pilotage." — round the cockpit, he leans to look down
  { key: "pilotage", a: 38.06, ...NIGHT, dof: 0.8, near: 0.05, cam: relCam([7.0, 3.6, 4.6], [5.6, 3.0, 3.8], [3.0, 1.2, 0], [3.0, 1.1, 0], 40, bc, 0.03),
    focus: (t) => rel(t, [3.0, 1.0, 0]), cast: (t) => [pilot(t, [[38.06, "drive"], [38.9, "point"]], [[38.06, "content"], [38.9, "smirk"]])] },
  // "With no radar or GPS," — just a compass and an altimeter; shrug
  { key: "noradar", a: 40.08, ...NIGHT, dof: 1.2, near: 0.03, cam: relCam([5.2, 2.2, -1.4], [4.7, 2.1, -1.0], [3.2, 1.25, -0.1], [3.1, 1.25, 0], 40, bc),
    focus: (t) => rel(t, [3.2, 1.0, 0]), cast: (t) => [pilot(t, [[40.08, "shrug"]], [[40.08, "nervous"], [41.14, "unimpressed"]], 0.66)] },
  // "night pilots steer by what they see." — POV over the nose, the ground ahead
  { key: "pov", a: 42.14, ...NIGHT, near: 0.05, cam: relCam([3.4, 2.7, 0.0], [12, 2.8, 0.0], [80, -40, 6], [80, -60, 2], 60, (u) => u) },
  // "Rivers, rails, and lights." — high above: each one glows as it is named
  { key: "rrl", a: 44.08, ...NIGHT, cam: ck([{ t: 44.08, p: [PAR[0] + 1400, 1300, PAR[2] + 1500], l: [PAR[0] + 200, 0, PAR[2] + 300], fov: 50, e: "l" }, { t: 46.3, p: [PAR[0] + 1100, 1200, PAR[2] + 1300], l: [PAR[0] + 100, 0, PAR[2] + 150], fov: 50 }]) },
  // "Blackout the real Paris," — the lights die from the centre out
  { key: "blackout", a: 46.3, ...NIGHT, cam: ck([{ t: 46.3, p: [PAR[0] + 500, 1700, PAR[2] + 900], l: [PAR[0], 0, PAR[2]], fov: 46, e: "b" }, { t: 47.92, p: [PAR[0] + 380, 1500, PAR[2] + 700], l: [PAR[0], 0, PAR[2]], fov: 46 }]) },
  // "light up the fake one," — whip to the next loop: it pops on, train lights chasing, furnaces flickering
  { key: "lightfake", a: 47.92, ...NIGHT, cam: ck([{ t: 47.92, p: [PAR[0] + 200, 1600, PAR[2] + 700], l: [DEC[0] + 300, 0, DEC[2] - 200], fov: 48, e: "b" }, { t: 48.4, p: [DEC[0] + 700, 1250, DEC[2] + 600], l: [DEC[0], 0, DEC[2]], fov: 46, e: "l" }, { t: 49.58, p: [DEC[0] + 600, 1150, DEC[2] + 520], l: [DEC[0], 0, DEC[2]], fov: 46 }]) },
  // "and the bombs land on the wrong city." — over the bomber's tail, the bombs fall onto the decoy
  { key: "wrong", a: 49.58, ...NIGHT, cam: relCam([-34, 24, 12], [-24, 34, 8], [10, -16, 0], [40, -300, 0], 50, bc, -0.04),
    cast: (t) => [pilot(t, "drive", [[49.58, "grin"], [50.4, "big_laugh"]])] },
];
export const SETS: SetModule[] = [{ name: "sky", build, shots: SHOTS, ink: 0.0028 }];
