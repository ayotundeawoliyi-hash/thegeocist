// Timeline of "The Shed": 19 shots timed to the Michael read (timing.ts, generated from shed-short/voice), three sets
// (the back garden with the shed, the shed's inside, a London high street) and every camera. Ricks pacing: joins land
// just after a sentence starts (quoted lines: on the first word), most joins are ~6-frame dissolves (done in the final
// assembly, see JOINS), long travelling takes carry the escalation, the camera never stops and settles on the last
// frame. No shake, no flash frames.
// Framing is by rule, not by hand: fr() places the camera from a subject's head, the size its head should take in the
// frame (fraction of the frame height), the screen spot it should sit at and the view angle; push-ins keep that spot.
// Camera coordinates are set-local; camAt adds ORIGIN.
import { LINES, EV as EVT, END } from "./timing";
export const FPS = 30;
export const TOTAL = Math.round(END * FPS); // 66.5 s: the last word ends at 66.19 s
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const F = (t: number) => Math.round(t * FPS);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const EV = EVT;
export type SetId = "garden" | "inside" | "street";
export const ORIGIN: Record<SetId, V3> = { garden: [0, 0, 0], inside: [80, 0, 0], street: [0, 0, -300] };
export type Light = "day" | "inside" | "street" | "golden" | "dusk" | "blue" | "night";

// ---------------- stage marks (set-local x, z) shared by the cast (world.ts) and the cameras ----------------
/** head-centre heights (m) of an adult card at scale 1.38: standing, seated on a SEAT-high chair */
export const HEAD = { stand: 1.28, sit: 1.05, stout: 1.17, kid: 0.88 };
export const M = {
  // garden
  door: [-0.5, 1.5] as [number, number], plaque: [-0.5, 1.07] as [number, number],
  table: [-0.55, 3.45] as [number, number], dinerL: [-0.97, 3.0] as [number, number], dinerR: [-0.13, 3.0] as [number, number], chefT: [0.78, 3.4] as [number, number],
  laptop: [-0.9, 3.36] as [number, number],
  micro: [-2.25, 2.45] as [number, number], chefM: [-2.75, 2.92] as [number, number],
  arm: [1.8, 3.95] as [number, number], armSit: [1.8, 4.13] as [number, number], side: [1.2, 4.05] as [number, number],
  sofa: [0.3, 5.2] as [number, number], sofaL: [-0.45, 5.66] as [number, number], sofaM: [0.3, 5.66] as [number, number], sofaR: [1.05, 5.66] as [number, number], sofaGuy: [1.98, 6.02] as [number, number],
  pole: [2.75, 0.4] as [number, number], crank: [3.2, 1.0] as [number, number], cheer1: [1.72, 1.85] as [number, number],
  painter: [1.5, 1.5] as [number, number], proud: [-1.15, 1.7] as [number, number], chefBy: [-1.75, 2.15] as [number, number],
  // inside the shed
  photog: [-1.22, 0.0] as [number, number], crate: [-1.2, 0.35] as [number, number], easel: [1.45, 0.2] as [number, number], chalker: [0.62, 0.05] as [number, number],
  // high street
  caller: [-10.0, 2.6] as [number, number], passer: [0.1, 2.9] as [number, number],
};
export const head = (m: [number, number], pose: keyof typeof HEAD = "stand", dy = 0): V3 => [m[0], HEAD[pose] + dy, m[1]];

