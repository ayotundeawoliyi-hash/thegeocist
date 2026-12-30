// Shot list for "The Country That Ran Out of Criminals". Every shot starts on a spoken phrase (words.ts).
// Zones: A street/prison at origin (gate x 0, z -5.4), B cell block at x -400, C small prisons/hotel at x 400, D Norway at x 800.
import type { Pose } from "../apple/toy";
import { W } from "./words";

export const FPS = 30;
export const END = 71.6;
export const TOTAL = Math.round(END * FPS);
export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll?: number };
export type Place = { who: string; at: V3; s?: number; pose: Pose; t?: number; dir?: [number, number] };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
let cursor = 0;
const at = (ph: string) => {
  const toks = ph.split(" ").map(norm);
  for (let i = cursor; i < W.length; i++) if (toks.every((tk, j) => W[i + j] && norm(W[i + j][0]) === tk)) { cursor = i; return W[i][1]; }
  throw new Error("anchor not found: " + ph);
};
export const wt = (ph: string, from = 0) => { const c = cursor; cursor = Math.max(0, W.findIndex((w) => w[1] >= from - 0.01)); const v = at(ph); cursor = c; return v; };

const cl = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
export const out3 = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const mv = (p0: V3, p1: V3, l0: V3, l1: V3, fov: number, roll = 0) => (u: number): Cam => { const k = ease(u); return { pos: lerp(p0, p1, k), look: lerp(l0, l1, k), fov, roll }; };
const P = (who: string, x: number, y: number, z: number, pose: Pose, s = 1.4): Place => ({ who, at: [x, y, z], s, pose });
const wrap = (x: number, a: number, b: number) => a + ((((x - a) % (b - a)) + (b - a)) % (b - a));

// ---------------- crowds ----------------
/** townsfolk strolling along the street (side view), both directions, wrapping inside [x0, x1] */
const street = (t: number, n: number, x0: number, x1: number, zs: number[], seed = 0, kind = "t"): Place[] => {
  const out: Place[] = [];
  for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, v = 1.1 + (i % 3) * 0.25, x = wrap(x0 + ((i * 37 + seed * 13) % (x1 - x0)) + d * v * t, x0, x1);
    out.push({ who: `${kind}${seed + i}`, at: [x, 0, zs[i % zs.length] + (i % 4) * 0.25], s: 1.4, pose: { walk: 1 }, t: t + i * 0.37, dir: [d, 0] }); }
  return out;
};
/** standing groups: chatting townsfolk / prisoners */
const group = (t: number, list: [string, number, number, number][], expr: Pose["expr"][] = ["smile", "neutral", "grin"]): Place[] =>
  list.map(([w, x, y, z], i) => P(w, x, y, z, { expr: expr[i % expr.length], arms: (Math.sin(t * 1.3 + i * 2) > 0.6 ? "wave" : i % 3 === 1 ? "hips" : "idle"), turn: Math.sin(t * 0.7 + i) * 0.4 }));
const queue = (t: number, n: number): Place[] => {
  const out: Place[] = [];
  for (let i = 0; i < n; i++) { const x = 801.6 + i * 1.35, z = 1.4 + Math.sin(i * 1.7) * 0.25;
    out.push(P(`n${i}`, x, 0, z, { expr: (["bored", "neutral", "smile", "nervous", "bored", "cool"] as const)[i % 6], arms: i % 5 === 2 ? "cross" : i % 7 === 3 ? "hips" : "idle", turn: Math.sin(t * 0.5 + i * 1.3) * 0.5 })); }
  return out;
};

export type Shot = { id: number; a: number; b: number; key: string; cam: (u: number, t: number) => Cam; pose?: (t: number) => Place[]; shadowR?: number; dof?: number; zone: "A" | "B" | "C" | "D"; dusk?: number };
type Spec = Omit<Shot, "id" | "a" | "b"> & { at: number };
const specs: Spec[] = [];
const S = (s: Spec) => specs.push(s);
const BX = -400, CX = 400, DX = 800;

