// Reference-style 3D cartoon person: a big glossy white ball head with a printed face (thick slanted brows, grey
// rounded-rectangle eyes with a dark rim, wide toothy grin), a hair cap, an egg-shaped suit body, thin black stick
// limbs, round black hands and black oval shoes. Posed per frame: stand / sit / walk, arms down / up / point / wave.
import * as THREE from "three";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mats = new Map<string, THREE.Material>();
export const smat = (c: string, rough = 0.6, metal = 0) => {
  const k = `${c}|${rough}|${metal}`;
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }); mats.set(k, m); }
  return m;
};
const INK = "#15151a", EYE = "#4a4b52", MOUTH = "#2a1012";

export type Expr = "smug" | "grin" | "neutral" | "shock" | "sad" | "stern" | "laugh" | "worried";
const faces = new Map<string, THREE.CanvasTexture>();
// the reference face, in soft greys: thick slanted brow bars, framed rounded-rectangle eyes (grey lens, darker pupil),
// a wide rounded-rectangle grin with teeth lines. Drawn on a 1024x512 equirect map, face centred at u = 0.25 (+z side).
const LN = "#36363c", LENS = "#a4a4aa", PUP = "#4c4c54";
const faceTex = (expr: Expr, blink: boolean, glasses: boolean) => {
  const key = `${expr}|${blink}|${glasses}`;
  let t = faces.get(key);
  if (t) return t;
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512;
  const g = cv.getContext("2d")!; g.fillStyle = "#f3f3f1"; g.fillRect(0, 0, 1024, 512);
  g.lineCap = "round"; g.lineJoin = "round";
  g.translate(256, 282); g.scale(0.8, 0.8); g.translate(-256, -270);
  const cx = 256, ey = 236, ex = 52;
  const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, r); };
  for (const s of [-1, 1]) {
    const x = cx + s * ex, w = 70, h = expr === "shock" ? 50 : expr === "smug" ? 34 : 42;
    if (blink || expr === "laugh") { g.strokeStyle = LN; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 24, ey + 4); g.quadraticCurveTo(x, ey - 10, x + 24, ey + 4); g.stroke(); }
    else {
      rr(x, ey, w, h, 10); g.fillStyle = LENS; g.fill(); g.strokeStyle = LN; g.lineWidth = 6; g.stroke();
      const pw = expr === "shock" ? 22 : 30, ph = expr === "shock" ? 22 : h * 0.62;
      g.fillStyle = PUP; rr(x + s * 4, ey + 2, pw, ph, 6); g.fill();
      if (expr === "smug") { g.fillStyle = "#f3f3f1"; g.fillRect(x - w / 2 + 4, ey - h / 2 + 3, w - 8, h * 0.28); g.strokeStyle = LN; g.lineWidth = 6; g.beginPath(); g.moveTo(x - w / 2 + 3, ey - h / 2 + 3 + h * 0.28); g.lineTo(x + w / 2 - 3, ey - h / 2 + 3 + h * 0.28); g.stroke(); }
    }
    // brows: thick slanted bars right above the eyes (inner end lower = confident)
    const tilt = expr === "stern" || expr === "smug" || expr === "grin" ? 12 : expr === "sad" || expr === "worried" ? -12 : expr === "shock" ? -6 : 4;
    const by = ey - (expr === "shock" ? 50 : 38), ix = x - s * 34, ox = x + s * 38;
    g.fillStyle = LN; g.beginPath(); g.moveTo(ix, by + tilt); g.lineTo(ox, by - tilt * 0.5); g.lineTo(ox, by - tilt * 0.5 - 14); g.lineTo(ix, by + tilt - 16); g.closePath(); g.fill();
  }
  if (glasses) { g.strokeStyle = LN; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - ex + 35, ey - 6); g.lineTo(cx + ex - 35, ey - 6); g.stroke(); }
  const my = 312;
  const grin = (w: number, h: number) => { // rounded rectangle, a touch wider on top, teeth lines + a middle line
    g.save(); g.beginPath(); g.moveTo(cx - w, my - h / 2); g.lineTo(cx + w, my - h / 2); g.quadraticCurveTo(cx + w + 4, my + h / 2, cx + w - 12, my + h / 2); g.lineTo(cx - w + 12, my + h / 2); g.quadraticCurveTo(cx - w - 4, my + h / 2, cx - w, my - h / 2); g.closePath();
    g.fillStyle = "#ffffff"; g.fill(); g.clip();
    g.strokeStyle = "#8e8e96"; g.lineWidth = 3; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + i * (w / 3.6), my - h); g.lineTo(cx + i * (w / 3.6), my + h); g.stroke(); }
    g.beginPath(); g.moveTo(cx - w, my + 1); g.lineTo(cx + w, my + 1); g.stroke();
    g.restore(); g.strokeStyle = LN; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - w, my - h / 2); g.lineTo(cx + w, my - h / 2); g.quadraticCurveTo(cx + w + 4, my + h / 2, cx + w - 12, my + h / 2); g.lineTo(cx - w + 12, my + h / 2); g.quadraticCurveTo(cx - w - 4, my + h / 2, cx - w, my - h / 2); g.closePath(); g.stroke();
  };
  if (expr === "smug" || expr === "grin") grin(58, 36);
  else if (expr === "laugh") grin(62, 48);
  else if (expr === "worried") grin(44, 22);
  else if (expr === "shock") { g.fillStyle = "#3a1a1c"; g.beginPath(); g.ellipse(cx, my + 6, 24, 32, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = LN; g.lineWidth = 6; g.stroke(); }
  else if (expr === "sad" || expr === "stern") { g.strokeStyle = LN; g.lineWidth = 7; g.beginPath(); g.arc(cx, my + 26, 26, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  else { g.strokeStyle = LN; g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 24, my); g.lineTo(cx + 24, my - 2); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  // little ear arcs at the sides
  g.strokeStyle = "rgba(54,54,60,0.45)"; g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 196, 262, 16, s > 0 ? Math.PI * 0.55 : Math.PI * -0.45, s > 0 ? Math.PI * 1.45 : Math.PI * 0.45); g.stroke(); }
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; faces.set(key, t);
  return t;
};

