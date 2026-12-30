// The steamboat cast, built by the kit's character (kit/character): a bean torso with the clothes painted around it
// (layers with stitching, pockets, straps, badges), small 3D pieces that give the details volume (knots, collars,
// buttons, buckles, a pencil, a nugget), sleeves, lock-built hair and a face with brows on every man.
// Units are D (1 D = D_SCALE m). Each builder makes a group scaled to D_SCALE and turns the figure toward the camera:
// call it every frame (like kitEngineer) and dispose the previous one with disposeCast.
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Style3 } from "./kit/character/build";
import { local, type Pose3, type V3, type Face } from "./kit/character/skeleton";
import type { Layer } from "./kit/character/paint";

export const D_SCALE = 0.53;   // the kit figure stands ~3.3 D = 1.75 m, as tall as our cast

const SKIN = "#FFF3E3", SKIN_SHADE: [number, number, number] = [0.84, 0.8, 0.94];
const GOLD = "#F2B92E", BRASS = "#D99A2B", INKC = "#2E2230";
const BASE = { stripeA: "#6fa3dc", stripeB: "#f3f0ea", bandana: "#2c4a80", dots: "#ffffff", skin: SKIN, skinShade: SKIN_SHADE, hat: null } as const;

/** arms: hand targets relative to the hips (to the character's right, up, forward; D) and elbow poles */
export interface Arms { R: V3; L: V3; poleR?: V3; poleL?: V3 }
export interface CastMember { id: string; style: Style3; face: Face; arms: Arms; legs?: number }
export type CastName = "engineer" | "owner" | "miner" | "stoker1" | "stoker2" | "captain" | "guard";

// ---------- reusable detail generators ----------
/** suspenders / overall straps: up the front from (a0, s0) over the shoulders and crossed at the back */
const braces = (a0: number, s0: number, w: number, color: string, stitch?: string): Layer[] => {
  const out: Layer[] = [];
  for (const sg of [-1, 1]) {
    out.push({ t: "strap", pts: [[sg * a0, s0], [sg * (a0 + 0.06), 0.8], [sg * (a0 + 0.12), 1.12], [sg * (a0 + 0.18), 1.36]], w, color, stitch });
    out.push({ t: "strap", pts: [[sg * (Math.PI - 0.62), 1.36], [sg * (Math.PI - 0.38), 0.95], [sg * (Math.PI - 0.12), 0.55], [sg * (Math.PI + 0.12), s0]], w, color, stitch });
  }
  return out;
};
/** fold strokes: a pair at the waist on each side, a couple under the arms */
const folds = (color = "rgba(40,10,60,0.22)", s = 0.5): Layer => ({ t: "folds", color, w: 0.014, strokes: [
  [0.95, s + 0.05, 0.25, 0.08, 0.025], [-0.95, s + 0.05, -0.25, 0.08, -0.025], [1.1, s + 0.2, 0.18, 0.1, 0.02], [-1.1, s + 0.2, -0.18, 0.1, -0.02],
  [1.2, 0.86, -0.25, 0.06, -0.02], [-1.2, 0.86, 0.25, 0.06, 0.02]] });

