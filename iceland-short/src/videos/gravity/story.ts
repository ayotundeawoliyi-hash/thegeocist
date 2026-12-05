// Shot list for "This road breaks gravity" (gravity hill), timed to the ElevenLabs narration (words.ts).
// Coordinates are world-local (the true frame). The road runs along z; "up the hill" = -z (truly downhill).
// Farm at the bottom on the right (x 11..28), big oak over the road at x -8.8, z -3.5.
import type { Act } from "./cast";
import { roadY as ry, groundY as gy, TILT } from "./sets";

export const FPS = 30;
export const END = 60.3;
export const TOTAL = Math.round(END * FPS);
export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll?: number };
export type Tod = "noon" | "gold" | "night" | "dawn";
export type Shot = { key: string; a: number; b: number; tod: Tod; cam: (u: number, t: number) => Cam; cast?: (t: number) => Act[]; tilt?: (t: number) => number; camTilt?: number; inside?: boolean; pivot?: number; shadowR?: number; dof?: number; shake?: (t: number) => number };

export const cl = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
export const out3 = (x: number) => 1 - Math.pow(1 - cl(x), 3);
/** burst-then-creep camera curve: most of the move in the first third, then a slow push */
const bc = (u: number) => 0.72 * out3(u * 3) + 0.28 * cl(u);
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const mv = (p0: V3, p1: V3, l0: V3, l1: V3, fov: number, roll = 0) => (u: number): Cam => { const k = bc(u); return { pos: lerp(p0, p1, k), look: lerp(l0, l1, k), fov, roll }; };
/** face timeline: [[time, face], ...] -> the face showing at t (switches 2 frames early) */
const fz = (t: number, tl: [number, string][]) => { let f = tl[0][1]; for (const [s, k] of tl) if (t >= s - 0.07) f = k; return f; };
const R = (z: number, dy: number) => ry(z) + dy;
export const BARN = { x: 17, z: -2, y: gy(17, -2) };
const BY = BARN.y;

// ---------------- moving things (shared with world.ts) ----------------
/** the apple from the oak: falls, bounces once, rolls "uphill" */
export const applePos = (t: number): V3 => { const x0 = -3.7, z0 = -3.2, y0 = R(-3.2, 4.3);
  if (t < 0.2) return [x0, y0, z0]; const tf = t - 0.2, yr = R(z0, 0.12);
  if (tf < 1.0) return [x0, Math.max(yr, y0 - 4.9 * tf * tf), z0];
  const tb = tf - 1.0; if (tb < 0.35) return [x0 + tb * 0.6, yr + Math.max(0, 1.6 * tb - 4.9 * tb * tb), z0 - tb * 0.5];
  const tr = tb - 0.35, z = z0 - 0.18 - 1.0 * tr - 0.45 * tr * tr; return [x0 + 0.21 + tr * 0.25, R(z, 0.12), z]; };
/** the red hatchback: in neutral at 3.4 s, rolls from 4.3 s (also rolls again in the finale) */
export const hatchZ = (t: number) => t < 4.3 ? 9 : t < 7 ? 9 - 1.1 * (t - 4.3) ** 2 : t > 55 ? 1 - 1.2 * (t - 55) ** 2 : -40;
/** the fallen bale: drops off the stack at "fallen", rolls up the road at "rolls" */
export const balePos = (t: number): [number, number, number, number] => { // x, y, z, roll angle
  const top: V3 = [7.6, gy(7.6, 5.4) + 2.05, 5.4], land: V3 = [4.0, gy(4.0, 4.2) + 0.75, 4.2];
  if (t < 9.94) return [...top, 0];
  if (t < 10.6) { const k = (t - 9.94) / 0.66; const x = top[0] + (land[0] - top[0]) * k, z = top[2] + (land[2] - top[2]) * k, y = top[1] + (land[1] - top[1]) * k * k + Math.sin(k * Math.PI) * 0.4; return [x, y, z, -k * 3]; }
  if (t < 10.88) return [...land, -3];
  const d = 1.9 * (t - 10.88) ** 2, z = land[2] - d; return [land[0] - Math.min(0.6, d * 0.08), ry(z) + 0.75, z, -3 + d / 0.75]; };
