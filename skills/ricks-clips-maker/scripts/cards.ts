// The flat 2D cast in the 3D sets: each person is a camera-facing card built from the layers make_cast.py draws with
// the ricks-clips generator (body pose + face + hat). The face layer is swapped per frame (reactions, talk frames,
// blinks), so every card slot owns a canvas that is recomposed only when its (who, pose, face) key changes.
// Cards are unlit (the drawing carries its own shading: the head's radial fill and crescent, the torso gradient) and
// CAST REAL SHADOWS from their silhouettes (customDepthMaterial with alphaTest), so a key light throws the figure's
// dark shape onto the wall behind and the floor, as in the Rick's Clips frames. Keep `renderer.shadowMap.enabled`
// and a DirectionalLight / SpotLight with castShadow on, and the walls / floors with receiveShadow.
import * as THREE from "three";
import { MAN } from "./sprites";
/** a render layer kept for figures (no outline pass ever touches the world or the cast) */
export const NOINK = 3;

/** the 1000 px base canvas is CARD_H metres tall: a regular adult is ~1.78 m to the top of the head, head ~0.5 m */
export const CARD_H = 2.05, FEET = 0.955, BASE_W = 800, BASE_H = 1000;
const CW = 1200, CH = 1500, K = CW / BASE_W; // slot canvas: 1.5 x base

const imgs = new Map<string, HTMLImageElement>();
let loading: Promise<void> | null = null;
/** preload every layer PNG (base = URL prefix of public/pointing/chars/, e.g. staticFile("pointing/chars/")) */
export const loadCards = (base: string) => (loading ??= Promise.all(Object.entries(MAN).flatMap(([id, e]) => {
  const names = [...Object.keys(e.bodies).map((p) => `${id}_body_${p}`), ...e.faces.map((f) => `${id}_face_${f}`), ...(e.hat ? [`${id}_hat`] : [])];
  return names.map((n) => new Promise<void>((res) => { const im = new Image(); im.onload = () => { imgs.set(n, im); res(); }; im.onerror = () => { console.warn("missing", n); res(); }; im.src = `${base}${n}.png`; }));
})).then(() => undefined));

/** a person on stage. x/y/z world metres (feet), s scale, flip = mirror (faces the other way), roll = tilt (rad),
 *  sq = vertical squash/stretch, hop = extra lift (m), shadow = casts a shadow (default true) */
export type Put = { who: string; pose: string; face: string; p: [number, number, number]; s?: number; flip?: boolean; roll?: number; sq?: number; hop?: number; shadow?: boolean };
type Slot = { g: THREE.Group; m: THREE.Mesh; mat: THREE.MeshBasicMaterial; dm: THREE.MeshDepthMaterial; cv: HTMLCanvasElement; tex: THREE.CanvasTexture; key: string };

/** pick a face that exists for this person (falls back to a similar one) */
export const faceOf = (who: string, face: string) => {
  const e = MAN[who]; if (!e) return face; if (e.faces.includes(face)) return face;
  const alt: Record<string, string[]> = { yell: ["scream", "wow", "oh"], scream: ["yell", "wow", "oh"], nervous: ["stunned", "oh"], smirk: ["content", "unimpressed"],
    giggle: ["laugh", "content"], laugh: ["giggle", "big_laugh", "content"], big_laugh: ["laugh", "giggle", "content"], bored: ["unimpressed", "content"], unimpressed: ["bored", "content"],
    stunned: ["oh", "wow"], wow: ["oh", "stunned"], oh: ["wow", "stunned"], content: ["giggle", "laugh", "oh"], suspicious: ["unimpressed", "bored"], blissful: ["content"], lol: ["laugh", "big_laugh"] };
  for (const a of alt[face] ?? []) if (e.faces.includes(a)) return a;
  return e.faces[0];
};
export const poseOf = (who: string, pose: string) => { const e = MAN[who]; if (!e || e.bodies[pose]) return pose; if (pose.startsWith("seat_") && e.bodies.seat_rest) return "seat_rest"; return e.bodies.rest ? "rest" : Object.keys(e.bodies)[0]; };

/** head centre (card-local metres from the feet, before scale) and head radius, for framing + QA */
export const headLocal = (who: string, pose: string) => {
  const e = MAN[who], b = e?.bodies[poseOf(who, pose)];
  if (!e || !b) return { x: 0, y: 1.5, r: 0.26 };
  return { x: ((b.hx - BASE_W / 2) / BASE_H) * CARD_H, y: ((FEET * BASE_H - b.hy) / BASE_H) * CARD_H, r: ((e.head.w / 1.9) / 2 / BASE_H) * CARD_H };
};

export class Cards {
  root = new THREE.Group(); private pool: Slot[] = [];
  /** the card plane, moved so its origin is at the soles (FEET of the way down the canvas) */
  private geo = new THREE.PlaneGeometry(CARD_H * (BASE_W / BASE_H), CARD_H).translate(0, CARD_H * (FEET - 0.5), 0);
  tint = new THREE.Color("#ffffff");
  private slot(i: number) {
    while (this.pool.length <= i) {
      const cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: false, toneMapped: true });
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
      const m = new THREE.Mesh(this.geo, mat); m.customDepthMaterial = dm; m.castShadow = true; m.receiveShadow = false; m.layers.set(NOINK); m.renderOrder = 2; m.frustumCulled = false; m.userData.card = true;
      const g = new THREE.Group(); g.add(m); this.root.add(g);
      this.pool.push({ g, m, mat, dm, cv, tex, key: "" });
    }
    return this.pool[i];
  }
  private compose(S: Slot, who: string, pose: string, face: string) {
    const key = `${who}|${pose}|${face}`; if (S.key === key) return; S.key = key;
    const e = MAN[who], g = S.cv.getContext("2d")!; g.clearRect(0, 0, CW, CH); if (!e) return;
    const b = e.bodies[pose], body = imgs.get(`${who}_body_${pose}`); if (!b || !body) return;
    g.drawImage(body, 0, 0, CW, CH);
    const ox = (b.hx - e.head.hx) * K, oy = (b.hy - e.head.hy) * K, fw = e.head.w * K, fh = e.head.h * K;
    const f = imgs.get(`${who}_face_${face}`); if (f) g.drawImage(f, ox, oy, fw, fh);
    const h = imgs.get(`${who}_hat`); if (h) g.drawImage(h, ox, oy, fw, fh);
    S.tex.needsUpdate = true;
  }
  sync(list: Put[], cam: THREE.Camera) {
    list.forEach((u, i) => {
      const S = this.slot(i), pose = poseOf(u.who, u.pose), face = faceOf(u.who, u.face);
      this.compose(S, u.who, pose, face);
      S.g.visible = true; S.mat.color.copy(this.tint); S.m.castShadow = u.shadow ?? true;
      S.g.position.set(u.p[0], u.p[1] + (u.hop ?? 0), u.p[2]);
      const yaw = Math.atan2(cam.position.x - u.p[0], cam.position.z - u.p[2]);
      S.g.rotation.set(0, yaw, u.roll ?? 0, "YXZ");
      const s = u.s ?? 1, sq = u.sq ?? 1; S.g.scale.set(s * (u.flip ? -1 : 1) / Math.sqrt(sq), s * sq, s);
    });
    for (let i = list.length; i < this.pool.length; i++) this.pool[i].g.visible = false;
  }
}