// ---------- THE ENGINEER: the youngest on the river (~20) ----------
const DENIM = "#2F6FD0", DENIM_D = "#275FB6", THREAD = "#F59A2E", SHIRT_Y = "#F6D66C";
export const ENGINEER_C: CastMember = {
  id: "engineer",
  style: {
    ...BASE, width: 1.0, size: 0.97, seed: 11,
    clothes: [
      { t: "plain", color: SHIRT_Y }, folds("rgba(150,90,0,0.28)", 0.55),
      { t: "band", s0: 0.0, s1: 0.42, color: DENIM, stitch: THREAD },
      { t: "seam", pts: [[0.95, 0.02], [1.0, 0.42]], stitch: THREAD }, { t: "seam", pts: [[-0.95, 0.02], [-1.0, 0.42]], stitch: THREAD },
      { t: "panel", s0: 0.36, s1: 0.9, a: 0.5, color: DENIM, stitch: THREAD },
      ...braces(0.42, 0.86, 0.1, DENIM, THREAD),
      { t: "pocket", ang: -0.16, s: 0.78, w: 0.24, h: 0.2, color: DENIM_D, stitch: THREAD },
      { t: "pocket", ang: -0.62, s: 0.32, w: 0.2, h: 0.16, color: DENIM_D, stitch: THREAD, tilt: 0.12 },
      { t: "smudge", ang: -0.2, s: 0.55, r: 0.07, color: "#1E2440", alpha: 0.32, rot: 0.5 },
      { t: "tie", kind: "neckerchief", color: "#E2372B", s: 1.0, w: 0.5, len: 0.34 },
    ],
    pieces: [
      { t: "knot", color: "#E2372B", s: 0.995, size: 0.72 },
      { t: "button", color: GOLD, s: 0.86, ang: 0.42, r: 0.045 }, { t: "button", color: GOLD, s: 0.86, ang: -0.42, r: 0.045 },
      { t: "pencil", s: 0.75, ang: -0.1, tilt: 0.2, len: 0.2 },
    ],
    sleeves: { color: SHIRT_Y, len: 0.4, cuff: "#FBE8A8" },
    hair: { color: "#8E5631", dark: "#5A321C", light: "#E0A86A", style: "quiff", theta: 0.9, temple: 1.36, quiff: 0.17, sideburns: 1.72, seed: 5 },
  },
  face: { eyes: "toon", lid: 0.16, low: 0.22, mouth: "teeth", mouthScale: 1.0, brows: { ang: -0.04, height: 0.01 }, eyesY: -0.01, smudge: { side: -1 } },
  arms: { R: [0.44, 0.44, 0.02], L: [-0.56, 0.78, 0.22], poleR: [1, 0.2, -0.1], poleL: [-1, -0.6, -0.2] },
};

// ---------- THE OWNER: older, a big mustache, burgundy frock coat with tails, mustard vest, gold watch chain, bow tie ----------
const BURG = "#A3243F", BURG_D = "#701A30", MUSTARD = "#E7AA2A";
export const OWNER_C: CastMember = {
  id: "owner",
  style: {
    ...BASE, width: 1.22, size: 1.0, seed: 23,
    clothes: [
      { t: "plain", color: "#FBF7EE" }, { t: "band", s0: 0.0, s1: 0.32, color: "#4A4458" },
      { t: "vest", color: MUSTARD, s0: 0.34, s1: 1.12, a: 0.26, sV: 0.84, points: 0.07, buttons: "#6A3518", n: 3, pockets: true, stitch: "#B57612" },
      { t: "folds", color: "rgba(140,70,0,0.3)", w: 0.012, strokes: [[0.25, 0.5, 0.15, 0.06, 0.02], [-0.25, 0.5, -0.15, 0.06, -0.02]] },
      { t: "coat", color: BURG, s0: 0.3, s1: 1.12, sV: 0.32, aV: 0.16, a1: 0.5, cut: 0.02, lapel: { w: 0.2, color: BURG_D, notch: true }, shade: "rgba(40,0,20,0.25)" },
      { t: "folds", color: "rgba(30,0,20,0.3)", w: 0.016, strokes: [[1.0, 0.55, 0.2, 0.1, 0.03], [-1.0, 0.55, -0.2, 0.1, -0.03], [1.25, 0.85, -0.2, 0.08, -0.02], [-1.25, 0.85, 0.2, 0.08, 0.02]] },
    ],
    pieces: [
      { t: "collar", kind: "wing", color: "#FBF7EE", s: 1.02, size: 1.15, spread: 0.3 },
      { t: "bowtie", color: "#2A2230", s: 1.0, size: 0.9 },
      { t: "chain", a0: 0.04, s0: 0.6, a1: 0.44, s1: 0.52, sag: 0.09, color: "#F6C33A" },
    ],
    sleeves: { color: BURG, len: 0.9, r: 0.072, cuff: BURG_D, cuffW: 0.1 },
    coatTail: { color: BURG, lining: BURG_D, length: 0.7, open: 1.25, flare: 0.18 },
    hair: { color: "#7D7985", dark: "#47434F", light: "#E2DFE8", style: "slick", theta: 0.88, temple: 1.36, part: 0.55, seed: 8 },
  },
  face: { eyes: "toon", lid: 0.4, lidAng: 0.04, mouth: "smirk", mouthScale: 1.0, mouthTilt: -0.06, mouthY: 0.04, brows: { ang: -0.08, height: 0.02, kind: "arch", w: 1.1 }, eyesY: -0.025, stache: { kind: "handlebar", color: "#4B4652", size: 1.12 } },
  arms: { R: [0.3, 0.6, 0.36], L: [-0.46, 0.42, 0.0], poleR: [1, -0.4, 0.1], poleL: [-1, 0.2, -0.1] },
};

