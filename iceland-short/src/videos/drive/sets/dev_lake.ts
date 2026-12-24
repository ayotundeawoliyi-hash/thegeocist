// Dev harness for the lake (shots 30-31) and Ron's boat + trailer (shots 10, 11, 28).
// Render (from iceland-short/): ENTRY=src/videos/drive/dev/lake.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
// Shots (frame = a * 30 + offset):
//   a 0  s30   low skim over the water toward the boat (2 s)          a 2  s31  arc round the stern to WINTER, Ron in the chair (2 s)
//   a 4  wide  the lake, pier, shore and far hills                    a 5  transom close-up (WINTER)
//   a 6  boat  starboard 3/4 at hull height                            a 7  ron   Ron in the deck chair, line out
//   a 8  tSnow the boat on its trailer in snow, NAME? tape (shot 11 lock-off; snow builds over 2 s)
//   a 10 tTrack hull-height tracking past the boat being towed (SOLD tag swinging, wheels rolling) (2 s)
//   a 12 tHitch the coupler on the van's ball, wheel and fender detail
//   a 13 tSpring the shot 11 lock-off with the snow melting (shot 28)
import * as THREE from "three";
import { staticFile } from "remotion";
import type { SetModule, V3, Cam, Ctx } from "../core";
import { buildLake, lakeShot, LAKE } from "./wlake";
import { makeBoatOnTrailer, BoatApi, TrailerApi } from "./wlake_boat";
import { applyWinterLook } from "./winter";
import { phMat, needTex } from "./winterTown";
import { makeRealCar, preloadRealCars, poseRealCar, preloadDriver } from "../realcars";
import { needPH, ph } from "./phProps";
import { preloadActor, createActor } from "./wactor";

preloadRealCars(); preloadDriver("ron", "m_happy"); for (const w of ["earl", "benny", "frank", "hank"]) preloadDriver(w, "m_angry");
needPH(["street_lamp_01", "fire_hydrant", "tree_small_02", "island_tree_01", "shrub_01", "shrub_03"]); needTex(["leafy_grass"]);
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
preloadActor("ron", ["rest", "blink", "talk", "m_happy", "m_happy_talk"]);
const snowT: THREE.Texture[] = [];
for (const f of ["snow_02.jpg", "snow_02_n.jpg"]) PRE.push(new THREE.TextureLoader().loadAsync(staticFile("winter/" + f)).then((t) => { snowT.push(t); t.userData.f = f; }));

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const L3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// boat world placement in the lake set (see wlake.ts: BX = dock side + 1.3, BZ = dock end + 3.6, bow toward -z)
const BX = LAKE.dockX + 2.2 + 1.3, BZ = LAKE.dockZ1 + 3.6, STERN: V3 = [BX, 0.55, BZ + 2.9];

const lakeShots = [
  // s30: skim low over the glitter toward the moored boat (sun ahead-right, boat backlit), then swing round its bow and
  // rise to the gunwale so the sun comes round behind the lens and Ron is lit, line out, eyes closed
  lakeShot("s30", 0, (u) => { const k = ease(u), th = -0.25 + 1.35 * k, r = 17 - 11 * k, h = 0.38 + 0.85 * ease((u - 0.45) / 0.55);
    return { pos: [BX + 0.3 + Math.sin(th) * r * 0.85, h, BZ - Math.cos(th) * r], look: L3([BX - 0.3, 0.9, BZ + 0.6], [BX + 0.3, 1.05, BZ + 1.3], k), fov: 40 }; }, { dof: 0.3 }),
  // s31: arc round the stern from the port quarter to the starboard quarter, ending square on the WINTER lettering
  lakeShot("s31", 2, (u) => { const k = ease(u), th = -0.9 + 1.12 * k, r = 5.6 - 1.5 * k;
    return { pos: [STERN[0] + 0.5 + Math.sin(th) * r, 1.95 - 0.95 * k, STERN[2] + Math.cos(th) * r], look: L3([BX, 1.0, BZ + 1.6], [BX + 0.45, 0.62, BZ + 2.7], k), fov: 40 }; }, { dof: 0.3 }),
  lakeShot("wide", 4, (): Cam => ({ pos: [24, 5.5, 22], look: [-4, 1.0, -30], fov: 50 })),
  lakeShot("transom", 5, (): Cam => ({ pos: [STERN[0] + 1.3, 0.75, STERN[2] + 3.0], look: [BX, 0.5, BZ + 2.9], fov: 36 })),
  lakeShot("boat", 6, (): Cam => ({ pos: [BX + 6.5, 0.7, BZ - 3.5], look: [BX, 0.8, BZ + 0.2], fov: 42 })),
  lakeShot("far", 14, (): Cam => ({ pos: [0, 40, 30], look: [0, 20, -400], fov: 50 })),
  lakeShot("ron", 7, (): Cam => ({ pos: [BX + 3.2, 1.3, BZ + 2.2], look: [BX + 0.5, 1.0, BZ + 1.4], fov: 38 }), { dof: 0.4 }),
];

