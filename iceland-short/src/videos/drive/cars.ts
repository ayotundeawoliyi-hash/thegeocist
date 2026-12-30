// Code-built glossy cars for the drive short (Ricks-Clips look: clearcoat paint reflecting the sky env, chrome,
// dark tinted glass, glowing lights, a thin ink outline on the body).
//
// ============================== API (read this, set builders) ==============================
// Car space: +x = front, y = up, z = width (+z = the car's RIGHT side, -z = LEFT), 1 unit = 1 m, wheels on y = 0.
//   A car driving toward world -z has rotation.y = PI/2 (toward +z: -PI/2, toward +x: 0, toward -x: PI).
// makeCar(type, opts) -> THREE.Group
//   type: "sedan" | "suv" | "pickup" (Texas crew-cab truck / Aussie ute) | "hatch" (small European 5-door, the London rental)
//         | "cab" (London black cab, TAXI sign) | "kei" (Japanese kei box car) | "classic" (1950s two-tone, chrome, fins) | "van"
//   opts: { color, color2? (classic roof/insert, cab sign), plate? (text), plateStyle?: "uk"|"us"|"jp"|"au"|"ws"|"in",
//           rhd?: boolean (right-hand drive: driver on the RIGHT, +z; default true for uk/jp/au/ws/in plates),
//           interior?: boolean (POV-ready: near-clear windscreen, no ink inside; use with addDashboard),
//           lights?: boolean (head + tail lights on at build), hubcaps?: boolean (full chrome wheel covers; good for the crash gag),
//           lite?: boolean (distant traffic: doors fixed shut, no cockpit, ~40 draw calls),
//           driver?: string | false (sprite for the automatic driver card; false = empty car) }
//   Car length / width: sedan 4.9x1.86, suv 4.84x1.94, pickup 5.56x1.96, hatch 4.1x1.78, cab 4.58x1.8, kei 3.4x1.48,
//   classic 5.2x1.96, van 5.3x2.0 (m). car.userData.len = half length (front bumper at x = +len).
// Runtime helpers (deterministic: pass absolute values computed from t):
//   spinWheels(car, metres)            wheels rolled by the total distance travelled (works for every vehicle incl. buses)
//   steer(car, rad)                    front-wheel steering angle (+ = turn left)
//   openDoor(car, "fl"|"fr"|"rl"|"rr", k 0..1)  real hinged door (outer skin + window + inner door card) swings out ~65 deg
//                                       (classic and van have only fl/fr; the cab's rear doors are rear-hinged)
//   setWipers(car, angleRad)           two wiper arms on the windscreen base; 0 = parked, ~1.7 = fully up. Sweep: 0 -> 1.7 -> 0 in ~1.2 s
//   setIndicator(car, "l"|"r", on)     amber front/rear/mirror lamps of that side (blink it yourself: on = Math.floor(t*3)%2===0)
//   setLights(car, on)                 headlight lenses + tail lights glow, faint beam cones and a light pool on the road ahead
//   crumple(car, k 0..1)               front end crushes: bonnet buckles up, bumper pushed in, cracked headlight, plate bent
//                                       car.userData.hubcap: the front-left hubcap (Object3D). To make it fly: root.attach(hub) then animate.
//                                       car.userData.steam: local point (Vector3) above the bonnet for a steam emitter (moves with crumple)
//   setBrake(car, on)                  brighter tail lights
// car.userData (every vehicle, cars and big ones): driverSeat / passengerSeat (HIP points on the seat cushion; rhd = driver on +z),
//   eye (driver eye, for the POV camera), look, driverHead, beltY (bottom of the driver's side window), roofTop (INNER roof /
//   ceiling above the driver: headliner, canopy underside, or the bus cab ceiling = underside of the upper deck),
//   kind ("sedan".."van" | "doubleDecker" | "rickshaw" | "decoTruck" | "samoaBus"), driver (opts.driver), noDriver (set by
//   addDashboard, openDoor(k > 0.01) and crumple(k > 0.01): hero cars the set dresses itself), rhd, len, width, type, hubcap,
//   hubcaps[], steam, doors{fl..}, wheelR. Glass is see-through enough for the driver card to read through it.
// seated(car, spriteKey, "driver"|"passenger", s?) -> Act props for a card sitting in the car (= inSeat from ./cast).
// addDashboard(car, { rhd?, mph?, rpm?, gear?, msg1?, msg2? }) -> Group: the driver-seat cockpit (cluster with gauges and a centre
//   screen, steering wheel on the driver side, two stalks, infotainment, vents with LEDs, climate, mirror, visors, door cards).
//   Use on makeCar(type, { interior: true, rhd }). Camera: car.localToWorld(car.userData.eye.clone()), look at userData.look, fov 80-90.
//   setDashText(car, msg1, msg2)  change the cluster's message lines (e.g. "LAP 7")
//   setStalk(car, k, side = "l")  flick a stalk: k -1 (down) .. 1 (up). On RHD cars the LEFT stalk is the wipers (the gag)
//   setClusterArrow(car, on, dir = "l"|"r"|"both")  green indicator arrow(s) on the cluster
// Big vehicles (same runtime helpers where they make sense: spinWheels, setLights, setIndicator):
//   (all take driver?: string | false like makeCar)
//   doubleDecker({ color?, route?, dest?, plate?, lights? })  red London bus 10.2 x 2.5 x 4.35 m: lofted rounded shell, raked
//     wraparound windscreen with a real driver's cab behind it (RHD), glazed entrance door on the LEFT (-z), rear-corner
//     staircase window, wheel arches with wells, "TheGeocist" ad panel on both sides, glowing destination blind.
//   rickshaw({ color?, color2?, plate?, lights? })  Bajaj-style auto-rickshaw (green body, yellow canvas hood, 3 wheels), 2.65 m.
//     userData.driverSeat (centre front) and passengerSeat (rear bench).
//   decoTruck({ color?, plate?, lights? })  Indian painted truck 7.6 m, "HORN OK PLEASE" on the back. userData.driverSeat (RHD).
//   samoaBus({ color?, color2?, name?, lights? })  colourful wooden Samoan bus 8.2 m, open windows, benches. userData.driverSeat.
// Ink: body paint / bumpers / tyres carry userData.ink 0.0019; small parts are noInk. Needs scene.environment (world.ts sets it).
// Performance: geometry is built once per type and shared; a full car is ~70-90 draw calls, lite ~35.
// ============================================================================================
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, fit, LAT } from "./kit";
import { inSeat } from "./cast";

export type CarType = "sedan" | "suv" | "pickup" | "hatch" | "cab" | "kei" | "classic" | "van";
export type PlateStyle = "uk" | "us" | "jp" | "au" | "ws" | "in";
export type DoorKey = "fl" | "fr" | "rl" | "rr";
export type CarOpts = { color?: string; color2?: string; plate?: string; plateStyle?: PlateStyle; rhd?: boolean; interior?: boolean; lights?: boolean; hubcaps?: boolean; lite?: boolean; driver?: string | false };
type P2 = [number, number];
type SP = { p: THREE.Vector3; n: THREE.Vector3 };
const PI = Math.PI;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const spow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
const cl01 = (x: number) => Math.min(1, Math.max(0, x));
function profile(pts: P2[]) {
  return (x: number) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (x <= x1) { const t = (x - x0) / (x1 - x0), e = (1 - Math.cos(t * PI)) / 2; return y0 + (y1 - y0) * e; } }
    return pts[pts.length - 1][1];
  };
}

// ---------------- type specs ----------------
type Spec = {
  LEN: number; W: number; axF: number; axR: number; WR: number; ARCH: number; TRACK: number; plan: number; tyreW: number;
  top: P2[]; bot: P2[]; roof: P2[]; box: P2; cab: P2; roofPanel: P2; bPillar: P2; cPillar: number; tumble: number;
  doors: number[]; rearHinge?: boolean;
  head: { style: "bar" | "split" | "swept" | "round" | "rect"; y: number; inner: number; outer: number; h: number };
  grille: { style: "ev" | "bars" | "truck" | "oval" | "classic" | "kei" | "van" | "mesh"; top: number; bot: number; w: number };
  tail: { style: "bar" | "vertical" | "corner" | "fin"; y: number };
  plateF: number; plateR: number; seat: [number, number, number]; rearSeat?: number;
  wheel: "alloy5" | "alloy10" | "steel" | "dish" | "truck"; lower: "paint" | "plastic"; bed?: P2; name: string; seatCol: string; extras: string[];
};
const SPECS: Record<CarType, Spec> = {
  sedan: { LEN: 2.45, W: 0.93, axF: 1.45, axR: -1.45, WR: 0.37, ARCH: 0.45, TRACK: 0.8, plan: 6, tyreW: 0.24,
    top: [[-2.45, 0.60], [-2.38, 0.82], [-2.18, 0.95], [-1.85, 1.00], [-1.5, 1.01], [-0.6, 0.995], [0.4, 0.975], [1.0, 0.945], [1.6, 0.885], [2.1, 0.80], [2.36, 0.70], [2.45, 0.55]],
    bot: [[-2.45, 0.44], [-2.3, 0.31], [-2.0, 0.25], [2.0, 0.25], [2.3, 0.31], [2.45, 0.42]],
    roof: [[-1.66, 0.94], [-1.35, 1.12], [-0.95, 1.31], [-0.5, 1.41], [0.05, 1.435], [0.35, 1.395], [0.68, 1.2], [1.04, 0.92]],
    box: [0.42, 0.55], cab: [-1.66, 1.04], roofPanel: [-0.85, 0.42], bPillar: [-0.34, -0.22], cPillar: -0.78, tumble: 0.24, doors: [-0.98, -0.28, 0.98],
    head: { style: "bar", y: 0.75, inner: 0.48, outer: 0.87, h: 0.12 }, grille: { style: "ev", top: 0.585, bot: 0.43, w: 0.66 }, tail: { style: "bar", y: 0.86 },
    plateF: 0.5, plateR: 0.64, seat: [-0.1, 0.56, 0.38], rearSeat: -0.95, wheel: "alloy5", lower: "paint", name: "AVENTA", seatCol: "#2c2e35", extras: ["antenna"] },
  suv: { LEN: 2.42, W: 0.97, axF: 1.45, axR: -1.45, WR: 0.43, ARCH: 0.52, TRACK: 0.84, plan: 7, tyreW: 0.27,
    top: [[-2.42, 0.80], [-2.36, 1.08], [-2.25, 1.18], [-1.6, 1.22], [0.0, 1.2], [1.05, 1.17], [1.7, 1.14], [2.2, 1.1], [2.38, 1.04], [2.42, 0.84]],
    bot: [[-2.42, 0.58], [-2.25, 0.42], [-1.9, 0.36], [1.9, 0.36], [2.25, 0.44], [2.42, 0.6]],
    roof: [[-2.3, 1.16], [-2.22, 1.62], [-2.05, 1.8], [-1.0, 1.84], [0.25, 1.84], [0.62, 1.74], [1.0, 1.42], [1.28, 1.14]],
    box: [0.26, 0.32], cab: [-2.3, 1.28], roofPanel: [-2.05, 0.55], bPillar: [-0.25, -0.12], cPillar: -1.45, tumble: 0.16, doors: [-0.92, -0.185, 0.92],
    head: { style: "split", y: 0.96, inner: 0.4, outer: 0.92, h: 0.14 }, grille: { style: "bars", top: 0.95, bot: 0.62, w: 0.5 }, tail: { style: "vertical", y: 1.1 },
    plateF: 0.52, plateR: 0.78, seat: [0.05, 0.78, 0.4], rearSeat: -0.85, wheel: "alloy10", lower: "plastic", name: "TERRAMO", seatCol: "#2c2e35", extras: ["rails"] },
  pickup: { LEN: 2.78, W: 0.98, axF: 1.85, axR: -1.85, WR: 0.44, ARCH: 0.53, TRACK: 0.86, plan: 8, tyreW: 0.29,
    top: [[-2.78, 0.9], [-2.74, 1.24], [-2.6, 1.28], [-0.6, 1.28], [0.6, 1.24], [1.4, 1.22], [2.2, 1.2], [2.6, 1.17], [2.75, 1.1], [2.78, 0.86]],
    bot: [[-2.78, 0.66], [-2.6, 0.46], [-2.3, 0.42], [2.3, 0.42], [2.6, 0.48], [2.78, 0.66]],
    roof: [[-0.72, 1.2], [-0.66, 1.7], [-0.55, 1.92], [0.55, 1.94], [0.9, 1.84], [1.25, 1.5], [1.55, 1.18]],
    box: [0.22, 0.28], cab: [-0.72, 1.55], roofPanel: [-0.55, 0.8], bPillar: [0.28, 0.42], cPillar: -0.4, tumble: 0.14, doors: [-0.66, 0.35, 1.3],
    head: { style: "split", y: 1.0, inner: 0.48, outer: 0.94, h: 0.17 }, grille: { style: "truck", top: 1.08, bot: 0.66, w: 0.58 }, tail: { style: "vertical", y: 1.05 },
    plateF: 0.52, plateR: 0.6, seat: [0.62, 0.86, 0.42], rearSeat: -0.28, wheel: "truck", lower: "plastic", bed: [-2.68, -0.84], name: "RANCHO", seatCol: "#3a3026", extras: ["steps"] },
  hatch: { LEN: 2.05, W: 0.89, axF: 1.28, axR: -1.28, WR: 0.34, ARCH: 0.42, TRACK: 0.77, plan: 5, tyreW: 0.21,
    top: [[-2.05, 0.7], [-2.0, 0.92], [-1.9, 0.98], [-1.2, 1.0], [0.3, 0.98], [0.9, 0.95], [1.45, 0.88], [1.85, 0.8], [2.0, 0.7], [2.05, 0.55]],
    bot: [[-2.05, 0.46], [-1.9, 0.3], [-1.6, 0.26], [1.6, 0.26], [1.9, 0.3], [2.05, 0.44]],
    roof: [[-1.95, 0.98], [-1.9, 1.3], [-1.75, 1.47], [-0.8, 1.52], [0.1, 1.52], [0.45, 1.42], [0.75, 1.18], [0.98, 0.94]],
    box: [0.34, 0.42], cab: [-1.95, 0.98], roofPanel: [-1.72, 0.38], bPillar: [-0.42, -0.3], cPillar: -1.3, tumble: 0.2, doors: [-0.85, -0.36, 0.85],
    head: { style: "swept", y: 0.8, inner: 0.4, outer: 0.83, h: 0.15 }, grille: { style: "mesh", top: 0.6, bot: 0.38, w: 0.55 }, tail: { style: "corner", y: 0.95 },
    plateF: 0.48, plateR: 0.66, seat: [-0.2, 0.6, 0.37], rearSeat: -0.95, wheel: "alloy5", lower: "paint", name: "PICO", seatCol: "#34363d", extras: ["rearWiper", "spoiler"] },
  cab: { LEN: 2.29, W: 0.9, axF: 1.5, axR: -1.42, WR: 0.34, ARCH: 0.43, TRACK: 0.76, plan: 5, tyreW: 0.2,
    top: [[-2.29, 0.6], [-2.27, 0.88], [-2.18, 0.98], [-1.9, 1.02], [-1.0, 1.03], [0.4, 1.02], [1.1, 0.99], [1.6, 0.93], [1.98, 0.84], [2.2, 0.74], [2.29, 0.56]],
    bot: [[-2.29, 0.4], [-2.18, 0.29], [-1.95, 0.26], [1.95, 0.26], [2.18, 0.3], [2.29, 0.42]],
    roof: [[-1.98, 0.98], [-1.95, 1.3], [-1.86, 1.62], [-1.68, 1.77], [-1.2, 1.82], [0.3, 1.83], [0.62, 1.78], [0.85, 1.62], [1.05, 1.35], [1.22, 0.98]],
    box: [0.2, 0.3], cab: [-1.98, 1.22], roofPanel: [-1.7, 0.62], bPillar: [-0.27, -0.15], cPillar: -1.5, tumble: 0.15, doors: [-0.96, -0.21, 1.04], rearHinge: true,
    head: { style: "round", y: 0.78, inner: 0.55, outer: 0.77, h: 0.1 }, grille: { style: "oval", top: 0.78, bot: 0.5, w: 0.3 }, tail: { style: "vertical", y: 0.86 },
    plateF: 0.42, plateR: 0.64, seat: [0.15, 0.66, 0.38], rearSeat: -1.0, wheel: "dish", lower: "paint", name: "HACKNEY", seatCol: "#25262b", extras: ["taxi"] },
  kei: { LEN: 1.7, W: 0.74, axF: 1.15, axR: -1.15, WR: 0.29, ARCH: 0.36, TRACK: 0.64, plan: 7, tyreW: 0.16,
    top: [[-1.7, 0.58], [-1.69, 0.94], [-1.63, 1.0], [-1.0, 1.02], [0.4, 1.0], [0.95, 0.97], [1.3, 0.9], [1.58, 0.8], [1.7, 0.6]],
    bot: [[-1.7, 0.4], [-1.62, 0.27], [-1.42, 0.24], [1.42, 0.24], [1.62, 0.27], [1.7, 0.42]],
    roof: [[-1.66, 0.98], [-1.655, 1.45], [-1.62, 1.7], [-1.5, 1.78], [0.2, 1.79], [0.5, 1.76], [0.72, 1.6], [0.95, 1.3], [1.12, 0.98]],
    box: [0.14, 0.2], cab: [-1.66, 1.12], roofPanel: [-1.5, 0.45], bPillar: [-0.2, -0.1], cPillar: -1.25, tumble: 0.07, doors: [-0.78, -0.15, 0.78],
    head: { style: "split", y: 0.84, inner: 0.3, outer: 0.7, h: 0.17 }, grille: { style: "kei", top: 0.8, bot: 0.66, w: 0.28 }, tail: { style: "vertical", y: 1.0 },
    plateF: 0.52, plateR: 0.72, seat: [0.12, 0.68, 0.33], rearSeat: -0.75, wheel: "steel", lower: "paint", name: "MOCHI", seatCol: "#3b3d44", extras: ["rearWiper"] },
  classic: { LEN: 2.6, W: 0.98, axF: 1.6, axR: -1.5, WR: 0.36, ARCH: 0.47, TRACK: 0.82, plan: 8, tyreW: 0.2,
    top: [[-2.6, 0.62], [-2.585, 0.84], [-2.45, 0.92], [-1.8, 0.95], [-0.5, 0.945], [0.8, 0.935], [1.8, 0.925], [2.35, 0.9], [2.53, 0.82], [2.6, 0.64]],
    bot: [[-2.6, 0.4], [-2.45, 0.31], [-2.15, 0.28], [2.15, 0.28], [2.45, 0.31], [2.6, 0.42]],
    roof: [[-1.4, 0.9], [-1.28, 1.12], [-1.08, 1.36], [-0.8, 1.46], [0.0, 1.47], [0.28, 1.44], [0.52, 1.3], [0.72, 1.1], [0.88, 0.9]],
    box: [0.3, 0.42], cab: [-1.4, 0.88], roofPanel: [-0.98, 0.3], bPillar: [-0.64, -0.58], cPillar: -1.02, tumble: 0.18, doors: [-0.62, 1.1],
    head: { style: "round", y: 0.78, inner: 0.73, outer: 0.91, h: 0.115 }, grille: { style: "classic", top: 0.72, bot: 0.5, w: 0.62 }, tail: { style: "fin", y: 0.82 },
    plateF: 0.38, plateR: 0.56, seat: [-0.2, 0.56, 0.4], rearSeat: -1.0, wheel: "dish", lower: "paint", name: "Bellina", seatCol: "#efe7d2", extras: ["fin", "spear", "ornament"] },
  van: { LEN: 2.65, W: 1.0, axF: 1.72, axR: -1.6, WR: 0.36, ARCH: 0.46, TRACK: 0.86, plan: 9, tyreW: 0.22,
    top: [[-2.65, 0.62], [-2.645, 1.05], [-2.6, 1.1], [0.0, 1.12], [0.9, 1.1], [1.55, 1.04], [2.15, 0.96], [2.5, 0.84], [2.65, 0.62]],
    bot: [[-2.65, 0.42], [-2.55, 0.31], [-2.3, 0.29], [2.3, 0.29], [2.55, 0.32], [2.65, 0.44]],
    roof: [[-2.6, 1.08], [-2.595, 2.0], [-2.55, 2.22], [-2.3, 2.29], [0.55, 2.29], [0.8, 2.22], [1.02, 1.98], [1.25, 1.5], [1.45, 1.08]],
    box: [0.1, 0.16], cab: [-2.6, 1.45], roofPanel: [-2.3, 0.72], bPillar: [0.22, 0.32], cPillar: 0.22, tumble: 0.05, doors: [0.3, 1.26],
    head: { style: "rect", y: 0.95, inner: 0.5, outer: 0.92, h: 0.2 }, grille: { style: "van", top: 0.9, bot: 0.6, w: 0.5 }, tail: { style: "vertical", y: 0.95 },
    plateF: 0.5, plateR: 0.55, seat: [0.62, 0.9, 0.42], wheel: "steel", lower: "plastic", name: "HAULER", seatCol: "#2c2e35", extras: ["sliding"] },
};

// ---------------- materials (cached) ----------------
const MATS = new Map<string, THREE.Material>();
const cm = <T extends THREE.Material>(k: string, f: () => T): T => { let m = MATS.get(k) as T | undefined; if (!m) { m = f(); MATS.set(k, m); } return m; };
const phys = (k: string, o: THREE.MeshPhysicalMaterialParameters) => cm("ph" + k, () => new THREE.MeshPhysicalMaterial(o));
const stdm = (k: string, o: THREE.MeshStandardMaterialParameters) => cm("st" + k, () => new THREE.MeshStandardMaterial(o));
const glow = (k: string, r: number, g: number, b: number) => cm("gl" + k, () => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }); m.userData.noInk = true; return m; });
const paintMat = (c: string) => phys("paint" + c, { color: c, roughness: 0.3, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.45 });
const glassMat = (op: number, ds = false) => phys("glass" + op + ds, { color: "#1c2632", roughness: 0.03, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 3.0, transparent: true, opacity: op, depthWrite: false, side: ds ? THREE.DoubleSide : THREE.FrontSide });
const LIGHT = {
  headOff: () => phys("headOff", { color: "#e9eef4", roughness: 0.06, metalness: 0.35, clearcoat: 1, envMapIntensity: 2.2 }),
  headOn: () => glow("headOn", 3.2, 3.1, 2.8),
  tailOff: () => phys("tailOff", { color: "#b00c18", roughness: 0.1, metalness: 0.1, clearcoat: 1, envMapIntensity: 1.6, emissive: new THREE.Color("#3a0004") }),
  tailOn: () => glow("tailOn", 2.8, 0.12, 0.1),
  brake: () => glow("brake", 4.0, 0.2, 0.15),
  ambOff: () => phys("ambOff", { color: "#e08a1a", roughness: 0.1, metalness: 0.1, clearcoat: 1, envMapIntensity: 1.5 }),
  ambOn: () => glow("ambOn", 3.2, 1.5, 0.12),
};
function roleMat(role: string, c1: string, c2: string, interior: boolean): THREE.Material {
  switch (role) {
    case "paint": return paintMat(c1);
    case "paint2": return paintMat(c2);
    case "plastic": return stdm("plastic", { color: "#18191d", roughness: 0.62 });
    case "under": return stdm("under", { color: "#1b1b1f", roughness: 0.95 });
    case "liner": return stdm("liner", { color: "#0c0c0f", roughness: 0.95, side: THREE.DoubleSide });
    case "seal": case "seam": return stdm("seal", { color: "#0b0b0d", roughness: 0.55 });
    case "pillarB": return phys("blackGloss", { color: "#0b0b0e", roughness: 0.16, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 });
    case "glass": return glassMat(interior ? 0.3 : 0.44);
    case "windshield": return interior ? glassMat(0.1, true) : glassMat(0.36);
    case "chrome": return phys("chrome", { color: "#eef1f5", roughness: 0.08, metalness: 1, clearcoat: 1, envMapIntensity: 1.7 });
    case "smoked": return phys("smoked", { color: "#141a22", roughness: 0.18, metalness: 0.7, clearcoat: 1, side: THREE.DoubleSide });
    case "reflector": return phys("refl", { color: "#c9d0d8", roughness: 0.1, metalness: 1 });
    case "lensGlass": return phys("lensGlass", { color: "#0d1622", roughness: 0.02, metalness: 0.4, clearcoat: 1, envMapIntensity: 2.5 });
    case "head": return LIGHT.headOff();
    case "drl": return glow("drl", 2.3, 2.4, 2.5);
    case "tail": return LIGHT.tailOff();
    case "tailDark": return phys("tailDark", { color: "#4a060c", roughness: 0.1, clearcoat: 1 });
    case "amberL": case "amberR": return LIGHT.ambOff();
    case "reverse": return phys("reverse", { color: "#eceef2", roughness: 0.08, clearcoat: 1 });
    case "grille": return stdm("grille", { color: "#ffffff", map: grilleTex(), roughness: 0.5 });
    case "trim": return stdm("trim", { color: "#8a8d95", roughness: 0.85, emissive: new THREE.Color("#33353b") });
    case "card": return stdm("card", { color: "#ffffff", map: cardTex(), roughness: 0.8, emissive: new THREE.Color("#3a3c42") });
    case "seat": return stdm("seat", { color: "#6a6e7a", roughness: 0.9, emissive: new THREE.Color("#2a2c33") });
    case "carpet": return stdm("carpet", { color: "#4a4c53", roughness: 1, emissive: new THREE.Color("#1c1d21") });
    case "dash": return stdm("dash", { color: "#34363c", roughness: 0.8, emissive: new THREE.Color("#18191d") });
    case "headliner": return stdm("headliner", { color: "#d6d1c6", roughness: 0.95, emissive: new THREE.Color("#6a665e") });
    case "rubber": return stdm("rubber", { color: "#ffffff", map: tyreTex(), roughness: 0.88 });
    case "alloy": return phys("alloy", { color: "#b9bdc4", roughness: 0.3, metalness: 0.6, clearcoat: 0.6, envMapIntensity: 1.0 });
    case "alloyDark": return phys("alloyDark", { color: "#17181b", roughness: 0.45, metalness: 0.4, envMapIntensity: 0.5 });
    case "disc": return stdm("disc", { color: "#55585e", metalness: 0.6, roughness: 0.45 });
    case "caliper": return stdm("caliper", { color: "#c8202a", roughness: 0.35 });
    case "steel": return stdm("steelw", { color: "#a9aeb5", metalness: 0.55, roughness: 0.35 });
    case "whitewall": return stdm("whitewall", { color: "#f1eee4", roughness: 0.7 });
    case "mirror": return phys("mirrorGlass", { color: "#a9bbcf", roughness: 0.04, metalness: 1 });
    case "wiper": return stdm("wiper", { color: "#121214", roughness: 0.5 });
    case "leather": return stdm("leather", { color: "#17181c", roughness: 0.55 });
    case "taxi": return cm("taxiSign", () => { const m = new THREE.MeshBasicMaterial({ map: taxiTex(), color: new THREE.Color(1.6, 1.5, 1.2) }); m.userData.noInk = true; return m; });
    default: return stdm("def", { color: "#888888" });
  }
}
const INKED = new Set(["paint", "paint2", "plastic", "rubber"]);
const INK = 0.0019;

