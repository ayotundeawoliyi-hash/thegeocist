// Our cast as lit flat sprites in the 3D world (canvas pool, lit cards, contact blobs, blinks) with the roles of
// "The White Death": Simo in his white snow smock and hood, Red Army riflemen (SSh-36 helmets), budenovka snipers with
// scoped rifles, an officer with binoculars, the old farmer and a reporter. Effects: muzzle flashes, pings, snow
// puffs, breath steam, the scope glint, shell bursts.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxContact, fxShadow, fxConfetti, fxSparkle, fxShout, fxPuff,
  Outfit, Expr, FrontOpts, SideOpts, ArmPose,
} from "./toon";
import { FPS, SHOTS, V3, smooth, clamp01, EV, placeOff, PlaceName, HIDE, SIMO_FARM, FIRE, SOV1, SNIPER, SNIPER10, OFFICER, MORNING, STEAMER } from "./story";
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

const speechTag = (out: Stage, txt: string, at: V3, w: number) => out.fx.push({ key: `tag${txt}`, cw: 512, ch: 200, draw: (p) => {
  const g = p.g; g.fillStyle = "#16161c"; g.beginPath(); g.roundRect(8, 8, 496, 150, 40); g.fill(); g.fillStyle = "#ffd23a"; g.beginPath(); g.roundRect(18, 18, 476, 130, 32); g.fill();
  g.fillStyle = "#16161c"; g.beginPath(); g.moveTo(220, 156); g.lineTo(256, 196); g.lineTo(292, 156); g.fill();
  p.text(txt, 256, 86, 92, "#16161c", 0);
}, x: at[0], y: at[1], z: at[2], w, h: w * 200 / 512, soft: true });

// ---------------- the roster ----------------
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const SK = ["#f3c9a4", "#e9b98f", "#f5d2b4", "#d9a27a", "#c99067", "#ecd0b6"];
const SIMO: Outfit = { jacket: "#eef2f6", pants: "#e3e9ef", boots: "#dfe5ea", hat: "hood", cap: "#f4f7fa", wrap: true, skin: "#f3c9a4", gloves: "#f4f7fa" };
const SIMO_MASK: Outfit = { ...SIMO, mask: "#fbfbf7" };
const SIMO_BED: Outfit = { jacket: "#f6f6f1", pants: "#f6f6f1", boots: "#f6f6f1", hat: "hair", hair: "#a8794a", skin: "#f3c9a4", bandage: true };
const OLD_SIMO: Outfit = { jacket: "#5a4636", pants: "#3d3a36", boots: "#2a2420", hat: "hair", hair: "#d4d2cc", skin: "#eec3a0", buttons: "#c9b89a", collar: "#e9e4d8" };
const REPORTER: Outfit = { jacket: "#3b4a6a", pants: "#2c3446", boots: "#1e1b18", hat: "hair", hair: "#3a2a20", skin: "#f5d2b4", glasses: "round", collar: "#f4f1ea" } as unknown as Outfit;
const RED = (v: number): Outfit => ({ jacket: ["#857b52", "#7d7550", "#8a8058"][v % 3], pants: "#5e5a44", boots: "#2e2a24", hat: "ssh", belt: "#4a3a26", skin: SK[v % SK.length], rifle: true });
const BUD = (v: number): Outfit => ({ jacket: "#8a7f58", pants: "#5e5a44", boots: "#2e2a24", hat: "budenovka", belt: "#4a3a26", skin: SK[(v + 2) % SK.length], scope: true });
const OFF: Outfit = { jacket: "#6f6a48", pants: "#3f3d33", boots: "#1e1b18", hat: "furazhka", belt: "#3b2a1a", buttons: "#e8c45a", moustache: "#4a3020", skin: SK[1], build: "stout" };

