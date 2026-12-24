// Props for the "history" sets (owner: history set builder): painted textures (stone, thatch, canvas, prairie grass,
// dirt track), a medieval castle, a thatched cottage, split-rail fences, haystacks, sheep, torches, signs, and a
// Conestoga freight wagon (canvas bonnet on hoops, big spoked wheels that roll, blue bed, red running gear).
import * as THREE from "three";
import { B, Bs, cyl, std, stdMap, panel, Batch, rbox, ctex, fit, mesh, lit, rep, jit, pick, lumpy, metal } from "../kit";

// ---------------- textures ----------------
export const stoneTex = (base = "#b9ad97", key = "") => ctex("hs_stone" + base + key, 512, 512, (g, r) => {
  g.fillStyle = "#6f665a"; g.fillRect(0, 0, 512, 512);
  for (let y = 0, row = 0; y < 512; y += 42, row++) for (let x = (row % 2) * -38; x < 512; x += 76) {
    const w = 70 + (r() - 0.5) * 8; g.fillStyle = jit(r, base, 0.12, 6, 0.12); g.beginPath(); g.roundRect(x + 3, y + 3, w - 4, 36, 7); g.fill();
    g.fillStyle = "rgba(255,255,240,0.12)"; g.fillRect(x + 6, y + 5, w - 12, 5); g.fillStyle = "rgba(40,30,20,0.16)"; g.fillRect(x + 6, y + 31, w - 10, 5);
  }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,70,40" : "40,30,20"},${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 24, 3 + r() * 12, r() * 3, 0, 7); g.fill(); }
});
export const thatchTex = () => ctex("hs_thatch", 512, 512, (g, r) => {
  g.fillStyle = "#b98d45"; g.fillRect(0, 0, 512, 512); g.lineCap = "round";
  for (let i = 0; i < 4200; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = pick(r, ["#d9b066", "#a57a35", "#c79a50", "#e6c47e", "#8d662c"]); g.lineWidth = 1.5 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + 14 + r() * 16); g.stroke(); }
  for (let y = 60; y < 512; y += 128) { g.fillStyle = "rgba(80,55,25,0.35)"; g.fillRect(0, y, 512, 6); }
});
export const canvasTex = () => ctex("hs_canvas", 512, 512, (g, r) => {
  g.fillStyle = "#f2ead6"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,100,70,0.08)" : "rgba(255,255,255,0.18)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 1); }
  for (let x = 0; x < 512; x += 128) { g.fillStyle = "rgba(150,125,90,0.35)"; g.fillRect(x, 0, 3, 512); g.fillStyle = "rgba(150,125,90,0.18)"; g.fillRect(x + 6, 0, 2, 512); }
  for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(150,120,80,${0.04 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * 512, 380 + r() * 130, 30 + r() * 60, 10 + r() * 20, 0, 0, 7); g.fill(); }
});
/** golden prairie grass ground */
export const prairieTex = () => ctex("hs_prairie", 512, 512, (g, r) => {
  g.fillStyle = "#b9c04e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = pick(r, ["rgba(216,200,98,.55)", "rgba(216,200,98,.4)", "rgba(150,170,60,.3)"]); g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 70, 14 + r() * 36, r() * 3, 0, 7); g.fill(); }
  g.lineCap = "round";
  for (let i = 0; i < 5200; i++) { const x = r() * 512, y = r() * 512, l = 5 + r() * 10; g.strokeStyle = pick(r, ["#dccb6e", "#a3ad44", "#ecdc90", "#8f9e3a", "#cfbf5c", "#b3b84f"]); g.lineWidth = 1.5 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - l); g.stroke(); }
  for (let i = 0; i < 18; i++) { g.fillStyle = pick(r, ["#ffffff", "#ffe066", "#f08ab0", "#a98cf0"]); g.beginPath(); g.arc(r() * 512, r() * 512, 2.2, 0, 7); g.fill(); }
});
/** a dirt track strip (u across, v along): packed dirt, two darker wheel ruts, a grassy crown, hoof prints */
export const trackTex = (key: string, base: string, crown: string, ruts: number[], rutA = 0.22) => ctex("hs_track" + key, 256, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "70,45,25" : "255,235,200"},${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * 256, r() * 1024, 3 + r() * 16, 2 + r() * 9, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(50,30,15,.25)" : "rgba(255,245,225,.22)"; g.fillRect(r() * 256, r() * 1024, 1.5 + r() * 2, 1.5 + r() * 2); }
  for (const u of ruts) { const x = u * 256; g.fillStyle = `rgba(70,45,25,${rutA})`; g.fillRect(x - 9, 0, 18, 1024); g.fillStyle = `rgba(60,38,20,${rutA * 1.1})`; g.fillRect(x - 4, 0, 8, 1024); }
  // grassy crown + ragged grass edges
  g.lineCap = "round";
  for (let i = 0; i < 900; i++) { const x = 128 + (r() - 0.5) * 34, y = r() * 1024; g.strokeStyle = jit(r, crown, 0.15, 6, 0.1); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 6 - r() * 6); g.stroke(); }
  for (const e of [0, 256]) for (let i = 0; i < 1100; i++) { const d = Math.pow(r(), 2) * 30, x = e ? 256 - d : d, y = r() * 1024; g.strokeStyle = jit(r, crown, 0.15, 6, 0.1); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 7 - r() * 8); g.stroke(); }
  for (let i = 0; i < 60; i++) { const x = 40 + r() * 176, y = r() * 1024; g.fillStyle = "rgba(60,38,20,0.22)"; g.beginPath(); g.ellipse(x, y, 4, 5, 0, 0, 7); g.fill(); }
});
/** a painted wooden sign board with carved text (2 lines) */
export const boardTex = (key: string, l1: string, l2: string, col = "#8a5a2e", ink = "#fbe9c4", arrow = 0) => ctex("hs_board" + key, 768, 288, (g, r) => {
  g.fillStyle = col; g.beginPath(); g.roundRect(0, 0, 768, 288, 26); g.fill();
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(50,28,10,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * 288; g.moveTo(0, y); g.bezierCurveTo(250, y + (r() - 0.5) * 10, 500, y + (r() - 0.5) * 10, 768, y); g.stroke(); }
  g.strokeStyle = "#3b2412"; g.lineWidth = 12; g.beginPath(); g.roundRect(8, 8, 752, 272, 22); g.stroke();
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
  const cx = arrow ? 430 : 384;
  fit(g, l1, cx, l2 ? 110 : 150, 120, arrow ? 560 : 690, 'Georgia, "DejaVu Serif", serif', "900"); if (l2) fit(g, l2, cx, 210, 64, arrow ? 560 : 690, 'Georgia, "DejaVu Serif", serif', "800");
  if (arrow) { g.beginPath(); g.moveTo(30, 144); g.lineTo(120, 64); g.lineTo(120, 112); g.lineTo(170, 112); g.lineTo(170, 176); g.lineTo(120, 176); g.lineTo(120, 224); g.closePath(); g.fill(); }
  for (const [x, y] of [[30, 30], [738, 30], [30, 258], [738, 258]]) { g.fillStyle = "#2a1a0c"; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
});
/** heraldic banner: field + charge */
export const bannerTex = (key: string, field: string, charge: string, kind: "cross" | "lion" | "chev") => ctex("hs_ban" + key, 256, 512, (g) => {
  g.fillStyle = field; g.fillRect(0, 0, 256, 512);
  g.fillStyle = charge;
  if (kind === "cross") { g.fillRect(104, 40, 48, 360); g.fillRect(36, 150, 184, 48); }
  else if (kind === "lion") { g.beginPath(); g.arc(128, 200, 62, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 60, 200 + Math.sin(a) * 60); g.lineTo(128 + Math.cos(a + 0.26) * 95, 200 + Math.sin(a + 0.26) * 95); g.lineTo(128 + Math.cos(a + 0.52) * 60, 200 + Math.sin(a + 0.52) * 60); g.fill(); } g.fillStyle = field; g.beginPath(); g.arc(128, 200, 30, 0, 7); g.fill(); }
  else { g.beginPath(); g.moveTo(0, 330); g.lineTo(128, 180); g.lineTo(256, 330); g.lineTo(256, 400); g.lineTo(128, 250); g.lineTo(0, 400); g.fill(); }
  g.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 8, 512);
  // swallow-tail cut
  g.globalCompositeOperation = "destination-out"; g.beginPath(); g.moveTo(0, 512); g.lineTo(128, 430); g.lineTo(256, 512); g.fill(); g.globalCompositeOperation = "source-over";
});

