// People going about the station around the story: walkers on continuous paths, people waiting at the boarding
// marks, passengers in the train windows. Nobody appears or vanishes in view (the user: "don't make them spawn like
// crazy, like on Roblox"): every walker exists for the whole shot, keeps one straight path at one speed, and walks in
// from beyond the frame or from far down the platform. Their faces blink and change now and then like the cast's.
import * as THREE from "three";
import type { Put } from "./cards";
import { MAN } from "./sprites";
import { faceAt } from "./acting";

export const WALK = ["walk1", "walk2", "walk3", "walk4"];
/** a walker: feet at (x, y, z0) at frame 0, moving along z at v m/s (negative = toward -z); phase offsets the step
 *  cycle; faces = an optional face track (default a calm face that blinks) */
export type Walker = { who: string; x: number; z0: number; v: number; y?: number; phase?: number; faces?: [number, string][]; seed?: number; bag?: string };
/** one step pose every 5 frames (a full stride cycle = 20 frames); the body rises on the passing poses and sways */
export function walkerAt(w: Walker, f: number, cam: THREE.Camera): Put & { bagAt?: [number, number, number] } {
  const z = w.z0 + (w.v * f) / 30, ph = f + (w.phase ?? 0);
  const k = Math.floor(ph / 5) % 4, t = (ph % 10) / 10;
  const p: [number, number, number] = [w.x, w.y ?? 0, z];
  // which way he moves on screen: project a step ahead
  const a = new THREE.Vector3(...p).project(cam), b = new THREE.Vector3(w.x, w.y ?? 0, z + Math.sign(w.v) * 0.5).project(cam);
  const right = b.x > a.x, fd = MAN[w.who]?.face_dir ?? 1;
  const face = faceAt(w.faces ?? [[0, "neutral"]], f, w.seed ?? 0);
  const out: Put & { bagAt?: [number, number, number] } = { who: w.who, pose: WALK[k], face, p, flip: right !== fd > 0, hop: 0.03 * Math.sin(Math.PI * t), roll: 0.018 * Math.sin((Math.PI * ph) / 10) };
  if (w.bag) out.bagAt = [w.x, 0, z - Math.sign(w.v) * 0.55];
  return out;
}

/** a suitcase on wheels that trails a walker (handle up, two wheels), drawn in 3D so it shades like the set */
export function suitcase(col: string) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.42), new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }));
  body.position.y = 0.4; body.castShadow = body.receiveShadow = true; g.add(body);
  const rib = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).multiplyScalar(0.7), roughness: 0.5 });
  for (const z of [-0.1, 0.1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.6, 0.03), rib); r.position.set(0, 0.4, z); g.add(r); }
  const steel = new THREE.MeshStandardMaterial({ color: "#b8bec6", roughness: 0.3, metalness: 0.8 });
  for (const z of [-0.07, 0.07]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), steel); h.position.set(0, 0.86, z); g.add(h); }
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.2), new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.6 })); grip.position.set(0, 1.02, 0); g.add(grip);
  const wheel = new THREE.MeshStandardMaterial({ color: "#1c1c1e", roughness: 0.7 });
  for (const z of [-0.15, 0.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), wheel); w.rotation.z = Math.PI / 2; w.position.set(0, 0.05, z); g.add(w); }
  return g;
}
