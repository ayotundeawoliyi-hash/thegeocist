// Timeline of "The Country Whose Coach Was a Dentist": shots timed to the voice (voice/words.json), the places of the
// film (stadium, Iceland village, dental clinic, Eurovision stage, press room), ball flights, scoreboard states and
// the camera grammar of the reference study: slow push-ins on every hold, smootherstep glides of 18-40 f, cuts on
// big reframes, 7-frame flip kicks on impacts, no hand-held float.
export const FPS = 30;
export const TOTAL = 2144;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places (world origins; each place is its own group, shown only in its own shots) ----------------
export type PlaceName = "stadium" | "village" | "clinic" | "stage" | "press";
export const ORIGIN: Record<PlaceName, V3> = {
  stadium: [0, 0, 0], village: [2000, 0, 0], clinic: [-2000, 0, 0], stage: [0, 0, -2000], press: [-2000, 0, 400],
};
const off = (p: PlaceName, v: V3): V3 => [v[0] + ORIGIN[p][0], v[1] + ORIGIN[p][1], v[2] + ORIGIN[p][2]];

// stadium layout (pitch along z, goals at z = +-52.5)
export const PITCH = { hw: 34, hl: 52.5 };
export const GOAL = { hw: 3.66, h: 2.44, d: 2.0 };
/** stands: sloped seating from (front edge, 1.2 m) back and up by 26 x 16.8 m */
export const STAND = { gap: 7.5, y0: 1.2, run: 26, rise: 16.8 };
export const standY = (d: number) => STAND.y0 + clamp01(d / STAND.run) * STAND.rise; // d = metres behind the front edge
export const SCOREBOARD: V3 = [0, 31, 76]; // over the north roof (top 25.2), clear of the back wall from the pitch
export const BOOTH: V3 = [-70.5, 19.2, 0]; // booth floor centre, top of the west stand
export const SCREEN: V3 = [2000, 0, -17]; // village big screen (base centre)

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: PlaceName; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 100, light: "golden", place: "stadium", sunAz: 125, sunEl: 20 },        // hook: England player down, the dentist-coach celebrates
  { id: 2, a: 100, b: 212, light: "day", place: "village", sunAz: 120 }, // Iceland, population about 330,000
  { id: 3, a: 212, b: 270, light: "day", place: "village", sunAz: 140 }, // smaller than most cities: the city rises behind
  { id: 4, a: 270, b: 432, light: "day", place: "stadium" },          // qualified for the very first time / smallest ever
  { id: 5, a: 432, b: 498, light: "day", place: "stadium", sunAz: 60 }, // the co-coach, a part-time dentist
  { id: 6, a: 498, b: 570, light: "day", place: "clinic", sunAz: 35, sunEl: 55 }, // fixing teeth between sessions
  { id: 7, a: 570, b: 636, light: "day", place: "stadium" },          // goalkeeper save -> director's chair
  { id: 8, a: 636, b: 724, light: "night", place: "stage", sunAz: 150, sunEl: 40 }, // he shot the Eurovision video
  { id: 9, a: 724, b: 774, light: "day", place: "stadium", sunAz: 110 }, // nobody expected anything
  { id: 10, a: 774, b: 920, light: "day", place: "stadium", sunAz: 140 }, // Portugal 1-1, Hungary 1-1
  { id: 11, a: 920, b: 1022, light: "day", place: "stadium", sunAz: 140 }, // Austria, winner in the last minute
  { id: 12, a: 1022, b: 1092, light: "day", place: "stadium", sunAz: 140 }, // and somehow, Iceland were through
  { id: 13, a: 1092, b: 1176, light: "golden", place: "stadium", sunAz: 150, sunEl: 18 }, // England, millionaire superstars
  { id: 14, a: 1176, b: 1236, light: "golden", place: "stadium", sunAz: 120, sunEl: 18 }, // England score in four minutes
  { id: 15, a: 1236, b: 1306, light: "golden", place: "stadium", sunAz: 40, sunEl: 16 }, // Iceland equalise
  { id: 16, a: 1306, b: 1376, light: "golden", place: "stadium", sunAz: 130, sunEl: 18 }, // scored again, two-one
  { id: 17, a: 1376, b: 1532, light: "golden", place: "stadium", sunAz: 60, sunEl: 12 }, // the commentator loses his mind
  { id: 18, a: 1532, b: 1614, light: "day", place: "village", sunAz: 150 }, // back home everybody watches
  { id: 19, a: 1614, b: 1730, light: "golden", place: "stadium", sunAz: 150, sunEl: 18 }, // thousands of fans clap: Huh
  { id: 20, a: 1730, b: 1798, light: "night", place: "press", sunAz: 30, sunEl: 40 }, // England's manager resigns
  { id: 21, a: 1798, b: 1934, light: "night", place: "press", sunAz: 30, sunEl: 40 }, // the newspaper
  { id: 22, a: 1934, b: 2016, light: "golden", place: "stadium", sunAz: 40, sunEl: 14 }, // France stop them
  { id: 23, a: 2016, b: 2074, light: "day", place: "village", sunAz: 140 }, // home as heroes
  { id: 24, a: 2074, b: TOTAL, light: "day", place: "clinic", sunAz: 35, sunEl: 55 }, // back to work
];
/** crossfades (frames) at place / time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 4: 8, 6: 8, 7: 8, 8: 8, 9: 8, 13: 8, 18: 8, 19: 8, 20: 8, 22: 8, 23: 8, 24: 8 };
export const FLASH_AT = 100;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story events (seconds; visual reactions land 0-3 frames before their word) ----------------
export const T_ = (f: number) => f / FPS;
export const EV = {
  hookDentist: 2.55,       // "dentist" (punch on the coach)
  pop330: 5.3,             // "330,000"
  cityRise: [7.3, 8.3] as [number, number], // "smaller than most cities"
  firstTime: 11.4,         // "very first time"
  smallest: 12.62,         // "the smallest country ever" -> crane out
  partTime: 15.38,         // "a part-time dentist" -> the mirror comes out
  fixing: 18.0,            // "fixing teeth"
  save: 19.55,             // the keeper's save
  director: 20.07,         // "a film director" -> cut to the director's chair
  eurovision: 23.05,       // "Eurovision"
  oneAll1: 27.5,           // "one all" (Portugal)
  hungary: 28.33,          // "Second game" cut
  oneAll2: 29.8,           // "One all" (Hungary)
  winner: 32.42,           // "winner": ball in the net
  through: 35.1,           // "Iceland were through": jump
  millionaire: 37.7, superstars: 38.1,
  engGoal: 39.75,          // ball in the Iceland net ("scored in four minutes")
  iceGoal1: 41.62,         // "equalized"
  iceGoal2: 43.86,         // "scored again"
  twoOne: 44.72,           // "two-one" on the board
  lostMind: 47.48,         // "lost his mind": he jumps
  neverHome: 49.18,        // "We're never going home"
  wholeCountry: 52.1,      // crane up over the crowd
  clapUp: 55.1,            // "clapped": arms go up
  huh: 56.64,              // the clap
  resigned: 58.45,         // he stands and leaves
  paperIn: [59.95, 61.0] as [number, number], // the newspaper spins in
  humiliated: 61.5, dentistPhoto: 63.45,
  stopped: 65.1,           // "stopped them"
  heroes: 68.1,            // "heroes": confetti burst
  backToWork: 70.0,        // "went back to work": the wink
};

// ---------------- ball flights: [t, x, y, z] keys (world, stadium), parabolic between keys ----------------
export type BallKey = [number, number, number, number];
export const BALLS: Record<number, BallKey[]> = {
  7: [[18.95, 1.2, 1.0, -40], [19.55, -0.7, 1.35, -51.2], [20.0, -0.5, 0.6, -51.0]],               // shot at the keeper, caught
  11: [[32.15, 1.6, 0.17, 43.6], [32.45, -1.1, 1.3, 53.2], [32.8, -1.2, 0.17, 53.6], [33.6, -1.2, 0.17, 53.6]], // the winner
  14: [[39.48, 0, 0.17, -41.5], [39.78, -1.9, 1.5, -53.0], [40.2, -2.0, 0.17, -53.4], [41.0, -2.0, 0.17, -53.4]], // penalty
  15: [[41.34, 2.2, 0.6, 46.8], [41.64, 0.9, 1.6, 53.1], [42.0, 0.8, 0.17, 53.5], [43.0, 0.8, 0.17, 53.5]],    // equaliser
  16: [[43.55, -7.5, 0.17, 41.5], [43.88, -1.6, 0.9, 53.1], [44.2, -1.4, 0.17, 53.5], [45.0, -1.4, 0.17, 53.5]], // second goal
};
export const ballAt = (id: number, t: number): { p: V3; spin: number } | null => {
  const K = BALLS[id];
  if (!K) return null;
  if (t <= K[0][0]) return { p: [K[0][1], K[0][2], K[0][3]], spin: 0 };
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) {
    const a = K[i - 1], b = K[i], u = (t - a[0]) / (b[0] - a[0]);
    const arc = i === 1 ? 1.4 * u * (1 - u) : 0; // a little loft on the strike
    return { p: [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + arc, a[3] + (b[3] - a[3]) * u], spin: (t - K[0][0]) * 14 };
  }
  const e = K[K.length - 1];
  return { p: [e[1], e[2], e[3]], spin: (e[0] - K[0][0]) * 14 };
};
/** net bulge 0..1 for the goal at z sign s: decays after the ball hits */
export const netHit = (id: number, t: number) => {
  const K = BALLS[id];
  if (!K || id === 7) return { s: 0, k: 0, x: 0 };
  const th = K[1][0], u = t - th;
  return { s: Math.sign(K[1][3]), k: u < 0 ? 0 : Math.exp(-u * 3.2) * Math.cos(u * 14) * 0.7 + (u < 0.12 ? u / 0.12 * 0.3 : 0.3 * Math.exp(-u * 2)), x: K[1][1] };
};

