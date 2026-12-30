// Our cast as lit flat sprites in the 3D world (canvas pool, lit cards, contact blobs, blinks) with the roles of
// "The White Death": Simo in his white snow smock and hood, Red Army riflemen (SSh-36 helmets), budenovka snipers with
// scoped rifles, an officer with binoculars, the old farmer and a reporter. Effects: muzzle flashes, pings, snow
// puffs, breath steam, the scope glint, shell bursts.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, bodyProne, ProneOpts, proneHeadAt, fxContact, fxShadow, fxConfetti, fxSparkle,
  Outfit, Expr, FrontOpts, SideOpts, ArmPose, PROPS, PropRec, hatOnly, headInfo, INK,
} from "./toon";
import { FPS, SHOTS, V3, smooth, clamp01, EV, placeOff, PlaceName, HIDE, SIMO_FARM, FIRE, SOV1, SNIPER, SNIPER10, OFFICER, MORNING, STEAMER, THERMO, CAL2, CAL15, CAL16, POV_E, POV5_T, POV14_T, FIRE5, FIRE14, INSERTS, BRASS_AT } from "./story";
import { PropPose, calPage, RIFLE_UP, boltPhase, BOLT_LIFT, BOLT_DRAW } from "./props3d";

PROPS.on = true; // rifles, scopes, binoculars, snowball, clipboard are real 3D models (props3d.ts), not painted
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// a thick dark rim around each character's silhouette so the cast stands out from the 3D world
let scratch: HTMLCanvasElement | null = null;
const rim = (cv: HTMLCanvasElement, k: number) => {
  if (!scratch) scratch = document.createElement("canvas");
  if (scratch.width < cv.width || scratch.height < cv.height) { scratch.width = cv.width; scratch.height = cv.height; }
  const sg = scratch.getContext("2d")!; sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scratch.width, scratch.height); sg.drawImage(cv, 0, 0);
  const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const R = Math.max(2, 9 * k), w = cv.width, h = cv.height;
  g.save(); g.filter = "brightness(0)"; for (let a = 0; a < 16; a++) g.drawImage(scratch, 0, 0, w, h, Math.cos((a / 16) * Math.PI * 2) * R, Math.sin((a / 16) * Math.PI * 2) * R, w, h); g.restore();
  g.drawImage(scratch, 0, 0, w, h, 0, 0, w, h);
};

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    if (this.free.length > 300) this.free.splice(0, this.free.length - 300);
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        if (/\|[FS]\|/.test(r.key)) rim(e.cv, r.k);
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; fwd: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[]; props: PropPose[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design] (sized for a 1080 x 1920 frame) */
const tier = (d: number): [number, number, number] =>
  d < 2.4 ? [1500, 2500, 2.5] : d < 5 ? [900, 1500, 1.5] : d < 12 ? [480, 800, 0.8] : d < 30 ? [240, 400, 0.4] : [120, 200, 0.2];

const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "night" | "moon" | "winter" = "day";
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
/** mirroring for someone at (x, z) facing (dx, dz) seen from the camera */
const mirrorOf = (cam: CamInfo, dx: number, dz: number) => dx * cam.right.x + dz * cam.right.z < 0;

// ---------------- life: blinks ----------------
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

// ---------------- 3D props held by the cards ----------------
type P2 = [number, number];
const recMemo = new Map<string, PropRec[]>();
let recCv: HTMLCanvasElement | null = null;
/** the toon's recorded grips for a card (drawn once, tiny, on a scratch canvas) */
const recsOf = (key: string, draw: (p: Pen) => void): PropRec[] => {
  let r = recMemo.get(key);
  if (!r) {
    if (!recCv) { recCv = document.createElement("canvas"); recCv.width = 30; recCv.height = 50; }
    const g = recCv.getContext("2d")!; g.setTransform(0.05, 0, 0, 0.05, 0, 0);
    PROPS.recs = []; draw(new Pen(g)); r = PROPS.recs.slice(); recMemo.set(key, r);
  }
  return r;
};
type Frame = { o: THREE.Vector3; r: THREE.Vector3; u: THREE.Vector3; n: THREE.Vector3; sx: number; sc: number };
const frameOf = (pl: Place, cam: CamInfo): Frame => {
  const yaw = pl.yaw ?? Math.atan2(cam.pos.x - pl.x, cam.pos.z - pl.z), sc = pl.scale ?? 1;
  const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, pl.roll ?? 0, "YXZ"));
  return { o: new THREE.Vector3(pl.x, pl.y, pl.z), r: new THREE.Vector3(1, 0, 0).applyQuaternion(qq), u: new THREE.Vector3(0, 1, 0).applyQuaternion(qq),
    n: new THREE.Vector3(0, 0, 1).applyQuaternion(qq), sx: pl.mirror ? -sc : sc, sc };
};
/** design point (600 x 1000 card, soles at 975) -> world, dz metres toward the camera */
const W3 = (F: Frame, d: P2, dz = 0) => F.o.clone().addScaledVector(F.r, (d[0] - 300) * SU * F.sx).addScaledVector(F.u, (975 - d[1]) * SU * F.sc).addScaledVector(F.n, dz);
const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];
let lastMuzzle: V3 = [0, 0, 0], lastLens: V3 = [0, 0, 0];
/** the bolt stroke (0..1) for the next aimed rifle drawn, and that rifle's frame (for the knob, the port) */
let BOLT = 0, lastHands: V3[] = [];
const B11 = 44.55, B12 = 49.8; // bolt strokes: after the iron-sight shot (shot 11 cut-in) and after the packed-snow shot
let lastRifle = { A: new THREE.Vector3(), X: new THREE.Vector3(1, 0, 0), Y: new THREE.Vector3(0, 1, 0), Z: new THREE.Vector3(0, 0, 1), len: 1 };
const onRifle = (lx: number, ly: number, lz: number) => { const L = lastRifle; return L.A.clone().addScaledVector(L.X, lx * L.len).addScaledVector(L.Y, (ly + RIFLE_UP) * L.len).addScaledVector(L.Z, lz * L.len); };
const knobAt = (b: number) => { const bp = boltPhase(b), th = bp.lift * BOLT_LIFT; return onRifle(0.31 - BOLT_DRAW * bp.back, 0.0015 + 0.068 * Math.sin(th), 0.068 * Math.cos(th)); };
/** the bolt stroke from t0: lift + draw (0.25 s), hold at the back (0.08 s), push home + turn down (0.27 s) */
const boltAt = (t: number, t0: number) => { const a = t - t0; if (a <= 0 || a >= 0.6) return 0; return a < 0.25 ? 0.5 * a / 0.25 : a < 0.33 ? 0.5 : Math.min(0.999, 0.5 + 0.5 * (a - 0.33) / 0.27); };
const propsFor = (out: Stage, cam: CamInfo, pl: Place, recs: PropRec[], o: Outfit) => {
  if (!recs.length) return;
  const F = frameOf(pl, cam);
  for (const R of recs) {
    const U = R.u * SU * F.sc, hr = (o.gloves ? 7 : 5.5) * U, hc = o.gloves ?? INK;
    if (R.kind === "aim" || R.kind === "hold" || R.kind === "order" || R.kind === "side") {
      const dz = (R.front ? 0.05 : -0.05) * F.sc;
      const A = W3(F, R.a, dz), B = W3(F, R.b!, dz), X0 = B.clone().sub(A), len = X0.length(); X0.normalize();
      const tilt = R.kind === "aim" ? (o.wrap ? 0.42 : 0.28) : R.kind === "hold" ? 0.18 : 0;
      const X = X0.clone().addScaledVector(F.n, Math.tan(tilt)).normalize();
      const Y = new THREE.Vector3().crossVectors(F.n, X).normalize();
      if (Math.abs(Y.y) > 0.25 ? Y.y < 0 : Y.dot(F.r) * (R.a[0] - 300) * F.sx < 0) Y.negate();
      const bolt = R.kind === "aim" || R.kind === "side" ? BOLT : 0;
      out.props.push({ k: "rifle", o: arr(A), x: arr(X), y: arr(Y), len, wrap: !!R.wrap, scope: !!R.scope, bolt: bolt || undefined });
      lastRifle = { A: A.clone(), X: X.clone(), Y: Y.clone(), Z: new THREE.Vector3().crossVectors(X, Y), len };
      lastMuzzle = arr(A.clone().addScaledVector(X, len).addScaledVector(Y, RIFLE_UP * len)); lastLens = arr(A.clone().addScaledVector(X, 0.546 * len).addScaledVector(Y, (0.058 + RIFLE_UP) * len));
      const dx = R.b![0] - R.a[0], dy = R.b![1] - R.a[1], L2 = dx * dx + dy * dy || 1;
      const sOf = (h: P2) => ((h[0] - R.a[0]) * dx + (h[1] - R.a[1]) * dy) / L2, sMin = Math.min(...R.hands.map(sOf));
      for (const h of R.hands) {
        const s = sOf(h);
        if (bolt && s === sMin) { const kp = arr(knobAt(bolt).addScaledVector(lastRifle.Z, hr * 0.7)); lastHands.push(kp); out.props.push({ k: "ball", at: kp, r: hr, col: hc }); continue; } // the trigger hand works the bolt
        const delta = W3(F, h, dz).sub(A.clone().addScaledVector(X0, s * len));
        const P = A.clone().addScaledVector(X, s * len).add(delta).addScaledVector(F.n, 0.03 * len + hr * 0.6);
        lastHands.push(arr(P)); out.props.push({ k: "ball", at: arr(P), r: hr, col: hc });
      }
    } else if (R.kind === "snowball") {
      out.props.push({ k: "ball", at: arr(W3(F, R.a, 0.06 * F.sc)), r: 10.5 * U, col: "#fbfdff", lumpy: true });
    } else if (R.kind === "binoc") {
      out.props.push({ k: "binoc", at: arr(W3(F, R.a, 0.05 * F.sc + 14 * U)), right: arr(F.r), n: arr(F.n), s: 9 * U });
      for (const h of R.hands) out.props.push({ k: "ball", at: arr(W3(F, h, 0.05 * F.sc + 24 * U)), r: hr, col: hc });
    } else if (R.kind === "clipboard") {
      const up = F.u.clone().addScaledVector(F.n, -0.28).normalize(), n = new THREE.Vector3().crossVectors(F.r, up);
      out.props.push({ k: "clip", at: arr(W3(F, R.a, 0.05 * F.sc)), right: arr(F.r), up: arr(up), n: arr(n), s: 52 * U });
      out.props.push({ k: "ball", at: arr(W3(F, R.hands[0], 0.05 * F.sc + 6 * U)), r: hr, col: hc });
    }
  }
};

