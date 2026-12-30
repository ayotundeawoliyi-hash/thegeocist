// Diner interior (room space: open front at z = 0, back wall at z = -D, width W along x, height H).
// A long counter with chrome-and-leather stools, red leather booths with laminate tables along the window side,
// a back bar with the stove, kettle, microwave and jugs, a pie under a glass dome, a menu board and pendant lamps.
import * as THREE from "three";
import { needPH, ph } from "../phProps";
import type { RoomSpec } from "../winterRoom";
import { counter, wood, board, bulb, laminate, leather, chrome, steel, glassMat, addMesh, bx, cy, rnd, wallShelves, entry } from "./common";

export const NEED = ["bar_chair_round_01", "electric_stove", "vintage_microwave", "vintage_electric_kettle", "metal_jug", "jug_01", "tea_set_01", "strawberry_chocolate_cake", "carrot_cake",
  "modern_ceiling_lamp_01", "wall_clock", "plastic_thermos", "pot_enamel_01", "brass_pan_01", "wooden_bowl_02", "lemon", "potted_plant_04", "hamburger_buns", "CashRegister_01"];
needPH(NEED);
export const SPEC: RoomSpec = { floor: "checkered_pavement_tiles", floorTile: 0.6, wall: "white_stucco", wallTile: 2.5, wallTint: "#e3efe8", ceilTint: "#f2f0ea", lamps: 4, lampColor: "#fff0d8" };
/** A booth: two high-backed leather benches facing each other across a laminate table on a chrome pedestal (along z). */
function booth(p: THREE.Object3D, x: number, z: number, seat: string) {
  const L = leather(seat), base = wood("#5a3a26");
  for (const s of [-1, 1]) { const zz = z + s * 0.72;
    bx(p, 1.2, 0.42, 0.5, base, x, 0.21, zz); addMesh(p, new THREE.BoxGeometry(1.16, 0.12, 0.48), L, x, 0.48, zz);              // base + seat cushion
    const back = addMesh(p, new THREE.BoxGeometry(1.16, 0.62, 0.14), L, x, 0.86, zz + s * 0.2); back.rotation.x = s * -0.08;      // back cushion
    bx(p, 1.2, 0.04, 0.2, chrome(), x, 1.19, zz + s * 0.22); }
  bx(p, 1.1, 0.04, 0.72, laminate("#e9dfcc"), x, 0.74, z); bx(p, 1.12, 0.03, 0.74, chrome(), x, 0.715, z);
  cy(p, 0.04, 0.04, 0.7, chrome(), x, 0.36, z); cy(p, 0.22, 0.24, 0.03, chrome(), x, 0.015, z, 24);
}
export function dress(room: THREE.Group, W: number, D: number, H: number, seed: number) {
  entry(room, W, D, seed);
  const r = rnd(seed), body = wood("#6a2a24"), top = laminate("#f0e6d2");
  // long counter across the room (parallel to the window) with chrome-and-leather stools on the street side
  const cz = -D + 1.85, cw = Math.min(W - 3.2, 7.4);
  counter(room, 0, cz, cw, 0.66, 1.05, body, top);
  bx(room, cw, 0.04, 0.04, chrome(), 0, 0.22, cz + 0.4);                                           // foot rail
  const ns = Math.floor(cw / 0.8);
  for (let i = 0; i < ns; i++) { const x = -cw / 2 + 0.4 + i * (cw - 0.8) / (ns - 1); ph(room, "bar_chair_round_01", x, 0, cz + 0.75, { ry: (r() - 0.5) * 0.7 }); }
  // on the counter: pie under a glass dome, cake, jugs, thermos, cups, register at one end
  const tx = (k: number) => -cw / 2 + 0.5 + k * (cw - 1.0) / 6, ty = 1.06;
  ph(room, "strawberry_chocolate_cake", tx(1), ty, cz); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassMat("#eef4f6", 0.18)); dome.position.set(tx(1), ty, cz); dome.renderOrder = 4; dome.userData.keep = true; room.add(dome);
  cy(room, 0.012, 0.012, 0.03, chrome(), tx(1), ty + 0.18, cz);
  ph(room, "carrot_cake", tx(2), ty, cz - 0.05); ph(room, "metal_jug", tx(3), ty, cz + 0.1); ph(room, "plastic_thermos", tx(3) + 0.3, ty, cz - 0.1);
  ph(room, "tea_set_01", tx(4.3), ty, cz, { s: 0.5 }); ph(room, "lemon", tx(5), ty, cz + 0.15); ph(room, "CashRegister_01", tx(6), ty, cz - 0.05, { ry: Math.PI });
  // back bar along the back wall: steel counter with the stove, microwave, kettle, pan; shelves with bowls; menu board
  const bz = -D + 0.34;
  counter(room, 0, bz, cw, 0.6, 0.92, steel("#b9bec4", 0.35), steel("#d8dcdf", 0.25), Math.PI);
  ph(room, "electric_stove", -cw / 2 + 0.7, 0.92, bz, { s: 1 }); ph(room, "pot_enamel_01", -cw / 2 + 0.55, 1.78, bz);
  ph(room, "brass_pan_01", -cw / 2 + 1.5, 0.92, bz, { ry: 1.2 }); ph(room, "vintage_microwave", cw / 2 - 1.6, 0.92, bz, { s: 0.6 });
  ph(room, "vintage_electric_kettle", cw / 2 - 0.7, 0.92, bz); ph(room, "jug_01", 0.9, 0.92, bz); ph(room, "jug_01", 1.25, 0.92, bz, { ry: 2 });
  ph(room, "hamburger_buns", -0.9, 0.92, bz, { s: 0.8 });
  for (const s of [-1, 1]) { const sx = s * (cw / 2 - 0.9); wallShelves(room, sx, -D + 0.17, 1.6, 0.3, 2, 1.62, 0.42, wood("#8a6040"));
    for (let k = 0; k < 3; k++) ph(room, "wooden_bowl_02", sx - 0.5 + k * 0.5, 1.64, -D + 0.17); for (let k = 0; k < 2; k++) ph(room, "metal_jug", sx - 0.3 + k * 0.6, 2.06, -D + 0.17, { s: 0.8 }); }
  board(room, 0, 2.3, -D + 0.02, 2.3, 0.86, "#1d1f22", [["BREAKFAST ALL DAY", 46, "#f2d27a"], ["2 EGGS · TOAST · HASH  $7", 30, "#f4f1ea"], ["PIE OF THE DAY  $4", 30, "#f4f1ea"], ["BOTTOMLESS COFFEE  $2", 30, "#f4f1ea"]]);
  ph(room, "wall_clock", cw / 2 + 0.5, H - 0.55, -D + 0.03);
  // red leather booths along the window, either side of the door, tables square to the glass
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x = s * (W / 2 - 1.0 - k * 1.95); const G = new THREE.Group(); G.position.set(x, 0, -1.05); G.rotation.y = Math.PI / 2; room.add(G);
    booth(G, 0, 0, "#a3242a"); if (r() < 0.7) ph(room, "tea_set_01", x, 0.76, -1.1, { s: 0.4, ry: r() * 3 }); else ph(room, "lemon", x + 0.1, 0.76, -0.95); }
  // pendant lamps over the counter, a plant in the corner
  for (let i = 0; i < 3; i++) { const x = -cw / 2 + 1.2 + i * (cw - 2.4) / 2; ph(room, "modern_ceiling_lamp_01", x, H - 0.95, cz); bulb(room, x, H - 0.92, cz); }
  ph(room, "potted_plant_04", -(W / 2 - 0.4), 0, -D + 0.5, { s: 3 });
}