export const busZ = (t: number) => t < 25.98 ? -2 : -2 - 0.8 * (t - 25.98) ** 2;
export const LASER: V3 = [0, ry(8), 8];
export const beamLen = (t: number) => 160 * out3((t - 30.44) / 0.7);
export const signWipe = (t: number) => t < 53.25 ? 0 : t < 54.45 ? (t - 53.25) / 1.2 : 1;
export const tiltAt = (t: number) => t < 37.95 ? TILT : t < 38.9 ? TILT * (1 - ease((t - 37.95) / 0.95)) : t < 47.5 ? 0 : t < 48.6 ? TILT * ease((t - 47.5) / 1.1) : TILT;
/** coffee: pour 13.45-14.95, trickle grows uphill from 15.4 */
export const pourK = (t: number) => t < 13.35 ? 0 : t < 13.6 ? (t - 13.35) / 0.25 : t < 14.95 ? 1 : t < 15.25 ? 1 - (t - 14.95) / 0.3 : 0;
export const trickleLen = (t: number) => t < 15.35 ? 0.0 : Math.min(16, 0.8 + 9.5 * (t - 15.35) ** 1.15);
/** the finale: everything rolling up the road at once */
export const finaleBale = (t: number) => 2 - 1.3 * Math.max(0, t - 55) ** 2;

// ---------------- shots ----------------
const specs: Omit<Shot, "b">[] = [];
const S = (s: Omit<Shot, "b">) => specs.push(s);

// 1 HOOK: an apple drops from the oak and rolls uphill; a kid on the verge can't believe it
S({ key: "hook", a: 0, tod: "noon", cam: (u, t) => { const a = applePos(t), g = R(a[2], 0), lift = Math.max(0, a[1] - g - 0.12); return { pos: [a[0] + 1.8, g + 0.45 + lift * 0.55, a[2] + 0.6 - 0.15 * u], look: [a[0] - 0.2, a[1] + 0.08 + lift * 0.12, a[2] - 0.5], fov: 46 }; },
  cast: (t) => [{ k: `kid_${t > 1.3 ? "up" : "rest"}_${t > 1.3 ? "wow" : "oh"}`, x: -6.2, z: -4.4, s: 0.85 }] });
// 2 the red hatchback in neutral rolls itself up the hill
S({ key: "car", a: 2.5, tod: "noon", cam: (u, t) => { const z = hatchZ(t), k = bc(u), cz = z - 6.0 + 1.0 * k; return { pos: [3.9 - 0.5 * k, R(cz, 1.25), cz], look: [1.6, R(z, 0.75), z + 0.3], fov: 52 }; },
  cast: (t) => [{ k: `kid_${t > 4.4 ? "up" : "rest"}_${t > 4.4 ? "wow" : "oh"}`, x: 2.2, z: 10.6, s: 0.85 }] });
// 3 "You see, a farmer lives at the bottom"
S({ key: "farmer", a: 6.45, tod: "noon", cam: mv([-1.5, R(21, 3.0), 21], [-0.2, R(17.5, 2.0), 17.5], [9, R(8, 2.4), 8], [5.8, R(10.6, 1.5), 10.6], 50),
  cast: (t) => [{ k: `farmer_front_${fz(t, [[0, "bored"], [8.0, "unimpressed"]])}`, x: 4.8, z: 10.6 }] });
// 4 his fallen hay bale rolls back to the top
S({ key: "bale", a: 8.9, tod: "noon", shadowR: 30,
  cam: (u, t) => { const b = balePos(t), k = ease((t - 10.85) / 0.6); const p0: V3 = [-2.8, R(12.5, 2.0), 12.5], p1: V3 = [-1.4, R(6.5, 1.7), 6.5]; const pos = lerp(p0, p1, bc(u));
    const look = lerp([6.4, R(5.6, 1.6), 5.6], [b[0] - 0.8, b[1] + 0.4, b[2] - 1.5], k); return { pos, look, fov: 50 }; },
  cast: (t) => [{ k: `farmer_${t > 12.1 ? "up" : "rest"}_${fz(t, [[0, "bored"], [11.45, "suspicious"], [12.1, "oh"]])}`, x: 5.7, z: 7.8 }] });
// 5 he pours his coffee on the road... and it trickles uphill
S({ key: "coffee", a: 13.05, tod: "noon", dof: 2.4,
  cam: (u, t) => { if (t < 14.95) return mv([1.5, R(5.1, 1.5), 5.1], [1.95, R(4.6, 1.38), 4.6], [3.25, R(3.0, 1.15), 3.0], [3.3, R(2.85, 0.85), 2.85], 44)((t - 13.05) / 1.9);
    const k = bc((t - 14.95) / 2.0); return { pos: lerp([4.0, R(0.0, 0.5), 0.0], [3.95, R(-1.6, 0.36), -1.6], k), look: lerp([3.5, R(2.8, 0.8), 2.8], [3.55, R(2.0, 0.42), 2.0], k), fov: 50 }; },
  cast: (t) => [{ k: `farmer_half_${fz(t, [[0, "content"], [15.45, "oh"], [16.2, "wow"]])}`, x: 3.25, z: 3.0 }] });