// ---------- THE RICHEST MINER: sheepskin vest with a scalloped fleece collar, plaid flannel, big gold buckle, wild grey hair ----------
const FLEECE = "#F5E8CA", SUEDE = "#B97634";
export const MINER_C: CastMember = {
  id: "miner",
  style: {
    ...BASE, width: 1.26, size: 1.04, seed: 37,
    clothes: [
      { t: "plaid", base: "#D9342B", a: "#2C1F3A", b: "#F5C64E", size: 0.26 },
      { t: "band", s0: 0.0, s1: 0.32, color: "#355EA8", stitch: THREAD },
      { t: "vest", color: SUEDE, s0: 0.38, s1: 1.14, a: 0.42, sV: 0.42, points: 0.0, trim: FLEECE, trimW: 0.05, stitch: "#7A4520" },
      { t: "pocket", ang: 0.66, s: 0.7, w: 0.2, h: 0.16, color: "#A0632A", stitch: "#6A3A18" },
      { t: "pocket", ang: -0.66, s: 0.7, w: 0.2, h: 0.16, color: "#A0632A", stitch: "#6A3A18" },
      { t: "belt", s0: 0.3, s1: 0.41, color: "#5B3520", stitch: "#D7A867" },
      { t: "folds", color: "rgba(60,20,0,0.3)", w: 0.016, strokes: [[1.0, 0.55, 0.2, 0.1, 0.03], [-1.0, 0.55, -0.2, 0.1, -0.03], [0.9, 0.82, 0.25, 0.06, 0.02], [-0.9, 0.82, -0.25, 0.06, -0.02]] },
    ],
    pieces: [
      { t: "buckle", color: "#F6C33A", s: 0.355, w: 0.26, h: 0.17, plate: true },
      { t: "flap", s: 0.72, ang: 0.66, w: 0.22, h: 0.09, color: "#A0632A", button: "#5B3520" }, { t: "flap", s: 0.72, ang: -0.66, w: 0.22, h: 0.09, color: "#A0632A", button: "#5B3520" },
      { t: "nugget", s: 0.95, ang: 0.62, r: 0.055 },
    ],
    furCollar: { color: FLEECE, kind: "scallop", s: 1.0, gap: 0.44, n: 11, thick: 0.1, down: 0.5 },
    sleeves: { color: "#D9342B", len: 0.46, r: 0.078, cuff: "#E8584D" },
    hair: { color: "#BDBAC6", dark: "#86828F", light: "#F7F6FA", style: "wild", theta: 0.82, temple: 1.3, lift: 1.0, seed: 4 },
  },
  face: { eyes: "toon", lid: 0.2, low: 0.32, mouth: "laugh", mouthScale: 1.05, mouthOpen: 0.7, mouthY: 0.04, brows: { ang: 0.04, height: 0.03, kind: "bushy" }, eyesY: -0.025, stache: { kind: "walrus", color: "#A9A6B3", dark: "rgba(60,55,75,0.6)", size: 1.05 } },
  arms: { R: [0.15, 0.4, 0.44], L: [-0.15, 0.4, 0.44], poleR: [1, -0.3, 0.2], poleL: [-1, -0.3, 0.2] },
};

