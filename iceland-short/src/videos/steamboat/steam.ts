// Steam and smoke for the steamboat short, in the cartoon-shorts look: soft, lobed cartoon puffs, not photoreal
// particles. Each puff is a camera-facing card whose shader paints four overlapping round lobes as ONE soft-edged blob
// (a smooth union, so no crease lines), shaded in three gentle tones from the sun side (warm white light, a mid tone,
// a blue-grey shadow) with a soft darker rim. No textures, no holes, no speckle.
//
// STATELESS: every puff's position, size, rotation, colour and opacity is a pure function of t and its index (video
// frames are rendered out of order in separate processes: the same t always gives the same image).
//
// All live puffs of a scene are drawn by ONE instanced mesh that is depth-sorted far-to-near every frame, so puffs sit
// over sky, water and boat, nearer puffs cover farther ones, and the plumes of different emitters interleave properly.
// Each card is pulled towards the camera by part of its size, so a puff leaving a stack crown or a fire door does not
// cut hard into it (the cheap stand-in for soft particles); real occluders (a cabin, trees) still hide puffs behind them.
//
//   const e = emitter(boat, { kind: "smoke", at: [0.5, 9.98, -2.65], wind: [0.3, 0, -1.8] });
//   ctx.onFrame((cam, t) => updateAll(t, cam));     // once per frame, AFTER anything that moves the emitters' parents
//
// Kinds (defaults in KINDS below):
//   smoke  coal smoke from a stack top: dark grey-brown, growing, rising, then trailing back into a long soft plume
//   steam  white steam jet at a valve or whistle that blooms into a cloud and fades; start/end = the on window
//   chuff  escape-pipe exhaust: a puff cluster on every beat (period 0.5 s), accent on every fourth beat
//   burst  the fusible plug lets go (boilerBurst stages it): a sharp jet out of the fire doors, billowing up and away
//          downwind, thinning out by ~1.5 s (burstFire(t, start) gives the fire's 1..0 dimmer)
//   blast  a far boiler explosion: an orange flash, then a fat, ragged, low dome of white steam and dark soot that leans
//          downwind, a white spray ring on the water and wreckage (planks, a bent stack, paddle buckets, the pilot-house
//          roof) on arcs (size = the scale in m, about 0.6 x size tall; it lingers and thins for `life` seconds)
// Wind is the APPARENT wind in m/s: the true wind minus the source's own velocity (a boat steaming +z at 2 m/s in calm
// air trails its smoke with wind [0, 0, -2]). In the default space "world", `at` is a point in the parent's frame (it
// follows the boat), while dir, wind and the puffs' paths are world axes (a rolling or turning boat does not swing its
// whole plume); space "local" puts everything in the parent's frame (a burst on a boiler placed with a rotation).
import * as THREE from "three";
import { inkOutline } from "./kit/ink";

export type V3 = [number, number, number];
export type Kind = "smoke" | "steam" | "chuff" | "burst" | "blast";
export type EmitterOpts = {
  kind: Kind;
  /** source point(s) in the parent's frame; with several, each puff picks one (burst: both fire doors) */
  at: V3 | V3[];
  /** jet direction, one for all sources or one per source (default straight up) */
  dir?: V3 | V3[];
  /** puffs per second (chuff: puffs per beat) */
  rate?: number;
  /** seconds a puff lives (blast: seconds the whole cloud lives) */
  life?: number;
  /** puff size scale in m (blast: the cloud's height) */
  size?: number;
  /** jet speed m/s at the source */
  speed?: number;
  /** jet cone half-angle, radians */
  spread?: number;
  /** apparent wind, m/s */
  wind?: V3;
  seed?: number;
  /** emission window in seconds (puffs born outside it are not made; those already out live on) */
  start?: number; end?: number;
  /** chuff beat in seconds */
  period?: number;
  /** 0..1 thinning of the emission, a number or a function of the birth time (e.g. a stack going quiet) */
  strength?: number | ((t: number) => number);
  /** buoyant rise speed, m/s */
  rise?: number;
  /** smoke: 1 = dark coal smoke, 0 = light grey */
  dark?: number;
  opacity?: number;
  space?: "world" | "local";
  /** card pull towards the camera, in puff sizes */
  pull?: number;
  /** burst: orange fire glow on the young puffs at the doors (0 = none) */
  glow?: number;
  /** a floor height (world y; the parent's y in space local): puffs roll along it instead of cutting into it */
  floor?: number;
  /** [lit, shadow] paint in place of the kind's own (smoke: its fresh colours; it still greys with age) */
  colors?: [string, string];
  /** velocity stretch of the cards (s; the kind's own when left out) */
  stretch?: number;
};
export type Emitter = {
  group: THREE.Group; kind: Kind; opts: EmitterOpts;
  /** same as updateAll(t, cam) (all emitters are drawn as one sorted layer; repeated calls for one frame are free) */
  update: (t: number, cam: THREE.Camera) => void;
  /** number of live puffs at t (debug) */
  count: (t: number) => number;
  dispose: () => void;
};

/** emitter points on the old littleWren() of river.ts, in its group's frame (that group stands at y = DECK_Y) */
export const WREN = {
  /** the boiler's own stack: the mouth inside the flared crown */
  stack: [0.5, 9.88, -2.65] as V3,
  /** the twin stack beside it */
  twin: [-1.0, 9.88, -2.65] as V3,
  /** the brass whistle on the boiler top */
  whistle: [0.8, 2.84, 0.2] as V3,
  /** the safety valve on the steam dome */
  safety: [0.5, 2.62, 0.9] as V3,
};

/** the sun direction the puffs are shaded from (river.ts AFTERNOON.sun) */
const SUN = new THREE.Vector3(0.62, 0.55, 0.56).normalize();
export function setSteamSun(d: V3 | THREE.Vector3) { (d instanceof THREE.Vector3 ? SUN.copy(d) : SUN.set(...d)).normalize(); }

