// Flat paper-puppet characters for the vodka short: the approved drawings (vodka-short/chars/vodka_puppet.py layers) standing
// in a 3D set. Torso, head and boots are drawn cards; arms and legs are flat ink ribbons with round elbows and black ball
// hands, so every pose keeps the exact 2D look. The whole figure turns to the camera and casts a real shadow.
//   const p = new Puppet("planner"); parent.add(p); p.position.set(x, floorY, z)      // origin = floor under the boots
//   p.pose = { face, tilt, nod, lean, bob, squash, flip, legs, L: hand, R: hand }; p.update(t, cam)
//   legs: a number = walk/run cycles done (distance / stride); talk: mouth frame. mouthAt(t, words) lip-syncs to the narrator.
//   hand: [x, y] in drawing units (x right, y down; the head centre is about (0, 16), hips y 300), or a world Vector3
import * as THREE from "three";
import { staticFile } from "remotion";
type Box = [number, number, number, number];
type Who = { faces: string[]; bot: number; wt: number; wb: number; head: [number, number, number]; legs: [number, number, number][] };
const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
let META: { boxes: Record<"torso" | "head" | "boot", Box>; who: Record<string, Who> };
const TEX = new Map<string, THREE.Texture>();
const load = (k: string) => new THREE.TextureLoader().loadAsync(staticFile(`vodka/cast/${k}.png`)).then((x) => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; TEX.set(k, x); });
export const needPuppets = (names: string[]) => { PRE.push(fetch(staticFile("vodka/cast/puppets.json")).then((r) => r.json()).then((m) => { META = m;
  return Promise.all(names.flatMap((n) => [`${n}_torso`, `${n}_boot`, `${n}_skull`, `${n}_hat`, ...(BACKS.includes(n) ? ["torso", "boot", "skull", "hat"].map((k) => `${n}_${k}_back`) : []), ...m.who[n].faces.flatMap((f: string) => [`${n}_${f}`, `${n}_${f}_b`])].map(load))); })); };

/** people who also have back views */
const BACKS = ["planner", "customer"];
export const PK = 0.0031, FOOT = 484;                      // metres per drawing unit; the soles' y in drawing units
const INKC = "#1a1420";
type Hand = [number, number] | THREE.Vector3;
export type PPose = { face: string; tilt?: number; nod?: number; lean?: number; bob?: number; squash?: number; flip?: boolean; legs?: "stand" | "none" | number;
  /** -1 = turned left .. 1 = turned right (the face slides round the head, the body narrows) */ turn?: number; headTurn?: number;
  /** mouth 0 closed | 1 half | 2 open, with eyes from talkEyes */ talk?: number; /** 0 facing us .. 1 back to the camera (facing into the scene); between, the body swivels round */ back?: number; talkEyes?: "smug" | "stern" | "shock"; run?: boolean;
  L?: Hand; R?: Hand; bendL?: number; bendR?: number; /** metres the hands stand in front of the body (to hold something thick) */ front?: number; tint?: THREE.ColorRepresentation; blink?: boolean };
const inkM = () => { const m = new THREE.MeshBasicMaterial({ color: INKC, side: THREE.DoubleSide }); m.userData.noInk = true; return m; };

