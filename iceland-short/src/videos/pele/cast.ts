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
import { FPS, SHOTS, V3, smooth, clamp01, EV, ballAt, placeOff, STAND, standY, PlaceName, smokeAt, LAB_YC, BP, SPOT, DIR, moonBallAt, parab, flightT, K_MAIN, K_45, K_211, PASS_T0, PASS_DIR, CATCH_T, passAt, HOOK, FAN, RUN6 } from "./story";
import { speedDial, altRuler, tickTex } from "./art2010";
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
let LNAME: "day" | "golden" | "night" | "moon" = "day";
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
const CONTACT: Record<"day" | "golden" | "night" | "moon", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.18, 0.18, 0.3], moon: [0.08, 0.08, 0.1] };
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
const TAKER: Outfit = { ...player("RSA", 3, 10), beard: undefined };
const RONNY: Outfit = { jacket: "#ffdf00", pants: "#1d5fae", boots: "#f4f1ea", shorts: "#1d5fae", socks: "#f4f1ea", trim: "#009c3b", side: "#009c3b", cuff: "#009c3b", crest: ["#009c3b", "#ffdf00"], num: "6", skin: "#8a5a3c", hat: "hair", hair: "#1d1512" };
/** the keeper on his line, and where he stands to catch the gentle pass */
const KEEP0: V3 = [-0.4, 0, -52.2];
const easeOutC = (u: number) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
const _kc = passAt(2.95);
const KEEP_C: V3 = [_kc[0], 0, _kc[2] - 0.35];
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
const RON_POR: Outfit = { jacket: "#c8102e", pants: "#0a6b3a", boots: "#f4f1ea", shorts: "#0a6b3a", socks: "#c8102e", trim: "#0a6b3a", side: "#0a6b3a", cuff: "#0a6b3a",
  crest: ["#0a6b3a", "#c8102e"], sockBand: "#0a6b3a", num: "7", skin: "#d9a27a", hat: "hair", hair: "#1d1512", armband: "#ffd23a" };
const RON_TUR: Outfit = { jacket: "#f4f4f0", stripes: "#16161c", pants: "#f4f4f0", boots: "#f2c230", shorts: "#f4f4f0", socks: "#f4f4f0", trim: "#16161c", cuff: "#16161c",
  sockBand: "#16161c", num: "7", skin: "#d9a27a", hat: "hair", hair: "#1d1512", armband: "#ffd23a" };
const PELE: Outfit = { jacket: "#ffdf00", pants: "#1d5fae", boots: "#16161c", shorts: "#1d5fae", socks: "#f4f1ea", trim: "#009c3b", side: "#009c3b", cuff: "#009c3b",
  crest: ["#009c3b", "#ffdf00"], num: "10", skin: "#5a3a28", hat: "hair", hair: "#1d1512" };
const MATE_POR = (v: number): Outfit => ({ ...RON_POR, armband: undefined, num: String([8, 10, 4, 16][v % 4]), skin: SK[(v * 3 + 2) % SK.length], hair: HAIRS[(v * 5) % HAIRS.length], beard: v % 2 ? HAIRS[v % HAIRS.length] : undefined });
const MATE_TUR = (v: number): Outfit => ({ ...RON_TUR, armband: undefined, boots: "#22242e", num: String([10, 9, 14, 22][v % 4]), skin: SK[(v * 3 + 1) % SK.length], hair: HAIRS[(v * 5 + 1) % HAIRS.length] });
const UKR = (v: number): Outfit => ({ jacket: "#ffd700", pants: "#ffd700", boots: "#22242e", shorts: "#ffd700", socks: "#ffd700", trim: "#0057b7", side: "#0057b7", cuff: "#0057b7",
  crest: ["#0057b7", "#ffd700"], sockBand: "#0057b7", num: String([9, 7, 17, 5][v % 4]), skin: SK[(v * 3 + 4) % SK.length], hat: "hair", hair: HAIRS[(v * 5 + 2) % HAIRS.length] });
const UDI = (v: number): Outfit => ({ jacket: "#22304a", pants: "#22304a", boots: "#f4f1ea", shorts: "#22304a", socks: "#22304a", trim: "#f4f4f0", side: "#f4f4f0", cuff: "#f4f4f0",
  crest: ["#f4f4f0", "#22304a"], num: String([3, 5, 17, 87][v % 4]), skin: SK[(v * 3 + 5) % SK.length], hat: "hair", hair: HAIRS[(v * 5 + 3) % HAIRS.length] });