// ---------------- painted textures ----------------
const tyreTex = () => ctex("car_tyre", 1024, 128, (g, r) => {
  g.fillStyle = "#1c1c20"; g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 64; i++) { const x = i * 16; g.fillStyle = "#121215"; g.fillRect(x, 46, 4, 36); g.fillRect(x + 8, 52, 2, 24); g.fillStyle = "#26262b"; g.fillRect(x + 5, 46, 2, 36); }
  g.fillStyle = "#0e0e10"; g.fillRect(0, 60, 1024, 3); g.fillRect(0, 66, 1024, 3);
  g.fillStyle = "rgba(150,150,160,0.35)"; g.font = "700 11px " + LAT; for (let x = 20; x < 1024; x += 256) { g.fillText("ALL SEASON 245/45 R18", x, 16); g.fillText("ALL SEASON 245/45 R18", x + 128, 120); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`; g.fillRect(r() * 1024, r() * 128, 2, 2); }
});
const cardTex = () => ctex("car_card", 256, 256, (g) => { g.fillStyle = "#3d4047"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#8b8e96"; g.fillRect(0, 0, 256, 70); g.fillStyle = "#24262b"; g.fillRect(0, 70, 256, 8);
  g.fillStyle = "#2a2c31"; g.beginPath(); g.roundRect(40, 110, 200, 30, 12); g.fill(); g.fillStyle = "#c9ccd2"; g.beginPath(); g.roundRect(196, 84, 40, 14, 6); g.fill();
  g.fillStyle = "#1e2024"; g.beginPath(); g.arc(70, 200, 34, 0, 7); g.fill(); g.strokeStyle = "#55585f"; g.lineWidth = 3; for (let r = 10; r < 34; r += 7) { g.beginPath(); g.arc(70, 200, r, 0, 7); g.stroke(); } g.fillStyle = "#2c2e33"; g.fillRect(120, 180, 120, 46); });
const hubTex = () => ctex("car_hub", 256, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#f4f6f8"); gr.addColorStop(1, "#aab0b8"); g.fillStyle = gr; g.fillRect(0, 0, 256, 64); g.fillStyle = "#24262b"; for (let k = 0; k < 10; k++) { g.beginPath(); g.roundRect(k * 25.6 + 6, 14, 12, 26, 5); g.fill(); } g.fillStyle = "#6b7078"; g.fillRect(0, 46, 256, 3); });
const grilleTex = () => { const t = ctex("car_grille", 256, 128, (g) => {
  g.fillStyle = "#0c0c0f"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#3a3c44"; g.lineWidth = 3;
  for (let y = 0; y < 140; y += 16) for (let x = (y / 16) % 2 ? 0 : 14; x < 270; x += 28) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); } g.closePath(); g.stroke(); }
}); t.repeat.set(4, 1); return t; };
const taxiTex = () => ctex("car_taxi", 256, 64, (g) => { g.fillStyle = "#ffd21a"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TAXI", 128, 34, 50, 220, LAT, "900"); });
const badgeTex = (name: string) => ctex("car_badge_" + name, 512, 128, (g) => {
  g.textAlign = "center"; g.textBaseline = "middle"; const script = name === "Bellina"; g.font = `${script ? "italic 900" : "800"} 84px ${LAT}`;
  const gr = g.createLinearGradient(0, 20, 0, 108); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, "#9aa0a8"); gr.addColorStop(1, "#e8ebef");
  g.lineWidth = 8; g.strokeStyle = "#1a1b1f"; g.strokeText(name, 256, 66); g.fillStyle = gr; g.fillText(name, 256, 66);
});
const PLATE: Record<PlateStyle, [number, number, string]> = { uk: [0.52, 0.111, "GE09 CST"], us: [0.305, 0.152, "HOWDY"], jp: [0.33, 0.165, "12-34"], au: [0.372, 0.134, "GEO·123"], ws: [0.305, 0.152, "R 2009"], in: [0.42, 0.11, "MH 01 GC 2024"] };
const plateTex = (st: PlateStyle, text: string, rear: boolean, kei: boolean) => {
  const [pw, ph] = PLATE[st], W = 1024, H = Math.round((W * ph) / pw);
  return ctex(`car_plate_${st}${rear ? 1 : 0}${kei ? 1 : 0}_${text}`, W, H, (g) => {
    const bg = st === "uk" ? (rear ? "#f6c400" : "#f3f3ee") : st === "in" || (st === "jp" && kei) ? "#f5c400" : "#f4f4ef";
    g.fillStyle = "#1a1a1a"; g.beginPath(); g.roundRect(0, 0, W, H, 30); g.fill(); g.fillStyle = bg; g.beginPath(); g.roundRect(8, 8, W - 16, H - 16, 24); g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; const ink = st === "jp" && !kei ? "#0b6b3a" : st === "us" ? "#1b2a5a" : "#111111";
    if (st === "uk") { g.fillStyle = "#0b3fa8"; g.fillRect(8, 8, 96, H - 16); g.fillStyle = "#fff"; fit(g, "UK", 56, H - 50, 46, 80, LAT, "800"); g.fillStyle = ink; fit(g, text, 560, H / 2 + 6, 175, 860, LAT, "800"); }
    else if (st === "us") { g.fillStyle = "#c41e2a"; fit(g, "TEXAS", W / 2, 80, 90, 600, LAT, "900"); g.fillStyle = ink; fit(g, text, W / 2, H / 2 + 20, 250, 900, LAT, "900"); g.fillStyle = "#555"; fit(g, "THE LONE STAR STATE", W / 2, H - 60, 50, 700, LAT, "700"); }
    else if (st === "jp") { g.fillStyle = ink; fit(g, "TOKYO 580", W / 2, 120, 110, 600, LAT, "800"); fit(g, text, W / 2 + 40, H - 170, 260, 760, LAT, "900"); }
    else if (st === "au") { g.fillStyle = "#111"; fit(g, "NSW", W / 2, 58, 56, 300, LAT, "800"); fit(g, text, W / 2, H / 2 + 20, 210, 900, LAT, "900"); }
    else if (st === "ws") { g.fillStyle = "#111"; fit(g, text, W / 2, H / 2 - 20, 240, 900, LAT, "900"); g.fillStyle = "#0b3fa8"; fit(g, "SAMOA", W / 2, H - 70, 70, 500, LAT, "800"); }
    else { g.fillStyle = "#111"; fit(g, text, W / 2, H / 2 + 6, 170, 940, LAT, "900"); }
  });
};

// ---------------- geometry accumulator ----------------
class Acc {
  parts = new Map<string, THREE.BufferGeometry[]>();
  add(role: string, g0: THREE.BufferGeometry, m?: THREE.Matrix4) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (m) g.applyMatrix4(m); g.clearGroups();
    const l = this.parts.get(role) ?? []; l.push(g); this.parts.set(role, l);
  }
  raw(role: string, p: number[], n: number[], uv: number[]) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const l = this.parts.get(role) ?? []; l.push(g); this.parts.set(role, l);
  }
  build(shift?: THREE.Vector3) { const out = new Map<string, THREE.BufferGeometry>(); for (const [r, l] of this.parts) { const g = l.length === 1 ? l[0] : mergeGeometries(l, false); if (!g) continue; if (shift) g.translate(-shift.x, -shift.y, -shift.z); g.computeBoundingSphere(); out.set(r, g); } return out; }
}
/** matrix placing a geometry at p with its local +z along n and local +y close to world up */
const basis = (p: THREE.Vector3, n: THREE.Vector3, off = 0, sx = 1, sy = 1, sz = 1) => {
  const z = n.clone().normalize(); let x = v3(0, 1, 0).cross(z); if (x.lengthSq() < 1e-6) x = v3(1, 0, 0); x.normalize(); const y = z.clone().cross(x);
  return new THREE.Matrix4().makeBasis(x, y, z).scale(v3(sx, sy, sz)).setPosition(p.clone().addScaledVector(z, off));
};
const tube = (pts: THREE.Vector3[], r: number, closed = false, rad = 6) => pts.length < 2 ? null : new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, "centripetal"), Math.max(6, pts.length * 3), r, rad, closed);
/** ribbon between two point rows, oriented so it faces along ref */
function ribbon(A: THREE.Vector3[], B: THREE.Vector3[], ref: THREE.Vector3) {
  const n = Math.min(A.length, B.length); if (n < 2) return null; const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) { pos.push(A[i].x, A[i].y, A[i].z, B[i].x, B[i].y, B[i].z); uv.push(i / (n - 1), 1, i / (n - 1), 0); }
  const nrm = B[0].clone().sub(A[0]).cross(A[1].clone().sub(A[0])); const flip = nrm.dot(ref) < 0;
  for (let i = 0; i < n - 1; i++) { const a = i * 2; if (flip) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) / 2 - 1e-4));
const T4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(s, s, s));

// ---------------- analytic body surface ----------------
const E_T = 0.34, E_B = 0.6, E_Z = 0.28;
function surf(T: Spec) {
  const topY = profile(T.top), botBase = profile(T.bot), roofY = profile(T.roof);
  const arch = (x: number) => { let y = 0; for (const wx of [T.axF, T.axR]) { const d = x - wx; if (Math.abs(d) < T.ARCH) y = Math.max(y, T.WR + Math.sqrt(T.ARCH * T.ARCH - d * d) * 0.93); } return y; };
  const halfW = (x: number) => T.W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / T.LEN, T.plan)), 1 / T.plan);
  const sec = (x: number) => { const yb = Math.max(botBase(x), arch(x)), yt = topY(x); return { yc: (yb + yt) / 2, hb: Math.max(1e-3, (yt - yb) / 2), w: halfW(x) }; };
  const ring = (x: number, th: number): P2 => { const s = sec(x), sn = Math.sin(th); return [s.yc + s.hb * spow(sn, sn > 0 ? E_T : E_B), s.w * spow(Math.cos(th), E_Z)]; };
  const F = (x: number, y: number, z: number) => { const s = sec(x); if (s.w < 1e-4) return 1; const v = (y - s.yc) / s.hb; return Math.pow(Math.abs(v), 2 / (v > 0 ? E_T : E_B)) + Math.pow(Math.abs(z) / s.w, 2 / E_Z) - 1; };
  const grad = (x: number, y: number, z: number) => { const h = 2e-3; return v3(F(x + h, y, z) - F(x - h, y, z), F(x, y + h, z) - F(x, y - h, z), F(x, y, z + h) - F(x, y, z - h)).normalize(); };
  const bis = (y: number, z: number, lo: number, hi: number): SP | null => { if (F(lo, y, z) >= 0) return null; for (let k = 0; k < 36; k++) { const m = (lo + hi) / 2; if (F(m, y, z) < 0) lo = m; else hi = m; } return { p: v3(lo, y, z), n: grad(lo, y, z) }; };
  const front = (y: number, z: number) => bis(y, z, T.LEN - 0.9, T.LEN);
  const rear = (y: number, z: number) => bis(y, z, -T.LEN + 0.9, -T.LEN);
  const side = (x: number, y: number, s: number): SP | null => { const S = sec(x), v = (y - S.yc) / S.hb; if (Math.abs(v) >= 1) return null; const z = s * S.w * Math.pow(1 - Math.pow(Math.abs(v), 2 / (v > 0 ? E_T : E_B)), E_Z / 2); return { p: v3(x, y, z), n: grad(x, y, z * 0.999) }; };
  const top = (x: number, z: number): SP | null => { const S = sec(x), u = Math.abs(z) / S.w; if (u >= 1) return null; const y = S.yc + S.hb * Math.pow(1 - Math.pow(u, 2 / E_Z), E_T / 2); return { p: v3(x, y, z), n: grad(x, y * 0.999, z) }; };
  const beltY = (x: number) => topY(x) - 0.06;
  const cabPt = (x: number, f: number) => { const th = f * PI, s = Math.sin(th), c = Math.cos(th), yb = beltY(x), yr = Math.max(yb, roofY(x)), u = Math.pow(Math.abs(s), T.box[1]), wb = halfW(x) - 0.07, wr = wb - T.tumble; return v3(x, yb + (yr - yb) * u, spow(c, T.box[0]) * (wb + (wr - wb) * u)); };
  return { topY, botBase, roofY, halfW, sec, ring, front, rear, side, top, beltY, cabPt };
}
type Surf = ReturnType<typeof surf>;

// ---------------- template (built once per type) ----------------
type DoorT = { key: DoorKey; s: number; hinge: THREE.Vector3; sign: number; parts: Map<string, THREE.BufferGeometry> };
type Tpl = { T: Spec; S: Surf; body: Map<string, THREE.BufferGeometry>; doors: DoorT[]; lite: Map<string, THREE.BufferGeometry>;
  wheel: { tyre: THREE.BufferGeometry; rim: Map<string, THREE.BufferGeometry>; cap: THREE.BufferGeometry; capRole: string; caliper: THREE.BufferGeometry };
  wiper: { C: THREE.Vector3; a: THREE.Vector3; b: THREE.Vector3; n: THREE.Vector3; base: THREE.Vector3; Wg: number };
  plateF: SP | null; plateR: SP | null; crack: SP | null; steam: THREE.Vector3; lamps: { head: THREE.Vector3[]; tail: THREE.Vector3[] } };
const TPL = new Map<string, Tpl>();
const INTERIOR_ROLES = new Set(["seat", "carpet", "dash", "trim", "card", "headliner"]);

function thFromV(v: number) { const e = v > 0 ? E_T : E_B; return Math.asin(spow(v, 1 / e)); }
function buildTpl(type: CarType): Tpl {
  const T = SPECS[type], S = surf(T), body = new Acc(), CAB0 = T.cab[0], CAB1 = T.cab[1];
  // doors: [x0, x1, front?]
  const dX: [number, number, boolean][] = T.doors.length === 3 ? [[T.doors[0], T.doors[1], false], [T.doors[1], T.doors[2], true]] : [[T.doors[0], T.doors[1], true]];
  const doorList: { key: DoorKey; s: number; x0: number; x1: number; front: boolean; acc: Acc }[] = [];
  for (const [x0, x1, front] of dX) for (const s of [-1, 1]) doorList.push({ key: ((front ? "f" : "r") + (s < 0 ? "l" : "r")) as DoorKey, s, x0, x1, front, acc: new Acc() });
  const findDoor = (x: number, s: number) => doorList.find((d) => d.s === s && x > d.x0 && x < d.x1);
  const o0 = CAB0 + 0.15, o1 = CAB1 - 0.1;
  // ---- body loft: stations + ring thetas (arc-length) with snapped special lines
  const specials = [o0, o1, ...T.doors]; if (T.bed) specials.push(...T.bed);
  let xs: number[] = []; const NX = 110; for (let i = 0; i <= NX; i++) xs.push(-T.LEN + 2 * T.LEN * (0.5 - 0.5 * Math.cos((PI * i) / NX)));
  xs = xs.filter((x) => !specials.some((s) => Math.abs(x - s) < 0.025)).concat(specials).sort((a, b) => a - b);
  const M = 84, s0 = S.sec(0), rocker = S.botBase(0) + 0.095;
  const thTop = Math.acos(Math.pow(1 - 0.07 / T.W, 1 / E_Z)), thBot = thFromV((rocker - s0.yc) / s0.hb), thUnder = thFromV(-0.93), thBump = thFromV(-0.2);
  const NS = 1600, thS: number[] = [], L: number[] = [0]; let prev = S.ring(0, -PI / 2);
  for (let k = 0; k <= NS; k++) { const t = -PI / 2 + (2 * PI * k) / NS; thS.push(t); if (k) { const p = S.ring(0, t); L.push(L[k - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1])); prev = p; } }
  const TH: number[] = []; for (let j = 0, k = 0; j <= M; j++) { const tg = (L[NS] * j) / M; while (k < NS - 1 && L[k + 1] < tg) k++; const f = (tg - L[k]) / Math.max(1e-9, L[k + 1] - L[k]); TH.push(thS[k] + (thS[k + 1] - thS[k]) * cl01(f)); }
  const used = new Set<number>(); const jOf: Record<string, number> = {};
  for (const [nm, s] of [["top", thTop], ["bot", thBot], ["under", thUnder], ["bump", thBump]] as [string, number][]) { let bj = 1, bd = 1e9; for (let j = 1; j < M / 2; j++) { const d = Math.abs(TH[j] - s); if (d < bd && !used.has(j)) { bd = d; bj = j; } } used.add(bj); TH[bj] = s; TH[M - bj] = PI - s; jOf[nm] = bj; }
  const nx = xs.length, P = new Float32Array(nx * (M + 1) * 3);
  for (let i = 0; i < nx; i++) for (let j = 0; j <= M; j++) { const [y, z] = S.ring(xs[i], TH[j]); P.set([xs[i], y, z], (i * (M + 1) + j) * 3); }
  const idx: number[] = []; for (let i = 0; i < nx - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const tmp = new THREE.BufferGeometry(); tmp.setAttribute("position", new THREE.BufferAttribute(P, 3)); tmp.setIndex(idx); tmp.computeVertexNormals(); const N = tmp.attributes.normal.array as Float32Array;
  type Bk = { p: number[]; n: number[]; uv: number[] }; const bks = new Map<string, Bk>(); const bk = (k: string) => { let b = bks.get(k); if (!b) { b = { p: [], n: [], uv: [] }; bks.set(k, b); } return b; };
  const put = (b: Bk, vs: number[], off: number, flipN: boolean, uvs?: number[]) => vs.forEach((v, q) => { const o = v * 3, sg = flipN ? -1 : 1; b.p.push(P[o] - N[o] * off, P[o + 1] - N[o + 1] * off, P[o + 2] - N[o + 2] * off); b.n.push(N[o] * sg, N[o + 1] * sg, N[o + 2] * sg); if (uvs) b.uv.push(uvs[q * 2], uvs[q * 2 + 1]); else b.uv.push((P[o] + T.LEN) / (2 * T.LEN), (v % (M + 1)) / M); });
  const jT = jOf.top, jB = jOf.bot, jU = jOf.under, jBp = jOf.bump;
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1, xm = (xs[i] + xs[i + 1]) / 2, s = j < M / 2 ? 1 : -1, je = s > 0 ? j : M - 1 - j;   // je: ring band index on the +z side
    let part = "body", role = "paint";
    if (je < jU) role = "under";
    else if (je < jB) role = T.lower === "plastic" ? "plastic" : "paint";
    else if (je < jT) { const dr = findDoor(xm, s); if (dr) part = dr.key; if (T.extras.includes("spear") && je >= jB + 4 && je < jB + 9 && xm < 0.3 && xm > -2.45) role = "paint2"; }
    else { if (xm > o0 && xm < o1) continue; if (T.bed && xm > T.bed[0] && xm < T.bed[1]) continue; }
    if (T.lower === "plastic" && je < jBp && je >= jU && (xm > T.axF + T.ARCH * 0.85 || xm < T.axR - T.ARCH * 0.85)) role = "plastic";
    put(bk(part + "|" + role), [a, c, b, b, c, d], 0, false);
    // cabin lining behind the non-door side panels (seen through open doors / windows)
    if (part === "body" && je >= jB && je < jT && xm > o0 && xm < o1) put(bk("body|trim"), [a, b, c, b, d, c], 0.05, true);
  }
  // doors: inner card + edge + body jamb + seam line
  const iOf = (x: number) => xs.findIndex((q) => Math.abs(q - x) < 1e-9);
  const doors: DoorT[] = [];
  for (const D of doorList) {
    const i0 = iOf(D.x0), i1 = iOf(D.x1), ja = D.s > 0 ? jB : M - jT, jb = D.s > 0 ? jT : M - jB;
    for (let i = i0; i < i1; i++) for (let j = ja; j < jb; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1, u = (k: number, jj: number) => [(k - i0) / (i1 - i0), (jj - ja) / (jb - ja)];
      put(bk(D.key + "|card"), [a, b, c, b, d, c], 0.06, true, [...u(i, j), ...u(i, j + 1), ...u(i + 1, j), ...u(i, j + 1), ...u(i + 1, j + 1), ...u(i + 1, j)]); }
    const loop: number[] = []; for (let i = i0; i <= i1; i++) loop.push(i * (M + 1) + ja); for (let j = ja + 1; j <= jb; j++) loop.push(i1 * (M + 1) + j); for (let i = i1 - 1; i >= i0; i--) loop.push(i * (M + 1) + jb); for (let j = jb - 1; j > ja; j--) loop.push(i0 * (M + 1) + j);
    const edge = bk(D.key + "|paint"), jam = bk("body|paint"), seam: THREE.Vector3[] = [];
    for (let q = 0; q < loop.length; q++) { const v1 = loop[q], v2 = loop[(q + 1) % loop.length];
      // quads between outer and inner rows (both windings), door side (0.06) and body jamb (0.09)
      for (const [bkt, dep] of [[edge, 0.06], [jam, 0.09]] as [Bk, number][]) { const o1v = [v1, v2], pts: number[] = [];
        for (const v of o1v) { const o = v * 3; pts.push(P[o], P[o + 1], P[o + 2], P[o] - N[o] * dep, P[o + 1] - N[o + 1] * dep, P[o + 2] - N[o + 2] * dep); }
        const A = [0, 1, 2], B2 = [1, 3, 2], tri = (t: number[], rev: boolean) => { const tt = rev ? [t[0], t[2], t[1]] : t; for (const k of tt) { bkt.p.push(pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]); const o = (k < 2 ? v1 : v2) * 3; bkt.n.push(N[o], N[o + 1], N[o + 2]); bkt.uv.push(0, 0); } };
        tri(A, false); tri(B2, false); tri(A, true); tri(B2, true); }
      const o = v1 * 3; seam.push(v3(P[o] + N[o] * 0.002, P[o + 1] + N[o + 1] * 0.002, P[o + 2] + N[o + 2] * 0.002)); }
    const sg = tube(seam, 0.0042, true, 4); if (sg) D.acc.add("seam", sg);
    const hm = (i: number, j: number) => { const o = (i * (M + 1) + j) * 3; return v3(P[o], P[o + 1], P[o + 2]); };
    const hingeI = T.rearHinge && !D.front ? i0 : i1; const hp = hm(hingeI, Math.round((ja + jb) / 2));
    doors.push({ key: D.key, s: D.s, hinge: hp, sign: D.s * (T.rearHinge && !D.front ? -1 : 1), parts: new Map() });
  }
  for (const [k, b] of bks) { const [part, role] = k.split("|"); const tgt = part === "body" ? body : doorList.find((d) => d.key === part)!.acc; tgt.raw(role, b.p, b.n, b.uv); }

  // ---- glasshouse loft
  const [r0, r1] = T.roofPanel, [b0, b1] = T.bPillar;
  // cross-section samples: even in HEIGHT up the side glass (the boxy superellipse rises steeply near the belt), then over the roof
  const uOf = (f: number) => Math.pow(Math.abs(Math.sin(f * PI)), T.box[1]), fOfU = (u: number) => Math.asin(Math.pow(Math.min(1, u), 1 / T.box[1])) / PI;
  let FJ: number[] = []; { const NU = 16, fT = fOfU(0.985); for (let q = 0; q <= NU; q++) FJ.push(fOfU((q / NU) * 0.985)); for (let q = 1; q <= 9; q++) FJ.push(fT + ((0.5 - fT) * q) / 9);
    FJ.push(0.16, 0.26, 0.3); FJ = FJ.filter((f) => f <= 0.5); FJ = FJ.concat(FJ.map((f) => 1 - f)).sort((a, b) => a - b); FJ = FJ.filter((f, q) => q === 0 || f - FJ[q - 1] > 0.003); }
  const MC = FJ.length - 1;
  let cx: number[] = []; const NC = 64; for (let i = 0; i <= NC; i++) cx.push(CAB0 + (CAB1 - CAB0) * (0.5 - 0.5 * Math.cos((PI * i) / NC)));
  const cs = [r0, r1, b0, b1, T.cPillar, ...T.doors].filter((x) => x > CAB0 + 0.01 && x < CAB1 - 0.01);
  cx = cx.filter((x) => !cs.some((s) => Math.abs(x - s) < 0.02)).concat(cs).sort((a, b) => a - b);
  const ncx = cx.length, CP = new Float32Array(ncx * (MC + 1) * 3);
  for (let i = 0; i < ncx; i++) for (let j = 0; j <= MC; j++) { const p = S.cabPt(cx[i], FJ[j]); CP.set([p.x, p.y, p.z], (i * (MC + 1) + j) * 3); }
  const cidx: number[] = []; for (let i = 0; i < ncx - 1; i++) for (let j = 0; j < MC; j++) { const a = i * (MC + 1) + j, b = a + 1, c = a + MC + 1, d = c + 1; cidx.push(a, c, b, b, c, d); }
  const ctmp = new THREE.BufferGeometry(); ctmp.setAttribute("position", new THREE.BufferAttribute(CP, 3)); ctmp.setIndex(cidx); ctmp.computeVertexNormals(); const CN = ctmp.attributes.normal.array as Float32Array;
  const cb = new Map<string, Bk>(); const cbk = (k: string) => { let b = cb.get(k); if (!b) { b = { p: [], n: [], uv: [] }; cb.set(k, b); } return b; };
  const cput = (b: Bk, vs: number[], off: number, flip: boolean) => vs.forEach((v) => { const o = v * 3, sg = flip ? -1 : 1; b.p.push(CP[o] - CN[o] * off, CP[o + 1] - CN[o + 1] * off, CP[o + 2] - CN[o + 2] * off); b.n.push(CN[o] * sg, CN[o + 1] * sg, CN[o + 2] * sg); b.uv.push(0, 0); });
  const roofRole = T.extras.includes("spear") ? "paint2" : "paint";
  for (let i = 0; i < ncx - 1; i++) for (let j = 0; j < MC; j++) {
    const a = i * (MC + 1) + j, b = a + 1, c = a + MC + 1, d = c + 1, xm = (cx[i] + cx[i + 1]) / 2, fm = (FJ[j] + FJ[j + 1]) / 2, side = Math.min(fm, 1 - fm), s = fm < 0.5 ? 1 : -1;
    let role: string;
    if (side < 0.2 && uOf(fm) < 0.05) role = "seal";
    else if (xm >= r1) role = side < 0.16 ? "glass" : side < 0.26 ? (T.extras.includes("spear") ? "chrome" : type === "van" || type === "kei" ? "pillarB" : "paint") : "windshield";
    else if (xm <= r0 && side >= 0.3) role = "glass";
    else if (side >= 0.3) role = roofRole;
    else if (xm > b0 && xm < b1) role = "pillarB";
    else if (xm <= T.cPillar) role = roofRole === "paint2" ? "paint2" : "paint";
    else role = "glass";
    const dr = side < (xm >= r1 ? 0.16 : 0.3) ? findDoor(xm, s) : undefined, part = dr ? dr.key : "body";
    cput(cbk(part + "|" + role), [a, c, b, b, c, d], 0, false);
    if (part === "body" && role !== "glass" && role !== "windshield" && role !== "seal") cput(cbk("body|headliner"), [a, b, c, b, d, c], 0.03, true);
  }
  for (const [k, b] of cb) { const [part, role] = k.split("|"); const tgt = part === "body" ? body : doorList.find((d) => d.key === part)!.acc; tgt.raw(role, b.p, b.n, b.uv); }
  // belt moulding along the window bottom (chrome on classic / cab, black elsewhere)
  const beltRole = T.extras.includes("spear") || type === "cab" || type === "sedan" ? "chrome" : "seal";
  for (const s of [-1, 1]) { const segs: number[] = [CAB0 + 0.06, ...T.doors.filter((x) => x > CAB0 + 0.06 && x < CAB1 - 0.06), CAB1 - 0.06];
    for (let q = 0; q < segs.length - 1; q++) { const xa = segs[q], xb = segs[q + 1], pts: THREE.Vector3[] = []; for (let k = 0; k <= 12; k++) { const x = xa + ((xb - xa) * k) / 12; const p = S.cabPt(x, s > 0 ? 0.01 : 0.99); pts.push(p.add(v3(0, 0.004, s * 0.006))); }
      const g = tube(pts, 0.009, false, 5); const dr = findDoor((xa + xb) / 2, s); if (g) (dr ? dr.acc : body).add(beltRole, g); } }
  { const sealT = (pts: THREE.Vector3[], acc: Acc, r = 0.013) => { const g = tube(pts, r, false, 5); if (g) acc.add("seal", g); };
    const cp = (x: number, f: number) => { const p = S.cabPt(x, f); const n = p.clone().sub(v3(x, S.beltY(x), 0)).normalize(); return p.addScaledVector(n, 0.006); };
    const lineX = (xa: number, xb: number, f: number, n = 14) => Array.from({ length: n + 1 }, (_, i) => cp(xa + ((xb - xa) * i) / n, f));
    const lineF = (x: number, fa: number, fb: number, n = 16) => Array.from({ length: n + 1 }, (_, i) => cp(x, fa + ((fb - fa) * i) / n));
    sealT(lineF(r1 + 0.01, 0.26, 0.74), body); sealT(lineX(r1, CAB1 - 0.01, 0.26), body); sealT(lineX(r1, CAB1 - 0.01, 0.74), body);
    sealT(lineF(r0 - 0.01, 0.3, 0.7), body); sealT(lineX(CAB0 + 0.01, r0, 0.3), body); sealT(lineX(CAB0 + 0.01, r0, 0.7), body);
    for (const s of [-1, 1]) { const f = s > 0 ? 0.3 : 0.7, segs = [T.cPillar, ...T.doors.filter((x) => x > T.cPillar && x < r1), r1];
      for (let q = 0; q < segs.length - 1; q++) { const dr = findDoor((segs[q] + segs[q + 1]) / 2, s); sealT(lineX(segs[q] + 0.01, segs[q + 1] - 0.01, f, 10), dr ? dr.acc : body, 0.011); }
      for (const D of doorList.filter((d) => d.s === s)) { const xe = Math.min(D.x1, r1) - 0.012, xr = Math.max(D.x0, T.cPillar) + 0.012; if (xe > CAB0 && xe < CAB1) sealT(lineF(xe, s > 0 ? 0.02 : 0.7, s > 0 ? 0.3 : 0.98, 8), D.acc, 0.011); if (xr > CAB0 && xr < CAB1 && xr > T.cPillar) sealT(lineF(xr, s > 0 ? 0.02 : 0.7, s > 0 ? 0.3 : 0.98, 8), D.acc, 0.011); } } }
  // arch liners
  for (const ax of [T.axF, T.axR]) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(T.ARCH * 0.97, T.ARCH * 0.97, 0.5, 20, 1, true, PI / 2, PI); g.rotateX(PI / 2); g.translate(ax, T.WR * 0.98, s * (T.TRACK - 0.02)); body.add("liner", g); }

  // ---------------- details ----------------
  const add = (role: string, g: THREE.BufferGeometry | null, m?: THREE.Matrix4) => { if (g) body.add(role, g, m); };
  const along = (fn: (t: number) => SP | null, a: number, b: number, n: number, off = 0.006) => { const out: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const r = fn(a + ((b - a) * i) / n); if (r) out.push(r.p.clone().addScaledVector(r.n, off)); } return out; };
  const fr = (y: number, z: number) => S.front(y, z), rr = (y: number, z: number) => S.rear(y, z);
  const FWD = v3(1, 0, 0), BWD = v3(-1, 0, 0);
  const lampsHead: THREE.Vector3[] = [], lampsTail: THREE.Vector3[] = [];
  // headlights
  const H = T.head;
  for (const s of [-1, 1]) {
    const amb = s < 0 ? "amberL" : "amberR";
    if (H.style === "round") {
      const zc = s * (H.inner + H.outer) / 2, f = fr(H.y, zc); if (!f) continue; const r = H.h; lampsHead.push(f.p.clone());
      add("chrome", new THREE.TorusGeometry(r, r * 0.17, 10, 32), basis(f.p, f.n, 0.012));
      const lens = new THREE.SphereGeometry(r * 0.98, 24, 10, 0, PI * 2, 0, PI * 0.36); lens.rotateX(PI / 2); lens.translate(0, 0, -r * 0.98 * Math.cos(PI * 0.36)); add("head", lens, basis(f.p, f.n, 0.012, 1, 1, 0.8));
      if (type === "classic") { const hood = new THREE.TorusGeometry(r * 1.12, r * 0.14, 8, 20, PI); add("chrome", hood, basis(f.p, f.n, 0.03)); }
      const fa = fr(H.y - r * 1.65, zc + s * 0.02); if (fa) { add(amb, new THREE.CircleGeometry(r * 0.42, 18), basis(fa.p, fa.n, 0.01)); add("chrome", new THREE.TorusGeometry(r * 0.44, 0.008, 6, 18), basis(fa.p, fa.n, 0.01)); }
    } else {
      const yT = H.y + H.h / 2, yB = H.y - H.h / 2, zi = s * H.inner, zo = s * H.outer, sw = H.style === "swept" ? 0.05 : 0, yt = (z: number) => yT + (sw * Math.abs(z - zi)) / Math.abs(zo - zi);
      add("smoked", ribbon(along((z) => fr(yt(z), z), zi, zo, 14, 0.004), along((z) => fr(yB, z), zi, zo, 14, 0.004), FWD));
      add("chrome", tube([...along((z) => fr(yt(z) + 0.006, z), zi, zo, 12), ...along((y) => fr(y, zo), yT + sw, yB - 0.006, 4), ...along((z) => fr(yB - 0.006, z), zo, zi, 12)], 0.006));
      const nL = H.style === "rect" ? 2 : 2;
      for (let k = 0; k < nL; k++) { const zz = zi + (zo - zi) * (H.style === "rect" ? 0.3 + k * 0.32 : 0.3 + k * 0.38), f = fr(H.y - 0.004, zz); if (!f) continue; const r = Math.min(0.058, H.h * 0.4); lampsHead.push(f.p.clone());
        add("reflector", new THREE.TorusGeometry(r, r * 0.22, 8, 24), basis(f.p, f.n, 0.02)); add("lensGlass", new THREE.CircleGeometry(r * 0.92, 24), basis(f.p, f.n, 0.022)); add("head", new THREE.CircleGeometry(r * 0.5, 20), basis(f.p, f.n, 0.024)); }
      const drl = along((z) => fr(yt(z) - 0.014, z), zi, zo, 14, 0.012); if (H.style !== "bar" && H.style !== "rect") drl.push(...along((y) => fr(y, zo - s * 0.02), yT - 0.02, yB - 0.02, 5, 0.012));
      add("drl", tube(drl, 0.0085));
      add(amb, tube(along((z) => fr(yB - 0.026, z), zo - s * 0.17, zo - s * 0.02, 6, 0.01), 0.009));
    }
  }
  if (H.style === "bar") add("drl", tube(along((z) => fr(H.y + H.h / 2 - 0.03 - 0.02 * Math.cos(((z / H.inner) * PI) / 2), z), -H.inner, H.inner, 30, 0.01), 0.009));
  // grille + bumper
  const G = T.grille;
  if (G.style === "ev" || G.style === "mesh" || G.style === "kei" || G.style === "van") {
    add("grille", ribbon(along((z) => fr(G.top - 0.03 * (z / G.w) ** 4, z), -G.w, G.w, 30, 0.004), along((z) => fr(G.bot + 0.02 * (z / G.w) ** 2, z), -G.w, G.w, 30, 0.004), FWD));
    add(G.style === "van" ? "plastic" : "chrome", tube(along((z) => fr(G.top + 0.006, z), -G.w * 0.95, G.w * 0.95, 20), G.style === "van" ? 0.02 : 0.006));
  } else if (G.style === "bars" || G.style === "truck" || G.style === "classic") {
    add("grille", ribbon(along((z) => fr(G.top, z), -G.w, G.w, 24, 0.004), along((z) => fr(G.bot, z), -G.w, G.w, 24, 0.004), FWD));
    const th = G.style === "truck" ? 0.024 : 0.015;
    add("chrome", tube([...along((z) => fr(G.top + 0.01, z), -G.w, G.w, 20), ...along((y) => fr(y, G.w + 0.01), G.top, G.bot, 6), ...along((z) => fr(G.bot - 0.01, z), G.w, -G.w, 20), ...along((y) => fr(y, -G.w - 0.01), G.bot, G.top, 6)], th, true));
    const nb = G.style === "truck" ? 2 : 3; for (let k = 1; k <= nb; k++) add("chrome", tube(along((z) => fr(G.bot + ((G.top - G.bot) * k) / (nb + 1), z), -G.w + 0.03, G.w - 0.03, 20, 0.012), G.style === "truck" ? 0.02 : 0.011));
    if (G.style === "truck") add("chrome", tube(along((y) => fr(y, 0), G.top, G.bot, 8, 0.014), 0.02));
  } else if (G.style === "oval") {
    const pts: THREE.Vector3[] = []; for (let k = 0; k < 40; k++) { const a = (k / 40) * PI * 2, f = fr((G.top + G.bot) / 2 + Math.sin(a) * (G.top - G.bot) / 2, Math.cos(a) * G.w); if (f) pts.push(f.p.addScaledVector(f.n, 0.01)); }
    add("chrome", tube(pts, 0.018, true)); add("grille", ribbon(along((z) => fr(G.top - 0.03 - 0.06 * (z / G.w) ** 2, z), -G.w * 0.92, G.w * 0.92, 16, 0.004), along((z) => fr(G.bot + 0.03 + 0.06 * (z / G.w) ** 2, z), -G.w * 0.92, G.w * 0.92, 16, 0.004), FWD));
    for (let k = -4; k <= 4; k++) add("chrome", tube(along((y) => fr(y, (k / 5) * G.w), G.top - 0.04, G.bot + 0.04, 4, 0.012), 0.006));
  }
  // lower bumper lip + intake
  const yLo = S.botBase(T.LEN - 0.15) + 0.03;
  if (T.extras.includes("spear") || type === "pickup" || type === "classic") {
    const yb = type === "pickup" ? T.plateF + 0.02 : 0.45; for (const end of [1, -1]) { const fn = end > 0 ? fr : rr; const pts = along((z) => fn(yb, z), -T.W * 0.92, T.W * 0.92, 24, 0.05); add("chrome", tube(pts, type === "pickup" ? 0.075 : 0.055)); }
    if (type === "classic") for (const s of [-1, 1]) { const f = fr(0.47, s * 0.36); if (f) { const bul = new THREE.ConeGeometry(0.05, 0.16, 16); bul.rotateZ(-PI / 2); add("chrome", bul, T4(f.p.x + 0.12, 0.47, s * 0.36)); } }
  } else {
    add("plastic", ribbon(along((z) => fr(yLo + 0.1, z), -T.W * 0.8, T.W * 0.8, 20, 0.006), along((z) => fr(yLo, z), -T.W * 0.8, T.W * 0.8, 20, 0.006), FWD));
    if (G.style === "ev") add("grille", ribbon(along((z) => fr(yLo + 0.16, z), -0.5, 0.5, 16, 0.008), along((z) => fr(yLo + 0.08, z), -0.5, 0.5, 16, 0.008), FWD));
  }
  // badges / ornament
  { const f = fr(G.style === "ev" ? G.top + 0.06 : (G.top + G.bot) / 2, 0); if (f) { add("chrome", new THREE.SphereGeometry(0.045, 16, 8), basis(f.p, f.n, 0.02, 1.5, 0.75, 0.3)); } }
  if (T.extras.includes("ornament")) { const t0 = S.top(T.LEN - 0.32, 0); if (t0) { const o = new THREE.ConeGeometry(0.03, 0.22, 10); o.rotateZ(-PI / 2 - 0.25); add("chrome", o, T4(t0.p.x, t0.p.y + 0.04, 0)); } }
  // tail lights
  const TL = T.tail;
  const tailRib = (role: string, ya: number, yb: number, za: number, zb: number, n = 8) => add(role, ribbon(along((z) => rr(ya, z), za, zb, n, 0.005), along((z) => rr(yb, z), za, zb, n, 0.005), BWD));
  if (TL.style === "bar") { tailRib("tail", TL.y + 0.035, TL.y - 0.04, -T.W * 0.9, T.W * 0.9, 40); add("tailDark", tube(along((z) => rr(TL.y, z), -T.W * 0.88, T.W * 0.88, 30, 0.012), 0.006)); for (const s of [-1, 1]) { tailRib(s < 0 ? "amberL" : "amberR", TL.y - 0.045, TL.y - 0.08, s * 0.6, s * 0.84, 6); tailRib("reverse", TL.y - 0.045, TL.y - 0.08, s * 0.4, s * 0.58, 4); lampsTail.push(rr(TL.y, s * 0.7)?.p ?? v3()); } }
  else if (TL.style === "vertical") for (const s of [-1, 1]) { const za = s * T.W * 0.93, zb = s * T.W * 0.72; add("tail", ribbon(along((y) => rr(y, za), TL.y - 0.22, TL.y + 0.2, 10, 0.006), along((y) => rr(y, zb), TL.y - 0.22, TL.y + 0.2, 10, 0.006), BWD)); add(s < 0 ? "amberL" : "amberR", ribbon(along((y) => rr(y, za), TL.y - 0.36, TL.y - 0.24, 4, 0.006), along((y) => rr(y, zb), TL.y - 0.36, TL.y - 0.24, 4, 0.006), BWD)); add("chrome", tube(along((y) => rr(y, (za + zb) / 2), TL.y - 0.2, TL.y + 0.18, 6, 0.012), 0.005)); lampsTail.push(rr(TL.y, (za + zb) / 2)?.p ?? v3()); }
  else if (TL.style === "corner") for (const s of [-1, 1]) { tailRib("tail", TL.y + 0.06, TL.y - 0.07, s * 0.48, s * T.W * 0.95, 8); tailRib(s < 0 ? "amberL" : "amberR", TL.y - 0.075, TL.y - 0.11, s * 0.6, s * T.W * 0.93, 5); add("tailDark", tube(along((z) => rr(TL.y, z), s * 0.52, s * 0.8, 8, 0.012), 0.008)); lampsTail.push(rr(TL.y, s * 0.7)?.p ?? v3()); }
  else if (TL.style === "fin") for (const s of [-1, 1]) { tailRib("tail", TL.y + 0.03, TL.y - 0.05, s * 0.55, s * T.W * 0.9, 8); tailRib(s < 0 ? "amberL" : "amberR", TL.y - 0.06, TL.y - 0.1, s * 0.6, s * 0.8, 4); lampsTail.push(rr(TL.y, s * 0.72)?.p ?? v3()); }
  // third brake light, rear diffuser, exhaust, reflectors
  { const p = S.cabPt(CAB0 + 0.04, 0.5); add("tail", rbox(0.03, 0.025, 0.36, 0.01), T4(p.x - 0.01, p.y - 0.01, 0)); }
  if (!(type === "classic" || type === "pickup")) add("plastic", ribbon(along((z) => rr(yLo + 0.14, z), -T.W * 0.82, T.W * 0.82, 20, 0.006), along((z) => rr(yLo, z), -T.W * 0.82, T.W * 0.82, 20, 0.006), BWD));
  for (const s of type === "sedan" || type === "classic" || type === "suv" ? [-1, 1] : [-1]) { const p = rr(yLo + 0.05, s * 0.55); if (p) { const ex = new THREE.CylinderGeometry(0.038, 0.038, 0.16, 16, 1, true); ex.rotateZ(PI / 2); add("chrome", ex, T4(p.p.x - 0.02, p.p.y - 0.02, p.p.z)); add("seal", new THREE.CircleGeometry(0.032, 14), T4(p.p.x - 0.1, p.p.y - 0.02, p.p.z, 0, -PI / 2, 0)); } }
  // badge name on the boot
  const nameY = TL.style === "bar" ? TL.y - 0.14 : T.plateR + 0.17, nb = rr(nameY, type === "pickup" ? 0 : -0.45 * T.W);
  // plates (positions only; meshes per instance) + recess
  const plateF = fr(T.plateF, 0), plateR = rr(T.plateR, 0);
  for (const pp of [plateF, plateR]) if (pp) add("plastic", rbox(0.56, 0.17, 0.03, 0.01), basis(pp.p, pp.n, 0.0));
  // body seams: bonnet + boot / tailgate + fuel flap
  const seamRole = "seam";
  { const xb0 = CAB1 + 0.08, xb1 = T.LEN - 0.14, zz = (x: number) => S.halfW(x) - 0.17;
    for (const s of [-1, 1]) add(seamRole, tube(along((x) => S.top(x, s * zz(x)), xb0, xb1, 16, 0.002), 0.0035));
    add(seamRole, tube(along((z) => S.top(xb0, z), -zz(xb0), zz(xb0), 14, 0.002), 0.0035)); }
  if (type === "sedan" || type === "classic" || type === "cab") { const xb0 = CAB0 - 0.06, xb1 = -T.LEN + 0.16, zz = (x: number) => S.halfW(x) - 0.17; for (const s of [-1, 1]) add(seamRole, tube(along((x) => S.top(x, s * zz(x)), xb0, xb1, 12, 0.002), 0.0035)); add(seamRole, tube(along((z) => S.top(xb0, z), -zz(xb0), zz(xb0), 12, 0.002), 0.0035)); }
  else if (type !== "pickup") { const y0 = T.plateR + 0.12; for (const s of [-1, 1]) add(seamRole, tube(along((y) => rr(y, s * (T.W - 0.12)), y0, S.beltY(-T.LEN + 0.3) - 0.02, 8, 0.002), 0.0035)); add(seamRole, tube(along((z) => rr(y0, z), -(T.W - 0.12), T.W - 0.12, 14, 0.002), 0.0035)); }
  { const fx = T.axR + T.ARCH + 0.2, f = S.side(fx, S.beltY(fx) - 0.16, 1); if (f) add(seamRole, new THREE.TorusGeometry(0.075, 0.0035, 6, 24), basis(f.p, f.n, 0.002)); }
  // extras
  if (T.extras.includes("antenna")) { const p = S.cabPt(CAB0 + 0.55, 0.5); const fin = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0.04, 0.07)]), { depth: 0.04, bevelEnabled: false }); fin.translate(-0.1, 0, -0.02); add("pillarB", fin, T4(p.x, p.y - 0.01, 0, 0, 0, 0)); }
  if (T.extras.includes("rails")) for (const s of [-1, 1]) { const pts: THREE.Vector3[] = []; for (let k = 0; k <= 10; k++) { const x = r0 + 0.1 + ((r1 - 0.12 - r0) * k) / 10, p = S.cabPt(x, s > 0 ? 0.36 : 0.64); pts.push(p.add(v3(0, 0.06, 0))); } add("plastic", tube(pts, 0.022)); for (const x of [r0 + 0.12, r1 - 0.14]) { const p = S.cabPt(x, s > 0 ? 0.36 : 0.64); add("plastic", rbox(0.1, 0.07, 0.05, 0.015), T4(p.x, p.y + 0.03, p.z)); } }
  if (T.extras.includes("rearWiper")) { const p = S.cabPt(CAB0 + 0.1, 0.5); add("wiper", rbox(0.03, 0.02, 0.5, 0.008), T4(p.x - 0.02, p.y + 0.04, -0.2, 0, 0, 0.1)); }
  if (T.extras.includes("spoiler") || type === "hatch") { const p = S.cabPt(CAB0 + 0.02, 0.5); add("paint", rbox(0.16, 0.035, 2 * (S.halfW(CAB0) - 0.1 - T.tumble), 0.015), T4(p.x - 0.05, p.y + 0.01, 0, 0, 0, 0.08)); }
  if (T.extras.includes("taxi")) { const p = S.cabPt(r1 - 0.2, 0.5); add("taxi", rbox(0.16, 0.12, 0.5, 0.03), T4(p.x, p.y + 0.08, 0)); add("plastic", rbox(0.2, 0.03, 0.56, 0.01), T4(p.x, p.y + 0.015, 0)); }
  if (T.extras.includes("steps")) for (const s of [-1, 1]) { add("plastic", rbox(T.doors[2] - T.doors[0] - 0.1, 0.05, 0.16, 0.02), T4((T.doors[0] + T.doors[2]) / 2, rocker - 0.12, s * (T.W - 0.02))); add("chrome", rbox(T.doors[2] - T.doors[0] - 0.12, 0.012, 0.15, 0.005), T4((T.doors[0] + T.doors[2]) / 2, rocker - 0.092, s * (T.W - 0.02))); }
  if (T.extras.includes("spear")) for (const s of [-1, 1]) for (const dv of [4, 9]) { const v = (je: number) => Math.sin(TH[je]); void v; const yy = (x: number) => { const S0 = S.sec(x); return S0.yc + S0.hb * spow(Math.sin(TH[jB + dv]), Math.sin(TH[jB + dv]) > 0 ? E_T : E_B); }; add("chrome", tube(along((x) => S.side(x, yy(x), s), -2.42, 0.3, 30, 0.004), 0.007)); }
  if (T.extras.includes("fin")) for (const s of [-1, 1]) { const sh = new THREE.Shape([new THREE.Vector2(-0.7, 0), new THREE.Vector2(-T.LEN + 0.06, 0.2), new THREE.Vector2(-T.LEN + 0.01, 0.17), new THREE.Vector2(-T.LEN + 0.03, -0.1), new THREE.Vector2(-1.2, -0.06)]);
    const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }); fg.translate(0, 0, -0.035); add("paint", fg, T4(0, S.topY(-1.8) - 0.03, s * (T.W - 0.1)));
    add("chrome", tube([v3(-0.75, S.topY(-1.8) - 0.025, s * (T.W - 0.06)), v3(-T.LEN + 0.07, S.topY(-1.8) + 0.18, s * (T.W - 0.06))], 0.008));
    const bl = new THREE.SphereGeometry(0.045, 14, 10); bl.scale(1.8, 1, 1); add("tail", bl, T4(-T.LEN + 0.02, S.topY(-1.8) + 0.08, s * (T.W - 0.1))); lampsTail.push(v3(-T.LEN, S.topY(-1.8) + 0.08, s * (T.W - 0.1))); }
  if (T.extras.includes("sliding")) for (const s of [-1, 1]) { const xa = -0.95, xb = 0.25; add(seamRole, tube([...along((y) => S.side(xa, y, s), rocker + 0.03, S.beltY(xa) + 0.75, 8, 0.002)], 0.004)); add(seamRole, tube([...along((y) => S.side(xb, y, s), rocker + 0.03, S.beltY(xb) + 0.75, 8, 0.002)], 0.004));
    const hp = S.side(xb - 0.12, S.beltY(xb) - 0.05, s); if (hp) add("plastic", rbox(0.06, 0.16, 0.04, 0.015), basis(hp.p, hp.n, 0.01)); add("plastic", rbox(2 * T.LEN - 0.4, 0.07, 0.03, 0.01), T4(-0.1, rocker + 0.2, s * (S.halfW(0) + 0.005))); }
  if (T.bed) { const y0 = S.botBase(-1.6) + 0.22, x0 = T.bed[0], x1 = T.bed[1], w = T.W - 0.08;
    const tub = new THREE.BoxGeometry(x1 - x0 + 0.04, S.topY(-1.6) - y0 + 0.05, 2 * w); tub.translate((x0 + x1) / 2, (S.topY(-1.6) + y0) / 2 + 0.02, 0); body.add("bedTub", tub);
    for (const s of [-1, 1]) add("plastic", rbox(x1 - x0 + 0.05, 0.045, 0.13, 0.015), T4((x0 + x1) / 2, S.topY(-1.6) + 0.0, s * (T.W - 0.07)));
    add("plastic", rbox(0.1, 0.045, 2 * T.W - 0.1, 0.015), T4(x0 - 0.04, S.topY(-1.6), 0)); const th = rr(S.topY(-2.7) - 0.15, 0); if (th) add("plastic", rbox(0.25, 0.06, 0.04, 0.015), basis(th.p, th.n, 0.01)); }
  // ---- simple interior (seen through the glass and the open doors)
  const [sx, sy, sz] = T.seat, ybF = S.botBase(0), floorTop = rocker + 0.02, IW = T.W - 0.13;
  body.add("carpet", new THREE.BoxGeometry(CAB1 - CAB0 - 0.2, floorTop - ybF - 0.05, 2 * IW), T4((CAB0 + CAB1) / 2, (floorTop + ybF + 0.05) / 2, 0));
  const seat = (x: number, z: number, w: number, bench = false) => { body.add("seat", rbox(0.5, 0.15, w, 0.06), T4(x + 0.04, sy - 0.02 + (bench ? -0.02 : 0), z)); body.add("seat", rbox(0.14, 0.62, w, 0.06), T4(x - 0.24, sy + 0.3, z, 0, 0, 0.2));
    for (const hz of bench ? [-w * 0.3, w * 0.3] : [0]) body.add("seat", rbox(0.1, 0.17, 0.26, 0.05), T4(x - 0.33, sy + 0.7, z + hz, 0, 0, 0.2)); };
  for (const s of [-1, 1]) seat(sx, s * sz, 0.5);
  if (T.rearSeat !== undefined) seat(T.rearSeat, 0, 2 * IW - 0.1, true);
  if (type === "van") body.add("trim", new THREE.BoxGeometry(0.06, 1.3, 2 * IW), T4(sx - 0.45, floorTop + 0.65, 0));
  body.add("carpet", rbox(0.5, 0.2, 0.22, 0.04), T4(sx + 0.12, sy + 0.02, 0));
  { const dx = CAB1 - 0.32, dy = S.beltY(dx) - 0.02; body.add("dash", rbox(0.55, 0.3, 2 * IW, 0.08), T4(dx, dy - 0.15, 0)); body.add("pillarB", rbox(0.02, 0.06, 0.24, 0.015), T4(r1 - 0.12, S.roofY(r1 - 0.12) - 0.12, 0)); }
  if (T.rearSeat === undefined && T.bed === undefined && type !== "van") void 0;

  // ---- wheel
  const wheel = wheelGeo(T);
  // ---- windscreen frame for the wipers
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 8; j++) pts.push(S.cabPt(r1 + 0.04 + ((CAB1 - 0.04 - r1 - 0.04) * i) / 6, 0.3 + (0.4 * j) / 8));
  const C = pts.reduce((a, p) => a.add(p), v3()).multiplyScalar(1 / pts.length), pA = S.cabPt(r1 + 0.05, 0.5), pB = S.cabPt(CAB1 - 0.05, 0.5), pC = S.cabPt((r1 + CAB1) / 2, 0.3);
  const n = pB.clone().sub(pA).cross(pC.clone().sub(pA)).normalize(); if (n.y < 0) n.negate();
  const bulge = Math.max(...pts.map((p) => p.clone().sub(C).dot(n)));
  const a = v3(0, 0, -1).addScaledVector(n, n.z).normalize(), b = n.clone().cross(a);
  const base = S.cabPt(CAB1 - 0.07, 0.5); const baseOnPlane = base.clone().addScaledVector(n, C.clone().sub(base).dot(n) + bulge + 0.012);
  const Wg = S.halfW(CAB1) - 0.07 - 0.12;
  // lite variant: body + doors merged, no interior
  const bodyMap = body.build();
  for (const D of doors) { const d = doorList.find((q) => q.key === D.key)!; D.parts = d.acc.build(D.hinge); }
  // door hardware: handles + mirrors (built in car space, shifted into door space)
  for (const D of doors) {
    const d = doorList.find((q) => q.key === D.key)!, acc = new Acc(), s = D.s;
    const hx = d.front ? d.x0 + 0.2 : d.x0 + 0.16, hp = S.side(hx, S.beltY(hx) - 0.13, s);
    const hRole = type === "classic" || type === "cab" || type === "pickup" ? "chrome" : "paint";
    if (hp) { acc.add(hRole, rbox(0.2, 0.038, 0.034, 0.014), basis(hp.p, hp.n, 0.014)); acc.add("seam", rbox(0.22, 0.05, 0.01, 0.01), basis(hp.p, hp.n, 0.002)); }
    if (d.front) { const mx = Math.min(d.x1, CAB1 + 0.05) - 0.16, mp = S.side(mx, S.beltY(mx) + 0.02, s);
      if (mp) { const mr = type === "classic" ? "chrome" : type === "van" || type === "kei" ? "plastic" : "paint", c0 = mp.p.clone().add(v3(0, 0.07, s * 0.15));
        acc.add("plastic", rbox(0.1, 0.05, 0.14, 0.015), T4(mp.p.x, mp.p.y + 0.03, mp.p.z + s * 0.06));
        const hs = type === "van" ? [0.12, 0.26, 0.22] : [0.13, 0.13, 0.22]; acc.add(mr, rbox(hs[0], hs[1], hs[2], 0.05), T4(c0.x, c0.y, c0.z, 0, s * 0.12, 0));
        acc.add("mirror", rbox(0.01, hs[1] - 0.025, hs[2] - 0.03, 0.004), T4(c0.x - hs[0] / 2 - 0.002, c0.y, c0.z, 0, s * 0.12, 0));
        acc.add(s < 0 ? "amberL" : "amberR", rbox(0.05, 0.012, 0.1, 0.005), T4(c0.x + 0.03, c0.y - hs[1] / 2 + 0.002, c0.z + s * 0.05)); } }
    for (const [r, g] of acc.build(D.hinge)) { const old = D.parts.get(r); D.parts.set(r, old ? mergeGeometries([old, g], false) : g); }
  }
  const lite = new Map<string, THREE.BufferGeometry>();
  { const L2 = new Map<string, THREE.BufferGeometry[]>(); const push = (r: string, g: THREE.BufferGeometry) => { const l = L2.get(r) ?? []; l.push(g); L2.set(r, l); };
    for (const [r, g] of bodyMap) push(r, g); for (const D of doors) for (const [r, g] of D.parts) { const c = g.clone(); c.translate(D.hinge.x, D.hinge.y, D.hinge.z); push(r, c); }
    for (const [r, l] of L2) { const g = l.length === 1 ? l[0] : mergeGeometries(l, false); if (g) lite.set(r, g); } }
  const crack = lampsHead.length ? (() => { const p = lampsHead.find((q) => q.z > 0) ?? lampsHead[0]; return { p, n: v3(1, 0, 0) }; })() : null;
  const tSteam = S.top(T.LEN - 0.45, 0);
  return { T, S, body: bodyMap, doors, lite, wheel, wiper: { C, a, b, n, base: baseOnPlane, Wg }, plateF, plateR, crack, steam: tSteam ? tSteam.p.add(v3(0, 0.08, 0)) : v3(T.LEN - 0.4, 1, 0), lamps: { head: lampsHead, tail: lampsTail } };
}
const tplOf = (type: CarType) => { let t = TPL.get(type); if (!t) { t = buildTpl(type); TPL.set(type, t); } return t; };

// ---------------- wheels ----------------
function wheelGeo(T: Spec) {
  const WR = T.WR, hw = T.tyreW / 2, rimR = WR * (T.wheel === "steel" || T.wheel === "dish" ? 0.6 : 0.68);
  const prof = [[rimR + 0.004, -hw * 0.86], [WR - 0.045, -hw], [WR - 0.01, -hw * 0.88], [WR, -hw * 0.55], [WR, hw * 0.55], [WR - 0.01, hw * 0.88], [WR - 0.045, hw], [rimR + 0.004, hw * 0.86]].map(([r, y]) => new THREE.Vector2(r, y));
  const tyre = new THREE.LatheGeometry(prof, 56); tyre.rotateX(PI / 2);
  if (T.wheel === "truck") { const lugs: THREE.BufferGeometry[] = [tyre.toNonIndexed()]; for (let k = 0; k < 40; k++) { const a = (k / 40) * PI * 2, l = new THREE.BoxGeometry(0.045, 0.022, T.tyreW * 0.42); l.translate(0, WR + 0.004, (k % 2 ? 1 : -1) * T.tyreW * 0.2); l.rotateZ(a); lugs.push(l.toNonIndexed()); }
    for (const g of lugs) { g.deleteAttribute("uv"); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); }
    const m = mergeGeometries(lugs, false); if (m) { tyre.copy(m); } }
  const acc = new Acc(), zf = hw * 0.55;
  const barrel = new THREE.CylinderGeometry(rimR, rimR, T.tyreW * 0.9, 40, 1, true); barrel.rotateX(PI / 2); acc.add("alloyDark", barrel);
  const lipRole = T.wheel === "steel" ? "steel" : T.wheel === "dish" ? "chrome" : "alloy";
  acc.add(lipRole, new THREE.TorusGeometry(rimR, 0.012, 8, 48), T4(0, 0, zf));
  const disc = new THREE.CylinderGeometry(rimR * 0.78, rimR * 0.78, 0.024, 32); disc.rotateX(PI / 2); acc.add("disc", disc, T4(0, 0, -0.03));
  if (T.wheel === "alloy5" || T.wheel === "alloy10" || T.wheel === "truck") {
    const ns = T.wheel === "alloy10" ? 10 : T.wheel === "truck" ? 6 : 10, sw = T.wheel === "truck" ? 0.075 : T.wheel === "alloy10" ? 0.026 : 0.03, ln = rimR - 0.07;
    for (let k = 0; k < ns; k++) { const a = (k / ns) * PI * 2 + (T.wheel === "alloy5" ? (k % 2 ? 0.1 : -0.1) : 0), sp = new THREE.BoxGeometry(sw, ln, 0.03); sp.translate(0, ln / 2 + 0.065, 0); sp.rotateX(-0.12); sp.rotateZ(a); acc.add("alloy", sp, T4(0, 0, zf - 0.01)); }
    const hub = new THREE.CylinderGeometry(0.075, 0.085, 0.05, 24); hub.rotateX(PI / 2); acc.add("alloy", hub, T4(0, 0, zf));
    for (let k = 0; k < 5; k++) { const nut = new THREE.CylinderGeometry(0.011, 0.011, 0.02, 6); nut.rotateX(PI / 2); const a = (k / 5) * PI * 2; acc.add("chrome", nut, T4(Math.cos(a) * 0.05, Math.sin(a) * 0.05, zf + 0.03)); }
  } else if (T.wheel === "steel") {
    const d = new THREE.CylinderGeometry(rimR - 0.005, rimR - 0.005, 0.02, 36); d.rotateX(PI / 2); acc.add("steel", d, T4(0, 0, zf - 0.02));
    for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; acc.add("liner", new THREE.CircleGeometry(0.03, 12), T4(Math.cos(a) * rimR * 0.62, Math.sin(a) * rimR * 0.62, zf - 0.008)); }
  } else { const d = new THREE.CylinderGeometry(rimR - 0.005, rimR - 0.005, 0.02, 36); d.rotateX(PI / 2); acc.add("alloyDark", d, T4(0, 0, zf - 0.05)); }
  if (T.extras.includes("spear")) { const ww = new THREE.RingGeometry(rimR + 0.035, rimR + 0.1, 48); acc.add("whitewall", ww, T4(0, 0, hw + 0.002)); }
  // hubcap (separate so it can fly off)
  let cap: THREE.BufferGeometry, capRole = "chrome";
  if (T.wheel === "dish") { const pr = [[0, 0.05], [0.04, 0.05], [0.06, 0.042], [rimR * 0.5, 0.03], [rimR * 0.55, 0.036], [rimR * 0.62, 0.026], [rimR * 0.9, 0.012], [rimR * 1.0, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)); cap = new THREE.LatheGeometry(pr.reverse(), 40); cap.rotateX(PI / 2); cap.translate(0, 0, zf - 0.005); }
  else if (T.wheel === "steel") { cap = new THREE.SphereGeometry(0.075, 20, 8, 0, PI * 2, 0, PI / 2); cap.rotateX(PI / 2); cap.scale(1, 1, 0.4); cap.translate(0, 0, zf); }
  else { cap = new THREE.CylinderGeometry(0.05, 0.05, 0.02, 24); cap.rotateX(PI / 2); cap.translate(0, 0, zf + 0.03); capRole = "alloyDark"; }
  const caliper = rbox(0.11, 0.17, 0.06, 0.02); caliper.translate(-rimR * 0.6, rimR * 0.25, -0.005);
  return { tyre, rim: acc.build(), cap, capRole, caliper };
}

// ---------------- instance ----------------
const meshOf = (g: THREE.BufferGeometry, m: THREE.Material, role: string, p?: THREE.Object3D) => {
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; o.name = role;
  if (INKED.has(role)) o.userData.ink = INK; else o.userData.noInk = true;
  if (role === "glass" || role === "windshield") { o.castShadow = false; o.renderOrder = 1; }
  if (p) p.add(o); return o;
};
const shadowTex = () => ctex("car_shadow", 128, 256, (g) => { const gr = g.createRadialGradient(64, 128, 10, 64, 128, 128); gr.addColorStop(0, "rgba(0,0,0,0.85)"); gr.addColorStop(0.6, "rgba(0,0,0,0.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 256); });
const poolTex = () => ctex("car_pool", 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, "rgba(255,240,200,1)"); gr.addColorStop(0.5, "rgba(255,230,180,0.35)"); gr.addColorStop(1, "rgba(255,230,180,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const crackTex = () => ctex("car_crack", 256, 256, (g, r) => { g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(128, 128); let x = 128, y = 128; const a = (k / 9) * PI * 2 + r(); for (let s = 0; s < 5; s++) { x += Math.cos(a + (r() - 0.5) * 0.8) * 26; y += Math.sin(a + (r() - 0.5) * 0.8) * 26; g.lineTo(x, y); } g.stroke(); } g.beginPath(); g.arc(128, 128, 40, 0, 7); g.stroke(); });
function contactShadow(g: THREE.Object3D, len: number, w: number) {
  const m = cm("shadowMat", () => { const mm = new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }); mm.userData.noInk = true; return mm; });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(len * 1.08, w * 1.25), m); s.rotation.x = -PI / 2; s.position.y = 0.035; s.userData.noInk = true; s.renderOrder = -1; s.name = "contact shadow"; g.add(s); return s;
}
type Lightable = { head: THREE.Mesh[]; tail: THREE.Mesh[]; ind: { l: THREE.Mesh[]; r: THREE.Mesh[] }; beams: THREE.Object3D[] };
function headBeams(g: THREE.Object3D, x: number, y: number, zs: number[], lights: Lightable) {
  const bm = cm("beamMat", () => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.92, 0.75), transparent: true, opacity: 0.022, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); m.userData.noInk = true; return m; });
  const pm = cm("poolMat", () => { const m = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }); m.userData.noInk = true; return m; });
  const grp = new THREE.Group(); grp.visible = false; grp.name = "beams"; g.add(grp);
  for (const z of zs) { const c = new THREE.ConeGeometry(1.3, 8, 20, 1, true); c.translate(0, -4, 0); c.rotateZ(PI / 2); const o = new THREE.Mesh(c, bm); o.position.set(x + 0.05, y, z); o.rotation.z = -0.06; o.userData.noInk = true; o.castShadow = false; grp.add(o); }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(11, 5.5), pm); pool.rotation.x = -PI / 2; pool.position.set(x + 6, 0.05, 0); pool.userData.noInk = true; grp.add(pool);
  lights.beams.push(grp);
}

export function makeCar(typeIn: CarType | string = "sedan", opts: CarOpts = {}): THREE.Group {
  const type: CarType = typeIn in SPECS ? (typeIn as CarType) : "sedan";
  const tp = tplOf(type), T = tp.T, S = tp.S, interior = !!opts.interior, lite = !!opts.lite && !interior;
  const c1 = opts.color ?? (type === "cab" ? "#15161a" : type === "classic" ? "#3fb8b0" : "#c00d18"), c2 = opts.color2 ?? (type === "classic" ? "#f3efe4" : c1);
  const ps: PlateStyle = opts.plateStyle ?? "us", rhd = opts.rhd ?? ["uk", "jp", "au", "ws", "in"].includes(ps);
  const g = new THREE.Group(); g.name = "car:" + type;
  const lights: Lightable = { head: [], tail: [], ind: { l: [], r: [] }, beams: [] };
  const reg = (o: THREE.Mesh, role: string) => { if (role === "head") lights.head.push(o); else if (role === "tail") lights.tail.push(o); else if (role === "amberL") lights.ind.l.push(o); else if (role === "amberR") lights.ind.r.push(o); };
  const crumpleMeshes: THREE.Mesh[] = [];
  const src = lite ? tp.lite : tp.body;
  for (const [role, geo] of src) { if (role === "bedTub") { const m = new THREE.Mesh(geo, stdm("bedTub", { color: "#1d1d21", roughness: 0.95, side: THREE.BackSide })); m.userData.noInk = true; m.receiveShadow = true; g.add(m); continue; }
    const o = meshOf(geo, roleMat(role, c1, c2, interior), role, g); reg(o, role); if (role === "headliner" || role === "trim" || role === "card") o.castShadow = false; if (interior && INKED.has(role)) { o.userData.noInk = true; } if (geo.boundingSphere && geo.boundingSphere.center.x + geo.boundingSphere.radius > T.LEN - 1.3) crumpleMeshes.push(o); }
  // doors
  const doors: Record<string, THREE.Object3D> = {};
  if (!lite) for (const D of tp.doors) { const pv = new THREE.Group(); pv.position.copy(D.hinge); pv.name = "door:" + D.key; pv.userData.sign = D.sign; g.add(pv); doors[D.key] = pv;
    for (const [role, geo] of D.parts) { const o = meshOf(geo, roleMat(role, c1, c2, interior), role, pv); reg(o, role); if (interior && INKED.has(role)) o.userData.noInk = true; } }
  // wheels
  const W = tp.wheel, wheels: { pivot: THREE.Group; spin: THREE.Group; front: boolean }[] = [], hubcaps: THREE.Object3D[] = [];
  const capMat = opts.hubcaps || T.wheel === "dish" ? stdm("hubDish", { color: "#ffffff", map: hubTex(), roughness: 0.3, metalness: 0.6 }) : roleMat(W.capRole, c1, c2, false);
  let capGeo = W.cap; if (opts.hubcaps && T.wheel !== "dish") { const rimR = T.WR * 0.6, pr = [[0, 0.05], [0.05, 0.048], [rimR * 0.55, 0.03], [rimR * 0.62, 0.034], [rimR * 0.9, 0.012], [rimR, 0]].map(([r, y]) => new THREE.Vector2(r, y)); capGeo = new THREE.LatheGeometry(pr.reverse(), 36); capGeo.rotateX(PI / 2); capGeo.translate(0, 0, T.tyreW * 0.27 + 0.01); }
  for (const [key, ax, s] of [["fl", T.axF, -1], ["fr", T.axF, 1], ["rl", T.axR, -1], ["rr", T.axR, 1]] as [string, number, number][]) {
    const pivot = new THREE.Group(); pivot.position.set(ax, T.WR, s * T.TRACK); pivot.name = "wheel:" + key; g.add(pivot);
    const fix = new THREE.Group(); if (s < 0) fix.rotation.y = PI; pivot.add(fix); if (!lite) meshOf(W.caliper, roleMat("caliper", c1, c2, false), "caliper", fix);
    const spin = new THREE.Group(); pivot.add(spin); const side = new THREE.Group(); if (s < 0) side.rotation.y = PI; spin.add(side);
    meshOf(W.tyre, roleMat("rubber", c1, c2, false), "rubber", side); for (const [role, geo] of W.rim) { if (lite && role !== "alloy" && role !== "chrome" && role !== "steel" && role !== "alloyDark") continue; meshOf(geo, roleMat(role, c1, c2, false), role, side); }
    const cap = meshOf(capGeo, capMat, "hubcap", side); cap.name = "hubcap:" + key; if (opts.hubcaps || T.wheel === "dish") { cap.userData.ink = INK; delete cap.userData.noInk; } hubcaps.push(cap);
    wheels.push({ pivot, spin, front: ax > 0 });
  }
  // plates
  const [pw, ph, pdef] = PLATE[ps], text = opts.plate ?? pdef;
  const plates: THREE.Mesh[] = [];
  for (const [pp, rear] of [[tp.plateF, false], [tp.plateR, true]] as [SP | null, boolean][]) { if (!pp) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), cm("plate" + ps + rear + text + type, () => new THREE.MeshStandardMaterial({ map: plateTex(ps, text, rear, type === "kei"), roughness: 0.45, metalness: 0.1 })));
    m.applyMatrix4(basis(pp.p, pp.n, type === "classic" && !rear ? 0.07 : 0.02)); m.userData.noInk = true; m.userData.anchor = m.position.clone(); g.add(m); plates.push(m); }
  // model badge on the boot
  if (!lite) { const by = T.tail.style === "bar" ? T.tail.y - 0.13 : T.plateR + 0.17, bz = type === "pickup" ? 0 : -0.42 * T.W, bp = S.rear(by, bz);
    if (bp) { const bm = new THREE.Mesh(new THREE.PlaneGeometry(type === "pickup" ? 0.8 : 0.32, type === "pickup" ? 0.2 : 0.08), cm("badge" + T.name, () => new THREE.MeshStandardMaterial({ map: badgeTex(T.name), transparent: true, alphaTest: 0.3, metalness: 0.7, roughness: 0.25 }))); bm.applyMatrix4(basis(bp.p, bp.n, 0.008)); bm.userData.noInk = true; g.add(bm); } }
  // wipers
  const wipers: THREE.Group[] = [];
  if (!lite) { const Wp = tp.wiper, dS = rhd ? -1 : 1;   // local +x = car -z (left). LHD driver is on +x local side
    for (const [u, len] of [[dS * 0.42 * Wp.Wg, 0.85 * Wp.Wg], [-dS * 0.06 * Wp.Wg, 0.78 * Wp.Wg]] as [number, number][]) {
      const grp = new THREE.Group(); grp.position.copy(Wp.base).addScaledVector(Wp.a, u); grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(Wp.a, Wp.b, Wp.n)); g.add(grp);
      const arm = new THREE.Group(); grp.add(arm); arm.userData.rest = dS > 0 ? PI : 0; arm.userData.dir = dS > 0 ? -1 : 1; arm.rotation.z = arm.userData.rest;
      const wm = roleMat("wiper", c1, c2, false); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.03, 12), wm); cap.rotation.x = PI / 2; cap.position.z = 0.01; arm.add(cap);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len * 0.9, 0.018, 0.012), wm); bar.position.set(len * 0.45, 0, 0.022); arm.add(bar);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(len * 0.62, 0.012, 0.022), wm); blade.position.set(len * 0.62, -0.012, 0.004); arm.add(blade);
      for (const o of [cap, bar, blade]) { o.userData.noInk = true; o.castShadow = true; }
      wipers.push(arm); } }
  // simple steering wheel (hidden by addDashboard)
  let simpleWheel: THREE.Object3D | null = null;
  if (!lite) { const [sx, sy, sz] = T.seat, z = (rhd ? 1 : -1) * sz, sw = new THREE.Group(); sw.position.set(sx + 0.5, sy + 0.42, z); sw.rotation.set(0, PI / 2, 0); sw.rotateX(-0.45); g.add(sw);
    const lm = roleMat("leather", c1, c2, false); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 28), lm); ring.userData.noInk = true; sw.add(ring); const hub = new THREE.Mesh(rbox(0.12, 0.1, 0.06, 0.02), lm); hub.userData.noInk = true; sw.add(hub);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 8), lm); col.rotation.x = PI / 2; col.position.z = -0.15; col.userData.noInk = true; sw.add(col); simpleWheel = sw; }
  // lights extras
  const hx = Math.max(...tp.lamps.head.map((p) => p.x), T.LEN - 0.1), hy = tp.lamps.head.length ? tp.lamps.head[0].y : 0.8;
  headBeams(g, hx, hy, [-T.W * 0.6, T.W * 0.6], lights);
  // crack decal
  let crack: THREE.Mesh | null = null;
  if (tp.crack && !lite) { crack = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), cm("crackMat", () => { const m = new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false }); m.userData.noInk = true; return m; })); crack.applyMatrix4(basis(tp.crack.p, tp.crack.n, 0.03)); crack.userData.anchor = crack.position.clone(); crack.visible = false; crack.userData.noInk = true; g.add(crack); }
  contactShadow(g, 2 * T.LEN, 2 * T.W);
  // seats / eye
  const [sx, sy, sz] = T.seat, dz = (rhd ? 1 : -1) * sz;
  const eye = v3(sx - 0.18, sy + 0.66, dz);
  g.userData = { type, len: T.LEN, width: T.W, wheelR: T.WR, rhd, interior, lights, wheels, doors, wipers, plates, crack, crumpleMeshes, hubcaps, hubcap: hubcaps[0], simpleWheel,
    kind: type, driver: opts.driver, beltY: S.beltY(sx), roofTop: S.roofY(sx) - 0.06,
    driverSeat: v3(sx - 0.07, sy + 0.06, dz), passengerSeat: v3(sx - 0.07, sy + 0.06, -dz), eye, look: eye.clone().add(v3(4, -0.55, 0)), driverHead: eye.clone().add(v3(-0.04, 0.05, 0)),
    steam: tp.steam.clone(), steam0: tp.steam.clone(), crumpleK: 0 };
  if (opts.lights) setLights(g, true);
  return g;
}

/** Act props for a character card sitting in a car (people sprites; head centre ~1.9*s above the feet) */
export function seated(car: THREE.Object3D, k: string, who: "driver" | "passenger" = "driver", s?: number) {
  return inSeat(car, k, who, s);
}

// ---------------- runtime helpers ----------------
export function spinWheels(car: THREE.Object3D, metres: number) { const ud = car.userData; const a = -metres / (ud.wheelR || 0.35); for (const w of (ud.wheels ?? []) as { spin: THREE.Object3D }[]) w.spin.rotation.z = a; }
export function steer(car: THREE.Object3D, rad: number) { for (const w of (car.userData.wheels ?? []) as { pivot: THREE.Object3D; front: boolean }[]) if (w.front) w.pivot.rotation.y = rad; }
export function openDoor(car: THREE.Object3D, key: DoorKey, k: number) { if (k > 0.01) car.userData.noDriver = true; const d = (car.userData.doors ?? {})[key] as THREE.Object3D | undefined; if (d) d.rotation.y = d.userData.sign * Math.sin((cl01(k) * PI) / 2) * 1.13; }
export function setWipers(car: THREE.Object3D, ang: number) { for (const a of (car.userData.wipers ?? []) as THREE.Object3D[]) a.rotation.z = a.userData.rest + a.userData.dir * ang; }
const swap = (l: THREE.Mesh[], m: THREE.Material) => { for (const o of l) o.material = m; };
export function setIndicator(car: THREE.Object3D, side: "l" | "r", on: boolean) { const L = car.userData.lights as Lightable | undefined; if (L) swap(L.ind[side], on ? LIGHT.ambOn() : LIGHT.ambOff()); }
export function setLights(car: THREE.Object3D, on: boolean) {
  const L = car.userData.lights as Lightable | undefined; if (!L) return; car.userData.lightsOn = on;
  swap(L.head, on ? LIGHT.headOn() : LIGHT.headOff()); swap(L.tail, on ? LIGHT.tailOn() : LIGHT.tailOff()); for (const b of L.beams) b.visible = on;
  const f = car.userData.onLights as ((on: boolean) => void) | undefined; if (f) f(on);
}
export function setBrake(car: THREE.Object3D, on: boolean) { const L = car.userData.lights as Lightable | undefined; if (L) swap(L.tail, on ? LIGHT.brake() : car.userData.lightsOn ? LIGHT.tailOn() : LIGHT.tailOff()); }
/** front-end crush, k 0..1 (cheap to call every frame; geometry is cloned per car on first use) */
export function crumple(car: THREE.Object3D, k: number) {
  const ud = car.userData; if (k > 0.01) ud.noDriver = true; if (!ud.crumpleMeshes || Math.abs((ud.crumpleK ?? 0) - k) < 1e-4) return; ud.crumpleK = k;
  const L = ud.len as number, W = ud.width as number, xs = L - 1.25;
  const D = (x: number, y: number, z: number, out: THREE.Vector3) => {
    const d = cl01((x - xs) / (L - xs)); if (d <= 0) return out.set(x, y, z);
    const zr = Math.max(-1, Math.min(1, z / W)), asym = 1 + 0.35 * zr, push = k * 0.3 * Math.pow(d, 1.4) * asym;
    const yTop = (ud.steam0 as THREE.Vector3).y - 0.08, top = cl01((y - (yTop - 0.28)) / 0.22), low = cl01((yTop - 0.3 - y) / 0.3);
    const buckle = k * 0.13 * Math.sin(PI * cl01(((x - xs) / (L - xs)) * 1.1)) * (1 - 0.55 * zr * zr) * top, crease = k * 0.035 * Math.sin(x * 19 + z * 7) * d * top;
    return out.set(x - push - k * 0.1 * d * d * low, y + buckle + crease, z * (1 + k * 0.06 * d));
  };
  const tv = v3(), tn = v3(), e1 = v3(), e2 = v3();
  for (const m of ud.crumpleMeshes as THREE.Mesh[]) {
    if (!m.userData.orig) { const gc = m.geometry.clone(); m.geometry = gc; for (const ch of m.children) if (ch.userData.outline) (ch as THREE.Mesh).geometry = gc; m.userData.orig = (gc.attributes.position.array as Float32Array).slice(); m.userData.origN = (gc.attributes.normal.array as Float32Array).slice(); }
    const P0 = m.userData.orig as Float32Array, N0 = m.userData.origN as Float32Array, pa = m.geometry.attributes.position, na = m.geometry.attributes.normal, P = pa.array as Float32Array, N = na.array as Float32Array;
    for (let i = 0; i < P0.length; i += 3) { D(P0[i], P0[i + 1], P0[i + 2], tv); P[i] = tv.x; P[i + 1] = tv.y; P[i + 2] = tv.z; }
    for (let i = 0; i < P0.length; i += 9) {   // faceted normals in the crushed zone, original elsewhere
      const w = cl01((P0[i] - xs) / (L - xs)) * k; e1.set(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]); e2.set(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]); tn.crossVectors(e1, e2).normalize();
      for (let q = 0; q < 9; q += 3) { const j = i + q; if (w <= 0 || !isFinite(tn.x)) { N[j] = N0[j]; N[j + 1] = N0[j + 1]; N[j + 2] = N0[j + 2]; continue; } const dot = tn.x * N0[j] + tn.y * N0[j + 1] + tn.z * N0[j + 2], sg = dot < 0 ? -1 : 1, ww = Math.min(1, w * 2);
        e1.set(N0[j] * (1 - ww) + tn.x * sg * ww, N0[j + 1] * (1 - ww) + tn.y * sg * ww, N0[j + 2] * (1 - ww) + tn.z * sg * ww).normalize(); N[j] = e1.x; N[j + 1] = e1.y; N[j + 2] = e1.z; } }
    pa.needsUpdate = true; na.needsUpdate = true; m.geometry.computeBoundingSphere();
  }
  for (const pl of (ud.plates ?? []) as THREE.Mesh[]) { const a = pl.userData.anchor as THREE.Vector3; if (a.x > 0) { D(a.x, a.y, a.z, pl.position); pl.rotation.z = 0; pl.rotateX(0); pl.userData.bent = k; } }
  if (ud.crack) { const c = ud.crack as THREE.Mesh; D(c.userData.anchor.x, c.userData.anchor.y, c.userData.anchor.z, c.position); c.visible = k > 0.25; }
  const s0 = ud.steam0 as THREE.Vector3; D(s0.x, s0.y - 0.08, s0.z, ud.steam as THREE.Vector3); (ud.steam as THREE.Vector3).y += 0.1;
  const fl = (ud.wheels as { pivot: THREE.Object3D; front: boolean }[]).find((w) => w.front && w.pivot.position.z < 0); if (fl) fl.pivot.rotation.x = k * 0.1;
}

// ---------------- driver cockpit ----------------
function clusterDraw(c: CanvasRenderingContext2D, o: { mph: number; rpm: number; gear: string; msg1: string; msg2: string }) {
  const w = 1400, h = 520; c.clearRect(0, 0, w, h); c.fillStyle = "#06080c"; c.fillRect(0, 0, w, h);
  const gauge = (cx: number, cy: number, r: number, max: number, step: number, label: string, val: number, red?: number) => {
    c.save(); c.shadowColor = "#2f8cff"; c.shadowBlur = 40; c.strokeStyle = "#3a9bff"; c.lineWidth = 12; c.beginPath(); c.arc(cx, cy, r, 0, PI * 2); c.stroke(); c.restore();
    c.strokeStyle = "#9fd0ff"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r - 9, 0, PI * 2); c.stroke();
    const a0 = PI * 0.75, a1 = PI * 2.25, ang = (v: number) => a0 + ((a1 - a0) * v) / max;
    if (red) { c.strokeStyle = "#ff2a2a"; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, r - 30, ang(red), a1); c.stroke(); }
    for (let v = 0; v <= max + 1e-6; v += step / 2) { const a = ang(v), major = Math.abs(v / step - Math.round(v / step)) < 1e-6, r1 = r - 24, r2 = r1 - (major ? 26 : 14);
      c.strokeStyle = red && v >= red ? "#ff4040" : "#f2f6ff"; c.lineWidth = major ? 5 : 3; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
      if (major) { c.fillStyle = "#ffffff"; c.font = "700 38px " + LAT; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(Math.round(v)), cx + Math.cos(a) * (r2 - 34), cy + Math.sin(a) * (r2 - 34)); } }
    c.fillStyle = "#9fb3cc"; c.font = "600 26px " + LAT; c.textAlign = "center"; c.fillText(label, cx, cy + r * 0.42);
    const a = ang(val); c.save(); c.shadowColor = "#ff7a1a"; c.shadowBlur = 18; c.strokeStyle = "#ff8a2a"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(cx - Math.cos(a) * 24, cy - Math.sin(a) * 24); c.lineTo(cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46)); c.stroke(); c.restore();
    c.fillStyle = "#20242c"; c.beginPath(); c.arc(cx, cy, 30, 0, 7); c.fill(); };
  gauge(280, 260, 225, 8, 1, "RPM x1000", o.rpm, 6.5); gauge(w - 280, 260, 225, 140, 20, "MPH", o.mph);
  const x0 = w / 2 - 190, y0 = 70, cw = 380, ch = 380;
  c.fillStyle = "#0b1018"; c.strokeStyle = "#24364f"; c.lineWidth = 4; c.beginPath(); c.roundRect(x0, y0, cw, ch, 22); c.fill(); c.stroke();
  c.font = "700 46px " + LAT; c.textAlign = "center"; c.textBaseline = "middle";
  "PRND".split("").forEach((L, i) => { const x = x0 + 70 + i * 80; c.fillStyle = L === o.gear ? "#ffffff" : "#56657a"; c.fillText(L, x, y0 + 52); if (L === o.gear) { c.fillStyle = "#3a9bff"; c.fillRect(x - 20, y0 + 82, 40, 6); } });
  c.fillStyle = "#123a6a"; c.beginPath(); c.roundRect(x0 + 24, y0 + 115, cw - 48, 130, 14); c.fill();
  c.fillStyle = "#ffffff"; fit(c, o.msg1, w / 2, y0 + 160, 52, cw - 70, LAT, "900"); c.fillStyle = "#bfe0ff"; fit(c, o.msg2, w / 2, y0 + 212, 30, cw - 70, LAT, "700");
  c.fillStyle = "#cfd8e6"; c.font = "600 30px " + LAT; c.textAlign = "left"; c.fillText("64°F", x0 + 30, y0 + 295); c.textAlign = "right"; c.fillText("48,213 mi", x0 + cw - 30, y0 + 295);
}
const glowCanvasMat = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => cm("gc" + key, () => { const m = new THREE.MeshBasicMaterial({ map: ctex("car_" + key, w, h, (g) => draw(g)), toneMapped: false, transparent: true }); m.userData.noInk = true; return m; });
const arrowMat = (dir: number) => glowCanvasMat("arrow" + dir, 128, 128, (c) => { c.fillStyle = "#38ff6a"; c.shadowColor = "#38ff6a"; c.shadowBlur = 16; c.beginPath(); const s = dir; c.moveTo(64 - s * 44, 64); c.lineTo(64 + s * 6, 22); c.lineTo(64 + s * 6, 46); c.lineTo(64 + s * 46, 46); c.lineTo(64 + s * 46, 82); c.lineTo(64 + s * 6, 82); c.lineTo(64 + s * 6, 106); c.closePath(); c.fill(); });

export function addDashboard(car: THREE.Group, opts: { rhd?: boolean; mph?: number; rpm?: number; gear?: string; msg1?: string; msg2?: string } = {}) {
  const ud = car.userData, tp = tplOf(ud.type as CarType), S = tp.S, T = tp.T;
  const rhd = opts.rhd ?? ud.rhd, sgn = rhd ? 1 : -1;
  if (rhd !== ud.rhd) { const [sx, sy, sz] = T.seat; ud.rhd = rhd; ud.driverSeat = v3(sx - 0.07, sy + 0.06, sgn * sz); ud.passengerSeat = v3(sx - 0.07, sy + 0.06, -sgn * sz); ud.eye = v3(sx - 0.18, sy + 0.66, sgn * sz); ud.look = ud.eye.clone().add(v3(4, -0.55, 0)); ud.driverHead = ud.eye.clone().add(v3(-0.04, 0.05, 0)); }
  ud.noDriver = true; if (ud.simpleWheel) (ud.simpleWheel as THREE.Object3D).visible = false;
  car.traverse((o) => { if (o.name === "dash") o.visible = false; });
  const eyeReal = ud.eye as THREE.Vector3, eye = eyeReal.clone().add(v3(0.16, -0.1, 0)), dz = eye.z, X1 = T.cab[1], beltX = S.beltY;
  const mk = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.userData.noInk = true; o.receiveShadow = true; p.add(o); return o; };
  const soft = stdm("dsoft", { color: "#46484e", roughness: 0.95 }), softL = stdm("dsoftL", { color: "#c4c6ca", roughness: 0.9 }), dark = stdm("ddark", { color: "#25262a", roughness: 1 });
  const blackGloss = phys("dbg", { color: "#0c0d10", roughness: 0.15, clearcoat: 1 }), leather = roleMat("leather", "", "", false), head = stdm("dhead", { color: "#bdbab3", roughness: 0.95 });
  const chromeK = stdm("dchrome", { color: "#cfd4da", metalness: 1, roughness: 0.2 }), blue = glow("dblue", 0.35, 1.1, 2.6);
  const d = new THREE.Group(); d.name = "dashboard"; car.add(d);
  const dashTop = beltX(X1 - 0.4) - 0.04, dashX0 = eye.x + 0.75, dashX1 = X1 - 0.05, IW = T.W - 0.1;
  mk(rbox(dashX1 - dashX0, 0.34, 2 * IW, 0.08), soft, (dashX0 + dashX1) / 2, dashTop - 0.17, 0, d);
  mk(rbox(dashX1 - dashX0 + 0.04, 0.06, 2 * IW + 0.02, 0.03), softL, (dashX0 + dashX1) / 2, dashTop - 0.01, 0, d);
  mk(rbox(0.25, 0.32, 2 * IW - 0.1, 0.06), dark, dashX0 + 0.08, dashTop - 0.5, 0, d);
  mk(new THREE.BoxGeometry(0.006, 0.0035, 2 * IW - 0.2), blue, dashX0 - 0.005, dashTop - 0.2, 0, d);
  // cluster (redrawable)
  const cx = dashX0 - 0.03, cy = dashTop + 0.03;
  mk(rbox(0.14, 0.24, 0.54, 0.05), blackGloss, cx + 0.05, cy - 0.02, dz, d); mk(rbox(0.2, 0.04, 0.58, 0.02), soft, cx + 0.03, cy + 0.11, dz, d);
  const cv = document.createElement("canvas"); cv.width = 1400; cv.height = 520; const ctx = cv.getContext("2d")!; const state = { mph: opts.mph ?? 0, rpm: opts.rpm ?? 0.8, gear: opts.gear ?? "D", msg1: opts.msg1 ?? "HELLO", msg2: opts.msg2 ?? "DRIVE SAFE" };
  clusterDraw(ctx, state); const ctexr = new THREE.CanvasTexture(cv); ctexr.colorSpace = THREE.SRGBColorSpace; ctexr.anisotropy = 8;
  const clM = new THREE.MeshBasicMaterial({ map: ctexr, toneMapped: false }); clM.userData.noInk = true;
  const cl = mk(new THREE.PlaneGeometry(0.47, 0.175), clM, cx - 0.031, cy - 0.005, dz, d); cl.rotation.y = -PI / 2; cl.rotateX(-0.12);
  const arrows: Record<string, THREE.Mesh> = {};
  for (const [k, dr] of [["l", -1], ["r", 1]] as [string, number][]) { const a = mk(new THREE.PlaneGeometry(0.035, 0.035), arrowMat(dr), cx - 0.034, cy + 0.06, dz - dr * 0.025 * -1 + (dr < 0 ? 0.03 : -0.03), d); a.rotation.y = -PI / 2; a.rotateX(-0.12); a.visible = false; arrows[k] = a; }
  // steering wheel
  const sw = new THREE.Group(); sw.position.set(eye.x + 0.5, eye.y - 0.49, dz); d.add(sw);
  sw.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(eyeReal.clone().add(v3(0, -0.22, 0)), sw.position, v3(0, 1, 0)));
  const R = 0.185, rimPts: THREE.Vector3[] = []; for (let i = 0; i < 96; i++) { const a = (i / 96) * PI * 2; let x = Math.cos(a) * R, y = Math.sin(a) * R; if (y < -0.78 * R) y = -0.78 * R; rimPts.push(v3(x, y, 0)); void x; }
  mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 160, 0.031, 14, true), leather, 0, 0, 0, sw);
  for (const s of [-1, 1]) mk(rbox(0.13, 0.06, 0.035, 0.02), leather, s * 0.115, -0.01, 0, sw);
  mk(rbox(0.07, 0.12, 0.035, 0.02), leather, 0, -0.1, 0, sw); mk(rbox(0.12, 0.1, 0.07, 0.035), leather, 0, -0.005, 0.012, sw);
  mk(rbox(0.07, 0.035, 0.01, 0.01), stdm("dlogo", { color: "#5b616d", metalness: 0.8, roughness: 0.3 }), 0, -0.005, 0.045, sw);
  for (const s of [-1, 1]) mk(new THREE.PlaneGeometry(0.075, 0.045), glow("dpad", 0.4, 0.8, 1.6), s * 0.105, -0.005, 0.026, sw);
  // column + two stalks (left / right of the column)
  const col = mk(new THREE.CylinderGeometry(0.045, 0.055, 0.28, 12), dark, 0, -0.02, -0.16, sw); col.rotation.x = PI / 2;
  const stalks: Record<string, THREE.Group> = {};
  for (const [k, s] of [["l", -1], ["r", 1]] as [string, number][]) { const pv = new THREE.Group(); pv.position.set(s * 0.05, 0.0, -0.08); sw.add(pv); const arm = mk(new THREE.CylinderGeometry(0.009, 0.012, 0.17, 8), blackGloss, s * 0.085, -0.01, 0, pv); arm.rotation.z = PI / 2 + s * 0.15;
    mk(new THREE.CylinderGeometry(0.016, 0.016, 0.045, 10), dark, s * 0.17, -0.025, 0, pv).rotation.z = PI / 2; stalks[k] = pv; }
  // vents
  const vent = (x: number, y: number, z: number, w: number, h: number) => { mk(rbox(0.03, h, w, 0.01), stdm("dvent", { color: "#0d0e12", roughness: 0.6 }), x, y, z, d);
    for (let k = 1; k < 5; k++) mk(new THREE.BoxGeometry(0.02, 0.006, w * 0.9), stdm("dslat", { color: "#2b2e36" }), x - 0.012, y - h / 2 + (h * k) / 5, z, d);
    mk(new THREE.BoxGeometry(0.012, 0.006, w + 0.012), chromeK, x - 0.016, y + h / 2, z, d); mk(new THREE.BoxGeometry(0.012, 0.006, w + 0.012), chromeK, x - 0.016, y - h / 2, z, d); mk(new THREE.BoxGeometry(0.004, 0.0025, w), blue, x - 0.02, y - h / 2 - 0.009, z, d); };
  vent(dashX0 - 0.02, dashTop - 0.12, -(IW - 0.1), 0.16, 0.06); vent(dashX0 - 0.02, dashTop - 0.12, IW - 0.1, 0.16, 0.06); vent(dashX0 - 0.02, dashTop - 0.12, -0.08, 0.14, 0.06); vent(dashX0 - 0.02, dashTop - 0.12, 0.1, 0.14, 0.06);
  // infotainment + climate
  const tab = new THREE.Group(); tab.position.set(dashX0 + 0.02, dashTop + 0.12, -sgn * 0.06); d.add(tab); mk(rbox(0.025, 0.2, 0.32, 0.015), blackGloss, 0, 0, 0, tab);
  const scr = mk(new THREE.PlaneGeometry(0.3, 0.18), glowCanvasMat("info", 800, 480, (c) => { c.fillStyle = "#0a0e16"; c.fillRect(0, 0, 800, 480); c.fillStyle = "#fff"; c.textAlign = "center"; fit(c, "FM 98.7", 400, 52, 34, 400, LAT, "700");
    const gr = c.createLinearGradient(40, 90, 230, 280); gr.addColorStop(0, "#3a9bff"); gr.addColorStop(1, "#1452b8"); c.fillStyle = gr; c.beginPath(); c.roundRect(40, 90, 190, 190, 16); c.fill(); c.fillStyle = "#fff"; fit(c, "♪", 135, 200, 90, 160, LAT, "700");
    c.textAlign = "left"; c.fillStyle = "#fff"; fit(c, "Geo Radio", 265, 155, 46, 500, LAT, "700"); c.fillStyle = "#9fb3cc"; fit(c, "Left Lane FM 98.7", 265, 205, 32, 500, LAT, "500");
    c.fillStyle = "#2a3446"; c.fillRect(265, 245, 480, 8); c.fillStyle = "#3a9bff"; c.fillRect(265, 245, 210, 8); c.fillStyle = "#141b28"; c.fillRect(0, 390, 800, 90);
    ["HOME", "AUDIO", "MAP", "PHONE"].forEach((t, i) => { c.fillStyle = i === 1 ? "#3a9bff" : "#d6dee9"; c.textAlign = "center"; fit(c, t, 100 + i * 200, 440, 28, 180, LAT, "700"); }); }), -0.0135, 0, 0, tab); scr.rotation.y = -PI / 2; tab.rotation.z = 0.08;
  const clim = mk(new THREE.PlaneGeometry(0.3, 0.075), glowCanvasMat("clim", 640, 160, (c) => { c.fillStyle = "#0e1015"; c.fillRect(0, 0, 640, 160); c.fillStyle = "#cfe6ff"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, "21°", 90, 95, 44, 120, LAT, "700"); fit(c, "21°", 550, 95, 44, 120, LAT, "700"); c.fillStyle = "#8fa6c2"; ["A/C", "MAX", "AUTO", "REAR"].forEach((t, i) => fit(c, t, 200 + i * 80, 40, 22, 76, LAT, "600")); }), dashX0 - 0.033, dashTop - 0.27, 0, d); clim.rotation.y = -PI / 2;
  for (const kz of [-0.09, 0.03, 0.15]) { const kn = mk(new THREE.CylinderGeometry(0.022, 0.024, 0.03, 20), chromeK, dashX0 - 0.05, dashTop - 0.33, kz, d); kn.rotation.z = PI / 2; }
  // headliner, A-pillars, mirror, visors, door cards, seat edge
  const roofTop = S.roofY(eye.x + 0.2);
  mk(new THREE.BoxGeometry(2.2, 0.03, 2 * IW), stdm("dheadL", { color: "#d8d4cc", roughness: 0.95, emissive: new THREE.Color("#4a4740") }), eye.x - 0.3, roofTop - 0.05, 0, d);
  for (const s of [-1, 1]) { const x0 = X1 - 0.08, y0 = beltX(X1) + 0.02, x1 = eye.x + 0.62, y1 = roofTop - 0.06, len = Math.hypot(x1 - x0, y1 - y0); const ap = mk(rbox(len, 0.07, 0.09, 0.02), soft, (x0 + x1) / 2, (y0 + y1) / 2, s * (S.halfW(x0) - 0.2), d); ap.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    const visor = mk(rbox(0.3, 0.025, 0.34, 0.012), head, eye.x + 0.38, roofTop - 0.085, s * (IW - 0.22), d); visor.rotation.z = 0.06; }
  mk(rbox(0.03, 0.07, 0.24, 0.02), blackGloss, eye.x + 0.62, roofTop - 0.15, 0.02, d);
  const seatM = stdm("dseat", { color: "#d9d6cf", roughness: 0.9 });
  mk(rbox(0.5, 0.14, 0.52, 0.06), seatM, eye.x + 0.05, eye.y - 0.72, dz, d); mk(rbox(0.12, 0.18, 0.2, 0.04), dark, eye.x + 0.35, eye.y - 0.62, 0.02, d);
  ud.dash = { ctx, tex: ctexr, state, arrows, stalks };
  return d;
}
export function setDashText(car: THREE.Object3D, msg1: string, msg2?: string) { const D = car.userData.dash; if (!D) return; if (D.state.msg1 === msg1 && (msg2 === undefined || D.state.msg2 === msg2)) return; D.state.msg1 = msg1; if (msg2 !== undefined) D.state.msg2 = msg2; clusterDraw(D.ctx, D.state); D.tex.needsUpdate = true; }
export function setStalk(car: THREE.Object3D, k: number, side: "l" | "r" = "l") { const D = car.userData.dash; if (D) D.stalks[side].rotation.x = -k * 0.35; }
export function setClusterArrow(car: THREE.Object3D, on: boolean, dir: "l" | "r" | "both" = "l") { const D = car.userData.dash; if (!D) return; D.arrows.l.visible = on && dir !== "r"; D.arrows.r.visible = on && dir !== "l"; }

// ================= big vehicles =================
type BigOpts = { color?: string; color2?: string; plate?: string; route?: string; dest?: string; name?: string; lights?: boolean; driver?: string | false };
/** shared builder bits for buses / trucks / rickshaw */
function bigKit(g: THREE.Group, c1: string) {
  const lights: Lightable = { head: [], tail: [], ind: { l: [], r: [] }, beams: [] }, wheels: { pivot: THREE.Group; spin: THREE.Group; front: boolean }[] = [];
  const M = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ink = false, p: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (ink) o.userData.ink = INK; else o.userData.noInk = true; p.add(o); return o; };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0.04, ink = true) => M(rbox(w, h, d, r), m, x, y, z, ink);
  const paint = paintMat(c1), plastic = roleMat("plastic", "", "", false), chrome = roleMat("chrome", "", "", false), glass = glassMat(0.85);
  const decal = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry: number) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); o.position.set(x, y, z); o.rotation.y = ry; o.userData.noInk = true; o.receiveShadow = true; g.add(o); return o; };
  const lamp = (role: "head" | "tail" | "amberL" | "amberR", geo: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0) => { const o = M(geo, role === "head" ? LIGHT.headOff() : role === "tail" ? LIGHT.tailOff() : LIGHT.ambOff(), x, y, z); o.rotation.y = ry; if (role === "head") lights.head.push(o); else if (role === "tail") lights.tail.push(o); else lights.ind[role === "amberL" ? "l" : "r"].push(o); return o; };
  const wheel = (x: number, z: number, R: number, w: number, front: boolean, dual = false, style: "steel" | "black" | string = "steel", liner = true) => {
    const pivot = new THREE.Group(); pivot.position.set(x, R, z); g.add(pivot); const spin = new THREE.Group(); pivot.add(spin); const side = new THREE.Group(); if (z < 0) side.rotation.y = PI; spin.add(side);
    const hw = (dual ? w * 2 : w) / 2, rimR = R * 0.58, prof = [[rimR, -hw * 0.9], [R - 0.05, -hw], [R, -hw * 0.6], [R, hw * 0.6], [R - 0.05, hw], [rimR, hw * 0.9]].map(([r, y]) => new THREE.Vector2(r, y));
    const ty = new THREE.LatheGeometry(prof, 40); ty.rotateX(PI / 2); M(ty, roleMat("rubber", "", "", false), 0, 0, 0, true, side);
    const d = new THREE.CylinderGeometry(rimR, rimR, 0.03, 28); d.rotateX(PI / 2); M(d, style === "steel" ? stdm("bigrim", { color: "#c9ccd1", metalness: 0.6, roughness: 0.3 }) : style === "black" ? stdm("bigrimk", { color: "#1d1e22", metalness: 0.4, roughness: 0.4 }) : stdm("bigrim" + style, { color: style, metalness: 0.2, roughness: 0.35 }), 0, 0, hw * 0.5, false, side);
    const hb = new THREE.CylinderGeometry(rimR * 0.35, rimR * 0.4, 0.08, 16); hb.rotateX(PI / 2); M(hb, chrome, 0, 0, hw * 0.55, false, side);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, n = new THREE.CylinderGeometry(0.018, 0.018, 0.04, 6); n.rotateX(PI / 2); M(n, chrome, Math.cos(a) * rimR * 0.55, Math.sin(a) * rimR * 0.55, hw * 0.55, false, side); }
    if (liner) { const lin = new THREE.CylinderGeometry(R * 1.18, R * 1.18, (dual ? w * 2 : w) + 0.2, 20, 1, true, PI / 2, PI); lin.rotateX(PI / 2); M(lin, roleMat("liner", "", "", false), x, R, z, false); }
    wheels.push({ pivot, spin, front });
  };
  return { lights, wheels, M, box, paint, plastic, chrome, glass, decal, lamp, wheel };
}
const finishBig = (g: THREE.Group, k: ReturnType<typeof bigKit>, len: number, w: number, wr: number, extra: Record<string, unknown>, beamX: number, beamY: number, beamZ: number[], lightsOn?: boolean) => {
  headBeams(g, beamX, beamY, beamZ, k.lights); contactShadow(g, len, w);
  g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && m.transparent && !m.depthWrite) o.renderOrder = Math.max(o.renderOrder, 1); });
  g.userData = { len: len / 2, width: w / 2, wheelR: wr, lights: k.lights, wheels: k.wheels, doors: {}, wipers: [], ...extra };
  if (lightsOn) setLights(g, true); return g;
};

/** side ad panel 5.6 x 0.42 m -> 1600 x 120 canvas (same aspect, so the type is not squashed) */
const adTex = () => ctex("bus_ad2", 1600, 120, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 1600, 120); c.fillStyle = "#1d5fbf"; c.fillRect(0, 0, 640, 120); c.strokeStyle = "#0b2a66"; c.lineWidth = 6; c.strokeRect(3, 3, 1594, 114);
  c.textBaseline = "middle"; c.textAlign = "center"; c.fillStyle = "#ffffff"; fit(c, "TheGeocist", 320, 62, 92, 580, LAT, "900"); c.fillStyle = "#d6141e"; fit(c, "SUBSCRIBE FOR MORE MAPS", 1120, 62, 64, 900, LAT, "900"); });
const rearAdTex = () => ctex("bus_rear_ad", 680, 180, (c) => { c.fillStyle = "#d6141e"; c.fillRect(0, 0, 680, 180); c.strokeStyle = "#fff"; c.lineWidth = 8; c.strokeRect(8, 8, 664, 164); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, "TheGeocist", 340, 76, 96, 600, LAT, "900"); fit(c, "SUBSCRIBE", 340, 140, 40, 400, LAT, "800"); });
/** London double-decker, 10.2 x 2.5 x 4.35 m. The body is a lofted shell: rounded plan corners (r 0.34), a rounded roof edge (r 0.42),
 *  a gently bowed front with a raked lower windscreen and a separate upper-deck front window, wheel arches cut into the side walls
 *  with dark wheel wells and the tyres inside them. Glazing, blind, grille and ads are conformal patches on the shell. Behind the
 *  wraparound windscreen there is a real driver's cab (seat, wheel, dash, ceiling) so the automatic driver card reads through the glass. */
export function doubleDecker(opts: BigOpts = {}) {
  const g = new THREE.Group(); g.name = "doubleDecker"; const c1 = opts.color ?? "#d6141e", k = bigKit(g, c1);
  const L = 10.2, W = 2.5, H = 4.35, x0 = -L / 2, x1 = L / 2, by = 0.3, rc = 0.34, rT = 0.42, hz0 = W / 2, bow = 0.07;
  const axF = 2.6, axR = -3.0, R = 0.52, AR = 0.68;
  const XF: P2[] = [[0, x1], [1.0, x1], [2.4, x1 - 0.1], [2.72, x1 - 0.1], [3.9, x1 - 0.2], [9, x1 - 0.2]];
  const lin = (y: number) => { for (let i = 1; i < XF.length; i++) if (y <= XF[i][0]) { const [a, va] = XF[i - 1], [b, vb] = XF[i]; return va + ((vb - va) * (y - a)) / (b - a); } return x1 - 0.2; };
  const inset = (y: number) => { const t = (y - (H - rT)) / rT; return t <= 0 ? 0 : rT * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, t) ** 2))); };
  const xmaxAt = (y: number) => lin(y) - inset(y);
  const nF = 16, nC = 8, nS = 100, N = 2 * nF + 2 * nS + 4 * nC;
  type RP = { x: number; z: number; nx: number; nz: number; seg: string };
  const ringPt = (y: number, i: number): RP => {
    const d = inset(y), xmax = lin(y) - d, xmin = x0 + d, hz = hz0 - d, r = Math.max(0.06, rc - d), zc = hz - r, bw = 1 - d / rT;
    const corner = (cx: number, cz: number, a: number): RP => ({ x: cx + r * Math.cos(a), z: cz + r * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a), seg: "C" });
    const sx = (t: number) => Math.min(xmax - r, Math.max(xmin + r, x1 - rc + (x0 + rc - (x1 - rc)) * t));
    let q = i;
    if (q < nF) { const z = -zc + (2 * zc * q) / nF; return { x: xmax + bow * bw * (1 - (z / zc) ** 2), z, nx: 1, nz: 0, seg: "F" }; } q -= nF;
    if (q < nC) return corner(xmax - r, zc, ((q / nC) * PI) / 2); q -= nC;
    if (q < nS) return { x: sx(q / nS), z: hz, nx: 0, nz: 1, seg: "R" }; q -= nS;
    if (q < nC) return corner(xmin + r, zc, PI / 2 + ((q / nC) * PI) / 2); q -= nC;
    if (q < nF) { const z = zc - (2 * zc * q) / nF; return { x: xmin - 0.4 * bow * bw * (1 - (z / zc) ** 2), z, nx: -1, nz: 0, seg: "B" }; } q -= nF;
    if (q < nC) return corner(xmin + r, -zc, PI + ((q / nC) * PI) / 2); q -= nC;
    if (q < nS) return { x: sx(1 - q / nS), z: -hz, nx: 0, nz: -1, seg: "L" }; q -= nS;
    return corner(xmax - r, -zc, 1.5 * PI + ((q / nC) * PI) / 2);
  };
  const archY = (x: number) => { let y = -1; for (const ax of [axF, axR]) { const dx = x - ax; if (Math.abs(dx) < AR) y = Math.max(y, R + Math.sqrt(AR * AR - dx * dx)); } return y; };
  const wsSel = (p: RP, y: number) => p.x > xmaxAt(y) - 0.2 && p.seg !== "B";
  const cabSel = (p: RP) => p.seg === "R" && p.x > x1 - 1.35 && p.x < x1 - 0.45, doorSel = (p: RP) => p.seg === "L" && p.x > 3.75 && p.x < 4.9;
  const OPEN: { y0: number; y1: number; sel: (p: RP, y: number) => boolean }[] = [{ y0: 1.15, y1: 2.35, sel: wsSel }, { y0: 1.25, y1: 2.3, sel: cabSel }, { y0: 1.25, y1: 2.3, sel: doorSel }];
  // ---- shell
  const ys = [by, 0.45, 0.6, 0.8, 1.0, 1.15, 1.25, 1.6, 1.95, 2.3, 2.35, 2.4, 2.62, 2.72, 3.0, 3.4, 3.9];
  for (let j = 0; j <= 8; j++) ys.push(H - rT + rT * Math.sin(((j / 8) * PI) / 2));
  ys.sort((a, b) => a - b);
  const pos: number[] = [];
  for (const y of ys) for (let i = 0; i < N; i++) { const p = ringPt(y, i); pos.push(p.x, (p.seg === "R" || p.seg === "L") && y < 1.3 ? Math.max(y, archY(p.x)) : y, p.z); }
  const grp: number[][] = [[], [], []];
  for (let r = 0; r < ys.length - 1; r++) { const yq = (ys[r] + ys[r + 1]) / 2;
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, p = ringPt(yq, i), q = ringPt(yq, j);
      if (OPEN.some((o) => yq > o.y0 && yq < o.y1 && o.sel(p, yq) && o.sel(q, yq))) continue;
      const a = r * N + i, b = r * N + j, c = (r + 1) * N + j, d = (r + 1) * N + i;
      grp[yq < 0.6 ? 1 : yq > 2.62 && yq < 2.72 && p.seg !== "F" ? 2 : 0].push(a, d, c, a, c, b); } }
  { const top = ys.length - 1, ci = pos.length / 3; pos.push((x0 + xmaxAt(H)) / 2, H, 0); for (let i = 0; i < N; i++) grp[0].push(ci, top * N + ((i + 1) % N), top * N + i); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const all: number[] = []; grp.forEach((l, m) => { sg.addGroup(all.length, l.length, m); for (const v of l) all.push(v); }); sg.setIndex(all); sg.computeVertexNormals();
  const paintDS = phys("paintDS" + c1, { color: c1, roughness: 0.3, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1.45, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(sg, [paintDS, k.plastic, paintMat("#efe6cf")]); shell.castShadow = shell.receiveShadow = true; shell.userData.ink = 0.0018; g.add(shell);
  // ---- conformal patches (glazing, blind, grille, ads): a grid over the shell between yA..yB on the run of ring points sel() picks
  const patch = (yA: number, yB: number, sel: (p: RP, y: number) => boolean, mat: THREE.Material, off = 0.012, rows = 3, uLen = 0) => {
    const ym = (yA + yB) / 2, ok = (i: number) => sel(ringPt(ym, i), ym), idx: number[] = [];
    let s = 0; while (s < N && ok(s)) s++;
    for (let j = 1; j <= N; j++) { const i = (s + j) % N; if (ok(i)) idx.push(i); else if (idx.length) break; }
    const cols = idx.length; if (cols < 2) return null;
    const acc = [0]; for (let c = 1; c < cols; c++) { const a = ringPt(ym, idx[c - 1]), b = ringPt(ym, idx[c]); acc.push(acc[c - 1] + Math.hypot(b.x - a.x, b.z - a.z)); }
    const tot = acc[cols - 1], P: number[] = [], U: number[] = [], I: number[] = [];
    for (let r = 0; r <= rows; r++) { const y = yA + ((yB - yA) * r) / rows; for (let c = 0; c < cols; c++) { const p = ringPt(y, idx[c]); P.push(p.x + p.nx * off, y, p.z + p.nz * off); U.push(uLen ? (tot - acc[c]) / uLen : 1 - acc[c] / tot, r / rows); } }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) { const a = r * cols + c, b = a + 1, cc = a + cols + 1, d = a + cols; I.push(a, d, cc, a, cc, b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, mat); o.userData.noInk = true; o.receiveShadow = true; g.add(o); return o;
  };
  // window textures: black rubber surround, rounded panes, seat backs and a few passengers
  const paneTex = (lit: boolean) => { const t = ctex("dd_panes" + lit, 1024, 256, (c) => {
    c.fillStyle = "#0a0b0d"; c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 4; i++) { const x = i * 256 + 10, w = 236, y = 12, h = 232;
      c.save(); c.beginPath(); c.roundRect(x, y, w, h, 24); c.clip();
      const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, lit ? "#fff3cf" : "#34465c"); gr.addColorStop(1, lit ? "#e9c98c" : "#0e151f"); c.fillStyle = gr; c.fillRect(x, y, w, h);
      c.fillStyle = lit ? "#b8252e" : "#45191e"; c.beginPath(); c.roundRect(x + 28, 158, 76, 100, 14); c.roundRect(x + 134, 158, 76, 100, 14); c.fill();
      if (i !== 1) { const hx = x + (i === 3 ? 172 : 66); c.fillStyle = lit ? "#4a3a2e" : "#151314"; c.beginPath(); c.arc(hx, 128, 27, 0, 7); c.fill(); c.beginPath(); c.roundRect(hx - 34, 152, 68, 110, 22); c.fill(); }
      c.fillStyle = lit ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.17)"; c.beginPath(); c.moveTo(x + 40, y); c.lineTo(x + 96, y); c.lineTo(x + 26, y + h); c.lineTo(x - 30, y + h); c.closePath(); c.fill();
      c.restore(); } }); t.wrapS = THREE.RepeatWrapping; return t; };
  const pairTex = (lit: boolean) => ctex("dd_pair" + lit, 512, 256, (c) => { c.fillStyle = "#0a0b0d"; c.fillRect(0, 0, 512, 256);
    for (const x of [10, 262]) { c.save(); c.beginPath(); c.roundRect(x, 10, 240, 236, 28); c.clip(); const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, lit ? "#fff3cf" : "#3a4e66"); gr.addColorStop(1, lit ? "#e9c98c" : "#101823"); c.fillStyle = gr; c.fillRect(x, 10, 240, 236);
      c.fillStyle = lit ? "#b8252e" : "#45191e"; c.beginPath(); c.roundRect(x + 30, 170, 180, 90, 16); c.fill(); c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(x + 28, 10, 30, 236); c.restore(); } });
  const winOff = new THREE.MeshStandardMaterial({ map: paneTex(false), roughness: 0.1, metalness: 0.3, envMapIntensity: 1.5 }), winOn = new THREE.MeshBasicMaterial({ map: paneTex(true) });
  const pairOff = new THREE.MeshStandardMaterial({ map: pairTex(false), roughness: 0.1, metalness: 0.3, envMapIntensity: 1.5 }), pairOn = new THREE.MeshBasicMaterial({ map: pairTex(true) });
  for (const m of [winOff, winOn, pairOff, pairOn]) m.userData.noInk = true;
  const wins: [THREE.Mesh, THREE.Material, THREE.Material][] = [];
  const band = (yA: number, yB: number, sel: (p: RP, y: number) => boolean, pair = false) => { const o = patch(yA, yB, sel, pair ? pairOff : winOff, 0.012, pair ? 3 : 1, pair ? 0 : 4.6); if (o) wins.push([o, pair ? pairOff : winOff, pair ? pairOn : winOn]); };
  band(1.12, 2.12, (p) => p.seg === "R" && p.x > x0 + 0.45 && p.x < x1 - 1.5);
  band(1.12, 2.12, (p) => p.seg === "L" && p.x > x0 + 1.35 && p.x < -0.42);
  band(1.12, 2.12, (p) => p.seg === "L" && p.x > 0.82 && p.x < 3.62);
  band(2.8, 3.76, (p) => p.seg === "R" && p.x > x0 + 0.45 && p.x < x1 - 0.5);
  band(2.8, 3.76, (p) => p.seg === "L" && p.x > x0 + 1.35 && p.x < x1 - 0.5);
  band(2.8, 3.86, wsSel, true);                                                                        // upper-deck front window (wraps the corners)
  band(2.95, 3.7, (p) => p.seg === "B" && Math.abs(p.z) < 0.82, true);                                  // rear upper window
  // rear-corner staircase window (nearside, both decks)
  const stairT = ctex("dd_stair", 256, 512, (c) => { c.fillStyle = "#0a0b0d"; c.fillRect(0, 0, 256, 512); c.save(); c.beginPath(); c.roundRect(10, 10, 236, 492, 26); c.clip();
    const gr = c.createLinearGradient(0, 0, 256, 512); gr.addColorStop(0, "#3a4e66"); gr.addColorStop(1, "#0e151f"); c.fillStyle = gr; c.fillRect(0, 0, 256, 512);
    c.strokeStyle = "#8d96a3"; c.lineWidth = 10; c.beginPath(); c.moveTo(-10, 470); c.lineTo(270, 60); c.stroke(); c.strokeStyle = "#f2c400"; c.lineWidth = 6; c.beginPath(); c.moveTo(-10, 420); c.lineTo(270, 10); c.stroke();
    c.fillStyle = "#0a0b0d"; c.fillRect(0, 236, 256, 26); c.fillStyle = "rgba(255,255,255,0.15)"; c.fillRect(30, 0, 26, 512); c.restore(); });
  patch(1.12, 3.76, (p) => (p.seg === "L" && p.x < x0 + 1.25) || (p.seg === "C" && p.x < x0 + 0.5 && p.z < 0), cm("ddStair", () => stdm("ddStairM", { map: stairT, roughness: 0.1, metalness: 0.3 })), 0.012, 2);
  // windscreen + driver's side window + glazed entrance door: see-through glass over real openings, black rubber frames
  const frameT = (key: string, bx: number, byy: number) => ctex("dd_frame" + key, 512, 256, (c) => { c.clearRect(0, 0, 512, 256); c.fillStyle = "#0b0b0d"; c.fillRect(0, 0, 512, 256); c.clearRect(bx, byy, 512 - 2 * bx, 256 - 2 * byy); });
  const frameM = (key: string, bx: number, byy: number) => cm("ddFrame" + key, () => { const m = new THREE.MeshStandardMaterial({ map: frameT(key, bx, byy), alphaTest: 0.5, roughness: 0.5 }); m.userData.noInk = true; return m; });
  const glassDS = glassMat(0.38, true);
  for (const [yA, yB, sel, fk, fb] of [[1.15, 2.35, wsSel, "ws", 12], [1.25, 2.3, cabSel, "cab", 22]] as [number, number, (p: RP, y: number) => boolean, string, number][]) {
    const gl = patch(yA, yB, sel, glassDS, 0.006, 3); if (gl) gl.renderOrder = 1; patch(yA, yB, sel, frameM(fk, fb, 14), 0.014, 3); }
  const doorT = (front: boolean) => ctex("dd_door" + front, 256, 512, (c) => { c.clearRect(0, 0, 256, 512);
    c.fillStyle = front ? "rgba(14,20,28,0.32)" : "#0e141c"; c.fillRect(0, 0, 256, 258); c.fillStyle = "#0e141c"; c.fillRect(0, 258, 256, 254);
    c.fillStyle = "#16171a"; c.fillRect(0, 0, 256, 12); c.fillRect(0, 500, 256, 12); c.fillRect(0, 0, 12, 512); c.fillRect(244, 0, 12, 512); c.fillRect(122, 0, 12, 512);
    c.fillStyle = "#f2c400"; c.fillRect(12, 250, 110, 10); c.fillRect(134, 250, 110, 10); c.fillStyle = "rgba(255,255,255,0.16)"; c.fillRect(30, 20, 24, 470); c.fillRect(150, 20, 24, 470); });
  const dF = patch(0.34, 2.3, doorSel, cm("ddDoorF", () => { const m = new THREE.MeshStandardMaterial({ map: doorT(true), transparent: true, depthWrite: false, roughness: 0.2, metalness: 0.3 }); m.userData.noInk = true; return m; }), 0.012, 2); if (dF) dF.renderOrder = 1;
  patch(0.34, 2.3, (p) => p.seg === "L" && p.x > -0.35 && p.x < 0.75, cm("ddDoorR", () => stdm("ddDoorRM", { map: doorT(false), roughness: 0.2, metalness: 0.3 })), 0.012, 2);
  // destination blind (front + nearside), grille, ads
  const blindTex = (lit: boolean) => ctex("bus_blind" + lit + (opts.route ?? "58") + (opts.dest ?? "TheGeocist"), 512, 96, (c) => { c.fillStyle = "#050505"; c.fillRect(0, 0, 512, 96); c.fillStyle = lit ? "#ffd23a" : "#e8c450"; c.textBaseline = "middle"; c.textAlign = "left"; fit(c, opts.route ?? "58", 18, 50, 70, 100, LAT, "900"); fit(c, opts.dest ?? "TheGeocist", 130, 50, 56, 370, LAT, "800"); });
  const blindOff = new THREE.MeshStandardMaterial({ map: blindTex(false), roughness: 0.3 }), blindOn = new THREE.MeshBasicMaterial({ map: blindTex(true), color: new THREE.Color(1.5, 1.5, 1.5) }); blindOff.userData.noInk = blindOn.userData.noInk = true;
  const blind = patch(2.43, 2.7, (p) => p.seg === "F" && Math.abs(p.z) < 0.8, blindOff, 0.012, 1)!, blindSide = k.decal(1.1, 0.21, blindOff, 4.3, 2.47, -(W / 2 + 0.012), PI);
  patch(0.7, 1.04, (p) => p.seg === "F" && Math.abs(p.z) < 0.52, cm("busGrille", () => stdm("busGrilleM", { color: "#ffffff", map: grilleTex() })), 0.012, 1);
  for (const s of [-1, 1]) k.decal(5.6, 0.42, cm("busAd", () => new THREE.MeshStandardMaterial({ map: adTex(), roughness: 0.5 })), -1.0, 2.36, s * (W / 2 + 0.006), s > 0 ? 0 : PI);
  patch(1.95, 2.45, (p) => p.seg === "B" && Math.abs(p.z) < 0.8, cm("busRearAd", () => new THREE.MeshStandardMaterial({ map: rearAdTex(), roughness: 0.5 })), 0.012, 1);
  patch(0.72, 1.42, (p) => p.seg === "B" && Math.abs(p.z) < 0.6, cm("busEng", () => stdm("busEngM", { color: "#bbbbbb", map: grilleTex() })), 0.012, 1);
  // wipers, bumpers, plates, lamps, mirrors on stalks
  for (const s of [-1, 1]) { const w = k.box(0.02, 0.72, 0.03, k.plastic, x1 + 0.04, 1.55, s * 0.42, 0.008, false); w.rotation.z = 0.07; }
  k.box(0.22, 0.34, W - 0.12, k.plastic, x1 + 0.03, 0.47, 0, 0.07); k.box(0.18, 0.3, W - 0.12, k.plastic, x0 - 0.0, 0.45, 0, 0.07);
  for (const [px, ry, rear, py] of [[x1 + 0.145, PI / 2, false, 0.47], [x0 - 0.04, -PI / 2, true, 0.76]] as [number, number, boolean, number][]) k.decal(0.52, 0.111, cm("busPlate" + rear, () => new THREE.MeshStandardMaterial({ map: plateTex("uk", opts.plate ?? "LT61 GEO", rear, false), roughness: 0.45 })), px, py, 0, ry);
  for (const s of [-1, 1]) { const zL = s * 0.74, xb = x1 + bow * (1 - (0.74 / (hz0 - rc)) ** 2);
    k.box(0.04, 0.24, 0.36, k.chrome, xb + 0.005, 0.86, zL, 0.05, false); k.lamp("head", rbox(0.05, 0.18, 0.3, 0.05), xb + 0.025, 0.86, zL);
    const a = 0.5; k.lamp(s < 0 ? "amberL" : "amberR", rbox(0.04, 0.1, 0.16, 0.03), x1 - rc + (rc + 0.015) * Math.cos(a), 0.86, s * (hz0 - rc + (rc + 0.015) * Math.sin(a)), -s * a);
    k.lamp("tail", rbox(0.05, 0.42, 0.16, 0.04), x0 - 0.03, 1.15, s * 0.8); k.lamp(s < 0 ? "amberL" : "amberR", rbox(0.05, 0.14, 0.16, 0.03), x0 - 0.03, 0.78, s * 0.8);
    const pts = [v3(x1 - 0.3, 2.5, s * 1.18), v3(x1 + 0.15, 2.62, s * 1.32), v3(x1 + 0.42, 2.45, s * 1.4)]; k.M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.025, 6), k.plastic, 0, 0, 0);
    k.box(0.08, 0.46, 0.26, k.plastic, x1 + 0.45, 2.2, s * 1.4, 0.05); }
  // wheel wells, under-tray, wheels (red hubs) inside the arches, mudflaps
  const wellM = roleMat("liner", "", "", false), under = roleMat("under", "", "", false);
  for (const ax of [axF, axR]) for (const s of [-1, 1]) { const cy = new THREE.CylinderGeometry(AR - 0.012, AR - 0.012, 0.8, 24, 1, true, PI / 2, PI); cy.rotateX(PI / 2); k.M(cy, wellM, ax, R, s * (W / 2 - 0.41)); k.M(new THREE.CircleGeometry(AR - 0.012, 24, 0, PI), wellM, ax, R, s * (W / 2 - 0.81));
    k.box(0.03, 0.66, 0.42, k.plastic, ax - AR + 0.07, 0.45, s * (W / 2 - 0.22), 0.01, false); }
  for (const [a, b] of [[x0 + 0.15, axR - AR], [axR + AR, axF - AR], [axF + AR, x1 - 0.15]]) k.box(b - a, 0.04, W - 0.12, under, (a + b) / 2, by + 0.03, 0, 0.01, false);
  for (const s of [-1, 1]) { k.wheel(axF, s * (W / 2 - 0.22), R, 0.3, true, false, "#c8101e", false); k.wheel(axR, s * (W / 2 - 0.36), R, 0.3, false, true, "#c8101e", false); }
  // driver's cab: bulkhead, floor, ceiling (= underside of the upper deck), dash, seat, flat bus steering wheel
  const cabX = 3.62, dark = stdm("ddCab", { color: "#2b2d33", roughness: 0.9 }), ceil = stdm("ddCeil", { color: "#d8d4cc", roughness: 0.95, emissive: new THREE.Color("#4a4740") }), seatM = stdm("ddSeat", { color: "#27324d", roughness: 0.7 });
  k.box(0.04, 2.1, W - 0.1, dark, cabX, 1.35, 0, 0.01, false); k.box(x1 - 0.1 - cabX, 0.04, W - 0.5, dark, (cabX + x1 - 0.1) / 2, 1.2, 0, 0.01, false);
  k.box(x1 - 0.2 - cabX, 0.04, W - 0.5, ceil, (cabX + x1 - 0.2) / 2, 2.4, 0, 0.01, false); k.box(0.32, 0.3, W - 0.4, k.plastic, x1 - 0.24, 1.36, 0, 0.06, false);
  k.box(0.46, 0.14, 0.5, seatM, 4.3, 1.48, 0.62, 0.05, false); k.box(0.1, 0.64, 0.5, seatM, 4.04, 1.86, 0.62, 0.05, false);
  { const sw = new THREE.TorusGeometry(0.22, 0.024, 8, 28); sw.rotateX(PI / 2); sw.rotateZ(0.5); k.M(sw, k.plastic, 4.7, 1.8, 0.62); const col = new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8); col.rotateZ(0.5); k.M(col, k.plastic, 4.84, 1.62, 0.62); }
  return finishBig(g, k, L, W, R, { kind: "doubleDecker", driver: opts.driver, driverSeat: v3(4.3, 1.55, 0.62), passengerSeat: v3(3.0, 1.45, -0.7), eye: v3(4.25, 2.17, 0.62), beltY: 1.25, roofTop: 2.38,
    onLights: (on: boolean) => { for (const [m, off, onM] of wins) m.material = on ? onM : off; blind.material = blindSide.material = on ? blindOn : blindOff; } }, x1 + 0.1, 0.86, [-0.74, 0.74], opts.lights);
}

/** Bajaj-style auto-rickshaw, 2.65 x 1.32 x 1.76 m: green body, yellow canvas hood (rounded-top arch, drops vertically at the back,
 *  front edge on the windshield frame), open sides, narrow nose with one headlamp over the single front wheel. */
export function rickshaw(opts: BigOpts = {}) {
  const g = new THREE.Group(); g.name = "rickshaw"; const k = bigKit(g, opts.color ?? "#1a9a3e");
  const hoodC = opts.color2 ?? "#f7c600", black = roleMat("plastic", "", "", false), vinyl = stdm("rvinyl", { color: "#1a1a1e", roughness: 0.5 });
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => { const d = b.clone().sub(a), o = k.M(new THREE.CylinderGeometry(r, r, d.length(), 8), m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); return o; };
  // ---- hood: cross-section (inverted U with short side valances) swept along the side profile
  const fx = 0.8, rx = -1.18, rr = 0.3, yb = 0.98, prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(fx + (rx + rr - fx) * t, 1.72 + 0.04 * t)); }
  for (let i = 1; i <= 8; i++) { const a = ((i / 8) * PI) / 2; prof.push(new THREE.Vector2(rx + rr - rr * Math.sin(a), 1.76 - rr + rr * Math.cos(a))); }
  for (let i = 1; i <= 6; i++) prof.push(new THREE.Vector2(rx, 1.76 - rr - (1.76 - rr - yb) * (i / 6)));
  const hw = 0.66, cr = 0.2, drop = 0.26, cs: [number, number][] = [[-hw, drop]];
  for (let i = 0; i <= 6; i++) { const a = ((i / 6) * PI) / 2; cs.push([-hw + cr - cr * Math.cos(a), cr - cr * Math.sin(a)]); }
  for (let i = 0; i <= 6; i++) { const a = ((i / 6) * PI) / 2; cs.push([hw - cr + cr * Math.sin(a), cr - cr * Math.cos(a)]); }
  cs.push([hw, drop]);
  const HP: number[] = [], HI: number[] = [], nP = prof.length, nCS = cs.length;
  for (let i = 0; i < nP; i++) { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(nP - 1, i + 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty), nx = -ty / l, ny = tx / l;
    for (const [z, d] of cs) HP.push(prof[i].x + nx * d, prof[i].y + ny * d, z); }
  for (let i = 0; i < nP - 1; i++) for (let j = 0; j < nCS - 1; j++) { const a = i * nCS + j, b = a + 1, c = a + nCS + 1, d = a + nCS; HI.push(a, b, c, a, c, d); }
  let hood = new THREE.BufferGeometry(); hood.setAttribute("position", new THREE.Float32BufferAttribute(HP, 3)); hood.setIndex(HI); hood.computeVertexNormals();
  { const mid = 3 * nCS + (nCS >> 1); if (hood.attributes.normal.getY(mid) < 0) { for (let t = 0; t < HI.length; t += 3) { const s = HI[t + 1]; HI[t + 1] = HI[t + 2]; HI[t + 2] = s; } hood = new THREE.BufferGeometry(); hood.setAttribute("position", new THREE.Float32BufferAttribute(HP, 3)); hood.setIndex(HI); hood.computeVertexNormals(); } }
  k.M(hood, paintMat(hoodC), 0, 0, 0, true); k.M(hood, stdm("rkHoodIn", { color: "#2b2b2b", roughness: 1, side: THREE.BackSide }), 0, 0, 0);
  k.M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cs.map(([z, d]) => v3(fx + 0.01, 1.72 - d, z))), 24, 0.022, 6), black, 0, 0, 0);   // hood front rim
  k.decal(0.62, 0.2, glassMat(0.7), rx - 0.006, 1.36, 0, -PI / 2);
  k.decal(0.8, 0.14, cm("rkHorn", () => new THREE.MeshStandardMaterial({ map: ctex("rk_horn", 512, 96, (c) => { c.fillStyle = "#f7c600"; c.fillRect(0, 0, 512, 96); c.fillStyle = "#c4161c"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, "HORN PLEASE", 256, 50, 64, 480, LAT, "900"); }), roughness: 0.6 })), rx - 0.006, 1.12, 0, -PI / 2);
  // ---- body: floor pan, narrow nose widening to the dash, rear body over the engine, rear mudguards
  k.box(1.9, 0.035, 1.0, k.paint, -0.22, 0.4, 0, 0.012);
  const cowl = new THREE.CylinderGeometry(0.52, 0.2, 0.66, 28, 1); cowl.scale(0.34, 1, 1); k.M(cowl, k.paint, 0.8, 0.76, 0, true).rotation.z = 0.12;
  k.box(0.36, 0.5, 0.9, k.paint, -1.02, 0.67, 0, 0.08); k.box(0.46, 0.34, 0.98, stdm("rkBase", { color: "#2b2d31", roughness: 0.8 }), -0.68, 0.59, 0, 0.03, false);
  for (const s of [-1, 1]) { const mg = new THREE.CylinderGeometry(0.27, 0.27, 0.16, 18, 1, true, PI / 2, PI); mg.rotateX(PI / 2); k.M(mg, phys("fender" + (opts.color ?? "#1a9a3e"), { color: opts.color ?? "#1a9a3e", roughness: 0.3, metalness: 0.12, clearcoat: 1, side: THREE.DoubleSide }), -0.82, 0.21, s * 0.6);
    k.box(0.3, 0.04, 0.14, k.paint, -0.82, 0.47, s * 0.5, 0.01, false); }
  // headlamp, indicators, front wheel + fork + mudguard
  const hl = new THREE.CylinderGeometry(0.075, 0.075, 0.07, 20); hl.rotateZ(PI / 2); k.M(hl, k.chrome, 0.94, 0.98, 0); const lens = new THREE.CircleGeometry(0.062, 20); lens.rotateY(PI / 2); k.lamp("head", lens, 0.977, 0.98, 0);
  for (const s of [-1, 1]) k.lamp(s < 0 ? "amberL" : "amberR", rbox(0.06, 0.05, 0.05, 0.015), 0.82, 1.0, s * 0.47);
  const mg = new THREE.CylinderGeometry(0.25, 0.25, 0.14, 18, 1, true, PI / 2, PI); mg.rotateX(PI / 2); k.M(mg, stdm("rkGuard", { color: "#16171a", roughness: 0.6, side: THREE.DoubleSide }), 0.88, 0.21, 0);
  for (const s of [-1, 1]) rod(v3(0.88, 0.21, s * 0.08), v3(0.8, 0.5, s * 0.08), 0.016, k.chrome);
  // windshield + frame, front hood supports
  k.decal(0.9, 0.6, glassMat(0.35, true), 0.8, 1.41, 0, PI / 2).renderOrder = 1;
  for (const s of [-1, 1]) { rod(v3(0.8, 1.09, s * 0.46), v3(0.8, 1.72, s * 0.46), 0.016, black); rod(v3(0.7, 0.42, s * 0.6), v3(0.8, 1.46, s * 0.645), 0.018, black); }
  // seats, handlebar
  const pad = cm("rkPad", () => new THREE.MeshStandardMaterial({ map: ctex("rk_pad", 256, 256, (c) => { c.fillStyle = "#24272e"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#3a3e48"; c.lineWidth = 4;
    for (let i = 32; i < 256; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); } c.fillStyle = "#111318"; for (let x = 32; x < 256; x += 64) for (let y = 32; y < 256; y += 64) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } }), roughness: 0.5, emissive: new THREE.Color("#15171b") }));
  k.box(0.4, 0.08, 0.56, pad, 0.3, 0.78, 0, 0.035); for (const s of [-1, 1]) rod(v3(0.3, 0.42, s * 0.2), v3(0.3, 0.74, s * 0.2), 0.018, black); k.box(0.06, 0.22, 0.5, pad, 0.11, 0.95, 0, 0.03);   // driver: low bench on legs
  k.box(0.52, 0.14, 1.12, pad, -0.7, 0.83, 0, 0.06); k.box(0.12, 0.5, 1.12, pad, -1.07, 1.18, 0, 0.05).rotation.z = 0.12;                                    // padded passenger bench
  k.M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0.6, 1.14, -0.32), v3(0.66, 1.18, 0), v3(0.6, 1.14, 0.32)]), 12, 0.014, 6), k.chrome, 0, 0, 0);
  for (const s of [-1, 1]) k.M(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8), black, 0.6, 1.14, s * 0.36).rotation.x = PI / 2;
  rod(v3(0.74, 0.98, 0), v3(0.66, 1.17, 0), 0.02, black);
  // tail lights, plate, tassels
  for (const s of [-1, 1]) k.lamp("tail", rbox(0.04, 0.08, 0.1, 0.02), -1.225, 0.75, s * 0.34);
  k.decal(0.34, 0.09, cm("rkPlate", () => new THREE.MeshStandardMaterial({ map: plateTex("in", opts.plate ?? "DL 1R 4321", true, false), roughness: 0.5 })), -1.215, 0.55, 0, -PI / 2);
  const tc = ["#ff2d55", "#ffd21a", "#2d9cff", "#ff8a00", "#b84cff"]; for (let i = 0; i < 7; i++) k.M(new THREE.ConeGeometry(0.022, 0.07, 8), stdm("tas" + (i % 5), { color: tc[i % 5] }), 0.83, 1.67, -0.42 + i * 0.14).rotation.x = PI;
  k.wheel(0.88, 0, 0.21, 0.11, true, false, "black"); for (const s of [-1, 1]) k.wheel(-0.82, s * 0.6, 0.21, 0.11, false, false, "black");
  return finishBig(g, k, 2.65, 1.32, 0.21, { kind: "rickshaw", driver: opts.driver, driverSeat: v3(0.28, 0.82, 0), passengerSeat: v3(-0.72, 0.9, 0), eye: v3(0.24, 1.46, 0), beltY: 1.09, roofTop: 1.7 }, 0.98, 0.98, [0], opts.lights);
}

const decoPaint = (key: string, w: number, h: number, base: string, text?: string, sub?: string) => ctex("deco_" + key, w, h, (c, r) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h); const cols = ["#e8112d", "#ffd21a", "#0a8f3c", "#1d5fbf", "#ff7a00", "#ffffff", "#b5179e"];
  for (let i = 0; i < 6; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(0, i * 10, w, 6); c.fillRect(0, h - 10 - i * 10, w, 6); }
  for (let x = 0; x < w; x += 40) { c.fillStyle = cols[(x / 40) % cols.length]; c.beginPath(); c.moveTo(x, 64); c.lineTo(x + 20, 90); c.lineTo(x + 40, 64); c.fill(); c.beginPath(); c.moveTo(x, h - 64); c.lineTo(x + 20, h - 90); c.lineTo(x + 40, h - 64); c.fill(); }
  for (let i = 0; i < (text ? 6 : 14); i++) { const x = 60 + r() * (w - 120), y = 120 + r() * (h - 240), R = 18 + r() * 30; for (let p = 0; p < 6; p++) { c.fillStyle = cols[(i + p) % cols.length]; c.beginPath(); c.ellipse(x + Math.cos((p / 6) * PI * 2) * R * 0.6, y + Math.sin((p / 6) * PI * 2) * R * 0.6, R * 0.5, R * 0.3, (p / 6) * PI * 2, 0, 7); c.fill(); } c.fillStyle = "#ffd21a"; c.beginPath(); c.arc(x, y, R * 0.3, 0, 7); c.fill(); }
  if (text) { c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 14; c.strokeStyle = "#111"; c.font = `900 ${Math.round(h * 0.2)}px ${LAT}`; c.strokeText(text, w / 2, h * 0.42); c.fillStyle = "#ffffff"; fit(c, text, w / 2, h * 0.42, Math.round(h * 0.2), w * 0.9, LAT, "900");
    if (sub) { c.fillStyle = "#111"; fit(c, sub, w / 2, h * 0.66, Math.round(h * 0.09), w * 0.8, LAT, "900"); } }
});
const decoGrain = () => ctex("deco_grain", 256, 64, (c, r) => { c.fillStyle = "#e6e2da"; c.fillRect(0, 0, 256, 64); for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(60,40,20,${0.08 + r() * 0.14})`; c.lineWidth = 1 + r() * 2; c.beginPath(); const y = r() * 64; c.moveTo(0, y); c.bezierCurveTo(80, y + (r() - 0.5) * 10, 170, y + (r() - 0.5) * 10, 256, y); c.stroke(); }
  c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(0, 0, 256, 4); c.fillRect(0, 60, 256, 4); c.fillStyle = "#ffffff"; for (let x = 20; x < 256; x += 64) { c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 10, 22); c.lineTo(x + 20, 32); c.lineTo(x + 10, 42); c.fill(); } });
