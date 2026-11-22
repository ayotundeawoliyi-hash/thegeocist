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
import { FPS, SHOTS, V3, smooth, clamp01, EV, ballAt, placeOff, BOOTH, STAND, standY, PITCH, PlaceName } from "./story";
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
const SKINS = ["#ffe2c2", "#f5c9a0", "#ecd0b6", "#ffd8b8", "#c99067"];
const HAIRS = ["#e8c36a", "#8a5a3c", "#c98a3a", "#5a3b2a", "#2a201a", "#d9b25a"];
type Kit = { jersey: string; shorts: string; socks: string; trim?: string; boots?: string };
const KITS: Record<string, Kit> = {
  ISL: { jersey: "#2f62c9", shorts: "#2f62c9", socks: "#2f62c9", trim: "#e03a3e", boots: "#f4f1ea" },
  ENG: { jersey: "#f6f6f2", shorts: "#1f2a55", socks: "#f6f6f2", trim: "#1f2a55", boots: "#d8343b" },
  POR: { jersey: "#a3202f", shorts: "#2c7a3a", socks: "#a3202f", trim: "#2c7a3a", boots: "#f2c230" },
  HUN: { jersey: "#f6f6f2", shorts: "#2f8a4f", socks: "#f6f6f2", trim: "#c8323a", boots: "#22242e" },
  AUT: { jersey: "#d42f2f", shorts: "#f6f6f2", socks: "#d42f2f", trim: "#f6f6f2", boots: "#22242e" },
  FRA: { jersey: "#1d2d6b", shorts: "#f6f6f2", socks: "#d8343b", trim: "#d8343b", boots: "#f4f1ea" },
};
const player = (team: string, v: number): Outfit => {
  const k = KITS[team];
  const o: Outfit = { jacket: k.jersey, pants: k.shorts, boots: k.boots ?? "#22242e", shorts: k.shorts, socks: k.socks, trim: k.trim,
    skin: SKINS[v % (team === "FRA" || team === "ENG" ? 5 : 4)], hat: "hair", hair: HAIRS[(v * 3 + (team === "ISL" ? 0 : 2)) % HAIRS.length] };
  if (team === "ISL" && v % 3 !== 1) o.beard = o.hair;
  if (team !== "ISL" && v % 4 === 2) o.beard = o.hair;
  return o;
};
const keeper = (jersey: string, gloves: string, v: number): Outfit => ({ ...player("ISL", v), jacket: jersey, shorts: "#22242e", pants: "#22242e", socks: jersey, trim: "#22242e", gloves, beard: "#c98a3a", hair: "#e8c36a" });
const GK_ISL = keeper("#a6d23a", "#f4f1ea", 0);
const GK_DIR: Outfit = { ...GK_ISL, hat: "beret", cap: "#22242e" };
const GK_ENG: Outfit = { ...player("ENG", 3), jacket: "#7b5ac9", shorts: "#7b5ac9", socks: "#7b5ac9", trim: "#f2c230", gloves: "#f2c230" };
const GK_AUT: Outfit = { ...player("AUT", 1), jacket: "#f08a2c", shorts: "#22242e", socks: "#f08a2c", trim: "#22242e", gloves: "#f4f1ea" };
const COCOACH: Outfit = { jacket: "#24407e", pants: "#24407e", boots: "#f4f1ea", hat: "hair", hair: "#8a5a3c", beard: "#8a5a3c", skin: SKINS[0] };
const DENTIST: Outfit = { ...COCOACH, jacket: "#f7f7f4", coat: true, hat: "headmirror" };
const HEADCOACH: Outfit = { jacket: "#24407e", pants: "#24407e", boots: "#22242e", hat: "bald", hair: "#e6e2da", glasses: "round", build: "stout", skin: SKINS[3] };
const COMMENTATOR: Outfit = { jacket: "#3a3d55", pants: "#2a2d40", boots: "#22242e", tie: "#d8343b", hat: "headset", hair: "#3a2a20", beard: "#3a2a20", skin: SKINS[1] };
const MANAGER: Outfit = { jacket: "#4a4f5e", pants: "#3a3d47", boots: "#22242e", tie: "#1f2a55", hat: "bald", hair: "#e6e2da", glasses: "round", build: "stout", skin: SKINS[3] };
const SINGERS: Outfit[] = [
  { jacket: "#c03cd4", pants: "#3b3f52", boots: "#f2c230", dress: "#c03cd4", hat: "hair", hair: "#e8c36a", skin: SKINS[0] },
  { jacket: "#e8c45a", pants: "#e8c45a", boots: "#22242e", hat: "hair", hair: "#2a201a", skin: SKINS[1], chain: true },
  { jacket: "#3fb8d6", pants: "#3b3f52", boots: "#f4f1ea", dress: "#3fb8d6", hat: "hair", hair: "#8a5a3c", skin: SKINS[2] },
];
const PATIENTS: Outfit[] = [
  { jacket: "#f2c230", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a", skin: SKINS[1] },
  { jacket: "#c8463c", pants: "#3b3f52", boots: "#5a3b2a", hat: "bald", hair: "#c9c4bd", skin: SKINS[0], moustache: "#c9c4bd" },
];
const SWEATERS = ["#8a8f99", "#c9b79c", "#6a5a4e", "#e8e1d2", "#3e4a5e", "#9a6a4a"];
const villager = (v: number): Outfit => {
  const k = v % 9;
  if (k === 2) return { jacket: "#f2c230", pants: "#3b3f52", boots: "#22242e", hat: "beanie", cap: "#1f2a55", skin: SKINS[v % 4], beard: "#c9c4bd" }; // fisherman
  if (k === 5) return { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", dress: "#5a6aa8", hat: "hair", hair: "#e6e2da", skin: SKINS[0], yoke: "#3e4a5e" }; // grandma
  if (k === 7) return { ...KID, jacket: "#2f62c9", shorts: "#2f62c9", socks: "#2f62c9", trim: "#e03a3e", hat: "hair", hair: HAIRS[v % 6], build: "kid" };
  const sw = SWEATERS[v % SWEATERS.length], yoke = sw === "#e8e1d2" ? "#3e4a5e" : "#e8e1d2";
  const o: Outfit = { jacket: sw, pants: ["#3b3f52", "#5a4a3e", "#2f3a52"][v % 3], boots: "#4a3426", yoke, skin: SKINS[v % 5], hat: v % 4 === 1 ? "beanie" : "hair", hair: HAIRS[(v * 7) % 6], cap: ["#d8343b", "#2f62c9", "#2f8a4f"][v % 3] };
  if (v % 5 === 0) o.beard = o.hair;
  if (v % 6 === 3) o.scarf = "#2f62c9";
  return o;
};
const fan = (v: number, team: "ISL" | "ENG" | "MIX"): Outfit => {
  const top = team === "ISL" ? "#2f62c9" : team === "ENG" ? "#f6f6f2" : ["#3f6fb5", "#d23b3b", "#2f8a4f", "#f2c230", "#7b5ac9", "#f08a2c"][v % 6];
  const o: Outfit = { jacket: top, pants: "#3b3f52", boots: "#22242e", skin: SKINS[v % 5], hat: "hair", hair: HAIRS[(v * 5) % 6], trim: team === "ISL" ? "#e03a3e" : undefined };
  if (team === "ISL") { if (v % 3 === 0) o.hat = "viking"; else if (v % 3 === 1) o.scarf = "#e03a3e"; if (v % 2 === 0) o.beard = o.hair; }
  if (team === "MIX" && v % 4 === 1) o.hat = "beanie", o.cap = "#d23b3b";
  return o;
};
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });

// ---------------- motion helpers ----------------
let T = 0;
/** celebration jump: height (m), tuck 0..1 and an arm swing, each player on his own phase */
const hop = (t: number, i: number, rate = 1.7, hgt = 0.32) => {
  const ph = (t * rate + hh(i, 21)) % 1, s = Math.sin(Math.PI * ph);
  return { y: hgt * s, tuck: q(0.6 * s, 10), k: q(0.5 + 0.5 * Math.cos(2 * Math.PI * ph), 10) };
};
const after = (t: number, t0: number) => t >= t0 - LEAD;
const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

/** confetti falling inside a box around c (radius r, from height top), from t0 */
const confetti = (out: Stage, cam: CamInfo, c: V3, r: number, top: number, n: number, t: number, t0: number, size = 0.07) => {
  if (t < t0) return;
  const cols = ["#2f62c9", "#e03a3e", "#f4f1ea", "#f2c230", "#2f62c9"];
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
const notes = (out: Stage, at: V3, t: number, i: number, rt: THREE.Vector3) => {
  for (let n = 0; n < 3; n++) {
    const age = ((t + n * 0.55 + hh(i, 5)) % 1.65) / 1.65, pop = Math.min(1, age * 7) * (age > 0.82 ? (1 - age) / 0.18 : 1);
    if (pop <= 0.02) continue;
    const kind = (n + i) % 2, sd = 0.25 + 0.4 * age;
    out.fx.push({ key: `note${kind}`, cw: 220, ch: 260, draw: (p) => fxNote(p, kind, ["#f2c230", "#ff8ad8", "#7fd6ff"][(n + i) % 3]), x: at[0] + rt.x * sd, y: at[1] + 0.9 * age, z: at[2] + rt.z * sd,
      w: 0.24 * pop, h: 0.28 * pop, rot: 0.3 * Math.sin(age * 6 + n) });
  }
};

// ---------------- per shot ----------------
const S0 = (pl: PlaceName, v: V3) => placeOff(pl, v);
/** everything with a face in shot `id` at time t */
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; T = t; SUN.copy(cam.sun).normalize();
  GROUND = 0;
  switch (id) {
    case 1: {
      front(out, cam, W(1, player("ENG", 1), "e1"), [2.1, 0, 41.7], { mode: "sit", expr: "sad", headTilt: 8 });
      front(out, cam, W(2, player("ENG", 2), "e2"), [5.6, 0, 44.6], { mode: "stand", expr: "sad", arms: { kind: "shrug", k: 0.3 } });
      const hp = hop(t, 9, 1.4, 0.16);
      front(out, cam, W(9, DENTIST, "dent"), [-1.0, hp.y, 45.6], { mode: "stand", expr: t > 2.45 ? "laugh" : "grin", prop: "brush", tuck: hp.tuck * 0.5 });
      for (let i = 0; i < 6; i++) {
        const h = hop(t, i + 20);
        front(out, cam, W(20 + i, player("ISL", i), `i${i}`), [-4.6 + i * 1.75 + (i % 2) * 0.3, h.y, 47.8 + (i % 2) * 1.3], { mode: "stand", expr: i % 2 ? "laugh" : "relief_open", arms: { kind: "up", k: h.k }, tuck: h.tuck });
      }
      confetti(out, cam, [0, 0, 46], 6, 5, 70, t, 0);
      break;
    }
    case 2: case 3: {
      const V = (v: V3) => S0("village", v);
      const shock = id === 3 && after(t, EV.cityRise[0] + 0.3);
      for (let i = 0; i < 38; i++) {
        const a = hh(i, 1) * Math.PI * 2, r = 1.2 + Math.sqrt(hh(i, 2)) * 8.5, x = Math.sin(a) * r, z = Math.cos(a) * r * 0.8;
        const waving = id === 2 && after(t, EV.pop330);
        const k = q(Math.sin(t * 9 + i * 1.3), 20);
        front(out, cam, W(100 + i, villager(i), `v${i}`), V([x, 0, z]),
          { mode: "stand", expr: shock ? (i % 2 ? "shock" : "nervous") : waving ? (i % 3 ? "grin" : "laugh") : (["smile", "smile_closed", "grin"] as Expr[])[i % 3],
            wave: waving && i % 3 !== 1 ? k : undefined, arms: waving && i % 3 === 1 ? { kind: "up", k: 0.5 + 0.5 * k } : undefined,
            look: shock ? 0 : 0, headTilt: shock ? -6 : 0 }, { scale: villager(i).build === "kid" ? 0.72 : 1 });
      }
      for (let i = 0; i < 7; i++) {
        const a = hh(i, 8) * Math.PI * 2, r = 9.5 + hh(i, 9) * 3;
        baa(out, cam, i, V([Math.sin(a) * r, 0, Math.cos(a) * r]), [Math.cos(a), -Math.sin(a)]);
      }
      break;
    }
    case 4: {
      const fly = after(t, EV.smallest);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + 0.3, r = i === 0 ? 0 : 1.3 + (i % 3) * 0.6, h = hop(t, i + 40, 1.8, 0.35);
        front(out, cam, W(40 + i, player("ISL", i), `i${i}`), [Math.sin(a) * r, h.y, Math.cos(a) * r * 0.7], { mode: "stand", expr: i % 3 ? "laugh" : "relief_open", arms: { kind: i % 4 === 3 ? "fists" : "up", k: h.k }, tuck: h.tuck });
      }
      if (!fly || t < EV.smallest + 1.2) confetti(out, cam, [0, 0, 0], 5, 5, 90, t, 9.2, fly ? 0.12 : 0.07);
      break;
    }
    case 5: {
      const mirror = after(t, EV.partTime);
      front(out, cam, W(60, HEADCOACH, "head"), [-37.1, 0, -3.3], { mode: "stand", expr: "neutral", prop: "clipboard", facing: 1 });
      front(out, cam, W(61, COCOACH, "co"), [-37.0, 0, -1.3], { mode: "stand", expr: mirror ? "grin" : "smile", prop: mirror ? "mirror" : null, facing: -1 });
      if (mirror) sparkle(out, [-36.6, 2.05, -0.95], t, EV.partTime + 0.05, 0.5, 0.5);
      for (let i = 0; i < 3; i++) front(out, cam, W(62 + i, player("ISL", 5 + i), `i${5 + i}`), [-31 + i * 1.6, 0, 6 + i * 2.5], { mode: "stand", expr: "neutral" }); // players warming up behind
      break;
    }
    case 6: case 24: {
      const C = (v: V3) => S0("clinic", v), last = id === 24;
      const wink = last && after(t, EV.backToWork);
      front(out, cam, W(70, PATIENTS[last ? 1 : 0], last ? "pat2" : "pat1"), C([0.02, 0.47, -0.5]), { mode: "sit", expr: "aah", look: 1 }, { blob: false });
      front(out, cam, W(71, DENTIST, "dent"), C([0.6, 0, -0.15]), { mode: "stand", expr: wink ? "wink" : "smile", prop: wink ? "thumb" : "drill", facing: -1 });
      if (!last && after(t, EV.fixing)) for (let k = 0; k < 3; k++) burst(out, C([0.12, 1.32, -0.25]), t, EV.fixing + k * 0.33, 0.22, 0.32, "#fff6c0");
      if (wink) { sparkle(out, C([0.62, 1.86, 0.05]), t, EV.backToWork + 0.05, 0.6, 0.4); sparkle(out, C([-1.05, 1.75, -3.1]), t, EV.backToWork + 0.25, 0.6, 0.3); }
      if (!last && t > 17.3) out.fx.push({ key: "tooth", cw: 300, ch: 300, draw: fxTooth, x: C([-0.45, 1.85, -0.3])[0], y: 1.85 + 0.03 * Math.sin(t * 5), z: C([-0.45, 1.85, -0.3])[2], w: 0.32 * Math.min(1, (t - 17.3) * 5), h: 0.32 * Math.min(1, (t - 17.3) * 5), rot: 0.15 * Math.sin(t * 3) });
      break;
    }
    case 7: {
      if (t < EV.director) {
        const u = ramp(t, EV.save - 0.3, EV.save), land = ramp(t, EV.save + 0.1, EV.save + 0.4);
        front(out, cam, W(80, GK_ISL, "gk"), [-0.3 - 0.4 * u, 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.2)) * (1 - land), -51.3],
          { mode: u > 0.05 ? "fall" : "stand", expr: u > 0.05 ? "stern" : "neutral", arms: u > 0.05 ? { kind: "up", k: 0.2 } : undefined }, { roll: 1.15 * u * (1 - 0.3 * land) });
      } else {
        front(out, cam, W(80, GK_DIR, "gkdir"), [-5.6, 0.36, -50.55], { mode: "sit", expr: "cool", prop: "megaphone", facing: 1 }, { blob: false });
        sparkle(out, [-5.0, 1.75, -50.3], t, EV.director + 0.05, 0.5, 0.4);
      }
      break;
    }
    case 8: {
      const G = (v: V3) => S0("stage", v);
      SINGERS.forEach((o, i) => {
        const sw = Math.sin(t * 3.2 + i * 1.7), pos: V3 = G([[-1.4, 1.35, 0][i], 1.0, [-3.0, -3.3, -4.6][i]]);
        front(out, cam, W(90 + i, o, `sing${i}`), pos, { mode: "stand", expr: i === 1 ? "laugh" : "relief_open", arms: { kind: "up", k: q(0.5 + 0.4 * sw, 10) }, tilt: q(4 * sw, 4) });
        notes(out, [pos[0], pos[1] + 1.8, pos[2]], t, i, cam.right);
      });
      side(out, cam, W(80, GK_DIR, "gkdir"), G([4.05, 0, 2.08]), [-0.52, -0.85], { mode: "push", pose: 0.75, expr: "smile" });
      if (after(t, EV.eurovision)) for (let k = 0; k < 4; k++) sparkle(out, G([[-3, 2.5, -1, 1.5][k], [3.2, 4.0, 5.2, 2.6][k], -4]), t, EV.eurovision + k * 0.18, 0.5, 0.6, "#ffd0ff");
      break;
    }
    case 9: {
      for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
        const d = 0.55 + row * 0.86, x = PITCH.hw + STAND.gap + d, z = -3.3 + i * 1.05 + (row % 2) * 0.5, k = row * 7 + i;
        const yawn = k % 5 === 2, shrug = k % 4 === 1;
        front(out, cam, W(120 + k, fan(k, "MIX"), `m${k}`), [x, standY(d) - 0.12, z],
          { mode: "sit", expr: yawn && t > 24.5 ? "yawn" : k % 3 ? "bored" : "neutral", arms: shrug ? { kind: "shrug", k: q(ramp(t, 24.4 + hh(k) * 0.4, 24.9 + hh(k) * 0.4), 10) } : k % 3 === 0 ? { kind: "cross", k: 0 } : undefined }, { blob: false });
      }
      break;
    }
    case 10: case 11: case 12: case 16: {
      if (id === 11 && t >= 32.05) {
        const shot = t >= 32.15, scored = after(t, EV.winner + 0.15);
        front(out, cam, W(140, player("ISL", 3), "i3"), [1.6, 0, 43.4], { mode: "stand", back: !scored, expr: scored ? "laugh" : "stern", arms: scored ? { kind: "up", k: q(0.6 + 0.3 * Math.sin(t * 8), 10) } : shot ? { kind: "shrug", k: 0.2 } : undefined });
        const u = ramp(t, 32.2, 32.4);
        front(out, cam, W(141, GK_AUT, "gkaut"), [0.4 - 0.6 * u, 0.4 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (1 - ramp(t, 32.5, 32.8)), 51.6], { mode: u > 0.05 ? "fall" : "stand", expr: u > 0.3 ? "shock" : "stern" }, { roll: -1.2 * u });
        for (let i = 0; i < 3; i++) {
          const g = ramp(t, 32.7 + i * 0.12, 33.6);
          front(out, cam, W(142 + i, player("ISL", 6 + i), `i${6 + i}`), [-3.4 + i * 3.4 + (1.6 - (-3.4 + i * 3.4)) * 0.5 * g, hop(t, i).y * g, 46.5 - 2.0 * g], { mode: "march", phase: q((t * 2.2 + i * 0.3) % 1, 30), expr: "laugh", arms: { kind: "up", k: 0.7 } });
        }
        confetti(out, cam, [0.5, 0, 45], 5, 4, 40, t, EV.winner + 0.25);
        break;
      }
      // the handshake / celebration under the scoreboard
      const opp = id === 10 ? (t < EV.hungary ? "POR" : "HUN") : id === 16 ? "ENG" : "AUT";
      const oneAll = id === 10 && (after(t, EV.oneAll1) && t < EV.hungary || after(t, EV.oneAll2));
      const party = id === 12 || (id === 16 && after(t, EV.twoOne));
      if (id === 16 && t < 44.25) {
        // the second goal: shooter side-on, England keeper diving
        const kp = ramp(t, 43.42, 43.58);
        side(out, cam, W(150, player("ISL", 4), "i4"), [-7.8, 0, 41.0], [0.47, 0.88], t < 43.42 ? { mode: "run", phase: q((t * 2.6) % 1, 30), expr: "stern" } : { mode: "kick", pose: q(kp, 20), expr: "stern" });
        const u = ramp(t, 43.62, 43.85);
        front(out, cam, W(151, GK_ENG, "gkeng"), [0.6 + 1.0 * u, 0.4 * Math.sin(Math.PI * Math.min(1, u)) , 51.7], { mode: u > 0.05 ? "fall" : "stand", expr: u > 0.3 ? "shock" : "stern" }, { roll: -1.1 * u });
        front(out, cam, W(152, player("ENG", 4), "e4"), [-3.6, 0, 46.8], { mode: "stand", expr: after(t, EV.iceGoal2) ? "shock" : "stern" });
        front(out, cam, W(153, player("ENG", 5), "e5"), [-0.8, 0, 48.6], { mode: "stand", expr: after(t, EV.iceGoal2) ? "shock" : "stern" });
        break;
      }
      const ice = player("ISL", id === 16 ? 4 : 2), other = player(opp, 1);
      if (party) {
        for (let i = 0; i < 8; i++) {
          const h = hop(t, i + 60, 1.9, id === 12 && after(t, EV.through) ? 0.45 : 0.3);
          front(out, cam, W(160 + i, player("ISL", i), `i${i}`), [-4.2 + i * 1.2 + (i % 2) * 0.35, h.y, 46.6 + (i % 3) * 0.9], { mode: "stand", expr: i % 2 ? "laugh" : "relief_open", arms: { kind: i % 3 === 2 ? "fists" : "up", k: h.k }, tuck: h.tuck });
        }
        confetti(out, cam, [0, 0, 47], 5.5, 5, 80, t, id === 12 ? 34.0 : EV.twoOne);
      } else {
        const sh = oneAll ? q(ramp(t, (t < EV.hungary ? EV.oneAll1 : EV.oneAll2) - 0.1, (t < EV.hungary ? EV.oneAll1 : EV.oneAll2) + 0.2), 10) : 0;
        const nervous = id === 11;
        front(out, cam, W(170, ice, "iA"), [-0.8, 0, 46.6], { mode: "stand", expr: nervous ? "nervous" : oneAll ? "smile" : "neutral", arms: oneAll ? { kind: "shrug", k: sh } : undefined, facing: 1 });
        front(out, cam, W(171, other, `o${opp}`), [0.8, 0, 46.8], { mode: "stand", expr: nervous ? "nervous" : oneAll ? "smile_closed" : "neutral", arms: oneAll ? { kind: "shrug", k: sh } : undefined, facing: -1 });
      }
      break;
    }
    case 13: {
      const money = after(t, EV.millionaire), stars = after(t, EV.superstars);
      for (let i = 0; i < 5; i++) {
        const z = 2.6 - 0.55 * (t - 36.4) + (i % 2) * 0.8, x = -3.0 + i * 1.5, o: Outfit = { ...player("ENG", i), glasses: "sun", chain: i % 2 === 0 };
        front(out, cam, W(180 + i, o, `es${i}`), [x, 0, z], { mode: "stroll", phase: q(((t * 1.1) + i * 0.27) % 1, 60), expr: i === 2 ? "smile" : "cool" });
        if (stars) for (let k = 0; k < 2; k++) sparkle(out, [x + (k ? 0.45 : -0.4), 1.9 + k * 0.3, z - 0.2], t, EV.superstars + i * 0.08 + k * 0.2, 0.55, 0.42);
      }
      if (money) for (let i = 0; i < 34; i++) {
        const per = 2.4, age = ((t - EV.millionaire) + hh(i, 2) * per) % per, u = age / per;
        if (t - EV.millionaire < hh(i, 2) * 0.6) continue;
        const x = (hh(i, 3) - 0.5) * 9 + 0.4 * Math.sin(t * 2 + i), z = 2 + hh(i, 4) * 5, y = 4.2 * (1 - u);
        out.fx.push({ key: "money", cw: 256, ch: 128, draw: fxMoney, x, y, z, w: 0.34, h: 0.17, rot: Math.sin(t * 3 + i) * 0.8 });
      }
      break;
    }
    case 14: {
      // penalty: run-up, strike, the keeper goes the wrong way
      if (t < EV.engGoal + 0.03) {
        const runU = ramp(t, 38.9, 39.42), kp = ramp(t, 39.42, 39.6);
        void kp;
        front(out, cam, W(190, player("ENG", 6), "e6"), [0.35, 0, -37.6 - 3.4 * runU], { mode: t < 39.42 ? "march" : "stand", phase: q((t * 2.8) % 1, 30), back: true, arms: t >= 39.42 ? { kind: "shrug", k: 0.3 } : undefined });
      }
      const u = ramp(t, 39.5, 39.75);
      front(out, cam, W(191, GK_ISL, "gk"), [0.0 + 0.6 * u, 0.45 * Math.sin(Math.PI * Math.min(1, u)) * (1 - ramp(t, 39.8, 40.1)) + 0.22 * ramp(t, 39.8, 40.1), -51.8], { mode: u > 0.05 ? "fall" : "stand", expr: after(t, 39.9) ? "sad" : "stern" }, { roll: -1.2 * u });
      if (after(t, 40.3)) front(out, cam, W(192, player("ENG", 7), "e7"), [-5.2, 0, -46.0], { mode: "stand", expr: "laugh", arms: { kind: "fists", k: q(0.5 + 0.5 * Math.sin(t * 9), 10) } });
      break;
    }
    case 15: {
      const kp = ramp(t, 41.18, 41.34);
      side(out, cam, W(200, player("ISL", 0), "i0"), [2.4, 0, 46.3], [-0.2, 1], t < 41.18 ? { mode: "run", phase: q((t * 2.6) % 1, 30), expr: "stern" } : after(t, 41.9) ? { mode: "stand", expr: "laugh" } : { mode: "kick", pose: q(kp, 20), expr: "stern" });
      const u = ramp(t, 41.45, 41.7);
      front(out, cam, W(201, GK_ENG, "gkeng"), [1.6 - 1.4 * u, 0.4 * Math.sin(Math.PI * Math.min(1, u)), 51.8], { mode: u > 0.05 ? "fall" : "stand", expr: u > 0.4 ? "shock" : "stern" }, { roll: 1.1 * u });
      front(out, cam, W(202, player("ENG", 3), "e3"), [-1.4, 0, 49.0], { mode: "stand", expr: after(t, EV.iceGoal1) ? "shock" : "stern" });
      if (after(t, 42.1)) for (let i = 0; i < 3; i++) {
        const g = ramp(t, 42.1 + i * 0.1, 42.9);
        front(out, cam, W(203 + i, player("ISL", 3 + i), `i${3 + i}`), [5.5 - 1.2 * i - 2 * g, hop(t, i).y * g, 42 + 2.4 * g], { mode: "march", phase: q((t * 2.2 + i * 0.3) % 1, 30), expr: "laugh", arms: { kind: "up", k: 0.6 } });
      }
      break;
    }
    case 17: {
      const [bx, by] = BOOTH, mind = after(t, EV.lostMind), home = after(t, EV.neverHome);
      const h = mind ? hop(t, 3, 2.2, home ? 0.18 : 0.3) : { y: 0, tuck: 0, k: 0 };
      const pump = q(0.5 + 0.5 * Math.sin(t * 10), 10);
      front(out, cam, W(210, COMMENTATOR, "com"), [bx + 0.2, by + h.y, 0], { mode: "stand", expr: mind ? "yell" : "laugh", arms: mind ? { kind: "up", k: home ? 1 : h.k } : { kind: "fists", k: pump }, tuck: h.tuck * 0.5 }, { blob: false });
      if (mind) for (let i = 0; i < 7; i++) { // papers fly off the desk
        const u = clamp01((t - EV.lostMind - i * 0.06) / 1.6);
        if (u <= 0 || u >= 1) continue;
        out.fx.push({ key: "sheet", cw: 160, ch: 200, draw: fxSheet, x: bx + 1.4 + 0.3 * u, y: by + 1.2 + 2.4 * u - 2.6 * u * u + 0.2 * i * u, z: -2.4 + i * 0.8 + 0.6 * Math.sin(u * 5 + i), w: 0.26, h: 0.32, rot: u * 8 + i });
      }
      if (home) {
        const u = (t - EV.neverHome) * 2.4 % 1;
        out.fx.push({ key: `shout${q(u, 12)}`, cw: 512, ch: 512, draw: (p) => fxShout(p, q(u, 12) * 6), x: bx + 0.35, y: by + 1.3 + h.y, z: 0.02, w: 2.3, h: 2.3 });
      }
      break;
    }
    case 18: {
      const V = (v: V3) => S0("village", v), cheer = after(t, 52.9);
      for (let i = 0; i < 44; i++) {
        const row = Math.floor(i / 9), x = -6.4 + (i % 9) * 1.55 + (row % 2) * 0.7 + (hh(i) - 0.5) * 0.5, z = -7.5 + row * 1.6 + (hh(i, 2) - 0.5) * 0.6;
        const o = villager(i + 3), h = cheer && i % 2 ? hop(t, i, 1.6, 0.15) : { y: 0, tuck: 0, k: 0.5 };
        front(out, cam, W(220 + i, o, `v${i + 3}`), V([x, h.y, z]), { mode: "stand", back: true, arms: cheer && i % 3 !== 2 ? { kind: "up", k: h.k } : undefined }, { scale: o.build === "kid" ? 0.72 : 1 });
      }
      for (let i = 0; i < 4; i++) baa(out, cam, i, V([-8 + i * 5.4, 0, 2.2 + (i % 2) * 1.4]), [i % 2 ? 1 : -1, -0.2]);
      break;
    }
    case 19: {
      const up = after(t, EV.clapUp);
      const ck = () => {
        if (!up) return 0;
        const d = t - EV.huh;
        return d < -0.12 ? 0 : d < 0 ? (d + 0.12) / 0.12 : d < 0.12 ? 1 : Math.max(0, 1 - (d - 0.12) / 0.35);
      };
      for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
        const d = 0.5 + row * 0.86, z = PITCH.hl + STAND.gap + d, x = -4.4 + i * 1.1 + (row % 2) * 0.55, k = row * 9 + i;
        const rise = q(ramp(t, EV.clapUp - 0.1 + hh(k) * 0.25, EV.clapUp + 0.5 + hh(k) * 0.25), 10);
        const shout = after(t, EV.huh) && t < EV.huh + 0.45;
        front(out, cam, W(270 + k, fan(k, "ISL"), `f${k}`), [x, standY(d), z],
          { mode: "stand", expr: shout ? "yell" : up ? "stern" : "smile", arms: up ? { kind: rise < 1 ? "up" : "clap", k: rise < 1 ? 0.3 * rise : q(ck(), 10) } : undefined }, { blob: false });
      }
      if (after(t, EV.huh)) for (let k = 0; k < 5; k++) burst(out, [-3.6 + k * 1.8, 4.6 + (k % 2) * 0.8, 62.2 + (k % 2) * 0.9], t, EV.huh, 0.28, 0.9, "#ffffff");
      break;
    }
    case 20: {
      const P = (v: V3) => S0("press", v), stood = after(t, EV.resigned), walk = clamp01((t - EV.resigned - 0.5) / 1.6);
      if (walk <= 0) front(out, cam, W(230, MANAGER, "mgr"), P([0, stood ? 0 : -0.15, -1.3]), { mode: "stand", expr: "sad", headTilt: stood ? 6 : 3 }, { blob: false });
      else side(out, cam, W(230, MANAGER, "mgr"), P([0.9 * walk * 2.2, 0, -1.3]), [1, 0], { mode: "march", phase: q((t * 1.6) % 1, 30), expr: "sad", stride: 0.6 }, { blob: false });
      for (const tf of [57.85, 58.3, 58.55, 59.05, 59.4]) burst(out, P([((tf * 13) % 3) - 1.5, 1.4 + ((tf * 7) % 1) * 0.6, 1.6]), t, tf, 0.16, 0.7, "#ffffff");
      break;
    }
    case 22: {
      for (let i = 0; i < 6; i++) {
        const o = player("ISL", i), x = -2.6 + i * 1.05, z = -0.4 + (i % 2) * 0.9;
        front(out, cam, W(240 + i, o, `i${i}`), [x, 0, z], { mode: "sit", expr: i % 3 === 1 ? "smile" : "sad", headTilt: (i % 2 ? 1 : -1) * 6 });
      }
      for (let i = 0; i < 5; i++) {
        const h = hop(t, i + 80, 1.7, 0.28);
        front(out, cam, W(250 + i, player("FRA", i), `fr${i}`), [-3.6 + i * 1.9, h.y, -7.5 - (i % 2) * 1.2], { mode: "stand", expr: "laugh", arms: { kind: "up", k: h.k }, tuck: h.tuck });
      }
      break;
    }
    case 23: {
      const V = (v: V3) => S0("village", v), boom = after(t, EV.heroes);
      const crew: Outfit[] = [player("ISL", 0), DENTIST, GK_ISL, player("ISL", 2), player("ISL", 5)];
      crew.forEach((o, i) => {
        const z = 3.2 + 0.65 * (t - 67.2) + (i % 2) * 0.9, x = -2.4 + i * 1.2;
        front(out, cam, W(300 + i, o, `crew${i}`), V([x, 0, z]), { mode: "stroll", phase: q((t * 1.2 + i * 0.3) % 1, 60), expr: i === 1 ? "laugh" : "relief_open", wave: q(Math.sin(t * 8 + i), 20) });
      });
      for (let i = 0; i < 22; i++) {
        const sd = i % 2 ? 1 : -1, x = sd * (3.0 + (i % 4) * 0.75), z = -3 + Math.floor(i / 2) * 0.95, o = villager(i + 11), h = hop(t, i + 90, 1.5, 0.14);
        front(out, cam, W(320 + i, o, `v${i + 11}`), V([x, h.y, z]), { mode: "stand", expr: i % 3 ? "laugh" : "grin", arms: i % 3 === 1 ? { kind: "up", k: h.k } : undefined, wave: i % 3 !== 1 ? q(Math.sin(t * 9 + i), 20) : undefined }, { scale: o.build === "kid" ? 0.72 : 1 });
      }
      for (let i = 0; i < 2; i++) baa(out, cam, i + 4, V([sd2(i) * 3.4, 0, 6.5 + i]), [sd2(i), 0.3]);
      confetti(out, cam, V([0, 0, 1]), 6, 6, boom ? 110 : 50, t, boom ? EV.heroes - 0.2 : 66.9, 0.08);
      break;
    }
  }
  void ballAt;
  return out;
};
const sd2 = (i: number) => (i % 2 ? 1 : -1);
export type { ArmPose };
