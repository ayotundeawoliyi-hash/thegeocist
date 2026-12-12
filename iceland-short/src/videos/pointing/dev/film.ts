// The Japan pointing film on the new station (one world: the station, the viaduct, the city; the lab tucked far below
// for shot 15). Timing from story.ts / timing.ts. window.renderFrame(f) draws film frame f: the shot's camera, the
// cast with acting faces, the walkers (continuous paths, nobody pops in), waiting passengers, faces in the train
// windows, the effects, the sky drift; a dissolve blends two shots in-page; the caption and the moving watermark are
// DOM overlays. The set has no ink: a realistic background with the cartoon cast on top.
import * as THREE from "three";
import { installSoftShadows, sunShadow } from "../../common/softshadow";
import { makeView } from "./post";
import { loadCards, Cards, type Put } from "../cards";
import { NOINK } from "../../whitedeath/ink";
import { setTexBase, texReady } from "../ptex";
import { Station, SUN_DIR, STN } from "../station";
import { BT } from "../bullet";
import { faceAt, squashAt, hopAt } from "../acting";
import { walkerAt, suitcase, type Walker } from "../crowd";
import { FxPool, type Fx, star, spark, ring, bang, sweat, ghost, brainReal, icon, dialDraw, watchDraw, chartDraw } from "../fx";
import { buildLab2 } from "../stn/lab";
import { build as buildLife, update as updateLife } from "../stn/life";
import { Live } from "../../barings/real";
import { SHOTS, JOINS, QUOTES, EV, F, FPS, TOTAL, smooth, clamp01, glide } from "../story";
import { CAPS } from "../captions";
import { DOORS_A } from "../stn/common";
import { MAN } from "../sprites";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";

type V3 = [number, number, number];
type Cam = { pos: V3; look: V3; fov: number; roll?: number };
type Key = { t: number; dur?: number; cut?: boolean; c: (f: number) => Cam };
const sh = (id: number) => SHOTS[id - 1].a / FPS;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)) as V3, look: a.look.map((v, i) => lerp(v, b.look[i], k)) as V3,
  fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll ?? 0, b.roll ?? 0, k),
});
const run = (keys: Key[], f: number) => {
  let cur = keys[0].c(f);
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i], kf = F(k.t);
    if (f < kf) break;
    cur = k.cut ? k.c(f) : mixCam(cur, k.c(f), glide((f - kf) / (k.dur ?? 12)));
  }
  return cur;
};

// ---------------- the train ----------------
let TZ = STN.tip; // the story train's nose z this frame
const STOPZ = STN.tip;
/** the nose z per shot (the train runs toward -z): departing, stopped at the marker, flying through the city, rolling
 *  in along an empty platform, sailing past the stop line, pulling in to stop */
function tipZ(id: number, t: number) {
  switch (id) {
    case 1: return STOPZ - 0.5 * 1.3 * t * t;
    case 6: return -150 - 24 * (t - sh(6));
    case 7: case 8: case 9: { const u = t - sh(7); return 150 - 13 * u + 1.0 * u * u; }
    case 11: return -330 - 22 * (t - sh(11));
    case 12: return STOPZ - 6.5 * (t - EV.stop);
    case 13: { const u = t - sh(13); return STOPZ - 6.5 * (sh(13) - EV.stop) - 6.5 * u + 1.4 * u * u; }
    case 14: return -420 - 20 * (t - sh(14));
    case 18: { const d = EV.weird + 0.2 - t; return d <= 0 ? STOPZ : STOPZ + 0.5 * 2.0 * d * d; }
    default: return STOPZ;
  }
}
/** cab-local (x across, y above the rail top, z from the nose tip) to world */
const C = (x: number, y: number, z: number): V3 => [STN.t1 + x, STN.rail + y, TZ + z];
const cabCam = (p: V3, l: V3, fov: number, roll = 0) => (): Cam => ({ pos: C(...p), look: C(...l), fov, roll });
/** a slow push toward the look point from frame F(t0) (the camera never stops) */
const push = (c: () => Cam, t0: number, rate = 0.0025) => (f: number): Cam => {
  const k = c(), e = Math.exp(-rate * Math.max(0, f - F(t0)));
  return { ...k, pos: k.pos.map((v, i) => k.look[i] + (v - k.look[i]) * e) as V3 };
};
const W_ = (p: V3, l: V3, fov: number, roll = 0) => (): Cam => ({ pos: p, look: l, fov, roll });

const CF = BT.cabFloor;
const RH: V3 = [BT.cabSeats[0][0], CF + 1.155, BT.cabSeats[0][1]];   // the rookie's head, seated (cab-local)
const TH: V3 = [BT.cabStand[0], CF + 1.49, BT.cabStand[1]];          // the trainer's head, standing
/** the two of them through the cab's side window, from the platform side (the train never shows its crew from behind:
 *  the cards would face back at us, away from the windshield) */
const SIDE = (fov = 42, d = 0) => cabCam([-3.4 - d, CF + 1.3, 7.8], [0, CF + 1.2, 7.9], fov);
/** the rookie's eye view out of the windshield: the track ahead and the signal (both of them stay behind the lens) */
const POV = (fov = 50) => cabCam([-0.6, CF + 1.6, 5.75], [-1.5, CF + 2.1, -40], fov);   // just ahead of the glass, over the nose (the dash hides the view from the seat)
/** a close-up from the front-left corner of the cab (between the desk and the side window) */
const FL = (h: V3, d = 0, fov = 44, roll = 0) => cabCam([-1.0, CF + 1.5, 6.95 - d], [h[0], h[1] - 0.06, h[2]], fov, roll);