const decoScallop = () => ctex("deco_scal", 2048, 64, (c) => { c.clearRect(0, 0, 2048, 64); const cols = ["#e8112d", "#1d5fbf", "#0a8f3c", "#ff7a00", "#b5179e"];
  for (let i = 0; i < 16; i++) { const cx = (i + 0.5) * 128; c.fillStyle = cols[i % 5]; c.beginPath(); c.ellipse(cx, 64, 62, 60, 0, PI, 0); c.fill(); c.fillStyle = "#ffd21a"; c.beginPath(); c.ellipse(cx, 64, 34, 34, 0, PI, 0); c.fill(); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx, 40, 8, 0, 7); c.fill(); } });
const decoLowTex = () => ctex("deco_low", 1024, 144, (c) => { c.fillStyle = "#ffd21a"; c.fillRect(0, 0, 1024, 144);
  ["#e8112d", "#0a8f3c", "#1d5fbf"].forEach((cc, i) => { c.fillStyle = cc; c.fillRect(0, i * 5, 1024, 4); c.fillRect(0, 140 - i * 5, 1024, 4); });
  for (const fx of [80, 944]) { for (let p = 0; p < 6; p++) { c.fillStyle = ["#e8112d", "#1d5fbf", "#0a8f3c", "#ff7a00", "#b5179e", "#e8112d"][p]; const a = (p / 6) * PI * 2; c.beginPath(); c.ellipse(fx + Math.cos(a) * 24, 72 + Math.sin(a) * 24, 22, 12, a, 0, 7); c.fill(); } c.fillStyle = "#ffffff"; c.beginPath(); c.arc(fx, 72, 11, 0, 7); c.fill(); }
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 10; c.strokeStyle = "#111"; c.font = `900 74px ${LAT}`; c.strokeText("GOOD LUCK", 512, 60); c.fillStyle = "#e8112d"; c.fillText("GOOD LUCK", 512, 60);
  c.fillStyle = "#111"; fit(c, "DRIVE SLOW · LIVE LONG", 512, 118, 26, 600, LAT, "900"); });
