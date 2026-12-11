// Our own flat 2D cast (the Kosovo short's toon painter, copied to ./toon) in hoodies and open vests with a round logo
// badge on the chest; standing in the 3D city as lit camera-facing cards with a thick dark rim and a real silhouette
// shadow. Cards are drawn on demand into cached canvases sized by how big they are on screen (CardPool below).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, Expr, FrontOpts, SideOpts, INK, BADGE, Prop, FACE_MOD, headMetrics } from "./toon";
export type { Expr };
import { drawLogo, FONT, rr, LogoName } from "./logos";
import { NOINK } from "../whitedeath/ink";

export type Who = { o: Outfit; expr: Expr; seed: number };
const LEG = "#4a2c22", SHIRT = "#f4f2ec";
export const CAST2: Record<string, Who> = {
  boss: { o: { jacket: "#6a1fd6", hoodie: true, logo: "yahoo", pants: LEG, boots: "#7b2ff0", hat: "hair", hair: "#7a4a2a", glasses: "sun" }, expr: "grin", seed: 3 },
  bossNight: { o: { jacket: "#c9d8f2", pants: "#c9d8f2", boots: "#7b2ff0", hat: "nightcap", cap: "#6a1fd6", hair: "#7a4a2a", coat: true }, expr: "shock", seed: 3 },
  board1: { o: { jacket: SHIRT, vest: "#6a1fd6", logo: "yahoo", pants: LEG, boots: "#4a1a8a", hat: "hair", hair: "#b9b6bb", glasses: "round" }, expr: "smile", seed: 5 },
  board2: { o: { jacket: SHIRT, vest: "#8a3fe8", logo: "yahoo", pants: LEG, boots: "#4a1a8a", hat: "hair", hair: "#2b2426" }, expr: "bored", seed: 2 },
  board3: { o: { jacket: "#4b1a8c", hoodie: true, logo: "yahoo", pants: LEG, boots: "#222222", hat: "bald", hair: "#9a9590", moustache: "#9a9590" }, expr: "stern", seed: 7 },
  google1: { o: { jacket: SHIRT, vest: "#4285f4", logo: "google-icon", pants: LEG, boots: "#34a853", hat: "hair", hair: "#7a4a2a" }, expr: "smile", seed: 4 },
  google2: { o: { jacket: "#34a853", hoodie: true, logo: "google-icon", pants: "#3b4a6a", boots: "#fbbc05", hat: "hair", hair: "#2a201a", glasses: "round" }, expr: "smile_closed", seed: 6 },
  fb: { o: { jacket: "#1877f2", hoodie: true, logo: "facebook", pants: "#3b4a6a", boots: "#f4f1ea", hat: "hair", hair: "#5a3a26", build: "kid" }, expr: "bored", seed: 8 },
  ms: { o: { jacket: SHIRT, vest: "#00a4ef", logo: "microsoft-icon", pants: LEG, boots: "#7fba00", hat: "bald", glasses: "round", tie: "#f25022" }, expr: "smile", seed: 1 },
  vz: { o: { jacket: "#d0121a", logo: "verizon", pants: "#22242e", boots: "#222222", hat: "hair", hair: "#2b2426", tie: "#16161c" }, expr: "grin", seed: 9 },
  geo: { o: { jacket: "#ff8a1f", hoodie: true, logo: "geocities", pants: "#3b5b9a", boots: "#ffffff", hat: "cap", cap: "#3ad06b", build: "kid" }, expr: "laugh", seed: 10 },
  tumblr: { o: { jacket: "#36465d", hoodie: true, logo: "tumblr", pants: "#22242e", boots: "#7fb6e8", hat: "beanie", cap: "#7fb6e8" }, expr: "smile", seed: 14 },
  hack1: { o: { jacket: "#24222c", hoodie: true, pants: "#1b1a22", boots: "#16161c", hat: "beanie", cap: "#16161c", glasses: "sun" }, expr: "cool", seed: 15 },
  hack2: { o: { jacket: "#2e2b3a", hoodie: true, pants: "#1b1a22", boots: "#16161c", hat: "beanie", cap: "#3a2a4a" }, expr: "whistle", seed: 16 },
  y1: { o: { jacket: SHIRT, vest: "#6a1fd6", logo: "yahoo", pants: LEG, boots: "#7b2ff0", hat: "hair", hair: "#7a4a2a" }, expr: "smile", seed: 11 },
  y2: { o: { jacket: "#8a3fe8", hoodie: true, logo: "yahoo", pants: LEG, boots: "#ffcc00", hat: "hair", hair: "#5a3624" }, expr: "laugh", seed: 12 },
  y3: { o: { jacket: SHIRT, print: "Y!", printCol: "#6a1fd6", pants: LEG, boots: "#4a1a8a", hat: "hair", hair: "#3b2a20" }, expr: "bored", seed: 13 },
  c1: { o: { jacket: "#ff6f61", hoodie: true, pants: "#3b4a6a", boots: "#f4f1ea", hat: "cap", cap: "#2f62c9" }, expr: "smile", seed: 17 },
  c2: { o: { jacket: SHIRT, vest: "#2fbf8a", pants: LEG, boots: "#16161c", hat: "hair", hair: "#c98a3a", glasses: "round" }, expr: "smile_closed", seed: 18 },
  c3: { o: { jacket: "#ffc93c", pants: "#3b3f52", boots: "#5a3b2a", hat: "beret", cap: "#d8343b", hair: "#2a201a" }, expr: "laugh", seed: 19 },
  c4: { o: { jacket: "#4fb3d9", hoodie: true, pants: "#22242e", boots: "#ff6f61", hat: "hair", hair: "#1d1512", build: "kid" }, expr: "grin", seed: 20 },
  c5: { o: { jacket: SHIRT, tie: "#3a4a6a", pants: "#3a4a6a", boots: "#16161c", hat: "tophat", hair: "#8a8580", moustache: "#8a8580" }, expr: "smile", seed: 21 },
  c6: { o: { jacket: "#e85d9e", pants: "#3b3f52", boots: "#f4f1ea", hat: "hair", hair: "#5a3b2a", build: "stout" }, expr: "smile_closed", seed: 22 },
};
// the city's extras: 24 seeded passers-by (no company logos), every one a different mix of colour, hat, build and specs
{
  const JK = ["#ff6f61", "#ffc93c", "#4fb3d9", "#2fbf8a", "#e85d9e", "#a45cff", "#ff8a3a", "#7fc4d9", "#f4f2ec", "#3f6f9d", "#c2553f", "#8bd17c", "#ffd6a5", "#5a6a8a"];
  const PN = ["#3b4a6a", "#3b3f52", "#22242e", "#4a2c22", "#5a6470", "#2f3d52", "#6a5040"];
  const HAIR = ["#1d1512", "#5a3b2a", "#7a4a2a", "#c98a3a", "#2b2426", "#9a9590", "#e0b060"];
  const HATS = ["hair", "hair", "hair", "cap", "beanie", "beret", "bald", "hair", "cap", "tophat"];
  const EX: Expr[] = ["smile", "smile_closed", "grin", "bored", "laugh", "neutral", "whistle"];
  const r = (i: number, s: number) => { const v = Math.sin(i * 91.7 + s * 47.3) * 24634.6345; return v - Math.floor(v); };
  for (let i = 0; i < 24; i++) {
    const pick = <T,>(a: T[], s: number) => a[Math.floor(r(i, s) * a.length) % a.length];
    const jacket = pick(JK, 1), hat = pick(HATS, 2), kind = r(i, 3);
    const o: Outfit = { jacket, pants: pick(PN, 4), boots: pick(["#f4f1ea", "#16161c", "#5a3b2a", "#ff6f61", "#4a7fb5"], 5), hat, hair: pick(HAIR, 6), cap: pick(JK, 7) };
    if (kind < 0.35) o.hoodie = true; else if (kind < 0.55) { o.jacket = "#f4f2ec"; o.vest = jacket; } else if (kind < 0.68) { o.jacket = "#f4f2ec"; o.tie = pick(JK, 8); }
    if (r(i, 9) < 0.25) o.glasses = r(i, 10) < 0.5 ? "round" : "sun";
    if (r(i, 11) < 0.22) o.build = "kid"; else if (r(i, 11) < 0.4) o.build = "stout";
    if (hat === "bald" && r(i, 12) < 0.5) o.moustache = pick(HAIR, 13);
    CAST2["x" + i] = { o, expr: pick(EX, 14), seed: 40 + i };
  }
}
export const EXTRAS = Array.from({ length: 24 }, (_, i) => "x" + i);
BADGE.draw = (g, key, x, y, r) => drawLogo(g, key as LogoName, x - r, y - r, r * 2, r * 2);

