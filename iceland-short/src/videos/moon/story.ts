// Timeline of "What If You Took a Free Kick on the Moon?": shots timed to the voice (moon-short/voice/words.json),
// the places (the Johannesburg stadium on Earth, the lunar arena = village slot), the ball flights (Earth: a curling
// free kick; Moon: drag-free parabolas under lunar gravity), the on-screen data (HUD), the cameras and the lens.
//
// Physics (simple model, flat ground, no air on the Moon): g_moon = 1.62 m/s^2.
//   main kick: 30 m/s (108 km/h) at 17 deg -> flight 10.83 s, peak 23.9 m, range 311 m
//   45 deg   : 30 m/s -> 26.2 s, 139 m peak, 556 m
//   211 km/h : 58.6 m/s at 45 deg -> 51.2 s, 530 m peak, 2120 m
//   the pass : 7.9 m/s (28 km/h) at 20 deg -> 3.33 s, 25 m
export const FPS = 30;
export const TOTAL = 2232;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (t: number, t0: number, t1: number, a: number, b: number) => a + (b - a) * clamp01((t - t0) / (t1 - t0));

// ---------------- places ----------------
export type PlaceName = "stadium" | "village" | "clinic" | "stage" | "press";
export const ORIGIN: Record<PlaceName, V3> = {
  stadium: [0, 0, 0], village: [6000, 0, 0], clinic: [-2000, 0, 0], stage: [0, 0, -3000], press: [-2000, 0, 400],
};
const off = (p: PlaceName, v: V3): V3 => [v[0] + ORIGIN[p][0], v[1] + ORIGIN[p][1], v[2] + ORIGIN[p][2]];
export const PITCH = { hw: 34, hl: 52.5 };
export const GOAL = { hw: 3.66, h: 2.44, d: 2.0 };
export const STAND = { gap: 7.5, y0: 1.2, run: 26, rise: 16.8 };
/** terraces: NROW stepped rows of depth RD; row k's tread sits at treadY(k) */
export const NROW = 30, RD = STAND.run / NROW;
export const treadY = (k: number) => STAND.y0 + ((k + 1) * STAND.rise) / NROW;
export const standY = (d: number) => treadY(Math.max(0, Math.min(NROW - 1, Math.floor(d / RD))));
/** the lunar arena's low bleachers */
export const BLEACH = { gap: 4.5, y0: 0.6, rows: 8, rd: 0.9, rise: 0.5 };
export const SCOREBOARD: V3 = [0, 31, 76];
export const BOOTH: V3 = [-70.5, 19.2, 0];
export const SCREEN: V3 = [0, 0, 0];
export const LAB_YC = 1.9, LAB_A = 0.42;
export const BP: V3 = [0, 3.75, -3.0];

