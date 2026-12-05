// Shot list for "Pay a grandma to beat up your enemy" (Hong Kong villain hitting), timed to the narration (words.ts).
// Street frame: stalls at z -2 (main granny at x 3), customers stand at C0 left of her mat; office frame: OFFICE offset.
import type { Act } from "./cast";
import { STALLS, MAIN } from "./street";
import { TONY_DESK, GARY_DESK, FRIDGE } from "./office";

export const FPS = 30;
export const END = 62.2;
export const TOTAL = Math.round(END * FPS);
export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll?: number };
export type Tod = "night" | "dusk" | "day" | "morning";
export type Shot = { key: string; a: number; b: number; tod: Tod; office?: boolean; cam: (u: number, t: number) => Cam; cast?: (t: number) => Act[]; dof?: number; shake?: (t: number) => number; focus?: V3 };

export const cl = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
export const out3 = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const bc = (u: number) => 0.72 * out3(u * 3) + 0.28 * cl(u);
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** burst-then-creep move */
const mv = (p0: V3, p1: V3, l0: V3, l1: V3, fov: number, roll = 0) => (u: number): Cam => { const k = bc(u); return { pos: lerp(p0, p1, k), look: lerp(l0, l1, k), fov, roll }; };
/** smooth even move */
const sm = (p0: V3, p1: V3, l0: V3, l1: V3, fov: number, roll = 0) => (u: number): Cam => { const k = ease(u); return { pos: lerp(p0, p1, k), look: lerp(l0, l1, k), fov, roll }; };
/** face timeline: [[time, face], ...] */
export const fz = (t: number, tl: [number, string][]) => { let f = tl[0][1]; for (const [s, k] of tl) if (t >= s - 0.07) f = k; return f; };
const walk = (t: number, k = 1) => 0.05 * k * Math.abs(Math.sin(t * 9));

// ---------------- people + places ----------------
export const C0 = { x: 2.0, z: -0.55 };                       // the customer spot (left of the main granny's mat)
export const GRANNY_IDS = ["g1", "g2", "g3", "granny", "g4", "g5"];
/** strike beats: the slipper comes down on these times (s) */
export const HITS = [4.3, 21.22, 21.64, 22.18, 33.6, 34.02, 36.92, 37.3, 38.06];
const hitK = (t: number, ph = 0) => { for (const h of HITS) { const d = t - (h + ph); if (d > -0.16 && d < 0.1) return d < 0 ? "raise" : "strike"; } return null; };
/** a granny at stall i: smacking pose at the beats (or continuously when busy) */
const granny = (i: number, t: number, o: { busy?: boolean; face?: string; flip?: boolean } = {}): Act => {
  const id = GRANNY_IDS[i], x = STALLS[i], main = i === 3;
  let pose = hitK(t, i === 3 ? 0 : (i - 3) * 0.07);
  if (!pose && o.busy) pose = Math.floor((t + i * 0.37) * 3.4) % 2 ? "raise" : "strike";
  const f = o.face ?? (pose ? (main ? "yell" : "yell") : main ? "content" : "bored");
  const k = pose ? `${id}_${pose}_${main ? f : ["yell", "content", "bored"].includes(f) ? f : "yell"}` : main ? `granny_rest_${f}` : `${id}_rest_bored`;
  return { k, x, z: -2.0, flip: o.flip ?? (main || i % 2 === 0), hop: pose === "strike" ? -0.01 : 0 };
};
const grannies = (t: number, o: { busy?: boolean; skip?: number } = {}) => GRANNY_IDS.map((_, i) => i === o.skip ? null : granny(i, t, o)).filter(Boolean) as Act[];
/** customers standing at the other stalls (each holding a doll) */
const customers = (t: number) => [0, 1, 2, 4, 5].map((i, j) => ({ k: `crowd_${[2, 7, 12, 17, 22][j]}`, x: STALLS[i] - 1.0, z: -0.6, flip: false, hop: 0.01 * Math.sin(t * 2 + j) }));
/** the 200-person line on the busiest day: head at C0, snakes along the pavement under the deck */
export const linePos = (i: number): [number, number] => {
  const step = 0.62; if (i === 0) return [C0.x, C0.z]; const d = i * step;
  const L1 = 57; if (d < L1) return [C0.x - d, -0.25 + 0.06 * Math.sin(i * 1.7)];
  const L2 = 56; if (d < L1 + 1.4) return [C0.x - L1, -0.25 + (d - L1)]; if (d < L1 + 1.4 + L2) return [C0.x - L1 + (d - L1 - 1.4), 1.15 + 0.06 * Math.sin(i * 1.3)];
  return [C0.x - 1 - (d - L1 - 1.4 - L2), 2.55 + 0.06 * Math.sin(i)];
};
const line = (t: number, from = 2, n = 220) => { const out: Act[] = []; for (let i = from; i < n; i++) { const [x, z] = linePos(i); out.push({ k: `crowd_${(i * 7) % 40}`, x, z, flip: (i * 13) % 5 > 1, hop: 0.012 * Math.max(0, Math.sin(t * 3 + i)) }); } return out; };
/** passers-by on the pavements + crossing */
const walkers = (t: number, n = 14) => { const out: Act[] = []; for (let i = 0; i < n; i++) { const dir = i % 2 ? 1 : -1, z = [3.4, 17.6, 18.8, 3.0][i % 4], x = ((i * 9.7 + dir * t * 1.3) % 80 + 80) % 80 - 40;
  out.push({ k: `crowd_${(i * 11 + 3) % 40}`, x, z, flip: dir < 0, hop: walk(t + i) }); } return out; };