const GK_UKR = keeper("#2f8f4e", "#16161c", "#f4f1ea", 2, "12");
const GK_UDI = keeper("#f08a2c", "#16161c", "#f08a2c", 3, "1");
const KFAN = ["#ffd700", "#0057b7", "#ffd700", "#c8102e", "#ffd700", "#3a3d47", "#0057b7", "#f4f1ea", "#ffd700"];
const sfan = (v: number): Outfit => {
  const o: Outfit = { jacket: KFAN[v % KFAN.length], pants: ["#2a3444", "#3b4a6a", "#1d1d24"][v % 3], boots: "#22242e", skin: SK[(v * 5 + 1) % SK.length], hat: "hair", hair: HAIRS[(v * 3) % HAIRS.length] };
  if (v % 4 === 1) o.scarf = v % 3 ? "#0057b7" : "#ffd700";
  if (v % 5 === 3) o.beard = o.hair;
  if (v % 4 === 2) { o.hat = "cap"; o.cap = "#0057b7"; }
  if (v === 4) { o.jacket = "#c8102e"; o.scarf = "#0a6b3a"; o.hat = "hair"; o.beard = undefined; } // the Portugal fan who reads it out loud
  return o;
};
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; T = t; SUN.copy(cam.sun).normalize();
  GROUND = 0;
  const ron = W(200, RON_POR, "ronP"), ronT = W(201, RON_TUR, "ronT"), pele = W(202, PELE, "pele");
  const ST = (v: V3) => S0("stage", v);
  const goal = (at: V3, t0: number) => burst(out, at, t, t0, 0.3, 1.6, "#ffffff");
  /** a run to (x, z) arriving at t1, then a strike at t1 */
  const runKick = (who: Who, a: V3, b: V3, t0: number, t1: number) => {
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, dir: [number, number] = [dx / L, dz / L];
    if (t < t1) {
      const u = clamp01((t - t0) / (t1 - t0)), p: V3 = [a[0] + dx * u, 0, a[2] + dz * u];
      side(out, cam, who, p, dir, t > t1 - 0.15 ? { mode: "kick", pose: q(ramp(t, t1 - 0.15, t1) * 0.55, 20), expr: "stern" } : u > 0 ? { mode: "run", phase: q((t * 2.4) % 1, 30), expr: "stern", stride: 1.1 } : { mode: "stand", expr: "stern" });
    } else side(out, cam, who, b, dir, { mode: "kick", pose: q(0.55 + 0.45 * ramp(t, t1, t1 + 0.18), 20), expr: t > t1 + 0.5 ? "yell" : "stern" });
  };
  const dive = (who: Who, at: V3, t0: number, dir: number) => {
    const d = ramp(t, t0, t0 + 0.5);
    front(out, cam, who, [at[0] + 1.9 * dir * d, 0.45 * Math.sin(Math.PI * Math.min(1, d)), at[2]], { mode: d > 0.05 ? "fall" : "stand", expr: d > 0.4 ? "shock" : "stern" }, { roll: -1.15 * dir * d });
  };
  const cheer = (who: Who, p: V3, k: number, expr: Expr = "laugh", rate = 1.6, hgt = 0.18) => {
    const h = hop(t, who.i, rate, hgt);
    front(out, cam, who, [p[0], p[1] + h.y, p[2]], { mode: "stand", expr, arms: { kind: "up", k: 0.5 + 0.4 * h.k * k }, tuck: h.tuck });
  };
  switch (id) {
    case 1: case 18: { // the hook / the loop: Ronaldo celebrates, two team-mates run in behind
      cheer(ron, HOOK, 1, "laugh", 1.5, 0.16);
      const u = id === 1 ? t : t - 72.0;
      front(out, cam, W(210, MATE_POR(1), "mp1"), [HOOK[0] - 2.4 + 0.3 * u, hop(t, 210, 1.7, 0.12).y, HOOK[2] - 4.5 + 0.4 * u], { mode: "stand", expr: "grin", arms: { kind: "up", k: 0.7 } });
      front(out, cam, W(211, MATE_POR(2), "mp2"), [HOOK[0] + 2.6 - 0.2 * u, 0, HOOK[2] - 6.0 + 0.5 * u], { mode: "march", phase: q((t * 2) % 1, 30), expr: "laugh", arms: { kind: "fists", k: 0.8 } });
      break;
    }
    case 2: { // "or did he?": Pelé, arms crossed, right beside him
      const did = after(t, EV.didHe);
      front(out, cam, ron, HOOK, { mode: "stand", expr: did ? "nervous" : "grin", arms: did ? undefined : { kind: "up", k: 0.5 }, headTilt: did ? -8 : 0, look: did ? -0.6 : 0 });
      front(out, cam, pele, [HOOK[0] - 1.45, 0, HOOK[2] + 0.35], { mode: "stand", expr: did ? "cool" : "stern", arms: { kind: "cross", k: 0.8 }, headTilt: did ? 6 : 0 });
      break;
    }
    case 3: { // Kyiv, wide: the players waiting for the penalty
      for (const [i, x, z] of [[0, -6, -40], [1, 5, -38], [2, -10, -30], [3, 9, -44]] as [number, number, number][]) front(out, cam, W(220 + i, UKR(i), `uk${i}`), [x, 0, z], { mode: "stand", expr: "stern" });
      for (const [i, x, z] of [[1, 3, -35], [2, -3, -33]] as [number, number, number][]) front(out, cam, W(210 + i, MATE_POR(i), `mp${i}`), [x, 0, z], { mode: "stand", expr: "nervous" });
      front(out, cam, ron, [1.0, 0, -40.0], { mode: "stand", expr: "stern", prop: "ball" });
      front(out, cam, W(230, GK_UKR, "gkU"), [0, 0, -52.2], { mode: "stand", expr: "stern" });
      break;
    }
    case 4: { // the penalty
      runKick(ron, [1.5, 0, -37.6], [0.35, 0, -41.15], 11.2, EV.pen);
      if (t < EV.pen + 0.08) front(out, cam, W(230, GK_UKR, "gkU"), [0, 0, -52.2], { mode: "stand", expr: "stern", arms: { kind: "up", k: 0.25 } });
      else dive(W(230, GK_UKR, "gkU"), [0, 0, -52.2], EV.pen + 0.08, 1);
      front(out, cam, W(220, UKR(0), "uk0"), [-7.5, 0, -36.2], { mode: "stand", expr: after(t, EV.g700) ? "sad" : "nervous" });
      front(out, cam, W(221, UKR(1), "uk1"), [7.8, 0, -35.6], { mode: "stand", expr: after(t, EV.g700) ? "sad" : "stern" });
      front(out, cam, W(211, MATE_POR(1), "mp1"), [5.2, 0, -35.2], { mode: "stand", expr: after(t, EV.g700) ? "grin" : "nervous", arms: after(t, EV.g700) ? { kind: "fists", k: 0.8 } : undefined });
      goal([-2.75, 0.55, -53.1], EV.g700);
      break;
    }
    case 5: { // goal 700, then the result: still 2-1 down
      const sad = after(t, EV.still);
      if (!sad) cheer(ron, [-0.9, 0, -44.6], 1, "yell", 1.4, 0.12);
      else front(out, cam, ron, [-0.9, 0, -44.6], { mode: "stand", expr: t > EV.lose21 ? "sad" : "nervous", headTilt: -6 });
      front(out, cam, W(230, GK_UKR, "gkU"), [1.4, 0, -51.6], { mode: "sit", expr: sad ? "grin" : "sad" });
      if (after(t, EV.lose21 - 0.3)) { cheer(W(220, UKR(0), "uk0"), [-4.6, 0, -49.5], 1, "laugh"); cheer(W(222, UKR(2), "uk2"), [3.9, 0, -50.2], 1, "grin", 1.8); }
      break;
    }
    case 6: { // Turin: down the right, the first
      if (t < EV.s1) {
        const r = RUN6(t), r2 = RUN6(t + 0.05), d = [r2[0] - r[0], r2[2] - r[2]], L = Math.hypot(d[0], d[1]) || 1;
        side(out, cam, ronT, r, [d[0] / L, d[1] / L], t > EV.s1 - 0.15 ? { mode: "kick", pose: q(ramp(t, EV.s1 - 0.15, EV.s1) * 0.55, 20), expr: "stern" } : { mode: "run", phase: q((t * 2.6) % 1, 30), expr: "stern", stride: 1.2 });
        side(out, cam, W(240, UDI(0), "ud0"), [r[0] - 1.0, 0, r[2] + 1.6], [d[0] / L, d[1] / L], { mode: "run", phase: q((t * 2.6 + 0.4) % 1, 30), expr: "pained", stride: 1.2 });
      } else {
        const p = RUN6(EV.s1);
        side(out, cam, ronT, p, [-0.47, -0.88], t < EV.g757 + 0.2 ? { mode: "kick", pose: q(0.55 + 0.45 * ramp(t, EV.s1, EV.s1 + 0.18), 20), expr: "stern" } : { mode: "run", phase: q((t * 2.2) % 1, 30), expr: "yell", stride: 0.6 });
        front(out, cam, W(240, UDI(0), "ud0"), [p[0] - 1.1, 0, p[2] + 1.4], { mode: "stand", expr: "sad" });
      }
      front(out, cam, W(241, UDI(1), "ud1"), [-3.2, 0, -45.5], { mode: "stand", expr: after(t, EV.g757) ? "shock" : "stern" });
      if (t < EV.s1 + 0.12) front(out, cam, W(231, GK_UDI, "gkD"), [0.6, 0, -52.2], { mode: "stand", expr: "stern", arms: { kind: "up", k: 0.25 } });
      else dive(W(231, GK_UDI, "gkD"), [0.6, 0, -52.2], EV.s1 + 0.12, -0.7);
      goal([-1.9, 0.9, -53.2], EV.g757);
      break;
    }
    case 7: { // the second, from behind the net
      runKick(ronT, [4.3, 0, -37.4], [2.95, 0, -40.75], 21.3, EV.s2);
      front(out, cam, W(241, UDI(1), "ud1"), [-1.5, 0, -44.5], { mode: "stand", expr: after(t, EV.g758) ? "shock" : "stern" });
      if (t < EV.s2 + 0.1) front(out, cam, W(231, GK_UDI, "gkD"), [0.4, 0, -52.0], { mode: "stand", expr: "stern" });
      else dive(W(231, GK_UDI, "gkD"), [0.4, 0, -52.0], EV.s2 + 0.1, -1);
      goal([0.8, 1.7, -53.1], EV.g758);
      break;
    }
    case 8: { // goal 758: the leap, arms out on the landing
      const u = t - 23.3, air = u > 0 && u < 0.75, y = air ? 4 * 0.85 * (u / 0.75) * (1 - u / 0.75) : 0;
      front(out, cam, ronT, [6.0, y, -40.0], { mode: "stand", expr: u < 0 ? "grin" : "yell", arms: u < 0 ? { kind: "fists", k: 0.5 } : air ? { kind: "up", k: 0.9 } : { kind: "fists", k: 1 }, tuck: air ? q(0.5 * Math.sin(Math.PI * u / 0.75), 10) : 0 });
      if (t > 24.0) { cheer(W(212, MATE_TUR(1), "mt1"), [3.6 + (t - 24) * 1.2, 0, -42.5], 1, "laugh", 1.7); cheer(W(213, MATE_TUR(2), "mt2"), [8.6 - (t - 24) * 1.1, 0, -43.0], 1, "grin", 1.5); }
      break;
    }
    case 9: { // the studio: Pelé on the plinth, Ronaldo beside it
      const sh = after(t, EV.short);
      front(out, cam, pele, ST([0, 0.5, 0]), { mode: "stand", expr: sh ? "shock" : "cool", arms: sh ? undefined : { kind: "cross", k: 0.8 }, headTilt: sh ? -10 : 0 });
      front(out, cam, ron, ST([1.75, 0, 0.7]), { mode: "stand", expr: sh ? "laugh" : "grin", arms: sh ? { kind: "up", k: 0.6 } : undefined });
      break;
    }
    case 10: { // the headlines: Ronaldo takes the plinth, papers fly
      cheer(ron, ST([0, 0.5, 0]), 1, "laugh", 1.4, 0.1);
      front(out, cam, pele, ST([-1.7, 0, 0.7]), { mode: "stand", expr: "stern", arms: { kind: "cross", k: 0.8 }, headTilt: 8 });
      for (let i = 0; i < 14; i++) {
        const per = 2.2 + hh(i, 3), age = ((t - 30.0) + hh(i, 4) * per) % per; if (t < 30.0 + hh(i, 4) * 0.6) continue;
        const u = age / per, x = (hh(i, 5) - 0.5) * 5, z = (hh(i, 6) - 0.5) * 2.5 + 0.8;
        out.fx.push({ key: "sheet", cw: 160, ch: 200, draw: (p) => fxSheet(p), ...((): { x: number; y: number; z: number } => { const v = ST([x + 0.4 * Math.sin(t * 2 + i), 4.2 - 4.0 * u, z]); return { x: v[0], y: v[1], z: v[2] }; })(), w: 0.32, h: 0.4, rot: t * (1.5 + hh(i, 7) * 3) + i });
      }
      break;
    }
    case 11: case 12: { // the fans in the stand check the profile
      const sh = id === 12 && after(t, EV.b1283 + 0.1);
      for (let i = 0; i < 9; i++) {
        const p = FAN(i), lk = sh ? (["shock", "aah", "shock", "laugh"] as Expr[])[i % 4] : (["neutral", "bored", "neutral", "smile_closed"] as Expr[])[i % 4];
        front(out, cam, W(300 + i, sfan(i), `fan${i}`), p, { mode: "stand", expr: lk, prop: i % 3 === 1 && sh ? undefined : "phone", headTilt: sh ? 0 : 9, arms: i % 3 === 1 && sh ? { kind: "up", k: 0.4 } : undefined }, { blob: false });
      }
      break;
    }
    case 13: { // one fan reads it out loud
      const e: Expr = t < EV.r1000 ? "neutral" : t < EV.r1200 ? "nervous" : t < EV.bro ? "shock" : "aah";
      for (let i = 0; i < 9; i++) {
        const p = FAN(i);
        if (i === 4) front(out, cam, W(304, sfan(4), "fan4"), p, { mode: "stand", expr: e, prop: "phone", headTilt: t < EV.r83 ? 6 : -4 }, { blob: false });
        else if (i === 5 || i === 3) front(out, cam, W(300 + i, sfan(i), `fan${i}`), p, after(t, EV.bro) ? { mode: "stand", expr: i === 5 ? "yell" : "laugh", arms: { kind: "shrug", k: 0.8 } } : { mode: "stand", expr: after(t, EV.r83) ? "shock" : "neutral", look: i === 5 ? -0.6 : 0.6 }, { blob: false });
        else front(out, cam, W(300 + i, sfan(i), `fan${i}`), p, { mode: "stand", expr: after(t, EV.r83) ? "shock" : "bored", prop: "phone", headTilt: 9 }, { blob: false });
      }
      break;
    }
    case 14: { // who's right? Pelé with the ball
      front(out, cam, pele, ST([0, 0.5, 0]), { mode: "stand", expr: after(t, EV.friendlies) ? "smile" : "cool", prop: "ball" });
      break;
    }
    case 15: { // the record book
      cheer(pele, ST([0, 0.5, 0]), after(t, EV.g1279) ? 1 : 0, after(t, EV.g1279) ? "laugh" : "grin", 1.2, after(t, EV.g1279) ? 0.08 : 0);
      confetti(out, cam, ST([0, 0, 0.5]), 3, 5, 60, t, EV.g1279, 0.06, ["#ffdf00", "#009c3b", "#f4f1ea", "#1d5fae"]);
      break;
    }
    case 16: { // official vs everything
      const all = after(t, EV.everything), ah = after(t, EV.ahead);
      if (all) { cheer(pele, ST([0, 0.5, 0]), 1, "laugh", 1.3, 0.1); front(out, cam, ron, ST([1.85, 0, 0.6]), { mode: "stand", expr: "shock", headTilt: -10 }); }
      else { front(out, cam, pele, ST([0, 0.5, 0]), { mode: "stand", expr: ah ? "sad" : "stern", arms: { kind: "cross", k: 0.8 } }); if (ah) cheer(ron, ST([1.85, 0, 0.6]), 1, "laugh", 1.5, 0.12); else front(out, cam, ron, ST([1.85, 0, 0.6]), { mode: "stand", expr: "grin" }); }
      break;
    }
    case 17: { // denied
      const d = after(t, EV.denied + 0.3);
      front(out, cam, pele, ST([0, 0.5, 0]), d ? { mode: "stand", expr: "smile_closed", arms: { kind: "shrug", k: 0.9 }, headTilt: 8 } : { mode: "stand", expr: "neutral", prop: "phone", headTilt: 6 });
      break;
    }
  }
  return out;
};
export { tickTex };
export type { ArmPose };