// ---------------- cameras ----------------
const LAB_Y = -220, LAB_X = 0;
const CAMS: Record<number, Key[]> = {
  // 1: behind the two in the cab, the green signal ahead through the windshield; push to the trainer at "smartest"
  1: [{ t: 0, c: push(FL(TH, 0, 48), 0, 0.003) },
      { t: EV.hear0 - 0.15, cut: true, c: push(POV(48), EV.hear0, 0.0004) },
      { t: EV.smartest - 0.1, cut: true, c: push(SIDE(42), EV.smartest, 0.003) }],
  // 2: crane down from the skyline to you on the platform beside the train
  2: [{ t: sh(2), c: (f) => { const u = smooth((f / FPS - sh(2)) / (EV.tokyo + 0.6 - sh(2))); return mixCam({ pos: [-6.8, 8.5, -19], look: [-1, 6, 10], fov: 50 }, { pos: [-5.6, 1.55, -6.2], look: [-1.6, 1.45, 3], fov: 44 }, u); } }],
  // 3: in the cab from behind: the trainer squeezes in, the hat, the point at the green light
  3: [{ t: sh(3), c: push(SIDE(42), sh(3), 0.002) },
      { t: EV.hat - 0.15, cut: true, c: push(FL(TH, 0, 46), EV.hat, 0.003) },
      { t: EV.green - 0.25, cut: true, c: push(POV(46), EV.green, 0.0004) }],
  // 4: hard cut, the trainer close: "Signal, green!"
  4: [{ t: sh(4), c: push(cabCam([-0.95, CF + 1.42, 7.1], [TH[0], TH[1] - 0.08, TH[2]], 42, -0.03), sh(4), 0.004) }],
  // 5: from out in front of the nose, looking in through the windshield: two men in a tiny cab
  5: [{ t: sh(5), c: push(cabCam([-3.6, CF + 1.35, 7.8], [0, CF + 1.2, 7.9], 44), sh(5), 0.003) }],
  // 6: the dial "Speed, sixty!", the clock "On time!" (one long take in the cab)
  6: [{ t: sh(6), c: push(SIDE(42), sh(6), 0.003) },
      { t: EV.dial - 0.15, cut: true, c: push(cabCam([-0.4, CF + 1.16, 7.8], [-0.45, CF + 0.76, 7.2], 32), EV.dial, 0.004) },
      { t: EV.speed - 0.05, dur: 9, c: push(FL(TH, 0, 48), EV.speed, 0.002) },
      { t: EV.clock - 0.15, cut: true, c: push(cabCam([0.95, CF + 1.16, 7.6], [0.45, CF + 0.76, 7.2], 32), EV.clock, 0.004) },
      { t: EV.ontime - 0.05, cut: true, c: push(FL(TH, 0, 48), EV.ontime, 0.002) }],
  // 7: through the windshield from behind: the empty platform sliding up on the left
  7: [{ t: sh(7), c: push(W_([-6.6, 1.7, 104], [-1.2, 1.2, 140], 50), sh(7), 0.002) }],
  // 8: hard cut, the trainer points out at the platform
  8: [{ t: sh(8), c: push(FL(TH, 0, 44, 0.03), sh(8), 0.003) }],
  // 9: you, close, side-eye at him
  9: [{ t: sh(9), c: push(cabCam([-1.05, CF + 1.3, 6.8], [RH[0] + 0.1, RH[1] + 0.05, RH[2]], 48), sh(9), 0.003) }],
  // 10: the platform, one long take: you and him by the cab, the platform wide, the conductor at the back, the guard
  10: [{ t: sh(10), c: push(W_([-5.6, 1.5, -3.6], [-1.6, 1.45, 3.4], 44), sh(10), 0.002) },
       { t: EV.everyone - 0.2, dur: 24, c: push(W_([-7.4, 2.4, -14], [-2.6, 1.7, 30], 48), EV.everyone, 0.0015) },
       { t: EV.conductor - 0.25, dur: 18, c: push(W_([-2.4, 1.55, 88.5], [-1.1, 1.5, 95], 44), EV.conductor, 0.002) },
       { t: EV.guy - 0.3, dur: 20, c: push(W_([-3.6, 1.45, -10], [0.6, 1.7, -24], 46), EV.guy, 0.002) }],
  // 11: in the cab: he hands you the controls; you just look; way cooler
  11: [{ t: sh(11), c: push(SIDE(42), sh(11), 0.003) },
       { t: EV.look - 0.15, cut: true, c: push(cabCam([-1.05, CF + 1.3, 6.8], [RH[0] + 0.1, RH[1] + 0.05, RH[2]], 46), EV.look, 0.003) }],
  // 12: on the platform by the stop marker: the cab sails past; the passengers watch their platform roll away
  12: [{ t: sh(12), c: push(W_([-5.2, 1.45, -6.5], [-0.6, 1.7, 9], 46), sh(12), 0.002) },
       { t: EV.two - 0.2, dur: 16, c: (f) => { const z = tipZ(12, f / FPS) + 33; return { pos: [-4.6, 1.55, z - 7], look: [0.6, 1.0, z + 1], fov: 46 }; } }],
  // 13: you, close, the platform sliding away behind: shock
  13: [{ t: sh(13), c: push(cabCam([-1.05, CF + 1.3, 6.8], [RH[0] + 0.1, RH[1] + 0.05, RH[2]], 46, -0.04), sh(13), 0.003) }],
  // 14: in the cab: the sleepy autopilot brain, then everything wakes up
  14: [{ t: sh(14), c: push(cabCam([-0.58, CF + 1.45, 6.52], [RH[0] + 0.02, CF + 1.64, RH[2]], 62), sh(14), 0.0015) },
       { t: EV.point - 0.3, dur: 16, c: push(cabCam([-0.55, CF + 1.46, 6.53], [RH[0] - 0.01, CF + 1.65, RH[2]], 63, 0.02), EV.point, 0.0012) }],
  // 15: the lab: researchers, the test bench, the chart drops
  15: [{ t: sh(15), c: push(W_([0.6, LAB_Y + 1.5, 5.4], [0.6, LAB_Y + 1.3, -1.6], 60), sh(15), 0.002) },
       { t: EV.mistakes - 0.2, dur: 16, c: push(W_([0.6, LAB_Y + 1.85, 2.6], [0.6, LAB_Y + 1.8, -3.4], 46), EV.mistakes, 0.002) }],
  // 16: the next morning: you point at the signal (from behind, the green light ahead)
  16: [{ t: sh(16), c: push(POV(50), sh(16), 0.0004) },
       { t: EV.point2 - 0.35, dur: 14, c: push(cabCam([-1.05, CF + 1.35, 6.8], [RH[0] + 0.1, RH[1] + 0.05, RH[2]], 48), EV.point2, 0.003) }],
  // 17: hard cut, you close: "Signal, green!"
  17: [{ t: sh(17), c: push(cabCam([-1.0, CF + 1.25, 7.15], [RH[0] + 0.1, RH[1] - 0.06, RH[2]], 40, 0.03), sh(17), 0.004) }],
  // 18: the tourist films the weird guy: the train pulls in; settle on the tourist and the cab
  18: [{ t: sh(18), c: push(W_([-5.8, 1.5, -13.5], [-1.2, 1.7, 2.5], 46), sh(18), 0.002) },
       { t: EV.weird - 0.3, dur: 22, c: push(W_([-7.2, 1.5, -15], [-1.6, 1.7, 2], 48), EV.weird, 0.0012) }],
};

