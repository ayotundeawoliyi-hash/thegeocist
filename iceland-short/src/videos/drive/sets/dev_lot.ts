import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { applyWinterLook } from "./winter";
import { phMat } from "./winterTown";
import { poseRealCar } from "../realcars";
import { makeCruiser, preloadCruiser, setCruiser, makeEvidenceBag } from "./wcruiser";
preloadCruiser();
let car: THREE.Group;
function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), phMat("asphalt_04", 2, { rx: 10, ry: 10, bright: 1.2 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; R.add(g);
  car = makeCruiser({}); R.add(car); (car.userData.seatAnchor as THREE.Object3D).add(makeEvidenceBag());
  return R;
}
const S = (key: string, a: number, pos: V3, look: V3, fov = 40) => ({ key, a, tod: "day" as const, sunEl: 24, sunAz: 0.9, shadowR: 8, near: 0.02, cam: (): Cam => ({ pos, look, fov }) });
const shots = [S("a", 0, [5.0, 1.5, -4.2], [0, 0.75, 0]), S("b", 1, [-5.5, 1.6, 3.2], [0, 0.8, 0]), S("c", 2, [-0.55, 1.28, 0.12], [1.5, 1.05, -0.35], 62), S("d", 3, [-0.22, 1.1, -0.36], [0.2, 1.24, -0.37], 50), S("e", 4, [0.25, 1.3, 0.5], [0.12, 0.5, 0.37], 60), S("f", 5, [2.6, 1.5, -3.6], [0.2, 0.8, -0.6], 42)];
let sc: THREE.Scene | null = null;
export const SETS: SetModule[] = [{ name: "devlot", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } applyWinterLook(sc, ctx.cam.position);
    poseRealCar(car, 0.2, 0); setCruiser(car, { t: ctx.t, door: ctx.t >= 5 ? 1 : 0, bar: ctx.t < 3 ? "off" : "flash", spot: { on: ctx.t >= 3, yaw: 0.6, beam: 0.6 }, headlights: true, icon: true, pin: 0.5 }); } }; }, shots }];
