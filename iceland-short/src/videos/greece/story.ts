// Timeline of "Greece 2004": shots timed to the voice (greece-short/voice/words.json), story events, ball flights,
// scoreboard states and the camera grammar of the reference study (push-ins on every hold, smootherstep glides,
// cuts on big reframes, 7-frame flip kicks on impacts). Same world as the Iceland short (stadium + press room).
export const FPS = 30;
export const TOTAL = 2280;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

export type PlaceName = "stadium" | "village" | "clinic" | "stage" | "press";
export const ORIGIN: Record<PlaceName, V3> = {
  stadium: [0, 0, 0], village: [2000, 0, 0], clinic: [-2000, 0, 0], stage: [0, 0, -2000], press: [-2000, 0, 400],
};
const off = (p: PlaceName, v: V3): V3 => [v[0] + ORIGIN[p][0], v[1] + ORIGIN[p][1], v[2] + ORIGIN[p][2]];

export const PITCH = { hw: 34, hl: 52.5 };
export const GOAL = { hw: 3.66, h: 2.44, d: 2.0 };
export const STAND = { gap: 7.5, y0: 1.2, run: 26, rise: 16.8 };
export const standY = (d: number) => STAND.y0 + clamp01(d / STAND.run) * STAND.rise;
export const SCOREBOARD: V3 = [0, 31, 76];
export const BOOTH: V3 = [-70.5, 19.2, 0];
export const SCREEN: V3 = [2000, 0, -17];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: PlaceName; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 222, light: "golden", place: "stadium", sunAz: 125, sunEl: 20 },  // champions of Europe (the trophy)
  { id: 2, a: 222, b: 262, light: "day", place: "stadium", sunAz: 140 },               // this is Greece: the line-up
  { id: 3, a: 262, b: 425, light: "day", place: "stadium", sunAz: 140 },               // never won a match
  { id: 4, a: 425, b: 548, light: "night", place: "press", sunAz: 30, sunEl: 40 },     // the bookmaker: 150 to 1
  { id: 5, a: 548, b: 675, light: "day", place: "stadium", sunAz: 60 },                // the coach and his plan
  { id: 6, a: 675, b: 742, light: "day", place: "stadium", sunAz: 140 },               // defend together, never panic
  { id: 7, a: 742, b: 788, light: "day", place: "stadium", sunAz: 120 },               // strike from set pieces
  { id: 8, a: 788, b: 988, light: "day", place: "stadium", sunAz: 140 },               // game one: Portugal, 2-1
  { id: 9, a: 988, b: 1062, light: "day", place: "stadium", sunAz: 140 },              // scraped through on goals scored
  { id: 10, a: 1062, b: 1190, light: "day", place: "stadium", sunAz: 150, sunEl: 30 }, // France, the champions
  { id: 11, a: 1190, b: 1248, light: "day", place: "stadium", sunAz: 140 },            // 1-0
  { id: 12, a: 1248, b: 1382, light: "day", place: "stadium", sunAz: 120 },            // the Czech attack meets the wall
  { id: 13, a: 1382, b: 1478, light: "day", place: "stadium", sunAz: 120 },            // header in extra time
  { id: 14, a: 1478, b: 1550, light: "golden", place: "stadium", sunAz: 130, sunEl: 18 }, // the final: Portugal again
  { id: 15, a: 1550, b: 1618, light: "golden", place: "stadium", sunAz: 150, sunEl: 18 }, // Lisbon, their own fans
  { id: 16, a: 1618, b: 1668, light: "golden", place: "stadium", sunAz: 130, sunEl: 18 }, // 57 minutes
  { id: 17, a: 1668, b: 1778, light: "golden", place: "stadium", sunAz: 120, sunEl: 18 }, // corner, he rises, 1-0
  { id: 18, a: 1778, b: 1892, light: "golden", place: "stadium", sunAz: 120, sunEl: 18 }, // Portugal throw everything
  { id: 19, a: 1892, b: 1942, light: "golden", place: "stadium", sunAz: 60, sunEl: 18 },  // the final whistle
  { id: 20, a: 1942, b: 2048, light: "golden", place: "stadium", sunAz: 130, sunEl: 18 }, // champions of Europe
  { id: 21, a: 2048, b: 2142, light: "golden", place: "stadium", sunAz: 130, sunEl: 18 }, // no superstars, each other
  { id: 22, a: 2142, b: TOTAL, light: "golden", place: "stadium", sunAz: 130, sunEl: 18 }, // the greatest upset
];
export const XFADE: Record<number, number> = { 4: 8, 5: 8, 14: 8, 22: 8 };
export const FLASH_AT = 222;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story events (seconds, from the word timings; reactions lead their word by 0-3 frames) ----------------
export const T_ = (f: number) => f / FPS;
export const EV = {
  champions: 5.62,     // "champions of Europe": the trophy goes up
  neverWon: 12.75,     // "They never won a match"
  odds: 16.38,         // "150": the card pops
  defend: 22.72,       // "Defend together": the wall closes
  panic: 23.85,        // "Never panic": cool faces
  setPiece: 24.8,      // "strike from set pieces": corner delivered
  ronaldo: 29.1,       // "young Cristiano Ronaldo": sparkle
  twoOne: 31.5,        // "two goals to one"
  scored: 34.4,        // "goals scored": relief
  stars: 38.4,         // "Zidane and Henry"
  oneNilFra: 40.5,     // "one nil"
  header: 47.55,       // "a header": ball meets the head
  extraTime: 47.9,     // cut to the board with 105
  again: 50.9,         // "Again": deadpan
  ownFans: 52.9,       // "their own fans"
  corner: 55.6,        // "A corner": delivered
  rises: 57.6,         // "rises"
  finalGoal: 58.1,     // ball in the net ("One nil")
  budge: 61.8,         // "didn't budge": the ball bounces off the wall
  whistle: 63.55,      // "whistle"
  champs2: 66.65,      // "champions of Europe"
  eachOther: 70.6,     // "each other"
  upset: 73.9,         // "upset": fireworks
};

