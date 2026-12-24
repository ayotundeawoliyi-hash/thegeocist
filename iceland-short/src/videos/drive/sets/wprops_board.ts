// Ron's A-frame sandwich chalkboard (shots 9, 23, 26, 28): the Poly Haven standing_chalkboard_01 (CC0) frame and slate,
// with two chalk faces drawn stroke by stroke in a single-stroke hand-lettering font (wprops_font.ts).
//   Front: RON'S GARAGE header; "AIR: FREE" (wiped off with a sleeve) then "$20 / PER TIRE" written stroke by stroke.
//   Back:  GAY-LUSSAC'S LAW, a tire wearing a top hat, COLD AIR = SOFTER PUSH, and -10°F → -1 PSI.
//
//   const b = sandwichBoard()                 // origin at the ground between the legs; front face looks toward +z
//   b.setFront({ wipe, write, fade })         // wipe 0..1 (sleeve sweeps left to right), write 0..1 (pen length), fade 0..1 (spring sun)
//   b.chalkTip()                              // world position of the chalk tip while writing (null when not writing): put Ron's hand here
//   b.sleeve()                                // world position of the sleeve's centre while wiping (null otherwise)
//   b.pose({ spin, lift, rock })              // whole board: spin (rad about y), lift (m), rock (rad, side wobble on one leg)
//   b.flip(k)                                 // 0..1 Ron lifts it, turns it 180 deg and sets it down (spin + lift + settle)
// Needs needPH(["standing_chalkboard_01"]) at module load (done here).
import * as THREE from "three";
import { needPH, ph } from "./phProps";
import { cnv, ctx2, canTex, rnd, clamp01, smooth } from "./wprops_util";
import { layoutStrokes, drawStrokes, totalLen, Stroke, TextLine } from "./wprops_font";