// ---------------- the crowd ----------------
// A busy Tokyo platform: people walking in lanes clear of the furniture (they walk to the end of their lane and turn
// back, so nobody ever appears or vanishes), queues at every boarding mark, people on the seats, a few standing
// about, the other platforms busy too, and faces in the train windows.
const XS = Object.keys(MAN).filter((k) => /^x\d\d$/.test(k)).sort();
const rr = (i: number, k: number) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1;
type PW = Walker & { plat: number; zA: number; zB: number };
const WALKERS: PW[] = [];
const MOODS: [string, string, string][] = [["neutral", "smile", "neutral"], ["bored", "neutral", "smile"], ["smile", "happy", "neutral"], ["neutral", "content", "smile"], ["unimpressed", "neutral", "bored"]];
let wi = 0;
const lane = (plat: number, x: number, zA: number, zB: number, n: number) => {
  for (let j = 0; j < n; j++, wi++) {
    const i = wi, up = rr(i, 1) < 0.5, sp = 1.0 + 0.45 * rr(i, 2), m = MOODS[i % MOODS.length];
    WALKERS.push({ plat, zA, zB, who: XS[(i * 7 + 3) % XS.length], x: x + 0.12 * (rr(i, 3) - 0.5), z0: zA + (zB - zA) * ((j + rr(i, 4) * 0.8) / n), v: up ? sp : -sp,
      phase: Math.floor(20 * rr(i, 5)), seed: 11 + i, bag: rr(i, 6) < 0.3 ? ["#2f5f9e", "#b8423a", "#3a3d44", "#c9a227", "#5b6b7a"][i % 5] : undefined,
      faces: [[0, m[0]], [F(6 + 14 * rr(i, 7)), m[1]], [F(28 + 18 * rr(i, 8)), m[2]]] });
  }
};
// P1 (ours): beside the boarding queues, behind the centre line, and in the open end; P2 and P0 across the tracks
lane(1, -2.6, 12, 78, 4); lane(1, -2.6, 104, 150, 3); lane(1, -2.95, 12, 46, 3); lane(1, -6.45, -38, 150, 7); lane(1, -6.75, -38, 150, 7); lane(1, -4.6, -38, -17, 2); lane(1, -4.6, -1, 12, 1); lane(1, -5.3, -38, -17, 2); lane(1, -5.3, -1, 12, 1);   // clear of the tourist's shot (camera z -13.5, tourist z -6.2)
lane(2, 10.55, -38, 150, 4); lane(2, 10.9, -38, 150, 4); lane(2, 15.0, -38, 150, 4); lane(2, 15.45, -38, 150, 4);
lane(0, -15.2, -38, 150, 4); lane(0, -19.9, -38, 150, 4); lane(0, -20.4, -38, 150, 4);
/** where a walker is at frame f: back and forth along its lane */
const walkPos = (w: PW, f: number) => {
  const L = w.zB - w.zA, d = w.z0 - w.zA, sp = Math.abs(w.v);
  const s0 = w.v > 0 ? d : 2 * L - d, u = (((s0 + (sp * f) / FPS) % (2 * L)) + 2 * L) % (2 * L);
  return u < L ? { z: w.zA + u, dir: 1 } : { z: w.zB - (u - L), dir: -1 };
};
type Still = { plat: number; who: string; p: V3; seed: number; pose: string; flip?: boolean };
const STILLS: Still[] = [];
let si = 0;
const still = (plat: number, x: number, z: number, pose = "rest") => { const i = si++; STILLS.push({ plat, who: XS[(i * 11 + 5) % XS.length], p: [x, 0, z], seed: 200 + i, pose, flip: rr(i, 9) < 0.5 }); };
// queues at P1's boarding marks (three rows, two lanes), on P2 and P0 where the parked train does not hide them
DOORS_A.forEach((z, d) => { for (const [row, x] of [[0, -1.4], [1, -1.85], [2, -2.3]] as const) for (const dz of [-0.55, 0.55]) if (!(d === 0 && row === 2) && rr(d * 7 + row, dz > 0 ? 3 : 4) < 0.85) still(1, x, z + dz); });
for (const z of [-15, 10, 135]) for (const [x, dz] of [[9.56, -0.55], [9.56, 0.55], [10.01, -0.55], [10.01, 0.55]] as const) still(2, x, z + dz);
for (const z of [-15, 10, 35, 60]) for (const [x, dz] of [[-14.12, -0.55], [-14.12, 0.55], [-14.57, 0.55]] as const) still(0, x, z + dz);
// people on the seats under the canopy (back to back on the centre line) and on the two benches in the open end
for (const z0 of [29.5, 59.5, 89.5, 109.5]) for (let k = 0; k < 4; k++) if (rr(z0, k) < 0.75) still(1, k % 2 ? -3.98 : -5.02, z0 + 0.6 + k * 1.15, "seat_rest");
for (const z of [-16.5, -15.4, -1.4]) still(1, -7.12, z, "seat_rest");
// a few people standing about in the open end, and one on the phone
still(1, -5.6, -13); still(1, -5.9, 7.5); still(1, -7.0, -24, "point"); still(1, -3.2, -30); still(1, -6.2, 11.2, "shrug");
// ---------------- the stage, shot by shot ----------------
type Stage = { cam: Cam; cast: Put[]; fx: Fx[]; p1: boolean; lab?: boolean; R: number };
const v3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const talkIn = (who: string, t: number) => QUOTES.some((q) => q.who === who && t >= q.s && t < q.e);
/** a face track that flaps "talk" while this character's quoted line plays */
const face = (who: string, track: [number, string][], f: number, seed: number) => { void talkIn; void who; return faceAt(track, f, seed); };
const after = (t: number, x: number) => x >= t;

