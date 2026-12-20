// Main Street buildings (sets/wmain.ts places them). Every building is assembled from real Poly Haven kit pieces:
// modular_urban_apartments_facade (plaster upper floors) or modular_factory_facade (brick upper floors), with their
// cornices, crowns, piers and window units; modular_metal_gutter downpipes; modular_fire_escape on some; rooftop
// aircon units and ducts. The ground floor is a modelled shopfront (bulkhead panels, real glass in mullioned bays,
// prism transoms, a door with brass push bar, lever and hinges, a signboard with extruded 3D lettering, gooseneck
// lamps, optional awning) in front of a dressed interior (sets/interiors/*). Behind every upper window there is a
// real room (floor, ceiling, papered walls, partitions, curtains, furniture and lamps from Poly Haven), shown in full
// within ~34 m of the camera (THREE.LOD) and as a lit, curtained shell further away.
//
// Building space: origin = middle of the street facade at sidewalk level, facade plane z = 0 facing +z,
// width w along x (-w/2..w/2), the building runs back to z = -d.
import * as THREE from "three";
import { needPH, ph, phPart } from "./phProps";
import { phMat, needTex } from "./winterTown";
import { roomShell } from "./winterRoom";
import { INTERIORS } from "./interiors";
import { DOOR, entry } from "./interiors/common";
import { rnd, pickR, cm, paint, steel, brass, glow, glassMat, wplaneT, addMesh, bx, wb, cy, kitMat, mergeStatic, text3d, snowMat, canvasTex, FONT, detail, streakMat, saltMat, chipped } from "./wmain_util";

export const APT = "modular_urban_apartments_facade", FAC = "modular_factory_facade";
needPH([APT, FAC, "modular_metal_gutter", "modular_fire_escape", "exterior_aircon_unit", "modular_airduct_circular_01", "modular_airduct_rectangular_01", "security_light",
  "sofa_02", "sofa_03", "ClassicNightstand_01", "GreenChair_01", "painted_wooden_cabinet", "throw_pillows_01", "television_02", "fancy_picture_frame_01", "hanging_picture_frame_01", "hanging_picture_frame_02",
  "Chandelier_02", "ceiling_fan", "side_table_tall_01", "mid_century_lounge_chair", "modern_arm_chair_01", "Ottoman_01", "Rockingchair_01", "ceramic_vase_01", "potted_plant_04", "potted_plant_02",
  "dining_table", "painted_wooden_chair_01", "modern_ceiling_lamp_01", "wooden_bookshelf_worn", "Shelf_01", "desk_lamp_arm_01", "WoodenTable_01", "painted_wooden_nightstand", "standing_picture_frame_01",
  "CoffeeTable_01", "metal_office_desk", "drawer_cabinet", "WoodenChair_01", "wall_clock", "ArmChair_01", "Sofa_01", "coffee_table_round_01", "Television_01", "vintage_suitcase", "Lantern_01"]);
needTex(["brick_wall_001", "grey_plaster", "granite_tile", "factory_brick", "white_plaster_02", "quatrefoil_jacquard_fabric", "velour_velvet", "decrepit_wallpaper", "painted_plaster_wall", "wood_floor_worn", "marble_tiles",
  "checkered_pavement_tiles", "concrete_wall_008", "metal_plate", "rusty_metal_02", "grey_roof_01"]);

export type ShopKind = "BAKERY" | "DINER" | "HARDWARE" | "BARBER" | "POST OFFICE" | "BOOKS" | "BANK";
export type BSpec = {
  w: number; d: number; upper: number; kit: "apt" | "fac"; tint?: string;
  win: string;                      // kit window family: centered_large | centered_double | centered_small (apt), + centered_medium (fac)
  shop: ShopKind; name: string; sub?: string;
  board: string; letter: string;    // signboard paint, lettering colour
  trim: string;                     // shopfront joinery paint
  awning?: string | null;           // stripe colour (null = none)
  door?: boolean;                   // side door to the upstairs flats (needs w >= 12)
  fireEscape?: boolean; seed: number; blade?: boolean;
};
export const GF = 4.2;              // ground floor (shop) height; kit floors are 3 m from here up
export type BuildingOut = { group: THREE.Group; h: number; update?: (t: number) => void; signMount?: THREE.Object3D };

// ---------------------------------------------------------------- small modelled parts
/** Lumpy snow cap: w along x, d along z, max height h; base at y = 0. */
export function snowCap(w: number, d: number, h: number, seed: number) {
  const nx = Math.max(2, Math.round(w * 6)), nz = Math.max(2, Math.round(d * 6)); const g = new THREE.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, r = rnd(seed);
  const ph1 = r() * 6, ph2 = r() * 6;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = Math.abs(x) / (w / 2), v = Math.abs(z) / (d / 2);
    const edge = Math.min(1, (1 - u) * 5) * Math.min(1, (1 - v) * 5), prof = Math.pow(Math.max(0, edge), 0.6);
    const n = 0.75 + 0.18 * Math.sin(x * 3.1 + ph1) * Math.sin(z * 2.7 + ph2) + 0.07 * Math.sin(x * 9 + z * 7);
    p.setY(i, h * prof * n); }
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 1.5, (uv.getY(i) * d) / 1.5);
  g.computeVertexNormals(); return g;
}
/** An icicle with a wobbly, tapering profile (lathe). */
const icicleGeos: THREE.BufferGeometry[] = [];
export function icicleGeo(k: number) {
  if (!icicleGeos.length) for (let s = 0; s < 4; s++) { const r = rnd(s + 77), pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(Math.max(0.0008, 0.022 * Math.pow(1 - t, 1.3) * (1 + 0.25 * Math.sin(t * 17 + r() * 5))), -t)); }
    const g = new THREE.LatheGeometry(pts, 6); icicleGeos.push(g); }
  return icicleGeos[k % 4];
}
export const iceMat = () => cm("ice", () => new THREE.MeshPhysicalMaterial({ color: "#e6f2fb", roughness: 0.05, transmission: 0, clearcoat: 1, transparent: true, opacity: 0.82, envMapIntensity: 1.8 }));
/** A row of icicles hanging from y along x0..x1 at depth z. */
export function icicles(p: THREE.Object3D, x0: number, x1: number, y: number, z: number, n: number, maxL: number, seed: number) {
  const r = rnd(seed), m = iceMat(), geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) { const L = 0.05 + Math.pow(r(), 2.4) * maxL, g = icicleGeo(i).clone(); g.scale(1 + L * 2, L, 1 + L * 2); g.translate(x0 + r() * (x1 - x0), y, z + (r() - 0.5) * 0.03); geos.push(g); }
  const grp = new THREE.Group(); geos.forEach((g) => addMesh(grp, g, m, 0, 0, 0, false)); p.add(mergeStatic(grp, false));
}
/** Gathered curtain panel (folds along x), hanging from y = h down to 0, front face toward +z. */
function curtainGeo(w: number, h: number, folds: number, gather: number) {
  const g = new THREE.PlaneGeometry(w, h, Math.max(8, folds * 6), 6), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = (y + h / 2) / h; p.setZ(i, Math.sin((x / w) * Math.PI * 2 * folds) * 0.035 * (0.6 + gather * (1 - t))); p.setX(i, x * (1 - gather * 0.35 * (1 - t))); }
  g.translate(0, h / 2, 0); g.computeVertexNormals(); return g;
}
const fabricMat = (c: string, kind: number) => cm("fab" + c + kind, () => { const m = phMat(kind ? "velour_velvet" : "quatrefoil_jacquard_fabric", kind ? 0.6 : 0.5, { color: c, rough: 0.95, env: 0.3 }); m.side = THREE.DoubleSide; return m; });

