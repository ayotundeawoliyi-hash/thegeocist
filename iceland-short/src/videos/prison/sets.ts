// The sets, painted textures + simple shapes with ink outlines:
//  A (origin)  canal street: the brick prison (gate at x 0, front z -6), road z -1..7, canal z 9..15, houses both sides
//  B (x -400)  cell block corridor along z, 7 cells per side (centres z -12..12), desk + phone at the back wall
//  C (x 400)   a field of small prisons that close (X boards), the middle one becomes the hotel
//  D (x 800)   snowy Norway: modern prison, mountains, pines, the queue
import * as THREE from "three";
import { mat, mesh, box, ctex, txt, TAU, flagPole } from "../apple/lib";

const rep = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.needsUpdate = true; c.colorSpace = THREE.SRGBColorSpace; return c; };
const tm = (t: THREE.Texture, rough = 0.85) => new THREE.MeshStandardMaterial({ map: t, roughness: rough });
const pl = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, rx = -Math.PI / 2) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.rotation.x = rx; o.position.set(x, y, z); o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o; };
const bx = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

// ---------------- painted textures ----------------
const jit = (c: string, r: () => number, k = 18) => { const n = parseInt(c.slice(1), 16), d = (v: number) => Math.max(0, Math.min(255, v + Math.round((r() - 0.5) * 2 * k))); return `rgb(${d((n >> 16) & 255)},${d((n >> 8) & 255)},${d(n & 255)})`; };
export const brickT = (base: string, mortar = "#e6d6c0") => ctex("pr_brick" + base, 512, 512, (g, r) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let i = -1; i < 9; i++) { const x = i * 64 + (row % 2) * 32 + 3, y = row * 32 + 3; g.fillStyle = jit(base, r, 22); g.fillRect(x, y, 58, 26);
    g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(x, y, 58, 5); g.fillStyle = "rgba(40,10,10,0.14)"; g.fillRect(x, y + 21, 58, 5);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(40,20,20,${r() * 0.12})`; g.fillRect(x + r() * 54, y + r() * 22, 4, 3); } }
});
const cobbleT = () => ctex("pr_cobble", 512, 512, (g, r) => {
  g.fillStyle = "#5a4a40"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 12; row++) for (let i = -1; i < 12; i++) { const x = i * 46 + (row % 2) * 23 + 4, y = row * 43 + 4; g.fillStyle = jit("#a8988a", r, 14);
    g.beginPath(); g.ellipse(x + 20, y + 18, 20, 17, r() * 0.4, 0, TAU); g.fill(); g.fillStyle = "rgba(255,240,220,0.12)"; g.beginPath(); g.ellipse(x + 15, y + 12, 9, 6, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(40,25,20,0.18)"; g.beginPath(); g.ellipse(x + 22, y + 24, 14, 6, 0, 0, TAU); g.fill(); }
});
const plankT = (base: string) => ctex("pr_plank" + base, 512, 512, (g, r) => {
  g.fillStyle = "#3a2418"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = jit(base, r, 16); g.fillRect(x + 2, 0, 60, 512);
    for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(60,30,15,${0.12 + r() * 0.15})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const xx = x + 6 + r() * 50; g.moveTo(xx, 0); g.bezierCurveTo(xx + 6, 170, xx - 6, 340, xx + 3, 512); g.stroke(); }
    const ky = r() * 480; g.fillStyle = "rgba(70,35,15,0.35)"; g.beginPath(); g.ellipse(x + 30, ky, 6, 10, 0, 0, TAU); g.fill();
    g.fillStyle = "#2a1810"; g.fillRect(x + 2, (r() * 512) | 0, 60, 3); }
});
const plasterT = (base: string) => ctex("pr_plaster" + base, 256, 256, (g, r) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "60,40,40"},${r() * 0.06})`; g.fillRect(r() * 256, r() * 256, 3 + r() * 8, 3 + r() * 8); } });
const snowT = () => ctex("pr_snow", 256, 256, (g, r) => { g.fillStyle = "#eef3fa"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "150,170,210"},${r() * 0.25})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 4 + r() * 14, 2 + r() * 5, 0, 0, TAU); g.fill(); } });
const waterT = () => ctex("pr_water", 512, 512, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#3f8fa8"); gr.addColorStop(1, "#2f7690"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.16})`; g.fillRect(r() * 512, r() * 512, 20 + r() * 50, 3); } });
/** canal-house facade: windows with white frames + shutters, a door with steps (2 x 4 grid of windows) */
const facadeT = (base: string, k: number) => ctex("pr_fac" + base + k, 256, 512, (g, r) => {
  g.drawImage(brickT(base).image as CanvasImageSource, 0, 0, 512, 512, 0, 0, 256, 256); g.drawImage(brickT(base).image as CanvasImageSource, 0, 0, 512, 512, 0, 256, 256, 256);
  g.fillStyle = "rgba(255,240,220,0.10)"; g.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 4; row++) for (let c = 0; c < 2; c++) { if (row === 3 && c === (k % 2)) continue; const x = 36 + c * 112, y = 40 + row * 116;
    g.fillStyle = "#f4efe4"; g.fillRect(x - 8, y - 8, 88, 92); g.fillStyle = "#2f4f6a"; g.fillRect(x, y, 72, 76);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.moveTo(x + 6, y + 70); g.lineTo(x + 40, y + 6); g.lineTo(x + 52, y + 6); g.lineTo(x + 18, y + 70); g.fill();
    g.fillStyle = "#f4efe4"; g.fillRect(x + 33, y, 6, 76); g.fillRect(x, y + 35, 72, 6);
    if ((row + c + k) % 3 === 0) { g.fillStyle = "#e88aa8"; for (let f = 0; f < 6; f++) { g.beginPath(); g.arc(x + 6 + f * 12, y + 80, 6, 0, TAU); g.fill(); } g.fillStyle = "#4a8a3a"; g.fillRect(x - 4, y + 84, 80, 8); }
    g.strokeStyle = "#2a1c22"; g.lineWidth = 3; g.strokeRect(x - 8, y - 8, 88, 92); }
  const dx = 36 + (k % 2) * 112; g.fillStyle = ["#2f5a3a", "#7a1f2a", "#22345a"][k % 3]; g.fillRect(dx, 404, 72, 108); g.strokeStyle = "#2a1c22"; g.lineWidth = 3; g.strokeRect(dx, 404, 72, 108); g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(dx + 60, 460, 4, 0, TAU); g.fill();
  g.fillStyle = "#f4efe4"; g.beginPath(); g.arc(dx + 36, 404, 36, Math.PI, 0); g.fill(); g.strokeRect(dx, 368, 72, 36);
});
export const signT = (key: string, s: string, bg: string, fg: string, w = 1024, h = 220, px = 130) => ctex("pr_s_" + key, w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); txt(g, s, w / 2, h / 2 + 6, px, fg, { w: 900 }); });
export const flagT = (k: "nl" | "be" | "no") => ctex("pr_flag" + k, 300, 200, (g) => {
  if (k === "nl") ["#ae1c28", "#ffffff", "#21468b"].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (i * 200) / 3, 300, 67); });
  if (k === "be") ["#1a1a1a", "#fdda24", "#ef3340"].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 100, 0, 100, 200); });
  if (k === "no") { g.fillStyle = "#ba0c2f"; g.fillRect(0, 0, 300, 200); g.fillStyle = "#ffffff"; g.fillRect(82, 0, 50, 200); g.fillRect(0, 75, 300, 50); g.fillStyle = "#00205b"; g.fillRect(94, 0, 26, 200); g.fillRect(0, 87, 300, 26); }
});

