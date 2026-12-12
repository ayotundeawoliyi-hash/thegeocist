// 3D cast like the reference: white ball head (soft shaded, slightly wider than tall) with a painted face decal,
// an acorn hair cap with a rounded rim, a thin antenna with a coloured ball, an egg torso (lathe) wearing a painted
// brand jacket + a raised round logo badge, thin dark tube arms with ball hands, thin tube legs, squashed-ball shoes.
// Sizes in metres; the figure stands on y = 0 facing +z. Head turn, arm and leg poses are per-frame parameters.
import * as THREE from "three";
import { drawFace, Look, Arms, Legs, PropK, INK } from "./people";
import { drawLogo, FONT, rr, LogoName } from "./logos";

export type Pose3 = { arms: Arms; legs: Legs; headYaw?: number; headTilt?: number; prop?: PropK; propText?: string; walk?: number; lean?: number };

const R = 0.205, HEAD_SX = 1.07;
const LEG_H = 0.33, TOR_H = 0.40, TOR_RX = 0.172;
const NOINK = 3;
const DARK = "#3a241c", LEGC = "#4a2c22";
const U = 0.0135; // one 2D pose unit in metres (2D torso rx 12.2u = 0.165 m)

const matCache = new Map<string, THREE.Material>();
const lam = (col: string) => { const k = "L" + col; let m = matCache.get(k); if (!m) { m = new THREE.MeshLambertMaterial({ color: col }); matCache.set(k, m); } return m; };
const shadeHex = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k >= 1 ? c + (255 - c) * (k - 1) : c * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

/** torso radius at height y (0..TOR_H): a bean, widest a third of the way up, rounded flat-ish bottom, sloping shoulders */
function torsoR(y: number) {
  const s = Math.max(-1, Math.min(1, (y - TOR_H / 2) / (TOR_H / 2)));
  const sup = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), s < 0 ? 3.2 : 2.2)), s < 0 ? 1 / 3.2 : 1 / 2.2);
  return TOR_RX * sup * (1 - 0.2 * (s + 1) / 2);
}
// ---- shared geometry ----
const G = {
  head: new THREE.SphereGeometry(R, 48, 32),
  torso: (() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const s = -1 + (i / 40) * 2;
      pts.push(new THREE.Vector2(Math.max(0.0005, torsoR(TOR_H / 2 + (TOR_H / 2) * s)), TOR_H / 2 + (TOR_H / 2) * s));
    }
    return new THREE.LatheGeometry(pts, 48, Math.PI, Math.PI * 2);
  })(),
  hand: new THREE.SphereGeometry(0.026, 16, 12),
  shoe: new THREE.SphereGeometry(0.036, 18, 12),
  ball: new THREE.SphereGeometry(0.02, 16, 12),
  stalk: new THREE.CylinderGeometry(0.0055, 0.0055, 1, 6),
  badge: new THREE.CylinderGeometry(0.042, 0.042, 0.01, 32),
  badgeFace: new THREE.CircleGeometry(0.038, 32),
};