// ---------------- real-looking effects (soft gradients, no outlines) ----------------
/** soft powder snow / breath / smoke: overlapping radial-gradient puffs */
const fxPowder = (p: Pen, t: number, cw: number, seed: number, rgb: string, up: number) => {
  const g = p.g;
  for (let i = 0; i < 9; i++) {
    const a = hh(i, seed) * Math.PI * 2, d = (0.06 + 0.26 * t) * cw * (0.4 + 0.6 * hh(i, seed + 1));
    const x = cw / 2 + Math.cos(a) * d, y = cw / 2 + Math.sin(a) * d * 0.6 - up * t * cw * 0.22;
    const r = cw * (0.1 + 0.15 * t) * (0.6 + 0.6 * hh(i, seed + 2)), al = 0.6 * (1 - t) ** 1.4;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${al.toFixed(3)})`); gr.addColorStop(0.55, `rgba(${rgb},${(al * 0.55).toFixed(3)})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
};
/** muzzle / shell flash: hot core + uneven spikes */
const fxFlash = (p: Pen, t: number, cw: number) => {
  const g = p.g, c = cw / 2, k = 1 - t;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3 + hh(i, 4), L = c * (0.55 + 0.45 * hh(i, 5)) * (0.6 + 0.4 * k), w = c * 0.08;
    g.save(); g.translate(c, c); g.rotate(a);
    const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, `rgba(255,250,220,${k})`); gr.addColorStop(1, "rgba(255,140,40,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.lineTo(L, 0); g.lineTo(0, w); g.fill(); g.restore();
  }
  const gr = g.createRadialGradient(c, c, 0, c, c, c * 0.55);
  gr.addColorStop(0, `rgba(255,255,245,${k})`); gr.addColorStop(0.3, `rgba(255,222,130,${0.9 * k})`); gr.addColorStop(1, "rgba(255,120,30,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.55, 0, Math.PI * 2); g.fill();
};
/** metal hit: a white-hot pop and sparks streaking out, falling */
const fxSparks = (p: Pen, t: number, cw: number) => {
  const g = p.g, c = cw / 2; g.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    const a = hh(i, 41) * Math.PI * 2, d0 = c * (0.05 + 0.8 * t) * (0.5 + 0.5 * hh(i, 42)), L = c * 0.18 * (1 - t);
    const x0 = c + Math.cos(a) * d0, y0 = c + Math.sin(a) * d0 + c * 0.45 * t * t;
    g.strokeStyle = `rgba(255,${(200 + 55 * hh(i, 43)) | 0},120,${(1 - t).toFixed(3)})`; g.lineWidth = cw * 0.013;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 - Math.cos(a) * L, y0 - Math.sin(a) * L); g.stroke();
  }
  if (t < 0.35) {
    const k = 1 - t / 0.35, gr = g.createRadialGradient(c, c, 0, c, c, c * 0.35);
    gr.addColorStop(0, `rgba(255,255,240,${k})`); gr.addColorStop(1, "rgba(255,200,100,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.35, 0, Math.PI * 2); g.fill();
  }
};
/** sun on a scope lens: bloom + anamorphic streak + cross */
const fxGlint = (p: Pen, cw: number, k: number) => {
  const g = p.g, c = cw / 2;
  const gr = g.createRadialGradient(c, c, 0, c, c, c);
  gr.addColorStop(0, `rgba(255,255,250,${k})`); gr.addColorStop(0.07, `rgba(255,250,220,${0.95 * k})`); gr.addColorStop(0.3, `rgba(255,220,150,${0.25 * k})`); gr.addColorStop(1, "rgba(255,200,120,0)");
  g.fillStyle = gr; g.fillRect(0, 0, cw, cw);
  for (const [a, L, w] of [[0, 1, 0.022], [Math.PI / 2, 0.6, 0.016], [Math.PI / 4, 0.3, 0.01], [-Math.PI / 4, 0.3, 0.01]]) {
    g.save(); g.translate(c, c); g.rotate(a);
    const lg = g.createLinearGradient(-c * L, 0, c * L, 0);
    lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, `rgba(255,255,250,${k})`); lg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = lg; g.fillRect(-c * L, -cw * w, 2 * c * L, 2 * cw * w); g.restore();
  }
};
const softFx = (out: Stage, key: string, cw: number, draw: (p: Pen) => void, at: V3, w: number, rot = 0) =>
  out.fx.push({ key, cw, ch: cw, draw, x: at[0], y: at[1], z: at[2], w, h: w, rot, soft: true });
