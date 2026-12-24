// temporary probe (fx agent): Poly Haven prop orientation
import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { applyWinterLook } from "./winter";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { preloadPax } from "../realcars";
preloadPax("ron");
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const C = new Map<string, THREE.Group>();
export const ORDER = ["winter/m/vintage_flashlight", "winter/m/metal_detector", "winter/m/all_purpose_cleaner", "winter/tire_pump", "winter/m/pastic_torch_6v", "winter/m/multi_cleaner_bottle"];
for (const p of ORDER)
  PRE.push(new GLTFLoader().loadAsync(staticFile(p + "/model.gltf")).then((g) => { C.set(p, g.scene); }).catch((e) => console.warn("miss", p, String(e))));
function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); console.warn("probe build", C.size);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: "#888" })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; R.add(g);
  let i = 0;
  for (const k of ORDER) { const m = C.get(k)!; const c = m.clone(); c.position.set(i * 3, 0.0, 0); c.userData.k = k; c.traverse((o) => { o.castShadow = true; }); R.add(c);
    for (const [d,col] of [[[0.2,0,0],'#f00'],[[0,0.2,0],'#0f0'],[[0,0,0.2],'#00f']] as [V3,string][]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.015), new THREE.MeshBasicMaterial({ color: col })); s.position.set(c.position.x + d[0], c.position.y + d[1], c.position.z + d[2]); R.add(s); } i++; }
  return R;
}
let sc: THREE.Scene | null = null;
export const SETS: SetModule[] = [{ name: "probe", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true }, build: (root) => { const R = build(root); return { root: R, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } applyWinterLook(sc, ctx.cam.position); } }; },
  shots: [0, 1, 2, 3, 4, 5].map((i) => ({ key: "p" + i, a: i, tod: "day" as const, shadowR: 4, cam: (): Cam => ({ pos: [i * 3 + 0.6, 0.7, 1.0] as V3, look: [i * 3, 0.1, 0] as V3, fov: 45 }) })) }];
