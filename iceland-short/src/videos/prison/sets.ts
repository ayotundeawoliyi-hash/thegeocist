// The sets, painted textures + simple shapes with ink outlines:
//  A (origin)  canal street: the brick prison (gate at x 0, front z -6), road z -1..7, canal z 9..15, houses both sides
//  B (x -400)  cell block corridor along z, 7 cells per side (centres z -12..12), desk + phone at the back wall
//  C (x 400)   a field of small prisons that close (X boards), the middle one becomes the hotel
//  D (x 800)   snowy Norway: modern prison, mountains, pines, the queue
import * as THREE from "three";
import { mat, mesh, box, ctex, txt, TAU, flagPole, rbox } from "../apple/lib";

const rep = (t: THREE.Texture, rx: number, ry: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.needsUpdate = true; c.colorSpace = THREE.SRGBColorSpace; return c; };
const tm = (t: THREE.Texture, rough = 0.85) => new THREE.MeshStandardMaterial({ map: t, roughness: rough });
const pl = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, rx = -Math.PI / 2) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.rotation.x = rx; o.position.set(x, y, z); o.receiveShadow = true; o.userData.noInk = true; p.add(o); return o; };
const bx = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) => { const mn = Math.min(w, h, d), o = new THREE.Mesh(Math.max(w, h, d) < 4 && mn > 0.03 ? rbox(w, h, d, Math.min(0.05, mn * 0.2)) : new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

// ---------------- painted textures ----------------
const jit = (c: string, r: () => number, k = 18) => { const n = parseInt(c.slice(1), 16), o = Math.round((r() - 0.5) * 2 * k), d = (v: number) => Math.max(0, Math.min(255, v + o + Math.round((r() - 0.5) * k * 0.25))); return `rgb(${d((n >> 16) & 255)},${d((n >> 8) & 255)},${d(n & 255)})`; };
export const brickT = (base: string, mortar = "#e6d6c0") => ctex("pr_brick" + base, 512, 512, (g, r) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let i = -1; i < 9; i++) { const x = i * 64 + (row % 2) * 32 + 3, y = row * 32 + 3; g.fillStyle = jit(base, r, 22); g.fillRect(x, y, 58, 26);
    g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(x, y, 58, 5); g.fillStyle = "rgba(40,10,10,0.14)"; g.fillRect(x, y + 21, 58, 5);
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(40,20,20,${r() * 0.12})`; g.fillRect(x + r() * 54, y + r() * 22, 4, 3); } }
});
/** Dutch street: red-brown klinker bricks in herringbone with sand joints */
const cobbleT = () => ctex("pr_klinker", 512, 512, (g, r) => {
  g.fillStyle = "#c2ae8e"; g.fillRect(0, 0, 512, 512);
  const u = 16, cols = ["#8a3a2e", "#7a3428", "#93432f", "#6e3029", "#80402f", "#9a4c38"];
  const brick = (x: number, y: number, w: number, h: number) => { g.fillStyle = jit(cols[(r() * cols.length) | 0], r, 14); g.fillRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4);
    g.fillStyle = "rgba(255,230,200,0.10)"; g.fillRect(x + 1.2, y + 1.2, w - 2.4, 2.5); g.fillStyle = "rgba(30,10,10,0.18)"; g.fillRect(x + 1.2, y + h - 3.6, w - 2.4, 2.4);
    if (r() < 0.3) { g.fillStyle = "rgba(20,10,10,0.15)"; g.fillRect(x + 2 + r() * (w - 6), y + 2 + r() * (h - 6), 3, 2); } };
  for (let m = -20; m <= 20; m++) for (let k = -40; k <= 40; k++) { const x = k * u + 2 * u * m, y = k * u - 2 * u * m;
    for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { const X = x + dx, Y = y + dy; if (X > -3 * u && X < 512 + u && Y > -3 * u && Y < 512 + u) { brick(X, Y, 2 * u, u); brick(X, Y + u, u, 2 * u); } } }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(40,30,25,${r() * 0.06})`; g.beginPath(); g.arc(r() * 512, r() * 512, 6 + r() * 30, 0, TAU); g.fill(); }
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
/** canal-house facade (512 x 1024): 3 windows x 4 floors of white sash windows (6 panes), stone lintels, shutters,
 *  a cornice band, a front door with fanlight + stoop on the ground floor, some flower boxes */
const facadeT = (base: string, k: number, painted = false) => ctex("pr_fac2" + base + k + painted, 512, 1024, (g, r) => {
  if (painted) { g.fillStyle = base; g.fillRect(0, 0, 512, 1024); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "255,255,255" : "60,40,40"},${r() * 0.05})`; g.fillRect(r() * 512, r() * 1024, 4 + r() * 10, 3 + r() * 8); } }
  else { const bt = brickT(base).image as CanvasImageSource; for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 512; x += 256) g.drawImage(bt, 0, 0, 512, 512, x, y, 256, 256); }
  const shut = ["#2f5a3a", "#7a1f2a", "#22345a", "#1d1d22"][k % 4], white = "#f6f1e6", ink = "#2a1c22";
  const sash = (x: number, y: number, w: number, h: number, sh: boolean) => {
    g.fillStyle = "#e8e0d0"; g.fillRect(x - 10, y - 26, w + 20, 18); g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(x - 10, y - 26, w + 20, 18); // lintel
    g.fillStyle = white; g.fillRect(x - 6, y - 6, w + 12, h + 12); const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#5a7a96"); gr.addColorStop(0.5, "#2f465e"); gr.addColorStop(1, "#24364a"); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,0.28)"; g.beginPath(); g.moveTo(x + 4, y + h * 0.55); g.lineTo(x + w * 0.55, y + 4); g.lineTo(x + w * 0.7, y + 4); g.lineTo(x + 4, y + h * 0.72); g.fill();
    if (r() < 0.4) { g.fillStyle = r() < 0.5 ? "#f4efe4" : "#e8d8b8"; g.fillRect(x, y, w, h * 0.3); g.fillStyle = "rgba(0,0,0,0.12)"; for (let c = 0; c < 6; c++) g.fillRect(x + (c * w) / 6, y, 2, h * 0.3); } // curtain
    g.fillStyle = white; g.fillRect(x, y + h / 2 - 3, w, 6); g.fillRect(x + w / 2 - 2.5, y, 5, h); for (const f of [1 / 3, 2 / 3]) { g.fillRect(x, y + (h / 2) * f - 1.5, w, 3); g.fillRect(x, y + h / 2 + (h / 2) * f - 1.5, w, 3); }
    g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x - 6, y - 6, w + 12, h + 12);
    g.fillStyle = "#e8e0d0"; g.fillRect(x - 10, y + h + 6, w + 20, 10); g.strokeRect(x - 10, y + h + 6, w + 20, 10); // sill
    if (sh) for (const sx of [x - 6 - w / 2.4, x + w + 6]) { g.fillStyle = shut; g.fillRect(sx, y - 6, w / 2.4, h + 12); g.fillStyle = "rgba(255,255,255,0.12)"; for (let l = 0; l < 10; l++) g.fillRect(sx + 3, y + l * (h / 10), w / 2.4 - 6, 3); g.strokeRect(sx, y - 6, w / 2.4, h + 12); }
    if (r() < 0.35) { g.fillStyle = "#6a4a32"; g.fillRect(x - 4, y + h + 14, w + 8, 14); for (let f = 0; f < 7; f++) { g.fillStyle = ["#e2453c", "#f2c230", "#e88aa8", "#ffffff"][f % 4]; g.beginPath(); g.arc(x + 6 + f * (w / 6.5), y + h + 10, 7, 0, TAU); g.fill(); } g.fillStyle = "#3f7a3a"; g.fillRect(x - 2, y + h + 12, w + 4, 4); }
  };
  const sh = k % 3 === 1;
  for (let row = 0; row < 3; row++) for (let c = 0; c < 3; c++) sash(46 + c * 160, 70 + row * 230, 100, 160 - row * 12, sh);
  // ground floor: door with fanlight + stoop, big window
  g.fillStyle = "#e8e0d0"; g.fillRect(0, 760, 512, 14); g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(0, 760, 512, 14);
  const dx = k % 2 ? 54 : 332, door = ["#2f5a3a", "#7a1f2a", "#22345a", "#1d1d22", "#3a6a7a"][k % 5];
  g.fillStyle = white; g.fillRect(dx - 12, 800, 136, 224); g.fillStyle = door; g.fillRect(dx, 860, 112, 164); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(dx, 860, 112, 164);
  for (const [px, py] of [[dx + 10, 872], [dx + 60, 872], [dx + 10, 944], [dx + 60, 944]]) g.strokeRect(px, py, 42, 62);
  g.fillStyle = "#2f465e"; g.beginPath(); g.arc(dx + 56, 860, 50, Math.PI, 0); g.fill(); g.strokeStyle = white; g.lineWidth = 4; for (let a = 0; a < 5; a++) { g.beginPath(); g.moveTo(dx + 56, 860); g.lineTo(dx + 56 + Math.cos(Math.PI + (a * Math.PI) / 4) * 50, 860 + Math.sin(Math.PI + (a * Math.PI) / 4) * 50); g.stroke(); }
  g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(dx + 96, 950, 5, 0, TAU); g.fill(); g.fillStyle = "#b8b0a0"; g.fillRect(dx - 20, 1006, 152, 18);
  sash(k % 2 ? 230 : 40, 820, 200, 150, false);
  g.fillStyle = "#f2c230"; g.fillRect(dx + 30, 836, 52, 14); g.fillStyle = ink; g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.fillText(String(10 + k * 2), dx + 56, 847); // house number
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
  const tr = mesh(new THREE.CylinderGeometry(0.12, 0.22, 3.2, 8), mat("#5a4434", 0.9), 0, 1.6, 0, g); tr.rotation.z = 0.04 * Math.sin(x);
  if (snow) { for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(1.4 - i * 0.35, 1.6, 10), mat(i === 2 ? "#eef3fa" : "#2f6a4a", 0.9), 0, 2.2 + i * 0.9, 0, g); return; }
  mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.4, 6), mat("#5a4434", 0.9), 0.4, 3.4, 0, g).rotation.z = -0.6; mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.4, 6), mat("#5a4434", 0.9), -0.4, 3.5, 0.1, g).rotation.z = 0.6;
  const greens = ["#4a8a3a", "#5a9a44", "#3f7a34", "#6aa84e", "#558f3e"];
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, rr = i ? 0.9 + (i % 3) * 0.25 : 0, sz = i ? 0.8 + ((i * 7) % 4) * 0.12 : 1.2;
    const b = mesh(new THREE.IcosahedronGeometry(sz, 1), mat(greens[(i + Math.abs(Math.round(x))) % 5], 0.9), Math.cos(a) * rr, 4.1 + (i % 3) * 0.45 - (i ? 0.2 : -0.3), Math.sin(a) * rr * 0.8, g); b.scale.y = 0.85; } };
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
const tileT = () => ctex("pr_tiles", 512, 512, (g, r) => { g.fillStyle = "#8a8680"; g.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = jit("#b9b4aa", r, 10); g.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(60,55,50,${r() * 0.1})`; g.fillRect(i * 64 + r() * 60, j * 64 + r() * 60, 3, 2); } } });
const redLaneT = () => ctex("pr_redlane", 512, 128, (g, r) => { g.fillStyle = "#a8403a"; g.fillRect(0, 0, 512, 128); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,20,20" : "220,140,130"},${r() * 0.18})`; g.fillRect(r() * 512, r() * 128, 2, 2); } g.fillStyle = "#f4f1ea"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 2, 36, 5); });
const bikeSignT = () => ctex("pr_bikesign", 256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = "#f4f1ea"; g.lineWidth = 14; g.beginPath(); g.arc(70, 170, 46, 0, TAU); g.stroke(); g.beginPath(); g.arc(186, 170, 46, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(70, 170); g.lineTo(110, 90); g.lineTo(186, 170); g.moveTo(110, 90); g.lineTo(160, 90); g.lineTo(186, 170); g.moveTo(98, 76); g.lineTo(126, 76); g.moveTo(160, 90); g.lineTo(150, 64); g.stroke(); });
const slateT = (c: string) => ctex("pr_slate" + c, 256, 256, (g, r) => { g.fillStyle = "#1e1e24"; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { g.fillStyle = jit(c, r, 12); g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 3); } });
const linoT = () => ctex("pr_lino", 512, 512, (g, r) => { g.fillStyle = "#b5a88e"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,80,60" : "240,230,210"},${r() * 0.09})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 6, 1 + r() * 3, r() * 3, 0, TAU); g.fill(); } g.strokeStyle = "rgba(80,70,55,0.35)"; g.lineWidth = 2; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); } });
/** a triangular roof prism: ridge along z, width w, height hr, length d */
const prism = (w: number, hr: number, d: number, m: THREE.Material) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, hr); sh.closePath(); const ge = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); ge.translate(0, 0, -d / 2); const o = new THREE.Mesh(ge, m); o.castShadow = o.receiveShadow = true; return o; };
const planter = (p: THREE.Object3D, x: number, z: number, w = 1.6) => { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); bx(g, w, 0.55, 0.6, tm(rep(plankT("#8a5a34"), 0.5, 0.2)), 0, 0.28, 0);
  bx(g, w - 0.1, 0.05, 0.5, mat("#4a3426", 0.95), 0, 0.56, 0); const cs = ["#e2253c", "#f2c230", "#f08a2c", "#e88aa8", "#ffffff"];
  for (let i = 0; i < Math.round(w * 9); i++) { const tx = -w / 2 + 0.1 + ((i * 0.37) % 1) * (w - 0.2), tz = -0.2 + ((i * 0.61) % 1) * 0.4, hh = 0.25 + (i % 3) * 0.05;
    mesh(new THREE.CylinderGeometry(0.012, 0.012, hh, 4), mat("#4a8a3a", 0.8), tx, 0.56 + hh / 2, tz, g); const fl = mesh(new THREE.CylinderGeometry(0.06, 0.035, 0.12, 6), mat(cs[i % 5], 0.6), tx, 0.6 + hh, tz, g); fl.userData.noInk = true;
    if (i % 2) { const lf = mesh(new THREE.BoxGeometry(0.03, 0.18, 0.07), mat("#5a9a44", 0.8), tx + 0.04, 0.66, tz, g); lf.rotation.z = -0.3; lf.userData.noInk = true; } } return g; };