const powder = (out: Stage, at: V3, t: number, t0: number, dur: number, s: number, seed = 1, rgb = "250,252,255", up = 0) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const uq = q(u, 24);
  softFx(out, `pow${seed}|${rgb}|${up}|${uq}`, 256, (p) => fxPowder(p, uq, 256, seed, rgb, up), at, s * (0.55 + 0.65 * uq));
};
const flash = (out: Stage, at: V3, t: number, t0: number, dur: number, s: number) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const uq = q(u, 12);
  softFx(out, `flash${uq}`, 256, (p) => fxFlash(p, uq, 256), at, s, hh(Math.round(t0 * 10), 3) * 6);
};
const sparks = (out: Stage, at: V3, t: number, t0: number, s = 0.9) => {
  const u = (t - t0) / 0.45;
  if (u < 0 || u >= 1) return;
  const uq = q(u, 20);
  softFx(out, `sparks${uq}`, 256, (p) => fxSparks(p, uq, 256), at, s);
};
/** 3D debris: snow clods / earth / felt bits thrown out, falling under gravity, settling into the snow */
const spray = (out: Stage, at: V3, t: number, t0: number, n: number, spd: number, cols: string[], r0: number, seed = 1, up = 1) => {
  const a = t - t0;
  if (a < 0 || a > 2) return;
  for (let i = 0; i < n; i++) {
    const ang = hh(i, seed) * Math.PI * 2, el = 0.35 + 0.9 * hh(i, seed + 1) * up, v = spd * (0.35 + 0.65 * hh(i, seed + 2));
    const vh = v * Math.cos(el), vy = v * Math.sin(el) * 1.3, h0 = Math.max(0, at[1] - 0.02);
    const tl = (vy + Math.sqrt(vy * vy + 19.6 * h0)) / 9.8, ta = Math.min(a, tl);
    if (a > tl + 0.5) continue;
    const y = Math.max(0.02, at[1] + vy * ta - 4.9 * ta * ta), shrink = a > tl ? 1 - (a - tl) / 0.5 : 1;
    out.props.push({ k: "chunk", at: [at[0] + Math.cos(ang) * vh * ta, y, at[2] + Math.sin(ang) * vh * ta], r: r0 * (0.4 + 0.9 * hh(i, seed + 3)) * shrink, col: cols[i % cols.length], rot: i + ta * 9 });
  }
};
/** a shell landing in the snow: flash, a fountain of snow and earth, white powder, dark smoke climbing */
const shell = (out: Stage, at: V3, t: number, t0: number, s = 1) => {
  flash(out, [at[0], at[1] + 0.6 * s, at[2]], t, t0, 0.16, 4.2 * s);
  spray(out, [at[0], 0.2, at[2]], t, t0, 60, 7.5 * s, ["#f4f7fb", "#e6edf5", "#3b2e26", "#55463a"], 0.09 * s, Math.round(t0 * 7));
  powder(out, [at[0], 1.2 * s, at[2]], t, t0 + 0.03, 1.3, 6 * s, 2);
  powder(out, [at[0], 2.2 * s, at[2]], t, t0 + 0.12, 1.8, 5 * s, 5, "74,68,62", 1);
};
/** a bullet in flight (slow motion): from beside the lens (or `from`) to `to`, arriving at t1 */
const bulletAt = (out: Stage, cam: CamInfo, to: V3, t: number, t1: number, dur = 0.42, from?: V3) => {
  const u = (t - (t1 - dur)) / dur;
  if (u < 0 || u >= 1) return;
  const S: V3 = from ?? [cam.pos.x + cam.fwd.x * 0.9 + cam.right.x * 0.22, cam.pos.y + cam.fwd.y * 0.9 - 0.2, cam.pos.z + cam.fwd.z * 0.9 + cam.right.z * 0.22];
  const d: V3 = [to[0] - S[0], to[1] - S[1], to[2] - S[2]], L = Math.hypot(...d);
  out.props.push({ k: "bullet", at: [S[0] + d[0] * u, S[1] + d[1] * u, S[2] + d[2] * u], dir: d, len: 0.42, trail: Math.min(2.6, L * u + 0.1) });
};
/** the hat shot off a head: the same drawn hat, spinning up and away, landing in the snow */
const flyHat = (out: Stage, cam: CamInfo, who: Who, at: V3, a: number, side: number, size: number) => {
  if (a < 0 || a > 2.2) return;
  const vx = -side * 1.2, vy = 3.3, vz = 0.9, tl = (vy + Math.sqrt(vy * vy + 19.6 * Math.max(0, at[1] - 0.08))) / 9.8, ta = Math.min(a, tl);
  const x = at[0] + cam.right.x * vx * ta + cam.fwd.x * vz * ta, z = at[2] + cam.right.z * vx * ta + cam.fwd.z * vz * ta;
  const y = Math.max(0.08, at[1] + vy * ta - 4.9 * ta * ta), rot = side * 10 * ta;
  out.fx.push({ key: `hat|F|${who.okey}`, cw: 256, ch: 256, draw: (p) => hatOnly(p, who.o, 256, seedOf(who.i)), x, y, z, w: size, h: size, rot });
};
/** a rifle dropped by a falling man: tumbles in the screen plane, lands flat */
const rifleDrop = (out: Stage, cam: CamInfo, base: V3, a: number, side: number, sc: number, wrap: boolean, scope: boolean) => {
  const T0 = 0.5, ta = Math.min(a, T0), len = 0.8 * sc;
  const y = Math.max(0.07, base[1] + 1.0 * sc + 1.0 * ta - 4.9 * ta * ta);
  const ang = side * (0.2 + 3.6 * ta), up = new THREE.Vector3(0, 1, 0), n = cam.fwd.clone().negate();
  const X = cam.right.clone().multiplyScalar(Math.cos(ang)).addScaledVector(up, a >= T0 ? 0 : Math.sin(ang)).normalize();
  const c = new THREE.Vector3(base[0], y, base[2]).addScaledVector(cam.right, -side * 0.6 * sc * (ta / T0)).addScaledVector(n, 0.2);
  const Y = new THREE.Vector3().crossVectors(n, X).normalize();
  if (Y.y < 0) Y.negate();
  out.props.push({ k: "rifle", o: arr(c.addScaledVector(X, -len / 2)), x: arr(X), y: arr(Y), len, wrap, scope });
};
/** first person down Simo's iron sights (M/28-30: U-notch, front blade between the "spitz ears"), the recoil and flash */
const ironPOV = (out: Stage, t: number, tFire: number, E: V3, Tg: V3) => {
  // prone: the eye sits on the comb ~34 cm behind the rear-sight notch; notch, front post and target line up
  const len = 1.16, SL = (0.0325 + RIFLE_UP) * len, D = new THREE.Vector3(Tg[0] - E[0], Tg[1] - E[1], Tg[2] - E[2]).normalize();
  const X = D.clone(), Y = new THREE.Vector3(0, 1, 0).addScaledVector(X, -X.y).normalize();
  const r = t >= tFire ? Math.exp(-(t - tFire) * 12) * Math.min(1, (t - tFire) * 40) : 0;
  const Xr = X.clone().addScaledVector(Y, 0.1 * r).normalize();
  const O = new THREE.Vector3(...E).addScaledVector(X, -(0.465 * len - 0.34) - 0.05 * r).addScaledVector(Y, -SL - 0.02 * r);
  out.props.push({ k: "rifle", o: arr(O), x: arr(Xr), y: arr(Y), len, wrap: true, scope: false, pov: true });
  out.props.push({ k: "ball", at: arr(O.clone().addScaledVector(Xr, 0.6 * len).addScaledVector(Y, -0.035).addScaledVector(new THREE.Vector3().crossVectors(Xr, Y), -0.01)), r: 0.032, col: "#858e99" });
  const M = arr(O.clone().addScaledVector(Xr, len * 1.005).addScaledVector(Y, RIFLE_UP * len));
  flash(out, M, t, tFire, 0.1, 0.5);
  powder(out, M, t, tFire + 0.02, 0.9, 0.4, 9, "215,218,222", 1);
};
/** sun glints twinkling on the snow in front of a low camera (a fixed field of points, each blinking on its own beat) */
const twinkles = (out: Stage, cam: CamInfo, t: number, c: V3, R: number, n = 90) => {
  for (let i = 0; i < n; i++) {
    const a = hh(i, 61) * Math.PI * 2, d = R * Math.sqrt(hh(i, 62)), x = c[0] + Math.cos(a) * d, z = c[2] + Math.sin(a) * d;
    const dist = Math.hypot(x - cam.pos.x, z - cam.pos.z);
    if (dist < 0.6) continue;
    const ph = (t * (0.7 + hh(i, 63) * 1.1) + hh(i, 64)) % 1, k = ph < 0.18 ? Math.sin((ph / 0.18) * Math.PI) : 0;
    if (k < 0.05) continue;
    const kq = q(k, 8), s = (0.012 + 0.01 * hh(i, 65)) * Math.max(1, dist * 0.55);
    out.fx.push({ key: `twk${kq}`, cw: 64, ch: 64, draw: (p) => fxTwinkle(p, kq), x, y: c[1] + 0.012, z, w: s * 2.6, h: s * 2.6, soft: true });
  }
};
const fxTwinkle = (p: Pen, k: number) => {
  const g = p.g, c = 32, gr = g.createRadialGradient(c, c, 0, c, c, 14);
  gr.addColorStop(0, `rgba(255,255,255,${k})`); gr.addColorStop(1, "rgba(220,235,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  for (const [w, h] of [[30, 1.6], [1.6, 30]]) { const lg = g.createLinearGradient(c - w, c - h, c + w, c + h); lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, `rgba(255,255,255,${k})`); lg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = lg; g.fillRect(c - w, c - h, 2 * w, 2 * h); }
};
/** an empty brass case kicked out of the action (bolt worked after the shot), tumbling into the snow */
const ejectCase = (out: Stage, at: V3, t: number, t0: number, to?: V3) => {
  const a = t - t0;
  if (a < 0) return;
  const land = (1.6 + Math.sqrt(2.56 + 19.6 * Math.max(0, at[1] - 0.012))) / 9.8, v = to ? [(to[0] - at[0]) / land, (to[2] - at[2]) / land] : [0.9, 0.25], tl = Math.min(a, land), y = Math.max(0.012, at[1] + 1.6 * tl - 4.9 * tl * tl);
  const p: V3 = [at[0] + v[0] * tl, y, at[2] + v[1] * tl], sp = tl * 18;
  out.props.push({ k: "case", at: p, dir: a < land ? [Math.cos(sp), Math.sin(tl * 22) * 0.6, Math.sin(sp)] : [Math.cos(sp), -0.05, Math.sin(sp)], s: 1 });
  if (a >= land) spray(out, p, t, t0 + land, 5, 0.45, ["#f6f9fc"], 0.01, Math.round(t0 * 10), 0.6); // a pinch of snow where it lands
};
type Snipe = { who: Who; bare: Who; base: V3; tf: number; side: 1 | -1; pre: FrontOpts; scale?: number; metal?: boolean; gun?: { wrap: boolean; scope: boolean }; dur?: number };
/** the full hit: the bullet flies in, the hat spins off, the man jerks, topples sideways into the snow and lies still */
const sniped = (out: Stage, cam: CamInfo, s: Snipe) => {
  const a = T - s.tf, sc = s.scale ?? 1, hi = headInfo(s.who.o, seedOf(s.who.i));
  const hatAt: V3 = [s.base[0], s.base[1] + (975 - hi.hat) * SU * sc, s.base[2]];
  if (a < 0) { front(out, cam, s.who, s.base, s.pre, { scale: sc, blob: false }); bulletAt(out, cam, hatAt, T, s.tf, s.dur ?? 0.42); return; }
  const LAND = 0.55, k = clamp01((a - 0.08) / (LAND - 0.08));
  let roll = a < 0.08 ? -s.side * 0.18 * (a / 0.08) : s.side * (-0.18 + 1.65 * k * k);
  if (a >= LAND) roll = s.side * (1.47 + 0.09 * Math.exp(-(a - LAND) * 8) * Math.cos((a - LAND) * 30));
  const fo: FrontOpts = a < 0.08 ? { mode: "stand", expr: "shock", facing: 0, arms: { kind: "up", k: 0.6 } }
    : { mode: "fall", expr: a < LAND + 0.25 ? "pained" : "neutral", blink: a < LAND + 0.25 ? 0 : 1, facing: 0 };
  front(out, cam, s.bare, [s.base[0], s.base[1] - 0.1 * k, s.base[2]], fo, { scale: sc, roll, blob: false });
  flyHat(out, cam, s.who, hatAt, a, s.side, hi.W * 1.5 * SU * sc);
  if (s.metal) sparks(out, hatAt, T, s.tf, 0.9 * sc);
  else spray(out, hatAt, T, s.tf, 14, 1.6, ["#6f6a52", "#8a8466", "#f4f7fb"], 0.02, 11);
  powder(out, hatAt, T, s.tf, 0.6, 0.6 * sc, 4, s.metal ? "255,250,235" : "190,186,160");
  if (s.gun) rifleDrop(out, cam, s.base, a, s.side, sc, s.gun.wrap, s.gun.scope);
  const land: V3 = [s.base[0] - cam.right.x * s.side * 1.1 * sc, 0.15, s.base[2] - cam.right.z * s.side * 1.1 * sc];
  spray(out, land, T, s.tf + LAND, 30, 2.4, ["#f6f9fc", "#e4ebf4"], 0.035, 7);
  powder(out, land, T, s.tf + LAND - 0.02, 1.0, 1.8, 3);
};

type Who = { i: number; o: Outfit; okey: string };
/** front-view character (yaw billboard) */
const front = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, ex: { scale?: number; roll?: number; blob?: boolean } = {}) => {
  const sc = ex.scale ?? 1, d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1.2 * sc, p[2])) / sc;
  const [w, h, k] = tier(d), light = light2D(cam, false), seed = seedOf(who.i);
  const f2: FrontOpts = { blink: lidAt(T, who.i), ...fo, light, seed };
  const pl: Place = { key: `F|${who.okey}|${fkey(f2)}`, x: p[0], y: p[1], z: p[2], scale: sc, roll: ex.roll, size: [w, h, k], draw: (pp) => bodyFront(pp, who.o, f2) };
  out.places.push(pl);
  if (f2.prop || who.o.rifle) propsFor(out, cam, pl, recsOf(pl.key, pl.draw), who.o);
  if (ex.blob !== false) blob(out, p[0], groundAt(p), p[2], sc);
};
/** side-view character walking / kicking toward (dx, dz) */
const side = (out: Stage, cam: CamInfo, who: Who, p: V3, dir: [number, number], so: SideOpts, ex: { scale?: number; roll?: number; blob?: boolean } = {}) => {
  const sc = ex.scale ?? 1, d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1.2 * sc, p[2])) / sc;
  const [w, h, k] = tier(d), mirror = mirrorOf(cam, dir[0], dir[1]), light = light2D(cam, mirror), seed = seedOf(who.i);
  const s2: SideOpts = { blink: lidAt(T, who.i), ...so, light, seed };
  const pl: Place = { key: `S|${who.okey}|${fkey(s2)}`, x: p[0], y: p[1], z: p[2], scale: sc, mirror, roll: ex.roll, size: [w, h, k], draw: (pp) => bodySide(pp, who.o, s2) };
  out.places.push(pl);
  if (who.o.rifle) propsFor(out, cam, pl, recsOf(pl.key, pl.draw), who.o);
  if (ex.blob !== false) blob(out, p[0], groundAt(p), p[2], sc);
};
/** prone rifleman lying in the snow facing world -z, feet at p: a side card rolled flat, turned a little toward the camera.
 *  Returns the head / eye in the world and a mapper from design points. */