const decoCrown = () => ctex("deco_crown", 704, 160, (c) => { c.clearRect(0, 0, 704, 160); c.fillStyle = "#f2b800"; c.strokeStyle = "#b5121b"; c.lineWidth = 6;
  c.beginPath(); c.moveTo(4, 156); c.lineTo(4, 92); for (let i = 0; i < 7; i++) { const x0 = 4 + i * 99.4; c.lineTo(x0 + 50, 18 + (i % 2) * 24); c.lineTo(x0 + 99.4, 92); } c.lineTo(700, 156); c.closePath(); c.fill(); c.stroke();
  const cols = ["#e8112d", "#1d5fbf", "#0a8f3c", "#ff7a00", "#b5179e"]; for (let i = 0; i < 7; i++) { c.fillStyle = cols[i % 5]; c.beginPath(); c.arc(4 + i * 99.4 + 50, 26 + (i % 2) * 24, 11, 0, 7); c.fill(); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(4 + i * 99.4 + 50, 80, 9, 0, 7); c.fill(); }
  for (let x = 20; x < 700; x += 34) { c.fillStyle = cols[(x / 34) % 5 | 0]; c.beginPath(); c.arc(x, 128, 8, 0, 7); c.fill(); } });
export function decoTruck(opts: BigOpts = {}) {
  const g = new THREE.Group(); g.name = "decoTruck"; const k = bigKit(g, opts.color ?? "#f08a12"); const W = 2.4, R = 0.5;
  const cabX0 = 2.45, cabX1 = 3.75, cx = (cabX0 + cabX1) / 2;
  k.box(7.2, 0.2, 0.9, k.plastic, 0, 0.62, 0, 0.03);
  k.box(cabX1 - cabX0, 0.8, W - 0.1, k.paint, cx, 1.35, 0, 0.12);
  // glasshouse: a hollow cab (roof, back wall, pillars, sills, glass) so the driver shows through the windows
  { const xA = 2.5, xB = 3.7, y0 = 1.72, y1 = 2.775, zW = 1.12, wy0 = 2.02, wy1 = 2.68, gl = glassMat(0.4, true), vin = stdm("dcVinyl", { color: "#2a2420", roughness: 0.7 });
    k.box(xB - xA + 0.04, 0.12, 2 * zW, k.paint, (xA + xB) / 2, y1 - 0.06, 0, 0.06); k.box(0.08, y1 - y0, 2 * zW, k.paint, xA + 0.04, (y0 + y1) / 2, 0, 0.04);
    k.box(0.1, wy0 - y0, 2 * zW, k.paint, xB - 0.05, (y0 + wy0) / 2, 0, 0.04);
    for (const s of [-1, 1]) { k.box(xB - xA, wy0 - y0, 0.08, k.paint, (xA + xB) / 2, (y0 + wy0) / 2, s * (zW - 0.04), 0.03); k.box(2.95 - xA, wy1 - wy0, 0.08, k.paint, (xA + 2.95) / 2, (wy0 + wy1) / 2, s * (zW - 0.04), 0.03);
      k.box(0.1, wy1 - wy0, 0.1, k.paint, xB - 0.05, (wy0 + wy1) / 2, s * (zW - 0.05), 0.03);
      k.decal(xB - 0.1 - 2.95, wy1 - wy0, gl, (2.95 + xB - 0.1) / 2, (wy0 + wy1) / 2, s * (zW + 0.004), s > 0 ? 0 : PI);
      k.box(0.42, 0.1, 0.48, vin, 2.95, 1.81, s * 0.55, 0.03, false); k.box(0.1, 0.6, 0.48, vin, 2.72, 2.12, s * 0.55, 0.03, false); }
    k.decal(2 * zW - 0.2, wy1 - wy0, gl, xB + 0.004, (wy0 + wy1) / 2, 0, PI / 2); k.box(0.06, wy1 - wy0, 0.06, k.plastic, xB + 0.01, (wy0 + wy1) / 2, 0, 0.02, false);
    k.box(0.25, 0.22, 2 * zW - 0.2, k.plastic, xB - 0.18, wy0 - 0.06, 0, 0.04, false);
    const sw = new THREE.TorusGeometry(0.2, 0.022, 8, 28); sw.rotateY(PI / 2); sw.rotateZ(-0.6); k.M(sw, k.plastic, 3.3, 2.12, 0.55); }
  const cabSide = cm("decoCab", () => new THREE.MeshStandardMaterial({ map: decoPaint("cab", 512, 512, opts.color ?? "#f08a12"), roughness: 0.55 }));
  for (const s of [-1, 1]) k.decal(1.05, 0.55, cabSide, cx, 1.35, s * (W / 2 - 0.04), s > 0 ? 0 : PI);
  k.decal(2.1, 0.75, cm("decoFront", () => new THREE.MeshStandardMaterial({ map: decoPaint("front", 512, 192, "#1d5fbf", "SAFE DRIVE"), roughness: 0.5 })), cabX1 + 0.005, 1.35, 0, PI / 2);
  // crown visor over the windscreen + cargo nose over the cab
  k.decal(W + 0.1, 0.55, cm("decoCrownCut", () => { const m = new THREE.MeshStandardMaterial({ map: decoCrown(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.2 }); m.userData.noInk = true; return m; }), cabX1 + 0.262, 3.12, 0, PI / 2);
  k.box(0.4, 0.42, W, cm("decoCrownM", () => new THREE.MeshStandardMaterial({ map: decoPaint("crown", 512, 160, "#e8112d"), roughness: 0.5 })), cabX1 + 0.05, 2.95, 0, 0.06);
  k.box(1.1, 0.42, W + 0.06, cm("decoNoseM", () => new THREE.MeshStandardMaterial({ map: decoPaint("nose", 512, 160, "#0a8f3c"), roughness: 0.5 })), 2.9, 3.35, 0, 0.08);
  k.box(0.22, 0.42, W + 0.1, k.plastic, cabX1 + 0.1, 0.78, 0, 0.04); k.decal(2.3, 0.3, cm("decoBump", () => new THREE.MeshStandardMaterial({ map: ctex("deco_bump", 512, 64, (c) => { for (let x = 0; x < 512; x += 32) { c.fillStyle = (x / 32) % 2 ? "#111" : "#f2f2f2"; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 32, 0); c.lineTo(x + 16, 64); c.lineTo(x - 16, 64); c.fill(); } }), roughness: 0.5 })), cabX1 + 0.215, 0.78, 0, PI / 2);
  for (const s of [-1, 1]) { const hb = new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20); hb.rotateZ(PI / 2); k.M(hb, k.chrome, cabX1 + 0.04, 1.2, s * 0.85); const ln = new THREE.CircleGeometry(0.1, 20); ln.rotateY(PI / 2); k.lamp("head", ln, cabX1 + 0.085, 1.2, s * 0.85); k.lamp(s < 0 ? "amberL" : "amberR", rbox(0.05, 0.08, 0.12, 0.02), cabX1 + 0.05, 1.0, s * 1.08);
    k.box(0.1, 0.32, 0.22, k.plastic, cabX1 - 0.1, 2.3, s * 1.45, 0.03); k.M(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6), k.plastic, cabX1 - 0.1, 2.3, s * 1.3).rotation.x = PI / 2; }
  // cargo body: painted wooden walls + HORN OK PLEASE back + tarp
  const cx0 = -3.8, cx1 = 2.3, cl = cx1 - cx0, ccx = (cx0 + cx1) / 2;
  const wood = stdm("decoWood", { color: "#7a4a24", roughness: 0.9 }), grain = decoGrain(), ribM = stdm("decoRib", { color: "#6a1a0c", roughness: 0.55 }), railM = paintMat("#d9141e");
  const scal = cm("decoScal", () => { const m = new THREE.MeshStandardMaterial({ map: decoScallop(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5 }); m.userData.noInk = true; return m; });
  const lowSide = cm("decoLow", () => new THREE.MeshStandardMaterial({ map: decoLowTex(), roughness: 0.6 }));
  k.box(cl, 0.1, W, wood, ccx, 0.95, 0, 0.02);
  for (const s of [-1, 1]) { const ry = s > 0 ? 0 : PI;
    k.box(cl, 1.95, 0.06, wood, ccx, 1.95, s * (W / 2 - 0.05), 0.02, false);                                                  // inner boards
    k.box(cl, 0.9, 0.05, k.paint, ccx, 1.47, s * (W / 2 - 0.005), 0.02); k.decal(cl - 0.12, 0.84, lowSide, ccx, 1.47, s * (W / 2 + 0.022), ry);   // painted lower panel
    ["#e8112d", "#1d5fbf", "#0a8f3c", "#ff7a00"].forEach((c, i) => k.box(cl, 0.24, 0.05, stdm("decoPlank" + c, { color: c, map: grain, roughness: 0.7 }), ccx, 2.06 + i * 0.25, s * (W / 2 - 0.005), 0.02));   // slatted planks
    for (let q = 0; q <= 7; q++) k.box(0.07, 1.06, 0.05, ribM, cx0 + 0.05 + (q * (cl - 0.1)) / 7, 2.43, s * (W / 2 + 0.03), 0.015);       // posts / ribs
    k.box(cl + 0.04, 0.09, 0.12, railM, ccx, 2.97, s * (W / 2 - 0.01), 0.03); k.decal(cl, 0.18, scal, ccx, 3.1, s * (W / 2 + 0.02), ry); }
  k.box(0.12, 0.09, W, railM, cx0 + 0.04, 2.97, 0, 0.03); k.decal(W, 0.18, scal, cx0 - 0.01, 3.1, 0, -PI / 2);
  k.box(0.1, 1.95, W, k.paint, cx0 + 0.05, 1.95, 0, 0.03); k.box(0.1, 2.4, W, k.paint, cx1 - 0.05, 2.15, 0, 0.03);
  k.decal(W - 0.08, 1.85, cm("decoBack", () => new THREE.MeshStandardMaterial({ map: decoPaint("back", 512, 400, "#ffffff", "HORN OK PLEASE", "USE DIPPER AT NIGHT"), roughness: 0.6 })), cx0 - 0.002, 1.95, 0, -PI / 2);
  { // tarp bulging over the load (boxy superellipse dome with folds) + rope ties
    const tg = new THREE.SphereGeometry(1, 40, 14, 0, PI * 2, 0, PI / 2), tp = tg.attributes.position, hx = cl / 2 - 0.08, hz = W / 2 - 0.08, Hh = 0.62;
    const map = (x: number, y: number, z: number) => { const X = Math.sign(x) * Math.pow(Math.abs(x), 0.3), Z = Math.sign(z) * Math.pow(Math.abs(z), 0.3), Y = Math.pow(Math.max(0, y), 0.55); return v3(X * hx, Y * Hh + 0.03 * Math.sin(X * 13) * Y, Z * hz); };
    for (let i = 0; i < tp.count; i++) { const q = map(tp.getX(i), tp.getY(i), tp.getZ(i)); tp.setXYZ(i, q.x, q.y, q.z); } tg.computeVertexNormals(); k.M(tg, stdm("decoTarp", { color: "#2a62b8", roughness: 0.85 }), ccx, 2.93, 0, true);
    const ropeM = stdm("decoRope", { color: "#d8c08a", roughness: 0.8 });
    for (const X of [-0.78, -0.4, 0, 0.4, 0.78]) { const x = Math.sign(X) * Math.pow(Math.abs(X), 1 / 0.3), r = Math.sqrt(Math.max(0, 1 - x * x)), pts: THREE.Vector3[] = [];
      for (let j = 0; j <= 16; j++) { const ph = (j / 16) * PI, q = map(x, r * Math.sin(ph), r * Math.cos(ph)); pts.push(v3(ccx + q.x, 2.93 + q.y + 0.018, q.z * 1.015)); }
      k.M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.013, 5), ropeM, 0, 0, 0); } }
  for (const s of [-1, 1]) { k.lamp("tail", rbox(0.06, 0.16, 0.22, 0.03), cx0 - 0.06, 0.9, s * 0.95); k.lamp(s < 0 ? "amberL" : "amberR", rbox(0.06, 0.12, 0.12, 0.03), cx0 - 0.06, 0.9, s * 0.7); k.box(0.04, 0.5, 0.5, k.plastic, -2.75, 0.45, s * 0.95, 0.02);
    for (let q = 0; q < 4; q++) k.M(new THREE.ConeGeometry(0.025, 0.1, 8), stdm("tas" + (q % 6) + "d", { color: ["#ff2d55", "#ffd21a", "#2d9cff", "#ff8a00"][q] }), -2.75, 0.15, s * 0.95 + (q - 1.5) * 0.13).rotation.x = PI; }
  { // rear bumper bar with hanging chains
    k.box(0.12, 0.14, W - 0.3, k.plastic, cx0 - 0.08, 0.58, 0, 0.03); const links: THREE.BufferGeometry[] = [];
    for (const [za, zb] of [[-1.0, -0.25], [0.25, 1.0]]) for (let i = 0; i <= 13; i++) { const t = i / 13, l = new THREE.TorusGeometry(0.022, 0.006, 4, 10); if (i % 2) l.rotateY(PI / 2); else l.rotateX(PI / 2); l.translate(cx0 - 0.15, 0.5 - 0.16 * Math.sin(t * PI), za + (zb - za) * t); links.push(l); }
    const ch = mergeGeometries(links, false); if (ch) k.M(ch, k.chrome, 0, 0, 0); }
  k.decal(0.42, 0.11, cm("decoPlate", () => new THREE.MeshStandardMaterial({ map: plateTex("in", opts.plate ?? "MH 04 HK 7781", true, false), roughness: 0.5 })), cx0 - 0.1, 0.62, 0, -PI / 2);
  { const gl: THREE.BufferGeometry[] = [], gy: THREE.BufferGeometry[] = []; for (let i = 0; i <= 26; i++) { const t = i / 26, z = -1.15 + 2.3 * t, y = 2.74 - Math.sin(t * PI) * 0.22, b = new THREE.SphereGeometry(0.045, 8, 6); b.translate(cabX1 + 0.27, y, z); (i % 2 ? gy : gl).push(b); }
    for (const [l, c] of [[gl, "#ff8a00"], [gy, "#ffd21a"]] as [THREE.BufferGeometry[], string][]) { const m = mergeGeometries(l, false); if (m) k.M(m, stdm("mari" + c, { color: c, roughness: 0.7 }), 0, 0, 0); }
    for (let i = 0; i < 9; i++) k.M(new THREE.ConeGeometry(0.03, 0.14, 8), stdm("tasc" + (i % 3), { color: ["#ff2d55", "#ffd21a", "#2d9cff"][i % 3] }), cabX1 + 0.27, 2.6 - Math.sin((i / 8) * PI) * 0.22, -1.0 + i * 0.25).rotation.x = PI; }
  k.decal(1.4, 0.32, cm("decoHornCab", () => new THREE.MeshStandardMaterial({ map: ctex("deco_horncab", 512, 112, (c) => { c.fillStyle = "#111"; c.fillRect(0, 0, 512, 112); c.fillStyle = "#ffd21a"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, "HORN OK PLEASE", 256, 58, 70, 480, LAT, "900"); }), roughness: 0.5 })), cx0 - 0.004, 0.72 + 0.0, 0, -PI / 2);
  const tc = ["#ff2d55", "#ffd21a", "#2d9cff", "#ff8a00", "#b84cff", "#ffffff"]; for (let i = 0; i < 11; i++) k.M(new THREE.ConeGeometry(0.035, 0.12, 8), stdm("tas" + (i % 6) + "d", { color: tc[i % 6] }), cabX1 + 0.22, 0.52, -1.0 + i * 0.2).rotation.x = PI;
  k.wheel(2.95, -1.0, R, 0.3, true, false, "#c4161c"); k.wheel(2.95, 1.0, R, 0.3, true, false, "#c4161c"); k.wheel(-2.2, -0.86, R, 0.3, false, true, "#c4161c"); k.wheel(-2.2, 0.86, R, 0.3, false, true, "#c4161c");
  for (const s of [-1, 1]) { const fd = new THREE.CylinderGeometry(0.62, 0.62, 0.36, 24, 1, true, PI / 2, PI); fd.rotateX(PI / 2); k.M(fd, stdm("decoGuard", { color: "#16171a", roughness: 0.6, side: THREE.DoubleSide }), 2.95, 0.5, s * 1.02); }
  return finishBig(g, k, 7.6, W, R, { kind: "decoTruck", driver: opts.driver, driverSeat: v3(2.92, 1.86, 0.55), passengerSeat: v3(2.92, 1.86, -0.55), eye: v3(2.88, 2.46, 0.55), beltY: 2.02, roofTop: 2.66 }, cabX1 + 0.1, 1.2, [-0.85, 0.85], opts.lights);
}