// ---------------- shots ----------------
/** a join just after line n starts (quoted lines: on the first word) */
const A = (n: number, d = 0.1) => LINES[n - 1].s + d;
export type ShotDef = { id: number; a: number; b: number; set: SetId; light: Light; R: number; focus: V3 };
const S = (id: number, a: number, b: number, set: SetId, light: Light, focus: V3, R = 14): ShotDef => ({ id, a: F(a), b: F(b), set, light, R, focus });
export const SHOTS: ShotDef[] = [
  S(1, 0, A(2), "garden", "night", [0, 0, 3], 14),             // the best restaurant in London was a garden shed (the payoff, at night)
  S(2, A(2), A(3), "garden", "day", [0, 0, 3], 18),            // a guy lives in a tiny shed ... lists it online as a restaurant
  S(3, A(3), A(4), "inside", "inside", [0, 0, 0], 6),          // no kitchen, no chef, no food
  S(4, A(4), A(5), "inside", "inside", [-1.2, 0, 0.3], 6),     // photos of dishes made of shaving foam and sponges
  S(5, A(5), A(6), "inside", "inside", [1.2, 0, 0.2], 6),      // the menu: just moods
  S(6, A(6), A(7, 0), "garden", "day", [0.5, 0, 5.4], 10),     // friends post five-star reviews
  S(7, A(7, 0), A(8), "garden", "day", [0.3, 0, 5.4], 8),      // "Five stars? For a shed?"
  S(8, A(8), A(9), "garden", "day", [1.5, 0, 1.5], 24),        // dead last of eighteen thousand ... it climbs (the ranking pole)
  S(9, A(9), A(10), "garden", "day", [0.5, 0, 1.5], 8),        // no address, appointment only
  S(10, A(10), A(11, 0), "garden", "day", [1.5, 0, 4], 8),     // the phone won't stop ringing
  S(11, A(11, 0), A(12, 0), "street", "street", [-10, 0, 3], 14), // "Hi! Table for two, this Saturday?"
  S(12, A(12, 0), A(13), "garden", "day", [1.5, 0, 4], 8),     // "Sorry, we're fully booked."
  S(13, A(13), A(14), "garden", "golden", [1, 0, 1.5], 24),    // six months later: number one in London; nobody has ever eaten there
  S(14, A(14), A(16), "street", "blue", [3, 0, 2], 20),        // why? social proof ... you copy the crowd
  S(15, A(16), A(17), "garden", "dusk", [0.3, 0, 5.4], 10),    // reviews from strangers ... who are his mates (pull-out reveal)
  S(16, A(17), A(19), "street", "blue", [6, 0, 2], 24),        // the empty restaurant, the busy one, the waiting list
  S(17, A(19), A(21), "garden", "night", [-0.8, 0, 3], 12),    // he finally opens; real guests; one-pound microwave meals
  S(18, A(21), A(22, 0), "garden", "night", [-0.2, 0, 3.2], 8),// the food is terrible; a guest leans in
  S(19, A(22, 0), END, "garden", "night", [0.2, 0, 3.2], 8),   // "When can we come back?" "Sorry, we're fully booked."
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** quoted character lines: the only stretches where a mouth moves */
export const QUOTES: { who: string; s: number; e: number }[] = [
  { who: "f2", s: LINES[6].s, e: LINES[6].e }, { who: "caller", s: LINES[10].s, e: LINES[10].e }, { who: "guy", s: LINES[11].s, e: LINES[11].e },
  { who: "diner", s: LINES[21].s, e: LINES[21].e }, { who: "chef", s: LINES[22].s, e: LINES[22].e },
];
/** joins: d = cross-dissolve length in frames (0 = hard cut); the outgoing shot keeps running under the incoming one */
export const JOINS: { f: number; from: number; to: number; d: number }[] = SHOTS.slice(1).map((s, i) => ({
  f: s.a, from: SHOTS[i].id, to: s.id, d: [7, 12, 19].includes(s.id) ? 0 : 6,
}));

// ---------------- cameras ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { t: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
/** quintic ease: starts and ends at rest */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], kf = F(k.t);
    if (f < kf) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - kf) / (k.dur ?? 12)));
  }
  return cur;
};
const ASPECT = 1080 / 1920, HEAD_D = 0.58;
/** a framing: the subject point, the camera's direction from it, the distance, the look offset (at that distance) */
export type Fr = { at: V3; dir: V3; d: number; off: V3; fov: number };
const rad = (d: number) => (d * Math.PI) / 180;
/**
 * frame a subject: `at` (usually a head centre) takes `size` of the frame height (for a 0.58 m head), sits at screen
 * (x, y) (fractions from the left / top), seen from azimuth `az` (deg, 0 = from +z, + = from the right) and
 * elevation `el` (deg, + = from above). `size` < 0 means a fixed distance of -size metres.
 */