// signs ---------------------------------------------------------------
/** Painted signboard with extruded lettering; returns a group (board front at z = 0.06, centred on x, bottom at y = 0). */
function signBoard(w: number, h: number, name: string, sub: string | undefined, board: string, letter: string, serif: boolean) {
  const G = new THREE.Group(); const bm = paint(board, 0.45), lm = cm("let" + letter, () => new THREE.MeshStandardMaterial({ color: letter, metalness: letter === "#d8b25a" ? 0.9 : 0.1, roughness: letter === "#d8b25a" ? 0.3 : 0.4 }));
  bx(G, w, h, 0.07, bm, 0, h / 2, 0.035);
  // moulded frame: cap + sill + edge beads
  bx(G, w + 0.1, 0.07, 0.13, paint("#e9e2d0", 0.5), 0, h + 0.035, 0.06); bx(G, w + 0.06, 0.05, 0.1, paint("#e9e2d0", 0.5), 0, -0.02, 0.05);
  for (const s of [-1, 1]) bx(G, 0.04, h, 0.1, paint("#e9e2d0", 0.5), s * (w / 2 - 0.02), h / 2, 0.05);
  bx(G, w - 0.16, 0.02, 0.012, lm, 0, h - 0.07, 0.076, false); bx(G, w - 0.16, 0.02, 0.012, lm, 0, 0.07, 0.076, false);
  const big = sub ? h * 0.46 : h * 0.56, gy = sub ? h * 0.36 : h * 0.22;
  const tg = text3d(name, big, 0.025, serif ? "optimer_bold" : "helvetiker_bold", w - 0.4); addMesh(G, tg, lm, 0, gy, 0.07, true);
  if (sub) { const sg = text3d(sub, h * 0.15, 0.012, "helvetiker_bold", w - 0.6); addMesh(G, sg, lm, 0, h * 0.13, 0.07, false); }
  return G;
}
/** Hanging blade sign on a wrought bracket, projecting from the wall toward +z (two faces). */
function bladeSign(name: string, board: string, letter: string, seed: number) {
  const G = new THREE.Group(), ir = steel("#1d1f22", 0.5);
  // bracket: wall plate, top bar, scroll brace
  bx(G, 0.18, 0.5, 0.02, ir, 0, -0.2, 0.01); bx(G, 0.03, 0.03, 1.05, ir, 0, 0, 0.52);
  const sc = new THREE.TorusGeometry(0.16, 0.012, 6, 20, Math.PI * 1.5); addMesh(G, sc, ir, 0, -0.17, 0.2).rotation.y = Math.PI / 2;
  const tex = canvasTex("blade" + name + board, 256, 512, (g) => { g.fillStyle = board; g.fillRect(0, 0, 256, 512); g.strokeStyle = letter; g.lineWidth = 10; g.strokeRect(14, 14, 228, 484);
    g.fillStyle = letter; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(128, 256); g.rotate(-Math.PI / 2); let s = 110; g.font = `900 ${s}px ${FONT}`; while (g.measureText(name).width > 440 && s > 30) { s -= 4; g.font = `900 ${s}px ${FONT}`; } g.fillText(name, 0, 4); g.restore(); });
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }); face.userData.noInk = true;
  const board3 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.5), [paint(board), paint(board), paint(board), paint(board), face, face]);
  board3.rotation.y = Math.PI / 2; board3.position.set(0, -0.58, 0.62); board3.castShadow = true; board3.userData.noInk = true; board3.userData.keep = true; G.add(board3);
  for (const zz of [0.42, 0.82]) bx(G, 0.008, 0.08, 0.008, ir, 0, -0.04, zz);
  void seed; return G;
}