export function samoaBus(opts: BigOpts = {}) {
  const g = new THREE.Group(); g.name = "samoaBus"; const c1 = opts.color ?? "#e2231a", c2 = opts.color2 ?? "#ffd21e"; const k = bigKit(g, c1); const W = 2.4, R = 0.5;
  const nx0 = 3.0, nx1 = 4.15;
  k.box(8.0, 0.2, 0.9, k.plastic, 0, 0.62, 0, 0.03);
  k.box(nx1 - nx0, 0.7, 1.5, k.paint, (nx0 + nx1) / 2, 1.3, 0, 0.14);                                                   // bonnet
  for (const s of [-1, 1]) { const fd = new THREE.CylinderGeometry(0.64, 0.64, 0.4, 24, 1, true, PI / 2, PI); fd.rotateX(PI / 2); k.M(fd, phys("fender" + c1, { color: c1, roughness: 0.3, metalness: 0.12, clearcoat: 1, side: THREE.DoubleSide }), 3.45, 0.52, s * 1.0);
    const hb = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 20); hb.rotateZ(PI / 2); k.M(hb, k.chrome, 3.95, 1.3, s * 0.95); const ln = new THREE.CircleGeometry(0.095, 20); ln.rotateY(PI / 2); k.lamp("head", ln, 4.015, 1.3, s * 0.95); k.lamp(s < 0 ? "amberL" : "amberR", rbox(0.05, 0.07, 0.1, 0.02), 4.05, 1.05, s * 0.72); }
  k.decal(1.0, 0.55, cm("sbGrille", () => stdm("sbGrilleM", { color: "#e0e0e0", map: grilleTex(), metalness: 0.6, roughness: 0.3 })), nx1 + 0.002, 1.28, 0, PI / 2);
  k.M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(4.1, 0.72, -1.15), v3(4.3, 0.72, 0), v3(4.1, 0.72, 1.15)]), 16, 0.07, 8), k.chrome, 0, 0, 0, true);
  // wooden body with painted stripes, open windows (dark interior + benches)
  const bx0 = -4.1, bx1 = nx0, bl = bx1 - bx0, bcx = (bx0 + bx1) / 2;
  const stripes = ctex("sb_body" + c1 + c2, 1024, 256, (c, r) => { const cols = [c1, c2, "#1d8f3a", "#1d5fbf", "#ffffff", c1]; const hs = [40, 22, 18, 22, 14, 140]; let y = 0; cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, y, 1024, hs[i]); y += hs[i]; });
    for (let i = 0; i < 9; i++) { const x = 60 + i * 110, yy = 190 + (r() - 0.5) * 20; for (let p = 0; p < 5; p++) { c.fillStyle = i % 2 ? "#ffd21e" : "#ffffff"; c.beginPath(); c.ellipse(x + Math.cos((p / 5) * PI * 2) * 16, yy + Math.sin((p / 5) * PI * 2) * 16, 14, 8, (p / 5) * PI * 2, 0, 7); c.fill(); } c.fillStyle = "#e2231a"; c.beginPath(); c.arc(x, yy, 7, 0, 7); c.fill(); } });
  const winT = ctex("sb_win7", 896, 128, (c) => { c.fillStyle = "#1a120c"; c.fillRect(0, 0, 896, 128); for (let x = 0; x < 896; x += 128) { c.fillStyle = "#6b4426"; c.fillRect(x + 10, 80, 108, 48); c.fillStyle = "#4a2e18"; c.fillRect(x + 10, 60, 108, 22); c.fillStyle = c2; c.fillRect(x, 0, 12, 128); } });
  const sideM = cm("sbSide" + c1, () => new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 })), winM = cm("sbWin", () => new THREE.MeshStandardMaterial({ map: winT, roughness: 0.9 }));
  k.box(bl, 0.12, W, stdm("sbFloor", { color: "#7a4a24", roughness: 0.9 }), bcx, 0.95, 0, 0.02);
  for (const s of [-1, 1]) { const ry = s > 0 ? 0 : PI; k.box(bl, 0.95, 0.07, k.paint, bcx, 1.45, s * (W / 2 - 0.035), 0.02); k.decal(bl - 0.04, 0.92, sideM, bcx, 1.45, s * (W / 2 + 0.002), ry);
    { const bw = (7 * (bl - 0.3)) / 8; k.decal(bw, 0.8, winM, bx0 + 0.15 + bw / 2, 2.35, s * (W / 2 - 0.05), ry); } k.box(0.08, 0.82, 0.09, k.paint, bx1 - 0.04, 2.35, s * (W / 2 - 0.03), 0.02); k.box(bl, 0.32, 0.07, paintMat(c2), bcx, 2.92, s * (W / 2 - 0.035), 0.02);
    for (let x = bx0 + 0.15; x < bx1; x += (bl - 0.3) / 8) k.box(0.08, 0.82, 0.09, k.paint, x, 2.35, s * (W / 2 - 0.03), 0.02); }
  k.box(1.0, 1.25, 0.06, paintMat(c2), bx1 - 0.5, 2.05, 0, 0.02);
  k.decal(W - 0.1, 0.35, cm("sbName" + (opts.name ?? "ISLAND QUEEN"), () => new THREE.MeshBasicMaterial({ map: ctex("sb_name" + (opts.name ?? "ISLAND QUEEN"), 768, 112, (c) => { c.fillStyle = "#0a5fbf"; c.fillRect(0, 0, 768, 112); c.strokeStyle = c2; c.lineWidth = 8; c.strokeRect(6, 6, 756, 100); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, opts.name ?? "ISLAND QUEEN", 384, 58, 72, 700, LAT, "900"); }) })), bx1 + 0.005, 2.88, 0, PI / 2);
  k.decal(W - 0.2, 0.62, glassMat(0.4, true), bx1 + 0.005, 2.3, 0, PI / 2);
  { const vin = stdm("sbSeat", { color: "#5a3a22", roughness: 0.8 }); k.box(0.3, 0.32, 0.3, k.plastic, 2.4, 1.17, 0.55, 0.02, false); k.box(0.45, 0.1, 0.5, vin, 2.4, 1.38, 0.55, 0.03, false); k.box(0.1, 0.6, 0.5, vin, 2.15, 1.7, 0.55, 0.03, false);
    k.box(0.28, 0.34, W - 0.3, k.plastic, 2.84, 1.78, 0, 0.04, false); const sw = new THREE.TorusGeometry(0.21, 0.022, 8, 28); sw.rotateX(PI / 2); sw.rotateZ(0.7); k.M(sw, k.plastic, 2.68, 1.88, 0.55); }
  // side skirt under the body with the rear wheel arches cut in, dark wheel wells behind
  { const axR = -2.4, AR = 0.64, q = (y: number) => Math.sqrt(AR * AR - (y - 0.5) ** 2), a1 = Math.asin(0.1 / AR), a2 = Math.asin(0.49 / AR);
    const A = new THREE.Shape(); A.moveTo(bx0, 0.6); A.lineTo(axR - q(0.6), 0.6); A.absarc(axR, 0.5, AR, PI - a1, PI - a2, true); A.lineTo(bx0, 0.99);
    const B = new THREE.Shape(); B.moveTo(axR + q(0.6), 0.6); B.lineTo(2.78, 0.6); B.lineTo(2.78, 0.99); B.lineTo(axR + q(0.99), 0.99); B.absarc(axR, 0.5, AR, a2, a1, true);
    for (const sh of [A, B]) { const eg = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 16 }); eg.translate(0, 0, -0.02); eg.deleteAttribute("normal"); eg.deleteAttribute("uv"); const em = mergeVertices(eg, 1e-3); em.computeVertexNormals();
      for (const s of [-1, 1]) k.M(em, k.paint, 0, 0, s * (W / 2 - 0.03), true); }
    for (const s of [-1, 1]) { const cy = new THREE.CylinderGeometry(AR - 0.02, AR - 0.02, 0.7, 24, 1, true, PI / 2, PI); cy.rotateX(PI / 2); k.M(cy, roleMat("liner", "", "", false), axR, 0.5, s * 0.84); } } k.decal(W - 0.1, 0.92, sideM, bx1 + 0.003, 1.45, 0, PI / 2);
  k.box(bl + 0.3, 0.2, W + 0.2, paintMat("#f3efe4"), bcx - 0.1, 3.14, 0, 0.09); for (const s of [-1, 1]) k.box(bl, 0.05, 0.05, k.chrome, bcx - 0.1, 3.3, s * (W / 2 - 0.05), 0.02, false);
  k.decal(W - 0.08, 1.9, cm("sbBack", () => new THREE.MeshStandardMaterial({ map: decoPaint("sbback", 512, 400, c2, "FA'AFETAI", "SAMOA"), roughness: 0.6 })), bx0 - 0.002, 2.0, 0, -PI / 2);
  for (const s of [-1, 1]) { k.lamp("tail", rbox(0.06, 0.18, 0.18, 0.03), bx0 - 0.04, 1.0, s * 0.95); k.lamp(s < 0 ? "amberL" : "amberR", rbox(0.06, 0.1, 0.1, 0.02), bx0 - 0.04, 0.78, s * 0.95); }
  k.decal(0.305, 0.152, cm("sbPlate", () => new THREE.MeshStandardMaterial({ map: plateTex("ws", opts.plate ?? "B 1234", true, false), roughness: 0.5 })), bx0 - 0.01, 0.62, 0, -PI / 2);
  k.wheel(3.45, -1.0, R, 0.28, true, false, c2); k.wheel(3.45, 1.0, R, 0.28, true, false, c2); k.wheel(-2.4, -0.88, R, 0.28, false, true, c2); k.wheel(-2.4, 0.88, R, 0.28, false, true, c2);
  return finishBig(g, k, 8.3, W, R, { kind: "samoaBus", driver: opts.driver, driverSeat: v3(2.38, 1.43, 0.55), passengerSeat: v3(1.6, 1.43, -0.55), eye: v3(2.33, 2.05, 0.55), beltY: 1.95, roofTop: 3.04 }, 4.05, 1.3, [-0.95, 0.95], opts.lights);
}
export const CAR_TYPES = SPECS;