// 1 Monday morning: he unlocks the gate, the street busy behind the camera
S({ key: "unlock", zone: "A", at: at("He unlocks"), cam: mv([3.6, 1.9, 4.2], [2.4, 1.8, 1.6], [0, 1.9, -5], [0, 1.9, -5.2], 46),
  pose: (t) => [P("guard", 0.9, 0, -4.4, { arms: "push", expr: "neutral", turn: 0.6 }), ...street(t, 8, -30, 30, [3.5, 5.5], 0)] });
// 2 nobody inside: corridor dolly, the guard walks in, every cell empty
S({ key: "empty", zone: "B", at: at("and theres nobody"), cam: mv([BX + 0.6, 1.7, 15], [BX + 0.3, 1.7, 9], [BX, 1.5, -10], [BX, 1.5, -12], 44),
  pose: (t) => { const k = t - 2.34; return [P("guard", BX - 0.2, 0, 12 - Math.min(5, k * 1.6), { walk: k < 3.1 ? 1 : 0, expr: t > wt("not one", 4) ? "shock" : "neutral", arms: t > wt("not one", 4) ? "shrug" : "idle" })]; } });
// 3 a guard in the Netherlands: crane over the canal, bikes, crowds, windmill
S({ key: "nl", zone: "A", at: at("Hes a guard"), shadowR: 60, cam: mv([10, 4, 17.6], [14, 13, 18.6], [2, 1.5, 6], [-4, 2, -10], 50),
  pose: (t) => [P("guard", 0, 0.35, 12, { expr: "smile", arms: "wave" }), ...street(t, 14, -40, 40, [2.0, 4.0, 6.0], 3), ...group(t, [["t40", -1.8, 0.35, 10.6], ["t41", 1.9, 0.35, 13.2]])] });
// 4 cells emptier: prisoners walking out with their bags
S({ key: "emptier", zone: "B", at: at("the cells get"), cam: mv([BX + 1.2, 1.8, -4], [BX + 1.0, 1.8, -2], [BX - 0.4, 1.5, 10], [BX - 0.4, 1.5, 10], 46),
  pose: (t) => { const k = t - 9.6; return [0, 1, 2].map((i) => P(`p${i}`, BX + (i % 2 ? 0.7 : -0.6), 0, 2 + k * 1.4 + i * 2.2, { walk: 1, expr: "grin", arms: i === 1 ? "wave" : "idle" })).concat([P("guard", BX - 1.2, 0, 12, { expr: "neutral", arms: "cross" })]); } });
// 5 crime keeps falling: the cop on a bench, nothing happening, people cycling past
S({ key: "crime", zone: "A", at: at("Crime keeps"), cam: mv([-12.5, 1.5, 3.2], [-13.4, 1.5, 3.6], [-14, 1.1, 7.4], [-14, 1.1, 7.4], 42),
  pose: (t) => [P("cop", -14, 0, 7.0, { expr: "bored", arms: "cross" }), ...street(t, 6, -30, 10, [2.0, 4.0], 20)] });
// 6 judges hand out fines instead of jail
S({ key: "judge", zone: "A", at: at("judges hand out"), cam: mv([-24.9, 1.8, 6.6], [-24.4, 1.8, 6.1], [-24.3, 1.5, 1.4], [-24.3, 1.5, 1.4], 46),
  pose: (t) => [P("judge", -25.1, 0, 1.6, { expr: "stern", arms: t > wt("fines", 13) - 0.3 ? "slam" : "idle", k: t > wt("fines", 13) - 0.3 ? Math.min(1, (t - wt("fines", 13) + 0.3) / 0.25) : 0, turn: 0.4 }), P("t50", -23.0, 0, 1.4, { expr: t > wt("instead", 13) ? "relief" : "nervous", arms: t > wt("instead", 13) ? "up" : "idle", k: 0.6 }), ...street(t, 5, -40, -10, [5.5], 26)] });
