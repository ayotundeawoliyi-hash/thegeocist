// Timeline of "The Ball Every Goalkeeper Hated": shots timed to the voice (jabulani-short/voice/words.json), the places
// (stadium, supermarket = clinic slot, studio = stage slot, wind-tunnel lab = press slot), ball flights, scoreboard
// states, the hero-ball beats in the studio, the smoke in the tunnel, the cameras and the lens.
export const FPS = 30;
export const TOTAL = 2103;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
export type PlaceName = "stadium" | "village" | "clinic" | "stage" | "press";
export const ORIGIN: Record<PlaceName, V3> = {
  stadium: [0, 0, 0], village: [4000, 0, 0], clinic: [-2000, 0, 0], stage: [0, 0, -3000], press: [-2000, 0, 400],
};
const off = (p: PlaceName, v: V3): V3 => [v[0] + ORIGIN[p][0], v[1] + ORIGIN[p][1], v[2] + ORIGIN[p][2]];
export const PITCH = { hw: 34, hl: 52.5 };
export const GOAL = { hw: 3.66, h: 2.44, d: 2.0 };
export const STAND = { gap: 7.5, y0: 1.2, run: 26, rise: 16.8 };
/** terraces: NROW stepped rows of depth RD; row k's tread sits at treadY(k) */
export const NROW = 30, RD = STAND.run / NROW;
export const treadY = (k: number) => STAND.y0 + ((k + 1) * STAND.rise) / NROW;
export const standY = (d: number) => treadY(Math.max(0, Math.min(NROW - 1, Math.floor(d / RD))));
export const SCOREBOARD: V3 = [0, 31, 76];
export const BOOTH: V3 = [-70.5, 19.2, 0];
export const SCREEN: V3 = [0, 0, 0];
export const LAB_YC = 1.9, LAB_A = 0.42;
/** studio blueprint card centre (shot 6): above the ball in the upper half of the frame */
export const BP: V3 = [0, 3.75, -3.0];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: PlaceName; sunAz?: number; sunEl?: number };
const S = "stadium" as PlaceName, MK = "clinic" as PlaceName, ST = "stage" as PlaceName, LAB = "press" as PlaceName;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 148, light: "day", place: S, sunAz: 130, sunEl: 38 },        // aerial over the stadium -> the new ball
  { id: 2, a: 148, b: 204, light: "day", place: S, sunAz: 120, sunEl: 34 },      // "Jabulani": macro on the ball
  { id: 3, a: 204, b: 280, light: "day", place: S, sunAz: 140, sunEl: 34 },      // "to celebrate": fans with vuvuzelas
  { id: 4, a: 280, b: 343, light: "day", place: S, sunAz: 120, sunEl: 32 },      // "Goalkeepers did not celebrate"
  { id: 5, a: 343, b: 438, light: "day", place: ST, sunAz: 40, sunEl: 50 },      // classic ball: 32 panels fly apart
  { id: 6, a: 438, b: 628, light: "day", place: ST, sunAz: 40, sunEl: 50 },      // 8 panels, heat, rounder, smoother, paper
  { id: 7, a: 628, b: 795, light: "day", place: S, sunAz: 140, sunEl: 34 },      // dipped, rose, swerved
  { id: 8, a: 795, b: 912, light: "day", place: MK, sunAz: 30, sunEl: 60 },      // the supermarket ball
  { id: 9, a: 912, b: 1011, light: "day", place: LAB, sunAz: 30, sunEl: 55 },    // scientists, wind tunnel
  { id: 10, a: 1011, b: 1188, light: "day", place: LAB, sunAz: 30, sunEl: 55 },  // seams: tiny swirls, steady
  { id: 11, a: 1188, b: 1410, light: "day", place: LAB, sunAz: 30, sunEl: 55 },  // smooth: 70-80 km/h, the air goes wild
  { id: 12, a: 1410, b: 1566, light: "day", place: S, sunAz: 120, sunEl: 30 },   // a typical free kick
  { id: 13, a: 1566, b: 1716, light: "day", place: S, sunAz: 130, sunEl: 36 },   // high above sea level
  { id: 14, a: 1716, b: 1811, light: "day", place: S, sunAz: 140, sunEl: 32 },   // flew faster, moved even more
  { id: 15, a: 1811, b: 1880, light: "day", place: ST, sunAz: 40, sunEl: 50 },   // the final: painted gold
  { id: 16, a: 1880, b: 1938, light: "golden", place: S, sunAz: 150, sunEl: 16 }, // Spain won, one nil
  { id: 17, a: 1938, b: 2058, light: "day", place: ST, sunAz: 40, sunEl: 50 },  // four years later: six panels
  { id: 18, a: 2058, b: TOTAL, light: "day", place: S, sunAz: 120, sunEl: 32 },  // a lot more grip: the clean catch
];
export const XFADE: Record<number, number> = { 5: 8, 7: 8, 8: 8, 9: 8, 12: 8, 15: 8, 16: 8, 17: 8, 18: 6 };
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
  ball: 4.0, jab: 5.42, celebrate: 8.24, notCelebrate: 10.18, n32: 12.72, eight: 15.7, glued: 16.0, heat: 17.14,
  rounder: 17.88, smoother: 18.7, perfect: 19.42, paper: 20.12, started: 21.18, dipped: 22.48, rose: 23.52, swerved: 24.4, last: 25.36,
  supermarket: 29.44, nasa: 31.4, tunnel: 32.52, found: 33.72, seams: 35.44, swirls: 37.1, steady: 38.58, smooth: 40.66,
  v70: 42.14, v80: 42.86, kmh: 43.28, wild: 45.84, again70: 47.22, freeKick: 51.2, worse: 52.4, high: 54.44, thin: 56.58,
  faster: 58.1, more: 59.18, final: 60.58, gold: 61.88, spain: 62.78, oneNil: 63.8, years: 64.96, six: 67.4, grip: 69.1,
};

