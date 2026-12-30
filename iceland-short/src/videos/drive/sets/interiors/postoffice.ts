// Post office interior (room space: open front at z = 0, back wall at z = -D, width W along x, height H).
// A wall of brass PO boxes (numbered doors with little windows and dial locks), the service counter with a glazed
// screen and two windows, parcels stacked behind it, mail crates, a hand truck, a writing desk with forms and a
// notice board, wall clock and pendant lights.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { needPH, ph } from "../phProps";
import type { RoomSpec } from "../winterRoom";
import { counter, wood, board, bulb, laminate, brass, glassMat, addMesh, bx, cm, canvasTex, rnd, FONT, entry } from "./common";

export const NEED = ["cardboard_box_01", "plastic_crate_01", "plastic_crate_02", "hand_truck", "clipboard", "vintage_stapler", "office_notepads", "postcard_set_01", "stationery_supplies",
  "wall_clock", "metal_office_desk", "drawer_cabinet", "modern_ceiling_lamp_01", "potted_plant_02", "WoodenChair_01", "binder_notebook"];
needPH(NEED);
export const SPEC: RoomSpec = { floor: "terrazzo_tiles", floorTile: 2, wall: "grey_plaster", wallTile: 3, wallTint: "#e9e5dc", ceilTint: "#f0eee8", lamps: 3, lampColor: "#fff6ea" };
const boxDoorMat = () => cm("poboxdoor", () => { const t = canvasTex("poboxdoor", 512, 512, (g) => { g.fillStyle = "#b8924e"; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = c * 128, y = r * 128; g.fillStyle = "#8a6a34"; g.fillRect(x + 4, y + 4, 120, 120); g.fillStyle = "#d4b06a"; g.fillRect(x + 10, y + 10, 108, 108);
      g.fillStyle = "#2a2a2e"; g.fillRect(x + 30, y + 22, 68, 34); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 32, y + 24, 20, 30);
      g.fillStyle = "#3a2a14"; g.font = `800 22px ${FONT}`; g.textAlign = "center"; g.fillText(String(100 + r * 4 + c), x + 64, y + 100); } });
  return new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.4 }); });
