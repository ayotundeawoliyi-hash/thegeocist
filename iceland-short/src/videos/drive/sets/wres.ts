// THE RESIDENTIAL HILL (storyboard #5 winter morning, #29 spring) for the winter-mechanic short.
//
// A sloping street (THEGEOCIST LANE) of detailed houses that runs down the hill (-z) to a lit RON'S GARAGE at the bottom.
//   * Houses: Poly Haven modular_urban_apartments_facade walls (front + sides, real window and door pieces, kit plaster made
//     pale and tinted per house), stone foundations that grow on the downhill side, modelled pitched roofs (roof_slates_02,
//     eaves, fascia, rake boards, soffits, gutters, downpipes, ridge caps), siding gables with vents, brick chimneys with
//     flue pots, porches (deck, steps, posts, railings, shed roof) or door hoods, carriage lanterns, wreaths, shutters,
//     curtains and rooms behind the glass (wallpaper, floors, furniture), attached garages with real sectional doors.
//   * Lots: driveways (level, concrete, joints), shovelled paths, mailboxes, picket and chain-link fences, gnomes,
//     a snowman, birdbath, shrubs, bare trees and spruces, footprints, snow on roofs and lawns (spring: grass, buds).
//   * Street: asphalt with wheel tracks, salt, cracks and tar seams, ice patches, curbs with cuts, tree lawns, sidewalks,
//     ploughed dirty snowbanks, storm drains, manholes, utility poles (Poly Haven kit) with cables and cobra-head lamps,
//     hydrants, THEGEOCIST LANE street signs + stop sign, a side street, distant houses, Main Street at the bottom with
//     RON'S GARAGE (brick factory kit, lit sign), commercial blocks, snowy hills with forest all round the horizon.
//
// API
//   buildResHill(root, season) -> ResHill   (build inside a SetModule.build; set-local coordinates, y up)
//     .heroes[i] (i = 0, 1, 2 from the top of the hill): { car, carPos, drive, tire, stand, setIcon(k), door(k) }
//        car      makeRealCar Tesla parked nose-out in the driveway (frost on the glass, snow on the body in winter)
//        tire     world (set-local) position of the street-side front tyre's contact point (the one to kick / listen to)
//        stand    where the owner stands next to that tyre (ground height included)
//        setIcon  amber low-tyre-pressure icon on the dash, k = 0 off .. 1 full glow (visible through the windshield)
//        door     garage door 0 closed .. 1 open (sectional panels run up and back on their tracks)
//     .sign      the lit RON'S GARAGE sign centre; .lookFrom: a good eye point at hero driveway 3 looking down the hill
//     .update(t) per frame (spring: nothing moves; winter: icon flicker is left to the caller)
//   resLook(scene, camPos)   the winter look (applyWinterLook) with this set's longer haze so the hills read
//   hY(z)                    street surface height at z; yard height = hY(z) + 0.15
//   GRADE                    street grade (0.06 = 6 %); the dev harness is dev_res.ts (SETS) + dev/res.tsx
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, fit, LAT, rbox } from "../kit";
import { makeRealCar, preloadRealCars } from "../realcars";
import { applyWinterLook } from "./winter";
import { phMat, wbox } from "./winterTown";
import { needPH, ph, phPart } from "./phProps";
import { streakMat, stainMat, drift, litter, pile, rnd, cm, PM, paint, iceMat, snowify, snowifyTree, frostGlass, sweepZ, M, box, rb, cylM, mergeStatic, bareTree, spruce, farForest,
  mailbox, picketFence, lantern, garageDoor, gutter, downpipe, icicles, streetSign, stopSign, snowman, birdbath, cable } from "./wres_parts";

const KIT = "modular_urban_apartments_facade", FKIT = "modular_factory_facade";
needPH([KIT, FKIT, "modular_chainlink_fence", "modular_electricity_poles", "street_lamp_02", "fire_hydrant", "water_manhole_cover", "garden_gnome", "shrub_02", "shrub_04",
  "planter_pot_clay", "Rockingchair_01", "Sofa_01", "ArmChair_01", "coffee_table_round_01", "wooden_bookshelf_worn", "hanging_picture_frame_01", "modern_ceiling_lamp_01",
  "metal_trash_can", "exterior_aircon_unit", "planter_box_01", "dandelion_01", "celandine_01", "side_table_01", "potted_plant_01"]);
preloadRealCars();

export type Season = "winter" | "spring";
export const GRADE = 0.06;
const sp = (x: number) => (x > 30 ? x : Math.log1p(Math.exp(x)));
/** street surface height: a 6 % grade from z = -140 (flat bottom, Main Street) to z = 50 (flat top), softly rounded */
export const hY = (z: number) => { const k = 8, lo = -140, hi = 50; return GRADE * (lo + k * sp((z - lo) / k) - k * sp((z - hi) / k)); };
const yard = (z: number) => hY(z) + 0.15;
// cross-section of the hill street (|x|): road to 4.6, curb to 4.75, tree lawn to 6.3, sidewalk to 7.8, yards beyond
const RW = 4.6, CURB = 4.75, SW0 = 6.3, SW1 = 7.8, FRONT = 15;   // houses' front walls at |x| = 15
const TOP = [50.4, 59.6], BOT = [-150.4, -141.2], SIDE = [-66.6, -57.4];   // cross streets: top, Main Street (bottom), side street (left)

export type Hero = { car: THREE.Group; carPos: THREE.Vector3; drive: THREE.Vector3; tire: THREE.Vector3; stand: THREE.Vector3; setIcon: (k: number) => void; door: (k: number) => void };
export type ResHill = { root: THREE.Group; heroes: Hero[]; sign: THREE.Vector3; lookFrom: THREE.Vector3; update: (t: number) => void };

// ------------------------------------------------------------------------------------------------ kit materials
type Kit = { plaster: THREE.Material; frame: THREE.Material; door: THREE.Material; glass: THREE.Material; trim: THREE.Material };
const paleCache = new Map<string, THREE.Texture>();
/** grey-scale detail copy of a kit texture (stains, cracks, wood grain kept), mean brightness ~ level, ready to be tinted */
function paleTex(src: THREE.Texture | null | undefined, key: string, level: number) {
  const hit = paleCache.get(key); if (hit) return hit; const img = src?.image as (CanvasImageSource & { width: number; height: number }) | undefined; if (!img || !img.width) return null;
  const W = Math.min(1024, img.width), H = Math.min(1024, img.height), c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H), a = d.data; let sum = 0; for (let i = 0; i < a.length; i += 4) sum += 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]; const mean = sum / (a.length / 4) || 1;
  for (let i = 0; i < a.length; i += 4) { const l = (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / mean, v = Math.max(0, Math.min(255, 255 * level * (1 + (l - 1) * 0.75))); a[i] = a[i + 1] = a[i + 2] = v; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = src!.flipY; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; paleCache.set(key, t); return t;
}
let kitSrc: Record<string, THREE.MeshStandardMaterial> | null = null;
function kitSource() {
  if (kitSrc) return kitSrc; kitSrc = {};
  const tmp = new THREE.Group(); for (const p of ["wall_window_centered_large_02", "window_centered_large_02", "door_centered_small_02"]) phPart(tmp, KIT, p, 0, 0, 0);
  tmp.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const mt of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) kitSrc![mt.name.replace("modular_urban_apartments_facade_", "")] = mt; });
  return kitSrc;
}
const kitCache = new Map<string, Kit>();
function kitMats(tone: string, trim: string, door: string, framesWhite: boolean): Kit {
  const key = `kit:${tone}:${trim}:${door}:${framesWhite}`; const hit = kitCache.get(key); if (hit) return hit;
  const res = (() => {
    const S = kitSource(), pl = S.plaster, ob = S.objects;
    const mk = (src: THREE.MeshStandardMaterial | undefined, key: string, level: number, col: string, rough = 0.85) => { const m = (src ? src.clone() : new THREE.MeshStandardMaterial()) as THREE.MeshStandardMaterial;
      const t = paleTex(src?.map, key, level); if (t) m.map = t; m.color.set(col); m.roughness = rough; m.metalness = 0; m.metalnessMap = null; m.envMapIntensity = 0.7; m.userData.noInk = true; return m; };
    const plaster = mk(pl, "plaster", 0.86, tone);
    const frame = framesWhite ? mk(ob, "obj", 0.92, trim, 0.6) : ((ob?.clone() as THREE.MeshStandardMaterial) ?? paint("#3a3530"));
    const doorM = mk(ob, "obj", 0.8, door, 0.5);
    const glass = new THREE.MeshPhysicalMaterial({ color: "#1d252c", roughness: 0.02, metalness: 0, transparent: true, opacity: 0.3, envMapIntensity: 2.3, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false });
    return { plaster, frame, door: doorM, glass, trim: paint(trim, 0.55) } as Kit;
  })(); kitCache.set(key, res); return res;
}
/** one kit piece (wall or window or door) with the house's materials */
function piece(p: THREE.Object3D, name: string, x: number, y: number, z: number, ry: number, k: Kit, isDoor = false) {
  const g = phPart(p, KIT, name, x, y, z, { ry });
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
    const sw = (mt: THREE.Material) => { const n = mt.name; if (/glass/.test(n)) return k.glass; if (/plaster/.test(n)) return k.plaster; if (/objects/.test(n)) return isDoor ? k.door : k.frame; if (/trim/.test(n)) return k.trim; return mt; };
    m.material = Array.isArray(m.material) ? m.material.map(sw) : sw(m.material); if (Array.isArray(m.material) ? false : m.material === k.glass) { m.renderOrder = 2; m.castShadow = false; } });
  return g;
}

