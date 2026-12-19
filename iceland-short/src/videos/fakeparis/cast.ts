// The flat 2D cast (PNG sprites from fakeparis-short/chars/make_fakeparis.py) standing in the 3D world: each actor is a
// camera-facing card with the feet on the ground, casting a real shadow from its silhouette.
// Sprites are 900x1500 (a 600x1000 frame at 1.5x) with the soles at 95.5 % down. Only the sprites the shots actually
// use are loaded (World.usedSprites samples every shot's cast).
import * as THREE from "three";
import { staticFile } from "remotion";

const tex = new Map<string, { t: THREE.Texture; asp: number; top: number }>();
function alphaTop(im: HTMLImageElement) {
  try {
    const W = 60, H = 100, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d")!; g.drawImage(im, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) return y / H;
  } catch { /* ignore */ }
  return 0.3;
}
export const spriteTop = (k: string) => tex.get(k)?.top ?? 0.3;
export const loadSprites = (names: string[]) => Promise.all(names.filter((n) => !tex.has(n)).map((name) => new Promise<void>((res) => {
  new THREE.TextureLoader().load(staticFile(`fakeparis/chars/${name}.png`), (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const im = t.image as HTMLImageElement; tex.set(name, { t, asp: im.width / im.height, top: alphaTop(im) }); res();
  }, undefined, () => { console.warn("missing sprite", name); res(); });
}))).then(() => undefined);
export const hasSprite = (k: string) => tex.has(k);

/** a card is CARD_H metres tall (the full frame); a standing adult reads ~2.2 m tall incl. the helmet (cartoon scale) */
export const CARD_H = 2.6, FEET = 0.955;
/** an actor: sprite key k at set-local (x, y, z); s = scale; flip = mirror; roll = tilt (rad); hop = extra y;
 *  yaw = fixed facing (default: faces the camera); f = parent object; clipY = world y above which the card is cut */
export type Act = { k: string; x: number; z: number; y?: number; s?: number; flip?: boolean; roll?: number; hop?: number; yaw?: number; f?: THREE.Object3D; shadow?: boolean; clipY?: number | false; tint?: THREE.ColorRepresentation; sq?: number; clipLo?: number };
/** sq = squash/stretch (+ taller & thinner, - squat & wider), feet stay planted */
type Actor = { g: THREE.Group; m: THREE.Mesh; mat: THREE.MeshBasicMaterial; dm: THREE.MeshDepthMaterial; clip?: THREE.Plane[]; clipLo?: THREE.Plane[] };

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
    const v = new THREE.Vector3();
    list.forEach((a, i) => {
      const A = this.actor(i), T = tex.get(a.k); A.g.visible = !!T; if (!T) return;
      if (A.mat.map !== T.t) { A.mat.map = T.t; A.dm.map = T.t; A.mat.needsUpdate = true; A.dm.needsUpdate = true; }
      A.mat.color.copy(tint); if (a.tint) A.mat.color.multiply(new THREE.Color(a.tint)); A.m.castShadow = a.shadow ?? true;
      v.set(a.x, (a.y ?? 0) + (a.hop ?? 0), a.z); (a.f ?? local).localToWorld(v); A.g.position.copy(v);
      const cy = a.clipY === false || a.clipY == null ? null : a.clipY, lo = a.clipLo ?? null;
      if (cy != null) { if (!A.clip) A.clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), cy)]; A.clip[0].normal.set(0, -1, 0); A.clip[0].constant = cy; }
      if (lo != null) { if (!A.clipLo) A.clipLo = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -lo)]; A.clipLo[0].constant = -lo; }
      const want = cy != null ? A.clip! : lo != null ? A.clipLo! : null;
      if (A.mat.clippingPlanes !== want) { A.mat.clippingPlanes = want; A.dm.clippingPlanes = want; A.mat.needsUpdate = true; A.dm.needsUpdate = true; }
      const yaw = a.yaw ?? Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      A.g.rotation.set(0, yaw, a.roll ?? 0); const s = a.s ?? 1, q = a.sq ?? 0; A.g.scale.set(s * (1 - 0.6 * q), s * (1 + q), s); A.m.scale.x = (a.flip ? -1 : 1) * CARD_H * T.asp;
    });
    for (let i = list.length; i < this.pool.length; i++) this.pool[i].g.visible = false;
  }
}
