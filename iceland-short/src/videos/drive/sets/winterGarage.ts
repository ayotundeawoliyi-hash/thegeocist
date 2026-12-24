// Ron's garage, inside (shots 6-9, 22-26, 29). A working two-bay tyre shop in a small winter town.
//
// What is in it (everything is real geometry: Poly Haven CC0 models where they exist, modelled parts elsewhere):
//  - two clear-floor two-post lifts (C-section columns on anchored base plates, overhead beam with shut-off bar,
//    hydraulic hose + equaliser cables, power unit with motor, pump, reservoir and lever, sliding carriages,
//    telescoping swing arms with arm-restraint gears and screw-up rubber pads); the carriages move (setLift);
//  - a tyre rack along the bay-1 wall: galvanised perforated uprights, cradle bars, ~120 real tyres with stock labels;
//  - a back-wall workbench (steel frame, butcher-block top, drawers, lower shelf) with the Poly Haven bench vice,
//    a pegboard of real tools on hooks, shelves of oil and cleaners; red roller tool chests; a drill press on a stand;
//    parts shelving with brake discs, filter boxes and belts; oil drums, jerrycans, propane, a welder;
//  - the old_military_compressor with a black-iron air line up the wall, across the ceiling, to two hose reels;
//  - a gas unit heater (louvres, fan guard, gas drop, flue through the roof) hung in the bay-2 corner;
//  - a customer counter in the bay-2 doorway corner with the CashRegister_01 (its drawer slides: setDrawer), card
//    terminal, bell, spike, clipboard, pencil cup and two metal_stool_01; behind it the wall with a cork board
//    (photo of a boat, BOAT FUND note), the wall clock (hands move: setClock), a mounting plate for the thermostat,
//    a calendar, a key board and light switches with conduit;
//  - painted block walls (lower dado + red stripe), a steel roof deck on I-beams and purlins, chained twin-tube
//    fluorescent fixtures (emissive tubes) and pooled real lights (setLights), floor paint, slab joints, oil stains.
//
// Local frame = world frame of sets/winter.ts: the garage box is gx = 9.2 (street face of the front wall), gz = -40
// (centre along the street), GW = 19 (width along z), GH = 7.3, GD = 14 (depth along +x). Bay 1 is at z = gz + 4.3,
// bay 2 (the counter bay) at z = gz - 4.3. The interior floor is at FY = 0.06.
//
// API
//   garageInterior(gx, gz, GW, GH, GD) -> GarageInterior
//     .group                        add to the set
//     .lift[i] = [x, y, z]          car origin for a car standing on lift i (i = 0 bay 1, 1 bay 2), at the current height
//     .setLift(i, h, under = true)  carriage height h = the car origin's y (FY = on the floor, ~1.9 = full height);
//                                   under = arms swung in under a car's pick-up points, false = folded drive-through
//     .setDrawer(k)                 register drawer, 0 shut .. 1 open
//     .setClock(hours)              wall clock time (e.g. 9.25 = 9:15; spin it for the time-lapse)
//     .setLights(level)             interior light 0..1 (tubes, real lights)
//     .lights                       the interior PointLights (for tuning)
//     .spots                        named marks (see GarageSpots) for cast, props and cameras
//   garageFront(gx, gz)             DEPRECATED legacy dressing kept for sets/winter.ts until it switches to
//                                   buildGarageFront() in sets/wgarageFront.ts (which includes all of this).
import * as THREE from "three";
import { staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ctex, fit, LAT, rbox } from "../kit";
import { mergeByMaterial, phMat, needTex } from "./winterTown";
import { needPH, ph } from "./phProps";

export const FY = 0.06;
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
needTex(["concrete_block_wall", "concrete_floor_worn_001", "box_profile_metal_sheet", "oak_veneer_01", "metal_plate", "garage_floor", "dark_wooden_planks"]);
needPH(["old_military_compressor", "bench_vice_01", "CashRegister_01", "metal_stool_01", "metal_tool_chest", "tool_cart", "wall_clock", "hanging_industrial_lamp", "drill_press_01",
  "steel_frame_shelves_02", "adjustable_wrench", "ratchet_wrench", "pliers", "screwdrivers_02", "cross_pein_hammer", "oil_tin", "metal_jerrycan", "Barrel_01", "korean_fire_extinguisher_01",
  "clipboard", "power_box_01", "garden_hose_wall_mounted_01", "metal_toolbox", "cardboard_box_01", "plastic_crate_01", "spray_paint_bottles", "cleaner_tin_01", "multi_cleaner_bottle",
  "rusted_wheel_rim_01", "rusted_wheel_rim_02", "combination_wrench", "crowbar_01", "pipe_wrench", "tongue_groove_pliers", "sledgehammer_01", "measuring_tape_01", "lubricant_spray",
  "small_oil_can_01", "plastic_jerrycan", "propane_tank", "portable_welding_cart", "retro_multimeter", "caged_hanging_light", "WetFloorSign_01", "fire_alarm", "dustpan", "rubber_boots",
  "Drill_01", "can_rusted", "bolt_cutters_01", "rusted_hacksaw", "plastic_broom", "hand_truck", "ladder_sectioned_01", "stationery_supplies", "wooden_crate_01", "office_notepads"]);

// ---- the Poly Haven tyre (public/winter/old_tyre, CC0): one geometry instanced on the racks
const TYRE: { geo?: THREE.BufferGeometry; mat?: THREE.Material } = {};
PRE.push(new GLTFLoader().loadAsync(staticFile("winter/old_tyre/model.gltf")).then((g) => { g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !TYRE.geo) { TYRE.geo = m.geometry; TYRE.mat = m.material as THREE.Material; } }); }).catch(() => undefined));

// ---------------- materials ----------------
const mcache = new Map<string, THREE.MeshStandardMaterial>();
export const M = (c: string, rough = 0.6, metal = 0, env = 0.7) => { const k = c + rough + metal + env; let m = mcache.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, envMapIntensity: env }); m.userData.noInk = true; mcache.set(k, m); } return m; };
export const glow = (c: string, k = 2) => { const m = new THREE.MeshStandardMaterial({ color: "#000000", emissive: new THREE.Color(c), emissiveIntensity: k, roughness: 0.4 }); m.userData.noInk = true; return m; };
/** a plane with UVs in metres (tile = metres per texture repeat is set on the material) */
export function wplane(w: number, h: number) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); return g; }
/** normal-mapped paint (the photo's relief, our own colour): painted block walls, painted steel */
export function paintOver(tex: string, tile: number, color: string, rough = 0.8, n = 1) {
  const src = phMat(tex, tile, { nscale: n }); const m = new THREE.MeshStandardMaterial({ color, roughness: rough, normalMap: src.normalMap, envMapIntensity: 0.5 });
  m.normalScale.set(n, n); m.userData.noInk = true; return m;
}

// ---------------- static geometry collector (merged per material at the end) ----------------
export class Kit {
  S = new THREE.Group();
  add(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, cast = true) {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = cast; o.receiveShadow = true; this.S.add(o); return o; }
  box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0, r = 0.006) { return this.add(r > 0 ? rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d), m, x, y, z, 0, ry); }
  cyl(rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0, seg = 20) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, rx, 0, rz); }
  /** cylinder between two points */
  rod(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, seg = 10) { const d = b.clone().sub(a), L = d.length(); const o = this.add(new THREE.CylinderGeometry(r, r, L, seg), m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; }
  tube(pts: THREE.Vector3[], r: number, m: THREE.Material, seg = 48, radial = 8) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.2), seg, r, radial), m, 0, 0, 0); }
  /** a polyline pipe with tight bends (black-iron air line, conduit) */
  pipe(pts: THREE.Vector3[], r: number, m: THREE.Material) { for (let i = 0; i < pts.length - 1; i++) this.rod(pts[i], pts[i + 1], r, m, 10); for (let i = 1; i < pts.length - 1; i++) this.add(new THREE.SphereGeometry(r * 1.25, 10, 8), m, pts[i].x, pts[i].y, pts[i].z); }
  merged() { this.S.updateMatrixWorld(true); const g = mergeByMaterial(this.S); g.traverse((o) => { o.userData.noInk = true; }); return g; }
}

// ---------------- Poly Haven placement helpers ----------------
/** bounding box of the visible meshes of an object, in its parent's space */
function visBox(o: THREE.Object3D) {
  const b = new THREE.Box3(), tmp = new THREE.Box3(); o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(o.parent ? o.parent.matrixWorld : new THREE.Matrix4()).invert();
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; for (let p: THREE.Object3D | null = m; p && p !== o.parent; p = p.parent) if (!p.visible) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tmp.copy(m.geometry.boundingBox!).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); b.union(tmp); });
  return b;
}
export type PHAt = { ry?: number; rx?: number; rz?: number; s?: number; h?: number; len?: number; keep?: string[]; hide?: string[]; anchor?: "base" | "center" | "back"; tint?: string; q?: THREE.Quaternion };
/** Place a Poly Haven model so that its visible bounding box sits with its base centre (or centre / back-centre) at
 *  (x, y, z). h = scale to this height, len = scale to this longest side; keep / hide pick variant nodes by name. */
