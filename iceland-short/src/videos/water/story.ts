// Timeline of "Why Every Pitch Gets Watered Before Kick-Off" (moon-era helpers kept for compatibility): shots timed to the voice (moon-short/voice/words.json),
// the places (the Johannesburg stadium on Earth, the lunar arena = village slot), the ball flights (Earth: a curling
// free kick; Moon: drag-free parabolas under lunar gravity), the on-screen data (HUD), the cameras and the lens.
//
// Physics (simple model, flat ground, no air on the Moon): g_moon = 1.62 m/s^2.
//   main kick: 30 m/s (108 km/h) at 17 deg -> flight 10.83 s, peak 23.9 m, range 311 m
//   45 deg   : 30 m/s -> 26.2 s, 139 m peak, 556 m
//   211 km/h : 58.6 m/s at 45 deg -> 51.2 s, 530 m peak, 2120 m
//   the pass : 7.9 m/s (28 km/h) at 20 deg -> 3.33 s, 25 m
export const FPS = 30;
export const TOTAL = 1992;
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
const S = "stadium" as PlaceName;
const F = (t: number) => Math.round(t * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.5), light: "day", place: S, sunAz: 120, sunEl: 34 },         // why is every pitch watered? sprinklers in the empty stadium
  { id: 2, a: F(3.5), b: F(7.3), light: "day", place: S, sunAz: 140, sunEl: 32 },     // a sprinkler pops up and sprays
  { id: 3, a: F(7.3), b: F(9.9), light: "day", place: S, sunAz: 120, sunEl: 34 },     // not for the grass: for the ball
  { id: 4, a: F(9.9), b: F(17.7), light: "day", place: S, sunAz: 110, sunEl: 34 },    // DRY: friction, bobble, stops short
  { id: 5, a: F(17.7), b: F(25.3), light: "day", place: S, sunAz: 110, sunEl: 34 },   // WET: the ball skids, further, smoother
  { id: 6, a: F(25.3), b: F(28.5), light: "day", place: S, sunAz: 130, sunEl: 32 },   // quick passing (blue and garnet)
  { id: 7, a: F(28.5), b: F(32.9), light: "day", place: S, sunAz: 130, sunEl: 32 },   // quick passing (sky blue); short and wet
  { id: 8, a: F(32.9), b: F(35.9), light: "day", place: S, sunAz: 120, sunEl: 30 },   // a slab of pitch lifts out: the X-ray
  { id: 9, a: F(35.9), b: F(38.6), light: "day", place: S, sunAz: 120, sunEl: 40 },   // the pipe grid under the whole pitch
  { id: 10, a: F(38.6), b: F(41.9), light: "day", place: S, sunAz: 120, sunEl: 30 },  // sand root zone: water drains
  { id: 11, a: F(41.9), b: F(44.4), light: "day", place: S, sunAz: 120, sunEl: 30 },  // gravel + drainage pipes
  { id: 12, a: F(44.4), b: F(49.3), light: "day", place: S, sunAz: 120, sunEl: 30 },  // heating pipes, frost
  { id: 13, a: F(49.3), b: F(52.5), light: "day", place: S, sunAz: 130, sunEl: 36 },  // 3 mm over the pitch
  { id: 14, a: F(52.5), b: F(57.1), light: "day", place: S, sunAz: 120, sunEl: 34 },  // 20,000 litres = 20 tonnes: the water cube
  { id: 15, a: F(57.1), b: F(59.8), light: "day", place: S, sunAz: 130, sunEl: 30 },  // half time: again
  { id: 16, a: F(59.8), b: TOTAL, light: "day", place: S, sunAz: 120, sunEl: 32 },    // speeding up the game
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];
export const T_ = (f: number) => f / FPS;
export const EV = {
  sprinklers: 5.0, pop: 5.4, ball: 9.0, dry: 10.2, friction: 13.7, slow: 15.1, bobble: 16.2, stop: 16.7, water: 18.9, skids: 19.7, less: 21.1,
  faster: 22.5, smoother: 23.3, predictable: 23.9, barca: 28.6, city: 29.5, short: 31.7, wet: 32.4, under: 33.2, machine: 35.0, popup: 36.0, grid: 37.4,
  sand: 38.8, drains: 40.7, gravel: 42.2, drainage: 42.8, heating: 46.2, winter: 48.7, mm3: 50.8, litres: 53.3, tonnes: 55.5, half: 58.9, speeding: 64.6,
};

