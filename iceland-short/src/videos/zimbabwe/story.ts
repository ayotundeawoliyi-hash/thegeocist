// Timeline of "Greece 2004": shots timed to the voice (greece-short/voice/words.json), story events, ball flights,
// scoreboard states and the camera grammar of the reference study (push-ins on every hold, smootherstep glides,
// cuts on big reframes, 7-frame flip kicks on impacts). Same world as the Iceland short (stadium + press room).
export const FPS = 30;
export const TOTAL = 2094;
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
const PS = { sunAz: 25, sunEl: 45 };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 98, light: "day", place: "stage", sunAz: 140, sunEl: 40 }, // the offer: the government building
  { id: 2, a: 98, b: 290, light: "day", place: "press", ...PS },      // a barrow of quadrillions for one US dollar
  { id: 3, a: 290, b: 322, light: "day", place: "press", ...PS },     // "One."
  { id: 4, a: 322, b: 470, light: "golden", place: "village", sunAz: 130, sunEl: 22 }, // 1980: worth more than a dollar
  { id: 5, a: 470, b: 520, light: "golden", place: "village", sunAz: 130, sunEl: 22 }, // so what happened?
  { id: 6, a: 520, b: 563, light: "day", place: "village", sunAz: 120 },    // farms collapsed
  { id: 7, a: 563, b: 605, light: "day", place: "village", sunAz: 120 },    // factories closed
  { id: 8, a: 605, b: 668, light: "day", place: "press", ...PS },     // ran out of money: the empty safe
  { id: 9, a: 668, b: 725, light: "day", place: "press", ...PS },     // so it printed more
  { id: 10, a: 725, b: 853, light: "day", place: "village", sunAz: 140 },  // same stuff, more money: higher prices
  { id: 11, a: 853, b: 940, light: "day", place: "press", ...PS },    // solution? print more
  { id: 12, a: 940, b: 1040, light: "day", place: "press", ...PS },   // backup plan? print even more
  { id: 13, a: 1040, b: 1132, light: "day", place: "village", sunAz: 140 }, // prices changed several times a day
  { id: 14, a: 1132, b: 1235, light: "day", place: "village", sunAz: 140 }, // bricks of cash for groceries
  { id: 15, a: 1235, b: 1336, light: "day", place: "village", sunAz: 140 }, // savings vanish
  { id: 16, a: 1336, b: 1452, light: "day", place: "village", sunAz: 140 }, // prices doubling every day
  { id: 17, a: 1452, b: 1643, light: "day", place: "press", ...PS },  // the 100 trillion note, so many zeros
  { id: 18, a: 1643, b: 1737, light: "day", place: "village", sunAz: 140 }, // within weeks, worthless
  { id: 19, a: 1737, b: 1917, light: "golden", place: "village", sunAz: 130, sunEl: 22 }, // trust... just paper
  { id: 20, a: 1917, b: 2040, light: "day", place: "press", ...PS }, // a souvenir worth more than as money
  { id: 21, a: 2040, b: TOTAL, light: "day", place: "stage", sunAz: 140, sunEl: 40 }, // loop: glide back into the opening frame
];
export const XFADE: Record<number, number> = { 2: 6, 4: 8, 6: 6, 8: 6, 10: 6, 11: 6, 13: 6, 17: 6, 18: 6, 20: 8, 21: 8 };
export const FLASH_AT = 322;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export const T_ = (f: number) => f / FPS;
export const EV = {
  offer: 2.3, quadrillion: 4.33, oneUSD: 7.77, one: 9.77, worthMore: 13.73, happened: 16.4, collapsed: 17.83, closed: 19.13,
  outOfMoney: 21.53, printed: 23.0, moreMoney: 24.67, higher: 27.37, print1: 30.23, evenMore: 33.03, change: [35.17, 35.97, 36.53] as number[],
  bricks: 38.4, vanish: 42.77, doubling0: 45.57, note: 49.27, zeros: 52.17, worthless: 56.77, trust: 59.73, gone: 61.67, paper: 62.97,
  souvenir: 66.33, moreThan: 67.5,
};
export const BALLS: Record<number, [number, number, number, number][]> = {};
export const ballAt = (_id: number, _t: number): { p: V3; spin: number } | null => null;
export const netHit = (_id: number, _t: number) => ({ s: 0, k: 0, x: 0 });
export type Board = { a: string; b: string; sa: number; sb: number; prev?: [number, number]; at?: number; clock?: number };
export const boardAt = (_id: number, _t: number): Board | null => null;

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

