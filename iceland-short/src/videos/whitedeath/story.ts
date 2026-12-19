// Timeline of "The White Death": shots timed to the voice (whitedeath-short/voice/words.json), the places (the
// Finnish forest with the farm, the Soviet front / camp, the field hospital), the HUD and the cameras.
export const FPS = 30;
export const TOTAL = 1914; // 63.8 s
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places ----------------
export type PlaceName = "forest" | "front" | "ward";
export const ORIGIN: Record<PlaceName, V3> = { forest: [0, 0, 0], front: [3000, 0, 0], ward: [-3000, 0, 0] };
const off = (p: PlaceName, v: V3): V3 => [v[0] + ORIGIN[p][0], v[1] + ORIGIN[p][1], v[2] + ORIGIN[p][2]];
/** forest landmarks: Simo's hide (the Soviets come from -z), the farm, the flag */
export const HIDE: V3 = [0, 0, 0];
export const FARM: V3 = [-13, 0, 15];
export const FIN_FLAG: V3 = [-8.6, 0, 12.4];
export const SIMO_FARM: V3 = [-6.2, 0, 9.4];
/** the front: the Soviet flag, the camp fire */
export const URS_FLAG: V3 = [5.5, 0, -5];
export const FIRE: V3 = [0, 0, -13];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night" | "moon" | "winter";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: PlaceName; sunAz?: number; sunEl?: number };
const F = (t: number) => Math.round(t * FPS);
const FO = "forest" as PlaceName, FR = "front" as PlaceName, WD = "ward" as PlaceName;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.7), light: "winter", place: FO, sunAz: 70, sunEl: 12 },             // hook: Soviet soldiers afraid of the snow
  { id: 2, a: F(3.7), b: F(10.1), light: "winter", place: FR, sunAz: 75, sunEl: 13 },        // 1939: the Red Army marches past the flag
  { id: 3, a: F(10.1), b: F(14.3), light: "winter", place: FO, sunAz: 65, sunEl: 12 },       // Finland's answer: a tiny farmer, old rifle
  { id: 4, a: F(14.3), b: F(20.1), light: "winter", place: FO, sunAz: 80, sunEl: 11 },       // Simo in white, hidden in the snow, -40
  { id: 5, a: F(20.1), b: F(23.9), light: "winter", place: FO, sunAz: 70, sunEl: 12 },       // Soviet snipers creep in; he found them first
  { id: 6, a: F(23.9), b: F(25.9), light: "winter", place: FO, sunAz: 60, sunEl: 10 },     // they shell the forest
  { id: 7, a: F(25.9), b: F(27.8), light: "golden", place: FO, sunAz: 40, sunEl: 10 },     // next morning: the shots start again
  { id: 8, a: F(27.8), b: F(35.5), light: "night", place: FR, sunAz: 140, sunEl: 40 },     // the camp: 505, the White Death
  { id: 9, a: F(35.5), b: F(39.4), light: "winter", place: FR, sunAz: 70, sunEl: 13 },       // officer scans the snow; scope glint
  { id: 10, a: F(39.4), b: F(43.9), light: "winter", place: FO, sunAz: 10, sunEl: 13 },       // the scope flashes in the sun
  { id: 11, a: F(43.9), b: F(47.6), light: "winter", place: FO, sunAz: 80, sunEl: 11 },      // no scope: iron sights
  { id: 12, a: F(47.6), b: F(50.6), light: "winter", place: FO, sunAz: 80, sunEl: 11 },      // packs the snow: no powder
  { id: 13, a: F(50.6), b: F(52.3), light: "winter", place: FO, sunAz: 80, sunEl: 11 },      // snow in his mouth
  { id: 14, a: F(52.3), b: F(53.6), light: "winter", place: FO, sunAz: 70, sunEl: 12 },      // a Soviet soldier's breath steams
  { id: 15, a: F(53.6), b: F(56.1), light: "night", place: FO, sunAz: 140, sunEl: 40 },    // March: hit in the jaw
  { id: 16, a: F(56.1), b: F(59.0), light: "day", place: WD, sunAz: 120, sunEl: 30 },      // wakes a week later; peace
  { id: 17, a: F(59.0), b: TOTAL, light: "winter", place: FO, sunAz: 65, sunEl: 12 },       // old Simo: "Practice."
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- story events (seconds, from words.json) ----------------
export const T_ = (f: number) => f / FPS;
export const EV = {
  afraid: 1.6, snow: 2.5, y1939: 4.26, invaded: 6.1, finland: 7.2, half: 8.3, answer: 10.16, farmer: 12.3, rifle: 13.5,
  name: 14.34, simo: 14.92, white: 16.12, lay: 17.58, forty: 18.56, waited: 19.48,
  snipers: 20.16, found: 22.76, shelled: 24.32, forest: 25.2, morning: 25.92, again: 27.54,
  days: 28.56, credited: 29.54, n505: 30.22, kills: 31.24, record: 32.2, called: 33.58, wd: 34.52,
  why: 35.54, glint: 38.22, lens: 39.9, sun: 41.3, mirror: 41.86, flashes: 42.46, where: 43.36,
  noscope: 44.9, iron: 46.02, packed: 47.66, powder: 50.02, mouth: 51.64, breath: 52.36, steam: 52.92,
  march: 53.7, jaw: 55.5, woke: 56.24, ended: 58.42, asked: 59.14, oneword: 61.08, practice: 62.32,
};

