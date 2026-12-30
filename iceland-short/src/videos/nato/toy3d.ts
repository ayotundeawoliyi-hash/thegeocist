// Real 3D "toy" characters (the reference look): a big glossy white sphere head with the face printed on it, a hair cap
// with a front swoosh (or a peaked army cap), a rounded hoodie / jacket body with a waistband, thin limbs, round hands and
// chunky white sneakers. Lit by the scene like everything else (soft two-tone shading, ink outlines from the post pass).
import * as THREE from "three";
import { Outfit, FrontOpts } from "./toon";
import { twoTone } from "./shade";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mats = new Map<string, THREE.Material>();
const mat = (c: string, shiny = 0) => {
  const k = c + "|" + shiny;
  let m = mats.get(k);
  if (!m) { m = shiny ? twoTone(new THREE.MeshPhongMaterial({ color: c, specular: "#ffffff", shininess: shiny })) : twoTone(new THREE.MeshLambertMaterial({ color: c })); mats.set(k, m); }
  return m;
};
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---- the head texture: an equirect map, white, with the face drawn round u = 0.25 (the sphere's +z side) ----
const faces = new Map<string, THREE.CanvasTexture>();
const HEAD = "#f7f5f0";
const faceTex = (expr: string, lid: number, moustache?: string) => {
  const key = `${expr}|${lid}|${moustache ?? ""}`;
  let t = faces.get(key);
  if (!t) {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512;
    const g = cv.getContext("2d")!; g.fillStyle = HEAD; g.fillRect(0, 0, 1024, 512);
    drawFace(g, expr, lid, moustache);
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    faces.set(key, t);
  }
  return t;
};

// the reference face: sleepy half-lidded grey eyes under a dark lid line, thin short brows, an open "D" smile with white
// teeth and a pink tongue (163 px per head radius on the 1024 x 512 equirect map, face centred at u = 0.25)
const INK = "#1c1a22", EYE = "#55565e", MOUTH = "#3a1416", TONGUE = "#ef6f7f";
const drawFace = (g: CanvasRenderingContext2D, expr: string, lid: number, moustache?: string) => {
  const cx = 256, ey = 232, ex = 54, er = 25, my = 300;
  g.lineCap = "round"; g.lineJoin = "round";
  const open = ["shock", "aah"].includes(expr), closed = ["laugh", "yell", "grin", "relief", "relief_open", "smile_closed", "yawn", "pained"].includes(expr);
  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    if (lid >= 1 && !closed) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x - er, ey); g.lineTo(x + er, ey); g.stroke(); }
    else if (closed) { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.arc(x, ey + 10, er * 0.9, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else if (open) { g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(x, ey, er * 1.05, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = EYE; g.beginPath(); g.arc(x, ey + 3, er * 0.45, 0, Math.PI * 2); g.fill(); }
    else { // half-lidded: grey half-disc below a thick lid line (narrower mid-blink)
      const k = lid > 0 ? 0.5 : 1;
      g.fillStyle = EYE; g.beginPath(); g.ellipse(x, ey, er, er * 0.85 * k, 0, 0, Math.PI); g.fill();
      g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(x - er - 3, ey); g.lineTo(x + er + 3, ey); g.stroke();
    }
    // brows: thin, short, set by mood
    const bt = expr === "stern" || expr === "yell" ? 9 : expr === "sad" || expr === "nervous" ? -8 : 0, by = open ? ey - 50 : ey - 40;
    g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(x - s * 18, by + bt); g.quadraticCurveTo(x, by - 6 + (open ? -4 : 0), x + s * 18, by - (expr === "stern" ? 2 : 0)); g.stroke();
  }
  const dmouth = (w: number, h: number) => { // flat top, round bottom, teeth band, tongue
    g.save(); g.beginPath(); g.moveTo(cx - w, my); g.lineTo(cx + w, my); g.ellipse(cx, my, w, h, 0, 0, Math.PI); g.closePath();
    g.fillStyle = MOUTH; g.fill(); g.clip();
    g.fillStyle = "#ffffff"; g.fillRect(cx - w, my - 2, 2 * w, h * 0.3);
    g.fillStyle = TONGUE; g.beginPath(); g.ellipse(cx + w * 0.12, my + h * 0.92, w * 0.55, h * 0.45, 0, 0, Math.PI * 2); g.fill();
    g.restore(); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - w, my); g.lineTo(cx + w, my); g.ellipse(cx, my, w, h, 0, 0, Math.PI); g.closePath(); g.stroke();
  };
  g.strokeStyle = INK; g.lineWidth = 7;
  if (["grin", "laugh", "relief_open", "smile", "wink", "lick", "relief", "smile_closed", "cool"].includes(expr)) dmouth(expr === "laugh" ? 44 : 36, expr === "laugh" ? 40 : 30);
  else if (expr === "yell" || expr === "shock" || expr === "aah") { g.save(); g.beginPath(); g.ellipse(cx, my + 10, 28, 36, 0, 0, Math.PI * 2); g.fillStyle = MOUTH; g.fill(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(cx - 30, my - 28, 60, 14); g.fillStyle = TONGUE; g.beginPath(); g.ellipse(cx, my + 40, 18, 12, 0, 0, Math.PI * 2); g.fill(); g.restore(); g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, my + 10, 28, 36, 0, 0, Math.PI * 2); g.stroke(); }
  else if (expr === "stern" || expr === "sad") { g.beginPath(); g.arc(cx, my + 22, 22, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  else if (expr === "nervous") { g.beginPath(); for (let i = 0; i <= 10; i++) { const x = cx - 24 + i * 4.8, y = my + 4 * Math.sin(i * 1.4); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  else { g.beginPath(); g.moveTo(cx - 16, my); g.lineTo(cx + 16, my - 2); g.stroke(); }
  if (moustache) { g.fillStyle = moustache; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 22, my - 16, 24, 9, s * -0.25, 0, Math.PI * 2); g.fill(); } }
};

// unit cylinder along +y from 0 to 1 (a limb segment): placed between two points each frame
const SEG = new THREE.CylinderGeometry(1, 1, 1, 12, 1).translate(0, 0.5, 0);
const BALL = new THREE.SphereGeometry(1, 20, 14);
const UP = V(0, 1, 0);
const setSeg = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const d = b.clone().sub(a), L = d.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(r, L, r);
};

/** torso: a rounded hoodie / jacket shape (lathe), base at y = 0 */
const torsoGeo = (() => {
  const pts = [[0, 0], [0.17, 0], [0.2, 0.025], [0.212, 0.1], [0.212, 0.26], [0.2, 0.37], [0.165, 0.45], [0.1, 0.5], [0, 0.515]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(28), 32); g.scale(1, 1, 0.82); g.computeVertexNormals(); return g;
})();

export class Toy {
  g = new THREE.Group();
  private head: THREE.Mesh; private headMat: THREE.MeshLambertMaterial;
  private arms: { up: THREE.Mesh; lo: THREE.Mesh; hand: THREE.Mesh; el: THREE.Mesh }[] = [];
  private legs: THREE.Mesh[] = [];
  private body = new THREE.Group(); private headG = new THREE.Group();
  private board: THREE.Mesh;
  constructor(parent: THREE.Object3D, private o: Outfit) {
    const jacket = o.jacket, pants = o.pants, hand = "#4a3428", shoe = "#f2f2ee";
    // legs + sneakers
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(SEG, mat(pants)); this.g.add(leg); this.legs.push(leg); setSeg(leg, V(s * 0.085, 0.07, 0), V(s * 0.085, 0.64, 0), 0.042);
      const sh = new THREE.Mesh(BALL, mat(shoe, 30)); sh.scale.set(0.085, 0.06, 0.135); sh.position.set(s * 0.09, 0.055, 0.04); this.g.add(sh);
      const sole = new THREE.Mesh(BALL, mat("#d6d6d0")); sole.scale.set(0.088, 0.025, 0.14); sole.position.set(s * 0.09, 0.02, 0.04); this.g.add(sole);
    }
    // body
    this.body.position.y = 0.6; this.g.add(this.body);
    const torso = new THREE.Mesh(torsoGeo, mat(jacket)); this.body.add(torso);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.214, 0.06, 32).scale(1, 1, 0.83), mat(shade(jacket, 0.82))); band.position.y = 0.03; this.body.add(band);
    if (o.belt) { const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.216, 0.216, 0.04, 32).scale(1, 1, 0.83), mat(o.belt)); belt.position.y = 0.13; this.body.add(belt);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), mat("#c9a24a", 60)); buckle.position.set(0, 0.13, 0.18); this.body.add(buckle); }
    if (o.buttons) for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(BALL, mat(o.buttons, 60)); b.scale.setScalar(0.014); b.position.set(0, 0.2 + k * 0.08, 0.172 - k * 0.004); this.body.add(b); }
    if (!o.belt && !o.buttons) { // hoodie: kangaroo pocket + drawstrings
      const pk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.03), mat(shade(jacket, 0.9))); pk.position.set(0, 0.11, 0.165); pk.rotation.x = -0.08; this.body.add(pk);
      for (const s of [-1, 1]) { const ds = new THREE.Mesh(SEG, mat("#f4f1ea")); setSeg(ds, V(s * 0.04, 0.44, 0.12), V(s * 0.045, 0.33, 0.165), 0.006); this.body.add(ds); }
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 24).rotateX(Math.PI / 2), mat(o.scarf ?? shade(jacket, 0.88))); collar.position.y = 0.49; this.body.add(collar);
    for (const s of [-1, 1]) { // shoulder caps (sleeve tops)
      const sc = new THREE.Mesh(BALL, mat(jacket)); sc.scale.set(0.07, 0.065, 0.065); sc.position.set(s * 0.185, 0.41, 0); this.body.add(sc);
    }
    // arms: sleeve (upper), forearm, round hand
    for (let k = 0; k < 2; k++) {
      const up = new THREE.Mesh(SEG, mat(jacket)), lo = new THREE.Mesh(SEG, mat(jacket)), el = new THREE.Mesh(BALL, mat(jacket)), hd = new THREE.Mesh(BALL, mat(hand));
      hd.scale.setScalar(0.055); this.g.add(up, lo, el, hd); this.arms.push({ up, lo, hand: hd, el });
    }
    // head: big white sphere with the face; hair cap or army cap on top
    this.headG.position.y = 1.36; this.g.add(this.headG);
    this.headMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: faceTex("neutral", 0) }));
    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 32), this.headMat); this.head.scale.set(1, 0.97, 0.96); this.headG.add(this.head);
    const hair = o.hair ?? "#3a2a20";
    if (o.hat === "cap") {
      const capC = o.cap ?? "#4d563a";
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.31, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.36), mat(capC)); crown.position.y = 0.03; crown.rotation.x = -0.12; this.headG.add(crown);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.27, 0.07, 36, 1, true), mat(shade(capC, 0.8))); band.position.y = 0.2; band.rotation.x = -0.12; this.headG.add(band);
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 24, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.75), mat("#1f2226", 50)); visor.position.set(0, 0.17, 0.2); visor.rotation.x = 0.22; this.headG.add(visor);
      const badge = new THREE.Mesh(BALL, mat("#c9a24a", 80)); badge.scale.set(0.03, 0.03, 0.01); badge.position.set(0, 0.215, 0.265); this.headG.add(badge);
    } else if (o.hat !== "bald") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.306, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), mat(hair)); cap.rotation.x = -0.32; cap.position.set(0, 0.01, -0.02); this.headG.add(cap);
      const quiff = new THREE.Mesh(BALL, mat(hair)); quiff.scale.set(0.2, 0.085, 0.14); quiff.position.set(0.04, 0.27, 0.1); quiff.rotation.set(0.35, 0, -0.18); this.headG.add(quiff);
    } else { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 8, 32, Math.PI * 1.2).rotateX(Math.PI / 2).rotateY(Math.PI * 0.9), mat(hair)); ring.position.y = 0.04; this.headG.add(ring); }
    if (o.beard) { const bd = new THREE.Mesh(new THREE.SphereGeometry(0.303, 40, 16, 0, Math.PI * 2, Math.PI * 0.66, Math.PI * 0.34), mat(o.beard)); this.headG.add(bd); }
    // a clipboard for the prop pose
    this.board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.015), mat("#8a6a44")); this.board.visible = false; this.g.add(this.board);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.24), mat("#f4f1ea")); paper.position.z = 0.009; this.board.add(paper);
    this.g.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    parent.add(this.g);
  }
  /** pose for this frame (t = seconds, i = per-character phase) */
  pose(fo: FrontOpts, t: number, i: number, lid: number) {
    const br = Math.sin(t * 2.1 + i) * 0.006;
    this.body.scale.set(1, 1 + br, 1);
    this.headG.position.y = 1.36 + br * 0.6;
    this.headG.rotation.set(0.02 * Math.sin(t * 1.3 + i), 0.08 * Math.sin(t * 0.7 + i * 2), THREE.MathUtils.degToRad(-(fo.headTilt ?? 0)) + 0.03 * Math.sin(t * 0.9 + i));
    this.headMat.map = faceTex(fo.expr ?? "neutral", Math.round((lid ?? 0) * 2) / 2, this.o.moustache);
    const sway = 0.02 * Math.sin(t * 1.7 + i);
    this.board.visible = fo.prop === "clipboard";
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1, S = V(s * 0.19, 1.02, 0);
      let E = V(s * 0.25, 0.8, 0.02), H = V(s * 0.27 + sway * s, 0.6, 0.05);
      const a = fo.arms, w = fo.wave;
      if (a?.kind === "cross") { E = V(s * 0.25, 0.84, 0.14); H = V(-s * 0.07, 0.9, 0.25); }
      else if (a?.kind === "fists") { const kk = a.k; E = V(s * 0.27, 0.86 + 0.06 * kk, 0.14); H = V(s * 0.17, 0.98 + 0.22 * kk + 0.03 * Math.sin(t * 12 + k * 3), 0.3); }
      else if (a?.kind === "up") { const kk = Math.min(1, a.k * 2.2); E = V(s * (0.25 + 0.06 * kk), 0.8 + 0.45 * kk, 0.03); H = V(s * (0.27 + 0.08 * kk), 0.6 + 0.95 * kk, 0.06); }
      else if (a?.kind === "shrug") { E = V(s * 0.3, 0.85, 0.06); H = V(s * 0.38, 1.0, 0.16); }
      if (w !== undefined && Math.sign(w || 1) === s) { const sw = Math.sin(t * 11 + i) * 0.07; E = V(s * 0.33, 1.14, 0.04); H = V(s * 0.36 + sw, 1.42, 0.08); }
      if (fo.prop === "clipboard" && s > 0) { E = V(0.26, 0.82, 0.14); H = V(0.1, 0.86, 0.26); this.board.position.set(0.04, 0.9, 0.29); this.board.rotation.set(-0.55, 0.15, 0); }
      const A = this.arms[k];
      setSeg(A.up, S, E, 0.04); setSeg(A.lo, E, H, 0.036); A.el.position.copy(E); A.el.scale.setScalar(0.04); A.hand.position.copy(H);
    }
  }
}
