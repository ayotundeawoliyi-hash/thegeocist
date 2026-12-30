// Dev harness for the actor rig (sets/wactor.ts), inside the real Main Street set (sets/wmain.ts) with the sheriff's
// cruiser (sets/wcruiser.ts). Render (from iceland-short/):
//   ENTRY=src/videos/drive/dev/actor.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
// Shots (start second x 30 = first frame):
//   walk 0-3 (profile walk, planted feet)       turnwalk 3-6 (an L-shaped walk: turning over planted feet)
//   ring 6 (8 headings: views + sun shadows)    grip 7 (Ron holds the 6 V torch by its strap)
//   point 8 (Dale points)                       shovel 9-11 (Earl, two hands on the spade)
//   shade 11 (deep building shade)              sit 12 (seated: front, 3/4, side on milk crates)
//   cruiser 13 (Dale behind the wheel, door open)   enter 14-17 (Dale gets into the cruiser)
//   poses 17 (crouch, kneel, bend)              head 18 (head and torso turned apart)
//   hands 19 (grip close-up)                    cast 20 (the new townsfolk)   turnspot 21-23 (turn on the spot)
import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { applyWinterLook } from "./winter";
import { needPH, ph } from "./phProps";
import { buildMainStreet, MainStreet } from "./wmain";
import { makeCruiser, preloadCruiser, setCruiser } from "./wcruiser";
import { poseRealCar } from "../realcars";
import { preloadActor, createActor, Actor } from "./wactor";

needPH(["pastic_torch_6v", "rusted_spade_01", "plastic_crate_02"]);
preloadCruiser();
const FACES = ["rest", "blink", "talk", "talk2", "m_happy", "m_shock", "m_angry", "m_angry_talk", "m_worried", "m_smirk", "m_squint", "m_baffled", "m_wink"];
preloadActor("ron", FACES); preloadActor("dale", FACES); preloadActor("earl", ["rest", "blink", "m_worried", "m_shock", "m_happy", "talk"]);
const TOWN = ["gus", "mort", "bud", "stan", "vic", "rex", "hal", "ike", "jim", "kurt", "moe", "wes"];
for (const w of TOWN) preloadActor(w, ["rest", "blink", "m_happy", "talk"]);

const SW = 0.12;   // sidewalk top
let A: Record<string, Actor> = {};
const P: Record<string, THREE.Object3D> = {};
let ms: MainStreet | null = null, car: THREE.Group;
const SEAT = { x: 0.1, y: 0.56, z: -0.37, floor: 0.31 };   // probed: cushion top 0.56, floor 0.31, headliner 1.25   // the cruiser's driver seat in car space (hips over x, cushion top y, floor y)

function build(root: THREE.Group) {
  ms = buildMainStreet(root, {});
  const R = new THREE.Group(); root.add(R);
  A = { ron: createActor("ron"), dale: createActor("dale"), earl: createActor("earl"), ronS: createActor("ron", { seed: 3 }), daleC: createActor("dale", { head: 0.3, seed: 4 }) };
  for (let i = 0; i < 8; i++) A["ring" + i] = createActor(i % 2 ? "dale" : "ron", { seed: i * 1.7 });
  for (let i = 0; i < 3; i++) A["sit" + i] = createActor("ron", { seed: 11 + i });
  for (let i = 0; i < 3; i++) A["pose" + i] = createActor(["earl", "ron", "dale"][i], { seed: 21 + i });
  for (const w of TOWN) A[w] = createActor(w);
  for (const a of Object.values(A)) R.add(a);
  // Ron's 6 V torch held by its top strap: torch z (lens axis, also the strap's axis) along the socket's grip axis (x),
  // torch up (to the strap) along socket -y, so the body hangs below the closed fingers
  P.torch = ph(new THREE.Group(), "pastic_torch_6v", -0.035, 0.068, 0, { rz: Math.PI, ry: Math.PI / 2 });
  P.torchHold = new THREE.Group(); P.torchHold.add(P.torch); A.ron.socket("right").add(P.torchHold);
  // Earl's spade with two grip goals: the D handle (bar along the spade's x) and the shaft (axis along the spade's y)
  P.spade = new THREE.Group(); ph(P.spade, "rusted_spade_01", 0, 0, 0); R.add(P.spade);
  P.gripTop = new THREE.Object3D(); P.gripTop.position.set(0, 0.555, 0); P.spade.add(P.gripTop);
  P.gripShaft = new THREE.Object3D(); P.gripShaft.position.set(0, 0.12, 0); P.gripShaft.rotation.set(0, 0, Math.PI / 2); P.spade.add(P.gripShaft);
  // three upturned milk crates (seat top 0.254 m) for the seated sheet
  P.crates = new THREE.Group(); R.add(P.crates);
  for (let i = 0; i < 3; i++) ph(P.crates, "plastic_crate_02", -7.0, SW, -53.65 + i * 0.95, { ry: [0, 0.8, Math.PI / 2][i] });
  // the cruiser parked at the left kerb heading +z: the driver's door faces the road
  car = makeCruiser({ driver: false }); car.position.set(-3.75, 0, -62); car.rotation.y = -Math.PI / 2; R.add(car);
  // probe the driver's seat: what a ray straight down meets at a few points along the seat (car space)
  car.updateMatrixWorld(true); const rc = new THREE.Raycaster(), out: string[] = [];
  for (const x of [-0.2, -0.05, 0.1, 0.25, 0.4]) {
    rc.set(car.localToWorld(new THREE.Vector3(x, 1.3, -0.37)), new THREE.Vector3(0, -1, 0));
    const hits = rc.intersectObject(car, true).filter((h) => (h.object as THREE.Mesh).visible).map((h) => car.worldToLocal(h.point.clone()).y.toFixed(2));
    out.push(`x${x}:${hits.slice(0, 6).join("/")}`);
  }
  console.warn("SEATPROBE " + out.join("  "));
  return R;
}
const carPt = (x: number, y: number, z: number) => car.localToWorld(new THREE.Vector3(x, y, z));
const hideAll = (keep: string[]) => { for (const [n, a] of Object.entries(A)) a.visible = keep.includes(n); };

