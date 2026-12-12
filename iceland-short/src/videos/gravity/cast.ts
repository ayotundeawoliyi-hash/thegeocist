// The flat 2D cast (drawn by the ricks-clips skill's make_characters.py, rendered to PNG sprites) standing in the 3D world:
// each actor is a camera-facing card with the feet on the ground, casting a real shadow from its silhouette.
import * as THREE from "three";
import { staticFile } from "remotion";

const PLAN: Record<string, [string[], string[]]> = {
  farmer: [["rest", "front", "up", "half"], ["bored", "suspicious", "oh", "smirk", "unimpressed", "content", "stunned", "big_laugh", "wow", "grin"]],
  teacher: [["front", "rest", "up", "half"], ["smirk", "oh", "stunned", "suspicious", "nervous", "unimpressed", "content", "wow"]],
  kid: [["up", "rest"], ["scream", "wow", "big_laugh", "oh", "lol"]],
};
export const SPRITES: string[] = [];
for (const [id, [poses, faces]] of Object.entries(PLAN)) for (const p of poses) for (const f of faces) SPRITES.push(`${id}_${p}_${f}`);
for (let i = 0; i < 23; i++) SPRITES.push(`kids/k${i}`);
SPRITES.push("teacher_front_mad", "teacher_up_mad");

const tex = new Map<string, THREE.Texture>();
let loading: Promise<void> | null = null;
export const loadSprites = () => (loading ??= Promise.all(SPRITES.map((name) => new Promise<void>((res) => {
  new THREE.TextureLoader().load(staticFile(`gravity/chars/${name}.png`), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; tex.set(name, t); res(); }, undefined, () => { console.warn("missing sprite", name); res(); });
}))).then(() => undefined));

/** sprite frame: 600x1000 px, feet at y = 955 px */
export const CARD_H = 2.6, CARD_W = CARD_H * 0.6, FEET = 0.955;
/** hand positions in card units (x from centre, y above the feet) for the farmer's "half" pose (facing side) */
export const HAND_HALF = new THREE.Vector3(0.437, 1.14, 0.04);

export type Act = { k: string; x: number; z: number; y?: number; s?: number; flip?: boolean; roll?: number; hop?: number; yaw?: number; f?: THREE.Object3D };
type Actor = { g: THREE.Group; m: THREE.Mesh; mat: THREE.MeshBasicMaterial; dm: THREE.MeshDepthMaterial };

export class Cast {
  private pool: Actor[] = [];
  geo = new THREE.PlaneGeometry(CARD_W, CARD_H).translate(0, CARD_H * (FEET - 0.5), 0);
  constructor(private parent: THREE.Object3D) {}
  private actor(i: number) {
    while (this.pool.length <= i) {
      const g = new THREE.Group(); this.parent.add(g);
      const mt = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide });
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, side: THREE.DoubleSide });
      const m = new THREE.Mesh(this.geo, mt); m.customDepthMaterial = dm; m.castShadow = true; m.userData.noInk = true; m.userData.cast = true; m.name = "character card"; m.renderOrder = 2; g.add(m);
      this.pool.push({ g, m, mat: mt, dm });
    }
    return this.pool[i];
  }
  /** place this frame's actors; positions are world-local (true frame) and go through the tilted world matrix */
  place(list: Act[], cam: THREE.Camera, world: THREE.Object3D, groundY: (x: number, z: number) => number, tint: THREE.Color) {
    const out: THREE.Group[] = [], v = new THREE.Vector3();
    list.forEach((a, i) => {
      const A = this.actor(i), t = tex.get(a.k); A.g.visible = !!t; if (!t) return;
      if (A.mat.map !== t) { A.mat.map = t; A.dm.map = t; A.mat.needsUpdate = true; A.dm.needsUpdate = true; }
      A.mat.color.copy(tint);
      v.set(a.x, (a.y ?? groundY(a.x, a.z)) + (a.hop ?? 0), a.z); (a.f ?? world).localToWorld(v); A.g.position.copy(v);
      const yaw = a.yaw ?? Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      A.g.rotation.set(0, yaw, a.roll ?? 0); const s = a.s ?? 1; A.g.scale.set(s, s, s); A.m.scale.x = a.flip ? -1 : 1;
      out.push(A.g);
    });
    for (let i = list.length; i < this.pool.length; i++) this.pool[i].g.visible = false;
    return out;
  }
}
