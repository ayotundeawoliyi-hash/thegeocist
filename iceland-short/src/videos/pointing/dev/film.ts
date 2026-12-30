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
import { FxPool, type Fx, star, spark, ring, bang, sweat, ghost, brain, icon, dialDraw, watchDraw, chartDraw, steam, mark } from "../fx";
import { buildLab2 } from "../stn/lab";
import { build as buildLife, update as updateLife } from "../stn/life";
import { Live } from "../../barings/real";
import { SHOTS, JOINS, QUOTES, EV, F, FPS, TOTAL, smooth, clamp01, glide } from "../story";
import { CAPS } from "../captions";
import { DOORS_A } from "../stn/common";
import { MAN } from "../sprites";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type V3 = [number, number, number];
type Cam = { pos: V3; look: V3; fov: number; roll?: number };
/** dis: a cut that dissolves over that many frames (the old camera keeps running underneath) */
type Key = { t: number; dur?: number; cut?: boolean; dis?: number; c: (f: number) => Cam };
/** true while the old side of an in-shot dissolve renders (things a cut would remove stay for it) */
let OLDPASS = false;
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
/** a slow push toward the look point from frame F(t0), plus a slow arc around it (sides alternate key to key, at
 *  most 6 degrees and 0.18 m sideways, so tight spots stay clear): the camera never stops and a hold is never a
 *  still picture (ricks-clips-check counted half our frames as held) */