export function phAt(parent: THREE.Object3D, name: string, x: number, y: number, z: number, o: PHAt = {}) {
  const w = new THREE.Group(), m = ph(w, name, 0, 0, 0, { tint: o.tint });
  if (o.keep) m.traverse((c) => { if ((c as THREE.Mesh).isMesh && !o.keep!.some((k) => c.name === k)) c.visible = false; });
  if (o.hide) m.traverse((c) => { if (o.hide!.some((k) => c.name === k)) c.visible = false; });
  w.updateMatrixWorld(true); let b = visBox(m); const sz = b.getSize(new THREE.Vector3());
  let s = o.s ?? 1; if (o.h) s = o.h / Math.max(1e-4, sz.y); if (o.len) s = o.len / Math.max(1e-4, sz.x, sz.y, sz.z);
  m.scale.setScalar(s); w.updateMatrixWorld(true); b = visBox(m); const c = b.getCenter(new THREE.Vector3());
  const an = o.anchor ?? "base"; m.position.set(-c.x, an === "center" ? -c.y : -b.min.y, an === "back" ? -b.min.z : -c.z);
  w.position.set(x, y, z); if (o.q) w.quaternion.copy(o.q); else w.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
  w.traverse((c) => { c.userData.noInk = true; if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  parent.add(w); return w;
}

// ---------------- canvas textures ----------------
const rnd = (seed: number) => { let s = (Math.abs(Math.round(seed)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const pegTex = () => ctex("wg_peg", 1024, 320, (g) => {
  g.fillStyle = "#b08a5c"; g.fillRect(0, 0, 1024, 320); const r = rnd(5);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "90,60,30" : "220,190,150"},${0.04 + r() * 0.05})`; g.fillRect(r() * 1024, r() * 320, 1 + r() * 8, 1 + r() * 3); }
  g.fillStyle = "#2a1c10"; for (let y = 4; y < 320; y += 6.2) for (let x = 4; x < 1024; x += 6.2) { g.beginPath(); g.arc(x, y, 1.5, 0, Math.PI * 2); g.fill(); }
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, "rgba(40,25,10,0.18)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(40,25,10,0.25)"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 320);
});
const corkTex = () => ctex("wg_cork", 512, 360, (g) => { g.fillStyle = "#b48751"; g.fillRect(0, 0, 512, 360); const r = rnd(11);
  for (let i = 0; i < 9000; i++) { const c = r(); g.fillStyle = c < 0.4 ? `rgba(110,70,35,${0.3 + r() * 0.4})` : c < 0.8 ? `rgba(200,155,100,${0.3 + r() * 0.4})` : `rgba(70,45,20,0.5)`; g.fillRect(r() * 512, r() * 360, 1 + r() * 2.5, 1 + r() * 2.5); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(60,40,20,0.5)"; g.beginPath(); g.arc(r() * 512, r() * 360, 1.2, 0, Math.PI * 2); g.fill(); }   // old pin holes
});
/** the photo of a boat pinned on the cork board (Ron's dream boat, with a FOR SALE card in the window) */
const boatPhotoTex = () => ctex("wg_boatphoto", 640, 460, (g) => {
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 640, 460);
  const X = 22, Y = 22, W = 596, H = 360; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  let gr = g.createLinearGradient(0, Y, 0, Y + 170); gr.addColorStop(0, "#3f86c9"); gr.addColorStop(1, "#cfe4f2"); g.fillStyle = gr; g.fillRect(X, Y, W, 175);
  g.fillStyle = "rgba(255,255,255,0.85)"; for (const [cx, cy, s] of [[140, 70, 1], [430, 55, 1.3], [560, 95, 0.8]]) for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(cx + (k - 2) * 22 * s, cy + Math.abs(k - 2) * 4, 26 * s, 13 * s, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#6f8a72"; g.beginPath(); g.moveTo(X, 175); for (let x = X; x <= X + W; x += 30) g.lineTo(x, 150 + 14 * Math.sin(x * 0.013)); g.lineTo(X + W, 190); g.lineTo(X, 190); g.fill();
  g.fillStyle = "#1f3d2a"; const r = rnd(3); for (let x = X - 10; x < X + W + 10; x += 9 + r() * 8) { const h = 26 + r() * 30; g.beginPath(); g.moveTo(x, 190); g.lineTo(x + 7, 190 - h); g.lineTo(x + 14, 190); g.fill(); }
  gr = g.createLinearGradient(0, 190, 0, Y + H); gr.addColorStop(0, "#5f8fb3"); gr.addColorStop(1, "#1f4a6e"); g.fillStyle = gr; g.fillRect(X, 190, W, H);
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const y = 200 + r() * 170, x = X + r() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + r() * 40, y); g.stroke(); }
  // the boat: white hull, navy stripe, raked windscreen, chrome rail, reflection
  g.fillStyle = "rgba(255,255,255,0.25)"; g.beginPath(); g.moveTo(150, 300); g.lineTo(500, 300); g.lineTo(470, 340); g.lineTo(175, 340); g.fill();
  g.fillStyle = "#fbfbf8"; g.beginPath(); g.moveTo(140, 232); g.lineTo(520, 232); g.quadraticCurveTo(560, 236, 585, 250); g.lineTo(520, 296); g.lineTo(170, 296); g.lineTo(140, 280); g.closePath(); g.fill();
  g.fillStyle = "#13294b"; g.beginPath(); g.moveTo(142, 262); g.lineTo(560, 262); g.lineTo(546, 272); g.lineTo(143, 272); g.fill();
  g.fillStyle = "#c7dbe9"; g.beginPath(); g.moveTo(330, 232); g.lineTo(372, 196); g.lineTo(420, 196); g.lineTo(440, 232); g.fill(); g.strokeStyle = "#9aa3ab"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#e9e4d8"; g.fillRect(210, 214, 90, 18); g.fillRect(255, 204, 40, 12);
  g.fillStyle = "#f2d43a"; g.fillRect(384, 204, 30, 22); g.fillStyle = "#b3141c"; g.font = `900 8px ${LAT}`; g.textAlign = "center"; g.fillText("FOR", 399, 213); g.fillText("SALE", 399, 222);
  g.fillStyle = "#1b1c1f"; g.fillRect(128, 236, 16, 46);   // outboard
  g.fillStyle = "#6e5a44"; g.fillRect(X, 300, 120, 20); for (let x = X; x < X + 120; x += 14) { g.fillStyle = "#57462f"; g.fillRect(x, 300, 2, 20); }   // a bit of dock
  g.restore();
  g.fillStyle = "#2b2b2b"; g.font = `italic 600 26px "Comic Sans MS", ${LAT}`; g.textAlign = "left"; g.fillText("someday...", 40, 425);
  g.fillStyle = "rgba(0,0,0,0.06)"; g.fillRect(0, 0, 640, 6);
});
const noteTex = (key: string, lines: string[], bg: string, ink = "#1f2a44", px = 40) => ctex("wg_note_" + key, 256, 256, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(0, 0, 256, 30);
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((l, i) => fit(g, l, 128, 128 + (i - (lines.length - 1) / 2) * px * 1.15, px, 220, `"Comic Sans MS", ${LAT}`, "700"));
});
const invoiceTex = (n: number) => ctex("wg_inv" + n, 256, 340, (g) => {
  g.fillStyle = "#fbfaf4"; g.fillRect(0, 0, 256, 340); g.fillStyle = "#13294b"; g.fillRect(0, 0, 256, 44); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "RON'S GARAGE", 128, 22, 26, 230, LAT, "900");
  g.fillStyle = "#333"; g.textAlign = "left"; g.font = `600 15px ${LAT}`; g.fillText("INVOICE  No. " + (1040 + n), 14, 66);
  g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1; for (let y = 90; y < 300; y += 22) { g.beginPath(); g.moveTo(12, y); g.lineTo(244, y); g.stroke(); }
  g.fillStyle = "#1f3a8a"; g.font = `500 17px "Comic Sans MS", ${LAT}`; const items = [["Air check", "$20"], ["Air fill x4", "$80"], ["Valve caps", "$4"]];
  items.slice(0, 1 + (n % 3)).forEach(([a, b], i) => { g.fillText(a, 16, 106 + i * 22); g.fillText(b, 200, 106 + i * 22); });
  g.fillStyle = "#b3141c"; g.font = `900 22px ${LAT}`; g.fillText("PAID", 150, 300);
});
const calendarTex = () => ctex("wg_cal", 360, 520, (g) => {
  g.fillStyle = "#fbfaf6"; g.fillRect(0, 0, 360, 520);
  const gr = g.createLinearGradient(0, 0, 0, 230); gr.addColorStop(0, "#8fb4d8"); gr.addColorStop(1, "#e8eef4"); g.fillStyle = gr; g.fillRect(14, 14, 332, 216);
  g.fillStyle = "#f7f9fb"; g.beginPath(); g.moveTo(14, 170); g.lineTo(110, 90); g.lineTo(170, 140); g.lineTo(240, 70); g.lineTo(346, 160); g.lineTo(346, 230); g.lineTo(14, 230); g.fill();
  g.fillStyle = "#1f3d2a"; for (let x = 20; x < 340; x += 16) { g.beginPath(); g.moveTo(x, 230); g.lineTo(x + 8, 190 - (x % 3) * 6); g.lineTo(x + 16, 230); g.fill(); }
  g.fillStyle = "#13294b"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "NORTHWIND TIRE CO.", 180, 254, 24, 320, LAT, "900"); g.fillStyle = "#b3141c"; fit(g, "JANUARY", 180, 288, 30, 320, LAT, "900");
  g.strokeStyle = "#9aa0a6"; g.lineWidth = 1; g.font = `600 14px ${LAT}`; g.fillStyle = "#333";
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const x = 20 + c * 46, y = 310 + r * 40; g.strokeRect(x, y, 46, 40); const d = r * 7 + c - 2; if (d > 0 && d < 32) g.fillText(String(d), x + 12, y + 12); }
  g.strokeStyle = "#b3141c"; g.lineWidth = 3; g.beginPath(); g.arc(20 + 4 * 46 + 23, 310 + 2 * 40 + 22, 17, 0, Math.PI * 2); g.stroke();
});
const posterTex = (key: string, a: string, b: string, bg: string, fg = "#ffd21a") => ctex("wg_post" + key, 512, 700, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 700); g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 12; g.strokeRect(16, 16, 480, 668);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, a, 256, 150, 110, 430, LAT, "900");
  // a tyre drawing
  g.fillStyle = "#1b1b1d"; g.beginPath(); g.arc(256, 380, 140, 0, Math.PI * 2); g.fill(); g.fillStyle = "#c9ced6"; g.beginPath(); g.arc(256, 380, 70, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#7d838b"; for (let k = 0; k < 5; k++) { const a2 = k * Math.PI * 0.4; g.beginPath(); g.ellipse(256 + Math.cos(a2) * 40, 380 + Math.sin(a2) * 40, 14, 22, a2, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "#333"; g.lineWidth = 6; for (let k = 0; k < 28; k++) { const a2 = (k / 28) * Math.PI * 2; g.beginPath(); g.moveTo(256 + Math.cos(a2) * 128, 380 + Math.sin(a2) * 128); g.lineTo(256 + Math.cos(a2) * 140, 380 + Math.sin(a2) * 140); g.stroke(); }
  g.fillStyle = fg; fit(g, b, 256, 600, 52, 430, LAT, "900");
});
const liftDecal = () => ctex("wg_liftdecal", 256, 512, (g) => { g.clearRect(0, 0, 256, 512); g.fillStyle = "#f4f4f0"; g.textAlign = "center"; g.textBaseline = "middle";
  g.save(); g.translate(128, 256); g.rotate(-Math.PI / 2); fit(g, "NORTHLIFT", 0, -30, 92, 470, LAT, "900"); g.fillStyle = "#ffd21a"; fit(g, "10,000 LB", 0, 52, 56, 470, LAT, "800"); g.restore(); });
const warnDecal = () => ctex("wg_warn", 256, 320, (g) => { g.fillStyle = "#f2c200"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#111"; g.fillRect(0, 0, 256, 70);
  g.fillStyle = "#f2c200"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "WARNING", 128, 36, 46, 230, LAT, "900"); g.fillStyle = "#111";
  ["READ MANUAL", "LOCKS ENGAGED", "BEFORE WORKING", "UNDER VEHICLE"].forEach((l, i) => fit(g, l, 128, 110 + i * 50, 30, 230, LAT, "800")); });
const labelTex = () => ctex("wg_tyrelabel", 128, 256, (g) => { g.fillStyle = "#f6f4ee"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#13294b"; g.fillRect(0, 0, 128, 60);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "NORTHWIND", 64, 30, 26, 116, LAT, "900"); g.fillStyle = "#222"; fit(g, "225/45R18", 64, 92, 22, 116, LAT, "800");
  fit(g, "ALL SEASON", 64, 124, 18, 116, LAT, "700"); for (let i = 0; i < 26; i++) g.fillRect(14 + i * 3.8, 160, i % 3 ? 1.5 : 2.6, 60); });
const floorPaint = () => ctex("wg_floorpaint", 512, 64, (g) => { g.clearRect(0, 0, 512, 64); const r = rnd(9);
  g.fillStyle = "#e3b21c"; g.fillRect(0, 8, 512, 48); g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; g.beginPath(); g.ellipse(r() * 512, 8 + r() * 48, 2 + r() * 14, 1 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill(); } });
const stainTex = (k: number) => ctex("wg_stain" + k, 256, 256, (g) => { g.clearRect(0, 0, 256, 256); const r = rnd(20 + k * 7);
  for (let i = 0; i < 9; i++) { const x = 128 + (r() - 0.5) * 120, y = 128 + (r() - 0.5) * 120, rr = 16 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(26,20,14,${0.4 + r() * 0.25})`); gr.addColorStop(0.7, "rgba(30,24,16,0.18)"); gr.addColorStop(1, "rgba(30,24,16,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(10,8,6,${0.3 + r() * 0.4})`; g.beginPath(); g.arc(128 + (r() - 0.5) * 200, 128 + (r() - 0.5) * 200, 1 + r() * 5, 0, Math.PI * 2); g.fill(); } });
const scuffTex = () => ctex("wg_scuff", 512, 128, (g) => { g.clearRect(0, 0, 512, 128); const r = rnd(4);
  for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(12,12,12,${0.08 + r() * 0.12})`; g.lineWidth = 10 + r() * 16; g.beginPath(); g.moveTo(0, 30 + r() * 70); g.bezierCurveTo(170, 20 + r() * 90, 340, 20 + r() * 90, 512, 30 + r() * 70); g.stroke(); } });
/** dry salt-and-grit tread marks tracked in from the street: tread blocks fading out along the length (u = inward) */
const treadTex = (k: number) => ctex("wg_tread" + k, 1024, 128, (g) => { g.clearRect(0, 0, 1024, 128); const r = rnd(40 + k);
  for (let x = 0; x < 1024; x += 30) { const fade = Math.pow(1 - x / 1024, 1.6), a = fade * (0.35 + r() * 0.35); if (r() > 0.25 + fade * 0.75) continue;
    for (const [y0, h] of [[14, 30], [50, 28], [84, 30]] as [number, number][]) { g.fillStyle = `rgba(214,210,198,${a * (0.6 + r() * 0.4)})`; g.save(); g.translate(x + 7, y0 + h / 2); g.transform(1, 0, y0 === 50 ? 0 : (y0 < 50 ? 0.35 : -0.35), 1, 0, 0); g.fillRect(-7, -h / 2, 14, h); g.restore(); } }
  for (let i = 0; i < 90; i++) { const x = Math.pow(r(), 1.8) * 1024; g.fillStyle = `rgba(${r() < 0.5 ? "225,222,212" : "70,64,56"},${0.2 + r() * 0.5})`; g.fillRect(x, r() * 128, 1 + r() * 3, 1 + r() * 3); } });
/** a dusty boot print with salt crust: sole + heel */
const bootTex = () => ctex("wg_boot", 128, 256, (g) => { g.clearRect(0, 0, 128, 256); const r = rnd(77); g.fillStyle = "rgba(214,210,198,0.55)";
  g.beginPath(); g.ellipse(64, 80, 38, 70, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(64, 205, 30, 40, 0, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = "destination-out"; for (let y = 20; y < 245; y += 13) { g.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.4})`; g.fillRect(20, y, 88, 5); } });
const keyboardTex = () => ctex("wg_keys", 256, 256, (g) => { g.fillStyle = "#d9b48a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#7a5a36"; g.lineWidth = 10; g.strokeRect(0, 0, 256, 256);
  g.fillStyle = "#2b2016"; g.textAlign = "center"; fit(g, "KEYS", 128, 34, 30, 200, LAT, "900"); });
const terminalTex = () => ctex("wg_term", 128, 200, (g) => { g.fillStyle = "#1c1d20"; g.fillRect(0, 0, 128, 200); g.fillStyle = "#5fa46a"; g.fillRect(14, 14, 100, 52); g.fillStyle = "#0d2a12"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "$20.00", 64, 40, 22, 90, LAT, "900");
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { g.fillStyle = r === 3 ? ["#c0392b", "#d9d9d9", "#3d8b4f"][c] : "#d9dadc"; g.fillRect(18 + c * 32, 82 + r * 28, 26, 20); } });
const switchTex = () => ctex("wg_switch", 64, 128, (g) => { g.fillStyle = "#e9e6df"; g.fillRect(0, 0, 64, 128); g.fillStyle = "#cfcac0"; g.fillRect(24, 40, 16, 48); g.fillStyle = "#f6f4ef"; g.fillRect(26, 42, 12, 22); });

// ---------------- pieces ----------------
/** C-section lift column geometry, open toward +shape-y (extruded up y) */
function columnGeo(h: number) {
  const w = 0.3, d = 0.28, t = 0.012, l = 0.075, s = new THREE.Shape();
  const P: [number, number][] = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [w / 2 - l, d / 2], [w / 2 - l, d / 2 - t], [w / 2 - t, d / 2 - t], [w / 2 - t, -d / 2 + t], [-w / 2 + t, -d / 2 + t], [-w / 2 + t, d / 2 - t], [-w / 2 + l, d / 2 - t], [-w / 2 + l, d / 2], [-w / 2, d / 2]];
  s.moveTo(...P[0]); for (const p of P.slice(1)) s.lineTo(...p); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); return g;   // shape y -> world -z
}
/** half gear (arm restraint) in the x-z plane */
function gearGeo(r: number) { const s = new THREE.Shape(); const n = 14; s.moveTo(0, 0);
  for (let i = 0; i <= n; i++) { const a0 = (i / n) * Math.PI, a1 = ((i + 0.5) / n) * Math.PI; s.lineTo(Math.cos(a0) * r, Math.sin(a0) * r); if (i < n) s.lineTo(Math.cos(a1) * (r + 0.012), Math.sin(a1) * (r + 0.012)); }
  s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); g.rotateX(Math.PI / 2); return g; }

