// "They Built a Secret Vodka Pipeline Between Two Countries.": shot list and acting.
import { Cam, SetModule, ShotSpec, V3, bc, lerp3 } from "../core";
import { buildLake, Lake } from "./vlake";
import { turnK } from "./puppet";
let K: Lake;
const shot = (key: string, a: number, p0: V3, p1: V3, l0: V3, l1: V3, fov: number, o: Partial<ShotSpec> = {}): ShotSpec => ({ key, a, tod: "night", sunAz: 2.4, sunEl: 42, shadowR: 6, dof: 0.6, cam: (u: number): Cam => { const k = bc(u); return { pos: lerp3(p0, p1, k), look: lerp3(l0, l1, k), fov, roll: 0 }; }, ...o });
export const VODKA_END = 57.6;
const lakeShots = [
  shot("hook", 0, [6.2, 0.95, 4.9], [5.2, 1.1, 4.1], [-0.15, 1.35, -0.1], [-0.15, 1.2, -0.1], 42),
  shot("duo", 2.1, [3.7, 1.35, 2.5], [3.4, 1.4, 2.25], [0.55, 1.32, 0], [0.6, 1.36, 0], 40, { dof: 1.1 }),
  shot("sink", 21.6, [-3.6, 0.55, 3.4], [-3.2, 0.62, 2.9], [-1.5, 0.75, 0.2], [-1.6, 0.72, 0.2], 44, { dof: 0.8 }),
];
function act(t: number) {
  const { hero, partner } = K, turn = turnK(t, 1.5);
  hero.pose = { face: "smug", legs: "stand", L: [-150, 92], R: undefined, turn: -0.75 + turn * 0.75, headTurn: -0.9 + turn * 1.0, tilt: Math.sin(t * 1.4) * 2 };
  hero.pose.R = [96, 250 + Math.sin(t * 2) * 3];
  partner.pose = { face: "strain", legs: "stand", lean: -4 - Math.sin(t * 3.1) * 4, turn: -0.2, headTurn: -0.35 };
}
export const SETS: SetModule[] = [{ name: "lake", ink: 0.0001, grade: { sat: 0.06, con: 0.06, bright: 0.02, vig: 0.42, bloom: 0.8, bloomT: 0.62, ao: 1.4, aoColor: "#120e2a", film: true }, shots: lakeShots,
  build: (root) => { K = buildLake(root); return { root: K.root, update: (c) => { act(c.t); K.update(c); } }; } }];
