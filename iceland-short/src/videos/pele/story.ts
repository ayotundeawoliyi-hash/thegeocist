// Timeline of "Ronaldo passed Pelé... or did he?": shots timed to the voice (pele-short/voice/words.json), the places
// (the stadium as Kyiv at night and Turin by day, the studio = stage slot), the ball flights, the HUD and the cameras.
// The moon free-kick geometry below is kept only because the shared lunar set (moonplace.ts) still imports it.
export const FPS = 30;
export const TOTAL = 2223;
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
// "Ronaldo passed Pelé... or did he?": Kyiv 2019 (night, the 700th from the spot), Turin 2021 (day, the double vs
// Udinese -> 758), the studio (Pelé's 757, the headlines, the 1,283 bio, the record book), the fans in the stands
// reading the bio, and back to the opening celebration so the last line loops into the first.
export type Light = "day" | "golden" | "night" | "moon";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: PlaceName; sunAz?: number; sunEl?: number };
const S = "stadium" as PlaceName, ST = "stage" as PlaceName;
const F = (t: number) => Math.round(t * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.62), light: "night", place: S, sunAz: 130, sunEl: 40 },          // hook: Ronaldo celebrates, the greatest ever
  { id: 2, a: F(3.62), b: F(5.7), light: "night", place: S, sunAz: 120, sunEl: 40 },      // "or did he?": Pelé arrives, arms crossed
  { id: 3, a: F(5.7), b: F(10.3), light: "night", place: S, sunAz: 150, sunEl: 40 },      // Kyiv, October 2019: 2-0 down on the board
  { id: 4, a: F(10.3), b: F(13.3), light: "night", place: S, sunAz: 120, sunEl: 40 },     // the penalty
  { id: 5, a: F(13.3), b: F(17.6), light: "night", place: S, sunAz: 130, sunEl: 40 },     // goal 700; Portugal still lose 2-1
  { id: 6, a: F(17.6), b: F(21.3), light: "day", place: S, sunAz: 120, sunEl: 34 },       // Turin, January 2021: the first
  { id: 7, a: F(21.3), b: F(23.1), light: "day", place: S, sunAz: 140, sunEl: 34 },       // the second, from behind the net
  { id: 8, a: F(23.1), b: F(25.2), light: "day", place: S, sunAz: 120, sunEl: 34 },       // goal 758: the leap
  { id: 9, a: F(25.2), b: F(29.7), light: "day", place: ST, sunAz: 120, sunEl: 40 },      // studio: Pelé's official 757
  { id: 10, a: F(29.7), b: F(33.8), light: "day", place: ST, sunAz: 140, sunEl: 40 },     // the headlines
  { id: 11, a: F(33.8), b: F(37.1), light: "night", place: S, sunAz: 120, sunEl: 40 },    // fans check Pelé's profile
  { id: 12, a: F(37.1), b: F(42.2), light: "night", place: S, sunAz: 110, sunEl: 40 },    // the bio: 1,283 goals
  { id: 13, a: F(42.2), b: F(49.2), light: "night", place: S, sunAz: 120, sunEl: 40 },    // one fan reads it out loud
  { id: 14, a: F(49.2), b: F(53.3), light: "day", place: ST, sunAz: 120, sunEl: 40 },     // friendlies + exhibition games
  { id: 15, a: F(53.3), b: F(61.9), light: "day", place: ST, sunAz: 140, sunEl: 40 },     // the record book: 1,279 in 1,363
  { id: 16, a: F(61.9), b: F(68.55), light: "day", place: ST, sunAz: 120, sunEl: 40 },    // official vs everything
  { id: 17, a: F(68.55), b: F(72.0), light: "day", place: ST, sunAz: 130, sunEl: 40 },    // Pelé denied it
  { id: 18, a: F(72.0), b: TOTAL, light: "night", place: S, sunAz: 130, sunEl: 40 },      // back to the start (loop)
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- story events (seconds) ----------------
export const T_ = (f: number) => f / FPS;
export const EV = {
  didHe: 4.78, kyiv: 7.42, losing: 8.88, pen: 12.25, g700: 12.62, n700: 14.28, still: 15.5, lose21: 16.7,
  jan: 18.92, s1: 20.55, g757: 20.9, s2: 21.95, g758: 22.25, n758: 23.4,
  p757: 26.92, short: 28.72, head: 30.16, passes: 31.94,
  profile: 35.1, bio: 36.08, leading: 37.18, b1283: 39.46,
  read: 42.76, r1000: 44.5, r1200: 45.05, r83: 45.75, bro: 46.86, over500: 47.82,
  who: 49.22, friendlies: 51.56, exhib: 52.32, guinness: 53.38, g1279: 55.4, g1363: 58.68,
  official: 62.4, ahead: 64.54, everything: 65.68, hundreds: 67.76, denied: 68.98, ask: 73.24,
};
// the moon flights are unused here; kept as stubs for the shared world code
export const tauMain = (_id: number, _t: number) => -1;
export const tau45 = (_t: number) => -1;
export const tau211 = (_id: number, _t: number) => -1;
export const PASS_T0 = 1e9;
export const CATCH_T = 1e9;

