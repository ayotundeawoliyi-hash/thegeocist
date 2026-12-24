// "The Fake Paris of World War I": shared types, timing and camera helpers (forked from the drive short).
// Every set module (sets/*.ts) exports SETS: SetModule[]; each SetModule owns some shots (absolute start times in s).
// All sets are built at the world origin; only the set of the current shot is visible.
import type * as THREE from "three";
import type { Act } from "./cast";

export const FPS = 30;
export const VOICE_END = 65.38;          // the narration ends here ("...a giant car ad.")
export const END = 66.6;                 // + a short hold on the lit tower
export const TOTAL = Math.round(END * FPS);
export const WAR_END = 54.66;           // "the war ends": confetti + flash
export const FLASHES = [WAR_END];

export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll?: number };
/** time of day = sky gradient + sun + fog + fill (see world.ts PAL) */
export type Tod = "day" | "golden" | "dusk" | "night";
export type Shot = {
  key: string; a: number; b: number; set: string; tod: Tod;
  cam: (u: number, t: number) => Cam;          // u = 0..1 progress through the shot, t = absolute seconds
  cast?: (t: number) => Act[];                 // flat character cards for this frame (set-local coords)
  dof?: number;                                // lens blur strength (0 = sharp, 1.2 medium, 2.5 macro)

  focus?: V3 | ((t: number) => V3);            // DOF focus point (default: the camera look point)
  near?: number;                               // camera near plane (default 0.08; use 0.02 for interiors / macro)
  shadowR?: number;                            // half size of the sun shadow box around the look point (default 18)
  sunAz?: number;                              // sun azimuth relative to the camera's view (rad, default 2.6 = behind-right)
  sunEl?: number;                              // sun elevation override (deg)
  fog?: [number, number];                      // fog near/far override
  exposure?: number;                           // brightness multiplier (default 1)
  skyRot?: number;                             // spin the painted sky (rad) to put clouds where the shot wants them
  moon?: boolean;                              // night: draw the moon low in front of the camera (default true at night)
  shake?: (t: number) => number;               // impact shake amplitude (m)
};
export type ShotSpec = Omit<Shot, "b" | "set">;
export type Ctx = { t: number; u: number; shot: Shot; cam: THREE.PerspectiveCamera };
export interface SetInstance { root: THREE.Group; update?: (ctx: Ctx) => void }
export interface SetModule { name: string; build: (root: THREE.Group) => SetInstance; shots: ShotSpec[]; ink?: number }

// ---------------- easing + camera helpers ----------------
export const cl = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
export const ease5 = (x: number) => { const k = cl(x); return k * k * k * (k * (k * 6 - 15) + 10); };
export const out3 = (x: number) => 1 - Math.pow(1 - cl(x), 3);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** burst-then-creep: fast ease-out over the first third, then a slow creep to the end (Ricks-Clips camera beat) */
export const bc = (u: number) => 0.72 * out3(u * 3) + 0.28 * cl(u);
export const mv = (p0: V3, p1: V3, l0: V3, l1: V3, fov: number, roll = 0) => (u: number): Cam => { const k = bc(u); return { pos: lerp3(p0, p1, k), look: lerp3(l0, l1, k), fov, roll }; };
/** smooth even move */
export const sm = (p0: V3, p1: V3, l0: V3, l1: V3, fov: number, roll = 0) => (u: number): Cam => { const k = ease(u); return { pos: lerp3(p0, p1, k), look: lerp3(l0, l1, k), fov, roll }; };
/** keyframed camera on absolute time: [t, pos, look, fov?, roll?]; smootherstep between keys, holds before/after */
export type Key = [number, V3, V3, number?, number?];
export const keys = (ks: Key[]) => (_u: number, t: number): Cam => {
  let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++;
  const A = ks[i], Bk = ks[Math.min(i + 1, ks.length - 1)], k = Bk === A ? 0 : ease5((t - A[0]) / (Bk[0] - A[0]));
  return { pos: lerp3(A[1], Bk[1], k), look: lerp3(A[2], Bk[2], k), fov: lerp(A[3] ?? 45, Bk[3] ?? A[3] ?? 45, k), roll: lerp(A[4] ?? 0, Bk[4] ?? A[4] ?? 0, k) };
};
/** face timeline: [[time, face], ...] -> the face showing at t (swaps land 2 frames early) */
export const fz = (t: number, tl: [number, string][]) => { let f = tl[0][1]; for (const [s, k] of tl) if (t >= s - 0.07) f = k; return f; };
/** walk bob (add to Act.hop) */
export const walk = (t: number, k = 1) => 0.05 * k * Math.abs(Math.sin(t * 9));
/** impact shake: flips sign every frame, decays over ~7 frames after time h */
export const kick = (t: number, h: number, amp = 0.05) => { const d = t - h; return d < 0 || d > 0.25 ? 0 : amp * (1 - d / 0.25); };