// ------------------------------------------------------------------------------------------------ interiors
const WALLPAPER = ["#d9cdb4", "#c8d3cf", "#e3d6c3", "#cdd5dc", "#e0c9b8", "#d4d8c4"];
const wallTex = (seed: number) => ctex("wres_wall" + seed, 512, 256, (g, r) => {
  const base = WALLPAPER[seed % WALLPAPER.length]; g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  if (seed % 3 === 0) for (let x = 0; x < 512; x += 24) { g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x, 0, 10, 256); }
  else if (seed % 3 === 1) for (let y = 12; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 512; x += 32) { g.fillStyle = "rgba(120,90,70,0.16)"; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  // warm lamp glow and a dado rail
  const lg = g.createRadialGradient(140 + r() * 240, 90, 10, 260, 90, 300); lg.addColorStop(0, "rgba(255,226,170,0.55)"); lg.addColorStop(1, "rgba(255,226,170,0)"); g.fillStyle = lg; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(0, 168, 512, 5); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 173, 512, 3);
});
function room(p: THREE.Object3D, x0: number, x1: number, y0: number, depth: number, seed: number, hero: boolean, upstairs: boolean) {
  const W = x1 - x0, H = 2.85, cx = (x0 + x1) / 2, wt = wallTex(seed);
  const wallM = cm("wresroom" + seed, () => new THREE.MeshStandardMaterial({ map: wt, emissive: "#ffffff", emissiveMap: wt, emissiveIntensity: 0.3, roughness: 0.9 }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallM); back.position.set(cx, y0 + H / 2, -depth); p.add(back);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(depth, H), wallM); w.rotation.y = -s * Math.PI / 2; w.position.set(s > 0 ? x1 : x0, y0 + H / 2, -depth / 2); p.add(w); }
  const fl = M(new THREE.PlaneGeometry(W, depth), PM(upstairs ? "laminate_floor_02" : "herringbone_parquet", 1.6, { bright: 0.9 }), p, false); { const ua = fl.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < ua.count; i++) ua.setXY(i, ua.getX(i) * W, ua.getY(i) * depth); } fl.rotation.x = -Math.PI / 2; fl.position.set(cx, y0 + 0.01, -depth / 2);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, depth), cm("ceil", () => new THREE.MeshStandardMaterial({ color: "#f3eee4", emissive: "#fff3dc", emissiveIntensity: 0.25, roughness: 0.95 }))); ce.rotation.x = Math.PI / 2; ce.position.set(cx, y0 + H, -depth / 2); p.add(ce);
  for (const o of [back, ce]) o.userData.noInk = true;
  if (!hero) return;
  const r = rnd(seed);
  if (!upstairs) {
    ph(p, "Sofa_01", cx - W * 0.12, y0, -depth + 0.55, { ry: 0 }); ph(p, "coffee_table_round_01", cx - W * 0.1, y0, -depth + 1.7);
    ph(p, "ArmChair_01", x1 - 0.8, y0, -depth + 1.4, { ry: -1.2 }); ph(p, "wooden_bookshelf_worn", x0 + 0.5, y0, -depth + 0.3, { ry: 0 });
    ph(p, "potted_plant_01", x1 - 0.5, y0, -depth + 0.4); ph(p, "modern_ceiling_lamp_01", cx, y0 + H - 0.02, -depth * 0.5, { s: 0.8 });
    ph(p, "hanging_picture_frame_01", cx - W * 0.12, y0 + 1.75, -depth + 0.02);
    const shade = cylM(p, 0.16, 0.22, 0.28, cm("shadeOn", () => new THREE.MeshStandardMaterial({ color: "#fff0d0", emissive: "#ffcf86", emissiveIntensity: 1.3, roughness: 0.9 })), x1 - 0.45, y0 + 1.55, -depth + 0.45, 16);
    cylM(p, 0.012, 0.012, 1.42, paint("#2a2622", 0.4, 0.8), x1 - 0.45, y0 + 0.71, -depth + 0.45, 6); void shade;
  } else {
    ph(p, "side_table_01", cx + r() * 1.5, y0, -depth + 0.4); ph(p, "hanging_picture_frame_01", cx - 0.9, y0 + 1.7, -depth + 0.02, { s: 0.8 });
  }
}
const CURT = ["#8e3b36", "#d8cfbd", "#4f6b8a", "#7c8a5a", "#e8e2d4", "#a8794a"];
const curtainGeo = (() => { const c = new Map<string, THREE.BufferGeometry>(); return (w: number, h: number) => { const k = w.toFixed(2) + h.toFixed(2); let g = c.get(k);
  if (!g) { g = new THREE.PlaneGeometry(w, h, 16, 1); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, 0.035 * Math.sin((p.getX(i) / w) * Math.PI * 7)); g.computeVertexNormals(); c.set(k, g); } return g; }; })();
/** curtains (two gathered panels or a sheer) + rod inside a window opening [xa, xb] x [ya, yb]; glass plane at z = 0 */
function curtains(p: THREE.Object3D, xa: number, xb: number, ya: number, yb: number, seed: number) {
  const r = rnd(seed), col = CURT[seed % CURT.length], mat = cm("curt" + col, () => new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, side: THREE.DoubleSide, emissive: col, emissiveIntensity: 0.12 })), w = xb - xa, h = yb - ya + 0.25, z = -0.36;
  if (seed % 4 === 3) { const sh = new THREE.Mesh(curtainGeo(w, h), cm("sheer", () => new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.9, transparent: true, opacity: 0.72, side: THREE.DoubleSide, emissive: "#fff6e6", emissiveIntensity: 0.25, depthWrite: false })));
    sh.position.set((xa + xb) / 2, (ya + yb) / 2 + 0.05, z); p.add(sh); }
  else for (const s of [0, 1]) { const pw = w * (0.22 + r() * 0.12), c = new THREE.Mesh(curtainGeo(pw, h), mat); c.position.set(s ? xb - pw / 2 + 0.05 : xa + pw / 2 - 0.05, (ya + yb) / 2 + 0.05, z); c.castShadow = true; c.receiveShadow = true; p.add(c); }
  if (seed % 5 === 1) { const bl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, (yb - ya) * 0.38), cm("blind", () => new THREE.MeshStandardMaterial({ color: "#e7dcc6", roughness: 0.9, emissive: "#fff1d8", emissiveIntensity: 0.2 }))); bl.position.set((xa + xb) / 2, yb - (yb - ya) * 0.19, z + 0.1); p.add(bl); }
  cylM(p, 0.012, 0.012, w + 0.3, paint("#2b2621", 0.4, 0.7), (xa + xb) / 2, yb + 0.12, z, 6).rotation.z = Math.PI / 2;
}
// window openings in kit pieces (piece-local x; y above the piece base)
const WIN: Record<string, [number, number, number, number]> = {
  window_centered_large_02: [-2.45, -0.55, 0.42, 2.2], window_centered_small_02: [-1.95, -1.05, 0.42, 2.2], window_centered_double_02: [-2.7, -0.3, 0.42, 2.2], window_centered_large_01: [-2.45, -0.55, 0.1, 2.2],
};

// ------------------------------------------------------------------------------------------------ roof
type RoofOpts = { S: number; L: number; pitch: number; ov: number; rk: number; slab: THREE.Material; trim: THREE.Material; gable: THREE.Material | null; snow: boolean; seed: number; gut: boolean; icy: boolean; hipBack?: boolean };
/** Gable roof with the ridge along x (length L), eaves at z = +-S/2, walls' top at y = 0; gable triangles at x = +-L/2. */
function gableRoof(o: RoofOpts) {
  const G = new THREE.Group(), t = Math.tan(o.pitch), rise = (o.S / 2) * t, Ls = (o.S / 2 + o.ov) / Math.cos(o.pitch), th = 0.13, Lr = o.L + 2 * o.rk, ey = -o.ov * t;
  for (const s of [1, -1]) {
    const n = new THREE.Vector3(0, Math.cos(o.pitch), s * Math.sin(o.pitch)), mid = new THREE.Vector3(0, (ey + rise) / 2, s * (o.S / 2 + o.ov) / 2);
    const sl = M(wbox(Lr, th, Ls), o.slab, G); sl.position.copy(mid).addScaledVector(n, th / 2 + 0.02); sl.rotation.x = s * o.pitch;
    const eave = new THREE.Vector3(0, ey, s * (o.S / 2 + o.ov));
    // fascia on the eave, soffit under the overhang, gutter
    const fa = M(wbox(Lr, 0.2, 0.035), o.trim, G); fa.position.set(0, ey - 0.02, eave.z + s * 0.02);
    const so = M(new THREE.PlaneGeometry(Lr - 0.05, o.ov), o.trim, G, false); so.rotation.x = Math.PI / 2; so.position.set(0, ey - 0.1, s * (o.S / 2 + o.ov / 2));
    if (o.gut) { const gu = M(gutter(Lr), cm("gutM", () => new THREE.MeshStandardMaterial({ color: "#e9e6df", roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide })), G); gu.position.set(0, ey - 0.03, eave.z + s * 0.1); if (s > 0) gu.rotation.y = Math.PI; }
    if (o.snow) {
      const g = rbox(Lr - 0.08, 0.2, Ls - 0.12, 0.08).clone(), p = g.attributes.position as THREE.BufferAttribute, r = rnd(o.seed + s);
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + 0.05 * Math.sin(p.getX(i) * 1.3 + o.seed) * Math.cos(p.getZ(i) * 2.1) + 0.02 * r());
      g.computeVertexNormals(); const sn = M(g, PM("snow_02", 2.5), G); sn.position.copy(mid).addScaledVector(n, th + 0.1).add(new THREE.Vector3(0, -0.03 * 0, s * 0.03)); sn.rotation.x = s * o.pitch;
      if (o.icy) icicles(G, -Lr / 2 + 0.1, Lr / 2 - 0.1, ey - (o.gut ? 0.13 : 0.11), eave.z + s * (o.gut ? 0.16 : 0.04), o.seed * 3 + s, 5);
    }
  }
  // ridge cap
  const rc = M(rbox(Lr, 0.09, 0.26, 0.03), paint("#3d3f42", 0.7), G); rc.position.set(0, rise + 0.16, 0);
  if (o.snow) { const rs = M(rbox(Lr - 0.1, 0.12, 0.42, 0.05), PM("snow_02", 2.5), G); rs.position.set(0, rise + 0.24, 0); }
  // gables (siding) + rake boards + vent
  for (const s of [1, -1]) {
    if (o.gable) { const gg = new THREE.BufferGeometry(), x = s * o.L / 2; const v = [x, 0, -o.S / 2, x, 0, o.S / 2, x, rise, 0], uv = [-o.S / 2, 0, o.S / 2, 0, 0, rise];
      if (s > 0) { v.splice(0, 6, x, 0, o.S / 2, x, 0, -o.S / 2); uv.splice(0, 4, o.S / 2, 0, -o.S / 2, 0); }
      gg.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); gg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gg.computeVertexNormals(); M(gg, o.gable, G);
      const vent = new THREE.Group(); vent.position.set(x + s * 0.03, rise * 0.55, 0); vent.rotation.y = s * Math.PI / 2; G.add(vent);
      rb(vent, 0.62, 0.62, 0.05, o.trim, 0, 0, 0, 0.01); for (let i = 0; i < 6; i++) { const sl = rb(vent, 0.48, 0.05, 0.03, paint("#ddd9cf", 0.6), 0, -0.22 + i * 0.09, 0.03, 0.005); sl.rotation.x = -0.6; } }
    for (const e of [1, -1]) { const len = Ls, rbd = M(wbox(0.035, 0.22, len), o.trim, G); rbd.position.set(s * (o.L / 2 + o.rk + 0.02), (ey + rise) / 2 + 0.02, e * (o.S / 2 + o.ov) / 2); rbd.rotation.x = e * o.pitch; }
  }
  G.userData.rise = rise; G.userData.eaveY = ey; return G;
}

// ------------------------------------------------------------------------------------------------ house
type HouseSpec = { W: number; D: number; floors: 1 | 2; style: "side" | "front"; tone: string; trim: string; door: string; framesWhite: boolean; pitch: number;
  gable: string; porch: boolean; chimney: number; garage: { x0: number; x1: number; double: boolean; color: string; windows: boolean } | null; x0: number; shutters: string | null; seed: number };
type Detail = "hero" | "near" | "far";
/** A house in its lot frame: front wall at z = 0 facing +z, body from x0 to x0 + W, back at z = -D. s = ground slope along x (ground y = s * x).
 *  gY = garage slab height (the driveway level). Returns the group and the spots the lot needs (door, porch front). */
