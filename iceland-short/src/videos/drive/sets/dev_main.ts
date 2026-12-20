// Dev harness for Main Street (sets/wmain.ts). Render (from iceland-short/):
//   ENTRY=src/videos/drive/dev/main.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { applyWinterLook } from "./winter";
import { buildMainStreet, MainStreet } from "./wmain";

let ms: MainStreet | null = null;
const S = (key: string, a: number, pos: V3, look: V3, fov = 50, extra: Record<string, unknown> = {}) => ({ key, a, tod: "day" as const, sunEl: 22, shadowR: 40, near: 0.05,
  sunAz: Math.atan2(Math.cos(0.2 * Math.PI), Math.sin(0.2 * Math.PI)) - Math.atan2(look[0] - pos[0], look[2] - pos[2]), cam: (): Cam => ({ pos, look, fov }), ...extra });
const shots = [
  S("wideS", 0, [1.5, 1.7, 34], [0.5, 2.6, -40], 55),          // street level looking down the street (-z), past the queue spot
  S("wideN", 1, [-1.5, 1.7, -70], [0.5, 2.8, 20], 55),         // looking back up the street (+z)
  S("bank", 2, [-1.2, 3.0, -33.0], [-7.6, 5.0, -42.5], 50),    // the bank and its sign bracket
  S("shop1", 3, [-5.6, 1.5, 18.5], [-9.5, 1.5, 15.0], 50),     // storefront close-up (left side)
  S("shop2", 4, [5.4, 1.5, 8.0], [9.6, 1.4, 4.0], 50),         // storefront close-up (right side)
  S("high", 5, [-14, 24, 40], [2, 0, -40], 50),                // high wide
  S("sign", 6, [3.4, 2.4, -17.6], [6.0, 2.9, -22.6], 40),      // THEGEOCIST LANE street-name post by the garage
  S("cross", 7, [-3.0, 2.0, 63], [6.5, 3.5, 47], 52),           // Elm St intersection: signals, name posts, crosswalks
  S("kerb", 8, [3.2, 1.2, 9.5], [5.6, 0.0, 4.5], 55),           // ground detail: kerb, drain, slush, salt, sidewalk snow
];
let sc: THREE.Scene | null = null, counted = false;
function count(root: THREE.Object3D, cam: THREE.Camera) { let t = 0, m = 0, inF = 0; const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const sp = new THREE.Sphere();
  const cat = new Map<string, number>(), nm = new Map<string, number>();
  root.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; let v = true; const chain: string[] = []; for (let p: THREE.Object3D | null = o; p; p = p.parent) { if (!p.visible) v = false; chain.push(p.name); } if (!v) return; m++; const g = me.geometry; let n = (g.index ? g.index.count : g.attributes.position.count) / 3; if ((me as unknown as THREE.InstancedMesh).isInstancedMesh) n *= (me as unknown as THREE.InstancedMesh).count; t += n;
    if (!g.boundingSphere) g.computeBoundingSphere(); sp.copy(g.boundingSphere!).applyMatrix4(me.matrixWorld); if ((me as unknown as THREE.InstancedMesh).isInstancedMesh || fr.intersectsSphere(sp)) { inF += n;
      const k = chain.reverse().filter(Boolean).slice(2, 5).join("/"); cat.set(k, (cat.get(k) ?? 0) + n); const k2 = (me.name || "?") + ":" + ((me.material as THREE.Material).name || ""); nm.set(k2, (nm.get(k2) ?? 0) + n); } });
  console.warn("MAIN tris", Math.round(t), "in view", Math.round(inF), "meshes", m);
  console.warn("CAT " + [...cat].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + "=" + Math.round(v / 1000) + "k").join(" | "));
  console.warn("MESH " + [...nm].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => k + "=" + Math.round(v / 1000) + "k").join(" | ")); }
const mk = (spring: boolean, list: typeof shots): SetModule[] => [{ name: spring ? "mainSpring" : "main", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true },
  build: (root) => { ms = buildMainStreet(root, { spring }); return { root: root, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } applyWinterLook(sc, ctx.cam.position); ms!.update(ctx.cam.position, ctx.t); if (!counted) { counted = true; ctx.cam.updateMatrixWorld(); count(root, ctx.cam); } } }; },
  shots: list }];
export const SETS = mk(false, shots);
export const SETS_SPRING = mk(true, [shots[0], shots[1], shots[5], shots[3]].map((s, i) => ({ ...s, key: s.key + "Sp", a: i })));