// ---------------- ball flights (stadium): catmull-rom through [t, x, y, z] keys + optional knuckle wobble ----------------
export type BallKey = [number, number, number, number];
type Flight = { keys: BallKey[]; wobble?: number; spin?: number; kind?: "jab" | "six" | "gold" };
export const FLIGHTS: Record<number, Flight> = {
  1: { keys: [[0, 0, 0.17, 0], [99, 0, 0.17, 0]], spin: 0 },
  2: { keys: [[0, 0, 0.17, 0], [99, 0, 0.17, 0]], spin: 0 },
  7: { keys: [[22.15, 2.0, 0.17, -28.2], [22.36, 1.75, 1.7, -31.2], [22.62, 1.5, 0.75, -35.0], [23.45, 0.9, 2.35, -41.0], [24.3, -1.2, 1.9, -46.4], [24.62, -1.5, 1.7, -48.4], [25.35, 2.0, 1.25, -52.35], [25.5, 2.1, 0.9, -53.4], [25.9, 2.2, 0.17, -53.6], [30, 2.2, 0.17, -53.6]], spin: 9 },
  12: { keys: [[51.2, 5.2, 0.17, -31.6], [51.5, 4.1, 2.45, -37.8], [51.85, 2.3, 2.15, -45.5], [52.12, 0.9, 1.35, -52.35], [52.3, 0.8, 0.9, -53.4], [53, 0.8, 0.17, -53.6]], wobble: 0.22, spin: 1.5 },
  14: { keys: [[57.3, -7.5, 0.17, -14.0], [58.0, -4.0, 3.6, -30.0], [58.6, 2.4, 2.6, -43.5], [59.15, -1.8, 1.7, -52.35], [59.3, -1.9, 1.2, -53.4], [60, -1.9, 0.17, -53.6]], wobble: 0.3, spin: 6 },
  18: { keys: [[68.55, 0.4, 1.5, -43.5], [68.95, 0.05, 1.32, -50.85], [70.2, 0.05, 1.32, -50.85]], spin: 4, kind: "six" },
};
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
export const ballAt = (id: number, t: number): { p: V3; spin: number; kind: "jab" | "six" | "gold" } | null => {
  const F = FLIGHTS[id];
  if (!F) return null;
  const K = F.keys, kind = F.kind ?? "jab";
  if (t <= K[0][0]) return { p: [K[0][1], K[0][2], K[0][3]], spin: 0, kind };
  let i = 1; while (i < K.length - 1 && t > K[i][0]) i++;
  const a = K[Math.max(0, i - 2)], b = K[i - 1], c = K[i], d = K[Math.min(K.length - 1, i + 1)];
  const u = clamp01((t - b[0]) / (c[0] - b[0]));
  const p: V3 = [cr(a[1], b[1], c[1], d[1], u), cr(a[2], b[2], c[2], d[2], u), cr(a[3], b[3], c[3], d[3], u)];
  const inAir = t < K[K.length - 2][0];
  if (F.wobble && inAir && t > K[0][0]) { p[0] += F.wobble * Math.sin(t * 23) * Math.sin(t * 7.1); p[1] += 0.6 * F.wobble * Math.sin(t * 19 + 1); }
  p[1] = Math.max(0.17, p[1]);
  return { p, spin: (Math.min(t, K[K.length - 2][0]) - K[0][0]) * (F.spin ?? 10), kind };
};
/** net bulge 0..1 for the goal at z sign s: decays after the ball hits */
export const netHit = (id: number, t: number) => {
  const F = FLIGHTS[id];
  const hitK = F ? F.keys.find((k) => Math.abs(k[3]) > 53.0) : undefined;
  if (!hitK || id === 18) return { s: 0, k: 0, x: 0 };
  const th = hitK[0] - 0.12, u = t - th;
  return { s: Math.sign(hitK[3]), k: u < 0 ? 0 : Math.exp(-u * 3.2) * Math.cos(u * 14) * 0.7 + (u < 0.12 ? (u / 0.12) * 0.3 : 0.3 * Math.exp(-u * 2)), x: hitK[1] };
};