const proneYaw = (cx: number, cz: number, p: V3) => {
  let dy = Math.atan2(cx - p[0], cz - p[2]) - Math.PI / 2; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  return Math.PI / 2 + 0.45 * Math.max(-0.9, Math.min(0.9, dy));
};
const prone = (out: Stage, cam: CamInfo, who: Who, p: V3, po: ProneOpts, ex: { scale?: number; yaw?: number; noCard?: boolean } = {}) => {
  const sc = ex.scale ?? 1;
  const yaw = ex.yaw ?? proneYaw(cam.pos.x, cam.pos.z, p), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const d = cam.pos.distanceTo(tmp.set(p[0] + r.x * 1.2 * sc, p[1] + 0.3 * sc, p[2] + r.z * 1.2 * sc)) / sc;
  const [w, h, k] = tier(d), light = light2D(cam, false) - Math.PI / 2, seed = seedOf(who.i);
  const p2: ProneOpts = { blink: lidAt(T, who.i), ...po, light, seed };
  const pl: Place = { key: `S|P|${who.okey}|${fkey(p2)}`, x: p[0], y: p[1], z: p[2], scale: sc, yaw, roll: -Math.PI / 2, size: [w, h, k], draw: (pp) => bodyProne(pp, who.o, p2) };
  if (!ex.noCard) out.places.push(pl);
  lastHands = [];
  propsFor(out, cam, pl, recsOf(pl.key, pl.draw), who.o);
  const c = new THREE.Vector3(p[0], 0, p[2]).addScaledVector(r, 0.85 * sc), cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (pp) => fxContact(pp, cc), x: c.x, y: GROUND + 0.022, z: c.z, w: 0.8 * sc, h: 2.1 * sc, flat: true, rot: Math.atan2(-r.x, -r.z) });
  const F = frameOf(pl, cam), ph = proneHeadAt(who.o, seed);
  return { head: arr(W3(F, ph.head)), eye: arr(W3(F, ph.eye)), at: (d2: [number, number], dz = 0) => arr(W3(F, d2, dz)), ph };
};
let GROUND = 0;
const groundAt = (p: V3) => (p[1] > GROUND + 0.05 && p[1] < GROUND + 0.8 ? GROUND : p[1]);

