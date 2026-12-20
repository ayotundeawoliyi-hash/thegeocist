// Dev harness: character cards in open sun next to real props, to check their cast shadows and lit shading.
// Render (from iceland-short/): ENTRY=src/videos/drive/dev/shadow.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { applyWinterLook } from "./winter";
import { phMat } from "./winterTown";
import { needPH, ph } from "./phProps";
import { preloadPax, standCard } from "../realcars";

needPH(["fire_hydrant", "metal_trash_can"]);
for (const w of ["ron", "earl", "dale"]) preloadPax(w);
function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const walk = phMat("asphalt_04", 2, { rx: 10, ry: 10, bright: 1.2 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), walk); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; R.add(g);
  ph(R, "fire_hydrant", 1.6, 0, 0.4); ph(R, "metal_trash_can", -1.8, 0, -0.6); ph(R, "fire_hydrant", 3.2, 0, 2.6);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), new THREE.MeshStandardMaterial({ color: "#888" })); box.position.set(-3, 0.5, 2.5); box.castShadow = true; R.add(box);
  const who = ["ron", "earl", "dale"];
  who.forEach((w, i) => { const c = standCard(w, "", 0.42); c.position.set(-0.9 + i * 0.9, 0, 0); R.add(c); });
  return R;
}
const shots = [
  { key: "s0", a: 0, tod: "day" as const, sunEl: 24, sunAz: 0.9, shadowR: 8, cam: (): Cam => ({ pos: [2.5, 1.7, 5.5] as V3, look: [0, 0.6, 0] as V3, fov: 45 }) },
  { key: "s1", a: 1, tod: "day" as const, sunEl: 24, sunAz: 0.9, shadowR: 8, cam: (): Cam => ({ pos: [-4.5, 2.4, 3.0] as V3, look: [0, 0.4, 0] as V3, fov: 45 }) },
  { key: "s3", a: 3, tod: "day" as const, sunEl: 24, sunAz: 0.9, shadowR: 8, cam: (): Cam => ({ pos: [0, 3.5, 7.5] as V3, look: [0, 0.3, 1.2] as V3, fov: 50 }) },
  { key: "s2", a: 2, tod: "day" as const, sunEl: 24, sunAz: 0.9, shadowR: 8, cam: (): Cam => ({ pos: [0.4, 1.0, 2.2] as V3, look: [0, 0.8, 0] as V3, fov: 45 }) },
];
let sc: THREE.Scene | null = null;
export const SETS: SetModule[] = [{ name: "shadow", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } applyWinterLook(sc, ctx.cam.position); } }; },
  shots }];