/** scoreboard: [home flag, away flag, home score, away score, time-of-change] per shot */
export type Board = { a: string; b: string; sa: number; sb: number; prev?: [number, number]; at?: number; clock?: boolean };
export const BOARD: Record<number, Board> = {
  10: { a: "ISL", b: "POR", sa: 1, sb: 1, prev: [0, 0], at: 27.45 },
  11: { a: "ISL", b: "AUT", sa: 1, sb: 1, clock: true },
  12: { a: "ISL", b: "AUT", sa: 2, sb: 1 },
  16: { a: "ENG", b: "ISL", sa: 1, sb: 2, prev: [1, 1], at: 44.66 },
};
export const boardAt = (id: number, t: number): Board | null => {
  if (id === 10 && t >= 28.33) return { a: "ISL", b: "HUN", sa: 1, sb: 1, prev: [0, 0], at: 29.78 };
  const b = BOARD[id];
  return b ?? null;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
/** reference camera ease: symmetric smootherstep */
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
/** push-in factor since f0: the subject grows ~rate per frame; `punch` raises it (8 f soft edges) for n frames */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly push: camera slides toward the look point by factor k (positions given in a place's local frame) */
const dolly = (pl: PlaceName, pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => {
  const p = off(pl, pos), l = off(pl, look);
  return { pos: [l[0] + (p[0] - l[0]) * k, l[1] + (p[1] - l[1]) * k, l[2] + (p[2] - l[2]) * k], look: l, ...rest };
};
/** zoom push (camera stays put): tan(fov/2) shrinks by k */
const zoom = (pl: PlaceName, pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: off(pl, pos), look: off(pl, look), fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });
const F = (t: number) => Math.round(t * FPS);
const S = "stadium", VI = "village", CL = "clinic", ST = "stage", PR = "press";

const CAMS: Record<number, Key[]> = {
  // 1 hook: low wide on the England player in front, the coach behind; punch onto the coach on "dentist"
  1: [
    { f: 0, s: (f) => dolly(S, [4.2, 1.0, 34.0], [0.2, 1.7, 44.5], pushK(f, 0, 0.0025), { fov: 44, roll: -0.03 }) },
    { f: 20, dur: 30, s: (f) => dolly(S, [3.0, 1.25, 37.2], [-0.4, 1.8, 45.2], pushK(f, 20, 0.002), { fov: 42, roll: 0.01 }) },
    { f: F(EV.hookDentist) - 10, dur: 22, s: (f) => dolly(S, [0.6, 1.75, 41.6], [-1.4, 1.95, 46.0], pushK(f, 66, 0.002, 0.006, 30), { fov: 38, roll: 0.04 }) },
  ],
  // 2 village aerial, crane down onto the square on "330,000"
  2: [
    { f: 100, s: (f) => dolly(VI, [34, 34, 82], [0, 2, -6], pushK(f, 100, 0.0018), { fov: 44 }) },
    { f: F(EV.pop330) - 14, dur: 34, s: (f) => dolly(VI, [7, 7.5, 24], [0, 1.5, 0], pushK(f, 145, 0.0022), { fov: 40, roll: -0.03 }) },
  ],
  // 3 the crowd in the square, then pull back and tilt up as the city rises behind the church
  3: [
    { f: 212, s: (f) => dolly(VI, [3.5, 2.0, 15], [0, 1.6, 0], pushK(f, 212, 0.002), { fov: 40 }) },
    { f: 222, dur: 36, s: (f) => dolly(VI, [10, 6, 46], [0, 34, -150], pushK(f, 240, 0.0012), { fov: 46, roll: 0.02 }) },
  ],
  // 4 the squad celebrates in the centre circle; punch on "first time"; crane out on "smallest country ever"
  4: [
    { f: 266, s: (f) => dolly(S, [2.4, 1.5, 9.0], [0, 1.6, 0], pushK(f, 266, 0.0022), { fov: 40 }) },
    { f: F(EV.firstTime) - 12, dur: 24, s: (f) => dolly(S, [1.4, 1.65, 6.4], [-0.2, 1.75, 0], pushK(f, 330, 0.002), { fov: 38, roll: 0.035 }) },
    { f: F(EV.smallest) - 4, dur: 40, s: (f) => dolly(S, [26, 34, 70], [0, 0, 2], pushK(f, 415, 0.0012), { fov: 46, roll: 0 }) },
  ],
  // 5 touchline: the two coaches, then onto the co-coach and his mirror
  5: [
    { f: 428, s: (f) => dolly(S, [-31.2, 1.55, -5.2], [-37.0, 1.55, -2.2], pushK(f, 428, 0.0022), { fov: 40 }) },
    { f: F(EV.partTime) - 10, dur: 22, s: (f) => dolly(S, [-33.4, 1.75, -3.0], [-37.0, 1.75, -1.4], pushK(f, 460, 0.002, 0.005, 30), { fov: 38, roll: -0.035 }) },
  ],
  // 6 clinic: the drill, push in on "fixing teeth"
  6: [
    { f: 494, s: (f) => dolly(CL, [0.9, 1.55, 3.6], [0.25, 1.25, -0.4], pushK(f, 494, 0.002), { fov: 40 }) },
    { f: F(EV.fixing) - 10, dur: 24, s: (f) => dolly(CL, [0.5, 1.45, 2.2], [0.05, 1.15, -0.45], pushK(f, 540, 0.0025), { fov: 38, roll: 0.035 }) },
  ],
  // 7 the keeper's save (low, in front of the goal) -> cut to the director's chair beside the post
  7: [
    { f: 566, s: (f) => dolly(S, [2.4, 1.15, -44.2], [-0.2, 1.2, -51.2], pushK(f, 566, 0.0025), { fov: 42, roll: -0.03 }) },
    { f: F(EV.director) - 2, cut: true, s: (f) => dolly(S, [-3.2, 1.3, -46.4], [-5.4, 1.05, -50.6], pushK(f, 600, 0.0025, 0.005, 30), { fov: 40, roll: 0.03 }) },
  ],
  // 8 the stage: keeper at his film camera in the foreground, singers behind; push on "Eurovision"
  8: [
    { f: 632, s: (f) => dolly(ST, [6.2, 1.9, 6.4], [0.6, 1.9, -2.6], pushK(f, 632, 0.002), { fov: 42 }) },
    { f: F(EV.eurovision) - 12, dur: 26, s: (f) => dolly(ST, [5.6, 2.2, 5.4], [-0.2, 2.2, -3.2], pushK(f, 685, 0.0018), { fov: 40, roll: -0.03 }) },
  ],
  // 9 bored neutral fans in the east stand
  9: [{ f: 720, s: (f) => dolly(S, [34.5, 2.2, 3.2], [43.0, 3.2, 0], pushK(f, 720, 0.003), { fov: 40, roll: 0.03 }) }],
  // 10 handshake under the scoreboard: Portugal, then (cut) Hungary
  10: [
    { f: 770, s: (f) => zoom(S, [1.4, 1.5, 39.4], [0, 10, 70], 56, pushK(f, 770, 0.0015)) },
    { f: F(EV.oneAll1) - 8, dur: 20, s: (f) => zoom(S, [1.0, 1.6, 39.8], [0, 10.5, 70], 54, pushK(f, 820, 0.0015), { roll: 0.03 }) },
    { f: F(EV.hungary), cut: true, s: (f) => zoom(S, [-1.6, 1.5, 39.4], [0, 10, 70], 56, pushK(f, 850, 0.0015), { roll: -0.02 }) },
    { f: F(EV.oneAll2) - 8, dur: 20, s: (f) => zoom(S, [-1.0, 1.6, 39.8], [0, 10.5, 70], 54, pushK(f, 890, 0.0015), { roll: -0.04 }) },
  ],
  // 11 Austria on the board (with the clock), then cut behind the net for the last-minute winner
  11: [
    { f: 920, s: (f) => zoom(S, [1.2, 1.5, 39.4], [0, 10, 70], 56, pushK(f, 920, 0.0018)) },
    { f: F(32.05), cut: true, s: (f) => dolly(S, [3.0, 1.55, 37.4], [0.2, 1.2, 51.0], pushK(f, 961, 0.0022), { fov: 42, roll: 0.03 }) },
  ],
  // 12 pile-on celebration in front of the Iceland end
  12: [
    { f: 1018, s: (f) => dolly(S, [2.6, 1.5, 38.8], [0, 2.0, 47.5], pushK(f, 1018, 0.0022), { fov: 42 }) },
    { f: F(EV.through) - 10, dur: 22, s: (f) => dolly(S, [1.6, 1.2, 41.0], [0, 2.3, 47.5], pushK(f, 1050, 0.002), { fov: 40, roll: 0.04 }) },
  ],
  // 13 England strut toward the lens, golden
  13: [
    { f: 1088, s: (f) => dolly(S, [1.2, 1.35, -7.5], [0, 1.65, 4.0], pushK(f, 1088, 0.0022), { fov: 42 }) },
    { f: F(EV.superstars) - 10, dur: 22, s: (f) => dolly(S, [0.4, 1.1, -5.8], [0, 1.9, 4.0], pushK(f, 1140, 0.002), { fov: 40, roll: -0.035 }) },
  ],
  // 14 the penalty, side-on
  14: [
    { f: 1172, s: (f) => dolly(S, [1.6, 1.75, -33.2], [-0.3, 1.2, -50.5], pushK(f, 1172, 0.0022), { fov: 40 }) },
    { f: F(EV.engGoal) + 1, cut: true, s: (f) => dolly(S, [2.4, 1.3, -43.5], [-0.3, 1.0, -51.8], pushK(f, 1195, 0.0025), { fov: 48, roll: 0.035 }) },
  ],
  // 15 the equaliser: behind the scorer, then onto the net
  15: [
    { f: 1232, s: (f) => dolly(S, [5.2, 1.5, 38.6], [0.8, 1.3, 50.5], pushK(f, 1232, 0.002), { fov: 44 }) },
    { f: F(EV.iceGoal1) + 1, dur: 20, s: (f) => dolly(S, [3.2, 1.4, 43.5], [0.8, 1.3, 51.5], pushK(f, 1252, 0.002), { fov: 42, roll: -0.04 }) },
  ],
  // 16 the second goal, then the board turns 2-1
  16: [
    { f: 1302, s: (f) => dolly(S, [-9.8, 1.4, 36.2], [-3.2, 1.2, 50.0], pushK(f, 1302, 0.002), { fov: 46 }) },
    { f: F(44.25), cut: true, s: (f) => zoom(S, [1.2, 1.5, 39.4], [0, 10, 70], 56, pushK(f, 1328, 0.0018, 0.004, 30), { roll: 0.03 }) },
  ],
  // 17 the commentary booth: he loses his mind; low close-up for "We're never going home"
  17: [
    { f: 1372, s: (f) => dolly(S, [-65.2, 20.6, 2.4], [-70.0, 20.6, 0], pushK(f, 1372, 0.002), { fov: 42 }) },
    { f: F(EV.lostMind) - 10, dur: 20, s: (f) => dolly(S, [-66.4, 20.5, 1.4], [-70.0, 20.9, 0], pushK(f, 1420, 0.002), { fov: 40, roll: 0.04 }) },
    { f: F(EV.neverHome) - 3, cut: true, s: (f) => dolly(S, [-67.3, 20.0, 0.9], [-70.0, 21.0, 0], pushK(f, 1472, 0.003, 0.007, 34), { fov: 38, roll: -0.05 }) },
  ],
  // 18 the village watches the big screen, from behind the crowd; crane up on "the whole country"
  18: [
    { f: 1528, s: (f) => dolly(VI, [2.6, 2.6, 13.5], [0, 4.2, -17], pushK(f, 1528, 0.002), { fov: 42 }) },
    { f: F(EV.wholeCountry) - 14, dur: 32, s: (f) => dolly(VI, [5.5, 9.5, 21], [0, 3.0, -12], pushK(f, 1574, 0.0015), { fov: 46, roll: 0.02 }) },
  ],
  // 19 the Iceland end: arms go up, the thunderclap on "Huh"
  19: [
    { f: 1610, s: (f) => dolly(S, [1.4, 2.0, 52.2], [0, 4.6, 64.0], pushK(f, 1610, 0.002), { fov: 46 }) },
    { f: F(EV.clapUp) - 10, dur: 26, s: (f) => dolly(S, [0.6, 2.6, 54.6], [0, 5.4, 64.0], pushK(f, 1665, 0.0025, 0.006, 30), { fov: 44, roll: -0.03 }) },
  ],
  // 20 press room: the manager resigns, flashes
  20: [
    { f: 1726, s: (f) => dolly(PR, [0.5, 1.45, 3.9], [0, 1.45, -1.0], pushK(f, 1726, 0.0022), { fov: 40 }) },
    { f: F(EV.resigned) - 8, dur: 20, s: (f) => dolly(PR, [-0.2, 1.5, 3.2], [0, 1.55, -1.0], pushK(f, 1756, 0.002), { fov: 40, roll: -0.035 }) },
  ],
  // 21 the newspaper spins in; push to the photo on "dentist"
  21: [
    { f: 1794, s: (f) => dolly(PR, [0, 1.45, 3.4], [0, 1.45, 1.2], pushK(f, 1794, 0.0018), { fov: 40 }) },
    { f: F(EV.humiliated) - 6, dur: 22, s: (f) => dolly(PR, [0, 1.48, 3.05], [0, 1.48, 1.2], pushK(f, 1845, 0.0018), { fov: 40, roll: 0.03 }) },
    { f: F(EV.dentistPhoto) - 10, dur: 22, s: (f) => dolly(PR, [0.02, 1.52, 2.42], [0.02, 1.52, 1.2], pushK(f, 1895, 0.002), { fov: 40, roll: -0.02 }) },
  ],
  // 22 France: Iceland sit on the grass, the French celebrate behind
  22: [
    { f: 1930, s: (f) => dolly(S, [2.4, 1.3, 6.6], [0, 1.1, -2.5], pushK(f, 1930, 0.0022), { fov: 42 }) },
    { f: F(EV.stopped) - 10, dur: 24, s: (f) => dolly(S, [1.9, 1.25, 5.6], [-0.2, 1.1, -2.5], pushK(f, 1955, 0.0018), { fov: 40, roll: 0.03 }) },
  ],
  // 23 the parade through the village
  23: [
    { f: 2012, s: (f) => dolly(VI, [1.4, 1.75, 13.6], [0, 1.8, 3.0], pushK(f, 2012, 0.002), { fov: 44 }) },
    { f: F(EV.heroes) - 10, dur: 24, s: (f) => dolly(VI, [2.6, 3.0, 15.0], [0, 2.2, 3.0], pushK(f, 2040, 0.002), { fov: 46, roll: -0.03 }) },
  ],
  // 24 back to work: the wink
  24: [
    { f: 2070, s: (f) => dolly(CL, [1.4, 1.6, 3.8], [0.4, 1.35, -0.3], pushK(f, 2070, 0.002), { fov: 40 }) },
    { f: F(EV.backToWork) - 10, dur: 24, s: (f) => dolly(CL, [1.05, 1.62, 2.4], [0.75, 1.55, -0.1], pushK(f, 2092, 0.0025), { fov: 38, roll: 0.04 }) },
  ],
};
void zoom; void rolled; void ST;

// impact kicks: image offset flips sign every frame, decays to 0 in 7 f, roll +-0.23 deg per unit
const KICKS: [number, number][] = [
  [EV.winner + 0.03, 1.2], [EV.engGoal + 0.03, 1.0], [EV.iceGoal1 + 0.03, 1.2], [EV.iceGoal2 + 0.03, 1.2], [EV.twoOne, 0.6],
  [EV.lostMind, 0.8], [EV.neverHome + 0.1, 0.9], [EV.huh, 1.6], [EV.oneAll1, 0.5], [EV.oneAll2, 0.5], [EV.pop330, 0.4],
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

// ---------------- lens: depth of field ----------------
/** cInf = blur-disc radius in px at 1080x1920 for things at infinity; 0 = sharp. focus = world point (else look) */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const P = (pl: PlaceName, v: V3) => () => off(pl, v);
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: P(S, [-0.6, 1.8, 45.0]) },
  { f: 100, cInf: 0 },                                  // village aerial
  { f: 145, dur: 34, cInf: 8 },                         // down on the square
  { f: 212, cInf: 10, focus: P(VI, [0, 1.6, 2]) },
  { f: 222, dur: 36, cInf: 0 },                         // city reveal: sharp
  { f: 270, cInf: 12, focus: P(S, [0, 1.6, 0.5]) },     // celebration MS
  { f: F(EV.smallest) - 4, dur: 30, cInf: 0 },          // crane out
  { f: 432, cInf: 12 },                                 // coaches MS, focus = look
  { f: 498, cInf: 9 },                                  // clinic
  { f: 570, cInf: 10, focus: P(S, [-0.2, 1.2, -51.3]) },
  { f: 602, cInf: 12 },                                 // director's chair
  { f: 636, cInf: 8, focus: P(ST, [3.4, 1.6, 2.4]) },   // keeper at the camera, stage soft
  { f: F(EV.eurovision) - 12, dur: 26, cInf: 6 },       // focus = look (the singers)
  { f: 724, cInf: 11 },                                 // bored fans
  { f: 774, cInf: 0 },                                  // scoreboard shots
  { f: F(32.05), cInf: 9, focus: P(S, [1.6, 1.4, 43.4]) }, // beside the goal: striker sharp
  { f: 1022, cInf: 11, focus: P(S, [0, 1.6, 46.2]) },
  { f: 1092, cInf: 12, focus: P(S, [0, 1.7, 3.0]) },
  { f: 1176, cInf: 6, focus: P(S, [0.3, 1.3, -40.0]) }, // penalty: taker sharp, goal a little soft
  { f: F(EV.engGoal) + 1, cInf: 0 },
  { f: 1236, cInf: 0 },
  { f: 1306, cInf: 0 },
  { f: 1376, cInf: 10 },                                // booth MS
  { f: 1532, cInf: 0 },                                 // village screen
  { f: 1614, cInf: 9, focus: P(S, [0, 3.8, 61.6]) },    // fans' front rows sharp
  { f: 1730, cInf: 12 },                                // press room
  { f: 1798, cInf: 13 },                                // newspaper sharp, room soft
  { f: 1934, cInf: 12, focus: P(S, [0, 1.1, -1.0]) },
  { f: 2016, cInf: 8, focus: P(VI, [0, 1.6, 6.5]) },
  { f: 2074, cInf: 9 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { off as placeOff };
