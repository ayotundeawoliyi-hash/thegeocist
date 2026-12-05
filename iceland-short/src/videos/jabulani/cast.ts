// Our cast as lit flat sprites in the 3D world (template machinery from the bridge short: canvas pool, lit cards,
// contact blobs, blinks), with the roles of the Iceland short: footballers of six teams, the co-coach (tracksuit /
// dentist's coat + head mirror), the head coach, the keeper-director, the commentator, singers, villagers in
// Icelandic sweaters, sheep, fans, the England manager, patients. Effects: confetti, sparkles, banknotes, music notes,
// shout lines, flashes, flying sheets, drill sparks.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, sheep, fxNote, fxBurst, fxContact, fxShadow, fxConfetti, fxSparkle, fxMoney, fxShout, fxSheet, fxTooth,
  Outfit, Expr, FrontOpts, SideOpts, ArmPose, KID,
} from "./toon";
import { FPS, SHOTS, V3, smooth, clamp01, EV, ballAt, placeOff, STAND, standY, PlaceName, smokeAt, LAB_YC, BP } from "./story";
import { speedDial, altRuler, tickTex } from "./art2010";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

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
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design] (sized for a 1080 x 1920 frame) */
const tier = (d: number): [number, number, number] =>
  d < 2.4 ? [1500, 2500, 2.5] : d < 5 ? [900, 1500, 1.5] : d < 12 ? [480, 800, 0.8] : d < 30 ? [240, 400, 0.4] : [120, 200, 0.2];

const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "night" = "day";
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

type Who = { i: number; o: Outfit; okey: string };
/** front-view character (yaw billboard) */
const front = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, ex: { scale?: number; roll?: number; blob?: boolean } = {}) => {
  const sc = ex.scale ?? 1, d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1.2 * sc, p[2])) / sc;
  const [w, h, k] = tier(d), light = light2D(cam, false), seed = seedOf(who.i);
  const f2: FrontOpts = { blink: lidAt(T, who.i), ...fo, light, seed };
  out.places.push({ key: `F|${who.okey}|${fkey(f2)}`, x: p[0], y: p[1], z: p[2], scale: sc, roll: ex.roll, size: [w, h, k], draw: (pp) => bodyFront(pp, who.o, f2) });
  if (ex.blob !== false) blob(out, p[0], groundAt(p), p[2], sc);
};
/** side-view character walking / kicking toward (dx, dz) */
const side = (out: Stage, cam: CamInfo, who: Who, p: V3, dir: [number, number], so: SideOpts, ex: { scale?: number; roll?: number; blob?: boolean } = {}) => {
  const sc = ex.scale ?? 1, d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1.2 * sc, p[2])) / sc;
  const [w, h, k] = tier(d), mirror = mirrorOf(cam, dir[0], dir[1]), light = light2D(cam, mirror), seed = seedOf(who.i);
  const s2: SideOpts = { blink: lidAt(T, who.i), ...so, light, seed };
  out.places.push({ key: `S|${who.okey}|${fkey(s2)}`, x: p[0], y: p[1], z: p[2], scale: sc, mirror, roll: ex.roll, size: [w, h, k], draw: (pp) => bodySide(pp, who.o, s2) });
  if (ex.blob !== false) blob(out, p[0], groundAt(p), p[2], sc);
};
const baa = (out: Stage, cam: CamInfo, i: number, p: V3, dir: [number, number], sc = 0.8) => {
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 0.8, p[2])) / sc, [w, h, k] = tier(d);
  const mirror = !mirrorOf(cam, dir[0], dir[1]), light = light2D(cam, mirror), chew = q(0.5 + 0.5 * Math.sin(T * 6 + i), 4);
  out.places.push({ key: `sheep|${i % 3}|${chew}|${q(light)}`, x: p[0], y: p[1], z: p[2], scale: sc, mirror, size: [w, h, k], draw: (pp) => sheep(pp, i % 3, chew, light) });
  blob(out, p[0], p[1], p[2], sc * 1.3);
};
let GROUND = 0;
const groundAt = (p: V3) => (p[1] > GROUND + 0.05 && p[1] < GROUND + 0.8 ? GROUND : p[1]);