// ---------------------------------------------------------------- upper-floor rooms
const WALLS = [["painted_plaster_wall", "#efe6d2"], ["decrepit_wallpaper", "#e8dcc4"], ["painted_plaster_wall", "#d6e0dc"], ["white_plaster_02", "#f3efe6"], ["decrepit_wallpaper", "#d8cbb4"], ["painted_plaster_wall", "#e9d4c8"]] as const;
const FLOORS = ["wood_floor_worn", "laminate_floor_02", "herringbone_parquet", "dark_wooden_planks"];
const CURTAIN = ["#7a2e2a", "#2f4a6a", "#c9b48a", "#5a6b3a", "#efe8da", "#8a6a8f", "#b86a3a", "#3a3a40"];
type Vig = (g: THREE.Group, r: () => number) => void;
/** Room vignettes seen through one 3 m kit window (cell space: x -1.5..1.5, floor y 0, window z 0, back wall z -3.6). */
const VIGS: Vig[] = [
  (g, r) => { ph(g, "sofa_02", 0, 0, -3.05, { tint: pickR(r, ["#8a3b32", "#3c5a78", "#6b6b5a", "#5a4a6a"]) }); ph(g, "hanging_picture_frame_02", 0, 1.65, -3.58); ph(g, "side_table_tall_01", 1.15, 0, -3.15); ph(g, "ceramic_vase_01", 1.15, 0.76, -3.15, { s: 0.8 }); ph(g, "coffee_table_round_01", 0, 0, -1.9, { s: 0.6 }); },
  (g, r) => { ph(g, "wooden_bookshelf_worn", -0.6, 0, -3.3); ph(g, "GreenChair_01", 0.7, 0, -2.3, { ry: -2.4 }); ph(g, "standing_picture_frame_01", -0.95, 1.25, -3.25); ph(g, "Lantern_01", 1.25, 0, -3.3); void r; },
  (g, r) => { ph(g, "dining_table", 0, 0, -2.4, { s: 0.8, ry: Math.PI / 2 }); ph(g, "painted_wooden_chair_01", -0.75, 0, -2.4, { ry: Math.PI / 2 }); ph(g, "painted_wooden_chair_01", 0.75, 0, -2.4, { ry: -Math.PI / 2 }); ph(g, "Chandelier_02", 0, 1.98, -2.4, { s: 0.7 }); ph(g, "wall_clock", 0, 1.9, -3.57); void r; },
  (g, r) => { ph(g, "painted_wooden_cabinet", 0, 0, -3.3); ph(g, "television_02", 0, 1.18, -3.3); ph(g, "mid_century_lounge_chair", 0.4, 0, -1.4, { ry: Math.PI + 0.3 }); ph(g, "potted_plant_04", -1.1, 0, -3.2, { s: 2.6 }); void r; },
  (g, r) => { ph(g, "ClassicNightstand_01", -1.0, 0, -3.3); ph(g, "desk_lamp_arm_01", -1.0, 0.7, -3.3, { ry: 0.6 }); ph(g, "Sofa_01", 0.25, 0, -3.15, { tint: pickR(r, ["#b8a68a", "#7a5a48", "#4a5a4a"]) }); ph(g, "fancy_picture_frame_01", 0.25, 1.6, -3.58); },
  (g, r) => { ph(g, "Rockingchair_01", 0.3, 0, -2.2, { ry: Math.PI - 0.5 }); ph(g, "potted_plant_02", -0.9, 0, -3.0); ph(g, "Ottoman_01", 0.9, 0, -3.1, { s: 0.8 }); ph(g, "hanging_picture_frame_01", 0.4, 1.4, -3.58, { s: 0.8 }); void r; },
  (g, r) => { ph(g, "metal_office_desk", 0, 0, -3.0, { s: 0.8 }); ph(g, "WoodenChair_01", 0, 0, -2.3, { s: 0.5, ry: Math.PI }); ph(g, "drawer_cabinet", -1.15, 0, -3.25, { s: 0.7 }); ph(g, "desk_lamp_arm_01", 0.5, 0.63, -3.1, { ry: -0.8 }); void r; },
  (g, r) => { ph(g, "ArmChair_01", -0.5, 0, -2.8, { ry: 0.4 }); ph(g, "ArmChair_01", 0.7, 0, -2.8, { ry: -0.4 }); ph(g, "CoffeeTable_01", 0.1, 0, -1.9, { s: 0.55 }); ph(g, "Television_01", 0.1, 0.29, -1.9, { s: 0.5, ry: Math.PI }); void r; },
];
const lampShade = () => cm("lampshade", () => new THREE.MeshStandardMaterial({ color: "#f6e7c8", emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 1.6, roughness: 0.6, side: THREE.DoubleSide }));

/** Rooms behind one upper floor of kit windows: shell (merged) + per-window LOD dressing + curtains. */
function upperRooms(G: THREE.Group, w: number, y0: number, wins: { x: number; x0: number; x1: number; y0: number; y1: number }[], seed: number, full: boolean) {
  const r = rnd(seed), D = 3.6, H = 2.95;
  const [wt, wc] = WALLS[seed % WALLS.length], wallM = cm("uw" + wt + wc, () => phMat(wt, 2.4, { color: wc, rough: 0.9, env: 0.35 })), floorM = cm("uf" + seed % 4, () => phMat(FLOORS[seed % 4], 2, { rough: 0.6, env: 0.5 }));
  const ceilM = paint("#efebe2", 0.9), shell = new THREE.Group(); shell.name = "uproom";
  addMesh(shell, wplaneT(w - 0.1, D, 2).rotateX(-Math.PI / 2), floorM, 0, y0 + 0.01, -D / 2 - 0.12, false);
  addMesh(shell, new THREE.PlaneGeometry(w - 0.1, D).rotateX(Math.PI / 2), ceilM, 0, y0 + H, -D / 2 - 0.12, false);
  addMesh(shell, wplaneT(w - 0.1, H, 2.4), wallM, 0, y0 + H / 2, -D - 0.12, false);
  for (const s of [-1, 1]) addMesh(shell, wplaneT(D, H, 2.4).rotateY(-s * Math.PI / 2), wallM, s * (w / 2 - 0.06), y0 + H / 2, -D / 2 - 0.12, false);
  // partitions every two windows (a door gap in each) + skirting
  for (let i = 2; i < wins.length; i += 2) { const px = (wins[i - 1].x1 + wins[i].x0) / 2; wb(shell, 0.1, H, D - 1.1, wallM, px, y0, -D / 2 - 0.67, 2.4, false); }
  bx(shell, w - 0.12, 0.1, 0.02, paint("#f3efe6"), 0, y0 + 0.05, -D - 0.11, false);
  G.add(mergeStatic(shell, false));
  wins.forEach((wn, i) => {
    const cx = wn.x, ww = wn.x1 - wn.x0, wh = wn.y1 - wn.y0, rr = rnd(seed * 13 + i * 7);
    // curtains: two gathered panels on a brass rod, or a half-drawn roller blind
    const cg = new THREE.Group(); cg.position.set(cx, 0, -0.32); G.add(cg);
    if (rr() < 0.78) { const cmat = fabricMat(pickR(rr, CURTAIN), rr() < 0.5 ? 1 : 0), cw = ww * (0.32 + rr() * 0.2), ch = wh + 0.35;
      for (const s of [-1, 1]) addMesh(cg, curtainGeo(cw, ch, 3, 0.4 + rr() * 0.4), cmat, s * (ww / 2 - cw / 2 + 0.12), wn.y0 - 0.2, -0.02, false);
      cy(cg, 0.012, 0.012, ww + 0.4, brass(), 0, wn.y1 + 0.17, -0.02).rotation.z = Math.PI / 2; }
    else { const bl = rr() * 0.6 + 0.2; bx(cg, ww + 0.05, wh * bl, 0.01, paint(pickR(rr, ["#e8dcc0", "#d7d2c4", "#c9b48a"]), 0.9), 0, wn.y1 - (wh * bl) / 2, 0, false); cy(cg, 0.025, 0.025, ww + 0.1, paint("#e8e2d2"), 0, wn.y1 + 0.03, 0).rotation.z = Math.PI / 2; }
    // a lamp on in some rooms (emissive shade + a small warm glow on the back wall)
    if (rr() < 0.45) { const lg = new THREE.Group(); lg.position.set(cx + (rr() - 0.5) * 1.2, y0 + H - 0.02, -1.6 - rr() * 1.2); G.add(lg);
      cy(lg, 0.004, 0.004, 0.5, steel("#222"), 0, -0.25, 0, 4); addMesh(lg, new THREE.CylinderGeometry(0.12, 0.2, 0.2, 18, 1, true), lampShade(), 0, -0.58, 0, false); }
    if (!full) return;
    const det = new THREE.Group(); det.name = "vig"; det.position.set(cx, y0, -0.12); VIGS[(seed + i * 3) % VIGS.length](det, rr);
    det.traverse((o) => { o.castShadow = false; }); G.add(det); detail(det, 20);
  });
}