type Lift = { set: (h: number, under: boolean) => void; h: number };
/** two-post clear-floor lift centred at (X, bz) along the bay (car along x), columns at bz +- 1.62 */
function buildLift(K: Kit, root: THREE.Group, X: number, bz: number, paint: THREE.Material): Lift {
  const dark = M("#2b2e33", 0.5, 0.6), steel = M("#9ea4ab", 0.35, 0.85), chrome = M("#e3e6ea", 0.12, 1, 1.2), rubber = M("#151516", 0.92, 0, 0.3), yel = M("#e9b81a", 0.5, 0.1), hose = M("#121214", 0.6, 0, 0.5);
  const CH = 4.05, colG = columnGeo(CH);
  const decal = new THREE.MeshStandardMaterial({ map: liftDecal(), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), warn = new THREE.MeshStandardMaterial({ map: warnDecal(), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const sz of [1, -1]) {
    const cz = bz + sz * 1.62;
    K.add(colG, paint, X, FY + 0.025, cz, 0, sz > 0 ? 0 : Math.PI, 0);                         // opening faces the car
    K.box(0.5, 0.025, 0.46, steel, X, FY + 0.0125, cz, 0, 0.004);                               // base plate
    for (const [dx, dz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18], [0, -0.19], [0, 0.19]]) { K.cyl(0.02, 0.02, 0.022, steel, X + dx, FY + 0.036, cz + dz, 0, 0, 6); K.cyl(0.009, 0.009, 0.04, steel, X + dx, FY + 0.05, cz + dz, 0, 0, 8); }
    K.box(0.32, 0.02, 0.3, paint, X, FY + CH + 0.035, cz, 0, 0.004);                              // top cap
    K.add(new THREE.PlaneGeometry(0.11, 0.75), decal, X - 0.152, 2.4, cz, 0, -Math.PI / 2, 0, false);   // brand on the street-facing side
    K.add(new THREE.PlaneGeometry(0.12, 0.15), warn, X - 0.152, 1.45, cz, 0, -Math.PI / 2, 0, false);
    // foam door guard on the column edge facing the car
    K.box(0.04, 0.9, 0.03, yel, X - 0.13, 1.05, cz - sz * 0.15, 0, 0.01);
    // safety-lock release cable along the column
    K.rod(new THREE.Vector3(X + 0.16, FY + 0.4, cz), new THREE.Vector3(X + 0.16, FY + CH, cz), 0.004, steel, 6);
  }
  // overhead beam, shut-off bar, hose + cables
  const top = FY + CH + 0.05; K.box(0.14, 0.2, 3.5, paint, X, top + 0.1, bz, 0, 0.01);
  for (const sz of [1, -1]) K.box(0.2, 0.32, 0.12, paint, X, top + 0.05, bz + sz * 1.62, 0, 0.01);
  K.cyl(0.03, 0.03, 2.9, yel, X - 0.02, top - 0.12, bz, Math.PI / 2, 0, 14); K.box(0.08, 0.12, 0.1, dark, X - 0.02, top - 0.05, bz + 1.38, 0, 0.01);
  K.tube([new THREE.Vector3(X + 0.1, 1.2, bz + 1.62 + 0.15), new THREE.Vector3(X + 0.13, 2.6, bz + 1.62 + 0.16), new THREE.Vector3(X + 0.1, top + 0.15, bz + 1.6), new THREE.Vector3(X + 0.08, top + 0.24, bz + 0.6), new THREE.Vector3(X + 0.08, top + 0.24, bz - 0.8), new THREE.Vector3(X + 0.1, top + 0.15, bz - 1.6), new THREE.Vector3(X + 0.12, top - 0.6, bz - 1.62)], 0.014, hose, 64, 8);
  for (const off of [-0.04, 0.04]) K.rod(new THREE.Vector3(X + off, top + 0.22, bz - 1.55), new THREE.Vector3(X + off, top + 0.22, bz + 1.55), 0.004, steel, 6);
  // power unit on the bay-wall column, street side: motor, pump block, reservoir, lever, electric box
  { const cz = bz + 1.62, px = X - 0.25; K.box(0.06, 0.5, 0.22, dark, px + 0.06, 1.25, cz, 0, 0.005);
    K.cyl(0.085, 0.085, 0.34, M("#2a5a9a", 0.4, 0.4), px - 0.04, 1.62, cz, 0, 0, 24); K.cyl(0.07, 0.07, 0.04, dark, px - 0.04, 1.81, cz, 0, 0, 20);
    K.box(0.12, 0.12, 0.14, M("#8d939a", 0.35, 0.8), px - 0.04, 1.39, cz, 0, 0.01);
    K.box(0.15, 0.3, 0.13, M("#e9e6dc", 0.35, 0, 0.6), px - 0.05, 1.12, cz, 0, 0.02); K.box(0.152, 0.17, 0.132, M("#c8a14a", 0.3, 0, 0.6), px - 0.05, 1.04, cz, 0, 0.015);   // HDPE tank with oil showing
    K.rod(new THREE.Vector3(px - 0.1, 1.42, cz + 0.05), new THREE.Vector3(px - 0.22, 1.52, cz + 0.08), 0.008, chrome); K.add(new THREE.SphereGeometry(0.02, 12, 8), M("#c0161e", 0.4), px - 0.22, 1.52, cz + 0.08);
    K.box(0.07, 0.18, 0.14, M("#d8d9d5", 0.5), px + 0.01, 1.95, cz + 0.02, 0, 0.008); K.cyl(0.014, 0.014, 0.02, M("#2f8a3a", 0.4), px - 0.03, 1.97, cz + 0.02, 0, Math.PI / 2, 12); K.cyl(0.014, 0.014, 0.02, M("#c0161e", 0.4), px - 0.03, 1.92, cz + 0.02, 0, Math.PI / 2, 12);
    K.tube([new THREE.Vector3(px + 0.01, 2.04, cz + 0.02), new THREE.Vector3(px + 0.02, 2.6, cz + 0.06), new THREE.Vector3(px + 0.06, 3.6, cz + 0.1), new THREE.Vector3(px + 0.1, top + 0.2, cz + 0.12)], 0.009, M("#1a1a1a", 0.6), 32, 6); }
  // moving parts: carriage + 2 swing arms per column
  const carr: { g: THREE.Group; arms: { piv: THREE.Group; ext: THREE.Object3D; pad: THREE.Object3D }[]; sz: number }[] = [];
  for (const sz of [1, -1]) {
    const g = new THREE.Group(); root.add(g); const cz = bz + sz * 1.62;
    const blk = new THREE.Mesh(rbox(0.2, 0.62, 0.16, 0.01), paint); blk.position.set(0, 0.29, -sz * 0.16); g.add(blk);
    const slide = new THREE.Mesh(rbox(0.14, 0.7, 0.2, 0.006), dark); slide.position.set(0, 0.33, 0); g.add(slide);
    const arms: { piv: THREE.Group; ext: THREE.Object3D; pad: THREE.Object3D }[] = [];
    for (const sx of [1, -1]) {
      const piv = new THREE.Group(); piv.position.set(sx * 0.13, 0.03, -sz * 0.24); g.add(piv);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 16), steel); pin.position.y = 0.0; piv.add(pin);
      const gear = new THREE.Mesh(gearGeo(0.085), steel); gear.position.y = 0.068; piv.add(gear);
      const outer = new THREE.Mesh(rbox(0.82, 0.1, 0.11, 0.012), paint); outer.position.set(0.41, 0, 0); piv.add(outer);
      const ext = new THREE.Group(); piv.add(ext);
      const inner = new THREE.Mesh(rbox(0.8, 0.075, 0.085, 0.01), M("#33373d", 0.45, 0.6)); inner.position.set(0.4, 0, 0); ext.add(inner);
      const pad = new THREE.Group(); ext.add(pad);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.04, 24), dark); cup.position.y = 0.055; pad.add(cup);
      const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 16), chrome); scr.position.y = 0.09; pad.add(scr);
      const rub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.032, 24), rubber); rub.position.y = 0.128; pad.add(rub);
      arms.push({ piv, ext, pad });
    }
    g.position.set(X, 0, cz); g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; o.userData.noInk = true; });
    carr.push({ g, arms, sz });
  }
  const L: Lift = { h: FY, set: (h, under) => {
    L.h = h; for (const c of carr) { c.g.position.y = h - 0.03;
      c.arms.forEach((a, i) => { const sx = i === 0 ? 1 : -1;
        // pad target in carriage space: under a car's pick-up points (x +-1.05, z +-0.72 from the lift centre) or folded along the bay
        const tx = under ? sx * 1.05 : sx * 1.0, tz = under ? -c.sz * 0.9 : -c.sz * 0.24;
        const dx = tx - a.piv.position.x, dz = tz - a.piv.position.z, d = Math.hypot(dx, dz);
        a.piv.rotation.y = Math.atan2(-dz, dx); a.ext.position.x = Math.max(0.02, Math.min(0.75, d - 0.78)); a.pad.position.x = 0.78; }); } } };
  return L;
}