/** scoreboard per shot */
export type BoardSpec = { a: string; b: string; sa: number; sb: number; clock: string; prev?: [number, number]; at?: number };
const VENUE = "SOCCER CITY · JOHANNESBURG";
export const boardAt = (id: number, t: number): (BoardSpec & { venue: string }) => {
  if (id === 16) return { a: "ESP", b: "NED", sa: 1, sb: 0, clock: "FULL TIME", venue: VENUE };
  if (id === 7) return { a: "RSA", b: "MEX", sa: t > 25.45 ? 1 : 0, sb: 0, clock: `55:${String(Math.min(59, Math.floor((t - 20) * 3 + 2))).padStart(2, "0")}`, venue: VENUE };
  if (id === 12 || id === 14) return { a: "RSA", b: "MEX", sa: 1, sb: 0, clock: id === 12 ? "71:12" : "78:40", venue: VENUE };
  return { a: "RSA", b: "MEX", sa: 0, sb: 0, clock: "00:00", venue: VENUE };
};

// ---------------- studio beats ----------------
/** which hero ball shows in a studio shot, how far apart its panels are, the seam glow, the blueprint, the slide */
export const heroAt = (id: number, t: number) => {
  if (id === 5) { const u = smooth((t - (EV.n32 - 0.15)) / 0.55); return { kind: "classic" as const, explode: u * (1 - 0.15 * smooth((t - 13.6) / 0.6)), glow: 0, print: 0, x: 0, spin: t * 0.5 }; }
  if (id === 6) {
    const join = smooth((t - EV.glued) / 1.15), glow = clamp01((t - EV.glued - 0.4) / 0.4) * (1 - smooth((t - EV.heat - 0.4) / 0.8));
    const print = smooth((t - (EV.rounder - 0.45)) / 0.45);
    return { kind: "jab" as const, explode: 1 - join, glow, print, x: 0, spin: t * 0.45 + 0.6 * smooth((t - EV.rounder) / 1.2) };
  }
  if (id === 15) { const g = smooth((t - (EV.gold - 0.15)) / 0.4); return { kind: g > 0.5 ? ("gold" as const) : ("jab" as const), explode: 0, glow: g > 0.5 ? 0 : 2 * g, print: 0, x: 0, spin: t * 0.5 }; }
  if (id === 17) { const u = smooth((t - (EV.six - 0.25)) / 0.45) * (1 - smooth((t - (EV.six + 0.9)) / 0.5)); return { kind: "six" as const, explode: 0.3 * u, glow: 0, print: 0, x: 0, spin: t * 0.5 }; }
  return null;
};
/** tunnel smoke: wildness 0..1, brightness, which ball, speed shown on the dial */
export const smokeAt = (id: number, t: number) => {
  if (id === 9) return { wild: 0.15, k: 0.9, ball: "jab" as const, speed: 30 };
  if (id === 10) return { wild: 0, k: 1, ball: "classic" as const, speed: 60 };
  if (id === 11) {
    const v = 40 + 30 * smooth((t - (EV.v70 - 0.6)) / 0.6) + 10 * smooth((t - (EV.v80 - 0.25)) / 0.5);
    return { wild: smooth((t - (EV.wild - 1.0)) / 0.9), k: 1, ball: "jab" as const, speed: v };
  }
  return { wild: 0, k: 0, ball: "jab" as const, speed: 0 };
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
const F = (t: number) => Math.round(t * FPS);
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** look at the ball (smoothed toward a fixed aim) */
const ballLook = (id: number, f: number, aim: V3, k = 0.7): V3 => { const b = ballAt(id, f / FPS); return b ? lerp3(aim, b.p, k) : aim; };

const CAMS: Record<number, Key[]> = {
  // 1 high over the stadium and the highveld, crane down into the bowl and onto the ball on the centre spot
  1: [
    { f: 0, s: (f) => dolly(S, [150, 120, 205], [0, 6, 0], pushK(f, 0, 0.0016), { fov: 46 }) },
    { f: 34, dur: 96, s: (f) => dolly(S, [2.2, 0.75, 4.4], [0, 0.22, 0], pushK(f, 120, 0.002), { fov: 40, roll: 0.02 }) },
  ],
  // 2 macro on the ball, a slow orbit
  2: [{ f: 148, s: (f) => { const a = 0.9 + (f - 148) * 0.004; return { pos: [Math.sin(a) * 0.72, 0.36, Math.cos(a) * 0.72], look: [0, 0.18, 0], fov: 34, roll: -0.02 }; } }],
  // 3 the north end: fans with vuvuzelas in the front rows
  3: [
    { f: 200, s: (f) => dolly(S, [1.6, 2.5, 52.0], [0, 3.4, 61.5], pushK(f, 200, 0.0022), { fov: 42 }) },
    { f: F(EV.celebrate) - 12, dur: 24, s: (f) => dolly(S, [0.8, 2.6, 54.4], [-0.4, 3.6, 61.5], pushK(f, 236, 0.002), { fov: 40, roll: 0.03 }) },
  ],
  // 4 the keeper in his goal, arms crossed
  4: [{ f: 278, s: (f) => dolly(S, [1.0, 1.35, -46.2], [0, 1.25, -51.6], pushK(f, 278, 0.003), { fov: 40, roll: -0.02 }) }],
  // 5 studio: the classic ball, panels fly apart
  5: [
    { f: 339, s: (f) => dolly(ST, [1.2, 2.0, 5.6], [0, 1.6, 0], pushK(f, 339, 0.0015), { fov: 40 }) },
    { f: F(EV.n32) - 6, dur: 26, s: (f) => dolly(ST, [1.6, 2.3, 7.6], [0, 1.7, 0], pushK(f, 375, 0.0012), { fov: 42, roll: 0.02 }) },
  ],
  // 6 studio: 8 panels assemble with heat, push on "rounder", the blueprint slides in behind
  6: [
    { f: 434, s: (f) => dolly(ST, [-1.0, 2.0, 6.8], [0, 1.6, 0], pushK(f, 434, 0.0012), { fov: 42 }) },
    { f: F(EV.heat) - 6, dur: 20, s: (f) => dolly(ST, [-0.4, 1.8, 4.6], [0, 1.6, 0], pushK(f, 514, 0.0015), { fov: 40, roll: -0.02 }) },
    { f: F(EV.rounder) - 14, dur: 26, s: (f) => dolly(ST, [0.25, 2.5, 9.6], [0.0, 2.6, -1.0], pushK(f, 522, 0.0010), { fov: 42 }) },
  ],
  // 7 behind the striker, the camera flies after the ball as it dips, rises and swerves past the keeper
  7: [
    { f: 624, s: (f) => dolly(S, [4.6, 1.7, -21.5], [0.2, 1.1, -40], pushK(f, 624, 0.0008), { fov: 40 }) },
    { f: F(22.2), dur: 60, s: (f) => ({ pos: lerp3([4.0, 1.7, -24.0], [2.6, 1.6, -40.5], glide((f - F(22.2)) / 92)), look: ballLook(7, f, [0.6, 1.3, -52], 0.55), fov: 42, roll: 0.02 }) },
  ],
  // 8 supermarket: the keeper by the bargain bin
  8: [
    { f: 791, s: (f) => dolly(MK, [2.9, 1.5, 6.0], [1.75, 1.05, 1.1], pushK(f, 791, 0.0016), { fov: 44 }) },
    { f: F(EV.supermarket) - 12, dur: 24, s: (f) => dolly(MK, [3.3, 1.6, 6.4], [1.85, 0.95, 0.9], pushK(f, 885, 0.0012), { fov: 48, roll: 0.03 }) },
  ],
  // 9 the lab: wide over the scientists to the tunnel
  9: [
    { f: 908, s: (f) => dolly(LAB, [3.2, 3.4, 14.5], [0, 2.1, 0], pushK(f, 908, 0.0015), { fov: 50 }) },
    { f: F(EV.tunnel) - 12, dur: 26, s: (f) => dolly(LAB, [0.8, 2.2, 7.0], [0, 1.9, 0], pushK(f, 980, 0.0015), { fov: 44, roll: -0.02 }) },
  ],
  // 10 through the glass: the seamed ball, steady smoke; push in on the swirls
  10: [
    { f: 1011, s: (f) => dolly(LAB, [0.2, LAB_YC, 4.6], [0.2, LAB_YC, 0], pushK(f, 1011, 0.0012), { fov: 40 }) },
    { f: F(EV.swirls) - 14, dur: 28, s: (f) => dolly(LAB, [0.25, LAB_YC + 0.1, 4.6], [0.2, LAB_YC + 0.1, 0], pushK(f, 1100, 0.0008), { fov: 40, roll: 0.02 }) },
  ],
  // 11 the 2010 ball in the tunnel, the dial climbs, the wake goes wild
  11: [
    { f: 1188, s: (f) => dolly(LAB, [0.4, LAB_YC + 0.1, 4.8], [0.4, LAB_YC, 0], pushK(f, 1188, 0.0012), { fov: 42 }) },
    { f: F(EV.wild) - 26, dur: 30, s: (f) => dolly(LAB, [0.35, LAB_YC, 4.8], [0.3, LAB_YC, 0], pushK(f, 1350, 0.0010), { fov: 44, roll: -0.03 }) },
  ],
  // 12 the free kick from behind the taker, over the wall
  12: [
    { f: 1406, s: (f) => dolly(S, [7.8, 1.7, -25.6], [2.6, 1.3, -46], pushK(f, 1406, 0.0007), { fov: 40 }) },
    { f: F(51.15), dur: 22, s: (f) => ({ pos: lerp3([7.6, 1.75, -26.6], [6.0, 2.0, -31.5], glide((f - F(51.15)) / 30)), look: ballLook(12, f, [1.0, 1.4, -52], 0.5), fov: 40, roll: -0.02 }) },
  ],
  // 13 lift from the pitch high over the stadium; the altitude ruler stands beside it
  13: [
    { f: 1566, s: (f) => dolly(S, [30, 10, -20], [0, 6, 0], pushK(f, 1566, 0.001), { fov: 46 }) },
    { f: 1578, dur: 90, s: (f) => dolly(S, [300, 210, 360], [90, 90, 0], pushK(f, 1660, 0.0008), { fov: 50 }) },
  ],
  // 14 side-on: a long shot flies fast and moves even more
  14: [{ f: 1712, s: (f) => ({ pos: lerp3([12.5, 1.6, -19], [8.5, 1.8, -30], glide((f - 1712) / 95)), look: ballLook(14, f, [-1, 1.6, -46], 0.6), fov: 46, roll: 0.02 }) }],
  // 15 studio: the ball turns gold
  15: [{ f: 1807, s: (f) => dolly(ST, [0.9, 1.9, 4.6], [0, 1.6, 0], pushK(f, 1807, 0.002), { fov: 40 }) }],
  // 16 the final: Spain celebrate under the scoreboard
  16: [{ f: 1876, s: (f) => dolly(S, [1.2, 1.7, 37.0], [0, 10, 66], pushK(f, 1876, 0.0012), { fov: 60, roll: 0.02 }) }],
  // 17 studio: the 2014 ball, six panels
  17: [
    { f: 1934, s: (f) => dolly(ST, [-1.0, 2.0, 5.6], [0, 1.6, 0], pushK(f, 1934, 0.0015), { fov: 40 }) },
    { f: F(EV.six) - 10, dur: 24, s: (f) => dolly(ST, [0.6, 2.1, 6.2], [0, 1.6, 0], pushK(f, 2022, 0.0015), { fov: 42, roll: 0.02 }) },
  ],
  // 18 the clean catch
  18: [{ f: 2055, s: (f) => dolly(S, [1.1, 1.45, -47.6], [0, 1.3, -51.2], pushK(f, 2055, 0.003), { fov: 40, roll: -0.02 }) }],
};

// impact kicks: image offset flips sign every frame, decays to 0 in 7 f
const KICKS: [number, number][] = [[EV.n32, 0.6], [EV.heat, 0.4], [25.42, 1.0], [52.18, 0.9], [59.22, 0.9], [EV.gold, 0.5], [EV.spain, 0.7], [68.95, 0.8], [EV.wild, 0.5]];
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
  { f: 0, cInf: 0 }, { f: 60, dur: 60, cInf: 3, focus: P(S, [0, 0.2, 0]) },
  { f: 148, cInf: 4, focus: P(S, [0, 0.18, 0]) },
  { f: 204, cInf: 1.5 }, { f: 280, cInf: 2, focus: P(S, [0, 1.2, -51.4]) },
  { f: 343, cInf: 0 }, { f: 628, cInf: 0 }, { f: 795, cInf: 0 }, { f: 912, cInf: 0 }, { f: 1011, cInf: 0 },
  { f: 1410, cInf: 0 }, { f: 1566, cInf: 0 }, { f: 1811, cInf: 0 }, { f: 1880, cInf: 1.5, focus: P(S, [0, 1.4, 46]) }, { f: 1938, cInf: 0 },
  { f: 2058, cInf: 2, focus: P(S, [0, 1.3, -51.2]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { off as placeOff };