function buildLakeDev(root: THREE.Group) {
  const L = buildLake(root);
  return { root: L.root, update: (ctx: Ctx) => {
    const key = ctx.shot.key, u = ctx.u;
    L.ronPose.face = key === "s31" ? (u > 0.5 && u < 0.86 ? "m_happy" : u >= 0.86 ? "m_wink" : "m_happy_blink") : "m_happy_blink";
    L.ronPose.lookAt = key === "s31" && u > 0.4 ? ctx.cam.position.clone() : undefined;
    L.ronTip.k = key === "s31" ? Math.min(1, Math.max(0, (u - 0.45) / 0.4)) : 0;
    L.update(ctx); } };
}

// ---- winter street pad for the trailer shots
function buildTrailerDev(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const sT = (f: string, rep: number, color: boolean) => { const b = snowT.find((t) => t.userData.f === f); const t = b ? b.clone() : new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
  const snowM = new THREE.MeshStandardMaterial({ map: sT("snow_02.jpg", 30, true), normalMap: sT("snow_02_n.jpg", 30, false), roughness: 0.82 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), snowM); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; R.add(g);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 200), phMat("asphalt_02", 3.5, { rx: 9 / 3.5, ry: 200 / 3.5, bright: 1.2, rough: 0.8 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, 0); road.receiveShadow = true; R.add(road);
  for (let z = -60; z < 60; z += 18) ph(R, "street_lamp_01", -5.3, 0, z);
  ph(R, "fire_hydrant", 6.1, 0, -3);
  // parked: boat on trailer in the snow (shot 11 / 28)
  const parked = makeBoatOnTrailer({ name: "tape", sold: false, snow: 0.5 }); parked.group.position.set(9, 0, 6); parked.group.rotation.y = 0.35; R.add(parked.group);
  // spring dressing for shot 28 (the snow plane hides): a lawn under the trailer, shrubs and trees behind it.
  // Placed along the shot's view ray from (4.2, 13.5) toward (0.5, -0.87): base + d * dir + lat * (0.87, 0.5)
  const SPR = new THREE.Group(); SPR.visible = false; R.add(SPR);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), phMat("leafy_grass", 2.4, { rx: 200 / 2.4, ry: 200 / 2.4, rough: 0.92, color: "#9fd06e" })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.004; lawn.receiveShadow = true; SPR.add(lawn);
  const at = (d: number, lat: number): [number, number] => [4.2 + 0.5 * d + 0.87 * lat, 13.5 - 0.87 * d + 0.5 * lat];
  for (const [d, lat, n, sc] of [[13, -3.2, "shrub_01", 1.2], [13.5, 0.8, "shrub_03", 1.1], [14, 3.6, "shrub_01", 1.0], [12.5, -5.5, "shrub_03", 1.0]] as [number, number, string, number][]) { const [x, z] = at(d, lat); ph(SPR, n, x, 0, z, { s: sc, ry: d * 1.7 }); }
  for (const [d, lat, n, sc] of [[19, -3.5, "tree_small_02", 1.3], [22, 3.8, "tree_small_02", 1.5], [28, -0.5, "island_tree_01", 1.0], [33, 6.5, "island_tree_01", 0.9], [35, -7.5, "tree_small_02", 1.6]] as [number, number, string, number][]) { const [x, z] = at(d, lat); ph(SPR, n, x, 0, z, { s: sc, ry: d }); }
  // towed: van + trailer + boat (shot 10)
  const van = makeRealCar("mercedesbenzsprinter", { color: "#eef0f2", lights: true, driver: { who: "ron", face: "m_happy" } }); R.add(van);
  // the queue the van tows past (shot 10): frosted cars on the far side with their drivers staring at the boat
  const qcols = ["#b3262e", "#2c6aa8", "#d8d8d4", "#3f7a4b"], qdrv = ["earl", "benny", "frank", "hank"], queue = qcols.map((c, i) => { const q = makeRealCar("teslamodel3", { color: c, driver: { who: qdrv[i], face: "m_angry" } }); q.position.set(9 + i * 6.2, 0, 7.5); q.rotation.y = Math.PI; poseRealCar(q, 0, 0); R.add(q); return q; });
  // Ron at the wheel (the van's flat driver card is replaced by the actor): the left arm waves out of the open window at the queue
  (van.userData.realDriver as THREE.Object3D | undefined)?.removeFromParent();
  const ronA = createActor("ron"); R.add(ronA);
  const tow = makeBoatOnTrailer({ name: "tape", sold: true, snow: 0 }); R.add(tow.group);
  const pApi = parked.boat.userData.api as BoatApi, ptApi = parked.trailer.userData.api as TrailerApi, tApi = tow.boat.userData.api as BoatApi, ttApi = tow.trailer.userData.api as TrailerApi;
  return { root: R, update: (ctx: Ctx) => {
    let o: THREE.Object3D = root; while (o.parent) o = o.parent;
    applyWinterLook(o as THREE.Scene, ctx.cam.position);
    const t = ctx.t, k = ctx.shot.key;
    const snow = k === "tSnow" ? 0.15 + 0.85 * ease(ctx.u) : k === "tSpring" ? 0.5 * (1 - ease(ctx.u)) : 0.6;
    pApi.setSnow(snow); ptApi.setSnow(snow); pApi.update(t);
    SPR.visible = k === "tSpring"; g.visible = !SPR.visible;
    queue.forEach((q) => { q.visible = k === "tTrack"; });   // the queue is only for the tow past (shot 10); in 11 / 28 it would sit under the parked boat
    // the van drives along +x at 4 m/s; the trailer follows the hitch ball
    const x = -12 + (t - 10) * 4.0, rear = (van.userData.rear as number) ?? -2.9;
    van.position.set(x, 0, -1.8); van.rotation.y = 0; poseRealCar(van, 0, x / 0.36);
    ronA.position.set(x + 0.92, 0.53, -1.8 - 0.45); ronA.clearWalk();
    ronA.pose = { heading: Math.PI / 2, legs: "sit", sit: { height: 0.55 }, face: "m_happy_talk", talk: true, lookAt: ctx.cam.position.clone(),
      left: { at: v3(x + 1.2, 1.72 + 0.12 * Math.sin(t * 9), -1.8 - 1.3), hand: "wave" }, right: { at: v3(x + 1.6, 1.38, -1.8 - 0.5), hand: { grip: 0.013 } } };
    ronA.visible = k === "tTrack"; if (ronA.visible) ronA.update(t, ctx.cam);
    const hitch = tow.trailer.userData.hitch as THREE.Vector3; tow.group.position.set(x + rear - 0.12 - hitch.x, 0, -1.8); tow.group.rotation.y = 0;
    ttApi.roll((tow.group.position.x) / 0.33); tApi.update(t, 0.25);
  } };
}
const tShot = (key: string, a: number, cam: (u: number, t: number) => Cam, extra: Record<string, unknown> = {}) => ({ key, a, tod: "day" as const, sunEl: 22, sunAz: 2.4, shadowR: 14, autoDrivers: false, cam, ...extra });
const trailerShots = [
  tShot("tSnow", 8, (): Cam => ({ pos: [4.2, 1.3, 13.5], look: [8.6, 1.0, 5.8], fov: 46 })),
  // 10: Ron at the wheel in the windscreen with the boat in tow behind him, the queue's drivers looking on; then it swings back along the hull
  tShot("tTrack", 10, (u, t): Cam => { const x = -12 + (t - 10) * 4.0, k = ease((u - 0.4) / 0.55);
    const a: Cam = { pos: [x + 6.0, 2.4, -6.8], look: [x - 1.8, 1.35, -1.8], fov: 44 } /* high front three-quarter: Ron waving in the cab AND the boat in tow behind */, b: Cam = { pos: [x + 1.0, 2.1, -7.6], look: [x - 5.2, 1.2, -1.8], fov: 46 };   // stays on the same side (the old swing passed through the van): pans back along to the boat
    return { pos: L3(a.pos, b.pos, k), look: L3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k }; }),
  tShot("tHitch", 12, (u, t): Cam => { const x = -12 + (t - 10) * 4.0; return { pos: [x - 3.4, 0.9, 1.0], look: [x - 3.7, 0.55, -1.8], fov: 40 }; }, { dof: 0.5 }),
  tShot("tSpring", 13, (): Cam => ({ pos: [4.2, 1.3, 13.5], look: [8.6, 1.0, 5.8], fov: 46 })),
];
export const SETS: SetModule[] = [
  { name: "lakeDev", ink: 0.0001, grade: { sat: -0.05, con: 0.02, bright: 0.02, vig: 0.14, bloom: 0.45, ao: 2.0, film: true }, build: buildLakeDev, shots: lakeShots },
  { name: "trailerDev", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true }, build: buildTrailerDev, shots: trailerShots },
];