/** ground shadow: tight contact pool + (day) a soft tail away from the sun */
const CONTACT: Record<"day" | "golden" | "night" | "moon" | "winter", [number, number, number]> = { winter: [0.3, 0.36, 0.6], day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.18, 0.18, 0.3], moon: [0.08, 0.08, 0.1] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME !== "golden") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- the roster ----------------

// ---------------- motion helpers ----------------
let T = 0;
const hop = (t: number, i: number, rate = 1.7, hgt = 0.32) => {
  const ph = (t * rate + hh(i, 21)) % 1, s = Math.sin(Math.PI * ph);
  return { y: hgt * s, tuck: q(0.6 * s, 10), k: q(0.5 + 0.5 * Math.cos(2 * Math.PI * ph), 10) };
};
const after = (t: number, t0: number) => t >= t0 - LEAD;
const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const confetti = (out: Stage, cam: CamInfo, c: V3, r: number, top: number, n: number, t: number, t0: number, size = 0.07, cols = ["#aa151b", "#f1bf00", "#f4f1ea", "#1b2a5c"]) => {
  if (t < t0) return;
  for (let i = 0; i < n; i++) {
    const per = 2.6 + hh(i, 3) * 1.4, age = ((t - t0) + hh(i, 4) * per) % per, u = age / per;
    if (t - t0 < hh(i, 4) * per * 0.2) continue;
    const x = c[0] + (hh(i, 5) - 0.5) * 2 * r + 0.25 * Math.sin(t * 2 + i), z = c[2] + (hh(i, 6) - 0.5) * 2 * r + 0.25 * Math.cos(t * 1.7 + i);
    const y = c[1] + top * (1 - u);
    if (cam.pos.distanceTo(tmp.set(x, y, z)) < 1.2) continue;
    const col = cols[i % cols.length];
    out.fx.push({ key: `conf${col}`, cw: 64, ch: 64, draw: (p) => fxConfetti(p, col), x, y, z, w: size * (1 + Math.cos(t * 7 + i) * 0.4), h: size, rot: t * (2 + hh(i, 7) * 4) + i });
  }
};
const sparkle = (out: Stage, at: V3, t: number, t0: number, dur = 0.45, s = 0.45, col?: string) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `spark${q(u, 20)}${col ?? ""}`, cw: 256, ch: 256, draw: (p) => fxSparkle(p, q(u, 20), col), x: at[0], y: at[1], z: at[2], w: s, h: s });
};
/** image card from a cached canvas texture */
const card = (out: Stage, key: string, img: () => THREE.Texture, cw: number, ch: number, at: V3, w: number, h: number, rot = 0, soft = true) =>
  out.fx.push({ key, cw, ch, draw: (p) => p.g.drawImage(img().image as CanvasImageSource, 0, 0, cw, ch), x: at[0], y: at[1], z: at[2], w, h, rot, soft });