/** a roller tool cabinet with real drawers, handles, side handle, casters and a top chest */
function rollerCabinet(K: Kit, x: number, z: number, ry: number, w: number, h: number, d: number, col: THREE.Material) {
  const g = new THREE.Group(); const k2 = new Kit(); const steel = M("#c9cdd2", 0.25, 0.9, 1.0), dark = M("#1d1e21", 0.6, 0.3), rubber = M("#141414", 0.9);
  const y0 = 0.13; k2.box(w, h, d, col, 0, y0 + h / 2, 0, 0, 0.012);
  const rows = [0.07, 0.07, 0.07, 0.09, 0.09, 0.12, 0.15, 0.2], tot = rows.reduce((a, b) => a + b, 0), sc = (h - 0.06) / tot; let y = y0 + h - 0.03;
  for (const rh of rows) { const hh = rh * sc; y -= hh; k2.box(w - 0.05, hh - 0.012, 0.02, col, 0, y + hh / 2, d / 2 + 0.006, 0, 0.004);
    k2.box(w - 0.12, 0.016, 0.022, steel, 0, y + hh - 0.024, d / 2 + 0.024, 0, 0.006); k2.box(w - 0.12, 0.006, 0.004, dark, 0, y + hh - 0.012, d / 2 + 0.017, 0, 0); }
  k2.box(w + 0.02, 0.02, d + 0.02, dark, 0, y0 + h + 0.01, 0, 0, 0.006);   // rubber top mat
  for (const sx of [-1, 1]) { k2.rod(new THREE.Vector3(sx * (w / 2 + 0.05), y0 + h - 0.12, -d / 2 + 0.08), new THREE.Vector3(sx * (w / 2 + 0.05), y0 + h - 0.12, d / 2 - 0.08), 0.012, steel);
    for (const sz of [-1, 1]) { k2.box(0.06, 0.02, 0.02, steel, sx * (w / 2 + 0.025), y0 + h - 0.12, sz * (d / 2 - 0.08), 0, 0.004); } }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k2.box(0.08, 0.02, 0.08, steel, sx * (w / 2 - 0.07), y0 - 0.01, sz * (d / 2 - 0.07), 0, 0.004); k2.box(0.03, 0.05, 0.06, steel, sx * (w / 2 - 0.07), y0 - 0.045, sz * (d / 2 - 0.07), 0, 0.004);
    k2.add(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 18), rubber, sx * (w / 2 - 0.07), 0.05 + FY - 0.06, sz * (d / 2 - 0.07), 0, 0, Math.PI / 2); }
  const m = k2.merged(); g.add(m); g.position.set(x, FY - 0.0, z); g.rotation.y = ry; K.S.add(g);
  return g;
}

/** fluorescent twin-tube fixture hung on chains; returns the tube meshes (emissive) for setLights */
function tubeFixture(K: Kit, x: number, y: number, z: number, ceil: number, tubeM: THREE.Material, alongX = true) {
  const hous = M("#e9e9e4", 0.45, 0.1), dark = M("#3a3c40", 0.5, 0.6), chainM = M("#8a8f95", 0.4, 0.8);
  const ry = alongX ? 0 : Math.PI / 2, L = 1.3;
  const o = K.box(L, 0.05, 0.2, hous, x, y + 0.04, z, ry, 0.008);
  const cr = Math.cos(ry), sr = Math.sin(ry), at = (u: number, w: number) => [x + u * cr + w * sr, z - u * sr + w * cr] as [number, number];
  for (const w of [-0.11, 0.11]) { const [a, b] = at(0, w); const r = K.box(L, 0.05, 0.02, hous, a, y + 0.005, b, ry, 0.004); r.rotation.x = w > 0 ? 0.6 : -0.6; }
  for (const w of [-0.045, 0.045]) { const [a, b] = at(0, w); K.add(new THREE.CylinderGeometry(0.014, 0.014, L - 0.08, 12), tubeM, a, y - 0.005, b, 0, ry, Math.PI / 2, false); }
  for (const u of [-L / 2 + 0.02, L / 2 - 0.02]) { const [a, b] = at(u, 0); K.box(0.03, 0.05, 0.16, dark, a, y + 0.0, b, ry, 0.004); }
  // chains: alternating links down from the ceiling
  for (const u of [-0.5, 0.5]) { const [a, b] = at(u, 0); for (let yy = y + 0.08, i = 0; yy < ceil; yy += 0.045, i++) K.add(new THREE.TorusGeometry(0.012, 0.0028, 4, 8), chainM, a, yy, b, 0, i % 2 ? ry : ry + Math.PI / 2, 0, false); }
  return o;
}

export type GarageSpots = {
  /** stand marks [x, y, z] */ ronCounter: THREE.Vector3; daleCounter: THREE.Vector3; counterTop: THREE.Vector3; register: THREE.Vector3;
  stool1: THREE.Vector3; stool2: THREE.Vector3; thermostat: THREE.Vector3; clock: THREE.Vector3; corkBoard: THREE.Vector3; bay1: THREE.Vector3; bay2: THREE.Vector3; bench: THREE.Vector3;
};
export type GarageInterior = { group: THREE.Group; lift: [number, number, number][]; setLift: (i: number, h: number, under?: boolean) => void; setDrawer: (k: number) => void;
  setClock: (hours: number) => void; setLights: (level: number) => void; lights: THREE.PointLight[]; spots: GarageSpots; clockObj: THREE.Object3D };