// office
const desk = (d: { x: number; z: number }) => ({ x: d.x + 0.62, z: d.z + 0.95 });
export const T0 = desk(TONY_DESK), G0 = desk(GARY_DESK);
const workers = (t: number): Act[] => [{ k: "crowd_01", ...desk({ x: -6.4, z: -3.2 }), hop: 0 }, { k: "crowd_04", ...desk({ x: -2.6, z: -3.2 }) }, { k: "crowd_09", ...desk({ x: -6.4, z: 1.5 }), flip: true }, { k: "crowd_16", ...desk({ x: 1.6, z: 1.5 }) }]
  .map((a, i) => ({ ...a, hop: 0.006 * Math.sin(t * 2 + i) }));

// ---------------- shots ----------------
const specs: Omit<Shot, "b">[] = [];
const S = (s: Omit<Shot, "b">) => specs.push(s);
const M = MAIN.x;

// 1 "In Hong Kong," : the neon street, tram coming, the flyover on the left
S({ key: "hook", a: 0, tod: "night", cam: sm([14, 3.0, 15.6], [11, 3.3, 15.3], [-25, 6.2, 15.0], [-25, 5.4, 14.5], 52), cast: (t) => walkers(t, 16) });
// 2 "you can pay a grandma to beat up your enemy," : Tony pays, she raises the slipper
S({ key: "pay", a: 1.2, tod: "night", cam: mv([3.15, 1.2, 2.9], [3.0, 1.1, 2.3], [2.5, 0.95, -1.3], [2.55, 0.9, -1.5], 42), dof: 1.6,
  cast: (t) => [{ ...granny(3, t, { face: t > 2.7 ? "yell" : "grin" }), k: t < 2.7 ? (t > 2.0 ? "granny_take_grin" : "granny_rest_grin") : "granny_raise_yell" },
    { k: t < 2.0 ? "tony_money_grin" : fz(t, [[2.0, "tony_rest_grin"], [2.9, "tony_rest_smirk"]]).replace("tony_rest_", "tony_rest_"), x: C0.x, z: C0.z }, ...grannies(t, { skip: 3 }), ...customers(t)] });
// 3 "with her shoe." : macro, the slipper slaps the paper doll on the brick
S({ key: "shoe", a: 3.9, tod: "night", cam: sm([M + 0.78, 0.52, -0.52], [M + 0.7, 0.46, -0.6], [M + 0.05, 0.16, -1.3], [M + 0.05, 0.15, -1.3], 40), dof: 3.0, shake: (t) => (t > 4.3 && t < 4.5 ? 0.012 : 0),
  cast: (t) => [{ k: "granny_strike_yell", x: M, z: -2.0, flip: true }] });
// 4 "You see, an office worker's" : the office, Tony at his desk
S({ key: "office", a: 5.3, tod: "day", office: true, cam: sm([-7.5, 1.75, 6.6], [-5.6, 1.6, 5.4], [T0.x - 0.4, 1.15, T0.z - 0.3], [T0.x - 0.3, 1.1, T0.z - 0.2], 46),
  cast: (t) => [{ k: fz(t, [[5.3, "tony_rest_bored"], [6.4, "tony_rest_content"]]), ...T0 }, { k: "gary_rest_smirk", ...G0 }, ...workers(t)] });
