// 3D toy characters like the reference shorts: a big glossy white ball head with a printed face, a helmet of hair (or a
// crown / judge's wig), a rounded hoodie body with a chest logo, thin dark limbs, round hands and chunky white sneakers.
// Posed every frame: arms (cheer, shrug, cross, point, push, slam, hold, wave, chin), head turn, bounce, expression.
import * as THREE from "three";
import { V, TAU, drawApple, ctex, txt, mesh } from "./lib";

// ---- 2D cartoon look: flat cel shading (3 tones) + thick screen-space ink outlines (inverted hull) ----
const ramp = (() => { const d = new Uint8Array([165, 165, 165, 255, 225, 225, 225, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const cm = new Map<string, THREE.MeshToonMaterial>();
const mat = (c: string, _r = 0, _m = 0) => { void _r; void _m; let m = cm.get(c); if (!m) { m = new THREE.MeshToonMaterial({ color: c, gradientMap: ramp }); cm.set(c, m); } return m; };
const GOLD = () => mat("#f5c33b");
export const OUTLINE = (() => {
  const m = new THREE.MeshBasicMaterial({ color: "#15131a", side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
      vec3 nv = normalize( normalMatrix * vec3( normal ) );
      mvPosition.xyz += nv * 0.0072 * ( -mvPosition.z );
      gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => "apOutline2";
  return m;
})();
const addOutlines = (root: THREE.Object3D) => {
  const list: THREE.Mesh[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent && !(m.geometry instanceof THREE.PlaneGeometry) && !(m.geometry instanceof THREE.CircleGeometry)) list.push(m); });
  for (const m of list) { const o = new THREE.Mesh(m.geometry, OUTLINE); o.castShadow = false; o.receiveShadow = false; o.userData.outline = true; m.add(o); }
};

export type Expr = "neutral" | "smile" | "grin" | "laugh" | "shock" | "nervous" | "stern" | "sad" | "cool" | "wow";
export type Look = {
  top: string; pants?: string; hair?: string | null; skin?: string;
  glasses?: boolean; crown?: boolean; logo?: "apple" | "eu" | "ie" | null; robe?: boolean; tie?: string; wig?: boolean; badge?: string;
};
export type ArmK = "idle" | "up" | "shrug" | "cross" | "point" | "push" | "slam" | "hold" | "wave" | "chin" | "hips";
export type Pose = { arms?: ArmK; k?: number; expr?: Expr; turn?: number; bounce?: number; sweat?: boolean; walk?: number; prop?: "gavel" | "stamp" | "glass" | null; lean?: number };

const SEG = new THREE.CylinderGeometry(1, 1, 1, 12, 1).translate(0, 0.5, 0);
const BALL = new THREE.SphereGeometry(1, 22, 16);
const UP = V(0, 1, 0);
const setSeg = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const d = b.clone().sub(a), L = d.length();
  m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(r, L, r);
};
const shade = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---- faces: 1024 x 512 equirect, face centred at u = 0.25 ----
const INK = "#1c1a22";
const faceCache = new Map<string, THREE.CanvasTexture>();
const faceTex = (expr: Expr, blink: boolean, glasses: boolean, skin: string) => {
  const key = `${expr}|${blink}|${glasses}|${skin}`;
  let t = faceCache.get(key);
  if (!t) {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512;
    const g = cv.getContext("2d")!; g.fillStyle = skin; g.fillRect(0, 0, 1024, 512);
    drawFace(g, expr, blink, glasses);
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; faceCache.set(key, t);
  }
  return t;
};
const drawFace = (g: CanvasRenderingContext2D, e: Expr, blink: boolean, glasses: boolean) => {
  const cx = 256, ey = 222, ex = 56, my = 304, skin = g.fillStyle as string;
  g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK;
  const closed = e === "laugh" || (blink && e !== "shock" && e !== "wow");
  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    if (closed) { // happy / blink: thick upturned arcs with a lash flick
      g.lineWidth = 11; g.beginPath(); g.arc(x, ey + 14, 24, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    } else {
      const big = e === "shock" || e === "wow" ? 1.22 : 1, rx = 27 * big, ry = 33 * big;
      const lookX = e === "nervous" ? -s * 6 : 2, lookY = e === "sad" ? 8 : 4;
      // white of the eye, a soft lower shade
      g.save(); g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, TAU); g.fillStyle = "#ffffff"; g.fill(); g.clip();
      g.fillStyle = "rgba(150,160,190,0.22)"; g.beginPath(); g.ellipse(x, ey - ry * 0.55, rx * 1.2, ry * 0.55, 0, 0, TAU); g.fill();
      // iris + pupil + highlights
      const ir = e === "shock" ? 12 : 17, px = x + lookX, py = ey + lookY;
      const gr = g.createRadialGradient(px - 4, py - 5, 2, px, py, ir); gr.addColorStop(0, "#6b4a36"); gr.addColorStop(1, "#2a1a14");
      g.fillStyle = gr; g.beginPath(); g.arc(px, py, ir, 0, TAU); g.fill();
      g.fillStyle = "#0e0b0d"; g.beginPath(); g.arc(px, py, ir * 0.55, 0, TAU); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(px - ir * 0.35, py - ir * 0.4, ir * 0.34, 0, TAU); g.fill();
      g.beginPath(); g.arc(px + ir * 0.38, py + ir * 0.35, ir * 0.15, 0, TAU); g.fill();
      // eyelids by mood (skin-coloured, drawn inside the eye)
      g.fillStyle = skin;
      if (e === "cool") { g.fillRect(x - rx - 2, ey - ry - 2, 2 * rx + 4, ry * 1.05); }
      else if (e === "stern") { g.beginPath(); g.moveTo(x - rx - 2, ey - ry - 2); g.lineTo(x + rx + 2, ey - ry - 2); g.lineTo(x + rx + 2, ey - ry * (s > 0 ? 0.65 : 0.05)); g.lineTo(x - rx - 2, ey - ry * (s > 0 ? 0.05 : 0.65)); g.fill(); }
      else if (e === "sad" || e === "nervous") { g.beginPath(); g.moveTo(x - rx - 2, ey - ry - 2); g.lineTo(x + rx + 2, ey - ry - 2); g.lineTo(x + rx + 2, ey - ry * (s > 0 ? 0.15 : 0.6)); g.lineTo(x - rx - 2, ey - ry * (s > 0 ? 0.6 : 0.15)); g.fill(); }
      g.restore();
      // outline + lid line
      g.lineWidth = 8; g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, TAU); g.stroke();
      g.lineWidth = 9;
      if (e === "cool") { g.beginPath(); g.moveTo(x - rx - 3, ey + 2); g.lineTo(x + rx + 3, ey + 2); g.stroke(); }
      else if (e === "stern") { g.beginPath(); g.moveTo(x - rx, ey - ry * (s > 0 ? 0.05 : 0.65)); g.lineTo(x + rx, ey - ry * (s > 0 ? 0.65 : 0.05)); g.stroke(); }
      else if (e === "sad" || e === "nervous") { g.beginPath(); g.moveTo(x - rx, ey - ry * (s > 0 ? 0.6 : 0.15)); g.lineTo(x + rx, ey - ry * (s > 0 ? 0.15 : 0.6)); g.stroke(); }
      else { g.beginPath(); g.ellipse(x, ey, rx + 1, ry + 1, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } // a heavier top lid
    }
    // brows: thick, set by mood
    const tilt = e === "stern" ? 12 : e === "sad" || e === "nervous" ? -11 : 0, by = ey - (e === "shock" || e === "wow" ? 66 : 54);
    g.lineWidth = 10; g.beginPath(); g.moveTo(x - s * 24, by + tilt); g.quadraticCurveTo(x, by - 9, x + s * 24, by - tilt * 0.3); g.stroke();
  }
  if (glasses) {
    g.strokeStyle = "#5a5c66"; g.lineWidth = 7;
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(cx + s * ex - 40, ey - 38, 80, 74, 20); g.stroke(); }
    g.beginPath(); g.moveTo(cx - 16, ey - 8); g.quadraticCurveTo(cx, ey - 16, cx + 16, ey - 8); g.stroke();
    g.beginPath(); g.moveTo(cx - ex - 40, ey - 10); g.lineTo(cx - ex - 96, ey - 16); g.moveTo(cx + ex + 40, ey - 10); g.lineTo(cx + ex + 96, ey - 16); g.stroke();
    g.strokeStyle = INK;
  }
  // mouths
  const dm = (w: number, h: number) => {
    g.save(); g.beginPath(); g.moveTo(cx - w, my); g.lineTo(cx + w, my); g.ellipse(cx, my, w, h, 0, 0, Math.PI); g.closePath();
    g.fillStyle = "#4a1a1e"; g.fill(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(cx - w, my - 2, 2 * w, h * 0.32);
    g.fillStyle = "#ef6f7f"; g.beginPath(); g.ellipse(cx, my + h * 0.95, w * 0.55, h * 0.45, 0, 0, TAU); g.fill(); g.restore();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - w, my); g.lineTo(cx + w, my); g.ellipse(cx, my, w, h, 0, 0, Math.PI); g.closePath(); g.stroke();
  };
  g.lineWidth = 7;
  if (e === "grin" || e === "laugh") dm(e === "laugh" ? 44 : 36, e === "laugh" ? 40 : 30);
  else if (e === "smile") { g.beginPath(); g.arc(cx, my - 18, 28, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  else if (e === "cool") { g.beginPath(); g.moveTo(cx - 22, my); g.quadraticCurveTo(cx + 4, my + 10, cx + 26, my - 10); g.stroke(); }
  else if (e === "shock" || e === "wow") { g.save(); g.beginPath(); g.ellipse(cx, my + 10, 24, 32, 0, 0, TAU); g.fillStyle = "#4a1a1e"; g.fill(); g.clip(); g.fillStyle = "#ef6f7f"; g.beginPath(); g.ellipse(cx, my + 36, 16, 11, 0, 0, TAU); g.fill(); g.restore(); g.lineWidth = 6; g.beginPath(); g.ellipse(cx, my + 10, 24, 32, 0, 0, TAU); g.stroke(); }
  else if (e === "stern" || e === "sad") { g.beginPath(); g.arc(cx, my + 24, 22, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
  else if (e === "nervous") { g.beginPath(); for (let i = 0; i <= 10; i++) { const x = cx - 26 + i * 5.2, y = my + 5 * Math.sin(i * 1.5); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  else { g.beginPath(); g.moveTo(cx - 16, my); g.quadraticCurveTo(cx, my + 6, cx + 16, my); g.stroke(); }
  // rosy cheeks
  for (const s of [-1, 1]) { g.fillStyle = "rgba(255,140,150,0.25)"; g.beginPath(); g.ellipse(cx + s * 88, my - 22, 22, 13, 0, 0, TAU); g.fill(); }
};

/** chest print: apple logo / EU stars / shamrock */
const chestTex = (kind: string, top: string) => ctex("ap_chest_" + kind + top, 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  if (kind === "apple") drawApple(g, 128, 128, 150, "#f4f4f6");
  else if (kind === "eu") { g.fillStyle = "#003399"; g.beginPath(); g.arc(128, 128, 100, 0, TAU); g.fill(); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.fillStyle = "#ffcc00"; g.beginPath(); g.arc(128 + 64 * Math.cos(a), 128 + 64 * Math.sin(a), 9, 0, TAU); g.fill(); } }
  else if (kind === "ie") { g.fillStyle = "#e9f7ec"; for (const a of [0, 2.1, 4.2]) { g.beginPath(); g.arc(128 + 34 * Math.sin(a), 110 - 34 * Math.cos(a), 32, 0, TAU); g.fill(); } g.fillRect(122, 120, 12, 80); }
  else txt(g, kind, 128, 128, 60, "#ffffff", { w: 900 });
});

const torsoGeo = (() => {
  const pts = [[0, 0], [0.17, 0], [0.2, 0.025], [0.212, 0.1], [0.212, 0.26], [0.2, 0.37], [0.165, 0.45], [0.1, 0.5], [0, 0.515]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(28), 32); g.scale(1, 1, 0.82); g.computeVertexNormals(); return g;
})();
const robeGeo = (() => {
  const pts = [[0, -0.5], [0.3, -0.5], [0.26, -0.1], [0.22, 0.2], [0.21, 0.32], [0.17, 0.45], [0.1, 0.5], [0, 0.515]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(28), 32); g.scale(1, 1, 0.82); g.computeVertexNormals(); return g;
})();
const headGeo = new THREE.SphereGeometry(0.3, 48, 32);

export class Toy {
  g = new THREE.Group();
  private headG = new THREE.Group(); private body = new THREE.Group();
  private headMat: THREE.MeshToonMaterial;
  private arms: { up: THREE.Mesh; lo: THREE.Mesh; hand: THREE.Mesh }[] = [];
  private legs: { leg: THREE.Mesh; shoe: THREE.Group }[] = [];
  private sweat: THREE.Mesh;
  private props: Record<string, THREE.Object3D> = {};
  private blinkSeed: number;
  constructor(parent: THREE.Object3D, private L: Look, seed = 0) {
    this.blinkSeed = seed;
    const pants = L.pants ?? "#2c2a30", limb = "#3a2a22", top = L.top;
    for (const s of [-1, 1]) {
      const leg = mesh(SEG, mat(L.robe ? top : pants), 0, 0, 0, this.g);
      const shoe = new THREE.Group(); this.g.add(shoe);
      mesh(BALL, mat("#f6f6f2", 0.35), 0, 0.055, 0.04, shoe).scale.set(0.088, 0.062, 0.14);
      mesh(BALL, mat("#cfcfca", 0.6), 0, 0.022, 0.04, shoe).scale.set(0.09, 0.026, 0.145);
      shoe.position.x = s * 0.09; this.legs.push({ leg, shoe });
    }
    this.body.position.y = 0.6; this.g.add(this.body);
    if (L.robe) { mesh(robeGeo, mat(top, 0.7), 0, 0, 0, this.body); mesh(new THREE.ConeGeometry(0.07, 0.16, 3).rotateX(Math.PI), mat("#ffffff", 0.6), 0, 0.4, 0.15, this.body).rotation.x = 0.35; }
    else {
      mesh(torsoGeo, mat(top), 0, 0, 0, this.body);
      mesh(new THREE.CylinderGeometry(0.218, 0.214, 0.06, 32).scale(1, 1, 0.83), mat(shade(top, 0.8)), 0, 0.03, 0, this.body);
      if (!L.tie) { mesh(new THREE.BoxGeometry(0.22, 0.09, 0.03), mat(shade(top, 0.9)), 0, 0.11, 0.165, this.body).rotation.x = -0.08; }
    }
    if (L.tie) { mesh(new THREE.BoxGeometry(0.05, 0.26, 0.02), mat(L.tie, 0.4), 0, 0.3, 0.17, this.body).rotation.x = -0.12; mesh(new THREE.ConeGeometry(0.1, 0.12, 3).rotateZ(Math.PI), mat("#ffffff", 0.5), 0, 0.45, 0.12, this.body); }
    if (L.logo) {
      const lg = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshStandardMaterial({ map: chestTex(L.logo, top), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
      lg.position.set(L.tie ? -0.1 : 0, 0.3, 0.178); lg.rotation.x = -0.12; this.body.add(lg);
    }
    if (L.badge) { mesh(new THREE.BoxGeometry(0.1, 0.06, 0.01), mat(L.badge, 0.4), 0.1, 0.36, 0.17, this.body).rotation.x = -0.2; }
    mesh(new THREE.TorusGeometry(0.1, 0.032, 10, 24).rotateX(Math.PI / 2), mat(L.robe ? "#ffffff" : shade(top, 0.88)), 0, 0.49, 0, this.body);
    for (const s of [-1, 1]) mesh(BALL, mat(top), s * 0.185, 0.41, 0, this.body).scale.set(0.07, 0.065, 0.065);
    for (let k = 0; k < 2; k++) {
      const up = mesh(SEG, mat(top), 0, 0, 0, this.g), lo = mesh(SEG, mat(top), 0, 0, 0, this.g), hand = mesh(BALL, mat(limb, 0.5), 0, 0, 0, this.g);
      hand.scale.setScalar(0.058); this.arms.push({ up, lo, hand });
    }
    // head
    this.headG.position.y = 1.36; this.g.add(this.headG);
    this.headMat = new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: ramp, map: faceTex("neutral", false, !!L.glasses, L.skin ?? "#f7f5f0") });
    const head = mesh(headGeo, this.headMat, 0, 0, 0, this.headG); head.scale.set(1, 0.97, 0.96); head.rotation.y = 0;
    const hair = L.hair === undefined ? "#7a4a2a" : L.hair;
    if (L.wig) {
      for (let i = 0; i < 10; i++) { const a = -Math.PI * 0.8 + (i / 9) * Math.PI * 1.6; mesh(BALL, mat("#f2f0ea", 0.8), Math.sin(a) * 0.27, 0.05 - Math.abs(Math.cos(a)) * 0.02, Math.cos(a) * -0.24, this.headG).scale.setScalar(0.09); }
      mesh(new THREE.SphereGeometry(0.31, 32, 14, 0, TAU, 0, Math.PI * 0.42), mat("#f2f0ea", 0.8), 0, 0.01, -0.02, this.headG).rotation.x = -0.3;
    } else if (hair) {
      const cap = mesh(new THREE.SphereGeometry(0.312, 40, 20, 0, TAU, 0, Math.PI * 0.42), mat(hair, 0.45), 0, 0.012, -0.02, this.headG); cap.rotation.x = -0.36;
      mesh(BALL, mat(hair, 0.45), 0.05, 0.26, 0.12, this.headG).scale.set(0.2, 0.085, 0.14);
    }
    if (L.crown) {
      const cr = new THREE.Group(); cr.position.set(0, 0.25, 0); cr.rotation.x = -0.12; this.headG.add(cr);
      mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.1, 32, 1, true), new THREE.MeshToonMaterial({ color: "#f5c33b", gradientMap: ramp, side: THREE.DoubleSide }), 0, 0.03, 0, cr);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; const sp = mesh(new THREE.ConeGeometry(0.045, 0.14, 8), GOLD(), Math.sin(a) * 0.21, 0.14, Math.cos(a) * 0.21, cr); void sp; mesh(BALL, GOLD(), Math.sin(a) * 0.21, 0.22, Math.cos(a) * 0.21, cr).scale.setScalar(0.03); }
      const gem = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshStandardMaterial({ map: chestTex("apple", "x"), transparent: true, color: "#ffffff" })); gem.position.set(0, 0.035, 0.225); cr.add(gem);
    }
    this.sweat = mesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshStandardMaterial({ color: "#8fd0ff", roughness: 0.1, transparent: true, opacity: 0.9 }), 0.2, 0.16, 0.2, this.headG);
    this.sweat.scale.set(1, 1.4, 0.8); this.sweat.visible = false;
    // props
    const gavel = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), mat("#6b3f22", 0.5), 0, 0.17, 0, gavel); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 14).rotateZ(Math.PI / 2), mat("#7a4a28", 0.4), 0, 0.34, 0, gavel); this.props.gavel = gavel;
    const stamp = new THREE.Group(); mesh(new THREE.SphereGeometry(0.06, 14, 10), mat("#2b2b33", 0.4), 0, 0.2, 0, stamp); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), mat("#2b2b33"), 0, 0.12, 0, stamp); mesh(new THREE.BoxGeometry(0.16, 0.05, 0.11), mat("#c0262d", 0.5), 0, 0.03, 0, stamp); this.props.stamp = stamp;
    const glass = new THREE.Group(); mesh(new THREE.TorusGeometry(0.08, 0.014, 8, 24), mat("#2b2b33", 0.3, 0.5), 0, 0.2, 0, glass); mesh(new THREE.CircleGeometry(0.075, 24), new THREE.MeshStandardMaterial({ color: "#bfe6ff", transparent: true, opacity: 0.35, roughness: 0.05 }), 0, 0.2, 0, glass); mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 8), mat("#2b2b33"), 0, 0.07, 0, glass); this.props.glass = glass;
    for (const k in this.props) { this.props[k].visible = false; this.g.add(this.props[k]); }
    addOutlines(this.g);
    parent.add(this.g);
  }
  /** pose this frame: t = seconds */
  pose(P: Pose, t: number) {
    const i = this.blinkSeed, k = P.k ?? 1;
    const bounce = (P.bounce ?? 0) * Math.abs(Math.sin(t * 7 + i));
    const br = Math.sin(t * 2.1 + i) * 0.006;
    this.body.scale.set(1, 1 + br, 1); this.body.position.y = 0.6 + bounce;
    this.body.rotation.x = P.lean ?? 0;
    this.headG.position.y = 1.36 + br * 0.6 + bounce;
    this.headG.rotation.set(0.03 * Math.sin(t * 1.3 + i) + (P.lean ?? 0) * 0.6, (P.turn ?? 0) + 0.07 * Math.sin(t * 0.7 + i * 2), 0.04 * Math.sin(t * 0.9 + i));
    const ph = (t * 0.37 + i * 0.173) % 1, blink = ph > 0.955;
    this.headMat.map = faceTex(P.expr ?? "neutral", blink, !!this.L.glasses, this.L.skin ?? "#f7f5f0");
    this.sweat.visible = !!P.sweat; if (P.sweat) this.sweat.position.y = 0.16 - ((t * 0.4) % 0.12);
    // legs (walk cycle when walk > 0)
    for (let s = 0; s < 2; s++) {
      const sg = s ? 1 : -1, w = P.walk ? Math.sin(t * 9 + s * Math.PI) * 0.12 * P.walk : 0, lift = P.walk ? Math.max(0, Math.sin(t * 9 + s * Math.PI)) * 0.06 * P.walk : 0;
      const hip = V(sg * 0.085, 0.64 + bounce, 0), foot = V(sg * 0.09, 0.07 + lift + bounce * 0.3, w);
      setSeg(this.legs[s].leg, foot, hip, 0.042); this.legs[s].shoe.position.set(sg * 0.09, lift + bounce * 0.3, w);
    }
    for (const p in this.props) this.props[p].visible = P.prop === p;
    const sway = 0.02 * Math.sin(t * 1.7 + i), by = bounce;
    for (let a = 0; a < 2; a++) {
      const s = a ? 1 : -1, S = V(s * 0.19, 1.02 + by, 0);
      let E = V(s * 0.25, 0.8 + by, 0.02), H = V(s * 0.27 + sway * s, 0.6 + by, 0.05);
      const ak = P.arms ?? "idle";
      if (P.walk) { const sw = Math.sin(t * 9 + (a ? 0 : Math.PI)) * 0.12 * P.walk; E = V(s * 0.25, 0.8, sw * 0.5); H = V(s * 0.27, 0.6, sw); }
      if (ak === "up") { const kk = Math.min(1, k); const wv = 0.05 * Math.sin(t * 10 + a * 2 + i); E = V(s * (0.27 + 0.06 * kk), 0.8 + 0.42 * kk + by, 0.03); H = V(s * (0.3 + 0.1 * kk) + wv, 0.6 + 0.95 * kk + by, 0.06); }
      else if (ak === "shrug") { E = V(s * 0.31, 0.84 + by, 0.06); H = V(s * 0.42, 1.0 + by + 0.04 * k, 0.16); }
      else if (ak === "cross") { E = V(s * 0.25, 0.84 + by, 0.14); H = V(-s * 0.07, 0.9 + by, 0.25); }
      else if (ak === "hips") { E = V(s * 0.34, 0.82 + by, -0.02); H = V(s * 0.2, 0.68 + by, 0.08); }
      else if (ak === "push") { if (s > 0 || true) { E = V(s * 0.2, 0.95 + by, 0.25 * k); H = V(s * 0.14, 1.0 + by, 0.18 + 0.32 * k); } }
      else if (ak === "hold") { E = V(s * 0.24, 0.84 + by, 0.14); H = V(s * 0.16, 0.92 + by, 0.32); }
      else if (ak === "point" && s > 0) { E = V(0.33, 1.06 + by, 0.12); H = V(0.5, 1.2 + by, 0.32); }
      else if (ak === "wave" && s > 0) { const sw = Math.sin(t * 11 + i) * 0.08; E = V(0.33, 1.14 + by, 0.04); H = V(0.36 + sw, 1.42 + by, 0.08); }
      else if (ak === "chin" && s > 0) { E = V(0.24, 0.92 + by, 0.18); H = V(0.07, 1.14 + by, 0.27); }
      else if (ak === "slam" && s > 0) { const up = 1 - k; E = V(0.28, 1.0 + 0.2 * up + by, 0.18); H = V(0.18, 0.9 + 0.62 * up + by, 0.32 + 0.1 * k); }
      const A = this.arms[a];
      setSeg(A.up, S, E, 0.04); setSeg(A.lo, E, H, 0.037); A.hand.position.copy(H);
      if (s > 0 && P.prop) { const pr = this.props[P.prop]; pr.position.copy(H).add(V(0, -0.06, 0)); pr.rotation.set(P.prop === "gavel" ? -1.2 * (1 - k) + 0.2 : 0, 0, P.prop === "gavel" ? -0.3 : 0); }
    }
  }
}