/** ground shadow: tight contact pool + (day) a soft tail away from the sun */
const CONTACT: Record<"day" | "golden" | "night", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.18, 0.18, 0.3] };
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
const SK = ["#8a5a3c", "#6e4630", "#a8714a", "#c99067", "#f5c9a0", "#ffe2c2", "#5a3a28", "#ecd0b6"];
const HAIRS = ["#1d1512", "#2a201a", "#3a2a20", "#5a3b2a", "#8a5a3c", "#c98a3a"];
type Kit = { jersey: string; shorts: string; socks: string; trim: string; side?: string; cuff?: string; crest: [string, string]; boots: string; sockBand?: string };
const KITS: Record<string, Kit> = {
  RSA: { jersey: "#f5c518", shorts: "#0a7a3d", socks: "#f5c518", trim: "#0a7a3d", side: "#0a7a3d", cuff: "#0a7a3d", crest: ["#0a7a3d", "#f5c518"], boots: "#f4f1ea", sockBand: "#0a7a3d" },
  MEX: { jersey: "#0b6b3a", shorts: "#f4f1ea", socks: "#c8102e", trim: "#f4f1ea", side: "#c8102e", cuff: "#c8102e", crest: ["#f4f1ea", "#0b6b3a"], boots: "#22242e" },
  ESP: { jersey: "#1b2a5c", shorts: "#1b2a5c", socks: "#1b2a5c", trim: "#f1bf00", side: "#aa151b", cuff: "#f1bf00", crest: ["#aa151b", "#f1bf00"], boots: "#f2c230" },
  NED: { jersey: "#f36c21", shorts: "#f36c21", socks: "#f36c21", trim: "#16161c", side: "#16161c", cuff: "#16161c", crest: ["#21468b", "#f4f1ea"], boots: "#f4f1ea" },
};
const player = (team: string, v: number, num?: number): Outfit => {
  const k = KITS[team];
  const o: Outfit = { jacket: k.jersey, pants: k.shorts, boots: k.boots, shorts: k.shorts, socks: k.socks, trim: k.trim, side: k.side, cuff: k.cuff, crest: k.crest,
    sockBand: k.sockBand, num: String(num ?? ((v * 7 + 3) % 22) + 2), skin: SK[(v * 3 + (team === "ESP" || team === "NED" ? 4 : 0)) % SK.length], hat: "hair", hair: HAIRS[(v * 5) % HAIRS.length] };
  if (v % 4 === 2) o.beard = o.hair;
  return o;
};
const keeper = (jersey: string, trim: string, gloves: string, v: number, num = "1", patch?: string[]): Outfit =>
  ({ jacket: jersey, pants: "#22242e", shorts: "#22242e", socks: jersey, trim, side: trim, cuff: trim, gloves, crest: [trim, jersey], num, patch, boots: "#22242e",
    skin: SK[(v * 3) % SK.length], hat: "hair", hair: HAIRS[(v * 2 + 1) % HAIRS.length], sockBand: trim });