// 5 "lunch keeps vanishing from the fridge," : from inside the fridge, the door swings open on Tony
S({ key: "fridge", a: 7.0, tod: "day", office: true, cam: sm([FRIDGE.x + 0.62, 1.12, FRIDGE.z - 0.08], [FRIDGE.x + 0.58, 1.1, FRIDGE.z - 0.1], [FRIDGE.x - 2.0, 0.92, FRIDGE.z - 0.1], [FRIDGE.x - 2.0, 0.9, FRIDGE.z - 0.1], 66), dof: 0.6,
  cast: (t) => [{ k: fz(t, [[7.0, "tony_front_content"], [7.55, "tony_front_oh"], [8.1, "tony_rest_stunned"]]), x: FRIDGE.x - 1.45, z: FRIDGE.z - 0.15 }] });
// 6 "and he knows exactly who did it." : over Tony's shoulder, Gary eating his lunch
S({ key: "suspect", a: 9.0, tod: "day", office: true, cam: sm([-0.55, 1.55, 3.7], [-0.45, 1.52, 3.4], [G0.x - 0.1, 1.2, G0.z], [G0.x, 1.2, G0.z], 38), dof: 2.2, focus: [G0.x, 1.2, G0.z],
  cast: (t) => [{ k: fz(t, [[9.0, "tony_rest_suspicious"], [9.9, "tony_rest_unimpressed"]]), x: -0.21, z: 2.19 }, { k: fz(t, [[9.0, "gary_lunch_blissful"], [10.0, "gary_lunch_content"]]), ...G0 }, ...workers(t)] });
// 7 "So he walks under a highway bridge," : dusk, Tony walking under the flyover, tram on the road
S({ key: "walk", a: 10.8, tod: "dusk", cam: sm([-3.6, 1.45, 3.2], [-4.6, 1.4, 3.0], [-12, 1.5, 0.6], [-12, 1.4, 0.8], 44),
  cast: (t) => [{ k: "tony_rest_suspicious", x: -10.8 + (t - 10.8) * 2.0, z: 1.6, hop: walk(t) }, ...grannies(t).slice(0, 3), ...walkers(t, 10)] });
// 8 "where grannies sit on tiny stools," : dolly along the row of stalls
S({ key: "row", a: 12.75, tod: "dusk", cam: sm([-1.0, 1.1, 0.9], [-2.6, 1.05, 0.4], [-14, 0.75, -2.2], [-14, 0.7, -2.2], 48), cast: (t) => [...grannies(t, { skip: 3 }), granny(3, t)] });
// 9 "holding slippers." : low angle, the grannies raise their slippers together
S({ key: "slippers", a: 14.9, tod: "dusk", cam: mv([-4.0, 0.5, -0.3], [-4.3, 0.48, -0.45], [-14, 1.0, -2.3], [-14, 1.1, -2.3], 54), dof: 1.2,
  cast: (t) => GRANNY_IDS.map((id, i) => { const x = STALLS[i], up = t > 15.0 + i * 0.05; return { k: i === 3 ? (up ? "granny_raise_grin" : "granny_rest_content") : up ? `${id}_raise_${i % 2 ? "content" : "yell"}` : `${id}_rest_bored`, x, z: -2, flip: i % 2 === 0, hop: up ? 0.03 * Math.max(0, Math.sin((t - 15) * 10)) : 0 }; }) });
// 10 "He pays 50 Hong Kong dollars," : the $50 note goes from his hand to hers
S({ key: "pays", a: 16.2, tod: "dusk", cam: mv([2.65, 1.2, 2.7], [2.6, 1.15, 2.3], [2.5, 0.95, -1.3], [2.5, 0.92, -1.4], 44), dof: 1.8,
  cast: (t) => [{ k: t < 17.35 ? "granny_take_grin" : "granny_rest_grin", x: M, z: -2, flip: true }, { k: t < 16.7 ? "tony_money_grin" : "tony_rest_grin", x: C0.x, z: C0.z }] });