/** concertina razor wire along x (one tube mesh) */
const razor = (p: THREE.Object3D, x0: number, x1: number, y: number, z: number, rr = 0.24) => { const L = x1 - x0, pts: THREE.Vector3[] = [], n = Math.max(8, Math.round(Math.abs(L) / 0.38) * 14);
  for (let i = 0; i <= n; i++) { const u = i / n, a = u * (Math.abs(L) / 0.38) * TAU; pts.push(new THREE.Vector3(x0 + L * u, y + Math.sin(a) * rr, z + Math.cos(a) * rr)); }
  const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.014, 4), mat("#b4b8c0", 0.3, 0.8)); o.userData.noInk = true; p.add(o); return o; };
const meshT = () => ctex("pr_mesh", 64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = "#7a7e86"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); });
/** security fence along x from x0 to x1 at z: posts, chain-link mesh, top rail, razor-wire coil */
const fenceRun = (p: THREE.Object3D, x0: number, x1: number, z: number, h = 2.6) => { const L = Math.abs(x1 - x0), cx = (x0 + x1) / 2, sg = Math.sign(x1 - x0) || 1, pm = mat("#8a8e96", 0.5, 0.4);
  for (let d = 0; d <= L + 0.01; d += 2.5) box(p, 0.1, h, 0.1, pm, x0 + sg * d, h / 2, z, 0.02); bx(p, L, 0.06, 0.06, pm, cx, h - 0.03, z); bx(p, L, 0.05, 0.05, pm, cx, 0.1, z);
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(L, h), new THREE.MeshStandardMaterial({ map: rep(meshT(), L * 2, h * 2), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); fm.position.set(cx, h / 2, z); fm.userData.noInk = true; p.add(fm);
  for (let d = 0.25; d < L; d += 0.45) { const c = mesh(new THREE.TorusGeometry(0.2, 0.018, 4, 10), mat("#a4a8b0", 0.35, 0.7), x0 + sg * d, h + 0.2, z, p); c.rotation.y = 0.5; c.userData.noInk = true; } };
const bollard = (p: THREE.Object3D, x: number, z: number) => { mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.9, 10), mat("#6a2a22", 0.6), x, 0.45, z, p); const b = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), mat("#f4f1ea", 0.5), x, 0.78, z, p); b.userData.noInk = true; mesh(new THREE.SphereGeometry(0.07, 10, 6, 0, TAU, 0, Math.PI / 2), mat("#6a2a22", 0.6), x, 0.9, z, p); };
const bin = (p: THREE.Object3D, x: number, z: number) => { mesh(new THREE.CylinderGeometry(0.32, 0.28, 1.0, 14), mat("#2f6a3a", 0.5), x, 0.5, z, p); mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 14), mat("#245a30", 0.5), x, 1.03, z, p); mesh(new THREE.BoxGeometry(0.3, 0.06, 0.02), mat("#1d1d22"), x, 0.9, z + 0.31, p); };
const cafeSet = (p: THREE.Object3D, x: number, z: number, col: string) => { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  mesh(new THREE.ConeGeometry(1.5, 0.6, 8, 1, true), mat(col, 0.7, 0, { side: THREE.DoubleSide }), 0, 2.5, 0, g); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), mat("#e8e8ec", 0.4, 0.5), 0, 1.25, 0, g);
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 16), mat("#f4f1ea", 0.5), 0, 0.75, 0, g); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), mat("#2a2c34", 0.5, 0.4), 0, 0.37, 0, g);
  for (const a of [0, 2.1, 4.2]) { const cx = Math.cos(a) * 0.75, cz = Math.sin(a) * 0.75; box(g, 0.42, 0.05, 0.42, mat("#8a5a34", 0.7), cx, 0.45, cz, 0.02); const bk = box(g, 0.42, 0.45, 0.04, mat("#8a5a34", 0.7), cx * 1.25, 0.68, cz * 1.25, 0.02); bk.rotation.y = -a + Math.PI / 2;
    for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 4), mat("#2a2c34"), cx + lx, 0.22, cz + lz, g); }
  mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 8), mat("#ffffff", 0.3), 0.1, 0.83, 0.05, g); mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.14, 8), mat("#f2c230", 0.3), -0.12, 0.84, -0.04, g); return g; };