/** what a character is doing in a frame */
export type Act = {
  arms?: "up" | "shrug" | "clap" | "fists" | "cross"; armK?: number; wave?: number; prop?: Prop; look?: number; expr?: Expr; blink?: number;
  /** a board held across the chest: cheque (green band), sign (red text on white), struck-out cheque with a new amount */
  cheque?: string; board?: "cheque" | "sign" | "strike"; boardNew?: string;
  /** a round SALE sticker slapped on the chest */
  sticker?: string;
  /** walking: front stroll phase, or a side view walking toward screen +x (dir 1) / -x (-1) */
  stroll?: number; side?: { phase: number; mode?: "march" | "run" | "stand" };
  tilt?: number; headTilt?: number;
  /** talking mouth frame (0 own mouth, 1 half open, 2 open) and extra brow lift (u, - = up) */
  talk?: number; brow?: number; lookY?: number;
  /** sitting (on a chair, sofa or step): the card's soles stay at its foot point */
  sit?: boolean;
  /** with sit: the seat's height above the soles in metres at card scale `seatScale` (feet on the floor, bum on the seat) */
  seat?: number; seatScale?: number;
};
const CW = 600, CH = 1000;
/** paint one character in design space (600 x 1000, soles at y 975) + boards / stickers */
export function paintWho(g: CanvasRenderingContext2D, key: string, a: Act, light?: number) {
  FACE_MOD.talk = a.talk ?? 0; FACE_MOD.brow = a.brow ?? 0; FACE_MOD.lookY = a.lookY ?? 0;
  try { paintWho0(g, key, a, light); } finally { FACE_MOD.talk = 0; FACE_MOD.brow = 0; FACE_MOD.lookY = 0; }
}
function paintWho0(g: CanvasRenderingContext2D, key: string, a: Act, light?: number) {
  const w = CAST2[key];
  if (a.side) {
    const so: SideOpts = { phase: a.side.phase, mode: a.side.mode ?? "march", expr: a.expr ?? w.expr, seed: w.seed, blink: a.blink ?? 0 };
    if (light !== undefined) so.light = light;
    bodySide(new Pen(g), w.o, so);
    return;
  }
  const opts: FrontOpts = { mode: a.sit ? "sit" : a.stroll !== undefined ? "stroll" : "stand", phase: a.stroll ?? 0, expr: a.expr ?? w.expr, seed: w.seed, look: a.look ?? 0, prop: a.prop ?? null, blink: a.blink ?? 0 };
  if (light !== undefined) opts.light = light;
  if (a.sit && a.seat !== undefined) opts.seat = a.seat / (su() * (a.seatScale ?? 1));
  if (a.arms) opts.arms = { kind: a.arms, k: a.armK ?? 1 };
  if (a.wave) opts.wave = a.wave;
  if (a.tilt) opts.tilt = a.tilt;
  if (a.headTilt) opts.headTilt = a.headTilt;
  bodyFront(new Pen(g), w.o, opts);
  const kid = w.o.build === "kid";
  if (a.cheque) { // a big board held across the chest
    const cw = kid ? 250 : 290, ch = cw * 0.45, x = 300 - cw / 2, y = kid ? 640 : 590;
    const kind = a.board ?? "cheque";
    rr(g, x, y, cw, ch, 10); g.fillStyle = kind === "sign" ? "#ffffff" : "#f7f3df"; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    if (kind !== "sign") { g.fillStyle = "#3b8a4c"; g.fillRect(x + 10, y + 10, cw - 20, ch * 0.16); }
    const txt = a.cheque, fs = Math.min(ch * 0.44, (cw * 0.86) / Math.max(2.2, txt.length * 0.62));
    g.font = FONT(900, fs); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = kind === "sign" ? "#d8343b" : "#1b1b1b";
    g.fillText(txt, 300, y + ch * (kind === "sign" ? 0.53 : 0.6));
    if (kind === "strike") {
      g.strokeStyle = "#e23d3d"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(x + 18, y + ch * 0.82); g.lineTo(x + cw - 18, y + ch * 0.3); g.stroke();
      if (a.boardNew) { const bx = 300 + cw * 0.25, by = y - 46; g.save(); g.translate(bx, by); g.rotate(-0.12); rr(g, -92, -40, 184, 80, 12); g.fillStyle = "#ffd23a"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.font = FONT(900, 52); g.fillStyle = INK; g.fillText(a.boardNew, 0, 4); g.restore(); }
    }
    for (const s of [-1, 1]) { g.beginPath(); g.arc(300 + s * cw * 0.42, y + ch * 0.8, 13, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); }
  }
  if (a.sticker) { // a starburst sale sticker on the chest
    const cx = 300, cy = kid ? 690 : 650, R = 92; g.save(); g.translate(cx, cy); g.rotate(-0.18);
    g.beginPath(); for (let i = 0; i < 28; i++) { const an = (i / 28) * Math.PI * 2, r = i % 2 ? R * 0.86 : R; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath();
    g.fillStyle = "#ffd23a"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    g.font = FONT(900, 34); g.fillStyle = "#e23d3d"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SALE", 0, -18); g.font = FONT(900, 30); g.fillStyle = INK; g.fillText(a.sticker, 0, 20); g.restore();
  }
}
/** a thick dark rim around the silhouette so the flat cast stands out from the 3D world */
let scratch: HTMLCanvasElement | null = null;
function rim(cv: HTMLCanvasElement, R: number) {
  if (!scratch) scratch = document.createElement("canvas");
  if (scratch.width < cv.width || scratch.height < cv.height) { scratch.width = cv.width; scratch.height = cv.height; }
  const sg = scratch.getContext("2d")!; sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scratch.width, scratch.height); sg.drawImage(cv, 0, 0);
  const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const w = cv.width, h = cv.height; g.save(); g.filter = "brightness(0)";
  for (let i = 0; i < 16; i++) g.drawImage(scratch, 0, 0, w, h, Math.cos((i / 16) * Math.PI * 2) * R, Math.sin((i / 16) * Math.PI * 2) * R, w, h);
  g.restore(); g.drawImage(scratch, 0, 0, w, h, 0, 0, w, h);
}
function topRow(cv: HTMLCanvasElement) {
  const d = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x += 2) if (d[(y * cv.width + x) * 4 + 3] > 128) return y;
  return 0;
}
/** metres per design unit: an adult's crown stands 1.15 m off the ground (measured once from the boss) */
let SU = 0;
export const su = () => {
  if (SU) return SU;
  const cv = document.createElement("canvas"); cv.width = 300; cv.height = 500; const g = cv.getContext("2d")!; g.setTransform(0.5, 0, 0, 0.5, 0, 0);
  paintWho(g, "board2", {});
  SU = 1.15 / (975 - topRow(cv) / 0.5);
  return SU;
};
/** one-off card (look-dev pages) */
export function drawWho(key: string, a: Act = {}) {
  const RES = 2, cv = document.createElement("canvas"); cv.width = CW * RES; cv.height = CH * RES;
  const g = cv.getContext("2d")!; g.setTransform(RES, 0, 0, RES, 0, 0); paintWho(g, key, a); rim(cv, 4.5 * RES);
  return { cv, tall: 1.15 / su() };
}
const cardMat = (t: THREE.Texture) => {
  const m = new THREE.MeshLambertMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.55, alphaTest: 0.5, side: THREE.DoubleSide });
  return m;
};
let GEO: THREE.PlaneGeometry | null = null;
const cardGeo = () => { if (!GEO) { const s = su(); GEO = new THREE.PlaneGeometry(CW * s, CH * s); GEO.translate(0, (975 - CH / 2) * s, 0); } return GEO; };
export function card(key: string, a: Act = {}) {
  const { cv } = drawWho(key, a);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(cardGeo(), cardMat(t));
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide });
  m.castShadow = true; m.receiveShadow = false; m.layers.set(NOINK); m.renderOrder = 1; m.userData.card = true;
  return m;
}
export function faceCards(root: THREE.Object3D, cam: THREE.Vector3) {
  const p = new THREE.Vector3();
  root.traverse((o) => { if (!o.userData.card) return; o.getWorldPosition(p); const par = o.parent!, inv = new THREE.Quaternion(); par.getWorldQuaternion(inv);
    const yaw = Math.atan2(cam.x - p.x, cam.z - p.z); o.quaternion.copy(inv.invert()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0))); });
}