// ---------------- the free-kick geometry (same spot on Earth and on the Moon) ----------------
export const SPOT: V3 = [4.0, 0.17, -30.0];
const DX = -4.0, DZ = -22.5, DL = Math.hypot(DX, DZ);
export const DIR: [number, number] = [DX / DL, DZ / DL];
export const G_MOON = 1.62;
export type Kick = { v: number; deg: number; t0: number };
/** physical time since the kick -> position (Moon frame, no air), with a dead bounce + roll after landing */
export const parab = (k: Kick, tau: number): V3 => {
  const th = (k.deg * Math.PI) / 180, vh = k.v * Math.cos(th), vy = k.v * Math.sin(th), T = (2 * vy) / G_MOON;
  let s: number, y: number;
  if (tau <= T) { s = vh * tau; y = vy * tau - 0.5 * G_MOON * tau * tau; }
  else { // one low lunar bounce (30 % of the vertical speed) then a roll that stops
    const u = tau - T, vy2 = 0.3 * vy, T2 = (2 * vy2) / G_MOON;
    if (u < T2) { s = vh * T + 0.5 * vh * u; y = vy2 * u - 0.5 * G_MOON * u * u; }
    else { const r = u - T2; s = vh * T + 0.5 * vh * T2 + (0.25 * vh) * (1 - Math.exp(-r * 0.8)) / 0.8; y = 0; }
  }
  return [SPOT[0] + DIR[0] * s, SPOT[1] + Math.max(0, y), SPOT[2] + DIR[1] * s];
};
export const flightT = (k: Kick) => (2 * k.v * Math.sin((k.deg * Math.PI) / 180)) / G_MOON;
export const rangeOf = (k: Kick) => (k.v * k.v * Math.sin((2 * k.deg * Math.PI) / 180)) / G_MOON;
export const K_MAIN: Kick = { v: 30, deg: 17, t0: 0 }, K_45: Kick = { v: 30, deg: 45, t0: 0 }, K_211: Kick = { v: 211 / 3.6, deg: 45, t0: 0 };
export const K_PASS: Kick = { v: 7.9, deg: 20, t0: 0 };
/** where the gentle pass is aimed: straight at the keeper on the goal line */
export const PASS_DIR: [number, number] = [(-0.4 - SPOT[0]) / Math.hypot(-0.4 - SPOT[0], -52.2 - SPOT[2]), (-52.2 - SPOT[2]) / Math.hypot(-0.4 - SPOT[0], -52.2 - SPOT[2])];
export const passAt = (tau: number): V3 => {
  const th = (K_PASS.deg * Math.PI) / 180, vh = K_PASS.v * Math.cos(th), vy = K_PASS.v * Math.sin(th);
  const y = vy * tau - 0.5 * G_MOON * tau * tau, s = vh * tau;
  return [SPOT[0] + PASS_DIR[0] * s, SPOT[1] + Math.max(0, y), SPOT[2] + PASS_DIR[1] * s];
};
/** distance markers along the kick line on the Moon (metres from the spot) */
export const MARKS = [100, 200, 300, 400, 500, 1000, 1500, 2000];
export const markAt = (m: number): V3 => [SPOT[0] + DIR[0] * m, 0, SPOT[2] + DIR[1] * m];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night" | "moon";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: PlaceName; sunAz?: number; sunEl?: number };
const S = "stadium" as PlaceName, MN = "village" as PlaceName;
const F = (t: number) => Math.round(t * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(2.4), light: "moon", place: MN, sunAz: 115, sunEl: 26 },          // hook: a free kick on the Moon
  { id: 2, a: F(2.4), b: F(8.33), light: "day", place: S, sunAz: 120, sunEl: 34 },        // on Earth: the run-up, 108 km/h off the boot
  { id: 3, a: F(8.33), b: F(12.8), light: "day", place: S, sunAz: 140, sunEl: 34 },       // curls over the wall, dips, net, ~1 s
  { id: 4, a: F(12.8), b: F(15.15), light: "moon", place: MN, sunAz: 120, sunEl: 24 },    // the same kick on the Moon: the arena
  { id: 5, a: F(15.15), b: F(20.85), light: "moon", place: MN, sunAz: 110, sunEl: 26 },   // same leg, same speed; two things change
  { id: 6, a: F(20.85), b: F(25.5), light: "moon", place: MN, sunAz: 100, sunEl: 26 },    // no air: no curve, no dip, no swerve
  { id: 7, a: F(25.5), b: F(27.55), light: "moon", place: MN, sunAz: 120, sunEl: 26 },    // dead straight
  { id: 8, a: F(27.55), b: F(30.15), light: "moon", place: MN, sunAz: 110, sunEl: 26 },   // gravity six times weaker: the keeper floats
  { id: 9, a: F(30.15), b: F(38.2), light: "moon", place: MN, sunAz: 100, sunEl: 26 },    // keeps rising: 24 m, ten crossbars
  { id: 10, a: F(38.2), b: F(42.45), light: "moon", place: MN, sunAz: 140, sunEl: 26 },   // over the goal, the stands, out
  { id: 11, a: F(42.45), b: F(46.65), light: "moon", place: MN, sunAz: 110, sunEl: 24 },  // lands ~300 m away, 11 s later
  { id: 12, a: F(46.65), b: F(50.8), light: "moon", place: MN, sunAz: 100, sunEl: 26 },   // 45 deg: over half a kilometre
  { id: 13, a: F(50.8), b: F(56.0), light: "moon", place: MN, sunAz: 120, sunEl: 26 },    // the hardest shot ever: 211 km/h
  { id: 14, a: F(56.0), b: F(58.1), light: "moon", place: MN, sunAz: 110, sunEl: 26 },    // it climbs and climbs
  { id: 15, a: F(58.1), b: F(59.85), light: "moon", place: MN, sunAz: 120, sunEl: 26 },   // the keeper sits and waits
  { id: 16, a: F(59.85), b: F(61.1), light: "moon", place: MN, sunAz: 110, sunEl: 24 },   // lands two kilometres away
  { id: 17, a: F(61.1), b: F(67.0), light: "moon", place: MN, sunAz: 120, sunEl: 26 },    // to score: 30 km/h, a gentle pass
  { id: 18, a: F(67.0), b: F(71.65), light: "moon", place: MN, sunAz: 130, sunEl: 26 },   // three whole seconds to catch it
  { id: 19, a: F(71.65), b: TOTAL, light: "moon", place: MN, sunAz: 120, sunEl: 26 },     // the keeper always wins
];
export const XFADE: Record<number, number> = { 4: 8 };
export const FLASH_AT = -100;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story events (seconds) ----------------
export const T_ = (f: number) => f / FPS;
export const EV = {
  hook: 0.0, earth: 2.48, boot: 5.2, v108: 5.56, curls: 8.44, wall: 9.36, dips: 9.98, net: 11.16, second: 11.76,
  moon: 12.92, leg: 15.24, mKick: 16.55, fast: 18.32, two: 19.4, noAir: 21.46, curve: 23.34, dip: 24.04, swerve: 24.6,
  straight: 25.56, gravity: 28.18, six: 28.72, rising: 32.34, m24: 33.76, ten: 35.72, crossbar: 37.22, sails: 38.38,
  stands: 40.16, out: 41.26, lands: 42.7, m300: 43.28, s11: 45.22, deg45: 47.24, half: 49.58, hardest: 51.22, v211: 53.38,
  twoKm: 57.4, minute: 59.82, score: 61.2, m25: 61.78, v30: 64.84, gentle: 67.24, keeper: 68.84, three: 69.42, catchIt: 70.66,
  always: 72.82,
};
/** the physical flight clock of the main Moon kick, stretched / squeezed across the shots that show it */
export const tauMain = (id: number, t: number) => {
  if (id === 5) return t < EV.mKick ? 0 : lin(t, EV.mKick, 20.85, 0, 0.32);
  if (id === 7) return lin(t, 25.5, 27.55, 0.32, 0.95);
  if (id === 9) return t < 34.2 ? lin(t, 30.15, 34.2, 0.95, 5.41) : lin(t, 34.2, 38.2, 5.41, 5.95);
  if (id === 10) return lin(t, 38.2, 42.45, 0.55, 2.2);
  if (id === 11) return t < 44.25 ? lin(t, 42.45, 44.25, 8.7, flightT(K_MAIN)) : lin(t, 44.25, 46.65, flightT(K_MAIN), flightT(K_MAIN) + 3.0);
  return -1;
};
export const tau45 = (t: number) => lin(t, 47.0, 50.4, 0, flightT(K_45) + 1.5);
export const tau211 = (id: number, t: number) => {
  if (id === 13) return t < 55.3 ? -1 : lin(t, 55.3, 56.0, 0, 0.25);
  if (id === 14) return lin(t, 56.0, 58.1, 0.25, 22.0);
  if (id === 15) return lin(t, 58.1, 59.85, 22.0, 48.5);
  if (id === 16) return lin(t, 59.85, 60.75, 48.5, flightT(K_211) + 0.6);
  return -1;
};
export const PASS_T0 = 66.95;
export const CATCH_T = PASS_T0 + 2.95;