// ---------------------------------------------------------------- shopfront
type Front = { x0: number; x1: number; trim: string; board: string; letter: string; name: string; sub?: string; serif: boolean; awning?: string | null; shop: ShopKind; seed: number; d: number; spring: boolean };
function shopfront(G: THREE.Group, f: Front, pierM: THREE.Material, out: { lights: THREE.Object3D[] }) {
  const w = f.x1 - f.x0, cx = (f.x0 + f.x1) / 2, r = rnd(f.seed * 3 + 1), tr = chipped(f.trim), trD = paint(f.trim === "#f1ece0" ? "#ddd6c4" : f.trim, 0.5);
  const stone = cm("plinth", () => phMat("granite_tile", 1.2, { color: "#c9c4ba", rough: 0.7 })), gz = -0.22;
  const S = new THREE.Group(); S.name = "shopfront";
  // piers at both ends (brick/plaster from the kit material) on granite plinths, capitals under the fascia
  for (const px of [f.x0 + 0.22, f.x1 - 0.22]) { wb(S, 0.44, GF - 0.6, 0.34, pierM, px, 0.5, -0.02, 3); wb(S, 0.5, 0.5, 0.4, stone, px, 0, -0.02, 1.2); bx(S, 0.54, 0.1, 0.42, paint("#e9e2d0"), px, GF - 0.55, -0.02); }
  const ix0 = f.x0 + 0.44, ix1 = f.x1 - 0.44, iw = ix1 - ix0;
  for (const px of [f.x0 + 0.22, f.x1 - 0.22]) { const sb = addMesh(G, new THREE.PlaneGeometry(0.5, 0.75), saltMat(), px, 0.37, 0.185, false); sb.renderOrder = 1; }
  // the door: one bay (left or right of centre), bays of glass either side
  const doorW = 1.05, doorX = f.shop === "BANK" ? cx : (f.seed % 2 ? ix0 + iw * 0.32 : ix1 - iw * 0.32);
  const bays: [number, number][] = []; const dl = doorX - doorW / 2 - 0.05, dr = doorX + doorW / 2 + 0.05;
  const split = (a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 1.6)); for (let i = 0; i < n; i++) bays.push([a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]); };
  split(ix0, dl); split(dr, ix1);
  const sillY = 0.58, glassTop = 2.86, trTop = 3.46;
  for (const [a, b] of bays) { const bw = b - a, bc = (a + b) / 2;
    // bulkhead: framed raised panel
    bx(S, bw, sillY, 0.1, tr, bc, sillY / 2, gz + 0.02); bx(S, bw - 0.22, sillY - 0.2, 0.03, trD, bc, sillY / 2, gz + 0.085);
    bx(S, bw - 0.3, sillY - 0.28, 0.02, tr, bc, sillY / 2, gz + 0.1);
    { const sb = addMesh(G, new THREE.PlaneGeometry(bw, 0.5), saltMat(), bc, 0.25, gz + 0.112, false); sb.renderOrder = 1; }
    bx(S, bw + 0.02, 0.06, 0.16, paint("#e9e2d0", 0.4), bc, sillY + 0.03, gz + 0.03);                       // sill
    // display glass + transom lights (3 small panes)
    const gl = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.08, glassTop - sillY - 0.06, 0.012), glassMat()); gl.position.set(bc, (sillY + 0.06 + glassTop) / 2, gz); gl.renderOrder = 3; gl.userData.keep = true; S.add(gl);
    for (let k = 0; k < 3; k++) { const tw = (bw - 0.08) / 3, tx = a + 0.04 + tw * (k + 0.5); const tg = new THREE.Mesh(new THREE.BoxGeometry(tw - 0.05, trTop - glassTop - 0.1, 0.01), glassMat("#d8e0e4", 0.26)); tg.position.set(tx, (glassTop + 0.05 + trTop - 0.05) / 2, gz); tg.renderOrder = 3; tg.userData.keep = true; S.add(tg);
      if (k) bx(S, 0.04, trTop - glassTop, 0.07, tr, a + 0.04 + tw * k, (glassTop + trTop) / 2, gz); }
    for (const s of [-1, 1]) bx(S, 0.07, trTop - sillY, 0.11, tr, bc + s * (bw / 2 - 0.035), (sillY + trTop) / 2, gz);       // mullions
    bx(S, bw, 0.08, 0.12, tr, bc, glassTop, gz); }                                                                          // transom bar
  bx(S, iw, 0.1, 0.14, tr, (ix0 + ix1) / 2, trTop + 0.05, gz);                                                              // head
  // door: frame, leaf (stiles, rails, glass), kick plate, brass push bar + lever, hinges, threshold
  const dh = 2.42, dz = gz - 0.02;
  for (const s of [-1, 1]) bx(S, 0.09, trTop - 0.0, 0.14, tr, doorX + s * (doorW / 2 + 0.0), trTop / 2, gz);
  bx(S, doorW + 0.1, 0.1, 0.14, tr, doorX, dh + 0.05, gz);
  const transom = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.06, trTop - dh - 0.14, 0.01), glassMat("#d8e0e4", 0.26)); transom.position.set(doorX, (dh + 0.1 + trTop) / 2, gz); transom.userData.keep = true; transom.renderOrder = 3; S.add(transom);
  const leaf = new THREE.Group(); leaf.position.set(doorX - doorW / 2 + 0.05, 0.02, dz); S.add(leaf); const lw = doorW - 0.1;
  for (const xx of [0.05, lw - 0.05]) bx(leaf, 0.1, dh - 0.04, 0.05, tr, xx, (dh - 0.04) / 2, 0);
  bx(leaf, lw, 0.1, 0.05, tr, lw / 2, dh - 0.09, 0); bx(leaf, lw, 0.5, 0.05, tr, lw / 2, 0.25, 0); bx(leaf, lw, 0.08, 0.05, tr, lw / 2, 1.0, 0);
  const dgl = new THREE.Mesh(new THREE.BoxGeometry(lw - 0.2, dh - 0.7, 0.01), glassMat()); dgl.position.set(lw / 2, 0.5 + (dh - 0.64) / 2, 0); dgl.userData.keep = true; dgl.renderOrder = 3; leaf.add(dgl);
  bx(leaf, lw - 0.14, 0.26, 0.006, brass(), lw / 2, 0.16, 0.03);                                                            // kick plate
  const bar = cy(leaf, 0.016, 0.016, lw - 0.3, brass(), lw / 2, 1.05, 0.09); bar.rotation.z = Math.PI / 2;               // push bar on stand-offs
  for (const s of [-1, 1]) { const so = cy(leaf, 0.012, 0.012, 0.07, brass(), lw / 2 + s * (lw / 2 - 0.18), 1.05, 0.055); so.rotation.x = Math.PI / 2; }
  const lv = cy(leaf, 0.014, 0.014, 0.12, brass(), lw - 0.12, 1.02, 0.07); lv.rotation.z = Math.PI / 2; cy(leaf, 0.03, 0.03, 0.02, brass(), lw - 0.08, 1.02, 0.03).rotation.x = Math.PI / 2;
  cy(leaf, 0.012, 0.012, 0.03, brass(), lw - 0.08, 0.95, 0.035).rotation.x = Math.PI / 2;                              // key cylinder
  for (const hy of [0.3, 1.2, 2.1]) cy(leaf, 0.012, 0.012, 0.11, brass(), 0.0, hy, 0.03);                               // hinges
  // OPEN / CLOSED card hanging inside the door glass
  const openTex = canvasTex("open" + f.trim, 256, 128, (g) => { g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#b3141c"; g.lineWidth = 8; g.strokeRect(6, 6, 244, 116); g.fillStyle = "#b3141c"; g.font = `900 64px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("OPEN", 128, 68); });
  const om = new THREE.MeshStandardMaterial({ map: openTex, roughness: 0.6, side: THREE.DoubleSide }); om.userData.noInk = true;
  addMesh(leaf, new THREE.PlaneGeometry(0.3, 0.15), om, lw / 2, 1.65, -0.03, false);
  bx(S, doorW + 0.3, 0.06, 0.45, stone, doorX, 0.03, 0.02);                                                                 // stone step
  // fascia signboard with 3D lettering, cornice ledge, two gooseneck lamps
  const sign = signBoard(iw + 0.2, 0.62, f.name, f.sub, f.board, f.letter, f.serif); sign.position.set(cx, trTop + 0.13, 0.0); S.add(sign);
  bx(S, w + 0.06, 0.12, 0.3, paint("#e9e2d0", 0.45), cx, GF - 0.0, 0.05);
  for (const s of [-0.3, 0.3]) { const lx = cx + s * iw, arm = new THREE.CatmullRomCurve3([new THREE.Vector3(lx, GF + 0.15, 0.02), new THREE.Vector3(lx, GF + 0.42, 0.2), new THREE.Vector3(lx, GF + 0.36, 0.5)]);
    addMesh(S, new THREE.TubeGeometry(arm, 10, 0.013, 6), steel("#1d2023", 0.4), 0, 0, 0); const sh = addMesh(S, new THREE.ConeGeometry(0.15, 0.13, 20, 1, true), steel("#1d2023", 0.4), lx, GF + 0.29, 0.52); sh.rotation.x = 0.25;
    addMesh(S, new THREE.SphereGeometry(0.035, 10, 8), glow("#ffe2b0", 3), lx, GF + 0.25, 0.53, false); }
  // awning: canvas on a steel frame with scalloped valance (+ snow on top in winter)
  if (f.awning) { const aw = iw + 0.1, aD = 1.3, tilt = 0.38, A = new THREE.Group(); A.position.set(cx, trTop + 0.08, 0.06); A.rotation.x = tilt; S.add(A);
    const stripe = canvasTex("awn" + f.awning, 512, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f1ece0" : f.awning!; g.fillRect(i * 64, 0, 64, 64); } });
    const cl = cm("awn" + f.awning, () => { const m = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.9, side: THREE.DoubleSide }); return m; });
    const cloth = new THREE.PlaneGeometry(aw, aD, 24, 4); const cp = cloth.attributes.position as THREE.BufferAttribute; for (let i = 0; i < cp.count; i++) cp.setZ(i, -0.02 * Math.sin((cp.getX(i) / aw) * Math.PI * 14)); cloth.computeVertexNormals();
    cloth.rotateX(-Math.PI / 2); cloth.translate(0, 0, aD / 2); const uvA = cloth.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uvA.count; i++) uvA.setX(i, uvA.getX(i) * aw / 1.6);
    addMesh(A, cloth, cl, 0, 0, 0); const val = new THREE.PlaneGeometry(aw, 0.25, 1, 1); const uvV = val.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uvV.count; i++) uvV.setX(i, uvV.getX(i) * aw / 1.6);
    const vm = addMesh(A, val, cl, 0, -0.125, aD); vm.rotation.x = -tilt;
    for (const s of [-1, 1]) { const arm = bx(A, 0.025, 0.025, aD, steel("#2b2e33"), s * aw / 2, -0.03, aD / 2); arm.castShadow = false; }
    bx(A, aw, 0.03, 0.03, steel("#2b2e33"), 0, -0.03, aD);
    if (!f.spring) { const sn = addMesh(A, snowCap(aw - 0.1, aD * 0.85, 0.09, f.seed), snowMat(), 0, 0.01, aD * 0.48); sn.castShadow = true; icicles(S, cx - aw / 2, cx + aw / 2, trTop + 0.08 - Math.sin(tilt) * aD - 0.24, 0.06 + Math.cos(tilt) * aD, Math.round(aw * 4), 0.22, f.seed); } }
  else if (!f.spring) icicles(S, f.x0, f.x1, GF - 0.06, 0.2, Math.round(w * 3), 0.3, f.seed + 5);
  G.add(mergeStatic(S));
  // the interior behind the glass (room shell from winterRoom + the shop's dressing)
  const W = iw - 0.04, D = f.d, H = trTop - 0.05;
  const mod = f.shop === "BANK" ? null : INTERIORS[f.shop];
  const room = roomShell(W, D, H, mod ? mod.SPEC : { floor: "marble_tiles", floorTile: 1.2, wall: "white_plaster_02", wallTile: 3, wallTint: "#efe8da", lamps: 3 });
  room.position.set((ix0 + ix1) / 2, 0.02, gz - 0.03); G.add(room);
  const det = new THREE.Group(); det.name = "interior"; room.add(det); detail(det, 26);
  DOOR.x = doorX - (ix0 + ix1) / 2; if (mod) mod.dress(det, W, D, H, f.seed); else { bankHall(det, W, D, H); entry(det, W, D, f.seed); } DOOR.x = 0;
  out.lights.push(room);
  void r; void doorW;
}
function bankHall(room: THREE.Group, W: number, D: number, H: number) {
  // teller counter (marble top, panelled walnut front, brass grilles), desks, chairs, plants, wall clock
  const wal = paint("#4a2e1e", 0.45), marble = cm("marbleTop", () => phMat("marble_tiles", 1.2, { color: "#f1ede6", rough: 0.25, env: 1.0 }));
  wb(room, W - 1.2, 1.05, 0.7, wal, 0, 0, -D + 1.6, 1); wb(room, W - 1.1, 0.05, 0.85, marble, 0, 1.05, -D + 1.6, 1.2);
  for (let i = 0; i < 4; i++) { const x = -W / 2 + 0.6 + (W - 1.2) * (i + 0.5) / 4; for (let k = -3; k <= 3; k++) cy(room, 0.008, 0.008, 0.6, brass(), x + k * 0.08, 1.4, -D + 1.42, 6); bx(room, 0.62, 0.03, 0.04, brass(), x, 1.7, -D + 1.42); }
  ph(room, "metal_office_desk", -W / 2 + 1.4, 0, -1.6, { ry: Math.PI / 2, s: 0.8 }); ph(room, "WoodenChair_01", -W / 2 + 2.1, 0, -1.6, { s: 0.5, ry: -Math.PI / 2 });
  ph(room, "potted_plant_02", W / 2 - 0.5, 0, -0.8); ph(room, "potted_plant_02", -W / 2 + 0.5, 0, -D + 0.6); ph(room, "wall_clock", 0, H - 0.6, -D + 0.02); ph(room, "Chandelier_02", 0, H - 0.85, -D / 2);
  ph(room, "GreenChair_01", W / 2 - 1.4, 0, -1.4, { ry: -2.2 }); ph(room, "GreenChair_01", W / 2 - 2.2, 0, -1.4, { ry: -2.6 });
}