function stage(id: number, f: number, st: Station): Stage {
  const t = f / FPS;
  TZ = tipZ(id, t); st.train.root.position.z = TZ; st.train.root.updateMatrixWorld(true);
  const cam = run(CAMS[id], f);
  const cast: Put[] = [], fx: Fx[] = [];
  const add = (q: Fx) => fx.push(q);
  const pop = (t0: number, s: number) => (t - t0 < 0.15 ? s * (0.5 + 3.3 * Math.max(0, t - t0)) : s);
  let p1 = true, R = 10;
  const seatR = v3(st.cabSpot(0)), standT = v3(st.cabStand());
  const rookSeat = (pose: string, track: [number, string][], extra: Partial<Put> = {}) => cast.push({ who: "rook", pose, face: face("rook", track, f, 2), p: seatR, pool: false, ...extra });
  const trainerCab = (pose: string, track: [number, string][], extra: Partial<Put> = {}) => cast.push({ who: "trainer", pose, face: face("trainer", track, f, 1), p: standT, pool: false, ...extra });
  const head = (p: V3, dy = 1.49): V3 => [p[0], p[1] + dy, p[2]];
  switch (id) {
    case 1: {
      R = 14;
      trainerCab(t < EV.yell - 0.1 ? "rest" : "point", [[0, "neutral"], [F(EV.yell - 0.1), "say"], [F(EV.hear0 + 0.1), "smile"], [F(EV.smartest), "smirk"]], { flip: true, sq: squashAt(f, F(EV.yell), 0.9), hop: hopAt(f, F(EV.yell) - 2, 7, 0.06) });
      rookSeat("seat_rest", [[0, "neutral"], [F(EV.yell + 0.1), "oh"], [F(EV.hear0), "suspicious"]], { sq: squashAt(f, F(EV.yell + 0.1), 0.94) });
      if (after(EV.yell, t) && t < EV.hear0 - 0.15) add({ key: "bang!", draw: bang("!", "#ffd23a"), p: v3(new THREE.Vector3(...head(standT, 1.9)).add(new THREE.Vector3(-0.25, 0, 0))), size: pop(EV.yell, 0.45) });
      // the signal (seen from the driver's seat) rings with the call
      if (after(EV.hear0 - 0.2, t) && t < EV.smartest) { const s = st.sig.g.getWorldPosition(new THREE.Vector3()); add({ key: "ring", draw: ring, p: [s.x, s.y + 5.0, s.z], size: pop(EV.hear0 - 0.2, 3.2), op: clamp01(1.6 - (t - EV.hear0) * 1.1) }); }
      if (after(EV.smartest, t)) add({ key: "star", draw: star(), p: [standT[0] - 0.35, standT[1] + 1.95, standT[2] - 0.05], size: pop(EV.smartest, 0.22), rot: t * 1.5 });
      break;
    }
    case 2: {
      R = 22;
      cast.push({ who: "rook", pose: "rest", face: faceAt([[0, "neutral"], [F(EV.first), "nervous"], [F(EV.tokyo + 0.1), "wow"]], f, 2), p: [-1.75, 0, 3.0], sq: squashAt(f, F(EV.tokyo + 0.1), 0.93), hop: hopAt(f, F(EV.tokyo), 7, 0.08) });
      if (after(EV.first + 0.2, t)) add({ key: "sweat", draw: sweat, p: [-1.45, 1.86 - 0.25 * clamp01((t - EV.first - 0.2) * 0.8), 2.85], size: 0.16 });
      break;
    }
    case 3: {
      R = 10;
      const inT = smooth((t - EV.squeezes) / 0.6);
      trainerCab(t < EV.points - 0.1 ? (t < EV.hat ? "rest" : "hips") : "point", [[0, "smirk"], [F(EV.gloves), "smile"], [F(EV.hat), "grin"], [F(EV.points), "unimpressed"]], {
        flip: true, p: [standT[0] + 0.7 * (1 - inT), standT[1], standT[2] + 0.4 * (1 - inT)], sq: squashAt(f, F(EV.squeezes + 0.5), 0.9) * squashAt(f, F(EV.points), 0.92), hop: hopAt(f, F(EV.hat), 7, 0.05) });
      rookSeat("seat_rest", [[0, "neutral"], [F(EV.squeezes + 0.4), "oh"], [F(EV.gloves), "unimpressed"], [F(EV.points + 0.2), "suspicious"]], { sq: squashAt(f, F(EV.squeezes + 0.5), 0.95) });
      if (after(EV.points, t)) { const s = st.sig.g.getWorldPosition(new THREE.Vector3()); add({ key: "spark", draw: spark, p: [s.x, s.y + 5.0, s.z], size: pop(EV.points, 2.6) * (1 + 0.1 * Math.sin(t * 9)) }); }
      break;
    }
    case 4: {
      R = 8;
      trainerCab("point", [[0, "say"], [F(EV.sig1e), "smile"]], { flip: true, sq: squashAt(f, F(sh(4)) + 2, 0.88), hop: hopAt(f, F(sh(4)), 7, 0.06) });
      rookSeat("seat_rest", [[0, "oh"]]);
      add({ key: "bang!", draw: bang("!", "#ffd23a"), p: v3(new THREE.Vector3(...head(standT, 1.82)).add(new THREE.Vector3(-0.32, 0, -0.1))), size: pop(sh(4), 0.3) });
      break;
    }
    case 5: {
      R = 12;
      trainerCab("cross", [[0, "unimpressed"], [F(EV.you2), "neutral"]]);
      rookSeat("seat_rest", [[0, "neutral"], [F(EV.you2 + 0.2), "suspicious"]]);
      break;
    }
    case 6: {
      R = 10;
      const pT = t < EV.speed - 0.1 ? "rest" : t < EV.clock ? "point" : t < EV.ontime - 0.1 ? "rest" : "point";
      trainerCab(pT, [[0, "neutral"], [F(EV.speed - 0.1), "say"], [F(EV.speede + 0.1), "smile"], [F(EV.clock), "neutral"], [F(EV.ontime - 0.1), "say"], [F(EV.ontimee + 0.1), "grin"]], { flip: true, sq: squashAt(f, F(EV.speed), 0.9) * squashAt(f, F(EV.ontime), 0.9) });
      rookSeat("seat_wheel", [[0, "neutral"], [F(EV.speed + 0.2), "oh"], [F(EV.clock + 0.3), "unimpressed"], [F(EV.ontime + 0.2), "bored"]]);
      break;
    }
    case 7: case 8: case 9: {
      R = 12; p1 = false;
      trainerCab(t < EV.clear - 0.1 ? "rest" : "point", [[0, "neutral"], [F(EV.clear - 0.1), "say"], [F(EV.cleare + 0.1), "smile"], [F(EV.thinking), "content"]], { flip: false, sq: squashAt(f, F(EV.clear), 0.88), hop: hopAt(f, F(EV.clear) - 1, 7, 0.06) });
      rookSeat("seat_wheel", [[0, "neutral"], [F(EV.clear + 0.1), "oh"], [F(EV.thinking), "suspicious"]], { sq: squashAt(f, F(EV.okay), 0.94) });
      if (after(EV.okay, t)) add({ key: "sweat", draw: sweat, p: [seatR[0] + 0.26, seatR[1] + 1.4 - 0.2 * clamp01((t - EV.okay) * 1.2), seatR[2] - 0.05], size: 0.12 });
      if (id === 7) add({ key: "empty?", draw: bang("?", "#ffffff"), p: [-3.0, 2.2, TZ - 18], size: 0, op: 0 });
      break;
    }
    case 10: {
      R = t < EV.everyone ? 10 : 26;
      cast.push({ who: "rook", pose: t < EV.notice ? "shrug" : "rest", face: faceAt([[0, "giggle"], [F(EV.funny), "laugh"], [F(EV.notice), "oh"], [F(EV.everyone + 0.3), "wow"], [F(EV.ghost), "stunned"]], f, 2), p: [-2.1, 0, 1.2], sq: squashAt(f, F(EV.funny), 0.93), hop: hopAt(f, F(EV.funny), 8, 0.08) });
      cast.push({ who: "trainer", pose: "point", flip: true, face: faceAt([[0, "say"], [F(EV.funny + 0.4), "smile"], [F(EV.notice + 0.2), "say"], [F(EV.notice + 1.3), "smile"]], f, 1), p: [-1.55, 0, 4.4], sq: squashAt(f, F(sh(10)) + 3, 0.9) });
      // the conductor at the back of the train, pointing down along it
      const back = STOPZ + 4 * BT.carL + 3 * BT.gap;
      cast.push({ who: "cond", pose: after(EV.conductor, t) ? "point_h" : "rest", flip: false, face: faceAt([[0, "neutral"], [F(EV.conductor + 0.1), "say"], [F(EV.back + 0.4), "smile"]], f, 3), p: [-1.2, 0, back - 3.5], sq: squashAt(f, F(EV.conductor + 0.1), 0.9) });
      // the guard at the platform tip, pointing down the track
      cast.push({ who: "guard", pose: after(EV.track - 0.2, t) ? "point" : "rest", flip: true, face: faceAt([[0, "neutral"], [F(EV.track - 0.2), "say"], [F(EV.ghost), "stunned"]], f, 4), p: [-1.35, 0, -17.5], sq: squashAt(f, F(EV.track - 0.2), 0.9) * squashAt(f, F(EV.ghost), 0.92), hop: hopAt(f, F(EV.ghost), 8, 0.1) });
      if (after(EV.ghost, t)) { const u = t - EV.ghost; add({ key: "ghost", draw: ghost, p: [4.0 + 0.3 * Math.sin(u * 3), 2.0 + 0.15 * Math.sin(u * 4), -27 + 0.5 * u], size: pop(EV.ghost, 2.0), op: clamp01(u * 4) * 0.92 }); }
      break;
    }
    case 11: {
      R = 10;
      const back = smooth((t - EV.hands) / 0.7);
      trainerCab(t < EV.controls ? "present" : "cross", [[0, "smile"], [F(EV.controls), "content"], [F(EV.dont), "suspicious"], [F(EV.cooler), "unimpressed"]]); void back;
      rookSeat(t < EV.dont ? "seat_rest" : "seat_wheel", [[0, "neutral"], [F(EV.controls), "happy"], [F(EV.dont), "smirk"], [F(EV.look), "cool_neutral"], [F(EV.cooler), "cool_smirk"], [F(EV.cooler + 0.5), "cool_grin"]], { sq: squashAt(f, F(EV.cooler), 0.92), hop: hopAt(f, F(EV.cooler), 7, 0.05) });
      if (after(EV.cooler, t)) add({ key: "starW", draw: star("#ffffff"), p: [seatR[0] + 0.12, seatR[1] + 1.2, seatR[2] - 0.15], size: pop(EV.cooler, 0.16), rot: t * 2, op: clamp01(1.5 - (t - EV.cooler)) });
      break;
    }
    case 12: {
      R = t < EV.two ? 22 : 14;
      const stop = new THREE.Vector3(-0.75, 0, STOPZ + BT.cabSeats[0][1]);
      cast.push({ who: "guard", pose: after(EV.stop, t) ? "both_up" : "rest", face: faceAt([[0, "neutral"], [F(EV.sail), "oh"], [F(EV.stop + 0.1), "scream"], [F(EV.roll), "stunned"]], f, 4), p: [-2.2, 0, stop.z - 2.5], sq: squashAt(f, F(EV.stop + 0.1), 0.88), hop: hopAt(f, F(EV.stop), 8, 0.1) });
      break;
    }
    case 13: {
      R = 10;
      rookSeat("seat_both_up", [[0, "stunned"], [F(EV.didnt), "nervous"]], { sq: squashAt(f, F(sh(13)) + 2, 0.9) });
      trainerCab("hips", [[0, "oh"], [F(EV.looked + 0.3), "unimpressed"]]);
      if (after(EV.didnt, t)) add({ key: "sweat", draw: sweat, p: [seatR[0] + 0.26, seatR[1] + 1.4 - 0.2 * clamp01((t - EV.didnt) * 1.2), seatR[2] - 0.05], size: 0.12 });
      break;
    }
    case 14: {
      R = 10;
      const woke = t >= EV.point;
      rookSeat(woke ? "seat_point" : "seat_rest", [[0, "bored"], [F(EV.autopilot), "content"], [F(EV.point), "say"], [F(EV.eyes), "wow"], [F(EV.agree), "grin"]], { flip: true, sq: squashAt(f, F(EV.point), 0.88), hop: hopAt(f, F(EV.point), 8, 0.08) });
      const [bx, by, bz] = [seatR[0], seatR[1] + 1.88, seatR[2] - 0.08];
      add({ key: woke ? "brainR1" : "brainR0", draw: brainReal(woke), px: 512, top: true, p: [bx, by + (woke ? 0.03 * Math.sin(t * 8) : 0.02 * Math.sin(t * 2)), bz], size: 0.47 * (woke ? 1 + 0.15 * Math.exp(-8 * (t - EV.point)) : 1) });
      const ic: [string, number, number, number][] = [["eye", EV.eyes, 0.32, 0.04], ["hand", EV.handsE, 0.16, 0.31], ["mouth", EV.mouth, -0.16, 0.31], ["ear", EV.ears, -0.32, 0.04]];
      const ok = t >= EV.agree;
      for (const [k, t0, dx, dy] of ic) if (after(t0 - 0.05, t)) add({ key: `ic${k}${ok}`, draw: icon(k, ok), px: 256, top: true, p: [bx + dx, by + dy, bz + 0.02], size: 0.18 * (t - t0 < 0.15 ? 0.6 + 2.7 * (t - t0) : 1) });
      break;
    }
    case 15: {
      R = 8; p1 = false;
      const L = (x: number, z: number): V3 => [LAB_X + x, LAB_Y, z];
      // the researchers stand beside the board (left and right of it) and point at the chart; nobody in front of it
      cast.push({ who: "res1", pose: t < EV.tested + 0.3 ? "clip" : "pointup", flip: true, face: faceAt([[0, "neutral"], [F(EV.tested), "suspicious"], [F(EV.dropped), "oh"], [F(EV.eighty + 0.3), "happy"]], f, 5), p: L(-1.35, -2.75), sq: squashAt(f, F(EV.eighty + 0.3), 0.92), hop: hopAt(f, F(EV.eighty + 0.3), 8, 0.08) });
      cast.push({ who: "res2", pose: t < EV.mistakes ? "clip" : "point", flip: false, face: faceAt([[0, "smirk"], [F(EV.mistakes), "wow"], [F(EV.eighty + 0.2), "grin"]], f, 6), p: L(2.55, -2.75) });
      break;
    }
    case 16: {
      R = 10;
      rookSeat(t < EV.point2 - 0.1 ? "seat_rest" : "seat_point", [[0, "content"], [F(EV.morning + 0.3), "neutral"], [F(EV.point2), "smirk"]], { flip: true, sq: squashAt(f, F(EV.point2), 0.9) });
      trainerCab("cross", [[0, "neutral"], [F(EV.point2 + 0.2), "oh"], [F(EV.point2 + 0.8), "smile"]], { p: [standT[0] + 0.25, standT[1], standT[2] + 0.75] });
      break;
    }
    case 17: {
      R = 8;
      rookSeat("seat_point", [[0, "say"], [F(EV.sig2e), "grin"]], { flip: true, sq: squashAt(f, F(sh(17)) + 2, 0.88), hop: hopAt(f, F(sh(17)), 7, 0.06) });
      add({ key: "spark", draw: spark, p: [seatR[0] - 0.5, seatR[1] + 1.25, seatR[2] - 0.6], size: pop(sh(17), 0.22) });
      break;
    }
    case 18: {
      R = 18;
      rookSeat("seat_point", [[0, "say"], [F(EV.weird + 0.3), "smile"], [F(EV.yelling), "say"], [F(EV.hear2), "grin"]], { flip: true });
      cast.push({ who: "tourist", pose: "phone", flip: true, face: faceAt([[0, "smile"], [F(EV.films), "giggle"], [F(EV.weird), "laugh"], [F(EV.yelling + 0.2), "lol"], [F(EV.hear2), "big_laugh"]], f, 8), p: [-3.4, 0, -6.2], sq: squashAt(f, F(EV.weird), 0.92) * squashAt(f, F(EV.hear2), 0.9), hop: hopAt(f, F(EV.hear2), 8, 0.08) });
      break;
    }
  }
  return { cam, cast, fx, p1, lab: id === 15, R };
}