// 11 "writes his coworker's name on a paper doll," : top-down, G-A-R-Y written on the doll
S({ key: "write", a: 18.35, tod: "dusk", cam: sm([M - 0.2, 1.05, -0.8], [M - 0.2, 0.92, -0.9], [M - 0.2, 0.02, -1.14], [M - 0.2, 0.02, -1.15], 38), dof: 0.5 });
// 12 "and she smacks it so hard," : low angle, the granny smacks, Tony watches
S({ key: "smack", a: 20.75, tod: "dusk", cam: mv([2.45, 0.3, -0.15], [2.55, 0.28, -0.35], [3.05, 0.85, -1.9], [3.05, 0.9, -1.95], 48), dof: 1.0, shake: (t) => (HITS.some((h) => t > h && t < h + 0.12) ? 0.01 : 0),
  cast: (t) => [granny(3, t, { face: "yell" }), { k: fz(t, [[20.75, "tony_rest_smirk"], [21.3, "tony_rest_wow"]]), x: C0.x - 0.15, z: C0.z + 0.1 }] });
// 13 "the bridge echoes." : wide from the kerb, the shock ring runs along the deck, pigeons scatter
S({ key: "echo", a: 22.75, tod: "dusk", cam: sm([8.2, 1.15, 5.4], [7.4, 1.3, 4.9], [0.5, 3.0, -3.0], [0.5, 3.4, -3.0], 56), shake: (t) => (t > 22.95 && t < 23.9 ? 0.03 * (1 - (t - 22.95) / 0.95) : 0),
  cast: (t) => [granny(3, t, { face: "big_laugh" }), { k: "tony_rest_wow", x: C0.x, z: C0.z }, ...grannies(t, { skip: 3 }), ...customers(t)] });
// 14 "The next morning," : the office clock sweeps to 9
S({ key: "morning", a: 24.25, tod: "morning", office: true, cam: sm([8.75, 2.35, -1.85], [9.05, 2.4, -1.95], [9.9, 2.45, -2.0], [9.9, 2.45, -2.0], 38) });
// 15 "the coworker spills coffee on himself," : Gary's cup tips, coffee everywhere
S({ key: "spill", a: 25.3, tod: "morning", office: true, cam: mv([G0.x - 0.25, 1.45, G0.z + 2.75], [G0.x - 0.15, 1.4, G0.z + 2.35], [G0.x, 1.15, G0.z - 0.15], [G0.x, 1.15, G0.z - 0.2], 40), dof: 1.6,
  cast: (t) => [{ k: t < 25.98 ? "gary_cup_content" : fz(t, [[25.98, "gary_spill1_scream"], [26.7, "gary_spill1_stunned"]]), ...G0, hop: t > 25.98 && t < 26.3 ? 0.12 * Math.sin((t - 25.98) / 0.32 * Math.PI) : 0 }, ...workers(t)] });
// 16 "twice." : closer, again
S({ key: "twice", a: 27.5, tod: "morning", office: true, cam: mv([G0.x + 0.15, 1.45, G0.z + 1.65], [G0.x + 0.1, 1.45, G0.z + 1.25], [G0.x, 1.35, G0.z], [G0.x, 1.35, G0.z], 38), dof: 2.0,
  cast: (t) => [{ k: t < 27.66 ? "gary_cup_bored" : "gary_spill2_scream", ...G0, hop: t > 27.66 && t < 27.95 ? 0.12 * Math.sin((t - 27.66) / 0.29 * Math.PI) : 0 }] });
// 17 "So why does this keep happening?" : Tony smug at his desk, Gary dripping behind
S({ key: "smug", a: 28.6, tod: "day", office: true, cam: sm([-3.0, 1.5, 4.6], [-2.8, 1.48, 4.3], [-0.4, 1.2, 0.33], [-0.4, 1.2, 0.33], 44), dof: 1.4, focus: [T0.x, 1.3, T0.z],
  cast: (t) => [{ k: fz(t, [[28.6, "tony_rest_smirk"], [29.8, "tony_rest_grin"]]), ...T0 }, { k: "gary_spill2_stunned", ...G0 }, ...workers(t)] });
// 18 "Well, it's called Da Siu Yan," : night under the bridge, the 打小人 neon flickers on
S({ key: "title", a: 31.1, tod: "night", cam: (u) => { const k = ease(u); return { pos: [M + 0.6, 1.2 + 0.5 * k, 1.9 - 0.3 * k], look: [M, 1.0 + 3.2 * k, -2 - 1.5 * k], fov: 50 }; },
  cast: (t) => [...grannies(t), ...customers(t)] });
