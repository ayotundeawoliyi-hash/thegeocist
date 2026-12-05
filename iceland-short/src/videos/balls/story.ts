// Shot list, cameras and poses for the ball-pit story. Every shot starts on a spoken phrase (words.ts), so a new voice
// re-times the whole film. World layout: hero reservoir at the origin (wall top y 0.9, near wall z 16..17.2, trucks at
// z 21.4), road z 38, site office (31, 20), day board (-27, 19), rival lake at x 140, rival plant behind it (z -20..-46).
import type { Pose } from "../apple/toy";
import { W } from "./words";

export const FPS = 30;
export const END = 124.5;
export const TOTAL = Math.round(END * FPS);
type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll?: number };
export type Place = { who: string; at: V3; s?: number; pose: Pose; t?: number; dir?: [number, number] };

// ---------------- word anchors ----------------
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$]/g, "");
let cursor = 0;
/** start time of the first occurrence of the phrase at or after the previous anchor */
const at = (ph: string) => {
  const toks = ph.split(" ").map(norm);
  for (let i = cursor; i < W.length; i++) if (toks.every((tk, j) => W[i + j] && norm(W[i + j][0]) === tk)) { cursor = i; return W[i][1]; }
  throw new Error("anchor not found: " + ph);
};
/** time of a word inside the current shot (searches forward from the shot start, does not move the cursor) */
const wt = (ph: string, from = 0) => { const c = cursor; cursor = Math.max(0, W.findIndex((w) => w[1] >= from - 0.01)); const v = at(ph); cursor = c; return v; };

const cl = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
export const out3 = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const mv = (p0: V3, p1: V3, l0: V3, l1: V3, fov: number, roll = 0, e = ease) => (u: number): Cam => { const k = e(u); return { pos: lerp(p0, p1, k), look: lerp(l0, l1, k), fov, roll }; };
const P = (who: string, x: number, y: number, z: number, pose: Pose, s = 1.4): Place => ({ who, at: [x, y, z], s, pose });

export type Shot = {
  id: number; a: number; b: number; cam: (u: number, t: number) => Cam; pose?: (t: number) => Place[];
  fill?: (t: number) => number; tilt?: (t: number) => number; rival?: boolean; shadowR?: number; dof?: number; key: string;
};
type Spec = Omit<Shot, "id" | "a" | "b"> & { at: number };
const RV = 140; // rival lake x
const WALL = 0.9;
const ENGW: V3 = [-4, WALL, 16.45]; // the engineer's spot on the near wall

const specs: Spec[] = [];
const S = (s: Spec) => specs.push(s);

// 1 hook: trucks tipping black balls into the drinking water, the engineer in front
S({ key: "hook", at: at("He poured"), fill: (t) => 0.42 + t * 0.02, tilt: () => 1, cam: mv([-1.6, 3.2, 8.6], [-2.2, 2.8, 10.2], [-3.4, 2.6, 17], [-3.6, 2.5, 17], 50),
  pose: (t) => [P("eng", ...ENGW, { arms: t > 2.4 ? "cross" : "idle", expr: t > 2.4 ? "cool" : "smile" })] });
// 2 the city + two reservoirs from the air
S({ key: "aerial", at: at("You see two"), shadowR: 90, cam: mv([60, 95, 140], [66, 70, 110], [70, 0, -20], [70, 0, -10], 50) });
// 3 the prize: face-off on the road
S({ key: "faceoff", at: at("The prize"), cam: mv([70, 2.2, 47], [70, 2.3, 44.5], [70, 2.4, 38], [70, 2.4, 38], 46),
  pose: (t) => [P("eng", 67.6, 0, 38, { arms: "idle", expr: "neutral", turn: -0.5 }), P("rival", 72.4, 0, 38, { arms: t > 10.6 ? "cross" : "hips", expr: "cool", turn: 0.5 })] });
// 4 the catch: thirty days of perfect tests (the day board)
S({ key: "board", at: at("The catch"), cam: mv([-22.6, 3.2, 27.6], [-23.6, 3.3, 25.4], [-27, 3.3, 19], [-27, 3.3, 19], 44) });
// 5 the rival boss and his sign
S({ key: "sign", at: at("The rival boss has"), shadowR: 30, cam: mv([178.5, 2.2, -16], [177.2, 2.6, -19], [176, 3.6, -30], [176, 4.0, -30], 50),
  pose: (t) => [P("rival", 175, 0, -26.6, { arms: t > wt("more chlorine", 17) ? "point" : "hips", expr: t > wt("more chlorine", 17) ? "grin" : "cool" })] });