// ---------------- props ----------------
const lampPost = (p: THREE.Object3D, x: number, z: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const k = mat("#2a2c34", 0.5, 0.4);
  mesh(new THREE.CylinderGeometry(0.07, 0.1, 4, 8), k, 0, 2, 0, g); box(g, 0.5, 0.6, 0.5, k, 0, 4.1, 0, 0.05); mesh(new THREE.BoxGeometry(0.36, 0.42, 0.36), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.2) }), 0, 4.1, 0, g); mesh(new THREE.ConeGeometry(0.42, 0.35, 4).rotateY(Math.PI / 4), k, 0, 4.55, 0, g); };
const tree = (p: THREE.Object3D, x: number, z: number, s = 1, snow = false) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.4, 8), mat("#6a4a32", 0.9), 0, 1.2, 0, g);
  if (snow) { for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(1.4 - i * 0.35, 1.6, 10), mat(i === 2 ? "#eef3fa" : "#2f6a4a", 0.9), 0, 2.2 + i * 0.9, 0, g); }
  else { mesh(new THREE.SphereGeometry(1.3, 16, 12), mat("#5aa04a", 0.85), 0, 3.3, 0, g); mesh(new THREE.SphereGeometry(0.9, 14, 10), mat("#6ab85a", 0.85), 0.6, 3.9, 0.3, g); } };
export const bike = (p: THREE.Object3D, x: number, z: number, ry: number, col: string) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const fm = mat(col, 0.4, 0.2), k = mat("#1d1d22", 0.6);
  for (const s of [-0.55, 0.55]) mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24), k, s, 0.36, 0, g);
  const bar = (a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a), m = mesh(new THREE.CylinderGeometry(0.03, 0.03, d.length(), 6), fm, 0, 0, 0, g); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const V = (a: number, b: number) => new THREE.Vector3(a, b, 0);
  bar(V(-0.55, 0.36), V(-0.05, 0.78)); bar(V(-0.05, 0.78), V(0.45, 0.78)); bar(V(0.45, 0.78), V(0.55, 0.36)); bar(V(-0.55, 0.36), V(0.0, 0.36)); bar(V(0, 0.36), V(-0.05, 0.78)); bar(V(0, 0.36), V(0.45, 0.78)); bar(V(0.45, 0.78), V(0.42, 1.0));
  box(g, 0.25, 0.06, 0.12, mat("#3a2a20", 0.8), -0.08, 0.84, 0, 0.02); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6).rotateX(Math.PI / 2), k, 0.42, 1.0, 0, g);
  const basket = box(g, 0.3, 0.22, 0.34, mat("#c9a06a", 0.9), 0.62, 0.9, 0, 0.03); basket.visible = col.length % 2 === 0; return g; };