// 19 "villain-hitting," : the slipper comes down, twice
S({ key: "villain", a: 33.45, tod: "night", cam: mv([3.75, 0.95, -0.35], [3.6, 0.92, -0.6], [3.0, 0.85, -1.9], [3.0, 0.85, -1.95], 38), dof: 1.4, shake: (t) => (HITS.some((h) => t > h && t < h + 0.12) ? 0.012 : 0),
  cast: (t) => [granny(3, t, { face: "yell" }), { k: "crowd_02", x: C0.x, z: C0.z }] });
// 20 "an old Cantonese ritual" : macro along the altar: incense, candles, joss paper, the paper tiger
S({ key: "ritual", a: 34.8, tod: "night", cam: sm([M - 0.72, 0.36, -0.9], [M + 0.95, 0.3, -0.62], [M - 0.5, 0.22, -1.38], [M + 0.55, 0.14, -1.15], 42), dof: 2.5,
  cast: (t) => [granny(3, t, { face: "content" })] });
// 21 "to smack away bad luck and backstabbers." : the whole row smacking
S({ key: "row2", a: 36.9, tod: "night", cam: sm([0.6, 1.3, 1.4], [-0.6, 1.25, 1.0], [-14, 0.8, -2.3], [-14, 0.8, -2.3], 50),
  cast: (t) => [...grannies(t, { busy: true }), ...customers(t)] });
// 22 "Hong Kong even lists it as cultural heritage." : the certificate on the pier, the stamp slams
S({ key: "heritage", a: 39.2, tod: "night", cam: sm([M - 2.9, 1.95, 0.0], [M - 2.95, 2.0, -0.9], [M - 3.0, 2.0, -3.55], [M - 3.0, 2.0, -3.55], 44), dof: 0.8, shake: (t) => (t > 40.9 && t < 41.05 ? 0.02 : 0) });
// 23 "So in March," : the office calendar flips to March
S({ key: "march", a: 42.0, tod: "day", office: true, cam: sm([-8.25, 1.42, 2.62], [-8.45, 1.4, 2.6], [-9.93, 1.38, 2.6], [-9.93, 1.38, 2.6], 40) });
// 24 "he comes back on the busiest day of the year," : night, the street packed, Tony arrives
S({ key: "busy", a: 43.1, tod: "night", cam: sm([-7.5, 6.5, 12.5], [-6.0, 2.0, 8.8], [-1, 1.8, -1], [-2.5, 1.6, 1.5], 48),
  cast: (t) => [{ k: "tony_rest_oh", x: -3.6 + (t - 43.1) * 0.9, z: 3.3, flip: false, hop: walk(t) }, ...walkers(t, 20), ...line(t, 0, 140), ...grannies(t, { busy: true })] });
// 25 "and the line is 200 people long," : crane up along the line
S({ key: "line", a: 45.35, tod: "night", cam: sm([3.2, 1.3, 3.6], [-1.5, 5.4, 4.4], [-8, 0.9, 0.0], [-28, 0.4, 0.6], 50),
  cast: (t) => [...line(t, 0, 220), ...grannies(t, { busy: true })] });
// 26 "and standing right in front of him," : side-on, Tony in line, the man in front
S({ key: "front", a: 48.45, tod: "night", cam: sm([0.7, 1.5, 1.9], [1.9, 1.5, 1.6], [1.3, 1.3, -0.5], [2.0, 1.3, -0.6], 40), dof: 1.6,
  cast: (t) => [{ k: fz(t, [[48.45, "tony_rest_bored"], [49.5, "tony_rest_oh"]]), x: C0.x - 0.62, z: C0.z + 0.05 }, { k: "gary_rest_bored", x: C0.x, z: C0.z, flip: true }, granny(3, t, { busy: true }), ...line(t, 2, 40)] });
// 27 "the coworker," : he turns: Gary
S({ key: "coworker", a: 50.45, tod: "night", cam: mv([2.3, 1.55, 0.75], [2.2, 1.5, 0.45], [1.95, 1.45, -0.55], [1.95, 1.45, -0.55], 34), dof: 1.8,
  cast: (t) => [{ k: t < 50.6 ? "gary_rest_bored" : "gary_rest_stunned", x: C0.x, z: C0.z, flip: t < 50.6 }, { k: "tony_rest_stunned", x: C0.x - 0.62, z: C0.z + 0.05 }] });