// ---------------- the water: sprinklers, the wet sheen ----------------
/** pop-up heads on the pitch (stadium frame) */
export const SPRINKLERS: [number, number][] = [];
for (const x of [-22, 0, 22]) for (const z of [-36, -12, 12, 36]) SPRINKLERS.push([x, z]);
/** how far up each head has popped (0..1) and how hard it sprays (0..1) */
export const sprinkAt = (id: number, t: number) => {
  if (id === 1) return { pop: 1, spray: 1 };
  if (id === 2) { const p = clamp01((t - EV.pop + 0.3) / 0.35); return { pop: p, spray: clamp01((t - EV.pop) / 0.4) }; }
  if (id === 15) { const p = clamp01((t - 57.6) / 0.35); return { pop: p, spray: clamp01((t - 57.9) / 0.4) }; }
  if (id === 16) return { pop: 1, spray: t < 63.8 ? 1 : 1 - clamp01((t - 63.8) / 0.6) };
  return { pop: 0, spray: 0 };
};
/** sheen of water on the grass 0..1 */
export const wetAt = (id: number, t: number) => (id === 4 ? 0 : id === 1 ? 0.6 : id === 2 ? 0.3 + 0.5 * clamp01((t - 5.6) / 1.6) : id === 5 && t < 18.9 ? clamp01((t - 17.7) / 1.0) * 0.9 : id >= 13 ? 0.8 : 0.85);

// ---------------- the balls: dry lane vs wet lane, the passing triangles ----------------
const roll = (v0: number, a: number, t: number) => { const tt = Math.max(0, Math.min(t, v0 / a)); return v0 * tt - 0.5 * a * tt * tt; };
export const LANE = { dry: 9.5, wet: 12.5, z0: -6 };
export const KICK_DRY = 11.2, KICK_WET = 19.65;
/** dry: grabbed by the grass (high rolling friction + bobbles); wet: skids with low friction */
export const dryBall = (t: number): V3 => {
  const u = t - KICK_DRY, s = roll(9, 1.9, u), v = Math.max(0, 9 - 1.9 * Math.max(0, u));
  const hopp = u > 0 && v > 1 ? 0.09 * Math.abs(Math.sin(u * 9.0)) * Math.min(1, v / 5) : 0;
  return [LANE.dry, 0.17 + hopp, LANE.z0 - s];
};
export const wetBall = (t: number): V3 => { const u = t - KICK_WET, s = roll(9, 0.95, u); return [LANE.wet, 0.17, LANE.z0 - s]; };
/** quick passing: the ball zips between the points of a moving triangle (one pass every ~0.62 s) */
export const PASS_PTS: [number, number][] = [[-3.6, -1.2], [1.8, -4.8], [4.2, 1.2], [-1.2, 3.6], [-4.8, -3.6]];
export const passBall = (t: number, t0: number): { p: V3; k: number; from: number; to: number } => {
  const per = 0.62, u = Math.max(0, t - t0), k = Math.floor(u / per), f = (u - k * per) / per;
  const a = PASS_PTS[k % PASS_PTS.length], b = PASS_PTS[(k + 1) % PASS_PTS.length], e = f < 0.85 ? f / 0.85 : 1;
  return { p: [a[0] + (b[0] - a[0]) * e, 0.17, a[1] + (b[1] - a[1]) * e], k, from: k % PASS_PTS.length, to: (k + 1) % PASS_PTS.length };
};

