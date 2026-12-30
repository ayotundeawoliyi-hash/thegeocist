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
import { FPS, SHOTS, V3, smooth, clamp01, EV, ballAt, placeOff, STAND, standY, PlaceName, smokeAt, LAB_YC, BP, SPOT, DIR, moonBallAt, parab, flightT, K_MAIN, K_45, K_211, PASS_T0, PASS_DIR, CATCH_T, passAt, chuteAt, jetAt, seatAt, EJ, DEPLOY, LAND, GROUND as GRD } from "./story";
import { speedDial, altRuler, tickTex } from "./art2010";
import { NOINK } from "./ink";
import { signTex } from "./natoplace";
const ORIGIN_V = [6000, 0, 0];
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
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
export type ToyPlace = { key: string; i: number; o: Outfit; x: number; y: number; z: number; scale: number; fo: FrontOpts; lid: number };
export type Stage = { places: Place[]; fx: FxPlace[]; toys: ToyPlace[] };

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
/** 2D card characters (the channel look); set true for the 3D toy rig in toy3d.ts */
const USE_3D = false;
/** front-view character (yaw billboard) */
const front = (out: Stage, cam: CamInfo, who: Who, p: V3, fo: FrontOpts, ex: { scale?: number; roll?: number; blob?: boolean } = {}) => {
  const sc = ex.scale ?? 1, d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 1.2 * sc, p[2])) / sc;
  const [w, h, k] = tier(d), light = light2D(cam, false), seed = seedOf(who.i);
  const f2: FrontOpts = { blink: lidAt(T, who.i), ...fo, light, seed };
  out.places.push({ key: `F|${who.okey}|${fkey(f2)}`, x: p[0], y: p[1], z: p[2], scale: sc, roll: ex.roll, size: [w, h, k], draw: (pp) => bodyFront(pp, who.o, f2) });
  if (USE_3D) out.toys.push({ key: who.okey, i: who.i, o: who.o, x: p[0], y: p[1], z: p[2], scale: sc, fo, lid: lidAt(T, who.i) }); // (3D toy option, off)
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
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [], toys: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; T = t; SUN.copy(cam.sun).normalize();
  GROUND = 0;
  const V0 = (v: V3) => S0("village", v);
  const DANI: Outfit = { jacket: "#5a6444", pants: "#4d563a", boots: "#2a2420", hat: "cap", cap: "#4d563a", skin: SK[4], hair: "#3a2a20", moustache: "#3a2a20", belt: "#3a2c22", buttons: "#c9a24a" };
  const CREW = (v: number): Outfit => ({ jacket: "#56603f", pants: "#4d563a", boots: "#2a2420", hat: v % 2 ? "cap" : "hair", cap: "#4d563a", skin: SK[(v * 3 + 4) % SK.length], hair: HAIRS[v % HAIRS.length], belt: "#3a2c22" });
  const ZELKO: Outfit = { jacket: "#6b7355", pants: "#6b7355", boots: "#2a2420", hat: "hair", skin: SK[5], hair: "#8a6a4a", scarf: "#c9a24a" };
  switch (id) {
    case 5: {
      front(out, cam, W(400, DANI, "dani"), V0([3.2, 0, 3.6]), { mode: "stand", expr: "stern", arms: { kind: "cross", k: 1 } });
      for (let i = 0; i < 3; i++) front(out, cam, W(401 + i, CREW(i), "crew" + i), V0([-3.5 + i * 2.2, 0, 4.5 + (i % 2) * 1.5]), { mode: "stand", expr: i === 1 ? "smile" : "neutral" });
      break;
    }
    case 8: if (t < 41.4) { front(out, cam, W(401, CREW(0), "crew0"), V0([16, 0, -12]), { mode: "stand", expr: "nervous", prop: "clipboard" }); front(out, cam, W(400, DANI, "dani"), V0([19, 0, -14]), { mode: "stand", expr: "stern", wave: t > 40.8 ? q(Math.sin(t * 8), 10) : undefined }); } break;
    case 10: front(out, cam, W(400, DANI, "dani"), V0([11.2, 0, 7.2]), { mode: "stand", expr: t > EV.blip ? "shock" : "stern", headTilt: 6 }); break;
    case 11: if (t < 55.6) { front(out, cam, W(400, DANI, "dani"), V0([3.6, 0, 3.8]), { mode: "stand", expr: "yell", arms: t > EV.fire1 ? { kind: "fists", k: 0.6 } : undefined }); front(out, cam, W(402, CREW(1), "crew1"), V0([-3.0, 0, 5.4]), { mode: "stand", expr: "shock" }); } break;
    case 12: { // in the seat as it rockets out, under the chute, then waving at the helicopter in a dark field
      if (t < EJ) break;
      if (t < DEPLOY) { const s2 = seatAt(t); front(out, cam, W(410, ZELKO, "zelko"), V0([s2[0], s2[1] + 0.25, s2[2]]), { mode: "sit", expr: "shock" }, { blob: false }); break; }
      if (t < LAND) { const c = chuteAt(t); front(out, cam, W(410, ZELKO, "zelko"), V0([c[0], c[1] - 0.1, c[2]]), { mode: "stand", expr: t > 61 ? "relief_open" : "shock", arms: { kind: "up", k: 0.25 } }, { blob: false }); break; }
      front(out, cam, W(410, ZELKO, "zelko"), V0([GRD[0], 0, GRD[2]]), { mode: "stand", expr: t > 63.4 ? "relief_open" : "shock", arms: { kind: "up", k: 0.6 + 0.4 * Math.abs(Math.sin(t * 5)) } });
      break; }
    case 13: { // Belgrade: people with the famous signs
      for (let i = 0; i < 5; i++) {
        const x = -4.4 + i * 2.2, z = (i % 2) * 1.2, hasSign = i % 2 === 0;
        front(out, cam, W(420 + i, { jacket: ["#b23a3a", "#3a5ea8", "#e8c45a", "#4a8a5a", "#8a5a9a"][i], pants: ["#2a3444", "#3b4a6a", "#1d1d24", "#5a4a3a", "#2a3444"][i], boots: "#22242e", hat: "hair", skin: SK[(i * 2 + 4) % SK.length], hair: HAIRS[i % HAIRS.length] }, "bg" + i), S0("press", [x, 0, z]), hasSign ? { mode: "stand", expr: i === 2 ? "laugh" : "grin", arms: { kind: "up", k: 0.15 } } : { mode: "stand", expr: "laugh" });
        if (hasSign) card(out, "sign" + i, signTex, 1024, 512, S0("press", [x, 2.65, z + 0.05]), 1.9, 0.95, 0.03 * Math.sin(t * 2 + i), false);
      }
      front(out, cam, W(426, { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#3a5ea8", hair: "#3a2a20", build: "kid", skin: SK[2] } as never, "bgKid"), S0("press", [-3.3, 0, 2.0]), { mode: "stand", expr: "grin", wave: 0.6 });
      break;
    }
    case 14: { // the end of the war: a quiet candle vigil, heads bowed. A mix of people: a mother and her child,
      // an old man with a grey moustache, a young woman in a dress, a man in a beret
      const P14: [string, Record<string, unknown>, number, number][] = [
        ["vgOld", { jacket: "#3a3f52", pants: "#2a2d35", boots: "#22242e", hat: "bald", hair: "#d9d6cf", moustache: "#d9d6cf", skin: SK[1] }, -3.2, -0.6],
        ["vgMum", { jacket: "#6a3a5a", pants: "#2a2d35", boots: "#22242e", hat: "hair", hair: "#3a2a20", dress: "#6a3a5a", skin: SK[3] }, -1.0, -1.4],
        ["vgKid", { jacket: "#e8c45a", pants: "#3b4a6a", boots: "#f4f1ea", hat: "beanie", hair: "#3a2a20", cap: "#c0353a", build: "kid", skin: SK[3] }, 0.1, -0.5],
        ["vgBeret", { jacket: "#2a3444", pants: "#1d1d24", boots: "#22242e", hat: "beret", hair: "#5a3b2a", beard: "#5a3b2a", skin: SK[2] }, 2.0, -1.2],
        ["vgGirl", { jacket: "#4a8a5a", pants: "#2a2d35", boots: "#5a3b2a", hat: "hair", hair: "#c8803a", scarf: "#f2f2f0", skin: SK[0] }, 3.6, -0.4],
      ];
      P14.forEach(([k, o, x, z], i) => front(out, cam, W(430 + i, o as never, k), S0("press", [x, 0, z]), { mode: "stand", expr: k === "vgKid" ? "nervous" : "sad", headTilt: k === "vgKid" ? -4 : 8 }));
      break;
    }
    case 15: { // years later: the two men meet at the wreck
      front(out, cam, W(400, { ...DANI, hat: "hair", hair: "#d9d6cf", moustache: "#d9d6cf", jacket: "#3a3f52", pants: "#2a2d35" }, "daniOld"), S0("clinic", [-1.0, 0, 5.0]), { mode: "stand", expr: "smile", wave: t > 81.0 ? 0.6 : undefined });
      front(out, cam, W(410, { ...ZELKO, jacket: "#6a5a4a", pants: "#2a2d35", hair: "#d9d6cf", scarf: undefined }, "zelkoOld"), S0("clinic", [1.0, 0, 5.4]), { mode: "stand", expr: "laugh", wave: t > 81.0 ? -0.6 : undefined });
      break;
    }
    case 6: case 7: break; // (no wave graphics: clean sky)
  }
  return out;
};
export { tickTex };
export type { ArmPose };