// ---------------- the page ----------------
installSoftShadows();
(async () => {
  setTexBase("tex/", "sky/");
  await loadCards("chars/");
  const scene = new THREE.Scene(); const st = new Station(); scene.add(st.root);
  const cards = new Cards(); st.root.add(cards.root);
  const fxp = new FxPool(); fxp.root.traverse((o) => o.layers.set(NOINK)); scene.add(fxp.root);
  // the lab, far below the world
  const lab = buildLab2(); lab.root.position.set(LAB_X, LAB_Y, 0); scene.add(lab.root);
  // the streets under the viaduct, traffic, the expressway and the second commuter line
  buildLife(st.root);
  // SwiftShader draws stray dotted pixels across the frame from very long thin triangles (rails, wires, rail edges, the
  // expressway): cut every long, plain mesh into pieces of at most 20 m (the look is unchanged)
  { const tess = new TessellateModifier(20, 8), bb = new THREE.Box3(), sz = new THREE.Vector3(); let n = 0;
    st.root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material)) return;
      const g = m.geometry as THREE.BufferGeometry; if (!g.attributes.position || g.groups.length > 1) return;
      if (Object.keys(g.attributes).some((k) => !["position", "normal", "uv", "uv1", "color"].includes(k))) return;
      g.computeBoundingBox(); g.boundingBox!.getSize(sz); if (Math.max(sz.x, sz.z) < 40) return;
      const tri = (g.index ? g.index.count : g.attributes.position.count) / 3; if (tri > 40000) return;
      const ng = tess.modify(g); if (ng.attributes.position.count > 3 * 400000) return;
      m.geometry = ng; n++; void bb;
    });
    (window as any).tessCount = n; }
  // the cab's smoked sun visors hang right where the close-up cameras sit: take them out
  st.train.cab.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).transparent && Math.abs((m.material as THREE.Material).opacity - 0.8) < 0.01) m.visible = false; });
  lab.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.receiveShadow = true; m.castShadow = true; } });
  const labLights = [new THREE.PointLight("#fff6e8", 14, 14, 1.4), new THREE.PointLight("#e8f2ff", 10, 14, 1.4)];
  labLights[0].position.set(LAB_X - 1.2, LAB_Y + 3.0, 0.6); labLights[1].position.set(LAB_X + 2.2, LAB_Y + 3.0, 1.2);
  for (const l of labLights) { l.visible = false; scene.add(l); }
  // the cab's speed dial and clock (live faces on small sloped panels on the console)
  const dial = new Live(512, 512), clock = new Live(512, 512);
  for (const [lv, x] of [[dial, -0.45], [clock, 0.45]] as const) {
    const g = new THREE.Group(); g.position.set(x, CF + 0.86, 7.2); g.rotation.x = -0.64; st.train.cars[0].add(g);
    const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.04), new THREE.MeshStandardMaterial({ color: "#2a2e34", roughness: 0.5, metalness: 0.3 })); pnl.position.z = -0.021; g.add(pnl);
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.12, 40), new THREE.MeshStandardMaterial({ map: lv.tex, emissive: "#ffffff", emissiveMap: lv.tex, emissiveIntensity: 0.35, roughness: 0.25 })); d.position.z = 0.001; g.add(d);
  }
  // suitcases behind the walkers that carry one
  const bags = new Map<number, THREE.Group>();
  WALKERS.forEach((w, i) => { if (w.bag) { const b = suitcase(w.bag); b.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); scene.add(b); bags.set(i, b); } });
  await texReady();
  const cam = new THREE.PerspectiveCamera(45, 1, 0.05, 3000); cam.layers.enable(NOINK);
  const view = makeView(scene, cam, { ink: false }); view.r.shadowMap.type = THREE.PCFShadowMap;
  const hemi = new THREE.HemisphereLight("#b4d0ff", "#9a8f7c", 0.75); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff1d8", 2.8); scene.add(sun, sun.target);
  scene.fog = new THREE.Fog("#cfe1f0", 160, 1100);
  const envScene = new THREE.Scene(); const sky2 = st.sky.clone(); sky2.traverse((o) => o.layers.set(0)); envScene.add(sky2);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#8c8a86" })); ground.position.y = -20; envScene.add(ground);
  const pm = new THREE.PMREMGenerator(view.r); scene.environment = pm.fromScene(envScene, 0.02, 0.1, 3000).texture; scene.environmentIntensity = 0.45;
  cards.sun = SUN_DIR.clone().negate();
  // the green departure signal, lit
  st.sig.lamps.forEach((m, i) => { m.emissiveIntensity = i === st.sig.lamps.length - 1 ? 3.2 : 0; });

  const show = (id: number, f: number, ov?: () => Cam) => {
    const t = f / FPS, s = stage(id, f, st);
    if (ov) s.cam = ov();
    st.train.root.position.z = TZ;
    cam.position.set(...s.cam.pos); cam.fov = s.cam.fov; cam.up.set(0, 1, 0); cam.lookAt(...s.cam.look); if (s.cam.roll) cam.rotateZ(s.cam.roll);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    st.drift(t, cam); updateLife(t);
    // light: the sun box around the action; the lab has its own lamps
    sun.visible = !s.lab; for (const l of labLights) l.visible = !!s.lab; hemi.intensity = s.lab ? 1.1 : 0.75;
    const d = new THREE.Vector3(...s.cam.look).sub(cam.position).setY(0).normalize(), at = cam.position.clone().addScaledVector(d, Math.min(s.R, 30)).setY(s.lab ? LAB_Y : 0);
    sun.target.position.copy(at); sun.position.copy(at).addScaledVector(SUN_DIR, 60 + s.R);
    sunShadow(sun, { R: s.R, size: 0.6, map: 4096, near: 10, far: 160 + 2 * s.R, bias: -0.0006, normalBias: 0.09 });
    // live dials
    const spd = id === 6 ? 60 * smooth((t - EV.dial) / 0.9) + 1.5 * Math.sin(t * 7) : id === 1 || id === 7 || id === 8 || id === 9 || id === 13 ? 30 : id === 11 || id === 14 ? 60 : 0;
    const q = Math.round(spd * 2) / 2; dial.set(`d${q}`, (g, w, h) => dialDraw(g, w, h, q));
    const sec = Math.floor(t) % 60; clock.set(`w${sec}`, (g, w, h) => watchDraw(g, w, h, sec));
    if (s.lab) { const k = smooth((t - EV.dropped - 0.05) / 0.7), k0 = clamp01((t - EV.mistakes + 0.1) / 0.4); lab.chart.set(`c${k0.toFixed(2)}|${k.toFixed(2)}`, (g, w, h) => chartDraw(g, w, h, k0, k)); lab.lamps.forEach((m, i) => (m.emissiveIntensity = Math.floor(t * 2 + i) % 4 === 0 ? 2.5 : 0.25)); }
    // the crowd: walkers, the boarding lines, faces in the train windows
    const list: Put[] = [...s.cast];
    if (!s.lab) {
      WALKERS.forEach((w, i) => {
        const b = bags.get(i); if (b) b.visible = false;
        if (w.plat === 1 && !s.p1) return;
        const { z, dir } = walkPos(w, f), sp = Math.abs(w.v);
        const pw = walkerAt({ ...w, z0: z - (dir * sp * f) / FPS, v: dir * sp }, f, cam); list.push(pw);
        if (b && pw.bagAt) { b.visible = true; b.position.set(...pw.bagAt); }
      });
      for (const q of STILLS) {
        if (q.plat === 1 && !s.p1) continue;
        const sail = id === 12 && t > EV.sail && q.plat === 1;
        const track: [number, string][] = sail ? [[0, "neutral"], [F(EV.sail + 0.2 + (q.seed % 5) * 0.08), "oh"], [F(EV.roll + (q.seed % 4) * 0.1), "stunned"]] : [[0, MOODS[q.seed % 5][0]], [F(9 + (q.seed % 7) * 3), MOODS[q.seed % 5][1]], [F(33 + (q.seed % 5) * 3), MOODS[q.seed % 5][2]]];
        list.push({ who: q.who, pose: sail && q.pose === "rest" && q.seed % 3 === 0 ? "point" : q.pose, face: faceAt(track, f, q.seed), p: q.p, flip: q.flip, pool: q.pose.startsWith("seat") ? false : undefined });
      }
      // passengers: a few window seats per car on the platform side
      for (let c = 0; c < st.train.cars.length; c++) {
        const n = st.train.seatsAt(c).length;
        for (let k = c === 0 ? 1 : 0; k < n; k += 2) {
          const seed = 100 + c * 30 + k, who = XS[(c * 5 + k) % XS.length];
          const shock = id === 12 && t > EV.two - 0.4;
          list.push({ who, pose: "seat_rest", face: faceAt(shock ? [[0, "neutral"], [F(EV.two - 0.3 + (k % 4) * 0.07), "oh"], [F(EV.roll), "stunned"]] : [[0, "neutral"], [F(15 + (seed % 9) * 2), "smile"], [F(40 + (seed % 7)), "neutral"]], f, seed), p: v3(st.seat(c, k)), pool: false, shadow: false, flip: seed % 2 === 0 });
        }
      }
    }
    cards.sync(list, cam);
    cards.root.traverse((o) => { if (o.renderOrder === 2) o.renderOrder = 6; });
    fxp.sync(s.fx, cam);
    scene.updateMatrixWorld(true);
    return list;
  };

  // ---------------- overlays: dissolve, caption, watermark ----------------
  const over = document.createElement("canvas"); over.id = "over";
  Object.assign(over.style, { position: "absolute", left: "0", top: "0", width: innerWidth + "px", height: innerHeight + "px", pointerEvents: "none" });
  over.width = view.r.domElement.width; over.height = view.r.domElement.height; document.body.appendChild(over);
  const og = over.getContext("2d")!;
  const cap = document.getElementById("cap")!; document.body.appendChild(cap);
  const wm = document.getElementById("wm")!; document.body.appendChild(wm);
  // the watermark: top-left, top-right, centre-left, centre-right, repeat; each spot holds 6 s with 0.6 s fades
  const SPOTS = [{ left: "22px", right: "", top: "74px" }, { left: "", right: "22px", top: "74px" }, { left: "22px", right: "", top: "430px" }, { left: "", right: "22px", top: "430px" }];
  const HOLD = 6.0, FADE = 0.6;
  const setWm = (t: number) => { const k = Math.floor(t / HOLD), u = t - k * HOLD; Object.assign(wm.style, SPOTS[k % 4]); wm.style.opacity = String(0.5 * Math.min(clamp01(u / FADE), clamp01((HOLD - u) / FADE))); };
  const setCap = (t: number) => { const c = CAPS.find((k) => t >= k.s - 0.05 && t < k.e - 0.05); cap.textContent = c ? c.t : ""; };
  const shotOf = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

  const W = window as unknown as Record<string, unknown>;
  W.renderFrame = (f: number) => {
    const t = f / FPS;
    const j = JOINS.find((q) => q.d > 0 && f >= q.f && f < q.f + q.d);
    if (j) { show(j.from, f); view.render(); og.globalAlpha = 1; og.clearRect(0, 0, over.width, over.height); og.drawImage(view.r.domElement, 0, 0); over.style.opacity = String(1 - (f - j.f + 1) / (j.d + 1)); over.style.display = "block"; }
    else over.style.display = "none";
    show(shotOf(f).id, f); view.render();
    setCap(t); setWm(t);
  };
  W.renderShot = (id: number, f: number) => { over.style.display = "none"; show(id, f); view.render(); cap.textContent = ""; setWm(f / FPS); };
  W.qa = (f: number) => { const id = shotOf(f).id; const list = show(id, f); return { id, ...cards.qa(list, st.root, cam) }; };
  W.proj = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(cam); return [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]; };
  // probes for camera work: render shot id at frame f from a given camera (cab-local when cab), raycast in the cab
  W.probe = (id: number, f: number, p: V3, l: V3, fov: number, cab = true) => { over.style.display = "none"; show(id, f, () => (cab ? cabCam(p, l, fov)() : W_(p, l, fov)())); view.render(); cap.textContent = ""; };
  W.ray = (p: V3, d: V3) => { stage(1, 0, st); const rc = new THREE.Raycaster(new THREE.Vector3(...C(...p)), new THREE.Vector3(...d).normalize()); const h = rc.intersectObject(st.train.root, true)[0]; return h ? [+h.distance.toFixed(3), h.object.name || (h.object as THREE.Mesh).geometry?.type] : null; };
  W.dbg = { scene, st, cam, view, cards, THREE };
  W.total = TOTAL;
  W.ready = true;
})();