// ---------- TWO IRON QUEEN STOKERS: sooty undershirts, suspenders, rolled sleeves ----------
const SOOT = "#2E2630";
const soot = (seed: number): Layer[] => [
  { t: "smudge", ang: -0.3 + 0.1 * seed, s: 0.62, r: 0.09, color: SOOT, alpha: 0.38, rot: 0.6 },
  { t: "smudge", ang: 0.45, s: 0.85 - 0.05 * seed, r: 0.07, color: SOOT, alpha: 0.32, rot: -0.4 },
  { t: "smudge", ang: 0.05, s: 0.42 + 0.03 * seed, r: 0.08, color: SOOT, alpha: 0.3, rot: 0.2 },
];
export const STOKER1_C: CastMember = {
  id: "stoker1",
  style: {
    ...BASE, width: 0.94, size: 1.1, seed: 41,
    clothes: [
      { t: "plain", color: "#EDE5D6" }, folds("rgba(60,40,30,0.25)", 0.5),
      { t: "placket", ang: 0, s0: 0.74, s1: 1.1, w: 0.07, color: "#E3D9C6", buttons: "#8C7F70", n: 2 },
      ...soot(0),
      { t: "band", s0: 0.0, s1: 0.38, color: "#5E4A3C", stitch: "#A88A6A" },
      ...braces(0.36, 0.36, 0.085, "#C8372D", "#F3C9A0"),
    ],
    pieces: [{ t: "button", color: BRASS, s: 0.37, ang: 0.36, r: 0.036 }, { t: "button", color: BRASS, s: 0.37, ang: -0.36, r: 0.036 }],
    sleeves: { color: "#EDE5D6", len: 0.38, r: 0.068, cuff: "#F7F1E6" },
    hair: { color: "#43322C", dark: "#231A1A", light: "#9A8276", style: "crop", theta: 0.9, temple: 1.36, sideburns: 1.7, seed: 9 },
  },
  face: { eyes: "toon", lid: 0.36, lidAng: 0.1, mouth: "smirk", mouthScale: 1.1, brows: { ang: -0.14, height: 0.0, w: 1.1 }, eyesY: -0.01, smudge: { side: 1, amt: 1.1 } },
  arms: { R: [0.42, 0.45, -0.02], L: [-0.42, 0.45, -0.02], poleR: [1, 0.25, -0.1], poleL: [-1, 0.25, -0.1] },
};
export const STOKER2_C: CastMember = {
  id: "stoker2",
  style: {
    ...BASE, width: 1.24, size: 0.92, seed: 53,
    clothes: [
      { t: "plain", color: "#C9473B" }, folds("rgba(70,0,10,0.28)", 0.5),
      { t: "placket", ang: 0, s0: 0.72, s1: 1.1, w: 0.075, color: "#B83E33", buttons: "#F1E2C8", n: 2 },
      ...soot(1),
      { t: "band", s0: 0.0, s1: 0.36, color: "#6C6B7C", stitch: "#B9B6C6" },
      ...braces(0.4, 0.34, 0.095, "#3E2C22", "#C59B6A"),
    ],
    pieces: [{ t: "button", color: BRASS, s: 0.35, ang: 0.4, r: 0.038 }, { t: "button", color: BRASS, s: 0.35, ang: -0.4, r: 0.038 }],
    sleeves: { color: "#C9473B", len: 0.4, r: 0.08, cuff: "#DE6A5D" },
    hair: { color: "#DB7A2E", dark: "#9C4A16", light: "#FFD08A", style: "tousled", theta: 0.84, temple: 1.3, sideburns: 1.9, seed: 6 },
  },
  face: { eyes: "toon", lid: 0.2, low: 0.2, mouth: "smile", mouthScale: 1.0, brows: { ang: 0.02, height: 0.02, w: 1.15 }, eyesY: -0.01, smudge: { side: -1, amt: 0.9 } },
  arms: { R: [0.44, 0.44, 0.0], L: [-0.45, 0.06, 0.12], poleR: [1, 0.2, -0.1] },
};