/** PO box bank: w x h of 0.28 m doors set in a walnut surround, front at z, dial knob on every door. */
function poBoxes(p: THREE.Object3D, x: number, y0: number, z: number, cols: number, rows: number) {
  const s = 0.28, w = cols * s, h = rows * s;
  bx(p, w + 0.16, h + 0.16, 0.4, wood("#4a2e1e"), x, y0 + h / 2, z - 0.2);
  const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cols / 4, uv.getY(i) * rows / 4);
  const m = boxDoorMat(); m.map!.wrapS = m.map!.wrapT = THREE.RepeatWrapping; addMesh(p, g, m, x, y0 + h / 2, z + 0.003, false);
  const knobs: THREE.BufferGeometry[] = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const k = new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10); k.rotateX(Math.PI / 2); k.translate(x - w / 2 + s * (c + 0.5), y0 + s * (r + 0.32), z + 0.012); knobs.push(k); }
  addMesh(p, mergeGeometries(knobs)!, brass(), 0, 0, 0, false);
}
/** Mail sorting frame: open wooden pigeonholes (cols x rows of 0.3 x 0.22 m cells, 0.3 deep) with letters in them. */
function sortingFrame(p: THREE.Object3D, x: number, y0: number, z: number, cols: number, rows: number, seed: number) {
  const r = rnd(seed), cw = 0.3, ch = 0.22, d = 0.3, w = cols * cw, h = rows * ch, wd: THREE.BufferGeometry[] = [], env: THREE.BufferGeometry[] = [], env2: THREE.BufferGeometry[] = [];
  const box = (arr: THREE.BufferGeometry[], bw: number, bh: number, bd: number, px: number, py: number, pz: number, rz = 0) => { const g = new THREE.BoxGeometry(bw, bh, bd); if (rz) g.rotateZ(rz); g.translate(px, py, pz); arr.push(g); };
  box(wd, w + 0.04, h + 0.04, 0.02, x, y0 + h / 2, z - d);                                                   // back panel
  for (let c = 0; c <= cols; c++) box(wd, 0.018, h, d, x - w / 2 + c * cw, y0 + h / 2, z - d / 2);
  for (let k = 0; k <= rows; k++) box(wd, w, 0.018, d, x, y0 + k * ch, z - d / 2);
  for (let c = 0; c < cols; c++) for (let k = 0; k < rows; k++) { const n = Math.floor(r() * 7); if (n === 0) continue; const cx = x - w / 2 + (c + 0.5) * cw, by = y0 + k * ch + 0.01;
    const lean = r() < 0.5 ? (r() - 0.5) * 0.5 : 0;
    for (let i = 0; i < n; i++) box(r() < 0.75 ? env : env2, 0.006, 0.11 + r() * 0.04, 0.22, cx - 0.1 + i * 0.022 + (lean ? 0.04 : 0), by + 0.065, z - d / 2 + 0.02, lean); }
  addMesh(p, mergeGeometries(wd)!, wood("#7a5636"), 0, 0, 0);
  if (env.length) addMesh(p, mergeGeometries(env)!, cm("envW", () => new THREE.MeshStandardMaterial({ color: "#f2efe6", roughness: 0.8 })), 0, 0, 0, false);
  if (env2.length) addMesh(p, mergeGeometries(env2)!, cm("envK", () => new THREE.MeshStandardMaterial({ color: "#c9a874", roughness: 0.85 })), 0, 0, 0, false);
}
export function dress(room: THREE.Group, W: number, D: number, H: number, seed: number) {
  entry(room, W, D, seed);
  const r = rnd(seed), side = seed % 2 ? 1 : -1;
  // PO boxes on the side wall
  const cols = Math.max(6, Math.floor((D - 2.2) / 0.28)); const pb = new THREE.Group(); pb.position.set(side * (W / 2 - 0.02), 0, -D / 2 - 0.3); pb.rotation.y = -side * Math.PI / 2; room.add(pb);
  poBoxes(pb, 0, 0.5, 0, cols, 6);
  // service counter across the back third with a glazed screen and two service windows
  const cz = -D + 1.6, cw = W - 1.8; counter(room, -side * 0.3, cz, cw, 0.7, 1.0, wood("#5a3a26"), laminate("#d8d2c4"));
  const gm = glassMat("#e2eaee", 0.14);
  for (let i = 0; i < 3; i++) { const x = -side * 0.3 - cw / 2 + cw * (i + 0.5) / 3; const pane = new THREE.Mesh(new THREE.BoxGeometry(cw / 3 - 0.08, 1.1, 0.01), gm); pane.position.set(x, 1.05 + 0.25 + 0.55, cz - 0.05); pane.renderOrder = 4; pane.userData.keep = true; room.add(pane);
    bx(room, 0.05, 1.15, 0.06, brass(), x - cw / 6, 1.62, cz - 0.05); }
  bx(room, cw, 0.06, 0.08, brass(), -side * 0.3, 2.42, cz - 0.05);
  board(room, -side * 0.3 - cw / 4, 2.65, cz - 0.05, 0.9, 0.22, "#13294b", [["WINDOW 1", 90, "#ffffff"]], 0, "#c9a45a");
  board(room, -side * 0.3 + cw / 4, 2.65, cz - 0.05, 0.9, 0.22, "#13294b", [["WINDOW 2", 90, "#ffffff"]], 0, "#c9a45a");
  ph(room, "vintage_stapler", -side * 0.3 - 0.6, 1.0, cz + 0.05); ph(room, "clipboard", -side * 0.3 + 0.5, 1.0, cz + 0.1, { ry: 0.3 }); ph(room, "postcard_set_01", -side * 0.3 + 1.1, 1.0, cz, { s: 0.7 });
  // sorting frame with letters on the back wall behind the clerks, a parcel scale and a stamp poster
  sortingFrame(room, -side * 0.3, 1.15, -D + 0.32, Math.min(14, Math.floor((cw - 1.6) / 0.3)), 5, seed);
  board(room, side * (cw / 2 - 0.2), 1.75, -D + 0.02, 0.7, 0.95, "#e9dcc0", [["STAMPS", 60, "#b3141c"], ["FIRST CLASS", 34, "#13294b"], ["INTERNATIONAL", 34, "#13294b"], ["PARCELS", 34, "#13294b"]], 0, "#5a3a26");
  // parcels and mail crates behind the counter
  for (let i = 0; i < 6; i++) ph(room, "cardboard_box_01", -side * 0.3 - cw / 2 + 0.5 + (i % 3) * 0.6, Math.floor(i / 3) * 0.34, -D + 0.45, { ry: r() * 0.5 });
  ph(room, "plastic_crate_01", side * 0.6, 0, -D + 0.45); ph(room, "plastic_crate_02", side * 0.6, 0.26, -D + 0.45); ph(room, "hand_truck", side * 1.4, 0, -D + 0.5, { ry: 0.4 });
  ph(room, "drawer_cabinet", -side * (W / 2 - 0.7), 0, -D + 0.35, { s: 0.8 });
  // writing desk with forms near the window, notice board on the other wall
  const dx = -side * (W / 2 - 1.2); ph(room, "metal_office_desk", dx, 0, -1.4, { s: 0.7, ry: side * Math.PI / 2 }); ph(room, "office_notepads", dx, 0.56, -1.4, { s: 0.4 }); ph(room, "stationery_supplies", dx, 0.56, -1.0);
  board(room, -side * (W / 2 - 0.02), 1.8, -1.6, 1.4, 0.9, "#c9a874", [["NOTICES", 54, "#1d1f22"], ["HOLIDAY MAILING", 32, "#b3141c"], ["SEND BY DEC 18", 32, "#1d1f22"], ["PARCELS · STAMPS", 30, "#13294b"]], side * Math.PI / 2, "#5a3a26");
  ph(room, "wall_clock", side * 0.6, H - 0.5, -D + 0.03); ph(room, "potted_plant_02", side * (W / 2 - 0.6), 0, -0.6);
  for (let i = 0; i < 3; i++) { const x = -W / 2 + W * (i + 0.5) / 3; ph(room, "modern_ceiling_lamp_01", x, H - 0.95, -D * 0.45); bulb(room, x, H - 0.92, -D * 0.45); }
}