// 6 by the weekend: the barn, the sign, the ticket booth and a line of cars
S({ key: "weekend", a: 16.95, tod: "noon", shadowR: 40, cam: mv([1.0, R(-15, 2.7), -15], [2.0, R(-10.5, 2.3), -10.5], [9, R(3, 2.0), 3], [9, R(3.5, 1.7), 3.5], 50),
  cast: (t) => [{ k: `farmer_front_${fz(t, [[0, "smirk"], [18.4, "grin"]])}`, x: 5.7, z: -0.3 }, { k: "kids/k8", x: 4.3, z: 11.5 }, { k: "kids/k12", x: 4.1, z: 16.8 }, { k: "kids/k17", x: 4.4, z: 22 }, { k: "kids/k3", x: 4.9, z: 6.2 }] });
// 7 "Gravity Road. Ten dollars." close on the hand-painted sign
S({ key: "sign", a: 19.7, tod: "noon", dof: 2.6, cam: (u, t) => { const k = bc(u), k2 = ease((t - 21.8) / 0.7); return { pos: lerp([3.6, BY + 2.0, 3.0], [6.2, BY + 1.7, 2.8], k), look: lerp([11.6, BY + 1.75, 2.6], [11.55, BY + 1.35, 2.6], k2 * 0.7 + k * 0.3), fov: 46 }; },
  cast: (t) => [{ k: `farmer_front_${fz(t, [[0, "smirk"], [21.95, "grin"]])}`, x: 11.0, z: 0.95 }] });
// 8 a physics teacher brings his class to debunk it
S({ key: "teacher", a: 22.95, tod: "noon", cam: mv([9.6, R(-12.5, 1.8), -12.5], [8.2, R(-10.5, 1.7), -10.5], [1.9, R(-4.5, 2.1), -4.5], [2.4, R(-5.2, 1.9), -5.2], 46),
  cast: (t) => [{ k: `teacher_front_${fz(t, [[0, "smirk"], [24.9, "suspicious"], [25.3, "smirk"]])}`, x: 4.15, z: -5.7 }] });
// 9 thirty kids scream (inside the bus)
S({ key: "inside", a: 25.9, tod: "noon", inside: true, shake: (t) => 0.035, cam: (u, t) => t < 26.62 ? { pos: [-0.3, 1.62, -6.45 + 0.12 * u], look: [-0.45, 1.3, -4.4], fov: 52 } : { pos: [0.1, 1.55, -5.4 + u * 0.4], look: [0, 1.2, 4], fov: 60 } });
// 10 ...as the bus climbs the hill
S({ key: "climb", a: 27.6, tod: "noon", shadowR: 35, cam: (u, t) => { const z = busZ(t); return { pos: lerp([6.4, R(6, 1.2), 6], [6.0, R(2, 1.3), 2], bc(u)), look: [1.8, ry(z - 3) + 2.0, z - 3], fov: 46 }; },
  cast: () => [] }); // the teacher is driving (purple, furious) - see world.ts
// 11 that night: the laser level
S({ key: "night", a: 29.2, tod: "night", tilt: () => 0, cam: mv([3.7, R(12.9, 1.45), 12.9], [2.9, R(11.8, 1.4), 11.8], [0.3, R(6, 1.15), 6], [0.2, R(4, 1.2), 4], 46),
  cast: (t) => [{ k: `teacher_${t > 30.3 ? "half" : "front"}_${fz(t, [[0, "content"], [30.5, "smirk"]])}`, x: 1.2, z: 8.75 }] });
// 12 the farther it goes, the higher it floats: fly along the beam
S({ key: "fly", a: 32.15, tod: "night", tilt: () => 0, shadowR: 30, cam: (u) => { const k = out3(u * 1.1) * 0.85 + u * 0.15, z = 6 - 82 * k, by = ry(8) + 1.3; return { pos: [0.55, by + 0.38, z], look: [0.0, by - 1.0 - 1.2 * k, z - 16], fov: 48 }; } });
// 13a the teacher, stunned
S({ key: "stunned", a: 35.85, tod: "night", tilt: () => 0, dof: 2.8, cam: mv([1.95, R(10.8, 1.55), 10.8], [1.75, R(10.25, 1.5), 10.25], [1.2, R(8.75, 1.45), 8.75], [1.2, R(8.75, 1.5), 8.75], 38),
  cast: (t) => [{ k: `teacher_${t > 36.25 ? "up" : "half"}_${fz(t, [[0, "oh"], [36.25, "stunned"]])}`, x: 1.2, z: 8.75 }] });
