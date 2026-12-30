// Dipper short · THE CAST: five different people, all in the kit's bean-and-stroke look (references/character_sheet.md).
// Each one reads by one big shape: the engineer's hard hat and vest, the rival's suit and slick hair, the general's medals and moustache,
// the pilot's orange flight suit and ginger spikes, the radar man's tie and round eyes.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FBFAFE";
const BASE = { stripeA: "#ffffff", stripeB: "#ffffff", bandana: "#ffffff", dots: "#ffffff", skin: SKIN, skinShade: [0.8, 0.78, 0.95] as [number, number, number] };
export interface CastMember { id: string; style: Style3; face: Face }

/** the ENGINEER (the user's reference): yellow hard hat, round glasses, orange hi-vis vest open over a blue work shirt, jeans, tan gloves, brown boots.
 *  Details: stitched reflective tape, flap pockets (pen in one), a bolt patch, a name tag, the shirt's collar V, jean stitching. */
export const ENG: CastMember = {
  id: "eng",
  style: {
    ...BASE, width: 1.02, seed: 11,
    clothes: [
      { t: "plain", color: "#F2701F" },
      { t: "band", s0: 0.5, s1: 0.6, color: "#F1E9CF" }, { t: "band", s0: 0.78, s1: 0.88, color: "#F1E9CF" },
      { t: "stitch", s: 0.515, color: "#C9BE9C" }, { t: "stitch", s: 0.585, color: "#C9BE9C" }, { t: "stitch", s: 0.795, color: "#C9BE9C" }, { t: "stitch", s: 0.865, color: "#C9BE9C" },
      { t: "pocket", ang: -0.55, s: 0.46, w: 0.2, h: 0.16, color: "#E0601A" }, { t: "pocket", ang: 0.55, s: 0.46, w: 0.2, h: 0.16, color: "#E0601A" },
      { t: "strip", ang: -0.62, w: 0.018, s0: 0.42, s1: 0.53, color: "#2E3A8C" },                                   // pen
      { t: "open", s0: 0.22, s1: 1.4, a0: 0.2, a1: 0.24, inner: "#4C7CC4" },
      { t: "vneck", s: 0.97, depth: 0.30, a: 0.31, color: "#3E68AA" },                                               // shirt collar
      { t: "buttons", ang: 0, s0: 0.42, s1: 0.82, n: 3, r: 0.026, color: "#FFFFFF" },
      { t: "patch", ang: 0.62, s: 0.72, r: 0.098, color: "#2F3640", mark: "bolt", markColor: "#F6BE21" },
      { t: "tag", ang: -0.6, s: 0.76, w: 0.163, h: 0.075, color: "#FFFFFF" },
      { t: "band", s0: -0.1, s1: 0.22, color: "#33557F" }, { t: "stitch", s: 0.18, color: "#E3A04A" }, { t: "buttons", ang: 0, s0: 0.2, s1: 0.2, n: 1, r: 0.03, color: "#C9A35A" },
    ],
    hat: { t: "hard", color: "#F6BE21" },
    hair: { color: "#2B1E1E", theta: 1.05, vol: 0.01 },
    mark: { t: "glasses" },
    handColor: "#D7A867", boots: "#8A5328",
  },
  face: { eyes: "dot", eyeSep: 1.0, mouth: "smile", mouthScale: 0.8, brows: { ang: 0.05, height: 0.045 }, eyesY: 0.03 },
};

/** the RIVAL engineer: navy suit with lapels over a white shirt, gold tie with a clip, pocket square, slick black hair, smug */
export const RIVAL: CastMember = {
  id: "rival",
  style: {
    ...BASE, width: 0.9, size: 1.05, seed: 23,
    clothes: [{ t: "plain", color: "#25336B" },
      { t: "vneck", s: 0.97, depth: 0.56, a: 0.42, color: "#F7F4EC" },
      { t: "panel", s0: 0.6, s1: 1.4, a: 0.065, color: "#E8B72E" }, { t: "tag", ang: 0, s: 0.74, w: 0.088, h: 0.025, color: "#D9DDE3" },   // tie + clip
      { t: "diag", a0: 0.4, s0: 0.97, a1: 0.05, s1: 0.5, w: 0.02, color: "#1A2350" }, { t: "diag", a0: -0.4, s0: 0.97, a1: -0.05, s1: 0.5, w: 0.02, color: "#1A2350" },   // lapel folds
      { t: "pocket", ang: 0.55, s: 0.78, w: 0.15, h: 0.025, color: "#1F2B5E" }, { t: "square", ang: 0.55, s: 0.78, w: 0.11, color: "#F2D27A" },
      { t: "pocket", ang: -0.6, s: 0.38, w: 0.17, h: 0.025, color: "#1F2B5E" }, { t: "pocket", ang: 0.6, s: 0.38, w: 0.17, h: 0.025, color: "#1F2B5E" },
      { t: "buttons", ang: 0.05, s0: 0.4, s1: 0.52, n: 2, r: 0.026, color: "#11183A" },
      { t: "band", s0: -0.1, s1: 0.2, color: "#1E2A58" }],
    hat: null,
    hair: { color: "#141018", theta: 0.62, amp: 0.04, spikes: 0, vol: 0.05, fall: { phi: 0.55, width: 0.42, length: 0.22 } },
  },
  face: { eyes: "smug", eyeSep: 1.15, mouth: "smirk", mouthTilt: 0.18, brows: { ang: -0.12, height: 0.035 }, eyesY: 0.03 } as Face,
};