// 7 the last prisoners go home early: out through the gate, family cheering
S({ key: "early", zone: "A", at: at("and the few"), cam: mv([2.4, 1.7, 5.0], [2.0, 1.8, 6.0], [0, 1.4, -3], [0, 1.5, -2], 46),
  pose: (t) => { const k = t - 15.7; return [P("p3", -0.5, 0, -4.6 + k * 1.3, { walk: 1, expr: "grin", arms: "wave" }), P("p4", 0.9, 0, -5.6 + k * 1.2, { walk: 1, expr: "laugh" }),
    P("t60", -2.6, 0, 2.4, { expr: "laugh", arms: "up", k: 1 }), P("t61", -3.6, 0, 2.0, { expr: "grin", arms: "wave" }), P("t62", 3.4, 0, 2.6, { expr: "smile", arms: "up", k: 0.8 }), P("guard", 2.6, 0, -4.4, { expr: "neutral", arms: "wave" })]; } });
// 8 the boss closes prisons: one, another, a whole bunch more
S({ key: "close", zone: "C", at: at("So his boss"), shadowR: 70, cam: (u, t) => { const k = ease((t - wt("whole bunch", 18) + 0.4) / 1.6); return { pos: lerp([CX + 3, 2.2, 6], [CX + 6, 22, 30], k), look: lerp([CX, 2.6, -10], [CX, 0, -32], k), fov: 48 }; },
  pose: (t) => [P("boss", CX + 2.8, 0, -4.6, { expr: t > wt("one", 18) ? "grin" : "neutral", arms: t > wt("one", 18) ? "point" : "hips" }), P("guard", CX - 2.6, 0, -4.4, { expr: t > wt("another", 18) ? "nervous" : "neutral", arms: "idle" })] });
// 9 his friends think it's hilarious (café on the quay)
S({ key: "friends", zone: "A", at: at("His friends"), cam: mv([30.3, 1.7, 9.4], [30.2, 1.7, 8.9], [30, 1.4, 3.4], [30, 1.4, 3.4], 50),
  pose: (t) => [P("friend1", 28.7, 0, 3.6, { expr: "laugh", arms: t > wt("So what", 25) ? "point" : "up", k: 0.6 }), P("friend2", 31.3, 0, 3.7, { expr: "laugh", arms: t > wt("So what", 25) ? "idle" : "up", k: 0.4, turn: -0.4 }), P("guard", 30.0, 0, 2.6, { expr: "bored", arms: "cross" }),
    P("t70", 25.4, 0, 2.6, { expr: "smile" }), P("t71", 34.6, 0, 3.0, { expr: "grin", arms: "wave" }), ...street(t, 5, 10, 50, [6.2], 40)] });
// 10 "The furniture." deadpan in the empty cell next to one chair
S({ key: "furniture", zone: "B", at: at("The furniture"), cam: mv([BX + 1.6, 1.6, 2.8], [BX + 1.2, 1.6, 2.3], [BX - 4.2, 1.2, 0.2], [BX - 4.2, 1.2, 0.2], 44),
  pose: () => [P("guard", BX - 3.6, 0, 0.9, { expr: "bored", arms: "cross" })] });
// 11 an empty prison eats money: coins pour out of the windows
S({ key: "money", zone: "A", at: at("But an empty"), shadowR: 40, cam: mv([3.6, 1.7, 2.6], [3.4, 2.4, 3.6], [2.0, 0.9, -2.2], [2.0, 0.7, -1.6], 50),
  pose: (t) => [P("guard", 2.0, 0, -3.0, { expr: t > 33.2 ? "shock" : "nervous", prop: "clipboard" }), ...street(t, 6, -20, 20, [5.0], 50)] });
// 12 heating, lights, guards like him (inside: heaters glow, lamps flick on, the guard points at himself)
S({ key: "bills", zone: "B", at: at("Heating"), cam: mv([BX + 1.4, 1.8, 8.5], [BX + 0.8, 1.8, 6.5], [BX - 1.2, 1.4, -6], [BX - 1.2, 1.4, -6], 46),
  pose: (t) => [P("guard", BX - 0.4, 0, 2.0, { expr: t > wt("guards like", 34) ? "nervous" : "neutral", arms: t > wt("guards like", 34) ? "point" : "idle" })] });
