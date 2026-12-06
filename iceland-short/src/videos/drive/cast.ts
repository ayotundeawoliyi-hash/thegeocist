// The flat 2D cast (PNG sprites from drive-short/chars/make_drive.py) standing in the 3D world: each actor is a
// camera-facing card with the feet on the ground, casting a real shadow from its silhouette.
// Sprites are 1000 px tall with the feet (or hooves / wheels) at 95.5 % down; the width can vary (people 600, horses 1500).
import * as THREE from "three";
import { staticFile } from "remotion";
import { SPRITES } from "./sprites";

const tex = new Map<string, { t: THREE.Texture; asp: number; top: number }>();
/** fraction (0 = card top) of the first opaque row: where the head / hat top sits in the sprite */
function alphaTop(im: HTMLImageElement) {
  try {
    const W = 60, H = 100, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d")!; g.drawImage(im, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) return y / H;
  } catch { /* ignore */ }
  return 0.3;
}
export const spriteTop = (k: string) => tex.get(k)?.top ?? 0.3;
let loading: Promise<void> | null = null;
export const loadSprites = () => (loading ??= Promise.all(SPRITES.map((name) => new Promise<void>((res) => {
  new THREE.TextureLoader().load(staticFile(`drive/chars/${name}.png`), (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const im = t.image as HTMLImageElement; tex.set(name, { t, asp: im.width / im.height, top: alphaTop(im) }); res();
  }, undefined, () => { console.warn("missing sprite", name); res(); });
}))).then(() => undefined));
export const hasSprite = (k: string) => tex.has(k);

/** a card is CARD_H metres tall (the full 1000 px frame); a standing adult reads ~2.3 m tall incl. head (cartoon scale) */
export const CARD_H = 2.6, FEET = 0.955;
/** an actor: sprite key k at set-local (x, y, z); s = scale; flip = mirror; roll = tilt (rad); hop = extra y;
 *  yaw = fixed facing (default: faces the camera); f = parent object (e.g. a car group for a seated driver) */
export type Act = { k: string; x: number; z: number; y?: number; s?: number; flip?: boolean; roll?: number; hop?: number; yaw?: number; f?: THREE.Object3D; shadow?: boolean; clipY?: number | false; seatFree?: boolean };
type Actor = { g: THREE.Group; m: THREE.Mesh; mat: THREE.MeshBasicMaterial; dm: THREE.MeshDepthMaterial; clip?: THREE.Plane[] };

/** world-space y of a vehicle's inner roof (null if f is not a vehicle). Uses userData.roofTop (local, inner roof height)
 *  when the car kit provides it, else the top of the vehicle's bounding box minus a roof thickness (measured once). */
const roofCache = new WeakMap<THREE.Object3D, number>();
/** inner-roof height (vehicle-local y) above the driver's seat: userData.roofTop if the kit gives one,
 *  else the lowest mesh that covers the seat column and sits wholly above head-rest height
 *  (roof panel, canopy, upper-deck floor), else the top of the tallest body mesh. */
export function vehicleRoofLocal(f: THREE.Object3D): number | null {
  const seat = f.userData?.driverSeat;
  if (!(seat instanceof THREE.Vector3)) return null;
  if (typeof f.userData.roofTop === "number") return f.userData.roofTop;
  const c = roofCache.get(f); if (c != null) return c;
  f.updateMatrixWorld(true);
  const inv = f.matrixWorld.clone().invert(), rel = new THREE.Matrix4();
  let roof = Infinity, body = -Infinity;
  f.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry || !o.visible || o.userData?.noRoof || o.userData?.noInk && o.name === "character card") return;
    let p: THREE.Object3D | null = o; while (p && p !== f) { if (!p.visible) return; p = p.parent; }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox!.clone().applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld));
    if (bb.max.y - bb.min.y > 6 || bb.max.x - bb.min.x > 20) return;
    const over = bb.min.x - 0.02 <= seat.x && bb.max.x + 0.02 >= seat.x && bb.min.z - 0.02 <= seat.z && bb.max.z + 0.02 >= seat.z;
    if (over && bb.min.y > seat.y + 0.62) roof = Math.min(roof, bb.min.y);
    if (over && bb.max.y > seat.y + 0.62) body = Math.max(body, bb.max.y - 0.07);
  });
  const local = isFinite(roof) ? roof - 0.015 : isFinite(body) ? body : seat.y + 0.85;
  roofCache.set(f, local); return local;
}
export function vehicleRoofY(f: THREE.Object3D): number | null {
  const local = vehicleRoofLocal(f); if (local == null) return null;
  const s = f.userData.driverSeat as THREE.Vector3;
  return new THREE.Vector3(s.x, local, s.z).applyMatrix4(f.matrixWorld).y;
}

