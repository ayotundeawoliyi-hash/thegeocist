// Dipper short · idle acting for the cast lineup: everyone breathes, sways, blinks and turns the head, each on their own rhythm.
import { local, DIM, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt } from "../../kit/character/motion";
import { CAST, type CastMember } from "./cast";

type Stance = { at: [number, number]; turn: number; weight?: 1 | -1; open?: number; lean?: [number, number]; head?: Pose3["head"]; handR: V3; handL: V3; elbowR?: V3; elbowL?: V3; face: Face; breath?: number };
const FREE_TOE = 0.45, FREE_TOE_LIFT = DIM.foot * Math.sin(FREE_TOE);
const dl = (turn: number, r: number, u: number, f: number): V3 => local([0, 0, 0], turn, r, u, f);
export function stance(o: Stance): Pose3 {
  const g = o.turn, w = o.weight ?? 1, c = local([o.at[0], 1.21 + (o.breath ?? 0), o.at[1]], g, 0.1 * w, 0, 0), floor: V3 = [o.at[0], 0.034, o.at[1]];
  const support = { p: local(floor, g, 0.3 * w, 0, 0), heading: g - 0.4 * w }, free = { p: local(floor, g, -(0.36 + (o.open ?? 0)) * w, FREE_TOE_LIFT, 0.22), heading: g + 0.4 * w, toe: FREE_TOE };
  const kneeA = dl(g, 0.9 * w, 0, 0.45), kneeB = dl(g, -0.25 * w, 0, 1);
  return { hips: c, turn: g, lean: o.lean, head: o.head, footR: w > 0 ? support : free, footL: w > 0 ? free : support, kneePoleR: w > 0 ? kneeA : kneeB, kneePoleL: w > 0 ? kneeB : kneeA,
    handR: local(c, g, ...o.handR), handL: local(c, g, ...o.handL), elbowPoleR: o.elbowR, elbowPoleL: o.elbowL, face: o.face };
}

/** a different idle per person: hands, weight, head rhythm and blink times */
const IDLE: Record<string, { handR: V3; handL: V3; elbowOut?: boolean; open?: number; weight: 1 | -1; period: number; blinks: number[]; headAmp: number; phase: number }> = {
  eng:     { handR: [0.44, 0.5, 0.0], handL: [-0.44, 0.5, 0.0], elbowOut: true, weight: 1, period: 70, blinks: [22, 81, 140], headAmp: 0.18, phase: 0 },      // hands on hips, like the reference
  rival:   { handR: [0.38, 0.3, 0.32], handL: [-0.45, 0.3, -0.05], weight: -1, period: 90, blinks: [10, 66, 118], headAmp: 0.12, phase: 1.3 },
  general: { handR: [0.3, 0.32, -0.3], handL: [-0.3, 0.32, -0.3], weight: 1, period: 110, blinks: [45, 130], headAmp: 0.08, phase: 2.1 },             // hands behind the back
  pilot:   { handR: [0.36, -0.08, 0.04], handL: [-0.4, 0.06, 0.06], open: -0.22, weight: -1, period: 50, blinks: [5, 38, 60, 104, 140], headAmp: 0.22, phase: 0.6 }, // hands together on the belly, nervous
  radar:   { handR: [0.55, 0.3, 0.12], handL: [-0.55, 0.3, 0.12], weight: 1, period: 80, blinks: [30, 99], headAmp: 0.25, phase: 3.0 },
};
export const SPOTS: Record<string, [number, number]> = { rival: [-4.4, 0.4], general: [-2.2, -0.3], eng: [0, 0.6], pilot: [2.2, -0.2], radar: [4.4, 0.3] };

export function idlePose(c: CastMember, f: number): Pose3 {
  const I = IDLE[c.id], t = (2 * Math.PI * f) / I.period + I.phase, at = SPOTS[c.id];
  const face: Face = { ...c.face, blink: blinkAt(f, I.blinks) };
  const out = I.elbowOut ? 2.6 : 1;
  return stance({ at, turn: -at[0] * 0.035, weight: I.weight, open: I.open ?? 0.05, breath: 0.012 * Math.sin(t), lean: [0.02 * Math.sin(t * 0.5), 0.015 * Math.sin(t)],
    head: { turn: I.headAmp * Math.sin(t * 0.5), tilt: 0.05 * Math.sin(t * 0.7), dy: 0.01 * Math.sin(t) },
    handR: I.handR, handL: I.handL, elbowR: dl(0, out, -0.1, -0.4), elbowL: dl(0, -out, -0.1, -0.4), face });
}
export const POSES = CAST.map((c) => ({ id: c.id, style: c.style, pose: (f: number) => idlePose(c, f) }));