// ---------------- ball flights: [t, x, y, z] keys (stadium), linear between keys with a loft on the first leg ----------------
export type BallKey = [number, number, number, number];
export const BALLS: Record<number, BallKey[]> = {
  7: [[24.75, 6.5, 3.6, 46.4], [25.3, 0.55, 2.45, 46.6], [25.65, -1.2, 1.5, 53.2], [26.0, -1.3, 0.17, 53.6], [27, -1.3, 0.17, 53.6]],
  13: [[46.95, 6.5, 3.6, 46.4], [47.55, 0.55, 2.45, 46.6], [47.85, -1.6, 1.3, 53.2], [48.3, -1.6, 0.17, 53.6], [49, -1.6, 0.17, 53.6]],
  17: [[56.9, 6.5, 3.8, 46.2], [57.75, 0.55, 2.55, 46.6], [58.1, 1.5, 1.6, 53.2], [58.5, 1.5, 0.17, 53.6], [60, 1.5, 0.17, 53.6]],
  18: [[60.9, -1.0, 0.17, 38.0], [61.75, 0.2, 1.2, 46.4], [62.4, -2.0, 2.6, 41.0], [62.9, -3.0, 0.17, 38.5], [64, -3.5, 0.17, 37.5]],
};
export const ballAt = (id: number, t: number): { p: V3; spin: number } | null => {
  const K = BALLS[id];
  if (!K) return null;
  if (t <= K[0][0]) return { p: [K[0][1], K[0][2], K[0][3]], spin: 0 };
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) {
    const a = K[i - 1], b = K[i], u = (t - a[0]) / (b[0] - a[0]);
    const arc = i === 1 ? 2.2 * u * (1 - u) : i === 3 && id === 18 ? 1.2 * u * (1 - u) : 0;
    return { p: [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + arc, a[3] + (b[3] - a[3]) * u], spin: (t - K[0][0]) * 14 };
  }
  const e = K[K.length - 1];
  return { p: [e[1], e[2], e[3]], spin: (e[0] - K[0][0]) * 14 };
};
/** back-net bulge after the ball arrives (the second key is the head, the third the net) */
export const netHit = (id: number, t: number) => {
  const K = BALLS[id];
  if (!K || id === 18) return { s: 0, k: 0, x: 0 };
  const th = K[2][0], u = t - th;
  return { s: Math.sign(K[2][3]), k: u < 0 ? 0 : Math.exp(-u * 3.2) * Math.cos(u * 14) * 0.7 + (u < 0.12 ? (u / 0.12) * 0.3 : 0.3 * Math.exp(-u * 2)), x: K[2][1] };
};