// ---------------- ball flights ----------------
export type BallKey = [number, number, number, number];
type Flight = { keys: BallKey[]; wobble?: number; spin?: number; kind?: "jab" | "six" | "gold" };
/** Earth: the curling free kick over the wall into the top corner (physical seconds after the strike) */
const EARTH_KICK: BallKey[] = [[0, 4.0, 0.17, -30.0], [0.25, 2.6, 2.35, -36.4], [0.5, 0.2, 2.75, -42.6], [0.78, -1.9, 2.25, -48.6], [0.98, -2.7, 2.05, -52.4], [1.08, -2.8, 1.6, -53.5], [1.6, -2.8, 0.17, -53.6], [9, -2.8, 0.17, -53.6]];
export const FLIGHTS: Record<number, Flight> = {};
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
const keysAt = (K: BallKey[], t: number): V3 => {
  if (t <= K[0][0]) return [K[0][1], K[0][2], K[0][3]];
  let i = 1; while (i < K.length - 1 && t > K[i][0]) i++;
  const a = K[Math.max(0, i - 2)], b = K[i - 1], c = K[i], d = K[Math.min(K.length - 1, i + 1)];
  const u = clamp01((t - b[0]) / (c[0] - b[0]));
  return [cr(a[1], b[1], c[1], d[1], u), Math.max(0.17, cr(a[2], b[2], c[2], d[2], u)), cr(a[3], b[3], c[3], d[3], u)];
};
/** the Earth flight clock: slow motion off the boot in shot 2, then the ~1 s flight stretched over shot 3 */
export const tauEarth = (id: number, t: number) => {
  if (id === 2) return t < EV.boot ? -1 : lin(t, EV.boot, 8.33, 0, 0.06);
  if (id === 3) return lin(t, 8.4, 11.95, 0, 1.0) + Math.max(0, t - 11.95) * 0.5;
  return -1;
};
export const ballAt = (id: number, t: number): { p: V3; spin: number; kind: "jab" | "six" | "gold" } | null => {
  if (id === 2 || id === 3) {
    const tau = tauEarth(id, t);
    return { p: tau < 0 ? [4.0, 0.17, -30.0] : keysAt(EARTH_KICK, tau), spin: Math.max(0, Math.min(tau, 1.0)) * 14, kind: "six" };
  }
  return null;
};
/** the ball on the Moon (village frame, before ORIGIN), or null when it is off in another shot */
export const moonBallAt = (id: number, t: number): { p: V3; spin: number } | null => {
  const tm = tauMain(id, t);
  if (tm >= 0) return { p: parab(K_MAIN, tm), spin: Math.min(tm, flightT(K_MAIN)) * 2.2 };
  if (id === 12) { const k = tau45(t); return { p: parab(K_45, k), spin: k * 2 }; }
  const tb = tau211(id, t);
  if (tb >= 0) return { p: parab(K_211, tb), spin: tb * 3 };
  if (id === 13) return { p: [SPOT[0], SPOT[1], SPOT[2]], spin: 0 };
  if (id === 6) return { p: parab(K_MAIN, 0.3 + (t - 20.85) * 0.006), spin: 0.6 + (t - 20.85) * 0.05 }; // freeze-frame over the wall
  if (id === 1 || id === 4 || (id === 5 && t < EV.mKick)) return { p: [SPOT[0], SPOT[1], SPOT[2]], spin: 0 };
  if (id === 17) return { p: t < PASS_T0 ? [SPOT[0], SPOT[1], SPOT[2]] : passAt(t - PASS_T0), spin: Math.max(0, t - PASS_T0) * 1.5 };
  if (id === 18) return t < CATCH_T ? { p: passAt(t - PASS_T0), spin: (t - PASS_T0) * 1.5 } : null;
  return null;
};
/** net bulge 0..1 (Earth goal at -z only) */
export const netHit = (id: number, t: number) => {
  if (id !== 3) return { s: 0, k: 0, x: 0 };
  const u = tauEarth(id, t) - 1.0;
  return { s: -1, k: u < 0 ? 0 : Math.exp(-u * 3.2) * Math.cos(u * 14) * 0.7 + (u < 0.12 ? (u / 0.12) * 0.3 : 0.3 * Math.exp(-u * 2)), x: -2.8 };
};
/** scoreboard (Earth stadium) */
export type BoardSpec = { a: string; b: string; sa: number; sb: number; clock: string; prev?: [number, number]; at?: number };
const VENUE = "SOCCER CITY · JOHANNESBURG";
export const boardAt = (id: number, t: number): (BoardSpec & { venue: string }) =>
  ({ a: "RSA", b: "MEX", sa: id === 3 && tauEarth(id, t) > 1.0 ? 1 : 0, sb: 0, clock: "88:14", venue: VENUE });
