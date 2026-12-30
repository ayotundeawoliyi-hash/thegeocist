// THE NINJA SHORT · the castle jail (roya): a stone corridor looking into a cell behind a heavy wooden lattice with a locked
// door. Night: moonlight falls through a small barred window in the cell's back wall, torches burn in the corridor.
// World metres, y up. Corridor z > CELL, the cell from z = CELL back to z = BACK.  prison() -> { G, ink, animate(t) }.
import * as THREE from "three";
import { box, cyl, mesh, rng, T, pbrTex, beam } from "../barings/real";
import { paintedWood } from "../steamboat/kit/painted_wood";
import * as P from "./paint";

export const PW = 3.2, CELL = -1.4, BACK = -5.2, PH = 3.4;

export function prison() {
  const G = new THREE.Group(), ink = new THREE.Group(); G.add(ink); const r = rng(5);
  const timber = paintedWood({ base: "#57392c", width: 0.14, metres: 1.4, vertical: true, grain: 1.4, variation: 0.08, seed: 4, rough: 0.7 });
  const rail = paintedWood({ base: "#4c3128", width: 0.16, metres: 1.6, grain: 1.4, variation: 0.08, seed: 6, rough: 0.7 });
  const IRON = new THREE.MeshStandardMaterial({ color: "#2c2e38", roughness: 0.45, metalness: 0.5 });
  const stoneW = (sx: number, sy: number) => pbrTex(T.stone(), sx, sy, { tint: "#98a8b0", rough: 0.9 });
  // floor: stone slabs in the corridor, packed earth with straw in the cell
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(2 * PW, 6), pbrTex(T.slabs(), 6, 6, { tint: "#8a969c", rough: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, CELL + 3); fl.receiveShadow = true; G.add(fl);
  const ef = new THREE.Mesh(new THREE.PlaneGeometry(2 * PW, CELL - BACK), pbrTex(T.plaster("#7a6a5a"), 3, 2, { rough: 1 })); ef.rotation.x = -Math.PI / 2; ef.position.set(0, 0.002, (CELL + BACK) / 2); ef.receiveShadow = true; G.add(ef);
  // walls and a beamed ceiling
  const back = box(G, 2 * PW + 0.6, PH, 0.3, stoneW(2.2, 1.2), 0, 0, BACK - 0.15); back.castShadow = false;
  for (const s of [-1, 1]) box(G, 0.3, PH, 12, stoneW(4, 1.2), s * (PW + 0.15), 0, -1, 0, false);
  box(G, 2 * PW + 0.6, 0.2, 12, "#2a1c16", 0, PH, -1, 0, false);
  for (let z = BACK + 0.6; z < 4.6; z += 1.2) box(ink, 2 * PW, 0.22, 0.22, rail, 0, PH - 0.22, z);
  // the barred window: night sky and moon, iron bars, a stone frame; moonlight falls into the cell
  const sky = P.paint("moonwin", 256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1f5a8f"); gr.addColorStop(1, "#4a9ae0"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff"; for (let i = 0; i < 30; i++) g.fillRect((i * 97) % w, (i * 53) % h, 2, 2);
    const mg = g.createRadialGradient(165, 90, 0, 165, 90, 90); mg.addColorStop(0, "rgba(255,250,220,1)"); mg.addColorStop(0.42, "rgba(255,246,205,1)"); mg.addColorStop(0.5, "rgba(190,205,255,0.45)"); mg.addColorStop(1, "rgba(150,170,255,0)"); g.fillStyle = mg; g.fillRect(0, 0, w, h); });
  const wx = 0.62, wy = 2.2, win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false })); win.position.set(wx, wy, BACK + 0.012); G.add(win);
  for (let k = 0; k < 5; k++) cyl(ink, 0.03, 0.03, 0.9, IRON, wx - 0.44 + k * 0.22, wy - 0.45, BACK + 0.06, 8);
  box(ink, 1.4, 0.16, 0.2, "#8a9aa4", wx, wy - 0.6, BACK + 0.08); box(ink, 1.4, 0.16, 0.2, "#8a9aa4", wx, wy + 0.45, BACK + 0.08);
  for (const s of [-1, 1]) box(ink, 0.15, 0.9, 0.2, "#8a9aa4", wx + s * 0.63, wy - 0.45, BACK + 0.08);
  beam(G, new THREE.Vector3(wx, wy, BACK + 0.2), new THREE.Vector3(-0.25, -0.75, 1), 1.0, 4.2, "#a8dcff", 0.55);
  const moon = new THREE.SpotLight("#a8dcff", 60, 12, 0.5, 0.6, 1.2); moon.position.set(wx + 0.3, wy + 0.6, BACK + 0.1); moon.target.position.set(wx - 0.8, 0, CELL + 0.5); G.add(moon, moon.target);
  // the lattice: square timbers and rails, a door with iron straps and a big lock
  const doorX = -0.62, dw = 1.0;
  for (let x = -PW + 0.07; x <= PW; x += 0.44) { if (Math.abs(x - doorX) < dw / 2 + 0.1) continue; box(ink, 0.11, PH - 0.22, 0.13, timber, x, 0, CELL); }
  for (const y of [0.06, 0.62, PH - 0.42]) box(ink, 2 * PW, 0.16, 0.17, rail, 0, y, CELL);   // the middle rail sits low so faces behind the bars show
  for (const s of [-1, 1]) box(ink, 0.2, PH - 0.22, 0.2, rail, doorX + s * (dw / 2 + 0.06), 0, CELL + 0.01);
  const door = new THREE.Group(); door.position.set(doorX, 0, CELL + 0.09); ink.add(door);
  for (let k = 0; k < 4; k++) box(door, 0.12, 2.1, 0.1, timber, -dw / 2 + 0.14 + k * 0.27, 0.1, 0);
  for (const y of [0.25, 1.05, 1.9]) { box(door, dw, 0.14, 0.12, rail, 0, y, 0); box(door, dw + 0.04, 0.05, 0.02, IRON, 0, y + 0.045, 0.07); }
  box(door, 0.22, 0.26, 0.1, IRON, dw / 2 - 0.02, 0.98, 0.1, 0.02); const sh = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16, Math.PI), IRON); sh.position.set(dw / 2 - 0.02, 1.24, 0.1); door.add(sh);
  box(door, 0.03, 0.08, 0.02, "#d9a640", dw / 2 - 0.02, 1.06, 0.155);
  // in the cell: a straw mat, a wooden bucket, a bowl, a chain with a shackle on the wall
  const straw = new THREE.MeshStandardMaterial({ map: P.paint("straw", 256, 512, (g, w, h, rr) => P.tatami(g, w, h, rr, "white"), 9), roughness: 0.9 });
  const mat = box(ink, 1.0, 0.05, 2.0, straw, -1.6, 0, -3.6); mat.rotation.y = 0.2;
  for (let i = 0; i < 40; i++) { const st = box(G, 0.4 + r() * 0.3, 0.012, 0.015, "#cdb56a", -2.9 + r() * 5.6, 0.004, BACK + 0.4 + r() * 3.2); st.rotation.y = r() * 3; }
  cyl(ink, 0.2, 0.17, 0.34, rail, 1.9, 0, -4.4, 16); for (const y of [0.06, 0.26]) cyl(ink, 0.205, 0.2, 0.03, IRON, 1.9, y, -4.4, 16);
  cyl(ink, 0.12, 0.07, 0.07, "#8a5a3a", -0.5, 0, -3.0, 16);
  for (let k = 0; k < 7; k++) { const l = mesh(new THREE.TorusGeometry(0.045, 0.013, 6, 12), IRON); l.position.set(-2.3, 1.7 - k * 0.075, BACK + 0.06); l.rotation.y = k % 2 ? Math.PI / 2 : 0; ink.add(l); }
  const cuff = mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16), IRON); cuff.position.set(-2.3, 1.1, BACK + 0.08); ink.add(cuff);
  box(ink, 0.14, 0.14, 0.05, IRON, -2.3, 1.72, BACK + 0.03);
  // corridor torches: iron baskets on wall arms, flames and warm light
  const GLOW = P.paint("glow", 128, 128, P.glow), FLAME = P.paint("flame", 64, 128, P.flame), fires: { L: THREE.PointLight; f: THREE.Sprite; ph: number }[] = [];
  for (const s of [-1, 1]) { const x = doorX + s * (dw / 2 + 0.06), z = CELL + 0.36, y = 2.35;
    box(ink, 0.05, 0.05, 0.3, IRON, x, y - 0.1, CELL + 0.1); cyl(ink, 0.11, 0.07, 0.2, IRON, x, y - 0.1, z, 10);
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLAME, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); f.scale.set(0.3, 0.6, 1); f.position.set(x, y + 0.36, z); G.add(f);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: "#ff9a40", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false })); gl.scale.setScalar(1.7); gl.position.copy(f.position); G.add(gl);
    const L = new THREE.PointLight("#ffc060", 7, 8, 1.6); L.position.set(x, y + 0.4, z + 0.25); G.add(L); fires.push({ L, f, ph: s * 2 }); }
  for (let i = 0; i < 16; i++) { const st = box(G, 0.3 + r() * 0.3, 0.012, 0.015, "#cdb56a", -1.6 + r() * 3.2, 0.004, CELL + 0.3 + r() * 1.6); st.rotation.y = r() * 3; }
  cyl(ink, 0.2, 0.2, 0.05, rail, 1.05, 0.42, CELL + 0.75, 14); for (let k = 0; k < 3; k++) { const a = k * 2.1; cyl(ink, 0.03, 0.03, 0.42, rail, 1.05 + Math.cos(a) * 0.13, 0, CELL + 0.75 + Math.sin(a) * 0.13, 8); }
  const kr = mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 18), IRON); kr.position.set(1.05, 0.49, CELL + 0.75); kr.rotation.x = Math.PI / 2; ink.add(kr);
  for (let k = 0; k < 3; k++) box(ink, 0.025, 0.012, 0.12, "#d9a640", 1.0 + k * 0.05, 0.47, CELL + 0.86, 0.3 * (k - 1));
  const animate = (t: number) => { for (const q of fires) { const k = 1 + 0.12 * Math.sin(t * 11 + q.ph) + 0.07 * Math.sin(t * 27 + q.ph); q.L.intensity = 7 * k; q.f.scale.set(0.3 * (2 - k), 0.6 * k, 1); } };
  return { G, ink, animate };
}