const speechTagUnused = (out: Stage, txt: string, at: V3, w: number) => out.fx.push({ key: `tag${txt}`, cw: 512, ch: 200, draw: (p) => {
  const g = p.g; g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(8, 8, 496, 150, 40); g.fill(); g.fillStyle = "#ffd23a"; g.beginPath(); g.roundRect(18, 18, 476, 130, 32); g.fill();
  g.fillStyle = "#16161c"; g.beginPath(); g.moveTo(220, 156); g.lineTo(256, 196); g.lineTo(292, 156); g.fill();
  p.text(txt, 256, 86, 92, "#16161c", 0);
}, x: at[0], y: at[1], z: at[2], w, h: w * 200 / 512, soft: true });

// ---------------- the roster ----------------
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const SK = ["#f7f5f0", "#f6f4ef", "#f8f6f2", "#f5f3ee", "#f7f5f0", "#f6f4ef"]; // white heads (Ricks Clips)
const SIMO: Outfit = { jacket: "#eef2f6", pants: "#e3e9ef", boots: "#dfe5ea", hat: "hood", cap: "#f4f7fa", wrap: true, skin: "#f7f5f0", gloves: "#858e99" }; // grey wool mitts
const SIMO_MASK: Outfit = { ...SIMO, mask: "#fbfbf7" };
const SIMO_BED: Outfit = { jacket: "#f6f6f1", pants: "#f6f6f1", boots: "#f6f6f1", hat: "hair", hair: "#a8794a", skin: "#f7f5f0", bandage: true };
const OLD_SIMO: Outfit = { jacket: "#5a4636", pants: "#3d3a36", boots: "#2a2420", hat: "hair", hair: "#d4d2cc", skin: "#f5f3ee", buttons: "#c9b89a", collar: "#e9e4d8" };
const REPORTER: Outfit = { jacket: "#3b4a6a", pants: "#2c3446", boots: "#1e1b18", hat: "hair", hair: "#3a2a20", skin: "#f7f5f0", glasses: "round", collar: "#f4f1ea" } as unknown as Outfit;
const RED = (v: number): Outfit => ({ jacket: ["#857b52", "#7d7550", "#8a8058"][v % 3], pants: "#5e5a44", boots: "#2e2a24", hat: "ssh", belt: "#4a3a26", skin: SK[v % SK.length], rifle: true });
const BUD = (v: number): Outfit => ({ jacket: "#8a7f58", pants: "#5e5a44", boots: "#2e2a24", hat: "budenovka", belt: "#4a3a26", skin: SK[(v + 2) % SK.length], scope: true });
const OFF: Outfit = { jacket: "#6f6a48", pants: "#3f3d33", boots: "#1e1b18", hat: "furazhka", belt: "#3b2a1a", buttons: "#e8c45a", moustache: "#4a3020", skin: SK[1], build: "stout" };

const BARE = (o: Outfit, hair: string): Outfit => ({ ...o, hat: "hair", hair, rifle: false, scope: false });
const snowPuff = (out: Stage, at: V3, t: number, t0: number, dur = 0.6, s = 1.0) => powder(out, at, t, t0, dur, s, 1);
const steam = (out: Stage, at: V3, t: number, t0: number, dur = 0.9, s = 0.5) => powder(out, at, t, t0, dur, s, 6, "246,248,252", 1);
const P = (kday: string, day: string, wd: string, month = "MARCH", fi = "MAALISKUU", year = "1940", mark = false) => calPage(kday, { day, month, year, wd, fi, mark });
const MAR = ["", "FRIDAY", "SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY"].map((wd, d) => (d ? P("m" + d, String(d), wd) : ""));
const NOV29 = P("n29", "29", "WEDNESDAY", "NOVEMBER", "MARRASKUU", "1939"), NOV30 = P("n30", "30", "THURSDAY", "NOVEMBER", "MARRASKUU", "1939");
const MAR12 = P("m12", "12", "TUESDAY"), MAR13 = P("m13", "13", "WEDNESDAY", "MARCH", "MAALISKUU", "1940", true);
/** tear-off pages: page index at time t over [t0, t0 + n * step] */
const flip = (t: number, t0: number, step: number, pages: string[]) => {
  const k = (t - t0) / step, i = Math.max(0, Math.min(pages.length - 1, Math.floor(k) + 1));
  const tear = k >= 0 && k < pages.length - 1 ? { page: pages[Math.floor(k)], u: q(k - Math.floor(k), 20) } : undefined;
  return { page: pages[k < 0 ? 0 : i], tear };
};
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);

