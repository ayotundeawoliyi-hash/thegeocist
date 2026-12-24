// Character actor rig for the winter short (all 31 shots).
//
// A character is a body in 3D with drawn cards for what the drawing does best:
//   - torso, head, face and hat are lit cards (realcars charMat) drawn by winter-short/chars/cast.py --actor in TEN turnaround
//     views (front, 20 both ways, 3/4 both ways, profile both ways, 3/4 back both ways, back). The view shown is picked from
//     the body's heading against the camera; the head (with face and hat) has its own heading, so it can look round while the
//     torso stays put. The hat is a separate layer on the head: the cap bill points sideways in profile, the campaign brim
//     reads as a disc, and from behind the back of the hat and the hair show.
//   - arms, hands, legs and boots are real 3D: thick ink tubes on two-bone IK (elbows and knees bend the natural way),
//     round solid ink-ball hands (2D style, no fingers; held props sit in the ball), lit boots with an ink outline.
//     Shoulders and hips are real points on the turning body, so limbs follow the turned body and the far ones are hidden
//     behind it.
//   - feet are planted on the ground by a gait driven by distance walked (no skating): each foot stays still through its
//     stance and swings in an arc to the next plant; turning while walking places the plants along the curve. Turning on
//     the spot takes two small steps.
//   - sitting puts the hips on the seat with thighs level, knees about square, shins down, feet flat, torso leaning a little
//     forward and hands on the thighs (or on whatever the arm goals say). Crouch, squat, kneel and bend are real poses.
//   - shadows: the limbs cast their own. Each card has a hidden shadow twin that faces the sun and shows the view the sun
//     sees (so the shadow of a figure walking across the sun is its profile). Each foot and the seat get a soft contact
//     shadow, so the figure is grounded in sun and in deep shade.
//
// API
//   preloadActor(who, faces?)        at module load. faces: keys like "m_angry_talk" ("rest" = resting face), or "all"
//   const a = createActor(who, { head?: 0.42 }); parent.add(a); a.position.set(x, floorY, z)   // origin = floor under the hips
//   every frame, in the set's update (after moving props the hands hold):
//     a.pose = { face, talk, blink, heading | facing, lookAt, headTurn, nod, lean, bend, squash, crouch,
//                legs: "stand"|"crouch"|"squat"|"kneel"|"sit"|"none", sit: { height, feetFwd?, floor? }, right, left };
//     a.update(t, ctx.cam)
//   heading: radians in the parent's space (0 faces +z, PI/2 faces +x). facing: a direction. With neither, a walk faces
//   along its path, otherwise heading 0. lookAt: a world point the head turns to (within 80 deg of the body).
//   ArmGoal: null (hangs relaxed, swings while walking; on the thighs when seated) |
//     { at: point (world), hand?: HandPose, aim?: dir the fingers point, palm?: dir the palm faces, elbow?: pole dir } |
//     { obj: Object3D, hand?: HandPose }   the hand socket snaps to obj (socket x = obj x): one Object3D per hand on a held
//                                          object gives two-handed holds (shovel, steering wheel, ice scraper)
//   HandPose: "relaxed" | "fist" | "point" | "open" | "wave" | "pinch" | { grip: radius m }
//   a.socket(side)                    parent a prop here (x axis = grip axis): it moves with the hand, fingers in front of it
//   a.walk(points, t0, speed?, ramp?) walk a polyline (parent space) from t0; step length and cadence follow the distance
//   a.turnTo(t0, heading | dir, dur?) a timed turn on the spot (in-between views, two small steps, a slight squash)
//   a.react("hop" | "jolt" | "squash", t0, amp?)
//   a.enter({ t0, from, seat, height, heading, dur? })  get into a vehicle: stand at `from` (floor point outside the door,
//       parent space) facing the seat, duck, step the near leg in, sit on the seat (seat = floor point under the hips inside,
//       height = seat top above that floor), swing the other leg in and turn to `heading`. a.exit({ t0, seat, to, height,
//       heading, dur? }) is the reverse. The door itself belongs to the vehicle: open it before t0 and close it after.
//   a.mouthWorld(v) / a.headWorld(v)  after update: world points for breath puffs and speech
//   a.sitHeight                       the seat height (m) at which the shins are vertical with feet flat
import * as THREE from "three";
import { staticFile } from "remotion";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { charMat } from "../realcars";

type V3 = [number, number, number];
type LayerKind = "torso" | "head" | "hat" | "face";
type Lay = {
  who: string; bot: number; top: number; wt: number; wb: number; ground: number; kid: boolean; depth: number;
  shoulder: [number, number]; hand: [number, number]; hip: [number, number]; mouth: [number, number]; boots: string; feet: string;
  layers: Record<LayerKind, { vb: [number, number, number, number]; scale: number }>; views: number[]; faceViews: number[]; faces: string[];
};
export type HandPose = "relaxed" | "fist" | "point" | "open" | "wave" | "pinch" | { grip: number };
type Dir = THREE.Vector3 | V3;
export type ArmGoal = null | undefined | { at: Dir; hand?: HandPose; aim?: Dir; palm?: Dir; elbow?: Dir } | { obj: THREE.Object3D; hand?: HandPose; elbow?: Dir };
export type Pose = {
  face?: string; talk?: boolean | number; blink?: boolean;   // talk: true = random flap, or a number 0/1/2 = mouth openness this frame (from the voice)
  heading?: number; facing?: Dir; back?: boolean; lookAt?: Dir; headTurn?: number; nod?: number; turn?: -1 | 0 | 1;
  lean?: number; bend?: number; squash?: number; crouch?: number; stance?: number; stagger?: number;   // stance: foot spread x; stagger: right foot forward (m) for a braced stance
  legs?: "stand" | "crouch" | "squat" | "kneel" | "sit" | "none"; sit?: { height?: number; feetFwd?: number; floor?: number };
  right?: ArmGoal; left?: ArmGoal;
};
export const ACTOR_FACES_BASIC = ["rest", "blink", "talk", "talk2", "m_happy", "m_shock", "m_angry", "m_worried", "m_shock_talk", "m_happy_talk"];

const PRE: Promise<unknown>[] = ((globalThis as unknown as { __preload?: Promise<unknown>[] }).__preload ??= []);
const DIR = "winter/actor/";
const LAY = new Map<string, Lay>(), TEX = new Map<string, THREE.Texture | null>();
const fname = (a: number) => (a >= 0 ? `a${a}` : `am${-a}`);
// at most 6 downloads at a time (hundreds of layer PNGs at once exhaust the browser's resources)
let active = 0; const waiting: (() => void)[] = [];
const slot = () => new Promise<void>((res) => { if (active < 6) { active++; res(); } else waiting.push(() => { active++; res(); }); });
const free = () => { active--; const n = waiting.shift(); if (n) n(); };
const loadTex = (p: string) => {
  if (TEX.has(p)) return Promise.resolve();
  TEX.set(p, null);
  return slot().then(() => new THREE.TextureLoader().loadAsync(staticFile(DIR + p + ".png"))).then((x) => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; TEX.set(p, x); }).catch(() => undefined).finally(free);
};
const asked = new Map<string, Set<string>>();
/** Queue a character's layers (call at module load). faces: keys like "m_angry_talk" ("rest" = the resting face), or "all". */
export function preloadActor(who: string, faces: string[] | "all" = ACTOR_FACES_BASIC) {
  const want = asked.get(who) ?? new Set<string>(); const first = !asked.has(who); asked.set(who, want);
  const fresh = faces === "all" ? ["*"] : faces.filter((f) => !want.has(f)); fresh.forEach((f) => want.add(f));
  if (!fresh.length && !first) return;
  PRE.push(fetch(staticFile(`${DIR}${who}.json`)).then((r) => r.json()).then((L: Lay) => {
    LAY.set(who, L);
    const fl = faces === "all" ? L.faces : [...new Set(["rest", ...fresh])].filter((f) => L.faces.includes(f));
    const n: string[] = first ? ["head", ...L.views.flatMap((a) => [`torso_${fname(a)}`, `hat_${fname(a)}`])] : [];
    for (const f of fl) for (const a of L.faceViews) n.push(`face_${f}_${fname(a)}`);
    return Promise.all(n.map((x) => loadTex(`${who}/${x}`)));
  }).catch((e) => console.warn("actor missing", who, e)));
}

// ---------------------------------------------------------------------------------------------- small helpers
const v3 = (d: Dir, o = new THREE.Vector3()) => (Array.isArray(d) ? o.set(d[0], d[1], d[2]) : o.copy(d));
const hash = (n: number) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const sstep = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpA = (a: number, b: number, u: number) => a + wrapA(b - a) * u;
const bump = (a: number, b: number, x: number) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI));
const yawOf = (x: number, z: number) => Math.atan2(x, z);
// flat 2D ink, like the drawn character sheets: unlit, so arms, legs and ball hands stay solid dark under any light (no grey sheen, no flashlight glare)
const INK = new THREE.MeshBasicMaterial({ color: "#1d1823" });
INK.userData.noInk = true;
const OUTLINE = new THREE.MeshBasicMaterial({ color: "#16121a", side: THREE.BackSide });
OUTLINE.userData.noInk = true;