// 13b it's going DOWN: the world tips into its true level (camera stays in the illusion frame)
S({ key: "reveal", a: 37.8, tod: "dawn", camTilt: TILT, pivot: -48, shadowR: 70, cam: mv([20, R(-56, 4.5), -56], [19, R(-56, 4.2), -57], [0, R(-52, 1.5), -52], [0, R(-52, 1.5), -52], 40) });
// 14 so why does this keep happening? (dawn, true level)
S({ key: "why", a: 39.4, tod: "dawn", cam: mv([0.4, R(-5.5, 0.8), -5.5], [0.9, R(-4.2, 0.85), -4.2], [3.6, R(2.8, 1.4), 2.8], [3.6, R(2.8, 1.35), 2.8], 50),
  cast: (t) => [{ k: `farmer_front_${fz(t, [[0, "suspicious"], [40.6, "unimpressed"]])}`, x: 3.0, z: 2.0 }, { k: `teacher_front_${fz(t, [[0, "suspicious"], [40.9, "nervous"]])}`, x: 4.7, z: 2.8 }] });
// 15 it's called a gravity hill (the green sign)
S({ key: "called", a: 41.65, tod: "dawn", cam: mv([1.6, R(-13, 1.6), -13], [2.9, R(-19, 2.3), -19], [6.4, gy(6.4, -26) + 3.3, -26], [6.4, gy(6.4, -26) + 3.5, -26], 46) });
// 16-17 no flat horizon: side view, the brain's level line, then the world tips back into the illusion
const hzCam = mv([21, R(-64, 4.8), -64], [20, R(-64, 4.5), -65], [0, R(-58, 1.2), -58], [0, R(-58, 1.5), -58], 50);
S({ key: "horizon", a: 44.15, tod: "dawn", shadowR: 80, camTilt: 0, pivot: -60, cam: hzCam,
  cast: (t) => { const c = hzCam((t - 44.15) / 5.45), p = c.pos, n = Math.hypot(c.look[0] - p[0], c.look[2] - p[2]), ux = (c.look[0] - p[0]) / n, uz = (c.look[2] - p[2]) / n;
    return [{ k: `teacher_half_${fz(t, [[0, "suspicious"], [45.7, "smirk"], [47.4, "oh"], [48.5, "wow"]])}`, x: p[0] + ux * 2.9 - uz * 0.85, z: p[2] + uz * 2.9 + ux * 0.85, y: p[1] - 1.95, s: 0.95 }]; } });
// 18 the farmer hears the proof, grabs his paintbrush
S({ key: "brush", a: 49.6, tod: "gold", cam: mv([7.4, BY + 1.8, -0.6], [8.2, BY + 1.65, 0.4], [11.2, BY + 1.45, 2.0], [11.3, BY + 1.4, 2.2], 46),
  cast: (t) => [{ k: `farmer_${t > 51.45 ? "half" : "front"}_${fz(t, [[0, "unimpressed"], [51.45, "smirk"]])}`, x: 11.0, z: 1.75 }] });
// 19 changes the ten to a twenty
S({ key: "paint", a: 52.85, tod: "gold", dof: 2.8, cam: mv([8.5, BY + 1.55, 3.95], [8.95, BY + 1.5, 3.7], [11.3, BY + 1.3, 2.35], [11.3, BY + 1.3, 2.35], 42),
  cast: (t) => [{ k: `farmer_half_${fz(t, [[0, "unimpressed"], [54.2, "smirk"]])}`, x: 11.0, z: 2.05, hop: 0.01 * Math.sin(t * 20) }] });
// 20 on this road, everything rolls down
S({ key: "rolls", a: 55.05, tod: "gold", shadowR: 45, cam: mv([1.6, R(25, 2.2), 25], [1.2, R(21, 3.6), 21], [0, R(-22, 2.6), -22], [0, R(-26, 1.8), -26], 50),
  cast: (t) => [{ k: `farmer_front_${fz(t, [[0, "content"]])}`, x: 5.2, z: 8.4 }, { k: "kids/k8", x: 4.4, z: 13 }, { k: "kids/k12", x: 4.8, z: 15 }] });
// 21 only the ticket price goes up
S({ key: "price", a: 57.95, tod: "gold", dof: 2.4, cam: mv([4.6, BY + 2.1, 1.4], [6.8, BY + 1.8, 2.1], [11.6, BY + 1.9, 2.6], [11.55, BY + 1.45, 2.6], 44),
  cast: (t) => [{ k: `farmer_front_${fz(t, [[0, "content"], [59.3, "grin"]])}`, x: 10.9, z: 1.5 }] });

export const SHOTS: Shot[] = specs.map((s, i) => ({ ...s, b: i + 1 < specs.length ? specs[i + 1].a : END }));
export const shotAt = (t: number) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
export const U = (s: Shot, t: number) => cl((t - s.a) / (s.b - s.a));