// ---- textures per look (cached by key) ----
const texCache = new Map<string, THREE.Texture>();
const faceTex = (L: Look) => {
  const k = `face_${L.eyes}_${L.mouth}_${L.brows ? 1 : 0}_${L.blush ? 1 : 0}`;
  let t = texCache.get(k);
  if (!t) {
    // equirect: front (+z) is u = 0.25, the equator is v = 0.5; 1 rad = H / pi px both ways
    const W = 1024, H = 512;
    t = canvasTex(W, H, (g) => { const u = (H / Math.PI) / 15.4 * 0.86; drawFace(g, L, W * 0.25, H * 0.5 - 1.2 * u, u, 0); });
    texCache.set(k, t);
  }
  return t;
};
const torsoTex = (L: Look) => {
  const T = L.top, k = `torso_${T.kind}_${T.col}_${T.col2 ?? ""}_${T.print ?? ""}`;
  let t = texCache.get(k);
  if (t) return t;
  const W = 1024, H = 512, cx = W / 2; // u around (front at the centre), v up (canvas top = torso top)
  t = canvasTex(W, H, (g) => {
    const base = T.kind === "vest" || T.kind === "tee" ? "#f1eee6" : T.col;
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    const line = (x0: number, y0: number, x1: number, y1: number, w: number, c: string) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = c; g.lineCap = "round"; g.stroke(); };
    if (T.kind === "vest") { // a coloured front panel (open in the middle, two pale stripes) from chest to hem
      const x0 = cx - 125, x1 = cx + 125, y0 = 150, y1 = H - 40;
      rr(g, x0, y0, x1 - x0, y1 - y0, 14); g.fillStyle = T.col; g.fill(); g.lineWidth = 6; g.strokeStyle = shadeHex(T.col, 0.55); g.stroke();
      g.fillStyle = "#f1eee6"; g.fillRect(cx - 10, y0, 20, y1 - y0);
      g.fillStyle = shadeHex(T.col, 1.45); g.fillRect(cx - 82, y0 + 40, 12, y1 - y0 - 80); g.fillRect(cx + 70, y0 + 40, 12, y1 - y0 - 80);
      if (T.col2) { g.fillStyle = T.col2; g.beginPath(); g.moveTo(cx - 40, 0); g.lineTo(cx, 120); g.lineTo(cx + 40, 0); g.closePath(); g.fill(); }
    } else if (T.kind === "suit") {
      g.fillStyle = "#f6f6f2"; g.beginPath(); g.moveTo(cx - 70, 0); g.lineTo(cx, 250); g.lineTo(cx + 70, 0); g.closePath(); g.fill();
      g.fillStyle = T.col2 ?? "#cc2222"; g.beginPath(); g.moveTo(cx - 12, 10); g.lineTo(cx + 12, 10); g.lineTo(cx + 20, 190); g.lineTo(cx, 225); g.lineTo(cx - 20, 190); g.closePath(); g.fill();
      line(cx - 70, 0, cx - 6, 262, 6, DARK); line(cx + 70, 0, cx + 6, 262, 6, DARK); line(cx, 262, cx, H, 5, "rgba(0,0,0,0.3)");
      for (const y of [300, 370]) { g.beginPath(); g.arc(cx + 14, y, 9, 0, Math.PI * 2); g.fillStyle = DARK; g.fill(); }
    } else if (T.kind === "hoodie") { // full colour, white drawstrings, square pocket low on the front
      g.fillStyle = shadeHex(T.col, 0.8); g.fillRect(0, 0, W, 40);
      for (const s of [-1, 1]) line(cx + s * 24, 34, cx + s * 28, 140, 7, "#f4f4f4");
      rr(g, cx - 80, 330, 140, 90, 8); g.fillStyle = shadeHex(T.col, 1.12); g.fill(); g.lineWidth = 6; g.strokeStyle = shadeHex(T.col, 0.55); g.stroke();
      g.fillStyle = shadeHex(T.col, 0.85); g.fillRect(0, H - 30, W, 30);
    } else if (T.kind === "tee" || T.kind === "polo") {
      g.beginPath(); g.arc(cx, -30, 80, 0.2, Math.PI - 0.2); g.lineWidth = 9; g.strokeStyle = shadeHex(T.col, 0.65); g.stroke();
      if (T.kind === "polo") { g.fillStyle = shadeHex(T.col, 0.88); g.beginPath(); g.moveTo(cx - 60, 0); g.lineTo(cx, 80); g.lineTo(cx + 60, 0); g.closePath(); g.fill(); }
      if (T.print) drawLogo(g, T.print, cx - 150, 150, 300, 120);
    } else { // jacket: zip, collar, pocket, cuff band
      line(cx, 20, cx, H, 7, shadeHex(T.col, 0.55));
      for (const s of [-1, 1]) { g.fillStyle = shadeHex(T.col, 0.86); g.beginPath(); g.moveTo(cx, 70); g.lineTo(cx + s * 95, 0); g.lineTo(cx + s * 22, 0); g.closePath(); g.fill(); }
      rr(g, cx + 40, 300, 110, 64, 10); g.fillStyle = shadeHex(T.col, 0.82); g.fill(); g.lineWidth = 5; g.strokeStyle = shadeHex(T.col, 0.5); g.stroke();
      g.fillStyle = shadeHex(T.col, 0.85); g.fillRect(0, H - 34, W, 34);
    }
  });
  texCache.set(k, t);
  return t;
};
const hairTex = (col: string) => {
  const k = "hair_" + col; let t = texCache.get(k);
  if (!t) {
    t = canvasTex(512, 256, (g) => {
      g.fillStyle = col; g.fillRect(0, 0, 512, 256);
      const hl = g.createLinearGradient(0, 0, 0, 256); hl.addColorStop(0, "rgba(255,255,255,0.0)"); hl.addColorStop(0.28, "rgba(255,255,255,0.16)"); hl.addColorStop(0.5, "rgba(255,255,255,0.0)"); hl.addColorStop(1, "rgba(0,0,0,0.18)");
      g.fillStyle = hl; g.fillRect(0, 0, 512, 256);
      g.strokeStyle = shadeHex(col, 0.62); g.lineWidth = 2.2;
      for (let i = 0; i < 40; i++) { const x = i * 12.8 + 4; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 80, x - 6, 170, x + 4, 256); g.globalAlpha = 0.35 + 0.3 * ((i * 7) % 3) / 2; g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = shadeHex(col, 0.55); g.fillRect(0, 248, 512, 8);
    });
    texCache.set(k, t);
  }
  return t;
};
const badgeMat = (name: LogoName) => {
  const k = "badge_" + name; let m = matCache.get(k);
  if (!m) {
    const t = canvasTex(256, 256, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill(); drawLogo(g, name, 26, 26, 204, 204); });
    m = new THREE.MeshLambertMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.25 });
    matCache.set(k, m);
  }
  return m;
};