// ---------------- per shot ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], props: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; T = t; SUN.copy(cam.sun).normalize();
  GROUND = 0;
  const FO = (v: V3) => placeOff("forest", v), FR = (v: V3) => placeOff("front", v), WD = (v: V3) => placeOff("ward", v);
  const simo = W(100, SIMO, "simo"), simoM = W(100, SIMO_MASK, "simoM"), SS = 0.86; // Simo is small: 5 ft 3
  /** Simo lying prone in the snow behind a low lip, rifle forward (feet 1 m behind the hide) */
  const PF: V3 = [HIDE[0] + 0.05, 0.1, HIDE[2] + 1.0];
  const lying = (po: ProneOpts, mask = true, yaw?: number, noCard = false) => prone(out, cam, mask ? simoM : simo, FO(PF), po, { scale: SS, yaw, noCard });
  /** spent brass by his right elbow */
  const glints = () => twinkles(out, cam, t, FO([2.2, 0, -0.5]), 2.6);
  const brass = () => { glints(); for (const [x, z, a] of [[0.95, -0.14, 0.4], [0.74, -0.2, 2.1], [0.99, -0.38, 1.2]]) out.props.push({ k: "case", at: FO([x, 0.012, z]), dir: [Math.cos(a), -0.05, Math.sin(a)], s: 1 }); };
  switch (id) {
    case 1: { // the hook: three Soviet riflemen stare at the snow; a drift puffs and they jump
      const jump = after(t, EV.snow);
      SOV1.forEach((p, i) => front(out, cam, W(10 + i, RED(i), "red" + i), FO(p), { mode: "stand", expr: jump ? "shock" : "nervous", look: i === 1 ? 0.4 : -0.3, facing: 0 }, {}));
      snowPuff(out, FO([1.4, 0.3, -17.6]), t, EV.snow - 0.1, 0.9, 1.6);
      spray(out, FO([1.4, 0.15, -17.6]), t, EV.snow - 0.1, 22, 1.8, ["#f6f9fc", "#e4ebf4"], 0.035, 3);
      for (let i = 0; i < 3; i++) steam(out, FO([SOV1[i][0] + 0.12, 1.62, SOV1[i][2] + 0.25]), t, 0.3 + i * 0.7 + (t > 2 ? 1.4 : 0), 1.0, 0.45);
      break;
    }
    case 2: { // 30 November 1939: the calendar on the camp notice post, then the Red Army marches past its flag
      const c = flip(t, 4.0, 0.32, [NOV29, NOV30]);
      out.props.push({ k: "calendar", at: FR([CAL2[0], CAL2[1], CAL2[2]]), yaw: CAL2Y, s: 0.3, page: c.page, tear: c.tear, post: 1.07 });
      const v = 1.25, ph = q((t * 2) % 1, 12);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) {
        const x = -13 + i * 1.5 + ((t - 3.7) * v) - r * 0.5, z = -1.2 + r * 1.4;
        if (x > 22) continue;
        side(out, cam, W(20 + (r * 12 + i) % 3, RED((r * 12 + i) % 3), "redm" + ((r * 12 + i) % 3)), FR([x, 0, z]), [1, 0], { mode: "march", phase: ph, expr: "stern", stride: 0.9 });
      }
      break;
    }
    case 3: { // Finland's answer: a tiny farmer with an old rifle
      front(out, cam, simo, FO(SIMO_FARM), { mode: "stand", prop: "hold", facing: 1, expr: after(t, EV.rifle) ? "stern" : "neutral", look: 0.2 }, { scale: 0.8 });
      if (after(t, EV.farmer)) sparkle(out, FO([SIMO_FARM[0] + 0.5, 1.75, SIMO_FARM[2]]), t, EV.farmer, 0.5, 0.4);
      break;
    }
    case 4: { // dressed in white, lying in the snow ... the thermometer by the hide drops to forty below ... and he waits
      lying({ act: "aim", expr: "stern", blink: after(t, EV.waited) && t < EV.waited + 0.15 ? 1 : lidAt(t, 100) });
      brass();
      const temp = -22 - 18 * smooth((t - 18.3) / 0.55);
      out.props.push({ k: "thermo", at: FO(THERMO), yaw: THERMO_Y, s: 0.6, temp, post: THERMO[1] });
      break;
    }
    case 5: { // Soviet snipers creep in ... down his iron sights ... he found them first: hats shot off, they topple into the snow
      const tfs = [FIRE5 + 0.42, EV.found + 0.2];
      if (t >= 21.7 && t < 22.17) ironPOV(out, t, FIRE5, FO(POV_E), FO(POV5_T));
      SNIPER.forEach((p, i) => {
        const tf = tfs[i], who = W(40 + i, BUD(i), "bud" + i), z = p[2] + 0.55 * (Math.min(t, tf) - 20.1);
        sniped(out, cam, { who, bare: W(40 + i, BARE(BUD(i), ["#4a3424", "#2e2620"][i]), "budB" + i), base: FO([p[0], 0, z]), tf, side: i ? 1 : -1,
          pre: { mode: "march", phase: q((t * 0.8 + i * 0.3) % 1, 12), prop: "hold", facing: i ? -1 : 1, expr: i === 1 && t > tfs[0] ? "shock" : "stern", lift: 30 },
          gun: { wrap: false, scope: true } });
      });
      break;
    }
    case 6: { // the shelling: shells land in the trees
      for (const [x, z, t0] of [[-4, -6, EV.shelled], [5, -2, 24.9], [-1, -11, 25.45], [7, -9, 24.6]] as V3[]) shell(out, FO([x, 0, z]), t, t0, 1.1);
      break;
    }
    case 7: { // next morning: the men stretch ... and the shots start again
      const duck = after(t, EV.again);
      MORNING.forEach((p, i) => {
        const who = W(50 + i, RED(i + 1), "redM" + i);
        if (i === 1) { sniped(out, cam, { who, bare: W(50 + i, BARE(RED(i + 1), "#3a2a1c"), "redMB"), base: FO(p), tf: EV.again - 0.12, side: 1, metal: true,
          pre: { mode: "stand", expr: "yawn", arms: { kind: "up", k: 0.9 } }, gun: { wrap: false, scope: false } }); return; }
        if (!duck) front(out, cam, who, FO(p), { mode: "stand", expr: "relief", look: 0.3 });
        else front(out, cam, who, FO([p[0], -0.35 * ramp(t, EV.again, EV.again + 0.2), p[2]]), { mode: "stand", expr: "shock", arms: { kind: "up", k: 1 } });
      });
      break;
    }
    case 8: { // the camp at night: men huddle at the fire, afraid
      const scared = after(t, EV.wd);
      ([[-1.3, -13.6], [1.4, -13.4], [0, -11.7], [-0.6, -14.4]] as [number, number][]).forEach(([x, z], i) =>
        front(out, cam, W(60 + i, RED(i), "redC" + i), FR([x, 0.05, z]), { mode: "sit", expr: scared ? "shock" : i % 2 ? "nervous" : "sad", look: i % 2 ? 0.5 : -0.5 }));
      for (let i = 0; i < 3; i++) sparkle(out, FR([FIRE[0] + (i - 1) * 0.15, 0.9 + ((t * 1.5 + i * 0.33) % 1) * 1.2, FIRE[2]]), (t * 1.5 + i * 0.33) % 1, 0, 1, 0.12, "#ffcf6a");
      for (let i = 0; i < 3; i++) powder(out, FR([FIRE[0], 1.6 + i * 0.5, FIRE[2]]), (t + i * 0.6) % 1.8, 0, 1.8, 1.2, 8 + i, "60,58,66", 1);
      break;
    }
    case 9: { // the officer scans the snow
      front(out, cam, W(70, OFF, "off"), FR(OFFICER), { mode: "stand", prop: "binoc", expr: "stern", facing: t > 37 ? -1 : 1 });
      for (let i = 0; i < 2; i++) front(out, cam, W(71 + i, RED(i), "redO" + i), FR([OFFICER[0] + (i ? 2.4 : -2.2), 0, OFFICER[2] - 2.5]), { mode: "stand", expr: "nervous" });
      break;
    }
    case 10: { // the sun flashes off the sniper's scope lens
      front(out, cam, W(80, BUD(0), "bud0"), FO(SNIPER10), { mode: "stand", prop: "aim", facing: -1, expr: after(t, EV.flashes) ? "shock" : "stern" }, { scale: 1 });
      const g = ramp(t, EV.sun - 0.3, EV.mirror) * (1 - ramp(t, 43.2, 43.8)), L = lastLens;
      if (g > 0.01) {
        const k = q(Math.min(1, g * (0.85 + 0.15 * Math.sin(t * 23))), 12);
        softFx(out, `glint${k}`, 512, (p) => fxGlint(p, 512, k), [L[0] + (cam.pos.x - L[0]) * 0.06, L[1] + (cam.pos.y - L[1]) * 0.06, L[2] + (cam.pos.z - L[2]) * 0.06], 1.5);
      }
      break;
    }
    case 11: { // iron sights, cheek on the stock; a macro cut-in as he works the bolt (nothing on top of the receiver: no scope)
      const ins = t >= INSERTS[0][0] && t < INSERTS[0][1];
      BOLT = boltAt(t, B11);
      lying({ act: "aim", expr: after(t, EV.iron) ? "cool" : "stern" }, true, ins ? Math.PI / 2 : undefined, ins);
      BOLT = 0;
      if (ins) { // the cut-in shows only the rifle, his mitts and white sleeves running back out of frame (the flat card would fill it)
        const hs = lastHands.slice().sort((a, b) => b[2] - a[2]); // the trigger hand is nearer the butt (+z)
        hs.forEach((h, i) => out.props.push({ k: "tube", a: h, b: [h[0] + (i ? 0.08 : 0.12), h[1] - 0.3, h[2] + (i ? 0.22 : 0.3)], r: 0.017, col: "#e4e8ed" }));
      }
      if (t >= B11 + 0.25) ejectCase(out, arr(onRifle(0.35, 0.018, 0.012)), t, B11 + 0.25, FO([0.3, 0, -0.58]));
      brass();
      break;
    }
    case 12: { // he packs the snow down; the shot raises no powder
      const fire = after(t, 49.6);
      brass();
      if (!fire) {
        const pat = Math.abs(Math.sin((t - 47.6) * 5.6));
        const L = lying({ act: "pat", k: q(pat, 6), expr: "stern" });
        const at = L.at([352, L.ph.chin - 0.95 * L.ph.HH], 0.1);
        for (const t0 of [47.88, 48.44, 49.0]) { snowPuff(out, at, t, t0, 0.35, 0.35); spray(out, at, t, t0, 6, 0.7, ["#f6f9fc"], 0.016, Math.round(t0 * 10)); }
      } else {
        // he works the bolt after the shot; the yaw is held at the wide camera's so the case flies on one path across the cut
        const fp = FO(PF), wc = FO([4.8, 0, -0.6]);
        BOLT = boltAt(t, B12); lying({ act: "aim", expr: "stern" }, true, proneYaw(wc[0], wc[2], fp)); BOLT = 0;
        const M = lastMuzzle;
        if (t >= B12 + 0.25) ejectCase(out, arr(onRifle(0.35, 0.018, 0.012)), t, B12 + 0.25, FO([BRASS_AT[0] - 0.02, 0, BRASS_AT[2] - 0.03]));
        flash(out, M, t, 49.6, 0.12, 0.7);
        powder(out, [M[0], M[1] + 0.03, M[2]], t, 49.62, 1.0, 0.35, 9, "200,200,205", 1); // a wisp of smoke, no snow
      }
      break;
    }
    case 13: lying(after(t, EV.mouth + 0.2) ? { act: "aim", expr: "whistle" } : { act: "snowball", expr: "neutral" }, false); glints(); break;
    case 14: { // a Soviet soldier's breath steams ... and gives him away
      const who = W(90, RED(2), "redS");
      sniped(out, cam, { who, bare: W(90, BARE(RED(2), "#4a3424"), "redSB"), base: FO(STEAMER), tf: FIRE14 + 0.35, side: -1, metal: true, dur: 0.35,
        pre: { mode: "stand", expr: "neutral", look: -0.4 }, gun: { wrap: false, scope: false } });
      for (const t0 of [52.3, 52.62]) steam(out, FO([STEAMER[0] + 0.14, 1.55, STEAMER[2] + 0.3]), t, t0, 0.8, 0.6);
      if (t >= 52.6 && t < 52.98) ironPOV(out, t, FIRE14, FO(POV_E), FO(POV14_T));
      break;
    }
    case 15: { // 6 March 1940: the calendar by the hide tears down to the 6th ... then the bullet finds Simo
      const c = flip(t, 53.66, 0.13, MAR.slice(1));
      out.props.push({ k: "calendar", at: FO(CAL15), yaw: CAL15Y, s: 0.3, page: c.page, tear: c.tear, post: 0.74 });
      const hit = after(t, EV.jaw), d = ramp(t, EV.jaw, EV.jaw + 0.35);
      const L = hit ? lying({ act: "slump", k: q(d, 12), expr: d < 1 ? "pained" : "neutral", blink: d < 0.6 ? 0 : 1 }) : lying({ act: "aim", expr: "stern" });
      const head = L.head;
      if (!hit) bulletAt(out, cam, head, t, EV.jaw, 0.3, FO([0.9, 1.1, -9]));
      powder(out, head, t, EV.jaw, 0.9, 1.1, 5);
      spray(out, head, t, EV.jaw, 26, 2.0, ["#f6f9fc", "#e4ebf4"], 0.03, 13);
      break;
    }
    case 16: { // a week later he wakes, the war is over: the ward calendar tears from the 12th to the 13th
      const awake = after(t, EV.woke + 0.2), c = flip(t, EV.ended - 0.35, 0.34, [MAR12, MAR13]);
      out.props.push({ k: "calendar", at: WD(CAL16), yaw: Math.PI / 2, s: 0.42, page: c.page, tear: c.tear });
      front(out, cam, W(101, SIMO_BED, "simoBed"), WD([-0.45, 0.32, 0]), { mode: "sit", expr: after(t, EV.ended) ? "relief" : awake ? "dazed" : "neutral", blink: awake ? lidAt(t, 101) : 1, arms: after(t, EV.ended) ? { kind: "up", k: 0.5 } : undefined }, { scale: SS, blob: false });
      if (after(t, EV.ended)) sparkle(out, WD([-0.2, 1.75, 0.3]), t, EV.ended, 0.5, 0.5);
      break;
    }
    case 17: { // years later: "Practice."
      const said = after(t, EV.practice);
      front(out, cam, W(102, OLD_SIMO, "oldSimo"), FO([SIMO_FARM[0] + 0.1, 0, SIMO_FARM[2]]), { mode: "stand", expr: said ? "grin" : after(t, EV.oneword) ? "smile_closed" : "smile", look: 0.4 }, { scale: SS });
      front(out, cam, W(103, REPORTER, "rep"), FO([SIMO_FARM[0] + 1.55, 0, SIMO_FARM[2] - 0.5]), { mode: "stand", prop: "clipboard", facing: -1, expr: said ? "shock" : "neutral" });
      break;
    }
  }
  return out;
};
const THERMO_Y = yawTo(THERMO, [2.5, 0, -0.9]), CAL2Y = yawTo(CAL2, [-3.35, 0, 10.35]), CAL15Y = yawTo(CAL15, [2.52, 0, -1.8]);
void HIDE; void card; void confetti; void hop; void speechTagUnused;
export type { ArmPose, Expr, SideOpts };