export type Board = { a: string; b: string; sa: number; sb: number; prev?: [number, number]; at?: number; clock?: number };
export const boardAt = (id: number, t: number): Board | null => {
  void t;
  switch (id) {
    case 3: return { a: "GRE", b: "NEU", sa: 0, sb: 2 };
    case 8: return { a: "GRE", b: "POR", sa: 2, sb: 1, prev: [0, 0], at: EV.twoOne };
    case 11: return { a: "GRE", b: "FRA", sa: 1, sb: 0, prev: [0, 0], at: EV.oneNilFra };
    case 13: return { a: "GRE", b: "CZE", sa: 1, sb: 0, clock: 105 };
    case 16: return { a: "GRE", b: "POR", sa: 0, sb: 0, clock: 57 };
    case 9: case 12: return { a: "GRE", b: id === 9 ? "ESP" : "CZE", sa: id === 9 ? 1 : 0, sb: id === 9 ? 1 : 0 };
    default: return { a: "GRE", b: "POR", sa: id >= 17 ? 1 : 0, sb: 0 };
  }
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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pl: PlaceName, pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => {
  const p = off(pl, pos), l = off(pl, look);
  return { pos: [l[0] + (p[0] - l[0]) * k, l[1] + (p[1] - l[1]) * k, l[2] + (p[2] - l[2]) * k], look: l, ...rest };
};
const zoom = (pl: PlaceName, pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: off(pl, pos), look: off(pl, look), fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const F = (t: number) => Math.round(t * FPS);
const S = "stadium", PR = "press";
/** the scoreboard framing from the pitch (players at z ~45.6 in the bottom of the frame) */
const BOARD = (f0: number, side = 1, roll = 0) => (f: number) => zoom(S, [1.3 * side, 1.5, 39.4], [0, 10, 70], 56, pushK(f, f0, 0.0016), { roll });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly(S, [3.4, 1.2, 37.6], [0, 1.9, 46.5], pushK(f, 0, 0.0018), { fov: 44, roll: -0.02 }) },
    { f: F(EV.champions) - 12, dur: 26, s: (f) => dolly(S, [1.6, 1.0, 41.2], [0, 2.4, 46.5], pushK(f, 160, 0.002, 0.005, 30), { fov: 40, roll: 0.035 }) },
  ],
  2: [{ f: 220, s: (f) => dolly(S, [1.2, 1.6, 40.0], [0, 1.6, 46.5], pushK(f, 220, 0.004), { fov: 40 }) }],
  3: [
    { f: 260, s: BOARD(260) },
    { f: F(EV.neverWon) - 8, dur: 22, s: (f) => zoom(S, [0.9, 1.6, 39.8], [0, 10.5, 70], 54, pushK(f, 375, 0.0016), { roll: -0.03 }) },
  ],
  4: [
    { f: 421, s: (f) => dolly(PR, [0.5, 1.45, 3.9], [0, 1.3, -1.0], pushK(f, 421, 0.0022), { fov: 40 }) },
    { f: F(EV.odds) - 8, dur: 20, s: (f) => dolly(PR, [0.1, 1.35, 3.0], [0, 1.25, -0.8], pushK(f, 485, 0.002), { fov: 40, roll: 0.035 }) },
  ],
  5: [
    { f: 544, s: (f) => dolly(S, [-31.6, 1.55, -4.2], [-37.0, 1.5, -2.6], pushK(f, 544, 0.0022), { fov: 40 }) },
    { f: 630, dur: 26, s: (f) => dolly(S, [-33.6, 1.5, -3.6], [-37.0, 1.4, -2.4], pushK(f, 630, 0.002), { fov: 40, roll: -0.03 }) },
  ],
  6: [
    { f: 675, s: (f) => dolly(S, [1.4, 1.5, -36.0], [0, 1.4, -44.5], pushK(f, 675, 0.0025), { fov: 42 }) },
    { f: F(EV.panic) - 8, dur: 20, s: (f) => dolly(S, [0.6, 1.55, -38.6], [0, 1.6, -44.5], pushK(f, 708, 0.002), { fov: 40, roll: 0.035 }) },
  ],
  7: [{ f: 742, s: (f) => dolly(S, [5.8, 1.6, 41.6], [-0.2, 1.8, 49.5], pushK(f, 742, 0.0025), { fov: 46, roll: -0.03 }) }],
  8: [
    { f: 788, s: BOARD(788, -1) },
    { f: F(EV.ronaldo) - 10, dur: 22, s: (f) => dolly(S, [0.9, 1.6, 41.4], [0.6, 1.7, 46.0], pushK(f, 863, 0.002), { fov: 40, roll: 0.03 }) },
    { f: F(EV.twoOne) - 4, cut: true, s: BOARD(940, 1, 0.03) },
  ],
  9: [{ f: 988, s: (f) => dolly(S, [1.6, 1.5, 40.6], [0, 1.7, 46.4], pushK(f, 988, 0.0028), { fov: 40 }) }],
  10: [
    { f: 1058, s: (f) => dolly(S, [1.2, 1.35, -7.5], [0, 1.65, 4.0], pushK(f, 1058, 0.0022), { fov: 42 }) },
    { f: F(EV.stars) - 10, dur: 22, s: (f) => dolly(S, [0.4, 1.15, -5.6], [0, 1.9, 4.0], pushK(f, 1142, 0.002), { fov: 40, roll: -0.035 }) },
  ],
  11: [{ f: 1190, s: BOARD(1190, 1, -0.02) }],
  12: [
    { f: 1248, s: (f) => dolly(S, [0.2, 2.9, 52.6], [0, 0.9, 36.0], pushK(f, 1248, 0.002), { fov: 44 }) },
    { f: 1320, dur: 30, s: (f) => dolly(S, [0.1, 2.7, 51.4], [0, 1.0, 38.0], pushK(f, 1320, 0.002), { fov: 42, roll: 0.03 }) },
  ],
  13: [
    { f: 1382, s: (f) => dolly(S, [5.8, 1.6, 41.6], [-0.2, 1.8, 49.5], pushK(f, 1382, 0.002), { fov: 46, roll: 0.03 }) },
    { f: F(EV.extraTime), cut: true, s: BOARD(1437, -1, -0.03) },
  ],
  14: [
    { f: 1474, s: BOARD(1474) },
    { f: F(EV.again) - 8, dur: 20, s: (f) => dolly(S, [-0.4, 1.6, 41.6], [-0.9, 1.7, 46.0], pushK(f, 1520, 0.002), { fov: 40, roll: -0.035 }) },
  ],
  15: [
    { f: 1550, s: (f) => dolly(S, [1.4, 2.0, 52.2], [0, 4.6, 64.0], pushK(f, 1550, 0.002), { fov: 46 }) },
    { f: F(EV.ownFans) - 10, dur: 24, s: (f) => dolly(S, [0.6, 2.6, 54.6], [0, 5.4, 64.0], pushK(f, 1580, 0.0025), { fov: 44, roll: 0.03 }) },
  ],
  16: [{ f: 1618, s: (f) => zoom(S, [1.2, 1.5, 39.4], [0, 12, 70], 50, pushK(f, 1618, 0.003, 0.006, 30)) }],
  17: [
    { f: 1668, s: (f) => dolly(S, [5.8, 1.5, 41.2], [-0.2, 1.9, 49.5], pushK(f, 1668, 0.002), { fov: 46 }) },
    { f: F(EV.rises) - 10, dur: 20, s: (f) => dolly(S, [5.0, 1.6, 42.2], [0.4, 2.0, 48.0], pushK(f, 1718, 0.003, 0.006, 30), { fov: 44, roll: 0.04 }) },
  ],
  18: [
    { f: 1778, s: (f) => dolly(S, [0.2, 2.9, 52.6], [0, 0.9, 36.0], pushK(f, 1778, 0.002), { fov: 44 }) },
    { f: F(EV.budge) - 10, dur: 20, s: (f) => dolly(S, [0.1, 2.6, 51.2], [0, 1.1, 40.0], pushK(f, 1845, 0.002), { fov: 42, roll: -0.035 }) },
  ],
  19: [{ f: 1892, s: (f) => dolly(S, [1.2, 1.4, 4.2], [0, 1.75, -0.2], pushK(f, 1892, 0.003, 0.007, 30), { fov: 40, roll: 0.03 }) }],
  20: [
    { f: 1942, s: (f) => dolly(S, [2.6, 1.5, 38.8], [0, 2.0, 47.5], pushK(f, 1942, 0.0022), { fov: 42 }) },
    { f: F(EV.champs2) - 10, dur: 22, s: (f) => dolly(S, [1.6, 1.2, 41.0], [0, 2.4, 47.5], pushK(f, 1990, 0.002), { fov: 40, roll: 0.04 }) },
  ],
  21: [
    { f: 2048, s: (f) => dolly(S, [0.6, 1.6, 41.8], [0, 1.6, 46.6], pushK(f, 2048, 0.0025), { fov: 40 }) },
    { f: F(EV.eachOther) - 10, dur: 22, s: (f) => dolly(S, [0.3, 1.55, 43.0], [0, 1.6, 46.6], pushK(f, 2110, 0.002), { fov: 40, roll: -0.03 }) },
  ],
  22: [
    { f: 2138, s: (f) => dolly(S, [2.6, 1.6, 40.4], [0, 1.9, 46.6], pushK(f, 2138, 0.002), { fov: 42 }) },
    { f: F(EV.upset) - 30, dur: 70, s: (f) => dolly(S, [18, 22, 18], [0, 1.5, 46], pushK(f, 2190, 0.0012), { fov: 46 }) },
  ],
};
void zoom;