const tube = (pts: THREE.Vector3[], r: number, col: string) => {
  const c = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 16, r, 8, false), lam(col));
  m.castShadow = true;
  return m;
};

/** one 3D character; call pose() to rebuild limbs for a new pose (cheap: two arm + two leg tubes) */
export class Char3 {
  root = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private limbs = new THREE.Group();
  private propG = new THREE.Group();
  look: Look;
  constructor(look: Look, pose: Pose3 = { arms: "down", legs: "stand" }) {
    this.look = look;
    this.root.add(this.body); this.body.add(this.limbs, this.propG);
    // torso
    const torso = new THREE.Mesh(G.torso, new THREE.MeshLambertMaterial({ map: torsoTex(look) }));
    torso.position.y = LEG_H; torso.castShadow = true; torso.receiveShadow = true; this.body.add(torso);
    if (look.top.badge) { // raised round badge: white rim + logo face, turned to the torso normal (logo stays upright)
      const by = TOR_H * 0.62, bx = -0.06, rr0 = torsoR(by), bz = Math.sqrt(Math.max(0, rr0 * rr0 - bx * bx));
      const b = new THREE.Group();
      const rim = new THREE.Mesh(G.badge, lam("#f4f4f4")); rim.rotation.x = Math.PI / 2; rim.castShadow = true; b.add(rim);
      const face = new THREE.Mesh(G.badgeFace, badgeMat(look.top.badge)); face.position.z = 0.0052; b.add(face);
      b.position.set(bx, LEG_H + by, bz + 0.002);
      const n = new THREE.Vector3(bx, 0.3 * rr0, bz).normalize();
      b.lookAt(b.position.clone().add(n));
      this.body.add(b);
    }
    // head
    this.head.position.y = LEG_H + TOR_H + R * 0.72;
    this.body.add(this.head);
    const skull = new THREE.Mesh(G.head, lam("#f2f2f5")); skull.scale.set(HEAD_SX, 1, HEAD_SX * 0.97); skull.castShadow = true; skull.receiveShadow = true; this.head.add(skull);
    const face = new THREE.Mesh(G.head, new THREE.MeshBasicMaterial({ map: faceTex(look), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    face.scale.set(HEAD_SX * 1.004, 1.004, HEAD_SX * 0.97 * 1.004); face.layers.set(NOINK); face.renderOrder = 1; this.head.add(face);
    this.hair(look);
    if (look.antenna) {
      const st = new THREE.Mesh(G.stalk, lam(DARK)); st.scale.y = 0.06; st.position.set(0.02, R * 1.045 + 0.045, -0.03); st.rotation.set(-0.3, 0, -0.15); this.head.add(st);
      const ball = new THREE.Mesh(G.ball, new THREE.MeshLambertMaterial({ color: look.antenna, emissive: look.antenna, emissiveIntensity: 0.3 })); ball.position.set(0.026, R * 1.045 + 0.078, -0.04); this.head.add(ball);
    }
    this.pose(pose);
  }

  private hair(L: Look) {
    // every head wears the reference's smooth acorn-cap hair (colour varies); front edge a third of the way down
    const col = L.hairCol ?? (L.hair === "grey" ? "#a8a4a6" : L.hair === "bob" ? "#3b2a26" : L.hair === "bald" ? "#9a6a3e" : L.hair === "spiky" ? "#5a3624" : "#7a4a2a");
    const m = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide });
    const cap = new THREE.Group(); this.head.add(cap);
    const RR = R * 1.045, th = L.hair === "bob" ? 1.45 : 1.27;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(RR, 48, 24, 0, Math.PI * 2, 0, th), m);
    shell.castShadow = true; cap.add(shell);
    // small rolled lip at the edge so the cap reads as a thick acorn shell
    const lip = new THREE.Mesh(new THREE.TorusGeometry(RR * Math.sin(th), 0.007, 8, 64), m);
    lip.rotation.x = Math.PI / 2; lip.position.y = RR * Math.cos(th); cap.add(lip);
    const nub = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 10), m); nub.position.y = RR + 0.012; cap.add(nub);
    cap.scale.set(HEAD_SX, 1, HEAD_SX * 0.97);
    cap.rotation.set(L.hair === "bob" ? -0.08 : -0.22, 0, L.hair === "bob" ? 0 : 0.05); cap.position.set(0, 0.003, -0.004);
    if (L.hair === "bun") { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), m); b.position.set(0, R * 0.8, -R * 0.75); b.castShadow = true; this.head.add(b); }
  }

  /** rebuild arms + legs + prop for a pose (positions in metres, figure facing +z) */
  pose(P: Pose3) {
    for (const c of [...this.limbs.children, ...this.propG.children]) { const m = c as THREE.Mesh; if (m.geometry && m.geometry !== G.hand && m.geometry !== G.shoe) m.geometry.dispose(); }
    this.limbs.clear(); this.propG.clear();
    const tc = LEG_H + TOR_H / 2, sit = P.legs === "sit";
    this.head.rotation.set(P.headTilt ?? 0, P.headYaw ?? 0, 0);
    this.body.rotation.x = P.lean ?? 0;
    // ---- legs ----
    const hipY = LEG_H + 0.03, wk = P.walk ?? 0;
    const legs: THREE.Vector3[][] = [];
    for (const s of [-1, 1]) {
      const hx = s * 0.055;
      if (sit) legs.push([new THREE.Vector3(hx, hipY, 0.02), new THREE.Vector3(s * 0.07, hipY - 0.01, 0.2), new THREE.Vector3(s * 0.075, 0.04, 0.22)]);
      else if (P.legs === "wide") legs.push([new THREE.Vector3(hx, hipY, 0), new THREE.Vector3(s * 0.11, 0.2, 0), new THREE.Vector3(s * 0.14, 0.035, 0.01)]);
      else {
        const ph = P.legs === "walkA" ? 1 : P.legs === "walkB" ? -1 : 0, sw = (ph !== 0 ? ph : Math.sin(wk * Math.PI * 2)) * s * (ph !== 0 || wk ? 0.13 : 0);
        const lift = Math.max(0, -Math.cos(wk * Math.PI * 2 + (s > 0 ? 0 : Math.PI))) * (wk ? 0.05 : 0);
        legs.push([new THREE.Vector3(hx, hipY, 0), new THREE.Vector3(s * 0.062, 0.2 + lift, sw * 0.5 + lift * 0.6), new THREE.Vector3(s * 0.068, 0.035 + lift, sw)]);
      }
    }
    for (const l of legs) {
      this.limbs.add(tube(l, 0.0145, LEGC));
      const shoe = new THREE.Mesh(G.shoe, lam(this.look.shoes)); shoe.scale.set(1.0, 0.6, 1.35);
      shoe.position.copy(l[2]).add(new THREE.Vector3(0, -0.01, 0.025)); shoe.castShadow = true; this.limbs.add(shoe);
    }
    // ---- arms (from the 2D pose table: X = side * k units, Y = units below the torso centre) ----
    const hands: THREE.Vector3[] = [];
    for (const s of [-1, 1]) {
      const [e, h, ez, hz] = armTable(P, s);
      const sh = new THREE.Vector3(s * 0.118, tc + 0.075, 0.0);
      const el = new THREE.Vector3(s * e[0] * U, tc - e[1] * U, ez), ha = new THREE.Vector3(s * h[0] * U, tc - h[1] * U, hz);
      this.limbs.add(tube([sh, el, ha], 0.012, DARK));
      const hm = new THREE.Mesh(G.hand, lam(DARK)); hm.position.copy(ha); hm.castShadow = true; this.limbs.add(hm);
      hands.push(ha);
    }
    if (P.prop) this.propG.add(prop3(P, hands));
  }
}

