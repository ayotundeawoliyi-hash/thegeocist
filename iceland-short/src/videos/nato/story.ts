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
export const TOTAL = 2506;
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
const NV = "village" as PlaceName, MAP = "stage" as PlaceName, ST = "press" as PlaceName, MU = "clinic" as PlaceName;
const F = (t: number) => Math.round(t * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(1.9), light: "golden", place: NV, sunAz: 10, sunEl: 6 },        // intro: four F-16s roar past at dusk
  { id: 2, a: F(1.9), b: F(5.7), light: "night", place: NV, sunAz: 120, sunEl: 35 },  // the F-117 is hit
  { id: 3, a: F(5.7), b: F(12.6), light: "golden", place: MAP, sunAz: 140, sunEl: 55 },// the map: NATO vs Yugoslavia, 78 days
  { id: 4, a: F(12.6), b: F(19.9), light: "night", place: NV, sunAz: 120, sunEl: 35 },// the F-117 Nighthawk
  { id: 5, a: F(19.9), b: F(25.5), light: "night", place: NV, sunAz: 140, sunEl: 35 },// Colonel Dani and the S-125
  { id: 6, a: F(25.5), b: F(30.0), light: "night", place: NV, sunAz: 120, sunEl: 35 },// short waves bounce away
  { id: 7, a: F(30.0), b: F(37.5), light: "night", place: NV, sunAz: 120, sunEl: 35 },// the long-wave radar: a faint echo
  { id: 8, a: F(37.5), b: F(44.2), light: "night", place: NV, sunAz: 120, sunEl: 35 },// seconds on, then move
  { id: 9, a: F(44.2), b: F(48.3), light: "night", place: NV, sunAz: 120, sunEl: 35 },// the same routes night after night
  { id: 10, a: F(48.3), b: F(53.3), light: "night", place: NV, sunAz: 140, sunEl: 35 },// 27 March: a faint blip
  { id: 11, a: F(53.3), b: F(57.5), light: "night", place: NV, sunAz: 120, sunEl: 35 },// two missiles; one explodes by the jet
  { id: 12, a: F(57.5), b: F(65.5), light: "night", place: NV, sunAz: 120, sunEl: 35 },// the pilot ejects; the rescue
  { id: 13, a: F(65.5), b: F(71.0), light: "day", place: ST, sunAz: 120, sunEl: 40 },  // "Sorry, we didn't know it was invisible"
  { id: 14, a: F(71.0), b: F(79.6), light: "golden", place: ST, sunAz: -60, sunEl: 12 },// June: the end, the cost
  { id: 15, a: F(79.6), b: F(82.75), light: "day", place: MU, sunAz: 120, sunEl: 45 },// years later: the museum, friends
  { id: 16, a: F(82.75), b: TOTAL, light: "golden", place: NV, sunAz: 10, sunEl: 6 },// ...and that's how: the F-16s come in again (seamless loop into shot 1)
];
export const XFADE: Record<number, number> = { 2: 10, 3: 12, 4: 12, 5: 12, 6: 10, 7: 10, 8: 10, 9: 10, 10: 10, 11: 10, 12: 10, 13: 12, 14: 12, 15: 12, 16: 12 };
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  // soft cross-dissolves between shots (never across the loop point, so the last frame still runs into the first)
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) { const k = (f - (s.a - x / 2) + 1) / (x + 1); return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: k * k * (3 - 2 * k) }]; }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const T_ = (f: number) => f / FPS;
export const EV = {
  hit2: 4.75, days78: 9.2, f117: 14.3, invisible: 18.2, dani: 20.9, s125: 23.4, shortW: 28.0, longW: 32.7, faint: 36.6, seconds: 39.8,
  moving: 41.6, routes: 45.7, march: 48.5, blip: 52.3, fire1: 53.6, fire2: 54.25, hit11: 56.2, zelko: 58.2, eject: 59.3, rescued: 60.5,
  first: 62.6, sorry: 68.5, june: 72.3, kosovo: 74.4, civ: 77.4, years: 79.7, friends: 81.8, launch16: 82.95,
};