// 6 the biggest treatment plant in the state
S({ key: "plant", at: at("So he builds"), shadowR: 70, cam: mv([190, 30, 18], [168, 20, 8], [150, 4, -40], [146, 5, -38], 50) });
// 7 shiny pipes, white coats
S({ key: "pipes", at: at("Shiny pipes"), shadowR: 30, cam: mv([147.5, 2.6, -22.5], [146, 3.2, -24], [138, 5.5, -40], [138, 6.2, -40], 50),
  pose: () => [{ who: "lab0", at: [137.6, 0, -30.5], s: 1.4, pose: { arms: "idle", prop: "clipboard", expr: "neutral" } }, { who: "lab1", at: [141.4, 0, -32.5], s: 1.4, pose: { arms: "cross", expr: "smile" } }, { who: "lab2", at: [134.4, 0, -33], s: 1.4, pose: { arms: "idle", expr: "neutral" } }] });
// 8 ribbon cutting with the mayor
S({ key: "ribbon", at: at("a ribbon cutting"), shadowR: 20, cam: mv([141.6, 1.9, -14.4], [141.2, 2.0, -15.2], [141, 2.2, -21], [141, 2.2, -21], 46),
  pose: (t) => { const cut = t > wt("mayor", 28) + 0.15; return [P("mayor", 139.2, 0, -21.3, { arms: cut ? "up" : "slam", k: cut ? 1 : 1, expr: cut ? "laugh" : "smile" }), P("rival", 142.6, 0, -21.3, { arms: cut ? "up" : "hips", k: 1, expr: "grin", bounce: cut ? 0.05 : 0 })]; } });
// 9 the rival drives past the other reservoir and slams the brakes
S({ key: "drive", at: at("Then the rival drives"), fill: () => 1, shadowR: 40, cam: (u, t) => { const x = carX(t); return { pos: [x + 9, 3.4, 49], look: [x - 3, 1.4, 38], fov: 46 }; } });
// 10 the whole lake is black (over his shoulder)
S({ key: "black", at: at("The whole lake"), fill: () => 1, shadowR: 50, cam: mv([15.5, 3.0, 43.5], [16.5, 5.0, 46], [10, 0.6, 8], [6, 0.4, 4], 48),
  pose: () => [P("rival", 12, 0, 36.2, { arms: "idle", expr: "shock" })] });
// 11 he grabs the radio
S({ key: "radio", at: at("He grabs"), fill: () => 1, cam: mv([10.9, 1.9, 41.6], [11.1, 1.9, 40.4], [11.9, 1.8, 36], [11.9, 1.85, 36], 44),
  pose: (t) => [P("rival", 12, 0, 36.2, { arms: "idle", prop: t > wt("radio", 36) ? "mic" : null, expr: t > wt("Is that", 36) ? "yell" : "stern" })] });
// 12 ...or the world's biggest ball pit?
S({ key: "ballpit", at: at("or the world's"), fill: () => 1, cam: mv([11.3, 2.0, 40.0], [11.5, 2.0, 39.3], [11.9, 1.85, 36], [11.9, 1.85, 36], 40, -0.07),
  pose: (t) => [P("rival", 12, 0, 36.2, { arms: t > wt("pit", 39) ? "shrug" : "idle", prop: t > wt("pit", 39) ? null : "mic", expr: t > wt("pit", 39) ? "laugh" : "yell", bounce: t > wt("pit", 39) ? 0.04 : 0 })] });
// 13 because the youngest engineer just ordered 96 million balls
S({ key: "eng", at: at("Because the youngest"), fill: (t) => 0.2 + (t - 41.3) * 0.02, tilt: () => 1, cam: mv([-3.0, 2.6, 11.0], [-3.3, 2.6, 12.0], [-4, 2.6, 17], [-4, 2.6, 17], 46),
  pose: (t) => [P("eng", ...ENGW, { arms: t > wt("96", 41) ? "wave" : "idle", expr: "smile" })] });
// 14 tipping them in by the truckload
S({ key: "tip", at: at("and he's tipping"), fill: (t) => 0.32 + (t - 46.3) * 0.08, tilt: () => 1, shadowR: 40, cam: mv([10, 13, -3], [5, 9, 1], [0, 1.5, 18], [0, 1.5, 18], 50) });
// 15 his own boss reads the bill and turns grey
S({ key: "bill", at: at("His own boss"), cam: mv([27.2, 2.3, 30.5], [27.8, 2.4, 29.2], [29.8, 2.7, 22.4], [29.8, 2.7, 22.4], 46),
  pose: (t) => [P("boss", 29.6, 0, 23.4, { arms: "idle", prop: "clipboard", expr: t > wt("turns", 49) ? "shock" : "neutral" })] });