/** [elbow, hand] in 2D pose units (x out from the centre, y down from the torso centre) + elbow / hand z (m) */
function armTable(P: Pose3, s: number): [[number, number], [number, number], number, number] {
  const face = 1;
  switch (P.arms) {
    case "hips": return [[17, 0], [11.8, 6], -0.02, 0.04];
    case "front": return [[14.5, 3], [3.2, 6.5], 0.06, 0.17];
    case "up": return [[19, -16], [19.5, -26], 0.0, 0.02];
    case "wave": return s > 0 ? [[18, -13], [21, -22], 0.02, 0.04] : [[14, 3], [13.5, 12], 0.01, 0.02];
    case "point": return s === face ? [[17, -4], [24, -6], 0.12, 0.3] : [[14, 3], [13.5, 12], 0.01, 0.02];
    case "hold": return P.prop === "check" ? [[17, 5], [15.2, -1], 0.08, 0.2] : [[14.5, 2], [6.5, -2], 0.09, 0.2];
    case "shrug": return [[18, -2], [22.5, -8], 0.03, 0.06];
    case "chin": return s === face ? [[13, 2], [4, -12.5], 0.12, 0.19] : [[14.5, 3], [3.5, 5], 0.06, 0.17];
    case "type": return [[15, 2], [7, 4.5], 0.1, 0.22];
    case "fist": return s > 0 ? [[18, -12], [17.5, -22], 0.02, 0.04] : [[17, 0], [11.8, 6], -0.02, 0.04];
    default: return [[14, 3], [13.8, 12.5], 0.0, 0.02];
  }
}

