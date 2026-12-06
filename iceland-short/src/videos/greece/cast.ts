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
import { fxTrophy, fxOdds, fxTactics } from "./art";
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
  POR: { jersey: "#c8202f", shorts: "#2c7a3a", socks: "#c8202f", trim: "#2c7a3a", boots: "#f2c230" },
  GRE: { jersey: "#f6f6f2", shorts: "#f6f6f2", socks: "#f6f6f2", trim: "#1f5fb8", boots: "#22242e" },
  CZE: { jersey: "#d42f2f", shorts: "#f6f6f2", socks: "#1f3f8a", trim: "#1f3f8a", boots: "#f4f1ea" },
  REF: { jersey: "#22242e", shorts: "#22242e", socks: "#22242e", trim: "#f2c230", boots: "#22242e" },
  HUN: { jersey: "#f6f6f2", shorts: "#2f8a4f", socks: "#f6f6f2", trim: "#c8323a", boots: "#22242e" },
  AUT: { jersey: "#d42f2f", shorts: "#f6f6f2", socks: "#d42f2f", trim: "#f6f6f2", boots: "#22242e" },
  FRA: { jersey: "#1d2d6b", shorts: "#f6f6f2", socks: "#d8343b", trim: "#d8343b", boots: "#f4f1ea" },
};
const player = (team: string, v: number): Outfit => {
  const k = KITS[team];
  const o: Outfit = { jacket: k.jersey, pants: k.shorts, boots: k.boots ?? "#22242e", shorts: k.shorts, socks: k.socks, trim: k.trim,
    skin: SKINS[v % (team === "FRA" || team === "ENG" ? 5 : 4)], hat: "hair", hair: HAIRS[(v * 3 + (team === "ISL" ? 0 : 2)) % HAIRS.length] };
  if (team === "GRE") { o.hair = ["#2a201a", "#3a2a20", "#5a3b2a", "#1d1712"][v % 4]; o.skin = ["#f5c9a0", "#ecd0b6", "#e8b98e", "#ffe2c2"][v % 4]; if (v % 3 === 0) o.beard = o.hair; return o; }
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
const fan = (v: number, team: "ISL" | "ENG" | "MIX" | "POR"): Outfit => {
  if (team === "POR") return { jacket: v % 3 ? "#c8202f" : "#2c7a3a", pants: "#3b3f52", boots: "#22242e", skin: SKINS[v % 5], hat: v % 4 === 1 ? "beanie" : "hair", cap: "#c8202f", hair: HAIRS[(v * 5) % 6], scarf: v % 3 === 2 ? "#2c7a3a" : undefined };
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

// ---------------- Greece roster ----------------
const COACH: Outfit = { jacket: "#1f5fb8", pants: "#1f5fb8", boots: "#22242e", hat: "hair", hair: "#e6e2da", glasses: "round", build: "stout", skin: SKINS[0] };
const BOOKIE: Outfit = { jacket: "#2f8a4f", pants: "#3a3d47", boots: "#22242e", tie: "#c8323a", hat: "bald", hair: "#5a3b2a", moustache: "#3a2a20", build: "stout", skin: SKINS[1] };
const STAR: Outfit = { ...player("POR", 1), hair: "#1d1712", beard: undefined, skin: SKINS[1] };
const GK_GRE: Outfit = { ...player("GRE", 2), jacket: "#2f8a4f", shorts: "#22242e", socks: "#2f8a4f", trim: "#22242e", gloves: "#f4f1ea" };
const GK_OPP: Outfit = { ...player("POR", 3), jacket: "#f08a2c", shorts: "#22242e", socks: "#f08a2c", trim: "#22242e", gloves: "#f4f1ea" };
const REF: Outfit = { ...player("REF", 0), hat: "bald", hair: "#c9c4bd" };
const GR = (i: number) => W(400 + i, player("GRE", i), `g${i}`);
/** a card the character holds up (trophy) or in front of the chest (odds, tactics board): an unlit fx card */
const held = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, h: number, pop = 1) => {
  if (pop <= 0.01) return;
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w: w * pop, h: h * pop });
};
const trophyUp = (out: Stage, x: number, y: number, z: number, t: number, t0: number) =>
  held(out, "trophy", 400, 560, fxTrophy, [x, y + 1.92, z + 0.05], 0.5, 0.7, smooth((t - t0) / 0.25));