/** 2D look (user note: "characters look 3D"): only a soft hint of roundness across the card, so figures read as flat drawings */
const FLAT_SHADE = "0.28";
/** charMat with its rounded-body shading scaled to a layer (charMat assumes the body's half width is a quarter of the card). */
function layerMat(div: number) {
  const m = charMat(null), base = m.onBeforeCompile, d = div.toFixed(3);
  m.onBeforeCompile = (sh, r) => { base.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace("(vMapUv.x - 0.5) / 0.25", `(vMapUv.x - 0.5) / ${d} * ${FLAT_SHADE}`); };
  m.customProgramCacheKey = () => "wactor_" + d + "_" + FLAT_SHADE; return m;
}

let blobTex: THREE.Texture | null = null;
function blob() {
  if (blobTex) return blobTex;
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,0.75)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); blobTex = new THREE.CanvasTexture(c); return blobTex;
}
function blobMesh(w: number, d: number, op: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#05060a", alphaMap: blob(), transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.renderOrder = 0; m.userData.noInk = true; m.userData.op = op; return m;
}

/** A thick ink tube along a quadratic curve (root -> joint -> end), rebuilt in place every frame. */
class InkTube {
  readonly mesh: THREE.Mesh; private pos: Float32Array; private nor: Float32Array; private N = 16; private R = 10;
  constructor(private radius: number, private taper = 1) {
    const N = this.N, R = this.R, g = new THREE.BufferGeometry();
    this.pos = new Float32Array((N + 1) * (R + 1) * 3); this.nor = new Float32Array(this.pos.length);
    const idx: number[] = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, INK); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.userData.noInk = true;
  }
  set(a: THREE.Vector3, e: THREE.Vector3, b: THREE.Vector3) {
    const c = e.clone().multiplyScalar(2).sub(a.clone().add(b).multiplyScalar(0.5));   // control point so the curve passes through e
    const N = this.N, R = this.R, p = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), bn = new THREE.Vector3();
    let prevN: THREE.Vector3 | null = null;
    for (let i = 0; i <= N; i++) {
      const u = i / N, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u, rad = this.radius * (1 + (this.taper - 1) * u);
      p.set(0, 0, 0).addScaledVector(a, w0).addScaledVector(c, w1).addScaledVector(b, w2);
      t.copy(c).sub(a).multiplyScalar(2 * (1 - u)).addScaledVector(b.clone().sub(c), 2 * u).normalize();
      if (!prevN) { n.set(0, 0, 1); if (Math.abs(n.dot(t)) > 0.9) n.set(1, 0, 0); n.addScaledVector(t, -n.dot(t)).normalize(); }
      else { n.copy(prevN).addScaledVector(t, -prevN.dot(t)).normalize(); }   // parallel transport: no twisting
      prevN = n.clone(); bn.crossVectors(t, n);
      for (let j = 0; j <= R; j++) {
        const q = (j / R) * Math.PI * 2, cx = Math.cos(q), sy = Math.sin(q), o = (i * (R + 1) + j) * 3;
        const nx = n.x * cx + bn.x * sy, ny = n.y * cx + bn.y * sy, nz = n.z * cx + bn.z * sy;
        this.nor[o] = nx; this.nor[o + 1] = ny; this.nor[o + 2] = nz;
        this.pos[o] = p.x + nx * rad; this.pos[o + 1] = p.y + ny * rad; this.pos[o + 2] = p.z + nz * rad;
      }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.computeBoundingSphere();
  }
}

// ---------------------------------------------------------------------------------------------- the hand
// Hand frame (metres, built from drawing units u): origin = wrist, +y = toward the fingers, +z = out of the palm,
// x = y cross z (the thumb is on +x for a right hand, -x for a left hand). Three chunky fingers and a thumb, two segments
// each, curl toward +z. A grip closes each segment until it touches a cylinder (axis along x) in front of the palm.
type Chain = { root: THREE.Group; j2: THREE.Group; base: THREE.Vector3; bx: THREE.Vector3; by: THREE.Vector3; bz: THREE.Vector3; l1: number; l2: number; r: number };
const BALL_HANDS = true, BALL_R = 17, FLAT_FEET = false;
/** per-video style switches. flatBoots: boots drawn flat (unlit boot colour, ink outline), like the 2D drawn boots of the sprite kit */
export const ACTOR_STYLE = { flatBoots: false, sideBoots: false, legW: 1, bootScale: 1, stance: 1 };   // sideBoots: flat boots drawn in side view (toe forward)
/** each character's own boot colour (separates the boot from the black ink leg) */
const BOOT_COLORS: Record<string, string> = { ron: "#8a5424", dale: "#c08a45", earl: "#4f6386", gus: "#6e3b2a", mort: "#5a6b3c", bud: "#7b2f2f", stan: "#3f5a6e", vic: "#8c6a3a",
  brute: "#6b4226", soldier1: "#5e3c22", soldier2: "#5e3c22", captain: "#4a2e1c", lord: "#3e2a1e", spy: "#4f4030", peasant1: "#8a6236", peasant2: "#7a5230" };   // drawing units
const FU = { palm: [15, 14.5, 10], palmY: 10, knY: 20, fx: [-9.5, 0, 9.5], fr: 5.6, l1: 10.5, l2: 9.5, tr: 6.0, tl1: 9.5, tl2: 8.5 };
class InkHand {
  readonly g = new THREE.Group(); readonly socket = new THREE.Object3D();
  private fingers: Chain[] = []; private thumb: Chain; private u: number;
  constructor(u: number, readonly s: 1 | -1) {
    this.u = u; const g = this.g;
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), INK); palm.scale.set(FU.palm[0] * u, FU.palm[1] * u, FU.palm[2] * u); palm.position.set(0, FU.palmY * u, 0);
    const wrist = new THREE.Mesh(new THREE.SphereGeometry(5.6 * u, 12, 8), INK);
    g.add(palm, wrist);
    const mk = (base: THREE.Vector3, by: THREE.Vector3, bz: THREE.Vector3, l1: number, l2: number, r: number): Chain => {
      const bx = new THREE.Vector3().crossVectors(by, bz).normalize(); bz = new THREE.Vector3().crossVectors(bx, by).normalize();
      const root = new THREE.Group(); root.position.copy(base); root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, by, bz));
      const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(r, l1, 4, 10), INK); s1.position.y = l1 / 2;
      const j2 = new THREE.Group(); j2.position.y = l1;
      const s2 = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.96, l2, 4, 10), INK); s2.position.y = l2 / 2;
      j2.add(s2); root.add(s1, j2); g.add(root); return { root, j2, base: base.clone(), bx, by: by.clone(), bz, l1, l2, r };
    };
    for (const fx of FU.fx) this.fingers.push(mk(new THREE.Vector3(s * fx * u, FU.knY * u, 0.5 * u), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), FU.l1 * u, FU.l2 * u, FU.fr * u));
    this.thumb = mk(new THREE.Vector3(s * 13 * u, 5 * u, 5 * u), new THREE.Vector3(s * 0.62, 0.72, 0.3).normalize(), new THREE.Vector3(-s * 0.45, 0, 1).normalize(), FU.tl1 * u, FU.tl2 * u, FU.tr * u);
    g.add(this.socket);
    if (BALL_HANDS) {   // 2D-style hands: one round solid ink ball, no fingers (user note); props pass into the ball
      for (const c of [...this.fingers, this.thumb]) c.root.visible = false;
      palm.scale.setScalar(BALL_R * u); palm.position.set(0, FU.palmY * u, 0); wrist.visible = false;
    }
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.noInk = true; } });
  }
  private set(c: Chain, a1: number, a2: number, splay = 0) {
    c.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(c.bx, c.by, c.bz));
    c.root.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(a1, 0, splay, "ZYX")));
    c.j2.rotation.set(a2, 0, 0);
  }
  private pts(c: Chain, a1: number, a2: number) {
    const d1 = c.by.clone().multiplyScalar(Math.cos(a1)).addScaledVector(c.bz, Math.sin(a1));
    const d2 = c.by.clone().multiplyScalar(Math.cos(a1 + a2)).addScaledVector(c.bz, Math.sin(a1 + a2));
    const j = c.base.clone().addScaledVector(d1, c.l1), tip = j.clone().addScaledVector(d2, c.l2 + c.r * 0.6);
    return { j, tip, seg1: [0.35, 0.7, 1].map((k) => c.base.clone().addScaledVector(d1, c.l1 * k)), seg2: [0.35, 0.7, 1].map((k) => j.clone().addScaledVector(d2, (c.l2 + c.r * 0.5) * k)) };
  }
  private wrap(c: Chain, cy: number, cz: number, R: number) {
    const hit = (ps: THREE.Vector3[]) => ps.some((p) => Math.hypot(p.y - cy, p.z - cz) < R + c.r * 0.92);
    let a1 = 0, a2 = 0;
    for (; a1 < 1.75; a1 += 0.02) if (hit(this.pts(c, a1, 0).seg1)) break;
    for (; a2 < 1.95; a2 += 0.02) if (hit(this.pts(c, a1, a2).seg2)) break;
    return [a1, a2] as const;
  }
  pose(p: HandPose, t = 0) {
    const u = this.u, F = this.fingers, T = this.thumb;
    this.socket.position.set(0, FU.palmY * u, (FU.palm[2] + 2) * u); this.socket.quaternion.identity();
    if (BALL_HANDS) {   // the held prop sits in the ball: its grip axis through the ball, a little in front of the centre
      const R = typeof p === "object" ? Math.max(0.004, p.grip) : 0.006;
      this.socket.position.set(0, FU.palmY * u, Math.min(R * 0.6, BALL_R * u * 0.5)); return;
    }
    if (typeof p === "object") {   // power grip round a cylinder of radius p.grip along the hand x axis
      const R = Math.max(0.004, p.grip), cy = (FU.knY - 6) * u, cz = FU.palm[2] * u * 0.86 + R;
      F.forEach((c, i) => { const [a1, a2] = this.wrap(c, cy, cz, R); this.set(c, a1, a2, (i - 1) * 0.04 * this.s); });
      const [b1, b2] = this.wrap(T, cy, cz, R); this.set(T, b1, b2);
      this.socket.position.set(0, cy, cz); return;
    }
    if (p === "pinch") {   // thumb and index tips meet; the socket sits where they meet (cards, a pen)
      const idx = F[this.s > 0 ? 2 : 0]; this.set(idx, 0.75, 0.75); const P = this.pts(idx, 0.75, 0.75).tip;
      F.forEach((c) => { if (c !== idx) this.set(c, 1.45, 1.5); });
      let best = 1e9, bb = [0, 0];
      for (let a = 0; a < 1.6; a += 0.04) for (let b = 0; b < 1.6; b += 0.04) { const d = this.pts(T, a, b).tip.distanceTo(P); if (d < best) { best = d; bb = [a, b]; } }
      this.set(T, bb[0], bb[1]); const q = this.pts(T, bb[0], bb[1]).tip; this.socket.position.copy(P).add(q).multiplyScalar(0.5); return;
    }
    const W = Math.sin(t * 9) * 0.06;
    const A: Record<string, [number, number, number, number, number]> = {
      relaxed: [0.42, 0.5, 0.3, 0.25, 0.05], fist: [1.62, 1.75, 0.95, 0.9, 0], open: [0.06, 0.06, 0.05, 0.0, 0.14], wave: [0.04 + W, 0.04, 0.02, 0, 0.16], point: [1.6, 1.7, 0.85, 0.7, 0],
    };
    const [c1, c2, t1, t2, sp] = A[p] ?? A.relaxed;
    F.forEach((c, i) => {
      const k = p === "relaxed" ? 1 + (i - 1) * 0.18 * this.s : 1;
      if (p === "point" && i === (this.s > 0 ? 2 : 0)) this.set(c, 0.02, 0.0, 0); else this.set(c, c1 * k, c2 * k, (i - 1) * sp * this.s);
    });
    this.set(T, t1, t2);
  }
}