// ---------------- ball flights ----------------
export type BallKey = [number, number, number, number];
type Flight = { keys: BallKey[]; wobble?: number; spin?: number; kind?: "jab" | "six" | "gold" };
export const FLIGHTS: Record<number, Flight> = {};
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
const keysAt = (K: BallKey[], t: number): V3 => {
  if (t <= K[0][0]) return [K[0][1], K[0][2], K[0][3]];
  let i = 1; while (i < K.length - 1 && t > K[i][0]) i++;
  const a = K[Math.max(0, i - 2)], b = K[i - 1], c = K[i], d = K[Math.min(K.length - 1, i + 1)];
  const u = clamp01((t - b[0]) / (c[0] - b[0]));
  return [cr(a[1], b[1], c[1], d[1], u), Math.max(0.17, cr(a[2], b[2], c[2], d[2], u)), cr(a[3], b[3], c[3], d[3], u)];
};
/** the penalty spot (11 m out from the -z goal) */
export const PEN: V3 = [0, 0.17, -41.5];
/** Kyiv: low into the keeper's left corner, the keeper goes the other way */
const PEN_KICK: BallKey[] = [[0, 0, 0.17, -41.5], [0.18, -1.2, 0.42, -46.4], [0.36, -2.4, 0.55, -51.4], [0.46, -2.75, 0.5, -53.0], [0.75, -2.85, 0.2, -53.5], [1.2, -2.8, 0.17, -53.3], [9, -2.8, 0.17, -53.3]];
/** Turin, the first: a dribble down the right, then a low drive across the keeper */
export const RUN6 = (t: number): V3 => { const u = clamp01((t - 17.6) / (EV.s1 - 17.6)); return [9.5 - 6.2 * u, 0, -27 - 11.5 * u]; };
const S1_KICK: BallKey[] = [[0, 3.6, 0.17, -38.9], [0.15, 2.2, 0.5, -43.4], [0.32, 0.2, 0.8, -48.6], [0.5, -1.9, 0.9, -53.0], [0.75, -2.0, 0.4, -53.6], [1.4, -1.9, 0.17, -53.2], [9, -1.9, 0.17, -53.2]];
/** Turin, the second: from 12 m, high into the middle of the net (filmed from behind the goal) */
export const SHOOT7: V3 = [2.6, 0, -40.8];
const S2_KICK: BallKey[] = [[0, 2.45, 0.17, -41.4], [0.12, 2.0, 0.9, -45.5], [0.26, 1.2, 1.55, -50.2], [0.36, 0.8, 1.7, -53.2], [0.6, 0.75, 1.0, -53.7], [1.2, 0.7, 0.17, -53.3], [9, 0.7, 0.17, -53.3]];
export const ballAt = (id: number, t: number): { p: V3; spin: number; kind: "jab" | "six" | "gold" } | null => {
  if (id === 4 || id === 5) {
    const tau = id === 4 ? (t < EV.pen ? -1 : t - EV.pen) : 9;
    return { p: tau < 0 ? [PEN[0], PEN[1], PEN[2]] : keysAt(PEN_KICK, tau), spin: Math.max(0, Math.min(tau, 0.5)) * 14, kind: "six" };
  }
  if (id === 6) {
    if (t < EV.s1) { const r = RUN6(t), lead = 0.55 + 0.25 * Math.abs(Math.sin(t * 7.5)); return { p: [r[0] - 0.47 * lead, 0.17, r[2] - 0.88 * lead], spin: t * 9, kind: "six" }; }
    return { p: keysAt(S1_KICK, t - EV.s1), spin: 4 + (t - EV.s1) * 12, kind: "six" };
  }
  if (id === 7) return { p: t < EV.s2 ? [2.45, 0.17, -41.4] : keysAt(S2_KICK, t - EV.s2), spin: Math.max(0, t - EV.s2) * 14, kind: "six" };
  return null;
};
export const moonBallAt = (_id: number, _t: number): { p: V3; spin: number } | null => null;
/** net bulge 0..1 (the -z goal only) */
export const netHit = (id: number, t: number) => {
  const hit = (t0: number, x: number) => { const u = t - t0; return { s: -1, k: u < 0 ? 0 : Math.exp(-u * 3.2) * Math.cos(u * 14) * 0.7 + (u < 0.12 ? (u / 0.12) * 0.3 : 0.3 * Math.exp(-u * 2)), x }; };
  if (id === 4) return hit(EV.pen + 0.44, -2.75);
  if (id === 6) return hit(EV.s1 + 0.48, -1.9);
  if (id === 7) return hit(EV.s2 + 0.35, 0.8);
  return { s: 0, k: 0, x: 0 };
};
/** scoreboard: Kyiv (UKR 2-0 POR until the penalty) in the night shots, Turin in the day */
export type BoardSpec = { a: string; b: string; sa: number; sb: number; clock: string; prev?: [number, number]; at?: number };
export const boardAt = (id: number, t: number): (BoardSpec & { venue: string; banner: string }) => {
  if (id >= 6 && id <= 8) return { a: "TUR", b: "UDI", sa: id === 6 && t < EV.g757 ? 0 : 1, sb: 0, clock: id === 6 && t < EV.g757 ? "30:41" : "31:02", venue: "TURIN · 3 JANUARY 2021", banner: "SUBSCRIBE · THEGEOCIST" };
  const after = id > 4 || (id === 4 && t > EV.g700);
  return { a: "UKR", b: "POR", sa: 2, sb: after ? 1 : 0, clock: after ? "72:10" : id === 3 ? "71:" + String(30 + Math.floor((t - 5.7) * 2)).padStart(2, "0") : "71:52", venue: "KYIV · 14 OCTOBER 2019", banner: "EURO QUALIFIER · GROUP B" };
};
export const heroAt = (_id: number, _t: number) => null as null | { kind: "jab" | "gold" | "classic" | "six"; explode: number; glow: number; print: number; x: number; spin: number };
export const smokeAt = (_id: number, _t: number) => ({ wild: 0, k: 0, ball: "jab" as "jab" | "classic", speed: 0 });