// ---------- THE IRON QUEEN'S CAPTAIN: navy double-breasted coat, gold buttons and braid, slick hair, proud ----------
const NAVY = "#24428E", NAVY_D = "#1A3170";
export const CAPTAIN_C: CastMember = {
  id: "captain",
  style: {
    ...BASE, width: 1.1, size: 1.06, seed: 61,
    clothes: [
      { t: "plain", color: "#FBF7EE" }, { t: "band", s0: 0.0, s1: 0.3, color: "#262B45" },
      { t: "tie", kind: "cravat", color: "#D23A33", s: 1.02, w: 0.36, len: 0.24, pin: GOLD },
      { t: "coat", color: NAVY, s0: 0.28, s1: 1.12, sV: 0.84, a1: 0.32, lapel: { w: 0.24, color: NAVY_D, notch: true }, trim: GOLD },
      { t: "seam", pts: [[0.12, 0.3], [0.12, 0.84]], ink: true }, { t: "seam", pts: [[-0.12, 0.3], [-0.12, 0.84]], ink: false, stitch: "#3C5CAA" },
      { t: "folds", color: "rgba(0,0,30,0.3)", w: 0.016, strokes: [[1.0, 0.5, 0.2, 0.1, 0.03], [-1.0, 0.5, -0.2, 0.1, -0.03], [1.2, 0.85, -0.22, 0.08, -0.02], [-1.2, 0.85, 0.22, 0.08, 0.02]] },
    ],
    pieces: [
      { t: "button", color: GOLD, s: 0.74, ang: 0.32, r: 0.042 }, { t: "button", color: GOLD, s: 0.74, ang: -0.32, r: 0.042 },
      { t: "button", color: GOLD, s: 0.55, ang: 0.3, r: 0.042 }, { t: "button", color: GOLD, s: 0.55, ang: -0.3, r: 0.042 },
      { t: "button", color: GOLD, s: 0.37, ang: 0.28, r: 0.042 }, { t: "button", color: GOLD, s: 0.37, ang: -0.28, r: 0.042 },
    ],
    sleeves: { color: NAVY, len: 0.9, r: 0.07, cuff: NAVY_D, cuffW: 0.1, trim: GOLD },
    coatTail: { color: NAVY, lining: "#C8302E", length: 0.5, open: 1.3, flare: 0.15 },
    hair: { color: "#33304A", dark: "#17141F", light: "#9C98C0", style: "slick", theta: 0.86, temple: 1.36, part: -0.5, sideburns: 2.0, seed: 2 },
  },
  face: { eyes: "toon", lid: 0.5, lidAng: -0.04, mouth: "smirk", mouthScale: 1.2, mouthTilt: 0.1, mouthX: 0.02, brows: { ang: -0.14, height: 0.03, w: 1.1 }, eyesY: -0.01 },
  arms: { R: [0.22, 0.48, -0.34], L: [-0.22, 0.48, -0.34], poleR: [1, -0.3, -0.6], poleL: [-1, -0.3, -0.6] },
};

// ---------- A BANK GUARD: grey uniform, star badge, chest pockets with flaps, belt and cross strap ----------
const GREY = "#7E8DAA", GREY_D = "#5D6B89";
export const GUARD_C: CastMember = {
  id: "guard",
  style: {
    ...BASE, width: 1.08, size: 1.02, seed: 71,
    clothes: [
      { t: "plain", color: GREY }, { t: "band", s0: 0.0, s1: 0.3, color: "#4A5268", stitch: "#8E97AE" },
      { t: "collar", kind: "stand", color: GREY_D, s: 0.98, trim: GOLD },
      { t: "seam", pts: [[0.0, 0.3], [0.0, 1.0]], stitch: "#5A6884", off: 0.035 },
      { t: "pocket", ang: 0.5, s: 0.8, w: 0.22, h: 0.18, color: GREY, stitch: "#5A6884" }, { t: "pocket", ang: -0.5, s: 0.8, w: 0.22, h: 0.18, color: GREY, stitch: "#5A6884" },
      { t: "strap", pts: [[-0.62, 1.36], [-0.3, 0.92], [0.2, 0.55], [0.62, 0.36]], w: 0.075, color: "#2E2630", stitch: "#8A7E8E" },
      { t: "belt", s0: 0.28, s1: 0.4, color: "#2E2630", stitch: "#8A7E8E", loops: "#2E2630" },
      { t: "folds", color: "rgba(10,10,40,0.25)", w: 0.014, strokes: [[1.0, 0.5, 0.2, 0.1, 0.03], [-1.0, 0.5, -0.2, 0.1, -0.03], [1.2, 0.86, -0.22, 0.07, -0.02], [-1.2, 0.86, 0.22, 0.07, 0.02]] },
    ],
    pieces: [
      { t: "badge", kind: "star", color: "#F6C33A", s: 0.93, ang: 0.5, r: 0.085 },
      { t: "flap", s: 0.815, ang: 0.5, w: 0.24, h: 0.09, color: GREY_D, button: BRASS }, { t: "flap", s: 0.815, ang: -0.5, w: 0.24, h: 0.09, color: GREY_D, button: BRASS },
      { t: "button", color: BRASS, s: 0.68, ang: 0, r: 0.038 }, { t: "button", color: BRASS, s: 0.5, ang: 0, r: 0.038 },
      { t: "buckle", color: BRASS, s: 0.34, w: 0.17, h: 0.13 },
    ],
    sleeves: { color: GREY, len: 0.9, r: 0.068, cuff: GREY_D, cuffW: 0.09 },
    hair: { color: "#5A3C2A", dark: "#33221A", light: "#C09878", style: "side", theta: 0.88, temple: 1.36, part: 0.5, sideburns: 1.8, seed: 12 },
  },
  face: { eyes: "toon", lid: 0.4, lidAng: 0.16, mouth: "line", mouthScale: 1.0, mouthY: 0.04, brows: { ang: -0.22, height: 0.0, w: 1.15 }, eyesY: -0.025, stache: { kind: "chevron", color: "#5A3C2A", dark: "rgba(30,15,10,0.55)", size: 1.08 } },
  arms: { R: [0.12, 0.36, 0.44], L: [-0.45, 0.08, 0.1], poleR: [1, -0.2, 0.3] },
};

