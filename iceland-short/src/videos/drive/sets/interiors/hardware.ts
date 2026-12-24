// Hardware store interior (room space: open front at z = 0, back wall at z = -D, width W along x, height H).
// Steel shelving aisles of paint, cleaners, sprays and boxed stock, a pegboard wall of hand tools, rock-salt sacks
// and snow shovels by the door (it is the first freezing morning), ladders, brooms, gas bottles and the till counter.
import * as THREE from "three";
import { needPH, ph } from "../phProps";
import type { RoomSpec } from "../winterRoom";
import { counter, wood, board, bulb, laminate, rnd, pickR, cm, canvasTex, addMesh, bx, entry } from "./common";

export const NEED = ["steel_frame_shelves_02", "oil_tin", "cleaner_tin_01", "spray_paint_bottles", "spray_paint_bottles_02", "multi_cleaner_5_litre", "bleach_bottle", "drain_cleaner", "lubricant_spray",
  "plastic_bottle_gallon", "cardboard_box_01", "plastic_crate_01", "adjustable_wrench", "cross_pein_hammer", "pliers", "pipe_wrench", "crowbar_01", "bolt_cutters_01", "hatchet", "handsaw_wood",
  "sledgehammer_01", "rusted_spade_01", "cement_bag", "propane_tank", "small_lpg_tank", "wooden_ladder", "wooden_broom", "plastic_broom", "dustpan", "watering_can_metal_01", "rubber_boots",
  "garden_gloves_01", "CashRegister_01", "measuring_tape_01", "lightbulb_01", "metal_toolbox", "hanging_industrial_lamp", "wall_clock", "plunger", "trowel_01", "metal_jerrycan"];
