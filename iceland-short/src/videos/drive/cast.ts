// The flat 2D cast (PNG sprites from drive-short/chars/make_drive.py) standing in the 3D world: each actor is a
// camera-facing card with the feet on the ground, casting a real shadow from its silhouette.
// Sprites are 1000 px tall with the feet (or hooves / wheels) at 95.5 % down; the width can vary (people 600, horses 1500).
import * as THREE from "three";
import { staticFile } from "remotion";
import { SPRITES } from "./sprites";

const tex = new Map<string, { t: THREE.Texture; asp: number }>();
let loading: Promise<void> | null = null;
export const loadSprites = () => (loading ??= Promise.all(SPRITES.map((name) => new Promise<void>((res) => {
  new THREE.TextureLoader().load(staticFile(`drive/chars/${name}.png`), (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const im = t.image as HTMLImageElement; tex.set(name, { t, asp: im.width / im.height }); res();
  }, undefined, () => { console.warn("missing sprite", name); res(); });
}))).then(() => undefined));
export const hasSprite = (k: string) => tex.has(k);

/** a card is CARD_H metres tall (the full 1000 px frame); a standing adult reads ~2.3 m tall incl. head (cartoon scale) */
export const CARD_H = 2.6, FEET = 0.955;
/** an actor: sprite key k at set-local (x, y, z); s = scale; flip = mirror; roll = tilt (rad); hop = extra y;
 *  yaw = fixed facing (default: faces the camera); f = parent object (e.g. a car group for a seated driver) */
export type Act = { k: string; x: number; z: number; y?: number; s?: number; flip?: boolean; roll?: number; hop?: number; yaw?: number; f?: THREE.Object3D; shadow?: boolean };
type Actor = { g: THREE.Group; m: THREE.Mesh; mat: THREE.MeshBasicMaterial; dm: THREE.MeshDepthMaterial };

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
      const yaw = a.yaw ?? Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      A.g.rotation.set(0, yaw, a.roll ?? 0); const s = a.s ?? 1; A.g.scale.set(s, s, s); A.m.scale.x = (a.flip ? -1 : 1) * CARD_H * T.asp;
      out.push(A.g);
    });
    for (let i = list.length; i < this.pool.length; i++) this.pool[i].g.visible = false;
    return out;
  }
}
