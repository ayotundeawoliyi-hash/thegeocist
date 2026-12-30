// Dev harness: the six shop interiors side by side (room i at x = 14 i), each behind storefront glass on a sidewalk,
// in the winter daylight. Shots: a = 2i wide view through the glass, a = 12 + 2i close three-quarter view inside.
// Render (from iceland-short/): ENTRY=src/videos/drive/dev/room.tsx PROPS='{"caps":false}' node scripts/stills.mjs Dev <outPrefix> <frames> 0.5
import * as THREE from "three";
import { SetModule, V3, Cam } from "../core";
import { roomShell, lightPool } from "./winterRoom";
import { INTERIORS } from "./interiors";
import { applyWinterLook } from "./winter";
import { phMat } from "./winterTown";

export const ROOM = { W: 10.7, D: 5.0, H: 3.2 };
const glassM = () => new THREE.MeshPhysicalMaterial({ color: "#1b232b", roughness: 0.03, transparent: true, opacity: 0.22, envMapIntensity: 2.0, clearcoat: 1, depthWrite: false });
let pool: ((c: THREE.Vector3) => void) | null = null;
function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const walk = phMat("asphalt_04", 2, { rx: 50, ry: 5, bright: 1.2 }); const side = new THREE.Mesh(new THREE.PlaneGeometry(100, 10), walk); side.rotation.x = -Math.PI / 2; side.position.set(35, 0, 5); side.receiveShadow = true; R.add(side);
  Object.entries(INTERIORS).forEach(([name, mod], i) => {
    const g = roomShell(ROOM.W, ROOM.D, ROOM.H, mod.SPEC); g.position.set(i * 14, 0.0, 0); g.name = "room:" + name; R.add(g);
    mod.dress(g, ROOM.W, ROOM.D, ROOM.H, i + 1);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.W, ROOM.H - 0.7), glassM()); gl.position.set(i * 14, 0.7 + (ROOM.H - 0.7) / 2, 0.02); gl.renderOrder = 2; R.add(gl);
    const wallM = new THREE.MeshStandardMaterial({ color: "#8a7f74", roughness: 0.9 });
    const riser = new THREE.Mesh(new THREE.BoxGeometry(ROOM.W, 0.7, 0.3), wallM); riser.position.set(i * 14, 0.35, 0.15); R.add(riser);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.2, 0.5), wallM); p.position.set(i * 14 + s * (ROOM.W / 2 + 0.25), 2.1, 0); R.add(p); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(ROOM.W + 1, 1.0, 0.5), wallM); top.position.set(i * 14, ROOM.H + 0.5, 0); R.add(top);
  });
  pool = lightPool(R, 8);
  return R;
}
const shots = Object.keys(INTERIORS).flatMap((_, i) => {
  const x = i * 14;
  const wide = { key: "rw" + i, a: i * 2, tod: "day" as const, cam: (): Cam => ({ pos: [x + 0.8, 1.6, 5.2] as V3, look: [x, 1.25, -2.5] as V3, fov: 52 }) };
  const close = { key: "rc" + i, a: 12 + i * 2, tod: "day" as const, near: 0.02, cam: (): Cam => ({ pos: [x + 2.6, 1.55, 1.0] as V3, look: [x - 1.5, 1.0, -3.2] as V3, fov: 50 }) };
  return [wide, close];
});
let sc: THREE.Scene | null = null;
export const SETS: SetModule[] = [{ name: "room", ink: 0.0001, grade: { sat: -0.2, con: -0.04, bright: 0.03, vig: 0.14, bloom: 0.3, ao: 2.4, film: true },
  build: (root) => { const R = build(root); return { root: R, update: (ctx) => { if (!sc) { let o: THREE.Object3D = root; while (o.parent) o = o.parent; sc = o as THREE.Scene; } applyWinterLook(sc, ctx.cam.position); pool?.(ctx.cam.position); } }; },
  shots }];