// ---------------------------------------------------------------------------------------------------------------------
// helpers (all deterministic)
const hsh = (s: number, k: number, c: number) => {
  let h = Math.imul((s | 0) ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul((k | 0) + 0x3c6ef372, 0x165667b1) ^ Math.imul((c | 0) + 1, 0x9e3779b9);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const sst = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** distance travelled by a speed that decays as exp(-a/tau), per unit start speed */
const ex = (a: number, tau: number) => tau * (1 - Math.exp(-a / tau));
const lin = (hex: string): V3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const perp = (d: V3): [V3, V3] => { const r: V3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const u = norm(cross(d, r)); return [u, cross(d, u)]; };

/** the fire behind a burst: 1 while it burns, down to 0 as the steam drowns it (dim the fire doors' glow and light) */
export const burstFire = (t: number, start = 0) => 1 - sst(start + 0.25, start + 1.8, t);

const PAL = {
  steamLit: lin("#fff8ec"), steamShd: lin("#a9aacb"),
  chuffLit: lin("#fbf5ea"), chuffShd: lin("#a4a6c6"),
  smokeLit0: lin("#9e8c7e"), smokeShd0: lin("#4e4658"), smokeLit1: lin("#d8d0c6"), smokeShd1: lin("#8c8aa8"),
  sootLit: lin("#6e5e66"), sootShd: lin("#3a2e3c"), flashLit: lin("#ffd650"), flashShd: lin("#ff6a1e"),
  capLit: lin("#fff4e2"), capShd: lin("#8a9abd"), stemLit: lin("#ddd6cd"), stemShd: lin("#6e7591"), baseLit: lin("#cfc6bb"), baseShd: lin("#6d6b7c"),
};

// per-kind motion: jet decay tj, rise decay tr and linear rise rl, wind pick-up tw, size s0 -> s1 over ts plus sl per s,
// fade in tin (s), fade out from fo of the life, thinning with age, velocity stretch (s), wobble, coherent sway (m/s),
// spread-out speed and its decay, card pull
type KP = { rate: number; life: number; size: number; speed: number; spread: number; wind: V3; rise: number; tj: number; tr: number; rl: number; tw: number;
  s0: number; s1: number; ts: number; sl: number; tin: number; fo: number; thin: number; stretch: number; wob: number; sway: number; expand: number; te: number; pull: number; opacity: number };
const KINDS: Record<Kind, KP> = {
  smoke: { rate: 14, life: 7.5, size: 0.85, speed: 2.0, spread: 0.2, wind: [0.3, 0, -1.7], rise: 1.2, tj: 0.45, tr: 2.8, rl: 0.12, tw: 0.9,
    s0: 0.75, s1: 2.2, ts: 2.6, sl: 0.32, tin: 0.04, fo: 0.45, thin: 0.35, stretch: 0.07, wob: 0.12, sway: 0.35, expand: 0.06, te: 1.5, pull: 0.35, opacity: 0.96 },
  steam: { rate: 34, life: 1.6, size: 0.3, speed: 7, spread: 0.08, wind: [0.3, 0, -1.7], rise: 0.9, tj: 0.13, tr: 1.6, rl: 0.2, tw: 0.5,
    s0: 0.7, s1: 3.6, ts: 0.45, sl: 0.5, tin: 0.012, fo: 0.6, thin: 0.1, stretch: 0.05, wob: 0.1, sway: 0.12, expand: 0.3, te: 0.6, pull: 0.45, opacity: 1 },
  chuff: { rate: 3, life: 2.6, size: 0.6, speed: 3.2, spread: 0.12, wind: [0.3, 0, -1.7], rise: 0.8, tj: 0.22, tr: 2.0, rl: 0.15, tw: 0.6,
    s0: 0.75, s1: 2.8, ts: 0.6, sl: 0.25, tin: 0.03, fo: 0.35, thin: 0.4, stretch: 0.03, wob: 0.1, sway: 0.2, expand: 0.25, te: 0.8, pull: 0.4, opacity: 0.97 },
  burst: { rate: 46, life: 5.2, size: 0.42, speed: 7, spread: 0.38, wind: [0.15, 0, -0.3], rise: 0.45, tj: 0.15, tr: 3.5, rl: 0.07, tw: 1.0,
    s0: 0.55, s1: 4.2, ts: 1.0, sl: 0.22, tin: 0.03, fo: 0.55, thin: 0.08, stretch: 0.045, wob: 0.12, sway: 0.1, expand: 1.0, te: 1.0, pull: 0.5, opacity: 1 },
  blast: { rate: 0, life: 24, size: 100, speed: 0, spread: 0, wind: [1.6, 0, 0], rise: 0, tj: 1, tr: 1, rl: 0, tw: 1,
    s0: 0, s1: 0, ts: 1, sl: 0, tin: 0.12, fo: 0.4, thin: 0, stretch: 0, wob: 0, sway: 0, expand: 0, te: 1, pull: 0.3, opacity: 1 },
};

// ---------------------------------------------------------------------------------------------------------------------
// the puff list of one frame (world space): x y z size | vx vy vz glow | rot alpha seed pull | lit rgb | shadow rgb
const STR = 18;
let BUF = new Float32Array(STR * 1024), N = 0;
const _v = new THREE.Vector3();

// ---------------------------------------------------------------------------------------------------------------------
class Em {
  readonly group = new THREE.Group();
  readonly o: EmitterOpts;
  readonly P: KP;
  private at: V3[]; private dirs: V3[]; private perps: [V3, V3][]; private str: (t: number) => number;
  private wind: V3; private side: V3; private atW: V3[] = []; private local: boolean; private sc = 1;
  life: number; rate: number; size: number; speed: number; spread: number; rise: number; seed: number; start: number; end: number;
  alive = true;
  private cols: [V3, V3] | null;
  constructor(parent: THREE.Object3D, o: EmitterOpts) {
    this.cols = o.colors ? [lin(o.colors[0]), lin(o.colors[1])] : null;
    this.o = o; const P = (this.P = KINDS[o.kind]);
    this.group.name = "steam:" + o.kind; this.group.userData.noInk = true; parent.add(this.group);
    this.at = (Array.isArray(o.at[0]) ? o.at : [o.at]) as V3[];
    const d = o.dir ? ((Array.isArray(o.dir[0]) ? o.dir : [o.dir]) as V3[]) : [[0, 1, 0] as V3];
    this.dirs = d.map(norm); this.perps = this.dirs.map(perp);
    const s = o.strength ?? 1; this.str = typeof s === "number" ? () => s : s;
    this.wind = o.wind ?? P.wind; const wh: V3 = [this.wind[0], 0, this.wind[2]];
    this.side = Math.hypot(wh[0], wh[2]) > 1e-3 ? norm(cross(wh, [0, 1, 0])) : [1, 0, 0];
    this.local = o.space === "local";
    this.life = o.life ?? P.life; this.rate = o.rate ?? P.rate; this.size = o.size ?? P.size; this.speed = o.speed ?? P.speed;
    this.spread = o.spread ?? P.spread; this.rise = o.rise ?? P.rise; this.seed = o.seed ?? 1;
    this.start = o.start ?? (o.kind === "burst" || o.kind === "blast" ? 0 : -Infinity);
    this.end = o.end ?? (o.kind === "burst" ? this.start + 2.4 : Infinity);
  }

  /** writes this emitter's live puffs at time t into BUF */
  gen(t: number) {
    const M = this.group.matrixWorld; this.group.updateWorldMatrix(true, false);
    this.sc = this.local ? M.getMaxScaleOnAxis() : 1;
    this.atW = this.at.map((p) => { _v.set(...p).applyMatrix4(M); return [_v.x, _v.y, _v.z] as V3; });
    const k = this.o.kind;
    if (k === "blast") return this.blast(t);
    if (k === "chuff") return this.chuff(t);
    const r = this.rate, L = this.life * 1.25;
    let k0 = Math.floor((t - L) * r) - 2, k1 = Math.floor(t * r) + 2;
    if (isFinite(this.start)) k0 = Math.max(k0, Math.floor(this.start * r) - 2);
    if (isFinite(this.end)) k1 = Math.min(k1, Math.ceil(this.end * r) + 2);
    for (let i = k0; i <= k1; i++) {
      const te = (i + 0.7 * (hsh(this.seed, i, 5) - 0.5)) / r;
      if (te < this.start || te > this.end) continue;
      if (k === "burst") {
        const u = te - this.start, dur = Math.max(0.3, this.end - this.start);
        const env = sst(-0.01, 0.05, u) * (1 - 0.5 * sst(0.5, dur, u));
        if (hsh(this.seed, i, 14) >= env) continue;
        this.puff(t, i, te, 1, 1.25 - 0.45 * sst(0, dur, u));
      } else if (k === "steam") {
        const pop = isFinite(this.start) ? 1 + 0.35 * (1 - sst(this.start, this.start + 0.25, te)) : 1;
        this.puff(t, i, te, 1, pop);
      } else this.puff(t, i, te, 1, 1);
    }
  }

  private chuff(t: number) {
    const per = this.o.period ?? 0.5, m = Math.max(1, Math.round(this.rate)), ph = hsh(this.seed, 0, 30) * per, L = this.life * 1.25;
    const b0 = Math.floor((t - L - ph) / per) - 1, b1 = Math.floor((t - ph) / per) + 1;
    for (let b = b0; b <= b1; b++) {
      const acc = ((b % 4) + 4) % 4 === 0 ? 1.15 : 0.92 + 0.1 * hsh(this.seed, b, 31);
      for (let j = 0; j < m; j++) {
        const te = ph + b * per + j * 0.035 + 0.015 * (hsh(this.seed, b * m + j, 5) - 0.5);
        if (te < this.start || te > this.end) continue;
        this.puff(t, b * m + j, te, acc * (1 - 0.08 * j), acc * (1 - 0.08 * j));
      }
    }
  }

  /** one puff of a continuous kind, born at te, index i */
  private puff(t: number, i: number, te: number, sizeMul: number, speedMul: number) {
    const P = this.P, s = this.seed, h = (c: number) => hsh(s, i, c), kind = this.o.kind;
    const a = t - te, L = this.life * (0.8 + 0.4 * h(1));
    if (a < 0 || a >= L || h(11) >= this.str(te)) return;
    const si = this.at.length > 1 ? Math.min(this.at.length - 1, Math.floor(h(2) * this.at.length)) : 0;
    const D = this.dirs[si % this.dirs.length], [U, W] = this.perps[si % this.perps.length];
    // a valve or whistle opening: for its first 0.3 s a fast, narrow, stretched jet, then the normal bloom
    const jet = kind === "steam" && isFinite(this.start) ? 1 - sst(this.start + 0.22, this.start + 0.34, te) : 0;
    speedMul *= 1 + 0.7 * jet;
    const ang = this.spread * (1 - 0.6 * jet) * Math.sqrt(h(3)), ph = 6.2832 * h(4), ca = Math.cos(ang), sa = Math.sin(ang), cp = Math.cos(ph), sp = Math.sin(ph);
    const d: V3 = [D[0] * ca + (U[0] * cp + W[0] * sp) * sa, D[1] * ca + (U[1] * cp + W[1] * sp) * sa, D[2] * ca + (U[2] * cp + W[2] * sp) * sa];
    const v0 = this.speed * speedMul * (0.75 + 0.5 * h(5));
    const jE = v0 * ex(a, P.tj), jV = v0 * Math.exp(-a / P.tj);
    const rm = 1 + 0.3 * Math.sin(0.55 * te + 6.28 * hsh(s, 0, 21));
    const rE = this.rise * rm * ex(a, P.tr) + P.rl * a, rV = this.rise * rm * Math.exp(-a / P.tr) + P.rl;
    const wE = a - ex(a, P.tw), wV = 1 - Math.exp(-a / P.tw), w = this.wind, sd = this.side;
    const sw = P.sway * (Math.sin(0.83 * te + 6.28 * hsh(s, 0, 22)) + 0.6 * Math.sin(2.1 * te + 6.28 * hsh(s, 0, 23))), swE = (sw * a) / (1 + 0.25 * a);
    const eb = 6.2832 * h(6), es = P.expand * (0.4 + 0.6 * h(7)), eE = es * ex(a, P.te), eV = es * Math.exp(-a / P.te);
    const e: V3 = [U[0] * Math.cos(eb) + W[0] * Math.sin(eb), U[1] * Math.cos(eb) + W[1] * Math.sin(eb), U[2] * Math.cos(eb) + W[2] * Math.sin(eb)];
    const u0 = a / L;
    // old puffs fade by shrinking as much as by alpha (ragged, wispy ends rather than see-through ghosts)
    const size = this.size * sizeMul * (0.8 + 0.4 * h(8)) * (P.s0 + (P.s1 - P.s0) * (1 - Math.exp(-a / P.ts)) + P.sl * a) * (1 - 0.7 * sst(P.fo, 1, u0)) * (1 - 0.35 * jet * Math.exp(-a / 0.2));
    const wb = P.wob * size, wo1 = wb * Math.sin(1.7 * a + 6.28 * h(9)), wo2 = 0.6 * wb * Math.sin(1.3 * a + 6.28 * h(10));
    // heat shimmer: a small quick kink sideways right at the mouth of a jet
    const kink = jet * 0.12 * size * Math.sin(26 * a + 6.28 * h(16)) * sst(0, 0.04, a) * Math.exp(-a / 0.2);
    const ox = d[0] * jE + w[0] * wE + sd[0] * (swE + wo1 + kink) + e[0] * eE;
    const oy = d[1] * jE + rE + w[1] * wE + sd[1] * (swE + wo1) + e[1] * eE + wo2;
    const oz = d[2] * jE + w[2] * wE + sd[2] * (swE + wo1) + e[2] * eE;
    const vx = d[0] * jV + w[0] * wV + e[0] * eV, vy = d[1] * jV + rV + w[1] * wV + e[1] * eV, vz = d[2] * jV + w[2] * wV + e[2] * eV;
    const u = a / L;
    const alpha = (this.o.opacity ?? P.opacity) * sst(0, P.tin, a) * (1 - sst((P.fo + 0.75 * (1 - P.fo)) * L, L, a)) * (1 - P.thin * u);
    const rot = 6.2832 * h(12) + (h(13) - 0.5) * 0.8 * a;
    let fy = oy, fvy = vy;
    if (this.o.floor !== undefined) {   // ride over the floor: the puff's lowest lobe stays above it
      const y0 = (this.local ? this.at[si][1] : this.atW[si][1]) + oy, lo = this.o.floor + 0.55 * size;
      if (y0 < lo) { fy = lo - (y0 - oy); fvy = Math.max(0, vy); }
    }
    let lit: V3, shd: V3, glow = 0;
    const cl = this.cols;
    if (kind === "smoke") {
      const dk = this.o.dark ?? 1, k = 1 - (1 - Math.pow(u, 0.9)) * dk;
      lit = mix3(cl ? cl[0] : PAL.smokeLit0, PAL.smokeLit1, k); shd = mix3(cl ? cl[1] : PAL.smokeShd0, PAL.smokeShd1, k);
    } else if (cl) { lit = cl[0]; shd = cl[1]; }
    else if (kind === "chuff") { lit = PAL.chuffLit; shd = PAL.chuffShd; }
    else { lit = PAL.steamLit; shd = PAL.steamShd; }
    if (kind === "burst") glow = (this.o.glow ?? 1) * burstFire(t, this.start) * Math.exp(-a / 0.16) * 0.6;
    let st = this.o.stretch ?? P.stretch;
    if (jet > 0) { const vl = Math.hypot(vx, fvy, vz) || 1; st = Math.max(st, (0.8 * size * jet * Math.exp(-a / 0.25)) / vl); }
    this.out(si, ox, fy, oz, size, vx * st, fvy * st, vz * st, glow, rot, alpha, h(15), this.o.pull ?? P.pull, lit, shd);
  }

  /** the far boiler explosion: an orange flash, then a fat, ragged, low dome of white steam and dark soot (about 1.6
   *  times wider than tall) leaning downwind, a white spray ring running out over the water, and wreckage on arcs */
  private blast(t: number) {
    const H = this.size, tau = t - this.start, s = this.seed, w = this.wind;
    this.posDebris(tau);
    if (tau < 0 || tau > this.life) return;
    // Rick's blast: a blinding white-hot core with an orange rim, rolling up into a rust-brown smoke mushroom (no white steam)
    const stL = lin("#c27446"), stS = lin("#6b3524"), wL = lin("#fffbe8"), wS = lin("#ffb43c");
    const fade = (1 - sst(this.life * 0.4, this.life, tau)) * sst(0, 0.05, tau), pull = this.o.pull ?? this.P.pull;
    const flash = 1 - sst(0.9, 2.4, tau);   // the fire burns white-hot for about a second, then dies into brown smoke
    const put = (i: number, x: number, y: number, z: number, size: number, alpha: number, lit: V3, shd: V3, vy: number, glow = 0) => {
      const dr = tau * (0.2 + (0.8 * Math.max(0, y)) / H);
      this.out(0, x + w[0] * dr, y + w[1] * dr, z + w[2] * dr, size, 0, vy * 0.03, 0, glow, 6.2832 * hsh(s, i, 12) + 0.04 * tau, alpha * fade, hsh(s, i, 15), pull, lit, shd);
    };
    const g = 1 - Math.exp(-tau / 0.5), Hd = H * (0.08 + 0.55 * g + 0.02 * tau), Wd = Hd * 0.82, lean = 0.16 * Math.min(1, tau / 3);
    const gv = ((H * 0.55) / 0.5) * Math.exp(-tau / 0.5);
    // the dome: puffs spread evenly over a flattened half-ellipsoid's skin (a golden-angle spiral, jittered), big enough
    // to overlap into one lumpy mass, plus a few inside. Soot is one coherent dark mass low on the upwind front, never
    // dots scattered through the white.
    const ND = 64, NI = 10;
    for (let i = 0; i < ND + NI; i++) {
      const inner = i >= ND, f = inner ? 0.2 + 0.5 * hsh(s, i, 2) : (i + 0.5) / ND;
      const el = Math.asin(Math.min(0.98, inner ? f : 0.04 + 0.94 * f)), th = inner ? 6.2832 * hsh(s, i, 1) : i * 2.39996 + 0.5 * hsh(s, i, 1);
      const rr = inner ? 0.45 : 0.86 + 0.2 * hsh(s, i, 3);
      const x = Math.cos(th) * Math.cos(el) * Wd * rr, z = Math.sin(th) * Math.cos(el) * Wd * rr, y = Math.sin(el) * Hd * rr * 0.92;
      const yr = y / Math.max(Hd, 1e-3), front = Math.sin(th) > -0.2 && Math.cos(th) < 0.55;
      const soot = yr < 0.5 || (front && yr < 0.62) || inner ? 1 : 0;   // one dark band of soot round the lower dome, white steam on top
      let lit = soot ? lin("#7a4a36") : stL, shd = soot ? lin("#3c2320") : stS;
      const hot = flash * (inner ? 1 : 1 - 0.45 * yr);
      if (hot > 0) { lit = mix3(lit, hot > 0.55 ? wL : PAL.flashLit, hot); shd = mix3(shd, PAL.flashShd, hot); }
      const sz = Hd * (0.42 + 0.16 * hsh(s, i, 4)) * (1 - 0.2 * yr);
      put(i, x + lean * y, y, z, sz, 1, lit, shd, gv * yr, 0.5 * Math.max(0, hot));
    }
    // the flash core at the foot: a fireball in the first frames, burning out into soot
    const fg = 1 - Math.exp(-tau / 0.1);
    for (let i = 0; i < 16; i++) {
      const k = 100 + i, th = 6.2832 * hsh(s, k, 1), rr = H * 0.2 * fg * hsh(s, k, 2);
      const lit = mix3(stL, wL, flash), shd = mix3(stS, wS, flash);
      put(k, Math.cos(th) * rr, H * (0.06 + 0.28 * fg * hsh(s, k, 5)), Math.sin(th) * rr + H * 0.08, H * (0.2 + 0.26 * fg) * (0.8 + 0.4 * hsh(s, k, 3)), 1 - sst(1.6, 4, tau), lit, shd, 0, 1.6 * flash);
    }
    // the spray ring: a low, continuous white band of overlapping puffs running out over the water and falling back
    const rg = 1 - Math.exp(-tau / 0.9), Rr = H * (0.12 + 0.55 * rg), ra = 1 - sst(1.8, 5, tau);
    for (let i = 0; i < 40; i++) {
      const k = 200 + i, th = (6.2832 * (i + 0.3 * hsh(s, k, 1))) / 40;
      put(k, Math.cos(th) * Rr, H * 0.02 * (1 + Math.sin(3.1416 * Math.min(1, tau / 2))), Math.sin(th) * Rr, H * (0.05 + 0.02 * hsh(s, k, 2)) * (0.5 + 0.5 * rg), ra * 0.7, lin("#f3e6d2"), lin("#b9a088"), 0);
    }
  }

  /** the wreckage of the far blast (kind blast): planks, a bent stack section, paddle buckets, the pilot-house roof */
  private debris: { m: THREE.Object3D; v: V3; w: V3; p0: V3 }[] = [];
  private makeDebris() {
    const H = this.size, k = (H / 100) * 2.6, s = this.seed;
    const std = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
    const wood = std("#8a5a36"), woodDk = std("#5e3c26"), iron = std("#2c2a34"), red = std("#b8382c"), white = std("#efe6d6");
    const add = (o: THREE.Object3D) => { this.group.add(o); return o; };
    const bx = (x: number, y: number, z: number, m: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(x * k, y * k, z * k), m);
    const parts: THREE.Object3D[] = [];
    for (let i = 0; i < 6; i++) parts.push(add(bx(5 + 2 * hsh(s, i, 60), 0.5, 1.0, i % 2 ? wood : woodDk)));
    { const g = new THREE.Group(); const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.8 * k, 0.8 * k, 5 * k, 14), iron); c1.position.y = 2.5 * k; g.add(c1);
      const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.8 * k, 0.8 * k, 3.5 * k, 14), iron); c2.position.set(1.2 * k, 6 * k, 0); c2.rotation.z = -0.6; g.add(c2); parts.push(add(g)); }
    for (let i = 0; i < 3; i++) parts.push(add(bx(4, 0.4, 1.4, red)));
    { const g = new THREE.Group(); g.add(bx(6, 0.4, 5, white)); const tr = bx(6.4, 0.5, 0.4, red); tr.position.z = 2.6 * k; g.add(tr); const tr2 = tr.clone(); tr2.position.z = -2.6 * k; g.add(tr2); parts.push(add(g)); }
    for (let i = 0; i < 2; i++) parts.push(add(bx(3, 3, 0.4, woodDk)));
    parts.forEach((m, i) => {
      const th = 6.2832 * ((i + 0.5 * hsh(s, i, 61)) / parts.length), up = 0.55 + 0.35 * hsh(s, i, 62), sp = (H / 100) * (26 + 20 * hsh(s, i, 63));
      const v: V3 = [Math.cos(th) * Math.sqrt(1 - up * up) * sp, up * sp * 1.3, Math.sin(th) * Math.sqrt(1 - up * up) * sp];
      const wv: V3 = [(hsh(s, i, 64) - 0.5) * 6, (hsh(s, i, 65) - 0.5) * 6, (hsh(s, i, 66) - 0.5) * 6];
      m.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) { me.castShadow = false; } });
      this.debris.push({ m, v, w: wv, p0: [0, H * 0.05, 0] });
    });
    // their outlines: the kit's inverted-hull ink, as on the far scenery
    for (const d of this.debris) inkOutline(d.m, { width: 0.06 * (H / 100), min: 2.6, max: 5 });
  }
  private posDebris(tau: number) {
    if (this.o.kind !== "blast") return;
    if (!this.debris.length) this.makeDebris();
    const H = this.size, G = 9.8 * (H / 100), w = this.wind;
    for (const d of this.debris) {
      const a = Math.max(0, tau), y = d.p0[1] + d.v[1] * a - 0.5 * G * a * a;
      d.m.visible = tau > 0.05 && y > -H * 0.02;
      d.m.position.set(d.p0[0] + d.v[0] * a + w[0] * a * 0.5, y, d.p0[2] + d.v[2] * a + w[2] * a * 0.5);
      d.m.rotation.set(d.w[0] * a, d.w[1] * a, d.w[2] * a);
      d.m.position.add(new THREE.Vector3(...this.at[0]));
    }
  }

  /** append one puff: offset (ox, oy, oz) from source si, in world axes (space world) or the parent's (space local) */
  private out(si: number, ox: number, oy: number, oz: number, size: number, vx: number, vy: number, vz: number, glow: number, rot: number, alpha: number, seed: number, pull: number, lit: V3, shd: V3) {
    if (alpha < 0.004 || size <= 0) return;
    let x: number, y: number, z: number;
    if (this.local) {
      const p = this.at[si]; _v.set(p[0] + ox, p[1] + oy, p[2] + oz).applyMatrix4(this.group.matrixWorld); x = _v.x; y = _v.y; z = _v.z;
      _v.set(vx, vy, vz).transformDirection(this.group.matrixWorld).multiplyScalar(Math.hypot(vx, vy, vz) * this.sc); vx = _v.x; vy = _v.y; vz = _v.z;
      size *= this.sc;
    } else { const p = this.atW[si]; x = p[0] + ox; y = p[1] + oy; z = p[2] + oz; }
    if ((N + 1) * STR > BUF.length) { const nb = new Float32Array(BUF.length * 2); nb.set(BUF); BUF = nb; }
    const f = BUF, o = N * STR;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = size; f[o + 4] = vx; f[o + 5] = vy; f[o + 6] = vz; f[o + 7] = glow;
    f[o + 8] = rot; f[o + 9] = Math.min(1, alpha); f[o + 10] = seed; f[o + 11] = pull;
    f[o + 12] = lit[0]; f[o + 13] = lit[1]; f[o + 14] = lit[2]; f[o + 15] = shd[0]; f[o + 16] = shd[1]; f[o + 17] = shd[2];
    N++;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// the puff layer: one instanced card mesh per scene root, depth-sorted every frame
const VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec4 iA; attribute vec4 iB; attribute vec4 iV; attribute vec3 iLit; attribute vec3 iShd;
uniform vec3 uSun; uniform float uInkPass;
varying vec2 vP; varying vec2 vAx; varying vec3 vSun; varying vec3 vLit; varying vec3 vShd; varying float vAlpha; varying float vGlow;
varying vec3 vL0; varying vec3 vL1; varying vec3 vL2; varying vec3 vL3;
float hh(float s, float c) { return fract(sin(s * 12.9898 + c * 78.233) * 43758.5453); }
vec3 sat(float s, float a, float c, float sp) { float d = (0.16 + 0.07 * hh(s, c)) * sp, r = 0.15 + 0.08 * hh(s, c + 1.0); return vec3(d * cos(a), d * sin(a) - 0.02, min(r, 0.47 - d)); }
void main() {
  vec4 mvPosition = viewMatrix * vec4(iA.xyz, 1.0);
  float d = max(-mvPosition.z, 1e-3);
  float pull = min(iB.w * iA.w, d * 0.6), k = (d - pull) / d;
  mvPosition.xyz *= k;
  float size = iA.w * k;
  vec2 sv = (viewMatrix * vec4(iV.xyz, 0.0)).xy * k;
  float sl = length(sv);
  vec2 ax = vec2(cos(iB.x), sin(iB.x));
  if (sl > 1e-4) { vec2 vd = sv / sl; if (dot(vd, ax) < 0.0) vd = -vd; ax = normalize(mix(ax, vd, smoothstep(0.03, 0.4, sl / size)) + vec2(1e-5, 0.0)); }
  vec2 ay = vec2(-ax.y, ax.x);
  // four silhouettes picked by the seed (round, oval, three-lobe, wispy tail), each stretched 0.75..1.3 on its own axis
  float s = iB.z * 157.0, a0 = hh(s, 1.0) * 6.2832, ty = floor(hh(s, 11.0) * 4.0);
  float asp = ty == 1.0 ? 1.25 + 0.1 * hh(s, 9.0) : 0.8 + 0.3 * hh(s, 9.0);
  float infl = uInkPass > 0.5 ? 1.18 : 1.0;
  mvPosition.xy += (ax * position.x * (size * asp + sl) + ay * position.y * size / sqrt(asp)) * infl;
  gl_Position = projectionMatrix * mvPosition;
  vP = position.xy * infl; vAx = ax; vLit = iLit; vShd = iShd; vAlpha = iB.y; vGlow = iV.w;
  vSun = normalize((viewMatrix * vec4(uSun, 0.0)).xyz);
  float sp = ty == 0.0 ? 0.55 : ty == 2.0 ? 1.3 : 1.0;
  vL0 = vec3(-0.04 * cos(a0), -0.04 * sin(a0) - 0.03, ty == 0.0 ? 0.36 : 0.3);
  vL1 = sat(s, a0, 2.0, sp);
  vL2 = sat(s, a0 + 2.0944 + (hh(s, 4.0) - 0.5) * 0.8, 5.0, sp);
  vL3 = sat(s, a0 + 4.1888 + (hh(s, 7.0) - 0.5) * 0.8, 8.0, sp);
  if (ty == 3.0) vL3 = vec3(0.3 * cos(a0 + 3.1416), 0.3 * sin(a0 + 3.1416), 0.11);
  #include <fog_vertex>
}`;
const FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform vec3 uFire; uniform float uSoft; uniform float uEdge; uniform float uExpo; uniform float uInkPass; uniform float uInkPx; uniform vec3 uInk;
uniform vec3 uSky; uniform vec3 uWarm;
varying vec2 vP; varying vec2 vAx; varying vec3 vSun; varying vec3 vLit; varying vec3 vShd; varying float vAlpha; varying float vGlow;
varying vec3 vL0; varying vec3 vL1; varying vec3 vL2; varying vec3 vL3;
const float KS = 9.0;
void lobe(vec3 L, inout vec3 ns, inout float ws) {
  vec2 d = (vP - L.xy) / L.z; float h = 1.0 - dot(d, d), w = exp(KS * h);
  ws += w; ns += w * vec3(d, sqrt(max(h, 0.0)));
}
void main() {
  vec3 ns = vec3(0.0); float ws = 0.0;
  lobe(vL0, ns, ws); lobe(vL1, ns, ws); lobe(vL2, ns, ws); lobe(vL3, ns, ws);
  float hs = log(ws) / KS, fw = max(fwidth(hs), 1e-4);
  if (uInkPass > 0.5) {
    // the ink pass: the puff's silhouette grown by uInkPx pixels, drawn under every fill, so only the outer edge of the
    // whole cloud shows it (an inverted hull for cards); soft blue-grey, never darker than needed
    float ia = smoothstep(-uInkPx * fw - fw, -uInkPx * fw, hs) * pow(vAlpha, 4.0);
    if (ia < 0.01) discard;
    vec3 ink = min(uInk, vShd * 0.6);
    gl_FragColor = vec4(ink * uExpo, ia * 0.9);
  } else {
    float a = smoothstep(0.0, max(uSoft, 1.5 * fw), hs) * vAlpha;
    if (a < 0.004) discard;
    vec3 n = normalize(ns);
    vec3 nv = vec3(vAx.x * n.x - vAx.y * n.y, vAx.y * n.x + vAx.x * n.y, n.z);
    float l = 0.8 * dot(nv, vSun) + 0.38 * nv.y - 0.04;
    // three-tone toon ramp: violet shadow, a cool mid, the warm lit tone
    vec3 mid = mix(vShd, vLit, 0.62) * vec3(0.98, 0.98, 1.03);
    vec3 c = mix(vShd, mid, smoothstep(-0.3, -0.12, l));
    c = mix(c, vLit, smoothstep(0.28, 0.42, l));
    float lum = dot(vLit, vec3(0.3, 0.55, 0.15));
    // sky bounce on the underside, a warm sunset rim on the top edge
    c = mix(c, uSky * (0.45 + 0.55 * lum), 0.22 * clamp(-nv.y * 1.5, 0.0, 1.0));
    float rim = 1.0 - smoothstep(0.08, 0.6, n.z);
    float top = smoothstep(0.3, 0.75, nv.y) * smoothstep(0.15, 0.8, 1.0 - n.z);
    c = mix(c, uWarm * max(lum, 0.6), 0.4 * top);
    c = mix(c, vShd * 0.9, rim * uEdge * (1.0 - top));
    c = mix(c, uFire, vGlow * (0.4 + 0.4 * clamp(0.5 - 0.5 * nv.y, 0.0, 1.0)));
    gl_FragColor = vec4(c * uExpo, a);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

let MAT: THREE.ShaderMaterial | null = null, INKM: THREE.ShaderMaterial | null = null;
const _res = new THREE.Vector2();
const mkMat = (ink: boolean) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: true, fog: true,
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uSun: { value: SUN }, uFire: { value: new THREE.Color("#ff9a3c") }, uSoft: { value: 0.05 }, uEdge: { value: 0.22 }, uExpo: { value: 1.04 },
    uInkPass: { value: ink ? 1 : 0 }, uInkPx: { value: 1.4 }, uInk: { value: new THREE.Color("#5a6688") }, uSky: { value: new THREE.Color("#8fb6e8") }, uWarm: { value: new THREE.Color("#ffd2a0") } },
});
/** the shared puff material (uniforms: uSoft edge softness, uEdge darker rim 0..1, uExpo brightness, uSky bounce, uWarm top rim) */
export const puffMaterial = () => MAT ?? (MAT = mkMat(false));
/** the ink pass under the puffs (uniforms: uInk colour, uInkPx line width in px of a 960-high frame) */
export const puffInkMaterial = () => INKM ?? (INKM = mkMat(true));

class Layer {
  readonly geo = new THREE.InstancedBufferGeometry();
  readonly mesh: THREE.Mesh;
  readonly ink: THREE.Mesh;
  private cap = 0;
  private A!: THREE.InstancedBufferAttribute; private B!: THREE.InstancedBufferAttribute; private V!: THREE.InstancedBufferAttribute;
  private Lt!: THREE.InstancedBufferAttribute; private Sh!: THREE.InstancedBufferAttribute;
  constructor() {
    const q = new THREE.PlaneGeometry(1, 1);
    this.geo.setIndex(q.getIndex()); this.geo.setAttribute("position", q.getAttribute("position"));
    this.grow(512);
    this.mesh = new THREE.Mesh(this.geo, puffMaterial());
    this.mesh.name = "steam puffs"; this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; this.mesh.userData.noInk = true;
    this.mesh.castShadow = false; this.mesh.receiveShadow = false;
    this.ink = new THREE.Mesh(this.geo, puffInkMaterial());
    this.ink.name = "steam ink"; this.ink.frustumCulled = false; this.ink.renderOrder = 9; this.ink.userData.noInk = true;
    const base = (puffInkMaterial().uniforms.uInkPx.value as number);
    this.ink.onBeforeRender = (r) => { r.getDrawingBufferSize(_res); puffInkMaterial().uniforms.uInkPx.value = base * Math.max(0.5, _res.y / 960); };
    this.mesh.add(this.ink);
  }
  private grow(n: number) {
    let c = this.cap || 512; while (c < n) c *= 2; if (c === this.cap) return; this.cap = c;
    const at = (k: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(c * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.A = at(4); this.B = at(4); this.V = at(4); this.Lt = at(3); this.Sh = at(3);
    this.geo.setAttribute("iA", this.A); this.geo.setAttribute("iB", this.B); this.geo.setAttribute("iV", this.V); this.geo.setAttribute("iLit", this.Lt); this.geo.setAttribute("iShd", this.Sh);
  }
  /** writes puffs [from, from+n) of BUF, sorted far to near from the camera */
  write(from: number, n: number, cam: THREE.Camera) {
    this.grow(n);
    const e = cam.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], fx = -e[8], fy = -e[9], fz = -e[10];
    const idx: number[] = [], dep = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const o = (from + i) * STR, dz = (BUF[o] - cx) * fx + (BUF[o + 1] - cy) * fy + (BUF[o + 2] - cz) * fz;
      if (dz < -BUF[o + 3]) continue;
      dep[i] = dz; idx.push(i);
    }
    idx.sort((a, b) => dep[b] - dep[a] || a - b);
    const A = this.A.array as Float32Array, B = this.B.array as Float32Array, V = this.V.array as Float32Array, Lt = this.Lt.array as Float32Array, Sh = this.Sh.array as Float32Array;
    idx.forEach((i, j) => {
      const o = (from + i) * STR;
      A[j * 4] = BUF[o]; A[j * 4 + 1] = BUF[o + 1]; A[j * 4 + 2] = BUF[o + 2]; A[j * 4 + 3] = BUF[o + 3];
      V[j * 4] = BUF[o + 4]; V[j * 4 + 1] = BUF[o + 5]; V[j * 4 + 2] = BUF[o + 6]; V[j * 4 + 3] = BUF[o + 7];
      B[j * 4] = BUF[o + 8]; B[j * 4 + 1] = BUF[o + 9]; B[j * 4 + 2] = BUF[o + 10]; B[j * 4 + 3] = BUF[o + 11];
      Lt[j * 3] = BUF[o + 12]; Lt[j * 3 + 1] = BUF[o + 13]; Lt[j * 3 + 2] = BUF[o + 14];
      Sh[j * 3] = BUF[o + 15]; Sh[j * 3 + 1] = BUF[o + 16]; Sh[j * 3 + 2] = BUF[o + 17];
    });
    const m = idx.length;
    for (const a of [this.A, this.B, this.V, this.Lt, this.Sh]) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, m) * a.itemSize); a.needsUpdate = true; }
    this.geo.instanceCount = m; this.mesh.visible = m > 0;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
const REG = new Set<Em>();
const LAYERS = new WeakMap<THREE.Object3D, Layer>();
let LAST = "";
const rootOf = (o: THREE.Object3D) => { while (o.parent) o = o.parent; return o; };

/** a puff source on `parent` (see the head of this file). The puffs are drawn by updateAll(t, cam). */
export function emitter(parent: THREE.Object3D, o: EmitterOpts): Emitter {
  const e = new Em(parent, o); REG.add(e); LAST = "";
  return {
    group: e.group, kind: o.kind, opts: o,
    update: (t, cam) => updateAll(t, cam),
    count: (t) => { const n0 = N; e.gen(t); const c = N - n0; N = n0; return c; },
    dispose: () => { REG.delete(e); e.alive = false; e.group.removeFromParent(); LAST = ""; },
  };
}
/** removes every emitter */
export function clearSteam() { for (const e of REG) e.group.removeFromParent(); REG.clear(); LAST = ""; }

/** builds every emitter's puffs for time t and draws them, one far-to-near sorted layer per scene root. Call it once
 *  per frame after anything that moves the emitters' parents (it reads their world matrices). Pure in t and cam. */
export function updateAll(t: number, cam: THREE.Camera) {
  cam.updateMatrixWorld();
  const key = t + "|" + cam.matrixWorld.elements.join(",") + "|" + REG.size;
  if (key === LAST) return; LAST = key;
  const byRoot = new Map<THREE.Object3D, Em[]>();
  for (const e of REG) { const r = rootOf(e.group); const l = byRoot.get(r); if (l) l.push(e); else byRoot.set(r, [e]); }
  for (const [root, list] of byRoot) {
    let L = LAYERS.get(root); if (!L) { L = new Layer(); LAYERS.set(root, L); }
    if (L.mesh.parent !== root) root.add(L.mesh);
    N = 0; for (const e of list) e.gen(t);
    L.write(0, N, cam);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
/** the fusible-plug moment on a boiler built by props2.boiler2() or items.boiler() (front head at z = 0, fire doors at
 *  x = +-0.26, y 0.5, the brick firebox 1.6 m wide): staged in three beats. (1) 0 .. 0.3 s: a sharp jet of small
 *  stretched puffs blasting out of both fire doors and sideways, with a spark of orange and a few soot puffs. (2) It
 *  billows up into big puffs beside the firebox that rise and lean away downwind, clear of the camera. (3) They thin out
 *  and drift off; the boiler top and gauge stay readable and it is clear again by ~1.5 s. Puffs move with the boiler
 *  (space local). Dim the fire with burstFire(t, start). Returns the emitters. */
export function boilerBurst(boiler: THREE.Object3D, o: { start?: number; dur?: number; seed?: number; wind?: V3; scale?: number } = {}): Emitter[] {
  const st = o.start ?? 0, sd = o.seed ?? 11, k = o.scale ?? 1, wind = o.wind ?? [0.35, 0, -1.3], floor = 0, dk = (o.dur ?? 2.4) / 2.4;
  const doors: V3[] = [[-0.26, 0.5, 0.2], [0.26, 0.5, 0.2]], fwd: V3[] = [[-0.38, 0.06, 1], [0.38, 0.06, 1]];
  return [
    // (1) the jet: a tight cone of small stretched puffs shooting out of both fire doors
    emitter(boiler, { kind: "burst", space: "local", start: st, end: st + 0.3, seed: sd, wind: [0, 0, 0], floor, life: 0.65, size: 0.34 * k, rate: 190,
      spread: 0.14, speed: 10, rise: 0.3, stretch: 0.08, glow: 1.4, at: doors, dir: fwd }),
    // a spark of fire at the doors and a few soot puffs thrown out with the jet
    emitter(boiler, { kind: "burst", space: "local", start: st, end: st + 0.14, seed: sd + 2, wind: [0, 0, 0], floor, life: 0.28, size: 0.13 * k, rate: 70,
      spread: 0.35, speed: 7, rise: 0.4, glow: 0, colors: ["#ffe27a", "#ff7a2a"], at: doors, dir: fwd }),
    emitter(boiler, { kind: "burst", space: "local", start: st + 0.03, end: st + 0.28, seed: sd + 3, wind, floor, life: 0.75, size: 0.22 * k, rate: 24,
      spread: 0.3, speed: 5, rise: 1.2, glow: 0, colors: ["#6e5e66", "#3a2e3c"], at: doors, dir: [[-0.5, 0.6, 0.8], [0.5, 0.6, 0.8]] }),
    // (2) the billow: big puffs born where the jets spend themselves, fanning up and out round both sides of the drum
    //     (the gauge and the boiler top stay clear) and leaning away downwind
    emitter(boiler, { kind: "burst", space: "local", start: st + 0.12, end: st + 0.7 * dk, seed: sd + 1, wind, floor, life: 1.2, size: 0.4 * k, rate: 44,
      spread: 0.3, speed: 2.4, rise: 2.0, glow: 0, strength: (te) => 1 - 0.75 * sst(st + 0.35, st + 0.7 * dk, te),
      at: [[-0.7, 0.55, 1.35], [0.7, 0.55, 1.35]], dir: [[-0.9, 1, -0.1], [0.9, 1, -0.1]] }),
  ];
}