const V0 = "village" as PlaceName;
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => dolly("stage", [4.0, 1.7, 38], [0, 7.5, 2], pushK(f, 0, 0.0035), { fov: 46, roll: -0.02 }) }],
  2: [
    { f: 96, s: (f) => dolly(PR, [1.5, 1.75, 5.2], [-0.3, 1.25, -0.6], pushK(f, 96, 0.0018), { fov: 46 }) },
    { f: F(EV.oneUSD) - 12, dur: 26, s: (f) => dolly(PR, [0.35, 1.45, 2.7], [0.2, 1.3, -0.6], pushK(f, 225, 0.002), { fov: 40, roll: 0.03 }) },
  ],
  3: [{ f: 290, s: (f) => dolly(PR, [0.45, 1.38, 1.35], [0.4, 1.3, -0.5], pushK(f, 290, 0.003, 0.008, 28), { fov: 38, roll: -0.03 }) }],
  4: [
    { f: 318, s: (f) => dolly(V0, [3.0, 1.8, 9.5], [0, 1.6, 0], pushK(f, 318, 0.002), { fov: 42 }) },
    { f: F(EV.worthMore) - 12, dur: 26, s: (f) => dolly(V0, [1.4, 1.55, 6.2], [0, 1.5, 0], pushK(f, 400, 0.002), { fov: 40, roll: 0.035 }) },
  ],
  5: [{ f: 470, s: (f) => dolly(V0, [-2.0, 1.6, 5.6], [-1.6, 1.6, 1.5], pushK(f, 470, 0.003, 0.006, 30), { fov: 40, roll: -0.04 }) }],
  6: [{ f: 517, s: (f) => dolly(V0, [37.4, 1.7, 13.5], [41.8, 1.0, 1.0], pushK(f, 517, 0.003), { fov: 44, roll: 0.02 }) }],
  7: [{ f: 560, s: (f) => dolly(V0, [-41.6, 1.8, 3.0], [-47, 2.4, -10], pushK(f, 560, 0.003), { fov: 44 }) }],
  8: [{ f: 602, s: (f) => dolly(PR, [-1.1, 1.45, 3.4], [-2.3, 0.95, -0.9], pushK(f, 602, 0.003, 0.006, 30), { fov: 42 }) }],
  9: [{ f: 665, s: (f) => dolly(PR, [0.9, 1.6, 3.6], [2.3, 1.35, -1.3], pushK(f, 665, 0.003), { fov: 42, roll: 0.03 }) }],
  10: [
    { f: 722, s: (f) => dolly(V0, [1.4, 1.5, 2.2], [0, 1.2, -4.0], pushK(f, 722, 0.002), { fov: 42 }) },
    { f: F(EV.higher) - 12, dur: 22, s: (f) => dolly(V0, [0.7, 1.6, 0.4], [0.6, 1.6, -3.7], pushK(f, 808, 0.003, 0.007, 28), { fov: 40, roll: -0.03 }) },
  ],
  11: [
    { f: 850, s: (f) => dolly(PR, [0.6, 1.5, 3.8], [1.2, 1.35, -1.1], pushK(f, 850, 0.0022), { fov: 42 }) },
    { f: F(EV.print1) - 8, dur: 20, s: (f) => dolly(PR, [1.2, 1.45, 2.4], [1.9, 1.4, -1.2], pushK(f, 900, 0.003, 0.006, 28), { fov: 40, roll: 0.04 }) },
  ],
  12: [
    { f: 937, s: (f) => dolly(PR, [1.2, 2.1, 4.8], [0.7, 1.15, -1.0], pushK(f, 937, 0.002), { fov: 46 }) },
    { f: F(EV.evenMore) - 8, dur: 22, s: (f) => dolly(PR, [0.8, 1.8, 3.6], [0.6, 1.2, -1.0], pushK(f, 985, 0.0025), { fov: 44, roll: -0.03 }) },
  ],
  13: [{ f: 1037, s: (f) => dolly(V0, [0.8, 1.45, 0.6], [0.55, 1.3, -4.0], pushK(f, 1037, 0.003), { fov: 40 }) }],
  14: [{ f: 1130, s: (f) => dolly(V0, [4.6, 1.6, 8.6], [0, 1.1, 2.6], pushK(f, 1130, 0.002), { fov: 42 }) }],
  15: [
    { f: 1232, s: (f) => dolly(V0, [8.6, 1.4, -4.5], [7.1, 1.0, -8.1], pushK(f, 1232, 0.0025), { fov: 42 }) },
    { f: F(EV.vanish) - 10, dur: 24, s: (f) => dolly(V0, [9.4, 2.4, -3.0], [7.2, 2.2, -8.1], pushK(f, 1270, 0.002), { fov: 46, roll: 0.03 }) },
  ],
  16: [{ f: 1333, s: (f) => dolly(V0, [0.55, 1.35, -1.9], [0.8, 1.17, -3.95], pushK(f, 1333, 0.003, 0.006, 40), { fov: 42, roll: 0.02 }) }],
  17: [
    { f: 1449, s: (f) => dolly(PR, [0, 2.1, 2.6], [0, 2.05, -2.3], pushK(f, 1449, 0.002), { fov: 44 }) },
    { f: F(EV.zeros) - 10, dur: 20, s: () => ({ pos: off(PR, [-1.35, 2.1, 0.55]), look: off(PR, [-1.35, 2.05, -2.3]), fov: 40 }) },
    { f: 1580, dur: 60, s: () => ({ pos: off(PR, [1.2, 2.1, 0.55]), look: off(PR, [1.2, 2.05, -2.3]), fov: 40, roll: 0.02 }) },
  ],
  18: [{ f: 1640, s: (f) => dolly(V0, [-0.8, 1.35, 8.6], [-3.1, 1.2, 4.2], pushK(f, 1640, 0.0025), { fov: 42 }) }],
  19: [
    { f: 1734, s: (f) => dolly(V0, [2.2, 1.6, 7.0], [0.1, 1.5, 1.5], pushK(f, 1734, 0.002), { fov: 42 }) },
    { f: F(EV.paper) - 14, dur: 30, s: (f) => dolly(V0, [3.4, 2.2, 8.2], [-1.0, 2.4, 1.0], pushK(f, 1880, 0.0018), { fov: 46, roll: -0.03 }) },
  ],
  20: [
    { f: 1913, s: (f) => dolly(PR, [0.5, 1.5, 3.8], [0, 1.45, -1.2], pushK(f, 1913, 0.0022), { fov: 40 }) },
    { f: F(EV.moreThan) - 10, dur: 24, s: (f) => dolly(PR, [0.2, 1.5, 2.6], [0, 1.5, -1.2], pushK(f, 2015, 0.0022), { fov: 40, roll: 0.03 }) },
  ],
  // the same push as shot 1, timed so the frame after the last one is exactly frame 0
  21: [{ f: 2036, s: (f) => dolly("stage", [4.0, 1.7, 38], [0, 7.5, 2], Math.exp(0.0035 * (TOTAL - f)), { fov: 46, roll: -0.02 }) }],
};
void zoom;