function house(H: HouseSpec, s: number, gY: number, det: Detail, season: Season) {
  const G = new THREE.Group(), winter = season === "winter", r = rnd(H.seed), x1 = H.x0 + H.W, cx = H.x0 + H.W / 2;
  const k = kitMats(H.tone, H.trim, H.door, H.framesWhite), trim = k.trim;
  const gMin = Math.min(s * H.x0, s * x1), gMax = Math.max(s * H.x0, s * x1), F = gMax + 0.5, top = F + 3 * H.floors;
  // foundation (stacked stone, rises out of the slope on the downhill side)
  box(G, H.W + 0.1, F - gMin + 0.6, H.D + 0.1, PM("stacked_stone_wall", 1.6, { color: "#c9c2b6" }), cx, (F + gMin - 0.6) / 2, -H.D / 2);
  const n = Math.round(H.W / 3), doorI = Math.floor((n - 1) / 2), doorX = H.x0 + 3 * doorI + 1.5;
  const front: string[][] = [], wins: [number, number, number, number, number][] = [];   // [xa, xb, ya, yb, floor]
  for (let f = 0; f < H.floors; f++) { const row: string[] = []; for (let i = 0; i < n; i++) row.push(f === 0 && i === doorI ? "door" : (f === 0 ? (i === n - 1 && n > 3 ? "window_centered_double_02" : "window_centered_large_02") : (i === doorI ? "window_centered_small_02" : "window_centered_large_02"))); front.push(row); }
  if (det === "far") {
    // distant house: modelled body + simple windows (cheap), same roof / porch logic below
    box(G, H.W, top - F, H.D, k.plaster, cx, (top + F) / 2, -H.D / 2);
    const glass = cm("farGlass", () => new THREE.MeshPhysicalMaterial({ color: "#2b3035", roughness: 0.05, clearcoat: 1, envMapIntensity: 2, emissive: "#3a2e22", emissiveIntensity: 0.4 }));
    for (let f = 0; f < H.floors; f++) for (let i = 0; i < n; i++) { const wx = H.x0 + 3 * i + 1.5, y = F + 3 * f + 1.35;
      if (f === 0 && i === doorI) { box(G, 1.0, 2.1, 0.06, k.door, wx, F + 1.05, 0.02); box(G, 1.2, 0.1, 0.1, trim, wx, F + 2.15, 0.04); continue; }
      const ww = front[f][i] === "window_centered_double_02" ? 2.2 : 1.5; box(G, ww, 1.55, 0.05, trim, wx, y, 0.01); const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww - 0.16, 1.4), glass); gl.position.set(wx, y, 0.045); G.add(gl);
      box(G, 0.04, 1.4, 0.06, trim, wx, y, 0.05); box(G, ww + 0.2, 0.07, 0.14, trim, wx, y - 0.8, 0.06); }
    for (const sd of [-1, 1]) for (let f = 0; f < H.floors; f++) { const y = F + 3 * f + 1.35, wx = sd > 0 ? x1 : H.x0; box(G, 0.05, 1.5, 1.2, trim, wx + sd * 0.01, y, -H.D / 2); const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.35), glass); gl.rotation.y = sd * Math.PI / 2; gl.position.set(wx + sd * 0.04, y, -H.D / 2); G.add(gl); }
    for (let f = 0; f < H.floors; f++) for (let i = 0; i < n; i++) { const wx = H.x0 + 3 * i + 1.5, y = F + 3 * f + 1.35; box(G, 1.5, 1.55, 0.05, trim, wx, y, -H.D - 0.01); const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.4), glass); gl.rotation.y = Math.PI; gl.position.set(wx, y, -H.D - 0.045); G.add(gl); }
  } else {
    for (let f = 0; f < H.floors; f++) for (let i = 0; i < n; i++) {
      const px = H.x0 + 3 * (i + 1), py = F + 3 * f, w = front[f][i];
      if (w === "door") { piece(G, "wall_door_centered_small_02", px, py, 0, 0, k); piece(G, "door_centered_small_02", px, py, 0, 0, k, true); }
      else { piece(G, "wall_" + w, px, py, 0, 0, k); piece(G, w, px, py, 0, 0, k); const o = WIN[w]; wins.push([px + o[0], px + o[1], py + o[2], py + o[3], f]);
        if (H.shutters && w !== "window_centered_double_02") for (const sd of [0, 1]) { const sx = sd ? px + o[1] + 0.32 : px + o[0] - 0.32, sh = new THREE.Group(); sh.position.set(sx, (py + o[2] + py + o[3]) / 2, 0.06); G.add(sh);
          const shm = paint(H.shutters, 0.6); rb(sh, 0.5, o[3] - o[2] + 0.1, 0.035, shm, 0, 0, 0, 0.008); for (let q = 0; q < 14; q++) { const sl = rb(sh, 0.4, 0.05, 0.02, shm, 0, -(o[3] - o[2]) / 2 + 0.12 + q * ((o[3] - o[2] - 0.2) / 13), 0.025, 0.004); sl.rotation.x = -0.5; } } }
    }
    // side walls (one window per floor in the middle bay) + plain back
    const nd = Math.round(H.D / 3);
    for (const sd of [1, -1]) for (let f = 0; f < H.floors; f++) for (let j = 0; j < nd; j++) {
      const wx = sd > 0 ? x1 : H.x0, z = sd > 0 ? -H.D + 3 * j : -3 * j, py = F + 3 * f, mid = j === Math.floor(nd / 2);
      piece(G, mid ? "wall_window_centered_small_02" : "wall_standard_standard_01", wx, py, z, sd * Math.PI / 2, k); if (mid) piece(G, "window_centered_small_02", wx, py, z, sd * Math.PI / 2, k);
    }
    box(G, H.W, top - F, 0.1, k.plaster, cx, (top + F) / 2, -H.D + 0.05);
    // corner boards, floor bands, base trim
    for (const x of [H.x0, x1]) for (const z of [0, -H.D]) box(G, 0.16, top - F + 0.1, 0.16, trim, x, (top + F) / 2, z);
    for (let f = 1; f <= H.floors; f++) { const y = F + 3 * f - (f === H.floors ? 0.05 : 0); box(G, H.W + 0.1, 0.18, 0.06, trim, cx, y, 0.03); for (const sd of [-1, 1]) box(G, 0.06, 0.18, H.D, trim, sd > 0 ? x1 + 0.03 : H.x0 - 0.03, y, -H.D / 2); }
    box(G, H.W + 0.14, 0.14, 0.08, trim, cx, F + 0.07, 0.04);
    // rooms behind the front windows
    for (let f = 0; f < H.floors; f++) room(G, H.x0 + 0.12, x1 - 0.12, F + 3 * f + 0.05, f === 0 ? 3.4 : 2.8, H.seed * 7 + f, det === "hero" || (det === "near" && f === 0 && H.seed % 2 === 0), f > 0);
    wins.forEach(([xa, xb, ya, yb], i) => curtains(G, xa, xb, ya, yb, H.seed * 3 + i));
    // weathering: grime streaks under every sill, damp + salt tide line along the wall base (front and sides)
    wins.forEach(([xa, xb, ya], i) => { const st = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa + 0.2, 1.1), streakMat()); st.position.set((xa + xb) / 2, ya - 0.62, 0.012 + i * 0.0002); st.renderOrder = 2; st.userData.noInk = true; G.add(st); });
    { const fb = new THREE.Mesh(new THREE.PlaneGeometry(H.W, 0.55), stainMat(winter)); fb.position.set(cx, F + 0.27, 0.014); fb.renderOrder = 2; G.add(fb);
      for (const sd of [-1, 1]) { const sb = new THREE.Mesh(new THREE.PlaneGeometry(H.D, 0.55), stainMat(winter)); sb.rotation.y = sd * Math.PI / 2; sb.position.set(sd > 0 ? x1 + 0.014 : H.x0 - 0.014, F + 0.27, -H.D / 2); sb.renderOrder = 2; G.add(sb); } }
  }
  // wind drifts banked against the foundation (not across the door / porch steps), in short runs that follow the slope
  if (winter && det !== "far") { const skip = H.porch ? 2.15 : 0.95, dm = PM("snow_02", 2.2, { color: "#f2f5f8" });
    for (let x = H.x0 + 0.05; x < x1 - 0.3; x += 2.2) { const xa = x, xb = Math.min(x1 - 0.05, x + 2.2), segs: [number, number][] = [];
      if (xb < doorX - skip || xa > doorX + skip) segs.push([xa, xb]); else { if (xa < doorX - skip) segs.push([xa, doorX - skip]); if (xb > doorX + skip) segs.push([doorX + skip, xb]); }
      for (const [a, b] of segs) { if (b - a < 0.5) continue; const xm = (a + b) / 2, d = drift(b - a, 0.9 + r() * 0.4, 0.32 + r() * 0.16, H.seed * 17 + Math.round(xm * 10), dm); d.position.set(xm, s * xm - 0.03, 0.05); G.add(d); } }
    for (const sd of H.garage ? [1] : [-1, 1]) { const xs = sd > 0 ? x1 : H.x0, d = drift(H.D - 0.6, 0.7, 0.28, H.seed * 5 + sd, dm); d.rotation.y = sd * Math.PI / 2; d.position.set(xs + sd * 0.05, s * xs - 0.03, -H.D / 2); G.add(d); } }
  // roof
  const gableM = cm("gable" + H.gable, () => { const m = phMat("weathered_plank_siding", 2.2, { color: H.gable, nscale: 1.2 }); const t = paleTex(m.map, "siding", 0.9); if (t) { t.repeat.copy(m.map!.repeat); m.map = t; } return m; });
  const slate = PM("roof_slates_02", 1.6, { color: "#b9bcc2" });
  if (H.style === "side") { const R = gableRoof({ S: H.D, L: H.W, pitch: H.pitch, ov: 0.45, rk: 0.32, slab: slate, trim, gable: gableM, snow: winter, seed: H.seed, gut: true, icy: winter }); R.position.set(cx, top, -H.D / 2); G.add(R); G.userData.ridge = top + R.userData.rise; }
  else { const R = gableRoof({ S: H.W, L: H.D, pitch: H.pitch, ov: 0.42, rk: 0.35, slab: slate, trim, gable: gableM, snow: winter, seed: H.seed, gut: true, icy: winter }); R.rotation.y = Math.PI / 2; R.position.set(cx, top, -H.D / 2); G.add(R); G.userData.ridge = top + R.userData.rise; }
  const pipeM = cm("pipeM", () => new THREE.MeshStandardMaterial({ color: "#e4e1d9", roughness: 0.45, metalness: 0.3 }));
  { const eaveY = top - 0.45 * Math.tan(H.pitch) - 0.08;
    if (H.style === "side") for (const x of [H.x0 + 0.25, x1 - 0.25]) downpipe(G, x, eaveY, s * x, 0.52, pipeM);
    else for (const sd of [-1, 1]) { const g = new THREE.Group(); g.position.set(sd > 0 ? x1 : H.x0, 0, -0.3); g.rotation.y = sd * Math.PI / 2; G.add(g); downpipe(g, 0, eaveY, s * (sd > 0 ? x1 : H.x0), 0.5, pipeM); } }
  // chimney: exterior on a gable end (side style) or through the roof (front style)
  if (H.chimney) { const brick = PM("red_brick_03", 1.3), cz = -H.D * 0.55, ridge = G.userData.ridge as number;
    if (H.style === "side") { const chx = H.chimney > 0 ? x1 + 0.38 : H.x0 - 0.38; box(G, 0.7, top - 1 - gMin + 0.5, 1.4, brick, chx, (top - 1 + gMin - 0.5) / 2, cz); box(G, 0.62, ridge + 1.0 - (top - 1), 0.9, brick, chx, (ridge + 1.0 + top - 1) / 2, cz); chCap(G, chx, ridge + 1.0, cz, winter); G.userData.chim = new THREE.Vector3(chx, ridge + 1.3, cz); }
    else { const chx = cx + H.chimney * H.W * 0.22; box(G, 0.9, ridge + 0.9 - top + 0.5, 0.65, brick, chx, (ridge + 0.9 + top - 0.5) / 2, cz); chCap(G, chx, ridge + 0.9, cz, winter); G.userData.chim = new THREE.Vector3(chx, ridge + 1.2, cz); } }
  // porch or door hood + steps, lantern, wreath, number
  const stepTo = (zf: number, w: number, x: number) => { const g0 = s * x, nS = Math.max(1, Math.ceil((F - g0) / 0.19)), hs = (F - g0) / nS; for (let i = 0; i < nS; i++) box(G, w, hs * (i + 1), 0.3, PM("concrete_floor_02", 1, { color: "#cdc8be" }), x, g0 + hs * (i + 1) / 2, zf + (nS - i) * 0.3 - 0.15); return zf + nS * 0.3; };
  let pathZ = 0.3;
  if (H.porch && det !== "far") {
    const pw = 4.0, pd = 2.0, deck = PM("dark_wooden_planks", 1.4, { color: "#9a958d" });
    box(G, pw, F - gMin + 0.1, pd, deck, doorX, (F + gMin - 0.1) / 2, pd / 2); box(G, pw + 0.06, 0.18, 0.06, trim, doorX, F - 0.09, pd + 0.01);
    pathZ = stepTo(pd, 1.5, doorX);
    for (const sd of [-1, 1]) { box(G, 0.14, 2.7, 0.14, trim, doorX + sd * (pw / 2 - 0.1), F + 1.35, pd - 0.1); box(G, 0.2, 0.12, 0.2, trim, doorX + sd * (pw / 2 - 0.1), F + 0.06, pd - 0.1);
      // railings either side of the steps
      const ra = doorX + sd * 0.85, rbx = doorX + sd * (pw / 2 - 0.1), rl = Math.abs(rbx - ra); box(G, rl, 0.06, 0.08, trim, (ra + rbx) / 2, F + 0.9, pd - 0.1); box(G, rl, 0.05, 0.06, trim, (ra + rbx) / 2, F + 0.12, pd - 0.1);
      const bal: THREE.BufferGeometry[] = []; for (let x = Math.min(ra, rbx) + 0.12; x < Math.max(ra, rbx) - 0.06; x += 0.13) bal.push(wbox(0.035, 0.74, 0.035).translate(x, F + 0.51, pd - 0.1)); for (let z = 0.15; z < pd - 0.15; z += 0.13) bal.push(wbox(0.035, 0.74, 0.035).translate(doorX + sd * (pw / 2 - 0.1), F + 0.51, z));
      M(mergeGeometries(bal)!, trim, G); box(G, 0.06, 0.06, pd - 0.1, trim, doorX + sd * (pw / 2 - 0.1), F + 0.9, pd / 2 - 0.05); }
    // shed roof
    const pr = new THREE.Group(); pr.position.set(doorX, F + 2.78, 0); G.add(pr); const ang = 0.2, Ls = (pd + 0.35) / Math.cos(ang);
    const sl = M(wbox(pw + 0.4, 0.12, Ls), slate, pr); sl.position.set(0, -Math.sin(ang) * Ls / 2 + 0.08, Math.cos(ang) * Ls / 2); sl.rotation.x = ang;
    box(pr, pw + 0.4, 0.22, 0.04, trim, 0, -Math.sin(ang) * Ls - 0.02, pd + 0.37); const so = M(new THREE.PlaneGeometry(pw + 0.3, pd + 0.3), trim, pr, false); so.rotation.x = Math.PI / 2; so.position.set(0, -0.14, (pd + 0.3) / 2);
    const gu = M(gutter(pw + 0.4), cm("gutM", () => new THREE.MeshStandardMaterial({ color: "#e9e6df", roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide })), pr); gu.position.set(0, -Math.sin(ang) * Ls - 0.05, pd + 0.45); gu.rotation.y = Math.PI;
    if (winter) { const sn = M(rbox(pw + 0.3, 0.16, Ls - 0.1, 0.07), PM("snow_02", 2.5), pr); sn.position.set(0, -Math.sin(ang) * Ls / 2 + 0.22, Math.cos(ang) * Ls / 2); sn.rotation.x = ang; icicles(pr, -pw / 2, pw / 2, -Math.sin(ang) * Ls - 0.16, pd + 0.5, H.seed + 9, 5); }
    if (det === "hero" || H.seed % 3 === 0) ph(G, "Rockingchair_01", doorX + 1.3, F, 0.9, { ry: 0.3 + r() * 0.4 });
    ph(G, "planter_pot_clay", doorX - 0.75, F, pd - 0.35, { s: 1.6 }); ph(G, "planter_pot_clay", doorX + 0.75, F, pd - 0.35, { s: 1.6 });
  } else {
    // stoop + door hood on brackets
    box(G, 1.8, F - s * doorX + 0.05, 1.3, PM("concrete_floor_02", 1, { color: "#cdc8be" }), doorX, (F + s * doorX - 0.05) / 2, 0.65); pathZ = stepTo(1.3, 1.3, doorX);
    const hood = new THREE.Group(); hood.position.set(doorX, F + 2.55, 0); G.add(hood);
    const hr = gableRoof({ S: 1.0, L: 1.7, pitch: 0.6, ov: 0.08, rk: 0.06, slab: slate, trim, gable: trim, snow: winter, seed: H.seed + 4, gut: false, icy: winter }); hr.rotation.y = Math.PI / 2; hr.position.set(0, 0.05, 0.5); hood.add(hr);
    for (const sd of [-1, 1]) { const br = rb(hood, 0.08, 0.45, 0.6, trim, sd * 0.75, -0.2, 0.3, 0.02); br.rotation.x = 0.0; }
  }
  if (det !== "far") {
    const lt = lantern(winter); lt.position.set(doorX + 0.95, F + 1.9, 0.02); G.add(lt);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.14), new THREE.MeshStandardMaterial({ map: ctex("wres_no" + H.seed, 128, 48, (g) => { g.fillStyle = "#2a2724"; g.fillRect(0, 0, 128, 48); g.fillStyle = "#e7dcb8"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, String(100 + H.seed * 2), 64, 26, 34, 110, LAT, "800"); }), roughness: 0.4 }));
    plate.position.set(doorX - 0.85, F + 2.0, 0.03); plate.userData.noInk = true; G.add(plate);
    if (winter) { const wr = M(new THREE.TorusGeometry(0.22, 0.07, 8, 22), cm("wreath", () => snowify(new THREE.MeshStandardMaterial({ color: "#2f4a2a", roughness: 0.95 }), 0.5)), G); wr.position.set(doorX, F + 1.6, 0.12); wr.scale.z = 0.6;
      const bow = rb(G, 0.16, 0.1, 0.04, paint("#b11f24", 0.6), doorX, F + 1.42, 0.17, 0.02); void bow; }
  }
  // garage
  if (H.garage) {
    const g = H.garage, gw = g.x1 - g.x0, gcx = (g.x0 + g.x1) / 2, gh = 2.9, gz0 = 0.3, gd = 7, DW = g.double ? 4.9 : 2.7, DH = 2.2;
    const wallM = cm("gwall" + H.tone, () => { const m = (k.plaster as THREE.MeshStandardMaterial).clone(); const t = m.map?.clone(); if (t) { t.repeat.set(1 / 3, 1 / 3); t.needsUpdate = true; m.map = t; } return m; });
    box(G, gw + 0.1, gY - Math.min(s * g.x0, s * g.x1) + 0.5, gd + 0.1, PM("concrete_floor_02", 1.5, { color: "#b9b5ad" }), gcx, (gY + Math.min(s * g.x0, s * g.x1) - 0.5) / 2, gz0 - gd / 2);
    const pier = (gw - DW) / 2;
    box(G, pier, gh, 0.2, wallM, g.x0 + pier / 2, gY + gh / 2, gz0 - 0.1); box(G, pier, gh, 0.2, wallM, g.x1 - pier / 2, gY + gh / 2, gz0 - 0.1); box(G, DW, gh - DH, 0.2, wallM, gcx, gY + DH + (gh - DH) / 2, gz0 - 0.1);
    for (const x of [g.x0, g.x1]) box(G, 0.2, gh, gd, wallM, x + (x === g.x0 ? 0.1 : -0.1), gY + gh / 2, gz0 - gd / 2);
    box(G, gw, gh, 0.2, wallM, gcx, gY + gh / 2, gz0 - gd + 0.1);
    for (const sd of [-1, 1]) box(G, 0.14, DH + 0.12, 0.1, trim, gcx + sd * (DW / 2 + 0.07), gY + (DH + 0.12) / 2, gz0 + 0.02); box(G, DW + 0.42, 0.14, 0.1, trim, gcx, gY + DH + 0.07, gz0 + 0.02);
    for (const x of [g.x0, g.x1]) box(G, 0.16, gh, 0.16, trim, x, gY + gh / 2, gz0);
    const door = garageDoor(DW, DH, g.color, g.windows, H.seed); door.position.set(gcx, gY, gz0 - 0.14); G.add(door); G.userData.garageDoor = door.userData.set;
    if (det !== "far") for (const sd of [-1, 1]) { const lt = lantern(winter && det === "hero"); lt.position.set(gcx + sd * (DW / 2 + 0.45), gY + 2.05, gz0 + 0.01); G.add(lt); }
    // outer side window
    const ox = g.x0 < H.x0 ? g.x0 : g.x1, osd = ox === g.x0 ? -1 : 1, wg = new THREE.Group(); wg.position.set(ox + osd * 0.11, gY + 1.55, gz0 - gd / 2); wg.rotation.y = osd * Math.PI / 2; G.add(wg);
    rb(wg, 1.1, 1.0, 0.06, trim, 0, 0, 0, 0.01); const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.84), cm("gwin", () => new THREE.MeshPhysicalMaterial({ color: "#20262b", roughness: 0.04, clearcoat: 1, envMapIntensity: 2 }))); gl.position.z = 0.035; wg.add(gl); box(wg, 0.04, 0.84, 0.05, trim, 0, 0, 0.04); box(wg, 1.25, 0.06, 0.14, trim, 0, -0.53, 0.05);
    const R = gableRoof({ S: gd, L: gw, pitch: 0.42, ov: 0.4, rk: 0.25, slab: slate, trim, gable: gableM, snow: winter, seed: H.seed + 2, gut: true, icy: winter }); R.position.set(gcx, gY + gh, gz0 - gd / 2); G.add(R);
    downpipe(G, ox - osd * 0.22, gY + gh - 0.4 * Math.tan(0.42) - 0.08, gY, 0.47, pipeM);
  }
  G.userData.doorX = doorX; G.userData.pathZ = pathZ; G.userData.F = F;
  return G;
}
function chCap(G: THREE.Object3D, x: number, y: number, z: number, winter: boolean) {
  box(G, 0.85, 0.1, 1.1, PM("concrete_floor_02", 1, { color: "#bdb8ae" }), x, y + 0.05, z);
  for (const dz of [-0.22, 0.22]) cylM(G, 0.09, 0.1, 0.35, paint("#9b5a3c", 0.8), x, y + 0.27, z + dz, 12);
  if (winter) { const s = M(rbox(0.8, 0.08, 1.05, 0.035), PM("snow_02", 2), G); s.position.set(x, y + 0.13, z); }
}