const cabin = (p: THREE.Object3D, x: number, z: number, col: string, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  bx(g, 6, 3.2, 5, tm(rep(plankT(col), 3, 1)), 0, 1.6, 0); for (const sx of [-3, 3]) for (const sz of [-2.5, 2.5]) box(g, 0.2, 3.3, 0.2, mat("#f4f1ea", 0.7), sx, 1.65, sz, 0.02);
  const rf = prism(6.8, 2.4, 5.8, mat("#3a3238", 0.8)); rf.rotation.y = Math.PI / 2; rf.position.y = 3.2; g.add(rf); const sn = prism(7.0, 2.5, 6.0, mat("#f4f7fc", 0.9)); sn.rotation.y = Math.PI / 2; sn.position.y = 3.35; sn.scale.set(1, 1, 1); g.add(sn);
  for (const wx of [-1.6, 1.6]) { box(g, 1.0, 1.1, 0.1, mat("#f4f1ea", 0.7), wx, 1.8, 2.52, 0.02); const gl = mesh(new THREE.PlaneGeometry(0.8, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.15, 0.6) }), wx, 1.8, 2.58, g); gl.userData.noInk = true; }
  box(g, 1.0, 2.0, 0.1, mat("#f4f1ea", 0.7), 0, 1.0, 2.52, 0.02); bx(g, 0.8, 1.9, 0.06, mat("#2f4a6a", 0.6), 0, 0.95, 2.56); box(g, 0.6, 1.6, 0.6, tm(rep(brickT("#6a3a2a"), 0.3, 0.6)), 1.5, 5.0, -1, 0.03); return g; };
const window_ = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  box(g, 1.1, 1.4, 0.12, mat("#d9cdb8", 0.8), 0, 0, 0, 0.03); bx(g, 0.86, 1.16, 0.05, new THREE.MeshStandardMaterial({ color: "#2a3448", roughness: 0.3 }), 0, 0, 0.05); barsAt(g, 0.86, 1.16, 4, 0, -0.58, 0.1);
  box(g, 1.4, 0.22, 0.2, mat("#e8e0d0", 0.8), 0, 0.82, 0.04, 0.03); box(g, 0.26, 0.36, 0.24, mat("#f0e8d8", 0.8), 0, 0.86, 0.06, 0.03); box(g, 1.36, 0.12, 0.3, mat("#e8e0d0", 0.8), 0, -0.76, 0.1, 0.03); return g; };

/** Amsterdam-style canal house: brick or painted facade, one of four gables (step, neck, bell, spout) with white coping,
 *  an oculus window, a hoist beam, a pitched roof behind */