// ---------------------------------------------------------------------------------------------- boots
/** a drawn 2D boot (side view, toe pointing +x, ankle at x = 92 px, ground at the bottom), as in the sprite kit */
const bootTexCache = new Map<string, THREE.Texture>();
function bootTex(color: string) {
  let t = bootTexCache.get(color); if (t) return t;
  if (ACTOR_STYLE.sideBoots) { t = sideBootTex(color); bootTexCache.set(color, t); return t; }
  const c = document.createElement("canvas"); c.width = 192; c.height = 256; const g = c.getContext("2d")!; g.translate(192, 0); g.scale(-1, 1);   // drawn toe-left, mirrored so the toe points +x like the rig expects
  // the ninja-short boot: a rounded leather column seen from the front, rounded top, glossy cylinder shading, two
  // thin straps, one light streak, a little toe bump at the foot and fringe strokes, thick ink outline. Ground at y 240.
  const x = 96, w = 92, top = 52, bot = 236, toe = 14;
  const path = () => { g.beginPath(); g.moveTo(x - w / 2 + 14, top); g.quadraticCurveTo(x - w / 2, top, x - w / 2, top + 20); g.lineTo(x - w / 2 - 1, bot - 26);
    g.quadraticCurveTo(x - toe - w / 2 - 12, bot - 12, x - toe - w / 2 - 4, bot + 2); g.lineTo(x + w / 2 - 3, bot + 2);
    g.quadraticCurveTo(x + w / 2 + 5, bot - 6, x + w / 2 + 2, bot - 26); g.lineTo(x + w / 2, top + 20); g.quadraticCurveTo(x + w / 2, top, x + w / 2 - 14, top); g.closePath(); };
  const base = new THREE.Color(color), hx = (c2: THREE.Color) => "#" + c2.getHexString();
  const dark = hx(base.clone().lerp(new THREE.Color("#000000"), 0.45)), lite = hx(base.clone().lerp(new THREE.Color("#ffffff"), 0.32));
  g.save(); path(); g.clip();
  const gr = g.createLinearGradient(x - w / 2 - 20, 0, x + w / 2 + 6, 0); gr.addColorStop(0, dark); gr.addColorStop(0.3, lite); gr.addColorStop(0.55, color); gr.addColorStop(1, dark);
  g.fillStyle = gr; g.fillRect(0, 0, 192, 256);
  g.fillStyle = lite; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(x, top + 4, w * 0.46, 13, 0, 0, 7); g.fill(); g.globalAlpha = 1;   // top lip
  g.strokeStyle = "rgba(255,255,255,0.3)"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(x - w * 0.2, top + 30); g.lineTo(x - w * 0.22, bot - 24); g.stroke();   // streak
  const sh = g.createLinearGradient(0, bot - 26, 0, bot + 4); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.35)"); g.fillStyle = sh; g.fillRect(0, bot - 26, 192, 32);
  for (const y of [top + 40, top + 62]) { g.strokeStyle = "#1d1823"; g.lineWidth = 9; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y + 8, x + w / 2, y); g.stroke();   // straps
    g.strokeStyle = "#d8b878"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y + 8, x + w / 2, y); g.stroke(); }
  g.restore();
  g.strokeStyle = lite; g.globalAlpha = 0.6; g.lineWidth = 3; for (let k = 0; k < 3; k++) { const xx = x - toe - w * 0.2 + k * 10; g.beginPath(); g.moveTo(xx, bot - 24); g.lineTo(xx - 4, bot - 4); g.stroke(); } g.globalAlpha = 1;
  g.lineWidth = 10; g.lineJoin = "round"; g.strokeStyle = "#1d1823"; path(); g.stroke();
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; bootTexCache.set(color, t); return t;
}

/** a medieval leather boot in side view (drawn toe-left, then mirrored so the toe points +x): a turned-down cuff, a
 *  slim shaft with cylinder shading, an ankle strap and buckle, a rounded toe that tips up a little, a dark sole and heel,
 *  thick ink outline. Same frame as bootTex: 192x256 canvas, the leg comes down at x 96, ground at y 240. */
