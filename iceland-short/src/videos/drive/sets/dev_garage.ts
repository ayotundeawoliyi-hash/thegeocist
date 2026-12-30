// Dev harness for Ron's garage (sets/wgarageFront.ts + sets/winterGarage.ts) in a slice of the winter Main Street.
// Render (from iceland-short/): ENTRY=src/videos/drive/dev/garage.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
// One shot per second: frame = a * 30 + 15. Shots:
//   0 in03     low inside bay 2 past Ron, looking out, shutter 0.3, blue hour          (shot 6 / 22)
//   1 in10     same angle, shutter fully open, blue hour                               (shot 6 / 29)
//   2 counter  low two-shot across the counter, Ron behind it, Dale in front, day      (shot 22-23)
//   3 line     the shutter line side-on, stools inside, the wheel on the snow, day     (shot 24-26)
//   4 ext      exterior wide from across the street, day
//   5 night    night exterior, sign lamps + spill
//   6 blue     blue-hour exterior, bay 2 half open
//   7 drum     the shutter coil + hood from inside while it rolls up (0 -> 1 over the second)
//   8 over     interior overview from the back corner
//   9 bench    workbench, vice, pegboard
//  10 reg      register drawer open, cork board with the boat photo, clock, thermostat plate
//  11 lift     the bay-2 lift arms and power unit
//  12 spill    outside, low on the apron at night: the spill under the half-open shutter
import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { applyWinterLook } from "./winter";
import { phMat, shop, ShopSpec } from "./winterTown";
import { needPH, ph } from "./phProps";
import { preloadPax, standCard, preloadRealCars, makeRealCar } from "../realcars";
import { buildGarageFront, applyGarageEvening, resetGarageSky, snowMap, GarageFront, GAR } from "./wgarageFront";
import { FY } from "./winterGarage";

needPH(["street_lamp_01", "fire_hydrant", "metal_trash_can", "painted_wooden_bench"]);
for (const w of ["ron", "dale"]) preloadPax(w);
preloadRealCars();