export const CAST: Record<CastName, CastMember> = { engineer: ENGINEER_C, owner: OWNER_C, miner: MINER_C, stoker1: STOKER1_C, stoker2: STOKER2_C, captain: CAPTAIN_C, guard: GUARD_C };

/** expressions over a member's resting face (his mustache, smudge, brow shape and face layout stay his). The eyes carry them:
 *  lid height and tilt, the happy lower lid, the iris size and where it looks; then the brows; then the mouth. */
export type Expr = "rest" | "neutral" | "grin" | "shock" | "suspicious" | "worried" | "angry" | "laugh" | "twitch";
export const EXPRS: Expr[] = ["neutral", "grin", "shock", "suspicious", "worried", "angry", "laugh", "twitch"];
export function faceOf(m: CastMember, e: Expr = "rest"): Face {
  const f: Face = { ...m.face, eyes: "toon", lidAng: 0, low: 0, pupil: 1, eyeScale: 1, look: [0, 0] }, b = m.face.brows ?? { ang: 0, height: 0 };
  const st = m.face.stache;
  switch (e) {
    case "neutral": return { ...f, lid: 0.26, mouth: st ? "line" : "smirk", mouthScale: 0.95, mouthTilt: 0, brows: { ...b, ang: -0.03, height: 0.0, skew: 0 } };
    case "grin": return { ...f, lid: 0.14, low: 0.42, mouth: "teeth", mouthScale: 1.08, mouthOpen: 1, mouthTilt: 0, brows: { ...b, ang: -0.02, height: 0.035, skew: 0 } };
    case "shock": return { ...f, lid: 0.0, eyeScale: 1.14, pupil: 0.55, mouth: "o", mouthScale: 1.25, mouthOpen: 1.3, mouthTilt: 0, brows: { ...b, ang: 0.16, height: 0.075, skew: 0 } };
    case "suspicious": return { ...f, lid: 0.56, lidAng: 0.05, look: [0.7, 0.05], mouth: "smirk", mouthScale: 0.95, mouthTilt: -0.14, mouthX: 0.03, brows: { ...b, ang: -0.12, height: 0.0, skew: 0.04 } };
    case "worried": return { ...f, lid: 0.3, lidAng: -0.3, look: [0, 0.25], mouth: "wavy", mouthScale: 0.75, mouthTilt: 0, brows: { ...b, ang: 0.3, height: 0.03, skew: 0 } };
    case "angry": return { ...f, lid: 0.44, lidAng: 0.34, mouth: "teeth", mouthScale: 0.92, mouthOpen: 0.6, mouthTilt: 0, brows: { ...b, ang: -0.36, height: -0.025, skew: 0 } };
    case "laugh": return { ...f, lid: 1, low: 0.5, mouth: "laugh", mouthScale: 1.1, mouthOpen: 0.95, mouthTilt: 0, brows: { ...b, ang: 0.08, height: 0.05, skew: 0 } };
    case "twitch": return { ...f, lid: 0.5, lidAng: 0.08, look: [-0.6, 0], mouth: "smirk", mouthScale: 0.9, mouthTilt: 0.12, brows: { ...b, ang: -0.1, height: 0.01, skew: -0.035 }, stache: st ? { ...st, twitch: 0.32 } : st };
    default: return m.face;
  }
}