const house = (p: THREE.Object3D, x: number, z: number, w: number, h: number, col: string, k: number, ry = 0) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const d = 9;
  const painted = k % 5 === 3, fcol = painted ? ["#f4efe4", "#e8d8b8", "#cfd8dc", "#f2e4c8"][k % 4] : col;
  const side = tm(rep(brickT(col), w / 3, h / 3)), front = tm(facadeT(fcol, k, painted));
  bx(g, w, h, d, [side, side, mat("#4a3a38", 0.9), side, front, side], 0, h / 2, 0);
  const s = w / 2, kind = k % 4, sh = new THREE.Shape(), gh = kind === 1 ? w * 1.0 : w * 0.8;
  if (kind === 0) { const n = 4; sh.moveTo(-s, 0); for (let i = 0; i < n; i++) { const xx = -s + (i * s * 0.75) / n, yy = (i * gh) / n; sh.lineTo(xx, yy + gh / n); sh.lineTo(xx + (s * 0.75) / n, yy + gh / n); }
    sh.lineTo(s * 0.25, gh + 0.3); sh.lineTo(-s * 0.25, gh + 0.3); for (let i = n - 1; i >= 0; i--) { const xx = s - (i * s * 0.75) / n, yy = (i * gh) / n; sh.lineTo(xx - (s * 0.75) / n, yy + gh / n); sh.lineTo(xx, yy + gh / n); } sh.lineTo(s, 0); }
  else if (kind === 1) { sh.moveTo(-s, 0); sh.lineTo(-s, 0.5); sh.quadraticCurveTo(-s * 0.4, 0.6, -s * 0.38, gh * 0.4); sh.lineTo(-s * 0.38, gh * 0.92); sh.quadraticCurveTo(0, gh * 1.12, s * 0.38, gh * 0.92); sh.lineTo(s * 0.38, gh * 0.4); sh.quadraticCurveTo(s * 0.4, 0.6, s, 0.5); sh.lineTo(s, 0); }
  else if (kind === 2) { sh.moveTo(-s, 0); sh.bezierCurveTo(-s * 0.9, gh * 0.5, -s * 0.2, gh * 0.55, -s * 0.3, gh * 0.95); sh.quadraticCurveTo(0, gh * 1.1, s * 0.3, gh * 0.95); sh.bezierCurveTo(s * 0.2, gh * 0.55, s * 0.9, gh * 0.5, s, 0); }
  else { sh.moveTo(-s, 0); sh.lineTo(-s * 0.35, gh * 0.75); sh.lineTo(-s * 0.35, gh); sh.lineTo(s * 0.35, gh); sh.lineTo(s * 0.35, gh * 0.75); sh.lineTo(s, 0); }
  sh.closePath();
  const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }), painted ? mat(fcol, 0.85) : tm(rep(brickT(col), w / 3, w / 3))); gm.position.set(0, h, d / 2 - 0.5); gm.castShadow = gm.receiveShadow = true; g.add(gm);
  const coping = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), mat("#f6f1e6", 0.7)); coping.scale.set(1.06, 1.05, 1); coping.position.set(0, h - 0.05, d / 2 - 0.62); g.add(coping);
  bx(g, w + 0.3, 0.35, 0.4, mat("#f6f1e6", 0.7), 0, h + 0.05, d / 2 + 0.05); // cornice
  const oc = mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshStandardMaterial({ color: "#2f465e", roughness: 0.3 }), 0, h + gh * 0.5, d / 2 + 0.02, g); oc.userData.noInk = true;
  mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 20), mat("#f6f1e6", 0.7), 0, h + gh * 0.5, d / 2 + 0.05, g);
  const hb = box(g, 0.14, 0.14, 1.0, mat("#2a2228", 0.7), 0, h + gh * 0.82, d / 2 + 0.3, 0.02); void hb; mesh(new THREE.TorusGeometry(0.08, 0.02, 4, 10), mat("#2a2c34", 0.5, 0.5), 0, h + gh * 0.82 - 0.14, d / 2 + 0.75, g);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.6, d - 0.8, 4, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), mat("#3a3238", 0.85)); roof.position.set(0, h + Math.min(gh, w * 0.62) * 0.48, -0.6); roof.scale.y = 1.0; roof.castShadow = true; g.add(roof);
  return g;
};
/** the prison: brick block, towers, gate with two swinging iron doors, barred windows, sign, NL flag */
export const prison = (p: THREE.Object3D, x: number, z: number, w: number, h: number, d: number, sign: string, towers = true) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const B = tm(rep(brickT("#8a3a2a"), w / 3, h / 3));
  bx(g, w, h, d, B, 0, h / 2, -d / 2);
  bx(g, w + 0.6, 0.5, d + 0.6, mat("#d9cdb8", 0.8), 0, h + 0.25, -d / 2); // cornice
  const roof = prism(w + 0.8, Math.min(5, d * 0.32), d + 0.8, tm(rep(slateT("#4a4e5a"), w / 3, 2))); roof.position.set(0, h + 0.5, -d / 2); g.add(roof);
  for (let i = 0; i < 3; i++) { const cx = -w / 3 + (i * w) / 3; box(g, 0.9, 2.2, 0.9, tm(rep(brickT("#7a3424"), 0.4, 0.8)), cx, h + 2.6, -d / 2 - 1.2, 0.03); box(g, 1.1, 0.2, 1.1, mat("#d9cdb8", 0.8), cx, h + 3.75, -d / 2 - 1.2, 0.03); }
  for (let i = 0; i < Math.max(2, Math.floor(w / 9)); i++) { const dxx = -w / 2 + w / (Math.max(2, Math.floor(w / 9)) + 1) * (i + 1); if (Math.abs(dxx) < 2) continue; const dm = new THREE.Group(); dm.position.set(dxx, h + 0.9, 0.0); g.add(dm);
    bx(dm, 1.4, 1.4, 1.6, mat("#e8e0d0", 0.8), 0, 0.7, -0.6); const dr = prism(1.7, 0.7, 1.8, mat("#4a4e5a", 0.8)); dr.position.set(0, 1.4, -0.6); dm.add(dr); bx(dm, 0.8, 0.9, 0.05, new THREE.MeshStandardMaterial({ color: "#2a3448", roughness: 0.2 }), 0, 0.7, 0.22); }
  // gate
  const gw = Math.min(4, w * 0.3), gh = Math.min(4.6, h * 0.55);
  bx(g, gw + 1.2, gh + 1.0, 0.5, tm(rep(plasterT("#d9cdb8"), 1, 1)), 0, (gh + 1.0) / 2, 0.2);
  bx(g, gw, gh, 0.3, mat("#3a3440", 0.9), 0, gh / 2, 0.36);
  const doors: THREE.Group[] = [];
  for (const s of [-1, 1]) { const hinge = new THREE.Group(); hinge.position.set(s * gw / 2, 0, 0.55); g.add(hinge); const dr = new THREE.Group(); dr.position.x = -s * gw / 4; hinge.add(dr);
    const stl = mat("#58626e", 0.42, 0.65); bx(dr, gw / 2, gh, 0.14, stl, 0, gh / 2, 0); for (const py of [gh * 0.27, gh * 0.73]) box(dr, gw / 2 - 0.3, gh * 0.36, 0.06, mat("#4a535e", 0.45, 0.65), 0, py, 0.09, 0.03);
    for (let i = 0; i < 2; i++) bx(dr, gw / 2, 0.1, 0.16, mat("#2a2c34", 0.4, 0.6), 0, 0.08 + i * (gh - 0.16), 0.02); box(dr, 0.34, 0.2, 0.05, mat("#2a2c34", 0.4, 0.6), 0, gh * 0.62, 0.13, 0.02);
    mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 14), mat("#2a2c34", 0.4, 0.7), -s * gw / 4 + s * 0.2, gh * 0.48, 0.12, dr); doors.push(hinge); }
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(gw + 2.2, 0.62), new THREE.MeshStandardMaterial({ map: signT(sign, sign, "#f2e8d0", "#2a1c22"), roughness: 0.7 })); sg.position.set(0, gh + 1.35, 0.47); g.add(sg);
  box(g, gw + 2.4, 0.78, 0.12, mat("#2a2c34", 0.5, 0.4), 0, gh + 1.35, 0.4, 0.03);
  // windows
  const rows = h > 8 ? [0.26, 0.55, 0.82] : [0.33, 0.72], dk = new THREE.MeshStandardMaterial({ color: "#1c222c", roughness: 0.3 }), bar = mat("#3a3e46", 0.35, 0.7), cst = mat("#cfc8b8", 0.85);
  rows.forEach((ry, row) => { for (let i = 0; i < Math.floor((w - 2) / 2.1); i++) { const xx = -w / 2 + 1.6 + i * 2.1; if (Math.abs(xx) < gw / 2 + 1.3 && row === 0) continue; const y = h * ry;
    box(g, 0.95, 1.35, 0.1, cst, xx, y, 0.04, 0.03); bx(g, 0.62, 1.05, 0.04, dk, xx, y, 0.1); for (let q = 0; q < 5; q++) bx(g, 0.04, 1.05, 0.05, bar, xx - 0.24 + q * 0.12, y, 0.13); for (const hy of [-0.3, 0.3]) bx(g, 0.62, 0.04, 0.05, bar, xx, y + hy, 0.13);
    box(g, 1.05, 0.1, 0.2, cst, xx, y - 0.72, 0.1, 0.02); } });
  razor(g, -w / 2 - 0.3, w / 2 + 0.3, h + 0.75, 0.45); for (let fx = -w / 2 + 3; fx < w / 2 - 2; fx += 6) { box(g, 0.5, 0.26, 0.4, mat("#2a2c34", 0.5, 0.5), fx, h - 0.6, 0.3, 0.04); const fl = mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.55, 1.3) }), fx, h - 0.75, 0.5, g); fl.rotation.x = Math.PI / 2 + 0.5; fl.userData.noInk = true; }
  if (towers) for (const s of [-1, 1]) { const T = new THREE.Group(); T.position.set(s * (w / 2 + 1.1), 0, -1.6); g.add(T); const con = mat("#bdb8ad", 0.9), H = h + 4;
    mesh(new THREE.CylinderGeometry(1.0, 1.15, H, 24), con, 0, H / 2, 0, T); mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.25, 24), con, 0, H + 0.1, 0, T);
    const gl = mesh(new THREE.CylinderGeometry(1.5, 1.4, 1.5, 24, 1, true), new THREE.MeshStandardMaterial({ color: "#2a3a4c", roughness: 0.1, metalness: 0.4, side: THREE.DoubleSide }), 0, H + 1.0, 0, T); gl.userData.noInk = true;
    for (let q = 0; q < 8; q++) { const a2 = (q / 8) * TAU; mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), mat("#e8e4da", 0.6), Math.cos(a2) * 1.47, H + 1.0, Math.sin(a2) * 1.47, T); }
    mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.2, 24), mat("#e8e4da", 0.7), 0, H + 1.85, 0, T); mesh(new THREE.ConeGeometry(1.7, 0.6, 24), mat("#3a3e46", 0.6), 0, H + 2.25, 0, T);
    mesh(new THREE.TorusGeometry(1.6, 0.04, 6, 28).rotateX(Math.PI / 2), mat("#2a2c34", 0.5, 0.5), 0, H + 0.75, 0, T);
    const sl = new THREE.Group(); sl.position.set(s * -0.9, H + 2.0, 0.9); T.add(sl); mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.45, 16).rotateX(Math.PI / 2 - 0.35), mat("#2a2c34", 0.4, 0.6), 0, 0, 0, sl);
    const lens = mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.75, 1.5) }), 0, -0.08, 0.24, sl); lens.rotation.x = -0.35; lens.userData.noInk = true; }
  // facade detail: stone quoins, plinth, string course, gutter + drainpipes, lanterns, cameras, plaque, intercom, street sign
  const stone = mat("#ece4d4", 0.8), dark = mat("#5a5450", 0.85), iron = mat("#2a2c34", 0.5, 0.5);
  for (const sx of [-1, 1]) for (let i = 0; i < Math.floor(h / 0.6); i++) box(g, i % 2 ? 0.55 : 0.85, 0.28, 0.12, stone, sx * (w / 2 - (i % 2 ? 0.28 : 0.43)), 0.3 + i * 0.6, 0.06, 0.02);
  bx(g, w, 0.8, 0.16, dark, 0, 0.4, 0.08); bx(g, w, 0.18, 0.14, stone, 0, h * 0.405, 0.07); bx(g, w + 0.4, 0.18, 0.3, iron, 0, h - 0.05, 0.15);
  for (const sx of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.06, 0.06, h - 0.1, 8), iron, sx * (w / 2 - 1.3), (h - 0.1) / 2, 0.2, g); box(g, 0.2, 0.25, 0.2, iron, sx * (w / 2 - 1.3), 0.12, 0.25, 0.02);
    const ln = new THREE.Group(); ln.position.set(sx * (gw / 2 + 0.95), gh * 0.72, 0.6); g.add(ln); box(ln, 0.08, 0.08, 0.45, iron, 0, 0.3, -0.2, 0.01); box(ln, 0.34, 0.08, 0.34, iron, 0, 0.18, 0, 0.02); box(ln, 0.34, 0.08, 0.34, iron, 0, -0.32, 0, 0.02);
    const gl = mesh(new THREE.BoxGeometry(0.26, 0.42, 0.26), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.35, 0.75) }), 0, -0.07, 0, ln); gl.userData.noInk = true; mesh(new THREE.ConeGeometry(0.26, 0.22, 4).rotateY(Math.PI / 4), iron, 0, 0.33, 0, ln);
    const cam = new THREE.Group(); cam.position.set(sx * (w / 2 - 0.5), h - 0.9, 0.3); cam.rotation.y = -sx * 0.5; g.add(cam); box(cam, 0.06, 0.06, 0.4, iron, 0, 0, -0.15, 0.01); box(cam, 0.22, 0.2, 0.45, mat("#e8e8ec", 0.4), 0, -0.05, 0.15, 0.04); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10).rotateX(Math.PI / 2), mat("#101014", 0.2), 0, -0.05, 0.4, cam); }
  box(g, 0.7, 0.45, 0.05, mat("#b08a4a", 0.35, 0.7), gw / 2 + 1.0, 1.7, 0.5, 0.02); box(g, 0.16, 0.26, 0.08, mat("#c9ccd2", 0.4, 0.5), -gw / 2 - 0.85, 1.4, 0.5, 0.02);
  const ssn = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.36), new THREE.MeshStandardMaterial({ map: signT("straat" + sign, "Gevangenisstraat", "#1d4f9a", "#ffffff", 1024, 230, 120), roughness: 0.4 })); ssn.position.set(-w / 2 + 2.2, 3.4, 0.12); g.add(ssn);
  const nl = towers ? flagPole(g, flagT("nl"), w / 2 - 3, -2, h + 4, 2.2) : (null as unknown as THREE.Mesh);
  return { g, doors, nl, gw, gh };
};

