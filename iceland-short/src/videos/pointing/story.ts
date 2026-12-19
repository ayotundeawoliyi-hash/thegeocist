// Timeline of "Why Japanese Train Drivers Point at Nothing": 18 shots timed to the Michael read (timing.ts, generated
// from pointing-short/voice), three sets (the driver's cab moving through Tokyo, a station platform with a train, a
// research lab). Built to the Rick's Clips research (ricks-clips-check): 10-22 shots, ~6-frame dissolves, hard cuts
// only inside a scene on the quoted lines, the camera never locked off (push-ins by default, a few long takes that
// travel between framings), an opening action with its effect in the first seconds, a settled last picture.
// Framing is by rule: fr() places the camera from a subject's head, its size in frame, its screen spot and the angle.
import { LINES, EV as EVT, END } from "./timing";
export const FPS = 30;
export const TOTAL = Math.round(END * FPS);
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const F = (t: number) => Math.round(t * FPS);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const EV = EVT;
export type SetId = "cab" | "station" | "lab";
export const ORIGIN: Record<SetId, V3> = { cab: [0, 0, 0], station: [300, 0, 0], lab: [-300, 0, 0] };
export type Light = "day" | "golden" | "blue" | "night" | "morning" | "lab";

// ---------------- marks (set-local x, z) ----------------
export const HEAD = { stand: 1.28, sit: 1.0, stout: 1.17, kid: 0.88 };
export const M = {
  // cab (moves with the train)
  drv: [-0.55, -0.2] as [number, number], trn: [0.4, -0.45] as [number, number], trnIn: [1.05, 0.9] as [number, number], trnBack: [0.95, 0.75] as [number, number],
  // station
  rookP: [-2.9, -5.2] as [number, number], cond: [-2.7, 46] as [number, number], guard: [-2.8, -21] as [number, number], tourist: [-3.4, -15.5] as [number, number],
  // lab
  res1: [-0.25, -0.9] as [number, number], res2: [2.3, -1.2] as [number, number], subj: [-1.6, -0.85] as [number, number],
};
export const head = (m: [number, number], pose: keyof typeof HEAD = "stand", dy = 0): V3 => [m[0], HEAD[pose] + dy, m[1]];