// 13 his boss walks in with a strange idea (light bulb)
S({ key: "idea", zone: "B", at: at("So one day"), cam: mv([BX + 1.5, 1.7, 4.2], [BX + 1.2, 1.7, 3.4], [BX - 0.3, 1.6, -3], [BX - 0.3, 1.6, -3], 44),
  pose: (t) => { const k = t - 37.68; return [P("boss", BX + 0.3, 0, -8 + Math.min(1, k / 2.2) * 5.6, { walk: k < 2.2 ? 1 : 0, expr: t > wt("strange", 37) ? "grin" : "smile", arms: t > wt("strange", 37) ? "point" : "idle" }), P("guard", BX - 1.0, 0, -0.6, { expr: "neutral", arms: "idle", turn: 0.5 })]; } });
// 14 Belgium's jails are packed
S({ key: "belgium", zone: "B", at: at("Next door"), cam: mv([BX + 0.6, 1.8, -1.0], [BX + 0.3, 1.8, -1.8], [BX - 4.1, 1.4, -4], [BX - 4.1, 1.4, -4], 48),
  pose: (t) => { const out: Place[] = []; for (let i = 0; i < 9; i++) out.push(P(`p${10 + i}`, BX - 2.8 - (i % 3) * 0.75, 0, -5.4 + Math.floor(i / 3) * 1.1 + (i % 2) * 0.2, { expr: (["nervous", "shock", "dazed"] as const)[i % 3], arms: i % 4 === 0 ? "up" : i % 4 === 2 ? "shrug" : "idle", k: 0.4, turn: Math.sin(t * 0.8 + i) * 0.5 }, 1.3)); return out; } });
// 15 the Dutch make a deal: handshake at the gate, flags
S({ key: "deal", zone: "A", at: at("So the Dutch"), cam: mv([0.4, 1.7, 3.4], [0.2, 1.7, 2.6], [0, 1.5, -3.4], [0, 1.5, -3.4], 46),
  pose: (t) => [P("boss", -0.75, 0, -3.0, { expr: "grin", arms: "push", turn: 0.5 }), P("belg", 0.75, 0, -3.0, { expr: t > 45.3 ? "grin" : "relief", arms: "push", turn: -0.5 }), P("guard", -2.6, 0, -4.0, { expr: "nervous", arms: "cross" })] });
// 16 buses roll up full of Belgian prisoners
S({ key: "buses", zone: "A", at: at("and buses roll"), shadowR: 40, cam: mv([5.5, 2.0, 5.6], [5.0, 2.2, 5.4], [-10, 1.8, 2.4], [-6, 1.8, 2.4], 50),
  pose: (t) => { const k = t - 46.32; return [P("guard", 2.4, 0, -2.6, { expr: "shock", arms: "up", k: 0.5 }), P("boss", -2.6, 0, -2.8, { expr: "grin", arms: "wave" }),
    ...[0, 1, 2].map((i) => P(`p${20 + i}`, -4 + i * 1.2, 0, 1.0 - Math.max(0, k - 1.6) * 1.2, { walk: k > 1.6 ? 1 : 0, expr: "nervous" }))]; } });
// 17 Norway calls: the red phone rings on the desk
S({ key: "phone", zone: "B", at: at("Then Norway calls"), cam: mv([BX + 1.0, 1.6, -12.6], [BX + 0.62, 1.62, -14.7], [BX + 0.2, 1.1, -15.6], [BX + 0.28, 1.12, -15.5], 46),
  pose: () => [P("guard", BX - 1.1, 0, -14.4, { expr: "shock", arms: "up", k: 0.4 })] });
// 18 so many criminals they wait in line: the snowy queue
S({ key: "queue", zone: "D", at: at("They have so"), shadowR: 40, cam: mv([DX + 30, 2.2, 8], [DX + 8, 2.0, 7], [DX + 18, 1.4, 1], [DX + 2, 1.6, -1], 48),
  pose: (t) => [...queue(t, 20), P("norway", DX - 2.2, 0, 0.6, { expr: "nervous", arms: "hips" })] });