// ---------------- the per-frame card pool (video) ----------------
export type Put = { who: string; a: Act; p: [number, number, number]; s?: number; dir?: [number, number]; roll?: number; noShadow?: boolean; sq?: number; flip?: boolean };
type Entry = { tex: THREE.CanvasTexture; cv: HTMLCanvasElement; used: number };
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? Math.round(v * 60) / 60 : v));
const TIERS = [0.22, 0.4, 0.7, 1.1, 1.7, 2.4];
export class CardPool {
  root = new THREE.Group();
  private cache = new Map<string, Entry>();
  private meshes: THREE.Mesh[] = [];
  private frame = 0;
  /** self-light of the cards (raised at dusk / night so the cast stays readable) */
  glow = 0.55;
  private get(key: string, k: number, draw: (g: CanvasRenderingContext2D) => void) {
    let e = this.cache.get(key);
    if (!e) {
      const cv = document.createElement("canvas"); cv.width = Math.round(CW * k); cv.height = Math.round(CH * k);
      const g = cv.getContext("2d")!; g.setTransform(k, 0, 0, k, 0, 0); draw(g); rim(cv, Math.max(1.5, 4.5 * k));
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      e = { tex, cv, used: 0 }; this.cache.set(key, e);
      if (this.cache.size > 420) { // evict the least recently used
        const old = [...this.cache.entries()].sort((x, y) => x[1].used - y[1].used).slice(0, 80);
        for (const [kk, ee] of old) { ee.tex.dispose(); this.cache.delete(kk); }
      }
    }
    e.used = this.frame; return e.tex;
  }
  private mesh(i: number) {
    while (this.meshes.length <= i) {
      const ph = new THREE.Texture(); const m = new THREE.Mesh(cardGeo(), cardMat(ph));
      m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: ph, alphaTest: 0.5, side: THREE.DoubleSide });
      m.castShadow = true; m.receiveShadow = false; m.layers.set(NOINK); m.renderOrder = 1; m.frustumCulled = false;
      this.root.add(m); this.meshes.push(m);
    }
    return this.meshes[i];
  }
  /** place this frame's cast; cam = the camera (already positioned) */
  sync(puts: Put[], cam: THREE.PerspectiveCamera, light = 0) {
    this.frame++;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), fy = 1920 / (2 * Math.tan((cam.fov * Math.PI) / 360)), S = su();
    let i = 0;
    for (const u of puts) {
      const sc = u.s ?? 1, d = Math.max(0.3, cam.position.distanceTo(new THREE.Vector3(u.p[0], u.p[1] + 0.6 * sc, u.p[2])));
      const px = (CH * S * sc * fy) / d / CH; // screen px per design unit
      const k = TIERS.find((t) => t >= px * 1.15) ?? TIERS[TIERS.length - 1];
      const mirror = u.flip ? true : u.a.side && u.dir ? u.dir[0] * right.x + u.dir[1] * right.z < 0 : false;
      const key = `${u.who}|${k}|${fkey(u.a)}|${light}`;
      const tex = this.get(key, k, (g) => paintWho(g, u.who, u.a, light || undefined));
      const m = this.mesh(i++); m.visible = true;
      (m.material as THREE.MeshLambertMaterial).map = tex; (m.material as THREE.MeshLambertMaterial).emissiveMap = tex; (m.material as THREE.MeshLambertMaterial).emissiveIntensity = this.glow; (m.customDepthMaterial as THREE.MeshDepthMaterial).map = tex;
      m.castShadow = !u.noShadow;
      m.position.set(...u.p); m.scale.set(mirror ? -sc : sc, sc * (u.sq ?? 1), sc);
      m.rotation.set(0, Math.atan2(cam.position.x - u.p[0], cam.position.z - u.p[2]), u.roll ?? 0, "YXZ");
    }
    for (; i < this.meshes.length; i++) this.meshes[i].visible = false;
  }
}

/** a placed card's head in world space: centre + half extents (m) — for framing checks */
export function headOf(u: Put) {
  const w = CAST2[u.who], sit = !!u.a.sit && !u.a.side;
  const seat = sit && u.a.seat !== undefined ? u.a.seat / (su() * (u.a.seatScale ?? 1)) : undefined;
  const m = headMetrics(w.o, w.seed, sit ? "sit" : "stand", seat), k = su() * (u.s ?? 1);
  return { c: [u.p[0], u.p[1] + m.up * k * (u.sq ?? 1), u.p[2]] as [number, number, number], rx: m.a * k, ry: m.b * k * (u.sq ?? 1) };
}
