// "Why some countries drive on the left": shared types, timing and camera helpers.
// Every set module (sets/*.ts) exports SETS: SetModule[]; each SetModule owns some shots (absolute start times in s).
// All sets are built at the world origin; only the set of the current shot is visible.
import type * as THREE from "three";
import type { Act } from "./cast";
import type { ComponentType } from "react";

export const FPS = 30;
export const VOICE_END = 61.28;          // the narration ends here ("...no steering wheel.")
export const END = 64.6;                 // + the purple crash tail (no voice)
export const TOTAL = Math.round(END * FPS);
export const CRASH_T = 62.4;             // the two purple cars hit (white flash + big SFX)
export const FLASHES = [4.33, CRASH_T];  // white pops (after the hook, and the crash)

/** Per-video run settings. A video entry may override these before rendering (e.g. the winter short sets its own end,
 *  flashes and captions); defaults are the drive-left short's values, so older entries are unchanged. */
export type Look = { expo: number; fill: number; env: number; sun: number; toe: number; mid: number; knee: number; /** lifts only the darkest shade */ deep?: number; /** takes the red-brown out of the midtones / the blue out of the shade, 0..1 */ calmR?: number; calmB?: number };
export const RUN: { end: number; /** the light rig of a moment (rig.ts) */ rig?: (t: number, set: string, shot: string) => import("./rig").Rig | null; /** which frame of the film a test frame shows */ /** shows this shot whatever the time (the frames two scenes share while one melts into the next) */ pick?: string; map?: (f: number) => number; /** direction to the sun (or moon) of the frame being drawn */ sunNow?: [number, number, number]; flashes: number[]; caps: { w: string[]; s: number; e: number }[] | null; overlay?: ComponentType | null; capY?: number; /** small Montserrat captions: font size in px */ capPx?: number; /** seconds where the camera swings from one scene into the next: sideways motion blur around them */ /** neutral daylight bounce in the reflections instead of the time-of-day tint */ neutral?: boolean; /** light set-up, each part on its own: camera exposure, sky fill, reflections, sun, and the three zones of the tone curve */ look?: Look; whips?: { t: number; out: boolean; in: boolean; /** fly into something and out of something else: soft round blur, no sideways smear */ zoom?: boolean }[]; /** play every nth frame (quick looks only) */ step?: number } = { end: END, flashes: FLASHES, caps: null, overlay: null };

export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll?: number };
/** time of day = sky gradient + sun + fog + fill (see world.ts PAL) */
export type Tod = "day" | "golden" | "dusk" | "night" | "sunrise";
export type Shot = {
  key: string; a: number; b: number; set: string; tod: Tod;
  cam: (u: number, t: number) => Cam;          // u = 0..1 progress through the shot, t = absolute seconds
  cast?: (t: number) => Act[];                 // flat character cards for this frame (set-local coords)
  dof?: number;                                // lens blur strength (0 = sharp, 1.2 medium, 2.5 macro)
  autoDrivers?: boolean;                       // false = no automatic seated drivers in this shot's vehicles (world.ts)
  focus?: V3 | ((t: number) => V3);            // DOF focus point (default: the camera look point)
  near?: number;                               // camera near plane (default 0.08; use 0.02 for interiors / macro)
  shadowR?: number;                            // half size of the sun shadow box around the look point (default 18)
  sunAz?: number;                              // sun azimuth relative to the camera's view (rad, default 2.6 = behind-right)
  sunDir?: V3;                                 // fixed direction to the sun in the world (overrides sunAz / sunEl): the same from every camera
  sunEl?: number;                              // sun elevation override (deg)
  fog?: [number, number];                      // fog near/far override
  exposure?: number;                           // brightness multiplier (default 1)
  shake?: (t: number) => number;               // impact shake amplitude (m)
};
export type ShotSpec = Omit<Shot, "b" | "set">;
export type Ctx = { t: number; u: number; shot: Shot; cam: THREE.PerspectiveCamera };
export interface SetInstance { root: THREE.Group; update?: (ctx: Ctx) => void }
export type Grade = { sat?: number; con?: number; bright?: number; vig?: number; bloom?: number; bloomT?: number; ao?: number; aoColor?: string; film?: boolean; /** bright, clean, crisp finish instead of the film grade */ clean?: boolean; /** film finish: natural edges, folded colours, soft highlights */ cine?: boolean };
export interface SetModule { name: string; build: (root: THREE.Group) => SetInstance; shots: ShotSpec[]; ink?: number; grade?: Grade }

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

import { useCurrentFrame as rawFrame } from "remotion";
/** the film's frame number (RUN.step > 1 skips frames for a quick look) */
export const useFrame = () => { const f = rawFrame(); return RUN.map ? RUN.map(f) : f * (RUN.step ?? 1); };
/** the frame number of the output, whatever the test shows */ export const useRaw = rawFrame;