// ---------------- the night sky: the jet, the missiles, the hit ----------------
/** the F-117's line over the battery: west to east at 520 m, 260 m north of the clearing */
export const JET0: V3 = [-2600, 520, -260];
export const JET_V = 240;
export const jetAt = (t: number, t0: number): V3 => [JET0[0] + JET_V * (t - t0), JET0[1], JET0[2]];
/** a missile from the launcher rail to the intercept point i, launched at tL, arriving at tI (smooth boost curve) */
export const RAIL: V3 = [0, 3.2, -1.5];
export const missileAt = (t: number, tL: number, tI: number, I: V3, side = 0): { p: V3; dir: V3; on: boolean } => {
  const u = (t - tL) / (tI - tL);
  if (u < 0) return { p: [RAIL[0] + side * 0.7, RAIL[1], RAIL[2]], dir: [0, 0.52, -0.85], on: false };
  const e = u < 1 ? u * u * (1.6 - 0.6 * u) : 1;
  const a: V3 = [RAIL[0] + side * 0.7, RAIL[1], RAIL[2]], c: V3 = [I[0] * 0.25, I[1] * 0.55, I[2] * 0.7]; // a climbing curve
  const q = (k: number): V3 => { const s2 = Math.min(1, k); return [a[0] * (1 - s2) ** 2 + 2 * c[0] * s2 * (1 - s2) + I[0] * s2 * s2, a[1] * (1 - s2) ** 2 + 2 * c[1] * s2 * (1 - s2) + I[1] * s2 * s2, a[2] * (1 - s2) ** 2 + 2 * c[2] * s2 * (1 - s2) + I[2] * s2 * s2]; };
  const p = q(e), p2 = q(Math.min(1, e + 0.01)), d: V3 = [p2[0] - p[0], p2[1] - p[1], p2[2] - p[2]], L = Math.hypot(...d) || 1;
  return { p, dir: [d[0] / L, d[1] / L, d[2] / L], on: u < 1 };
};
/** shot 2 and shot 11 share the same geometry: the jet reaches the intercept point at tHit */
export const HIT: V3 = [-120, 520, -260];
export const jetT0For = (tHit: number) => tHit - (HIT[0] - JET0[0]) / JET_V;
export const wreckAt = (t: number, tHit: number): { p: V3; rot: V3 } => {
  const u = Math.max(0, t - tHit);
  return { p: [HIT[0] + 150 * u, HIT[1] + 10 * u - 9.8 * u * u * 0.9, HIT[2] + 6 * u], rot: [0.35 * u, 0.15 * u, 1.6 * u] };
};
// the ejection + rescue (shot 12): seat fired out of the falling wreck, chute opens, then the ground + helicopter
export const EJ = 59.3, DEPLOY = 60.0, LAND = 62.4, TW12 = 54.9; // TW12 = wreck time base used in shot 12 (EV.hit11 - 1.3)
export const ejectP = (): V3 => wreckAt(EJ, TW12).p;
export const seatAt = (t: number): V3 => { const u = Math.max(0, t - EJ), p = ejectP(); return [p[0] + 26 * u, p[1] + 2 + 46 * u - 9.8 * u * u, p[2] - 8 * u]; };
export const chuteAt = (t: number): V3 => { const u = Math.max(0, t - DEPLOY), p = seatAt(DEPLOY); return [p[0] + 4 * u + 1.2 * Math.sin(u * 1.3), p[1] - 6 * u, p[2] - 1.5 * u]; };
export const GROUND: V3 = [760, 0, -120];
export const CRASH: V3 = [1120, 0, -210];
export const heliAt = (t: number): V3 => { const u = Math.max(0, t - LAND); return [GROUND[0] + 15 - 2.2 * u, 30 - 5.0 * u, GROUND[2] - 12 + 1.4 * u]; };