// 19 waiting in line... for jail (close on a bored queuer, snowing)
S({ key: "waiting", zone: "D", at: at("Waiting in line"), cam: mv([DX + 9.4, 1.7, 4.4], [DX + 9.0, 1.7, 3.9], [DX + 7.0, 1.6, 1.4], [DX + 7.0, 1.6, 1.4], 40),
  pose: (t) => queue(t, 20) });
// 20 Norway pays millions to rent a whole Dutch prison: sacks, the Norwegian flag goes up
S({ key: "pays", zone: "A", at: at("So Norway pays"), cam: mv([5, 2.2, 9], [3, 3.8, 13], [1.5, 1.8, -3], [0, 4, -5], 48),
  pose: (t) => [P("norway", 2.0, 0, -2.3, { expr: "smile", arms: "point", turn: -0.5 }), P("boss", -0.4, 0, -2.4, { expr: t > wt("millions", 57) ? "shock" : "grin", arms: t > wt("millions", 57) ? "up" : "hips", k: 0.8 }), P("guard", -3.6, 0, -3.4, { expr: "nervous" }), ...street(t, 6, -25, 25, [0.6], 70)] });
// 21 now he's locking up Norwegians (happy Norwegians, door slides shut)
S({ key: "lock", zone: "B", at: at("and now hes"), cam: mv([BX - 1.2, 1.7, 9.5], [BX - 1.4, 1.7, 8.8], [BX + 3.4, 1.3, 4], [BX + 3.4, 1.3, 4], 46),
  pose: () => [P("n30", BX + 3.3, 0, 3.4, { expr: "grin", arms: "wave" }), P("n31", BX + 4.4, 0, 4.6, { expr: "smile", arms: "idle" }), P("guard", BX + 1.4, 0, 2.2, { expr: "neutral", arms: "push", turn: -0.6 }), P("n32", BX - 3.6, 0, 0.4, { expr: "smile", arms: "wave" })] });
// 22 the prisons nobody rents: empty, boarded up, a tumbleweed
S({ key: "nobody", zone: "C", at: at("And the prisons"), shadowR: 40, cam: mv([CX - 22, 1.4, 3], [CX - 21, 1.5, 2], [CX - 22, 2.4, -10], [CX - 22, 2.4, -10], 44) });
// 23 one down south is a hotel now: tourists with suitcases, the guard as doorman
S({ key: "hotel", zone: "C", at: at("Theres one down"), shadowR: 40, cam: mv([CX + 2, 2.0, 16], [CX + 1.2, 2.2, 9], [CX, 3.2, -8], [CX, 3.4, -8], 48),
  pose: (t) => { const k = t - 65.68; return [P("guard", CX + 1.8, 0, -7.6, { expr: "smile", arms: "wave" }),
    ...[0, 1, 2, 3].map((i) => P(`tour${i}`, CX - 0.4 + (i % 2) * 0.9, 0, 4 + i * 1.6 - k * 1.2, { walk: 1, expr: "grin", arms: i % 2 ? "wave" : "idle" })), ...group(t, [["tour5", CX - 4, 0, -4.4], ["tour6", CX + 4.2, 0, -4.0]], ["laugh", "grin"])]; } });
// 24 and people pay to get locked in: the guest in the hotel cell, door slides shut, she waves
S({ key: "locked", zone: "B", at: at("and people pay"), cam: mv([BX - 1.2, 1.6, 11.6], [BX - 1.4, 1.6, 11.0], [BX + 3.4, 1.2, 7.8], [BX + 3.4, 1.2, 7.8], 44),
  pose: (t) => [P("guest", BX + 3.6, 0, 7.6, { expr: t > wt("locked", 68) ? "laugh" : "grin", arms: t > wt("locked", 68) ? "up" : "wave", k: 0.8 }), P("guard", BX + 1.5, 0, 6.0, { expr: "smile", arms: "push", turn: -0.6 })] });

export const SHOTS: Shot[] = specs.map((s, i) => ({ ...s, id: i + 1, a: i === 0 ? 0 : s.at, b: i + 1 < specs.length ? specs[i + 1].at : END }));
export const shotAt = (f: number) => { const t = f / FPS; return SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1]; };
export const U = (s: Shot, t: number) => cl((t - s.a) / (s.b - s.a));