// 28 "holding a paper doll with his name on it." : the doll says TONY ... then Tony's face
S({ key: "doll", a: 51.65, tod: "night", cam: sm([1.98, 1.05, 0.45], [1.96, 1.04, 0.25], [1.86, 1.02, -0.3], [1.86, 1.02, -0.3], 32), dof: 2.4,
  cast: (t) => [{ k: "gary_rest_nervous", x: C0.x, z: C0.z }] });
S({ key: "tony", a: 53.35, tod: "night", cam: mv([1.25, 1.5, 0.8], [1.3, 1.48, 0.45], [1.38, 1.4, -0.5], [1.38, 1.42, -0.5], 34), dof: 1.8,
  cast: (t) => [{ k: fz(t, [[53.35, "tony_front_stunned"], [53.9, "tony_rest_yell"]]), x: C0.x - 0.62, z: C0.z + 0.05 }, { k: "gary_rest_nervous", x: C0.x, z: C0.z }] });
// 29 "The granny looks at them both," : close on the granny, eyes left, right
S({ key: "looks", a: 54.6, tod: "night", cam: sm([2.95, 1.0, -0.35], [2.98, 0.98, -0.6], [3.0, 0.85, -2.0], [3.0, 0.85, -2.0], 34), dof: 1.6,
  cast: (t) => [{ k: "granny_rest_suspicious", x: M, z: -2, flip: !(t > 55.12 && t < 55.6) }] });
// 30 "and charges them both." : both pay; notes fly to her
S({ key: "charges", a: 56.2, tod: "night", cam: mv([2.0, 1.35, 3.0], [2.05, 1.3, 2.6], [2.1, 0.95, -1.0], [2.1, 0.95, -1.1], 48), dof: 1.4,
  cast: (t) => [{ k: t < 56.95 ? "granny_take_grin" : "granny_cash_grin", x: M, z: -2, flip: true }, { k: t < 56.6 ? "gary_money_nervous" : "gary_rest_nervous", x: C0.x, z: C0.z, flip: true }, { k: t < 56.6 ? "tony_money_nervous" : "tony_rest_nervous", x: C0.x - 0.62, z: C0.z + 0.05 }] });
// 31 "Because under this bridge," : wide pull-back, the whole scene
S({ key: "bridge", a: 57.9, tod: "night", cam: sm([4.2, 1.6, 4.2], [8.0, 3.2, 9.4], [1.0, 2.0, -2.5], [0.0, 3.0, -3.0], 50),
  cast: (t) => [...grannies(t, { busy: true }), { k: "tony_rest_unimpressed", x: C0.x - 0.62, z: C0.z + 0.05 }, { k: "gary_rest_bored", x: C0.x, z: C0.z }, ...line(t, 2, 160), ...walkers(t, 12)] });
// 32 "nobody wins," : the two of them, defeated
S({ key: "nobody", a: 59.4, tod: "night", cam: mv([1.65, 1.45, 1.6], [1.7, 1.42, 1.2], [1.7, 1.3, -0.6], [1.7, 1.3, -0.6], 38), dof: 1.4, focus: [1.7, 1.3, -0.5],
  cast: (t) => [{ k: "tony_rest_unimpressed", x: C0.x - 0.62, z: C0.z + 0.05 }, { k: "gary_rest_bored", x: C0.x, z: C0.z }, ...grannies(t, { busy: true, skip: 3 })] });
// 33 "except the granny." : she fans her cash, laughing
S({ key: "end", a: 60.9, tod: "night", cam: mv([3.0, 1.12, 1.0], [3.0, 1.08, 0.3], [3.0, 1.0, -2.0], [3.0, 1.0, -2.0], 44), dof: 1.4,
  cast: (t) => [{ k: fz(t, [[60.9, "granny_cash_grin"], [61.3, "granny_cash_big_laugh"]]), x: M, z: -2, hop: 0.02 * Math.abs(Math.sin(t * 8)) }] });

export const SHOTS: Shot[] = specs.map((s, i) => ({ ...s, b: i + 1 < specs.length ? specs[i + 1].a : END } as Shot));
export const shotAt = (t: number) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
export const U = (s: Shot, t: number) => cl((t - s.a) / (s.b - s.a));