export type Look = {
  suit: string; shirt?: string; tie?: string; hair?: string; hairStyle?: "side" | "bald" | "long" | "none";
  glasses?: boolean; lapel?: string; hairLine?: string; hat?: { color: string; label?: string; kind: "hard" | "top" | "crown" }; dress?: boolean; scale?: number;
};
export type Pose = {
  mode?: "stand" | "sit" | "walk"; expr?: Expr; arms?: "down" | "up" | "point" | "wave" | "hips" | "spread" | "hold" | "shake" | "both" | "cheer";
  look?: number; tilt?: number; blink?: boolean; lean?: number; crown?: boolean;
};

const SEG = new THREE.CylinderGeometry(1, 1, 1, 10, 1).translate(0, 0.5, 0);
const BALL = new THREE.SphereGeometry(1, 24, 16);
const UP = V(0, 1, 0);
const setSeg = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const d = b.clone().sub(a), L = d.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(r, L, r);
};
// egg body (lathe), base at y = 0, top at 0.62
const bodyGeo = (() => {
  const pts = [[0, 0], [0.21, 0.0], [0.27, 0.05], [0.29, 0.16], [0.27, 0.32], [0.22, 0.46], [0.15, 0.56], [0, 0.6]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(30), 36); g.scale(1, 1, 0.85); g.computeVertexNormals(); return g;
})();
const plateTex = new Map<string, THREE.CanvasTexture>();
const label = (s: string) => {
  let t = plateTex.get(s); if (t) return t;
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 64; const g = cv.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#1a1a1e"; g.font = "bold 40px 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(s).width; g.save(); g.translate(128, 34); g.scale(Math.min(1, 236 / w), 1); g.fillText(s, 0, 0); g.restore();
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; plateTex.set(s, t); return t;
};