/** Build the workshop interior. gx = world x of the street face of the front wall, gz = centre along z. */
export function garageInterior(gx: number, gz: number, GW: number, GH: number, GD: number): GarageInterior {
  const root = new THREE.Group(); root.name = "garageInterior";
  const K = new Kit();
  const XI = gx + 0.6, XB = gx + GD - 0.2, ZN = gz + GW / 2 - 0.2, ZS = gz - GW / 2 + 0.2, HC = GH - 0.16, bz1 = gz + 4.3, bz2 = gz - 4.3, LX = gx + 6.2;
  const steel = M("#b7bdc3", 0.38, 0.85, 0.9), darkSt = M("#2e3136", 0.5, 0.6), galv = M("#a9b0b6", 0.42, 0.8, 0.8), rubber = M("#18181a", 0.88, 0, 0.35), red = M("#a3151b", 0.38, 0.35, 0.9), yel = M("#e9b81a", 0.5, 0.1), black = M("#18191b", 0.5, 0.4);
  const blackIron = M("#26282b", 0.55, 0.7), copperish = M("#3a3d41", 0.4, 0.6);

  // ---------------- shell lining: floor, painted block walls with dado + stripe, roof deck on I-beams ----------------
  const floorM = phMat("concrete_floor_worn_001", 3.2, { color: "#c4c3be", rough: 0.6, env: 0.6 });
  K.add(wplane(XB - gx, ZN - ZS), floorM, (gx + XB) / 2, FY, gz, -Math.PI / 2, 0, 0, false);
  const upper = paintOver("concrete_block_wall", 2.0, "#b3b7b5", 0.85, 1.2), lower = paintOver("concrete_block_wall", 2.0, "#465462", 0.7, 1.2), stripe = M("#b3141c", 0.55);
  const DADO = 1.25;
  const wall = (w: number, cx: number, cz: number, ry: number, y0 = 0, y1 = HC) => {   // a wall face of width w centred at (cx, cz), facing ry
    if (y0 < DADO) K.add(wplane(w, DADO - y0), lower, cx, (y0 + DADO) / 2, cz, 0, ry, 0, false);
    K.add(wplane(w, y1 - Math.max(DADO, y0)), upper, cx, (Math.max(DADO, y0) + y1) / 2, cz, 0, ry, 0, false);
    if (y0 < DADO) { const s = K.add(new THREE.PlaneGeometry(w, 0.08), stripe, cx, DADO + 0.02, cz, 0, ry, 0, false); s.position.add(new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)).multiplyScalar(0.003)); } };
  const WO = 0.012;   // lining sits just proud of the masonry shell (wgarageFront) so the two never z-fight
  wall(XB - XI, (XI + XB) / 2, ZN - WO, Math.PI); wall(XB - XI, (XI + XB) / 2, ZS + WO, 0); wall(ZN - ZS, XB - WO, gz, -Math.PI / 2);
  // inside of the front wall: the three piers + the header over the doors
  for (const [z0, z1] of [[ZS, bz2 - 3.45], [bz2 + 3.45, bz1 - 3.45], [bz1 + 3.45, ZN]] as [number, number][]) wall(z1 - z0, XI + WO, (z0 + z1) / 2, Math.PI / 2);
  K.add(wplane(ZN - ZS, HC - 4.6), upper, XI + WO, (4.6 + HC) / 2, gz, 0, Math.PI / 2, 0, false);
  // skirting: a dark rubber cove base
  for (const [w, cx, cz, ry] of [[XB - XI, (XI + XB) / 2, ZN - 0.018, Math.PI], [XB - XI, (XI + XB) / 2, ZS + 0.018, 0], [ZN - ZS, XB - 0.018, gz, -Math.PI / 2]] as [number, number, number, number][]) K.add(new THREE.PlaneGeometry(w, 0.1), M("#202124", 0.7), cx, FY + 0.05, cz, 0, ry, 0, false);
  // roof deck (box-profile steel, galvanised) + I-beams across the span + purlins
  const deck = new THREE.MeshStandardMaterial({ color: "#c3c8cc", roughness: 0.5, metalness: 0.6, normalMap: phMat("box_profile_metal_sheet", 2.4).normalMap, envMapIntensity: 0.6 }); deck.userData.noInk = true;
  K.add(wplane(XB - XI + 0.6, ZN - ZS), deck, (XI + XB) / 2, HC, gz, Math.PI / 2, 0, 0, false);
  const ibeam = (x: number) => { K.box(0.16, 0.014, ZN - ZS, darkSt, x, HC - 0.38, gz, 0, 0.002); K.box(0.16, 0.014, ZN - ZS, darkSt, x, HC - 0.03, gz, 0, 0.002); K.box(0.01, 0.34, ZN - ZS, darkSt, x, HC - 0.205, gz, 0, 0); };
  for (let x = XI + 1.6; x < XB - 0.5; x += 3.2) ibeam(x);
  for (let z = ZS + 1.2; z < ZN - 0.5; z += 1.55) K.box(XB - XI, 0.12, 0.05, galv, (XI + XB) / 2, HC - 0.08, z, 0, 0.004);
  // cable tray + conduit along the ceiling
  K.box(XB - XI - 1, 0.05, 0.22, galv, (XI + XB) / 2, HC - 0.5, gz + 0.2, 0, 0.004);

  // ---------------- floor paint, joints, stains, drains ----------------
  const paintM = new THREE.MeshStandardMaterial({ map: floorPaint(), transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); paintM.userData.noInk = true;
  for (const bz of [bz1, bz2]) for (const s of [-1, 1]) K.add(new THREE.PlaneGeometry(XB - XI - 4.2, 0.11), paintM, XI + 1.2 + (XB - XI - 4.2) / 2, FY + 0.002, bz + s * 3.05, -Math.PI / 2, 0, 0, false);
  const jointM = new THREE.MeshStandardMaterial({ color: "#3a3936", roughness: 0.9, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  for (let x = XI + 4.4; x < XB; x += 4.4) K.add(new THREE.PlaneGeometry(0.008, ZN - ZS), jointM, x, FY + 0.001, gz, -Math.PI / 2, 0, 0, false);
  K.add(new THREE.PlaneGeometry(XB - XI, 0.008), jointM, (XI + XB) / 2, FY + 0.001, gz, -Math.PI / 2, 0, 0, false);
  const stains = [0, 1, 2].map((k) => { const m = new THREE.MeshStandardMaterial({ map: stainTex(k), transparent: true, roughness: 0.42, metalness: 0.0, envMapIntensity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); m.userData.noInk = true; return m; });
  for (const [x, z, s, k, r] of [[LX + 0.5, bz1 + 0.2, 1.9, 0, 0.4], [LX - 1.2, bz1 - 0.5, 1.1, 1, 1.9], [LX + 0.9, bz2 - 0.3, 1.6, 2, 2.6], [LX - 1.6, bz2 + 0.6, 0.9, 0, 4.1],
    [XB - 1.4, bz1 - 3.0, 1.2, 1, 0.3], [XB - 1.1, gz - 0.2, 0.8, 2, 1.2], [XI + 2.1, bz2 + 1.4, 0.7, 1, 5.2], [XI + 3.2, bz1 - 1.3, 0.6, 2, 3.3], [XB - 2.8, bz2 - 3.7, 1.0, 0, 2.2]] as number[][])
    K.add(new THREE.PlaneGeometry(s, s), stains[k], x, FY + 0.003, z, -Math.PI / 2, 0, r, false);
  const scuffM = new THREE.MeshStandardMaterial({ map: scuffTex(), transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const bz of [bz1, bz2]) for (const s of [-0.8, 0.8]) K.add(new THREE.PlaneGeometry(5.0, 0.5), scuffM, XI + 2.6, FY + 0.0025, bz + s, -Math.PI / 2, 0, (s > 0 ? 0.02 : -0.03), false);
  // tracked-in street grit: salt-white tread marks from the door, fading inward, and a trail of dusty boot prints to the counter
  { const tr = [0, 1].map((k) => { const m = new THREE.MeshStandardMaterial({ map: treadTex(k), transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); m.userData.noInk = true; return m; });
    for (const bz of [bz1, bz2]) for (const [s, k] of [[-0.82, 0], [0.82, 1]] as [number, number][]) K.add(new THREE.PlaneGeometry(4.2, 0.24), tr[k], XI + 2.0, FY + 0.0035, bz + s + (bz === bz1 ? 0.04 : -0.03), -Math.PI / 2, 0, s > 0 ? 0.015 : -0.01, false);
    const bm = new THREE.MeshStandardMaterial({ map: bootTex(), transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); bm.userData.noInk = true;
    for (let i = 0; i < 9; i++) { const t = i / 8, x = XI + 0.15 + t * 1.2 + (i % 2) * 0.08, z = bz2 + 2.2 - t * 3.9 + (i % 2 ? 0.13 : -0.13), op = 1 - t * 0.8;
      const mm = bm.clone(); mm.opacity = op; K.add(new THREE.PlaneGeometry(0.12, 0.29), mm, x, FY + 0.004, z, -Math.PI / 2, 0, -0.3 + (i % 2 ? 0.08 : -0.08), false); } }
  for (const bz of [bz1, bz2]) { K.cyl(0.16, 0.16, 0.006, darkSt, LX + 2.3, FY + 0.002, bz, 0, 0, 24); for (let k = -3; k <= 3; k++) K.box(0.22 - Math.abs(k) * 0.02, 0.004, 0.012, M("#111", 0.8), LX + 2.3, FY + 0.006, bz + k * 0.04, 0, 0); }

  // ---------------- lifts ----------------
  const liftPaint = M("#1e4d93", 0.42, 0.3, 0.9);
  const lifts = [buildLift(K, root, LX, bz1, liftPaint), buildLift(K, root, LX, bz2, liftPaint)];
  lifts[0].set(1.45, true); lifts[1].set(FY, false);

  // ---------------- tyre rack on the bay-1 wall ----------------
  { const z0 = ZN, rx0 = XI + 2.6, rx1 = XB - 1.4, n = Math.round((rx1 - rx0) / 1.5), dx = (rx1 - rx0) / n;
    const upr = M("#b4bbc1", 0.4, 0.85, 0.9), bars = [0.26, 1.08, 1.9];
    for (let i = 0; i <= n; i++) { const x = rx0 + i * dx; K.box(0.06, 2.55, 0.05, upr, x, FY + 1.275, z0 - 0.06, 0, 0.004); K.box(0.06, 2.55, 0.05, upr, x, FY + 1.275, z0 - 0.66, 0, 0.004);
      K.box(0.12, 0.012, 0.16, upr, x, FY + 0.006, z0 - 0.06, 0, 0.002); K.box(0.12, 0.012, 0.16, upr, x, FY + 0.006, z0 - 0.66, 0, 0.002);
      for (let k = 0; k < 9; k++) K.box(0.03, 0.03, 0.6, upr, x, FY + 0.15 + k * 0.28, z0 - 0.36, 0, 0.003); }   // cross bracing rungs
    for (const by of bars) for (const dz of [-0.2, -0.52]) K.cyl(0.022, 0.022, rx1 - rx0 + 0.1, upr, (rx0 + rx1) / 2, FY + by, z0 + dz, 0, Math.PI / 2, 12);
    if (TYRE.geo && TYRE.mat) {
      const mats: THREE.Matrix4[] = [], lab: THREE.Matrix4[] = [], r = rnd(17), q = new THREE.Quaternion(), e = new THREE.Euler();
      bars.forEach((by, lv) => { let x = rx0 + 0.15; while (x < rx1 - 0.1) { if (r() < (lv === 2 ? 0.14 : 0.06)) { x += 0.2 + r() * 0.5; continue; }
        const lean = (r() - 0.5) * 0.12; e.set(0, Math.PI / 2, lean); q.setFromEuler(e); const cy = FY + by + 0.255 + 0.035;
        mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, cy, z0 - 0.36), q, new THREE.Vector3(1, 1, 1)));
        if (r() < 0.8) lab.push(new THREE.Matrix4().compose(new THREE.Vector3(x + lean * 0.3, cy + (r() - 0.5) * 0.1, z0 - 0.36 - 0.302), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, (r() - 0.5) * 0.3)), new THREE.Vector3(1, 1, 1)));
        x += 0.178 + r() * 0.01; } });
      const tm = (TYRE.mat as THREE.MeshStandardMaterial).clone(); tm.color.set("#8a8a8a"); tm.userData.noInk = true;
      const im = new THREE.InstancedMesh(TYRE.geo, tm, mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; im.userData.noInk = true; root.add(im);
      const lm = new THREE.MeshStandardMaterial({ map: labelTex(), roughness: 0.6 }); lm.userData.noInk = true;
      const li = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.14), lm, lab.length); lab.forEach((m, i) => li.setMatrixAt(i, m)); li.receiveShadow = true; li.userData.noInk = true; root.add(li);
      // a stack of take-offs on the floor by the rack end, and two wheels leaning on the wall
      const sm: THREE.Matrix4[] = []; for (let k = 0; k < 5; k++) sm.push(new THREE.Matrix4().compose(new THREE.Vector3(XB - 0.85 + (k % 2) * 0.02, FY + 0.083 + k * 0.166, ZN - 0.55), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, k)), new THREE.Vector3(1, 1, 1)));
      for (let k = 0; k < 3; k++) sm.push(new THREE.Matrix4().compose(new THREE.Vector3(XB - 0.6, FY + 0.083 + k * 0.166, ZN - 1.25), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, k * 2)), new THREE.Vector3(1, 1, 1)));
      const om = (TYRE.mat as THREE.MeshStandardMaterial).clone(); om.userData.noInk = true; const st = new THREE.InstancedMesh(TYRE.geo, om, sm.length); sm.forEach((m, i) => st.setMatrixAt(i, m)); st.castShadow = st.receiveShadow = true; st.userData.noInk = true; root.add(st);
    }
    const post = new THREE.MeshStandardMaterial({ map: posterTex("tires", "TIRES", "ALL SIZES IN STOCK", "#13294b"), roughness: 0.6 });
    K.add(new THREE.PlaneGeometry(0.9, 1.23), post, rx0 + 1.5, 3.55, ZN - 0.022, 0, Math.PI, 0, false);
    const post2 = new THREE.MeshStandardMaterial({ map: posterTex("psi", "AIR", "CHECK YOUR PSI", "#b3141c"), roughness: 0.6 });
    K.add(new THREE.PlaneGeometry(0.9, 1.23), post2, rx0 + 5.2, 3.55, ZN - 0.022, 0, Math.PI, 0, false);
  }

  // ---------------- back wall: workbench + pegboard + tools, chests, shelving ----------------
  const benchZ0 = bz1 - 3.3, benchZ1 = bz1 + 1.3, bzc = (benchZ0 + benchZ1) / 2, bL = benchZ1 - benchZ0, bx = XB - 0.38;
  { const top = phMat("oak_veneer_01", 1.2, { color: "#d8b88e", rough: 0.6 }); K.box(0.76, 0.06, bL, top, bx, FY + 0.9, bzc, 0, 0.008);
    for (const dz of [-bL / 2 + 0.05, -0.0, bL / 2 - 0.05]) for (const dx of [-0.32, 0.32]) K.box(0.05, 0.87, 0.05, darkSt, bx + dx, FY + 0.435, bzc + dz, 0, 0.004);
    for (const dx of [-0.32, 0.32]) K.box(0.05, 0.05, bL - 0.1, darkSt, bx + dx, FY + 0.84, bzc, 0, 0.004);
    K.box(0.68, 0.025, bL - 0.1, M("#6f757c", 0.45, 0.7), bx, FY + 0.22, bzc, 0, 0.004);                                     // lower shelf
    // a three-drawer unit under the right end
    K.box(0.66, 0.6, 0.6, darkSt, bx, FY + 0.56, benchZ1 - 0.4, 0, 0.008);
    for (let k = 0; k < 3; k++) { K.box(0.02, 0.17, 0.54, M("#3c4046", 0.4, 0.6), bx - 0.335, FY + 0.36 + k * 0.19, benchZ1 - 0.4, 0, 0.004); K.box(0.02, 0.02, 0.3, steel, bx - 0.355, FY + 0.41 + k * 0.19, benchZ1 - 0.4, 0, 0.006); }
    // pegboard with a wooden frame + a shelf above it
    const peg = new THREE.MeshStandardMaterial({ map: pegTex(), bumpMap: pegTex(), bumpScale: 2, roughness: 0.85 }); peg.userData.noInk = true;
    K.add(new THREE.PlaneGeometry(bL - 0.2, 1.25), peg, XB - 0.02, FY + 1.62, bzc, 0, -Math.PI / 2, 0, false);
    const frame = M("#7a5a36", 0.7); for (const y of [FY + 0.98, FY + 2.26]) K.box(0.03, 0.05, bL - 0.14, frame, XB - 0.03, y, bzc, 0, 0.004);
    for (const s of [-1, 1]) K.box(0.03, 1.33, 0.05, frame, XB - 0.03, FY + 1.62, bzc + s * (bL / 2 - 0.09), 0, 0.004);
    K.box(0.28, 0.025, bL - 0.4, M("#5a4632", 0.75), XB - 0.15, FY + 2.42, bzc, 0, 0.004); for (const dz of [-1.6, 0, 1.6]) K.box(0.24, 0.02, 0.02, darkSt, XB - 0.13, FY + 2.36, bzc + dz, 0, 0.002);
    // hooks + tools on the board (real Poly Haven tools hung flat against the board)
    // hang a tool flat on the board: `long` = the model axis that hangs vertical (or runs along the wall with horiz), `thin` = the axis that points off the board
    const AX: Record<string, THREE.Vector3> = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
    const hang = (name: string, z: number, y: number, o: { long: string; thin: string; s?: number; horiz?: boolean; flip?: boolean } ) => {
      const L = (o.horiz ? AX.z : AX.y).clone().multiplyScalar(o.flip ? -1 : 1), T = new THREE.Vector3(-1, 0, 0), Th = new THREE.Vector3().crossVectors(L, T);
      const img: Record<string, THREE.Vector3> = {}; img[o.long] = L; img[o.thin] = T; const third = ["x", "y", "z"].find((k) => k !== o.long && k !== o.thin)!;
      // keep it right-handed: image(third) must equal image(next) x image(next2)
      const order = ["x", "y", "z"], i3 = order.indexOf(third), a = order[(i3 + 1) % 3], b = order[(i3 + 2) % 3]; img[third] = new THREE.Vector3().crossVectors(img[a], img[b]); void Th;
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(img.x, img.y, img.z));
      const t = phAt(root, name, XB - 0.04, y, z, { s: o.s, q, anchor: "center" }); const bb = visBox(t); t.position.x -= bb.max.x - (XB - 0.022);
      K.rod(new THREE.Vector3(XB - 0.02, bb.max.y - 0.02, z), new THREE.Vector3(XB - 0.075, bb.max.y - 0.005, z), 0.003, steel, 6); return t; };
    // a graded set of combination wrenches, then the big ones, pliers, hammers, saws, screwdrivers
    for (let k = 0; k < 9; k++) hang("combination_wrench", benchZ0 + 0.45 + k * 0.075, FY + 1.92 - k * 0.012, { long: "z", thin: "y", s: 0.6 + k * 0.07 });
    hang("adjustable_wrench", benchZ0 + 1.27, FY + 1.92, { long: "y", thin: "z" }); hang("adjustable_wrench", benchZ0 + 1.38, FY + 1.95, { long: "y", thin: "z", s: 0.8 });
    hang("pipe_wrench", benchZ0 + 1.56, FY + 1.82, { long: "y", thin: "z" });
    hang("cross_pein_hammer", benchZ0 + 1.78, FY + 1.85, { long: "y", thin: "z" });
    hang("bolt_cutters_01", benchZ0 + 2.05, FY + 1.62, { long: "y", thin: "z" });
    hang("crowbar_01", benchZ0 + 2.3, FY + 1.66, { long: "y", thin: "x" });
    hang("pliers", benchZ0 + 2.5, FY + 1.98, { long: "y", thin: "z" }); hang("pliers", benchZ0 + 2.6, FY + 1.98, { long: "y", thin: "z", s: 0.85 });
    hang("tongue_groove_pliers", benchZ0 + 2.76, FY + 1.95, { long: "z", thin: "y" });
    hang("rusted_hacksaw", benchZ0 + 3.2, FY + 2.02, { long: "x", thin: "z", horiz: true });
    hang("ratchet_wrench", benchZ0 + 3.55, FY + 1.9, { long: "y", thin: "x" }); hang("ratchet_wrench", benchZ0 + 3.66, FY + 1.9, { long: "y", thin: "x", s: 0.8 });
    hang("screwdrivers_02", benchZ0 + 3.92, FY + 1.9, { long: "z", thin: "y" });
    for (let k = 0; k < 5; k++) hang("combination_wrench", benchZ0 + 0.5 + k * 0.12, FY + 1.4, { long: "z", thin: "y", s: 1.05 + k * 0.06 });
    hang("rusted_hacksaw", benchZ0 + 3.2, FY + 1.55, { long: "x", thin: "z", horiz: true, s: 0.9 });
    phAt(root, "sledgehammer_01", bx - 0.3, FY, benchZ0 - 0.25, { rx: -0.12, ry: Math.PI / 2 });
    // on the bench
    phAt(root, "bench_vice_01", bx - 0.22, FY + 0.93, benchZ0 + 0.35, { ry: -Math.PI / 2 });
    phAt(root, "metal_toolbox", bx + 0.05, FY + 0.93, benchZ0 + 1.25, { ry: -Math.PI / 2 + 0.15 });
    phAt(root, "retro_multimeter", bx + 0.12, FY + 0.93, bzc + 0.55, { ry: -Math.PI / 2 - 0.3 });
    phAt(root, "Drill_01", bx - 0.12, FY + 0.93, bzc + 0.15, { ry: 0.6 });
    phAt(root, "measuring_tape_01", bx - 0.2, FY + 0.93, bzc - 0.25, { ry: 1.2 });
    phAt(root, "small_oil_can_01", bx + 0.2, FY + 0.93, bzc + 1.1, { ry: -2 });
    phAt(root, "lubricant_spray", bx + 0.22, FY + 0.93, bzc + 1.35, {});
    phAt(root, "can_rusted", bx + 0.05, FY + 0.93, bzc + 1.6, {});
    for (let k = 0; k < 6; k++) phAt(root, k % 2 ? "oil_tin" : "multi_cleaner_bottle", XB - 0.16, FY + 2.435, benchZ0 + 0.55 + k * 0.22 + (k > 2 ? 1.6 : 0), { ry: -Math.PI / 2 + (k % 3) * 0.2 });
    phAt(root, "spray_paint_bottles", XB - 0.16, FY + 2.435, bzc + 0.35, { ry: -Math.PI / 2, keep: ["spray_paint_bottles"] });
    phAt(root, "cleaner_tin_01", XB - 0.16, FY + 2.435, bzc + 0.65, {});
    phAt(root, "cardboard_box_01", bx, FY + 0.235, bzc - 1.2, { ry: 0.1 }); phAt(root, "plastic_crate_01", bx, FY + 0.235, bzc - 0.4, { ry: Math.PI / 2 });
    phAt(root, "hanging_industrial_lamp", bx - 0.1, HC - 0.02, bzc, { anchor: "base", ry: 0 }).position.y = HC - 1.35;
  }
  // red roller chests next to the bench (bay-1 side of the centre) and a small top chest
  rollerCabinet(K, XB - 0.42, gz + 0.35, -Math.PI / 2, 1.05, 0.95, 0.55, red);
  phAt(root, "metal_tool_chest", XB - 0.42, FY + 1.22, gz + 0.35, { ry: -Math.PI / 2 });
  rollerCabinet(K, XB - 0.42, gz - 0.95, -Math.PI / 2, 0.75, 0.95, 0.5, red);
  phAt(root, "tool_cart", LX - 2.1, FY, bz1 - 2.35, { ry: 0.2 });
  // drill press on its own steel stand + parts shelving on the back wall, bay 2 side
  { const sx = XB - 0.4, sz = bz2 + 2.2; K.box(0.55, 0.06, 0.6, darkSt, sx, FY + 0.82, sz, 0, 0.006); for (const [dx, dz] of [[-0.22, -0.25], [0.22, -0.25], [-0.22, 0.25], [0.22, 0.25]]) K.box(0.045, 0.82, 0.045, darkSt, sx + dx, FY + 0.41, sz + dz, 0, 0.004);
    K.box(0.5, 0.02, 0.55, M("#6f757c", 0.45, 0.7), sx, FY + 0.18, sz, 0, 0.004); phAt(root, "drill_press_01", sx, FY + 0.85, sz, { ry: -Math.PI / 2 }); phAt(root, "plastic_crate_01", sx, FY + 0.19, sz, { ry: 0.1 }); }
  for (let k = 0; k < 3; k++) { const z = bz2 - 0.2 - k * 0.62; phAt(root, "steel_frame_shelves_02", XB - 0.28, FY, z, { ry: -Math.PI / 2 });
    // brake discs, filter boxes and belts on the shelves
    for (let lv = 0; lv < 4; lv++) { const y = FY + 0.03 + lv * 0.505; if (lv === 0) { phAt(root, "cardboard_box_01", XB - 0.3, y, z, { ry: k, s: 0.85 }); continue; }
      if ((lv + k) % 3 === 0) for (let d = 0; d < 3; d++) { const disc = K.cyl(0.14, 0.14, 0.024, M("#8e8f91", 0.45, 0.85), XB - 0.3, y + 0.012 + d * 0.026, z + (d % 2) * 0.01, 0, 0, 32); disc.rotation.y = d; K.cyl(0.07, 0.07, 0.03, M("#5a5b5e", 0.5, 0.7), XB - 0.3, y + 0.02 + d * 0.026, z + (d % 2) * 0.01, 0, 0, 20); }
      else if ((lv + k) % 3 === 1) for (let b = 0; b < 4; b++) K.box(0.12, 0.16, 0.12, M(["#e8e4d8", "#2a57a5", "#e8e4d8", "#c0392b"][b], 0.75), XB - 0.36 + (b % 2) * 0.14, y + 0.08, z - 0.13 + Math.floor(b / 2) * 0.26, b * 0.2, 0.004);
      else { phAt(root, "oil_tin", XB - 0.32, y, z - 0.12, { ry: -1.5 }); phAt(root, "oil_tin", XB - 0.32, y, z + 0.06, { ry: -1.7 }); phAt(root, "cleaner_tin_01", XB - 0.3, y, z + 0.2, {}); } } }
  // belts hanging on a rail
  K.rod(new THREE.Vector3(XB - 0.06, 2.75, bz2 - 2.6), new THREE.Vector3(XB - 0.06, 2.75, bz2 - 1.6), 0.012, steel);
  for (let k = 0; k < 6; k++) K.add(new THREE.TorusGeometry(0.16 + (k % 3) * 0.04, 0.007, 4, 40), M("#18181a", 0.8), XB - 0.08, 2.75 - 0.16 - (k % 3) * 0.04, bz2 - 2.5 + k * 0.16, 0, Math.PI / 2, 0, true);

  // ---------------- bay-2 side wall (beyond the counter): compressor, air line, drums, welder, heater ----------------
  phAt(root, "old_military_compressor", XB - 1.25, FY, ZS + 0.55, { ry: Math.PI / 2 });
  // black-iron air line: up the wall from the compressor, along the ceiling, drops to a hose reel in each bay
  K.pipe([new THREE.Vector3(XB - 1.25, FY + 1.05, ZS + 0.3), new THREE.Vector3(XB - 1.25, FY + 1.3, ZS + 0.06), new THREE.Vector3(XB - 1.25, HC - 0.62, ZS + 0.06), new THREE.Vector3(XI + 2.4, HC - 0.62, ZS + 0.06)], 0.016, blackIron);
  K.pipe([new THREE.Vector3(XI + 2.4, HC - 0.62, ZS + 0.06), new THREE.Vector3(XI + 2.4, HC - 0.62, ZN - 0.06)], 0.016, blackIron);
  for (let x = XB - 1.25; x > XI + 2.4; x -= 1.6) K.box(0.03, 0.08, 0.06, darkSt, x, HC - 0.6, ZS + 0.04, 0, 0.003);
  for (const bz of [bz1, bz2]) { const rx = XI + 2.4, rz = bz + 2.6, ry = HC - 1.1;
    K.pipe([new THREE.Vector3(rx, HC - 0.62, rz), new THREE.Vector3(rx, ry + 0.25, rz)], 0.012, blackIron);
    K.cyl(0.22, 0.22, 0.03, red, rx, ry, rz - 0.07, Math.PI / 2, 0, 28); K.cyl(0.22, 0.22, 0.03, red, rx, ry, rz + 0.07, Math.PI / 2, 0, 28); K.cyl(0.13, 0.13, 0.12, M("#d8c018", 0.5), rx, ry, rz, Math.PI / 2, 0, 24);
    K.box(0.06, 0.3, 0.2, darkSt, rx, ry + 0.2, rz, 0, 0.004);
    K.tube([new THREE.Vector3(rx, ry - 0.12, rz), new THREE.Vector3(rx + 0.05, 2.4, rz + 0.05), new THREE.Vector3(rx + 0.35, 1.5, rz - 0.1), new THREE.Vector3(rx + 0.55, 1.15, rz - 0.3)], 0.012, M("#d8c018", 0.5), 40, 8);
    K.box(0.05, 0.13, 0.04, darkSt, rx + 0.56, 1.1, rz - 0.31, 0, 0.004); }
  for (const [x, z, c] of [[XB - 2.6, ZS + 0.4, "#2a57a5"], [XB - 3.2, ZS + 0.42, "#a3151b"], [XB - 2.9, ZS + 0.98, "#2a57a5"]] as [number, number, string][]) phAt(root, "Barrel_01", x, FY, z, { tint: c, ry: x * 3 });
  phAt(root, "portable_welding_cart", XB - 4.4, FY, ZS + 0.5, { ry: Math.PI / 2 + 0.2 });
  phAt(root, "propane_tank", XB - 3.75, FY, ZS + 0.3, {}); phAt(root, "metal_jerrycan", XB - 5.2, FY, ZS + 0.16, { ry: 0.1 }); phAt(root, "plastic_jerrycan", XB - 5.55, FY, ZS + 0.2, { ry: -0.2 });
  phAt(root, "hand_truck", XB - 6.1, FY, ZS + 0.18, { ry: 0.05 });
  phAt(root, "ladder_sectioned_01", XB - 6.9, FY, ZS + 0.12, { ry: 0, rx: -0.05 });
  // gas unit heater hung from the roof in the bay-2 back corner: cabinet, louvres, fan guard, gas drop, flue
  { const hx = XB - 3.0, hz = ZS + 1.0, hy = HC - 1.35, cab = M("#c9c6bc", 0.5, 0.3);
    K.box(0.7, 0.62, 0.55, cab, hx, hy, hz, 0, 0.02);
    for (let k = 0; k < 7; k++) { const l = K.box(0.66, 0.012, 0.07, M("#9fa3a6", 0.4, 0.7), hx - 0.36, hy - 0.25 + k * 0.08, hz, 0, 0.002); l.rotation.z = -0.5; l.rotation.y = Math.PI / 2; l.position.x = hx; l.position.z = hz + 0.29; }
    K.cyl(0.25, 0.25, 0.04, darkSt, hx, hy, hz - 0.29, Math.PI / 2, 0, 28); for (let k = 0; k < 5; k++) K.add(new THREE.TorusGeometry(0.05 + k * 0.045, 0.004, 4, 32), darkSt, hx, hy, hz - 0.315, 0, 0, 0, true);
    for (const sx of [-0.25, 0.25]) K.rod(new THREE.Vector3(hx + sx, hy + 0.31, hz), new THREE.Vector3(hx + sx, HC, hz), 0.008, steel, 6);
    K.cyl(0.075, 0.075, HC - hy - 0.3, M("#8d9399", 0.35, 0.85), hx + 0.15, (hy + 0.31 + HC) / 2, hz - 0.1, 0, 0, 18);
    K.pipe([new THREE.Vector3(hx - 0.2, hy + 0.2, hz - 0.2), new THREE.Vector3(hx - 0.2, hy + 0.5, hz - 0.2), new THREE.Vector3(hx - 0.2, hy + 0.5, ZS + 0.06), new THREE.Vector3(hx - 0.2, HC - 0.5, ZS + 0.06)], 0.012, M("#c9a12a", 0.5, 0.3));
    K.add(new THREE.SphereGeometry(0.012, 8, 6), glow("#ff5a2a", 3), hx + 0.2, hy - 0.2, hz + 0.28); }

  // ---------------- centre island between the lifts: tyre changer, wheel balancer, jack, drain, creeper ----------------
  { const tx = LX - 2.4, tz = gz + 0.2, cab = M("#b3141c", 0.4, 0.3, 0.9);
    // tyre changer: cabinet, turntable with jaws, tyre on it, post with mount head, bead breaker arm and pad, pedals
    K.box(0.9, 0.7, 0.75, cab, tx, FY + 0.35, tz, 0, 0.02); K.cyl(0.34, 0.34, 0.05, steel, tx - 0.06, FY + 0.73, tz, 0, 0, 32);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; K.box(0.12, 0.05, 0.05, darkSt, tx - 0.06 + Math.cos(a) * 0.24, FY + 0.78, tz + Math.sin(a) * 0.24, -a, 0.004); }
    if (TYRE.geo) { const t = new THREE.Mesh(TYRE.geo, TYRE.mat); t.position.set(tx - 0.06, FY + 0.89, tz); t.rotation.x = Math.PI / 2; t.castShadow = t.receiveShadow = true; t.userData.noInk = true; root.add(t); }
    phAt(root, "rusted_wheel_rim_02", tx - 0.06, FY + 0.89, tz, { rx: Math.PI / 2, anchor: "center" });
    K.box(0.16, 1.55, 0.16, darkSt, tx + 0.38, FY + 1.42, tz, 0, 0.01); K.box(0.62, 0.12, 0.12, darkSt, tx + 0.13, FY + 2.15, tz, 0, 0.01); K.cyl(0.03, 0.03, 0.9, chromeM(), tx - 0.1, FY + 1.7, tz, 0, 0, 14);
    K.box(0.08, 0.1, 0.1, darkSt, tx - 0.1, FY + 1.2, tz, 0, 0.01);
    K.box(0.07, 0.07, 0.75, darkSt, tx + 0.45, FY + 0.6, tz + 0.35, 0, 0.006); K.box(0.06, 0.2, 0.2, rubber, tx + 0.45, FY + 0.55, tz + 0.78, 0, 0.02);
    for (const dz of [-0.2, 0, 0.2]) K.box(0.14, 0.03, 0.08, darkSt, tx - 0.5, FY + 0.09, tz + dz, 0, 0.004);
    // wheel balancer: base, shaft, hood, display
    const bx2 = LX - 2.4, bz = gz - 1.7; K.box(0.7, 0.85, 0.55, M("#2b2e33", 0.5, 0.4), bx2, FY + 0.43, bz, 0, 0.02); K.cyl(0.03, 0.03, 0.35, steel, bx2, FY + 0.75, bz + 0.4, Math.PI / 2, 0, 14);
    K.box(0.6, 0.04, 0.4, M("#b3141c", 0.45, 0.3), bx2, FY + 1.05, bz + 0.5, 0, 0.02); K.box(0.4, 0.28, 0.06, M("#1e1f22", 0.5), bx2, FY + 1.25, bz - 0.2, 0, 0.01); K.add(new THREE.PlaneGeometry(0.34, 0.12), glow("#ff3a2a", 1.6), bx2, FY + 1.28, bz - 0.168, 0, 0, 0, false);
    // floor jack + jack stands
    const jx = LX - 1.2, jz = bz2 + 2.6; K.box(0.75, 0.1, 0.32, red, jx, FY + 0.1, jz, 0, 0.02); K.box(0.32, 0.08, 0.2, red, jx - 0.22, FY + 0.18, jz, 0, 0.01); K.cyl(0.07, 0.07, 0.03, steel, jx - 0.32, FY + 0.23, jz, 0, 0, 20);
    K.rod(new THREE.Vector3(jx + 0.35, FY + 0.18, jz), new THREE.Vector3(jx + 1.15, FY + 0.75, jz + 0.05), 0.016, darkSt); for (const s of [-1, 1]) K.cyl(0.04, 0.04, 0.04, rubber, jx + 0.3, FY + 0.05, jz + s * 0.17, Math.PI / 2, 0, 16);
    for (const dz of [0.55, 0.9]) { K.add(new THREE.ConeGeometry(0.14, 0.32, 4, 1, true), red, jx + 0.4, FY + 0.16, jz + dz, 0, Math.PI / 4, 0); K.cyl(0.022, 0.022, 0.25, steel, jx + 0.4, FY + 0.4, jz + dz, 0, 0, 10); }
    // oil drain caddy: tank on casters, funnel, tube
    const ox = LX - 3.4, oz = bz1 - 1.8; K.cyl(0.25, 0.25, 0.55, M("#d8c018", 0.45, 0.3), ox, FY + 0.38, oz, 0, 0, 24); K.add(new THREE.CylinderGeometry(0.3, 0.06, 0.18, 24, 1, true), M("#d8c018", 0.45, 0.3), ox, FY + 1.6, oz);
    K.cyl(0.02, 0.02, 0.95, darkSt, ox, FY + 1.05, oz, 0, 0, 10); for (const a of [0, 2.1, 4.2]) K.cyl(0.035, 0.035, 0.03, rubber, ox + Math.cos(a) * 0.22, FY + 0.04, oz + Math.sin(a) * 0.22, Math.PI / 2, 0, 12);
    // creeper on the floor by bay 1
    K.box(1.0, 0.04, 0.42, M("#202226", 0.6), LX + 2.4, FY + 0.09, bz1 - 2.2, 0.15, 0.015); K.box(0.26, 0.05, 0.3, red, LX + 2.0, FY + 0.12, bz1 - 2.25, 0.15, 0.02);
    for (const [dx, dz] of [[-0.42, -0.16], [0.42, -0.16], [-0.42, 0.16], [0.42, 0.16]]) K.cyl(0.03, 0.03, 0.025, rubber, LX + 2.4 + dx, FY + 0.035, bz1 - 2.2 + dz, Math.PI / 2, 0, 12);
  }

  // ---------------- the customer counter in the bay-2 doorway corner ----------------
  const cx0 = XI + 0.45, cL = 2.4, cz = ZS + 2.05, cxc = cx0 + cL / 2, CH = 1.02;
  { const top = phMat("dark_wooden_planks", 1.0, { color: "#c09872", rough: 0.45 }), body = M("#2c4a6b", 0.5, 0.2), plate = phMat("metal_plate", 0.6, { color: "#c8cdd2", rough: 0.4 });
    K.box(cL + 0.06, 0.05, 0.68, top, cxc, FY + CH - 0.025, cz, 0, 0.01);
    K.box(cL, CH - 0.05, 0.05, body, cxc, FY + (CH - 0.05) / 2, cz + 0.29, 0, 0.006);                  // customer face
    K.box(0.05, CH - 0.05, 0.62, body, cx0 + 0.025, FY + (CH - 0.05) / 2, cz, 0, 0.006);               // street end
    K.box(0.05, CH - 0.05, 0.62, body, cx0 + cL - 0.025, FY + (CH - 0.05) / 2, cz, 0, 0.006);
    K.add(new THREE.PlaneGeometry(cL - 0.04, 0.3), plate, cxc, FY + 0.16, cz + 0.317, 0, 0, 0, false);  // diamond-plate kick panel
    K.box(cL - 0.1, 0.02, 0.5, M("#5a4632", 0.7), cxc, FY + 0.45, cz - 0.04, 0, 0.004);                // under-counter shelf (Ron's side open)
    K.box(cL - 0.1, 0.02, 0.5, M("#5a4632", 0.7), cxc, FY + 0.1, cz - 0.04, 0, 0.004);
    const sign = new THREE.MeshStandardMaterial({ map: noteTex("ask", ["TIRE LIGHT ON?", "ASK RON"], "#13294b", "#ffd21a", 34), roughness: 0.6 });
    K.add(new THREE.PlaneGeometry(0.62, 0.62), sign, cxc - 0.55, FY + 0.65, cz + 0.318, 0, 0, 0, false);
    // binders + a box of invoices on the shelf, a bin
    for (let k = 0; k < 5; k++) K.box(0.06, 0.3, 0.26, M(["#2a57a5", "#1f1f22", "#b3141c", "#2a57a5", "#3d8b4f"][k], 0.6), cx0 + 0.3 + k * 0.07, FY + 0.61, cz - 0.1, 0, 0.004);
    K.cyl(0.15, 0.13, 0.36, M("#3a3d42", 0.5, 0.4), cx0 + cL - 0.35, FY + 0.18, cz - 0.55, 0, 0, 20);
  }
  const register = phAt(root, "CashRegister_01", cx0 + 1.55, FY + CH, cz - 0.05, { ry: Math.PI });
  // a slatted duckboard behind the counter (the server stands on it: dry feet, and his chest clears the counter top)
  { const wd = new THREE.MeshStandardMaterial({ color: "#7a5a3a", roughness: 0.85 }); for (let i = 0; i < 7; i++) K.box(1.4, 0.035, 0.1, wd, cx0 + 0.8, FY + 0.2, cz - 0.42 - i * 0.13, 0, 0.004);
    for (const z of [cz - 0.45, cz - 1.17]) K.box(1.4, 0.17, 0.07, wd, cx0 + 0.8, FY + 0.09, z, 0, 0.004); }
  let drawer: THREE.Object3D | undefined, drawerZ = 0; register.traverse((o) => { if (/drawer/i.test(o.name) && (o as THREE.Mesh).isMesh) { drawer = o; drawerZ = o.position.z; } });
  { const t = new THREE.MeshStandardMaterial({ map: terminalTex(), roughness: 0.4 }); const term = new THREE.Group(); const b = new THREE.Mesh(rbox(0.09, 0.03, 0.16, 0.01), M("#1c1d20", 0.4)); term.add(b);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.14), t); f.rotation.x = -Math.PI / 2; f.position.y = 0.016; term.add(f); term.position.set(cx0 + 0.75, FY + CH + 0.02, cz + 0.12); term.rotation.set(0.12, 0.3, 0); term.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); root.add(term); }
  K.cyl(0.045, 0.05, 0.012, M("#2b2e33", 0.4, 0.5), cx0 + 0.42, FY + CH + 0.006, cz + 0.18, 0, 0, 20); K.add(new THREE.SphereGeometry(0.038, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M("#d9b45a", 0.2, 1, 1.2), cx0 + 0.42, FY + CH + 0.012, cz + 0.18); K.cyl(0.005, 0.005, 0.02, M("#d9b45a", 0.2, 1), cx0 + 0.42, FY + CH + 0.058, cz + 0.18, 0, 0, 8);   // bell
  K.cyl(0.03, 0.035, 0.01, darkSt, cx0 + 2.15, FY + CH + 0.005, cz + 0.12, 0, 0, 16); K.cyl(0.0022, 0.0022, 0.14, steel, cx0 + 2.15, FY + CH + 0.075, cz + 0.12, 0, 0, 6);  // receipt spike
  for (let k = 0; k < 4; k++) K.add(new THREE.PlaneGeometry(0.075, 0.1), new THREE.MeshStandardMaterial({ map: invoiceTex(k), roughness: 0.8, side: THREE.DoubleSide }), cx0 + 2.15, FY + CH + 0.03 + k * 0.012, cz + 0.12, -Math.PI / 2, 0, k * 0.7, false);
  phAt(root, "clipboard", cx0 + 1.0, FY + CH, cz - 0.12, { ry: 0.25 }); phAt(root, "stationery_supplies", cx0 + 2.0, FY + CH, cz - 0.15, { ry: Math.PI + 0.3 });
  phAt(root, "metal_stool_01", cx0 + 0.9, FY, cz + 0.75, { ry: 0.3 }); phAt(root, "metal_stool_01", cx0 + 2.0, FY, cz - 0.75, { ry: -0.4 });
  // ---- the wall behind Ron: cork board with the boat photo, the clock, a thermostat plate, calendar, keys, switches
  const wallZ = ZS + 0.024;
  { const cb = { x: cx0 + 1.45, y: 1.78, w: 1.05, h: 0.72 }; const corkM = new THREE.MeshStandardMaterial({ map: corkTex(), bumpMap: corkTex(), bumpScale: 1.5, roughness: 0.95 });
    K.add(new THREE.PlaneGeometry(cb.w, cb.h), corkM, cb.x, cb.y, wallZ + 0.012, 0, 0, 0, false); const fr = M("#7a5a36", 0.6);
    for (const s of [-1, 1]) { K.box(cb.w + 0.08, 0.04, 0.025, fr, cb.x, cb.y + s * (cb.h / 2 + 0.02), wallZ + 0.012, 0, 0.004); K.box(0.04, cb.h, 0.025, fr, cb.x + s * (cb.w / 2 + 0.02), cb.y, wallZ + 0.012, 0, 0.004); }
    const pinned = (m: THREE.Material, w: number, h: number, x: number, y: number, rz: number, pin = "#c0161e") => { const o = K.add(new THREE.PlaneGeometry(w, h), m, x, y, wallZ + 0.026, 0, 0, rz, false); o.renderOrder = 2;
      K.add(new THREE.SphereGeometry(0.009, 10, 8), M(pin, 0.35, 0.1), x - Math.sin(rz) * h * 0.42, y + Math.cos(rz) * h * 0.42, wallZ + 0.034); return o; };
    pinned(new THREE.MeshStandardMaterial({ map: boatPhotoTex(), roughness: 0.3, envMapIntensity: 0.6 }), 0.42, 0.3, cb.x + 0.02, cb.y + 0.08, -0.05);
    pinned(new THREE.MeshStandardMaterial({ map: noteTex("fund", ["BOAT", "FUND"], "#f7e36a", "#b3141c", 64), roughness: 0.8 }), 0.13, 0.13, cb.x + 0.12, cb.y - 0.2, 0.12, "#2a57a5");
    pinned(new THREE.MeshStandardMaterial({ map: invoiceTex(5), roughness: 0.8 }), 0.16, 0.21, cb.x - 0.36, cb.y + 0.1, 0.08, "#2f8a3a");
    pinned(new THREE.MeshStandardMaterial({ map: noteTex("snow", ["SNOW TIRES", "IN STOCK"], "#ffffff", "#13294b", 34), roughness: 0.8 }), 0.17, 0.17, cb.x + 0.38, cb.y + 0.12, -0.1, "#e9b81a");
    pinned(new THREE.MeshStandardMaterial({ map: noteTex("call", ["CALL MOM"], "#a8d8f0", "#1f2a44", 40), roughness: 0.8 }), 0.11, 0.11, cb.x - 0.4, cb.y - 0.2, -0.15, "#c0161e");
    pinned(new THREE.MeshStandardMaterial({ map: invoiceTex(7), roughness: 0.8 }), 0.14, 0.19, cb.x + 0.4, cb.y - 0.16, 0.06, "#c0161e");
  }
  const calM = new THREE.MeshStandardMaterial({ map: calendarTex(), roughness: 0.75 }); K.add(new THREE.PlaneGeometry(0.36, 0.52), calM, cx0 + 2.45, 1.8, wallZ + 0.01, 0, 0, 0.0, false);
  K.add(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: keyboardTex(), roughness: 0.7 }), cx0 + 0.45, 1.75, wallZ + 0.01, 0, 0, 0, false);
  for (let k = 0; k < 6; k++) { const kx = cx0 + 0.36 + (k % 3) * 0.09, ky = 1.72 - Math.floor(k / 3) * 0.09; K.rod(new THREE.Vector3(kx, ky, wallZ + 0.01), new THREE.Vector3(kx, ky + 0.01, wallZ + 0.04), 0.003, steel, 6);
    K.add(new THREE.TorusGeometry(0.012, 0.0025, 6, 14), steel, kx, ky - 0.012, wallZ + 0.04, 0, 0, 0, true); K.box(0.012, 0.045, 0.004, M(["#c0161e", "#2a57a5", "#e9b81a"][k % 3], 0.6), kx + 0.004, ky - 0.05, wallZ + 0.042, 0, 0); }
  // thermostat mounting plate (the story's thermostat prop mounts here) + switches and conduit down from the ceiling
  const thermo = new THREE.Vector3(cx0 - 0.15, 1.5, wallZ + 0.01);
  K.box(0.16, 0.16, 0.006, M("#e9e6df", 0.5), thermo.x, thermo.y, wallZ + 0.003, 0, 0.002);
  K.box(0.07, 0.12, 0.01, M("#e9e6df", 0.5), thermo.x + 0.3, 1.32, wallZ + 0.005, 0, 0.002); K.add(new THREE.PlaneGeometry(0.06, 0.11), new THREE.MeshStandardMaterial({ map: switchTex(), roughness: 0.5 }), thermo.x + 0.3, 1.32, wallZ + 0.011, 0, 0, 0, false);
  K.add(new THREE.PlaneGeometry(0.06, 0.11), new THREE.MeshStandardMaterial({ map: switchTex(), roughness: 0.5 }), thermo.x + 0.38, 1.32, wallZ + 0.011, 0, 0, 0, false); K.box(0.07, 0.12, 0.01, M("#e9e6df", 0.5), thermo.x + 0.38, 1.32, wallZ + 0.005, 0, 0.002);
  K.pipe([new THREE.Vector3(thermo.x + 0.34, 1.38, wallZ + 0.02), new THREE.Vector3(thermo.x + 0.34, HC - 0.3, wallZ + 0.02)], 0.01, galv);
  const clockP = new THREE.Vector3(cx0 + 0.55, 2.75, wallZ);
  const clock = phAt(root, "wall_clock", clockP.x, clockP.y, wallZ + 0.002, { s: 1.4, anchor: "back" });
  const hands: Record<string, THREE.Object3D> = {}; clock.traverse((o) => { const m = /wall_clock_(minute|hours|second)_hand/.exec(o.name); if (m) hands[m[1]] = o; });
  phAt(root, "fire_alarm", XI + 0.2, 1.45, ZS + 0.014, { anchor: "back" });
  phAt(root, "korean_fire_extinguisher_01", XI + 0.12, FY, bz2 + 3.75, { ry: Math.PI / 2, h: 0.62 });
  phAt(root, "power_box_01", XI + 0.014, 2.1, gz + 0.3, { ry: Math.PI / 2, anchor: "back" });
  K.pipe([new THREE.Vector3(XI + 0.03, 2.35, gz + 0.3), new THREE.Vector3(XI + 0.03, HC - 0.3, gz + 0.3)], 0.02, galv);
  phAt(root, "garden_hose_wall_mounted_01", XI + 0.014, 1.3, ZN - 0.6, { ry: Math.PI / 2, anchor: "back" });
  phAt(root, "plastic_broom", XI + 0.3, FY, ZN - 1.3, { ry: 0.3, rz: 0.12 }); phAt(root, "dustpan", XI + 0.5, FY, ZN - 1.0, { ry: 1.1 });
  phAt(root, "rubber_boots", XI + 0.35, FY, bz1 - 3.85, { keep: ["rubber_boots_dirty_l", "rubber_boots_dirt_r"], ry: Math.PI / 2 });
  phAt(root, "WetFloorSign_01", XI + 0.9, FY, bz1 + 3.0, { ry: -0.5 });
  phAt(root, "wooden_crate_01", XB - 0.5, FY, ZN - 2.2, { ry: Math.PI / 2 });
  // a mounted wheel on a dolly by bay 2 and two spare wheels by the counter wall
  phAt(root, "caged_hanging_light", cxc, HC - 0.75, cz, { anchor: "base" });

  // ---------------- lights: fluorescent fixtures + pooled real lights ----------------
  const tubeM = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: new THREE.Color("#fff3dc"), emissiveIntensity: 2.4, roughness: 0.3 }); tubeM.userData.noInk = true;
  const FIXY = 5.25;
  for (const bz of [bz1, bz2]) for (const x of [XI + 2.0, XI + 5.6, XI + 9.2]) for (const dz of [-1.5, 1.5]) tubeFixture(K, x, FIXY, bz + dz, HC - 0.05, tubeM, true);
  const lights: THREE.PointLight[] = [];
  for (const [x, z, p] of [[XI + 3.0, bz1, 1], [XI + 3.0, bz2, 1], [XI + 8.6, gz, 1.1], [cxc, cz - 0.2, 0.55]] as number[][]) { const l = new THREE.PointLight("#ffe8c8", 0, 22, 1.2); l.position.set(x, x === cxc ? 2.4 : FIXY - 0.25, z); l.userData.base = p; l.castShadow = false; root.add(l); lights.push(l); }
  // shadow-casting keys under the tube rows (over the counter and bay 2): characters and props get a defined, soft contact shadow on the floor
  const keys: THREE.SpotLight[] = [];
  for (const [x, z, tx, tz, p] of [[cxc + 0.9, cz + 1.6, cxc + 0.2, cz + 0.9, 1], [XI + 2.6, bz2 + 0.4, XI + 1.4, bz2 - 0.2, 0.9]] as number[][]) {
    const k = new THREE.SpotLight("#ffe4bf", 0, 12, 0.95, 0.85, 1.4); k.position.set(x, FIXY - 0.35, z); k.target.position.set(tx, FY, tz); k.userData.base = p;
    k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; k.shadow.radius = 4; k.shadow.camera.near = 0.5; k.shadow.camera.far = 12;
    root.add(k, k.target); keys.push(k); }

  const merged = K.merged(); root.add(merged);
  root.traverse((o) => { o.userData.noInk = true; });
  const api: GarageInterior = {
    group: root, clockObj: clock,
    lift: [[LX, lifts[0].h, bz1], [LX, lifts[1].h, bz2]],
    setLift: (i, h, under = true) => { lifts[i].set(h, under); api.lift[i][1] = h; },
    setDrawer: (k) => { if (drawer) drawer.position.z = drawerZ + 0.26 * Math.max(0, Math.min(1, k)); },
    setClock: (hours) => { const h = ((hours % 12) + 12) % 12, mn = (hours * 60) % 60;
      if (hands.hours) hands.hours.rotation.z = -(h / 12) * Math.PI * 2; if (hands.minute) hands.minute.rotation.z = -(mn / 60) * Math.PI * 2; if (hands.second) hands.second.rotation.z = -((hours * 3600) % 60 / 60) * Math.PI * 2; },
    setLights: (level) => { tubeM.emissiveIntensity = 0.1 + 1.1 * level; for (const l of lights) l.intensity = 20 * level * (l.userData.base as number); for (const k of keys) k.intensity = 38 * level * (k.userData.base as number); },
    lights,
    spots: { ronCounter: new THREE.Vector3(cxc + 0.1, FY, cz - 0.75), daleCounter: new THREE.Vector3(cxc - 0.2, FY, cz + 0.8), counterTop: new THREE.Vector3(cxc, FY + CH, cz), register: register.position.clone(),
      stool1: new THREE.Vector3(XI + 0.75, FY, bz2 - 0.8), stool2: new THREE.Vector3(XI + 0.75, FY, bz2 + 0.4), thermostat: thermo, clock: clockP, corkBoard: new THREE.Vector3(cx0 + 1.45, 1.78, wallZ),
      bay1: new THREE.Vector3(LX, FY, bz1), bay2: new THREE.Vector3(LX, FY, bz2), bench: new THREE.Vector3(XB - 0.38, FY + 0.93, bzc) },
  };
  api.setClock(10.1); api.setLights(1);
  return api;
}
function chromeM() { return M("#e3e6ea", 0.12, 1, 1.2); }