/** a flat stroke with a round start, rebuilt in place every frame */
class Ribbon {
  mesh: THREE.Mesh; private n = 26; private pos: Float32Array;
  constructor(private w: number, z: number, mat: THREE.Material) {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array((this.n + 1) * 6 + 13 * 3); const idx: number[] = [];
    for (let i = 0; i < this.n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const c = (this.n + 1) * 2; for (let k = 0; k < 12; k++) idx.push(c, c + 1 + (k % 12), c + 1 + ((k + 1) % 12));
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.position.z = z; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.userData.noInk = true;
  }
  /** a -> elbow e -> b, straight pieces joined by a rounded elbow */
  set(a: number[], e: number[], b: number[], round: number) {
    const tow = (q: number[]) => { const L = Math.hypot(q[0] - e[0], q[1] - e[1]) || 1, k = Math.min(round, L * 0.6) / L; return [e[0] + (q[0] - e[0]) * k, e[1] + (q[1] - e[1]) * k]; };
    const p = tow(a), q = tow(b), P: number[][] = [], n = this.n, w = this.w / 2;
    for (let i = 0; i <= n; i++) { const u = i / n;
      if (u < 0.25) { const k = u / 0.25; P.push([a[0] + (p[0] - a[0]) * k, a[1] + (p[1] - a[1]) * k]); }
      else if (u <= 0.75) { const k = (u - 0.25) / 0.5, i1 = 1 - k; P.push([i1 * i1 * p[0] + 2 * i1 * k * e[0] + k * k * q[0], i1 * i1 * p[1] + 2 * i1 * k * e[1] + k * k * q[1]]); }
      else { const k = (u - 0.75) / 0.25; P.push([q[0] + (b[0] - q[0]) * k, q[1] + (b[1] - q[1]) * k]); } }
    for (let i = 0; i <= n; i++) { const A = P[Math.max(0, i - 1)], B = P[Math.min(n, i + 1)], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / L * w, ny = (B[0] - A[0]) / L * w;
      this.pos.set([P[i][0] + nx, P[i][1] + ny, 0, P[i][0] - nx, P[i][1] - ny, 0], i * 6); }
    const o = (n + 1) * 6; this.pos.set([a[0], a[1], 0], o); for (let k = 0; k < 12; k++) this.pos.set([a[0] + Math.cos(k / 12 * 6.2832) * w, a[1] + Math.sin(k / 12 * 6.2832) * w, 0], o + 3 + k * 3);
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

export class Puppet extends THREE.Group {
  pose: PPose = { face: "" }; /** keep facing this world point while the camera moves in close */ gaze?: THREE.Vector3; private card = new THREE.Group(); private body = new THREE.Group(); private headG = new THREE.Group();
  private face: THREE.Mesh; private skull: THREE.Mesh; private feet: THREE.Mesh[] = []; private hat: THREE.Mesh; private torso: THREE.Mesh; private mats: THREE.MeshBasicMaterial[] = []; private inks: THREE.MeshBasicMaterial[] = []; private arms: Ribbon[]; private legs: Ribbon[]; private boots: THREE.Group[] = []; private hands: THREE.Group[] = []; private contact: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  readonly q: Who; private seed: number; private size: number; private ground!: THREE.Mesh;
  constructor(readonly who: string, scale = 1) {
    super(); this.q = META.who[who]; this.seed = who.length * 1.7 + who.charCodeAt(1) * 0.13; const im = inkM(); this.inks.push(im);
    this.size = PK * scale; this.card.scale.set(PK * scale, -PK * scale, PK * scale); this.add(this.card); this.card.add(this.body);
    const quad = (box: Box, tex: string, z: number) => { const m = new THREE.MeshBasicMaterial({ map: TEX.get(tex), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide }); this.mats.push(m); m.userData.noInk = true;
      const g = new THREE.PlaneGeometry(box[2], box[3]); g.scale(1, -1, 1); g.translate(box[0] + box[2] / 2, box[1] + box[3] / 2, 0); const me = new THREE.Mesh(g, m); me.position.z = z; me.castShadow = true; me.userData.noInk = true; return me; };
    const B = META.boxes;
    this.legs = this.q.legs.map(() => new Ribbon(11.5, -2, im)); this.legs.forEach((l) => this.card.add(l.mesh));
    this.q.legs.forEach((l) => { const g = new THREE.Group(), b = quad(B.boot, who + "_boot", 0); if (l[0] > 0) b.scale.x = -1; g.add(b); this.feet.push(b); g.position.z = -1; this.boots.push(g); this.card.add(g); });
    this.torso = quad(B.torso, who + "_torso", 0); this.body.add(this.torso);
    this.arms = [0, 1].map(() => new Ribbon(13, 3, im)); this.arms.forEach((a) => this.card.add(a.mesh));
    for (let k = 0; k < 2; k++) { const h = new THREE.Group(), c = new THREE.Mesh(new THREE.CircleGeometry(20, 32), im), sm = new THREE.MeshBasicMaterial({ color: "#5a526a", transparent: true, opacity: 0.55, side: THREE.DoubleSide }), s = new THREE.Mesh(new THREE.CircleGeometry(5.5, 20), sm);
      s.scale.x = 1.35; s.position.set(-7, -9, 0.6); c.castShadow = true; for (const m of [c, s]) m.userData.noInk = true; h.add(c, s); h.position.z = 4; this.hands.push(h); this.card.add(h); }
    const [hx, hy, rot] = this.q.head; this.headG.position.set(hx, hy + 90 * 1, 2); const layer = (k: string, z: number) => { const m = quad(B.head, `${who}_${k}`, z); if (k === "skull") { const mm = m.material as THREE.MeshBasicMaterial; mm.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3,0.5,0.2)), li = smoothstep(0.0, 0.05, c.b - c.g) * smoothstep(0.12, 0.4, l); diffuseColor.rgb = mix(c, l * vec3(1.05, 0.99, 0.95), li * 0.7); }"); }; mm.customProgramCacheKey = () => "skin"; } m.position.y = -90; m.scale.set(0.9, 0.9, 1); this.headG.add(m); return m; };
    this.skull = layer("skull", 0); this.face = layer(this.q.faces[0], 0.5); this.hat = layer("hat", 1); this.face.castShadow = false;
    void rot; { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "rgba(8,6,8,0.95)"); r.addColorStop(0.5, "rgba(8,6,8,0.78)"); r.addColorStop(1, "rgba(12,9,10,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), s = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.62).rotateX(-Math.PI / 2), m); s.position.set(0, 0.02, 0.04); s.renderOrder = -1; s.userData.noInk = m.userData.noInk = true; this.add(s); this.ground = s; (s.material as THREE.MeshBasicMaterial).opacity = 0.6;
      for (let i = 0; i < 2; i++) { const k = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.3).rotateX(-Math.PI / 2), m.clone()); k.renderOrder = -1; k.userData.noInk = k.material.userData.noInk = true; this.add(k); this.contact.push(k); } } this.card.add(this.headG); this.pose.face = this.q.faces[0]; this.userData.noInk = true;
  }
  /** world position of a hand after update (for held props) */
  hand(side: "L" | "R", v = new THREE.Vector3()) { this.hands[side === "L" ? 0 : 1].getWorldPosition(v); return v; }
  /** a group on the hand that props can hang from: units are metres, x right, y up, facing the camera */
  socket(side: "L" | "R") { const h = this.hands[side === "L" ? 0 : 1]; let s = h.userData.s as THREE.Group | undefined; if (!s) { s = new THREE.Group(); s.scale.set(1 / PK, -1 / PK, 1 / PK); h.add(s); h.userData.s = s; } return s; }
  /** world position of a point on the head art (px in the head box: x right, y down, 0,0 = the head's pivot) after update() */
  headPoint(x: number, y: number) { this.updateWorldMatrix(true, true); return this.headG.localToWorld(new THREE.Vector3(x * 0.9, (y - 90) * 0.9, 1)); }
  update(t: number, cam: THREE.Camera) {
    const p = this.pose, q = this.q; if (typeof p.legs === "number") { p.bob = -Math.abs(Math.sin(p.legs * Math.PI * 2)) * (p.run ? 20 : 8); p.lean ??= (p.turn ?? 0) * (p.run ? 11 : 4); }
    const v = this.gaze ? this.gaze.clone() : new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    this.updateWorldMatrix(true, false); const inv = this.matrixWorld.clone().invert(); v.applyMatrix4(inv); this.card.rotation.y = Math.atan2(v.x, v.z);
    const s = this.size, br = Math.sin(t * 2.1 + this.seed) * 1.2, sq = p.squash ?? 0, bob = (p.bob ?? 0) + br;
    this.card.scale.x = (p.flip ? -1 : 1) * s * (1 + sq * 0.5); this.card.scale.y = -s * (1 - sq);
    this.card.position.y = FOOT * s * (1 - sq);
    // blink every ~2.6 s, 4 frames
    const bt = (t + this.seed) % 2.6, shut = p.blink ?? bt < 0.12, face = p.talk != null ? `t_${p.talkEyes ?? "smug"}_${p.talk}` : q.faces.includes(p.face) ? p.face : q.faces[0];
    const bt2 = Math.max(-1, Math.min(1, p.turn ?? 0)), ht = Math.max(-1, Math.min(1, p.headTurn ?? bt2)), at = Math.abs(ht);
    this.face.position.x = ht * 27; this.face.scale.x = 0.9 * (1 - at * 0.13); this.hat.position.x = ht * 3; this.hat.scale.x = 0.9 * (1 - at * 0.03);
    this.torso.scale.x = 1 - Math.abs(bt2) * 0.16; this.torso.position.x = bt2 * 4;
    (this.face.material as THREE.MeshBasicMaterial).map = TEX.get(`${this.who}_${face}${shut ? "_b" : ""}`)!;
    const bk = BACKS.includes(this.who) ? Math.max(0, Math.min(1, p.back ?? 0)) : 0, rear = bk > 0.5, nar = 1 - 0.42 * Math.sin(bk * Math.PI), sfx = rear ? "_back" : ""; for (const [m, k] of [[this.torso, "torso"], [this.skull, "skull"], [this.hat, "hat"], ...this.feet.map((f) => [f, "boot"])] as [THREE.Mesh, string][]) (m.material as THREE.MeshBasicMaterial).map = TEX.get(`${this.who}_${k}${sfx}`)!; this.face.visible = !rear; if (bk > 0) { this.torso.scale.x *= nar; const h = 1 - 0.12 * Math.sin(bk * Math.PI); this.skull.scale.x = 0.9 * h; this.hat.scale.x *= h; if (!rear) this.face.position.x = 27 * Math.sign(ht || 1) * (0.4 + bk); } else this.skull.scale.x = 0.9;
    const tint = new THREE.Color(p.tint ?? "#ffffff"); this.mats.forEach((m) => m.color.copy(tint));
    const lean = (p.lean ?? 0) * Math.PI / 180, hip = q.bot, rot = (x: number, y: number) => [x * Math.cos(lean) - (y - hip) * Math.sin(lean), hip + x * Math.sin(lean) + (y - hip) * Math.cos(lean) + bob];
    const o = rot(0, 0); this.body.rotation.z = lean; this.body.position.set(o[0], o[1], 0);
    const hp = rot(q.head[0], q.head[1] + 90); this.headG.position.set(hp[0], hp[1] + br * 0.6 + (p.nod ?? 0), 2); this.headG.rotation.z = ((q.head[2] + (p.tilt ?? 0)) * Math.PI) / 180 + lean * 0.6 + Math.sin(t * 1.3 + this.seed) * 0.012;
    this.card.updateWorldMatrix(true, true); const cinv = this.card.matrixWorld.clone().invert();
    ([["L", -1], ["R", 1]] as ["L" | "R", number][]).forEach(([k, sg], i) => {
      const S = rot(sg * (q.wt / 2 + 4) * (1 - Math.abs(bt2) * 0.2) * nar + bt2 * 7, 146 - sg * bt2 * 3), h = p[k]; let H: number[];
      if (h instanceof THREE.Vector3) { const w = h.clone().applyMatrix4(cinv); H = [w.x, w.y]; } else if (!h && typeof p.legs === "number") { const sw = Math.cos(p.legs * Math.PI * 2 + (i ? Math.PI : 0)) * (p.run ? 62 : 38) * (Math.abs(bt2) > 0.3 ? Math.sign(bt2) : 1); H = [S[0] + sw + sg * 8, S[1] + (p.run ? 62 - Math.abs(sw) * 0.5 : 112 - Math.abs(sw) * 0.25)]; } else H = h ? [h[0], h[1] + bob] : rot(sg * (q.wb / 2 + 16), 262);
      // two equal bones; the elbow bends outward (or as asked); a far reach just stretches
      const dx = H[0] - S[0], dy = H[1] - S[1], d = Math.max(1, Math.hypot(dx, dy)), L = Math.max(74, d * 0.53), hgt = Math.sqrt(Math.max(0, L * L - d * d / 4)), bend = (k === "L" ? p.bendL : p.bendR) ?? sg;
      let nx = -dy / d, ny = dx / d; if (nx * bend < 0 || (Math.abs(nx) < 0.15 && ny < 0)) { nx = -nx; ny = -ny; }
      this.arms[i].set(S, [S[0] + dx / 2 + nx * hgt, S[1] + dy / 2 + ny * hgt], H, 30); const hz = (p.front ?? 0) / s; const far = rear ? Math.abs(H[0]) < q.wt * 0.62 && H[1] < 250 : !p.front && sg * bt2 > 0.3 && Math.abs(H[0]) > q.wt * 0.4; this.arms[i].mesh.position.z = far ? -1.5 : 3 + hz; this.hands[i].position.set(H[0], H[1], far ? -1.2 : 4 + hz + (p.front ? 14 : 0)); });
    const fk = Math.max(0, Math.min(1, (Math.abs(bt2) - 0.12) / 0.4)), fs = fk * fk * (3 - 2 * fk), step = Math.sin(fs * Math.PI) * 13; this.ground.visible = p.legs !== "none"; const legs = p.legs ?? "stand", D = Math.abs(bt2) > 0.3 ? Math.sign(bt2) : 1, run = !!p.run, ph = typeof legs === "number" ? legs : 0, walking = typeof legs === "number";
    q.legs.forEach(([hx, fx, fy], i) => { const on = legs !== "none"; this.legs[i].mesh.visible = this.boots[i].visible = this.contact[i].visible = on; if (!on) return;
      const a = ph * Math.PI * 2 + i * Math.PI, lift = walking ? Math.max(0, Math.sin(a)) * (run ? 54 : 22) : 0, sw = walking ? -Math.cos(a) * (run ? 66 : 42) * D : 0, sg = Math.sign(hx), X = walking ? hx * 0.5 + sw : fx * (1 - fs * 0.3) + bt2 * 5, Y = FOOT - 72 + 1 - lift - (walking ? 0 : sg === Math.sign(bt2 || 1) ? step : step * 0.35); { const side = sg > 0 ? -1 : 1, want = walking || fs > 0 ? -D : side, k = walking ? 1 : fs, sx = side * (1 - k) + want * k; this.boots[i].children[0].scale.x = Math.abs(sx) < 0.82 ? (sx < 0 ? -0.82 : 0.82) : sx; }
      const h = rot(hx, hip - 4), r = walking ? D * (Math.sin(a) > 0 ? Math.cos(a) > 0 ? 0.55 : -0.2 : 0) : 0; this.boots[i].position.set(X, Y, -1); this.boots[i].rotation.z = r + (walking ? 0 : (sg < 0 ? 0.14 : -0.04)); void fy;
      { const up = Math.max(0, FOOT - 71 - Y), c = this.contact[i], ry = this.card.rotation.y, wx = (X + 2) * this.card.scale.x; c.position.set(Math.cos(ry) * wx + Math.sin(ry) * 0.03, 0.022, -Math.sin(ry) * wx + Math.cos(ry) * 0.045); c.rotation.y = ry; c.material.opacity = Math.max(0.12, 1 - up / 45); c.scale.setScalar(1 + up / 90); c.position.y = 0.024; }
      this.legs[i].set(h, [(h[0] + X) / 2 + (walking ? D * (6 + lift * 0.35) : sg * 2), (h[1] + Y) / 2], [X + (walking ? 0 : sg < 0 ? 5 : -1), Y - 16], 40); });
  }
}

/** mouth frame while the words in [a, b] are spoken: open and close about nine times a second in a loose pattern */
export const mouthAt = (t: number, a: number, b: number) => (t < a || t > b ? undefined : [0, 2, 1, 2, 0, 1, 2, 1][Math.floor((t - a) * 9.5) % 8]);
/** quick human turn: anticipate, whip round, settle (0 -> 1) */
export const turnK = (t: number, t0: number, d = 0.28) => { const u = Math.min(1, Math.max(0, (t - t0) / d)); return u >= 1 ? 1 : u * u * (3 - 2 * u) * (1 + 0.12 * Math.sin(u * Math.PI)); };