export const heroAt = (_id: number, _t: number) => null as null | { kind: "jab" | "gold" | "classic" | "six"; explode: number; glow: number; print: number; x: number; spin: number };
export const smokeAt = (_id: number, _t: number) => ({ wild: 0, k: 0, ball: "jab" as "jab" | "classic", speed: 0 });

// ---------------- HUD (on-screen data, drawn by Moon.tsx) ----------------
export type Hud = {
  speed?: { v: string; sub?: string; pop: number };
  clock?: { s: string; label: string };
  dist?: { s: string; label: string };
  alt?: { s: string };
  noAir?: { k: number[] };
  gravity?: { pop: number };
  bars?: { n: number };
  ff?: string;
  angle?: string;
  tag?: { s: string; pop: number };
};
const fmt = (x: number, d = 1) => x.toFixed(d);
const sinceP = (t: number, t0: number) => clamp01((t - t0) / 0.25);
export const hudAt = (f: number): Hud => {
  const t = f / FPS, id = shotAt(f).id, h: Hud = {};
  if (id === 2 && t > EV.v108 - 0.15) h.speed = { v: "108 km/h", pop: sinceP(t, EV.v108 - 0.15) };
  if (id === 3) { const tau = Math.min(1.0, Math.max(0, tauEarth(id, t))); h.clock = { s: fmt(tau, 2) + " s", label: "FLIGHT TIME" }; }
  if (id === 5 && t > EV.mKick + 0.2) h.speed = { v: "108 km/h", sub: t > EV.fast - 0.1 ? "SAME AS ON EARTH" : undefined, pop: sinceP(t, EV.mKick + 0.2) };
  if (id === 6) h.noAir = { k: [t > EV.curve - 0.1 ? 1 : 0, t > EV.dip - 0.1 ? 1 : 0, t > EV.swerve - 0.1 ? 1 : 0] };
  if (id === 6 && t > EV.noAir - 0.2) h.tag = { s: "NO AIR", pop: sinceP(t, EV.noAir - 0.2) };
  if (id === 8) h.gravity = { pop: sinceP(t, EV.gravity - 0.2) };
  if (id === 9) {
    const p = moonBallAt(id, t); if (p) h.alt = { s: fmt(Math.max(0, p.p[1] - 0.17), 0) + " m" };
    if (t > EV.ten - 0.2) h.bars = { n: Math.min(10, Math.floor((t - (EV.ten - 0.2)) * 9)) };
    if (t < 34.2 && t > 30.4) h.ff = "×1.4";
  }
  if (id === 11) {
    const tau = Math.min(flightT(K_MAIN), tauMain(id, t)), s = Math.min(rangeOf(K_MAIN), K_MAIN.v * Math.cos((17 * Math.PI) / 180) * tau);
    h.clock = { s: fmt(tau, 1) + " s", label: "IN THE AIR" }; h.dist = { s: Math.round(s) + " m", label: "DISTANCE" };
  }
  if (id === 12) {
    const k = Math.min(flightT(K_45), tau45(t)), s = K_45.v * Math.cos(Math.PI / 4) * k;
    h.angle = "45°"; h.clock = { s: fmt(k, 1) + " s", label: "IN THE AIR" }; h.dist = { s: Math.round(s) + " m", label: "DISTANCE" }; if (k < flightT(K_45)) h.ff = "×7";
  }
  if (id === 13 && t > EV.v211 - 0.2) h.speed = { v: "211 km/h", sub: "HARDEST SHOT EVER RECORDED*", pop: sinceP(t, EV.v211 - 0.2) };
  if (id >= 14 && id <= 16) {
    const k = Math.min(flightT(K_211), Math.max(0, tau211(id, t))), s = K_211.v * Math.cos(Math.PI / 4) * k;
    h.clock = { s: fmt(k, 0) + " s", label: "IN THE AIR" }; h.dist = { s: s >= 1000 ? (s / 1000).toFixed(2) + " km" : Math.round(s) + " m", label: "DISTANCE" };
    if (k < flightT(K_211)) h.ff = id === 14 ? "×10" : "×15";
  }
  if (id === 17 && t > EV.m25 - 0.2 && t < EV.v30 - 0.2) h.tag = { s: "25 m", pop: sinceP(t, EV.m25 - 0.2) };
  if (id === 17 && t > EV.v30 - 0.2) h.speed = { v: "30 km/h", sub: t > EV.gentle - 0.3 ? "A GENTLE PASS" : undefined, pop: sinceP(t, EV.v30 - 0.2) };
  if (id === 18) { const k = clamp01((t - PASS_T0) / 3.2) * 3.2; h.clock = { s: fmt(Math.min(2.95, Math.max(0, t - PASS_T0)) * (3.0 / 2.95), 1) + " s", label: "TIME TO CATCH IT" }; void k; }
  return h;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pl: PlaceName, pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => {
  const p = off(pl, pos), l = off(pl, look);
  return { pos: [l[0] + (p[0] - l[0]) * k, l[1] + (p[1] - l[1]) * k, l[2] + (p[2] - l[2]) * k], look: l, ...rest };
};
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const M = (v: V3) => off(MN, v);
/** a point d metres along the kick line (Moon frame), at height y, offset sideways by x (+ = right of the line) */
const along = (d: number, y: number, x = 0): V3 => [SPOT[0] + DIR[0] * d - DIR[1] * x, y, SPOT[2] + DIR[1] * d + DIR[0] * x];
const mb = (id: number, f: number): V3 => (moonBallAt(id, f / FPS)?.p ?? [SPOT[0], SPOT[1], SPOT[2]]);

const CAMS: Record<number, Key[]> = {
  // 1 the hook on the Moon: low behind the ball, the wall and keeper ahead, Earth in the black sky
  1: [{ f: 0, s: (f) => dolly(MN, along(-6.5, 1.3, 2.2), along(14, 2.4, -0.2), pushK(f, 0, 0.004), { fov: 44, roll: 0.02 }) }],
  // 2 Earth: behind the taker, push to the boot at the strike
  2: [
    { f: F(2.4), s: (f) => dolly(S, along(-7.5, 1.6, 2.2), along(10, 1.5, -0.6), pushK(f, F(2.4), 0.0012), { fov: 42 }) },
    { f: F(4.6), dur: 18, s: (f) => dolly(S, along(-0.6, 0.55, 2.9), along(-0.1, 0.45, 0), pushK(f, F(4.6), 0.002), { fov: 40, roll: -0.03 }) },
  ],
  // 3 Earth: from beside the wall the ball curls over, dips and hits the net
  3: [{ f: F(8.33), s: (f) => { const b = ballAt(3, f / FPS)!.p; return { pos: lerp3(along(6, 1.8, 7.5), along(15, 1.9, 5.5), glide((f - F(8.33)) / 110)), look: lerp3([0, 1.6, -50], b, 0.55), fov: 44, roll: 0.02 }; } }],
  // 4 the Moon: a high wide over the craters, down toward the arena
  4: [
    { f: F(12.6), s: (f) => dolly(MN, [260, 140, 190], [0, 4, -20], pushK(f, F(12.6), 0.004), { fov: 48 }) },
  ],
  // 5 the Moon kick: low by the boot, then behind the ball as it leaves
  5: [
    { f: F(15.15), s: (f) => dolly(MN, along(-6.0, 1.5, 2.4), along(8, 1.4, -0.5), pushK(f, F(15.15), 0.0015), { fov: 42 }) },
    { f: F(16.2), dur: 14, s: (f) => dolly(MN, along(-0.6, 0.55, 2.9), along(-0.1, 0.45, 0), pushK(f, F(16.2), 0.0015), { fov: 40, roll: -0.03 }) },
    { f: F(18.0), dur: 30, s: (f) => ({ pos: add3(M(mb(5, f)), [-DIR[0] * 6 + 1.5, 1.6, -DIR[1] * 6]), look: add3(M(mb(5, f)), [DIR[0] * 6, 0.6, DIR[1] * 6]), fov: 44 }) },
  ],
  // 6 no air: high side view over the pitch (the Earth ghost paths are drawn in the HUD)
  6: [{ f: F(20.85), s: (f) => dolly(MN, along(12, 4.5, 16), along(14, 2.0, 0), pushK(f, F(20.85), 0.0008), { fov: 46 }) }],
  // 7 dead straight: from behind and above, the laser line runs ahead of the ball
  7: [{ f: F(25.5), s: (f) => { const b = M(mb(7, f)); return { pos: add3(b, [-DIR[0] * 11 - DIR[1] * 4.5, 6.5, -DIR[1] * 11 + DIR[0] * 4.5]), look: add3(b, [DIR[0] * 12, -2.2, DIR[1] * 12]), fov: 46, roll: 0.01 }; } }],
  // 8 gravity: the keeper jumps and floats (camera behind the goal)
  8: [{ f: F(27.55), s: (f) => dolly(MN, [-2.0, 2.2, -38.5], [-0.4, 3.0, -52.2], pushK(f, F(27.55), 0.0015), { fov: 50 }) }],
  // 9 keeps rising: side-on, following the ball up past the goal, the arena falling away
  9: [{ f: F(30.15), s: (f) => { const b = mb(9, f), d = Math.hypot(b[0] - SPOT[0], b[2] - SPOT[2]); return { pos: M(along(d - 5, Math.max(2.2, b[1] * 0.7 + 1.2), 12 + b[1] * 0.45)), look: M([b[0], b[1] * 0.85 + 0.3, b[2]]), fov: 48, roll: 0.02 }; } }],
  // 10 over the goal and the stands: from the far bleacher, looking back up as it passes overhead and out
  10: [{ f: F(38.2), s: (f) => { const b = M(mb(10, f)); return { pos: M(along(31, 5.9, 3)), look: lerp3(M(along(12, 3.0, 0)), b, 0.55), fov: 58, roll: -0.02 }; } }],
  // 11 out on the plain: high above the 300 m marker as it comes down
  11: [{ f: F(42.45), s: (f) => { const b = M(mb(11, f)); return { pos: M(along(250, 60, 70)), look: lerp3(M(along(305, 0, 0)), b, 0.35), fov: 42 }; } }],
  // 12 45 degrees: wide side-on, the whole arc drawn out to the 500 m marker
  12: [{ f: F(46.65), s: (f) => dolly(MN, along(300, 160, 980), along(300, 95, 0), pushK(f, F(46.65), 0.0006), { fov: 46 }) }],
  // 13 the hardest shot: a big run-up behind the taker, then the strike up close
  13: [
    { f: F(50.8), s: (f) => dolly(MN, along(-9, 1.7, 2.6), along(8, 1.6, -0.5), pushK(f, F(50.8), 0.0012), { fov: 42 }) },
    { f: F(54.9), dur: 12, s: (f) => dolly(MN, along(-0.6, 0.55, 2.9), along(-0.1, 0.45, 0), pushK(f, F(54.9), 0.0015), { fov: 40, roll: -0.03 }) },
  ],
  // 14 it climbs and climbs: chasing the ball upward, the arena tiny below, Earth beyond
  14: [{ f: F(56.0), s: (f) => { const b = M(mb(14, f)); return { pos: add3(b, [-DIR[0] * 22 + 10, -8, -DIR[1] * 22]), look: add3(b, [DIR[0] * 4, 2, DIR[1] * 4]), fov: 50, roll: 0.03 }; } }],
  // 15 the keeper sits down in his goal and waits
  15: [{ f: F(58.1), s: (f) => dolly(MN, [2.2, 1.3, -46.8], [0.0, 0.9, -52.2], pushK(f, F(58.1), 0.0025), { fov: 44 }) }],
  // 16 two kilometres out: high over the 2 km marker as it lands
  16: [{ f: F(59.85), s: (f) => { const b = M(mb(16, f)); return { pos: M(along(1960, 120, 160)), look: lerp3(M(along(2115, 0, 0)), b, 0.3), fov: 44 }; } }],
  // 17 back at the arena: the 25 m pass, from behind the taker
  17: [
    { f: F(61.1), s: (f) => dolly(MN, along(-6.5, 2.0, 3.2), along(12, 1.2, -0.6), pushK(f, F(61.1), 0.001), { fov: 46 }) },
    { f: F(65.6), dur: 30, s: (f) => dolly(MN, along(-4.5, 1.7, 3.4), along(10, 1.3, -0.6), pushK(f, F(65.6), 0.001), { fov: 46 }) },
  ],
  // 18 from behind the keeper: the ball floats in, slowly, and he catches it
  18: [{ f: F(67.0), s: (f) => dolly(MN, [3.6, 1.25, -45.2], [-0.4, 1.45, -51.6], pushK(f, F(67.0), 0.0008), { fov: 50, roll: 0.01 }) }],
  // 19 the keeper always wins: he leaps, high and slow, under the Earth
  19: [{ f: F(71.65), s: (f) => dolly(MN, [1.2, 1.4, -45.5], [-0.4, 2.8, -52.0], pushK(f, F(71.65), 0.002), { fov: 48, roll: -0.02 }) }],
};

// impact kicks: image offset flips sign every frame, decays to 0 in 7 f
const KICKS: [number, number][] = [[EV.boot, 0.6], [11.95, 0.9], [EV.mKick, 0.5], [55.3, 1.0], [CATCH_T, 0.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T_(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const KICK_TIMES = KICKS;

// ---------------- lens (kept nearly sharp) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [{ f: 0, cInf: 0 }];
const DOF_ON: Record<number, number> = { 1: 2.5, 2: 3, 3: 2.5, 5: 3, 8: 2.5, 13: 3, 15: 3, 17: 2.5, 18: 3, 19: 2.5 };
export const dofAt = (f: number) => ({ cInf: DOF_ON[shotAt(f).id] ?? 0, focus: undefined as undefined | ((f: number) => V3) });
export { off as placeOff };
