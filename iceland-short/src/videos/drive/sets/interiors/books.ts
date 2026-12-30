// Bookshop interior (room space: open front at z = 0, back wall at z = -D, width W along x, height H).
// Floor-to-ceiling shelves of modelled books along the walls, worn Poly Haven bookcases as freestanding stacks,
// a display table of stacked books by the window, a reading corner (armchair, lamp, rocking chair), a rolling
// ladder, a chalkboard of staff picks, the till and pendant lamps.
import * as THREE from "three";
import { needPH, ph } from "../phProps";
import type { RoomSpec } from "../winterRoom";
import { counter, wood, board, bulb, laminate, books, wallShelves, rnd, entry } from "./common";

export const NEED = ["wooden_bookshelf_worn", "book_encyclopedia_set_01", "ArmChair_01", "desk_lamp_arm_01", "Rockingchair_01", "wooden_ladder", "WoodenTable_01", "standing_chalkboard_01",
  "CashRegister_01", "potted_plant_02", "modern_ceiling_lamp_01", "wall_clock", "side_table_tall_01", "standing_picture_frame_01", "throw_pillows_01"];
needPH(NEED);
export const SPEC: RoomSpec = { floor: "herringbone_parquet", floorTile: 1.6, wall: "painted_brick", wallTile: 2.4, wallTint: "#8fa48e", ceilTint: "#efe8da", lamps: 3, lampColor: "#ffe6bc" };
export function dress(room: THREE.Group, W: number, D: number, H: number, seed: number) {
  entry(room, W, D, seed);
  const r = rnd(seed), sw = wood("#5a3a24");
  // back wall: tall shelving full of books
  const bw = W - 0.6; const ys = wallShelves(room, 0, -D + 0.18, bw, 0.32, 6, 0.1, 0.45, sw);
  ys.forEach((y, k) => books(room, -bw / 2 + 0.05, bw / 2 - 0.05, y, -D + 0.33, 0.24, seed * 31 + k, 0.36));
  // side walls: shelving along the back half
  for (const s of [-1, 1]) { const G = new THREE.Group(); G.position.set(s * (W / 2 - 0.18), 0, -D * 0.62); G.rotation.y = -s * Math.PI / 2; room.add(G);
    const L = D * 0.62; const y2 = wallShelves(G, 0, 0, L, 0.32, 6, 0.1, 0.45, sw); y2.forEach((y, k) => books(G, -L / 2 + 0.05, L / 2 - 0.05, y, 0.15, 0.24, seed * 17 + k + s * 50, 0.36)); }
  // freestanding worn bookcases back to back in the middle
  for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { const G = new THREE.Group(); G.position.set(-0.75 + i * 1.5, 0, -D * 0.52 + s * 0.3); G.rotation.y = s > 0 ? 0 : Math.PI; room.add(G); ph(G, "wooden_bookshelf_worn", 0, 0, 0);
    for (const y of [0.12, 0.58, 1.04, 1.5]) books(G, -0.6, 0.6, y, 0.22, 0.24, seed + i * 7 + y * 10 + s, 0.34); }
  // display table by the window with stacks and an encyclopedia set
  const tx = (seed % 2 ? -1 : 1) * (W / 2 - 1.5); ph(room, "WoodenTable_01", tx, 0, -1.2);
  ph(room, "book_encyclopedia_set_01", tx - 0.45, 0.55, -1.2, { ry: 0.1 });
  for (let k = 0; k < 3; k++) { const G = new THREE.Group(); G.position.set(tx + 0.25 + k * 0.28, 0.55, -1.25 + (k % 2) * 0.12); G.rotation.set(0, (r() - 0.5) * 0.5, Math.PI / 2); room.add(G); books(G, 0, 0.12 + k * 0.05, 0, 0.14, 0.18, seed + k * 3, 0.24); }
  ph(room, "standing_picture_frame_01", tx + 0.7, 0.55, -1.0, { ry: -0.4 });
  // reading corner
  const rx = -tx; ph(room, "ArmChair_01", rx, 0, -1.6, { ry: tx > 0 ? 0.6 : -0.6 }); ph(room, "throw_pillows_01", rx, 0.45, -1.65, { s: 0.5 });
  ph(room, "side_table_tall_01", rx + (tx > 0 ? -0.6 : 0.6), 0, -1.7); ph(room, "desk_lamp_arm_01", rx + (tx > 0 ? -0.6 : 0.6), 0.76, -1.7);
  ph(room, "Rockingchair_01", rx * 0.55, 0, -2.4, { ry: Math.PI * 0.85 });
  ph(room, "wooden_ladder", W / 2 - 1.2, 0, -D + 0.6, { rx: -0.25 });
  ph(room, "standing_chalkboard_01", -tx * 0.45, 0, -0.7, { ry: tx > 0 ? -0.35 : 0.35 });
  board(room, 0, H - 0.45, -D + 0.02, 1.6, 0.3, "#2a3a2a", [["FICTION · HISTORY · MAPS", 54, "#f2e6c4"]], 0, "#3a2a1e");
  counter(room, (seed % 2 ? 1 : -1) * (W / 2 - 1.3), -D + 1.5, 1.4, 0.6, 0.95, wood("#3a2a20"), laminate("#d8cfbc"));
  ph(room, "CashRegister_01", (seed % 2 ? 1 : -1) * (W / 2 - 1.3), 0.95, -D + 1.5, { ry: Math.PI });
  ph(room, "potted_plant_02", -tx * 1.1, 0, -0.5);
  for (let i = 0; i < 3; i++) { const x = -W / 2 + W * (i + 0.5) / 3; ph(room, "modern_ceiling_lamp_01", x, H - 0.95, -D * 0.4); bulb(room, x, H - 0.92, -D * 0.4); }
  void ys;
}