needPH(["standing_chalkboard_01"]);
const CW = 1024, CHh = 1512;           // canvas per face (0.769 x 1.135 m slate)
const FW = 0.769, FH = 1.135, FC = new THREE.Vector3(0.0135, 0.881, 0.18), TILT = -0.2117;
const WHITE = "rgba(244,243,236,0.95)", YEL = "rgba(250,228,120,0.95)", BLUE = "rgba(170,215,250,0.95)", PINK = "rgba(250,170,170,0.95)";
let GRAIN: HTMLCanvasElement | null = null;
/** chalk grain: speckle + drag streaks, used to knock holes out of every stroke (destination-out) */
function grain() {
  if (GRAIN) return GRAIN; const c = cnv(CW, CHh), g = ctx2(c), r = rnd(21); g.clearRect(0, 0, CW, CHh);
  for (let i = 0; i < 90000; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; g.fillRect(r() * CW, r() * CHh, 1 + r() * 2.2, 1 + r() * 1.6); }
  for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(0,0,0,${0.25 + r() * 0.4})`; g.lineWidth = 0.8 + r(); const x = r() * CW, y = r() * CHh, a = -0.2 + r() * 0.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (6 + r() * 26), y + Math.sin(a) * (6 + r() * 26)); g.stroke(); }
  GRAIN = c; return c;
}
type Item = { ss: Stroke[]; col: string; w: number };
const item = (lines: TextLine[], col: string, w: number): Item => ({ ss: lines.flatMap(layoutStrokes), col, w });
const paint = (g: CanvasRenderingContext2D, it: Item, L = Infinity) => { g.strokeStyle = it.col; g.lineWidth = it.w; g.lineCap = "round"; g.lineJoin = "round"; return drawStrokes(g, it.ss, L); };
/** doodle: a tire wearing a top hat (strokes, so it is drawn like the letters) */
function tireHat(cx: number, cy: number, R: number): Stroke[] {
  const ring = (rx: number, ry: number, n = 48, x = cx, y = cy) => { const p: [number, number][] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; p.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); } return p; };
  const S: [number, number][][] = [ring(R, R), ring(R * 0.5, R * 0.5)];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; S.push([[cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78], [cx + Math.cos(a + 0.12) * R * 0.98, cy + Math.sin(a + 0.12) * R * 0.98]]); }
  // hat: brim and crown with a band, tipped jauntily
  const hx = cx + R * 0.15, hy = cy - R * 0.98, rot = -0.22, P = (x: number, y: number): [number, number] => [hx + x * Math.cos(rot) - y * Math.sin(rot), hy + x * Math.sin(rot) + y * Math.cos(rot)];
  S.push([P(-R * 0.75, 0), P(R * 0.75, 0)], [P(-R * 0.45, 0), P(-R * 0.42, -R * 0.85), P(R * 0.42, -R * 0.85), P(R * 0.45, 0)], [P(-R * 0.44, -R * 0.18), P(R * 0.44, -R * 0.18)]);
  // happy face on the hub
  S.push(ring(R * 0.05, R * 0.05, 10, cx - R * 0.17, cy - R * 0.1), ring(R * 0.05, R * 0.05, 10, cx + R * 0.17, cy - R * 0.1));
  const sm: [number, number][] = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.15 + 0.7 * i / 12); sm.push([cx + Math.cos(a) * R * 0.24, cy + Math.sin(a) * R * 0.18]); } S.push(sm);
  // motion lines
  S.push([[cx - R * 1.35, cy - R * 0.3], [cx - R * 1.12, cy - R * 0.3]], [[cx - R * 1.4, cy], [cx - R * 1.12, cy]], [[cx - R * 1.35, cy + R * 0.3], [cx - R * 1.12, cy + R * 0.3]]);
  return S.map((pts) => { let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { pts, len: Math.max(1, len) }; });
}
function border(g: CanvasRenderingContext2D, seed: number) {
  const r = rnd(seed); g.strokeStyle = "rgba(244,243,236,0.7)"; g.lineWidth = 7; g.lineCap = "round";
  const m = 46; g.beginPath(); g.moveTo(m, m); for (const [x, y] of [[CW - m, m], [CW - m, CHh - m], [m, CHh - m], [m, m]]) g.lineTo(x + (r() - 0.5) * 8, y + (r() - 0.5) * 8); g.stroke();
}
/** the faint ghost of older chalk that never fully wipes off a slate */
function ghosts(g: CanvasRenderingContext2D, seed: number) {
  const r = rnd(seed); g.save(); g.globalAlpha = 0.07; g.filter = "blur(3px)";
  for (let i = 0; i < 7; i++) { const it = item([{ text: ["SOUP", "OPEN", "CASH", "OIL", "BRAKES", "TODAY", "SALE"][i], x: 150 + r() * 400, y: 300 + i * 170, cap: 90 + r() * 60, seed: i * 3 }], WHITE, 12); paint(g, it); }
  g.filter = "none"; g.globalAlpha = 0.06; g.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(r() * CW, r() * CHh, 120 + r() * 200, 30 + r() * 50, (r() - 0.5) * 0.4, 0, 7); g.fill(); }
  g.restore();
}
export function sandwichBoard() {
  const G = new THREE.Group(); G.name = "sandwichBoard";
  const body = new THREE.Group(); G.add(body);
  ph(body, "standing_chalkboard_01", 0, 0, 0);
  const faces: { c: HTMLCanvasElement; t: THREE.CanvasTexture; mesh: THREE.Mesh; holder: THREE.Group }[] = [];
  for (const side of [0, 1]) {
    const holder = new THREE.Group(); holder.rotation.y = side ? Math.PI : 0; body.add(holder);
    const c = cnv(CW, CHh), t = canTex(c); t.anisotropy = 16;
    const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData.noInk = true;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(FW - 0.02, FH - 0.02), m);
    mesh.position.set(side ? -FC.x : FC.x, FC.y, FC.z).addScaledVector(new THREE.Vector3(0, 0.21, 0.978), 0.0018); mesh.rotation.x = TILT; mesh.receiveShadow = true; mesh.userData.noInk = true;
    holder.add(mesh); faces.push({ c, t, mesh, holder });
  }
  // ---- content
  const header = item([{ text: "RON'S GARAGE", x: CW / 2, y: 210, cap: 92, align: "center", seed: 3 }], WHITE, 13);
  const airFree = item([{ text: "AIR:", x: CW / 2, y: 640, cap: 250, align: "center", seed: 11 }, { text: "FREE", x: CW / 2, y: 980, cap: 250, align: "center", seed: 12 }], WHITE, 26);
  const price = item([{ text: "$20", x: CW / 2, y: 690, cap: 330, align: "center", seed: 21, slant: 0.1 }], YEL, 34);
  const per = item([{ text: "PER TIRE", x: CW / 2, y: 1010, cap: 150, align: "center", seed: 22 }], WHITE, 22);
  const underline: Item = { ss: [{ pts: [[200, 1080], [520, 1094], [830, 1076]], len: 640 }], col: YEL, w: 14 };
  const writeSeq = [price, per, underline], writeLen = writeSeq.reduce((a, it) => a + totalLen(it.ss), 0);
  const fineSeq = [item([{ text: "CASH ONLY", x: CW / 2, y: 1330, cap: 70, align: "center", seed: 23 }], WHITE, 10)];
  // back
  const law1 = item([{ text: "GAY-LUSSAC'S", x: CW / 2, y: 225, cap: 100, align: "center", seed: 31, spacing: 0.17 }], WHITE, 15);
  const law2 = item([{ text: "LAW", x: CW / 2, y: 405, cap: 150, align: "center", seed: 32 }], YEL, 22);
  const lawBox: Item = { ss: [{ pts: [[110, 92], [920, 86], [928, 448], [104, 456], [110, 92]], len: 2400 }], col: WHITE, w: 9 };
  const doodle: Item = { ss: tireHat(CW / 2 + 40, 735, 165), col: WHITE, w: 12 };
  const cold = item([{ text: "COLD AIR =", x: CW / 2, y: 1060, cap: 96, align: "center", seed: 41 }, { text: "SOFTER PUSH", x: CW / 2, y: 1190, cap: 96, align: "center", seed: 42 }], BLUE, 15);
  const rule = item([{ text: "-10°F → -1 PSI", x: CW / 2, y: 1370, cap: 94, align: "center", seed: 43, spacing: 0.17 }], PINK, 15);
  const backItems = [lawBox, law1, law2, doodle, cold, rule];
  const comp = (g: CanvasRenderingContext2D, draw: (l: CanvasRenderingContext2D) => void, alpha = 1) => {
    const L = cnv(CW, CHh), lg = ctx2(L); draw(lg); lg.globalCompositeOperation = "destination-out"; lg.drawImage(grain(), 0, 0); g.globalAlpha = alpha; g.drawImage(L, 0, 0); g.globalAlpha = 1;
  };
  let tipPx: [number, number] | null = null, sleevePx: [number, number] | null = null;
  const drawFront = (wipe: number, write: number, fade: number) => {
    const { c, t } = faces[0], g = ctx2(c); g.clearRect(0, 0, CW, CHh); const a = 1 - 0.75 * fade;
    comp(g, (l) => { ghosts(l, 5); border(l, 7); paint(l, header); fineSeq.forEach((it) => paint(l, it)); }, a);
    // AIR: FREE, wiped by a sleeve sweeping left to right (a soft smeared edge, a faint haze left behind)
    tipPx = null; sleevePx = null;
    if (wipe < 1) comp(g, (l) => { paint(l, airFree); if (wipe > 0) { const x = -120 + wipe * (CW + 240); l.globalCompositeOperation = "destination-out"; const gr = l.createLinearGradient(x - 60, 0, x + 60, 0); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); l.fillStyle = gr; l.fillRect(0, 420, x + 60, 640); l.globalCompositeOperation = "source-over"; } }, a);
    if (wipe > 0) { comp(g, (l) => { l.filter = "blur(9px)"; l.globalAlpha = 0.16; l.save(); l.beginPath(); l.rect(0, 420, -120 + wipe * (CW + 240), 640); l.clip(); l.translate(14, 0); paint(l, airFree); l.restore(); l.filter = "none";
      // sleeve smear arcs
      l.globalAlpha = 0.08; l.fillStyle = "#fff"; const xe = -120 + wipe * (CW + 240); for (let i = 0; i < 4; i++) { l.beginPath(); l.ellipse(Math.min(xe, CW) * (0.3 + i * 0.2), 600 + i * 110, 180, 40, -0.1, 0, 7); l.fill(); } }, a);
      if (wipe < 1) sleevePx = [-120 + wipe * (CW + 240), 760]; }
    if (write > 0) comp(g, (l) => { let left = write * writeLen; for (const it of writeSeq) { if (left <= 0) break; const tip = paint(l, it, left); if (tip) tipPx = tip; left -= totalLen(it.ss); } }, a);
    t.needsUpdate = true;
  };
  const drawBack = () => { const { c, t } = faces[1], g = ctx2(c); g.clearRect(0, 0, CW, CHh); comp(g, (l) => { ghosts(l, 9); border(l, 13); backItems.forEach((it) => paint(l, it)); }); t.needsUpdate = true; };
  drawBack(); let key = ""; const setFront = (o: { wipe?: number; write?: number; fade?: number }) => { const k = `${(o.wipe ?? 0).toFixed(3)}|${(o.write ?? 0).toFixed(4)}|${(o.fade ?? 0).toFixed(3)}`; if (k === key) return; key = k; drawFront(clamp01(o.wipe ?? 0), clamp01(o.write ?? 0), clamp01(o.fade ?? 0)); };
  setFront({ wipe: 0, write: 0 });
  const toWorld = (px: [number, number] | null) => { if (!px) return null; const m = faces[0].mesh; const v = new THREE.Vector3((px[0] / CW - 0.5) * (FW - 0.02), (0.5 - px[1] / CHh) * (FH - 0.02), 0.003); m.updateWorldMatrix(true, false); return m.localToWorld(v); };
  const pose = (o: { spin?: number; lift?: number; rock?: number }) => { body.rotation.set(0, o.spin ?? 0, 0); body.position.set(0, o.lift ?? 0, 0);
    // rocking pivots on one leg's foot (the board tips up on the other side, it does not slide)
    const r = o.rock ?? 0; if (r) { const px = r > 0 ? -0.43 : 0.45; body.position.x += px - px * Math.cos(r); body.position.y += -px * Math.sin(r); body.rotation.z = r; } };
  return Object.assign(G, {
    setFront, pose, faces,
    flip: (k: number) => { const s = smooth(0.1, 0.85, k); pose({ spin: Math.PI * s, lift: 0.07 * Math.sin(Math.PI * clamp01((k - 0.05) / 0.85)), rock: 0.04 * Math.sin(Math.PI * 2 * clamp01((k - 0.85) / 0.15)) * (1 - clamp01((k - 0.85) / 0.15)) }); },
    chalkTip: () => toWorld(tipPx), sleeve: () => toWorld(sleevePx),
  });
}