/** white snow puff (or breath steam), 300 x 300; t in 0..1 */
const fxSnow = (p: Pen, t: number, steam = false) => {
  const n = steam ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const a = ((steam ? -20 : 180) + i * (steam ? 18 : 36)) * (Math.PI / 180), d = (steam ? 30 : 30) + (steam ? 110 : 80) * t, r = (steam ? 26 + 14 * t : 34 + 18 * (i % 2)) * (1 - (steam ? 0 : 0.5) * t);
    const al = (steam ? 0.85 : 1) * (1 - t);
    p.ell(150 + d * Math.cos(a) * (steam ? 1 : 1), (steam ? 160 : 190) + d * (steam ? 0.5 : 0.5) * Math.sin(a), r, r * 0.8, `rgba(250,252,255,${al.toFixed(3)})`, 0);
  }
};
const snowPuff = (out: Stage, at: V3, t: number, t0: number, dur = 0.6, s = 1.0) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `snow${q(u, 20)}`, cw: 300, ch: 300, draw: (p) => fxSnow(p, q(u, 20)), x: at[0], y: at[1], z: at[2], w: s, h: s, soft: true });
};
const steam = (out: Stage, at: V3, t: number, t0: number, dur = 0.9, s = 0.5) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `steam${q(u, 20)}`, cw: 300, ch: 300, draw: (p) => fxSnow(p, q(u, 20), true), x: at[0], y: at[1], z: at[2], w: s, h: s, soft: true });
};
const ping = (out: Stage, at: V3, t: number, t0: number, s = 0.7) => {
  const u = (t - t0) / 0.35;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `ping${q(u, 20)}`, cw: 512, ch: 512, draw: (p) => fxShout(p, q(u, 20) * 3), x: at[0], y: at[1], z: at[2], w: s, h: s });
};

