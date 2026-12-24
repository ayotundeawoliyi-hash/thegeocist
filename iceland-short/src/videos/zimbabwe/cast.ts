// Our cast as lit flat sprites in the 3D world (template machinery from the bridge short: canvas pool, lit cards,
// contact blobs, blinks), with the roles of the Iceland short: footballers of six teams, the co-coach (tracksuit /
// dentist's coat + head mirror), the head coach, the keeper-director, the commentator, singers, villagers in
// Icelandic sweaters, sheep, fans, the England manager, patients. Effects: confetti, sparkles, banknotes, music notes,
// shout lines, flashes, flying sheets, drill sparks.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, sheep, fxPuff, fxNote, fxBurst, fxContact, fxShadow, fxConfetti, fxSparkle, fxMoney, fxShout, fxSheet, fxTooth,
  Outfit, Expr, FrontOpts, SideOpts, ArmPose, KID,
} from "./toon";
import { FPS, SHOTS, V3, smooth, clamp01, EV, ballAt, placeOff, BOOTH, STAND, standY, PITCH, PlaceName } from "./story";
import { NOINK } from "./ink";
import { fxTrophy, fxOdds, fxTactics, fxUSD, fxZNote, fxBigNote, fxBarrow, fxScale, fxSafe, fxMoth, fxLoaves, fxPrice, fxJar, fxPlane, fxHeart, fxLaptop, fxPile } from "./art";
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

