// The Kosovo short's 2D characters as flat cards standing in the 3D sets: drawn with toon.ts bodyFront onto pooled
// canvases (resolution by distance), yaw-billboarded to the camera, casting real shadows (alpha-tested depth).
// Extras painted over the card: Apple's crown and chest logo, the EU stars badge, Ireland's tricolour patch.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, headBlob, Outfit, FrontOpts, Expr as TExpr } from "../nato/toon";
import { drawApple, TAU, star } from "./lib";
import type { Pose } from "./toy";

export type Extra = "crown" | "apple" | "eu" | "ie";
export type Who = { o: Outfit; extras: Extra[]; seed: number };

// ---------------- canvas pool (same idea as the Kosovo short) ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
class Pool {
  private live = new Map<string, Entry>(); private free: Entry[] = []; private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) { const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw }; this.reqs.push(r); return r; }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    if (this.free.length > 120) this.free.splice(0, this.free.length - 120);
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        if (i >= 0) e = this.free.splice(i, 1)[0];
        else { const cv = document.createElement("canvas"); cv.width = r.w; cv.height = r.h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; e = { cv, tex, w: r.w, h: r.h }; }
        const g = e.cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g)); rim(e.cv, r.k); e.tex.needsUpdate = true; this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// a thick dark rim around the whole silhouette so the cast pops off the 3D sets
let scratch: HTMLCanvasElement | null = null;
const rim = (cv: HTMLCanvasElement, k: number) => {
  if (!scratch) scratch = document.createElement("canvas");
  if (scratch.width < cv.width || scratch.height < cv.height) { scratch.width = cv.width; scratch.height = cv.height; }
  const sg = scratch.getContext("2d")!; sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, scratch.width, scratch.height); sg.drawImage(cv, 0, 0);
  const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const R = Math.max(2, 9 * k), w = cv.width, h = cv.height;
  g.save(); g.filter = "brightness(0)"; for (let a = 0; a < 16; a++) g.drawImage(scratch, 0, 0, w, h, Math.cos((a / 16) * TAU) * R, Math.sin((a / 16) * TAU) * R, w, h); g.restore();
  g.drawImage(scratch, 0, 0, w, h, 0, 0, w, h);
};

const SU = 0.00216; // 1000 design units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
const tier = (d: number): [number, number, number] => d < 2.4 ? [1500, 2500, 2.5] : d < 5 ? [900, 1500, 1.5] : d < 12 ? [480, 800, 0.8] : d < 30 ? [240, 400, 0.4] : [120, 200, 0.2];

class Card {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; dmat: THREE.MeshDepthMaterial;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat); this.mesh.customDepthMaterial = this.dmat;
    this.mesh.castShadow = true; this.mesh.receiveShadow = false; this.mesh.visible = false; this.mesh.renderOrder = 1;
    parent.add(this.mesh);
  }
}

// ---------------- extras painted over the body ----------------
const INK = "#241726";
const extrasOn = (p: Pen, who: Who, fo: FrontOpts) => {
  const g = p.g, Hb = headBlob(who.seed, 168).b, HH = 2 * Hb, chin = 975 - 0.95 * HH - 0.76 * HH, crown = chin - 2 * Hb;
  const up = fo.arms?.kind === "up" ? 1 : 0; void up;
  for (const x of who.extras) {
    if (x === "crown") {
      const cy = crown + 18, w = 118, h = 70;
      g.save(); g.lineJoin = "round"; g.beginPath(); g.moveTo(300 - w, cy);
      for (let i = 0; i <= 4; i++) { const px = 300 - w + (i * 2 * w) / 4; g.lineTo(px, cy - h - (i % 2 ? -10 : 18)); if (i < 4) g.lineTo(px + w / 4, cy - h * 0.38); }
      g.lineTo(300 + w, cy); g.closePath();
      const gr = g.createLinearGradient(0, cy - h, 0, cy); gr.addColorStop(0, "#ffe27a"); gr.addColorStop(1, "#e2a21f");
      g.fillStyle = gr; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
      g.fillStyle = "#d8a12a"; g.fillRect(300 - w + 6, cy - 22, 2 * w - 12, 16);
      for (let i = 0; i <= 4; i += 2) { const px = 300 - w + (i * 2 * w) / 4; g.fillStyle = "#fff4c2"; g.beginPath(); g.arc(px, cy - h - 20, 10, 0, TAU); g.fill(); g.stroke(); }
      drawApple(g, 300, cy - 32, 34, "#ffffff");
      g.restore();
    }
    const chestX = 300 + 0.16 * HH, chestY = chin + 0.36 * HH;
    if (x === "apple") drawApple(g, chestX, chestY, 46, "#f4f4f6");
    if (x === "eu") { g.fillStyle = "#003399"; g.beginPath(); g.arc(chestX, chestY, 26, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; star(g, chestX + 17 * Math.cos(a), chestY + 17 * Math.sin(a), 4, "#ffcc00"); } }
    if (x === "ie") { const w = 18, h = 24; ["#169b62", "#ffffff", "#ff883e"].forEach((c, i) => { g.fillStyle = c; g.fillRect(chestX - 1.5 * w + i * w, chestY - h, w, 2 * h); }); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(chestX - 1.5 * w, chestY - h, 3 * w, 2 * h); }
  }
};