// ---------------- shots ----------------
const A = (n: number, d = 0.1) => LINES[n - 1].s + d;
export type ShotDef = { id: number; a: number; b: number; set: SetId; light: Light; R: number; focus: V3 };
const S = (id: number, a: number, b: number, set: SetId, light: Light, focus: V3, R = 12): ShotDef => ({ id, a: F(a), b: F(b), set, light, R, focus });
export const SHOTS: ShotDef[] = [
  S(1, 0, A(2), "cab", "day", [0, 0, 0], 40),                 // hook: the trainer snaps a point at the green signal
  S(2, A(2), A(3), "station", "morning", [-3, 0, -5], 30),   // imagine: your first day, Tokyo platform, the train
  S(3, A(3), A(4, 0), "cab", "day", [0, 0, 0], 40),          // the trainer squeezes in, gloves, hat, points
  S(4, A(4, 0), A(5), "cab", "day", [0, 0, 0], 40),          // "Signal, green!" (hard cut)
  S(5, A(5), A(6), "cab", "day", [0, 0, 0], 40),             // nobody answers, just you two (from the track)
  S(6, A(6), A(10), "cab", "day", [0, 0, 0], 40),            // the dial "Speed, sixty!", the watch "On time!" (long take)
  S(7, A(10), A(11, 0), "cab", "day", [0, 0, 0], 60),        // an empty platform ahead
  S(8, A(11, 0), A(12), "cab", "day", [0, 0, 0], 40),        // "Platform, clear!" (hard cut)
  S(9, A(12), A(13), "cab", "day", [0, 0, 0], 40),           // wait... is he okay?
  S(10, A(13), A(14), "station", "day", [-2, 0, 15], 45),    // everyone does it: conductor, platform guard, the ghost (long take)
  S(11, A(14), A(15), "cab", "day", [0, 0, 0], 40),          // he hands you the controls: you just look, way cooler
  S(12, A(15), A(16), "station", "golden", [-2, 0, 0], 45),  // the next station: you sail past the stop line
  S(13, A(16), A(17), "cab", "golden", [0, 0, 0], 40),       // you looked right at it
  S(14, A(17), A(18), "cab", "night", [0, 0, 0], 40),        // you see: autopilot; point, say, hear: all agree
  S(15, A(18), A(19), "lab", "lab", [0, 0, -1], 10),         // researchers: mistakes drop 85 %
  S(16, A(19), A(20, 0), "cab", "morning", [0, 0, 0], 40),   // the next morning, you point at the signal
  S(17, A(20, 0), A(21), "cab", "morning", [0, 0, 0], 40),   // "Signal, green!" (hard cut)
  S(18, A(21), END, "station", "morning", [-2, 0, -10], 40), // a tourist films the weird guy
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** quoted lines: the only stretches where a mouth moves */
export const QUOTES: { who: string; s: number; e: number }[] = [
  { who: "trainer", s: LINES[3].s, e: LINES[3].e }, { who: "trainer", s: LINES[6].s, e: LINES[6].e }, { who: "trainer", s: LINES[8].s, e: LINES[8].e },
  { who: "trainer", s: LINES[10].s, e: LINES[10].e }, { who: "rook", s: LINES[19].s, e: LINES[19].e },
];
export const JOINS: { f: number; from: number; to: number; d: number }[] = SHOTS.slice(1).map((s, i) => ({
  f: s.a, from: SHOTS[i].id, to: s.id, d: s.id === 4 ? 0 : 6,   // one hard cut (the first "Signal, green!"), dissolves elsewhere (Rick's: 0-1 hard cuts)
}));

// ---------------- the train's position ----------------
/** the cab's z along the line (set-local, forward = -z) per shot: a steady roll, so the city streams past */
const CABZ: Record<number, [number, number]> = { 1: [-8, 5], 3: [-150, 5], 4: [-171, 5], 5: [-176, 5], 6: [-250, 4], 7: [-318, 6], 8: [-352, 5], 9: [-358, 5], 11: [-470, 6], 13: [-392, 9], 14: [-600, 1.5], 16: [-170, 5], 17: [-182, 5] };
export const cabZ = (id: number, t: number) => { const c = CABZ[id]; return c ? c[0] - c[1] * (t - SHOTS[id - 1].a / FPS) : 0; };
/** the station train's front z: stopped at the marker, sailing past it (12), pulling in to stop on it (18) */
export const STOP = -8;
export const trainFront = (id: number, t: number) => {
  if (id === 12) return STOP - 6.5 * (t - EV.stop);
  if (id === 18) { const t1 = EV.weird + 0.2, d = t1 - t; return d <= 0 ? STOP : STOP + 0.5 * 4.2 * d * d * 0.9; } // decelerates onto the marker
  return STOP;
};

// ---------------- cameras ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { t: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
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
export type Fr = { at: V3; dir: V3; d: number; off: V3; fov: number };
const rad = (d: number) => (d * Math.PI) / 180;
/** frame `at` so a 0.58 m head takes `size` of the frame height (size < 0: a fixed distance of -size m), at screen
 *  (x, y), from azimuth az (deg, 0 = from +z, + = from +x) and elevation el */
export const fr = (at: V3, size: number, az = 0, el = 8, fov = 40, y = 0.38, x = 0.5): Fr => {
  const th = Math.tan(rad(fov) / 2), d = size < 0 ? -size : HEAD_D / (2 * size * th);
  const ca = Math.cos(rad(az)), sa = Math.sin(rad(az)), ce = Math.cos(rad(el)), se = Math.sin(rad(el));
  const dir: V3 = [sa * ce, se, ca * ce], up: V3 = [-se * sa, ce, -se * ca], right: V3 = [ca, 0, -sa];
  const dy = (0.5 - y) * 2 * th * d, dx = (x - 0.5) * 2 * th * ASPECT * d;
  return { at, dir, d, off: [-up[0] * dy - right[0] * dx, -up[1] * dy - right[1] * dx, -up[2] * dy - right[2] * dx], fov };
};
const cam = (a: Fr, k = 1): Shot => ({ pos: [a.at[0] + a.dir[0] * a.d * k, a.at[1] + a.dir[1] * a.d * k, a.at[2] + a.dir[2] * a.d * k], look: [a.at[0] + a.off[0] * k, a.at[1] + a.off[1] * k, a.at[2] + a.off[2] * k], fov: a.fov });
const lerpV = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mixFr = (a: Fr, b: Fr, u: number): Fr => ({ at: lerpV(a.at, b.at, u), dir: norm(lerpV(a.dir, b.dir, u)), d: a.d + (b.d - a.d) * u, off: lerpV(a.off, b.off, u), fov: a.fov + (b.fov - a.fov) * u });
const PF = (a: Fr, t0: number, rate = 0.0025) => (f: number): Shot => cam(a, Math.exp(-rate * Math.max(0, f - F(t0))));
const TF = (a: Fr, b: Fr, t0: number, t1: number, ease = smooth, rate = 0.0025) => (f: number): Shot => {
  const t = f / FPS, u = ease((t - t0) / (t1 - t0));
  return cam(mixFr(a, b, u), Math.exp(-rate * Math.max(0, f - F(t1))));
};
const sh = (id: number) => SHOTS[id - 1].a / FPS;
const D = M.drv, Tn = M.trn;
const DH = head(D, "sit"), TH = head(Tn, "stout");
const CAMS: Record<number, Key[]> = {
  // 1: from the right of the cab: the trainer points through the windshield at the signal; push in to him at "smartest"
  1: [{ t: 0, s: TF(fr([-0.2, 1.25, -0.6], -3.4, 62, 6, 50, 0.4, 0.5), fr(TH, 0.16, 70, 4, 46, 0.36, 0.4), 0, EV.smartest + 0.6, smooth, 0.002) }],
  // 2: crane down from the Tokyo skyline to you on the platform beside the train
  2: [{ t: sh(2), s: TF(fr([-2.4, 3.6, -7], -12, -62, 4, 48, 0.32), fr(head(M.rookP), 0.14, -58, 6, 42, 0.38, 0.5), sh(2), EV.tokyo + 0.3, smooth, 0.002) }],
  // 3: two-shot from the right: the trainer squeezes in, the gloves, the hat, the point
  3: [
    { t: sh(3), s: PF(fr([-0.1, 1.1, -0.3], -3.0, 64, 8, 50, 0.42), sh(3), 0.002) },
    { t: EV.gloves - 0.2, dur: 14, s: PF(fr(TH, 0.15, 74, 6, 44, 0.36, 0.42), EV.gloves, 0.002) },
    { t: EV.points - 0.25, dur: 14, s: PF(fr([0.0, 1.2, -0.7], -2.6, 66, 6, 48, 0.4, 0.42), EV.points, 0.003) },
  ],
  // 4: hard cut, the trainer close: "Signal, green!" (the signal over his shoulder)
  4: [{ t: sh(4), s: PF(fr(TH, 0.2, 58, 2, 42, 0.42, 0.36), sh(4), 0.004) }],
  // 5: from out on the track, looking in through the windshield: two men in a tiny cab, nobody talks
  5: [{ t: sh(5), s: PF(fr([-0.1, 1.1, -0.35], -4.2, 0, 4, 44, 0.42), sh(5), 0.0025) }],
  // 6: long take at the desk: the speed dial, the trainer yelling, the pocket watch
  6: [
    { t: sh(6), s: PF(fr([-0.15, 0.95, -0.9], -1.6, 40, 22, 46, 0.5, 0.5), sh(6), 0.003) },
    { t: EV.dial - 0.2, dur: 10, s: PF(fr([-0.65, 0.82, -1.29], -0.55, 20, 24, 42, 0.5), EV.dial, 0.004) },
    { t: EV.speed - 0.1, dur: 9, s: PF(fr([-0.35, 1.02, -0.8], -1.35, 48, 14, 46, 0.48), EV.speed, 0.003) },
    { t: EV.clock - 0.2, dur: 9, s: PF(fr([-0.12, 0.72, -0.93], -0.42, 10, 16, 42, 0.5), EV.clock, 0.004) },
    { t: EV.ontime - 0.1, dur: 9, s: PF(fr([0.05, 1.0, -0.7], -1.4, 52, 12, 46, 0.48), EV.ontime, 0.003) },
  ],
  // 7: through the windshield (behind them): the empty platform coming up on the left
  7: [{ t: sh(7), s: PF(fr([-0.5, 1.6, -8], -9.6, 0, 6, 50, 0.5), sh(7), 0.002) }],
  // 8: hard cut, the trainer points out of the left window at the platform
  8: [{ t: sh(8), s: PF(fr(TH, 0.17, 40, 4, 44, 0.4, 0.58), sh(8), 0.004) }],
  // 9: you, close, side-eye at him
  9: [{ t: sh(9), s: PF(fr(DH, 0.22, 30, 4, 42, 0.4, 0.5), sh(9), 0.004) }],
  // 10: long take on the platform: you laugh in the cab window, the conductor at the back, the guard and his ghost
  10: [
    { t: sh(10), s: PF(fr([-0.7, 1.35, -6.6], 0.12, -64, 4, 44, 0.4), sh(10), 0.002) },
    { t: EV.everyone - 0.2, dur: 26, s: PF(fr([-1.2, 1.6, 12], -16, -80, 8, 48, 0.42), EV.everyone, 0.002) },
    { t: EV.conductor - 0.25, dur: 16, s: PF(fr(head(M.cond), 0.12, -60, 6, 44, 0.38), EV.conductor, 0.003) },
    { t: EV.guy - 0.3, dur: 18, s: PF(fr(head(M.guard, "kid"), 0.12, -116, 6, 46, 0.4, 0.38), EV.guy, 0.003) },
  ],
  // 11: in the cab, the trainer steps back; you at the controls; just look; way cooler
  11: [
    { t: sh(11), s: PF(fr([-0.1, 1.15, -0.2], -3.0, 60, 8, 50, 0.42), sh(11), 0.002) },
    { t: EV.look - 0.25, dur: 14, s: PF(fr(DH, 0.2, 44, 4, 42, 0.4, 0.5), EV.look, 0.003) },
  ],
  // 12: on the platform by the stop marker: the cab sails past; the windows full of passengers; the platform rolls away
  12: [
    { t: sh(12), s: PF(fr([-1.2, 1.5, -6], -9, -78, 6, 48, 0.4), sh(12), 0.002) },
    { t: EV.two - 0.2, dur: 16, s: (f) => { const t = f / FPS, z = trainFront(12, t) + 30; return cam(fr([-1.2, 1.5, z], -6.5, -84, 4, 46, 0.42)); } },
  ],
  // 13: you, close, the platform sliding by behind: shock
  13: [{ t: sh(13), s: PF(fr(DH, 0.2, -28, 4, 42, 0.4, 0.52), sh(13), 0.004) }],
  // 14: night in the cab: you and your sleepy autopilot brain, then everything wakes up
  14: [
    { t: sh(14), s: PF(fr([DH[0], DH[1] + 0.25, DH[2]], 0.1, 50, 6, 44, 0.4), sh(14), 0.0025) },
    { t: EV.eyes - 0.3, dur: 16, s: PF(fr([DH[0], DH[1] + 0.15, DH[2]], 0.085, 40, 4, 46, 0.42), EV.eyes, 0.002) },
  ],
  // 15: the lab: researchers, the test bench, the chart drops
  15: [
    { t: sh(15), s: PF(fr([0.6, 1.5, -1.4], -6.2, 8, 8, 48, 0.44), sh(15), 0.002) },
    { t: EV.mistakes - 0.2, dur: 16, s: PF(fr([0.6, 1.85, -3.4], -3.6, 0, 4, 44, 0.42), EV.mistakes, 0.003) },
  ],
  // 16: the next morning: you point at the signal
  16: [{ t: sh(16), s: TF(fr([-0.3, 1.2, -0.5], -3.2, 66, 8, 50, 0.42), fr(DH, 0.15, 64, 6, 46, 0.4, 0.42), sh(16), EV.point2 + 0.3, smooth, 0.002) }],
  // 17: hard cut, you close: "Signal, green!"
  17: [{ t: sh(17), s: PF(fr(DH, 0.21, 56, 2, 42, 0.42, 0.38), sh(17), 0.004) }],
  // 18: the tourist films the weird guy: the train pulls in, you point at the marker; settle on the tourist and the cab
  18: [
    { t: sh(18), s: PF(fr(head(M.tourist), 0.13, -40, 6, 44, 0.42, 0.42), sh(18), 0.002) },
    { t: EV.weird - 0.3, dur: 22, s: PF(fr([-1.8, 1.35, -10.5], -5.2, -50, 6, 46, 0.42), EV.weird, 0.0015) },
  ],
};
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], o = ORIGIN[s.set];
  const T0 = TOTAL - 24, d = f - T0;
  const ff = id === 18 && d > 0 ? T0 + Math.min(d, 24) - Math.min(d, 24) ** 2 / 48 : f;
  const c = run(CAMS[id], ff), z = s.set === "cab" ? cabZ(id, f / FPS) : 0;
  const oz: V3 = [o[0], o[1], o[2] + z];
  return { ...c, pos: add(c.pos, oz), look: add(c.look, oz) };
};