// ------------------------------------------------------------------------------------------------ textures for ground
const roadOverlay = (winter: boolean) => ctex("wres_road" + winter, 512, 2048, (g, r) => {
  g.clearRect(0, 0, 512, 2048); const X = (m: number) => ((m + RW) / (2 * RW)) * 512, Y = (m: number) => (m / 36.8) * 2048;
  if (winter) {
    // wheel tracks: exposed wet asphalt, two per lane
    for (const c of [-2.95, -1.35, 1.35, 2.95]) for (let i = 0; i < 26; i++) { const w = 0.34 + r() * 0.12, x = c + (r() - 0.5) * 0.18; g.fillStyle = `rgba(34,36,40,${0.12 + r() * 0.08})`; g.fillRect(X(x - w / 2), 0, X(x + w / 2) - X(x - w / 2), 2048); }
    for (const c of [-2.95, -1.35, 1.35, 2.95]) { g.strokeStyle = "rgba(20,22,26,0.22)"; g.lineWidth = 9; g.beginPath(); for (let y = 0; y <= 2048; y += 64) g.lineTo(X(c + 0.05 * Math.sin(y * 0.01)), y); g.stroke(); }
    // grey slush along the gutters
    for (const sd of [-1, 1]) { const gr = g.createLinearGradient(X(sd * RW), 0, X(sd * (RW - 0.9)), 0); gr.addColorStop(0, "rgba(120,116,108,0.55)"); gr.addColorStop(1, "rgba(120,116,108,0)"); g.fillStyle = gr; g.fillRect(Math.min(X(sd * RW), X(sd * (RW - 0.9))), 0, Math.abs(X(sd * RW) - X(sd * (RW - 0.9))), 2048); }
    // road salt
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.7 ? `rgba(236,240,246,${0.4 + r() * 0.5})` : `rgba(150,190,220,${0.3 + r() * 0.4})`; const s = 1 + r() * 2; g.fillRect(r() * 512, r() * 2048, s, s); }
  }
  // cracks and tar seams
  for (let i = 0; i < 16; i++) { let x = r() * 512, y = r() * 2048; g.strokeStyle = r() < 0.5 ? "rgba(12,12,14,0.65)" : "rgba(30,30,32,0.5)"; g.lineWidth = r() < 0.4 ? 5 : 1.6; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) { x += (r() - 0.5) * 40; y += (r() - 0.2) * 34; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 3; i++) { g.strokeStyle = "rgba(8,8,10,0.6)"; g.lineWidth = 6; g.beginPath(); const y = r() * 2048; g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.05) * 6 + (r() - 0.5) * 6); g.stroke(); }
  for (let i = 0; i < 3; i++) { g.fillStyle = "rgba(40,40,44,0.28)"; const x = r() * 380, y = r() * 1900; g.fillRect(x, y, 60 + r() * 100, 80 + r() * 140); }
  if (!winter) { for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${r() < 0.5 ? 200 : 30},${r() < 0.5 ? 196 : 30},190,${0.05 + r() * 0.08})`; g.fillRect(r() * 512, r() * 2048, 2, 2); } }
});
const printsTex = () => ctex("wres_prints", 128, 1024, (g, r) => {
  g.clearRect(0, 0, 128, 1024);
  for (let y = 20, i = 0; y < 1010; y += 46 + r() * 8, i++) { const x = 64 + (i % 2 ? 16 : -16) + (r() - 0.5) * 6;
    g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.2); const gr = g.createRadialGradient(0, 0, 2, 0, 0, 20); gr.addColorStop(0, "rgba(90,110,140,0.55)"); gr.addColorStop(1, "rgba(90,110,140,0.0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, -6, 10, 15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 13, 8, 8, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(70,86,110,0.35)"; for (let k = -10; k < 18; k += 5) g.fillRect(-7, k, 14, 2); g.restore(); }
});
const tracksTex = () => ctex("wres_tyretr", 256, 1024, (g, r) => {
  g.clearRect(0, 0, 256, 1024);
  for (const cx of [48, 208]) { g.fillStyle = "rgba(70,84,104,0.42)"; g.fillRect(cx - 22, 0, 44, 1024); for (let y = 0; y < 1024; y += 10) { g.fillStyle = "rgba(40,50,66,0.35)"; g.fillRect(cx - 20, y + r() * 2, 40, 3); } }
});

// ------------------------------------------------------------------------------------------------ the set
type Lot = { side: 1 | -1; zc: number; det: Detail; spec: HouseSpec; hero: number; drive: [number, number] | null };
const TONES = ["#efe6d2", "#dfe6e4", "#e9dcc0", "#d9dfe8", "#e6d4c6", "#dfe3cf", "#f1ece4", "#d6d0c6"], TRIMS = ["#f6f4ee", "#f2eee2", "#ece8dc"], DOORS = ["#7a1d1f", "#1f3550", "#2f4a33", "#6b4a2b", "#3b3b3e", "#8a6a2a"];
const GABLES = ["#e8e2d6", "#c9d2d6", "#d8c8b0", "#b8c4c9", "#e0d8c8"], SHUT = ["#2c3a4a", "#3c4f3a", "#5b2a26", "#2a2a2c"], GDC = ["#f1efe9", "#e9e4d8", "#d9d6cf", "#8a7a66"];
const CARC = ["#7d1f1f", "#2c4a6e", "#d9d6cf", "#2b2d30", "#5c6a72", "#8b8f94", "#1f3b2e"];

export function buildResHill(root: THREE.Group, season: Season): ResHill {
  const R = new THREE.Group(); R.name = "resHill"; root.add(R);
  const winter = season === "winter", S = new THREE.Group(); R.add(S);   // S = static (merged at the end)
  // ---------------- lots
  const lots: Lot[] = [];
  const mkSpec = (seed: number, det: Detail, hero = -1): HouseSpec => {
    const r = rnd(seed * 13 + 5), floors = (hero === 1 ? 1 : r() < 0.62 ? 2 : 1) as 1 | 2, style = (hero === 1 ? "side" : hero === 2 ? "front" : r() < 0.35 && floors === 2 ? "front" : "side") as "side" | "front";
    const W = 9; void det;
    return { W, D: 9, floors, style, tone: TONES[seed % TONES.length], trim: TRIMS[seed % 3], door: DOORS[(seed * 7) % DOORS.length], framesWhite: r() < 0.8, pitch: style === "front" ? 0.72 : 0.6 + r() * 0.12,
      gable: GABLES[(seed * 3) % GABLES.length], porch: style === "side" && (hero === 0 || hero < 0 && r() < 0.6), chimney: r() < 0.6 ? (r() < 0.5 ? 1 : -1) : 0,
      garage: { x0: -7.3, x1: -2.6, double: false, color: GDC[seed % GDC.length], windows: r() < 0.4 }, x0: -2.4, shutters: r() < 0.5 ? SHUT[seed % SHUT.length] : null, seed };
  };
  for (let k = -1; k < 11; k++) { const zc = Math.round((24.6 - 16 * k) * 10) / 10; if (zc - 8 < BOT[1] + 4 || zc + 8 > TOP[0] - 1.5) continue;
    const hero = k >= 0 && k <= 2 ? k : -1, det: Detail = hero >= 0 ? "hero" : zc > -48 && zc < 48 ? "near" : "far";
    lots.push({ side: 1, zc, det, spec: mkSpec(100 + k * 3, det, hero), hero, drive: null }); }
  for (let k = 0; k < 12; k++) { const zc = Math.round((32.6 - 16 * k) * 10) / 10; if (zc - 8 < BOT[1] + 4 || (zc + 8 > SIDE[0] - 1 && zc - 8 < SIDE[1] + 1)) continue;
    const det: Detail = zc > -40 && zc < 48 ? "near" : "far"; lots.push({ side: -1, zc, det, spec: mkSpec(200 + k * 5, det), hero: -1, drive: null }); }
  // hero tweaks: three clean, readable driveways (no fences, gnomes or clutter in them)
  const HERO_CAR = ["#7d1f1f", "#2c4a6e", "#d9d6cf"];
  lots.forEach((l) => { if (l.hero === 1) { l.spec.tone = "#dfe6e4"; l.spec.shutters = "#2c3a4a"; } if (l.hero === 2) { l.spec.tone = "#e9dcc0"; l.spec.chimney = 1; } if (l.hero === 0) { l.spec.tone = "#efe6d2"; l.spec.chimney = -1; } });
  const toWorld = (l: Lot, lx: number, lz: number) => new THREE.Vector3(l.side * (FRONT - lz), 0, l.side > 0 ? l.zc + lx : l.zc - lx);
  const drives: { side: number; z0: number; z1: number; level: number; x0: number }[] = [], cuts: { x0: number; x1: number; z0: number; z1: number; y: number }[] = [];
  for (const l of lots) { const g = l.spec.garage!; const a = toWorld(l, g.x0, 0).z, b = toWorld(l, g.x1, 0).z, z0 = Math.min(a, b) + 0.6, z1 = Math.max(a, b) - 0.6, dz = (z0 + z1) / 2;
    l.drive = [z0, z1]; drives.push({ side: l.side, z0, z1, level: yard(dz), x0: FRONT - 0.3 });
    cuts.push({ x0: l.side > 0 ? SW1 - 0.1 : -FRONT, x1: l.side > 0 ? FRONT : -SW1 + 0.1, z0: z0 - 0.3, z1: z1 + 0.3, y: yard(dz) });
    cuts.push({ x0: l.side > 0 ? CURB : -SW0 - 0.1, x1: l.side > 0 ? SW0 + 0.1 : -CURB, z0: z0 - 0.1, z1: z1 + 0.1, y: hY(dz) + 0.02 }); }
  // ---------------- terrain (yards / lawns) with the driveways cut level
  const G = (x: number, z: number) => {
    const ax = Math.abs(x); let y = yard(z);
    if (ax < CURB) y = hY(z) - 0.08;
    // the cross streets
    if ((z > TOP[0] - 0.2 && z < TOP[1] + 0.2) || (z > BOT[0] - 0.2 && z < BOT[1] + 0.2) || (x < -CURB + 0.2 && z > SIDE[0] - 0.2 && z < SIDE[1] + 0.2)) y = hY(z) - 0.08;
    for (const c of cuts) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) y = Math.min(y, c.y - 0.06);
    return y;
  };
  {
    const x0 = -64, x1 = 64, z0 = -164, z1 = 76, st = 0.75, nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], r = rnd(7);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * st, z = z0 + j * st, n = winter ? 0.04 * Math.sin(x * 0.7 + z * 0.3) * Math.cos(z * 0.9 - x * 0.2) + 0.015 * r() : 0.01 * r();
      pos.push(x, G(x, z) + (Math.abs(x) > SW1 + 0.4 ? n : 0), z); uv.push(x, z); const d = 0.92 + 0.08 * Math.sin(x * 0.13) * Math.sin(z * 0.11); col.push(d, d, d); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mat = winter ? cm("lawnW", () => { const m = phMat("snow_02", 2.6, { color: "#f4f7fb", nscale: 0.8 }); m.vertexColors = true; return m; }) : cm("lawnS", () => { const m = phMat("leafy_grass", 2.2, { color: "#a8d070" }); m.vertexColors = true; return m; });
    const t = M(g, mat, R, false); t.receiveShadow = true;
  }
  // ---------------- roads
  const asph = winter ? PM("asphalt_snow", 4.5, { color: "#d6d9de" }) : PM("asphalt_02", 3.5, { color: "#9a9a9a" });
  const over = cm("roadOver" + winter, () => new THREE.MeshStandardMaterial({ map: roadOverlay(winter), transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.2 }));
  const crown = (z: number): [number, number][] => { const p: [number, number][] = []; for (let i = 0; i <= 8; i++) { const x = -RW + (i / 8) * 2 * RW; p.push([x, 0.08 * (1 - (x / RW) ** 2)]); } void z; return p; };
  const roadG = sweepZ(crown, BOT[0], TOP[1], 1, hY); M(roadG, asph, R, false);
  { const og = roadG.clone(), uv = og.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (2 * RW), uv.getY(i) / 36.8); const o = M(og, over, R, false); o.renderOrder = 1; o.position.y = 0.004; }
  // cross streets (along x): Main Street at the bottom, the top street, the side street on the left
  const xStreet = (zc: number, xa: number, xb: number) => { const w = (TOP[1] - TOP[0]) / 2, gg = sweepZ(() => { const p: [number, number][] = []; for (let i = 0; i <= 8; i++) { const z = -w + (i / 8) * 2 * w; p.push([z, 0.07 * (1 - (z / w) ** 2)]); } return p; }, xa, xb, 2, () => hY(zc));
    gg.rotateY(Math.PI / 2); gg.translate(0, 0, zc); M(gg, asph, R, false); const og = gg.clone(), uv = og.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (2 * w), uv.getY(i) / 36.8); const o = M(og, over, R, false); o.renderOrder = 1; o.position.y = 0.006; };
  xStreet((TOP[0] + TOP[1]) / 2, -70, 70); xStreet((BOT[0] + BOT[1]) / 2, -90, 90); xStreet((SIDE[0] + SIDE[1]) / 2, -64, -RW + 0.5);
  // ---------------- curbs, tree lawns, sidewalks, snowbanks, aprons (both sides, broken at driveways and cross streets)
  const curbM = PM("concrete_floor_02", 1.2, { color: "#c8c4bb" }), walkM = PM("concrete_pavement", 1.5, { color: "#d4d0c8" }), apronM = PM("brushed_concrete", 2, { color: "#cfcbc3" });
  const bankM = cm("bank", () => { const m = phMat("snow_02", 2.2, { color: "#e6e8ea" }); m.vertexColors = true; return m; });
  for (const side of [1, -1] as const) {
    const breaks: [number, number][] = [[TOP[0] - 0.01, 999], [-999, BOT[1] + 0.01]]; if (side < 0) breaks.push([SIDE[0], SIDE[1]]);
    const dr = drives.filter((d) => d.side === side);
    const runs = (b: [number, number][]) => { const out: [number, number][] = []; let z = BOT[1]; for (const [a, c] of [...b].sort((p, q) => p[0] - q[0])) { if (a > z + 0.05) out.push([z, Math.min(a, TOP[0])]); z = Math.max(z, c); } if (z < TOP[0]) out.push([z, TOP[0]]); return out.filter(([a, c]) => c - a > 0.2); };
    const mir = (p: [number, number][]) => (side > 0 ? p : p.map(([x, y]) => [-x, y] as [number, number]).reverse());
    // curb (continuous, the driveway aprons dip over it) and sidewalk (continuous)
    for (const [a, c] of runs(breaks)) {
      M(sweepZ(() => mir([[RW - 0.02, -0.06], [RW, 0.15], [CURB, 0.15], [CURB + 0.01, 0.12]]), a, c, 1, hY), curbM, S);
      M(sweepZ(() => mir([[SW0 - 0.02, 0.1], [SW0, 0.16], [SW1, 0.16], [SW1 + 0.02, 0.1]]), a, c, 1, hY), walkM, S, false);
    }
    // aprons across the tree lawn + level driveways
    for (const d of dr) {
      M(sweepZ(() => mir([[RW - 0.1, 0.0], [RW + 0.2, 0.04], [CURB + 0.2, 0.13], [SW0 + 0.05, 0.165]]), d.z0, d.z1, 0.5, hY), apronM, S, false);
      const lv = d.level - hY((d.z0 + d.z1) / 2); void lv;
      const dg = new THREE.BufferGeometry(), nx = 12, nz = 6, pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const ax = SW1 + ((FRONT + 0.3 - SW1) * i) / nx, z = d.z0 + ((d.z1 - d.z0) * j) / nz, t = 1 - THREE.MathUtils.smoothstep((ax - SW1) / 2.4, 0, 1); const y = THREE.MathUtils.lerp(d.level, yard(z), t) + 0.02;
        pos.push(side * ax, y, z); uv.push(ax, z); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; if (side > 0) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c); }
      dg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); dg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); dg.setIndex(idx); dg.computeVertexNormals(); M(dg, PM("brushed_concrete", 2.4, { color: "#d2cec6" }), S, false);
      // expansion joints + edge
      for (let ax = SW1 + 2.4; ax < FRONT; ax += 2.4) box(S, 0.025, 0.01, d.z1 - d.z0, paint("#55524c", 0.9), side * ax, d.level + 0.025, (d.z0 + d.z1) / 2, false);
      box(S, 0.02, 0.01, d.z1 - d.z0, paint("#55524c", 0.9), side * ((SW1 + FRONT) / 2 + 1.2), d.level + 0.026, (d.z0 + d.z1) / 2, false).scale.set(1, 1, 1);
    }
    // ploughed banks: on the road edge and tree lawn, dirty toward the road, cut at driveways
    if (winter) { const cutsZ: [number, number][] = [...breaks, ...dr.map((d) => [d.z0 - 0.5, d.z1 + 0.5] as [number, number])];
      for (const [a, c] of runs(cutsZ)) { const r = rnd(a * 3 + side);
        const prof = (z: number) => { const e = Math.min(1, (z - a) / 1.2, (c - z) / 1.2), h = (0.32 + 0.12 * Math.sin(z * 0.8 + side) + 0.06 * Math.sin(z * 2.3)) * (0.5 + 0.5 * Math.max(0, e));
          return mir([[RW - 0.75, -0.02], [RW - 0.45, h * 0.45], [RW - 0.05, h * 0.92], [CURB + 0.3, h], [CURB + 0.9, h * 0.62], [SW0 - 0.15, 0.2 + 0.03 * Math.sin(z)], [SW0 + 0.02, 0.17]]); };
        const bg = sweepZ(prof, a, c, 0.5, hY), p = bg.attributes.position as THREE.BufferAttribute, colA: number[] = [];
        for (let i = 0; i < p.count; i++) { const ax = Math.abs(p.getX(i)), dirt = THREE.MathUtils.clamp((CURB + 0.6 - ax) / 1.4, 0, 1), y = p.getY(i) - hY(p.getZ(i)), low = THREE.MathUtils.clamp(1 - y / 0.35, 0, 1);
          const v = 1 - 0.38 * dirt * (0.5 + 0.5 * low) - 0.06 * r(); colA.push(v * 0.98, v * 0.96, v * 0.92); }
        bg.setAttribute("color", new THREE.Float32BufferAttribute(colA, 3)); M(bg, bankM, S); } }
  }
  // ---------------- lots: houses, driveways' contents, paths, fences, gardens
  const heroes: Hero[] = [];
  const trees: { x: number; z: number; kind: "bare" | "spruce"; h: number; seed: number }[] = [];
  const snowM = PM("snow_02", 2.2);
  for (const l of lots) {
    const L = new THREE.Group(), wp = toWorld(l, 0, 0); L.position.set(wp.x, yard(l.zc), wp.z); L.rotation.y = l.side > 0 ? -Math.PI / 2 : Math.PI / 2; R.add(L);
    const s = GRADE * l.side * (l.zc > 45 || l.zc < -135 ? 0.3 : 1), dz = (l.drive![0] + l.drive![1]) / 2, gY = yard(dz) - yard(l.zc) + 0.02;
    const Hs = house(l.spec, s, gY, l.det, season); L.add(Hs);
    const r = rnd(l.spec.seed + 1), door = Hs.userData.doorX as number, pathZ = Hs.userData.pathZ as number, gcx = (l.spec.garage!.x0 + l.spec.garage!.x1) / 2;
    // front path from the steps to the sidewalk (shovelled, low banks)
    const pz1 = FRONT - SW1, plen = pz1 - pathZ; if (plen > 0.3) { box(L, 1.2, 0.06, plen, PM("concrete_pavement", 1.2, { color: "#cdc9c1" }), door, s * door + 0.03, (pathZ + pz1) / 2, false);
      if (winter) for (const sd of [-1, 1]) { const g = rbox(0.45, 0.22, plen - 0.4, 0.1).clone(); const o = M(g, snowM, L); o.position.set(door + sd * 0.85, s * (door + sd * 0.85) + 0.06, (pathZ + pz1) / 2); o.scale.y = 0.8 + r() * 0.4; } }
    // driveway: shovelled piles along both edges (winter), tyre tracks on the unshovelled ones
    if (winter) { const dzL = FRONT - SW1 + 0.0;
      for (const sd of [-1, 1]) { const x = sd > 0 ? l.spec.garage!.x1 - 0.2 : l.spec.garage!.x0 + 0.2, pl = pile(dzL - 0.8, 0.75, 0.42, l.spec.seed * 3 + sd, snowM);
        pl.rotation.y = Math.PI / 2; pl.position.set(x + sd * 0.3, gY, 0.5 + dzL / 2); L.add(pl); }
      if (l.hero < 0 && r() < 0.35) { const sn = M(new THREE.PlaneGeometry(l.spec.garage!.x1 - l.spec.garage!.x0 - 1.4, FRONT - SW1 - 0.4), snowM, L, false); sn.rotation.x = -Math.PI / 2; sn.position.set(gcx, gY + 0.05, 0.3 + (FRONT - SW1) / 2);
        const tr = new THREE.Mesh(new THREE.PlaneGeometry(1.75, FRONT - SW1 - 0.4), cm("trk", () => new THREE.MeshStandardMaterial({ map: tracksTex(), transparent: true, depthWrite: false, roughness: 0.8 }))); tr.rotation.x = -Math.PI / 2; tr.position.set(gcx, gY + 0.06, 0.3 + (FRONT - SW1) / 2); L.add(tr); } }
    // mailbox at the curb beside the driveway (not in the hero driveway's frame centre: on the far side of the apron)
    { const mb = mailbox(String(100 + l.spec.seed * 2), ["#2b2d30", "#3c4b3a", "#6b6f73", "#1f2a44"][l.spec.seed % 4], winter, l.spec.seed); mb.position.set(l.spec.garage!.x0 - 0.5, yard(l.side > 0 ? l.zc + l.spec.garage!.x0 - 0.5 : l.zc - l.spec.garage!.x0 + 0.5) - yard(l.zc) + 0.02, FRONT - SW0 + 0.6); mb.rotation.y = -Math.PI / 2; L.add(mb); }
    // foundation shrubs, garden decorations, fences (none inside the hero driveways)
    for (let i = 0; i < 4; i++) { const x = l.spec.x0 + 0.6 + i * ((l.spec.W - 1.2) / 3); if (Math.abs(x - door) < 1.4) continue; const sh = phPart(L, "shrub_02", ["shrub_02_b", "shrub_02_c", "shrub_02_d"][i % 3], x, s * x, 0.75, { ry: r() * 6, s: 0.55 + r() * 0.25 }); snowifyTree(sh, winter ? 1 : 0, 0.25, 0.6); }
    if (l.det !== "far") {
      const deco = r();
      if (l.hero < 0 && deco < 0.3) { const sm = snowman(l.spec.seed); sm.position.set(l.spec.x0 + l.spec.W - 1.5, s * (l.spec.x0 + l.spec.W - 1.5), 4.2); sm.rotation.y = 0.4; if (winter) L.add(sm); }
      if (deco > 0.25 && deco < 0.6) { const gn = ph(L, "garden_gnome", door + 1.6, s * (door + 1.6), 1.6 + (l.spec.porch ? 1.4 : 0), { ry: 0.3 }); snowifyTree(gn, winter ? 1 : 0, 0.35, 0.7); }
      if (deco > 0.55 && l.hero !== 1) { const bb = birdbath(winter); bb.position.set(l.spec.x0 + l.spec.W - 0.8, s * (l.spec.x0 + l.spec.W - 0.8), 5.0); L.add(bb); }
      if (l.hero < 0 && r() < 0.45) { const fx0 = l.spec.x0 - 0.1, fx1 = 7.6; const pf = picketFence(fx1 - fx0, (x) => s * (fx0 + x) + 0.0, winter, [door - 0.6 - fx0, door + 0.6 - fx0]); pf.position.set(fx0, 0, FRONT - SW1 - 0.45); L.add(pf); }
      if (l.hero === 0 || l.hero === 2 || (l.hero < 0 && r() < 0.5)) { // chain-link between side yards (behind the front building line)
        for (let i = 0; i < 4; i++) { const z = -2 - i * 2; phPart(L, "modular_chainlink_fence", "modular_chainlink_fence_double", 7.7, s * 7.7, z, { ry: Math.PI / 2 }); phPart(L, "modular_chainlink_fence", "modular_chainlink_fence_post", 7.7, s * 7.7, z); } }
      if (!winter) for (let i = 0; i < 10; i++) { const x = -6 + r() * 13, z = 2 + r() * 4.5; if (Math.abs(x - door) < 1 || (x > l.spec.garage!.x0 - 0.3 && x < l.spec.garage!.x1 + 0.3)) continue; ph(L, r() < 0.5 ? "dandelion_01" : "celandine_01", x, s * x, z, { ry: r() * 6 }); }
      // footprints across the snowy lawn (owners walked out)
      if (winter && l.hero >= 0) { const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 5.6), cm("prints", () => new THREE.MeshStandardMaterial({ map: printsTex(), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 })));
        const ax = door - 1.0, bx = gcx + 1.6; fp.rotation.x = -Math.PI / 2; fp.rotation.z = Math.atan2(bx - ax, 5.2); fp.position.set((ax + bx) / 2, s * (ax + bx) / 2 + 0.07, pathZ + 2.6); L.add(fp); }
    }
    // trees: one front-yard tree per lot + backyard trees
    { const fz = l.zc + l.side * (r() < 0.5 ? 4.6 : 6.4) * 0, tx = l.side * (FRONT - 4.2 - r() * 1.2), tz = l.side > 0 ? l.zc + 4.6 + r() * 1.6 : l.zc - 4.6 - r() * 1.6; void fz;
      if (l.hero !== 1) trees.push({ x: tx, z: tz, kind: r() < 0.7 ? "bare" : "spruce", h: 7 + r() * 4, seed: l.spec.seed });
      trees.push({ x: l.side * (FRONT + 12 + r() * 6), z: l.zc + (r() - 0.5) * 10, kind: r() < 0.5 ? "spruce" : "bare", h: 9 + r() * 5, seed: l.spec.seed + 50 });
      if (r() < 0.6) trees.push({ x: l.side * (FRONT + 4 + r() * 4), z: l.zc + (r() - 0.5) * 12, kind: "bare", h: 10 + r() * 4, seed: l.spec.seed + 80 }); }
    // the car in the driveway (heroes always, others sometimes)
    if (l.hero >= 0 || r() < 0.4) {
      const col = l.hero >= 0 ? HERO_CAR[l.hero] : CARC[(l.spec.seed * 5) % CARC.length], car = makeRealCar(l.hero >= 0 || r() < 0.7 ? "teslamodel3" : "mercedesbenzsprinter", { color: col, snow: winter ? snowM : false, shadow: true });
      const cx = FRONT - 0.9 - ((car.userData.len as number) ?? 4.7) / 2; car.position.set(l.side * cx, yard(dz) + 0.02, dz); car.rotation.y = l.side > 0 ? Math.PI : 0; car.userData.driver = false; car.userData.noDriver = true; R.add(car);
      if (winter) car.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.renderOrder === 3) m.material = frostGlass(l.hero >= 0 ? 0.85 : 1); });
      if (l.hero >= 0) {
        const icon = dashIcon(car); car.updateMatrixWorld(true);
        const wb = 2.875, tz = l.side > 0 ? 0.8 : -0.8, tire = car.localToWorld(new THREE.Vector3(wb / 2, 0, -0.8)); void tz;
        const stand = tire.clone().add(new THREE.Vector3(-0.35 * l.side, 0, 0.55)); stand.y = yard(dz) + 0.02;
        heroes[l.hero] = { car, carPos: car.position.clone(), drive: new THREE.Vector3(l.side * (SW1 + FRONT) / 2, yard(dz), dz), tire, stand, setIcon: icon, door: (k: number) => (Hs.userData.garageDoor as (k: number) => void)?.(k) };
      }
    }
  }
  // ---------------- utility poles (left tree lawn), cables, street lamps, service drops
  const poles: THREE.Vector3[] = [];
  for (let z = 46; z > BOT[1] + 6; z -= 31) { if (z > SIDE[0] - 2 && z < SIDE[1] + 2) continue; const p = new THREE.Vector3(-(CURB + 0.7), hY(z) + 0.15, z); poles.push(p);
    const pole = ph(R, "modular_electricity_poles", 0, 0, 0, { s: 1.55 }); const keep = (poles.length % 3 === 1) ? "preset_01_" : "preset_02_", off = keep === "preset_01_" ? 2.5 : 4.5;
    const dead: THREE.Object3D[] = []; pole.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.name.startsWith(keep)) dead.push(o); }); dead.forEach((o) => o.parent?.remove(o));
    pole.children.forEach((c) => c.position.x += 0); const wrap = new THREE.Group(); wrap.add(pole); pole.position.set(off * 1.55, 0, 0); wrap.position.copy(p); R.add(wrap);
    if (poles.length % 2 === 0) { const lamp = ph(R, "street_lamp_02", p.x + 0.1, p.y + 7.2, p.z, { ry: Math.PI / 2, s: 1.4 }); void lamp; }
  }
  { const cm2 = paint("#1b1b1d", 0.6); const tops = poles.map((p) => p.clone().add(new THREE.Vector3(0, 9.0, 0)));
    for (let i = 0; i < tops.length - 1; i++) for (const [dx, dy] of [[-0.9, 0], [0.9, 0], [0, -1.6], [0.2, -2.7]]) M(cable(tops[i].clone().add(new THREE.Vector3(dx, dy, 0)), tops[i + 1].clone().add(new THREE.Vector3(dx, dy, 0)), 0.6, dy < -2 ? 0.018 : 0.011), cm2, S, false);
    for (const l of lots) { if (l.det === "far") continue; const near = poles.reduce((a, b) => (Math.abs(b.z - l.zc) < Math.abs(a.z - l.zc) ? b : a)); const eave = toWorld(l, l.spec.x0 + 0.3, -1); eave.y = yard(l.zc) + 0.5 + 3 * l.spec.floors - 0.4;
      M(cable(near.clone().add(new THREE.Vector3(0.2, 6.3, 0)), eave, 0.5, 0.01), cm2, S, false); } }
  // ---------------- street furniture: signs, hydrants, drains, manholes, bins
  { const sg = streetSign("THEGEOCIST LANE", "WILLOW CT"); sg.position.set(CURB + 0.6, yard(TOP[0] - 1.2), TOP[0] - 1.2); sg.rotation.y = Math.PI / 2; R.add(sg);
    const st = stopSign(); st.position.set(CURB + 0.6, yard(TOP[0] - 2.4), TOP[0] - 2.4); st.rotation.y = Math.PI; R.add(st);
    const sg2 = streetSign("THEGEOCIST LANE", "BIRCH ST"); sg2.position.set(-CURB - 0.6, yard(SIDE[1] + 1.2), SIDE[1] + 1.2); sg2.rotation.y = Math.PI / 2; R.add(sg2);
    const sg3 = streetSign("THEGEOCIST LANE", "MAIN ST"); sg3.position.set(CURB + 0.6, yard(BOT[1] + 1.2), BOT[1] + 1.2); sg3.rotation.y = Math.PI / 2; R.add(sg3);
    for (const [x, z] of [[CURB + 0.75, -28.5], [-(CURB + 0.75), 22], [CURB + 0.75, -96]]) { const h = ph(R, "fire_hydrant", x, yard(z), z, { ry: x > 0 ? -Math.PI / 2 : Math.PI / 2 }); snowifyTree(h, winter ? 0.8 : 0, 0.5, 0.85); }
    for (const z of [30, -2, -34, -70, -110]) for (const sd of [1, -1]) { if (drives.some((d) => d.side === sd && z > d.z0 - 1 && z < d.z1 + 1)) continue; const gr = new THREE.Group(); gr.position.set(sd * (RW - 0.35), hY(z) + 0.01, z); R.add(gr);
      box(gr, 0.5, 0.04, 0.9, paint("#2a2a2a", 0.6, 0.7), 0, 0, 0); for (let i = 0; i < 6; i++) box(gr, 0.42, 0.045, 0.05, paint("#161616", 0.8), 0, 0.004, -0.35 + i * 0.14); box(gr, 0.06, 0.12, 1.1, paint("#3a3836", 0.7, 0.6), sd * 0.28, 0.08, 0); }
    for (const z of [12, -46, -88]) ph(R, "water_manhole_cover", 0.6, hY(z) + 0.075, z);
    if (winter) { const r = rnd(4); for (let i = 0; i < 9; i++) { const z = 40 - i * 21 + r() * 6, x = (r() < 0.5 ? -1 : 1) * (2.6 + r() * 1.6), w = 0.8 + r() * 1.6, d = 1.2 + r() * 2.4; const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, rr = 0.75 + 0.25 * Math.sin(k * 2.3 + i); sh.lineTo(Math.cos(a) * w * rr, Math.sin(a) * d * rr); }
      const ig = new THREE.ShapeGeometry(sh); ig.rotateX(-Math.PI / 2); const o = M(ig, iceMat(), R, false); o.position.set(x, hY(z) + 0.09 * (1 - (x / RW) ** 2) + 0.012, z); o.rotation.x = Math.atan(GRADE) * 0; o.renderOrder = 2; } }
    for (const l of lots) if (l.det !== "far" && l.hero < 0) { const p = toWorld(l, l.spec.garage!.x1 + 0.6, 0.8); ph(R, "metal_trash_can", p.x, yard(p.z), p.z); }
  }
  // ---------------- street-parked van down the hill (life, depth)
  { const v = makeRealCar("mercedesbenzsprinter", { color: "#e8e6e1", snow: winter ? snowM : false }), vg = new THREE.Group(); vg.position.set(-(RW - 1.25), hY(-38) + 0.03, -38); vg.rotation.x = -Math.atan(GRADE); vg.add(v); v.rotation.y = -Math.PI / 2; R.add(vg); v.userData.noDriver = true; v.userData.driver = false; if (winter) v.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.renderOrder === 3) m.material = frostGlass(1); }); }
  // ---------------- back rows: houses on the parallel streets (seen between and over the near houses)
  for (const side of [1, -1]) for (let z = 40; z > -150; z -= 17) { const seed = 400 + Math.round(z) * side; const sp2 = mkSpec(seed, "far"); sp2.porch = false; sp2.garage = null; const B = new THREE.Group(); const x = side * (FRONT + 33 + (seed % 3) * 2);
    B.position.set(x, yard(z) + 0.2, z); B.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2; B.add(house(sp2, 0, 0, "far", season)); R.add(B);
    if (seed % 2) trees.push({ x: x - side * 9, z: z + 6, kind: "spruce", h: 11, seed }); }
  // side street houses
  for (const x of [-22, -40]) for (const sd of [1, -1]) { const z = (sd > 0 ? SIDE[1] : SIDE[0]) + sd * 13, sp2 = mkSpec(600 + x + sd, "far"); sp2.garage = null; sp2.porch = false; const B = new THREE.Group(); B.position.set(x, yard(z), z); B.rotation.y = sd > 0 ? Math.PI : 0; B.add(house(sp2, 0, 0, "far", season)); R.add(B); }
  // ---------------- trees (procedural), more along the tree lawns and the top corner
  for (const t of trees) { const T = t.kind === "bare" ? bareTree(t.seed, t.h, winter ? 1 : 0, winter ? "" : (t.seed % 5 === 0 ? "blossom" : "leaf")) : spruce(t.seed, t.h * 0.8, winter ? 1 : 0); T.position.set(t.x, G(t.x, t.z) - 0.05, t.z); T.rotation.y = t.seed; R.add(T); }
  // ---------------- the bottom: Main Street, RON'S GARAGE (lit sign), commercial blocks
  const garageZ = BOT[0] - 9, gy = hY(garageZ) + 0.15, sign = new THREE.Vector3(0, gy + 8.3, garageZ + 0.6);
  { const GR = new THREE.Group(); GR.position.set(0, gy, garageZ); R.add(GR);
    const brickK = (p: THREE.Object3D, name: string, x: number, y: number) => { const g = phPart(p, FKIT, name, x, y, 0); return g; };
    // 18 m front: [wall, garage door (6), garage door (6), wall... ] two rows, cornice + crown
    brickK(GR, "wall_standard_standard_01", -6, 0); brickK(GR, "wall_door_garage_door_01", 0, 0); brickK(GR, "wall_door_garage_door_01", 6, 0); brickK(GR, "wall_window_centered_medium_01", 9, 0);
    for (let i = 0; i < 6; i++) brickK(GR, i % 2 ? "wall_window_centered_large_02" : "wall_window_centered_medium_02", -9 + 3 * (i + 1), 3);
    for (let i = 0; i < 6; i++) brickK(GR, "cornice02_standard_standard_01", -9 + 3 * (i + 1), 6);
    box(GR, 18, 6.6, 12, PM("red_brick_03", 1.4), 0, 3.3, -6.1);
    for (const x of [-3, 3]) { const sh = box(GR, 5.3, 2.7, 0.08, PM("painted_metal_shutter", 1.4, { color: "#c9ccd0" }), x - 0.0, 1.38, -0.22); void sh; }
    if (winter) box(GR, 18.4, 0.3, 12.2, snowM, 0, 6.75, -6.1);
    // the sign: steel frame on the parapet, lit box sign
    const st = ctex("wres_ronsign", 2048, 560, (g) => { g.fillStyle = "#a8121a"; g.fillRect(0, 0, 2048, 560); g.strokeStyle = "#ffffff"; g.lineWidth = 22; g.strokeRect(26, 26, 1996, 508);
      g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "RON'S GARAGE", 1024, 235, 300, 1880, LAT, "900"); fit(g, "ONLY ONE FOR 80 MILES", 1024, 440, 110, 1600, LAT, "800"); });
    const sm = new THREE.MeshBasicMaterial({ map: st, color: new THREE.Color(1.55, 1.45, 1.45), toneMapped: true }); sm.userData.noInk = true;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.73), sm); sg.position.set(0, 8.3, 0.66); GR.add(sg);
    rb(GR, 10.3, 3.0, 0.5, paint("#2a2b2e", 0.5, 0.6), 0, 8.3, 0.4, 0.03);
    for (const x of [-4, 0, 4]) box(GR, 0.15, 1.6, 0.15, paint("#2a2b2e", 0.5, 0.6), x, 6.8, 0.4);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(13, 5), new THREE.MeshBasicMaterial({ map: ctex("wres_halo", 256, 128, (g) => { const gr = g.createRadialGradient(128, 64, 10, 128, 64, 128); gr.addColorStop(0, "rgba(255,90,80,0.35)"); gr.addColorStop(1, "rgba(255,90,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.set(0, 8.3, 0.7); GR.add(halo);
        ph(GR, "exterior_aircon_unit", -2, 6.6, -5); ph(GR, "exterior_aircon_unit", 5, 6.6, -7);
    // forecourt
    box(GR, 22, 0.05, 6, PM("asphalt_02", 3, { color: "#a9a9a9" }), 0, 0.0, 3.0, false);
  }
  { const blocks: [number, number, string][] = [[-16, 12, "brick_wall_02"], [-30, 14, "red_brick_03"], [-46, 16, "beige_wall_001"], [20, 11, "red_brick_03"], [33, 13, "brick_wall_02"], [48, 15, "beige_wall_001"], [64, 14, "red_brick_03"], [-62, 14, "brick_wall_02"]];
    blocks.forEach(([x, w, tex], i) => { const h = i % 3 === 0 ? 9.5 : 7.2, B = new THREE.Group(); B.position.set(x, hY(BOT[0] - 9) + 0.15, BOT[0] - 8); R.add(B);
      box(B, w, h, 14, PM(tex, tex === "beige_wall_001" ? 3 : 1.6, { bright: tex === "beige_wall_001" ? 1.3 : 1 }), 0, h / 2, -7);
      const glass = cm("blkGlass", () => new THREE.MeshPhysicalMaterial({ color: "#2a3036", roughness: 0.04, clearcoat: 1, envMapIntensity: 2, emissive: "#3b2f22", emissiveIntensity: 0.5 }));
      for (let f = 0; f < (h > 8 ? 3 : 2); f++) for (let k2 = 0; k2 < Math.floor(w / 2.6); k2++) { const wx = -w / 2 + 1.3 + k2 * 2.6 + (w % 2.6) / 2, wy = f === 0 ? 1.7 : 1 + f * 3; if (f === 0) { box(B, 2.2, 2.6, 0.08, paint("#2b2f33", 0.5, 0.4), wx, 1.5, 0.02); const g = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.3), glass); g.position.set(wx, 1.5, 0.07); B.add(g); continue; }
        box(B, 1.2, 1.7, 0.06, paint("#e8e2d4", 0.6), wx, wy + 0.4, 0.02); const g = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), glass); g.position.set(wx, wy + 0.4, 0.06); B.add(g); box(B, 1.4, 0.1, 0.18, paint("#cfc8bb", 0.8), wx, wy - 0.5, 0.08); }
      box(B, w + 0.3, 0.4, 0.5, paint("#d8d2c6", 0.7), 0, h - 0.2, 0.1); box(B, w, 0.6, 0.15, paint(["#3b4a5a", "#5a3b2f", "#2f4a3b"][i % 3], 0.6), 0, 3.25, 0.1);
      if (winter) box(B, w + 0.2, 0.25, 14, snowM, 0, h + 0.12, -7); ph(B, "exterior_aircon_unit", w * 0.2, h, -4); });
    // church steeple beyond Main Street (landmark on the far side of town)
    const ch = new THREE.Group(); ch.position.set(-34, hY(-200) + 0.15, -205); R.add(ch); box(ch, 9, 9, 18, PM("beige_wall_001", 3, { bright: 1.3 }), 0, 4.5, 0); box(ch, 4, 16, 4, PM("beige_wall_001", 3, { bright: 1.3 }), 0, 8, 10);
    const spire = M(new THREE.ConeGeometry(2.6, 9, 4), PM("roof_slates_02", 1.6, { color: "#8a9096" }), ch); spire.rotation.y = Math.PI / 4; spire.position.set(0, 20.5, 10);
    const rf = gableRoof({ S: 9, L: 18, pitch: 0.75, ov: 0.3, rk: 0.2, slab: PM("roof_slates_02", 1.6, { color: "#8a9096" }), trim: paint("#efe9dc"), gable: PM("beige_wall_001", 3, { bright: 1.3 }), snow: winter, seed: 9, gut: false, icy: false }); rf.rotation.y = Math.PI / 2; rf.position.set(0, 9, 0); ch.add(rf);
  }
  // town roofs beyond Main Street
  for (let i = 0; i < 26; i++) { const r = rnd(900 + i), x = -110 + i * 9 + r() * 4, z = -185 - r() * 40, sp3 = mkSpec(900 + i, "far"); sp3.garage = null; sp3.porch = false; const B = new THREE.Group(); B.position.set(x, hY(z) + 0.15, z); B.rotation.y = r() < 0.5 ? 0 : Math.PI / 2; B.add(house(sp3, 0, 0, "far", season)); R.add(B);
    if (i % 2) { const T = spruce(950 + i, 12, winter ? 1 : 0); T.position.set(x + 5, hY(z) + 0.1, z + 7); R.add(T); } }
  // ---------------- outer valley + hills with forest (the modelled horizon)
  {
    // the outer land: flat around the town (kept below the modelled terrain), rolling, then forested hills far out
    const C = new THREE.Vector2(0, -80), hill = (x: number, z: number) => { const d = Math.hypot(x - C.x, z - C.y), a = Math.atan2(z - C.y, x - C.x);
      const amp = 34 + 14 * Math.sin(a * 3 + 1) + 9 * Math.sin(a * 7 + 2) + 5 * Math.sin(a * 13);
      return amp * THREE.MathUtils.smoothstep(d, 280, 720) + (3 * Math.sin(x * 0.03) * Math.cos(z * 0.025) + 1.5) * THREE.MathUtils.smoothstep(d, 170, 260); };
    const base = (x: number, z: number) => { const zz = THREE.MathUtils.clamp(z, -200, 80); return hY(zz) - 0.25 + 0.33 * THREE.MathUtils.smoothstep(Math.abs(x), 63, 76); };
    const N = 150, E = 760, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = -E + (2 * E * i) / N, z = -50 - E + (2 * E * j) / N; pos.push(x, base(x, z) + hill(x, z), z); uv.push(x, z); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    M(g, winter ? PM("snow_02", 7, { color: "#eef2f7" }) : PM("leafy_grass", 7, { color: "#98b86a" }), R, false);
    const spots: [number, number, number, number][] = [], r = rnd(31);
    // forest stands (clumped by a low-frequency mask, never a uniform carpet), denser and older on the far hills
    const clump = (x: number, z: number) => Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) + 0.6 * Math.sin(x * 0.047 - z * 0.039 + 2.1);
    for (let i = 0; i < 9000 && spots.length < 3200; i++) { const a = r() * Math.PI * 2, d = 120 + Math.pow(r(), 0.8) * 600, x = C.x + Math.cos(a) * d, z = C.y + Math.sin(a) * d; if (Math.abs(x) < 70 && z > -180 && z < 85) continue;
      if (clump(x, z) < (d > 330 ? -0.55 : 0.1)) continue; spots.push([x, base(x, z) + hill(x, z) - 0.3, z, (d > 330 ? 13 : 9) + r() * 8]); }
    R.add(farForest(spots, winter));
  }
  // ---------------- litter: leaves, twigs and grit collect in the gutters and at the sidewalk edges
  { const r = rnd(4242), spots: [number, number, number][] = [];
    for (let z = BOT[1] + 3; z < TOP[0] - 2; z += 2.3 + r() * 3) for (const sd of [1, -1]) { if (drives.some((d) => d.side === sd && z > d.z0 && z < d.z1)) continue; if (r() < 0.45) spots.push([sd * (RW - 0.95 - r() * 0.4), hY(z) + 0.01, z]); if (r() < 0.3) spots.push([sd * (SW1 + 0.4 + r() * 0.6), yard(z) + 0.02, z]); }
    R.add(litter(spots, 77)); }
  // ---------------- merge the static strips
  const merged = mergeStatic(S); R.remove(S); R.add(merged);
  const lookFrom = heroes[2] ? heroes[2].stand.clone().add(new THREE.Vector3(-1.5, 1.55, 1.2)) : new THREE.Vector3(5, 2, -12);
  return { root: R, heroes, sign, lookFrom, update: () => undefined };
}

/** amber low-tyre-pressure icon on the dash (Tesla), visible through the windshield. Returns setIcon(k). */
function dashIcon(car: THREE.Group) {
  const t = ctex("wres_tpms", 256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = "#ffb21c"; g.fillStyle = "#ffb21c"; g.lineWidth = 22; g.lineCap = "round";
    // tyre cross-section (open at the top) with tread nubs and an exclamation mark
    g.beginPath(); g.moveTo(62, 70); g.quadraticCurveTo(30, 130, 58, 190); g.lineTo(198, 190); g.quadraticCurveTo(226, 130, 194, 70); g.stroke();
    for (const x of [78, 112, 146, 180]) g.fillRect(x - 8, 196, 16, 22);
    g.fillRect(117, 84, 22, 62); g.beginPath(); g.arc(128, 168, 12, 0, 7); g.fill(); });
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, color: new THREE.Color(0, 0, 0), side: THREE.DoubleSide, depthWrite: false, toneMapped: true });
  const glow = new THREE.MeshBasicMaterial({ map: ctex("wres_amberglow", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, "rgba(255,170,40,0.9)"); gr.addColorStop(1, "rgba(255,170,40,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 });
  const G = new THREE.Group(); G.position.set(0.86, 1.02, -0.3); G.rotation.set(0, Math.PI / 2, 0); car.add(G); G.rotateX(-0.5);
  const ic = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), mat); ic.renderOrder = 5; G.add(ic);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36), glow); gl.renderOrder = 6; gl.position.z = 0.01; G.add(gl);
  const set = (k: number) => { mat.color.setRGB(2.4 * k, 2.4 * k, 2.4 * k); glow.opacity = 0.6 * k; ic.visible = k > 0.01; gl.visible = k > 0.01; };
  set(0); return set;
}

/** this set's look: the winter look plus a longer haze so the hills and the town at the bottom stay readable */
export function resLook(scene: THREE.Scene, camPos: THREE.Vector3) { applyWinterLook(scene, camPos); scene.fog = new THREE.Fog("#cdd8e4", 60, 1100); }
