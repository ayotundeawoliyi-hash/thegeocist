// Moving characters of the stolen-road short (road-short/chars/road_puppet.py parts) standing in a 3D street. Everything is a pure function of time:
//   const p = new RoadPuppet("mailman"); root.add(p); p.position.set(x, floorY, z); p.pose = {...}; p.update(t, cam)
// drawing units: x right, y down; head centre about (0, 16), shoulders y 146, hips y 290, soles y FOOT. Eyes blink and dart by themselves.
import * as THREE from "three";
import { staticFile } from "remotion";
import { Ribbon } from "./puppet";
type Box = [number, number, number, number]; type P2 = [number, number];
type Who = { bot: number; wt: number; wb: number; head: [number, number, number]; legs: number[]; hands: Record<string, { box: Box; held?: number }>; rest: Record<"L" | "R", { k: string; at: P2 }> };
let META: { moods: string[]; boxes: Record<"torso" | "head" | "boot" | "eyes" | "mouth", Box>; who: Record<string, Who> };
const TEX = new Map<string, THREE.Texture>(), PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
export const needRoadPuppets = (names: string[]) => { PRE.push(fetch(staticFile("road/pup/puppets.json")).then((r) => r.json()).then((m) => { META = m; return Promise.all(names.flatMap((n) => ["torso", "skull", "hat", "torso_b", "skull_b", "hat_b", "boot", "e_blink", ...m.moods.flatMap((k: string) => [`e_${k}`, `e_${k}_l`, `e_${k}_r`, `m_${k}`]), "m_t0", "m_t1", "m_t2", ...(n === "cop" ? ["m_c0", "m_c1", "m_t2c", "m_happyc"] : []), ...Object.keys(m.who[n].hands).map((h) => `h_${h}`)].map((k) => new THREE.TextureLoader().loadAsync(staticFile(`road/pup/${n}_${k}.png`)).then((x) => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; TEX.set(`${n}_${k}`, x); })))); })); };
export const UK = 0.003, FOOT = 485;
export type RHand = { /** wrist, drawing units */ at?: P2; /** fist | open | point | the held thing */ k?: string; /** extra turn, degrees */ a?: number; bend?: number };
export type RPose = { /** mood of the eyes (and of the mouth unless `mouth` is set) */ face: string; mouth?: string; /** -1 left | 0 ahead | 1 right; omit = idle darting */ look?: number; turn?: number; head?: number; lean?: number; bob?: number; squash?: number; tilt?: number; nod?: number; /** walk cycles done */ walk?: number; run?: boolean; /** feet leave the ground, 0..1 */ air?: number; L?: RHand; R?: RHand; blink?: boolean; /** turning round: 0 = facing us, 1 = back to us */ back?: number; tint?: THREE.ColorRepresentation; flip?: boolean };
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** value over time: each key is reached with a quick move and a small overshoot. keys = [time the move starts, value] */
export function key<T extends number | P2>(t: number, K: [number, T][], d = 0.34, over = 0.25): T {
  let v = K[0][1]; for (let i = 1; i < K.length; i++) { const u = (t - K[i][0]) / d; if (u <= 0) break; const k = u >= 1 ? 1 : 1 + (over + 1) * Math.pow(u - 1, 3) + over * Math.pow(u - 1, 2), b = K[i][1]; v = (Array.isArray(b) ? (b as P2).map((y, j) => (v as P2)[j] + (y - (v as P2)[j]) * k) : (v as number) + ((b as number) - (v as number)) * k) as T; } return v; }
export const at = <T,>(t: number, K: [number, T][]) => { let v = K[0][1]; for (const [a, x] of K) if (t >= a) v = x; return v; };
/** talking mouth for the spoken words: every word opens on its start and closes before the next */
export const says = (t: number, words: { w: string; s: number; e: number }[], a: number, b: number): string | undefined => { if (t < a - 0.03 || t > b) return; const w = words.find((x) => t >= x.s - 0.03 && t < x.e && x.s >= a - 0.05); if (!w) return "t0"; const n = Math.max(1, (w.w.match(/[aeiouy]+/gi) ?? [""]).length), u = cl((t - w.s + 0.03) / (w.e - w.s + 0.03)) * n % 1; return u < 0.18 ? "t1" : u < 0.62 ? "t2" : u < 0.85 ? "t1" : "t0"; };