// sun: w = yaw of the direction toward the sun (Main Street's own sun is w = 0.94: from +x, +z)
const S = (key: string, a: number, pos: V3, look: V3, fov = 40, extra: Record<string, unknown> = {}, w = 0.94) => ({ key, a, tod: "day" as const, sunEl: 22, shadowR: 8, near: 0.03,
  sunAz: w - Math.atan2(look[0] - pos[0], look[2] - pos[2]), cam: (): Cam => ({ pos, look, fov }), ...extra });
const shots = [
  S("walk", 0, [-1.7, 0.85, -50.05], [-6.6, 0.62, -50.05], 40),
  S("turnwalk", 3, [-2.4, 2.1, -47.0], [-6.7, 0.35, -49.9], 40),
  S("ring", 6, [-2.2, 1.45, -50.45], [-6.8, 0.55, -50.45], 44),
  S("grip", 7, [-5.0, 1.15, -51.2], [-6.75, 0.72, -50.85], 38),
  S("point", 8, [-4.4, 1.2, -49.6], [-6.5, 0.85, -50.6], 42),
  S("shovel", 9, [-4.1, 1.15, -51.6], [-6.5, 0.6, -50.7], 44),
  S("shade", 11, [1.0, 1.4, 20.5], [7.2, 0.8, 22.0], 44),
  S("sit", 12, [-1.6, 1.0, -52.7], [-7.0, 0.42, -52.7], 44),
  S("cruiser", 13, [-1.3, 1.15, -61.4], [-3.3, 0.85, -62.0], 50),
  S("enter", 14, [-0.4, 1.35, -59.6], [-3.0, 0.75, -62.0], 50),
  S("poses", 17, [-2.6, 1.15, -49.8], [-7.0, 0.5, -49.8], 44),
  S("head", 18, [-3.7, 1.15, -50.4], [-6.8, 0.8, -50.4], 40),
  S("hands", 19, [-6.35, 0.86, -50.55], [-6.72, 0.68, -50.95], 34),
  S("cast", 20, [-1.9, 1.5, -50.6], [-7.0, 0.6, -50.6], 46),
  S("turnspot", 21, [-3.6, 1.1, -50.4], [-6.8, 0.75, -50.4], 40),
];