// ---------------- HUD (on-screen data, drawn by Pele.tsx) ----------------
export type Hud = {
  counter?: { label: string; v: string; pop: number; col?: string };
  tag?: { s: string; sub?: string; pop: number };
  big?: { v: string; sub?: string; pop: number; col?: string };
  vs?: { title: string; a: { n: string; v: string; win: boolean }; b: { n: string; v: string; win: boolean }; pop: number };
  headline?: { pop: number };
  phone?: { pop: number; type: number; goals: number; big: number };
  read?: { s: string; pop: number; plus: number };
  checks?: { k: number[]; pop: number };
  cert?: { pop: number; g: number; m: number };
  denied?: { pop: number };
};
const sinceP = (t: number, t0: number) => clamp01((t - t0) / 0.25);
const n700 = (t: number) => (t < EV.g700 ? "699" : "700");
const n758 = (t: number) => (t < EV.g757 ? "756" : t < EV.g758 ? "757" : "758");
export const hudAt = (f: number): Hud => {
  const t = f / FPS, id = shotAt(f).id, h: Hud = {};
  if (id === 3 && t > EV.kyiv - 0.25) h.tag = { s: "KYIV", sub: "14 OCTOBER 2019", pop: sinceP(t, EV.kyiv - 0.25) };
  if (id === 4 || id === 5) h.counter = { label: "RONALDO · CAREER GOALS", v: n700(t), pop: id === 4 ? sinceP(t, 10.4) : t < EV.n700 ? 1 : sinceP(t, EV.n700 - 0.1) };
  if (id === 5 && t > EV.n700 - 0.15 && t < EV.still - 0.1) h.big = { v: "700", sub: "CAREER GOALS", pop: sinceP(t, EV.n700 - 0.15) };
  if (id === 5 && t > EV.lose21 - 0.2) h.tag = { s: "UKR 2–1 POR", sub: "PORTUGAL STILL LOSE", pop: sinceP(t, EV.lose21 - 0.2) };
  if (id === 6 && t > EV.jan - 0.2) h.tag = { s: "JANUARY 2021", sub: "vs UDINESE", pop: sinceP(t, EV.jan - 0.2) };
  if (id === 6 || id === 7) h.counter = { label: "RONALDO · CAREER GOALS", v: n758(t), pop: t < EV.g757 ? sinceP(t, 18.0) : t < EV.g758 ? sinceP(t, EV.g757) : sinceP(t, EV.g758) };
  if (id === 8) h.big = { v: "758", sub: "CAREER GOALS", pop: sinceP(t, 23.15) };
  if (id === 9 && t > 25.3) h.vs = { title: "OFFICIAL GOALS", a: { n: "PELÉ", v: "757", win: false }, b: { n: "RONALDO", v: t > EV.p757 - 0.2 ? "758" : "?", win: t > EV.short - 0.2 }, pop: sinceP(t, 25.3) };
  if (id === 10 && t > EV.head - 0.2) h.headline = { pop: sinceP(t, EV.head - 0.2) };
  if (id === 11 && t > EV.profile - 0.3) h.phone = { pop: sinceP(t, EV.profile - 0.3), type: 0, goals: 0, big: 0 };
  if (id === 12) h.phone = { pop: 1, type: clamp01((t - EV.leading) / 1.5), goals: sinceP(t, EV.b1283 - 0.1), big: sinceP(t, EV.b1283 + 0.6) };
  if (id === 13 && t > EV.r1000 - 0.15) {
    const s = t < EV.r1200 ? "1,000…" : t < EV.r83 ? "1,200…" : "1,283?!";
    h.read = { s, pop: sinceP(t, t < EV.r1200 ? EV.r1000 - 0.15 : t < EV.r83 ? EV.r1200 : EV.r83), plus: t > EV.over500 - 0.2 ? sinceP(t, EV.over500 - 0.2) : 0 };
  }
  if (id === 14 && t < EV.friendlies - 0.3) h.tag = { s: "WHO'S RIGHT?", pop: sinceP(t, 49.3) };
  if (id === 14 && t > EV.friendlies - 0.3) h.checks = { k: [sinceP(t, EV.friendlies - 0.1), sinceP(t, EV.exhib - 0.1)], pop: sinceP(t, EV.friendlies - 0.3) };
  if (id === 15) h.cert = { pop: sinceP(t, 53.45), g: sinceP(t, EV.g1279 - 0.1), m: sinceP(t, EV.g1363 - 0.1) };
  if (id === 16) {
    const all = t > EV.everything - 0.25;
    h.vs = all ? { title: "COUNT EVERYTHING", a: { n: "PELÉ", v: "1,283", win: true }, b: { n: "RONALDO", v: "758", win: false }, pop: sinceP(t, EV.everything - 0.25) }
      : { title: "OFFICIAL MATCHES ONLY", a: { n: "PELÉ", v: "757", win: false }, b: { n: "RONALDO", v: "758", win: t > EV.ahead - 0.3 }, pop: sinceP(t, 62.0) };
  }
  if (id === 17 && t > EV.denied - 0.2) h.denied = { pop: sinceP(t, EV.denied - 0.2) };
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
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * (f - f0));
const dolly = (pl: PlaceName, pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => {
  const p = off(pl, pos), l = off(pl, look);
  return { pos: [l[0] + (p[0] - l[0]) * k, l[1] + (p[1] - l[1]) * k, l[2] + (p[2] - l[2]) * k], look: l, ...rest };
};
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** where Ronaldo celebrates in the hook (and the loop) */
export const HOOK: V3 = [6.0, 0, -31.0];
/** the fans in the north stand (seats hidden in the crowd for them): i = 0..8 */
export const FAN = (i: number): V3 => { const d = 0.6 + (i % 3) * 1.15; return [-4.2 + i * 1.05 + (i % 3) * 0.3, treadAt(d), PITCH.hl + STAND.gap + d]; };
const treadAt = (d: number) => STAND.y0 + ((Math.max(0, Math.min(NROW - 1, Math.floor(d / RD))) + 1) * STAND.rise) / NROW;
const HOOKCAM = (f: number, f0: number) => dolly(S, [HOOK[0] + 1.6, 1.05, HOOK[2] + 5.6], [HOOK[0] - 0.1, 1.75, HOOK[2] - 0.6], pushK(f, f0, 0.0035), { fov: 40, roll: 0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => HOOKCAM(f, 0) }],
  // 2: pull out to a two-shot; Pelé stands on his left
  2: [{ f: F(3.62), s: (f) => dolly(S, [HOOK[0] + 0.4, 1.4, HOOK[2] + 6.8], [HOOK[0] - 0.9, 1.45, HOOK[2] - 0.3], pushK(f, F(3.62), 0.002), { fov: 40 }) }],
  // 3: Kyiv: a high wide crane from the pitch up to the scoreboard
  3: [
    { f: F(5.7), s: (f) => dolly(S, [26, 9, -10], [0, 18, 70], pushK(f, F(5.7), 0.0012), { fov: 46 }) },
    { f: F(7.2), dur: 75, s: (f) => dolly(S, [10, 20, 30], [0, 30, 76], pushK(f, F(7.2), 0.001), { fov: 40 }) },
  ],
  // 4: behind Ronaldo for the penalty, the keeper on his line
  4: [{ f: F(10.3), s: (f) => dolly(S, [0.6, 1.8, -27.0], [0.25, 1.0, -52.4], pushK(f, F(10.3), 0.0016), { fov: 38 }) }],
  // 5: in front of him, the goal behind
  5: [{ f: F(13.3), s: (f) => dolly(S, [0.9, 1.3, -38.6], [-0.9, 1.4, -44.6], pushK(f, F(13.3), 0.0016), { fov: 40 }) }],
  // 6: Turin: tracking beside him down the right, then over his shoulder at the strike
  6: [{ f: F(17.6), s: (f) => { const r = RUN6(Math.min(f / FPS, EV.s1)); return { pos: [r[0] + 6.5, 1.6, r[2] + 4.2], look: lerp3([r[0] - 0.4, 1.0, r[2] - 1.0], [-0.5, 1.0, -46], 0.6 * clamp01((f / FPS - 20.3) / 1.0)), fov: 44 }; } }],
  // 7: behind the goal, through the net
  7: [{ f: F(21.3), s: (f) => dolly(S, [7.5, 1.8, -30.0], [0.8, 1.2, -53.0], pushK(f, F(21.3), 0.0016), { fov: 44 }) }],
  // 8: low in front for the leap
  8: [{ f: F(23.1), s: (f) => dolly(S, [6.8, 0.75, -34.0], [6.0, 1.7, -40.0], pushK(f, F(23.1), 0.002), { fov: 42 }) }],
  // 9-10, 14-17: the studio (Pelé on the plinth)
  9: [{ f: F(25.2), s: (f) => dolly(ST, [1.1, 1.6, 7.0], [0.85, 1.75, 0], pushK(f, F(25.2), 0.0016), { fov: 44 }) }],
  10: [{ f: F(29.7), s: (f) => dolly(ST, [-1.2, 1.1, 5.8], [-0.4, 1.95, 0], pushK(f, F(29.7), 0.002), { fov: 46, roll: -0.03 }) }],
  // 11-13: the north stand
  11: [{ f: F(33.8), s: (f) => dolly(S, [1.5, 3.0, 50.5], [0.0, 4.2, 61.5], pushK(f, F(33.8), 0.0016), { fov: 42 }) }],
  12: [{ f: F(37.1), s: (f) => dolly(S, [-1.0, 3.6, 54.5], [0.2, 4.0, 61.5], pushK(f, F(37.1), 0.0012), { fov: 40 }) }],
  13: [
    { f: F(42.2), s: (f) => { const p = FAN(4); return dolly(S, [p[0] + 0.8, p[1] + 1.55, p[2] - 3.3], [p[0], p[1] + 1.55, p[2]], pushK(f, F(42.2), 0.0016), { fov: 40 }); } },
    { f: F(46.7), dur: 8, s: (f) => { const p = FAN(4); return dolly(S, [p[0] + 0.3, p[1] + 1.6, p[2] - 4.6], [p[0] + 0.55, p[1] + 1.45, p[2]], pushK(f, F(46.7), 0.001), { fov: 40, roll: 0.03 }); } },
  ],
  14: [{ f: F(49.2), s: (f) => dolly(ST, [-0.4, 1.7, 5.6], [0, 1.55, 0], pushK(f, F(49.2), 0.0018), { fov: 40 }) }],
  15: [{ f: F(53.3), s: (f) => { const u = (f - F(53.3)) / (F(61.9) - F(53.3)), a = -0.35 + 0.5 * u; return { pos: off(ST, [Math.sin(a) * 6.2, 1.5, Math.cos(a) * 6.2]), look: off(ST, [0, 1.6, 0]), fov: 38 }; } }],
  16: [{ f: F(61.9), s: (f) => dolly(ST, [0.9, 1.45, 7.4], [0.9, 1.35, 0], pushK(f, F(61.9), 0.0008), { fov: 40 }) }],
  17: [{ f: F(68.55), s: (f) => dolly(ST, [0.5, 1.6, 4.6], [0, 1.7, 0], pushK(f, F(68.55), 0.002), { fov: 40 }) }],
  // 18: the loop: ends exactly where shot 1 begins
  18: [{ f: F(72.0), s: (f) => HOOKCAM(f, TOTAL) }],
};

// impact kicks: image offset flips sign every frame, decays to 0 in 7 f
const KICKS: [number, number][] = [[EV.pen, 0.7], [EV.g700, 0.5], [EV.s1, 0.5], [EV.s2 + 0.35, 0.9]];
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
const DOF_ON: Record<number, number> = { 1: 2.5, 2: 2.5, 5: 2.5, 8: 2.5, 9: 2, 10: 2, 13: 3, 14: 2, 16: 1.5, 17: 2.5, 18: 2.5 };
export const dofAt = (f: number) => ({ cInf: DOF_ON[shotAt(f).id] ?? 0, focus: undefined as undefined | ((f: number) => V3) });
export { off as placeOff };