// ---------------------------------------------------------------- the building
/** Facade surface variants (kit UVs: one repeat per 3 m cell): the kit's own plaster/brick plus Poly Haven plasters and bricks. */
const PLASTER: [string | null, number, string][] = [[null, 1, "#ffffff"], ["white_plaster_02", 1, "#efe6d4"], ["painted_plaster_wall", 1, "#d9e0d2"], [null, 1, "#e8d2c0"], ["white_plaster_02", 1, "#dfe4ea"], ["painted_plaster_wall", 1, "#f1e2c4"], ["grey_plaster", 1, "#e6e2da"]];
const BRICK: [string | null, number, string][] = [[null, 1, "#ffffff"], ["red_brick_03", 0.533, "#ffffff"], ["factory_brick", 0.75, "#ffffff"], ["brick_wall_001", 0.75, "#f0e0d6"], [null, 1, "#c9b0a0"], ["red_brick_03", 0.533, "#d8c0b0"]];
function facadeMat(kit: "apt" | "fac", seed: number, base: THREE.Material, tint?: string) {
  if (tint === "#f1ece2") return cm("bankStone", () => phMat("white_plaster_02", 1, { color: "#ebe5da", rough: 0.85 }));
  const [name, tile, col] = (kit === "apt" ? PLASTER : BRICK)[seed % (kit === "apt" ? PLASTER.length : BRICK.length)];
  if (!name) { if (col === "#ffffff") return base; return cm("kt" + kit + col, () => { const m = (base as THREE.MeshStandardMaterial).clone(); m.color.set(col); return m; }); }
  return cm("fv" + name + col, () => phMat(name, tile, { color: col, rough: 0.9, nscale: 1.1 }));
}
const kitPart = (p: THREE.Object3D, kit: string, part: string, x: number, y: number, z: number, glassM?: THREE.Material, tint?: Map<THREE.Material, THREE.Material>) => {
  const g = phPart(p, kit, part, x, y, z);
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const mt = m.material as THREE.Material;
    if (glassM && mt.name.includes("glass")) { m.material = glassM; m.renderOrder = 3; m.userData.keep = true; m.castShadow = false; }
    else if (tint?.has(mt)) m.material = tint.get(mt)!; });
  return g;
};