// ---------------- pose -> 2D front options ----------------
const EXPR: Record<string, TExpr> = { neutral: "neutral", smile: "smile", grin: "grin", laugh: "laugh", shock: "shock", nervous: "nervous", stern: "stern", sad: "sad", cool: "cool", wow: "shock" };
const q = (v: number, n = 20) => Math.round(v * n) / n;
export const toFront = (P: Pose, t: number, seed: number): FrontOpts => {
  const fo: FrontOpts = { expr: (EXPR[P.expr ?? "neutral"] ?? P.expr) as TExpr, mode: P.walk ? "stroll" : "stand", phase: P.walk ? q((t * 1.6 + seed * 0.37) % 1) : 0, seed };
  const ph = (t * 0.37 + seed * 0.173) % 1; fo.blink = ph > 0.955 && P.expr !== "shock" && P.expr !== "wow" && P.expr !== "laugh" ? 1 : 0;
  const k = P.k ?? 1;
  switch (P.arms) {
    case "up": fo.arms = { kind: "up", k: q(Math.min(1, k)) }; break;
    case "shrug": fo.arms = { kind: "shrug", k: 1 }; break;
    case "cross": fo.arms = { kind: "cross", k: 1 }; break;
    case "push": fo.arms = { kind: "fists", k: 1 }; break;
    case "wave": case "point": fo.wave = 1; break;
    case "slam": fo.prop = ["hammer", q(k, 10)]; break;
  }
  if (P.prop === "glass") fo.prop = "clipboard";
  else if (P.prop === "mic" || P.prop === "clipboard" || P.prop === "megaphone" || P.prop === "thumb") fo.prop = P.prop;
  if (P.turn && Math.abs(P.turn) > 0.25) { fo.look = P.turn > 0 ? -1 : 1; }
  return fo;
};

// ---------------- the cast layer ----------------
export type CardPlace = { who: Who; key: string; x: number; y: number; z: number; s: number; P: Pose; t: number; dir?: [number, number] };
export class Cast2D {
  private pool = new Pool(); private cards: Card[] = []; private list: CardPlace[] = [];
  constructor(private parent: THREE.Object3D) {}
  add(c: CardPlace) { this.list.push(c); }
  flush(cam: THREE.Camera) {
    const reqs: Req[] = [];
    while (this.cards.length < this.list.length) this.cards.push(new Card(this.parent));
    for (const c of this.list) {
      const fo = toFront(c.P, c.t, c.who.seed), d = cam.position.distanceTo(new THREE.Vector3(c.x, c.y + 1.2 * c.s, c.z)) / c.s, [w, h, k] = tier(d);
      if (c.dir) { const so = { mode: "march" as const, phase: q((c.t * 1.8 + c.who.seed * 0.31) % 1), expr: fo.expr, seed: c.who.seed, stride: 0.8, blink: fo.blink };
        reqs.push(this.pool.req(`S|${c.key}|${JSON.stringify(so)}`, w, h, k, (p) => bodySide(p, c.who.o, so))); continue; }
      const key = `${c.key}|${JSON.stringify(fo)}`;
      reqs.push(this.pool.req(key, w, h, k, (p) => { bodyFront(p, c.who.o, fo); extrasOn(p, c.who, fo); }));
    }
    this.pool.flush();
    this.cards.forEach((cd, i) => {
      const c = this.list[i]; cd.mesh.visible = !!c;
      if (!c) return;
      const tex = reqs[i].tex!; cd.mat.map = tex; cd.dmat.map = tex;
      const b = (c.P.bounce ?? 0) * Math.abs(Math.sin(c.t * 7 + c.who.seed));
      cd.mesh.position.set(c.x, c.y + b, c.z); cd.mesh.scale.setScalar(c.s);
      if (c.dir) { const R = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0); if (c.dir[0] * R.x + c.dir[1] * R.z < 0) cd.mesh.scale.x = -c.s; }
      cd.mesh.rotation.set(0, Math.atan2(cam.position.x - c.x, cam.position.z - c.z), 0);
    });
    this.list = [];
  }
}