let G: GarageFront | null = null; const cards: Record<string, THREE.Object3D> = {};
function bank(x: number, z0: number, z1: number, m: THREE.Material, seed: number) {
  const L = Math.abs(z1 - z0), g = new THREE.PlaneGeometry(1.9, L, 20, Math.ceil(L * 3)); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.95, w = p.getZ(i), n = Math.sin(w * 0.9 + seed) * 0.55 + Math.sin(w * 2.3 + u * 1.5 + seed * 3) * 0.25; p.setY(i, Math.max(0, 1 - u * u) ** 0.7 * (0.5 + 0.12 * n) - 0.04); }
  g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.position.set(x, 0, (z0 + z1) / 2); o.receiveShadow = o.castShadow = true; o.userData.noInk = true; return o;
}
function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const snow = new THREE.MeshStandardMaterial({ map: snowMap("snow_02.jpg", 60, true), normalMap: snowMap("snow_02_n.jpg", 60, false), roughness: 0.82 });
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), snow); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, 0, -60); gnd.receiveShadow = true; R.add(gnd);
  const road = phMat("asphalt_02", 3.5, { rx: 10 / 3.5, ry: 300 / 3.5, bright: 1.3, rough: 0.78, env: 0.35, nscale: 0.8 });
  const rd = new THREE.Mesh(new THREE.PlaneGeometry(10, 300), road); rd.rotation.x = -Math.PI / 2; rd.position.set(0, 0.02, -60); rd.receiveShadow = true; R.add(rd);
  const lineM = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 });
  for (const [x, c] of [[-0.11, "#e2b53a"], [0.11, "#e2b53a"], [-4.45, "#f1f1ec"], [4.45, "#f1f1ec"]] as [number, string][]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 300), lineM(c)); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.028, -60); l.receiveShadow = true; R.add(l); }
  const bankM = new THREE.MeshStandardMaterial({ map: snowMap("snow_02.jpg", 2, true), color: "#eef2f7", roughness: 0.95 });
  for (const s of [-1, 1]) {
    for (const [z0, z1] of (s > 0 ? [[60, -29.6], [-50.4, -200]] : [[60, -200]])) R.add(bank(s * 5.6, z0, z1, bankM, s));
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 300), new THREE.MeshStandardMaterial({ color: "#b9bcc0", roughness: 0.8 })); k.position.set(s * 5.05, 0.08, -60); k.receiveShadow = k.castShadow = true; R.add(k);
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(3, 300), phMat("asphalt_04", 2, { rx: 1.5, ry: 150, bright: 1.25, rough: 0.85 })); sw.rotation.x = -Math.PI / 2; sw.position.set(s * 7.4, 0.12, -60); sw.receiveShadow = true; R.add(sw);
  }
  for (let z = 44; z > -160; z -= 22) for (const sd of [-1, 1]) { const lz = z + (sd > 0 ? 11 : 0); if (sd > 0 && lz < -24 && lz > -56) continue; ph(R, "street_lamp_01", sd * 5.55, 0.12, lz, { ry: sd > 0 ? Math.PI : 0 }); }
  ph(R, "fire_hydrant", 5.6, 0.12, -27.5, {}); ph(R, "metal_trash_can", -5.75, 0.12, -38, { ry: 0.4 }); ph(R, "painted_wooden_bench", -8.6, 0.12, -44, { ry: Math.PI / 2 });
  const specs: ShopSpec[] = [
    { name: "DINER", wall: "beige_wall_001", wallTint: "#f2e6d6", trim: "#2a5f8f", awn: "#2a6db0", band: "#1f4466", floors: 2, blade: true },
    { name: "HARDWARE", wall: "red_brick_03", trim: "#2f5a36", awn: "#2f7d3a", band: "#24432a", floors: 3 },
    { name: "BAKERY", wall: "beige_wall_001", wallTint: "#f7efe0", trim: "#8a1f24", awn: "#b3141c", band: "#6d1519", floors: 2, blade: true },
    { name: "BARBER", wall: "brick_wall_02", trim: "#23272b", awn: "#1d1f22", band: "#1d1f22", floors: 2 },
    { name: "POST OFFICE", wall: "red_brick_03", trim: "#e9e4d8", awn: "#13294b", band: "#13294b", floors: 3 },
    { name: "BOOKS", wall: "beige_wall_001", wallTint: "#d9e2e4", trim: "#5d2a52", awn: "#7a2f6a", band: "#4d2244", floors: 2, blade: true },
  ];
  let n = 0; for (let z = 9; z > -110; z -= 12.5) { const g = shop(specs[n % 6], 11.6, 10, n); g.position.set(-9, 0, z); g.rotation.y = Math.PI / 2; R.add(g);
    if (z > -26 || z < -76) { const h = shop(specs[(n + 3) % 6], 11.6, 10, n + 3); h.position.set(9, 0, z); h.rotation.y = -Math.PI / 2; R.add(h); } n++; }
  G = buildGarageFront(R);
  G.interior!.setLift(0, 1.45, true); G.interior!.setLift(1, FY, false);
  const lifted = makeRealCar("teslamodel3", { color: "#1f4fa8", driver: false }); const L0 = G.interior!.lift[0]; lifted.position.set(L0[0], L0[1], L0[2]); lifted.userData.noDriver = true; R.add(lifted);
  for (const [k, w, f] of [["ron", "ron", ""], ["dale", "dale", ""]]) { const c = standCard(w, f, 0.42); c.visible = false; R.add(c); cards[k] = c; }
  return R;
}
const B2 = GAR.gz - 4.3, B1 = GAR.gz + 4.3, CZ = GAR.gz - GAR.GW / 2 + 0.2 + 2.05;
type S = { key: string; mode: "day" | "blue" | "night"; open: [number, number] | ((u: number) => [number, number]); cam: Cam; cast?: [string, V3][]; drawer?: number; shadowR?: number };
const LIST: S[] = [
  { key: "in03", mode: "blue", open: [0, 0.3], cam: { pos: [14.6, 0.55, B2 + 1.1], look: [8.2, 1.55, B2 - 0.4], fov: 56 }, cast: [["ron", [11.6, FY, B2 + 0.4]]], shadowR: 14 },
  { key: "in10", mode: "blue", open: [0, 1], cam: { pos: [14.6, 0.55, B2 + 1.1], look: [8.2, 1.55, B2 - 0.4], fov: 56 }, cast: [["ron", [11.6, FY, B2 + 0.4]]], shadowR: 14 },
  { key: "counter", mode: "day", open: [0, 0.5], cam: { pos: [13.3, 1.05, CZ + 1.9], look: [10.4, 1.35, CZ - 0.7], fov: 50 }, cast: [["ron", [11.3, FY, CZ - 0.78]], ["dale", [11.0, FY, CZ + 0.8]]], shadowR: 12 },
  { key: "line", mode: "day", open: [0, 0.55], cam: { pos: [9.86, 0.75, B2 + 3.2], look: [9.86, 0.75, B2 - 2.5], fov: 52 }, cast: [["ron", [10.5, FY, B2 - 0.8]], ["dale", [10.5, FY, B2 + 0.4]]], shadowR: 12 },
  { key: "ext", mode: "day", open: [0.6, 0.3], cam: { pos: [-6.5, 1.7, -26.5], look: [9.5, 3.6, -40.5], fov: 50 }, shadowR: 30 },
  { key: "night", mode: "night", open: [0.0, 0.3], cam: { pos: [-4.0, 1.5, -32.5], look: [9.5, 3.4, -41.0], fov: 50 }, shadowR: 30 },
  { key: "blue", mode: "blue", open: [1.0, 0.45], cam: { pos: [-2.5, 1.6, -47.5], look: [9.5, 3.0, -39.5], fov: 50 }, shadowR: 30 },
  { key: "drum", mode: "day", open: (u) => [Math.min(1, u * 1.1), 0.3], cam: { pos: [11.4, 3.6, B1 - 2.6], look: [10.0, 4.85, B1 - 0.6], fov: 55 }, shadowR: 12 },
  { key: "over", mode: "day", open: [0.6, 0.6], cam: { pos: [22.3, 3.3, -31.4], look: [12.0, 1.2, -42.5], fov: 62 }, shadowR: 16 },
  { key: "bench", mode: "day", open: [0.6, 0.6], cam: { pos: [20.0, 1.65, -36.0], look: [23.0, 1.45, -37.6], fov: 55 }, shadowR: 12 },
  { key: "reg", mode: "day", open: [0.3, 0.5], drawer: 1, cam: { pos: [12.4, 1.5, -45.6], look: [11.6, 1.45, -49.3], fov: 50 }, shadowR: 12 },
  { key: "lift", mode: "day", open: [0.6, 0.6], cam: { pos: [12.3, 1.1, -41.6], look: [15.4, 0.9, -43.6], fov: 55 }, shadowR: 12 },
  { key: "spill", mode: "night", open: [0.0, 0.3], cam: { pos: [6.2, 0.5, -47.8], look: [9.5, 0.6, -43.6], fov: 55 }, shadowR: 14 },
];
let sc: THREE.Scene | null = null;
const shots = LIST.map((s, i) => ({ key: s.key, a: i, tod: "day" as const, sunEl: 22, sunAz: 2.3, near: 0.03, shadowR: s.shadowR ?? 18, cam: (): Cam => s.cam }));
export const SETS: SetModule[] = [{ name: "garage", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => {
    if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; }
    const s = LIST[Math.max(0, Math.min(LIST.length - 1, Math.floor(ctx.t)))]; const u = ctx.t - Math.floor(ctx.t);
    resetGarageSky(sc); applyWinterLook(sc, ctx.cam.position); if (s.mode !== "day") applyGarageEvening(sc, s.mode);
    const op = typeof s.open === "function" ? s.open(u) : s.open; G!.setShutter(op[0], 1); G!.setShutter(op[1], 2); G!.setLights(s.mode);
    G!.interior!.setDrawer(s.drawer ?? 0); G!.interior!.setClock(10 + ctx.t * 0.37);
    for (const k of Object.keys(cards)) cards[k].visible = false; for (const [k, p] of s.cast ?? []) { cards[k].visible = true; cards[k].position.set(...p); }
  } }; },
  shots }];
