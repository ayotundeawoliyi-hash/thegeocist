// Timeline of "The bank sold for one pound": shots timed to Michael's narration (barings-short/voice/words.json), the
// five sets (London street, Singapore trading floor + the cut-away shaft under it, the London boardroom / 1803 room,
// a Kobe street at dawn, Frankfurt airport) and every camera. Camera coordinates are set-local; world.ts adds ORIGIN.
export const FPS = 30;
export const TOTAL = 2298; // 76.6 s
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const F = (t: number) => Math.round(t * FPS);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export type SetId = "street" | "floor" | "room" | "kobe" | "air";
export const ORIGIN: Record<SetId, V3> = { street: [0, 0, 0], floor: [400, 0, 0], room: [0, 0, -400], kobe: [-400, 0, 0], air: [0, 0, 400] };

// key words (s)
export const EV = {
  money: 1.42, sold: 3.98, pound: 4.5, singapore: 6.14, mistake: 9.12, k20: 10.18, hides: 12.42, secret: 13.74, n88888: 15.42, five: 17.12,
  luckiest: 18.68, chinese: 19.66, bets: 21.26, loses: 22.7, double1: 24.12, double2: 24.76, london: 26.22, genius: 28.04, every: 29.3,
  loss: 29.78, secret2: 30.92, bonus: 33.16, quake: 34.6, hits: 35.16, crashes: 36.94, everything: 38.52, bounce: 39.52, doesnt: 40.92,
  hole: 41.68, n88888b: 42.74, m827: 44.14, million: 45.38, more: 47.22, whole: 47.66, runs: 49.24, caught: 50.56, airport: 51.18,
  germany: 51.86, why: 52.9, called: 55.08, escalation: 55.32, commit: 56.28, lost: 57.7, quitting: 58.3, admitting: 58.84, betmore: 60.96,
  justone: 62.14, win: 62.82, nobody: 63.46, know: 64.6, louisiana: 67.14, buy: 66.76, sold2: 68.56, pound2: 69.1, mistake2: 72.26,
  hidden: 72.8, luckiest2: 74.26, world: 75.36,
};