export type Sets = { boat: THREE.Group; A: THREE.Group; B: THREE.Group; C: THREE.Group; D: THREE.Group; pris: ReturnType<typeof prison>; small: ReturnType<typeof prison>[]; boards: THREE.Group[];
  hotel: THREE.Group; cellDoors: Record<string, THREE.Group>; hotelCell: THREE.Group; beCell: THREE.Group; phone: THREE.Group; buses: THREE.Group[]; water: THREE.Mesh; windmill: THREE.Group; noFlag: THREE.Mesh; noPole: THREE.Group; sky: THREE.Mesh; tumble: THREE.Mesh; lamps: THREE.Mesh[]; heaters: THREE.Mesh[]; chair: THREE.Group; sacks: THREE.Group; cafe: THREE.Group };

export const buildSets = (root: THREE.Group): Sets => {
  const A = new THREE.Group(), B = new THREE.Group(), C = new THREE.Group(), D = new THREE.Group(); root.add(A, B, C, D);
  // sky dome (follows the camera)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: ctex("pr_sky", 64, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#5aa8f0"); gr.addColorStop(0.45, "#a8d4ff"); gr.addColorStop(0.52, "#fbe6c8"); gr.addColorStop(1, "#fbe6c8"); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); }) }));
  sky.userData.noInk = true; sky.renderOrder = -10; root.add(sky);

  // ---------- A: canal street ----------
  const cob = tm(rep(cobbleT(), 90, 22));
  pl(240, 60, cob, 0, 0, -21, A); pl(240, 40, cob, 0, 0, 35, A);
  const tiles = tm(rep(tileT(), 100, 1.04), 0.8);
  pl(240, 2.5, tiles, 0, 0.02, -4.75, A); bx(A, 240, 0.12, 0.24, mat("#9a968e", 0.8), 0, 0.06, -3.5);
  pl(240, 2.4, tiles, 0, 0.02, 7.6, A); bx(A, 240, 0.12, 0.24, mat("#9a968e", 0.8), 0, 0.06, 6.38);
  pl(240, 1.8, tm(rep(redLaneT(), 30, 1), 0.7), 0, 0.015, 5.4, A);
  for (let i = -5; i <= 5; i++) { const bs = pl(1.1, 1.1, new THREE.MeshBasicMaterial({ map: bikeSignT(), transparent: true, color: new THREE.Color(0.9, 0.88, 0.85) }), i * 22 + 7, 0.02, 5.4, A); bs.rotation.z = Math.PI / 2; }
  for (let x = -60; x <= 60; x += 1.6) if (Math.abs(x) > 3.2 && !(x > 26 && x < 34)) bollard(A, x, -3.28);
  planter(A, -4.2, -5.1); for (const sx of [-1, 1]) bin(A, sx * 10.5, -4.0);
  { const bo = new THREE.Group(); bo.position.set(4.35, 0, -4.8); A.add(bo); bx(bo, 1.5, 2.45, 1.4, mat("#e8e4da", 0.6), 0, 1.22, 0); bx(bo, 1.75, 0.16, 1.65, mat("#2a2c34", 0.5), 0, 2.53, 0); bx(bo, 1.52, 0.22, 1.42, mat("#1d4f9a", 0.5), 0, 2.25, 0);
    for (const [px, pz, ry] of [[0, 0.71, 0], [-0.76, 0, -Math.PI / 2]] as [number, number, number][]) { const gl = mesh(new THREE.PlaneGeometry(1.1, 0.75), new THREE.MeshStandardMaterial({ color: "#3a5068", roughness: 0.1, metalness: 0.3 }), px, 1.55, pz, bo); gl.rotation.y = ry; gl.userData.noInk = true; }
    box(bo, 1.2, 0.06, 0.3, mat("#c9ccd2", 0.5, 0.4), 0, 1.12, 0.85, 0.01); const lt = mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.2, 0.95) }), 0.2, 1.55, 0.68, bo); lt.userData.noInk = true;
    box(bo, 0.3, 1.0, 0.3, mat("#2a2c34", 0.5), -1.05, 0.5, 0.95, 0.03); const arm = new THREE.Group(); arm.position.set(-1.05, 0.95, 0.95); arm.rotation.z = 1.35; bo.add(arm);
    for (let q = 0; q < 6; q++) bx(arm, 0.5, 0.1, 0.1, mat(q % 2 ? "#c8202c" : "#f4f1ea", 0.5), -0.25 - q * 0.5, 0, 0); }
  for (let i = 0; i < 4; i++) bike(A, 6.5 + i * 0.7, -4.9, Math.PI / 2 + 0.05, ["#1d1d22", "#c8423a", "#2f4f86", "#e8e4da"][i]);
  for (let i = 0; i < 3; i++) bike(A, -9.5 - i * 0.7, -4.9, Math.PI / 2 - 0.05, ["#3f9a4a", "#1d1d22", "#f2c230"][i]);
  for (const mx of [-18, 9, 31]) { const mh = pl(0.9, 0.9, new THREE.MeshStandardMaterial({ map: ctex("pr_manhole", 128, 128, (g) => { g.fillStyle = "#3a3a40"; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill(); g.strokeStyle = "#5a5a64"; g.lineWidth = 4; for (let k = 16; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 8); g.lineTo(k, 120); g.stroke(); } g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.stroke(); }), transparent: true, roughness: 0.4, metalness: 0.5 }), mx, 0.025, 1.6, A); void mh; }
  { const jt = new THREE.Group(); jt.position.set(-24.2, 0, 2.0); A.add(jt); bx(jt, 1.0, 0.06, 0.6, mat("#8a5a34", 0.6), 0, 0.82, 0); bx(jt, 0.94, 0.75, 0.04, mat("#7a4a2a", 0.7), 0, 0.42, 0.26);
    for (const lx of [-0.45, 0.45]) bx(jt, 0.05, 0.8, 0.5, mat("#7a4a2a", 0.7), lx, 0.4, 0);
    const fn = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), new THREE.MeshStandardMaterial({ map: ctex("pr_boete", 256, 180, (g) => { g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, 256, 180); g.strokeStyle = "#241726"; g.lineWidth = 6; g.strokeRect(4, 4, 248, 172); txt(g, "BOETE", 128, 58, 46, "#c8202c"); txt(g, "€ 250", 128, 126, 42, "#241726"); }), roughness: 0.8 }));
    fn.rotation.x = -Math.PI / 2 + 0.35; fn.position.set(0.05, 0.87, 0.05); fn.userData.noInk = true; jt.add(fn); }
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
  let boat: THREE.Group = new THREE.Group();
  // canal boats: open sloops + a houseboat with plants
  for (const [bxp, kind, c] of [[-26, 0, "#2f5a3a"], [18, 1, "#7a1f2a"], [46, 0, "#22345a"], [-58, 2, "#3a6a7a"]] as [number, number, string][]) {
    const bt = new THREE.Group(); bt.position.set(bxp, -0.62, 12.6 - (kind === 2 ? 0.4 : 0)); A.add(bt); if (kind === 1) boat = bt;
    if (kind === 2) { bx(bt, 14, 1.0, 4.4, mat("#3a3a40", 0.7), 0, 0.2, 0); bx(bt, 10, 2.2, 3.8, tm(rep(plankT("#3a6a7a"), 3, 1)), -0.5, 1.8, 0); bx(bt, 10.4, 0.2, 4.2, mat("#2a2c34", 0.7), -0.5, 3.0, 0);
      for (let w2 = 0; w2 < 5; w2++) { const wm = mesh(new THREE.PlaneGeometry(1.1, 0.9), new THREE.MeshStandardMaterial({ color: "#2f465e", roughness: 0.2 }), -4.2 + w2 * 1.9, 1.9, -1.92, bt); wm.rotation.y = Math.PI; wm.userData.noInk = true; }
      for (let pp = 0; pp < 6; pp++) { mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.35, 10), mat("#c86a3a", 0.8), -5 + pp * 2, 3.3, -1.6, bt); mesh(new THREE.SphereGeometry(0.3, 10, 8), mat("#4a8a3a", 0.9), -5 + pp * 2, 3.6, -1.6, bt); } continue; }
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.7, 6.4, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), mat(c, 0.5)); hull.rotation.set(Math.PI / 2, 0, Math.PI / 2); hull.scale.set(1, 1, 0.8); hull.position.y = 0.35; hull.castShadow = true; bt.add(hull);
    bx(bt, 5.6, 0.12, 1.5, tm(rep(plankT("#a87a52"), 1, 0.3)), 0, 0.42, 0); if (kind === 1) { box(bt, 1.6, 0.8, 1.2, mat("#f4efe4", 0.6), -1.2, 0.9, 0, 0.1); mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), mat("#e8e8ec"), 2.6, 1.0, 0, bt); }
    for (let q = 0; q < 3; q++) box(bt, 0.6, 0.1, 1.3, mat("#f2c230", 0.7), -1.6 + q * 1.4, 0.62, 0, 0.03);
  }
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
  // prisoner transport vans: white, blue stripe, small barred windows, no markings
  const buses: THREE.Group[] = [];
  const vanT = ctex("pr_van_side", 1024, 384, (g) => {
    g.fillStyle = "#f6f6f2"; g.fillRect(0, 0, 1024, 384);
    g.fillStyle = "#1d4f9a"; g.fillRect(0, 250, 1024, 34); g.fillStyle = "#f2c230"; g.fillRect(0, 290, 1024, 10);
    g.fillStyle = "#24303e"; g.beginPath(); g.moveTo(800, 60); g.lineTo(925, 60); g.lineTo(1010, 175); g.lineTo(800, 175); g.closePath(); g.fill();
    g.fillStyle = "rgba(255,255,255,0.2)"; g.beginPath(); g.moveTo(830, 170); g.lineTo(880, 64); g.lineTo(905, 64); g.lineTo(855, 170); g.fill();
    for (let k = 0; k < 3; k++) { const x = 110 + k * 200; g.fillStyle = "#2a3440"; g.fillRect(x, 80, 110, 44); g.fillStyle = "#c9ccd2"; for (let q = 1; q < 5; q++) g.fillRect(x + q * 22 - 2, 80, 4, 44); }
    g.strokeStyle = "#a4a8b0"; g.lineWidth = 3; g.beginPath(); for (const x of [6, 560, 770]) { g.moveTo(x, 30); g.lineTo(x, 340); } g.stroke();
    g.fillStyle = "#2a2c34"; g.fillRect(730, 196, 28, 8); g.fillRect(590, 196, 28, 8);
  });
  for (let i = 0; i < 2; i++) { const b = new THREE.Group(); A.add(b);
    const body = new THREE.Mesh(rbox(6.6, 2.55, 2.2, 0.22), mat("#f6f6f2", 0.35)); body.position.y = 1.62; body.castShadow = body.receiveShadow = true; b.add(body);
    const sm = new THREE.MeshStandardMaterial({ map: vanT, roughness: 0.4 });
    for (const s of [-1, 1]) { const sp = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.4), sm); sp.position.set(0, 1.62, s * 1.105); if (s < 0) sp.rotation.y = Math.PI; sp.userData.noInk = true; b.add(sp); }
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), new THREE.MeshStandardMaterial({ color: "#24303e", roughness: 0.12, metalness: 0.3 })); ws.position.set(3.31, 2.2, 0); ws.rotation.y = Math.PI / 2; ws.userData.noInk = true; b.add(ws);
    box(b, 0.2, 0.32, 2.25, mat("#2a2c34", 0.6), 3.35, 0.55, 0, 0.06); box(b, 0.2, 0.32, 2.25, mat("#2a2c34", 0.6), -3.35, 0.55, 0, 0.06);
    box(b, 0.06, 0.35, 1.2, mat("#3a3c44", 0.5, 0.5), 3.34, 0.98, 0, 0.02);
    for (const s of [-1, 1]) { const hl = mesh(new THREE.CircleGeometry(0.13, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.95, 1.6) }), 3.33, 1.05, s * 0.82, b); hl.rotation.y = Math.PI / 2; hl.userData.noInk = true;
      const tl = mesh(new THREE.PlaneGeometry(0.16, 0.36), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.15, 0.12) }), -3.33, 1.1, s * 0.92, b); tl.rotation.y = -Math.PI / 2; tl.userData.noInk = true;
      box(b, 0.06, 0.3, 0.18, mat("#2a2c34", 0.5), 3.0, 2.15, s * 1.28, 0.02); box(b, 0.4, 0.05, 0.05, mat("#2a2c34", 0.5), 3.05, 2.05, s * 1.18, 0.01); }
    bx(b, 0.04, 2.2, 0.04, mat("#9a9ea6", 0.5, 0.4), -3.32, 1.6, 0); box(b, 0.05, 0.05, 0.2, mat("#2a2c34"), -3.34, 1.7, 0.2, 0.01); box(b, 0.05, 0.05, 0.2, mat("#2a2c34"), -3.34, 1.7, -0.2, 0.01);
    for (const wx of [-2.2, 2.15]) for (const s of [-1, 1]) { const wh = new THREE.Group(); wh.position.set(wx, 0.42, s * 0.98); b.add(wh); wh.userData.wheel = true;
      mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 20).rotateX(Math.PI / 2), mat("#1d1d22", 0.85), 0, 0, 0, wh); mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 16).rotateX(Math.PI / 2), mat("#c9ccd2", 0.3, 0.7), 0, 0, 0, wh);
      for (let q = 0; q < 5; q++) { const k2 = box(wh, 0.06, 0.26, 0.31, mat("#8a8e96", 0.4, 0.6), 0, 0, 0, 0.01); k2.rotation.z = (q * TAU) / 5; } }
    buses.push(b); }
  // ---------- B: cell block ----------
  B.position.set(-400, 0, 0);
  pl(14, 36, tm(rep(linoT(), 3.5, 9), 0.4), 0, 0, 0, B);
  for (const sx of [-1, 1]) { pl(0.12, 36, mat("#e8c45a", 0.6), sx * 1.75, 0.005, 0, B); mesh(new THREE.CylinderGeometry(0.07, 0.07, 36, 10).rotateX(Math.PI / 2), mat(sx > 0 ? "#c8423a" : "#9a9ea6", 0.4, 0.3), sx * 1.75, 3.72, 0, B); mesh(new THREE.CylinderGeometry(0.045, 0.045, 36, 8).rotateX(Math.PI / 2), mat("#c9ccd2", 0.4, 0.5), sx * 1.5, 3.82, 0, B); }
  bx(B, 0.6, 0.1, 36, mat("#8a8e96", 0.5, 0.4), 0.9, 3.9, 0);
  for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) { const np = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.24), new THREE.MeshStandardMaterial({ map: signT("cell" + sx + i, `C-${sx > 0 ? 1 : 2}0${i + 1}`, "#f4f1ea", "#1d1d22", 256, 90, 56), roughness: 0.6 })); np.position.set(sx * 1.98, 3.45, -12 + 4 * i); np.rotation.y = -sx * Math.PI / 2; B.add(np); }
  const clk = new THREE.Group(); clk.position.set(-1.0, 3.1, -16.8); B.add(clk); mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24).rotateX(Math.PI / 2), mat("#f4f1ea", 0.4), 0, 0, 0, clk); mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 24), mat("#1d1d22", 0.4), 0, 0, 0.03, clk);
  box(clk, 0.03, 0.2, 0.02, mat("#1d1d22"), 0.05, 0.08, 0.05, 0.005).rotation.z = -0.5; box(clk, 0.025, 0.26, 0.02, mat("#1d1d22"), -0.06, -0.1, 0.05, 0.005).rotation.z = 2.6;
  const ex = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.32), new THREE.MeshBasicMaterial({ map: signT("uitgang", "UITGANG", "#1a8a4a", "#ffffff", 512, 160, 96), color: new THREE.Color(1.5, 1.5, 1.5) })); ex.position.set(0, 3.55, 17.33); ex.rotation.y = Math.PI; B.add(ex);
  mesh(new THREE.SphereGeometry(0.18, 14, 8, 0, TAU, Math.PI / 2, Math.PI / 2), mat("#1d1d22", 0.15), 1.2, 3.9, -14.5, B);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.55, 12), mat("#d0202a", 0.35), 2.6, 0.75, -16.6, B); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), mat("#1d1d22"), 2.6, 1.07, -16.6, B);
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7), new THREE.MeshStandardMaterial({ map: ctex("pr_board", 256, 190, (g, r) => { g.fillStyle = "#b08a5a"; g.fillRect(0, 0, 256, 190); for (let i = 0; i < 9; i++) { g.fillStyle = ["#f4f1ea", "#f2e27a", "#a8d8f0", "#f4c4d0"][i % 4]; const x = 12 + (i % 3) * 80 + r() * 8, y = 12 + Math.floor(i / 3) * 58 + r() * 6; g.fillRect(x, y, 66, 48); g.fillStyle = "rgba(40,40,50,0.35)"; for (let l = 0; l < 4; l++) g.fillRect(x + 6, y + 8 + l * 9, 50 - l * 6, 3); g.fillStyle = "#c8202c"; g.beginPath(); g.arc(x + 33, y + 4, 4, 0, TAU); g.fill(); } g.strokeStyle = "#6a4a2a"; g.lineWidth = 10; g.strokeRect(0, 0, 256, 190); }), roughness: 0.8 })); nb.position.set(0.4, 2.55, -16.83); B.add(nb);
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
      mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.45, 14), mat("#f4f1ea", 0.3), s * 1.6, 0.22, 1.3, c);
      const pst = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.75), mat(["#e2453c", "#2f6fd0", "#f2c230", "#3fa8a0", "#8a5ac8"][(i + (s > 0 ? 2 : 0)) % 5], 0.8)); pst.position.set(s * 1.88, 2.0, -0.6); pst.rotation.y = -s * Math.PI / 2; c.add(pst);
      for (let bk = 0; bk < 4; bk++) box(c, 0.05, 0.24 + (bk % 2) * 0.04, 0.17, mat(["#c8423a", "#2f4f86", "#3f9a4a", "#f2c230"][bk], 0.7), s * 1.75, 1.76, 0.82 + bk * 0.07, 0.01);
      box(c, 0.7, 0.05, 0.5, mat("#8a5a34", 0.7), s * 0.5, 0.75, 1.3, 0.02); for (const [lx, lz] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.73, 4), mat("#2a2c34"), s * 0.5 + lx, 0.37, 1.3 + lz, c);
      mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 8), mat("#f4f1ea", 0.4), s * 0.55, 0.83, 1.3, c); box(c, 0.6, 0.05, 0.4, mat(["#6a8ab0", "#b0a06a", "#8a6a9a"][(i + 1) % 3], 0.9), s * 0.25, 0.71, -1.3, 0.02); box(c, 0.5, 0.06, 0.32, mat("#8a5a34", 0.7), s * 1.75, 1.6, 1.0, 0.02); }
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
  const phone = new THREE.Group(); phone.position.set(0.3, 1.05, -15.5); B.add(phone);
  { const shell = mat("#2b2d33", 0.35, 0.1), key = mat("#d9dbe0", 0.4);
    const base = mesh(rbox(0.36, 0.09, 0.3, 0.035), shell, 0, 0.045, 0, phone); void base;
    const top = new THREE.Group(); top.position.set(0.04, 0.1, 0.0); top.rotation.x = -0.28; phone.add(top); mesh(rbox(0.24, 0.05, 0.26, 0.02), shell, 0, 0, 0, top);
    for (let rI = 0; rI < 4; rI++) for (let cI = 0; cI < 3; cI++) mesh(rbox(0.045, 0.02, 0.038, 0.008), key, -0.06 + cI * 0.06, 0.03, -0.02 + rI * 0.05, top);
    const scr = mesh(new THREE.PlaneGeometry(0.15, 0.045), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.85, 0.7) }), 0, 0.027, -0.09, top); scr.rotation.x = -Math.PI / 2; scr.userData.noInk = true;
    const led = mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.05, 0.05) }), 0.09, 0.03, -0.1, top); phone.userData.led = led;
    const hs = new THREE.Group(); hs.position.set(-0.13, 0.115, 0); phone.add(hs); phone.userData.handset = hs;
    const hc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.02, -0.15), new THREE.Vector3(0, 0.045, -0.07), new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0, 0.045, 0.07), new THREE.Vector3(0, 0.02, 0.15)]);
    mesh(new THREE.TubeGeometry(hc, 24, 0.024, 10), shell, 0, 0, 0, hs);
    for (const ez of [-0.15, 0.15]) { const cup = mesh(new THREE.SphereGeometry(0.045, 16, 10), shell, 0, 0.0, ez, hs); cup.scale.set(1.0, 0.65, 1.2); }
    const cpts: THREE.Vector3[] = []; for (let i = 0; i <= 260; i++) { const u = i / 260, a2 = u * 26 * TAU, bx0 = -0.13 + Math.sin(u * Math.PI) * -0.1, by0 = 0.1 - Math.sin(u * Math.PI) * 0.1, bz0 = 0.17 - u * 0.24;
      cpts.push(new THREE.Vector3(bx0 + Math.cos(a2) * 0.012, Math.max(0.005, by0 + Math.sin(a2) * 0.012), bz0)); }
    const cord = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cpts), 520, 0.004, 4), shell, 0, 0, 0, phone); cord.userData.noInk = true; }
  box(B, 0.3, 0.4, 0.4, mat("#f4f1ea", 0.5), -0.7, 1.25, -15.6, 0.04);
  { const pc = new THREE.Group(); pc.position.set(-0.4, 1.05, -15.85); B.add(pc); box(pc, 0.62, 0.42, 0.05, mat("#1d1d22", 0.4), 0, 0.42, 0, 0.02); const scr = mesh(new THREE.PlaneGeometry(0.56, 0.36), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.75, 1.0) }), 0, 0.42, 0.03, pc); scr.userData.noInk = true; box(pc, 0.06, 0.2, 0.06, mat("#1d1d22"), 0, 0.12, -0.02, 0.01); box(pc, 0.25, 0.02, 0.18, mat("#1d1d22"), 0, 0.02, 0, 0.01); box(pc, 0.5, 0.03, 0.16, mat("#2a2c34", 0.5), 0, 0.02, 0.32, 0.01);
    for (let k = 0; k < 4; k++) { const pp = box(B, 0.22, 0.01, 0.3, mat("#fbf8f0", 0.9), 0.75 + k * 0.03, 1.06 + k * 0.012, -15.5 + k * 0.02, 0.002); pp.rotation.y = k * 0.15; }
    mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 10), mat("#2f6fd0", 0.4), 0.95, 1.1, -15.3, B); const ch = new THREE.Group(); ch.position.set(0, 0, -14.8); B.add(ch); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 6), mat("#2a2c34"), 0, 0.25, 0, ch); box(ch, 0.5, 0.08, 0.5, mat("#2a2c34", 0.6), 0, 0.5, 0, 0.04); box(ch, 0.48, 0.55, 0.07, mat("#2a2c34", 0.6), 0, 0.85, 0.24, 0.04);
    mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.28, 12), mat("#c86a3a", 0.8), -1.7, 0.14, -16.4, B); mesh(new THREE.IcosahedronGeometry(0.32, 1), mat("#4a8a3a", 0.9), -1.7, 0.55, -16.4, B); } window_(B, 2.0, 2.4, -16.8);
  const post = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshStandardMaterial({ map: ctex("pr_poster", 256, 340, (g) => { g.fillStyle = "#f2e8d0"; g.fillRect(0, 0, 256, 340); txt(g, "RULES", 128, 50, 44, "#2a1c22"); for (let l = 0; l < 7; l++) { g.fillStyle = "rgba(40,30,40,0.35)"; g.fillRect(30, 100 + l * 26, 196 - (l % 3) * 30, 8); } txt(g, "subscribe", 128, 310, 22, "#c8202c", { w: 700 }); }), roughness: 0.8 })); post.position.set(-2.2, 2.2, -16.84); B.add(post);

  // ---------- C: field of small prisons, one becomes the hotel ----------
  C.position.set(400, 0, 0);
  pl(260, 200, tm(rep(ctex("pr_grass", 256, 256, (g, r) => { g.fillStyle = "#7ab05a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,110,40" : "170,210,110"},0.35)`; g.fillRect(r() * 256, r() * 256, 2, 6); } }), 40, 30)), 0, 0, -30, C);
  pl(8, 30, cob, 0, 0.01, 6, C); pl(160, 6, cob, 0, 0.012, -2.5, C); pl(160, 5, cob, 0, 0.012, -24, C); pl(160, 5, cob, 0, 0.012, -50, C);
  for (let x = -70; x <= 70; x += 12) { lampPost(C, x + 3, -0.2); }
  for (let i = -10; i <= 10; i++) house(C, i * 7, -96, 6.2, 9 + ((i + 20) % 4) * 1.4, ["#b8553a", "#7a3a2c", "#d9a35a", "#5a6f8a", "#a8442e", "#e0c28a"][(i + 30) % 6], i + 31);
  { const wm = new THREE.Group(); wm.position.set(70, 0, -115); C.add(wm); mesh(new THREE.CylinderGeometry(3, 5, 16, 8), mat("#7a4a32", 0.8), 0, 8, 0, wm); mesh(new THREE.ConeGeometry(4, 5, 8), mat("#3a4a5a", 0.7), 0, 18.5, 0, wm); for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.position.set(0, 16, 4.6); arm.rotation.z = (i * TAU) / 4 + 0.4; wm.add(arm); box(arm, 1.6, 12, 0.15, mat("#f4efe4", 0.8), 0, 6, 0, 0.05); } }
  const small: ReturnType<typeof prison>[] = [], boards: THREE.Group[] = [];
  const spots: [number, number][] = [[0, -10], [-22, -10], [22, -10], [-44, -30], [-14, -38], [14, -38], [44, -30], [-30, -58], [30, -58], [0, -62]];
  for (const [sx, sz] of spots) { const pr = prison(C, sx, sz, 14, 7, 10, sx === 0 && sz === -10 ? "GEVANGENIS " : "GEVANGENIS", false); small.push(pr);
    const bd = new THREE.Group(); bd.position.set(sx, pr.gh / 2, sz + 0.9); C.add(bd); for (let q = 0; q < 16; q++) { const lk = mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12), mat("#8a8e96", 0.35, 0.8), -pr.gw / 2 + 0.15 + q * (pr.gw - 0.3) / 15, -0.55 + Math.sin((q / 15) * Math.PI) * -0.18, 0.05, bd); lk.rotation.y = q % 2 ? Math.PI / 2 : 0; }
    box(bd, 0.26, 0.3, 0.12, mat("#b08a4a", 0.35, 0.7), 0, -0.82, 0.1, 0.03);
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), new THREE.MeshStandardMaterial({ map: signT("closed", "GESLOTEN", "#c8202c", "#ffffff", 512, 150, 90), roughness: 0.7 })); cl.position.z = 0.12; bd.add(cl); boards.push(bd); }
  for (let i = 0; i < 40; i++) tree(C, -110 + (i * 37) % 220, -80 - (i % 5) * 8, 1 + (i % 3) * 0.3);
  for (const [sx, sz] of spots) { tree(C, sx - 9.5, sz - 2, 0.9); tree(C, sx + 10, sz - 3, 1.0); if (sx === 0 && sz === -10) continue;
    for (const sd of [-1, 1]) { fenceRun(C, sx + sd * 2.6, sx + sd * 7.6, sz + 3.6); const sg2 = new THREE.Group(); sg2.position.set(sx + sd * 7.6, 0, sz + 3.6); sg2.rotation.y = -Math.PI / 2; C.add(sg2); fenceRun(sg2, 0, 4, 0); }
    for (const sd of [-1, 1]) box(C, 0.25, 3.0, 0.25, mat("#58626e", 0.45, 0.6), sx + sd * 2.6, 1.5, sz + 3.6, 0.03); }
  // hotel dressing on the middle prison
  const hotel = new THREE.Group(); C.add(hotel); hotel.position.set(0, 0, -10);
  const hs = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.3), new THREE.MeshBasicMaterial({ map: signT("hotel", "★ HOTEL ★", "#1d1d22", "#f2c230", 1024, 220, 150), color: new THREE.Color(1.3, 1.3, 1.3) })); hs.position.set(0, 7.9, 0.3); hotel.add(hs);
  box(hotel, 5.2, 0.12, 2.2, mat("#c8202c", 0.8), 0, 4.4, 1.3, 0.04);
  box(hotel, 2.4, 0.03, 9, mat("#c8202c", 0.9), 0, 0.02, 4.6, 0.01);
  for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.6, 14), mat("#f4efe4", 0.6), s * 2.6, 0.3, 1.0, hotel); mesh(new THREE.SphereGeometry(0.55, 14, 10), mat("#4a8a3a", 0.9), s * 2.6, 0.95, 1.0, hotel); for (let f = 0; f < 4; f++) mesh(new THREE.SphereGeometry(0.12, 8, 6), mat(["#e88aa8", "#f2c230"][f % 2], 0.6), s * 2.6 + Math.cos(f * 1.7) * 0.4, 1.2, 1.0 + Math.sin(f * 1.7) * 0.4, hotel);
    for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), mat("#e8c45a", 0.3, 0.7), s * 1.3, 0.5, 2 + k * 2, hotel); }
  for (let i = 0; i < 5; i++) { const su = box(hotel, 0.5, 0.7, 0.25, mat(["#c8423a", "#2f4f86", "#e8c45a", "#3fa8a0", "#8a5ac8"][i], 0.5), -1.8 + i * 0.4 + (i > 2 ? 2.4 : 0), 0.35, 3.2 + (i % 2) * 0.5, 0.06); su.rotation.y = i * 0.4; }
  cafeSet(hotel, -4.8, 2.4, "#c8202c"); cafeSet(hotel, 4.9, 2.6, "#f4f1ea"); cafeSet(hotel, -6.6, 5.4, "#f4f1ea"); cafeSet(hotel, 6.4, 5.8, "#c8202c");
  planter(hotel, -3.2, 0.7, 1.4); planter(hotel, 3.2, 0.7, 1.4);
  for (let i = 0; i < 4; i++) bike(hotel, 8.6 + i * 0.7, 1.2, Math.PI / 2, ["#e88aa8", "#1d1d22", "#3fa8a0", "#f2c230"][i]);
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
  for (let i = 0; i < 9; i++) cabin(D, 14 + i * 8.5, -14 - (i % 2) * 6, ["#9a2a22", "#9a2a22", "#e8c45a", "#f4efe4", "#3a6a7a"][i % 5], (i % 3 - 1) * 0.15);
  for (let x = 6; x <= 44; x += 8) lampPost(D, x, 4.2);
  for (let x = 6; x <= 46; x += 2.5) { box(D, 0.12, 2.6, 0.12, mat("#8a8e96", 0.5, 0.4), x, 1.3, -4.5, 0.02); } bx(D, 40, 0.06, 0.06, mat("#8a8e96", 0.5, 0.4), 26, 2.5, -4.5); bx(D, 40, 0.06, 0.06, mat("#8a8e96", 0.5, 0.4), 26, 1.3, -4.5);
  { const fm = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.5), new THREE.MeshStandardMaterial({ map: rep(ctex("pr_mesh", 64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = "#7a7e86"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }), 40, 2.5), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); fm.position.set(26, 1.3, -4.5); fm.userData.noInk = true; D.add(fm);
    for (let i = 0; i < 40; i++) mesh(new THREE.TorusGeometry(0.22, 0.02, 4, 10), mat("#9a9ea6", 0.4, 0.6), 6.5 + i, 2.8, -4.5, D); }
  for (let i = 0; i < 30; i++) { const sb = mesh(new THREE.SphereGeometry(1, 12, 8), mat("#f4f7fc", 0.95), 4 + i * 1.7, 0, 3.6 + (i % 3) * 0.3, D); sb.scale.set(1.2, 0.35, 0.7); }
  pl(500, 60, new THREE.MeshStandardMaterial({ color: "#2f5a7a", roughness: 0.2, metalness: 0.2 }), 0, 0.05, -120, D);
  // the rental contract on a table at the gate (for "Norway pays millions") + the NO flag pole
  const sacks = new THREE.Group(); A.add(sacks); bx(sacks, 1.6, 0.06, 0.8, mat("#f4f1ea", 0.6), 0, 0.76, 0); for (const lx of [-0.7, 0.7]) for (const lz of [-0.32, 0.32]) mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6), mat("#2a2c34", 0.5, 0.4), lx, 0.38, lz, sacks);
  { const ct = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: ctex("pr_contract", 256, 340, (g) => { g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, 256, 340); txt(g, "HUURCONTRACT", 128, 36, 24, "#1d1d22"); g.fillStyle = "rgba(40,40,50,0.4)"; for (let l = 0; l < 11; l++) g.fillRect(24, 64 + l * 18, 208 - (l % 3) * 30, 5); txt(g, "€ 25.000.000", 128, 290, 28, "#1d4f9a"); g.strokeStyle = "#1d1d22"; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 322); g.bezierCurveTo(60, 300, 80, 336, 120, 318); g.stroke(); }), roughness: 0.8 })); ct.rotation.x = -Math.PI / 2; ct.rotation.z = 0.1; ct.position.set(0.1, 0.8, 0); ct.userData.noInk = true; sacks.add(ct);
    const pen = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6).rotateZ(Math.PI / 2), mat("#1d1d22", 0.3), 0.45, 0.8, 0.1, sacks); pen.rotation.y = 0.5; }
  const noPole = new THREE.Group(); A.add(noPole); const noFlag = flagPole(noPole, flagT("no"), -6.5, -1.5, 7, 2.2);
  // guard: no NaN normals/positions anywhere (one bad pixel blows up the bloom / lens blur into a white frame)
  let bad = 0;
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const ge = m.geometry as THREE.BufferGeometry;
    for (const nm of ["position", "normal", "uv"]) { const at = ge.getAttribute(nm) as THREE.BufferAttribute | undefined; if (!at) continue; const arr = at.array as Float32Array;
      for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) { arr[i] = nm === "normal" && i % 3 === 1 ? 1 : 0; bad++; }
      if (nm === "normal") for (let i = 0; i < arr.length; i += 3) if (Math.hypot(arr[i], arr[i + 1], arr[i + 2]) < 1e-4) { arr[i] = 0; arr[i + 1] = 1; arr[i + 2] = 0; bad++; }
      at.needsUpdate = true; } });
  if (bad) console.warn("fixed non-finite vertex values:", bad);
  return { A, B, C, D, pris, small, boards, hotel, cellDoors, hotelCell: hc, beCell, phone, buses, water, windmill, noFlag, noPole, sky, tumble, lamps, heaters, chair, sacks, cafe, boat };
};