export function building(s: BSpec, spring = false): BuildingOut {
  const G = new THREE.Group(), r = rnd(s.seed), kit = s.kit === "apt" ? APT : FAC, n = Math.round(s.w / 3), w = n * 3, top = GF + 3 * s.upper;
  const wallName = s.kit === "apt" ? "plaster" : "brick";
  const baseWall = kitMat(kit, "wall_standard_standard_01", wallName), wallM = facadeMat(s.kit, s.seed, baseWall, s.tint);
  const tintMap = new Map<THREE.Material, THREE.Material>([[baseWall, wallM]]);
  const fbrick = kitMat(FAC, "wall_standard_standard_01", "brick"), glassUp = glassMat("#bccbd6", 0.22);
  const F = new THREE.Group(); F.name = "facade";   // facade kit pieces (merged later)
  const pierM = s.kit === "apt" && s.shop !== "BANK" ? wallM : fbrick;
  // ground floor: optional kit side door to the upstairs flats, then the shopfront
  let sx0 = -w / 2; const lights: THREE.Object3D[] = [];
  if (s.door && n >= 4) {
    const dx = -w / 2 + 3; kitPart(F, APT, "wall_door_centered_small_01", dx, 0, 0, glassUp, tintMap); kitPart(F, APT, "door_centered_small_01", dx, 0, 0, glassUp);
    if (s.kit === "fac") { /* kit door wall is plaster: face it with brick above */ }
    wb(F, 3, GF - 3, 0.02, pierM, dx - 1.5, 3, -0.01, 3);
    kitPart(F, APT, "dado_door_centered_small_01", dx, 0, 0); sx0 = -w / 2 + 3;
    // house number + mailbox slot plate
    const numTex = canvasTex("num" + s.seed, 128, 64, (g) => { g.fillStyle = "#1d1f22"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#d8b25a"; g.font = `800 44px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(100 + s.seed * 2), 64, 34); });
    const nm = new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.4 }); nm.userData.noInk = true; addMesh(G, new THREE.PlaneGeometry(0.3, 0.15), nm, dx - 1.5, 3.25, 0.03, false);
  }
  shopfront(G, { x0: sx0, x1: w / 2, trim: s.trim, board: s.board, letter: s.letter, name: s.name, sub: s.sub, serif: s.seed % 3 === 0, awning: s.awning, shop: s.shop, seed: s.seed, d: Math.min(7, s.d - 1.5), spring }, pierM, { lights });
  // string course between shop and flats
  const corn = s.kit === "apt" ? "cornice_standard_standard_01" : "cornice01_standard_standard_01";
  for (let i = 0; i < n; i++) kitPart(F, kit, corn, -w / 2 + 3 * (i + 1), GF - 0.02, 0);
  // upper floors: kit wall-with-hole + window unit per 3 m cell, piers at the ends
  const famOk = s.kit === "apt" ? ["centered_large", "centered_double", "centered_small"] : ["centered_large", "centered_medium", "centered_double", "centered_small"];
  const fam = famOk.includes(s.win) ? s.win : famOk[0];
  const floorRooms: { y0: number; wins: { x: number; x0: number; x1: number; y0: number; y1: number }[] }[] = [];
  const winBox = (part: string) => { const tmp = new THREE.Group(); phPart(tmp, kit, part, 0, 0, 0); const b = new THREE.Box3().setFromObject(tmp); return b; };
  for (let f = 1; f <= s.upper; f++) {
    const y = GF + 3 * (f - 1), row = f === s.upper && s.upper > 1 ? "03" : "02";
    const wall = `wall_window_${fam}_${row}`, win = `window_${fam}_${row}`, wbx = winBox(win); const wins: { x: number; x0: number; x1: number; y0: number; y1: number }[] = [];
    for (let i = 0; i < n; i++) { const x = -w / 2 + 3 * (i + 1); kitPart(F, kit, wall, x, y, 0, glassUp, tintMap); kitPart(F, kit, win, x, y, 0, glassUp);
      wins.push({ x: x + (wbx.min.x + wbx.max.x) / 2, x0: x + wbx.min.x, x1: x + wbx.max.x, y0: y + wbx.min.y, y1: y + wbx.max.y });
      { const sw = wbx.max.x - wbx.min.x, sm = addMesh(G, new THREE.PlaneGeometry(sw * 0.95, 1.1), streakMat(), x + (wbx.min.x + wbx.max.x) / 2, y + wbx.min.y - 0.6, 0.012, false); sm.renderOrder = 1; }
      if (!spring) { const sw = wbx.max.x - wbx.min.x; addMesh(G, snowCap(sw - 0.06, 0.18, 0.05, s.seed + f * 7 + i), snowMat(), x + (wbx.min.x + wbx.max.x) / 2, y + wbx.min.y + 0.012, 0.13, false); } }
    for (const [px, part] of [[-w / 2, "wall_pier_standard_01"], [w / 2, "wall_pier_standard_01"]] as [number, string][]) kitPart(F, kit, part, px, y, 0, undefined, tintMap);
    floorRooms.push({ y0: y, wins });
    if (f < s.upper && s.kit === "fac") for (let i = 0; i < n; i++) kitPart(F, kit, "cornice03_standard_standard_01", -w / 2 + 3 * (i + 1), y + 3 - 0.02, 0);
  }
  for (let i = 0; i < n; i++) { const sm = addMesh(G, new THREE.PlaneGeometry(3, 1.6), streakMat(), -w / 2 + 1.5 + 3 * i, top - 0.8, 0.008, false); sm.renderOrder = 1; sm.scale.x = i % 2 ? -1 : 1; }
  // crown (cornice at the top) + its end returns; pier pedestals
  const crown = "crown_standard_standard_01", ct = s.kit === "apt" ? 0.75 : 0.32;
  if (s.kit === "fac") for (let i = 0; i < n; i++) kitPart(F, kit, "cornice02_standard_standard_01", -w / 2 + 3 * (i + 1), top - 0.16, 0);
  for (let i = 0; i < n; i++) kitPart(F, kit, crown, -w / 2 + 3 * (i + 1), top, 0);
  kitPart(F, kit, "crown_end_01", -w / 2, top, 0); kitPart(F, kit, "crown_end_02", w / 2, top, 0);
  // parapet behind the crown, side + back walls (common brick), roof slab
  const h = top + ct;
  wb(F, w, 0.5, 0.25, fbrick, 0, top + ct - 0.2, -0.2, 3);
  for (const sx of [-1, 1]) wb(F, 0.3, h - 0.3, s.d, fbrick, sx * (w / 2 - 0.15), 0, -s.d / 2 - 0.05, 3);
  wb(F, w, h - 0.3, 0.3, fbrick, 0, 0, -s.d + 0.1, 3);
  const roofM = cm("roofTar", () => phMat("asphalt_04", 2, { color: "#55575a", rough: 0.9 }));
  wb(F, w - 0.4, 0.25, s.d - 0.6, roofM, 0, top - 0.05, -s.d / 2 - 0.05, 2);
  for (const sx of [-1, 1]) wb(F, 0.3, 0.55, s.d - 0.3, fbrick, sx * (w / 2 - 0.15), top + 0.15, -s.d / 2 - 0.05, 3);
  wb(F, w, 0.55, 0.3, fbrick, 0, top + 0.15, -s.d + 0.1, 3);
  for (const sx of [-1, 1]) bx(F, 0.36, 0.06, s.d, paint("#b8b2a6", 0.8), sx * (w / 2 - 0.15), top + 0.73, -s.d / 2 - 0.05);
  // the shop's ceiling / first-floor slab and the interior cross walls (no see-through gaps)
  wb(F, w - 0.6, 0.3, s.d - 0.6, paint("#e6e1d6", 0.9), 0, GF - 0.32, -s.d / 2 - 0.05, 1, false);
  for (let f = 1; f < s.upper; f++) wb(F, w - 0.6, 0.12, s.d - 0.6, paint("#e6e1d6", 0.9), 0, GF + 3 * f - 0.06, -s.d / 2 - 0.05, 1, false);
  G.add(mergeStatic(F));
  // rooms behind the upper windows
  floorRooms.forEach((fr, k) => upperRooms(G, w, fr.y0, fr.wins, s.seed * 5 + k, true));
  // ---- roof: snow, equipment
  const RF = new THREE.Group(); RF.name = "roof";
  if (!spring) { const sn = addMesh(RF, snowCap(w - 0.7, s.d - 0.9, 0.32, s.seed + 3), snowMat(), 0, top + 0.2, -s.d / 2 - 0.05); sn.castShadow = true;
    addMesh(RF, snowCap(w + 0.5, 0.42, 0.12, s.seed + 9), snowMat(), 0, h + 0.0, s.kit === "apt" ? 0.08 : 0.0, true);
    icicles(G, -w / 2, w / 2, top + (s.kit === "apt" ? 0.02 : 0.0), s.kit === "apt" ? 0.3 : 0.12, Math.round(w * 2.5), 0.45, s.seed + 1); }
  const nUnits = 1 + (s.seed % 3);
  for (let i = 0; i < nUnits; i++) { const ux = -w / 2 + 1.5 + r() * (w - 3), uz = -2.5 - r() * (s.d - 5);
    const ac = ph(RF, "exterior_aircon_unit", ux + 0.5, top + 0.2, uz, { ry: r() < 0.5 ? 0 : Math.PI });
    ac.traverse((o) => { if (o.name === "exterior_aircon_unit") o.visible = false; });    // keep the weathered unit only (it sits at +0.5)
    bx(RF, 1.0, 0.14, 0.5, paint("#9a9790", 0.9), ux, top + 0.27, uz);                                                     // curb rail
    if (!spring) addMesh(RF, snowCap(0.85, 0.32, 0.07, s.seed + i), snowMat(), ux, top + 0.2 + 0.98, uz, false); }
  // vent stacks with rain caps, a roof hatch, a TV antenna with guy wires
  for (let i = 0; i < 2; i++) { const vx = -w / 2 + 1 + r() * (w - 2), vz = -1.5 - r() * (s.d - 3); cy(RF, 0.06, 0.06, 0.9, steel("#8a8f95", 0.5), vx, top + 0.6, vz, 12); addMesh(RF, new THREE.ConeGeometry(0.14, 0.12, 14), steel("#8a8f95", 0.5), vx, top + 1.12, vz);
    cy(RF, 0.012, 0.012, 0.12, steel("#8a8f95"), vx, top + 1.03, vz, 6); }
  { const hx = (r() - 0.5) * (w - 3), hz = -s.d * 0.6; wb(RF, 0.9, 0.45, 0.9, paint("#7f8a86", 0.6), hx, top + 0.2, hz); bx(RF, 1.0, 0.05, 1.0, steel("#8a8f95", 0.45), hx, top + 0.68, hz); }
  if (s.seed % 2 === 0) { const ax = (r() - 0.5) * (w - 2), az = -s.d * 0.35, am = steel("#a8adb3", 0.35); cy(RF, 0.02, 0.025, 3.2, am, ax, top + 1.8, az, 8);
    for (let k = 0; k < 6; k++) { const L = 1.4 - k * 0.16; const el = cy(RF, 0.006, 0.006, L, am, ax, top + 3.0 + (k % 2) * 0.02, az + 0.25 - k * 0.12, 5); el.rotation.z = Math.PI / 2; }
    cy(RF, 0.008, 0.008, 0.8, am, ax, top + 3.0, az - 0.1, 5).rotation.x = Math.PI / 2;
    for (const [gx, gz] of [[1.2, 0.6], [-1.2, 0.5], [0.2, -1.3]]) { const a = new THREE.Vector3(ax, top + 2.6, az), b = new THREE.Vector3(ax + gx, top + 0.2, az + gz); const c = new THREE.LineCurve3(a, b); addMesh(RF, new THREE.TubeGeometry(c, 1, 0.003, 3), steel("#555"), 0, 0, 0, false); } }
  if (s.seed % 3 === 1) { const ch = wb(RF, 0.7, 1.4, 0.7, fbrick, w / 2 - 1.0, top + 0.2, -s.d + 1.2, 3); void ch; bx(RF, 0.8, 0.08, 0.8, paint("#b8b2a6", 0.8), w / 2 - 1.0, top + 1.64, -s.d + 1.2);
    for (const dx of [-0.15, 0.15]) cy(RF, 0.08, 0.1, 0.35, paint("#a5553a", 0.8), w / 2 - 1.0 + dx, top + 1.85, -s.d + 1.2, 12);
    if (!spring) addMesh(RF, snowCap(0.6, 0.6, 0.08, s.seed), snowMat(), w / 2 - 1.0, top + 1.68, -s.d + 1.2, false); }
  if (s.seed % 4 === 2) { const parts = ["modular_airduct_circular_01"]; ph(RF, parts[0], -w / 2 + 2.5, top + 0.47, -s.d * 0.55, { ry: Math.PI / 2 }); }
  G.add(RF);
  // ---- gutter: hopper head under the crown at one corner, downpipe in 1 m sections with wall clips, shoe at the bottom
  { const gx2 = (s.seed % 2 ? 1 : -1) * (w / 2 - 0.45), GU = "modular_metal_gutter", gz2 = 0.12 + (s.kit === "apt" ? 0.05 : 0);
    const P = new THREE.Group();
    phPart(P, GU, "modular_metal_gutter_funnel", gx2, top - 0.5, gz2);
    for (let yy = 0.35; yy < top - 0.55; yy += 1) phPart(P, GU, "modular_metal_gutter_section", gx2, yy, gz2, { sy: Math.min(1, top - 0.55 - yy) });
    for (let yy = 1.2; yy < top - 1; yy += 1.6) phPart(P, GU, "modular_metal_gutter_bracing", gx2, yy, gz2 - 0.12, { s: 0.6 });
    phPart(P, GU, "modular_metal_gutter_outlet", gx2, 0.33, gz2, { ry: Math.PI });
    G.add(mergeStatic(P));
    if (!spring) { const ice = addMesh(G, snowCap(0.5, 0.7, 0.05, s.seed), iceMat(), gx2, 0.0, gz2 + 0.4, false); ice.scale.y = 0.6; } }
  // ---- fire escape (apartment kit buildings with 2+ upper floors)
  if (s.fireEscape && s.upper >= 2) {
    // assembled from the kit's loose pieces: a platform + railing at every upper floor, stairs between them (squashed to the
    // 3 m storey), the drop ladder hanging from the lowest platform with its foot 2.6 m above the sidewalk
    const FE = "modular_fire_escape", fx = (s.seed % 2 ? -1 : 1) * (w / 4), fz = 0.87, sub = new THREE.Group(); sub.name = "fireEscape"; G.add(sub);
    for (let k = 0; k < s.upper; k++) { const fl = GF + 3 * k + 0.02, py = fl - 0.08;
      phPart(sub, FE, "modular_fire_escape_platform_middle", fx, py, fz);
      phPart(sub, FE, "modular_fire_escape_railing_middle", fx + 0.07, fl + 0.64, fz + 0.25);
      if (k < s.upper - 1) phPart(sub, FE, "modular_fire_escape_stairs", fx + 0.13, fl + 1.8, fz + 0.3, { sy: 0.75 });
      if (!spring) addMesh(sub, snowCap(4.6, 1.2, 0.05, s.seed + k), snowMat(), fx + 0.07, fl + 0.005, fz - 0.15, false); }
    phPart(sub, FE, "modular_fire_escape_ladder_bottom", fx + 2.05, GF - 0.43, fz + 0.53, { sy: 0.5 });
    sub.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); }
  // ---- blade sign
  if (s.blade) { const b = bladeSign(s.name.split(" ")[0], s.board, s.letter, s.seed); b.position.set((s.seed % 2 ? 1 : -1) * (w / 2 - 0.7), GF + 1.6, 0.02); G.add(b); }
  // a security floodlight over the side door
  if (s.door && n >= 4) ph(G, "security_light", -w / 2 + 1.5, 3.55, 0.05);
  G.userData.h = h; G.userData.w = w;
  return { group: G, h };
}