function sideBootTex(color: string) {
  const c = document.createElement("canvas"); c.width = 192; c.height = 256; const g = c.getContext("2d")!; g.translate(192, 0); g.scale(-1, 1);
  const base = new THREE.Color(color), hx = (c2: THREE.Color) => "#" + c2.getHexString();
  const dark = hx(base.clone().lerp(new THREE.Color("#000000"), 0.42)), lite = hx(base.clone().lerp(new THREE.Color("#ffffff"), 0.3)), cuffC = hx(base.clone().lerp(new THREE.Color("#f2d6a8"), 0.38));
  const INKC = "#1d1823", SX0 = 70, SX1 = 124, TOP = 86, GR = 238;
  const body = () => { g.beginPath(); g.moveTo(SX0, TOP); g.lineTo(SX0 + 1, 172);
    g.bezierCurveTo(SX0 - 6, 188, 40, 194, 26, 206); g.bezierCurveTo(12, 216, 8, 226, 16, 232); g.lineTo(22, GR);
    g.lineTo(SX1 + 4, GR); g.bezierCurveTo(SX1 + 8, GR - 8, SX1 + 6, 210, SX1 + 2, 196); g.lineTo(SX1, TOP); g.closePath(); };
  g.save(); body(); g.clip();
  const gr = g.createLinearGradient(SX0 - 10, 0, SX1 + 6, 0); gr.addColorStop(0, lite); gr.addColorStop(0.35, color); gr.addColorStop(1, dark);
  g.fillStyle = gr; g.fillRect(0, 0, 192, 256);
  const ft = g.createLinearGradient(0, 196, 0, GR); ft.addColorStop(0, "rgba(255,255,255,0.12)"); ft.addColorStop(1, "rgba(0,0,0,0.22)"); g.fillStyle = ft; g.fillRect(0, 196, 192, 50);
  g.strokeStyle = "rgba(255,255,255,0.32)"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(SX0 + 12, TOP + 18); g.lineTo(SX0 + 12, 168); g.stroke();   // shine
  g.beginPath(); g.moveTo(30, 212); g.quadraticCurveTo(48, 200, 66, 199); g.stroke();
  g.fillStyle = "#2a1f1c"; g.fillRect(0, GR - 9, 192, 12);                                          // sole
  g.fillStyle = "#2a1f1c"; g.fillRect(SX1 - 22, GR - 18, 30, 20);                                   // heel
  g.strokeStyle = INKC; g.lineWidth = 9; g.beginPath(); g.moveTo(SX0 - 2, 168); g.quadraticCurveTo(97, 176, SX1 + 2, 166); g.stroke();   // ankle strap
  g.strokeStyle = cuffC; g.lineWidth = 4.5; g.beginPath(); g.moveTo(SX0 - 2, 168); g.quadraticCurveTo(97, 176, SX1 + 2, 166); g.stroke();
  g.restore();
  g.fillStyle = "#e8c66a"; g.strokeStyle = INKC; g.lineWidth = 3.5; g.beginPath(); g.rect(SX0 + 6, 164, 13, 13); g.fill(); g.stroke();   // buckle
  g.lineWidth = 10; g.lineJoin = "round"; g.strokeStyle = INKC; body(); g.stroke();
  // turned-down cuff: wider than the shaft, a scalloped lower edge
  const cuff = () => { g.beginPath(); g.moveTo(SX0 - 10, 62); g.lineTo(SX1 + 10, 62); g.lineTo(SX1 + 12, 100);
    for (let k = 0; k <= 4; k++) { const x0 = SX1 + 12 - (k * (SX1 - SX0 + 24)) / 4; g.quadraticCurveTo(x0 - 8, 110, x0 - 15, 100); }
    g.closePath(); };
  g.save(); cuff(); g.clip(); const cg = g.createLinearGradient(SX0 - 10, 0, SX1 + 12, 0); cg.addColorStop(0, hx(new THREE.Color(cuffC).lerp(new THREE.Color("#ffffff"), 0.25))); cg.addColorStop(1, hx(new THREE.Color(cuffC).lerp(new THREE.Color("#000000"), 0.3)));
  g.fillStyle = cg; g.fillRect(0, 0, 192, 256); g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(SX0 - 10, 72); g.lineTo(SX1 + 10, 72); g.stroke(); g.restore();
  g.lineWidth = 9; g.strokeStyle = INKC; cuff(); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function makeBoot(k: number, color: string, slipper: boolean) {
  if (ACTOR_STYLE.flatBoots) {   // 2D: one drawn card, turned to the camera every frame (see Actor.update)
    const g = new THREE.Group(); g.userData.flat = true;
    const bs = ACTOR_STYLE.bootScale, W = 100 * k * bs, H = 133 * k * bs, geo = new THREE.PlaneGeometry(W, H); geo.translate(0, H / 2, 0);
    const card = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bootTex(color), alphaTest: 0.5, roughness: 1, metalness: 0, side: THREE.DoubleSide }));
    card.position.y = -H * (16 / 256); card.userData.noInk = true; card.castShadow = true; card.name = "card"; g.add(card);
    card.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bootTex(color), alphaTest: 0.5 });
    return g;
  }
  const g = new THREE.Group();   // origin: ground under the ankle, +z = toe
  const w = 40 * k, h = (slipper ? 30 : 56) * k, l = (slipper ? 76 : 70) * k, fwd = 13 * k;
  // 2D look (user note): the feet are solid ink like the legs, the end of the drawn leg line, not a lit 3D boot
  const flat = ACTOR_STYLE.flatBoots;
  const mat = FLAT_FEET ? INK : flat ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: slipper ? 0.95 : 0.62, metalness: 0, envMapIntensity: 0.7 }); if (!FLAT_FEET) mat.userData.noInk = true;
  const shaft = new THREE.Mesh(new RoundedBoxGeometry(w, h, l * 0.62, 3, 12 * k), mat); shaft.position.set(0, h / 2, -l * 0.1);
  const toe = new THREE.Mesh(new RoundedBoxGeometry(w * 1.04, h * (slipper ? 0.8 : 0.5), l * 0.62, 3, 11 * k), mat); toe.position.set(0, h * (slipper ? 0.4 : 0.25), fwd + l * 0.12);
  const sole = new THREE.Mesh(new RoundedBoxGeometry(w * 1.1, 7 * k, l * 1.08, 2, 3 * k), FLAT_FEET ? INK : flat ? new THREE.MeshBasicMaterial({ color: slipper ? "#d9cbb4" : "#211b1a" }) : new THREE.MeshStandardMaterial({ color: slipper ? "#d9cbb4" : "#211b1a", roughness: 0.85 }));
  sole.position.set(0, 3.5 * k, fwd * 0.55);
  g.add(shaft, toe, sole);
  for (const m of [shaft, toe, sole]) {   // inverted-hull ink outline, like the drawn boots
    m.castShadow = true; m.receiveShadow = true; m.userData.noInk = true;
    const o = new THREE.Mesh(m.geometry, OUTLINE); o.scale.setScalar(1 + 5.5 * k / Math.max(0.02, Math.min(w, h))); o.userData.noInk = true; m.add(o);
  }
  if (!slipper && !FLAT_FEET && !flat) {   // a lighter wear stripe on the shaft
    const s = new THREE.Mesh(new THREE.PlaneGeometry(6 * k, h * 0.55), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.35), transparent: true, opacity: 0.55 }));
    s.position.set(-w * 0.18, h * 0.55, -l * 0.1 + l * 0.31 + 0.0008); s.userData.noInk = true; g.add(s);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------- the actor
type Ev = { kind: string; t0: number; amp: number };
type TurnEv = { t0: number; h: number | null; d: THREE.Vector3 | null; dur: number };
type Route = { pts: THREE.Vector3[]; cum: number[]; len: number; t0: number; v: number; ramp: number; step: number };
type Car = { kind: "enter" | "exit"; t0: number; dur: number; out: THREE.Vector3; seat: THREE.Vector3; height: number; heading: number };
type Foot = { p: THREE.Vector3; yaw: number; lift: number; pitch: number };
const _sd = new THREE.Vector3(), _bc = new THREE.Vector3(), _bp = new THREE.Vector3();
let sunCache: { root: THREE.Object3D; light: THREE.DirectionalLight | null } | null = null;

export class Actor extends THREE.Group {
  pose: Pose = {};
  readonly who: string; readonly L: Lay | undefined; readonly k: number; readonly ok: boolean;
  private seed: number;
  private frame = new THREE.Group();          // the body: origin at the hips, +z forward, +x the character's left (limbs hang off it)
  private cards = new THREE.Group();          // the drawn body: same origin, faces the camera
  private headG = new THREE.Group();          // the head layers: origin at the neck
  private torso!: THREE.Mesh; private head!: THREE.Mesh; private face!: THREE.Mesh; private hat!: THREE.Mesh;
  private twins: Record<"torso" | "head" | "hat", THREE.Mesh> = {} as Record<"torso" | "head" | "hat", THREE.Mesh>;
  private twinMats: Record<"torso" | "head" | "hat", THREE.MeshDepthMaterial> = {} as Record<"torso" | "head" | "hat", THREE.MeshDepthMaterial>;
  private mats: Record<LayerKind, THREE.MeshStandardMaterial> = {} as Record<LayerKind, THREE.MeshStandardMaterial>;
  private hands: Record<"right" | "left", InkHand> = {} as Record<"right" | "left", InkHand>;
  private arms: Record<"right" | "left", InkTube> = {} as Record<"right" | "left", InkTube>;
  private legsT: Record<"right" | "left", InkTube> = {} as Record<"right" | "left", InkTube>;
  private caps: THREE.Mesh[] = [];
  private boots: Record<"right" | "left", THREE.Group> = {} as Record<"right" | "left", THREE.Group>;
  private footBlob: Record<"right" | "left", THREE.Mesh> = {} as Record<"right" | "left", THREE.Mesh>;
  private bodyBlob!: THREE.Mesh; private seatBlob!: THREE.Mesh;
  private events: Ev[] = []; private turns: TurnEv[] = []; private route: Route | null = null; private car: Car[] = [];
  private mouthL = new THREE.Vector3(); private headL = new THREE.Vector3();
  /** after update: distance walked (m), whether walking, the torso and head views shown (deg) */
  dist = 0; moving = false; view = 0; headView = 0; heading = 0;
  readonly U: { hip: number; neck: number; thigh: number; shin: number; ankle: number; hipX: number; footX: number };