export const fr = (at: V3, size: number, az = 0, el = 8, fov = 40, y = 0.38, x = 0.5): Fr => {
  const th = Math.tan(rad(fov) / 2), d = size < 0 ? -size : HEAD_D / (2 * size * th);
  const ca = Math.cos(rad(az)), sa = Math.sin(rad(az)), ce = Math.cos(rad(el)), se = Math.sin(rad(el));
  const dir: V3 = [sa * ce, se, ca * ce], up: V3 = [-se * sa, ce, -se * ca], right: V3 = [ca, 0, -sa];
  const dy = (0.5 - y) * 2 * th * d, dx = (x - 0.5) * 2 * th * ASPECT * d;
  return { at, dir, d, off: [-up[0] * dy - right[0] * dx, -up[1] * dy - right[1] * dx, -up[2] * dy - right[2] * dx], fov };
};
/** the camera for a framing, k = distance scale (1 = as framed, < 1 = pushed in; the subject keeps its screen spot) */
const cam = (a: Fr, k = 1): Shot => ({ pos: [a.at[0] + a.dir[0] * a.d * k, a.at[1] + a.dir[1] * a.d * k, a.at[2] + a.dir[2] * a.d * k], look: [a.at[0] + a.off[0] * k, a.at[1] + a.off[1] * k, a.at[2] + a.off[2] * k], fov: a.fov });
const lerpV = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mixFr = (a: Fr, b: Fr, u: number): Fr => ({ at: lerpV(a.at, b.at, u), dir: norm(lerpV(a.dir, b.dir, u)), d: a.d + (b.d - a.d) * u, off: lerpV(a.off, b.off, u), fov: a.fov + (b.fov - a.fov) * u });
/** push-in on a framing from t0: the distance shrinks by `rate` per frame (exponential creep, never static) */
const PF = (a: Fr, t0: number, rate = 0.0025) => (f: number): Shot => cam(a, Math.exp(-rate * Math.max(0, f - F(t0))));
/** an eased move between two framings over [t0, t1] (arcs around the subject; the push-in continues after) */
const TF = (a: Fr, b: Fr, t0: number, t1: number, ease = smooth, rate = 0.0025) => (f: number): Shot => {
  const t = f / FPS, u = ease((t - t0) / (t1 - t0));
  return cam(mixFr(a, b, u), Math.exp(-rate * Math.max(0, f - F(t1))));
};
/** the passer-by in shot 14: still until "copy the crowd", then walks right toward the queue at 1.4 m/s */
export const passerX = (t: number) => M.passer[0] + 1.4 * Math.max(0, t - EV.copy);
/** the ranking board's height on its telescopic pole (m, set-local) */
export const boardY = (t: number) => {
  if (t < EV.climbs - 0.1) return 3.1;
  if (t < SHOTS[12].a / FPS) { // climbs in three hops, one per number
    const hops: [number, number][] = [[EV.ten - 0.15, 5.6], [EV.oneK - 0.15, 8.4], [EV.hundred - 0.15, 11.4]];
    let y = 3.1; for (const [t0, y1] of hops) { const u = easeOut((t - t0) / 0.45); y += (y1 - y) * u; } return y;
  }
  return 14.2; // number one: all the way up
};
const BX = M.pole[0], BZ = M.pole[1];
const sh = (id: number) => SHOTS[id - 1].a / FPS;
const CAMS: Record<number, Key[]> = {
  // 1: night payoff tableau: the lit shed, the full table, the chef at his door, the queue up the lawn
  1: [{ t: 0, s: PF(fr([-0.3, 1.0, 2.5], -11.0, -6, 20, 46, 0.55), 0, 0.0012) }],
  // 2: crane down onto the guy at his garden table, then in on the laptop as he lists it
  2: [
    { t: sh(2), s: TF(fr([-0.3, 1.2, 2.2], -11.5, 4, 30, 46, 0.52), fr(head(M.dinerL, "sit"), 0.085, 14, 16, 40, 0.36, 0.42), sh(2), EV.backyard + 0.2, smooth) },
    { t: EV.lists - 0.15, dur: 18, s: PF(fr([-0.62, 0.92, 3.1], 0.2, 8, 24, 38, 0.42), EV.lists, 0.003) },
  ],
  // 3: across the empty shed: the KITCHEN lawnmower, the CHEF chair, the fridge with one lemon
  3: [
    { t: sh(3), s: PF(fr([-1.45, 0.62, -0.85], -2.6, 8, 16, 44, 0.5), sh(3), 0.003) },
    { t: EV.chef - 0.27, cut: true, s: PF(fr([0.0, 0.7, -0.9], -2.5, 0, 14, 44, 0.5), EV.chef, 0.003) },
    { t: EV.food - 0.25, cut: true, s: PF(fr([1.4, 0.47, -0.85], -2.1, -14, 12, 44, 0.48), EV.food, 0.004) },
  ],
  // 4: the photo shoot: guy behind the crate with the foam can, then in on the foam "dessert"
  4: [
    { t: sh(4), s: PF(fr(head(M.photog), 0.12, 12, 6, 40, 0.32), sh(4), 0.0025) },
    { t: EV.foam - 0.18, cut: true, s: PF(fr([-1.19, 0.64, 0.37], 0.42, 8, 16, 40, 0.5), EV.foam, 0.0025) },
  ],
  // 5: the chalk menu on the easel, the guy beside it, then in on the words
  5: [
    { t: sh(5), s: PF(fr([1.12, 1.2, 0.12], 0.155, -18, 4, 40, 0.42), sh(5), 0.0012) },
  ],
  // 6: the mates on the sofa posting reviews, the guy cheering at the end
  6: [{ t: sh(6), s: PF(fr([0.78, 1.12, 5.75], 0.085, 6, 9, 40, 0.42, 0.5), sh(6), 0.002) }],
  // 7: hard cut, the three mates, the middle one not sure
  7: [{ t: sh(7), s: PF(fr(head(M.sofaM, "sit"), 0.125, -4, 5, 38, 0.38), sh(7), 0.003) }],
  // 8: the board on its pole, then up with it as it climbs
  8: [
    { t: sh(8), s: PF(fr([1.75, 2.35, 1.0], -9.6, -6, 2, 50, 0.42), sh(8), 0.0008) },
    { t: EV.climbs - 0.1, dur: 16, s: (f) => { const t = f / FPS, y = boardY(t), u = smooth((t - EV.climbs) / 3.2);
      return cam(fr([BX, y + 0.42, BZ], 0.12 - 0.045 * u, 7 + 5 * u, -4 + 8 * u, 42, 0.36)); } },
  ],
  // 9: paints over the address board; then the APPOINTMENT ONLY sign on the door
  9: [
    { t: sh(9), s: PF(fr([1.1, 1.0, 1.35], 0.175, 12, 8, 40, 0.3, 0.46), sh(9), 0.0025) },
    { t: EV.appointment - 0.3, dur: 16, s: PF(fr([-0.3, 1.25, 1.15], 0.17, 8, 6, 40, 0.42), EV.appointment, 0.0025) },
  ],
  // 10: the phone buzzing on the side table, the guy cool in his chair
  10: [{ t: sh(10), s: PF(fr([1.5, 0.82, 4.1], 0.19, -8, 14, 40, 0.45), sh(10), 0.004) }],
  // 11: the caller on the high street
  11: [{ t: sh(11), s: PF(fr(head(M.caller, "stand"), 0.14, 16, 10, 38, 0.34), sh(11), 0.003) }],
  // 12: hard cut, the guy on the phone: fully booked
  12: [{ t: sh(12), s: PF(fr(head(M.armSit, "sit"), 0.17, 12, 20, 38, 0.36, 0.4), sh(12), 0.0035) }],
  // 13: the board hits #1 up in the sky, crane down to the plaque + the proud guy, drift to the empty window
  13: [
    { t: sh(13), s: PF(fr([BX, 14.2 + 0.42, BZ], 0.12, 14, -2, 42, 0.4), sh(13), 0.002) },
    { t: EV.one + 0.45, dur: 1, s: TF(fr([BX, 14.2 + 0.42, BZ], 0.12, 14, -2, 42, 0.4), fr([-0.62, 1.2, 1.4], 0.125, 10, 6, 40, 0.42), EV.one + 0.45, EV.eighteen2 + 0.35, glide) },
    { t: EV.nobody - 0.15, dur: 26, s: PF(fr([0.65, 1.27, 1.0], 0.32, 4, 3, 38, 0.42), EV.nobody, 0.003) },
  ],
  // 14: the high street: empty GOOD FOOD vs packed SOCIAL PROOF; the passer-by copies the crowd
  14: [
    { t: sh(14), s: TF(fr([-4.0, 2.3, 1.0], -11.5, 0, 10, 48, 0.4), fr([4.0, 2.4, 1.0], -11.5, 0, 10, 48, 0.4), EV.happening - 0.1, EV.social + 0.1, smooth) },
    { t: EV.when - 0.15, dur: 18, s: PF(fr(head(M.passer), 0.16, 6, 8, 40, 0.38), EV.when, 0.002) },
    { t: EV.copy - 0.1, dur: 14, s: (f) => cam(fr([passerX(f / FPS) + 0.6, 1.25, 2.6], 0.13, 6, 9, 42, 0.38, 0.5)) },
  ],
  // 15: a phone full of five-star "stranger" reviews, pull out to the mates in disguise
  15: [
    { t: sh(15), s: PF(fr([0.39, 0.584, 5.7], 2.0, 0, 24, 36, 0.4), sh(15), 0.0012) },
    { t: EV.proof2 + 0.18, cut: true, s: PF(fr(head(M.sofaM, "sit"), 0.11, 4, 22, 38, 0.44), EV.proof2 + 0.18, 0.0025) },
  ],
  // 16: one long truck along the high street: the empty restaurant, the busy one, the queue, the waiting list
  16: [{ t: sh(16), s: (f) => {
    // hold on the empty GOOD FOOD (whole fascia in frame), truck to the packed SOCIAL PROOF, then down the queue to the end of the line
    const t = f / FPS, u1 = smooth((t - EV.empty - 0.1) / 1.9), u2 = smooth((t - EV.waiting + 0.4) / 2.6), x = -4 + 8 * u1 + 9 * u2;
    return { pos: [x, 2.3 - 0.4 * u2, 12.6 - 0.6 * u2], look: [x, 2.0 - 0.7 * u2, 1.0], fov: 48 };
  } }],
  // 17: night: he opens (fairy lights on), real guests sit down, the microwave dings
  17: [
    { t: sh(17), s: TF(fr([-0.5, 1.15, 2.2], -9.5, -4, 12, 42, 0.45), fr([-1.55, 1.1, 2.6], -9.2, -6, 5, 42, 0.42), sh(17), EV.guests + 0.4, smooth) },
    { t: EV.serves - 0.25, dur: 18, s: PF(fr([-1.35, 1.1, 2.75], 0.082, 8, 8, 40, 0.42), EV.serves, 0.0015) },
  ],
  // 18: at the table: terrible food; the guest leans in
  18: [{ t: sh(18), s: PF(fr([-0.1, 1.12, 3.2], 0.108, -3, 9, 40, 0.4), sh(18), 0.0018) }],
  // 19: hard cut, the two of them: "When can we come back?" "Sorry, we're fully booked."
  19: [{ t: sh(19), s: PF(fr([0.36, 1.15, 3.2], 0.175, -4, 6, 38, 0.38), sh(19), 0.002) }],
};
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], o = ORIGIN[s.set];
  // the last shot settles: camera time slows to a stop over the final 24 frames (ends still, no fade)
  const T0 = TOTAL - 24, d = f - T0;
  const ff = id === 19 && d > 0 ? T0 + Math.min(d, 24) - Math.min(d, 24) ** 2 / 48 : f;
  const c = run(CAMS[id], ff);
  return { ...c, pos: add(c.pos, o), look: add(c.look, o) };
};
