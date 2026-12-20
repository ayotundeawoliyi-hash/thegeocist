// Real Poly Haven models (CC0, polyhaven.com) for the winter short, loaded from public/winter/m/<name>/model.gltf.
// Call needPH([...]) at module load (queues the preload), then ph(name, ...) inside build() to place a clone.
// Models are in metres; every clone casts and receives shadows and is kept out of the toon ink pass.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";

const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const cache = new Map<string, THREE.Group>(), asked = new Set<string>();

export function needPH(names: string[]) {
  for (const n of names) {
    if (asked.has(n)) continue; asked.add(n);
    PRE.push(new GLTFLoader().loadAsync(staticFile(`winter/m/${n}/model.gltf`)).then((g) => {
      g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.userData.noInk = true;
        for (const mt of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) { if (mt.map) mt.map.anisotropy = 8; mt.userData.noInk = true; } });
      cache.set(n, g.scene);
    }).catch((e) => { console.warn("PH model missing", n, e); }));
  }
}

export type PHOpts = { ry?: number; rx?: number; rz?: number; s?: number; sy?: number; shadow?: boolean; tint?: THREE.ColorRepresentation };
/** Place a clone of a Poly Haven model at (x, y, z) under parent. Returns the clone (an empty group if it failed to load). */
export function ph(parent: THREE.Object3D, name: string, x: number, y: number, z: number, o: PHOpts = {}) {
  const src = cache.get(name), g = src ? src.clone(true) : new THREE.Group();
  g.position.set(x, y, z); g.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); g.scale.set(o.s ?? 1, (o.sy ?? 1) * (o.s ?? 1), o.s ?? 1);
  if (o.shadow === false) g.traverse((c) => { c.castShadow = false; });
  if (o.tint) g.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.material = (m.material as THREE.MeshStandardMaterial).clone(); (m.material as THREE.MeshStandardMaterial).color.set(o.tint!); } });
  g.userData.noInk = true; parent.add(g); return g;
}
/** Bounding box size of a loaded model (for fitting). */
export function phSize(name: string) { const s = cache.get(name); const v = new THREE.Vector3(); if (s) new THREE.Box3().setFromObject(s).getSize(v); return v; }