export type ShotDef = { id: number; a: number; b: number; set: SetId; R: number; focus: V3 };
const S = (id: number, a: number, b: number, set: SetId, focus: V3, R = 16): ShotDef => ({ id, a: F(a), b: F(b), set, R, focus });
export const SHOTS: ShotDef[] = [
  S(1, 0, 2.1, "floor", [1.5, 0, -3.5], 18),          // one trader lost so much money (the pit, red boards, notes flying)
  S(2, 2.1, 5.5, "street", [0, 0, 3], 22),            // a 200-year-old bank sold for one pound
  S(3, 5.5, 9.9, "floor", [-2, 0, -1], 18),           // in Singapore, a teammate makes one tiny mistake
  S(4, 9.9, 14.95, "floor", [-5.5, 0, 2.5], 10),      // twenty thousand pounds; the trader hides it in a secret account
  S(5, 14.95, 21.0, "floor", [-6.5, -3, 3], 14),      // number 88888 ... the luckiest number (down into the shaft)
  S(6, 21.0, 25.75, "floor", [1.5, 0, -3.5], 12),     // he bets to win it back, loses, bets double, double again
  S(7, 25.75, 28.5, "room", [0, 0, -1], 10),          // back in London the bosses think he's a genius
  S(8, 28.5, 32.2, "floor", [-6.5, -4, 3], 16),       // every loss goes into the secret account (crates down the chute)
  S(9, 32.2, 33.9, "room", [0, 0, 0], 10),            // they even give him a bonus
  S(10, 33.9, 36.5, "kobe", [0, 0, 0], 18),           // a huge earthquake hits Japan
  S(11, 36.5, 37.95, "floor", [5, 0, -6], 14),        // the market crashes
  S(12, 37.95, 41.55, "floor", [1.5, 0, -3.5], 12),   // he bets everything it bounces back ... it doesn't
  S(13, 41.55, 47.1, "floor", [-6.5, -12, 3], 22),    // the hole: 827 million pounds
  S(14, 47.1, 48.85, "street", [0, 0, 3], 22),        // more than the whole bank had (the bank sinks)
  S(15, 48.85, 52.6, "air", [0, 0, 2], 18),           // he runs, caught at an airport in Germany
  S(16, 52.6, 57.1, "air", [0, 3, -6], 18),           // why? escalation of commitment (the departures board)
  S(17, 57.1, 60.0, "floor", [-6.5, -14, 3], 16),     // quitting means admitting it (the QUIT ladder, bosses above)
  S(18, 60.0, 62.1, "floor", [-6.5, -16, 3], 16),     // so your brain says bet more (the floor drops)
  S(19, 62.1, 65.2, "floor", [-6.5, -20, 3], 10),     // one more win and nobody has to know
  S(20, 65.2, 68.2, "room", [2, 0, -2], 10),          // 1803: the bank that helped America buy Louisiana
  S(21, 68.2, 70.1, "street", [0, 0, 4], 14),         // was sold for one pound
  S(22, 70.1, 72.75, "floor", [-5.5, 0, 2.5], 10),    // all because of a twenty-thousand-pound mistake
  S(23, 72.75, 76.6, "floor", [-6.5, -10, 3], 22),    // hidden in the luckiest number in the world
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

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
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - kf) / (k.dur ?? 14)));
  }
  return cur;
};
/** push-in: creeps toward its target from t0 (always moving) */
const P = (pos: V3, look: V3, fov: number, t0: number, rate = 0.0025, roll = 0) => (f: number): Shot => {
  const k = Math.exp(-rate * Math.max(0, f - F(t0)));
  return { pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, fov, roll };
};
/** a smooth move a -> b (look la -> lb) over [t0, t1] */
const T = (a: V3, b: V3, la: V3, lb: V3, fov: number, t0: number, t1: number, fov1 = fov) => (f: number): Shot => {
  const u = smooth((f / FPS - t0) / (t1 - t0));
  return { pos: a.map((v, i) => v + (b[i] - v) * u) as V3, look: la.map((v, i) => v + (lb[i] - v) * u) as V3, fov: fov + (fov1 - fov) * u };
};
const HX = -6.5;
const CAMS: Record<number, Key[]> = {
  1: [{ t: 0, s: T([5.4, 1.7, 3.2], [4.0, 1.5, 1.6], [1.5, 1.3, -2.6], [1.5, 1.45, -2.9], 48, 0, 2.1) }],
  2: [
    { t: 2.1, s: P([3.2, 0.9, 17.5], [0, 6.2, 0], 56, 2.1, 0.0035) },
    { t: EV.sold - 0.15, dur: 12, s: P([1.4, 1.2, 12.5], [0, 5.2, 2], 52, EV.sold, 0.003) },
    { t: EV.pound - 0.2, dur: 10, s: P([0.6, 1.25, 8.6], [-0.4, 1.4, 3.6], 38, EV.pound, 0.004) },
  ],
  3: [
    { t: 5.5, s: T([-10.2, 2.6, 4.6], [-8.6, 2.0, 3.8], [-14, 3.0, -6], [-12, 2.2, -8], 50, 5.5, 6.9) },
    { t: 6.9, dur: 24, s: P([-1.2, 1.9, 5.2], [-3.2, 1.25, -1.0], 44, 6.9, 0.003) },
    { t: EV.mistake - 0.3, dur: 10, s: P([-2.2, 1.6, 2.4], [-3.4, 1.35, -0.8], 38, EV.mistake, 0.004) },
  ],
  4: [
    { t: 9.9, s: P([-3.0, 1.6, 2.2], [-3.6, 1.4, -0.6], 38, 9.9, 0.003) },
    { t: EV.hides - 0.5, dur: 16, s: P([-3.6, 1.7, 5.7], [-5.5, 1.2, 2.6], 42, EV.hides, 0.003) },
    { t: EV.secret - 0.2, dur: 12, s: P([-5.0, 1.5, 5.4], [-5.8, 1.15, 2.7], 38, EV.secret, 0.004) },
  ],
  5: [
    { t: 14.95, s: P([-5.66, 1.26, 4.75], [-6.157, 1.195, 2.806], 34, 14.95, 0.003) },
    { t: EV.five - 0.1, dur: 40, s: T([-4.8, 1.5, 9.5], [HX + 2.5, -3.6, 30], [-6.2, 0.8, 2.5], [HX, -2.6, 0], 44, EV.five, EV.five + 1.6, 46) },
    { t: EV.luckiest, dur: 20, s: P([HX + 2, -3.2, 27], [HX, -2.4, 1], 46, EV.luckiest, 0.0025) },
  ],
  6: [
    { t: 21.0, s: P([4.5, 1.9, 4.8], [1.4, 1.4, -3.0], 44, 21.0, 0.003) },
    { t: EV.loses - 0.2, dur: 10, s: P([6.4, 2.2, -1.2], [8.4, 3.3, -9.6], 44, EV.loses, 0.003) },
    { t: EV.double1 - 0.35, dur: 10, s: P([2.6, 1.45, 1.4], [1.4, 1.35, -3.2], 38, EV.double1, 0.004) },
    { t: EV.double2 - 0.1, dur: 8, s: P([2.0, 1.4, 0.4], [1.3, 1.35, -3.2], 34, EV.double2, 0.005) },
  ],
  7: [
    { t: 25.75, s: T([-2.4, 1.8, 4.6], [-1.2, 1.7, 4.4], [-6, 2.4, 0], [1.4, 1.3, 1.2], 46, 25.75, 26.9) },
    { t: EV.genius - 0.6, dur: 12, s: P([0.2, 1.6, 4.3], [1.0, 1.3, 1.6], 40, EV.genius, 0.004) },
  ],
  8: [
    { t: 28.5, s: P([HX + 5, 0.8, 30], [HX + 0.5, -2.2, 2], 46, 28.5, 0.002) },
    { t: EV.loss - 0.2, dur: 20, s: P([HX + 3, -1.0, 25], [HX, -4.2, 2], 46, EV.loss, 0.002) },
  ],
  9: [{ t: 32.2, s: P([-0.4, 1.6, 4.6], [0.6, 1.3, 1.4], 40, 32.2, 0.004) }],
  10: [{ t: 33.9, s: T([1.4, 1.3, 6.4], [1.0, 1.45, 5.2], [-0.2, 1.9, -1], [-0.2, 2.3, -1], 50, 33.9, 36.5) }],
  11: [{ t: 36.5, s: P([4.0, 2.1, 0.5], [7.6, 3.3, -9.6], 46, 36.5, 0.004) }],
  12: [
    { t: 37.95, s: P([3.2, 1.6, 2.2], [1.4, 1.4, -3.2], 40, 37.95, 0.003) },
    { t: EV.doesnt - 0.3, dur: 8, s: P([5.6, 2.0, -2.5], [8.4, 3.2, -9.6], 40, EV.doesnt, 0.004) },
  ],
  13: [
    { t: 41.55, s: T([HX + 2, 1.5, 30], [HX + 1.5, -11.5, 27], [HX, -1.5, 1], [HX, -13, 1], 46, 41.55, 44.0) },
    { t: EV.m827 - 0.2, dur: 14, s: P([HX + 1.2, -12, 18], [HX, -12.5, 1], 44, EV.m827, 0.003) },
  ],
  14: [{ t: 47.1, s: P([4.5, 1.2, 18], [0, 5.5, 0], 56, 47.1, 0.002) }],
  15: [
    { t: 48.85, s: T([-8, 1.4, 6], [2, 1.4, 6], [-6, 1.2, 1], [4, 1.2, 1], 44, 48.85, 50.4) },
    { t: EV.caught - 0.2, dur: 10, s: P([3.6, 1.5, 6.4], [3.8, 1.25, 1.2], 40, EV.caught, 0.003) },
  ],
  16: [
    { t: 52.6, s: P([3.4, 1.4, 6.0], [3.6, 1.3, 1.0], 42, 52.6, 0.003) },
    { t: EV.called - 0.3, dur: 22, s: P([1.0, 2.2, 6.5], [0, 5.6, -7], 44, EV.called, 0.002) },
  ],
  17: [
    { t: 57.1, s: P([HX + 2.5, -22.4, 10.5], [HX + 0.3, -22.9, 2.5], 42, 57.1, 0.002) },
    { t: EV.admitting - 0.3, dur: 18, s: T([HX + 2.5, -22.4, 10.5], [HX + 3, -2, 18], [HX + 0.3, -22.8, 2.5], [HX + 0.6, -0.8, 2.5], 44, EV.admitting - 0.3, 60.0) },
  ],
  18: [{ t: 60.0, s: T([HX + 1.8, -22.6, 9.5], [HX + 1.8, -25.5, 9], [HX, -23, 2.5], [HX, -26.1, 2.5], 42, 60.0, 62.1) }],
  19: [{ t: 62.1, s: P([HX + 0.6, -25.6, 7.6], [HX + 0.2, -26.1, 3], 36, 62.1, 0.004) }],
  20: [{ t: 65.2, s: P([-0.2, 1.6, 4.6], [1.8, 1.3, 0.8], 42, 65.2, 0.003) }],
  21: [
    { t: 68.2, s: P([1.4, 1.1, 10.2], [0, 1.7, 4.2], 44, 68.2, 0.003) },
    { t: EV.pound2 - 0.2, dur: 8, s: P([0.35, 1.55, 6.2], [0.1, 1.55, 4.4], 30, EV.pound2, 0.005) },
  ],
  22: [{ t: 70.1, s: P([-2.2, 1.6, 2.6], [-3.5, 1.35, -0.8], 38, 70.1, 0.004) }],
  23: [
    { t: 72.75, s: P([HX + 1.0, -3, 16], [HX, -3.2, 1], 42, 72.75, 0.002) },
    { t: EV.luckiest2 - 0.4, dur: 50, s: T([HX + 1.0, -3, 16], [HX + 6, 2, 44], [HX, -3.2, 1], [HX + 2, -8, 0], 42, EV.luckiest2 - 0.4, 76.6, 52) },
  ],
};
// impact kicks: offset flips sign every frame, decays in 7 frames
const KICKS: [number, number][] = [[EV.sold, 0.7], [EV.mistake, 0.5], [EV.loses, 0.6], [EV.crashes, 1.0], [EV.doesnt, 0.7], [EV.m827, 0.8], [EV.more, 1.2], [EV.caught, 0.9], [EV.betmore, 1.0], [EV.pound2, 0.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  // the earthquake: a long rumble
  if (t > EV.quake - 0.1 && t < 36.5) { const k = smooth((t - EV.quake + 0.1) / 0.3) * (1 - smooth((t - 36.0) / 0.5)); a += k * 2.2 * (Math.sin(t * 61) * 0.6 + Math.sin(t * 37.3) * 0.4); }
  return a;
};
export const KICK_TIMES = KICKS;
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], o = ORIGIN[s.set];
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  const w: Cam = { ...c, pos: add(c.pos, o), look: add(c.look, o) };
  if (!a) return w;
  const d: V3 = [w.look[0] - w.pos[0], w.look[1] - w.pos[1], w.look[2] - w.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((w.fov * Math.PI) / 360) * L * a;
  return { ...w, look: [w.look[0] - (d[2] / h) * m, w.look[1] + 0.6 * m, w.look[2] + (d[0] / h) * m], roll: w.roll + a * 0.004 };
};
/** lens blur at infinity (px at 1080 x 1920): wides crisp, mediums melt the background */
const DOF: Record<number, number> = { 1: 10, 2: 6, 5: 8, 8: 4, 10: 6, 13: 4, 14: 6, 16: 10, 17: 4, 18: 4, 23: 4 };
export const dofAt = (f: number) => DOF[shotAt(f).id] ?? 16;
/** white flash on the hook's last word */
export const flashAt = (f: number) => { const n = f - F(EV.pound); return n >= 0 && n < 5 ? 1 - n / 5 : 0; };