// 16 $34 million... on toys?
S({ key: "toys", at: at("$34"), cam: mv([29.1, 2.85, 27.4], [29.2, 2.9, 26.6], [29.6, 3.0, 23.4], [29.6, 3.0, 23.4], 40, 0.06),
  pose: (t) => [P("boss", 29.6, 0, 23.4, { arms: t > wt("toys", 52) ? "shrug" : "idle", prop: t > wt("toys", 52) ? null : "clipboard", expr: "yell" })] });
// 17 the papers love it: the cartoon of him diving in, in a swimsuit
S({ key: "paper", at: at("The papers"), cam: mv([-40, 3.4, 50.5], [-40, 3.1, 46.6], [-40, 3.4, 40], [-40, 2.9, 40], 44) });
// 18 his crew call him Captain Ball Pit
S({ key: "crew", at: at("His crew start"), cam: mv([-5.6, 2.3, 31], [-5.8, 2.3, 29.2], [-6, 2.4, 23], [-6, 2.4, 23], 46),
  pose: (t) => { const k = t > wt("Captain", 60); return [P("eng", -6, 0, 23.4, { arms: "cross", expr: k ? "bored" : "neutral" }),
    { who: "crew0", at: [-8.7, 0, 24.4], s: 1.36, pose: { arms: k ? "point" : "idle", expr: "laugh", bounce: 0.04 } }, { who: "crew1", at: [-3.3, 0, 24.6], s: 1.36, pose: { arms: k ? "up" : "idle", k: 0.6, expr: "laugh", bounce: 0.05 } },
    { who: "crew2", at: [-7.6, 0, 21.4], s: 1.36, pose: { arms: "shrug", expr: "grin" } }, { who: "crew3", at: [-4.1, 0, 21.2], s: 1.36, pose: { arms: "idle", expr: "laugh", bounce: 0.04 } }]; } });
// 19 even the ducks look confused
S({ key: "ducks", at: at("Even the ducks"), fill: () => 1, shadowR: 12, cam: mv([3.4, 1.7, 14.6], [3.0, 1.6, 13.6], [2.0, 1.25, 10.4], [2.0, 1.2, 10.4], 44) });
// 20 he just points at the sky
S({ key: "point", at: at("He just points"), fill: () => 1, cam: mv([-3.4, 1.25, 12.2], [-3.6, 1.1, 12.6], [-4, 3.4, 16.5], [-4, 3.9, 16.5], 50),
  pose: () => [P("eng", ...ENGW, { arms: "wave", expr: "cool" })] });
// 21 sunny almost every day of the year
S({ key: "sun", at: at("Sunny almost"), fill: () => 1, cam: (u) => { const k = ease(u); return { pos: [0, 2.6, 26], look: lerp([0, 1.5, 10], SUNLOOK, k), fov: 54 }; } });
// 22 three hundred days of sun on open water
S({ key: "glare", at: at("300 days"), shadowR: 40, cam: mv([RV + 2, 2.4, 13], [RV + 1, 2.2, 8], [RV - 2, 0.9, -10], [RV - 2, 0.9, -10], 50) });
// 23 week three: the rival's water is crystal clear, his test perfect
S({ key: "rivalok", at: at("Week three"), cam: mv([RV + 1.4, 2.6, 23.4], [RV + 1.0, 2.6, 22.2], [RV, 2.7, 16.4], [RV, 2.7, 16.4], 46),
  pose: (t) => [P("rival", RV, WALL, 16.45, { arms: t > wt("perfect", 72) ? "point" : "idle", prop: t > wt("perfect", 72) ? null : "clipboard", expr: "grin" })] });
// 24 he's already framing the contract
S({ key: "frame", at: at("He's already"), cam: mv([RV + 0.9, 2.5, 21.2], [RV + 0.7, 2.5, 20.4], [RV + 0.3, 2.6, 16.4], [RV + 0.3, 2.6, 16.4], 44),
  pose: () => [P("rival", RV, WALL, 16.45, { arms: "idle", expr: "smile_closed" })] });
// 25 then the sun does its thing: bromide + chlorine + sunlight -> bromate
S({ key: "chem", at: at("Then the sun"), shadowR: 30, cam: mv([RV, 4.6, 12.5], [RV, 4.4, 10.5], [RV, 4.2, 0], [RV, 4.0, 0], 50) });
// 26 more chlorine, more sun, more poison
S({ key: "poison", at: at("More chlorine more"), shadowR: 40, cam: mv([RV, 4.4, 10.5], [RV + 6, 10, 22], [RV, 4.0, 0], [RV, 2, -2], 50) });
// 27 test failed
S({ key: "failed", at: at("Test failed"), cam: mv([RV + 0.2, 2.75, 20.2], [RV + 0.2, 2.8, 19.6], [RV, 2.9, 16.4], [RV, 2.9, 16.4], 40, 0.08),
  pose: () => [P("rival", RV, WALL, 16.45, { arms: "shrug", expr: "shock" })] });
