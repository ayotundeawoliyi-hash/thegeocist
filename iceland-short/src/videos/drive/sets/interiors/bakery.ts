// Bakery interior (room space: open front at z = 0, back wall at z = -D, width W along x, height H).
// A glass display counter of cakes, pastries and rolls, a back wall of wooden display shelves with wicker baskets of
// bread, the register, a chalkboard menu, a cafe table by the window and pendant lamps. Poly Haven models (CC0).
import * as THREE from "three";
import { needPH, ph } from "../phProps";
import type { RoomSpec } from "../winterRoom";
import { counter, glassCase, wallShelves, wood, board, bulb, laminate, rnd, pickR, entry } from "./common";

export const NEED = ["croissant", "carrot_cake", "strawberry_chocolate_cake", "hamburger_buns", "wicker_basket_01", "wicker_basket_02", "wooden_display_shelves_01", "CashRegister_01",
  "standing_chalkboard_01", "gallinera_table", "gallinera_chair", "modern_ceiling_lamp_01", "wall_clock", "potted_plant_04", "wooden_cutting_board", "tea_set_01", "jug_01", "CheeseBox_01", "wooden_bowl_01", "food_apple_01", "lemon"];
needPH(NEED);
/** Floor / wall / ceiling look of this shop's room shell. */
export const SPEC: RoomSpec = { floor: "checkered_pavement_tiles", floorTile: 0.9, wall: "painted_brick", wallTile: 2.4, wallTint: "#f4e9d6", ceilTint: "#f3ece0", lamps: 3, lampColor: "#ffe8c4" };
/** Fill the room (open front at z = 0, back wall at z = -D, width W along x, height H). */
export function dress(room: THREE.Group, W: number, D: number, H: number, seed: number) {
  entry(room, W, D, seed);
  const r = rnd(seed), cw = Math.min(W - 2.4, 5.2), cz = -D + 2.3, body = wood("#7a5034"), top = laminate("#efe9dc");
  // display counter: glass cases either side of a solid till section
  const caseW = (cw - 1.2) / 2;
  for (const s of [-1, 1]) { const gc = glassCase(room, s * (0.6 + caseW / 2), cz, caseW, 0.75, body);
    // lower shelf: whole cakes on wooden boards; top shelf: croissants in rows
    for (let i = 0; i < Math.floor(caseW / 0.42); i++) { const x = s * (0.6 + 0.25) + s * i * 0.42; ph(room, i % 2 ? "carrot_cake" : "strawberry_chocolate_cake", x, gc.y0 + 0.002, cz + 0.08, { ry: r() * 6 }); }
    for (let i = 0; i < Math.floor(caseW / 0.17); i++) for (let k = 0; k < 2; k++) ph(room, "croissant", s * (0.68 + i * 0.17), gc.y1 + 0.005, cz - 0.15 + k * 0.2, { ry: 0.3 + r() * 0.4 }); }
  counter(room, 0, cz, 1.2, 0.75, 1.0, body, top);
  ph(room, "CashRegister_01", 0.1, 1.0, cz - 0.05, { ry: Math.PI });
  ph(room, "wooden_cutting_board", -0.35, 1.0, cz + 0.1, { ry: 0.3 }); ph(room, "jug_01", -0.4, 1.0, cz - 0.15);
  // back wall: shelves with baskets of rolls and buns, wall clock, chalk menu
  const ys = wallShelves(room, 0, -D + 0.22, Math.min(W - 1.0, 5.6), 0.4, 4, 0.55, 0.45, wood("#8a6040"));
  for (const y of ys.slice(1)) for (let x = -Math.min(W - 1.0, 5.6) / 2 + 0.35; x < Math.min(W - 1.0, 5.6) / 2 - 0.3; x += 0.55) {
    if (r() < 0.55) { ph(room, pickR(r, ["wicker_basket_01", "wicker_basket_02"]), x, y, -D + 0.24, { ry: r() * 0.4 - 0.2 }); ph(room, "hamburger_buns", x, y + 0.06, -D + 0.24, { s: 0.8, ry: r() }); }
    else { ph(room, "croissant", x - 0.08, y, -D + 0.25, { ry: r() * 6 }); ph(room, "croissant", x + 0.1, y, -D + 0.22, { ry: r() * 6 }); ph(room, "CheeseBox_01", x, y, -D + 0.3, { s: 1.0 }); } }
  ph(room, "wall_clock", 0, H - 0.45, -D + 0.03);
  board(room, -W / 2 + 0.02, 2.2, -D * 0.55, 1.6, 0.9, "#22262a", [["TODAY", 54, "#f2d27a"], ["SOURDOUGH  $6", 34, "#f4f1ea"], ["CINNAMON ROLL  $3", 34, "#f4f1ea"], ["HOT COCOA  $2", 34, "#f4f1ea"]], Math.PI / 2);
  // side display + cafe corner by the window
  ph(room, "wooden_display_shelves_01", W / 2 - 0.4, 0, -D + 1.6, { ry: -Math.PI / 2 });
  ph(room, "wicker_basket_02", W / 2 - 0.4, 0.95, -D + 1.6); ph(room, "food_apple_01", W / 2 - 0.42, 1.0, -D + 1.58); ph(room, "lemon", W / 2 - 0.35, 1.0, -D + 1.66);
  const tx = (seed % 2 ? -1 : 1) * (W / 2 - 1.2);
  ph(room, "gallinera_table", tx, 0, -1.0); ph(room, "gallinera_chair", tx - 0.6, 0, -1.0, { ry: Math.PI / 2 }); ph(room, "gallinera_chair", tx + 0.6, 0, -1.0, { ry: -Math.PI / 2 });
  ph(room, "tea_set_01", tx, 0.75, -1.0, { s: 0.5 });
  ph(room, "standing_chalkboard_01", -tx * 0.6, 0, -0.7, { ry: 0.2 });
  ph(room, "potted_plant_04", tx + 0.25, 0.75, -1.15, { s: 0.8 });
  for (const x of [-cw / 3, 0, cw / 3]) { ph(room, "modern_ceiling_lamp_01", x, H - 0.95, cz + 0.2); bulb(room, x, H - 0.92, cz + 0.2); }
  void THREE;
}