/** the GENERAL: olive tunic over a khaki shirt and tie, flap pockets with buttons, ribbon bars and a hanging star medal, name tag,
 *  gold buttons, brown belt with a gold buckle, white gloves, shiny boots; grey hair and a big grey moustache */
export const GENERAL: CastMember = {
  id: "general",
  style: {
    ...BASE, width: 1.2, seed: 5,
    clothes: [{ t: "plain", color: "#5E6B38" },
      { t: "vneck", s: 0.97, depth: 0.40, a: 0.32, color: "#CDBF8F" }, { t: "panel", s0: 0.76, s1: 1.4, a: 0.03, color: "#4A3A26" },
      { t: "pocket", ang: 0.55, s: 0.86, w: 0.2, h: 0.18, color: "#55622F" }, { t: "pocket", ang: -0.55, s: 0.86, w: 0.2, h: 0.18, color: "#55622F" },
      { t: "buttons", ang: 0.55, s0: 0.82, s1: 0.82, n: 1, r: 0.022, color: "#F0C43C" }, { t: "buttons", ang: -0.55, s0: 0.82, s1: 0.82, n: 1, r: 0.022, color: "#F0C43C" },
      { t: "strip", ang: 0.44, w: 0.06, s0: 0.92, s1: 0.965, color: "#C8312C" }, { t: "strip", ang: 0.58, w: 0.06, s0: 0.92, s1: 0.965, color: "#2F5FB8" }, { t: "strip", ang: 0.72, w: 0.06, s0: 0.92, s1: 0.965, color: "#E6B93A" },
      { t: "strip", ang: 0.51, w: 0.06, s0: 0.97, s1: 1.015, color: "#2E8B57" }, { t: "strip", ang: 0.65, w: 0.06, s0: 0.97, s1: 1.015, color: "#7A2E8B" },
      { t: "strip", ang: 0.58, w: 0.012, s0: 0.66, s1: 0.92, color: "#C8312C" }, { t: "patch", ang: 0.58, s: 0.64, r: 0.077, color: "#F0C43C", mark: "star", markColor: "#FFF2B8" },
      { t: "tag", ang: -0.55, s: 0.97, w: 0.163, h: 0.062, color: "#1E1E22" },
      { t: "buttons", ang: 0, s0: 0.45, s1: 0.7, n: 3, r: 0.032, color: "#F0C43C" },
      { t: "band", s0: 0.3, s1: 0.4, color: "#4A2E1C" }, { t: "tag", ang: 0, s: 0.4, w: 0.100, h: 0.125, color: "#F0C43C" },
      { t: "band", s0: -0.1, s1: 0.3, color: "#4D5930" }],
    hat: null,
    hair: { color: "#C9C9CF", theta: 0.55, amp: 0.03, spikes: 0, vol: 0.02 },
    mark: { t: "mustache" },
  },
  face: { eyes: "smug", eyeSep: 1.12, mouth: "line", mouthScale: 0.9, brows: { ang: -0.26, height: 0.02 }, eyesY: -0.11 },
};

/** the PILOT ("the dipper" pilot, our own design): slate-blue flight suit, mustard harness with stitching, grey collar, a radio with a coiled cord,
 *  a red wing patch, name tag, zip, brown leather gloves, black boots; white helmet with a red stripe and an amber visor; worried dot eyes */
