// Dev showroom for the car kit (NOT in the final cut): every vehicle at day / dusk / night, an RHD POV with wipers + stalk,
// and the crumpled purple pickup + sedan nose to nose. Stills: frames 60, 360, 660, 960, 1260 (+ per-car frames in the day shot).
import * as THREE from "three";
import { SetModule, keys, V3 } from "../core";
import { flat, stdMap, roadTex, rep, grassTex, tree, hills } from "../kit";
import { makeCar, addDashboard, doubleDecker, rickshaw, decoTruck, samoaBus, setLights, setIndicator, setWipers, setStalk, setClusterArrow, setDashText, crumple, openDoor, spinWheels, CarType } from "../cars_next";

const ROW: [CarType | string, string, Record<string, unknown>][] = [
  ["sedan", "#d3102a", { plate: "WHPLSH", plateStyle: "us" }], ["hatch", "#f2f2f4", { plate: "GE09 CST", plateStyle: "uk" }], ["pickup", "#7a2fd0", { plate: "HOWDY", plateStyle: "us" }],
  ["cab", "#15161a", { plateStyle: "uk", plate: "TX24 CAB" }], ["kei", "#9fd8e6", { plateStyle: "jp" }], ["classic", "#3fb8b0", { color2: "#f3efe4" }], ["suv", "#2b3f6b", {}], ["van", "#eeeeee", { plateStyle: "uk", plate: "VN19 GEO" }],
  ["bus", "", {}], ["rickshaw", "", {}], ["deco", "", {}], ["samoa", "", {}],
];
const GAP = 9;
function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  flat(R, 900, 900, stdMap(rep(grassTex(), 200, 200)), 0, 0, 0);
  const rt = roadTex("garage", [[0.04, 0.012, "#f2c531", 0, 0], [0.5, 0.01, "#f4f4f0", 128, 384], [0.96, 0.012, "#f4f4f0", 0, 0]], "#606168");
  const rd = flat(R, 14, 300, stdMap(rep(rt, 1, 6), { roughness: 0.9 }), 40, 0.02, 0); rd.rotation.z = PI2;
  for (let i = 0; i < 14; i++) tree(R, i % 3 ? "broad" : "oak", -20 + i * 9, -14 - (i % 3) * 3, 1.4 + (i % 3) * 0.3, i + 2);
  hills(R, { r: 380, h: 50, col: "#5d9b45", n: 16, seed: 4 });
  const cars: THREE.Group[] = [];
  ROW.forEach(([t, c, o], i) => {
    const g = t === "bus" ? doubleDecker({}) : t === "rickshaw" ? rickshaw({}) : t === "deco" ? decoTruck({}) : t === "samoa" ? samoaBus({}) : makeCar(t as CarType, { color: c, ...(o as object) });
    g.position.set(i * GAP, 0, 0); g.rotation.y = 0.0; R.add(g); cars.push(g);
  });
  // POV car (RHD hatch with dashboard) far away on a road
  const pov = makeCar("hatch", { color: "#f2f2f4", interior: true, rhd: true, plateStyle: "uk" }); addDashboard(pov, { rhd: true, mph: 0, rpm: 0.9, gear: "D", msg1: "LAP 7", msg2: "ROUNDABOUT" }); pov.position.set(200, 0, 40); R.add(pov);
  for (let i = 0; i < 4; i++) { const c = makeCar((["sedan", "cab", "van", "hatch"] as CarType[])[i], { color: ["#2b3f6b", "#15161a", "#eeeeee", "#d3102a"][i], plateStyle: "uk", lite: true }); c.position.set(215 + i * 9, 0, 40 + (i % 2) * 3.5); R.add(c); }
  // crash pair
  const a = makeCar("pickup", { color: "#7a2fd0", plate: "HOWDY", hubcaps: true }), b = makeCar("sedan", { color: "#8a3be0", plate: "OOPS" , hubcaps: true });
  a.position.set(-100, 0, 40); b.position.set(-100 + 2.78 + 2.45 - 0.5, 0, 40.3); b.rotation.y = Math.PI; R.add(a, b);
  const hub = a.userData.hubcap as THREE.Object3D; R.attach(hub); hub.position.set(-97.5, 0.05, 42.2); hub.rotation.set(-Math.PI / 2 + 0.1, 0, 0.4);
  return { root: R, update: ({ t }: { t: number }) => {
    const night = t >= 10 && t < 30;
    for (const c of cars) { setLights(c, night); const on = Math.floor(t * 3) % 2 === 0; setIndicator(c, "l", night && on); }
    const dk = t < 10 ? 1 : 0; openDoor(cars[1], "fl", dk * Math.min(1, Math.max(0, (t - 1) / 1.2))); openDoor(cars[2], "fr", dk); openDoor(cars[3], "rl", dk);   // closed again after the day shot
    spinWheels(cars[0], t * 3);
    const sw = (t * 1.7) % 2, ang = sw < 1 ? Math.sin(sw * Math.PI / 2) * 1.7 : Math.sin((2 - sw) * Math.PI / 2) * 1.7; setWipers(pov, t >= 30 && t < 40 ? ang : 0); setWipers(cars[1], 0.6);
    setStalk(pov, t >= 31 ? 1 : 0); setClusterArrow(pov, Math.floor(t * 3) % 2 === 0); setDashText(pov, "LAP 7", "ROUNDABOUT");
    const k = t >= 40 ? 1 : 0; crumple(a, k); crumple(b, k);
    // DEBUG slab
    { const f = Math.round(t * 30), sets: Record<number, (o: THREE.Object3D) => boolean> = {
        100: (o) => o.name === "glass" || o.name === "windshield", 102: (o) => o.name === "seal" || o.name === "pillarB" || o.name === "plastic",
        104: (o) => ["seat", "trim", "card", "carpet", "dash", "headliner"].includes(o.name) || !!o.userData.outline, 106: (o) => o.name.startsWith("door:"), 108: (o) => o.name === "paint" };
      const hide = sets[f]; cars[4].traverse((o) => { if (hide && o !== cars[4] && hide(o)) o.visible = false; }); }
  } };
}
const PI2 = Math.PI / 2;
// day shot: a quick 3/4 front look at each vehicle (one per 0.8 s)
const dayKeys: [number, V3, V3, number, number][] = [];
// vehicle i: front 3/4 hold at t = 0.1+0.8i .. +0.3 (frame 8+24i), side hold at 0.5+0.8i .. +0.25 (frame 19+24i)
const HALF = [2.45, 2.05, 2.78, 2.29, 1.7, 2.6, 2.42, 2.65, 5.1, 1.33, 3.8, 4.15];
ROW.forEach((_, i) => { const x = i * GAP, hl = HALF[i], big = hl > 3, rk = i === 9;
  if (big) { dayKeys.push([0.1 + i * 0.8, [x + hl + 5.2, 2.3, 6.2], [x + hl - 1.6, 1.9, 0], 50, 0.03]); dayKeys.push([0.5 + i * 0.8, [x, 2.0, 19], [x, 1.9, 0], 55, 0]); }
  else if (rk) { dayKeys.push([0.1 + i * 0.8, [x + 3.0, 1.35, 3.4], [x + 0.1, 0.95, 0], 45, 0.03]); dayKeys.push([0.5 + i * 0.8, [x, 1.2, 5.6], [x, 0.9, 0], 45, 0]); }
  else { dayKeys.push([0.1 + i * 0.8, [x + 5.6, 1.3, 6.4], [x + 0.2, 0.8, 0], 45, 0.03]); dayKeys.push([0.5 + i * 0.8, [x - 0.2, 1.2, 7.9], [x - 0.2, 0.8, 0], 45, 0]); } });