const GK_MEX = keeper("#3a3d47", "#f08a2c", "#f08a2c", 2, "1");
const GK_RSA = keeper("#7b2fbf", "#f5c518", "#f5c518", 1, "16");
const GK_BRA = { ...keeper("#1d5fae", "#ffdf00", "#ffdf00", 0, "1", ["#009c3b", "#ffdf00", "#002776"]), crest: undefined, beard: "#1d1512" } as Outfit;
const SCI: Outfit[] = [
  { jacket: "#f7f7f4", pants: "#3a3d47", boots: "#22242e", coat: true, tie: "#1b3f9e", glasses: "round", hat: "hair", hair: "#2a201a", skin: SK[4] },
  { jacket: "#f7f7f4", pants: "#3b3f52", boots: "#5a3b2a", coat: true, glasses: "round", hat: "bald", hair: "#c9c4bd", skin: SK[5], moustache: "#c9c4bd" },
  { jacket: "#f7f7f4", pants: "#2f3a52", boots: "#22242e", coat: true, tie: "#d4161c", hat: "hair", hair: "#1d1512", skin: SK[1] },
];
const FAN_TOPS = ["#f5c518", "#f5c518", "#0a7a3d", "#f5c518"];
const fan = (v: number): Outfit => {
  const o: Outfit = { jacket: FAN_TOPS[v % 4], pants: ["#3b3f52", "#0a7a3d", "#2f3a52"][v % 3], boots: "#22242e", skin: SK[v % SK.length], hat: "hair", hair: HAIRS[v % HAIRS.length],
    shorts: undefined, crest: undefined, vuvu: ["#f5c518", "#0a7a3d", "#e03c31", "#2f62c9", "#ffffff"][v % 5] };
  if (v % 3 === 0) { o.hat = "makarapa"; o.cap = v % 2 ? "#f5c518" : "#0a7a3d"; o.vuvu = v % 2 ? "#0a7a3d" : "#f5c518"; }
  if (v % 4 === 1) o.scarf = "#0a7a3d";
  if (v % 5 === 2) o.beard = o.hair;
  return o;
};
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });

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
const burst = (out: Stage, at: V3, t: number, t0: number, dur = 0.25, s = 1.0, col = "#fff3b0") => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `burst${q(u, 20)}${col}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 20), col), x: at[0], y: at[1], z: at[2], w: s, h: s });
};
/** image card from a cached canvas texture */
const card = (out: Stage, key: string, img: () => THREE.Texture, cw: number, ch: number, at: V3, w: number, h: number, rot = 0, soft = true) =>
  out.fx.push({ key, cw, ch, draw: (p) => p.g.drawImage(img().image as CanvasImageSource, 0, 0, cw, ch), x: at[0], y: at[1], z: at[2], w, h, rot, soft });
/** the ball's recent path: fading dots behind it */
const trail = (out: Stage, id: number, t: number, n = 10, dt = 0.035, col = "#ffffff") => {
  for (let k = 1; k <= n; k++) {
    const b = ballAt(id, t - k * dt);
    if (!b || t - k * dt < 0) continue;
    const a = 1 - k / (n + 1), s = 0.2 * a + 0.05;
    out.fx.push({ key: `trail${col}${q(a, 10)}`, cw: 64, ch: 64, draw: (p) => { p.g.globalAlpha = 0.85 * q(a, 10); p.g.fillStyle = col; p.g.beginPath(); p.g.arc(32, 32, 28, 0, Math.PI * 2); p.g.fill(); p.g.globalAlpha = 1; }, x: b.p[0], y: b.p[1], z: b.p[2], w: s, h: s, soft: true });
  }
};
const speechTag = (out: Stage, txt: string, at: V3, w: number) => out.fx.push({ key: `tag${txt}`, cw: 512, ch: 200, draw: (p) => {
  const g = p.g; g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(8, 8, 496, 150, 40); g.fill(); g.fillStyle = "#ffd23a"; g.beginPath(); g.roundRect(18, 18, 476, 130, 32); g.fill();
  g.fillStyle = "#16161c"; g.beginPath(); g.moveTo(220, 156); g.lineTo(256, 196); g.lineTo(292, 156); g.fill();
  p.text(txt, 256, 86, 92, "#16161c", 0);
}, x: at[0], y: at[1], z: at[2], w, h: w * 200 / 512, soft: true });

// ---------------- per shot ----------------
const S0 = (pl: PlaceName, v: V3) => placeOff(pl, v);
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; T = t; SUN.copy(cam.sun).normalize();
  GROUND = 0;
  switch (id) {
    case 1: {
      // the referee and the two captains wait by the ball; players line up in the distance
      front(out, cam, W(1, { jacket: "#16161c", pants: "#16161c", shorts: "#16161c", socks: "#16161c", trim: "#f4f1ea", boots: "#16161c", skin: SK[3], hat: "bald", hair: "#2a201a", num: "", crest: ["#f4f1ea", "#16161c"] }, "ref"), [0.9, 0, -1.4], { mode: "stand", expr: "neutral" });
      front(out, cam, W(2, player("RSA", 0, 4), "r0"), [-1.6, 0, -1.9], { mode: "stand", expr: "grin", armband: undefined } as never);
      front(out, cam, W(3, player("MEX", 1, 4), "m1"), [2.6, 0, -2.2], { mode: "stand", expr: "smile" });
      for (let i = 0; i < 10; i++) front(out, cam, W(10 + i, player(i % 2 ? "MEX" : "RSA", i + 2), `l${i}`), [-12 + i * 2.6, 0, -9 - (i % 2) * 2], { mode: "stand", expr: "neutral" });
      break;
    }
    case 3: {
      for (let i = 0; i < 9; i++) {
        const d = 0.6 + (i % 3) * 1.15, x = -4.2 + i * 1.05 + (i % 3) * 0.3, o = fan(i), h = hop(t, i + 30, 1.9, after(t, EV.celebrate - 0.6) ? 0.2 : 0.06);
        const horn = i % 3 !== 1;
        front(out, cam, W(30 + i, o, `f${i}`), [x, standY(d) + h.y, 60 + d], horn ? { mode: "stand", expr: "aah", prop: "vuvuzela" } : { mode: "stand", expr: "laugh", arms: { kind: "up", k: h.k }, tuck: h.tuck * 0.5 });
      }
      break;
    }
    case 4: {
      front(out, cam, W(40, GK_MEX, "gkm"), [0, 0, -51.4], { mode: "stand", expr: "stern", arms: { kind: "cross", k: 1 }, headTilt: q(4 * Math.sin(t * 1.5), 4) });
      break;
    }
    case 7: {
      const kp = ramp(t, 22.0, 22.18);
      side(out, cam, W(50, player("RSA", 3, 8), "r3"), [2.6, 0, -27.0], [-0.25, -1], t < 22.0 ? { mode: "run", phase: q((t * 2.6) % 1, 30), expr: "stern" } : t < 22.5 ? { mode: "kick", pose: q(kp, 20), expr: "stern" } : { mode: "stand", expr: after(t, 25.45) ? "laugh" : "shock" });
      const dive = ramp(t, 24.75, 25.1);
      front(out, cam, W(51, GK_MEX, "gkm"), [-1.6 * dive, 0.5 * Math.sin(Math.PI * Math.min(1, dive)) * (1 - ramp(t, 25.2, 25.5)) + 0.22 * ramp(t, 25.2, 25.5), -51.6], { mode: dive > 0.05 ? "fall" : "stand", expr: after(t, 25.4) ? "shock" : "stern" }, { roll: 1.2 * dive });
      for (let i = 0; i < 3; i++) front(out, cam, W(52 + i, player("MEX", i + 4), `m${i + 4}`), [[-7.5, 6.5, 9.0][i], 0, -44.5 - i], { mode: "stand", expr: after(t, 24.4) ? "shock" : "stern" });
      if (t > 22.2 && t < 25.6) trail(out, 7, t, 12, 0.04);
      if (after(t, 25.45)) for (let i = 0; i < 3; i++) {
        const h = hop(t, i + 60);
        front(out, cam, W(56 + i, player("RSA", i + 5), `r${i + 5}`), [4 - i * 1.6, h.y, -36 - i * 1.4], { mode: "stand", expr: "laugh", arms: { kind: "up", k: h.k } });
      }
      break;
    }
    case 6: {
      // green ticks pop into the blueprint's boxes on "rounder", "smoother", "perfect"
      const at = [EV.rounder, EV.smoother, EV.perfect];
      at.forEach((t0, i) => {
        if (!after(t, t0)) return;
        const pop = Math.min(1, (t - t0 + LEAD) / 0.12), s = 0.42 * (pop < 1 ? pop * 1.25 : 1);
        card(out, "tick", tickTex, 128, 128, S0("stage", [BP[0] + 0.638, BP[1] + [0.585, 0, -0.585][i], BP[2] + 0.05]), s, s, 0, true);
      });
      break;
    }
    case 8: {
      const P = (v: V3) => S0("clinic", v), sup = after(t, EV.supermarket - 0.3);
      front(out, cam, W(70, GK_BRA, "gkb"), P([1.0, 0, 1.65]), sup ? { mode: "stand", expr: "yell", wave: q(Math.sin(t * 6), 10), facing: 1 } : { mode: "stand", expr: "stern", prop: "ball" });
      front(out, cam, W(71, { jacket: "#0f7c80", pants: "#3b3f52", boots: "#22242e", hat: "cap", cap: "#0f7c80", skin: SK[2], hair: "#1d1512", tie: undefined }, "clerk"), P([-2.9, 0, -2.6]), { mode: "stand", expr: after(t, EV.supermarket) ? "shock" : "smile" });
      break;
    }
    case 9: {
      const P = (v: V3) => S0("press", v);
      front(out, cam, W(80, SCI[0], "sci0"), P([-2.75, 0, 2.2]), { mode: "stand", expr: "smile", prop: "clipboard", facing: 1 });
      front(out, cam, W(81, SCI[1], "sci1"), P([2.9, 0, 2.3]), { mode: "stand", expr: "grin", facing: -1, wave: q(Math.sin(t * 5), 10) });
      front(out, cam, W(82, SCI[2], "sci2"), P([4.1, 0, 3.4]), { mode: "stand", expr: "smile", prop: "clipboard", facing: -1 });
      break;
    }
    case 11: {
      const P = (v: V3) => S0("press", v), sm = smokeAt(11, t);
      // speed dial + needle in the corner of the glass
      card(out, "dial", speedDial, 512, 512, P([0.78, LAB_YC + 0.74, 1.45]), 0.56, 0.56, 0, true);
      const ang = (-210 + (sm.speed / 140) * 240) * (Math.PI / 180);
      out.fx.push({ key: "needle", cw: 256, ch: 32, draw: (p) => { p.g.fillStyle = "#ff5a3a"; p.g.beginPath(); p.g.moveTo(128, 6); p.g.lineTo(250, 16); p.g.lineTo(128, 26); p.g.closePath(); p.g.fill(); p.g.fillStyle = "#e8ecf0"; p.g.beginPath(); p.g.arc(128, 16, 14, 0, Math.PI * 2); p.g.fill(); },
        x: P([0.78, 0, 1.47])[0], y: LAB_YC + 0.74, z: P([0, 0, 1.47])[2], w: 0.46, h: 0.0575, rot: -ang, soft: true });
      if (after(t, EV.wild - 0.4)) speechTag(out, "?!", P([1.25, LAB_YC + 1.0, 1.3]), 0.4);
      break;
    }
    case 12: {
      const kp = ramp(t, 51.05, 51.22);
      side(out, cam, W(90, player("RSA", 6, 10), "r6"), [6.2, 0, -30.6], [-0.3, -1], t < 50.2 ? { mode: "stand", expr: "stern" } : t < 51.05 ? { mode: "run", phase: q((t * 2.4) % 1, 30), expr: "stern" } : { mode: "kick", pose: q(kp, 20), expr: "stern" });
      for (let i = 0; i < 4; i++) {
        const jump = ramp(t, 51.25, 51.45) * (1 - ramp(t, 51.6, 51.85));
        front(out, cam, W(91 + i, player("MEX", i + 7), `w${i}`), [2.2 + i * 0.62, 0.45 * jump, -40.4], { mode: "stand", expr: "nervous", tuck: jump * 0.6, arms: undefined });
      }
      const flail = ramp(t, 51.7, 52.1);
      front(out, cam, W(96, GK_MEX, "gkm"), [-0.4 + 1.0 * flail, 0.3 * Math.sin(Math.PI * flail), -51.6], { mode: flail > 0.05 ? "fall" : "stand", expr: flail > 0.3 ? "dazed" : "stern" }, { roll: -0.7 * flail * Math.sin(t * 14) });
      const b = ballAt(12, t);
      if (b && t > 51.25 && t < 52.2) { trail(out, 12, t, 9, 0.035, "#ffd23a"); speechTag(out, "76 km/h", [b.p[0] + 0.5, b.p[1] + 0.75, b.p[2]], 1.0); }
      break;
    }
    case 13: {
      card(out, "alt", altRuler, 512, 1536, [128, 120, -30], 80, 240, 0, true);
      break;
    }
    case 14: {
      const kp = ramp(t, 57.15, 57.32);
      side(out, cam, W(100, player("RSA", 9, 11), "r9"), [-8.1, 0, -12.8], [0.2, -1], t < 57.15 ? { mode: "run", phase: q((t * 2.6) % 1, 30), expr: "stern" } : { mode: "kick", pose: q(kp, 20), expr: "stern" });
      const dive = ramp(t, 58.85, 59.15);
      front(out, cam, W(101, GK_MEX, "gkm"), [1.6 - 3.0 * dive, 0.5 * Math.sin(Math.PI * Math.min(1, dive)), -51.6], { mode: dive > 0.05 ? "fall" : "stand", expr: dive > 0.4 ? "shock" : "stern" }, { roll: -1.2 * dive });
      if (t > 57.35 && t < 59.3) trail(out, 14, t, 14, 0.03, "#ffffff");
      break;
    }
    case 15: {
      sparkle(out, S0("stage", [0.55, 2.3, 0.6]), t, EV.gold - 0.05, 0.5, 0.7);
      sparkle(out, S0("stage", [-0.6, 1.2, 0.7]), t, EV.gold + 0.15, 0.45, 0.5);
      sparkle(out, S0("stage", [0.7, 1.0, 0.6]), t, EV.gold + 0.32, 0.45, 0.4);
      burst(out, S0("stage", [0, 1.6, 0.4]), t, EV.gold - 0.1, 0.3, 3.2, "#ffe27a");
      break;
    }
    case 16: {
      const boom = after(t, EV.spain);
      for (let i = 0; i < 9; i++) {
        const h = hop(t, i + 120, 1.8, boom ? 0.34 : 0.12), x = -4.2 + i * 1.05 + (i % 2) * 0.25, z = 46 + (i % 3) * 1.1;
        front(out, cam, W(120 + i, player("ESP", i, [6, 5, 1, 3, 15, 8, 14, 16, 7][i]), `es${i}`), [x, h.y, z], { mode: "stand", expr: i % 3 ? "laugh" : "relief_open", arms: { kind: i % 4 === 3 ? "fists" : "up", k: h.k }, tuck: h.tuck });
      }
      for (let i = 0; i < 3; i++) front(out, cam, W(130 + i, player("NED", i + 2), `nl${i}`), [-8 + i * 7.5, 0, 52 + i], { mode: "sit", expr: "sad", headTilt: 10 });
      confetti(out, cam, [0, 0, 47], 6.5, 6, boom ? 120 : 40, t, boom ? EV.spain - 0.2 : 60.5, 0.09);
      break;
    }
    case 17: {
      break;
    }
    case 18: {
      const catchT = 68.95, caught = after(t, catchT);
      front(out, cam, W(140, GK_RSA, "gkr"), [0, 0, -51.4], caught ? { mode: "stand", expr: after(t, catchT + 0.35) ? "grin" : "stern", prop: "ball" } : { mode: "stand", expr: "stern", arms: { kind: "shrug", k: 0.6 } });
      if (caught) burst(out, [0.05, 1.32, -50.7], t, catchT, 0.22, 0.9, "#ffffff");
      break;
    }
  }
  return out;
};
export { tickTex };
export type { ArmPose };