// 28 the open lake losing hundreds of millions of litres to the desert air
S({ key: "evap", at: at("And the open lake"), shadowR: 60, cam: mv([RV + 30, 9, 30], [RV + 22, 7, 24], [RV, 1.5, 0], [RV, 3, 0], 50) });
// 29 a few kilometres away: the black lake from the air
S({ key: "blackair", at: at("A few kilometers"), fill: () => 1, shadowR: 60, cam: mv([-34, 30, 44], [18, 20, 34], [0, 0, 2], [0, 0, 0], 50) });
// 30 no sunlight, no bromate, far less evaporation
S({ key: "surface", at: at("No sunlight"), fill: () => 1, shadowR: 14, cam: mv([5, 1.7, 6.5], [2.6, 1.45, 3.6], [-1, 0.9, -5], [-2, 0.9, -6], 46) });
// 31 thirty days, thirty perfect tests
S({ key: "day30", at: at("30 days 30"), fill: () => 1, cam: mv([-21.0, 3.0, 28.5], [-21.8, 3.1, 27.0], [-25.6, 3.0, 19.6], [-25.6, 3.0, 19.6], 50),
  pose: () => [P("eng", -23.4, 0, 21.4, { arms: "cross", expr: "cool" })] });
// 32 his crew dive onto the balls, cheering
S({ key: "dive", at: at("His crew dive"), fill: () => 1, cam: mv([0.6, 3.0, 18.8], [0.4, 2.6, 17.6], [0, 1.6, 10], [0, 1.7, 10], 50),
  pose: (t) => [P("eng", 0, 1.0, 11.0, { arms: "up", k: 1, expr: "laugh", bounce: 0.12 }), ...[0, 1, 2, 3].map((i) => ({ who: "crew" + i, at: [[-2.4, 1.0, 9.6], [2.2, 1.0, 9.4], [-1.2, 1.0, 7.8], [1.4, 1.0, 12.2]][i] as V3, s: 1.36, pose: { arms: "up" as const, k: 0.6 + 0.4 * Math.abs(Math.sin(t * 3 + i)), expr: i % 2 ? "laugh" as const : "grin" as const, bounce: 0.18 } }))] });
// 33 his boss quietly frames that swimsuit cartoon
S({ key: "framed", at: at("and his boss quietly"), cam: mv([28.2, 2.4, 28.0], [28.6, 2.4, 27.0], [30.6, 2.4, 21.6], [30.6, 2.4, 21.6], 44),
  pose: () => [P("boss", 28.9, 0, 23.6, { arms: "cross", expr: "smile_closed" })] });
// 34 and the rival boss? his order just arrived
S({ key: "order", at: at("And the rival boss"), rival: true, fill: () => 0, tilt: (t) => out3(t - wt("96 million balls", 117) + 0.4), shadowR: 40,
  cam: mv([RV - 2.8, 2.3, 33], [RV - 3.0, 2.4, 31.4], [RV + 1, 2.4, 22], [RV + 1, 2.4, 22], 50),
  pose: (t) => [P("rival", RV - 4.6, 0, 27.6, { arms: t > wt("arrived", 117) ? "shrug" : "idle", expr: t > wt("arrived", 117) ? "shock" : "nervous" })] });
// 35 ninety-six million balls: his lake turns black
S({ key: "end", at: at("96 million balls"), rival: true, fill: (t) => (t - wt("96 million balls", 117)) * 0.3, tilt: () => 1, shadowR: 60, cam: mv([RV - 6, 6, 34], [RV - 4, 26, 46], [RV, 1, 12], [RV, 0, 0], 50) });

export const SUNLOOK: V3 = [-60, 70, -60];
export const SHOTS: Shot[] = specs.map((s, i) => ({ ...s, id: i + 1, a: i === 0 ? 0 : s.at, b: i + 1 < specs.length ? specs[i + 1].at : END }));
export const shotAt = (f: number) => { const t = f / FPS; return SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1]; };
export const U = (s: Shot, t: number) => cl((t - s.a) / (s.b - s.a));
/** the rival's car: speeding along the road, braking hard at "slams the brakes" */
const T9 = SHOTS.find((s) => s.key === "drive")!, TB = wt("slams", T9.a);
export const carX = (t: number) => t < TB ? 5 + 6 + 90 * (1 - (t - T9.a) / (TB - T9.a)) : 5 + 6 * (1 - out3((t - TB) / 0.7));
export const anchor = wt;