// ---------------- compatibility stubs (inherited modules import these) ----------------
export const tauMain = (_id: number, _t: number) => -1;
export const tau45 = (_t: number) => -1;
export const tau211 = (_id: number, _t: number) => -1;
export const PASS_T0 = 1e9, CATCH_T = 1e9;
export type BallKey = [number, number, number, number];
type Flight = { keys: BallKey[]; wobble?: number; spin?: number; kind?: "jab" | "six" | "gold" };
export const FLIGHTS: Record<number, Flight> = {};
export const tauEarth = (_id: number, _t: number) => -1;
export const moonBallAt = (_id: number, _t: number): { p: V3; spin: number } | null => null;
export const ballAt = (_id: number, _t: number): { p: V3; spin: number; kind: "jab" | "six" | "gold" } | null => null;
export const netHit = (_id: number, _t: number) => ({ s: 0, k: 0, x: 0 });
export type BoardSpec = { a: string; b: string; sa: number; sb: number; clock: string; prev?: [number, number]; at?: number };
export const boardAt = (_id: number, _t: number): (BoardSpec & { venue: string }) => ({ a: "RSA", b: "MEX", sa: 0, sb: 0, clock: "", venue: "" });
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
  pill?: { s: string; sub?: string; pop: number; color?: string };
  radar?: { s: string; on: boolean };
  nights?: number;
  scope?: { blip: number };
};
const sinceP = (t: number, t0: number) => clamp01((t - t0) / 0.25);
export const hudAt = (f: number): Hud => {
  const t = f / FPS, id = shotAt(f).id, h: Hud = {};
  if (id === 3 && t > EV.days78 - 0.2) h.pill = { s: "78 DAYS", sub: "24 MARCH – 10 JUNE 1999", pop: sinceP(t, EV.days78 - 0.2), color: "#ff6a5a" };
  if (id === 4 && t > EV.f117 - 0.2) h.pill = { s: "F-117 NIGHTHAWK", sub: "STEALTH ATTACK JET", pop: sinceP(t, EV.f117 - 0.2), color: "#7fe0ff" };
  if (id === 5) { if (t > EV.s125 - 0.2) h.pill = { s: "S-125 NEVA", sub: "NATO NAME: SA-3 · FIRST USED 1961", pop: sinceP(t, EV.s125 - 0.2), color: "#ffd23a" }; else if (t > EV.dani - 0.3) h.pill = { s: "COL. ZOLTÁN DANI", sub: "3rd BATTALION, 250th AIR DEFENCE BRIGADE", pop: sinceP(t, EV.dani - 0.3), color: "#ffd23a" }; }
  if (id === 6 && t > EV.shortW - 0.2) h.pill = { s: "SHORT WAVES", sub: "BOUNCED AWAY", pop: sinceP(t, EV.shortW - 0.2), color: "#7fe0ff" };
  if (id === 7) { if (t > EV.longW - 0.2) h.pill = { s: "LONG WAVES", sub: "A FAINT ECHO", pop: sinceP(t, EV.longW - 0.2), color: "#ff9a3a" }; if (t > EV.faint - 0.6) h.scope = { blip: clamp01((t - EV.faint + 0.6) / 0.6) * (0.6 + 0.4 * Math.sin(t * 9)) }; }
  if (id === 8) { const on = t < EV.moving - 0.3; h.radar = { s: on ? `RADAR ON · 0:${String(Math.max(0, Math.ceil(20 - (t - 38.0) * 4))).padStart(2, "0")}` : "RADAR OFF · MOVE!", on }; }
  if (id === 9) h.nights = Math.min(3, 1 + Math.floor((t - 44.4) / 1.2));
  if (id === 10) { h.pill = { s: "27 MARCH 1999", sub: "WEST OF BELGRADE", pop: sinceP(t, 48.4), color: "#ffd23a" }; h.scope = { blip: t > EV.blip - 0.2 ? clamp01((t - EV.blip + 0.2) / 0.3) * (0.55 + 0.45 * Math.sin(t * 8)) : 0 }; }
  if (id === 12 && t > EV.first - 0.2) h.pill = { s: "FIRST STEALTH JET", sub: "EVER SHOT DOWN IN COMBAT", pop: sinceP(t, EV.first - 0.2), color: "#ffd23a" };
  if (id === 14) { if (t > EV.civ - 0.2) h.pill = { s: "~500 CIVILIANS KILLED", sub: "HUMAN RIGHTS WATCH", pop: sinceP(t, EV.civ - 0.2), color: "#c9ced6" }; else if (t > EV.kosovo - 0.2) h.pill = { s: "FORCES LEAVE KOSOVO", sub: "JUNE 1999", pop: sinceP(t, EV.kosovo - 0.2), color: "#c9ced6" }; else if (t > EV.june - 0.2) h.pill = { s: "JUNE 1999", sub: "THE BOMBING ENDS", pop: sinceP(t, EV.june - 0.2), color: "#c9ced6" }; }
  if (id === 15) h.pill = { s: "YEARS LATER", sub: "BELGRADE AVIATION MUSEUM", pop: sinceP(t, 79.7), color: "#ffffff" };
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
const run = (keys: Key[], f: number) => { let cur = full(keys[0].s(f)); for (let i = 1; i < keys.length; i++) { const k = keys[i]; if (f < k.f) break; cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24))); } return cur; };
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const O = (pl: PlaceName, v: V3): V3 => off(pl, v);
const dolly = (pl: PlaceName, pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => { const p = O(pl, pos), l = O(pl, look); return { pos: [l[0] + (p[0] - l[0]) * k, l[1] + (p[1] - l[1]) * k, l[2] + (p[2] - l[2]) * k], look: l, ...rest }; };
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const T = (f: number) => f / FPS;
/** intro formation: four F-16s low over the fields at dusk, toward and over the camera */
export const F16_0 = 0.0;
export const f16At = (k: number, t: number): V3 => { const off2: V3 = [[0, 0, 0], [-14, 2, 12], [14, -1, 12], [28, 1, 24]][k] as V3; return [-305 + off2[0], 40 + off2[1], -60 + off2[2] + 170 * (t - 1.5)]; };
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => ({ pos: O(NV, [-318, 27, -48]), look: O(NV, add3(f16At(0, Math.min(T(f), 1.8)), [2, 2, 0])), fov: 46, roll: -0.08 + 0.05 * T(f) }) }],
  2: [{ f: F(1.9), s: (f) => { const t = T(f), j = jetAt(Math.min(t, EV.hit2), jetT0For(EV.hit2)); return { pos: O(NV, [j[0] - 30, j[1] + 5, j[2] + 36]), look: O(NV, [j[0] + 1, j[1] - 3, j[2] - 2]), fov: 50, roll: 0.04 }; } }],
  3: [{ f: F(5.7), s: (f) => dolly(MAP, [0.4, 4.2, 2.6], [0.4, 0.95, -0.2], pushK(f, F(5.7), 0.003), { fov: 42 }) },
    { f: F(9.0), dur: 60, s: (f) => dolly(MAP, [0.9, 2.4, 0.8], [0.75, 0.95, 0.5], pushK(f, F(9.0), 0.002), { fov: 40 }) }],
  4: [{ f: F(12.6), s: (f) => { const t = T(f), j = jetAt(t, 12.6 - 6), a = 0.6 + (t - 12.6) * 0.18; return { pos: O(NV, [j[0] + Math.sin(a) * 19, j[1] + 4, j[2] + Math.cos(a) * 19]), look: O(NV, [j[0] + 2, j[1] - 1, j[2]]), fov: 46, roll: 0.05 }; }  },
    { f: F(17.6), dur: 10, cut: true, s: (f) => { const t = T(f), j = jetAt(t, 12.6 - 6), u = t - 17.6; return { pos: O(NV, [j[0] + 7 - 1.5 * u, j[1] + 3.4, j[2] + 7.5]), look: O(NV, [j[0] - 1, j[1] + 0.3, j[2]]), fov: 46, roll: 0.05 }; } }],
  5: [{ f: F(19.9), s: (f) => dolly(NV, [7.5, 2.0, 9.0], [0, 2.6, -0.5], pushK(f, F(19.9), 0.0015), { fov: 44 }) },
    // low close-up: the camera down by the sandbags, looking up the launcher rails at the missiles
    { f: F(23.3), dur: 10, cut: true, s: (f) => { const u = T(f) - 23.3; return { pos: O(NV, [3.0 - 0.15 * u, 0.6, 4.6 - 0.12 * u]), look: O(NV, [-0.4, 3.0, -1.4]), fov: 50, roll: -0.04 }; } }],
  6: [{ f: F(25.5), s: (f) => { const j = jetAt(T(f), 25.5 - 8); return { pos: O(NV, [j[0] - 40, 470, -150]), look: O(NV, [j[0] - 10, 505, -250]), fov: 50 }; } }],
  7: [{ f: F(30.0), s: (f) => dolly(NV, [24, 6.5, -6], [10, 6.0, -18], pushK(f, F(30.0), 0.0012), { fov: 46 }) },
    { f: F(34.0), dur: 40, s: (f) => { const j = jetAt(T(f), 30 - 6); return { pos: O(NV, [j[0] - 60, 470, -170]), look: O(NV, [j[0], 515, -260]), fov: 48 }; } }],
  8: [{ f: F(37.5), s: (f) => dolly(NV, [26, 4, 2], [10, 5, -18], pushK(f, F(37.5), 0.001), { fov: 46 }) },
    { f: F(41.4), dur: 12, cut: true, s: (f) => { const t = T(f) - 41.4; return { pos: O(NV, [60 + 10 * t, 9, 60]), look: O(NV, [40 + 14 * t, 2, 20]), fov: 44 }; } }],
  9: [{ f: F(44.2), s: (f) => dolly(NV, [40, 8, 700], [-300, 300, -300], pushK(f, F(44.2), 0.001), { fov: 58 }) }],
  10: [{ f: F(48.3), s: (f) => dolly(NV, [7.6, 2.1, 2.6], [12.4, 1.7, 8.4], pushK(f, F(48.3), 0.0015), { fov: 46 }) }],
  11: [{ f: F(53.3), s: (f) => dolly(NV, [3.5, 1.6, 9.5], [-1.2, 9, -14], pushK(f, F(53.3), 0.001), { fov: 54, roll: -0.03 }) },
    { f: F(55.6), dur: 18, s: (f) => ({ pos: O(NV, [HIT[0] - 120, 380, HIT[2] + 260]), look: O(NV, [HIT[0] + 20, HIT[1] - 10, HIT[2]]), fov: 46 }) }],
  12: [{ f: F(57.5), s: (f) => { const t = T(f), w = wreckAt(Math.min(t, EJ), TW12).p, k = smooth((t - EJ) / 0.45), sp = t > EJ ? seatAt(t) : w, wl = wreckAt(t, TW12).p;
      const look: V3 = [wl[0] + (sp[0] - wl[0]) * k, wl[1] + (sp[1] - wl[1]) * k + 2, wl[2] + (sp[2] - wl[2]) * k]; return { pos: O(NV, [w[0] - 30, w[1] + 7, w[2] + 38]), look: O(NV, look), fov: t > EJ ? 54 : 46, roll: -0.05 }; } },
    { f: F(59.9), dur: 6, s: (f) => { const t = T(f), c = chuteAt(t), a = 0.9 + 0.22 * (t - 59.9); return { pos: O(NV, [c[0] + 13 * Math.cos(a), c[1] - 2.4, c[2] + 13 * Math.sin(a)]), look: O(NV, [c[0], c[1] + 3.4, c[2]]), fov: 46, roll: 0.03 }; } },
    { f: F(62.4), dur: 6, s: (f) => { const u = (T(f) - 62.4) / 3.1; return { pos: O(NV, [GROUND[0] - 9 + 1.5 * u, 1.2 + 0.3 * u, GROUND[2] + 15 - 2 * u]), look: O(NV, [GROUND[0] + 5, 9 - 1.5 * u, GROUND[2] - 6]), fov: 55 }; } }],
  13: [{ f: F(65.5), s: (f) => dolly(ST, [2.0, 1.9, 8.5], [0, 2.4, -2], pushK(f, F(65.5), 0.0015), { fov: 46 }) }],
  14: [{ f: F(71.0), s: (f) => { const u = (T(f) - 71.0) / 8.6; return { pos: O(ST, [2.6 - 3.6 * u, 1.15 + 0.7 * u, 7.6 - 1.2 * u]), look: O(ST, [0.2 - 0.5 * u, 0.9 + 0.6 * u, 1.6]), fov: 44, roll: 0.02 }; } }],
  15: [{ f: F(79.6), s: (f) => dolly(MU, [0.6, 2.2, 13.0], [0.0, 1.3, 3.0], pushK(f, F(79.6), 0.0015), { fov: 46 }) }],
  16: [{ f: F(82.75), s: (f) => { const t = (f - TOTAL) / FPS; return { pos: O(NV, [-318, 27, -48]), look: O(NV, add3(f16At(0, t), [2, 2, 0])), fov: 46, roll: -0.08 + 0.05 * t }; } }],
};
const KICKS: [number, number][] = [[EJ, 0.7], [EV.hit2, 1.0], [EV.fire1, 0.8], [EV.fire2, 0.8], [EV.hit11, 0.7], [0.9, 0.8]];
export const kickAt = (t: number) => { let a = 0; for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 8) a += g * (n % 2 ? -1 : 1) * (1 - n / 8) ** 1.5; } return a; };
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
const DOF_ON: Record<number, number> = { 5: 3, 10: 3, 13: 3, 15: 3 };
export const dofAt = (f: number) => ({ cInf: DOF_ON[shotAt(f).id] ?? 0, focus: undefined as undefined | ((f: number) => V3) });
export { off as placeOff };