const bench = (p: THREE.Object3D, x: number, z: number, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const w = mat("#8a5a34", 0.8), k = mat("#2a2c34", 0.5, 0.4);
  for (let i = 0; i < 3; i++) box(g, 1.8, 0.06, 0.14, w, 0, 0.5, -0.18 + i * 0.18, 0.02); for (let i = 0; i < 2; i++) box(g, 1.8, 0.14, 0.05, w, 0, 0.75 + i * 0.2, -0.28, 0.02);
  for (const s of [-0.8, 0.8]) box(g, 0.06, 0.5, 0.5, k, s, 0.25, 0, 0.02); };
const barsAt = (p: THREE.Object3D, w: number, h: number, n: number, x: number, y: number, z: number, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); const k = mat("#3a3d47", 0.4, 0.6);
  for (let i = 0; i < n; i++) mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 6), k, -w / 2 + (w * (i + 0.5)) / n, h / 2, 0, g);
  for (const yy of [0.04, h * 0.5, h - 0.04]) mesh(new THREE.BoxGeometry(w, 0.07, 0.07), k, 0, yy, 0, g); return g; };
const window_ = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  box(g, 1.1, 1.4, 0.12, mat("#d9cdb8", 0.8), 0, 0, 0, 0.03); bx(g, 0.86, 1.16, 0.05, new THREE.MeshStandardMaterial({ color: "#2a3448", roughness: 0.3 }), 0, 0, 0.05); barsAt(g, 0.86, 1.16, 4, 0, -0.58, 0.1); return g; };

/** step-gabled canal house: front at +z of its group */
const house = (p: THREE.Object3D, x: number, z: number, w: number, h: number, col: string, k: number, ry = 0) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const d = 8;
  const side = tm(rep(brickT(col), w / 3, h / 3)), front = tm(facadeT(col, k));
  bx(g, w, h, d, [side, side, mat("#5a4a48", 0.9), side, front, side], 0, h / 2, 0);
  const sh = new THREE.Shape(), s = w / 2; sh.moveTo(-s, 0); const steps = 3, hh = w * 0.85;
  for (let i = 0; i < steps; i++) { const xx = -s + (i * s) / steps, yy = (i * hh) / steps; sh.lineTo(xx, yy + hh / steps); sh.lineTo(xx + s / steps, yy + hh / steps); }
  sh.lineTo(s / steps * 0.5, hh + 0.4); sh.lineTo(-s / steps * 0.5, hh + 0.4);
  for (let i = steps - 1; i >= 0; i--) { const xx = s - (i * s) / steps, yy = (i * hh) / steps; sh.lineTo(xx - s / steps, yy + hh / steps); sh.lineTo(xx, yy + hh / steps); }
  sh.lineTo(s, 0); sh.closePath();
  const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }), tm(rep(brickT(col), w / 3, w / 3))); gm.position.set(0, h, d / 2 - 0.5); gm.castShadow = gm.receiveShadow = true; g.add(gm);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.62, d - 0.6, 4, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), mat("#5a3a34", 0.9)); roof.scale.set(1, 1, 1); roof.position.set(0, h + w * 0.3, -0.4); roof.castShadow = true; g.add(roof);
  box(g, 0.5, 0.25, 0.5, mat("#f4efe4", 0.8), 0, h + hh + 0.5, d / 2 - 0.25, 0.03); // hoist beam
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6).rotateX(Math.PI / 2), mat("#3a2a20", 0.7), 0, h + hh * 0.75, d / 2 + 0.2, g);
  return g;
};