// ---------------- the X-ray slab ----------------
export const SLAB: V3 = [14, 0, -18];
/** lift of the slab above its hole (m), the gap between its layers, and which part is lit up */
export const slabAt = (id: number, t: number) => {
  if (id < 8 || id > 12) return null;
  const lift = id === 8 ? 2.2 * smooth((t - 33.6) / 1.4) : 2.2, gap = id === 8 ? 0.0 : id === 9 ? 0.0 : 0.35 * smooth((t - 38.6) / 0.6);
  const focus = id === 9 ? "pipes" : id === 10 ? "sand" : id === 11 ? "gravel" : id === 12 ? "heat" : "none";
  return { lift, gap, focus, xray: id === 8 ? smooth((t - 34.2) / 0.8) : 1 };
};
export const gridAt = (id: number, t: number) => (id === 9 ? smooth((t - 35.9) / 0.6) : 0);
export const heatGridAt = (id: number, t: number) => (id === 12 ? smooth((t - 46.0) / 0.6) : 0);
export const cubeAt = (id: number, t: number) => (id === 14 ? smooth((t - 52.8) / 0.9) : 0);
export const sheetAt = (id: number, t: number) => (id === 13 ? smooth((t - 50.4) / 0.8) : 0);

// ---------------- compatibility stubs (moon-era modules still import these) ----------------
export const tauMain = (_id: number, _t: number) => -1;
export const tau45 = (_t: number) => -1;
export const tau211 = (_id: number, _t: number) => -1;
export const PASS_T0 = 1e9, CATCH_T = 1e9;
export type BallKey = [number, number, number, number];
type Flight = { keys: BallKey[]; wobble?: number; spin?: number; kind?: "jab" | "six" | "gold" };
export const FLIGHTS: Record<number, Flight> = {};
export const tauEarth = (_id: number, _t: number) => -1;
export const moonBallAt = (_id: number, _t: number): { p: V3; spin: number } | null => null;
/** the one stadium ball (lane shots use two balls; world.ts places the second) */
export const ballAt = (id: number, t: number): { p: V3; spin: number; kind: "jab" | "six" | "gold" } | null => {
  if (id === 3) return { p: [1.2, 0.17, -3.0], spin: 0, kind: "six" };
  if (id === 4) { const p = dryBall(t); return { p, spin: -(LANE.z0 - p[2]) / 0.17, kind: "six" }; }
  if (id === 5) { const p = wetBall(t); return { p, spin: -(LANE.z0 - p[2]) / 0.17 * 0.6, kind: "six" }; }
  if (id === 6) { const b = passBall(t, 25.5); return { p: b.p, spin: t * 30, kind: "six" }; }
  if (id === 7) { const b = passBall(t, 28.5); return { p: b.p, spin: t * 30, kind: "six" }; }
  if (id === 16) { const u = t - 61.2; return { p: u < 0 ? [-10, 0.17, 4] : [-10 + Math.min(1, u / 1.0) * 26, 0.17, 4 - Math.min(1, u / 1.0) * 12], spin: t * 25, kind: "six" }; }
  return null;
};
export const netHit = (_id: number, _t: number) => ({ s: 0, k: 0, x: 0 });
export type BoardSpec = { a: string; b: string; sa: number; sb: number; clock: string; prev?: [number, number]; at?: number };
export const boardAt = (id: number, _t: number): (BoardSpec & { venue: string }) =>
  ({ a: "RSA", b: "MEX", sa: 0, sb: 0, clock: id === 15 ? "HALF TIME" : id >= 6 && id <= 7 ? "23:10" : "KICK-OFF 15:00", venue: "SOCCER CITY · JOHANNESBURG" });
export const heroAt = (_id: number, _t: number) => null as null | { kind: "jab" | "gold" | "classic" | "six"; explode: number; glow: number; print: number; x: number; spin: number };
export const smokeAt = (_id: number, _t: number) => ({ wild: 0, k: 0, ball: "jab" as "jab" | "classic", speed: 0 });

