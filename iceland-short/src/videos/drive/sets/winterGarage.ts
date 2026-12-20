// Inside Ron's garage: a real tyre workshop. Two-post lifts, tyre racks on both walls, a red roller tool chest, a
// workbench with a vice and a pegboard, an air compressor with hose reels, a tyre changer, oil drums, a floor jack,
// strip lights, floor paint (hazard stripes, bay lines, stains) and posters. Everything is merged per material.
// Local frame: X = metres into the building from the inside face of the front wall, Z = along the facade.
import * as THREE from "three";
import { ctex, fit, LAT } from "../kit";
import { mergeByMaterial } from "./winterTown";

const M = (c: string, rough = 0.6, metal = 0, env = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, envMapIntensity: env });
const lit = (c: string, k = 1.5) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });

const floorTex = () => ctex("w_gfloor", 1024, 1024, (g) => {   // u = depth (0 = door line), v = along the facade
  g.fillStyle = "#70757b"; g.fillRect(0, 0, 1024, 1024);
  let s = 7; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "20,22,26" : "200,205,210"},${0.03 + r() * 0.05})`; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 5, 2 + r() * 5); }
  for (let i = 0; i < 14; i++) { const x = 200 + r() * 600, y = r() * 1024, rr = 20 + r() * 60, gr = g.createRadialGradient(x, y, 2, x, y, rr); gr.addColorStop(0, "rgba(18,16,14,0.55)"); gr.addColorStop(1, "rgba(18,16,14,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  g.strokeStyle = "rgba(40,42,46,0.5)"; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, 1024); g.moveTo(0, i * 256); g.lineTo(1024, i * 256); g.stroke(); }   // slab joints
  for (let y = 0; y < 1024; y += 32) { g.fillStyle = (y / 32) % 2 ? "#e9b81a" : "#1b1c1e"; g.beginPath(); g.moveTo(0, y); g.lineTo(26, y + 16); g.lineTo(26, y + 48); g.lineTo(0, y + 32); g.fill(); }   // hazard strip at the doors
  g.fillStyle = "#e9b81a"; for (const v of [0.045, 0.41, 0.59, 0.955]) g.fillRect(40, v * 1024 - 4, 620, 8);   // bay lines
});
const wallTex = () => ctex("w_gwall", 512, 512, (g) => {
  g.fillStyle = "#cfd2d4"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#56626e"; g.fillRect(0, 300, 512, 212); g.fillStyle = "#c0161e"; g.fillRect(0, 288, 512, 14);
  g.fillStyle = "rgba(0,0,0,0.1)"; for (let y = 0; y < 512; y += 32) { g.fillRect(0, y, 512, 2); for (let x = (y / 32) % 2 ? 0 : 32; x < 512; x += 64) g.fillRect(x, y, 2, 32); }
  const sh = g.createLinearGradient(0, 0, 0, 512); sh.addColorStop(0, "rgba(0,0,0,0.25)"); sh.addColorStop(0.3, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.3)"); g.fillStyle = sh; g.fillRect(0, 0, 512, 512);
});
const backTex = () => ctex("w_gback", 2048, 640, (g) => {   // the back wall: pegboards with tool outlines, shelves of oil, posters
  g.fillStyle = "#c9cccf"; g.fillRect(0, 0, 2048, 640); g.fillStyle = "#56626e"; g.fillRect(0, 400, 2048, 240); g.fillStyle = "#c0161e"; g.fillRect(0, 386, 2048, 16);
  let s = 3; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (const px of [90, 760, 1480]) {
    g.fillStyle = "#c9a878"; g.fillRect(px, 90, 480, 250); g.strokeStyle = "#7a5a36"; g.lineWidth = 8; g.strokeRect(px, 90, 480, 250);
    g.fillStyle = "rgba(70,45,20,0.35)"; for (let y = 104; y < 336; y += 16) for (let x = px + 12; x < px + 474; x += 16) g.fillRect(x, y, 3, 3);
    for (let i = 0; i < 8; i++) { const x = px + 34 + i * 55, L = 80 + r() * 90; g.fillStyle = ["#2b2e33", "#b3141c", "#2a57a5", "#9aa0a7"][i % 4]; g.fillRect(x, 112, 12, L); g.fillRect(x - 10, 104, 32, 16); if (i % 3 === 0) { g.beginPath(); g.arc(x + 6, 112 + L, 16, 0, Math.PI * 2); g.fill(); } }
  }
  for (let i = 0; i < 2; i++) { const x = 600 + i * 720; g.fillStyle = "#5a4632"; g.fillRect(x, 200, 130, 10); g.fillRect(x, 300, 130, 10); for (let k = 0; k < 5; k++) { g.fillStyle = ["#e0b33a", "#2c6fb0", "#c0392b", "#efefe8", "#3d8b4f"][k]; g.fillRect(x + 6 + k * 24, 156, 18, 44); g.fillRect(x + 6 + k * 24, 256, 18, 44); } }
  g.fillStyle = "#1d1f22"; g.fillRect(1250, 60, 190, 300); g.strokeStyle = "#c9b48a"; g.lineWidth = 10; g.strokeRect(1250, 60, 190, 300);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; fit(g, "TIRE LIGHT ON?", 1345, 100, 26, 170, LAT, "900"); g.fillStyle = "#ffd21a"; fit(g, "AIR FILL", 1345, 160, 40, 170, LAT, "900"); fit(g, "$20", 1345, 240, 96, 170, LAT, "900"); g.fillStyle = "#fff"; fit(g, "PER TIRE", 1345, 320, 30, 170, LAT, "800");
  g.fillStyle = "#f1ece0"; g.beginPath(); g.arc(700, 110, 44, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#222"; g.lineWidth = 6; g.stroke(); g.beginPath(); g.moveTo(700, 110); g.lineTo(700, 78); g.moveTo(700, 110); g.lineTo(724, 120); g.stroke();   // clock
});
const posterTex = (a: string, b: string, bg: string) => ctex("w_gpost" + a, 512, 320, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#fff"; g.lineWidth = 10; g.strokeRect(10, 10, 492, 300);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, a, 256, 120, 130, 440, LAT, "900"); g.fillStyle = "#ffd21a"; fit(g, b, 256, 240, 60, 440, LAT, "800"); });
const chestTex = () => ctex("w_chest", 512, 512, (g) => { g.fillStyle = "#b3141c"; g.fillRect(0, 0, 512, 512);
  const rows = [70, 70, 70, 90, 90, 110]; let y = 6; for (const h of rows) { g.fillStyle = "#8d0f15"; g.fillRect(10, y, 492, h - 6); g.fillStyle = "#c9222b"; g.fillRect(14, y + 4, 484, h - 14); g.fillStyle = "#d7dbe0"; g.fillRect(60, y + 10, 392, 12); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(60, y + 22, 392, 4); y += h; } });
const drumTex = (c: string) => ctex("w_drum" + c, 512, 256, (g) => { g.fillStyle = c; g.fillRect(0, 0, 512, 256); g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(150, 70, 212, 110); g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "OIL", 256, 112, 70, 180, LAT, "900"); fit(g, "5W-30", 256, 156, 34, 180, LAT, "800"); });

export type Garage = { group: THREE.Group; lift: [number, number, number][] };

/** Build the workshop interior. gx = world x of the outside face of the front wall, gz = centre along z. */
export function garageInterior(gx: number, gz: number, GW: number, GH: number, GD: number): Garage {
  const S = new THREE.Group();   // static parts, merged at the end
  const x0 = gx + 0.6, W = (X: number) => x0 + X;
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = shadow; o.receiveShadow = true; S.add(o); return o; };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, 0, ry);
  const cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0, seg = 20) => add(new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z, rx, 0, rz);
  const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry: number) => add(new THREE.PlaneGeometry(w, h), m, x, y, z, 0, ry, 0, false);
  const steel = M("#b9bec4", 0.35, 0.8, 0.9), darkSt = M("#33363b", 0.5, 0.6), rubber = M("#19191b", 0.85, 0, 0.4), red = M("#b3141c", 0.4, 0.2), yel = M("#e9b81a", 0.5, 0.1), blue = M("#1f5fb0", 0.45, 0.2), wood = M("#8a6a44", 0.75);
  // ---- shell: darker than outside so the bays read as a room; floor paint, two-tone block walls, steel roof deck
  const fl = floorTex(); const flM = new THREE.MeshStandardMaterial({ map: fl, roughness: 0.45, color: "#9a9a9a", envMapIntensity: 0.5 });
  const floor = add(new THREE.PlaneGeometry(GD - 0.9, GW - 0.8), flM, W((GD - 1) / 2), 0.04, gz, -Math.PI / 2, 0, 0, false); floor.receiveShadow = true;
  const wt = wallTex().clone(); wt.needsUpdate = true; wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(4, 1); const wm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85, color: "#8f8f8f" });
  plane(GD - 0.9, GH - 0.3, wm, W((GD - 1) / 2), (GH - 0.3) / 2, gz + GW / 2 - 0.22, Math.PI); plane(GD - 0.9, GH - 0.3, wm, W((GD - 1) / 2), (GH - 0.3) / 2, gz - GW / 2 + 0.22, 0);
  plane(GW - 0.8, GH - 0.3, new THREE.MeshStandardMaterial({ map: backTex(), roughness: 0.8, color: "#9a9a9a" }), gx + GD - 0.22, (GH - 0.3) / 2, gz, -Math.PI / 2);
  plane(GW - 0.8, GH - 0.3, M("#7b7f84", 0.9), x0 + 0.01, (GH - 0.3) / 2, gz, Math.PI / 2);   // inside of the front wall (seen through the other door)
  add(new THREE.PlaneGeometry(GD - 0.8, GW - 0.8), M("#3d4147", 0.8), W((GD - 1) / 2), GH - 0.03, gz, Math.PI / 2, 0, 0, false);
  for (let X = 1.5; X < GD - 1; X += 2.4) box(0.14, 0.34, GW - 0.9, darkSt, W(X), GH - 0.2, gz);                      // roof beams
  for (const bz of [gz + 4.3, gz - 4.3]) for (const X of [3.2, 8.2]) { box(1.5, 0.07, 0.24, M("#d9dce0", 0.5), W(X), GH - 0.62, bz); add(new THREE.BoxGeometry(1.44, 0.03, 0.2), lit("#fff6e0", 2.2), W(X), GH - 0.67, bz, 0, 0, 0, false);
    for (const sx of [-0.6, 0.6]) cyl(0.008, 0.4, darkSt, W(X + sx), GH - 0.4, bz); }
  // ---- two-post lifts in both bays
  const lift: [number, number, number][] = [];
  [gz + 4.3, gz - 4.3].forEach((bz, i) => { const X = 5.6, col = i ? red : blue, up = i ? 0.0 : 1.45; lift.push([W(X), up, bz]);
    for (const sz of [-1, 1]) { box(0.3, 3.7, 0.34, col, W(X), 1.85, bz + sz * 1.62); box(0.62, 0.03, 0.7, yel, W(X), 0.055, bz + sz * 1.62); box(0.12, 0.5, 0.08, darkSt, W(X) - 0.16, 1.1, bz + sz * 1.62);
      for (const sx of [-1, 1]) { const arm = box(1.25, 0.09, 0.11, darkSt, W(X) + sx * 0.5, up + 0.14, bz + sz * 1.05, sx * sz * -0.5); arm.castShadow = true; cyl(0.07, 0.05, rubber, W(X) + sx * 1.0, up + 0.2, bz + sz * 0.72); } }
    box(0.2, 0.16, 3.6, col, W(X), 3.78, bz); });
  // ---- tyre racks along both side walls: three shelves of new tyres, standing side by side
  const tyreG = new THREE.TorusGeometry(0.235, 0.105, 10, 26);
  for (const sz of [-1, 1]) { const z = gz + sz * (GW / 2 - 0.62), X0 = 1.6, L = 6.4;
    for (const X of [X0, X0 + L / 2, X0 + L]) for (const dz of [-0.3, 0.3]) box(0.06, 2.75, 0.06, darkSt, W(X), 1.375, z + dz);
    for (const y of [0.12, 0.98, 1.84]) { for (const dz of [-0.3, 0.3]) box(L, 0.05, 0.05, darkSt, W(X0 + L / 2), y, z + dz);
      for (let k = 0; k < 26; k++) add(tyreG, rubber, W(X0 + 0.18 + k * 0.238), y + 0.37, z, 0, Math.PI / 2 + ((k * 7) % 5 - 2) * 0.02, 0); } }
  // ---- island between the bays: red roller chest, air compressor, oil drums, tyre changer
  const chestM = new THREE.MeshStandardMaterial({ map: chestTex(), roughness: 0.4, metalness: 0.2 });
  for (const [X, hh] of [[2.6, 1.05], [3.5, 1.45]] as [number, number][]) { box(0.5, hh, 0.78, red, W(X), hh / 2 + 0.1, gz); plane(0.76, hh - 0.04, chestM, W(X) - 0.252, hh / 2 + 0.1, gz, -Math.PI / 2);
    for (const [sx, sz] of [[-0.2, -0.33], [0.2, -0.33], [-0.2, 0.33], [0.2, 0.33]]) cyl(0.05, 0.04, rubber, W(X) + sx, 0.07, gz + sz, Math.PI / 2); }
  box(0.44, 0.03, 0.72, M("#22252a", 0.8), W(2.6), 1.165, gz); for (let k = 0; k < 5; k++) cyl(0.012, 0.22, steel, W(2.5 + (k % 2) * 0.12), 1.19, gz - 0.26 + k * 0.12, 0, Math.PI / 2 - 0.2);   // sockets tray + wrenches
  // air compressor: red tank on feet, motor and pump on top, gauge, coiled yellow hose
  const cX = 5.0; cyl(0.3, 1.25, red, W(cX), 0.5, gz, Math.PI / 2, 0, 28); for (const sz of [-1, 1]) { add(new THREE.SphereGeometry(0.3, 24, 14), red, W(cX), 0.5, gz + sz * 0.62).scale.z = 0.45; for (const sx of [-1, 1]) box(0.06, 0.24, 0.1, darkSt, W(cX) + sx * 0.2, 0.14, gz + sz * 0.42); }
  box(0.34, 0.26, 0.4, darkSt, W(cX), 0.94, gz - 0.25); cyl(0.11, 0.3, M("#4a4e55", 0.5, 0.7), W(cX), 0.96, gz + 0.22, Math.PI / 2); cyl(0.16, 0.04, darkSt, W(cX), 0.96, gz + 0.45, Math.PI / 2);
  cyl(0.06, 0.02, M("#f4f1ea", 0.4), W(cX) - 0.31, 0.62, gz, 0, Math.PI / 2); for (let k = 0; k < 7; k++) add(new THREE.TorusGeometry(0.15, 0.014, 6, 24), yel, W(cX) - 0.36, 0.3 + k * 0.03, gz - 0.3 + (k % 2) * 0.01, Math.PI / 2);
  // oil drums
  for (const [X, z, c] of [[6.4, gz + 0.32, "#2a57a5"], [6.4, gz - 0.32, "#b3141c"], [7.0, gz, "#2a57a5"]] as [number, number, string][]) { const dm = new THREE.MeshStandardMaterial({ map: drumTex(c), roughness: 0.45, metalness: 0.3 });
    add(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 28), dm, W(X), 0.48, z, 0, X * 3); for (const y of [0.34, 0.62]) add(new THREE.TorusGeometry(0.292, 0.012, 6, 28), dm, W(X), y, z, Math.PI / 2); cyl(0.275, 0.02, M("#1c1d20", 0.5, 0.5), W(X), 0.925, z); }
  // tyre changer: cabinet, turntable with a tyre on it, mounting column and arm
  const tX = 8.6; box(0.8, 0.62, 0.62, red, W(tX), 0.35, gz); cyl(0.3, 0.05, steel, W(tX) - 0.05, 0.69, gz, 0, 0, 28); add(tyreG, rubber, W(tX) - 0.05, 0.83, gz, Math.PI / 2); cyl(0.17, 0.2, steel, W(tX) - 0.05, 0.83, gz);
  box(0.13, 1.5, 0.13, darkSt, W(tX) + 0.36, 1.1, gz); box(0.5, 0.1, 0.1, darkSt, W(tX) + 0.13, 1.8, gz); cyl(0.025, 0.7, steel, W(tX) - 0.08, 1.45, gz); for (const sz of [-0.2, 0, 0.2]) box(0.12, 0.03, 0.08, darkSt, W(tX) - 0.42, 0.1, gz + sz);
  // ---- workbench along the back wall with a vice, a toolbox, bottles and a lower shelf
  const bX = GD - 1.2, bz0 = gz - 5.6; box(0.75, 0.07, 3.4, wood, W(bX), 0.92, bz0); box(0.6, 0.04, 3.2, M("#6d7379", 0.6, 0.5), W(bX), 0.32, bz0);
  for (const dz of [-1.6, 0, 1.6]) for (const dx of [-0.3, 0.3]) box(0.06, 0.9, 0.06, darkSt, W(bX) + dx, 0.45, bz0 + dz);
  box(0.16, 0.14, 0.2, blue, W(bX) - 0.2, 1.03, bz0 + 1.2); box(0.1, 0.1, 0.34, blue, W(bX) - 0.2, 1.12, bz0 + 1.2); cyl(0.012, 0.3, steel, W(bX) - 0.2, 1.12, bz0 + 1.4, Math.PI / 2 - 0.5);
  box(0.25, 0.2, 0.5, red, W(bX), 1.06, bz0 - 0.7); for (let k = 0; k < 6; k++) cyl(0.04, 0.2, M(["#e0b33a", "#2c6fb0", "#3d8b4f"][k % 3], 0.4), W(bX) + 0.2, 1.06, bz0 - 0.1 + k * 0.12);
  for (let k = 0; k < 3; k++) box(0.4, 0.26, 0.5, M(["#a98455", "#b9935f", "#96744a"][k], 0.85), W(bX), 0.47, bz0 - 1.0 + k * 0.9);   // boxes on the shelf
  // ---- floor jack, jack stands, a loose wheel, a creeper, a broom
  const jX = 2.4, jz = gz - 6.6; box(0.72, 0.1, 0.3, red, W(jX), 0.13, jz); box(0.3, 0.07, 0.2, red, W(jX) + 0.2, 0.2, jz); cyl(0.07, 0.03, steel, W(jX) + 0.3, 0.25, jz); cyl(0.016, 1.0, darkSt, W(jX) - 0.55, 0.5, jz, 0, -0.75); for (const sz of [-1, 1]) cyl(0.04, 0.04, darkSt, W(jX) + 0.28, 0.08, jz + sz * 0.17, Math.PI / 2);
  for (const dz of [0.6, 0.95]) { add(new THREE.ConeGeometry(0.14, 0.3, 4, 1, true), M("#c0161e", 0.5, 0.2), W(jX) + 0.2, 0.19, jz + dz, 0, Math.PI / 4); cyl(0.02, 0.2, steel, W(jX) + 0.2, 0.38, jz + dz); }
  add(tyreG, rubber, W(1.2), 0.38, gz - 1.05, 0, 0.25, 0.18); cyl(0.15, 0.16, steel, W(1.2), 0.38, gz - 1.05, Math.PI / 2 - 0.18, 0.0);
  box(1.0, 0.05, 0.42, M("#22252a", 0.7), W(3.2), 0.1, gz + 7.6); box(0.22, 0.07, 0.3, red, W(2.8), 0.15, gz + 7.6);
  // ---- hose reels above each bay with a yellow air hose down to an inflator
  for (const bz of [gz + 4.3, gz - 4.3]) { cyl(0.2, 0.12, red, W(2.2), GH - 0.9, bz + 2.2, Math.PI / 2, 0, 24); box(0.06, 0.6, 0.06, darkSt, W(2.2), GH - 0.4, bz + 2.2);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(W(2.2), GH - 1.1, bz + 2.2), new THREE.Vector3(W(2.3), 3.0, bz + 2.25), new THREE.Vector3(W(2.6), 1.4, bz + 2.3), new THREE.Vector3(W(3.0), 0.9, bz + 2.2), new THREE.Vector3(W(3.3), 1.0, bz + 2.05)]);
    add(new THREE.TubeGeometry(curve, 40, 0.013, 6), yel, 0, 0, 0); box(0.05, 0.12, 0.04, darkSt, W(3.32), 1.02, bz + 2.04); cyl(0.035, 0.02, M("#f4f1ea", 0.4), W(3.3), 1.1, bz + 2.04, Math.PI / 2); }
  // ---- posters on the side walls
  for (const [a, b, bg, X, sz] of [["TIRES", "ALL SIZES IN STOCK", "#13294b", 9.6, 1], ["AIR", "CHECK YOUR PSI", "#b3141c", 9.6, -1], ["BRAKES", "FREE CHECK", "#2f5a36", 11.6, -1]] as [string, string, string, number, number][])
    plane(1.7, 1.06, new THREE.MeshStandardMaterial({ map: posterTex(a, b, bg), roughness: 0.6, color: "#bdbdbd" }), W(X), 3.6, gz + sz * (GW / 2 - 0.24), sz > 0 ? Math.PI : 0);
  S.updateMatrixWorld(true); const merged = mergeByMaterial(S); merged.traverse((o) => { o.userData.noInk = true; });
  return { group: merged, lift };
}

/** Garage front dressing: bay numbers, yellow bollards, OPEN sign, tyre stacks by the piers. */
export function garageFront(gx: number, gz: number): THREE.Group {
  const S = new THREE.Group(); const yel = M("#e9b81a", 0.5), blk = M("#1b1c1e", 0.6), rubber = M("#19191b", 0.85, 0, 0.4);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.castShadow = o.receiveShadow = true; S.add(o); return o; };
  for (const z of [gz + 7.55, gz + 0.95, gz - 0.95, gz - 7.55]) { add(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 14), yel, gx - 0.35, 0.62, z); add(new THREE.SphereGeometry(0.09, 14, 8), yel, gx - 0.35, 1.12, z); for (const y of [0.5, 0.85]) add(new THREE.CylinderGeometry(0.092, 0.092, 0.1, 14), blk, gx - 0.35, y, z); }
  [gz + 4.3, gz - 4.3].forEach((bz, i) => { const t = ctex("w_bay" + i, 128, 128, (g) => { g.fillStyle = "#f4f1ea"; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#13294b"; g.lineWidth = 8; g.stroke(); g.fillStyle = "#13294b"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, String(i + 1), 64, 70, 84, 100, LAT, "900"); });
    add(new THREE.CircleGeometry(0.24, 28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), gx - 0.13, 4.95, bz + (bz > gz ? 0.35 : -0.35), 0, -Math.PI / 2).castShadow = false; });
  const open = ctex("w_open", 256, 128, (g) => { g.fillStyle = "#16181b"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#ff4a3a"; g.lineWidth = 8; g.strokeRect(10, 10, 236, 108); g.fillStyle = "#ff5a48"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#ff2a1a"; g.shadowBlur = 16; fit(g, "OPEN", 128, 68, 80, 200, LAT, "900"); });
  add(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: open, color: new THREE.Color("#ffffff").multiplyScalar(1.4) }), gx - 0.03, 2.3, gz, 0, -Math.PI / 2).castShadow = false;
  const tg = new THREE.TorusGeometry(0.235, 0.105, 10, 26);
  for (const [z, n] of [[gz - 8.9, 5], [gz - 9.6, 3], [gz + 8.95, 4]] as [number, number][]) for (let k = 0; k < n; k++) add(tg, rubber, gx - 0.55 + (k % 2) * 0.03, 0.235 + k * 0.212, z + (k % 3) * 0.02, Math.PI / 2);
  S.updateMatrixWorld(true); const merged = mergeByMaterial(S); merged.traverse((o) => { o.userData.noInk = true; }); return merged;
}