function prop3(P: Pose3, hands: THREE.Vector3[]) {
  const g = new THREE.Group(), [l, r] = hands, mid = l.clone().add(r).multiplyScalar(0.5);
  const box = (w: number, h: number, d: number, col: string, mat?: THREE.Material) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat ?? lam(col)); m.castShadow = true; return m; };
  switch (P.prop) {
    case "check": {
      const t = canvasTex(1024, 440, (c) => {
        c.fillStyle = "#f7f3df"; c.fillRect(0, 0, 1024, 440); c.fillStyle = "#3b8a4c"; c.fillRect(24, 24, 976, 60);
        c.font = FONT(900, 190); c.fillStyle = "#1b1b1b"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(P.propText ?? "$44.6B", 512, 260);
        c.fillStyle = "#888"; c.fillRect(60, 380, 340, 8);
      });
      const face = new THREE.MeshLambertMaterial({ map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.2 });
      const m = box(0.56, 0.24, 0.012, "#f7f3df", undefined); (m.material as THREE.Material[] | THREE.Material) = [lam("#e9e3c8"), lam("#e9e3c8"), lam("#e9e3c8"), lam("#e9e3c8"), face, lam("#e9e3c8")];
      m.position.copy(mid).add(new THREE.Vector3(0, 0.0, 0.015)); g.add(m); break;
    }
    case "phone": { const m = box(0.05, 0.095, 0.012, "#1d1d22"); m.position.copy(r).add(new THREE.Vector3(0, 0.05, 0.02)); g.add(m); break; }
    case "briefcase": { const m = box(0.22, 0.16, 0.07, "#6b3f22"); m.position.copy(r).add(new THREE.Vector3(0, -0.1, 0)); g.add(m); break; }
    case "bag": { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), lam("#d9b866")); m.scale.y = 1.1; m.position.copy(r).add(new THREE.Vector3(0, -0.1, 0.02)); m.castShadow = true; g.add(m); break; }
    case "mug": { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 16), lam("#f2f2f2")); m.position.copy(r).add(new THREE.Vector3(0, 0.03, 0.03)); g.add(m); break; }
    case "paper": { const m = box(0.16, 0.21, 0.004, "#ffffff"); m.position.copy(mid).add(new THREE.Vector3(0, 0.05, 0.02)); m.rotation.x = -0.3; g.add(m); break; }
    case "laptop": { const m = box(0.3, 0.015, 0.2, "#c8ccd4"); m.position.copy(mid).add(new THREE.Vector3(0, -0.02, 0.05)); g.add(m); break; }
    default: break;
  }
  return g;
}

export const CHAR_H = LEG_H + TOR_H + R * 0.72 + R; // ~1.18 m to the top of the head
export { INK };