  constructor(who: string, opts: { head?: number; seed?: number } = {}) {
    super();
    this.who = who; this.L = LAY.get(who); this.k = (opts.head ?? 0.42) / 206; this.seed = opts.seed ?? (who.length * 7.31 + who.charCodeAt(0) * 0.13);
    this.ok = !!this.L; this.userData.noInk = true;
    const L = this.L, k = this.k;
    const hipU = L ? L.bot - 6 : 344;
    this.U = { hip: hipU, neck: 96, thigh: 82, shin: 80, ankle: 45, hipX: L ? Math.min(34, L.wb / 2 - 30) : 34, footX: L ? Math.min(40, L.wb / 2 - 22) : 40 };
    if (!L) { console.warn("actor not preloaded", who); return; }
    this.frame.rotation.order = "YXZ"; this.add(this.frame, this.cards); this.cards.add(this.headG);
    const geo = (kind: LayerKind, px: number, py: number) => { const [x, y, w, h] = L.layers[kind].vb; return new THREE.PlaneGeometry(w * k, h * k).translate((x + w / 2 - px) * k, (py - (y + h / 2)) * k, 0); };
    const card = (kind: LayerKind, g: THREE.BufferGeometry, order: number, div: number) => {
      const mat = layerMat(div); this.mats[kind] = mat;
      const m = new THREE.Mesh(g, mat); m.renderOrder = order; m.receiveShadow = true; m.castShadow = false; m.userData.noInk = true; m.frustumCulled = false; return m;
    };
    this.torso = card("torso", geo("torso", 0, hipU), 1, (L.wb / 2) / L.layers.torso.vb[2] * 1.15);
    this.head = card("head", geo("head", 0, this.U.neck), 2, 0.46); this.head.position.z = 0.004;
    this.face = card("face", geo("face", 0, this.U.neck), 3, 0.46); this.face.position.z = 0.006;
    this.hat = card("hat", geo("hat", 0, this.U.neck), 4, 0.3); this.hat.position.z = 0.008;
    this.cards.add(this.torso); this.headG.add(this.head, this.face, this.hat); this.headG.position.y = (hipU - this.U.neck) * k;
    this.mats.head.map = TEX.get(`${who}/head`) ?? null;
    // shadow twins: invisible in the camera pass, they face the sun and show the view the sun sees
    const twin = (kind: "torso" | "head" | "hat", g: THREE.BufferGeometry) => {
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, side: THREE.DoubleSide });
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }));
      m.castShadow = true; m.receiveShadow = false; m.customDepthMaterial = dm; m.userData.noInk = true; m.frustumCulled = false; m.renderOrder = -1;
      this.twins[kind] = m; this.twinMats[kind] = dm; this.add(m);
    };
    twin("torso", this.torso.geometry); twin("head", this.head.geometry.clone().translate(0, (hipU - this.U.neck) * k, 0)); twin("hat", this.hat.geometry.clone().translate(0, (hipU - this.U.neck) * k, 0));
    for (const side of ["right", "left"] as const) {
      const h = new InkHand(k, side === "right" ? 1 : -1); this.hands[side] = h; this.add(h.g);
      const tb = new InkTube(5.4 * k); this.arms[side] = tb; this.add(tb.mesh);
      const lg = new InkTube(5.0 * k * ACTOR_STYLE.legW, 0.9); this.legsT[side] = lg; this.add(lg.mesh);
      for (const r of [5.4, 5.0]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(r * k, 12, 8), INK); cap.castShadow = true; cap.userData.noInk = true; this.caps.push(cap); this.add(cap); }
      const b = makeBoot(k, BOOT_COLORS[this.who] ?? L.boots ?? "#6a4a30", L.feet === "slippers"); this.boots[side] = b; this.add(b);
      const fb = blobMesh(62 * k, 96 * k, 0.6); this.footBlob[side] = fb; this.add(fb);
    }
    this.bodyBlob = blobMesh(L.wb * 1.15 * k, L.wb * 0.8 * k, 0.32); this.add(this.bodyBlob);
    this.seatBlob = blobMesh(L.wb * 1.0 * k, L.wb * 0.75 * k, 0.5); this.add(this.seatBlob);
  }

  /** seat height (m above the floor) at which the shins are vertical and the feet flat */
  get sitHeight() { return (this.U.shin + this.U.ankle - 4) * this.k; }
  /** standing hip height (m) */
  get hipHeight() { return this.L ? (this.L.ground - this.U.hip) * this.k : 0; }
  socket(side: "right" | "left") { return this.hands[side]?.socket ?? new THREE.Object3D(); }
  hand(side: "right" | "left") { return this.hands[side]?.g; }
  react(kind: "hop" | "jolt" | "squash", t0: number, amp = 1) { if (!this.events.some((e) => e.kind === kind && e.t0 === t0)) this.events.push({ kind, t0, amp }); return this; }
  /** timed turn on the spot to a heading (radians, parent space) or a direction */
  turnTo(t0: number, to: number | Dir, dur = 0.16) {
    if (this.turns.some((e) => e.t0 === t0)) return this;
    this.turns.push({ t0, dur, h: typeof to === "number" ? to : null, d: typeof to === "number" ? null : v3(to) }); this.turns.sort((a, b) => a.t0 - b.t0); return this;
  }
  clearWalk() { this.route = null; this.moving = false; this.dist = 0; this.turns = []; this.car = []; this.events = []; return this; }
  /** walk along a polyline (parent space, y ignored) from t0 at speed m/s, easing in and out over ramp s */
  walk(points: V3[], t0: number, speed = 0.5, ramp = 0.35) {
    const pts = points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    const step = clamp(55 + 60 * speed, 70, speed > 1.2 ? 150 : 100) * this.k;   // fast walks / runs take longer strides instead of shuffling
    this.route = { pts, cum, len: cum[cum.length - 1], t0, v: speed, ramp, step }; return this;
  }
  get walkEnd() { const r = this.route; return r ? r.t0 + r.len / r.v + r.ramp : 0; }
  enter(o: { t0: number; from: Dir; seat: Dir; height: number; heading: number; dur?: number }) { this.car.push({ kind: "enter", t0: o.t0, dur: o.dur ?? 1.5, out: v3(o.from), seat: v3(o.seat), height: o.height, heading: o.heading }); return this; }
  exit(o: { t0: number; seat: Dir; to: Dir; height: number; heading: number; dur?: number }) { this.car.push({ kind: "exit", t0: o.t0, dur: o.dur ?? 1.4, out: v3(o.to), seat: v3(o.seat), height: o.height, heading: o.heading }); return this; }
  mouthWorld(o = new THREE.Vector3()) { return this.headG.localToWorld(o.copy(this.mouthL)); }
  headWorld(o = new THREE.Vector3()) { return this.headG.localToWorld(o.copy(this.headL)); }

  // ---- the walk: distance along the route at time t (trapezoid speed profile), position, smoothed heading
  private sAt(t: number) {
    const r = this.route!; const T = r.len / r.v + r.ramp, tau = clamp(t - r.t0, 0, T), a = r.ramp;
    let s: number;
    if (r.len / r.v < a) s = r.len * sstep(0, T, tau);
    else if (tau < a) s = (r.v / (2 * a)) * tau * tau;
    else if (tau > T - a) { const d = T - tau; s = r.len - (r.v / (2 * a)) * d * d; }
    else s = r.v * (tau - a / 2);
    return clamp(s, 0, r.len);
  }
  private pAt(s: number) {
    const r = this.route!; s = clamp(s, 0, r.len);
    let i = 1; while (i < r.cum.length - 1 && r.cum[i] < s) i++;
    const s0 = r.cum[i - 1], seg = Math.max(1e-6, r.cum[i] - s0);
    return r.pts[i - 1].clone().lerp(r.pts[i], (s - s0) / seg);
  }
  private hAt(s: number) {   // heading along the path, averaged over +-0.14 m so a corner turns over a few steps
    const r = this.route!; let x = 0, z = 0; const w = Math.min(0.14, r.len / 2);
    for (let i = -3; i <= 3; i++) { const a = this.pAt(s + (i * w) / 3 - 0.02), b = this.pAt(s + (i * w) / 3 + 0.02); x += b.x - a.x; z += b.z - a.z; }
    if (x * x + z * z < 1e-10) { const a = r.pts[0], b = r.pts[r.pts.length - 1]; return yawOf(b.x - a.x, b.z - a.z); }
    return yawOf(x, z);
  }
  /** foot j (0 right, 1 left) at route distance s: plants every step length, stance 60 % of the cycle, swing arcs between */
  private gaitFoot(j: number, s: number): Foot {
    const r = this.route!, L = r.step, len = r.len, k = this.k;
    const plant = (S: number) => clamp(S, 0, len);
    const q = (s - j * L + 0.6 * L) / (2 * L), kk = Math.floor(q), fr = q - kk;
    const Sk = 2 * kk * L + j * L, Sn = Sk + 2 * L;
    let from = plant(Sk), to = plant(Sn), u = -1;
    if (fr >= 0.6) {   // swing window in s
      let ws = Sk + 0.6 * L, we = Sk + 1.4 * L;
      if (Sk < 0) ws = Math.max(ws, 0);
      if (Sn > len) { ws = Math.min(ws, len - 0.35 * L); we = len; }
      u = clamp((s - ws) / Math.max(1e-6, we - ws), 0, 1);
    } else if (Sn > len && Sk < len) {   // stance, but the walk ends before this foot's next step: bring it in at the end
      const ws = Math.min(Sk + 0.6 * L, len - 0.35 * L);
      if (s > ws && Math.abs(len - Sk) > 1e-4) u = clamp((s - ws) / Math.max(1e-6, len - ws), 0, 1);
    }
    if (u < 0) { to = from; u = 0; }
    const sideOf = (S: number) => { const h = this.hAt(S), n = new THREE.Vector3(-Math.cos(h), 0, Math.sin(h)); return { h, n }; };
    const A = sideOf(from), B = sideOf(to), sg = j === 0 ? 1 : -1, ox = this.U.footX * k;
    const pa = this.pAt(from).addScaledVector(A.n, sg * ox), pb = this.pAt(to).addScaledVector(B.n, sg * ox);
    const e = sstep(0, 1, u);
    return { p: pa.lerp(pb, e), yaw: lerpA(A.h, B.h, e), lift: Math.sin(u * Math.PI) * 24 * k * Math.max(1, L / (85 * k)) * (to === from ? 0 : 1), pitch: (to === from ? 0 : 1) * (Math.sin(u * Math.PI * 2) * 0.35) };
  }

  /** heading with timed turns folded in; per-foot variants lag so turning on the spot is two small steps */
  private headingAt(t: number, base: (t: number) => number, foot = -1) {
    let h = base(t);
    for (const e of this.turns) {
      if (t < e.t0) break;
      const tgt = e.h ?? yawOf(e.d!.x, e.d!.z);
      const u = foot < 0 ? sstep(e.t0, e.t0 + e.dur, t) : sstep(e.t0 + (foot === 0 ? -0.02 : 0.45) * e.dur * 1.6, e.t0 + (foot === 0 ? 0.6 : 1.0) * e.dur * 1.6, t);
      h = lerpA(h, tgt, u);
    }
    return h;
  }
  private turnLift(t: number, foot: number) {
    let l = 0; for (const e of this.turns) { const a = e.t0 + (foot === 0 ? -0.02 : 0.45) * e.dur * 1.6, b = e.t0 + (foot === 0 ? 0.6 : 1.0) * e.dur * 1.6; l = Math.max(l, bump(a, b, t)); }
    return l;
  }

  private tex(name: string) { return TEX.get(`${this.who}/${name}`) ?? null; }
  private faceTex(base: string, v: string, talkOpen: number, blink: boolean) {
    const has = (f: string) => !!this.tex(`face_${f}_${v}`);
    let f = (base || "rest").replace("+", "_");
    if (talkOpen) { const c = f === "rest" ? (talkOpen === 2 && has("talk2") ? "talk2" : "talk") : `${f}_talk`; if (has(c)) f = c; else if (has("talk")) f = "talk"; }
    else if (blink && f !== "m_sleep") { const c = f === "rest" ? "blink" : `${f}_blink`; if (has(c)) f = c; else if (f === "rest" || !has(f)) f = has("blink") ? "blink" : f; }
    return this.tex(`face_${f}_${v}`) ?? this.tex(`face_rest_${v}`) ?? this.tex("face_rest_a0");
  }
  private pickView(theta: number, views: number[]) {
    let best = views[0], bd = 1e9; for (const v of views) { const d = Math.abs(wrapA(((theta - v) * Math.PI) / 180)); if (d < bd) { bd = d; best = v; } } return best;
  }
  private sunDir(): THREE.Vector3 | null {
    let root: THREE.Object3D = this; while (root.parent) root = root.parent;
    if (!sunCache || sunCache.root !== root) {
      let light: THREE.DirectionalLight | null = null;
      root.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight && (!light || (l.castShadow && !light.castShadow))) light = l; });
      sunCache = { root, light };
    }
    const l = sunCache.light; if (!l) return null;
    l.updateWorldMatrix(true, false); l.target.updateWorldMatrix(true, false);
    return l.getWorldPosition(new THREE.Vector3()).sub(l.target.getWorldPosition(new THREE.Vector3())).normalize();
  }

  // ---- the body state at time t (no side effects): position (parent space), heading, sit / crouch amounts, feet
  private state(t: number) {
    const P = this.pose, k = this.k, U = this.U;
    let pos = this.position.clone(), moving = false, s = 0, w = 0;
    let baseH = (tt: number) => (P.heading ?? 0) + tt * 0;
    if (P.facing) { const f = v3(P.facing); const h = yawOf(f.x, f.z); baseH = () => h; }
    let feet: Foot[] | null = null, bob = 0, swing = 0;
    if (this.route) {
      const r = this.route; s = this.sAt(t); pos = this.pAt(s).setY(this.position.y);
      const s2 = this.sAt(t + 1 / 60), s1 = this.sAt(t - 1 / 60), v = (s2 - s1) * 30; w = clamp(v / r.v, 0, 1); moving = v > 1e-3;
      if (P.heading === undefined && !P.facing) baseH = (tt) => this.hAt(this.sAt(tt));
      feet = [this.gaitFoot(0, s), this.gaitFoot(1, s)];
      const ph = (s / r.step) * Math.PI;   // right foot plants at s = 2nL: highest over a planted foot, lowest at double support
      bob = (Math.cos(2 * ph) * 0.5 + 0.5) * 6 * k * w - 3 * k * w; swing = Math.sin(ph) * w;   // right arm forward as the right foot goes back
    }
    let h = this.headingAt(t, baseH);
    if (P.back) { const c = this.camL; h = yawOf(-c.x, -c.z); }
    // the vehicle: enter / exit blend between standing outside and sitting inside
    let sit = P.legs === "sit" || !!P.sit ? 1 : 0, seatH = P.sit?.height ?? this.sitHeight, floorY = P.sit?.floor ?? 0, feetFwd = P.sit?.feetFwd ?? U.thigh * k;
    let duck = 0, carFeet: [number, number] | null = null, carOut = 0;
    let car: Car | null = null; for (const c of this.car) if (t >= c.t0 - 1e-6 || c === this.car[0]) car = c;
    if (car) {
      const raw = clamp((t - car.t0) / car.dur, 0, 1), u = car.kind === "enter" ? raw : 1 - raw;
      const toSeat = car.seat.clone().sub(car.out).setY(0), hIn = yawOf(toSeat.x, toSeat.z);
      const e = sstep(0.12, 0.62, u);
      pos = car.out.clone().lerp(car.seat, e);
      h = lerpA(hIn, car.heading, sstep(0.32, 0.72, u));
      sit = sstep(0.42, 0.66, u); seatH = car.height; floorY = 0; duck = bump(0.12, 0.8, u) * 0.55;
      carFeet = [sstep(0.18, 0.46, u), sstep(0.58, 0.9, u)]; carOut = u;
      feet = null;
    }
    const crouch = P.legs === "crouch" ? 0.65 : P.legs === "squat" ? 1 : P.crouch ?? 0;
    return { pos, h, moving, s, w, feet, bob, swing, sit, seatH, floorY, feetFwd, duck, carFeet, carOut, car, crouch, baseH };
  }
  private camL = new THREE.Vector3();

  update(t: number, cam: THREE.Camera) {
    if (!this.L) return;
    const L = this.L, k = this.k, P = this.pose, U = this.U;
    this.parent?.updateWorldMatrix(true, false);
    const pInv = this.parent ? this.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
    this.camL = cam.getWorldPosition(new THREE.Vector3()).applyMatrix4(pInv).sub(this.position);
    const S = this.state(t), Sp = this.state(t - 1 / 30);
    this.position.copy(S.pos); this.dist = S.s; this.moving = S.moving; this.heading = S.h;
    this.rotation.set(0, 0, 0); this.updateWorldMatrix(true, false);
    const inv = this.matrixWorld.clone().invert();
    const camL = cam.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv), yc = yawOf(camL.x, camL.z);
    const h = S.h, f = new THREE.Vector3(Math.sin(h), 0, Math.cos(h)), lft = new THREE.Vector3(Math.cos(h), 0, -Math.sin(h)), up = new THREE.Vector3(0, 1, 0);
    // -- reactions: hop height, squash; a quick turn squashes a little --------------------------------
    let hop = 0, sq = P.squash ?? 0;
    for (const e of this.events) {
      const d = t - e.t0; if (d < 0) continue;
      if (e.kind === "hop" && d < 0.5) { if (d < 0.08) sq += 0.1 * e.amp * Math.sin((d / 0.08) * Math.PI / 2); else if (d < 0.38) { const u = (d - 0.08) / 0.3; hop += 0.17 * e.amp * 4 * u * (1 - u); sq -= 0.07 * e.amp * Math.sin(u * Math.PI); } else sq += 0.12 * e.amp * Math.sin(((d - 0.38) / 0.12) * Math.PI); }
      if (e.kind === "jolt" && d < 0.45) { sq -= 0.14 * e.amp * Math.exp(-d * 9) * Math.cos(d * 26); hop += 0.035 * e.amp * Math.max(0, Math.sin((d / 0.22) * Math.PI)) * (d < 0.22 ? 1 : 0); }
      if (e.kind === "squash" && d < 0.3) sq += 0.16 * e.amp * Math.sin((d / 0.3) * Math.PI);
    }
    const turnRate = Math.abs(wrapA(S.h - Sp.h)) * 30; sq += 0.06 * Math.min(1, turnRate / 7);
    // -- hips: standing height, walk bob, crouch, sit -------------------------------------------------
    const standHip = (L.ground - U.hip) * k;
    const crouchDrop = S.crouch * 72 * k;
    const sitHipY = S.floorY + S.seatH + 4 * k;
    let hipY = standHip + S.bob - crouchDrop - 1.5 * k;
    hipY = hipY * (1 - S.sit) + sitHipY * S.sit + hop;
    let bend = (P.bend ?? 0) + S.crouch * 0.32 + S.sit * 0.12 + S.duck;
    if (P.legs === "kneel") { hipY = Math.min(hipY, (U.thigh + 12) * k + hop); bend += 0.08; }
    // hips sit back a little when bending, to balance
    const hipBack = Math.sin(bend) * 40 * k * (1 - S.sit);
    const hip = new THREE.Vector3(0, hipY, 0).addScaledVector(f, -hipBack);
    // -- the body frame (limbs) and the cards (drawing) ----------------------------------------------
    const qBend = new THREE.Quaternion().setFromAxisAngle(lft, bend);
    const qLean = new THREE.Quaternion().setFromAxisAngle(f, -(P.lean ?? 0));
    const sy = 1 - sq, sx = 1 / Math.sqrt(Math.max(0.5, sy));
    this.frame.position.copy(hip); this.frame.quaternion.copy(qLean).multiply(qBend).multiply(new THREE.Quaternion().setFromAxisAngle(up, h)); this.frame.scale.set(sx, sy, sx);
    this.cards.position.copy(hip); this.cards.quaternion.copy(qLean).multiply(qBend).multiply(new THREE.Quaternion().setFromAxisAngle(up, yc)); this.cards.scale.set(sx, sy, 1);
    // views: body heading against the camera (+ = turned to face viewer-right)
    const thetaB = (wrapA(h - yc) * 180) / Math.PI;
    let hh = h;
    if (P.lookAt) { const l = v3(P.lookAt).applyMatrix4(inv).sub(hip); if (l.x * l.x + l.z * l.z > 1e-6) hh = h + clamp(wrapA(yawOf(l.x, l.z) - h), -1.4, 1.4); }
    hh += P.headTurn ?? (P.turn ? P.turn * 0.35 : 0);
    const thetaH = (wrapA(hh - yc) * 180) / Math.PI;
    const vB = this.pickView(thetaB, L.views), vH = this.pickView(thetaH, L.views); this.view = vB; this.headView = vH;
    const setMap = (m: THREE.MeshStandardMaterial | THREE.MeshDepthMaterial, x: THREE.Texture | null) => { if (m.map !== x) { m.map = x; m.needsUpdate = true; } };
    setMap(this.mats.torso, this.tex(`torso_${fname(vB)}`)); setMap(this.mats.hat, this.tex(`hat_${fname(vH)}`));
    const faceOn = Math.abs(thetaH) < 112, vF = this.pickView(clamp(thetaH, -90, 90), L.faceViews);
    this.face.visible = faceOn;
    const fr = Math.floor(t * 10 + this.seed * 3), talkOpen = typeof P.talk === "number" ? P.talk : P.talk ? (hash(fr + this.seed) > 0.38 ? (hash(fr * 1.7) > 0.5 ? 2 : 1) : 0) : 0;
    const bk = Math.floor((t + this.seed) / 3.3), bs = bk * 3.3 + hash(bk + this.seed) * 2.0 - this.seed, blink = P.blink === true || (P.blink !== false && t >= bs && t < bs + 0.13);
    if (faceOn) setMap(this.mats.face, this.faceTex(P.face ?? "rest", fname(vF), talkOpen, blink));
    // hat / head secondary motion: the head lags the hips' vertical motion by ~2 frames
    const hipYp = (standHip + Sp.bob) * (1 - Sp.sit) + (Sp.floorY + Sp.seatH) * Sp.sit;
    const lag = clamp((hipYp - (hipY - hop)) * 0.5, -0.012, 0.012);
    this.headG.position.set(0, (U.hip - U.neck) * k, 0); this.headG.rotation.set(-(P.nod ?? 0), 0, 0);
    this.hat.position.y = lag * 1.4; this.hat.position.z = 0.008;
    // anchors in head space: head centre and mouth (the mouth slides round with the head view)
    const sv = Math.sin((clamp(thetaH, -90, 90) * Math.PI) / 180);
    this.headL.set(0, U.neck * k, 0.01); this.mouthL.set((L.mouth[0] * (1 - Math.abs(sv)) + sv * 96) * k, (U.neck - L.mouth[1]) * k, 0.012);
    // -- shadow twins: face the sun, show the sun's view ----------------------------------------------
    const sd = this.sunDir();
    if (sd) {
      const sl = sd.clone().transformDirection(inv); const ys = yawOf(sl.x, sl.z);
      const vS = this.pickView((wrapA(h - ys) * 180) / Math.PI, L.views), vSH = this.pickView((wrapA(hh - ys) * 180) / Math.PI, L.views);
      setMap(this.twinMats.torso, this.tex(`torso_${fname(vS)}`)); setMap(this.twinMats.head, this.tex("head")); setMap(this.twinMats.hat, this.tex(`hat_${fname(vSH)}`));
      const back = new THREE.Vector3(-Math.sin(ys), 0, -Math.cos(ys)).multiplyScalar(0.55 * L.wb * 0.5 * L.depth * k);
      for (const tw of Object.values(this.twins)) {
        tw.position.copy(hip).add(back); tw.quaternion.copy(qLean).multiply(qBend).multiply(new THREE.Quaternion().setFromAxisAngle(up, ys)); tw.scale.set(sx, sy, 1);
      }
      this.twins.hat.position.y += lag * 1.4;
    }
    // -- feet ------------------------------------------------------------------------------------------
    this.frame.updateMatrixWorld(true); this.cards.updateMatrixWorld(true);
    const toL = (p: THREE.Vector3) => p.clone().sub(this.position);   // parent space -> actor space (the actor is never rotated)
    const fl = (x: number, y: number, z: number) => this.frame.localToWorld(new THREE.Vector3(x, y, z)).applyMatrix4(inv);
    const hipJ = [fl(-U.hipX * k, 0, 0), fl(U.hipX * k, 0, 0)];
    const feet: Foot[] = [];
    const ankleH = U.ankle * k;
    for (let j = 0; j < 2; j++) {
      const sg = j === 0 ? -1 : 1;   // right foot on the character's right (-x in the frame)
      let ft: Foot;
      const standFoot = (hf: number, base: THREE.Vector3) => ({ p: base.clone().add(new THREE.Vector3(Math.cos(hf), 0, -Math.sin(hf)).multiplyScalar(sg * U.footX * k * (P.stance ?? ACTOR_STYLE.stance))).addScaledVector(new THREE.Vector3(Math.sin(hf), 0, Math.cos(hf)), 4 * k + (P.stagger ?? 0) * (j === 0 ? 1 : -1) * 0.5), yaw: hf + (P.stance && P.stance > 1.2 ? sg * -0.25 : 0), lift: 0, pitch: 0 });
      if (S.feet && (!S.car)) { ft = { ...S.feet[j], p: toL(S.feet[j].p) }; ft.p.y = 0; }
      else {
        const hf = this.headingAt(t, S.baseH, j); ft = standFoot(hf, new THREE.Vector3()); ft.lift = this.turnLift(t, j) * 16 * k;
        if (this.route) { const e = this.gaitFoot(j, this.route.len); ft = { ...e, p: toL(e.p) }; ft.p.y = 0; if (P.heading !== undefined || P.facing || this.turns.length) { ft = standFoot(hf, new THREE.Vector3()); ft.lift = this.turnLift(t, j) * 16 * k; } }
      }
      // crouch: feet a little wider
      if (S.crouch > 0) ft.p.addScaledVector(new THREE.Vector3(Math.cos(ft.yaw), 0, -Math.sin(ft.yaw)), sg * S.crouch * 12 * k);
      // seated feet: in front of the hips, on the floor
      const seatFoot = () => { const p = hip.clone().setY(S.floorY).addScaledVector(f, S.feetFwd + 2 * k).addScaledVector(lft, sg * U.footX * 0.85 * k); return { p, yaw: h, lift: 0, pitch: 0 } as Foot; };
      if (S.car) {
        const c = S.car; const toSeat = c.seat.clone().sub(c.out).setY(0); const hIn = yawOf(toSeat.x, toSeat.z);
        const outF = { p: toL(c.out).add(new THREE.Vector3(Math.cos(hIn), 0, -Math.sin(hIn)).multiplyScalar(sg * U.footX * k)), yaw: hIn, lift: 0, pitch: 0 };
        // the near leg (on the side the body turns away from) goes in first
        const turnSign = Math.sign(wrapA(c.heading - hIn)) || 1, lead = (sg === -turnSign) ? 0 : 1;
        const u = S.carFeet![lead], inF = { p: toL(c.seat).addScaledVector(new THREE.Vector3(Math.sin(c.heading), 0, Math.cos(c.heading)), S.feetFwd + 2 * k).addScaledVector(new THREE.Vector3(Math.cos(c.heading), 0, -Math.sin(c.heading)), sg * U.footX * 0.85 * k), yaw: c.heading, lift: 0, pitch: 0 };
        const e = sstep(0, 1, u);
        ft = { p: outF.p.clone().lerp(inF.p, e), yaw: lerpA(outF.yaw, inF.yaw, e), lift: Math.sin(u * Math.PI) * (lead === 0 ? 60 : 95) * k, pitch: 0 };
        ft.p.y = THREE.MathUtils.lerp(toL(c.out).y, toL(c.seat).y, e);
      } else if (S.sit > 0) { const sf = seatFoot(); ft.p.lerp(sf.p, S.sit); ft.yaw = lerpA(ft.yaw, sf.yaw, S.sit); }
      // kneel: the right knee on the ground, its boot behind on its toe; the left foot forward
      if (P.legs === "kneel") {
        if (j === 0) { ft.p = hip.clone().setY(0).addScaledVector(f, -U.shin * 0.85 * k).addScaledVector(lft, -U.footX * k); ft.pitch = 0.9; }
        else { ft.p = hip.clone().setY(0).addScaledVector(f, U.thigh * 0.95 * k).addScaledVector(lft, U.footX * k); }
        ft.yaw = h;
      }
      feet.push(ft);
    }
    // -- legs: two-bone IK hip -> ankle, knees bend forward ---------------------------------------------
    for (let j = 0; j < 2; j++) {
      const side = j === 0 ? "right" : "left", ft = feet[j], sg = j === 0 ? -1 : 1;
      const fy = new THREE.Vector3(Math.sin(ft.yaw), 0, Math.cos(ft.yaw));
      const ankle = ft.p.clone().add(new THREE.Vector3(0, ankleH + ft.lift, 0)).addScaledVector(fy, -4 * k);
      let knee: THREE.Vector3;
      const hj = hipJ[j];
      if (P.legs === "kneel" && j === 0) {
        knee = hip.clone().setY(9 * k).addScaledVector(f, 30 * k).addScaledVector(lft, -U.hipX * k);
        ankle.copy(ft.p).add(new THREE.Vector3(0, 22 * k, 0));
      } else knee = this.ik2(hj, ankle, U.thigh * k, U.shin * k, f.clone().addScaledVector(lft, sg * 0.15), 1.06);
      const b = this.boots[side];
      // flat drawn boots: the shin line stops at the boot's top edge (97 u above the sole), so it never runs over the boot
      let legEnd = ankle;
      if (b.userData.flat) { const topY = ft.p.y + ft.lift + (ACTOR_STYLE.sideBoots ? 90 : 94) * k * ACTOR_STYLE.bootScale;
        if (knee.y > topY && ankle.y < topY) legEnd = knee.clone().lerp(ankle, (knee.y - topY) / (knee.y - ankle.y)); }
      this.legsT[side].set(hj, knee, legEnd); this.caps[j * 2 + 1].position.copy(hj); b.position.set(ft.p.x, ft.p.y + ft.lift, ft.p.z); b.rotation.set(0, 0, 0); b.rotation.order = "YXZ"; b.rotation.y = ft.yaw; b.rotation.x = ft.pitch;
      if (b.userData.flat) {   // 2D boot: face the camera, toe to the screen side the foot points to
        b.rotation.set(0, 0, 0); const card = b.children[0];
        _bc.setFromMatrixColumn(cam.matrixWorld, 0); const wy = ft.yaw + this.rotation.y, toe = Math.sin(wy) * _bc.x + Math.cos(wy) * _bc.z;
        const sgn = Math.abs(toe) > 0.25 ? Math.sign(toe) : (side === "right" ? -1 : 1);   // facing the camera: toes splay outward
        card.rotation.set(0, Math.atan2(cam.position.x - b.getWorldPosition(_bp).x, cam.position.z - _bp.z) - this.rotation.y, 0); card.scale.x = sgn;
        card.rotation.z = ft.pitch * 0.6 * sgn;
      }
      const fb = this.footBlob[side]; fb.position.set(ft.p.x, ft.p.y + 0.004, ft.p.z); fb.rotation.y = ft.yaw;
      (fb.material as THREE.MeshBasicMaterial).opacity = (fb.userData.op as number) * clamp(1 - ft.lift / (40 * k), 0, 1);
      const hide = P.legs === "none"; this.legsT[side].mesh.visible = b.visible = fb.visible = !hide; this.caps[j * 2 + 1].visible = !hide;
    }
    this.bodyBlob.position.set(hip.x, 0.003, hip.z); this.bodyBlob.rotation.y = h;
    (this.bodyBlob.material as THREE.MeshBasicMaterial).opacity = 0.32 * (1 - S.sit) * clamp(1 - hop / 0.3, 0, 1); this.bodyBlob.visible = P.legs !== "none";
    this.seatBlob.visible = S.sit > 0.01; this.seatBlob.position.set(hip.x, S.floorY + S.seatH + 0.004, hip.z); this.seatBlob.rotation.y = h;
    (this.seatBlob.material as THREE.MeshBasicMaterial).opacity = 0.55 * S.sit;
    // -- arms ------------------------------------------------------------------------------------------
    const toCam = camL.clone().setY(0).normalize();
    for (const side of ["right", "left"] as const) this.arm(side, P[side], t, inv, f, lft, toCam, S, feet, hip, fl);
  }

  /** two-bone IK: the joint between root a and end b, bending toward pole; stretches a little when out of reach */
  private ik2(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, maxStretch = 1.3) {
    const d = b.clone().sub(a), D = d.length(), dir = d.clone().normalize();
    const s = Math.min(maxStretch, Math.max(1, D / ((l1 + l2) * 0.999))), a1 = l1 * s, a2 = l2 * s;
    const Dc = Math.min(D, (a1 + a2) * 0.999), x = (a1 * a1 - a2 * a2 + Dc * Dc) / (2 * Dc), hgt = Math.sqrt(Math.max(0, a1 * a1 - x * x));
    const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (pp.lengthSq() < 1e-8) pp.set(0, -1, 0).addScaledVector(dir, dir.y); pp.normalize();
    return a.clone().addScaledVector(dir, x).addScaledVector(pp, hgt);
  }

  private arm(side: "right" | "left", goal: ArmGoal, t: number, inv: THREE.Matrix4, f: THREE.Vector3, lft: THREE.Vector3, toCam: THREE.Vector3,
    S: ReturnType<Actor["state"]>, feet: Foot[], hip: THREE.Vector3, fl: (x: number, y: number, z: number) => THREE.Vector3) {
    const L = this.L!, k = this.k, U = this.U, hand = this.hands[side];
    const sg = side === "right" ? -1 : 1;
    // the shoulder: a real point on the turned body, nudged toward the camera so the arm draws over the torso's edge
    // the body is a flat card facing the camera: anything behind its plane is hidden, so a far shoulder, elbow or hand
    // (sideways turns, reaching behind) is slid along the view direction to just in front of the card. On screen it
    // stays where it was; it just never vanishes behind the torso.
    const front = (p: THREE.Vector3, m: number) => { const d = p.clone().sub(hip).dot(toCam); if (d < m) p.addScaledVector(toCam, m - d); return p; };
    const Sh0 = fl(sg * L.shoulder[0] * k, (U.hip - L.shoulder[1]) * k, 0), cr = new THREE.Vector3(0, 1, 0).cross(toCam).normalize();
    // 2D rule for side views: the far arm is hidden behind the body when it has nothing to do; when it holds or points at
    // something, its shoulder sits on the back edge of the body, so the two arms never grow out of the same side
    const far = Sh0.clone().sub(hip).dot(toCam) < 0, profile = Math.abs(lft.dot(cr)) < 0.45, capI = side === "right" ? 0 : 2;
    const vis = !(far && profile && !goal); this.arms[side].mesh.visible = vis; this.hands[side].g.visible = vis; this.caps[capI].visible = vis; if (!vis) return;
    if (far && profile) { const back = -Math.sign(f.dot(cr) || 1), cur = Sh0.clone().sub(hip).dot(cr); Sh0.addScaledVector(cr, back * L.shoulder[0] * k * 0.9 - cur); }
    const Sh = front(Sh0.addScaledVector(toCam, 0.014), 0.012);
    const L1 = 80 * k, L2 = 70 * k, up = new THREE.Vector3(0, 1, 0);
    const hp: HandPose = (goal && goal.hand) ?? "relaxed";
    hand.pose(hp, t);
    const sock = hand.socket.position.clone(), sockQ = hand.socket.quaternion.clone();
    let W = new THREE.Vector3(), R = new THREE.Quaternion(), E = new THREE.Vector3();
    const outV = lft.clone().multiplyScalar(sg);
    let pole = outV.clone().addScaledVector(up, -0.55).addScaledVector(f, -0.4).addScaledVector(toCam, 0.6);   // elbows bend toward the camera
    if (goal && goal.elbow) pole = v3(goal.elbow);
    const solve = (wr: THREE.Vector3) => {
      const E2 = this.ik2(Sh, wr, L1, L2, pole, 1.3); const D = wr.distanceTo(Sh);
      return { E: E2, W: D > (L1 + L2) * 1.3 ? Sh.clone().addScaledVector(wr.clone().sub(Sh).normalize(), (L1 + L2) * 1.3) : wr.clone() };
    };
    const basis = (fy: THREE.Vector3, p: THREE.Vector3) => { const y = fy.clone().normalize(), z = p.clone().addScaledVector(y, -p.dot(y)); if (z.lengthSq() < 1e-6) z.copy(f); z.normalize(); const x = new THREE.Vector3().crossVectors(y, z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
    if (goal && "obj" in goal) {
      goal.obj.updateWorldMatrix(true, false);
      const m = new THREE.Matrix4().multiplyMatrices(inv, goal.obj.matrixWorld), op = new THREE.Vector3(), oq = new THREE.Quaternion(), os = new THREE.Vector3(); m.decompose(op, oq, os);
      R.copy(oq).multiply(sockQ.clone().invert()); W.copy(op).sub(sock.clone().applyQuaternion(R));
      const r = solve(W); E = r.E; W = r.W;
    } else {
      let T: THREE.Vector3; let aim: THREE.Vector3 | null = null, palm: THREE.Vector3 | null = null;
      if (goal && "at" in goal) { T = v3(goal.at).applyMatrix4(inv); if (goal.aim) aim = v3(goal.aim); if (goal.palm) palm = v3(goal.palm); }
      else if (S.sit > 0.5) {   // seated: the hand rests on top of the thigh, two thirds of the way to the knee
        const j = side === "right" ? 0 : 1; const hj = fl(sg * U.hipX * k, 0, 0), fp = feet[j].p;
        T = hj.clone().lerp(new THREE.Vector3(fp.x, hj.y, fp.z), 0.62).addScaledVector(up, 13 * k); palm = new THREE.Vector3(0, -1, 0); aim = f.clone().addScaledVector(up, -0.35);
      } else {   // hanging at the side; swings opposite the legs while walking
        T = fl(sg * (L.hand[0] - 4) * k, (U.hip - L.hand[1] + 6) * k, 0).addScaledVector(f, sg * S.swing * -0.055).addScaledVector(toCam, 0.016);
      }
      front(T, 0.035);
      if (hp === "wave") { aim = up.clone().addScaledVector(outV, 0.25); palm = toCam.clone(); T = T.clone().addScaledVector(outV, Math.sin(t * 9) * 0.035); }
      const chest = fl(0, (U.hip - L.shoulder[1] - 40) * k, 0);
      let fy = (aim ?? T.clone().sub(Sh)).clone().normalize();
      for (let it = 0; it < 3; it++) {
        const ph = palm ?? (hp === "point" ? new THREE.Vector3(0, -1, 0) : chest.clone().sub(T).setY(0).normalize().addScaledVector(f, -0.2).addScaledVector(up, -0.3));
        R = basis(fy, ph); W = T.clone().sub(sock.clone().applyQuaternion(R));
        const r = solve(W); E = r.E; W = r.W;
        if (!aim) fy = W.clone().sub(E).normalize().lerp(T.clone().sub(Sh).normalize(), 0.25).normalize();
      }
      if (hp === "wave") R.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(t * 9) * 0.35));
    }
    front(E, 0.022);
    hand.g.position.copy(W); hand.g.quaternion.copy(R);
    this.arms[side].set(Sh, E, W); this.caps[side === "right" ? 0 : 2].position.copy(Sh);
  }
}

export function createActor(who: string, opts: { head?: number; seed?: number } = {}) { return new Actor(who, opts); }
