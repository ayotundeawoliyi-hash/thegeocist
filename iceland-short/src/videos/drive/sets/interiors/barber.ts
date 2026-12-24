// Barber shop interior (room space: open front at z = 0, back wall at z = -D, width W along x, height H).
// Two or three barber chairs facing a mirrored work counter on the side wall (combs, clippers, tonic bottles),
// waiting chairs with a magazine table on the other side, a price board, clock, coat hooks and the striped pole
// outside on the pier (a glass cylinder with a turning red, white and blue spiral).
import * as THREE from "three";
import { needPH, ph } from "../phProps";
import type { RoomSpec } from "../winterRoom";
import { counter, wood, board, bulb, laminate, chrome, glassMat, addMesh, bx, cy, cm, canvasTex, rnd, entry } from "./common";

export const NEED = ["BarberShopChair_01", "ornate_mirror_01", "multi_cleaner_bottle", "all_purpose_cleaner", "ceramic_vase_01", "SchoolChair_01", "side_table_01", "binder_notebook",
  "office_notepads", "wall_clock", "WetFloorSign_01", "potted_plant_02", "modern_ceiling_lamp_01", "plastic_broom", "hanging_picture_frame_03", "CashRegister_01", "spray_paint_bottles"];
needPH(NEED);
export const SPEC: RoomSpec = { floor: "checkered_pavement_tiles", floorTile: 0.5, wall: "plastered_wall", wallTile: 3, wallTint: "#eef1f2", ceilTint: "#f4f2ee", lamps: 3, lampColor: "#fff4e4" };
const poleMat = () => cm("barberpole", () => { const t = canvasTex("barberpole", 256, 512, (g) => { g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 256, 512);
    const st = (c: string, o: number) => { g.fillStyle = c; for (let k = -4; k < 8; k++) { g.beginPath(); const y0 = k * 128 + o; g.moveTo(0, y0); g.lineTo(256, y0 - 128); g.lineTo(256, y0 - 128 + 40); g.lineTo(0, y0 + 40); g.closePath(); g.fill(); } };
    st("#c0161e", 0); st("#1d3a8a", 64); }); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }); });
/** Barber pole: chrome cap and base, glass tube, striped inner drum (rotate userData.drum about y to turn it). */
export function barberPole(p: THREE.Object3D, x: number, y: number, z: number) {
  const G = new THREE.Group(); G.position.set(x, y, z); p.add(G);
  bx(G, 0.12, 0.16, 0.05, chrome(), 0, 0, -0.1); bx(G, 0.03, 0.03, 0.12, chrome(), 0, 0.3, -0.06); bx(G, 0.03, 0.03, 0.12, chrome(), 0, -0.3, -0.06);
  const drum = cy(G, 0.075, 0.075, 0.62, poleMat(), 0, 0, 0, 32); G.userData.drum = drum;
  const gl = cy(G, 0.09, 0.09, 0.66, glassMat("#f4f8fa", 0.15), 0, 0, 0, 32); gl.renderOrder = 4; gl.userData.keep = true;
  addMesh(G, new THREE.SphereGeometry(0.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), chrome(), 0, 0.33, 0); cy(G, 0.1, 0.08, 0.06, chrome(), 0, -0.36, 0, 24);
  addMesh(G, new THREE.SphereGeometry(0.03, 10, 8), chrome(), 0, 0.44, 0);
  return G;
}
export function dress(room: THREE.Group, W: number, D: number, H: number, seed: number) {
  entry(room, W, D, seed);
  const r = rnd(seed), side = seed % 2 ? 1 : -1;
  // work counter with a mirror per station along the back wall, barber chairs facing the mirrors
  const n = 3, sp = 2.2, cw = n * sp, bz = -D + 0.28;
  counter(room, 0, bz, cw, 0.5, 0.9, wood("#3a2a20"), laminate("#e8e2d6"));
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * sp;
    ph(room, "ornate_mirror_01", x, 1.62, -D + 0.02, { s: 1.6 });
    ph(room, "BarberShopChair_01", x, 0, -D + 1.55, { ry: Math.PI + (r() - 0.5) * 0.3 });
    ph(room, "multi_cleaner_bottle", x - 0.45, 0.9, bz); ph(room, "all_purpose_cleaner", x + 0.4, 0.9, bz, { ry: r() }); ph(room, "ceramic_vase_01", x + 0.6, 0.9, bz + 0.05, { s: 0.5 });
    ph(room, "spray_paint_bottles", x - 0.7, 0.9, bz, { s: 0.6 });
    ph(room, "modern_ceiling_lamp_01", x, H - 0.95, -D + 1.55); bulb(room, x, H - 0.92, -D + 1.55); }
  // waiting area: chairs along the side wall, a side table with magazines, coat hooks above
  const ox = -side * (W / 2 - 0.45);
  for (let i = 0; i < 3; i++) ph(room, "SchoolChair_01", ox, 0, -1.2 - i * 0.7, { ry: -side * Math.PI / 2 });
  ph(room, "side_table_01", ox, 0, -3.4); ph(room, "binder_notebook", ox, 0.55, -3.4, { ry: 0.4 }); ph(room, "office_notepads", ox, 0.57, -3.35, { s: 0.3 });
  for (let i = 0; i < 4; i++) cy(room, 0.012, 0.012, 0.09, chrome(), -side * (W / 2 - 0.04), 1.75, -1.2 - i * 0.4).rotation.z = Math.PI / 2;
  // price board + photo on the back wall beyond the stations, clock above the middle mirror
  board(room, -side * (cw / 2 + 0.95), 1.9, -D + 0.02, 1.2, 0.85, "#1d1f22", [["CUTS", 60, "#f2d27a"], ["HAIRCUT  $15", 36, "#f4f1ea"], ["HOT SHAVE  $12", 36, "#f4f1ea"], ["KIDS  $10", 36, "#f4f1ea"]]);
  ph(room, "wall_clock", 0, H - 0.42, -D + 0.03); ph(room, "hanging_picture_frame_03", side * (cw / 2 + 0.9), 2.0, -D + 0.03);
  // register counter by the door on the other side, broom, wet-floor sign, plant
  const rx = side * (W / 2 - 1.2); counter(room, rx, -1.7, 1.3, 0.6, 0.95, wood("#3a2a20"), laminate("#e8e2d6")); ph(room, "CashRegister_01", rx, 0.95, -1.75, { ry: Math.PI });
  ph(room, "plastic_broom", side * (W / 2 - 0.3), 0, -D + 0.4); ph(room, "WetFloorSign_01", side * 1.6, 0, -D + 2.5, { ry: 0.5 }); ph(room, "potted_plant_02", side * (W / 2 - 0.5), 0, -0.5);
  // the pole outside, on the pier beside the window
  barberPole(room, side * (W / 2 + 0.25), 2.3, 0.5);
}