// ---------------- Ricks-Clips face animation ----------------
/** a timeline of [time, value] (or a constant) -> the value at t (swaps land 2 frames early) and when it last changed */
export type TL = string | [number, string][];
const atTL = (tl: TL, t: number): [string, number] => {
  if (typeof tl === "string") return [tl, -99];
  let v = tl[0][1], s = -99; for (const [a, k] of tl) if (t >= a - 0.07) { if (k !== v) s = a - 0.07; v = k; } return [v, s];
};
const BLINKABLE = new Set(["content", "grin", "oh", "smirk"]);
/** one character's sprite for this frame, animated like Ricks Clips:
 *  - the pose and the face follow their timelines (hard swaps on the beat),
 *  - every swap gets a squash-and-pop (a 1-frame squash, a stretch overshoot, settle in ~8 frames),
 *  - calm faces blink every ~2.5-3.5 s for 3 frames (never right on a swap).
 *  Returns the sprite key + the squash amount; spread it into an Act: { ...pp("poilu1", "point", [[0,"oh"],[2,"grin"]], t, 1), x, z } */
export const pp = (id: string, pose: TL, face: TL, t: number, seed = 0) => {
  const [po, ps] = atTL(pose, t), [fc, fs] = atTL(face, t), last = Math.max(ps, fs), d = t - last;
  const sq = d >= 0 && d < 0.3 ? (d < 1 / 30 ? -0.07 : 0.085 * Math.cos((d - 1 / 30) * 24) * Math.exp(-(d - 1 / 30) * 9)) : 0;
  const per = 2.6 + ((seed * 0.37) % 1) * 0.9, ph = (t + seed * 1.13) % per;
  const blink = BLINKABLE.has(fc) && ph < 0.1 && d > 0.35;
  return { k: `${id}_${po}_${fc}${blink ? "_b" : ""}`, sq };
};

/** Ricks-style camera keys on absolute time; each key's `e` sets the easing of the segment that STARTS there:
 *  "b" = burst (whip out fast, settle with a little velocity left), "l" = linear creep (holds never freeze), "s" = smooth.
 *  pos / look may be functions of t (to follow a moving subject). */
export type PK = V3 | ((t: number) => V3);
export type CK = { t: number; p: PK; l: PK; fov: number; roll?: number; e?: "b" | "l" | "s" };
const evk = (v: PK, t: number) => (typeof v === "function" ? v(t) : v);
const burstE = (u: number) => { const k = cl(u); return 0.94 * (1 - Math.pow(1 - k, 3)) + 0.06 * k; };
export const ck = (ks: CK[]) => (_u: number, t: number): Cam => {
  let i = 0; while (i < ks.length - 2 && t >= ks[i + 1].t) i++;
  const A = ks[i], Bk = ks[Math.min(i + 1, ks.length - 1)], u = Bk === A ? 0 : cl((t - A.t) / (Bk.t - A.t));
  const k = A.e === "b" ? burstE(u) : A.e === "s" ? ease(u) : u;
  return { pos: lerp3(evk(A.p, t), evk(Bk.p, t), k), look: lerp3(evk(A.l, t), evk(Bk.l, t), k), fov: lerp(A.fov, Bk.fov, k), roll: lerp(A.roll ?? 0, Bk.roll ?? 0, k) };
};
/** two-key shorthand: a burst push from (p0,l0) to (p1,l1) over [a,b] */
export const push = (a: number, b: number, p0: V3, p1: V3, l0: V3, l1: V3, fov = 40, roll = 0) => ck([{ t: a, p: p0, l: l0, fov, roll, e: "b" }, { t: b, p: p1, l: l1, fov, roll: roll * 0.4 }]);