// ---------------- medieval pieces ----------------
/** crenellated stone wall segment along local x (length L, height H, thickness T) */
export function wall(p: THREE.Object3D, bt: Batch, sm: THREE.Material, L: number, H: number, T: number, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const w = mesh(new THREE.BoxGeometry(L, H, T), sm, 0, H / 2, 0, g); w.userData.ink = 0.0022;
  const n = Math.floor(L / 1.6);
  for (let i = 0; i < n; i++) { const m = mesh(rbox(0.9, 0.9, T + 0.3, 0.06), sm, -L / 2 + 0.8 + i * (L - 1.6) / Math.max(1, n - 1), H + 0.45, 0, g); m.userData.ink = 0.0022; }
  B(g, L, 0.25, T + 0.4, std("#8f8473"), 0, H - 0.1, 0, 0.05);
  return g;
}
/** round tower with a conical roof, slit windows (warm lit at dusk), a flag */
export function tower(p: THREE.Object3D, sm: THREE.Material, roofCol: string, R: number, H: number, x: number, z: number, flag?: THREE.Material) {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  const c = mesh(new THREE.CylinderGeometry(R, R * 1.08, H, 28), sm, 0, H / 2, 0, g); c.userData.ink = 0.0022;
  mesh(new THREE.CylinderGeometry(R * 1.12, R * 1.12, 0.5, 28), std("#8f8473"), 0, H, 0, g);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const m = mesh(rbox(0.7, 0.8, 0.5, 0.05), sm, Math.cos(a) * R * 1.05, H + 0.6, Math.sin(a) * R * 1.05, g); m.rotation.y = -a; }
  const roof = mesh(new THREE.ConeGeometry(R * 1.2, R * 2.4, 28), std(roofCol, 0.7), 0, H + 0.3 + R * 1.2, 0, g); roof.userData.ink = 0.0022;
  cyl(g, 0.05, 0.05, 2.2, std("#3a3026"), 0, H + R * 2.4 + 1.2, 0, 6);
  if (flag) { const f = panel(g, 1.4, 0.9, flag, 0.72, H + R * 2.4 + 1.8, 0); f.userData.flag = true; (f.material as THREE.Material).side = THREE.DoubleSide; }
  for (let k = 0; k < 3; k++) for (const a of [0.4, 1.9, 3.4, 4.9]) { const ang = a + k * 0.7; const wy = H * (0.35 + k * 0.22);
    const win = mesh(new THREE.BoxGeometry(0.35, 1.0, 0.1), lit("#ffb347", 1.5), Math.cos(ang) * R * 1.01, wy, Math.sin(ang) * R * 1.01, g); win.rotation.y = -ang + Math.PI / 2; win.userData.noInk = true; }
  return g;
}
/** the castle: curtain wall square with 4 corner towers, a gatehouse with a dark arch, a tall keep with a turret, banners */
export function castle(p: THREE.Object3D, x: number, y: number, z: number, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g);
  const sm = stdMap(rep(stoneTex(), 4, 3), { roughness: 0.9 }), smK = stdMap(rep(stoneTex("#c8bca4", "k"), 3, 5), { roughness: 0.9 }), bt = new Batch();
  const W = 26, H = 8;
  const fr = new THREE.MeshStandardMaterial({ map: bannerTex("red", "#c8202a", "#ffffff", "cross"), roughness: 0.8, transparent: true, alphaTest: 0.3 });
  const fb = new THREE.MeshStandardMaterial({ map: bannerTex("blue", "#1f4fb8", "#ffd23a", "lion"), roughness: 0.8, transparent: true, alphaTest: 0.3 });
  wall(g, bt, sm, W, H, 2, 0, W / 2, 0); wall(g, bt, sm, W, H, 2, 0, -W / 2, 0); wall(g, bt, sm, W, H, 2, W / 2, 0, Math.PI / 2); wall(g, bt, sm, W, H, 2, -W / 2, 0, Math.PI / 2);
  for (const [tx, tz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tower(g, sm, (tx + tz) % 2 === 0 ? "#c0392b" : "#2f5fb8", 2.8, 12, tx * W / 2, tz * W / 2, tx > 0 ? fr : fb);
  // keep
  const kp = mesh(new THREE.BoxGeometry(10, 20, 10), smK, 0, 10, 0, g); kp.userData.ink = 0.0022;
  for (let i = 0; i < 6; i++) for (const sgn of [-1, 1]) { mesh(rbox(0.9, 1, 0.9, 0.06), smK, -4.5 + i * 1.8, 20.5, sgn * 4.6, g); mesh(rbox(0.9, 1, 0.9, 0.06), smK, sgn * 4.6, 20.5, -4.5 + i * 1.8, g); }
  tower(g, smK, "#c0392b", 1.8, 6, 3.2, 3.2, fr).position.y = 20; tower(g, smK, "#2f5fb8", 1.4, 4, -3.4, -3.2).position.y = 20;
  // keep windows (lit) on the faces looking at the road (-x) and the viewer (+z)
  for (const [wx, wy, wz, ry] of [[-5.05, 13, -2, Math.PI / 2], [-5.05, 13, 2, Math.PI / 2], [-5.05, 7, 0, Math.PI / 2], [-2.5, 15, 5.05, 0], [2.5, 15, 5.05, 0], [0, 9, 5.05, 0]] as const) {
    const fwin = mesh(new THREE.BoxGeometry(0.9, 1.6, 0.12), lit("#ffb347", 1.6), wx, wy, wz, g); fwin.rotation.y = ry; fwin.userData.noInk = true;
    const arch = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.13, 16, 1, false, 0, Math.PI), lit("#ffb347", 1.6), wx, wy + 0.8, wz, g); arch.rotation.set(Math.PI / 2, 0, ry === 0 ? 0 : Math.PI / 2); arch.userData.noInk = true; }
  // gatehouse facing -x (the road)
  const gh = new THREE.Group(); gh.position.set(-W / 2 - 0.6, 0, 0); g.add(gh);
  const gb = mesh(new THREE.BoxGeometry(4, 11, 8), sm, 0, 5.5, 0, gh); gb.userData.ink = 0.0022;
  for (let i = 0; i < 5; i++) mesh(rbox(0.8, 0.9, 0.8, 0.05), sm, -1.6, 11.45, -3.4 + i * 1.7, gh);
  const door = mesh(new THREE.BoxGeometry(0.2, 4.2, 3.4), std("#1d1410"), -2.02, 2.1, 0, gh); door.userData.noInk = true;
  const da = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.2, 20, 1, false, 0, Math.PI), std("#1d1410"), -2.02, 4.2, 0, gh); da.rotation.set(0, 0, Math.PI / 2); da.rotation.order = "ZYX"; da.rotation.set(Math.PI / 2, Math.PI / 2, 0); da.userData.noInk = true;
  for (let i = 0; i < 6; i++) B(gh, 0.08, 4.0, 0.08, metal("#2c2a28", 0.5), -2.14, 2.6, -1.4 + i * 0.56, 0.02);
  for (const sgn of [-1, 1]) { const bn = panel(gh, 1.6, 3.2, sgn > 0 ? fr : fb, -2.08, 8, sgn * 2.4, -Math.PI / 2); (bn.material as THREE.Material).side = THREE.DoubleSide; }
  for (const sgn of [-1, 1]) { const t = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 8), std("#5a3b22"), -2.4, 4.6, sgn * 2.4, gh); t.rotation.z = 0.6; mesh(new THREE.ConeGeometry(0.16, 0.4, 8), lit("#ffb43a", 2.6), -2.65, 5.1, sgn * 2.4, gh).userData.noInk = true; }
  // banners hanging on the walls toward the viewer (+z) and the road (-x)
  for (const bx of [-7, 7]) { const bn = panel(g, 2, 4, bx < 0 ? fr : fb, bx, 5, W / 2 + 1.05); (bn.material as THREE.Material).side = THREE.DoubleSide; }
  bt.flush(g);
  return g;
}
/** a thatched timber cottage with a lit window, door, chimney (faces +z) */
export function cottage(p: THREE.Object3D, x: number, z: number, ry: number, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); p.add(g);
  const pl = stdMap(rep(ctex("hs_daub", 256, 256, (c, r) => { c.fillStyle = "#efe2c4"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(120,90,50,${0.03 + r() * 0.06})`; c.beginPath(); c.ellipse(r() * 256, r() * 256, 4 + r() * 20, 3 + r() * 12, r() * 3, 0, 7); c.fill(); } }), 2, 1));
  Bs(g, 6, 2.8, 4, pl, 0, 0, 0, 0.05);
  const tim = std("#4a2f1c");
  for (const zz of [2.02, -2.02]) { for (const xx of [-3, -1, 1, 3]) B(g, 0.2, 2.8, 0.08, tim, xx, 1.4, zz, 0.02); B(g, 6.1, 0.2, 0.08, tim, 0, 2.7, zz, 0.02); B(g, 6.1, 0.2, 0.08, tim, 0, 0.12, zz, 0.02);
    for (const xx of [-2, 2]) { const d = B(g, 0.14, 2.0, 0.08, tim, xx, 1.4, zz, 0.02); d.rotation.z = 0.7; } }
  // roof: thatch prism
  const sh = new THREE.Shape([new THREE.Vector2(-2.7, 0), new THREE.Vector2(0, 2.6), new THREE.Vector2(2.7, 0)]);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 3 });
  const rm = new THREE.Mesh(rg, stdMap(rep(thatchTex(), 0.5, 0.5))); rm.rotation.y = Math.PI / 2; rm.position.set(-3.5, 2.75, 0); rm.castShadow = rm.receiveShadow = true; rm.userData.ink = 0.002; g.add(rm);
  const chim = Bs(g, 0.9, 2.6, 0.9, stdMap(rep(stoneTex("#a99c86", "c"), 1, 2)), 2, 3.2, -0.6, 0.06); g.userData.chimney = chim;
  cyl(g, 0.22, 0.26, 0.35, std("#7a5a44"), 2, 5.95, -0.6, 10);
  // door + windows
  Bs(g, 1.0, 1.9, 0.12, std("#6b3f1f"), -1.6, 0, 2.05, 0.04); cyl(g, 0.05, 0.05, 0.06, metal("#222"), -1.25, 1.0, 2.13, 8);
  Bs(g, 1.3, 0.12, 0.6, stdMap(rep(stoneTex("#a99c86", "c"), 1, 1)), -1.6, 0, 2.3, 0.03);
  for (const xx of [0.6, 2.1]) { B(g, 0.9, 0.8, 0.08, lit("#ffbf5a", 1.4), xx, 1.6, 2.04, 0.02); B(g, 1.05, 0.1, 0.18, tim, xx, 1.15, 2.1, 0.02); B(g, 0.08, 0.8, 0.12, tim, xx, 1.6, 2.1, 0.01); B(g, 0.9, 0.08, 0.12, tim, xx, 1.6, 2.1, 0.01); }
  return g;
}
/** post-and-rail fence from (x0,z0) to (x1,z1) */
export function fence(bt: Batch, x0: number, z0: number, x1: number, z1: number, wood: THREE.Material, seed = 1) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.4)), ry = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, lean = Math.sin(i * 7.1 + seed) * 0.06; bt.add(rbox(0.16, 1.25, 0.16, 0.03), wood, x, 0.62, z, ry, lean); }
  for (const y of [0.55, 1.0]) for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; bt.add(rbox(L / n + 0.2, 0.1, 0.08, 0.03), wood, x, y + Math.sin(i * 3.3 + seed) * 0.04, z, ry, Math.sin(i * 5.1 + seed) * 0.02); }
}
/** a medieval haystack (rounded cone of straw with a pole) */
export function haystack(p: THREE.Object3D, x: number, z: number, s = 1, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = seed; p.add(g);
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new THREE.Vector2(1.3 * Math.sin(Math.acos(k * 0.98)) * (1 - 0.25 * k) + 0.02, k * 2.6)); }
  const lg = new THREE.LatheGeometry(pts, 24), pos = lg.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + 0.06 * Math.sin(v.y * 6 + seed) * Math.sin(Math.atan2(v.z, v.x) * 5 + seed); pos.setXYZ(i, v.x * n, v.y, v.z * n); } lg.computeVertexNormals();
  const m = mesh(lg, stdMap(rep(thatchTex(), 1.5, 1)), 0, 0, 0, g); m.userData.ink = 0.002;
  cyl(g, 0.04, 0.05, 0.9, std("#5a3b22"), 0, 2.9, 0, 6);
  return g;
}
/** a woolly sheep (lumpy body, dark face and legs); faces +x */
export function sheep(p: THREE.Object3D, x: number, z: number, ry: number, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const b = mesh(lumpy(0.45, seed, 4), new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 1, vertexColors: true }), 0, 0.62, 0, g); b.scale.set(1.35, 0.95, 1); b.userData.ink = 0.002;
  const h = mesh(new THREE.SphereGeometry(0.17, 14, 10), std("#2d2622"), 0.62, 0.72, 0, g); h.scale.set(1.3, 1, 0.9);
  for (const sz of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.07, 8, 6), std("#2d2622"), 0.55, 0.85, sz * 0.15, g); e.scale.set(0.6, 0.5, 1.4); }
  for (const [lx, lz] of [[0.3, 0.18], [0.3, -0.18], [-0.3, 0.18], [-0.3, -0.18]]) cyl(g, 0.045, 0.04, 0.42, std("#2d2622"), lx, 0.21, lz, 6);
  return g;
}
/** a torch on a post (glowing flame); returns the flame mesh for flicker */
export function torch(p: THREE.Object3D, x: number, z: number) {
  cyl(p, 0.07, 0.09, 2.4, std("#4a2f1c"), x, 1.2, z, 8); cyl(p, 0.16, 0.1, 0.3, metal("#3a3632", 0.6), x, 2.5, z, 10);
  const f = mesh(new THREE.ConeGeometry(0.15, 0.55, 10), lit("#ffb43a", 2.8), x, 2.88, z, p); f.userData.noInk = true; f.castShadow = false;
  const f2 = mesh(new THREE.ConeGeometry(0.08, 0.32, 8), lit("#fff1b0", 3), x, 2.8, z, p); f2.userData.noInk = true; f2.castShadow = false;
  return f;
}

// ---------------- the Conestoga wagon ----------------
const blueBedTex = (col = "#2f62b0") => ctex("hs_bed2" + col, 512, 256, (g, r) => {
  // painted planks: wood grain only (no straps: the iron straps are real 3D strips)
  for (let y = 0, k = 0; y < 256; y += 64, k++) { g.fillStyle = jit(r, col, 0.05, 3, 0.06); g.fillRect(0, y, 512, 64);
    g.fillStyle = "rgba(10,20,50,0.35)"; g.fillRect(0, y, 512, 2); g.fillStyle = "rgba(255,255,255,0.10)"; g.fillRect(0, y + 3, 512, 2);
    for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? "10,25,60" : "190,215,255"},${0.06 + r() * 0.07})`; g.lineWidth = 1 + r() * 1.5; g.beginPath(); const yy = y + 6 + r() * 52; g.moveTo(0, yy);
      g.bezierCurveTo(170, yy + (r() - 0.5) * 7, 340, yy + (r() - 0.5) * 7, 512, yy + (r() - 0.5) * 4); g.stroke(); } }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "10,20,50" : "200,220,255"},${0.04 + r() * 0.05})`; g.fillRect(r() * 512, r() * 256, 4 + r() * 24, 1.2); }
});
/** canvas for the gathered end caps: u around the opening, v from the rim (0) to the drawstring (1): radial folds */
const foldTex = () => ctex("hs_fold", 512, 128, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#f2ead6"); gr.addColorStop(1, "#d9cdb0"); g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 30; i++) { const x = (i + r() * 0.5) * (512 / 30); g.strokeStyle = `rgba(120,95,60,${0.25 + r() * 0.2})`; g.lineWidth = 2 + r() * 2.5; g.beginPath(); g.moveTo(x + (r() - 0.5) * 6, 10 + r() * 30); g.lineTo(x, 128); g.stroke();
    g.strokeStyle = "rgba(255,255,250,0.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 5, 20 + r() * 30); g.lineTo(x + 3, 128); g.stroke(); }
});
export type Wagon = THREE.Group & { userData: { wheels: { o: THREE.Object3D; r: number }[]; whip: THREE.Vector3 } };
/** Conestoga freight wagon, front = +x, right = +z; ~5 m long, bonnet top ~3.4 m; rear wheels r 0.8, front r 0.62 */
export function conestoga(seed = 1, bodyCol = "#2f62b0"): Wagon {
  const g = new THREE.Group() as Wagon; const red = std("#b8352a", 0.7), iron = metal("#2e2b29", 0.55), wood = std("#7a5230");
  const bed = new THREE.MeshStandardMaterial({ map: blueBedTex(bodyCol), roughness: 0.75 });
  // boat-shaped bed: side panels from an extruded profile (sagging bottom, raised flared ends)
  const prof = new THREE.Shape(); prof.moveTo(-2.45, 1.45); prof.quadraticCurveTo(0, 0.95, 2.45, 1.45); prof.lineTo(2.62, 2.15); prof.quadraticCurveTo(0, 1.85, -2.62, 2.15); prof.closePath();
  const sg = new THREE.ExtrudeGeometry(prof, { depth: 0.08, bevelEnabled: false });
  for (const sz of [-1, 1]) { const m = mesh(sg, bed, 0, 0, sz * 0.66 - 0.04, g); m.userData.ink = 0.0025; }
  const flo = mesh(new THREE.BoxGeometry(4.8, 0.1, 1.3), wood, 0, 1.2, 0, g);
  for (const sx of [-1, 1]) { const e = B(g, 0.1, 0.85, 1.42, bed, sx * 2.5, 1.75, 0, 0.03); e.rotation.z = sx * 0.22; }
  B(g, 5.3, 0.1, 0.12, std("#1f3f78"), 0, 2.02, 0.7, 0.03).rotation.z = 0; B(g, 5.3, 0.1, 0.12, std("#1f3f78"), 0, 2.02, -0.7, 0.03);
  void flo;
  const bez = (t: number, a: number, c: number) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * c + t * t * a;
  for (const xs of [-1.95, -1.45, 1.45, 1.95]) { const tb = (xs / 2.45 + 1) / 2, tt = (xs / 2.62 + 1) / 2, y0 = bez(tb, 1.45, 0.95) + 0.03, y1 = bez(tt, 2.15, 1.85) - 0.02;
    for (const sz of [-1, 1]) { const st = B(g, 0.08, y1 - y0, 0.035, iron, xs, (y0 + y1) / 2, sz * 0.72, 0.01); st.userData.ink = 0.0016;
      for (const by of [y0 + 0.12, (y0 + y1) / 2, y1 - 0.12]) mesh(new THREE.SphereGeometry(0.022, 8, 6), iron, xs, by, sz * 0.74, g); } }
  // bonnet: half cylinder along x, ends flared outward at the top, slight sag between hoops
  const R = 0.95, L = 4.6, cg = new THREE.CylinderGeometry(R, R, L, 36, 24, true, 0, Math.PI);
  cg.rotateZ(Math.PI / 2); // axis along x; the half points up
  const cp = cg.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < cp.count; i++) { v.fromBufferAttribute(cp, i); const up = Math.max(0, v.y / R); const k = v.x / (L / 2);
    const sag = 1 - 0.035 * Math.pow(Math.abs(Math.sin(k * Math.PI * 3.5)), 2) * up; v.y *= sag; v.z *= sag; v.x *= 1 + 0.2 * up * up;
    cp.setXYZ(i, v.x, v.y, v.z); }
  cg.computeVertexNormals();
  const cm = new THREE.MeshStandardMaterial({ map: rep(canvasTex(), 2, 1), roughness: 0.9, side: THREE.DoubleSide });
  const cv = mesh(cg, cm, 0, 2.0, 0, g); cv.userData.noInk = true;
  // ink for the canvas: a front-side clone for the hull
  const cvo = mesh(cg, std("#f2ead6", 0.9), 0, 2.0, 0, g); cvo.visible = true; (cvo.material as THREE.Material).colorWrite = false; cvo.castShadow = false; cvo.receiveShadow = false; cvo.userData.ink = 0.0028; (cvo.material as THREE.Material).depthWrite = false;
  // gathered ends: a shallow canvas cone from the bonnet rim to a small oval drawstring opening, radial folds
  const capM = new THREE.MeshStandardMaterial({ map: foldTex(), roughness: 0.9, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) {
    const NA = 40, NS = 6, P: number[] = [], U: number[] = [], I: number[] = [], hy = 2.5, hw = 0.125, hh = 0.175;
    for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI, ph = -Math.PI / 2 + 2 * a, sa = Math.sin(a);
      const rim = [sx * (L / 2) * (1 + 0.2 * sa * sa), 2.0 + R * sa * 0.985, R * Math.cos(a) * 0.985], hole = [sx * ((L / 2) * 1.2 + 0.28), hy + hh * Math.sin(ph), hw * Math.cos(ph)];
      for (let j = 0; j <= NS; j++) { const k = j / NS, bulge = Math.sin(k * Math.PI) * 0.06; P.push(rim[0] + (hole[0] - rim[0]) * k + sx * bulge, rim[1] + (hole[1] - rim[1]) * k, rim[2] + (hole[2] - rim[2]) * k); U.push(i / NA, 1 - k); } }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const cgeo = new THREE.BufferGeometry(); cgeo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); cgeo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); cgeo.setIndex(I); cgeo.computeVertexNormals();
    const cap = mesh(cgeo, capM, 0, 0, 0, g); cap.userData.noInk = true;
    const hx = sx * ((L / 2) * 1.2 + 0.27);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1, 24), std("#2a1d14")); hole.position.set(hx, hy, 0); hole.rotation.y = sx * Math.PI / 2; hole.scale.set(hw, hh, 1); hole.userData.noInk = true; g.add(hole);
    const rope = mesh(new THREE.TorusGeometry(1, 0.015 / 0.15, 6, 28), std("#8a6a3a"), hx + sx * 0.01, hy, 0, g); rope.rotation.y = Math.PI / 2; rope.scale.set(hw, hh, hw); rope.userData.noInk = true;
    // the bed's end board under the cap closes the bottom
  }
  // hoop bows showing under the canvas edge
  for (let i = 0; i < 7; i++) { const x = -2.2 + i * (4.4 / 6); const tb = mesh(new THREE.TorusGeometry(R * 1.0, 0.03, 6, 24, Math.PI), std("#d9cdb2"), x * (1 + 0.04), 2.0, 0, g); tb.rotation.y = Math.PI / 2; tb.userData.noInk = true; }
  // running gear: axles, bolsters, reach, tongue
  for (const ax of [-1.7, 1.7]) { B(g, 0.22, 0.2, 2.0, red, ax, ax < 0 ? 0.8 : 0.64, 0, 0.03); B(g, 0.26, 0.24, 1.35, red, ax, ax < 0 ? 1.02 : 0.9, 0, 0.03); }
  B(g, 3.8, 0.12, 0.12, red, 0, 0.85, 0, 0.03);
  const tg = B(g, 3.2, 0.12, 0.12, red, 3.2, 0.82, 0, 0.03); tg.rotation.z = 0.05;
  B(g, 0.12, 0.1, 1.5, red, 4.7, 0.88, 0, 0.02);
  // wheels: iron tyre, red felloe, 14 spokes, hub
  g.userData.wheels = [];
  for (const [ax, r] of [[-1.7, 0.8], [1.7, 0.62]] as const) for (const sz of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(ax, r, sz * 1.0); g.add(w);
    mesh(new THREE.TorusGeometry(r - 0.03, 0.045, 8, 40), iron, 0, 0, 0, w).userData.ink = 0.0025;
    mesh(new THREE.TorusGeometry(r - 0.1, 0.06, 8, 40), red, 0, 0, 0, w).userData.ink = 0.0025;
    const hub = mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.36, 16), red, 0, 0, 0, w); hub.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.42, 12), iron, 0, 0, 0, w).rotation.x = Math.PI / 2;
    for (const hz of [-0.1, 0.1]) mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 16), iron, 0, 0, hz, w);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const sp = mesh(new THREE.CylinderGeometry(0.022, 0.032, r - 0.18, 6), red, Math.cos(a) * (r / 2 + 0.03), Math.sin(a) * (r / 2 + 0.03), sz * 0.04, w); sp.rotation.z = a - Math.PI / 2; sp.userData.ink = 0.0018; }
    g.userData.wheels.push({ o: w, r });
  }
  // details: toolbox (left side), lazy board (left), feed trough (back), tar bucket under the rear axle, water barrel (right), brake lever, lantern, chains
  Bs(g, 0.9, 0.36, 0.3, std("#2a4f8f"), 0.2, 1.38, -0.86, 0.04); B(g, 0.92, 0.06, 0.34, std("#7a5230"), 0.2, 1.76, -0.86, 0.02);
  for (const hx of [-0.1, 0.5]) B(g, 0.06, 0.24, 0.06, iron, hx, 1.56, -1.02, 0.01);
  B(g, 1.1, 0.06, 0.3, wood, 0.3, 1.15, -0.85, 0.02);
  B(g, 0.32, 0.3, 1.5, wood, -2.75, 1.7, 0, 0.05); B(g, 0.06, 0.4, 0.06, iron, -2.6, 1.85, 0.55, 0.01); B(g, 0.06, 0.4, 0.06, iron, -2.6, 1.85, -0.55, 0.01);
  cyl(g, 0.14, 0.11, 0.3, std("#3a2a1e"), -1.7, 0.4, 0.3, 12); const bh = mesh(new THREE.TorusGeometry(0.14, 0.012, 4, 12, Math.PI), iron, -1.7, 0.55, 0.3, g); bh.rotation.y = Math.PI / 2;
  const bar = cyl(g, 0.26, 0.26, 0.62, std("#8a5a2e"), 0.9, 1.65, 1.0, 16); bar.rotation.x = Math.PI / 2;
  for (const bz of [0.75, 1.25]) { const hp = mesh(new THREE.TorusGeometry(0.265, 0.02, 6, 20), iron, 0.9, 1.65, bz, g); void hp; }
  const lever = B(g, 0.07, 1.3, 0.07, iron, -0.9, 1.9, 0.82, 0.02); lever.rotation.z = -0.3;
  B(g, 0.1, 0.1, 1.6, wood, -1.0, 0.98, 0, 0.02);
  const lanternG = new THREE.Group(); lanternG.position.set(2.62, 2.18, -0.62); g.add(lanternG);
  { const hk = mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 12, Math.PI * 1.4), iron, 0, 0.36, 0, lanternG); hk.rotation.y = Math.PI / 2; hk.userData.noInk = true;
    B(lanternG, 0.03, 0.12, 0.03, iron, 0, 0.47, 0, 0.005).userData.noInk = true;
    const ring = mesh(new THREE.TorusGeometry(0.06, 0.009, 6, 16), iron, 0, 0.3, 0, lanternG); ring.rotation.y = Math.PI / 2; ring.userData.noInk = true;
    mesh(new THREE.ConeGeometry(0.11, 0.1, 12), iron, 0, 0.21, 0, lanternG);
    cyl(lanternG, 0.1, 0.1, 0.025, iron, 0, 0.155, 0, 12); cyl(lanternG, 0.1, 0.11, 0.04, iron, 0, -0.13, 0, 12);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; cyl(lanternG, 0.011, 0.011, 0.27, iron, Math.cos(a) * 0.085, 0.01, Math.sin(a) * 0.085, 5).userData.noInk = true; }
    const glass = cyl(lanternG, 0.075, 0.075, 0.25, lit("#ffcf6a", 1.6), 0, 0.01, 0, 14); glass.userData.noInk = true; glass.castShadow = false;
    const fl = mesh(new THREE.SphereGeometry(0.04, 10, 8), lit("#fff2c0", 2.4), 0, 0.0, 0, lanternG); fl.scale.y = 1.6; fl.userData.noInk = true; }
  // spare wheel spokes? a bucket hanging on the side + a coil of rope + a shovel on the right side
  cyl(g, 0.12, 0.1, 0.22, std("#6b4a2c"), -1.0, 1.55, 0.86, 12);
  const sv = B(g, 1.3, 0.05, 0.05, wood, 1.4, 1.62, 0.78, 0.01); sv.rotation.z = 0.15; B(g, 0.22, 0.26, 0.04, iron, 2.0, 1.72, 0.78, 0.01);
  g.userData.whip = new THREE.Vector3(); g.userData.lantern = lanternG;
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; } });
  return g;
}
/** roll the wagon's wheels for distance d travelled forward */
export const rollWagon = (w: Wagon, d: number) => { for (const wh of w.userData.wheels) wh.o.rotation.z = -d / wh.r; };

// ---------------- grass, flowers, animals (shared by both history sets) ----------------
/** a clump of 5-7 tapered, bent grass blades with vertex colours (dark base -> light tip); ~1 m tall before scaling */
export function grassClump(seed: number, base: string, tip: string) {
  const r = (() => { let s = seed * 9301 + 49297; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const P: number[] = [], C: number[] = [], cb = new THREE.Color(base), ct = new THREE.Color(tip), n = 5 + Math.floor(r() * 3);
  for (let b = 0; b < n; b++) {
    const a = r() * Math.PI * 2, lean = 0.15 + r() * 0.45, h = 0.7 + r() * 0.3, w = 0.035 + r() * 0.02, ox = (r() - 0.5) * 0.12, oz = (r() - 0.5) * 0.12;
    const dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx; const seg = 4; let prev: number[] | null = null;
    for (let i = 0; i <= seg; i++) { const k = i / seg, y = h * k, off = lean * k * k, ww = w * (1 - k * 0.92);
      const cx = ox + dx * off, cz = oz + dz * off, L = [cx - px * ww, y, cz - pz * ww], Rr = [cx + px * ww, y, cz + pz * ww], col = cb.clone().lerp(ct, Math.pow(k, 0.8));
      if (prev) { const [l0, r0, c0] = [prev.slice(0, 3), prev.slice(3, 6), new THREE.Color(prev[6], prev[7], prev[8])];
        P.push(...l0, ...r0, ...L, ...r0, ...Rr, ...L); C.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, col.r, col.g, col.b, c0.r, c0.g, c0.b, col.r, col.g, col.b, col.r, col.g, col.b); }
      prev = [...L, ...Rr, col.r, col.g, col.b]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.computeVertexNormals(); return g;
}
export const grassMat = () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
/** a flat 5-petal flower head (faces +y) and its yellow centre */
export const petalGeo = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, rr = 0.5 + 0.5 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.7); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  const g = new THREE.ShapeGeometry(s, 2); g.rotateX(-Math.PI / 2); return g; })();
export const flowerCentre = new THREE.SphereGeometry(0.3, 8, 6).scale(1, 0.5, 1);
/** add a flower (stem + 5 petals + yellow centre) to a batch; head size hs (m), height h (m) */
export function addFlower(bt: Batch, x: number, z: number, h: number, hs: number, petal: THREE.Material, centre: THREE.Material, stem: THREE.Material, tilt: number, ry: number) {
  bt.add(new THREE.CylinderGeometry(0.006, 0.008, h, 4), stem, x, h / 2, z);
  bt.add(petalGeo, petal, x, h, z, ry, tilt, 0, hs); bt.add(flowerCentre, centre, x, h + 0.01, z, ry, tilt, 0, hs);
}
/** a brown-and-white ox (faces +x); returns its swishing tail pivot and head */
export function ox(p: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const hide = new THREE.MeshStandardMaterial({ color: "#8a5a34", roughness: 0.95, vertexColors: true });
  const b = mesh(lumpy(0.62, 5, 4), hide, 0, 1.15, 0, g); b.scale.set(1.55, 0.95, 0.85); b.userData.ink = 0.002;
  const head = new THREE.Group(); head.position.set(1.05, 1.25, 0); g.add(head);
  const hm = mesh(new THREE.SphereGeometry(0.3, 14, 10), std("#7a4c2c"), 0.18, -0.05, 0, head); hm.scale.set(1.35, 0.95, 0.9);
  mesh(new THREE.SphereGeometry(0.17, 12, 8), std("#e8d8c4"), 0.5, -0.12, 0, head).scale.set(0.9, 0.85, 1.1);
  for (const s of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.05, 0.38, 8), std("#efe6cf"), 0.1, 0.24, s * 0.26, head); h.rotation.set(s * 1.0, 0, 0.2);
    mesh(new THREE.SphereGeometry(0.04, 8, 6), std("#151010"), 0.4, 0.05, s * 0.2, head);
    const ear = mesh(new THREE.SphereGeometry(0.09, 8, 6), std("#7a4c2c"), 0.0, 0.1, s * 0.3, head); ear.scale.set(0.5, 0.4, 1.2); }
  for (const [lx, lz] of [[0.6, 0.25], [0.6, -0.25], [-0.65, 0.25], [-0.65, -0.25]]) { cyl(g, 0.09, 0.08, 0.8, std("#7a4c2c"), lx, 0.4, lz, 8); cyl(g, 0.085, 0.09, 0.08, std("#2a2018"), lx, 0.04, lz, 8); }
  const tail = new THREE.Group(); tail.position.set(-0.92, 1.35, 0); g.add(tail);
  cyl(tail, 0.025, 0.035, 0.85, std("#7a4c2c"), 0, -0.42, 0, 6); const tuft = mesh(new THREE.SphereGeometry(0.08, 8, 6), std("#3a2618"), 0, -0.86, 0, tail); tuft.scale.y = 1.6;
  // yoke
  const yk = B(g, 0.12, 0.12, 0.9, std("#6b4a2c"), 0.9, 1.6, 0, 0.03); void yk;
  return { g, tail, head };
}
/** a little hen (faces +x); returns the pecking body pivot */
export function hen(p: THREE.Object3D, x: number, z: number, ry: number, col = "#f3efe6") {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const body = new THREE.Group(); body.position.set(0, 0.16, 0); g.add(body);
  const bm = mesh(new THREE.SphereGeometry(0.13, 14, 10), std(col), 0, 0.06, 0, body); bm.scale.set(1.25, 0.95, 0.85); bm.userData.ink = 0.0022;
  const tl = mesh(new THREE.ConeGeometry(0.07, 0.16, 8), std(col), -0.16, 0.14, 0, body); tl.rotation.z = 0.9;
  const hd = mesh(new THREE.SphereGeometry(0.065, 12, 8), std(col), 0.14, 0.18, 0, body); hd.userData.ink = 0.0022;
  mesh(new THREE.ConeGeometry(0.022, 0.06, 6), std("#f2a516"), 0.21, 0.17, 0, body).rotation.z = -Math.PI / 2;
  const cb = mesh(new THREE.SphereGeometry(0.035, 8, 6), std("#e8312a"), 0.14, 0.245, 0, body); cb.scale.set(1.3, 0.8, 0.5);
  mesh(new THREE.SphereGeometry(0.02, 6, 5), std("#e8312a"), 0.19, 0.12, 0, body);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.012, 6, 5), std("#111"), 0.18, 0.2, s * 0.04, body);
  for (const s of [-1, 1]) cyl(g, 0.01, 0.01, 0.14, std("#f2a516"), 0, 0.07, s * 0.04, 5);
  return body;
}