function animate(t: number, cam: THREE.Camera) {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const a of Object.values(A)) { a.pose = {}; a.clearWalk(); }
  const { ron, dale, earl } = A;
  P.torchHold.visible = false; P.spade.visible = false; P.crates.visible = false;
  let door = 0;
  const carFwd = () => Math.atan2(carPt(1, 0, 0).x - car.position.x, carPt(1, 0, 0).z - car.position.z);
  if (t < 3) {   // a profile walk along the sunlit sidewalk
    hideAll(["ron"]); ron.position.set(-6.6, SW, -49.25); ron.walk([[-6.6, 0, -49.25], [-6.6, 0, -50.85]], 0.1, 0.6, 0.4);
  } else if (t < 6) {   // walk, turn the corner, walk away from it: the body turns over planted feet
    hideAll(["ron"]); ron.position.set(-6.2, SW, -49.0); ron.walk([[-6.2, 0, -49.0], [-6.2, 0, -49.95], [-7.25, 0, -49.95]], 3.05, 0.6, 0.4);
  } else if (t < 7) {   // eight headings in a row: torso, head and hat views, and the sun's view in the shadows
    const keep: string[] = [];
    for (let i = 0; i < 8; i++) { const a = A["ring" + i]; keep.push("ring" + i); a.position.set(i < 4 ? -6.3 : -7.4, SW, -51.45 + (i % 4) * 0.68 + (i < 4 ? 0 : 0.3)); a.pose = { heading: (i * Math.PI) / 4 + Math.PI / 2 }; }
    hideAll(keep);
  } else if (t < 8) {   // Ron lifts the torch by its strap and looks at it
    hideAll(["ron"]); ron.position.set(-6.8, SW, -50.6); P.torchHold.visible = true;
    const u = t - 7, lift = 0.62 + 0.06 * Math.sin(u * Math.PI);
    ron.pose = { heading: Math.PI / 2 - 0.5, face: "m_happy", right: { at: v(-6.62, SW + lift, -50.8), hand: { grip: 0.011 }, aim: v(0, -1, 0), palm: v(0.3, 0, 1) }, lookAt: v(-6.6, SW + 0.45, -50.8) };
  } else if (t < 9) {   // Dale points up the street, talking
    hideAll(["dale"]); dale.position.set(-6.6, SW, -50.6);
    dale.pose = { heading: Math.PI / 2 + 0.3, face: "m_angry", talk: true, lookAt: v(-3, 1.2, -48.0), right: { at: v(-6.35, SW + 0.88, -50.25), hand: "point", aim: v(0.7, 0.18, 0.65) } };
  } else if (t < 11) {   // Earl shovels: both hands on the spade, the spade moves, the hands keep their grip
    hideAll(["earl"]); earl.position.set(-6.6, SW, -50.8); P.spade.visible = true;
    const u = (t - 9) / 2, ph = Math.sin(u * Math.PI * 2);
    const top = v(-6.62 + 0.03 * ph, SW + 0.76 + 0.05 * ph, -50.58), tip = v(-6.6 + 0.04 * ph, SW + 0.02 + 0.08 * Math.max(0, ph), -50.05);
    const ax = top.clone().sub(tip).normalize(), sp = P.spade;
    sp.position.copy(tip).addScaledVector(ax, 0.503); sp.quaternion.setFromUnitVectors(v(0, 1, 0), ax); sp.rotateY(-0.5);
    earl.pose = { heading: 0.55, face: "m_worried", lookAt: tip, right: { obj: P.gripTop, hand: { grip: 0.016 } }, left: { obj: P.gripShaft, hand: { grip: 0.017 } } };
  } else if (t < 12) {   // deep shade on the shaded side of the street, Ron at the edge of it
    hideAll(["dale", "ronS"]); dale.position.set(7.0, SW, 22.2); A.ronS.position.set(6.2, SW, 20.9);
    dale.pose = { heading: -Math.PI / 2 - 0.4, face: "m_squint", right: { at: v(6.8, SW + 0.62, 22.35), hand: "fist" } };
    A.ronS.pose = { heading: -Math.PI / 2 + 0.8, face: "m_smirk", lookAt: v(7, 1, 22.2) };
  } else if (t < 13) {   // seated sheet: front, 3/4 and side, each on an upturned milk crate
    hideAll(["sit0", "sit1", "sit2"]); P.crates.visible = true;
    for (let i = 0; i < 3; i++) { const a = A["sit" + i]; a.position.set(-7.0, SW, -53.65 + i * 0.95); a.pose = { heading: [Math.PI / 2, Math.PI / 2 - 0.8, 0][i], legs: "sit", sit: { height: 0.254 }, face: i === 1 ? "m_happy" : "rest" }; }
  } else if (t < 14) {   // Dale behind the wheel, seen through the open driver's door
    hideAll(["daleC"]); door = 1;
    const d = A.daleC; d.position.copy(carPt(SEAT.x, SEAT.floor, SEAT.z));
    const sw = car.userData.steerSpin as THREE.Object3D | undefined; sw?.updateWorldMatrix(true, false);
    const rim = (a: number) => sw ? sw.localToWorld(new THREE.Vector3(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0)) : carPt(0.62, 0.9, -0.37);
    const upC = carPt(0, 1, 0).sub(carPt(0, 0, 0));
    d.pose = { heading: carFwd(), legs: "sit", sit: { height: SEAT.y - SEAT.floor }, face: "m_angry", lookAt: carPt(3, 1.0, -0.37),
      right: { at: rim(Math.PI * 0.8), hand: { grip: 0.013 }, aim: upC }, left: { at: rim(Math.PI * 0.2), hand: { grip: 0.013 }, aim: upC } };
  } else if (t < 17) {   // Dale gets in: from the road outside the open door into the seat
    hideAll(["daleC"]); door = 1;
    const d = A.daleC; d.position.copy(carPt(-0.05, 0, -1.25));
    d.enter({ t0: 14.4, from: carPt(-0.05, 0, -1.25), seat: carPt(SEAT.x, SEAT.floor, SEAT.z), height: SEAT.y - SEAT.floor, heading: carFwd(), dur: 1.8 });
    d.pose = { face: "m_angry" };
  } else if (t < 18) {   // crouch, kneel, bend
    hideAll(["pose0", "pose1", "pose2"]);
    A.pose0.position.set(-7.0, SW, -51.0); A.pose0.pose = { heading: Math.PI / 2 - 0.4, legs: "crouch", face: "m_worried", right: { at: v(-6.75, SW + 0.12, -50.85), hand: "open" } };
    A.pose1.position.set(-7.0, SW, -49.8); A.pose1.pose = { heading: Math.PI / 2 + 0.2, legs: "kneel", face: "m_squint" };
    A.pose2.position.set(-7.0, SW, -48.7); A.pose2.pose = { heading: Math.PI / 2 - 1.2, bend: 0.6, face: "m_baffled", right: { at: v(-6.75, SW + 0.25, -48.9), hand: "point", aim: v(0.2, -1, 0) } };
  } else if (t < 19) {   // head and torso apart: Ron's body in profile, his head turned to camera; Dale facing camera, looking off
    hideAll(["ron", "dale"]); ron.position.set(-6.8, SW, -51.0); dale.position.set(-6.8, SW, -49.8);
    ron.pose = { heading: Math.PI, lookAt: v(-3.7, 1.15, -50.4), face: "m_smirk" };
    dale.pose = { heading: Math.PI / 2, lookAt: v(-6.8, 1.2, -45.0), face: "m_worried" };
  } else if (t < 20) {   // close-up of the gripping hand
    hideAll(["ron"]); ron.position.set(-6.8, SW, -50.6); P.torchHold.visible = true;
    ron.pose = { heading: Math.PI / 2 - 0.5, right: { at: v(-6.62, SW + 0.62, -50.8), hand: { grip: 0.011 }, aim: v(0, -1, 0), palm: v(0.3, 0, 1) }, lookAt: v(-6.6, SW + 0.45, -50.8) };
  } else if (t < 21) {   // the new townsfolk
    hideAll(TOWN); TOWN.forEach((w, i) => { const a = A[w]; a.position.set(-6.2 - Math.floor(i / 4) * 0.8, SW, -51.75 + (i % 4) * 0.76 + (Math.floor(i / 4) % 2) * 0.35); a.pose = { heading: Math.PI / 2 + ((i % 3) - 1) * 0.35, face: i % 4 === 0 ? "m_happy" : "rest", talk: i % 5 === 2 }; });
    A.gus.pose.right = { at: v(-6.0, SW + 0.95, -51.95), hand: "wave" };
  } else {   // a turn on the spot: front -> back -> front, two small steps each way
    hideAll(["ron"]); ron.position.set(-6.8, SW, -50.4);
    ron.pose = { heading: Math.PI / 2 }; ron.turnTo(21.4, -Math.PI / 2 + 0.01, 0.2).turnTo(22.4, Math.PI / 2, 0.2);
  }
  setCruiser(car, { t, door, headlights: false, icon: false }); poseRealCar(car, 0, 0);
  for (const a of Object.values(A)) if (a.visible) a.update(t, cam);
}
let sc: THREE.Scene | null = null;
export const SETS: SetModule[] = [{ name: "actor", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } applyWinterLook(sc, ctx.cam.position); ms?.update(ctx.cam.position, ctx.t); animate(ctx.t, ctx.cam); } }; },
  shots }];