// ---------------- HUD ----------------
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
  pill?: { s: string; icon: "drop" | "fire" | "x" | "check" | "clock" | "pipe" | "sand" | "rock"; pop: number; color?: string };
  lanes?: { dry: number; wet: number };
  checks?: { short: number; wet: number };
};
const sinceP = (t: number, t0: number) => clamp01((t - t0) / 0.25);
export const hudAt = (f: number): Hud => {
  const t = f / FPS, id = shotAt(f).id, h: Hud = {};
  if (id === 2 && t > 4.2) h.pill = { s: "10 MIN TO KICK-OFF", icon: "clock", pop: sinceP(t, 4.2), color: "#7fe0ff" };
  if (id === 4) { h.lanes = { dry: 1, wet: 0 }; if (t > EV.friction - 0.2) h.pill = { s: "FRICTION", icon: "x", pop: sinceP(t, EV.friction - 0.2), color: "#ff6a5a" }; }
  if (id === 5) { h.lanes = { dry: 1, wet: 1 }; if (t > EV.less - 0.2) h.pill = { s: "LESS FRICTION", icon: "drop", pop: sinceP(t, EV.less - 0.2), color: "#7fe0ff" }; }
  if (id === 7) h.checks = { short: t > EV.short - 0.15 ? 1 : 0, wet: t > EV.wet - 0.15 ? 1 : 0 };
  if (id === 9 && t > EV.popup - 0.2) h.pill = { s: "SPRINKLER PIPES", icon: "pipe", pop: sinceP(t, EV.popup - 0.2), color: "#7fe0ff" };
  if (id === 10 && t > EV.sand - 0.2) h.pill = { s: "SAND ROOT ZONE", icon: "sand", pop: sinceP(t, EV.sand - 0.2), color: "#ffd23a" };
  if (id === 11 && t > EV.gravel - 0.2) h.pill = { s: "GRAVEL + DRAINS", icon: "rock", pop: sinceP(t, EV.gravel - 0.2), color: "#c9ced6" };
  if (id === 12 && t > EV.heating - 0.2) h.pill = { s: "UNDERSOIL HEATING", icon: "fire", pop: sinceP(t, EV.heating - 0.2), color: "#ff9a3a" };
  if (id === 13 && t > EV.mm3 - 0.2) h.pill = { s: "3 mm", icon: "drop", pop: sinceP(t, EV.mm3 - 0.2), color: "#7fe0ff" };
  if (id === 14) { if (t > EV.tonnes - 0.2) h.pill = { s: "20 TONNES", icon: "drop", pop: sinceP(t, EV.tonnes - 0.2), color: "#7fe0ff" }; else if (t > EV.litres - 0.2) h.pill = { s: "20,000 L", icon: "drop", pop: sinceP(t, EV.litres - 0.2), color: "#7fe0ff" }; }
  if (id === 15 && t > 58.6) h.pill = { s: "HALF TIME: AGAIN", icon: "drop", pop: sinceP(t, 58.6), color: "#7fe0ff" };
  if (id === 16 && t > EV.speeding - 0.2) h.pill = { s: "FASTER GAME", icon: "check", pop: sinceP(t, EV.speeding - 0.2), color: "#7dff9a" };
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
  for (let i = 1; i < keys.length; i++) { const k = keys[i]; if (f < k.f) break; cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24))); }
  return cur;
};
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const B = (id: number, f: number): V3 => ballAt(id, f / FPS)?.p ?? [0, 0.17, 0];
const SL = SLAB;
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => dolly([62, 24, 58], [0, 0, -4], pushK(f, 0, 0.0025), { fov: 46 }) }],
  2: [{ f: F(3.5), s: (f) => dolly([1.9, 0.55, -10.6], [0, 0.35, -12], pushK(f, F(3.5), 0.002), { fov: 42, roll: 0.02 }) },
    { f: F(5.6), dur: 30, s: (f) => dolly([5.5, 2.2, -4.5], [0, 0.6, -14], pushK(f, F(5.6), 0.0015), { fov: 48 }) }],
  3: [{ f: F(7.3), s: (f) => dolly([3.6, 1.5, 1.8], [0.9, 1.0, -3.0], pushK(f, F(7.3), 0.002), { fov: 42 }) }],
  4: [{ f: F(9.9), s: (f) => { const b = B(4, f); return { pos: [b[0] + 4.2, 1.6, Math.min(-1.5, b[2] + 6)], look: [b[0] - 0.4, 0.4, b[2] - 3], fov: 44, roll: 0.01 }; } }],
  5: [{ f: F(17.7), s: (f) => { const b = B(5, f); return { pos: [b[0] + 5.5, 2.4, Math.min(-1.5, b[2] + 8)], look: [b[0] - 1.6, 0.3, b[2] - 4], fov: 46, roll: 0.01 }; } }],
  6: [{ f: F(25.3), s: (f) => dolly([7, 5.5, 10], [0, 0.4, -0.5], pushK(f, F(25.3), 0.002), { fov: 48 }) }],
  7: [{ f: F(28.5), s: (f) => dolly([-7, 5, 10], [0, 0.4, -0.5], pushK(f, F(28.5), 0.002), { fov: 48, roll: -0.01 }) }],
  8: [{ f: F(32.9), s: (f) => dolly([SL[0] + 6.5, 3.2, SL[2] + 6.5], [SL[0], 1.2, SL[2]], pushK(f, F(32.9), 0.0015), { fov: 46 }) }],
  9: [{ f: F(35.9), s: (f) => dolly([46, 46, 34], [2, 0, -6], pushK(f, F(35.9), 0.0015), { fov: 50 }) }],
  10: [{ f: F(38.6), s: (f) => dolly([SL[0] + 4.6, 2.9, SL[2] + 4.6], [SL[0], 2.0, SL[2]], pushK(f, F(38.6), 0.0015), { fov: 44 }) }],
  11: [{ f: F(41.9), s: (f) => dolly([SL[0] - 4.4, 2.0, SL[2] + 4.4], [SL[0], 1.6, SL[2]], pushK(f, F(41.9), 0.0015), { fov: 44 }) }],
  12: [{ f: F(44.4), s: (f) => dolly([SL[0] + 4.8, 3.4, SL[2] + 3.4], [SL[0], 2.2, SL[2]], pushK(f, F(44.4), 0.0015), { fov: 46 }) }],
  13: [{ f: F(49.3), s: (f) => dolly([20, 2.4, 30], [0, 0.0, 0], pushK(f, F(49.3), 0.002), { fov: 44 }) }],
  14: [{ f: F(52.5), s: (f) => dolly([7.5, 2.9, 11.0], [1.0, 1.5, -0.6], pushK(f, F(52.5), 0.0012), { fov: 48 }) }],
  15: [{ f: F(57.1), s: (f) => dolly([-30, 6, 18], [0, 1.2, 4], pushK(f, F(57.1), 0.002), { fov: 46 }) }],
  16: [{ f: F(59.8), s: (f) => dolly([-18, 3.2, 14], [-4, 0.6, 0], pushK(f, F(59.8), 0.0015), { fov: 46 }) },
    { f: F(61.0), dur: 36, s: (f) => { const b = B(16, f); return { pos: lerp3([-16, 2.4, 10], [6, 2.4, 6], glide((f - F(61.0)) / 60)), look: lerp3([-6, 0.5, 2], b, 0.6), fov: 46 }; } }],
};
const KICKS: [number, number][] = [[KICK_DRY, 0.4], [KICK_WET, 0.4]];
export const kickAt = (t: number) => { let a = 0; for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; } return a; };
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T_(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const KICK_TIMES = KICKS;
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [{ f: 0, cInf: 0 }];
/** a light real-camera lens blur on the close-ups only (focus = the shot's look point) */
const DOF_ON: Record<number, number> = { 2: 3, 3: 3, 4: 2.5, 5: 2.5, 8: 3, 10: 3, 11: 3, 12: 3, 14: 2.5 };
export const dofAt = (f: number) => ({ cInf: DOF_ON[shotAt(f).id] ?? 0, focus: undefined as undefined | ((f: number) => V3) });
export { off as placeOff };