/** the prison: brick block, towers, gate with two swinging iron doors, barred windows, sign, NL flag */
export const prison = (p: THREE.Object3D, x: number, z: number, w: number, h: number, d: number, sign: string, towers = true) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const B = tm(rep(brickT("#8a3a2a"), w / 3, h / 3));
  bx(g, w, h, d, B, 0, h / 2, -d / 2);
  bx(g, w + 0.6, 0.5, d + 0.6, mat("#d9cdb8", 0.8), 0, h + 0.25, -d / 2); // cornice
  for (let i = 0; i < Math.floor(w / 1.6); i++) if (i % 2 === 0) box(g, 0.8, 0.6, 0.6, mat("#8a3a2a", 0.8), -w / 2 + 0.6 + i * 1.6, h + 0.75, -0.3, 0.04); // battlements
  // gate
  const gw = Math.min(4, w * 0.3), gh = Math.min(4.6, h * 0.55);
  bx(g, gw + 1.2, gh + 1.0, 0.5, tm(rep(plasterT("#d9cdb8"), 1, 1)), 0, (gh + 1.0) / 2, 0.2);
  bx(g, gw, gh, 0.3, mat("#3a3440", 0.9), 0, gh / 2, 0.36);
  const doors: THREE.Group[] = [];
  for (const s of [-1, 1]) { const hinge = new THREE.Group(); hinge.position.set(s * gw / 2, 0, 0.55); g.add(hinge); const dr = new THREE.Group(); dr.position.x = -s * gw / 4; hinge.add(dr);
    bx(dr, gw / 2, gh, 0.12, tm(rep(plankT("#6a4a32"), 0.5, 1)), 0, gh / 2, 0); for (let i = 0; i < 3; i++) box(dr, gw / 2, 0.14, 0.18, mat("#2a2c34", 0.4, 0.6), 0, 0.5 + i * (gh - 1) / 2, 0.04, 0.02);
    mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 14), mat("#2a2c34", 0.4, 0.7), -s * gw / 4 + s * 0.2, gh * 0.48, 0.12, dr); doors.push(hinge); }
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(gw + 2.2, 0.62), new THREE.MeshStandardMaterial({ map: signT(sign, sign, "#f2e8d0", "#2a1c22"), roughness: 0.7 })); sg.position.set(0, gh + 1.35, 0.47); g.add(sg);
  box(g, gw + 2.4, 0.78, 0.12, mat("#2a2c34", 0.5, 0.4), 0, gh + 1.35, 0.4, 0.03);
  // windows
  for (let row = 0; row < 2; row++) for (let i = 0; i < Math.floor(w / 3); i++) { const xx = -w / 2 + 1.5 + i * 3; if (Math.abs(xx) < gw / 2 + 1.2 && row === 0) continue; window_(g, xx, h * 0.32 + row * h * 0.36, 0.05); }
  if (towers) for (const s of [-1, 1]) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, h + 3, 20), tm(rep(brickT("#8a3a2a"), 5, (h + 3) / 3))); tw.position.set(s * w / 2, (h + 3) / 2, -0.6); tw.castShadow = tw.receiveShadow = true; g.add(tw);
    mesh(new THREE.ConeGeometry(3.0, 3.4, 20), mat("#3a4a5a", 0.7), s * w / 2, h + 4.7, -0.6, g); window_(g, s * w / 2, h * 0.7, 2.0); }
  const nl = flagPole(g, flagT("nl"), w / 2 - 3, -2, h + 4, 2.2);
  return { g, doors, nl, gw, gh };
};

export type Sets = { A: THREE.Group; B: THREE.Group; C: THREE.Group; D: THREE.Group; pris: ReturnType<typeof prison>; small: ReturnType<typeof prison>[]; boards: THREE.Group[];
  hotel: THREE.Group; cellDoors: Record<string, THREE.Group>; hotelCell: THREE.Group; beCell: THREE.Group; phone: THREE.Group; buses: THREE.Group[]; water: THREE.Mesh; windmill: THREE.Group; noFlag: THREE.Mesh; noPole: THREE.Group; sky: THREE.Mesh; tumble: THREE.Mesh; lamps: THREE.Mesh[]; heaters: THREE.Mesh[]; chair: THREE.Group; sacks: THREE.Group; cafe: THREE.Group };