// ---------------- HUD (on-screen data, drawn by WhiteDeath.tsx) ----------------
export type Hud = {
  counter?: { label: string; v: string; pop: number };
  tag?: { s: string; sub?: string; pop: number; red?: boolean };
  big?: { v: string; sub?: string; pop: number; red?: boolean };
};
/** no on-screen text tags: dates and numbers live on real things in the world (calendars, a thermometer) */
export const hudAt = (_f: number): Hud => ({});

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

/** where people stand per shot (place-relative) */
export const SOV1: V3[] = [[0.2, 0, -21], [-1.0, 0, -22.4], [1.5, 0, -23.2]];
export const SNIPER: V3[] = [[-0.1, 0, -12.6], [1.4, 0, -13.4]];
export const SNIPER10: V3 = [0.8, 0, -14];
export const OFFICER: V3 = [0, 0, 9];
export const MORNING: V3[] = [[0.0, 0, -19], [1.2, 0, -20.2], [2.3, 0, -19.4]];
export const STEAMER: V3 = [0.6, 0, -18];
/** the frost thermometer by Simo's hide; the tear-off calendars (front notice post, by the hide, the ward wall) */
export const THERMO: V3 = [-3.3, 1.2, 1.55]; // on a post behind the hide, above Simo from the low side camera
export const CAL2: V3 = [-3.6, 1.07 + 0.21, 9.4];
export const CAL15: V3 = [2.2, 0.74 + 0.21, -0.9];
export const CAL16: V3 = [-4.13, 1.95, -1.55];
/** Simo's eye behind his iron sights, and where he aims (the sniper's chest; the steaming soldier) */
export const BRASS_AT: V3 = [0.86, 0.03, -0.26], BRASS_CAM: V3 = [1.3, 0.45, -0.55];
export const POV_E: V3 = [0.06, 0.38, -0.34];
export const POV5_T: V3 = [-0.1, 1.3, -11.6];
export const POV14_T: V3 = [0.6, 1.3, -18];
export const FIRE5 = 22.08, FIRE14 = 52.7;
/** the frames seen down Simo's sights (WhiteDeath.tsx darkens everything outside a round sight picture) */
export const POV_WIN: [number, number][] = [[21.7, 22.17], [52.6, 52.98]];
/** the macro inserts (Yarnhub-style cut-ins): the bolt worked after the shot, the empty case landing in the snow */
export const INSERTS: [number, number][] = [[44.45, 45.3], [50.08, 50.6]];
export const insertAt = (f: number) => INSERTS.some(([a, b]) => f >= Math.round(a * FPS) && f < Math.round(b * FPS));
export const povAt = (f: number) => POV_WIN.some(([a, b]) => f >= Math.round(a * FPS) && f < Math.round(b * FPS));