export const SETS: SetModule[] = [{
  name: "garage", build, shots: [
    { key: "g_day", a: 0, tod: "day", cam: keys(dayKeys.flatMap((k, j) => [k, [k[0] + (j % 2 ? 0.25 : 0.3), k[1], k[2], k[3], k[4]] as typeof k])), shadowR: 14 },
    { key: "g_dusk", a: 10, tod: "dusk", cam: keys([[10, [-4, 1.4, 9], [6, 0.9, 0], 45, 0.03], [20, [-4, 1.4, 9], [6, 0.9, 0], 45, 0.03]]), shadowR: 20 },
    { key: "g_night", a: 20, tod: "night", cam: keys([[20, [10.5, 1.2, 9.5], [20, 0.8, 0], 45, -0.03], [30, [10.5, 1.2, 9.5], [20, 0.8, 0], 45, -0.03]]), shadowR: 20 },
    { key: "g_pov", a: 30, tod: "day", near: 0.02, cam: () => ({ pos: [200 - 0.2 - 0.18, 0.6 + 0.66, 40 + 0.37] as V3, look: [204, 0.75, 40 + 0.3] as V3, fov: 80, roll: 0.03 }) },
    { key: "g_crash", a: 40, tod: "day", dof: 0.6, cam: keys([[40, [-93.5, 1.5, 47.5], [-97.4, 0.8, 40.1], 45, 0.04], [50, [-93.7, 1.45, 47.2], [-97.4, 0.8, 40.1], 45, 0.04]]), shadowR: 12 },
    { key: "g_back", a: 50, tod: "day", cam: keys([[50, [-6, 1.3, -7], [3, 0.8, 0], 45, 0.0], [52, [12, 1.3, -7], [20, 0.8, 0], 45, 0.0], [54, [60, 2.5, -14], [75, 1.5, 0], 50, 0.0], [56, [94, 2.5, -14], [100, 1.5, 0], 50, 0]]) },
  ],
}];