/** the celebration at the north end: jumpers, a captain with the trophy (after tTrophy), confetti */
const party = (out: Stage, cam: CamInfo, t: number, tTrophy: number, n = 8, boom = 1) => {
  for (let i = 0; i < n; i++) {
    const h = hop(t, i + 60, 1.8, 0.3 * boom);
    if (i === 3) {
      const up = t >= tTrophy - LEAD;
      front(out, cam, GR(i), [0, up ? 0 : h.y, 46.3], { mode: "stand", expr: "laugh", arms: { kind: "up", k: up ? 0.05 : h.k } });
      if (up) trophyUp(out, 0, 0, 46.3, t, tTrophy);
      continue;
    }
    const xs = [-4.0, -2.8, -1.6, 0, 1.4, 2.6, 3.8, 5.0];
    front(out, cam, GR(i), [xs[i], h.y, 46.9 + (i % 3) * 0.8], { mode: "stand", expr: i % 2 ? "laugh" : "relief_open", arms: { kind: i % 3 === 2 ? "fists" : "up", k: h.k }, tuck: h.tuck });
  }
};
/** a header from a corner: jumper rises at tJump, keeper dives late, celebration after the net */
const headerScene = (out: Stage, cam: CamInfo, t: number, who: Who, tHead: number, keeper: Outfit, tNet: number) => {
  const j = clamp01((t - (tHead - 0.32)) / 0.62), y = 0.75 * Math.sin(Math.PI * j), scored = t > tNet + 0.15;
  front(out, cam, who, [0.55, j > 0 && j < 1 ? y : 0, 46.6], { mode: "stand", expr: scored ? "laugh" : "stern", tuck: q(0.6 * Math.sin(Math.PI * j), 10), arms: scored ? { kind: "up", k: q(0.6 + 0.3 * Math.sin(t * 8), 10) } : { kind: "fists", k: 0.3 } });
  front(out, cam, W(470, player("POR", 4), "pdef"), [1.6, 0.35 * Math.sin(Math.PI * j), 47.4], { mode: "stand", expr: scored ? "shock" : "stern", tuck: q(0.4 * Math.sin(Math.PI * j), 10), arms: { kind: "up", k: 0.2 } });
  const u = ramp(t, tNet - 0.2, tNet + 0.05);
  front(out, cam, W(471, keeper, "gko"), [-0.3 - 0.6 * u, 0.4 * Math.sin(Math.PI * Math.min(1, u)) * (1 - ramp(t, tNet + 0.1, tNet + 0.4)) + 0.2 * ramp(t, tNet + 0.1, tNet + 0.4), 51.7],
    { mode: u > 0.05 ? "fall" : "stand", expr: u > 0.3 ? "shock" : "stern" }, { roll: 1.15 * u });
  if (scored) confetti(out, cam, [0.5, 0, 46], 5, 4, 30, t, tNet + 0.2);
};
/** the Greek wall seen from behind, an attack running at it */
const wallScene = (out: Stage, cam: CamInfo, t: number, attack: string, t0: number, t1: number) => {
  for (let i = 0; i < 4; i++) front(out, cam, GR(i), [[-1.25, 0.05, 1.3, -2.6][i], 0, 46.0 + (i % 2) * 0.35], { mode: "stand", back: true, arms: { kind: "cross", k: 0 } });
  for (let i = 0; i < 5; i++) {
    const u = clamp01((t - t0 - i * 0.12) / (t1 - t0)), z = 29 + 13 * smooth(u) + (i % 2) * 1.2, stop = u >= 1;
    front(out, cam, W(480 + i, i === 2 && attack === "POR" ? STAR : player(attack, i), `${attack}${i}`), [-3.6 + i * 1.8, 0, z],
      { mode: stop ? "stand" : "march", phase: q((t * 2.6 + i * 0.3) % 1, 30), expr: stop ? "nervous" : "stern", arms: stop ? { kind: "shrug", k: 0.5 } : undefined });
  }
};
const S0 = (pl: PlaceName, v: V3) => placeOff(pl, v);
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; T = t; SUN.copy(cam.sun).normalize();
  GROUND = 0;
  switch (id) {
    case 1: party(out, cam, t, EV.champions); confetti(out, cam, [0, 0, 46.5], 6, 5, 80, t, EV.champions - 0.1); if (t > EV.champions) burst(out, [0, 2.9, 46.2], t, EV.champions, 0.3, 1.2); break;
    case 2: for (let i = 0; i < 6; i++) front(out, cam, GR(i), [-3.1 + i * 1.25, 0, 46.5 + (i % 2) * 0.4], { mode: "stand", expr: i % 2 ? "smile_closed" : "stern", arms: { kind: "cross", k: 0 } }); break;
    case 3: for (let i = 0; i < 4; i++) front(out, cam, GR(i), [-2.0 + i * 1.3, 0, 45.6 + (i % 2) * 0.4], { mode: "sit", expr: "sad", headTilt: (i % 2 ? 1 : -1) * (t > EV.neverWon ? 9 : 4) }); break;
    case 4: {
      const P = (v: V3) => S0("press", v), pop = smooth((t - EV.odds + 0.1) / 0.2);
      front(out, cam, W(430, BOOKIE, "bookie"), P([0, 0, -1.3]), { mode: "stand", expr: pop > 0.5 ? "laugh" : "smile", arms: pop > 0.5 ? { kind: "fists", k: q(0.5 + 0.5 * Math.sin(t * 9), 10) } : undefined }, { blob: false });
      held(out, "odds", 600, 360, fxOdds, P([0.05, 0.98, -0.7]), 0.74, 0.44, pop);
      if (pop > 0) sparkle(out, P([0.48, 1.5, -0.7]), t, EV.odds + 0.05, 0.5, 0.35);
      break;
    }
    case 5: {
      const plan = t > 21.15;
      front(out, cam, W(440, COACH, "coach"), [-37.0, 0, -2.6], { mode: "stand", expr: t > 21.9 ? "smile" : "stern", prop: "clipboard", facing: 1 });
      held(out, "tactics", 520, 380, fxTactics, [-36.35, 1.45, -2.05], 0.62, 0.45, smooth((t - 21.15) / 0.25));
      if (plan) sparkle(out, [-36.0, 1.75, -1.9], t, 21.2, 0.5, 0.35);
      for (let i = 0; i < 3; i++) front(out, cam, GR(5 + i), [-31 + i * 1.6, 0, 6 + i * 2.5], { mode: "stand", expr: "neutral" });
      break;
    }
    case 6: {
      const close = smooth((t - EV.defend + 0.1) / 0.35), cool = t > EV.panic - LEAD;
      for (let i = 0; i < 5; i++) {
        const x0 = -4.4 + i * 2.2, x1 = -2.2 + i * 1.1;
        front(out, cam, GR(i), [x0 + (x1 - x0) * close, 0, -44.5 + (i % 2) * 0.25], { mode: "stand", expr: cool ? (i % 2 ? "cool" : "smile_closed") : "stern", arms: close > 0.6 ? { kind: "cross", k: 0 } : undefined });
      }
      break;
    }
    case 7: headerScene(out, cam, t, GR(5), 25.3, GK_OPP, 25.65); break;
    case 8: case 11: case 14: case 16: {
      // under the scoreboard: a Greek player beside the opponents
      const opp = id === 11 ? "FRA" : "POR", won = (id === 8 && t > EV.twoOne - LEAD) || (id === 11 && t > EV.oneNilFra - LEAD);
      const dead = id === 14 && t > EV.again - LEAD;
      front(out, cam, GR(id === 14 ? 2 : 1), [-0.9, won ? hop(t, 3, 1.8, 0.3).y : 0, 45.8], { mode: "stand", expr: won ? "laugh" : dead ? "bored" : "neutral", arms: won ? { kind: "up", k: q(0.5 + 0.4 * Math.sin(t * 7), 10) } : dead ? { kind: "cross", k: 0 } : undefined, facing: 1 });
      front(out, cam, W(450, opp === "POR" ? STAR : player(opp, 1), opp === "POR" ? "star" : "fra1"), [0.8, 0, 46.0], { mode: "stand", expr: won ? "shock" : "cool", facing: -1 });
      if (id === 8 && t > EV.ronaldo - LEAD && t < EV.twoOne) for (let k = 0; k < 2; k++) sparkle(out, [0.8 + (k ? 0.45 : -0.4), 1.9 + k * 0.3, 45.8], t, EV.ronaldo + k * 0.25, 0.55, 0.4);
      if (id === 14) for (let i = 0; i < 2; i++) front(out, cam, W(452 + i, player("POR", 5 + i), `p${5 + i}`), [2.1 + i * 1.2, 0, 46.6 + i * 0.4], { mode: "stand", expr: "cool" });
      if (won) confetti(out, cam, [0, 0, 46], 5, 4, 40, t, id === 8 ? EV.twoOne : EV.oneNilFra);
      break;
    }
    case 9: {
      const ok = t > EV.scored - LEAD;
      for (let i = 0; i < 4; i++) {
        const h = ok ? hop(t, i + 30, 1.8, 0.32) : { y: 0, tuck: 0, k: 0.5 };
        front(out, cam, GR(i + 1), [-1.9 + i * 1.25, h.y, 46.2 + (i % 2) * 0.4], { mode: "stand", expr: ok ? "relief_open" : "nervous", arms: ok ? { kind: "up", k: h.k } : { kind: "cross", k: 0 }, tuck: h.tuck });
      }
      break;
    }
    case 10: {
      const stars = t > EV.stars - LEAD;
      for (let i = 0; i < 4; i++) {
        const z = 2.4 - 0.55 * (t - 35.4) + (i % 2) * 0.8, x = -2.4 + i * 1.6;
        front(out, cam, W(460 + i, player("FRA", i), `fr${i}`), [x, 0, z], { mode: "stroll", phase: q((t * 1.1 + i * 0.27) % 1, 60), expr: "cool", arms: i === 1 ? { kind: "up", k: 0.05 } : undefined });
        if (i === 1) held(out, "trophy", 400, 560, fxTrophy, [x, 1.85, z + 0.05], 0.4, 0.56);
        if (stars && (i === 2 || i === 3)) for (let k = 0; k < 2; k++) sparkle(out, [x + (k ? 0.45 : -0.4), 1.9 + k * 0.3, z - 0.2], t, (i === 2 ? 38.45 : 39.05) + k * 0.2, 0.55, 0.42);
      }
      break;
    }
    case 12: wallScene(out, cam, t, "CZE", 41.8, 44.6); break;
    case 13:
      if (t < EV.extraTime) headerScene(out, cam, t, GR(0), EV.header, GK_OPP, 47.85);
      else for (let i = 0; i < 3; i++) { const h = hop(t, i + 40, 1.8, 0.3); front(out, cam, GR(i), [-1.3 + i * 1.3, h.y, 45.9], { mode: "stand", expr: "laugh", arms: { kind: "up", k: h.k }, tuck: h.tuck }); }
      break;
    case 15:
      for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
        const d = 0.5 + row * 0.86, z = PITCH.hl + STAND.gap + d, x = -4.4 + i * 1.1 + (row % 2) * 0.55, k = row * 9 + i, h = hop(t, k, 1.6, 0.12);
        front(out, cam, W(500 + k, fan(k, "POR"), `pf${k}`), [x, standY(d) + h.y, z], { mode: "stand", expr: k % 3 ? "laugh" : "grin", arms: k % 3 !== 1 ? { kind: "up", k: h.k } : undefined }, { blob: false });
      }
      break;
    case 17: headerScene(out, cam, t, GR(6), 57.75, GK_OPP, EV.finalGoal); break;
    case 18: wallScene(out, cam, t, "POR", 59.3, 61.2); break;
    case 19: {
      const blow = t > EV.whistle - LEAD;
      front(out, cam, W(490, REF, "ref"), [0, 0, -0.2], { mode: "stand", expr: blow ? "whistle" : "neutral", arms: blow ? { kind: "up", k: 0.7 } : undefined });
      if (blow) for (let k = 0; k < 3; k++) sparkle(out, [0.5 - k * 0.5, 2.05 + (k % 2) * 0.25, -0.1], t, EV.whistle + k * 0.12, 0.45, 0.3, "#ffffff");
      break;
    }
    case 20: party(out, cam, t, EV.champs2, 8, t > EV.champs2 ? 1.3 : 1); confetti(out, cam, [0, 0, 46.5], 6, 5, t > EV.champs2 ? 110 : 50, t, 64.6); break;
    case 21: {
      for (let i = 0; i < 7; i++) {
        const x = -2.7 + i * 0.9;
        front(out, cam, GR(i), [x, 0, 46.6 + (i % 2) * 0.15], { mode: "stand", expr: i === 3 ? "laugh" : i % 2 ? "smile_closed" : "relief", arms: { kind: "shrug", k: 0.9 } });
      }
      trophyUp(out, -0.0, 0, 46.55, t, 68.3);
      break;
    }
    case 22: {
      party(out, cam, t, 70.9, 8, 1.2);
      confetti(out, cam, [0, 0, 46.5], 8, 6, 120, t, 71.0, 0.09);
      const cols = ["#ffd84a", "#ff8ad8", "#7fd6ff", "#ffffff", "#9fe870"];
      for (let k = 0; k < 10; k++) burst(out, [-26 + k * 5.5, 30 + (k % 3) * 6, 72 + (k % 2) * 6], t, 71.6 + k * 0.32, 0.6, 9 + (k % 3) * 3, cols[k % 5]);
      break;
    }
  }
  void ballAt; void BOOTH; void sheep;
  return out;
};
const sd2 = (i: number) => (i % 2 ? 1 : -1);
export type { ArmPose };