// ---------------- per shot ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light; T = t; SUN.copy(cam.sun).normalize();
  GROUND = 0;
  const FO = (v: V3) => placeOff("forest", v), FR = (v: V3) => placeOff("front", v), WD = (v: V3) => placeOff("ward", v);
  const simo = W(100, SIMO, "simo"), simoM = W(100, SIMO_MASK, "simoM"), SS = 0.86; // Simo is small: 5 ft 3
  /** Simo lying in the snow: sunk so only the hood, shoulders and rifle show above the berm */
  const hidden = (fo: FrontOpts, mask = true, sink = 0.98) => front(out, cam, mask ? simoM : simo, FO([HIDE[0], HIDE[1] - sink * SS, HIDE[2]]), { mode: "stand", facing: 1, ...fo }, { scale: SS, blob: false });
  switch (id) {
    case 1: { // the hook: three Soviet riflemen stare at the snow; a drift puffs and they jump
      const jump = after(t, EV.snow);
      SOV1.forEach((p, i) => front(out, cam, W(10 + i, RED(i), "red" + i), FO(p), { mode: "stand", expr: jump ? "shock" : "nervous", look: i === 1 ? 0.4 : -0.3, facing: 0 }, {}));
      snowPuff(out, FO([1.4, 0.15, -17.6]), t, EV.snow - 0.1, 0.7, 1.2);
      for (let i = 0; i < 3; i++) steam(out, FO([SOV1[i][0] + 0.12, 1.62, SOV1[i][2] + 0.25]), t, 0.3 + i * 0.7 + (t > 2 ? 1.4 : 0), 1.0, 0.45);
      break;
    }
    case 2: { // the Red Army marches past its flag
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
    case 4: { // dressed in white, lying in the snow at forty below, waiting
      hidden({ prop: "aim", expr: "stern", blink: after(t, EV.waited) && t < EV.waited + 0.15 ? 1 : lidAt(t, 100) });
      if (after(t, EV.white)) sparkle(out, FO([0.35, 0.75, -0.2]), t, EV.white, 0.5, 0.5);
      break;
    }
    case 5: { // Soviet snipers creep in ... he found them first (a ping, and they flop behind the berm)
      SNIPER.forEach((p, i) => {
        const tf = EV.found + i * 0.5, who = W(40 + i, BUD(i), "bud" + i);
        const z = p[2] + 0.55 * Math.max(0, Math.min(t, tf) - 20.1);
        if (!after(t, tf)) front(out, cam, who, FO([p[0], -0.3, z]), { mode: "march", phase: q((t * 0.8 + i * 0.3) % 1, 12), prop: "hold", facing: i ? -1 : 1, expr: i === 1 && after(t, EV.found) ? "shock" : "stern", lift: 30 }, { blob: false });
        else {
          const d = ramp(t, tf, tf + 0.35);
          front(out, cam, who, FO([p[0], -0.3 - 0.9 * d, z]), { mode: "fall", expr: "dazed" }, { roll: -1.2 * d, blob: false });
          ping(out, FO([p[0], 1.5, z]), t, tf, 0.8);
          snowPuff(out, FO([p[0], 0.2, z + 0.4]), t, tf + 0.2, 0.6, 1.3);
        }
      });
      break;
    }
    case 6: { // the shelling: shell bursts in the trees
      for (const [x, z, t0] of [[-4, -6, EV.shelled], [5, -2, 24.9], [-1, -11, 25.45], [7, -9, 24.6]] as V3[]) {
        burst(out, FO([x, 1.6, z]), t, t0, 0.3, 4.0, "#ffb347");
        snowPuff(out, FO([x, 1.0, z]), t, t0 + 0.05, 1.0, 5.0);
      }
      break;
    }
    case 7: { // next morning: the men stretch ... and the shots start again
      const duck = after(t, EV.again);
      MORNING.forEach((p, i) => {
        const who = W(50 + i, RED(i + 1), "redM" + i);
        if (!duck) front(out, cam, who, FO(p), i === 1 ? { mode: "stand", expr: "yawn", arms: { kind: "up", k: 0.9 } } : { mode: "stand", expr: "relief", look: 0.3 });
        else front(out, cam, who, FO([p[0], -0.35 * ramp(t, EV.again, EV.again + 0.2), p[2]]), { mode: "stand", expr: "shock", arms: { kind: "up", k: 1 } });
      });
      if (duck) ping(out, FO([MORNING[1][0], 2.0, MORNING[1][2]]), t, EV.again, 0.9);
      break;
    }
    case 8: { // the camp at night: men huddle at the fire, afraid
      const scared = after(t, EV.wd);
      ([[-1.3, -13.6], [1.4, -13.4], [0, -11.7], [-0.6, -14.4]] as [number, number][]).forEach(([x, z], i) =>
        front(out, cam, W(60 + i, RED(i), "redC" + i), FR([x, 0.05, z]), { mode: "sit", expr: scared ? "shock" : i % 2 ? "nervous" : "sad", look: i % 2 ? 0.5 : -0.5 }));
      for (let i = 0; i < 3; i++) sparkle(out, FR([FIRE[0] + (i - 1) * 0.15, 0.9 + ((t * 1.5 + i * 0.33) % 1) * 1.2, FIRE[2]]), (t * 1.5 + i * 0.33) % 1, 0, 1, 0.12, "#ffcf6a");
      break;
    }
    case 9: { // the officer scans the snow
      front(out, cam, W(70, OFF, "off"), FR(OFFICER), { mode: "stand", prop: "binoc", expr: "stern", facing: t > 37 ? -1 : 1 });
      for (let i = 0; i < 2; i++) front(out, cam, W(71 + i, RED(i), "redO" + i), FR([OFFICER[0] + (i ? 2.4 : -2.2), 0, OFFICER[2] - 2.5]), { mode: "stand", expr: "nervous" });
      break;
    }
    case 10: { // the scope flashes in the sun
      front(out, cam, W(80, BUD(0), "bud0"), FO(SNIPER10), { mode: "stand", prop: "aim", facing: -1, expr: after(t, EV.flashes) ? "shock" : "stern" }, { scale: 1 });
      const g = ramp(t, EV.sun - 0.3, EV.mirror) * (1 - ramp(t, 43.2, 43.8));
      if (g > 0.01) out.fx.push({ key: `glint${q(g, 10)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, 0.35, "#fffbe0", 12, 30, 240), x: placeOff("forest", SNIPER10)[0] - cam.right.x * 0.52, y: 1.52, z: placeOff("forest", SNIPER10)[2] - cam.right.z * 0.52, w: 1.6 * g + 0.5 * g * Math.sin(t * 20), h: 1.6 * g + 0.5 * g * Math.sin(t * 20) });
      break;
    }
    case 11: hidden({ prop: "aim", expr: after(t, EV.iron) ? "cool" : "stern" }, true, 0.8); break; // iron sights
    case 12: { // he packs the snow down; the shot raises no powder
      const fire = after(t, 49.6);
      if (!fire) {
        const pat = Math.abs(Math.sin((t - 47.6) * 7));
        hidden({ arms: { kind: "clap", k: q(0.4 + 0.5 * pat, 6) }, expr: "stern" }, true, 0.5);
        for (const t0 of [47.85, 48.3, 48.75, 49.2]) snowPuff(out, FO([0.1, 0.35, -0.55]), t, t0, 0.35, 0.45);
      } else {
        hidden({ prop: "aim", expr: "stern" }, true, 0.84);
        burst(out, FO([0.05, 0.42, -1.25]), t, 49.6, 0.18, 0.5, "#fff3b0");
      }
      break;
    }
    case 13: hidden({ prop: after(t, EV.mouth + 0.2) ? null : "snowball", expr: after(t, EV.mouth + 0.2) ? "whistle" : "neutral", facing: 1 }, false, 0.82); break;
    case 14: { // a Soviet soldier's breath steams
      front(out, cam, W(90, RED(2), "redS"), FO(STEAMER), { mode: "stand", expr: "neutral", look: -0.4 });
      for (const t0 of [52.3, EV.breath, 53.1]) steam(out, FO([STEAMER[0] + 0.14, 1.55, STEAMER[2] + 0.3]), t, t0, 0.8, 0.6);
      break;
    }
    case 15: { // March: hit
      const hit = after(t, EV.jaw);
      if (!hit) hidden({ prop: "aim", expr: "stern" });
      else { const d = ramp(t, EV.jaw, EV.jaw + 0.3); front(out, cam, simoM, FO([0, -0.98 * SS - 0.25 * d, 0]), { mode: "fall", expr: "dazed" }, { scale: SS, roll: 0.9 * d, blob: false }); }
      burst(out, FO([0.15, 1.0, -0.1]), t, EV.jaw, 0.25, 1.6, "#ffffff");
      break;
    }
    case 16: { // a week later he wakes, the war is over
      const awake = after(t, EV.woke + 0.2);
      front(out, cam, W(101, SIMO_BED, "simoBed"), WD([-0.45, 0.32, 0]), { mode: "sit", expr: after(t, EV.ended) ? "relief" : awake ? "dazed" : "neutral", blink: awake ? lidAt(t, 101) : 1, arms: after(t, EV.ended) ? { kind: "up", k: 0.5 } : undefined }, { scale: SS, blob: false });
      if (after(t, EV.ended)) sparkle(out, WD([-0.2, 1.75, 0.3]), t, EV.ended, 0.5, 0.5);
      break;
    }
    case 17: { // years later: "Practice."
      const said = after(t, EV.practice);
      front(out, cam, W(102, OLD_SIMO, "oldSimo"), FO([SIMO_FARM[0] + 0.1, 0, SIMO_FARM[2]]), { mode: "stand", expr: said ? "grin" : after(t, EV.oneword) ? "smile_closed" : "smile", look: 0.4 }, { scale: SS });
      front(out, cam, W(103, REPORTER, "rep"), FO([SIMO_FARM[0] + 1.55, 0, SIMO_FARM[2] - 0.5]), { mode: "stand", prop: "clipboard", facing: -1, expr: said ? "shock" : "neutral" });
      if (said) { const hp = FO(SIMO_FARM); speechTag(out, "Practice.", [hp[0] - cam.right.x * 0.25, 2.0, hp[2] - cam.right.z * 0.25], 1.3); }
      break;
    }
  }
  return out;
};
export type { ArmPose, Expr, SideOpts };