const ORBIT = 2.5, ORBIT_MAX = 6, ORBIT_M = 0.18;
const push = (c: () => Cam, t0: number, rate = 0.0025) => (f: number): Cam => {
  const k = c(), n = Math.max(0, f - F(t0)), e = Math.exp(-rate * 1.3 * n);
  const dx = k.pos[0] - k.look[0], dz = k.pos[2] - k.look[2], dist = Math.hypot(dx, dz) || 1;
  const a = (F(t0) % 2 ? 1 : -1) * Math.min((ORBIT * n) / FPS * Math.PI / 180, ORBIT_MAX * Math.PI / 180, ORBIT_M / dist);
  const rx = dx * Math.cos(a) - dz * Math.sin(a), rz = dx * Math.sin(a) + dz * Math.cos(a);
  return { ...k, pos: [k.look[0] + rx * e, k.look[1] + (k.pos[1] - k.look[1]) * e, k.look[2] + rz * e] };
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

// ---------------- the tourist's phone (shot 18) ----------------
// We see through the tourist's eyes: the phone in his ball hands, its screen a live feed of you in the cab (a second
// camera rendered into a texture), the pinch zoom on "weird"; on "yelling" the view pushes into the screen until it
// fills the frame, and the film carries on as the phone's own picture with the camera-app overlay; on "can't hear
// him", cut to the tourist laughing, pointing at the signal himself.
const PH = { up: EV.tourist + 0.15, push: EV.yelling - 0.12, full: EV.yelling + 0.3, back: EV.hear2 - 0.05 };
const TOUR: V3 = [-3.9, 0, 1.9];   // where the tourist stands: abeam of the cab, clear of the stop sign
const PH_D = 0.3, PH_DROP = 0.045, PH_SW = 0.0675, PH_SH = 0.12, POV_FOV = 50;
const PH_FILL = PH_SH / 2 / Math.tan(((POV_FOV / 2) * Math.PI) / 180);   // the distance at which the screen fills the frame
/** the tourist's eyes, your head in the cab, and the phone held in front of him (world), at time t */
function phoneRig(t: number) {
  const E = new THREE.Vector3(TOUR[0] + 0.006 * Math.sin(2.1 * t), 1.52 + 0.005 * Math.sin(2.7 * t + 1), TOUR[2]);
  const head = new THREE.Vector3(STN.t1 + BT.cabSeats[0][0], STN.rail + BT.cabFloor + 1.155, tipZ(18, t) + BT.cabSeats[0][1]);
  const fwd = head.clone().sub(E).normalize(), right = fwd.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), up = right.clone().cross(fwd);
  const S = E.clone().addScaledVector(fwd, PH_D).addScaledVector(up, -PH_DROP), P = S.clone().addScaledVector(fwd, 0.02);
  return { E, head, fwd, up, S, P, fovP: 26 - 9 * smooth((t - EV.weird) / 0.35) };
}
const phoneCamAt = (f: number): Cam => {
  const t = f / FPS, r = phoneRig(t), V = (p: THREE.Vector3): [number, number, number] => [p.x, p.y, p.z];
  if (t < PH.push) return { pos: V(r.E), look: V(r.head), fov: POV_FOV };
  if (t < PH.full) { const u = smooth((t - PH.push) / (PH.full - PH.push)), p = r.E.clone().addScaledVector(r.fwd, (PH_D - PH_FILL) * u).addScaledVector(r.up, -PH_DROP * u); return { pos: V(p), look: V(p.clone().addScaledVector(r.fwd, 5)), fov: POV_FOV }; }
  const j = 0.01; return { pos: V(r.P), look: V(r.head.clone().add(new THREE.Vector3(j * Math.sin(t * 9), j * Math.sin(t * 7 + 2), 0))), fov: r.fovP };
};
/** the camera app's overlay (generic: recording pill + timer, focus corners, zoom chip, stop button), w x h px */
function drawPhoneUI(g: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const k = w / 540; g.clearRect(0, 0, w, h);
  let gr = g.createLinearGradient(0, 0, 0, 150 * k); gr.addColorStop(0, "rgba(0,0,0,0.42)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, 150 * k);
  gr = g.createLinearGradient(0, h - 230 * k, 0, h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.5)"); g.fillStyle = gr; g.fillRect(0, h - 230 * k, w, 230 * k);
  const rr = (x: number, y: number, ww: number, hh: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
  // the recording pill: red, with the running time
  const sec = Math.max(0, t - PH.up + 0.6), ts = `00:${String(Math.floor(sec)).padStart(2, "0")}`;
  g.font = `700 ${30 * k}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const pw = 150 * k; g.fillStyle = "#e5322d"; rr(w / 2 - pw / 2, 62 * k, pw, 46 * k, 23 * k); g.fill();
  g.fillStyle = "#ffffff"; g.fillText(ts, w / 2 + 12 * k, 86 * k);
  if (Math.floor(t * 2) % 2 === 0) { g.beginPath(); g.arc(w / 2 - 46 * k, 85 * k, 8 * k, 0, 7); g.fill(); }
  // focus corners on you
  g.strokeStyle = "#ffd23a"; g.lineWidth = 5 * k; g.lineCap = "round";
  const bx = w * 0.27, by = h * 0.3, bw = w * 0.46, bh = h * 0.3, c = 34 * k;
  for (const [x, y, dx, dy] of [[bx, by, 1, 1], [bx + bw, by, -1, 1], [bx, by + bh, 1, -1], [bx + bw, by + bh, -1, -1]] as const) { g.beginPath(); g.moveTo(x + dx * c, y); g.lineTo(x, y); g.lineTo(x, y + dy * c); g.stroke(); }
  // the zoom chip and the stop button
  const z = 1 + smooth((t - EV.weird) / 0.35), zs = `${z < 1.05 ? "1" : z > 1.95 ? "2" : z.toFixed(1)}x`;
  g.fillStyle = "rgba(20,20,24,0.55)"; g.beginPath(); g.arc(w / 2, h - 205 * k, 30 * k, 0, 7); g.fill();
  g.fillStyle = "#ffd23a"; g.font = `700 ${22 * k}px Montserrat, sans-serif`; g.fillText(zs, w / 2, h - 204 * k);
  g.strokeStyle = "#ffffff"; g.lineWidth = 7 * k; g.beginPath(); g.arc(w / 2, h - 105 * k, 52 * k, 0, 7); g.stroke();
  g.fillStyle = "#e5322d"; rr(w / 2 - 22 * k, h - 127 * k, 44 * k, 44 * k, 9 * k); g.fill();
}

// ---------------- cameras ----------------
const LAB_Y = -220, LAB_X = 0;
const CAMS: Record<number, Key[]> = {
  // 1: behind the two in the cab, the green signal ahead through the windshield; push to the trainer at "smartest"
  // the opening rush: from far down the track, low over the rails, straight at the nose and in through the
  // windshield, landing on the trainer just before he yells (fastest at the start, settling)
  1: [{ t: 0, c: (f) => {
        const t = f / FPS, T1 = 1.25; if (t >= T1) return push(FL(TH, 0, 48), T1, 0.003)(f);
        const e = 1 - Math.pow(1 - t / T1, 3), P0: V3 = [-0.3, CF + 1.2, -38], P1: V3 = [-0.65, CF + 2.05, 5.3], P2: V3 = [-1.0, CF + 1.5, 6.95], K = 0.8;
        const p: V3 = e < K ? P0.map((v, i) => lerp(v, P1[i], i === 1 ? Math.pow(e / K, 0.7) : e / K)) as V3 : P1.map((v, i) => lerp(v, P2[i], smooth((e - K) / (1 - K)))) as V3;
        return { pos: C(...p), look: C(TH[0], TH[1] - 0.06 + 0.25 * (1 - e), TH[2]), fov: lerp(38, 48, smooth(e)) }; } },
      { t: EV.hear0 - 0.15, cut: true, dis: 6, c: push(POV(48), EV.hear0, 0.0012) }],
  // 2: crane down from the skyline to you on the platform beside the train
  2: [{ t: sh(2), c: (f) => { const u = smooth((f / FPS - sh(2)) / (EV.tokyo + 0.6 - sh(2))); return mixCam({ pos: [-6.8, 8.5, -19], look: [-1, 6, 10], fov: 50 }, { pos: [-5.6, 1.55, -6.2], look: [-1.6, 1.45, 3], fov: 44 }, u); } }],
  // 3: in the cab from behind: the trainer squeezes in, the hat, the point at the green light
  3: [{ t: sh(3), c: push(SIDE(42), sh(3), 0.002) },
      { t: EV.hat - 0.15, cut: true, dis: 6, c: push(FL(TH, 0, 46), EV.hat, 0.003) },
      { t: EV.green - 0.25, cut: true, dis: 6, c: push(POV(46), EV.green, 0.0012) }],
  // 4: hard cut, the trainer close: "Signal, green!"
  4: [{ t: sh(4), c: push(cabCam([-0.95, CF + 1.42, 7.1], [TH[0], TH[1] - 0.08, TH[2]], 42, -0.03), sh(4), 0.004) }],
  // 5: from out in front of the nose, looking in through the windshield: two men in a tiny cab
  5: [{ t: sh(5), c: push(cabCam([-3.6, CF + 1.35, 7.8], [0, CF + 1.2, 7.9], 44), sh(5), 0.003) }],
  // 6: the dial "Speed, sixty!", the clock "On time!" (one long take in the cab)
  6: [{ t: sh(6), c: push(SIDE(42), sh(6), 0.003) },
      { t: EV.dial - 0.15, cut: true, dis: 6, c: push(cabCam([-0.4, CF + 1.16, 7.8], [-0.45, CF + 0.76, 7.2], 32), EV.dial, 0.004) },
      { t: EV.speed - 0.05, dur: 9, c: push(FL(TH, 0, 48), EV.speed, 0.002) },
      { t: EV.clock - 0.3, dur: 10, c: push(cabCam([0.95, CF + 1.16, 7.6], [0.45, CF + 0.76, 7.2], 32), EV.clock, 0.004) },
      { t: EV.ontime - 0.1, dur: 10, c: push(FL(TH, 0, 48), EV.ontime, 0.002) }],
  // 7: through the windshield from behind: the empty platform sliding up on the left
  7: [{ t: sh(7), c: push(W_([-6.6, 1.7, 104], [-1.2, 1.2, 140], 50), sh(7), 0.002) }],
  // 8: the trainer points out at the platform
  8: [{ t: sh(8), c: push(FL(TH, 0, 44, 0.03), sh(8), 0.003) }],
  // 9: you, close, side-eye at him
  9: [{ t: sh(9), c: push(cabCam([-1.05, CF + 1.3, 6.8], [RH[0] + 0.1, RH[1] + 0.05, RH[2]], 48), sh(9), 0.003) }],
  // 10: the platform, one long take: you and him by the cab, the platform wide, the conductor at the back, the guard
  10: [{ t: sh(10), c: push(W_([-5.6, 1.5, -3.6], [-1.6, 1.45, 3.4], 44), sh(10), 0.002) },
       // "everyone does it": down the platform, a line of people along the edge pointing at the track one after another
       // a cut, not a move: the glide from the opening camera passed through a platform sign
       { t: EV.notice - 0.1, cut: true, dis: 6, c: (f) => { const u = smooth((f / FPS - EV.notice + 0.1) / 1.5), z = 7.0 + 5.0 * u; return { pos: [-5.6, 1.5, z], look: [-1.7, 1.15, z + 4.6], fov: 50 }; } },
       // the fly down the platform to the conductor: its own path along the open aisle between the seats and the
       // edge (the lanes and queues there are empty for this shot), arching above head height
       { t: EV.conductor - 0.25, dur: 1, c: (f) => {
           const t0 = EV.conductor - 0.25, u = clamp01((f / FPS - t0) / 0.62), e = smooth(u), end = push(W_([-2.4, 1.55, 88.5], [-1.1, 1.5, 95], 44), EV.conductor, 0.002)(f);
           if (u >= 1) return end;
           const x = -2.4 - 3.2 * Math.pow(1 - e, 6), y = lerp(1.5, 1.55, e) + 0.75 * Math.sin(Math.PI * e), z = lerp(11.7, 88.5, e);
           return mixCam({ pos: [x, y, z], look: [x + 0.6, y - 0.15, z + 9], fov: lerp(50, 44, e) }, end, smooth((e - 0.65) / 0.35)); } },
       { t: EV.guy - 0.1, cut: true, dis: 6, c: push(W_([-3.6, 1.45, -10], [0.6, 1.7, -24], 46), EV.guy, 0.002) }],
  // 11: in the cab: he hands you the controls; you just look; way cooler
  11: [{ t: sh(11), c: push(SIDE(42), sh(11), 0.003) },
       { t: EV.look - 0.15, cut: true, dis: 6, c: push(cabCam([-1.05, CF + 1.3, 6.8], [RH[0] + 0.1, RH[1] + 0.05, RH[2]], 46), EV.look, 0.003) }],
  // 12: on the platform by the stop marker: the cab sails past; the passengers watch their platform roll away
  // side-on from the platform (screen-right is +z, the train runs right to left): the long nose slides in past the
  // 停止位置 sign and the guard; the camera runs along with the cab, a little slower, so your window slides past the
  // sign at "stop"; then along the cars, the passengers pressed to the glass
  12: [{ t: sh(12), c: push(W_([-4.0, 1.5, 3.0], [-0.5, 1.45, 4.7], 52), sh(12), 0.002) },
       // once your window is past, the camera eases from 4.6 to 1.5 m/s, so the passenger windows stream past
       { t: EV.sail - 0.1, dur: 16, c: (f) => { const t = f / FPS, d = Math.max(0, t - EV.stop - 0.35), z = 3.72 - 4.6 * (t - EV.stop) + 3.1 * (d - 0.3 * (1 - Math.exp(-d / 0.3))), u = smooth((t - EV.two + 0.3) / 0.8);
         return { pos: [-3.3 - 0.25 * u, 1.42 - 0.1 * u, z], look: [0.4, 1.32 - 0.22 * u, z + 0.65], fov: 58 - 3 * u }; } }],
  // 13: the trainer, close: he turns purple with rage and steams; a whip pan to you, sweating
  13: [{ t: sh(13), c: (f) => { const k = push(cabCam([-1.05, CF + 1.5, 6.85], [TH[0], TH[1] + 0.02, TH[2]], 56, -0.03), sh(13), 0.002)(f); return { ...k, fov: 56 - 6 * smooth((f / FPS - sh(13) - 0.1) / 0.9) }; } },
       { t: EV.didnt - 0.12, dur: 7, c: push(cabCam([-1.05, CF + 1.3, 6.8], [RH[0] + 0.1, RH[1] + 0.05, RH[2]], 46, -0.04), EV.didnt, 0.003) }],
  // 14: in the cab: the sleepy autopilot brain, then everything wakes up
  14: [{ t: sh(14), c: push(cabCam([-0.58, CF + 1.45, 6.52], [RH[0] + 0.02, CF + 1.64, RH[2]], 62), sh(14), 0.0015) },
       { t: EV.point - 0.3, dur: 16, c: push(cabCam([-0.55, CF + 1.46, 6.53], [RH[0] - 0.01, CF + 1.65, RH[2]], 63, 0.02), EV.point, 0.0012) }],
  // 15: the lab: researchers, the test bench, the chart drops
  15: [{ t: sh(15), c: push(W_([0.6, LAB_Y + 1.5, 5.4], [0.6, LAB_Y + 1.3, -1.6], 60), sh(15), 0.0025) },
       { t: EV.mistakes - 0.1, cut: true, dis: 6, c: push(W_([0.6, LAB_Y + 1.85, 2.2], [0.6, LAB_Y + 1.8, -3.4], 48), EV.mistakes, 0.002) }],
  // 16: the next morning: you point at the signal (from behind, the green light ahead)
  16: [{ t: sh(16), c: push(POV(50), sh(16), 0.0004) },
       // a cut, not a glide: the move from over the nose to inside the cab would pass through the dashboard
       { t: EV.point2 - 0.2, cut: true, dis: 6, c: push(cabCam([-1.05, CF + 1.35, 6.8], [RH[0] + 0.1, RH[1] + 0.05, RH[2]], 48), EV.point2 - 0.2, 0.003) }],
  // 17: you close: "Signal, green!"
  17: [{ t: sh(17), c: push(cabCam([-1.0, CF + 1.25, 7.15], [RH[0] + 0.1, RH[1] - 0.06, RH[2]], 40, 0.03), sh(17), 0.004) }],
  // 18: the tourist films the weird guy: the train pulls in; settle on the tourist and the cab
  18: [{ t: sh(18), c: push(W_([-6.4, 1.55, -5.2], [-2.3, 1.35, 4.2], 46), sh(18), 0.002) },
       { t: PH.up, cut: true, c: phoneCamAt },
       { t: PH.back, cut: true, c: push(W_([TOUR[0] - 2.2, 1.42, TOUR[2] - 3.4], [TOUR[0] + 0.1, 1.3, TOUR[2] + 0.1], 44), PH.back, 0.004) }],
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
// shot 10's line of pointers along P1's edge, between the boarding queues: [who, x, z, scale, time they point, seed]
const PTRS: [string, number, number, number, number, number][] = [
  ["guard", -1.7, 12.6, 1, EV.everyone - 0.2, 21], [XS[4], -1.8, 15.6, 1, EV.everyone - 0.05, 22], [XS[17], -1.75, 18.4, 0.72, EV.everyone + 0.1, 23],
  [XS[9], -1.7, 21.4, 1, EV.everyone + 0.25, 24], [XS[25], -1.85, 24.6, 1, EV.everyone + 0.4, 25], [XS[12], -1.75, 27.8, 1, EV.everyone + 0.55, 26]];
// shot 15's lab test: the two volunteers, and when their crosses (just looking) and ticks (pointing) pop
const VOLS = [XS[6], XS[19]], VX = [EV.tested + 0.3, EV.tested + 0.75], VT = [EV.tested + 0.15, EV.tested + 0.6];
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
      trainerCab(t < EV.yell - 0.1 ? "rest" : "point", [[0, "neutral"], [F(EV.yell - 0.1), "say"], [F(EV.hear0 + 0.1), "smirk"]], { flip: true, sq: squashAt(f, F(EV.yell), 0.9), hop: hopAt(f, F(EV.yell) - 2, 7, 0.06) });
      rookSeat("seat_rest", [[0, "neutral"], [F(EV.yell + 0.1), "oh"], [F(EV.hear0), "suspicious"]], { sq: squashAt(f, F(EV.yell + 0.1), 0.94) });
      if (after(EV.yell, t) && t < EV.hear0 - 0.15) add({ key: "bang!", draw: bang("!", "#ffd23a"), p: v3(new THREE.Vector3(...head(standT, 1.9)).add(new THREE.Vector3(-0.25, 0, 0))), size: pop(EV.yell, 0.45) });
      // the signal (seen from the driver's seat) rings with the call
      if (after(EV.hear0 - 0.2, t) && t < EV.smartest) { const s = st.sig.g.getWorldPosition(new THREE.Vector3()); add({ key: "ring", draw: ring, p: [s.x, s.y + 5.0, s.z], size: pop(EV.hear0 - 0.2, 3.2), op: clamp01(1.6 - (t - EV.hear0) * 1.1) }); }
      if (after(EV.smartest, t)) add({ key: "star", draw: star(), p: [standT[0] - 0.35, standT[1] + 1.95, standT[2] - 0.05], size: pop(EV.smartest, 0.22), rot: t * 1.5 });
      break;
    }
    case 2: {
      R = 22;
      cast.push({ who: "rook", pose: "rest", face: faceAt([[0, "nervous"], [F(EV.tokyo + 0.1), "wow"]], f, 2), p: [-1.75, 0, 3.0], sq: squashAt(f, F(EV.tokyo + 0.1), 0.93), hop: hopAt(f, F(EV.tokyo), 7, 0.08) });
      if (after(EV.first + 0.2, t)) add({ key: "sweat", draw: sweat, p: [-1.45, 1.86 - 0.25 * clamp01((t - EV.first - 0.2) * 0.8), 2.85], size: 0.16 });
      break;
    }
    case 3: {
      R = 10;
      const inT = smooth((t - EV.squeezes) / 0.6);
      trainerCab(t < EV.points - 0.1 ? (t < EV.hat ? "rest" : "hips") : "point", [[0, "smirk"], [F(EV.points), "neutral"]], {
        flip: true, p: [standT[0] + 0.7 * (1 - inT), standT[1], standT[2] + 0.4 * (1 - inT)], sq: squashAt(f, F(EV.squeezes + 0.5), 0.9) * squashAt(f, F(EV.points), 0.92), hop: hopAt(f, F(EV.hat), 7, 0.05) });
      rookSeat("seat_rest", [[0, "neutral"], [F(EV.squeezes + 0.4), "oh"], [F(EV.points + 0.2), "suspicious"]], { sq: squashAt(f, F(EV.squeezes + 0.5), 0.95) });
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
      trainerCab("cross", [[0, "neutral"]]);
      rookSeat("seat_rest", [[0, "unimpressed"]]);
      break;
    }
    case 6: {
      R = 10;
      const pT = t < EV.speed - 0.1 ? "rest" : t < EV.clock ? "point" : t < EV.ontime - 0.1 ? "rest" : "point";
      trainerCab(pT, [[0, "neutral"], [F(EV.speed - 0.1), "say"], [F(EV.speede + 0.1), "smile"], [F(EV.ontime - 0.1), "say"], [F(EV.ontimee + 0.1), "smile"]], { flip: true, sq: squashAt(f, F(EV.speed), 0.9) * squashAt(f, F(EV.ontime), 0.9) });
      rookSeat("seat_wheel", [[0, "neutral"], [F(EV.speed + 0.2), "oh"], [F(EV.clock + 0.3), "unimpressed"]]);
      break;
    }
    case 7: case 8: case 9: {
      R = 12; p1 = false;
      trainerCab(t < EV.clear - 0.1 ? "rest" : "point", [[0, "neutral"], [F(EV.clear - 0.1), "say"], [F(EV.cleare + 0.1), "smile"]], { flip: false, sq: squashAt(f, F(EV.clear), 0.88), hop: hopAt(f, F(EV.clear) - 1, 7, 0.06) });
      rookSeat("seat_wheel", [[0, "neutral"], [F(EV.thinking), "suspicious"]], { sq: squashAt(f, F(EV.okay), 0.94) });
      if (after(EV.okay, t)) add({ key: "sweat", draw: sweat, p: [seatR[0] + 0.26, seatR[1] + 1.4 - 0.2 * clamp01((t - EV.okay) * 1.2), seatR[2] - 0.05], size: 0.12 });
      if (id === 7) add({ key: "empty?", draw: bang("?", "#ffffff"), p: [-3.0, 2.2, TZ - 18], size: 0, op: 0 });
      break;
    }
    case 10: {
      R = t < EV.everyone ? 10 : 26;
      cast.push({ who: "rook", pose: t < EV.notice ? "shrug" : "rest", face: faceAt([[0, "laugh"], [F(EV.notice), "oh"]], f, 2), p: [-2.1, 0, 1.2], sq: squashAt(f, F(EV.funny), 0.93), hop: hopAt(f, F(EV.funny), 8, 0.08) });
      cast.push({ who: "trainer", pose: "point", flip: true, face: faceAt([[0, "smile"]], f, 1), p: [-1.55, 0, 4.4], sq: squashAt(f, F(sh(10)) + 3, 0.9) });
      // the line of pointers down the platform edge (staff, commuters, a kid), clear of the boarding queues: each one
      // snaps into a point at the track with a call, one after another
      for (const [who, x, z, sc, t0, sd] of PTRS) {
        const on = t >= t0;
        cast.push({ who, pose: on ? "point" : "rest", flip: MAN[who].face_dir > 0, s: sc, face: faceAt([[0, "neutral"], [F(t0), "say"], [F(t0 + 0.7), "smile"]], f, sd), p: [x, 0, z], sq: squashAt(f, F(t0), 0.9), hop: hopAt(f, F(t0), 7, 0.06) });
      }
      // the conductor at the back of the train, pointing down along it
      const back = STOPZ + 4 * BT.carL + 3 * BT.gap;
      cast.push({ who: "cond", pose: after(EV.conductor, t) ? "point_h" : "rest", flip: false, face: faceAt([[0, "neutral"], [F(EV.conductor + 0.1), "say"]], f, 3), p: [-1.2, 0, back - 3.5], sq: squashAt(f, F(EV.conductor + 0.1), 0.9) });
      // the guard at the platform tip, pointing down the track
      cast.push({ who: "guard", pose: after(EV.track - 0.2, t) ? "point" : "rest", flip: true, face: faceAt([[0, "neutral"], [F(EV.track - 0.2), "say"], [F(EV.ghost), "stunned"]], f, 4), p: [-1.35, 0, -17.5], sq: squashAt(f, F(EV.track - 0.2), 0.9) * squashAt(f, F(EV.ghost), 0.92), hop: hopAt(f, F(EV.ghost), 8, 0.1) });
      if (after(EV.ghost, t)) { const u = t - EV.ghost; add({ key: "ghost", draw: ghost, p: [4.0 + 0.3 * Math.sin(u * 3), 2.0 + 0.15 * Math.sin(u * 4), -27 + 0.5 * u], size: pop(EV.ghost, 2.0), op: clamp01(u * 4) * 0.92 }); }
      break;
    }
    case 11: {
      R = 10;
      const back = smooth((t - EV.hands) / 0.7);
      trainerCab(t < EV.controls ? "present" : "cross", [[0, "smile"], [F(EV.dont), "suspicious"]]); void back;
      rookSeat(t < EV.dont ? "seat_rest" : "seat_wheel", [[0, "happy"], [F(EV.look), "cool_neutral"], [F(EV.cooler), "cool_grin"]], { sq: squashAt(f, F(EV.cooler), 0.92), hop: hopAt(f, F(EV.cooler), 7, 0.05) });
      if (after(EV.cooler, t)) add({ key: "starW", draw: star("#ffffff"), p: [seatR[0] + 0.12, seatR[1] + 1.2, seatR[2] - 0.15], size: pop(EV.cooler, 0.16), rot: t * 2, op: clamp01(1.5 - (t - EV.cooler)) });
      break;
    }
    case 12: {
      R = t < EV.two ? 22 : 14;
      const stop = new THREE.Vector3(-0.75, 0, STOPZ + BT.cabSeats[0][1]);
      // the guard beside the sign: watches the nose come in, then throws his arms up as your window sails past
      cast.push({ who: "guard", pose: after(EV.stop - 0.15, t) ? "both_up" : "rest", flip: true, face: faceAt([[0, "oh"], [F(EV.stop - 0.15), "scream"]], f, 4), p: [-0.95, 0, stop.z + 0.6], sq: squashAt(f, F(EV.stop - 0.15), 0.88), hop: hopAt(f, F(EV.stop - 0.15), 8, 0.1) });
      // you, through the cab's side window: frozen, eyes on the sign as it goes by
      rookSeat("seat_wheel", [[0, "neutral"], [F(EV.stop - 0.3), "stunned"]], { sq: squashAt(f, F(EV.stop - 0.3), 0.92) });
      trainerCab("hips", [[0, "neutral"], [F(EV.stop - 0.2), "stunned"]]);
      if (after(EV.stop - 0.15, t) && t < EV.two) add({ key: "bang!", draw: bang("!", "#ffd23a"), p: [-0.95, 2.5, stop.z + 0.6], size: pop(EV.stop - 0.15, 0.42) });
      break;
    }
    case 13: {
      R = 10;
      rookSeat("seat_both_up", [[0, "stunned"], [F(EV.didnt), "nervous"]], { sq: squashAt(f, F(sh(13)) + 2, 0.9) });
      // the trainer: angry, then the purple fills his head from the chin up, he shakes, and steam blows from his ears
      const fl = smooth((t - sh(13) - 0.12) / 0.8), shake = fl > 0.35 ? 0.014 * fl * Math.sin(t * 90) : 0;
      trainerCab("hips", [[0, "oh"], [F(sh(13)) + 3, "angry"]], { flip: true, flush: fl, p: [standT[0] + shake, standT[1], standT[2]], sq: squashAt(f, F(sh(13)) + 3, 0.9) });
      if (fl > 0.55) {
        const hd = new THREE.Vector3(standT[0], standT[1] + 1.45, standT[2]), rt = new THREE.Vector3(...cam.look).sub(new THREE.Vector3(...cam.pos)).cross(new THREE.Vector3(0, 1, 0)).normalize();
        for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
          const u = ((t - sh(13) - 0.6) * 1.5 + k / 3) % 1; if (u < 0) continue;
          const q = hd.clone().addScaledVector(rt, side * (0.33 + 0.22 * u)).add(new THREE.Vector3(0, 0.05 + 0.3 * u, 0));
          add({ key: "steam", draw: steam, p: v3(q), size: 0.12 + 0.2 * u, op: clamp01((1 - u) * 1.6) * clamp01((fl - 0.55) * 5), rot: side * (0.3 + u) });
        }
      }
      if (after(EV.didnt, t)) add({ key: "sweat", draw: sweat, p: [seatR[0] + 0.26, seatR[1] + 1.4 - 0.2 * clamp01((t - EV.didnt) * 1.2), seatR[2] - 0.05], size: 0.12 });
      break;
    }
    case 14: {
      R = 10;
      const woke = t >= EV.point;
      rookSeat(woke ? "seat_point" : "seat_rest", [[0, "content"], [F(EV.point), "say"], [F(EV.eyes), "wow"], [F(EV.agree), "grin"]], { flip: true, sq: squashAt(f, F(EV.point), 0.88), hop: hopAt(f, F(EV.point), 8, 0.08) });
      const [bx, by, bz] = [seatR[0], seatR[1] + 1.88, seatR[2] - 0.08];
      add({ key: woke ? "brainA" : "brainZ", draw: brain(woke), px: 512, top: true, p: [bx, by + (woke ? 0.03 * Math.sin(t * 8) : 0.02 * Math.sin(t * 2)), bz], size: 0.46 * (woke ? 1 + 0.15 * Math.exp(-8 * (t - EV.point)) : 1) });
      const ic: [string, number, number, number][] = [["eye", EV.eyes, 0.32, 0.04], ["hand", EV.handsE, 0.16, 0.31], ["mouth", EV.mouth, -0.16, 0.31], ["ear", EV.ears, -0.32, 0.04]];
      const ok = t >= EV.agree;
      for (const [k, t0, dx, dy] of ic) if (after(t0 - 0.05, t)) add({ key: `ic${k}${ok}`, draw: icon(k, ok), px: 256, top: true, p: [bx + dx, by + dy, bz + 0.02], size: 0.18 * (t - t0 < 0.15 ? 0.6 + 2.7 * (t - t0) : 1) });
      break;
    }
    case 15: {
      R = 8; p1 = false;
      const L = (x: number, z: number): V3 => [LAB_X + x, LAB_Y, z];
      // the researchers stand beside the board (left and right of it) and point at the chart; nobody in front of it
      cast.push({ who: "res1", pose: t < EV.mistakes ? "clip" : "pointup", flip: true, face: faceAt([[0, "neutral"], [F(EV.dropped), "oh"], [F(EV.eighty + 0.3), "happy"]], f, 5), p: L(-1.35, -2.75), sq: squashAt(f, F(EV.eighty + 0.3), 0.92), hop: hopAt(f, F(EV.eighty + 0.3), 8, 0.08) });
      cast.push({ who: "res2", pose: t < EV.mistakes ? "clip" : "point", flip: false, face: faceAt([[0, "neutral"], [F(EV.dropped), "wow"]], f, 6), p: L(2.55, -2.75) });
      // the test: two volunteers watch the test signal; the one who just looks racks up red crosses, the one who
      // points and calls it gets green ticks
      const [va, vb] = VOLS; if (t < EV.mistakes - 0.1 || OLDPASS) {
      cast.push({ who: va, pose: "rest", flip: MAN[va].face_dir < 0, face: faceAt([[0, "bored"], [F(VX[0]), "oh"]], f, 7), p: L(-0.3, -0.9), sq: squashAt(f, F(VX[0]), 0.93) });
      cast.push({ who: vb, pose: t < EV.tested - 0.1 ? "rest" : "point", flip: MAN[vb].face_dir > 0, face: faceAt([[0, "neutral"], [F(EV.tested - 0.1), "say"], [F(VT[1] + 0.3), "smile"]], f, 8), p: L(1.5, -0.9), sq: squashAt(f, F(EV.tested - 0.1), 0.9), hop: hopAt(f, F(VT[1]), 7, 0.06) });
      VX.forEach((t0, i) => { if (after(t0, t)) add({ key: "markX", draw: mark(false), p: L(-0.3 - 0.18 + 0.36 * i, -0.85).map((v, k) => (k === 1 ? v + 2.0 + 0.04 * i : v)) as V3, size: pop(t0, 0.3), rot: -0.08 + 0.16 * i }); });
      VT.forEach((t0, i) => { if (after(t0, t)) add({ key: "markV", draw: mark(true), p: L(1.5 - 0.18 + 0.36 * i, -0.85).map((v, k) => (k === 1 ? v + 2.0 + 0.04 * i : v)) as V3, size: pop(t0, 0.3), rot: 0.08 - 0.16 * i }); }); }
      break;
    }
    case 16: {
      R = 10;
      rookSeat(t < EV.point2 - 0.1 ? "seat_rest" : "seat_point", [[0, "content"], [F(EV.point2), "smirk"]], { flip: true, sq: squashAt(f, F(EV.point2), 0.9) });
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
      rookSeat("seat_point", [[0, "say"], [F(EV.yelling), "say"]], { flip: true });
      // the tourist: phone up on the platform; behind his eyes while he films (the card would sit on the lens); then
      // laughing, and pointing at the signal himself
      if (t < PH.up) cast.push({ who: "tourist", pose: "phone", flip: true, face: faceAt([[0, "smile"], [F(EV.tourist), "giggle"]], f, 8), p: TOUR });
      else if (t >= PH.back) {
        const tp = EV.hear2 + 0.28, pt = t >= tp;
        cast.push({ who: "tourist", pose: pt ? "point" : "rest", flip: true, face: faceAt([[0, "big_laugh"], [F(tp), "grin"]], f, 8), p: TOUR, sq: squashAt(f, F(PH.back) + 2, 0.9) * squashAt(f, F(tp), 0.9), hop: hopAt(f, F(tp), 7, 0.07) });
        if (pt) { const rt = new THREE.Vector3(...cam.look).sub(new THREE.Vector3(...cam.pos)).cross(new THREE.Vector3(0, 1, 0)).normalize();
          add({ key: "spark", draw: spark, p: v3(new THREE.Vector3(TOUR[0], 1.28, TOUR[2]).addScaledVector(rt, -0.82)), size: pop(tp, 0.3) * (1 + 0.1 * Math.sin(t * 9)) }); }
      }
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
  // the test signal between the two volunteers: a post with a two-lamp head that flips red / green during the test
  const sigMat = new THREE.MeshStandardMaterial({ color: "#111", emissive: "#2bff6a", emissiveIntensity: 2.4 }), sigMat2 = new THREE.MeshStandardMaterial({ color: "#111", emissive: "#ff3030", emissiveIntensity: 0.2 });
  const sigPost = new THREE.Group();
  { const g = sigPost; g.position.set(LAB_X + 0.6, LAB_Y, -1.2); scene.add(g);
    const metal = new THREE.MeshStandardMaterial({ color: "#5d646b", roughness: 0.45, metalness: 0.6 }), blk = new THREE.MeshStandardMaterial({ color: "#17191c", roughness: 0.5 });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
    add(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 24), metal, 0, 0.025, 0); add(new THREE.CylinderGeometry(0.032, 0.032, 1.3, 12), metal, 0, 0.67, 0);
    add(new THREE.BoxGeometry(0.24, 0.46, 0.15), blk, 0, 1.52, 0);
    for (const [m, y] of [[sigMat, 1.62], [sigMat2, 1.42]] as const) add(new THREE.CircleGeometry(0.07, 24), m, 0, y, 0.077); }
  // the tourist's phone: a dark body, the screen showing the feed (a render target), the app overlay on top, and his
  // two ball hands at the sides
  const phRT = new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType });
  const phCam = new THREE.PerspectiveCamera(26, 9 / 16, 0.05, 3000); phCam.layers.enable(NOINK);
  const phUI = document.createElement("canvas"); phUI.width = 540; phUI.height = 960; const phUITex = new THREE.CanvasTexture(phUI); phUITex.colorSpace = THREE.SRGBColorSpace;
  const phone = new THREE.Group(); phone.visible = false; scene.add(phone);
  { const body = new THREE.Mesh(new RoundedBoxGeometry(PH_SW + 0.0065, PH_SH + 0.009, 0.008, 4, 0.006), new THREE.MeshStandardMaterial({ color: "#1d1f24", roughness: 0.35, metalness: 0.4 }));
    body.position.z = -0.0045; phone.add(body);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(PH_SW, PH_SH), new THREE.MeshBasicMaterial({ map: phRT.texture, fog: false })); phone.add(scr);
    const ui = new THREE.Mesh(new THREE.PlaneGeometry(PH_SW, PH_SH), new THREE.MeshBasicMaterial({ map: phUITex, transparent: true, fog: false, depthWrite: false, toneMapped: false })); ui.position.z = 0.0003; phone.add(ui);
    const ink = new THREE.MeshBasicMaterial({ color: "#241726", fog: false });
    for (const sx of [-1, 1]) { const hnd = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 24, 16), ink); hnd.position.set(sx * (PH_SW / 2 + 0.002), -PH_SH * 0.22, -0.003); phone.add(hnd); }
    phone.traverse((o) => o.layers.set(NOINK)); }
  const phDom = document.createElement("canvas"); phDom.width = Math.round(innerWidth * devicePixelRatio); phDom.height = Math.round(innerHeight * devicePixelRatio);
  Object.assign(phDom.style, { position: "absolute", left: "0", top: "0", width: innerWidth + "px", height: innerHeight + "px", pointerEvents: "none", zIndex: "4", display: "none" });
  document.body.appendChild(phDom);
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
    if (s.lab) { const k = smooth((t - EV.dropped - 0.05) / 0.7), k0 = clamp01((t - EV.mistakes + 0.1) / 0.4); lab.chart.set(`c${k0.toFixed(2)}|${k.toFixed(2)}`, (g, w, h) => chartDraw(g, w, h, k0, k)); lab.lamps.forEach((m, i) => (m.emissiveIntensity = Math.floor(t * 2 + i) % 4 === 0 ? 2.5 : 0.25));
      const red = t > EV.tested - 0.2 && t < EV.mistakes && Math.floor((t - EV.tested + 0.2) * 2.4) % 2 === 1; sigMat.emissiveIntensity = red ? 0.15 : 2.4; sigMat2.emissiveIntensity = red ? 2.6 : 0.15; }
    sigPost.visible = !!s.lab && (t < EV.mistakes - 0.1 || OLDPASS);   // the chart close-up (a cut) leaves the test out
    // the crowd: walkers, the boarding lines, faces in the train windows
    const list: Put[] = [...s.cast];
    if (!s.lab) {
      WALKERS.forEach((w, i) => {
        const b = bags.get(i); if (b) b.visible = false;
        if (w.plat === 1 && !s.p1) return;
        // shot 10 looks down the platform edge: the lanes between the camera and the pointers stay empty for the shot
        if (id === 10 && w.plat === 1 && ((w.x > -3.2 && w.x < -2.4 && w.zA === 12) || (w.x < -4.4 && w.x > -5.6 && w.zA === -1))) return;
        const { z, dir } = walkPos(w, f), sp = Math.abs(w.v);
        const pw = walkerAt({ ...w, z0: z - (dir * sp * f) / FPS, v: dir * sp }, f, cam); list.push(pw);
        if (b && pw.bagAt) { b.visible = true; b.position.set(...pw.bagAt); }
      });
      const cabZ = TZ + BT.cabSeats[0][1], cabX = STN.t1 + BT.cabSeats[0][0], camR = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
      for (const q of STILLS) {
        if (q.plat === 1 && !s.p1) continue;
        if (id === 10 && q.plat === 1 && q.p[2] > 10 && q.p[0] > -2.4 && q.pose === "rest") continue;   // shot 10: the edge is the pointers' line
        const sail = id === 12 && t > EV.sail && q.plat === 1;
        const track: [number, string][] = sail ? [[0, "neutral"], [F(EV.sail + 0.2 + (q.seed % 5) * 0.08), "oh"], [F(EV.roll + (q.seed % 4) * 0.1), "stunned"]] : [[0, MOODS[q.seed % 5][0]], [F(9 + (q.seed % 7) * 3), MOODS[q.seed % 5][1]], [F(33 + (q.seed % 5) * 3), MOODS[q.seed % 5][2]]];
        // on the sail-past every head on the platform follows your cab: each one turns as it goes by
        let flip = q.flip;
        if (sail) { const want = Math.sign(camR.x * (cabX - q.p[0]) + camR.z * (cabZ - q.p[2])) || 1; flip = MAN[q.who].face_dir * want < 0; }
        list.push({ who: q.who, pose: sail && q.pose === "rest" && q.seed % 3 === 0 ? "point" : q.pose, face: faceAt(track, f, q.seed), p: q.p, flip, pool: q.pose.startsWith("seat") ? false : undefined });
      }
      // passengers: a few window seats per car on the platform side
      for (let c = 0; c < st.train.cars.length; c++) {
        const n = st.train.seatsAt(c).length;
        for (let k = c === 0 ? 1 : 0; k < n; k += id === 12 ? 1 : 2) {   // every window seat taken on the sail-past
          const seed = 100 + c * 30 + k, who = XS[(c * 5 + k) % XS.length];
          const shock = id === 12 && t > EV.two - 0.4;
          // the sail-past: they press up to the glass (squashed a little), mouths open, as their platform rolls away
          const press = shock ? smooth((t - EV.two + 0.4 - (k % 4) * 0.07) / 0.3) : 0, sp = st.seat(c, k);
          list.push({ who, pose: "seat_rest", face: faceAt(shock ? [[0, "oh"], [F(EV.roll), "stunned"]] : [[0, "neutral"], [F(15 + (seed % 9) * 2), "smile"], [F(40 + (seed % 7)), "neutral"]], f, seed),
            p: [sp.x - 0.22 * press, sp.y, sp.z], sq: 1 - 0.1 * press, hop: 0.2 * press, pool: false, shadow: false, flip: seed % 2 === 0 });
        }
      }
    }
    cards.sync(list, cam);
    cards.root.traverse((o) => { if (o.renderOrder === 2) o.renderOrder = 6; });
    fxp.sync(s.fx, cam);
    // shot 18: the phone in his hands and its live feed; the overlay full-frame once we are inside the phone
    const inHand = id === 18 && t >= PH.up && t < PH.full;
    phone.visible = false;
    if (inHand) {
      const r = phoneRig(t);
      phCam.position.copy(r.P); phCam.fov = r.fovP; phCam.up.set(0, 1, 0); phCam.lookAt(r.head); phCam.updateProjectionMatrix(); phCam.updateMatrixWorld();
      scene.updateMatrixWorld(true);
      view.r.setRenderTarget(phRT); view.r.clear(); view.r.render(scene, phCam); view.r.setRenderTarget(null);
      drawPhoneUI(phUI.getContext("2d")!, 540, 960, t); phUITex.needsUpdate = true;
      phone.position.copy(r.S); phone.quaternion.copy(cam.quaternion); phone.visible = true;
    }
    const full = id === 18 && t >= PH.full && t < PH.back;
    phDom.style.display = full ? "block" : "none";
    if (full) drawPhoneUI(phDom.getContext("2d")!, phDom.width, phDom.height, t);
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
    const sid = shotOf(f).id, keys = CAMS[sid], kd = j ? -1 : keys.findIndex((k) => !!k.dis && f >= F(k.t) && f < F(k.t) + k.dis);
    if (j) { show(j.from, f); view.render(); og.globalAlpha = 1; og.clearRect(0, 0, over.width, over.height); og.drawImage(view.r.domElement, 0, 0); over.style.opacity = String(1 - (f - j.f + 1) / (j.d + 1)); over.style.display = "block"; }
    else if (kd > 0) {
      // an in-shot dissolve: the old camera's picture on top, fading out over the new one
      OLDPASS = true; show(sid, f, () => run(keys.slice(0, kd), f)); OLDPASS = false; view.render();
      og.globalAlpha = 1; og.clearRect(0, 0, over.width, over.height); og.drawImage(view.r.domElement, 0, 0);
      over.style.opacity = String(1 - (f - F(keys[kd].t) + 1) / (keys[kd].dis! + 1)); over.style.display = "block";
    }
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
