// Texas set props (owner: texas set builder): water tower, pumpjack, billboards, lone-star flag, ranch gate with a
// cattle guard, barbed-wire fence, mailbox, road signs, overhead gantry, prickly pear, bluebonnets.
import * as THREE from "three";
import { B, Bs, cyl, std, stdMap, panel, flat, Batch, rbox, ctex, fit, LAT, metal, lit, woodTex, rep, mesh, concreteTex } from "../kit";
let _conc: THREE.Material | null = null;
export const concM = (): THREE.Material => (_conc ??= stdMap(rep(concreteTex(), 0.5, 0.5), { roughness: 0.92 }));

type G = CanvasRenderingContext2D;
const star = (g: G, cx: number, cy: number, R: number, r = R * 0.4, rot = -Math.PI / 2) => {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + (i * Math.PI) / 5, rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill();
};
export const txFlagTex = () => ctex("tx_flag", 384, 256, (g) => {
  g.fillStyle = "#f4f4f2"; g.fillRect(0, 0, 384, 128); g.fillStyle = "#c8102e"; g.fillRect(0, 128, 384, 128);
  g.fillStyle = "#0b2f7a"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#ffffff"; star(g, 64, 132, 48);
});

/** classic elevated water tower with TEXAS painted on the tank (faces +z of the group) */
export function waterTower(p: THREE.Object3D, x: number, z: number, s = 1, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = ry; p.add(g);
  const legM = std("#e9edf2", 0.55), H = 17, tankY = H + 4.2;
  const tex = ctex("tx_tower", 2048, 512, (c) => {
    c.fillStyle = "#eef3f8"; c.fillRect(0, 0, 2048, 512);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(120,140,160,${0.03 + (i % 5) * 0.01})`; c.fillRect((i * 97) % 2048, 0, 18, 512); }
    c.fillStyle = "#0b2f7a"; c.fillRect(0, 30, 2048, 26); c.fillRect(0, 456, 2048, 26);
    c.fillStyle = "#c8102e"; c.fillRect(0, 62, 2048, 10); c.fillRect(0, 440, 2048, 10);
    // the word sits on u = 0.25 (faces +z after the lathe's start angle)
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#0b2f7a"; c.font = `900 260px ${LAT}`;
    c.save(); c.translate(512, 266); c.scale(0.62, 1); c.lineWidth = 14; c.strokeStyle = "#ffffff"; c.lineJoin = "round"; c.strokeText("TEXAS", 0, 0); c.fillText("TEXAS", 0, 0); c.restore();
    c.fillStyle = "#c8102e"; star(c, 512 - 330, 262, 58); star(c, 512 + 330, 262, 58);
    c.fillStyle = "#0b2f7a"; c.font = `900 120px ${LAT}`; c.fillText("★ HOWDY ★", 1536, 262);
  });
  tex.anisotropy = 8;
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + (i / 16) * Math.PI; prof.push(new THREE.Vector2(Math.max(0.05, Math.cos(a) * 6.2), Math.sin(a) * 3.6 + (a > 0 ? 0.0 : 0))); }
  const lathe = new THREE.LatheGeometry(prof, 64, -Math.PI / 2, Math.PI * 2); // u=0.25 -> +z
  const tank = mesh(lathe, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.15 }), 0, tankY, 0, g); tank.userData.ink = 0.0022;
  const roof = mesh(new THREE.ConeGeometry(4.2, 2.6, 40), std("#e2e7ee", 0.5), 0, tankY + 3.6 + 0.6, 0, g); roof.userData.ink = 0.002;
  cyl(g, 0.12, 0.12, 1.2, metal("#9aa3ad"), 0, tankY + 5.6, 0, 8); B(g, 0.3, 0.3, 0.3, lit("#ff3030", 2.5), 0, tankY + 6.3, 0);
  // catwalk ring + railing
  const ring = mesh(new THREE.TorusGeometry(6.6, 0.12, 6, 64), legM, 0, tankY - 0.2, 0, g); ring.rotation.x = Math.PI / 2;
  const rail = mesh(new THREE.TorusGeometry(6.65, 0.05, 6, 64), legM, 0, tankY + 0.9, 0, g); rail.rotation.x = Math.PI / 2;
  const deck = mesh(new THREE.RingGeometry(6.0, 6.7, 64), std("#cfd5dc", 0.6, "dbl"), 0, tankY - 0.15, 0, g); deck.rotation.x = -Math.PI / 2; (deck.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const bt = new Batch();
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; bt.add(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 5), legM, Math.cos(a) * 6.65, tankY + 0.35, Math.sin(a) * 6.65); }
  // 4 slanted legs + X bracing + a central riser pipe + ladder
  const legs: THREE.Vector3[][] = [];
  for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2, top = new THREE.Vector3(Math.cos(a) * 4.6, tankY - 1.5, Math.sin(a) * 4.6), bot = new THREE.Vector3(Math.cos(a) * 6.6, 0, Math.sin(a) * 6.6);
    legs.push([bot, top]); const d = top.clone().sub(bot), L = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, L, 12), legM);
    m.position.copy(bot).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; g.add(m);
    Bs(g, 1.4, 0.6, 1.4, concM(), bot.x, -0.1, bot.z); }
  const at = (k: number, f: number) => legs[k][0].clone().lerp(legs[k][1], f);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4;
    for (const [f0, f1] of [[0.05, 0.45], [0.45, 0.05], [0.45, 0.85], [0.85, 0.45]]) { const a = at(k, f0), b = at(n, f1), d = b.clone().sub(a), L = d.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, L, 6), legM); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; g.add(m); }
    for (const f of [0.45, 0.85]) { const a = at(k, f), b = at(n, f), d = b.clone().sub(a), L = d.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, L, 8), legM); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m); } }
  cyl(g, 0.7, 0.7, tankY - 2, legM, 0, (tankY - 2) / 2, 0, 20);
  for (let y = 0.4; y < tankY - 1; y += 0.45) bt.add(new THREE.BoxGeometry(0.6, 0.05, 0.05), metal("#9aa3ad"), 0, y, 0.95);
  for (const sx of [-0.3, 0.3]) bt.add(new THREE.BoxGeometry(0.06, tankY - 1, 0.06), metal("#9aa3ad"), sx, (tankY - 1) / 2, 0.95);
  bt.flush(g);
  return g;
}

/** nodding-donkey oil pumpjack; returns the walking beam pivot to animate (rotation.z) and the crank */
export function pumpjack(p: THREE.Object3D, x: number, z: number, s = 1, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = ry; p.add(g);
  const steel = std("#2c3440", 0.55), yel = std("#f2b51d", 0.45), red = std("#c7301f", 0.5);
  Bs(g, 7.5, 0.4, 2.2, concM(), 0, 0, 0);
  // samson post (A-frame)
  for (const sz of [-0.6, 0.6]) for (const sx of [-0.9, 0.9]) { const m = B(g, 0.22, 4.4, 0.22, yel, sx * 0.55, 2.4, sz * 0.7); m.rotation.z = -sx * 0.2; m.rotation.x = sz * 0.12; }
  const beam = new THREE.Group(); beam.position.set(0, 4.5, 0); g.add(beam);
  B(beam, 6.4, 0.42, 0.42, yel, 0.4, 0, 0);
  // horse head (front, +x)
  const hs = new THREE.Shape(); hs.moveTo(0, 0.5); hs.quadraticCurveTo(1.3, 0.5, 1.4, -0.6); hs.lineTo(1.3, -1.6); hs.lineTo(0.9, -1.6); hs.quadraticCurveTo(0.9, -0.2, 0, -0.3); hs.closePath();
  const head = mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), yel, 3.5, 0.1, -0.3, beam);
  head.userData.ink = 0.003;
  B(beam, 0.5, 0.5, 0.7, steel, 0, -0.1, 0); // saddle bearing
  // polished rod + wellhead
  cyl(g, 0.05, 0.05, 3.2, metal("#d5dbe2", 0.2), 4.95, 1.8, 0, 8); cyl(g, 0.3, 0.35, 1.0, red, 4.95, 0.8, 0, 12); B(g, 1.0, 0.18, 0.18, red, 4.95, 0.9, 0);
  // gearbox + crank + counterweights at the back
  Bs(g, 1.6, 1.4, 1.3, red, -2.6, 0.4, 0);
  const crank = new THREE.Group(); crank.position.set(-2.6, 1.6, 0); g.add(crank);
  for (const sz of [-0.85, 0.85]) { B(crank, 2.2, 0.35, 0.18, steel, 0, 0, sz); B(crank, 1.0, 0.9, 0.24, red, -1.0, 0, sz); }
  // pitman arms
  for (const sz of [-0.85, 0.85]) B(g, 0.16, 2.9, 0.16, steel, -2.9, 3.0, sz);
  cyl(g, 0.5, 0.5, 2.6, std("#b9bfc6", 0.4), -4.2, 1.3 + 0.4, 1.6, 14);
  return { g, beam, crank };
}

/** roadside billboard on a steel pole with a catwalk; the face points +z */
export function billboard(p: THREE.Object3D, x: number, z: number, ry: number, tex: THREE.Texture, w = 12, h = 5, y = 7) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const m = metal("#7d858f", 0.45);
  for (const sx of [-w * 0.28, w * 0.28]) { cyl(g, 0.28, 0.34, y, m, sx, y / 2, -0.4, 12); Bs(g, 1.1, 0.3, 1.1, concM(), sx, 0, -0.4); }
  B(g, w + 0.5, h + 0.5, 0.3, std("#e8e8e4", 0.6), 0, y + h / 2, -0.2, 0.05);
  panel(g, w, h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }), 0, y + h / 2, -0.04);
  const back = ctex("tx_bbback", 600, 250, (c) => { c.fillStyle = "#2a6fb0"; c.fillRect(0, 0, 600, 250); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, "PECAN PIE • NEXT EXIT", 300, 90, 64, 560, LAT, "900"); fit(c, "Y'all come back now", 300, 180, 44, 520, LAT, "700"); });
  panel(g, w, h, new THREE.MeshStandardMaterial({ map: back, roughness: 0.6 }), 0, y + h / 2, -0.36, Math.PI);
  B(g, w + 0.4, 0.12, 1.1, m, 0, y - 0.1, 0.35, 0.03);
  for (let i = 0; i <= 12; i++) cyl(g, 0.025, 0.025, 0.9, m, -w / 2 + (i / 12) * w, y + 0.35, 0.85, 4);
  B(g, w + 0.4, 0.06, 0.06, m, 0, y + 0.8, 0.85, 0.02);
  for (const sx of [-w * 0.32, 0, w * 0.32]) { const a = B(g, 0.08, 0.08, 1.4, m, sx, y + h + 0.5, 0.5, 0.02); a.rotation.x = 0.5; const l = B(g, 0.5, 0.18, 0.3, "#3a3f46", sx, y + h + 0.75, 1.1, 0.04); l.rotation.x = 0.6; }
  return g;
}
export const bbTex = (key: string, draw: (g: G) => void) => ctex("tx_bb" + key, 1200, 500, draw);

/** a waving cloth flag on a pole; returns the cloth to animate (vertex wave) */
export function flagPole(p: THREE.Object3D, x: number, z: number, h = 9, tex: THREE.Texture) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  cyl(g, 0.07, 0.1, h, metal("#d9dde2", 0.25), 0, h / 2, 0, 10); const ball = mesh(new THREE.SphereGeometry(0.16, 12, 8), metal("#e3b53a", 0.25), 0, h + 0.1, 0, g); ball.castShadow = false;
  Bs(g, 0.7, 0.3, 0.7, concM(), 0, 0, 0);
  const geo = new THREE.PlaneGeometry(3.3, 2.2, 22, 10); geo.translate(1.65, 0, 0);
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide })); cloth.position.set(0.05, h - 1.2, 0); cloth.castShadow = true; cloth.userData.noInk = true; g.add(cloth);
  const base = Float32Array.from(geo.attributes.position.array as Float32Array);
  const wave = (t: number) => { const P = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const xx = base[i * 3], yy = base[i * 3 + 1], k = xx / 3.3;
      P.setZ(i, k * (0.34 * Math.sin(xx * 2.1 - t * 7.5 + yy * 0.6) + 0.12 * Math.sin(xx * 4.3 - t * 11))); P.setY(i, yy - k * k * 0.18); }
    P.needsUpdate = true; geo.computeVertexNormals(); };
  wave(0); return { g, wave };
}

/** barbed-wire ranch fence along z at x (posts every 3 m, 3 wires), skipping a gap [g0, g1] for a gate */
export function ranchFence(bt: Batch, x: number, z0: number, z1: number, gap?: [number, number]) {
  const post = std("#7a5a3c", 0.95), wire = metal("#8b9096", 0.5);
  for (let z = z0; z > z1; z -= 3) { if (gap && z < gap[1] && z > gap[0]) continue; bt.add(rbox(0.14, 1.4, 0.14, 0.03), post, x, 0.7, z, 0, ((z * 13) % 7) * 0.006); }
  const segs: [number, number][] = gap ? [[gap[1], z0], [z1, gap[0]]] : [[z1, z0]];
  for (const [a, b] of segs) for (const y of [0.55, 0.9, 1.22]) bt.add(new THREE.BoxGeometry(0.02, 0.02, b - a), wire, x, y, (a + b) / 2);
}

/** ranch gate: two big posts, an arched sign across, a cattle guard grid in the drive; the arch faces +x */
export function ranchGate(p: THREE.Object3D, x: number, z: number, signTex: THREE.Texture) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  const wood = stdMap(rep(woodTex("#7b5534"), 0.3, 1.5), { roughness: 0.9 }), dark = std("#3b2a1e", 0.9), iron = std("#26272b", 0.55);
  for (const sz of [-3.4, 3.4]) { cyl(g, 0.24, 0.28, 5.6, wood, 0, 2.8, sz, 10); Bs(g, 0.9, 0.5, 0.9, std("#a99f90", 0.9), 0, 0, sz); }
  B(g, 0.36, 0.36, 7.6, wood, 0, 5.4, 0, 0.06);
  B(g, 0.2, 1.3, 4.6, dark, 0.05, 4.45, 0, 0.05);
  panel(g, 4.4, 1.15, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 }), 0.17, 4.45, 0, Math.PI / 2);
  for (const sz of [-1.8, 1.8]) B(g, 0.04, 0.6, 0.04, iron, 0.05, 5.0, sz);
  // cattle guard: steel pipes across a pit in the gravel drive
  B(g, 2.6, 0.06, 6.0, std("#2a2a2c", 0.9), 0, 0.02, 0, 0.02);
  for (let i = 0; i < 12; i++) { const c = cyl(g, 0.06, 0.06, 6.0, metal("#9a9da2", 0.35), -1.1 + i * 0.2, 0.08, 0, 8); c.rotation.x = Math.PI / 2; }
  for (const sz of [-3.05, 3.05]) B(g, 2.7, 0.22, 0.25, std("#b8b2a6", 0.9), 0, 0.1, sz, 0.03);
  // open swing gate (steel tube, swung back along the fence)
  const gate = new THREE.Group(); gate.position.set(-0.3, 0, 3.1); gate.rotation.y = 1.25; g.add(gate);
  for (const y of [0.35, 0.75, 1.15, 1.5]) B(gate, 0.07, 0.07, 3.0, std("#7f8e9c", 0.45), 0, y, 1.5, 0.03);
  for (const zz of [0, 1.5, 3.0]) B(gate, 0.07, 1.3, 0.07, std("#7f8e9c", 0.45), 0, 0.9, zz, 0.03);
  return g;
}

/** rural mailbox on a post (door faces +x), little red flag up */
export function mailbox(p: THREE.Object3D, x: number, z: number, name: THREE.Texture) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  B(g, 0.14, 1.15, 0.14, std("#6e4e33", 0.9), 0, 0.57, 0, 0.03);
  B(g, 0.5, 0.06, 0.3, std("#6e4e33", 0.9), 0, 1.16, 0, 0.02);
  const box = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 18, 1, false, 0, Math.PI), std("#3a3f8a", 0.45)); box.rotation.z = Math.PI / 2; box.rotation.y = 0; box.position.set(0, 1.19, 0); box.castShadow = true; g.add(box);
  B(g, 0.5, 0.02, 0.34, std("#3a3f8a", 0.45), 0, 1.19, 0, 0.005);
  panel(g, 0.38, 0.14, new THREE.MeshStandardMaterial({ map: name, roughness: 0.6 }), 0.02, 1.27, 0.176);
  B(g, 0.02, 0.22, 0.04, std("#d82020", 0.5), -0.05, 1.42, 0.19); B(g, 0.02, 0.08, 0.12, std("#d82020", 0.5), -0.05, 1.5, 0.24);
  return g;
}

/** a road sign on a post (face +z) */
export function roadSign(p: THREE.Object3D, x: number, z: number, ry: number, tex: THREE.Texture, w: number, h: number, y = 2.2) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const pole = metal("#a5abb3", 0.4);
  if (w > 1.6) { for (const sx of [-w * 0.3, w * 0.3]) cyl(g, 0.05, 0.05, y + h / 2, pole, sx, (y + h / 2) / 2, -0.06, 8); } else cyl(g, 0.05, 0.05, y + h / 2, pole, 0, (y + h / 2) / 2, -0.06, 8);
  B(g, w + 0.03, h + 0.03, 0.04, "#c4c9d0", 0, y + h / 2, -0.03, 0.01);
  panel(g, w, h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }), 0, y + h / 2, 0.0);
  return g;
}
export const signFace = (key: string, w: number, h: number, draw: (g: G, W: number, H: number) => void) => ctex("tx_sg" + key, w, h, (g) => draw(g, w, h));
export const speedTex = () => signFace("speed", 256, 320, (g, W, H) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.strokeStyle = "#111"; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20);
  g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "SPEED", W / 2, 58, 56, 200, LAT, "800"); fit(g, "LIMIT", W / 2, 112, 56, 200, LAT, "800"); fit(g, "75", W / 2, 228, 150, 200, LAT, "900");
});
export const wrongWayTex = () => signFace("wrong", 384, 256, (g, W, H) => {
  g.fillStyle = "#d4121e"; g.fillRect(0, 0, W, H); g.strokeStyle = "#fff"; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "WRONG", W / 2, 88, 104, 320, LAT, "900"); fit(g, "WAY", W / 2, 180, 104, 320, LAT, "900");
});
export const doNotEnterTex = () => signFace("dne", 256, 256, (g, W) => {
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, W); g.fillStyle = "#d4121e"; g.beginPath(); g.arc(W / 2, W / 2, 118, 0, 7); g.fill();
  g.fillStyle = "#fff"; g.fillRect(36, W / 2 - 20, W - 72, 40); g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "DO NOT", W / 2, 70, 40, 160, LAT, "900"); fit(g, "ENTER", W / 2, 190, 40, 160, LAT, "900");
});
export const gantryTex = (key: string, l1: string, l2: string, l3: string, shield = "") => ctex("tx_gan" + key, 768, 384, (g) => {
  g.fillStyle = "#0f6b3c"; g.beginPath(); g.roundRect(0, 0, 768, 384, 30); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.beginPath(); g.roundRect(14, 14, 740, 356, 22); g.stroke();
  let x0 = 384, bw = 680;
  if (shield) { // our own route shield (blue/red)
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(40, 60); g.lineTo(170, 60); g.quadraticCurveTo(178, 170, 105, 230); g.quadraticCurveTo(32, 170, 40, 60); g.fill();
    g.fillStyle = "#1d3f9a"; g.beginPath(); g.moveTo(48, 92); g.lineTo(162, 92); g.quadraticCurveTo(168, 168, 105, 220); g.quadraticCurveTo(42, 168, 48, 92); g.fill();
    g.fillStyle = "#d4121e"; g.fillRect(46, 66, 118, 22); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, shield, 105, 150, 64, 100, LAT, "900"); x0 = 470; bw = 540; }
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, l1, x0, 100, 92, bw, LAT, "800"); fit(g, l2, x0, 205, 92, bw, LAT, "800");
  g.fillStyle = "#f2c531"; g.fillRect(250, 268, 268, 84); g.fillStyle = "#111"; fit(g, l3, 384, 312, 56, 250, LAT, "800");
});

/** prickly pear cactus clump (flat paddles) */
export function pricklyPear(bt: Batch, x: number, z: number, s: number, seed: number) {
  const m = std("#5f9b3a", 0.8), fl = std("#ffd23a", 0.6);
  const pad = new THREE.SphereGeometry(0.35, 10, 8); pad.scale(1, 1.25, 0.32);
  const pads: [number, number, number, number][] = [[0, 0.4, 0, 0], [0.32, 0.85, 0.05, -0.5], [-0.3, 0.9, -0.04, 0.45], [0.05, 1.3, 0.02, 0.1], [0.55, 1.25, 0.0, -0.9]];
  pads.forEach(([px, py, pz, rz], i) => { if (i > 2 + (seed % 3)) return; bt.add(pad, m, x + px * s, py * s, z + pz * s, seed * 0.7, rz, 0, s);
    if (i % 2) bt.add(new THREE.SphereGeometry(0.07, 6, 5), fl, x + (px + Math.sin(rz) * -0.3) * s, (py + 0.42) * s, z + pz * s); });
}
/** bluebonnet + wildflower patch: each bluebonnet is a 0.25-0.35 m spike of 5-7 stacked florets (deep -> pale blue, white tip)
 *  on a green stem over a little leaf rosette; a few yellow / orange wildflowers mixed in. Goes into an UN-inked batch. */
export function flowers(bt: Batch, x: number, z: number, n: number, rad: number, seed: number) {
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const flo = new THREE.IcosahedronGeometry(0.03, 0), stem = new THREE.CylinderGeometry(0.006, 0.008, 1, 4), leaf = new THREE.SphereGeometry(0.05, 6, 3);
  leaf.scale(1, 0.18, 0.45); leaf.translate(0.045, 0, 0);
  const cB = [std("#4f76f2", 0.7), std("#5f86ff", 0.7), std("#7b9bff", 0.65), std("#a8bcff", 0.6)], white = std("#f4f6ff", 0.6), stemM = std("#3f7d2a", 0.9), leafM = std("#4f8f32", 0.85);
  const wild = [std("#ffcf2a", 0.7), std("#ff7a2a", 0.7), std("#e8452e", 0.7)];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = 0.25 + r() * 0.1, rot = r() * 6;
    for (let k = 0; k < 3; k++) bt.add(leaf, leafM, px, 0.025, pz, rot + k * 2.1, 0, 0);
    if (r() < 0.12) { const wm = wild[i % 3]; bt.add(stem, stemM, px, 0.1, pz, 0, 0, 0, 0.2); const pet = new THREE.SphereGeometry(0.045, 8, 4); pet.scale(1, 0.35, 1); bt.add(pet, wm, px, 0.2, pz); bt.add(flo, std("#6a3a12", 0.8), px, 0.215, pz, 0, 0, 0, 0.7); continue; }
    const stemH = h * 0.45; const st = stem.clone(); st.scale(1, stemH, 1); bt.add(st, stemM, px, stemH / 2, pz);
    const nf = 5 + Math.floor(r() * 3);
    for (let k = 0; k < nf; k++) { const f = k / (nf - 1), y = stemH + f * (h - stemH), sc = 1.25 - f * 0.65, m = k === nf - 1 ? white : cB[Math.min(3, Math.floor(f * 3.2))];
      bt.add(flo, m, px + Math.sin(k * 2.3 + rot) * 0.012, y, pz + Math.cos(k * 2.3 + rot) * 0.012, k * 0.9, 0, 0, sc); } }
}
/** a grass tuft: 3-5 thin blades fanned out from one root */
export function tuft(bt: Batch, x: number, z: number, s: number, seed: number, mats: THREE.Material[]) {
  const md = (a: number, b: number) => ((a % b) + b) % b; // seeds can be negative
  const n = 3 + md(Math.floor(seed * 7), 3);
  for (let k = 0; k < n; k++) { const a = (k / (n - 1) - 0.5) * 1.1, h = (0.16 + md(seed * 13 + k * 7, 5) * 0.025) * s;
    const g = new THREE.ConeGeometry(0.014 * s, h, 3); g.translate(0, h / 2, 0); bt.add(g, mats[md(k + Math.floor(seed), mats.length)], x, 0, z, seed * 3 + k * 0.4, a, 0); }
}
/** a white roadside delineator post with an amber / white reflector */
const litC = new Map<string, THREE.Material>();
const litc = (c: string, k: number) => { let m = litC.get(c + k); if (!m) { m = lit(c, k); litC.set(c + k, m); } return m; };
export function delineator(bt: Batch, x: number, z: number, amber = false) {
  bt.add(rbox(0.09, 1.1, 0.06, 0.015), std("#f2f2ee", 0.5), x, 0.55, z); bt.add(rbox(0.07, 0.16, 0.012, 0.004), litc(amber ? "#ffb21a" : "#ffffff", 1.4), x, 0.95, z + 0.035);
  bt.add(rbox(0.095, 0.05, 0.065, 0.01), std("#1d1f24", 0.6), x, 0.78, z);
}
/** a small cartoon airliner (white, blue tail) built along +x; materials ignore fog (it sits far up in the sky) */
export function airliner() {
  const g = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ color: "#f6f7fb", roughness: 0.4, fog: false }), b = new THREE.MeshStandardMaterial({ color: "#1d4fb8", roughness: 0.45, fog: false }), gr = new THREE.MeshStandardMaterial({ color: "#c9ced8", roughness: 0.5, fog: false });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.6, 18, 6, 14), w); body.rotation.z = Math.PI / 2; g.add(body);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 26), gr); wing.position.set(0.5, -0.6, 0); wing.rotation.y = 0.0; g.add(wing);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.2, 0.35), b); fin.position.set(-9.4, 2.8, 0); fin.rotation.z = -0.35; g.add(fin);
  const st = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 9), gr); st.position.set(-9.6, 0.4, 0); g.add(st);
  for (const zz of [-5.5, 5.5]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.7, 2.6, 12), gr); e.rotation.z = Math.PI / 2; e.position.set(1.6, -1.5, zz); g.add(e); }
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 16, 16, 1, true), b); stripe.rotation.z = Math.PI / 2; stripe.scale.set(1, 1, 1); stripe.position.y = -0.05; stripe.visible = false; g.add(stripe);
  g.traverse((o) => { o.userData.ink = 0.0012; });
  // contrail: two soft white streams trailing behind (-x), fading out
  const ct = ctex("tx_contrail", 512, 32, (c) => { const gg = c.createLinearGradient(0, 0, 512, 0); gg.addColorStop(0, "rgba(255,255,255,0)"); gg.addColorStop(0.75, "rgba(255,255,255,0.75)"); gg.addColorStop(1, "rgba(255,255,255,0.95)"); c.fillStyle = gg; c.fillRect(0, 0, 512, 32); });
  const cm = new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }); cm.userData.noInk = true;
  for (const zz of [-5.5, 5.5]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.5, 160, 10, 1, true), cm); c.rotation.z = Math.PI / 2; c.position.set(-80 - 1, -1.5, zz); c.userData.noInk = true;
    const uv = c.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i)); g.add(c); }
  return g;
}
export { flat, panel, lit, cyl, B, Bs };