needPH(NEED);
export const SPEC: RoomSpec = { floor: "concrete_floor_painted", floorTile: 3, wall: "painted_brick", wallTile: 2.4, wallTint: "#e1e5e6", ceilTint: "#eceae4", lamps: 4, lampColor: "#fff6e8" };
const STOCK = ["oil_tin", "cleaner_tin_01", "spray_paint_bottles", "spray_paint_bottles_02", "multi_cleaner_5_litre", "bleach_bottle", "drain_cleaner", "lubricant_spray", "plastic_bottle_gallon", "plunger"];
/** One steel shelving bay (Poly Haven steel_frame_shelves_02, 0.59 x 2.14 x 0.50) stocked on its four levels. */
function bay(p: THREE.Object3D, x: number, z: number, ry: number, r: () => number, full: boolean) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; p.add(G);
  ph(G, "steel_frame_shelves_02", 0, 0, 0);
  for (const y of [0.12, 0.62, 1.12, 1.6]) {
    if (full) { const kind = pickR(r, STOCK); for (let k = 0; k < 3; k++) if (r() < 0.9) ph(G, kind, -0.19 + k * 0.19, y + 0.03, 0.08, { ry: (r() - 0.5) * 0.5 }); }
    else for (let k = 0; k < 2; k++) carton(G, -0.14 + k * 0.28, y + 0.02, 0, r); }
}
/** Shipping carton: kraft board with a tape strip and a printed label (cheap, modelled stock for the back bays). */
function carton(p: THREE.Object3D, x: number, y: number, z: number, r: () => number) {
  const w = 0.22 + r() * 0.06, h = 0.2 + r() * 0.15, d = 0.36;
  const m = cm("carton", () => { const t = canvasTex("carton", 128, 128, (g) => { g.fillStyle = "#b8925e"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#c9a874"; g.fillRect(56, 0, 16, 128); g.fillStyle = "#f4f1ea"; g.fillRect(14, 70, 40, 26); g.fillStyle = "#1d1f22"; for (let i = 0; i < 3; i++) g.fillRect(18, 74 + i * 7, 32, 3); });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); });
  bx(p, w, h, d, m, x, y + h / 2, z);
}
const pegMat = () => cm("pegboard", () => { const t = canvasTex("pegboard", 256, 256, (g) => { g.fillStyle = "#b08a5e"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#3a2a1a"; for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } });
  t.repeat.set(4, 2); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); });
export function dress(room: THREE.Group, W: number, D: number, H: number, seed: number) {
  entry(room, W, D, seed);
  const r = rnd(seed);
  // aisles: rows of bays running back from the window, two bays deep, backs to each other
  const nA = Math.max(1, Math.floor((W - 2.2) / 2.0));
  for (let a = 0; a < nA; a++) { const x = -W / 2 + 1.6 + a * 2.0 + (seed % 2) * 0.4;
    for (let k = 0; k < Math.floor((D - 2.6) / 0.6); k++) for (const s of [-1, 1]) bay(room, x + s * 0.26, -1.9 - k * 0.6, s * Math.PI / 2, r, k === 0); }
  // pegboard wall of tools on the back wall
  const pw = Math.min(W - 1.6, 4.8); addMesh(room, new THREE.PlaneGeometry(pw, 1.4), pegMat(), 0, 1.75, -D + 0.04, false); bx(room, pw + 0.06, 0.05, 0.04, wood("#6a4a32"), 0, 2.47, -D + 0.04); bx(room, pw + 0.06, 0.05, 0.04, wood("#6a4a32"), 0, 1.03, -D + 0.04);
  const TOOLS: [string, number, number, number][] = [["adjustable_wrench", 0, 0, 0], ["cross_pein_hammer", 0, 0, 0], ["pliers", 0, 0, 0], ["pipe_wrench", 0, 0.2, 0], ["crowbar_01", 0, 0.3, 0], ["hatchet", 0, 0, Math.PI / 2], ["bolt_cutters_01", 0, 0.48, 0], ["handsaw_wood", 0, 0, 0]];
  let tx = -pw / 2 + 0.25; let row = 0;
  while (tx < pw / 2 - 0.2) { const [n, , oy, ry] = TOOLS[Math.floor(r() * TOOLS.length)]; const y = row ? 1.35 : 2.0; ph(room, n, tx, y + oy, -D + 0.07, { ry: n === "handsaw_wood" ? Math.PI / 2 : ry, rz: n === "handsaw_wood" ? Math.PI / 2 : 0 }); tx += n === "handsaw_wood" ? 0.7 : 0.22 + r() * 0.12; if (tx > pw / 2 - 0.2 && !row) { row = 1; tx = -pw / 2 + 0.3; } }
  board(room, 0, 2.74, -D + 0.06, 2.0, 0.4, "#b3141c", [["HAND TOOLS", 120, "#ffffff"]], 0, "#1d1f22");
  // by the window: rock salt sacks on a pallet, snow shovels, a price card
  const sx = (seed % 2 ? 1 : -1) * (W / 2 - 1.1);
  bx(room, 1.1, 0.12, 0.9, wood("#a88a62"), sx, 0.06, -0.85);
  for (let i = 0; i < 7; i++) ph(room, "cement_bag", sx + (i % 2 ? 0.24 : -0.24), 0.12 + Math.floor(i / 2) * 0.17, -0.85, { ry: Math.PI / 2 + (r() - 0.5) * 0.15, tint: "#eef2f6" });
  board(room, sx, 1.2, -0.38, 0.62, 0.42, "#ffd21a", [["ROCK SALT", 92, "#1d1f22"], ["$8 / BAG", 80, "#b3141c"]], 0, "#1d1f22");
  for (let i = 0; i < 4; i++) ph(room, "rusted_spade_01", -sx * 0.82 + i * 0.16, 0, -0.55, { rx: -0.12, ry: (r() - 0.5) * 0.4 });
  // along the side wall: ladders, brooms, gas bottles, watering cans, boots
  const wx = -(seed % 2 ? 1 : -1) * (W / 2 - 0.35);
  ph(room, "wooden_ladder", wx, 0, -D + 1.2, { ry: Math.PI / 2 }); ph(room, "wooden_broom", wx + 0.05, 0.12, -D + 2.1, { rz: 0.1 }); ph(room, "plastic_broom", wx, 0, -D + 2.4);
  ph(room, "propane_tank", wx, 0, -D + 2.9); ph(room, "small_lpg_tank", wx, 0, -D + 3.4); ph(room, "metal_jerrycan", wx, 0, -D + 3.8, { ry: Math.PI / 2 });
  // till counter near the door
  const cxx = (seed % 2 ? -1 : 1) * (W / 2 - 1.6); counter(room, cxx, -1.8, 1.8, 0.7, 0.95, wood("#5a4030"), laminate("#d9d4c8"));
  ph(room, "CashRegister_01", cxx + 0.4, 0.95, -1.85, { ry: Math.PI }); ph(room, "measuring_tape_01", cxx - 0.3, 0.95, -1.7); ph(room, "lightbulb_01", cxx - 0.5, 0.95, -1.75); ph(room, "garden_gloves_01", cxx - 0.1, 0.95, -1.7, { ry: 0.6 });
  ph(room, "metal_toolbox", cxx - 0.6, 0.95, -1.9);
  ph(room, "wall_clock", wx * 0.0 + (W / 2 - 1.0) * (seed % 2 ? -1 : 1), H - 0.5, -D + 0.03);
  for (let i = 0; i < 3; i++) { const x = -W / 2 + W * (i + 0.5) / 3; ph(room, "hanging_industrial_lamp", x, H - 1.36, -D * 0.5); bulb(room, x, H - 1.32, -D * 0.5); }
  void H;
}