/** a resting stance (the kit example's): weight on one leg, the free foot open, hands relative to the hips */
export function stance(at: [number, number], turn: number, handR: V3, handL: V3, face: Face, poleR?: V3, poleL?: V3, legs = 1): Pose3 {
  const g = turn, w = legs, c = local([at[0], 1.21, at[1]], g, 0.1 * w, 0, 0), floor: V3 = [at[0], 0.034, at[1]];
  const dl = (r: number, u: number, f: number): V3 => local([0, 0, 0], g, r, u, f);
  const support = { p: local(floor, g, 0.3 * w, 0, 0), heading: g - 0.6 * w }, free = { p: local(floor, g, -0.36 * w, 0.12, 0.22), heading: g + 0.55 * w, toe: 0.45 };
  return { hips: c, turn: g, lean: [0, -0.03], footR: support, footL: free, kneePoleR: dl(0.9, 0, 0.45), kneePoleL: dl(-0.25, 0, 1),
    handR: local(c, g, ...handR), handL: local(c, g, ...handL), elbowPoleR: poleR ? dl(...poleR) : dl(1, -0.2, -0.3), elbowPoleL: poleL ? dl(...poleL) : dl(-1, -0.2, -0.3), face };
}

export interface CastOpts { expr?: Expr; face?: Face; /** turn added to "facing the camera" (rad) */ turnOffset?: number; /** absolute turn in the parent's space (rad, 0 = +z); overrides facing the camera */ turn?: number; arms?: Partial<Arms> }

/** builds a cast member standing at (x, y, z) metres in `parent` space (a group scaled to D_SCALE is made for it), turned toward
 *  the camera; sun = world direction TO the sun. Rebuild every frame; dispose the old group with disposeCast. */
export function kitCast(name: CastName, parent: THREE.Object3D, x: number, y: number, z: number, cam: THREE.Vector3, sun: THREE.Vector3, opts: CastOpts = {}) {
  const m = CAST[name], G = new THREE.Group(); G.position.set(x, y, z); G.scale.setScalar(D_SCALE); parent.add(G); G.updateMatrixWorld(true);
  const camD = G.worldToLocal(cam.clone()), turn = opts.turn ?? Math.atan2(camD.x, camD.z) + (opts.turnOffset ?? 0);
  const arms = { ...m.arms, ...opts.arms }, face = opts.face ?? faceOf(m, opts.expr);
  const pose = stance([0, 0], turn, arms.R, arms.L, face, arms.poleR, arms.poleL, m.legs ?? 1);
  // the head looks at the camera even when the body is turned
  if (opts.turn !== undefined || opts.turnOffset) pose.head = { turn: turn + Math.atan2(Math.sin(Math.atan2(camD.x, camD.z) - turn), Math.cos(Math.atan2(camD.x, camD.z) - turn)) * 0.5 };
  const sunL = G.worldToLocal(G.getWorldPosition(new THREE.Vector3()).add(sun)).normalize(), r3 = (v: number) => Math.round(v * 1000) / 1000;   // rounded: the light is part of the material cache key
  const ch = buildCharacter(pose, m.style, { cam: [camD.x, camD.y, camD.z], light: [r3(sunL.x), r3(sunL.y), r3(sunL.z)], shadow: "#3a4e9a", shadowStrength: 0.5, shadowLength: 1.5 });
  G.add(ch);
  return G;
}
export function disposeCast(G: THREE.Object3D) { G.parent?.remove(G); for (const c of G.children) disposeCharacter(c); }

/** the engineer (kept for the older callers): same signature as before */
export function kitEngineer(parent: THREE.Object3D, x: number, y: number, z: number, cam: THREE.Vector3, sun: THREE.Vector3) {
  return kitCast("engineer", parent, x, y, z, cam, sun);
}
/** back-compat export: the engineer's style and resting face */
export const ENGINEER: { style: Style3; face: Face } = { style: ENGINEER_C.style, face: ENGINEER_C.face };