const OUT = new THREE.MeshBasicMaterial({ color: "#1a1a20", side: THREE.BackSide });
const hull = (m: THREE.Mesh, k: number) => { const o = new THREE.Mesh(m.geometry, OUT); o.scale.setScalar(k); o.castShadow = false; m.add(o); };
export class Stick {
  g = new THREE.Group();
  private body = new THREE.Group(); private headG = new THREE.Group();
  private headMat: THREE.MeshStandardMaterial; crownG: THREE.Group | null = null;
  private arms: { up: THREE.Mesh; lo: THREE.Mesh; hand: THREE.Mesh }[] = [];
  private legs: { up: THREE.Mesh; lo: THREE.Mesh; foot: THREE.Mesh }[] = [];
  hold = new THREE.Group(); // attach props to the right hand
  up = new THREE.Group(); // upper body (bows about the hip)
  constructor(parent: THREE.Object3D, private L: Look) {
    const blk = smat("#141418", 0.45); this.g.add(this.up);
    for (let k = 0; k < 2; k++) { const up = new THREE.Mesh(SEG, blk), lo = new THREE.Mesh(SEG, blk), foot = new THREE.Mesh(BALL, smat("#141418", 0.35)); foot.scale.set(0.085, 0.06, 0.14); this.g.add(up, lo, foot); this.legs.push({ up, lo, foot }); }
    this.body.position.y = 0.4; this.up.add(this.body);
    const torso = new THREE.Mesh(bodyGeo, smat(L.suit, 0.85)); this.body.add(torso); hull(torso, 1.025);
    if (!L.dress) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.07, 28, 1, true).scale(1, 1, 0.85), smat(L.suit, 0.8)); col.position.y = 0.6; col.material = new THREE.MeshStandardMaterial({ color: L.suit, roughness: 0.8, side: THREE.DoubleSide }); this.body.add(col);
      // shirt V + tie + lapels on the front of the egg
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.11, 3), smat(L.shirt ?? "#f2f2f0", 0.7)); sh.rotation.z = -Math.PI / 2; sh.scale.set(1.5, 0.8, 1); sh.position.set(0, 0.47, 0.205); sh.rotation.x = -0.45; this.body.add(sh);
      if (L.tie) { const tie = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.02), smat(L.tie, 0.5)); tie.position.set(0, 0.41, 0.232); tie.rotation.x = -0.25; this.body.add(tie); const knot = new THREE.Mesh(BALL, smat(L.tie, 0.5)); knot.scale.set(0.025, 0.022, 0.015); knot.position.set(0, 0.52, 0.2); this.body.add(knot); }
      for (const s of [-1, 1]) { const lap = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.28, 0.01), smat(L.lapel ?? "#c8ccd8", 0.5)); lap.position.set(s * 0.09, 0.4, 0.232); lap.rotation.set(-0.3, 0, s * 0.42); this.body.add(lap); }
      for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(BALL, smat("#d8d8dc", 0.3, 0.4)); b.scale.setScalar(0.014); b.position.set(0, 0.17 + k * 0.08, 0.247); this.body.add(b); }
    }
    for (let k = 0; k < 2; k++) { const up = new THREE.Mesh(SEG, blk), lo = new THREE.Mesh(SEG, blk), hand = new THREE.Mesh(BALL, smat("#141418", 0.35)); hand.scale.setScalar(0.1); this.up.add(up, lo, hand); this.arms.push({ up, lo, hand }); }
    this.up.add(this.hold);
    // head
    this.headG.position.y = 1.36; this.up.add(this.headG);
    this.headMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, envMapIntensity: 0.4, map: faceTex("neutral", false, !!L.glasses) });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 56, 36), this.headMat); head.scale.set(1.04, 0.93, 0.95); this.headG.add(head); hull(head, 1.02);
    const hc = L.hair ?? "#2a2420";
    if (L.hairStyle !== "bald" && L.hairStyle !== "none") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.404, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.34), smat(hc, 0.85)); cap.rotation.x = -0.12; this.headG.add(cap);
      const line = new THREE.Mesh(new THREE.SphereGeometry(0.406, 48, 4, 0, Math.PI * 2, Math.PI * 0.33, Math.PI * 0.06), smat(L.hairLine ?? "#26262c", 0.8)); line.rotation.x = -0.12; this.headG.add(line);
      if (L.hairStyle === "long") { const back = new THREE.Mesh(new THREE.SphereGeometry(0.42, 40, 20, Math.PI * 0.25, Math.PI * 1.5, 0.3, Math.PI * 0.5), smat(hc, 0.8)); back.scale.set(1, 1.15, 1); back.position.y = -0.06; this.headG.add(back); }
    } else if (L.hairStyle === "bald") { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 32, Math.PI * 1.1).rotateX(Math.PI / 2).rotateY(Math.PI * 0.95), smat(hc, 0.7)); ring.position.y = 0.0; this.headG.add(ring); }
    if (L.hat?.kind === "hard") {
      const hm = smat(L.hat.color, 0.35);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.43, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.45), hm); dome.position.y = 0.05; this.headG.add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 36), hm); brim.position.y = 0.1; brim.scale.set(1, 1, 1.05); this.headG.add(brim);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.8), hm); ridge.position.y = 0.46; this.headG.add(ridge);
      if (L.hat.label) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075), new THREE.MeshBasicMaterial({ map: label(L.hat.label), transparent: false })); pl.position.set(0, 0.24, 0.385); pl.rotation.x = -0.45; this.headG.add(pl); }
    } else if (L.hat?.kind === "top") {
      const hm = smat(L.hat.color, 0.5); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 28), hm); top.position.y = 0.55; this.headG.add(top);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 28), hm); brim.position.y = 0.34; this.headG.add(brim);
    } else if (L.hat?.kind === "crown") {
      const gm = smat("#f2c23a", 0.25, 0.85); const cg = new THREE.Group(); this.crownG = cg; this.headG.add(cg); const hg = this.headG; const add = (o: THREE.Object3D) => cg.add(o); void hg;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 28, 1, true), gm); band.position.y = 0.4; add(band);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), gm); sp.position.set(Math.sin(a) * 0.24, 0.52, Math.cos(a) * 0.24); add(sp);
        const gem = new THREE.Mesh(BALL, smat(k % 2 ? "#d8283a" : "#2a7ad8", 0.2, 0.2)); gem.scale.setScalar(0.024); gem.position.set(Math.sin(a) * 0.255, 0.4, Math.cos(a) * 0.255); add(gem); }
    }
    this.g.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    if (L.scale) this.g.scale.setScalar(L.scale);
    parent.add(this.g);
  }
  pose(p: Pose, t: number, i = 0) {
    const mode = p.mode ?? "stand", sit = mode === "sit";
    const ph = t * 7 + i, walk = mode === "walk" ? 1 : 0;
    const br = Math.sin(t * 2.2 + i) * 0.008, bob = walk * Math.abs(Math.sin(ph)) * 0.03;
    const hipY = sit ? 0.5 : 0.42 + bob;
    this.body.position.y = hipY - 0.02; this.body.scale.set(1, 1 + br, 1);
    this.body.rotation.z = walk * 0.04 * Math.sin(ph);
    { const a = p.lean ?? 0; this.up.rotation.x = a; this.up.position.set(0, hipY - hipY * Math.cos(a), -hipY * Math.sin(a)); }
    if (this.crownG) this.crownG.visible = p.crown ?? true;
    this.headG.position.y = hipY + 0.9 + br;
    this.headG.rotation.set(0.04 * Math.sin(t * 1.3 + i) - (sit ? 0.04 : 0), (p.look ?? 0) + 0.07 * Math.sin(t * 0.6 + i * 2), (p.tilt ?? 0) + 0.03 * Math.sin(t * 0.9 + i));
    const blink = p.blink ?? ((t * 0.37 + i * 0.13) % 1 < 0.035);
    this.headMat.map = faceTex(p.expr ?? "neutral", blink, !!this.L.glasses);
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1, H = V(s * 0.11, hipY + 0.02, 0); let K: THREE.Vector3, F: THREE.Vector3;
      if (sit) { K = V(s * 0.13, hipY + 0.02, 0.34); F = V(s * 0.14, 0.04, 0.38); }
      else { const sw = walk * Math.sin(ph + k * Math.PI) * 0.2; K = V(s * 0.11, hipY * 0.52, sw * 0.6 + 0.01); F = V(s * 0.11, 0.05 + walk * Math.max(0, Math.sin(ph + k * Math.PI)) * 0.05, sw); }
      const Lg = this.legs[k]; setSeg(Lg.up, H, K, 0.028); setSeg(Lg.lo, K, F, 0.028); Lg.foot.position.set(F.x, F.y + 0.01, F.z + 0.06);
    }
    const sway = 0.02 * Math.sin(t * 1.7 + i);
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1, S = V(s * 0.24, hipY + 0.42, 0);
      let E = V(s * 0.36, hipY + 0.2, 0.03), Hn = V(s * 0.42 + sway * s, hipY + 0.0, 0.06);
      const a = p.arms ?? (sit ? "spread" : "down");
      if (walk) { const sw = Math.sin(ph + k * Math.PI) * 0.18; E = V(s * 0.34, hipY + 0.2, -sw * 0.5); Hn = V(s * 0.4, hipY + 0.02, -sw); }
      if (a === "up") { E = V(s * 0.42, hipY + 0.7, 0.02); Hn = V(s * 0.5, hipY + 1.05 + 0.03 * Math.sin(t * 9 + k), 0.05); }
      else if (a === "spread") { E = V(s * 0.46, hipY + 0.3, 0.08); Hn = V(s * 0.58, hipY + 0.22, 0.16); }
      else if (a === "hips") { E = V(s * 0.46, hipY + 0.22, -0.02); Hn = V(s * 0.27, hipY + 0.12, 0.08); }
      else if (a === "point" && s > 0) { E = V(0.42, hipY + 0.44, 0.2); Hn = V(0.55, hipY + 0.5, 0.48); }
      else if (a === "wave" && s > 0) { const w = Math.sin(t * 10 + i) * 0.1; E = V(0.44, hipY + 0.62, 0.04); Hn = V(0.52 + w, hipY + 0.95, 0.06); }
      else if (a === "shake" && s > 0) { const w = Math.sin(t * 9) * 0.03; E = V(0.32, hipY + 0.22, 0.2); Hn = V(0.2, hipY + 0.3 + w, 0.5); }
      else if (a === "both") { E = V(s * 0.34, hipY + 0.22, 0.18); Hn = V(s * 0.16, hipY + 0.3, 0.4); }
      else if (a === "cheer") { const w = Math.sin(t * 8 + k * 2) * 0.06; E = V(s * 0.44, hipY + 0.66, 0.04); Hn = V(s * 0.56 + w, hipY + 1.0, 0.08); }
      else if (a === "hold" && s > 0) { E = V(0.38, hipY + 0.2, 0.12); Hn = V(0.36, hipY + 0.26, 0.36); }
      const A = this.arms[k]; setSeg(A.up, S, E, 0.026); setSeg(A.lo, E, Hn, 0.026); A.hand.position.copy(Hn);
      if (s > 0) this.hold.position.copy(Hn);
    }
  }
}