export const buildSets = (root: THREE.Group): Sets => {
  const A = new THREE.Group(), B = new THREE.Group(), C = new THREE.Group(), D = new THREE.Group(); root.add(A, B, C, D);
  // sky dome (follows the camera)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: ctex("pr_sky", 64, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#5aa8f0"); gr.addColorStop(0.45, "#a8d4ff"); gr.addColorStop(0.52, "#fbe6c8"); gr.addColorStop(1, "#fbe6c8"); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); }) }));
  sky.userData.noInk = true; sky.renderOrder = -10; root.add(sky);
  for (let i = 0; i < 26; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("pr_cloud", 256, 128, (g) => { g.fillStyle = "#ffffff"; for (const [x, y, r] of [[70, 80, 40], [120, 60, 52], [175, 78, 40], [130, 92, 40]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.fillStyle = "rgba(170,190,230,0.45)"; g.fillRect(30, 100, 200, 28); }), fog: false, depthWrite: false }));
    const a = (i / 26) * TAU; c.position.set(Math.cos(a) * 600 + 400, 160 + (i % 4) * 40, Math.sin(a) * 600 - 200); c.scale.set(140, 70, 1); root.add(c); }

  // ---------- A: canal street ----------
  const cob = tm(rep(cobbleT(), 90, 22));
  pl(240, 60, cob, 0, 0, -21, A); pl(240, 40, cob, 0, 0, 35, A);
  const water = pl(240, 6, new THREE.MeshStandardMaterial({ map: rep(waterT(), 20, 1), roughness: 0.15, metalness: 0.1 }), 0, -0.7, 12, A);
  for (const zz of [9, 15]) bx(A, 240, 1.0, 0.6, tm(rep(brickT("#9a4a32"), 80, 0.4)), 0, -0.45, zz);
  // bridge
  const br = new THREE.Group(); A.add(br); bx(br, 6, 0.4, 7.4, tm(rep(brickT("#9a4a32"), 2, 2)), 0, 0.15, 12); for (const s of [-1, 1]) { bx(br, 0.3, 0.9, 7.4, tm(rep(brickT("#9a4a32"), 2, 0.3)), s * 2.85, 0.6, 12); }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.3, 8, 20, Math.PI), mat("#9a4a32", 0.8)); arch.rotation.y = Math.PI / 2; arch.position.set(0, -1.6, 12); A.add(arch);
  const pris = prison(A, 0, -6, 34, 10, 20, "GEVANGENIS");
  const cols = ["#b8553a", "#7a3a2c", "#d9a35a", "#5a6f8a", "#a8442e", "#e0c28a", "#8a5a7a", "#c86a3a"];
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const w = 5.6 + (i % 3) * 0.6, xx = s * (22 + i * 6.4); house(A, xx, -10, w, 9 + (i % 4) * 1.6, cols[(i * 3 + (s > 0 ? 1 : 0)) % cols.length], i); }
  for (let i = -18; i <= 18; i++) house(A, i * 6.5, 24, 6.0, 9 + ((i + 20) % 4) * 1.5, cols[(i + 40) % cols.length], i + 20, Math.PI);
  for (let i = -10; i <= 10; i++) { if (Math.abs(i) < 1) continue; tree(A, i * 9 + 2, 8.0, 0.9 + (i % 3) * 0.1); lampPost(A, i * 9 - 2.5, 7.6); }
  for (let i = 0; i < 16; i++) bike(A, -40 + i * 2.2 + (i > 7 ? 46 : 0), 7.9, Math.PI / 2 + 0.25, ["#c8423a", "#2f4f86", "#3f9a4a", "#1d1d22", "#f2c230", "#e88aa8"][i % 6]);
  for (const xx of [-14, 14]) bench(A, xx, 7.2, Math.PI);
  // railing along the canal
  for (let i = -60; i <= 60; i++) mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), mat("#2a2c34", 0.5, 0.4), i * 2, 0.45, 8.8, A);
  bx(A, 240, 0.08, 0.08, mat("#2a2c34", 0.5, 0.4), 0, 0.9, 8.8);
  // café on the quay (friends' table): awning, tables, chairs
  const cafe = new THREE.Group(); cafe.position.set(30, 0, 4); A.add(cafe);
  const aw = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 3.2), new THREE.MeshStandardMaterial({ map: ctex("pr_awning", 256, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f4efe4" : "#c8423a"; g.fillRect(i * 16, 0, 16, 64); } }), roughness: 0.8 })); aw.position.set(0, 3.2, -4.4); aw.rotation.x = 0.18; aw.castShadow = true; cafe.add(aw);
  for (const [tx, tz] of [[-2.6, -1], [0, 0.4], [2.6, -1]] as [number, number][]) { mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), mat("#f4efe4", 0.6), tx, 0.95, tz, cafe); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), mat("#2a2c34", 0.5, 0.4), tx, 0.47, tz, cafe);
    for (const k of [0, 1]) { mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10), mat(k ? "#f2c230" : "#ffffff", 0.3), tx - 0.2 + k * 0.4, 1.08, tz, cafe); } }
  // windmill far away
  const windmill = new THREE.Group(); windmill.position.set(-120, 0, -70); A.add(windmill);
  mesh(new THREE.CylinderGeometry(3, 5, 16, 8), mat("#7a4a32", 0.8), 0, 8, 0, windmill); mesh(new THREE.ConeGeometry(4, 5, 8), mat("#3a4a5a", 0.7), 0, 18.5, 0, windmill);
  const sails = new THREE.Group(); sails.position.set(0, 16, 4.6); windmill.add(sails); for (let i = 0; i < 4; i++) { const sl = box(sails, 1.6, 12, 0.15, mat("#f4efe4", 0.8), 0, 6, 0, 0.05); sl.geometry = sl.geometry.clone().translate(0, 0, 0); const arm = new THREE.Group(); arm.rotation.z = (i * TAU) / 4; arm.add(sl); sails.add(arm); }
  windmill.userData.sails = sails;
  // buses
  const buses: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) { const b = new THREE.Group(); A.add(b); const bt = ctex("pr_bus", 512, 128, (g) => { g.fillStyle = "#f4efe4"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#2a3448"; g.fillRect(20, 16, 472, 50);
      for (let k = 0; k < 9; k++) { g.fillStyle = "#f08a2c"; g.beginPath(); g.arc(50 + k * 52, 52, 13, 0, TAU); g.fill(); g.fillStyle = "#f7f5f0"; g.beginPath(); g.arc(50 + k * 52, 36, 15, 0, TAU); g.fill(); g.fillStyle = "#241726"; g.fillRect(44 + k * 52, 33, 3, 4); g.fillRect(53 + k * 52, 33, 3, 4); }
      ["#1a1a1a", "#fdda24", "#ef3340"].forEach((c, k) => { g.fillStyle = c; g.fillRect(0, 84 + k * 12, 512, 12); }); txt(g, "BELGIË", 400, 116, 18, "#ffffff", { w: 900 }); });
    const bm = tm(bt, 0.5); bx(b, 9.5, 2.8, 2.5, [mat("#f4efe4"), mat("#f4efe4"), mat("#e8e2d4"), mat("#f4efe4"), bm, bm], 0, 1.9, 0);
    for (const wx of [-3.2, 3.2]) for (const s of [-1, 1]) { const wh = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16).rotateX(Math.PI / 2), mat("#1d1d22", 0.8), wx, 0.5, s * 1.15, b); wh.userData.wheel = true; }
    bx(b, 0.1, 1.2, 2.2, new THREE.MeshStandardMaterial({ color: "#2a3448", roughness: 0.3 }), 4.76, 2.4, 0); b.rotation.y = 0; buses.push(b); }

  // ---------- B: cell block ----------
  B.position.set(-400, 0, 0);
  pl(14, 36, tm(rep(plankT("#a87a52"), 4, 10)), 0, 0, 0, B);
  const wallM = tm(rep(plasterT("#e8dcc4"), 3, 2)), lowM = mat("#5a7a6a", 0.8);
  const ceil = bx(B, 14, 0.2, 36, mat("#d9cdb8", 0.9), 0, 4.0, 0); ceil.castShadow = false;
  bx(B, 14, 4, 0.3, wallM, 0, 2, -17); bx(B, 14, 4, 0.3, wallM, 0, 2, 17.5);
  for (const s of [-1, 1]) bx(B, 0.3, 4, 36, wallM, s * 6.2, 2, 0);
  const cellDoors: Record<string, THREE.Group> = {}; const lamps: THREE.Mesh[] = []; const heaters: THREE.Mesh[] = [];
  let hotelCell = new THREE.Group(), beCell = new THREE.Group();
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const zc = -12 + 4 * i;
    bx(B, 4.0, 4, 0.2, wallM, s * 4.1, 2, zc - 2); if (i === 6) bx(B, 4.0, 4, 0.2, wallM, s * 4.1, 2, zc + 2);
    bx(B, 0.08, 1.0, 3.9, lowM, s * 6.0, 0.5, zc); // dado paint on the back wall
    const front = new THREE.Group(); front.position.set(s * 2.05, 0, zc); B.add(front); barsAt(front, 1.2, 3.6, 4, 0, 0, -1.35, Math.PI / 2);
    const door = new THREE.Group(); front.add(door); barsAt(door, 2.7, 3.6, 9, 0, 0, 0.6, Math.PI / 2); cellDoors[`${s}_${i}`] = door;
    bx(B, 0.14, 0.2, 4, mat("#3a3d47", 0.4, 0.6), s * 2.05, 3.7, zc);
    // contents
    const c = new THREE.Group(); c.position.set(s * 4.1, 0, zc); B.add(c);
    if (s === 1 && i === 5) hotelCell = c; else if (s === -1 && i === 2) beCell = c;
    if (!(s === -1 && i === 3) && !(s === 1 && i === 5)) { box(c, 2.0, 0.45, 0.95, mat("#7a7f8a", 0.6, 0.3), s * 0.7, 0.35, -1.3, 0.04); box(c, 1.9, 0.14, 0.9, mat(["#6a8ab0", "#b0a06a", "#8a6a9a"][i % 3], 0.9), s * 0.7, 0.62, -1.3, 0.05); box(c, 0.45, 0.14, 0.7, mat("#f4f1ea", 0.9), s * 1.45, 0.75, -1.3, 0.06);
      mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 14), mat("#f4f1ea", 0.3), s * 1.6, 0.22, 1.3, c); box(c, 0.5, 0.06, 0.32, mat("#8a5a34", 0.7), s * 1.75, 1.6, 1.0, 0.02); }
    const hb = mesh(new THREE.BoxGeometry(0.12, 0.6, 1.0), mat("#d9d4c8", 0.5, 0.3, {}, "heater" + s + i), s * 1.9, 0.6, 0.2, c); heaters.push(hb);
    window_(c, s * 1.95, 2.7, 0, -s * Math.PI / 2);
  }
  for (let i = 0; i < 8; i++) { const lz = -14 + 4 * i; mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4), mat("#2a2c34"), 0, 3.6, lz, B); mesh(new THREE.ConeGeometry(0.4, 0.3, 14, 1, true), mat("#3a5a4a", 0.5, 0.2, { side: THREE.DoubleSide }), 0, 3.25, lz, B);
    const bulb = mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1) }), 0, 3.12, lz, B); lamps.push(bulb); }
  // furniture cell: one lonely chair
  const chair = new THREE.Group(); chair.position.set(-4.4, 0, 0); B.add(chair); const cw = tm(rep(plankT("#a87a52"), 0.3, 0.3));
  box(chair, 0.6, 0.08, 0.6, cw, 0, 0.55, 0, 0.02); box(chair, 0.6, 0.7, 0.08, cw, 0, 0.95, -0.28, 0.02); for (const [a, b2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(chair, 0.06, 0.55, 0.06, cw, a * 0.26, 0.27, b2 * 0.26, 0.01);
  // hotel cell dressing (shown only for the hotel shots)
  const hc = new THREE.Group(); hotelCell.add(hc); hc.userData.hotel = true;
  box(hc, 2.2, 0.55, 1.6, mat("#f4f1ea", 0.8), 0.6, 0.3, -0.9, 0.06); box(hc, 2.25, 0.16, 1.65, mat("#c8202c", 0.9), 0.6, 0.62, -0.9, 0.06); for (const k of [-0.4, 0.4]) box(hc, 0.55, 0.18, 0.5, mat("#ffffff", 0.9), 1.45, 0.78, -0.9 + k, 0.08);
  box(hc, 0.1, 1.2, 1.8, mat("#8a5a34", 0.7), 1.8, 1.2, -0.9, 0.03);
  mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.6, 12), mat("#e8c45a", 0.3, 0.6), 1.4, 0.9, 1.2, hc); mesh(new THREE.ConeGeometry(0.35, 0.4, 16, 1, true), mat("#fbe6c8", 0.8, 0, { side: THREE.DoubleSide, emissive: new THREE.Color("#ffb060"), emissiveIntensity: 0.6 }), 1.4, 1.35, 1.2, hc);
  box(hc, 0.7, 0.55, 0.5, mat("#8a5a34", 0.7), 1.4, 0.28, 1.2, 0.03);
  mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.3, 10), mat("#5a7fd0", 0.3), 1.2, 0.7, 1.4, hc); for (let f = 0; f < 5; f++) mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(["#e88aa8", "#f2c230", "#c8423a"][f % 3], 0.6), 1.2 + Math.cos(f) * 0.1, 0.95 + (f % 2) * 0.06, 1.4 + Math.sin(f) * 0.1, hc);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshStandardMaterial({ map: ctex("pr_art", 256, 170, (g) => { g.fillStyle = "#7cc4ff"; g.fillRect(0, 0, 256, 170); g.fillStyle = "#5aa04a"; g.fillRect(0, 110, 256, 60); g.fillStyle = "#f2c230"; g.beginPath(); g.arc(190, 50, 22, 0, TAU); g.fill(); g.fillStyle = "#7a4a32"; g.fillRect(60, 60, 26, 60); g.fillStyle = "#f4efe4"; g.fillRect(40, 40, 66, 10); g.fillRect(68, 18, 10, 56); }), roughness: 0.7 })); art.position.set(1.85, 2.2, -0.9); art.rotation.y = -Math.PI / 2; hc.add(art);
  box(hc, 1.6, 0.04, 1.2, mat("#c9a06a", 0.9), 0.1, 0.02, 0.4, 0.01);
  // Belgian flag + packed cell marker
  const bfl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshStandardMaterial({ map: flagT("be"), roughness: 0.8 })); bfl.position.set(-1.9, 2.4, -0.6); bfl.rotation.y = Math.PI / 2; beCell.add(bfl); bfl.userData.be = true;
  // desk + phone at the back wall; hidden poster
  box(B, 2.4, 0.1, 1.0, tm(rep(plankT("#8a5a34"), 0.5, 0.2)), 0, 1.0, -15.6, 0.02); for (const s of [-1, 1]) box(B, 0.1, 1.0, 0.9, mat("#5a3a24", 0.8), s * 1.1, 0.5, -15.6, 0.02);
  const phone = new THREE.Group(); phone.position.set(0.3, 1.05, -15.5); B.add(phone); box(phone, 0.5, 0.22, 0.4, mat("#c8202c", 0.35), 0, 0.11, 0, 0.06); box(phone, 0.6, 0.12, 0.14, mat("#c8202c", 0.35), 0, 0.3, 0, 0.05); mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16).rotateX(Math.PI / 2 - 0.4), mat("#f4f1ea", 0.4), 0, 0.15, 0.2, phone);
  box(B, 0.3, 0.4, 0.4, mat("#f4f1ea", 0.5), -0.7, 1.25, -15.6, 0.04); window_(B, 2.0, 2.4, -16.8);
  const post = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshStandardMaterial({ map: ctex("pr_poster", 256, 340, (g) => { g.fillStyle = "#f2e8d0"; g.fillRect(0, 0, 256, 340); txt(g, "RULES", 128, 50, 44, "#2a1c22"); for (let l = 0; l < 7; l++) { g.fillStyle = "rgba(40,30,40,0.35)"; g.fillRect(30, 100 + l * 26, 196 - (l % 3) * 30, 8); } txt(g, "subscribe", 128, 310, 22, "#c8202c", { w: 700 }); }), roughness: 0.8 })); post.position.set(-2.2, 2.2, -16.84); B.add(post);

  // ---------- C: field of small prisons, one becomes the hotel ----------
  C.position.set(400, 0, 0);
  pl(260, 200, tm(rep(ctex("pr_grass", 256, 256, (g, r) => { g.fillStyle = "#7ab05a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,110,40" : "170,210,110"},0.35)`; g.fillRect(r() * 256, r() * 256, 2, 6); } }), 40, 30)), 0, 0, -30, C);
  pl(8, 30, cob, 0, 0.01, 6, C);
  const small: ReturnType<typeof prison>[] = [], boards: THREE.Group[] = [];
  const spots: [number, number][] = [[0, -10], [-22, -10], [22, -10], [-44, -30], [-14, -38], [14, -38], [44, -30], [-30, -58], [30, -58], [0, -62]];
  for (const [sx, sz] of spots) { const pr = prison(C, sx, sz, 14, 7, 10, sx === 0 && sz === -10 ? "GEVANGENIS " : "GEVANGENIS", false); small.push(pr);
    const bd = new THREE.Group(); bd.position.set(sx, pr.gh / 2, sz + 0.9); C.add(bd); for (const s of [-1, 1]) { const b = box(bd, pr.gw + 1.2, 0.5, 0.15, tm(rep(plankT("#b08050"), 0.4, 0.1)), 0, 0, 0, 0.03); b.rotation.z = s * 0.85; }
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), new THREE.MeshStandardMaterial({ map: signT("closed", "GESLOTEN", "#c8202c", "#ffffff", 512, 150, 90), roughness: 0.7 })); cl.position.z = 0.12; bd.add(cl); boards.push(bd); }
  for (let i = 0; i < 40; i++) tree(C, -110 + (i * 37) % 220, -80 - (i % 5) * 8, 1 + (i % 3) * 0.3);
  // hotel dressing on the middle prison
  const hotel = new THREE.Group(); C.add(hotel); hotel.position.set(0, 0, -10);
  const hs = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.3), new THREE.MeshBasicMaterial({ map: signT("hotel", "★ HOTEL ★", "#1d1d22", "#f2c230", 1024, 220, 150), color: new THREE.Color(1.3, 1.3, 1.3) })); hs.position.set(0, 7.9, 0.3); hotel.add(hs);
  box(hotel, 5.2, 0.12, 2.2, mat("#c8202c", 0.8), 0, 4.4, 1.3, 0.04);
  box(hotel, 2.4, 0.03, 9, mat("#c8202c", 0.9), 0, 0.02, 4.6, 0.01);
  for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 14), mat("#f4efe4", 0.6), s * 2.6, 0.3, 1.0, hotel); mesh(new THREE.SphereGeometry(0.55, 14, 10), mat("#4a8a3a", 0.9), s * 2.6, 0.95, 1.0, hotel); for (let f = 0; f < 4; f++) mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(["#e88aa8", "#f2c230"][f % 2], 0.6), s * 2.6 + Math.cos(f * 1.7) * 0.4, 1.2, 1.0 + Math.sin(f * 1.7) * 0.4, hotel);
    for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), mat("#e8c45a", 0.3, 0.7), s * 1.3, 0.5, 2 + k * 2, hotel); }
  for (let i = 0; i < 5; i++) { const su = box(hotel, 0.5, 0.7, 0.25, mat(["#c8423a", "#2f4f86", "#e8c45a", "#3fa8a0", "#8a5ac8"][i], 0.5), -1.8 + i * 0.4 + (i > 2 ? 2.4 : 0), 0.35, 3.2 + (i % 2) * 0.5, 0.06); su.rotation.y = i * 0.4; }
  const tumble = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshStandardMaterial({ color: "#a8804a", wireframe: true })); tumble.userData.noInk = true; C.add(tumble);

  // ---------- D: snowy Norway ----------
  D.position.set(800, 0, 0);
  pl(400, 300, tm(rep(snowT(), 40, 30)), 0, 0, -40, D);
  const conc = tm(rep(plasterT("#c9ccd2"), 4, 2));
  bx(D, 30, 9, 16, conc, -6, 4.5, -9); bx(D, 30.6, 0.4, 16.6, mat("#eef3fa", 0.9), -6, 9.2, -9);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) window_(D, -19 + i * 3, 3 + row * 3.4, -0.95);
  bx(D, 3, 3.6, 0.4, mat("#3a4a5a", 0.5, 0.3), 0, 1.8, -0.9);
  const ns = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.9), new THREE.MeshStandardMaterial({ map: signT("fengsel", "FENGSEL", "#f4f1ea", "#1d3a7a", 1024, 160, 110), roughness: 0.7 })); ns.position.set(0, 4.3, -0.68); D.add(ns);
  flagPole(D, flagT("no"), -14, 1, 9, 2.4);
  for (let i = 0; i < 9; i++) { const m = mesh(new THREE.ConeGeometry(30 + (i % 3) * 12, 40 + (i % 4) * 14, 6), mat("#8a9ab8", 0.9), -160 + i * 42, 18 + (i % 4) * 7, -150 - (i % 3) * 30, D); m.castShadow = false;
    const cap = mesh(new THREE.ConeGeometry(12 + (i % 3) * 5, 16 + (i % 4) * 5.6, 6), mat("#f4f7fc", 0.9), -160 + i * 42, 38 + (i % 4) * 7 + (40 + (i % 4) * 14) / 2 - (16 + (i % 4) * 5.6) / 2 - 2, -150 - (i % 3) * 30, D); cap.castShadow = false; }
  for (let i = 0; i < 46; i++) tree(D, -70 + ((i * 29) % 150), -30 - ((i * 17) % 60), 1.2 + (i % 4) * 0.25, true);
  for (let i = 0; i < 10; i++) tree(D, 10 + i * 5, 8 + (i % 2) * 3, 1.0, true);
  // money sacks (for "Norway pays millions") + the NO flag pole at the Dutch gate
  const sacks = new THREE.Group(); A.add(sacks); sacks.position.set(4.5, 0, -1.2);
  const noPole = new THREE.Group(); A.add(noPole); const noFlag = flagPole(noPole, flagT("no"), -6.5, -1.5, 7, 2.2);
  return { A, B, C, D, pris, small, boards, hotel, cellDoors, hotelCell: hc, beCell, phone, buses, water, windmill, noFlag, noPole, sky, tumble, lamps, heaters, chair, sacks, cafe };
};