const KICKS: [number, number][] = [
  [EV.champions, 0.6], [EV.odds, 0.4], [EV.twoOne, 0.6], [EV.oneNilFra, 0.6], [EV.header + 0.3, 1.0], [EV.finalGoal, 1.4],
  [EV.budge, 0.6], [EV.whistle, 0.5], [EV.champs2, 0.9], [EV.upset, 0.5],
];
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

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const P = (pl: PlaceName, v: V3) => () => off(pl, v);
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: P(S, [0, 1.8, 46.4]) },
  { f: 222, cInf: 10, focus: P(S, [0, 1.6, 46.5]) },
  { f: 262, cInf: 0 },
  { f: 425, cInf: 12 },
  { f: 548, cInf: 12 },
  { f: 675, cInf: 10, focus: P(S, [0, 1.5, -44.5]) },
  { f: 742, cInf: 0 },
  { f: 788, cInf: 0 },
  { f: F(EV.ronaldo) - 10, dur: 22, cInf: 11, focus: P(S, [0.8, 1.7, 45.8]) },
  { f: F(EV.twoOne) - 4, cInf: 0 },
  { f: 988, cInf: 11, focus: P(S, [0, 1.6, 46.2]) },
  { f: 1062, cInf: 12, focus: P(S, [0, 1.7, 3.0]) },
  { f: 1190, cInf: 0 },
  { f: 1248, cInf: 7, focus: P(S, [0, 1.4, 44.0]) },
  { f: 1382, cInf: 0 },
  { f: 1478, cInf: 0 },
  { f: F(EV.again) - 8, dur: 20, cInf: 11, focus: P(S, [-0.9, 1.7, 45.8]) },
  { f: 1550, cInf: 9, focus: P(S, [0, 3.8, 61.6]) },
  { f: 1618, cInf: 0 },
  { f: 1778, cInf: 7, focus: P(S, [0, 1.4, 44.0]) },
  { f: 1892, cInf: 12 },
  { f: 1942, cInf: 11, focus: P(S, [0, 1.6, 46.2]) },
  { f: 2048, cInf: 11, focus: P(S, [0, 1.6, 46.4]) },
  { f: 2142, cInf: 9, focus: P(S, [0, 1.6, 46.4]) },
  { f: F(EV.upset) - 30, dur: 40, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { off as placeOff };