// ---------------- Zimbabwe roster ----------------
const ZSK = ["#8d5a3b", "#6b4428", "#a06a45", "#7a4b2e", "#5a3420", "#94603e"];
const OFFICIAL: Outfit = { jacket: "#2a2d40", pants: "#2a2d40", boots: "#22242e", tie: "#2f8a4f", glasses: "round", hat: "bald", hair: "#2a201a", skin: ZSK[1], build: "stout" };
const CUSTOMER: Outfit = { jacket: "#c8463c", pants: "#3b3f52", boots: "#5a3b2a", dress: "#e8a33a", hat: "hair", hair: "#1d1712", skin: ZSK[0] };
const MAN80: Outfit = { jacket: "#d9b23a", pants: "#5a4a3e", boots: "#3a2a20", hat: "hair", hair: "#1d1712", skin: ZSK[3], moustache: "#1d1712" };
const TOURIST: Outfit = { jacket: "#f4f1ea", pants: "#7a8aa0", boots: "#5a3b2a", hat: "cap", cap: "#1f2a55", skin: "#f5c9a0" };
const FARMER: Outfit = { jacket: "#4f8a3a", pants: "#5a4a3e", boots: "#3a2a20", hat: "cap", cap: "#c8463c", skin: ZSK[4], beard: "#2a201a" };
const WORKER = (v: number): Outfit => ({ jacket: "#2f62c9", pants: "#2f62c9", boots: "#22242e", hat: "cap", cap: "#f2c230", skin: ZSK[v % 6] });
const SHOP: Outfit = { jacket: "#f4f1ea", pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#1d1712", skin: ZSK[2], beard: "#1d1712" };
const GRANDPA: Outfit = { jacket: "#8a6a4a", pants: "#4a4f5e", boots: "#3a2a20", hat: "bald", hair: "#e6e2da", glasses: "round", skin: ZSK[5], build: "stout" };
const ZKID: Outfit = { ...KID, jacket: "#d42f2f", pants: "#2f62c9", hat: "hair", hair: "#1d1712", skin: ZSK[2] };
const COLLECTOR: Outfit = { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#22242e", glasses: "round", hat: "hair", hair: "#1d1712", beard: "#1d1712", skin: ZSK[0] };
const LOCAL = (v: number): Outfit => ({ jacket: ["#c8463c", "#2f8a4f", "#f2c230", "#3f6fb5", "#e8a33a"][v % 5], pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#1d1712", skin: ZSK[v % 6], dress: v % 3 === 1 ? ["#7b5ac9", "#d98a78"][v % 2] : undefined });
const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, at: V3, w: number, h: number, pop = 1, rot = 0) => {
  if (pop <= 0.01) return;
  out.fx.push({ key, cw, ch, draw, x: at[0], y: at[1], z: at[2], w: w * pop, h: h * pop, rot });
};
const fxButton = (p: Pen) => { p.poly([[30, 150], [270, 150], [250, 190], [50, 190]], "#3a3d47", 7); p.ell(150, 140, 100, 60, "#e8303a", 8, 180, 360); p.ell(150, 140, 100, 22, "#c8202f", 6); };
/** banknotes flying out of the printing press tray toward the lens (rate per second) */
const pressNotes = (out: Stage, t: number, t0: number, rate: number, P: (v: V3) => V3) => {
  if (t < t0) return;
  const n = Math.min(40, Math.floor((t - t0) * rate));
  for (let i = 0; i < n; i++) {
    const age = t - t0 - i / rate, u = clamp01(age / 1.4);
    if (u >= 1) continue;
    const x = 1.7 - 1.6 * u + 0.4 * Math.sin(i * 1.7), y = 1.35 + 1.2 * u - 1.6 * u * u + 0.2 * Math.sin(i), z = -1.5 + 2.2 * u + 0.4 * Math.cos(i * 2.1);
    const k = i % 3, c = P([x, y, z]);
    out.fx.push({ key: `zn${k}`, cw: 512, ch: 256, draw: (pp) => { pp.g.scale(2, 2); fxZNote(pp, k); }, x: c[0], y: c[1], z: c[2], w: 0.3, h: 0.15, rot: age * 5 + i });
  }
};
const rainNotes = (out: Stage, t: number, t0: number, n: number, P: (v: V3) => V3, box: [number, number, number, number]) => {
  if (t < t0) return;
  for (let i = 0; i < n; i++) {
    const per = 1.8 + hh(i, 2), age = ((t - t0) + hh(i, 3) * per) % per, u = age / per;
    const c = P([box[0] + hh(i, 4) * (box[1] - box[0]) + 0.2 * Math.sin(t * 2 + i), 3.2 - 3.2 * u, box[2] + hh(i, 5) * (box[3] - box[2])]);
    const k = i % 3;
    out.fx.push({ key: `zn${k}`, cw: 512, ch: 256, draw: (pp) => { pp.g.scale(2, 2); fxZNote(pp, k); }, x: c[0], y: c[1], z: c[2], w: 0.28, h: 0.14, rot: t * 3 + i });
  }
};
const S0 = (pl: PlaceName, v: V3) => placeOff(pl, v);
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; T = t; SUN.copy(cam.sun).normalize();
  GROUND = 0;
  const B = (v: V3) => S0("press", v), Vl = (v: V3) => S0("village", v);
  const after = (t0: number) => t >= t0 - LEAD;
  switch (id) {
    case 1: case 21: {
      const tt = t; // shot 21 gets the clock just before frame 0 from world.ts, so the loop lands on the opening frame
      const G = (v: V3) => S0("stage", v), offer = tt >= EV.offer - LEAD;
      front(out, cam, W(600, OFFICIAL, "off"), G([0, 1.5, 6.6]), { mode: "stand", expr: offer ? "grin" : "neutral", arms: offer ? { kind: "shrug", k: 0.8 } : undefined });
      for (const x of [-2.6, 2.6]) front(out, cam, W(605 + (x > 0 ? 1 : 0), { jacket: "#3a5a3a", pants: "#3a5a3a", boots: "#22242e", hat: "cap", cap: "#3a5a3a", skin: ZSK[x > 0 ? 3 : 1] }, "guard"), G([x, 1.5, 2.8]), { mode: "stand", expr: "stern" });
      for (let i = 0; i < 4; i++) front(out, cam, W(625 + i, LOCAL(i + 1), `ped${i}`), G([-9 + i * 5 + (0.9 + 0.75 * tt) * (i % 2 ? -1 : 1), 0, 16 + i * 3]), { mode: "stroll", phase: q((((tt * 1.1 + i * 0.3) % 1) + 1) % 1, 60), expr: "neutral" });
      break;
    }
    case 2: case 3: {
      const offer = after(EV.offer), usd = after(EV.oneUSD);
      front(out, cam, W(600, OFFICIAL, "off"), B([0, 0, -1.3]), { mode: "stand", expr: usd ? "smile" : offer ? "grin" : "neutral", arms: offer && !usd ? { kind: "shrug", k: 0.8 } : undefined }, { blob: false });
      if (id === 2) {
        front(out, cam, W(601, CUSTOMER, "cust"), B([-1.3, 0, 0.1]), { mode: "stand", expr: t > EV.quadrillion ? "shock" : "smile", facing: 1 });
        // the chart's line punches out through the top of the screen: an explosion of sparks
        const tb = EV.quadrillion + 0.12;
        for (let k = 0; k < 5; k++) burst(out, B([-1.35 + 0.55 + (k - 2) * 0.32, 2.72 + (k % 2) * 0.18, -2.25]), t, tb + k * 0.06, 0.35, 0.6 + 0.15 * (k % 3), ["#ffd84a", "#ff8a3a", "#ffffff"][k % 3]);
      }
      if (usd) card(out, "usd", 800, 360, (p) => { p.g.scale(2, 2); fxUSD(p); }, id === 3 ? B([0.4, 1.3, -0.5]) : B([0.32, 1.18, -0.85]), id === 3 ? 0.56 : 0.38, id === 3 ? 0.25 : 0.17, smooth((t - EV.oneUSD + 0.1) / 0.2));
      if (id === 3) sparkle(out, B([0.62, 1.42, -0.45]), t, 9.78, 0.5, 0.18);
      break;
    }
    case 4: case 5: {
      const tilt = -smooth((t - EV.worthMore + 0.1) / 0.5);
      front(out, cam, W(610, MAN80, "man80"), Vl([id === 4 ? -1.5 : -1.7, 0, id === 4 ? 0.9 : 1.5]), id === 4
        ? { mode: "stand", expr: tilt < -0.5 ? "grin" : "smile", wave: tilt < -0.5 ? q(Math.sin(t * 8), 10) : undefined, facing: 1 }
        : { mode: "stand", expr: "nervous", arms: { kind: "shrug", k: q(smooth((t - EV.happened + 0.2) / 0.3), 10) }, look: q(Math.sin(t * 3), 4) });
      if (id === 4) front(out, cam, W(611, TOURIST, "tour"), Vl([1.5, 0, 0.9]), { mode: "stand", expr: tilt < -0.5 ? "shock" : "neutral", facing: -1 });
      for (let i = 0; i < 6; i++) front(out, cam, W(620 + i, LOCAL(i), `loc${i}`), Vl([-5 + i * 2.1, 0, -6 - (i % 2) * 1.5]), { mode: "stand", expr: "smile" });
      break;
    }
    case 6: {
      const dead = t > EV.collapsed - LEAD;
      front(out, cam, W(630, FARMER, "farmer"), Vl([40.4, 0, 7.6]), { mode: "stand", expr: dead ? "sad" : "neutral", headTilt: dead ? 7 : 0 });
      if (dead && t < EV.collapsed + 0.6) for (let k = 0; k < 6; k++) { const u = clamp01((t - EV.collapsed) / 0.6); out.fx.push({ key: `puff${q(u, 20)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(u, 20)), x: Vl([36 + k * 2.6, 0, 0])[0], y: 0.8, z: Vl([0, 0, 2 - k * 1.6])[2], w: 2.4, h: 2.4, soft: true }); }
      break;
    }
    case 7: {
      for (let i = 0; i < 3; i++) {
        const u = clamp01((t - 18.9 - i * 0.15) / 1.2);
        front(out, cam, W(640 + i, WORKER(i), `wk${i}`), Vl([-46.4 + i * 1.3, 0, -8.0 + 3.4 * u]), { mode: "stroll", phase: q((t * 1.1 + i * 0.3) % 1, 60), expr: "sad" });
      }
      if (t < EV.closed) for (let k = 0; k < 4; k++) { const age = ((t * 0.6 + k * 0.25) % 1); out.fx.push({ key: "smoke", cw: 256, ch: 256, draw: (p) => { for (const [x, y, r] of [[90, 150, 60], [150, 120, 70], [170, 165, 55]] as const) p.ell(x, y, r, r * 0.85, "#a3a1aa", 0); }, x: Vl([-52 + age * 3, 0, -20])[0], y: 18 + age * 8, z: Vl([0, 0, -20])[2], w: 3 + age * 5, h: 3 + age * 5, soft: true }); }
      break;
    }
    case 8: {
      const out_ = after(EV.outOfMoney);
      front(out, cam, W(600, OFFICIAL, "off"), B([-1.95, 0, -0.3]), { mode: "stand", expr: out_ ? "shock" : "nervous", facing: -1 });
      if (t > 20.9) { const u = clamp01((t - 20.9) / 1.5), fl = q(Math.abs(Math.sin(t * 22)), 4); card(out, `moth${fl}`, 128, 128, (p) => fxMoth(p, fl), B([-2.7 + 0.9 * u, 0.8 + 1.0 * u + 0.1 * Math.sin(t * 9), -0.85 + 0.6 * u]), 0.2, 0.2); }
      break;
    }
    case 9: case 11: case 12: {
      const go = id === 9 ? EV.printed - 0.2 : id === 11 ? EV.print1 - 0.1 : 31.5;
      front(out, cam, W(600, OFFICIAL, "off"), B([id === 12 ? 0.55 : id === 9 ? 1.5 : 1.0, 0, id === 12 ? -0.9 : 0.3]), { mode: "stand", expr: id === 12 && after(EV.evenMore) ? "laugh" : t > go ? "grin" : "smile", arms: id === 11 && t > go - 0.3 ? { kind: "fists", k: 0.4 } : id === 12 ? { kind: "up", k: q(0.6 + 0.3 * Math.sin(t * 6), 10) } : undefined, facing: 1 }, { blob: false });
      if (id === 11) card(out, "button", 300, 200, fxButton, B([1.5, 1.0, 0.45]), 0.42, 0.28);
      pressNotes(out, t, go, id === 9 ? 6 : id === 11 ? 12 : 22, B);
      if (id === 12) rainNotes(out, t, 31.4, 26, B, [-1.5, 2.5, -1.4, 0.6]);
      break;
    }
    case 10: case 13: case 16: {
      const doubling = id === 16, n = id === 10 ? (t < EV.higher - LEAD ? 1 : t < EV.higher + 0.45 ? 2 : 5)
        : id === 13 ? [5, 9, 15, 30][EV.change.filter((c) => t > c - LEAD).length]
        : Math.min(8192, 2 ** Math.max(0, Math.floor((t - EV.doubling0 + 0.3) / 0.33)));
      front(out, cam, W(650, SHOP, "shop"), Vl([doubling ? 0.15 : -0.1, 0, -4.9]), { mode: "stand", expr: doubling ? "nervous" : id === 13 ? "smile" : "neutral", wave: id === 13 ? q(Math.sin(t * 6), 10) : undefined });
      void n;
      if (id === 10 || id === 13) for (let i = 0; i < 2; i++) {
        const x = i ? 1.7 : -1.5, cash = id === 13 || after(EV.moreMoney);
        front(out, cam, W(655 + i, LOCAL(i + 2), `cust${i}`), Vl([x, 0, -2.3]), { mode: "stand", expr: id === 10 && after(EV.higher) ? "shock" : "neutral", facing: i ? -1 : 1 });
        if (cash) card(out, "brick" + i, 512, 256, (p) => { p.g.scale(2, 2); fxZNote(p, i); }, Vl([x + (i ? -0.38 : 0.38), 1.0, -2.1]), 0.34, 0.17, 1);
      }
      if (doubling) sparkle(out, Vl([1.15, 1.45, -3.85]), t, 45.6 + Math.floor((t - 45.6) / 0.66) * 0.66, 0.4, 0.2);
      break;
    }
    case 14: {
      const u = clamp01((t - 37.7) / 3.2), x = -4.2 + 6.8 * u;
      front(out, cam, W(601, CUSTOMER, "cust"), Vl([x, 0, 2.9]), { mode: "march", phase: q((t * 1.4) % 1, 30), expr: "pained", arms: { kind: "cross", k: 0 }, lift: 30 });
      for (let i = 0; i < 4; i++) front(out, cam, W(660 + i, LOCAL(i + 5), `loc${i + 5}`), Vl([-4 + i * 2.6, 0, -3.5]), { mode: "stand", expr: "nervous" });
      break;
    }
    case 15: {
      const fill = 1 - smooth((t - EV.vanish + 0.2) / 1.6);
      front(out, cam, W(670, GRANDPA, "gpa"), Vl([7.45, 0.33, -8.15]), { mode: "sit", expr: fill < 0.9 ? "sad" : "smile", headTilt: fill < 0.9 ? 6 : 0 }, { blob: false });
      if (t > EV.vanish - 0.2) for (let i = 0; i < 18; i++) {
        const age = t - EV.vanish + 0.2 - i * 0.08, u = clamp01(age / 1.8);
        if (age < 0 || u >= 1) continue;
        const k = i % 3, c = Vl([6.55 + 2.4 * u + 0.3 * Math.sin(age * 5 + i), 0.9 + 2.6 * u, -8.05 + 1.2 * u * Math.sin(i)]);
        out.fx.push({ key: `zn${k}`, cw: 512, ch: 256, draw: (pp) => { pp.g.scale(2, 2); fxZNote(pp, k); }, x: c[0], y: c[1], z: c[2], w: 0.24, h: 0.12, rot: Math.sin(age * 6 + i) * 0.8 });
      }
      break;
    }
    case 17: break; // the note itself is the paper mesh on the wall (world.ts)
    case 18: {
      const u = smooth((t - 55.0) / 1.7), c = Vl([-4.6 + 1.4 * u + 0.4 * Math.sin(u * 7), 3.4 - 2.55 * u, 3.4 + 0.8 * u]);
      void c;
      front(out, cam, W(680, LOCAL(1), "loc1"), Vl([-1.7, 0, 4.9]), { mode: "stand", expr: after(EV.worthless) ? "bored" : "nervous", arms: after(EV.worthless) ? { kind: "shrug", k: 0.6 } : undefined, facing: -1 });
      break;
    }
    case 19: {
      const broken = after(EV.gone), trust = after(EV.trust);
      front(out, cam, W(690, LOCAL(0), "loc0"), Vl([-0.65, 0, 1.5]), { mode: "stand", expr: broken ? "sad" : "smile", facing: 1 });
      front(out, cam, W(691, MAN80, "man80"), Vl([0.65, 0, 1.5]), { mode: "stand", expr: broken ? "sad" : "smile", facing: -1 });
      if (!broken) card(out, "zn0", 512, 256, (p) => { p.g.scale(2, 2); fxZNote(p, 0); }, Vl([0, 1.12, 1.62]), 0.34, 0.17);
      if (trust) card(out, broken ? "heart1" : "heart0", 300, 280, (p) => fxHeart(p, broken ? 1 : 0), Vl([0, 2.2, 1.5]), 0.5, 0.47, smooth((t - EV.trust + 0.1) / 0.25));
      const fly = clamp01((t - EV.paper + 0.15) / 1.6);
      front(out, cam, W(692, ZKID, "kid"), Vl([1.75, 0, 2.4]), { mode: "stand", expr: fly > 0 ? "laugh" : "smile", wave: fly > 0 && fly < 0.4 ? 1 : undefined, facing: -1 }, { scale: 0.72 });
      if (t > 61.9) card(out, "plane", 400, 220, fxPlane, fly > 0 ? Vl([1.9 - 4.8 * fly, 1.3 + 2.4 * fly - 0.8 * fly * fly, 2.4 - 1.4 * fly]) : Vl([1.98, 1.05, 2.5]), 0.36, 0.2, 1, -0.2 * fly);
      break;
    }
    case 20: {
      front(out, cam, W(700, COLLECTOR, "coll"), B([0, 0, -1.3]), { mode: "stand", expr: t > 68.6 ? "wink" : "smile", prop: t > 68.6 ? "thumb" : undefined }, { blob: false });
      if (after(EV.moreThan)) for (let k = 0; k < 3; k++) sparkle(out, B([-0.6 + k * 0.6, 2.4 + (k % 2) * 0.2, -2.1]), t, EV.moreThan + k * 0.2, 0.55, 0.28);
      break;
    }
  }
  void ballAt; void fxBarrow; void fxScale; void fxSafe; void fxLoaves; void fxPrice; void fxJar; void fxPile; void fxBigNote; void fxLaptop; void BOOTH; void sheep; void STAND; void standY; void PITCH; void fxTrophy; void fxOdds; void fxTactics; void confetti; void burst; void notes;
  return out;
};
const sd2 = (i: number) => (i % 2 ? 1 : -1);
export type { ArmPose };
