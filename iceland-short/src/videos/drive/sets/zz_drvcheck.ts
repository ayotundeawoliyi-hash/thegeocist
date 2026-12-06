// Lead's dev check (not in the film): automatic seated drivers + roof clipping on every vehicle type.
import * as THREE from "three";
import { SetModule, keys } from "../core";
import { flat, stdMap, rep, grassTex, roadTex } from "../kit";
import { makeCar, rickshaw, samoaBus, doubleDecker } from "../cars_next";

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  flat(R, 400, 400, stdMap(rep(grassTex(), 120, 120)), 0, 0, -100);
  flat(R, 8, 400, stdMap(rep(roadTex("dc", [[0.5, 0.01, "#f4f4f0", 128, 384]], "#6a6b72"), 1, 40)), 0, 0.02, -100);
  const mk: THREE.Object3D[] = [
    makeCar("sedan", { color: "#d3102a" }), makeCar("hatch", { color: "#f2f2f4", rhd: true }), makeCar("pickup", { color: "#7a2fd0" }),
    makeCar("cab", { color: "#141414", rhd: true }), makeCar("kei", { color: "#bfe3ea", rhd: true }), rickshaw({}), samoaBus({}), doubleDecker({}),
  ];
  mk.forEach((c, i) => { c.position.set(i % 2 ? 2 : -2, 0, -6 - i * 7); c.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; R.add(c); });
  (mk[5] as THREE.Object3D).userData.testBig = true;
  return { root: R };
}
let rick: THREE.Object3D | null = null;
export const SETS: SetModule[] = [{
  name: "zz_drvcheck", build: (root) => { const r = build(root); r.root.traverse((o) => { if (o.userData?.testBig) rick = o; }); return r; },
  shots: [
    { key: "a", a: 0, tod: "day", cam: keys([[0, [7.5, 1.4, -10], [0, 1.1, -14], 45], [10, [7.5, 1.4, -10.5], [0, 1.1, -14.5], 45]]) },
    { key: "b", a: 10, tod: "day", cam: keys([[10, [8, 1.6, -38], [0, 1.3, -42], 50], [20, [8, 1.6, -38.5], [0, 1.3, -42.5], 50]]),
      cast: () => (rick ? [{ k: "crowd_03_drive", x: 0.4, y: 0.6, z: 0, s: 1.1, f: rick }] : []) },
    { key: "c", a: 20, tod: "day", cam: keys([[20, [6, 1.5, -22], [-2, 1.0, -27], 48], [30, [6, 1.5, -22.5], [-2, 1.0, -27.5], 48]]) },
  ],
}];