export const PILOT: CastMember = {
  id: "pilot",
  style: {
    ...BASE, width: 0.74, size: 1.1, seed: 41,
    clothes: [{ t: "plain", color: "#5F80A8" },
      { t: "vneck", s: 0.97, depth: 0.26, a: 0.25, color: "#D9DCE0" },
      { t: "strip", ang: 0, w: 0.008, s0: 0.36, s1: 0.88, color: "#D9E2EE", dash: true }, { t: "stitch", s: 0.16, color: "#D9E2EE" },
      { t: "tag", ang: -0.62, s: 0.8, w: 0.175, h: 0.075, color: "#F4F4EE" },
      { t: "patch", ang: 0.64, s: 0.76, r: 0.105, color: "#C8312C", mark: "wing", markColor: "#FFFFFF" },
      { t: "strip", ang: 0.34, w: 0.085, s0: 0.3, s1: 1.4, color: "#F0B32E" }, { t: "strip", ang: -0.34, w: 0.085, s0: 0.3, s1: 1.4, color: "#F0B32E" },
      { t: "strip", ang: 0.34, w: 0.01, s0: 0.3, s1: 1.4, color: "#FFF0C0", dash: true }, { t: "strip", ang: -0.34, w: 0.01, s0: 0.3, s1: 1.4, color: "#FFF0C0", dash: true },
      { t: "tag", ang: -0.06, s: 0.86, w: 0.088, h: 0.125, color: "#2E3238" }, { t: "tag", ang: -0.06, s: 0.88, w: 0.050, h: 0.025, color: "#9EA6AE" },   // radio
      { t: "coil", ang: -0.08, s0: 0.42, s1: 0.76, color: "#22252B" },
      { t: "band", s0: 0.28, s1: 0.35, color: "#F0B32E" }, { t: "stitch", s: 0.315, color: "#FFF0C0" }, { t: "patch", ang: 0, s: 0.315, r: 0.045, color: "#C9CDD6" }],
    hat: { t: "helmet", color: "#F4F4F0", stripe: "#D23A2E", visor: "#E3A33C" },
    hair: { color: "#C9602E", theta: 0.9, vol: 0.0, fall: { phi: -1.0, width: 0.38, length: 0.16 } },
  },
  face: { eyes: "dot", eyeSep: 1.3, mouth: "wavy", mouthScale: 0.7, brows: null, eyesY: -0.05 } as Face,
};

/** the RADAR MAN: grey-blue short-sleeve shirt with a collar and navy tie, pens in a pocket protector, an ID card on a red lanyard, black belt; brown hair, ring eyes */
export const RADAR: CastMember = {
  id: "radar",
  style: {
    ...BASE, width: 1.0, size: 1.0, seed: 63,
    clothes: [{ t: "plain", color: "#8EA6C8" },
      { t: "vneck", s: 0.97, depth: 0.32, a: 0.28, color: "#22306A" }, { t: "panel", s0: 0.45, s1: 1.4, a: 0.045, color: "#22306A" },
      { t: "diag", a0: 0.2, s0: 0.97, a1: 0.06, s1: 0.78, w: 0.04, color: "#A7BCDA" }, { t: "diag", a0: -0.2, s0: 0.97, a1: -0.06, s1: 0.78, w: 0.04, color: "#A7BCDA" },   // collar points
      { t: "pocket", ang: 0.5, s: 0.82, w: 0.17, h: 0.17, color: "#8399BC" }, { t: "tag", ang: 0.5, s: 0.82, w: 0.163, h: 0.062, color: "#F4F4EE" },
      { t: "strip", ang: 0.42, w: 0.016, s0: 0.8, s1: 0.9, color: "#C33A33" }, { t: "strip", ang: 0.5, w: 0.016, s0: 0.8, s1: 0.92, color: "#2F5FB8" }, { t: "strip", ang: 0.58, w: 0.016, s0: 0.8, s1: 0.89, color: "#222" },
      { t: "diag", a0: -0.3, s0: 1.03, a1: -0.42, s1: 0.66, w: 0.022, color: "#D0332C" },
      { t: "tag", ang: -0.42, s: 0.66, w: 0.150, h: 0.188, color: "#F4F4EE" }, { t: "patch", ang: -0.42, s: 0.6, r: 0.030, color: "#5C7FB8" },
      { t: "buttons", ang: -0.12, s0: 0.35, s1: 0.75, n: 4, r: 0.02, color: "#F4F4EE" },
      { t: "band", s0: 0.24, s1: 0.3, color: "#1E1E22" }, { t: "tag", ang: 0, s: 0.3, w: 0.062, h: 0.075, color: "#C9CDD6" },
      { t: "band", s0: -0.1, s1: 0.24, color: "#3E3A44" }],
    hat: null,
    hair: { color: "#6A4428", theta: 0.7, amp: 0.05, spikes: 0, tufts: 4, vol: 0.07 },
  },
  face: { eyes: "wide", eyeSep: 1.25, mouth: "o", mouthScale: 0.6, brows: { ang: 0.2, height: 0.07 }, eyesY: 0.0 } as Face,
};

export const CAST = [RIVAL, GENERAL, ENG, PILOT, RADAR];