const CAMS: Record<number, Key[]> = {
  // 1: low in the snow at the edge of the forest, the soldiers stare at the white
  1: [{ f: 0, s: (f) => dolly(FO, [1.6, 1.45, -14.4], [0.3, 1.15, -22.2], pushK(f, 0, 0.003), { fov: 44 }) }],
  // 2: the column marches past the red flag; crane in on the flag then on the men
  2: [
    { f: F(3.7), s: (f) => dolly(FR, [-3.35, 1.42, 10.35], [-3.6, 1.27, 9.4], pushK(f, F(3.7), 0.004), { fov: 40 }) },
    { f: F(5.0), dur: 34, s: (f) => dolly(FR, [-6, 3.2, 13], [3, 3.0, -3], pushK(f, F(5.0), 0.0012), { fov: 46 }) },
    { f: F(7.9), dur: 40, s: (f) => dolly(FR, [-1.5, 1.7, 9], [2, 1.6, 0], pushK(f, F(7.9), 0.0015), { fov: 44 }) },
  ],
  // 3: the farm, a tiny farmer with an old rifle
  3: [{ f: F(10.1), s: (f) => dolly(FO, [-3.6, 1.25, 4.0], [-6.6, 1.5, 10.6], pushK(f, F(10.1), 0.0035), { fov: 42 }) }],
  // 4: low by the snow at his side: the whole white shape stretched out behind the rifle ... closer, from the front
  //    quarter, for the -40 and the wait (Yarnhub-style low side shots)
  4: [
    { f: F(14.3), s: (f) => dolly(FO, [5.2, 0.62, -1.0], [0, 0.2, 0.0], pushK(f, F(14.3), 0.0015), { fov: 42 }) },
    { f: F(17.0), dur: 30, s: (f) => dolly(FO, [4.0, 0.52, 2.2], [0, 0.22, -0.25], pushK(f, F(17.0), 0.002), { fov: 42 }) },
    // zoom in to the thermometer behind him (-40) ... and back out to the sniper
    { f: F(18.05), dur: 14, s: () => dolly(FO, [4.0, 0.52, 2.2], [THERMO[0], THERMO[1] + 0.33, THERMO[2]], 1, { fov: 5.5 }) },
    { f: F(19.15), dur: 16, s: (f) => dolly(FO, [4.0, 0.53, 2.2], [0, 0.22, -0.25], pushK(f, F(19.15), 0.003), { fov: 42 }) },
  ],
  // 5: the snipers creep in from the Soviet side
  5: [
    { f: F(20.1), s: (f) => dolly(FO, [1.3, 1.5, -6.2], [0.6, 0.85, -15.3], pushK(f, F(20.1), 0.002), { fov: 50 }) },
    // down Simo's iron sights onto the first sniper ... the shot
    { f: F(21.7), cut: true, s: () => dolly(FO, POV_E, [POV5_T[0], POV5_T[1] + 1.0, POV5_T[2]], 1, { fov: 28 }) },
    { f: F(22.17), cut: true, s: (f) => dolly(FO, [1.3, 1.5, -6.2], [0.6, 0.85, -15.3], pushK(f, F(20.1), 0.002), { fov: 50 }) },
  ],
  // 6: dusk shelling, wide over the forest
  6: [{ f: F(23.9), s: (f) => dolly(FO, [-4, 3.4, 9], [0, 2.0, -6], pushK(f, F(23.9), 0.0015), { fov: 50, roll: -0.03 }) }],
  // 7: morning, the men relax ... a shot rings out
  7: [{ f: F(25.9), s: (f) => dolly(FO, [1.6, 1.55, -10.4], [1.2, 1.15, -19.6], pushK(f, F(25.9), 0.002), { fov: 46 }) }],
  // 8: the camp at night, men huddled at the fire
  8: [
    { f: F(27.8), s: (f) => dolly(FR, [1.2, 1.7, -5.5], [0, 1.0, -13], pushK(f, F(27.8), 0.0012), { fov: 42 }) },
    { f: F(33.4), dur: 30, s: (f) => dolly(FR, [0.4, 1.35, -8.2], [0, 1.2, -13], pushK(f, F(33.4), 0.002), { fov: 40, roll: 0.03 }) },
  ],
  // 9: the officer scans the snow with binoculars (seen from the forest side)
  9: [{ f: F(35.5), s: (f) => dolly(FR, [0.7, 1.75, 13.4], [0, 1.65, OFFICER[2]], pushK(f, F(35.5), 0.003), { fov: 40 }) }],
  // 10: close on a Soviet sniper's scope, the sun behind the camera's shoulder
  10: [{ f: F(39.4), s: (f) => dolly(FO, [3.6, 1.5, -11.3], [0.6, 1.35, -14], pushK(f, F(39.4), 0.002), { fov: 40 }) }],
  // 11: iron sights: low from the front quarter, the whole of him behind the rifle
  11: [
    { f: F(43.9), s: (f) => dolly(FO, [3.6, 0.7, -2.6], [0, 0.25, -0.35], pushK(f, F(43.9), 0.002), { fov: 40 }) },
    // insert: macro on the receiver as he works the bolt (no scope on top: iron sights only)
    { f: F(INSERTS[0][0]), cut: true, s: (f) => dolly(FO, [0.6, 0.48, -0.56], [0.12, 0.34, -0.33], pushK(f, F(INSERTS[0][0]), 0.004), { fov: 36 }) },
    { f: F(INSERTS[0][1]), cut: true, s: (f) => dolly(FO, [3.6, 0.7, -2.6], [0, 0.25, -0.35], pushK(f, F(43.9), 0.002), { fov: 40 }) },
  ],
  // 12: he packs the snow down in front of the muzzle: low side, the whole body
  12: [
    { f: F(47.6), s: (f) => dolly(FO, [4.8, 0.6, -0.6], [0, 0.2, -0.2], pushK(f, F(47.6), 0.0018), { fov: 42 }) },
    // insert: down in the snow as the empty case drops among the others
    { f: F(INSERTS[1][0]), cut: true, s: (f) => dolly(FO, BRASS_CAM, BRASS_AT, pushK(f, F(INSERTS[1][0]), 0.004), { fov: 32 }) },
  ],
  // 13: snow in his mouth: low from the front quarter
  13: [{ f: F(50.6), s: (f) => dolly(FO, [3.5, 0.5, -1.75], [0.05, 0.28, -0.25], pushK(f, F(50.6), 0.003), { fov: 38 }) }],
  // 14: a Soviet soldier's breath steams in the cold
  14: [
    { f: F(52.3), s: (f) => dolly(FO, [1.6, 1.55, -15.6], [0.6, 1.5, -18], pushK(f, F(52.3), 0.004), { fov: 38 }) },
    { f: F(52.6), cut: true, s: () => dolly(FO, POV_E, [POV14_T[0], POV14_T[1] + 1.25, POV14_T[2]], 1, { fov: 24 }) },
    { f: F(52.98), cut: true, s: (f) => dolly(FO, [1.6, 1.55, -15.6], [0.6, 1.5, -18], pushK(f, F(52.3), 0.004), { fov: 38 }) },
  ],
  // 15: night, March
  15: [
    { f: F(53.6), s: (f) => dolly(FO, [2.52, 1.02, -1.8], [2.2, 0.95, -0.9], pushK(f, F(53.6), 0.004), { fov: 40 }) },
    { f: F(54.6), dur: 14, s: (f) => dolly(FO, [4.8, 0.62, -0.4], [0, 0.2, -0.05], pushK(f, F(54.6), 0.003), { fov: 42, roll: -0.02 }) },
  ],
  // 16: the field hospital
  16: [{ f: F(56.1), s: (f) => dolly(WD, [2.0, 1.45, 1.3], [-0.35, 1.05, 0], pushK(f, F(56.1), 0.0025), { fov: 42 }) }],
  // 17: years later at the farm: the reporter and old Simo
  17: [{ f: F(59.0), s: (f) => dolly(FO, [-3.9, 1.5, 4.0], [-5.6, 1.35, 9.2], pushK(f, F(59.0), 0.002), { fov: 44 }) }],
};

// impact kicks: image offset flips sign every frame, decays to 0 in 7 f
const KICKS: [number, number][] = [[22.08, 1.6], [52.7, 1.6], [EV.found, 0.6], [EV.shelled, 1.2], [24.9, 1.0], [25.45, 1.2], [EV.again, 0.7], [EV.jaw, 1.0]];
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

// ---------------- lens: a soft background in the close-ups ----------------
// Ricks-style: the background melts away in every medium shot (wide establishing shots stay crisper)
// (cInf = blur radius in px at 1080x1920 of things at infinity)
const DOF_ON: Record<number, number> = { 1: 16, 2: 6, 3: 18, 4: 30, 5: 12, 6: 14, 7: 16, 8: 16, 9: 18, 10: 20, 11: 30, 12: 30, 13: 28, 14: 20, 15: 24, 16: 12, 17: 18 };
/** down the sights: focus on the target, so the rear-sight notch is a soft dark shape and the front post just soft */
export const dofAt = (f: number) => ({ cInf: povAt(f) ? 0.24 : insertAt(f) ? 26 : DOF_ON[shotAt(f).id] ?? 0, focus: undefined as undefined | ((f: number) => V3) });
export { off as placeOff };