/** DEPRECATED: legacy front dressing used by sets/winter.ts until it calls buildGarageFront() (sets/wgarageFront.ts). */
export function garageFront(gx: number, gz: number): THREE.Group {
  const S = new THREE.Group(); const yel = M("#e9b81a", 0.5), blk = M("#1b1c1e", 0.6), rubber = M("#19191b", 0.85, 0, 0.4);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.castShadow = o.receiveShadow = true; S.add(o); return o; };
  for (const z of [gz + 7.55, gz + 0.95, gz - 0.95, gz - 7.55]) { add(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 14), yel, gx - 0.35, 0.62, z); add(new THREE.SphereGeometry(0.09, 14, 8), yel, gx - 0.35, 1.12, z); for (const y of [0.5, 0.85]) add(new THREE.CylinderGeometry(0.092, 0.092, 0.1, 14), blk, gx - 0.35, y, z); }
  const tg = new THREE.TorusGeometry(0.235, 0.105, 10, 26);
  for (const [z, n] of [[gz - 8.9, 5], [gz - 9.6, 3], [gz + 8.95, 4]] as [number, number][]) for (let k = 0; k < n; k++) add(tg, rubber, gx - 0.55 + (k % 2) * 0.03, 0.235 + k * 0.212, z + (k % 3) * 0.02, Math.PI / 2);
  S.updateMatrixWorld(true); const merged = mergeByMaterial(S); merged.traverse((o) => { o.userData.noInk = true; }); return merged;
}