/** Face centre of every seated / people sprite sits at ~0.495 of the card height (measured over all *_drive sprites). */
export const FACE = 0.495;
/** Canonical placement of a seated card in a vehicle (vehicle-local Act, f: car): the face sits just under the
 *  driver's eye height so it shows through the side window, and the head stays under the inner roof.
 *  world.ts applies this to EVERY *_drive card parented to a vehicle, so sets never need their own seat maths. */
export function inSeat(car: THREE.Object3D, k: string, who: "driver" | "passenger" = "driver", s?: number): Act {
  const ud = car.userData, seat = ((who === "passenger" && ud.passengerSeat) || ud.driverSeat) as THREE.Vector3;
  const eyeY = ud.eye instanceof THREE.Vector3 ? ud.eye.y : seat.y + 0.66;
  const roof = vehicleRoofLocal(car) ?? seat.y + 0.9;
  const hH = Math.max(0.3, (FACE - spriteTop(k)) * CARD_H), fF = (FEET - FACE) * CARD_H;
  const chin = 0.22; // face-circle radius per unit scale (chin below the face centre)
  let sc = s ?? ud.driverScale ?? 0.6, fc: number;
  if (typeof ud.beltY === "number" && roof - ud.beltY > 0.2) {
    // whole head (chin to hat) inside the window band [beltY, roof], a little above centre
    const win = roof + 0.03 - ud.beltY;
    if (s == null) sc = Math.max(0.36, Math.min(sc, (win - 0.02) / (hH + chin)));
    const free = Math.max(0, win - (hH + chin) * sc);
    fc = ud.beltY + Math.max(0.01, free * 0.55) + chin * sc;
  } else {
    fc = Math.min(eyeY - 0.04, roof + 0.03 - hH * sc);
    if (s == null && fc < eyeY - 0.22) { fc = eyeY - 0.22; sc = Math.max(0.36, (roof + 0.03 - fc) / hH); }
  }
  return { k, f: car, x: seat.x - 0.05, y: fc - fF * sc, z: seat.z, s: sc, shadow: false };
}

export class Cast {
  private pool: Actor[] = [];
  geo = new THREE.PlaneGeometry(1, CARD_H).translate(0, CARD_H * (FEET - 0.5), 0);
  constructor(private parent: THREE.Object3D) {}
  private actor(i: number) {
    while (this.pool.length <= i) {
      const g = new THREE.Group(); this.parent.add(g);
      const mt = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: true });
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, side: THREE.DoubleSide });
      const m = new THREE.Mesh(this.geo, mt); m.customDepthMaterial = dm; m.castShadow = true; m.userData.noInk = true; m.name = "character card"; m.renderOrder = 2; g.add(m);
      this.pool.push({ g, m, mat: mt, dm });
    }
    return this.pool[i];
  }
  place(list: Act[], cam: THREE.Camera, local: THREE.Object3D, tint: THREE.Color) {
    const out: THREE.Group[] = [], v = new THREE.Vector3();
    list.forEach((a, i) => {
      const A = this.actor(i), T = tex.get(a.k); A.g.visible = !!T; if (!T) { out.push(A.g); return; }
      if (A.mat.map !== T.t) { A.mat.map = T.t; A.dm.map = T.t; A.mat.needsUpdate = true; A.dm.needsUpdate = true; }
      A.mat.color.copy(tint); A.m.castShadow = a.shadow ?? true;
      v.set(a.x, (a.y ?? 0) + (a.hop ?? 0), a.z); (a.f ?? local).localToWorld(v); A.g.position.copy(v);
      // a person inside a vehicle never pokes out through its roof: clip the card at the roof (world y)
      const cy = a.clipY === false ? null : a.clipY ?? (a.f ? vehicleRoofY(a.f) : null);
      if (cy != null) { if (!A.clip) A.clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), cy)]; A.clip[0].constant = cy; }
      const want = cy != null ? A.clip! : null;
      if (A.mat.clippingPlanes !== want) { A.mat.clippingPlanes = want; A.dm.clippingPlanes = want; A.mat.needsUpdate = true; A.dm.needsUpdate = true; }
      const yaw = a.yaw ?? Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      A.g.rotation.set(0, yaw, a.roll ?? 0); const s = a.s ?? 1; A.g.scale.set(s, s, s); A.m.scale.x = (a.flip ? -1 : 1) * CARD_H * T.asp;
      out.push(A.g);
    });
    for (let i = list.length; i < this.pool.length; i++) this.pool[i].g.visible = false;
    return out;
  }
}