export class RoadPuppet extends THREE.Group {
  pose: RPose = { face: "neutral" }; readonly q: Who; private seed: number; private card = new THREE.Group(); private body = new THREE.Group(); private headG = new THREE.Group(); private faceG = new THREE.Group();
  private mats: THREE.MeshBasicMaterial[] = []; private ink: THREE.MeshBasicMaterial; private torso: THREE.Mesh; private skull: THREE.Mesh; private hat: THREE.Mesh; private eyesM: THREE.Mesh; private mouthM: THREE.Mesh; private arms: Ribbon[]; private legs: Ribbon[]; private boots: THREE.Group[] = []; private hands: THREE.Group[] = []; private hm: Record<string, THREE.Mesh>[] = []; private pools: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = []; private s: number;
  constructor(readonly who: string, scale = 1) {
    super(); this.q = META.who[who]; this.seed = [...who].reduce((a, c) => a + c.charCodeAt(0), 0) % 97; this.s = UK * scale; const q = this.q, B = META.boxes, im = (this.ink = new THREE.MeshBasicMaterial({ color: "#1a1420", side: THREE.DoubleSide }));
    this.userData.noInk = true; this.add(this.card); this.card.add(this.body, this.headG);
    const quad = (b: Box, k: string, z: number) => { const m = new THREE.MeshBasicMaterial({ map: TEX.get(`${who}_${k}`), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }); this.mats.push(m); const g = new THREE.PlaneGeometry(b[2], b[3]).scale(1, -1, 1).translate(b[0] + b[2] / 2, b[1] + b[3] / 2, 0), me = new THREE.Mesh(g, m); me.position.z = z; me.renderOrder = 10 + (k[1] === "_" ? { h: 9, e: 3, m: 4 }[k[0]] ?? 0 : { boot: 0, torso: 1, skull: 2, hat: 5 }[k] ?? 0); me.castShadow = true; me.userData.noInk = m.userData.noInk = true; return me; };
    this.legs = [0, 1].map(() => new Ribbon(11.5, -2, im)); this.arms = [0, 1].map(() => new Ribbon(13, 3, im)); [...this.legs, ...this.arms].forEach((r) => this.card.add(r.mesh));
    for (let i = 0; i < 2; i++) { const g = new THREE.Group(); g.add(quad(B.boot, "boot", 0)); g.position.z = -1 - i * 0.3; this.boots.push(g); this.card.add(g);
      const h = new THREE.Group(), set: Record<string, THREE.Mesh> = {}; for (const [k, v] of Object.entries(q.hands)) { const m = (set[k] = quad(v.box, "h_" + k, 0)); m.visible = false; h.add(m); } this.hands.push(h); this.hm.push(set); this.card.add(h); }
    this.torso = quad(B.torso, "torso", 0); this.body.add(this.torso);
    const lay = (k: string, b: Box, z: number, p: THREE.Object3D) => { const m = quad(b, k, z); m.position.y = 0; p.add(m); return m; };
    const hh = new THREE.Group(); hh.position.y = -81; hh.scale.set(0.9, 0.9, 1); this.headG.add(hh); this.skull = lay("skull", B.head, 0, hh); hh.add(this.faceG); this.eyesM = lay("e_neutral", B.eyes, 0.5, this.faceG); this.mouthM = lay("m_neutral", B.mouth, 0.6, this.faceG); this.eyesM.castShadow = this.mouthM.castShadow = false; this.hat = lay("hat", B.head, 1, hh);
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "rgba(12,8,20,.95)"); r.addColorStop(0.5, "rgba(12,8,20,.7)"); r.addColorStop(1, "rgba(12,8,20,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const pt = new THREE.CanvasTexture(c);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(i ? 0.42 : 1.1, i ? 0.24 : 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = -1; m.userData.noInk = m.material.userData.noInk = true; this.pools.push(m); this.add(m); }
  }
  /** world point of a head-art position (mouth is about (4, 66)) or of a wrist, after update() */
  headPoint(x: number, y: number) { this.updateWorldMatrix(true, true); return this.faceG.localToWorld(new THREE.Vector3(x, y, 2)); }
  wrist(i: 0 | 1) { this.updateWorldMatrix(true, true); return this.hands[i].getWorldPosition(new THREE.Vector3()); }
  update(t: number, cam: THREE.Camera) {
    const p = this.pose, q = this.q, sd = this.seed, s = this.s, D2R = Math.PI / 180; this.mats.forEach((m) => m.color.set(p.tint ?? "#ffffff"));
    this.updateWorldMatrix(true, false); const v = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld).applyMatrix4(this.matrixWorld.clone().invert()); this.card.rotation.y = Math.atan2(v.x, v.z);
    const walking = p.walk != null, ph = (p.walk ?? 0) * Math.PI * 2, br = Math.sin(t * 2.2 + sd), sq = (p.squash ?? 0) - br * 0.004, turn = cl(p.turn ?? 0, -1, 1), at_ = Math.abs(turn), air = p.air ?? 0;
    const bob = (p.bob ?? 0) + br * 1.4 - (walking ? Math.abs(Math.sin(ph)) * (p.run ? 20 : 11) : 0), lean = ((p.lean ?? 0) + Math.sin(t * 0.9 + sd) * 0.5 + (walking ? Math.sin(ph) * 2.4 : 0)) * D2R;
    const bk = Math.cos(cl(p.back ?? 0) * Math.PI), isB = bk < 0, wide = Math.sign(bk || 1) * Math.max(0.16, Math.abs(bk)); for (const [m, k] of [[this.torso, "torso"], [this.skull, "skull"], [this.hat, "hat"]] as [THREE.Mesh, string][]) (m.material as THREE.MeshBasicMaterial).map = TEX.get(`${this.who}_${k}${isB ? "_b" : ""}`)!; this.faceG.visible = !isB;
    this.card.scale.set(wide * (p.flip ? -1 : 1) * s * (1 + sq * 0.55), -s * (1 - sq), s); this.card.position.y = FOOT * s * (1 - sq);
    // blinks: every 1.6 - 3.4 s, each person at their own moments, sometimes twice in a row; eyes dart now and then
    const slot = Math.floor((t + sd * 0.37) / 2.4), tb = (t + sd * 0.37) - slot * 2.4 - (0.3 + hash(slot + sd) * 1.7), blink = p.blink ?? ((tb > 0 && tb < 0.13) || (hash(slot * 3 + sd) > 0.7 && tb > 0.26 && tb < 0.38));
    const ds = Math.floor((t + sd * 0.51) / 0.8), dart = hash(ds * 7 + sd), look = p.look ?? (dart < 0.2 ? -1 : dart > 0.8 ? 1 : 0), closed = ["laugh", "proud", "panic"].includes(p.face), side = look < -0.3 ? "_l" : look > 0.3 ? "_r" : "";
    const map = (m: THREE.Mesh, k: string) => { (m.material as THREE.MeshBasicMaterial).map = TEX.get(`${this.who}_${k}`) ?? TEX.get(`${this.who}_e_neutral`)!; };
    map(this.eyesM, blink && !closed ? "e_blink" : `e_${p.face}${side}`); map(this.mouthM, `m_${p.mouth ?? p.face}`);
    const ht = cl(p.head ?? turn * 0.9 + look * 0.12, -1, 1); this.faceG.position.x = ht * 30; this.faceG.scale.x = 1 - Math.abs(ht) * 0.14; this.hat.position.x = ht * 5; this.torso.scale.x = 1 - at_ * 0.16; this.torso.position.x = turn * 4;
    const hip = q.bot, rot = (x: number, y: number) => [x * Math.cos(lean) - (y - hip) * Math.sin(lean), hip + x * Math.sin(lean) + (y - hip) * Math.cos(lean) + bob], o = rot(0, 0); this.body.rotation.z = lean; this.body.position.set(o[0], o[1], 0);
    const hp = rot(q.head[0], q.head[1] + 81), talk = p.mouth === "t2" ? -2.5 : 0; this.headG.position.set(hp[0], hp[1] + br * 0.8 + (p.nod ?? 0) + talk, 2); this.headG.rotation.z = (q.head[2] * (1 - at_ * 0.6) + (p.tilt ?? 0) + Math.sin(t * 1.4 + sd) * 0.8) * D2R + lean * 0.6;
    (["L", "R"] as const).forEach((k, i) => { const sg = i ? 1 : -1, h = p[k] ?? {}, rest = q.rest[k], kind = h.k ?? rest.k, held = !!q.hands[kind].held, S = rot(sg * (q.wt / 2 - 6) * (1 - at_ * 0.15) + turn * 6, 148);
      const sw = walking ? Math.cos(ph + i * Math.PI) : 0, d0 = h.at ?? [rest.at[0] + sw * (held ? 5 : 16) + Math.sin(t * 1.7 + sd + i) * 1.6, rest.at[1] + (walking ? -Math.abs(sw) * (held ? 6 : 18) : 0)], H = h.at ? [d0[0], d0[1] + bob * 0.8] : rot(d0[0], d0[1] );
      const dx = H[0] - S[0], dy = H[1] - S[1], d = Math.max(1, Math.hypot(dx, dy)), l = Math.max(70, d * 0.525), hg = Math.sqrt(Math.max(0, l * l - d * d / 4)), want = h.bend ?? sg; let nx = -dy / d, ny = dx / d; if (nx * want < 0 || (Math.abs(nx) < 0.12 && ny < 0)) { nx = -nx; ny = -ny; }
      const E = [S[0] + dx / 2 + nx * hg, S[1] + dy / 2 + ny * hg]; this.arms[i].set(S, E, H, 28); this.arms[i].mesh.position.z = isB ? -3 - i * 0.1 : 3 + i * 0.1; const g = this.hands[i]; g.position.set(H[0], H[1], isB ? -4 - i * 0.3 : 4 + i * 0.3); for (const [n, m] of Object.entries(this.hm[i])) m.visible = n === kind;
      const fa = Math.atan2(H[1] - E[1], H[0] - E[0]); g.rotation.z = (held ? Math.sin(t * 1.9 + sd) * 0.02 : fa) + (h.a ?? 0) * D2R; g.scale.y = !held && Math.abs(fa) > Math.PI / 2 ? -1 : 1; });
    q.legs.forEach((lx, i) => { const sg = Math.sign(lx), a = ph + i * Math.PI, up = walking ? Math.max(0, Math.sin(a)) : 0, st = walking ? -Math.cos(a) : 0, D = at_ > 0.3 ? Math.sign(turn) : 0, sX = (D ? 44 : 7) * (p.run ? 1.5 : 1), lift = up * (p.run ? 58 : 34) + air * (i ? 34 : 22);
      const X = lx * (walking ? (D ? 0.45 : 0.8) : 1) + st * sX * (D || 1) + air * sg * 8, Y = FOOT - 72 - lift, b = this.boots[i], hx = rot(lx * 0.82, hip - 6), kn = (up * 20 + air * 22) * (D || sg); b.position.x = X; b.position.y = Y; b.scale.x = D ? D : sg; b.rotation.z = (D || sg) * (up * 0.42 + air * 0.35);
      this.legs[i].set(hx, [(hx[0] + X) / 2 + kn, (hx[1] + Y) / 2 - up * 4], [X, Y - 14], 26);
      const c = this.pools[i + 1], ry = this.card.rotation.y, wx = X * s * (p.flip ? -1 : 1) * wide; c.position.set(Math.cos(ry) * wx + Math.sin(ry) * 0.04, 0.02, -Math.sin(ry) * wx + Math.cos(ry) * 0.04); c.rotation.y = ry; c.material.opacity = cl(1 - lift / 60, 0.1, 1) * cl(1 - this.position.y * 0.0); });
    this.pools[0].position.set(0, 0.015, 0.03); this.pools[0].material.opacity = 0.55 * (1 - air * 0.6);
  }
}