const KICKS: [number, number][] = [[EV.quadrillion + 0.12, 1.0], [EV.oneUSD, 0.4], [EV.one, 0.6], [EV.collapsed, 0.5], [EV.closed, 0.8], [EV.print1, 0.5], [EV.evenMore, 0.6], [EV.vanish, 0.4], [EV.worthless, 0.5], [EV.gone, 0.5]];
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
void P;
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, { f: 98, cInf: 11 }, { f: 290, cInf: 13 }, { f: 322, cInf: 8, focus: () => off("village", [0, 1.6, 0.5]) }, { f: 470, cInf: 11 },
  { f: 520, cInf: 6 }, { f: 563, cInf: 0 }, { f: 605, cInf: 12 }, { f: 668, cInf: 10 }, { f: 725, cInf: 10, focus: () => off("village", [0.4, 1.3, -3.6]) },
  { f: 853, cInf: 11 }, { f: 940, cInf: 8 }, { f: 1040, cInf: 12 }, { f: 1132, cInf: 8, focus: () => off("village", [0, 1.1, 3.0]) },
  { f: 1235, cInf: 10 }, { f: 1336, cInf: 12 }, { f: 1452, cInf: 0 }, { f: 1643, cInf: 10 }, { f: 1737, cInf: 9, focus: () => off("village", [0, 1.5, 1.6]) },
  { f: 1917, cInf: 11 }, { f: 2040, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { off as placeOff };
