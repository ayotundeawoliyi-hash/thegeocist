// Timeline of "Yahoo said no": shots timed to Michael's narration (yahoo-short/voice/words.json), the places in the
// city (HQ plaza, Google, the exchange, GeoCities, Tumblr, the avenue), the college campus, the suburb garage and the
// boardroom, plus every camera.
export const FPS = 30;
export const TOTAL = 4130; // 137.7 s
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const F = (t: number) => Math.round(t * FPS);

// ---------------- places (world coordinates) ----------------
export const HQ: V3 = [0, 0, -14];          // HQ group origin (front face at z = -9)
export const HQ_DOOR: V3 = [-3, 0, -5.4];    // the atrium door
export const GOOG: V3 = [48, 0, -16];
export const EXCH: V3 = [84, 0, -14];
export const BILL: V3 = [77, 0, -0.5];
export const GEO: V3 = [-48, 0, -14];
export const TUMB: V3 = [-84, 0, -12];
export const GANTRY: V3 = [-10, 0, 15];
export const DORM: V3 = [0, 0, 160];
export const GARAGE: V3 = [140, 0, 160];
export const ROOM: V3 = [0, 0, -400];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---------------- shots ----------------
export type Light = "day" | "dusk" | "golden" | "night" | "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; focus: V3; R: number };
const S = (id: number, a: number, b: number, light: Light, focus: V3, R = 16): ShotDef => ({ id, a: F(a), b: F(b), light, focus, R });
export const SHOTS: ShotDef[] = [
  S(1, 0, 1.25, "dusk", [0, 0, -6], 60),                  // aerial: the city, Yahoo HQ in the middle
  S(2, 1.25, 7.0, "dusk", [0, 0, 0]),                      // the suitors line up: Google + Facebook for sale, Microsoft's cheque
  S(3, 7.0, 9.1, "dusk", [0, 0, 0]),                       // it said no to all three
  S(4, 9.1, 13.2, "dusk", [0, 0, -4], 26),                 // 1998: Yahoo was the internet (crowd, crane up to the roof letters)
  S(5, 13.2, 18.4, "dusk", [0, 0, -2]),                    // everyone wanted a deal: the queue at the door
  S(6, 18.4, 23.5, "dusk", add(BILL, [0, 0, 3])),          // the billboard: how much did Yahoo say no to?
  S(7, 23.5, 26.65, "night", add(GARAGE, [3.6, 0, 2]), 14), // two students, a tiny search engine (the garage)
  S(8, 26.65, 29.75, "dusk", [0, 0, -2]),                  // they offer it for one million dollars
  S(9, 29.75, 31.45, "dusk", [0, 0, -2]),                  // Yahoo said no
  S(10, 31.45, 36.55, "dusk", [6, 0, 2]),                  // it worked too well: people found what they wanted and left
  S(11, 36.55, 38.5, "dusk", add(GOOG, [0, 0, 8]), 30),    // that search engine was Google
  S(12, 38.5, 45.05, "dusk", add(GEO, [0, 0, 10]), 20),    // GeoCities: 3.6 billion ... shut it down
  S(13, 45.05, 50.3, "dusk", add(GOOG, [0, 0, 12])),       // four years later: now five billion
  S(14, 50.3, 52.5, "dusk", add(GOOG, [0, 0, 12])),        // said no again. Too expensive
  S(15, 52.5, 58.75, "night", add(DORM, [0, 0, 9])),        // 2006: one billion for a college website
  S(16, 58.75, 60.4, "night", add(EXCH, [0, 0, 4]), 22),    // Yahoo's stock dropped
  S(17, 60.4, 67.3, "night", add(DORM, [0, 0, 9])),         // lowered the offer ... the founder walked away
  S(18, 67.3, 68.2, "night", add(DORM, [0, 0, 9])),         // Crazy.
  S(19, 68.2, 72.95, "dusk", [0, 0, -2]),                  // 2008: Microsoft knocked with 44 billion
  S(20, 72.95, 76.1, "night", add(EXCH, [0, 0, 4]), 22),    // way more than Yahoo was worth
  S(21, 76.1, 78.6, "room", add(ROOM, [0, 0, -2]), 8),    // the board said it was too low
  S(22, 78.6, 80.3, "dusk", [0, 0, -2]),                   // Microsoft raised the offer
  S(23, 80.3, 84.2, "dusk", [0, 0, -1]),                   // Yahoo wanted more, so Microsoft left
  S(24, 84.2, 88.45, "golden", add(GANTRY, [10, 0, 0]), 30), // why? the endowment effect (sign over the avenue)
  S(25, 88.45, 92.0, "golden", [0, 0, 2]),                // we value what we own
  S(26, 92.0, 97.7, "golden", [0, 0, 2]),                 // Google looked cheap, Yahoo looked priceless
  S(27, 97.7, 99.8, "dusk", [0, 0, 1]),                    // all downhill
  S(28, 99.8, 105.2, "dusk", add(TUMB, [0, 0, 9])),        // Tumblr: 1.1 billion ... sold for 3 million
  S(29, 105.2, 110.8, "night", [0, 0, -3], 22),           // hackers broke in: 3 billion accounts
  S(30, 110.8, 117.2, "dusk", [0, 0, -3], 26),             // 2017: sold to Verizon
  S(31, 117.2, 122.7, "dusk", [0, 0, -3], 26),             // the 350 million discount
  S(32, 122.7, 125.55, "dusk", [0, 0, 0]),                 // a discount on itself
  S(33, 125.55, 129.9, "golden", [0, 0, 0]),              // so Yahoo was right ... the wrong price
  S(34, 129.9, 132.0, "golden", [0, 0, 0]),               // off by about 40 billion
  S(35, 132.0, 137.7, "golden", [0, 0, -20], 90),         // which giant today is about to pull a Yahoo?
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// ---------------- story beats (seconds, from words.json) ----------------
export const EV = {
  google: 1.32, facebook: 2.06, microsoft: 3.92, b44: 4.86, no3: 7.64, y1998: 10.18, internet: 12.22, visited: 14.26, everyone: 16.5,
  howmuch: 18.72, sell: 21.52, students: 24.46, offered: 27.04, m1: 28.3, saidno: 30.26, worked: 32.78, found: 34.46, left: 35.82,
  wasGoogle: 37.82, spent: 39.44, b36: 39.74, geocities: 42.1, shut: 43.94, years: 45.14, back: 46.66, b5: 49.06, again: 51.06, tooExp: 52.0,
  y2006: 53.5, b1: 55.54, facebook2: 57.76, stock: 59.6, lowered: 60.68, founder: 63.44, walked: 63.9, rejected: 65.14, kid: 66.4, crazy: 67.42,
  y2008: 68.64, knocked: 70.16, b44b: 70.9, way: 73.06, worth: 74.38, board: 76.78, low: 77.78, raised: 79.32, more: 81.86, msLeft: 82.78,
  why: 84.46, endow: 87.16, value: 89.14, own: 89.94, dont: 91.26, cheap: 92.72, priceless: 95.44, was: 96.92, downhill: 98.84,
  tumblr: 102.22, b11: 100.56, sold3: 103.56, m3: 104.5, hackers: 106.58, broken: 107.32, all3: 108.82, accounts: 109.92,
  y2017: 111.0, finallySold: 113.14, verizon: 114.34, b45: 115.5, hack: 118.06, d350: 119.62, discount: 121.18, itself: 124.78,
  right: 126.46, b44c: 127.32, wrong: 128.8, off: 130.28, b40: 131.12, question: 133.04, giant: 134.56, pull: 136.06,
};

// ---------------- camera ----------------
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
/** camera that creeps toward its target from t0 (push-in: always moving, never a frozen frame) */
const P = (pos: V3, look: V3, fov: number, t0: number, rate = 0.0025, roll = 0) => (f: number): Shot => {
  const k = Math.exp(-rate * Math.max(0, f - F(t0)));
  return { pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, fov, roll };
};
/** a slow sideways truck from a to b over [t0, t1] */
const T = (a: V3, b: V3, la: V3, lb: V3, fov: number, t0: number, t1: number) => (f: number): Shot => {
  const u = smooth((f / FPS - t0) / (t1 - t0));
  return { pos: a.map((v, i) => v + (b[i] - v) * u) as V3, look: la.map((v, i) => v + (lb[i] - v) * u) as V3, fov };
};
const o = (b: V3, d: V3): V3 => add(b, d);

const CAMS: Record<number, Key[]> = {
  1: [{ t: 0, s: T([5, 60, 92], [2, 34, 48], [0, 4, -10], [0, 3, -6], 44, 0, 1.25) }],
  2: [
    // reverse angle from the HQ steps: the suitors with the busy avenue behind them
    { t: 1.25, s: P([2.5, 1.25, -1.2], [2.5, 0.95, 3.7], 42, 1.25, 0.003) },                // the Google pair
    { t: EV.facebook - 0.1, dur: 10, s: P([0.4, 1.2, -1.0], [0.5, 0.9, 4.0], 42, EV.facebook, 0.003) }, // Facebook
    { t: EV.microsoft - 0.15, dur: 10, s: P([-2.0, 1.2, -0.9], [-2.0, 0.92, 4.0], 42, EV.microsoft, 0.003) }, // Microsoft's cheque
    { t: EV.b44 - 0.1, dur: 8, s: P([-2.0, 1.0, 1.2], [-2.0, 0.85, 4.0], 34, EV.b44, 0.004) },
  ],
  3: [
    { t: 7.0, s: P([0.3, 1.05, 5.2], [0.0, 0.95, 0.6], 40, 7.0, 0.004) },
    { t: EV.no3 + 0.4, dur: 12, s: P([0.4, 1.3, 7.2], [0.0, 0.95, 1.4], 46, EV.no3 + 0.4, 0.002) },
  ],
  4: [
    { t: 9.1, s: P([3, 1.4, 13], [0, 1.6, 2], 48, 9.1, 0.002) },
    { t: 11.3, dur: 40, s: P([4, 6, 22], [3, 22, -16], 50, 11.3, 0.0015) },             // crane up to the roof letters
  ],
  5: [{ t: 13.2, s: T([8.5, 1.15, 1.6], [0.2, 1.2, 1.4], [7.5, 0.9, -3.0], [-1.6, 0.95, -3.4], 44, 13.2, 18.4) }],
  6: [
    { t: 18.4, s: P(o(BILL, [0.5, 1.0, 12.5]), o(BILL, [0, 3.8, 0]), 52, 18.4, 0.002) },
    { t: EV.sell - 0.1, dur: 12, s: P(o(BILL, [0.2, 1.5, 9]), o(BILL, [0, 4.0, 0]), 50, EV.sell, 0.002) },
  ],
  7: [{ t: 23.5, s: P(o(GARAGE, [4.2, 1.3, 10.4]), o(GARAGE, [3.7, 1.15, 3.6]), 44, 23.5, 0.003) }],
  8: [{ t: 26.65, s: P([-2.7, 1.2, 3.6], [-3.0, 0.95, -3.2], 44, 26.65, 0.002) }],
  9: [{ t: 29.75, s: P([-2.85, 1.15, 2.4], [-3.0, 0.95, -3.4], 44, 29.75, 0.0025) }],
  10: [
    { t: 31.45, s: P([7.3, 1.25, 9.0], [6.9, 1.0, 2.4], 46, 31.45, 0.002) },
    { t: EV.found - 0.2, dur: 16, s: P([7.0, 1.35, 9.6], [6.9, 1.0, 2.4], 48, EV.found, 0.0015) },
  ],
  11: [{ t: 36.55, s: T(o(GOOG, [4, 1.5, 26]), o(GOOG, [2, 3.0, 36]), o(GOOG, [0, 4, 0]), o(GOOG, [0, 19, -2]), 52, 36.55, 38.5) }],
  12: [
    { t: 38.5, s: P(o(GEO, [0.5, 1.25, 14.4]), o(GEO, [0, 0.95, 9.0]), 44, 38.5, 0.002) },
    { t: EV.geocities - 0.3, dur: 18, s: P(o(GEO, [1, 3, 30]), o(GEO, [0, 7, 0]), 50, EV.geocities, 0.0015) },
    { t: EV.shut + 1.1, dur: 10, s: P(o(GEO, [-3.0, 1.8, 15.5]), o(GEO, [0, 1.2, 6]), 46, EV.shut + 1.1, 0.002) },
  ],
  13: [
    { t: 45.05, s: P(o(GOOG, [5, 3, 42]), o(GOOG, [0, 11, 0]), 50, 45.05, 0.0015) },
    { t: EV.back - 0.1, dur: 16, s: P(o(GOOG, [0.6, 1.3, 18.2]), o(GOOG, [0.4, 1.0, 11.4]), 46, EV.back, 0.0025) },
    { t: EV.b5 - 0.1, dur: 8, s: P(o(GOOG, [1.0, 1.1, 14.4]), o(GOOG, [1.0, 0.9, 11.4]), 38, EV.b5, 0.003) },
  ],
  14: [
    { t: 50.3, s: P(o(GOOG, [-1.0, 1.05, 14.6]), o(GOOG, [-1.0, 0.95, 11.6]), 40, 50.3, 0.004) },
    { t: EV.tooExp - 0.1, dur: 6, s: P(o(GOOG, [-1.0, 1.0, 13.7]), o(GOOG, [-1.0, 0.98, 11.6]), 36, EV.tooExp, 0.004, 0.06) },
  ],
  15: [
    { t: 52.5, s: P(o(DORM, [4, 3.5, 30]), o(DORM, [0, 5, 0]), 50, 52.5, 0.0015) },
    { t: EV.b1 - 0.2, dur: 16, s: P(o(DORM, [0.3, 1.25, 14.3]), o(DORM, [0, 0.95, 8.7]), 44, EV.b1, 0.0025) },
  ],
  16: [{ t: 58.75, s: P(o(EXCH, [-0.4, 11.5, 25]), o(EXCH, [0, 12.6, 4.8]), 50, 58.75, 0.002) }],
  17: [
    { t: 60.4, s: P(o(DORM, [-0.3, 1.05, 11.4]), o(DORM, [-0.4, 0.9, 8.7]), 40, 60.4, 0.004) },
    { t: EV.founder - 0.3, dur: 14, s: P(o(DORM, [0.9, 1.35, 15.0]), o(DORM, [0.6, 0.95, 8.4]), 50, EV.founder, 0.002) },
  ],
  18: [{ t: 67.3, s: P(o(DORM, [-0.6, 1.0, 10.4]), o(DORM, [-0.6, 0.92, 8.6]), 38, 67.3, 0.006, -0.08) }],
  19: [
    { t: 68.2, s: P([4, 2.2, 13], [0, 3, -6], 50, 68.2, 0.0015) },
    { t: EV.knocked - 0.2, dur: 10, s: P([-0.6, 1.25, -0.4], [-2.6, 1.0, -4.6], 42, EV.knocked, 0.003) },
    { t: EV.b44b - 0.05, dur: 8, s: P([-1.2, 1.05, -1.8], [-1.7, 0.9, -4.0], 36, EV.b44b, 0.003) },
  ],
  20: [{ t: 72.95, s: P(o(EXCH, [0.4, 12, 24]), o(EXCH, [0, 12.6, 4.8]), 50, 72.95, 0.0015) }],
  21: [
    { t: 76.1, s: P(o(ROOM, [0, 1.75, 3.6]), o(ROOM, [0, 1.7, -3.1]), 46, 76.1, 0.002) },
    { t: EV.low - 0.1, dur: 8, s: P(o(ROOM, [0, 1.6, 2.3]), o(ROOM, [0, 1.6, -3.1]), 44, EV.low, 0.003) },
  ],
  22: [{ t: 78.6, s: P([-2.2, 1.15, -4.2], [-1.6, 0.95, -1.5], 44, 78.6, 0.003) }],             // reverse: Microsoft against the plaza + avenue
  23: [
    { t: 80.3, s: P([-2.4, 1.2, -1.2], [-2.8, 0.95, -4.6], 40, 80.3, 0.003) },
    { t: EV.msLeft - 0.2, dur: 14, s: P([0.2, 1.4, 5.2], [-1.2, 1.0, -2.6], 50, EV.msLeft, 0.0015) },
  ],
  24: [
    { t: 84.2, s: P(o(GANTRY, [32, 1.5, 1.2]), o(GANTRY, [10, 2.2, 0]), 48, 84.2, 0.0015) },
    { t: EV.endow - 0.5, dur: 22, s: P(o(GANTRY, [16, 2.4, 0.6]), o(GANTRY, [0, 6.6, 0]), 46, EV.endow, 0.002) },
  ],
  25: [
    { t: 88.45, s: P([0, 1.5, -4.4], [0, 1.1, 3.6], 44, 88.45, 0.002) },
    { t: EV.own - 0.1, dur: 10, s: P([-0.6, 1.35, -1.4], [-0.7, 1.0, 3.6], 40, EV.own, 0.003) },
    { t: EV.dont - 0.1, dur: 10, s: P([0.6, 1.35, -1.4], [0.7, 1.0, 3.6], 40, EV.dont, 0.003) },
  ],
  26: [
    { t: 92.0, s: P([0.75, 1.45, -1.8], [0.75, 1.25, 3.6], 46, 92.0, 0.002) },
    { t: EV.priceless - 1.0, dur: 14, s: P([-0.75, 1.5, -1.8], [-0.75, 1.3, 3.6], 46, EV.priceless - 1.0, 0.002) },
  ],
  27: [{ t: 97.7, s: T([-3.8, 6.4, 7.2], [4.6, 2.2, 9.6], [-5.0, 5.8, -1.4], [4.2, 1.2, 1.6], 46, 97.7, 99.8) }],
  28: [
    { t: 99.8, s: P(o(TUMB, [1.5, 1.3, 13]), o(TUMB, [0, 1.6, 6]), 46, 99.8, 0.002) },
    { t: EV.sold3 - 0.2, dur: 10, s: P(o(TUMB, [2.4, 1.3, 11]), o(TUMB, [1.5, 1.0, 6.5]), 42, EV.sold3, 0.003) },
  ],
  29: [
    { t: 105.2, s: P([4.5, 1.4, 6], [1, 1.4, -6], 48, 105.2, 0.002) },
    { t: EV.all3 - 0.3, dur: 16, s: P([5.5, 3.6, 4.5], [6.5, 5.8, -8.8], 46, EV.all3, 0.002) },
  ],
  30: [
    { t: 110.8, s: P([2, 4, 26], [2, 9, -10], 52, 110.8, 0.0015) },
    { t: EV.verizon - 0.3, dur: 14, s: P([-1.5, 1.25, 1.4], [-2.3, 0.95, -3.6], 44, EV.verizon, 0.0025) },
  ],
  31: [
    { t: 117.2, s: P([1, 3.5, 20], [1, 6, -9], 50, 117.2, 0.0015) },
    { t: EV.d350 - 0.6, dur: 10, s: P([-3.6, 3.6, 9.5], [-4.6, 4.4, -5.4], 46, EV.d350, 0.002) },
  ],
  32: [{ t: 122.7, s: P([-0.3, 1.05, -0.4], [-0.6, 0.95, 3.0], 38, 122.7, 0.004) }],
  33: [
    { t: 125.55, s: P([-0.3, 1.3, -1.9], [0, 1.1, 3.3], 44, 125.55, 0.003) },
    { t: EV.b44c - 0.2, dur: 10, s: P([-0.1, 1.0, 0.6], [0, 0.88, 3.3], 38, EV.b44c, 0.004) },
  ],
  34: [{ t: 129.9, s: P([-0.1, 0.98, 0.9], [0, 0.86, 3.3], 36, 129.9, 0.004) }],
  35: [{ t: 132.0, s: T([3, 4, 34], [4, 70, 120], [0, 8, -10], [0, 14, -40], 50, 132.0, 137.7) }],
};

// impact kicks: image offset flips sign every frame, decays to 0 in 7 frames
const KICKS: [number, number][] = [[EV.no3, 0.6], [EV.shut + 0.25, 1.6], [EV.shut + 0.7, 1.0], [EV.knocked, 0.5], [EV.knocked + 0.25, 0.5], [EV.knocked + 0.5, 0.5],
  [EV.low, 0.8], [EV.d350, 1.4], [EV.crazy, 0.7], [EV.sold3, 0.6], [EV.broken, 0.6], [EV.off, 0.7]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};
export const KICK_TIMES = KICKS;
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
/** lens blur at infinity (px at 1080 x 1920); wide establishing shots crisper, medium shots melt the background */
const DOF: Record<number, number> = { 1: 12, 4: 10, 6: 8, 11: 6, 12: 10, 13: 10, 15: 10, 16: 6, 19: 10, 20: 6, 21: 4, 24: 8, 27: 10, 29: 12, 30: 10, 31: 8, 35: 12 };
export const dofAt = (f: number) => DOF[shotAt(f).id] ?? 18;
/** the white flash at the end of the hook */
export const flashAt = (f: number) => { const n = f - F(9.0); return n >= 0 && n < 5 ? 1 - n / 5 : 0; };
