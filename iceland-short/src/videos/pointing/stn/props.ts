// station part: platform furniture on all three platforms (see stn/common.ts for the shared layout).
// Vending machines with recycling boxes and station bins, back-to-back aluminium seat rows on the centre lines, the
// 売店 kiosk on P1, lamp posts in the open part, emergency-stop posts near the track edges and 消火器 boxes beside some
// canopy columns. Everything that repeats is baked into one InstancedMesh per material (see stamp()).
// Facing convention for every prototype below: its FRONT faces local +x (yaw 0 = faces +x, yaw PI = faces -x).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../whitedeath/ink";
import { PLATS, COLS_Z, P1_ZONES, JP, pbr, box, cyl, plane, canvasTex, rng, tex, rep, photo, vending } from "./common";

// ---------------- instancing ----------------
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
/** a placement on the floor: position and yaw */
const at = (x: number, z: number, ry = 0, y = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), ONE);
/** bake a prototype group (never added to the scene) into one InstancedMesh per material, one instance per placement */
function stamp(R: THREE.Object3D, proto: THREE.Object3D, places: THREE.Matrix4[]) {
  if (!places.length) return;
  proto.updateMatrixWorld(true);
  const bins = new Map<string, { m: THREE.Material; noink: boolean; cast: boolean; geos: THREE.BufferGeometry[] }>();
  proto.traverse((o) => {
    const me = o as THREE.Mesh; if (!me.isMesh) return;
    const m = me.material as THREE.Material, noink = o.layers.mask === 1 << NOINK, k = m.uuid + (noink ? "n" : "");
    let b = bins.get(k); if (!b) bins.set(k, (b = { m, noink, cast: false, geos: [] }));
    const g = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone();
    for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal" && a !== "uv") g.deleteAttribute(a);
    g.clearGroups(); g.applyMatrix4(me.matrixWorld); b.geos.push(g); b.cast ||= me.castShadow;
  });
  for (const b of bins.values()) {
    const im = new THREE.InstancedMesh(mergeGeometries(b.geos), b.m, places.length);
    places.forEach((p, i) => im.setMatrixAt(i, p)); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.castShadow = b.cast; im.receiveShadow = true; if (b.noink) im.layers.set(NOINK); R.add(im);
  }
}

// ---------------- small texture helpers ----------------
/** a canvas texture sized in metres at ppm pixels per metre */
const cv = (wm: number, hm: number, ppm: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) => {
  const W = Math.round(wm * ppm), H = Math.round(hm * ppm); return canvasTex(W, H, (c) => draw(c, W, H));
};
const font = (c: CanvasRenderingContext2D, px: number, f = JP, w = "bold") => { c.font = `${w} ${Math.round(px)}px ${f}`; };
const txt = (c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, align: CanvasTextAlign = "center", f = JP) => {
  font(c, px, f); c.fillStyle = col; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
};
const rrect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const mat = (t: THREE.Texture, o: { rough?: number; metal?: number; glow?: number } = {}) =>
  new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0, emissive: o.glow ? "#ffffff" : "#000000", emissiveMap: o.glow ? t : null, emissiveIntensity: o.glow ?? 0 });
const PACK = ["#c43a30", "#2f62b0", "#e0b43a", "#3d8a52", "#d9762e", "#6a4a8e", "#f2f0ea", "#2a8ab0", "#c8557e", "#7a4a2a"];

// ---------------- materials ----------------
let M: ReturnType<typeof mats>;
function mats() {
  // perforated, lightly brushed aluminium (seat pans and backs)
  const perf = tex("props-perf", 256, 256, (g, w, h, r) => {
    g.fillStyle = "#c9ced4"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.1})`; g.fillRect(0, y, w, 1); }
    g.fillStyle = "#8a9098"; for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) { g.beginPath(); g.arc(14 + i * 23, 14 + j * 23, 3.6, 0, 7); g.fill(); }
  }, (g) => { g.fillStyle = "#000"; for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) { g.beginPath(); g.arc(14 + i * 23, 14 + j * 23, 3.6, 0, 7); g.fill(); } }, 2.0);
  return {
    alu: new THREE.MeshStandardMaterial({ map: perf.map, normalMap: perf.normal, roughness: 0.38, metalness: 0.55, color: "#ffffff" }),
    frame: pbr("#474d55", { rough: 0.5, metal: 0.45 }),
    arm: pbr("#9ea5ad", { rough: 0.3, metal: 0.8 }),
    steel: pbr("#cdd2d7", { rough: 0.35, metal: 0.55 }),
    dark: pbr("#34383e", { rough: 0.6, metal: 0.2 }),
    red: pbr("#d3261e", { rough: 0.42, metal: 0.15 }),
    white: pbr("#f3f3f0", { rough: 0.5 }),
    pole: pbr("#5d6670", { rough: 0.45, metal: 0.5 }),
    lens: pbr("#fffbe8", { emissive: "#fff4d6", ei: 0.6 }),
  };
}

// ---------------- benches ----------------
const SEAT_N = 4, PITCH = 0.53, SEAT_L = SEAT_N * PITCH;
/** a row of SEAT_N aluminium seats along z (sides = 1: one row facing +x; 2: back to back facing +x and -x) */
function seatRowProto(sides: 1 | 2) {
  const g = new THREE.Group(), ss = sides === 2 ? [1, -1] : [1], ox = sides === 2 ? 0 : -0.12;
  for (const z of [-(SEAT_L / 2 - 0.42), SEAT_L / 2 - 0.42]) {
    box(g, sides === 2 ? 0.86 : 0.5, 0.025, 0.12, M.frame, sides === 2 ? 0 : 0.14 + ox, 0, z, 0.01);
    box(g, 0.08, 0.34, 0.08, M.frame, ox, 0.02, z, 0.015);
  }
  box(g, 0.1, 0.06, SEAT_L - 0.08, M.frame, ox, 0.34, 0, 0.02);
  if (sides === 2) box(g, 0.03, 0.5, SEAT_L - 0.04, M.frame, 0, 0.39, 0, 0.012);
  for (const s of ss) {
    box(g, 0.66, 0.035, 0.07, M.frame, ox + s * 0.29, 0.365, -(SEAT_L / 2 - 0.42));
    box(g, 0.66, 0.035, 0.07, M.frame, ox + s * 0.29, 0.365, SEAT_L / 2 - 0.42);
    for (let i = 0; i < SEAT_N; i++) {
      const zc = -SEAT_L / 2 + PITCH * (i + 0.5);
      box(g, 0.43, 0.045, 0.47, M.alu, ox + s * 0.3, 0.4, zc, 0.018);
      const back = box(g, 0.035, 0.42, 0.47, M.alu, ox + s * 0.105, 0.47, zc, 0.014); back.rotation.z = s * 0.1;
    }
    for (const k of [0, SEAT_N / 2, SEAT_N]) {
      const z = -SEAT_L / 2 + PITCH * k + (k === 0 ? 0.03 : k === SEAT_N ? -0.03 : 0);
      box(g, 0.36, 0.03, 0.05, M.arm, ox + s * 0.3, 0.64, z, 0.012);
      box(g, 0.03, 0.2, 0.04, M.arm, ox + s * 0.44, 0.445, z, 0.01);
    }
  }
  return g;
}

// ---------------- bins ----------------
/** the station's three-way bin (cans & bottles / PET / paper), front at local +x, 1.3 m long along z */
function binTex() {
  const labels: [string, string, string, "o" | "s"][] = [["かん・びん", "Cans & Bottles", "#2e6fd0", "o"], ["ペットボトル", "PET Bottles", "#2fa35a", "o"], ["新聞・雑誌", "Newspapers", "#e08a1a", "s"]];
  return cv(1.3, 0.9, 400, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#dfe3e7"); g.addColorStop(1, "#c3c8cd"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 2) { c.fillStyle = `rgba(255,255,255,${0.05 + ((x * 7919) % 13) / 130})`; c.fillRect(x, 0, 1, H); }
    const cw = W / 3;
    labels.forEach(([jp, en, col, kind], i) => {
      const x0 = i * cw;
      c.fillStyle = col; c.fillRect(x0 + 8, 14, cw - 16, H * 0.2);
      txt(c, jp, x0 + cw / 2, 14 + H * 0.08, H * 0.085, "#fff"); txt(c, en, x0 + cw / 2, 14 + H * 0.165, H * 0.04, "#fff", "center", "sans-serif");
      c.fillStyle = "#16171a";
      if (kind === "o") { c.beginPath(); c.arc(x0 + cw / 2, H * 0.42, H * 0.075, 0, 7); c.fill(); c.strokeStyle = "#8d949b"; c.lineWidth = 5; c.stroke(); }
      else { rrect(c, x0 + cw * 0.2, H * 0.4, cw * 0.6, H * 0.045, 8, "#16171a"); }
      c.strokeStyle = "rgba(90,96,104,0.55)"; c.lineWidth = 3; c.strokeRect(x0 + cw * 0.14, H * 0.56, cw * 0.72, H * 0.34);
      c.fillStyle = "rgba(60,64,70,0.5)"; c.fillRect(x0 + cw / 2 - 18, H * 0.6, 36, 6);
      if (i) { c.fillStyle = "#8d949b"; c.fillRect(x0 - 2, 0, 4, H); }
    });
  });
}
function binProto() {
  const g = new THREE.Group();
  box(g, 0.36, 0.05, 1.24, M.dark, 0, 0, 0, 0.01);
  box(g, 0.4, 0.9, 1.3, M.steel, 0, 0.05, 0, 0.02);
  box(g, 0.44, 0.045, 1.34, pbr("#9aa1a9", { rough: 0.4, metal: 0.5 }), 0, 0.95, 0, 0.018);
  plane(g, 1.3, 0.9, mat(binTex(), { rough: 0.4, metal: 0.3 }), 0.202, 0.5, 0, Math.PI / 2);
  return g;
}
/** the drink makers' recycling box beside a vending machine (same colour as the machine) */
function recycleBox(p: THREE.Object3D, body: string) {
  const g = new THREE.Group(); p.add(g);
  box(g, 0.42, 0.98, 0.5, pbr(body, { rough: 0.4 }), 0, 0, 0, 0.04);
  const t = cv(0.5, 0.98, 300, (c, W, H) => {
    c.fillStyle = body; c.fillRect(0, 0, W, H);
    rrect(c, 10, 10, W - 20, H * 0.3, 10, "#ffffff");
    txt(c, "あきかん", W / 2, H * 0.08, H * 0.06, "#222"); txt(c, "ペットボトル", W / 2, H * 0.16, H * 0.05, "#222"); txt(c, "RECYCLE", W / 2, H * 0.25, H * 0.035, "#2a8a3a", "center", "sans-serif");
    for (const y of [0.45, 0.62]) { c.fillStyle = "#16171a"; c.beginPath(); c.arc(W / 2, H * y, W * 0.17, 0, 7); c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 5; c.stroke(); }
    c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(20, H * 0.78, W - 40, 4);
  });
  plane(g, 0.5, 0.98, mat(t, { rough: 0.45 }), 0.212, 0.49, 0, Math.PI / 2);
  return g;
}

// ---------------- vending machines ----------------
// Real-world drinks machines: painted steel body, a lit display window of product dummies with price labels and
// select buttons (blue つめたい / red あったか〜い), a black money panel (coin slot, bill acceptor, LCD), the pickup flap.
const VEND = {
  red: { body: "#b8231d", trim: "#8e1a15" },
  blue: { body: "#24539b", trim: "#1a3e76" },
  white: { body: "#e9eae6", trim: "#b9bcbf" },
  green: { body: "#2b6e48", trim: "#1f5235" },
} as const;
type VendKind = keyof typeof VEND;
/** realistic drink colours: [liquid / can, label, cap] */
const DRINKS: [string, string, string][] = [
  ["#6f8f3a", "#2f5a24", "#2f6a2a"], ["#5a3b22", "#c9b48a", "#3a2a1a"], ["#dfeef6", "#3c7fc0", "#ffffff"], ["#7a1a16", "#c8241e", "#c8241e"],
  ["#e8862a", "#f4f1e8", "#e07a1a"], ["#cfe2f0", "#2e5fae", "#2e5fae"], ["#c9a878", "#f2ead8", "#8a6a3a"], ["#2a2a2c", "#b8b9bb", "#2a2a2c"],
  ["#e2c64a", "#f6f2dc", "#d8b02a"], ["#9a5a2a", "#efe6d0", "#7a3a1a"], ["#a8c86a", "#ffffff", "#5a8a2a"],
];
function bottle(c: CanvasRenderingContext2D, x: number, yb: number, w: number, h: number, d: [string, string, string], can: boolean) {
  if (can) {
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, d[0]); g.addColorStop(0.35, "#ffffff"); g.addColorStop(0.5, d[0]); g.addColorStop(1, d[0]);
    c.fillStyle = g; c.globalAlpha = 1; c.beginPath(); c.roundRect(x, yb - h * 0.6, w, h * 0.6, 3); c.fill();
    c.fillStyle = d[1]; c.globalAlpha = 0.8; c.fillRect(x, yb - h * 0.42, w, h * 0.16); c.globalAlpha = 1; c.fillStyle = "#b8bcc0"; c.fillRect(x + 1, yb - h * 0.6 - 2, w - 2, 3);
    return;
  }
  const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, d[0]); g.addColorStop(0.3, "#ffffff"); g.addColorStop(0.45, d[0]); g.addColorStop(1, d[0]);
  c.fillStyle = g; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(x + w * 0.32, yb - h); c.lineTo(x + w * 0.68, yb - h); c.lineTo(x + w * 0.68, yb - h * 0.86); c.quadraticCurveTo(x + w, yb - h * 0.78, x + w, yb - h * 0.6);
  c.lineTo(x + w, yb - 2); c.lineTo(x, yb - 2); c.lineTo(x, yb - h * 0.6); c.quadraticCurveTo(x, yb - h * 0.78, x + w * 0.32, yb - h * 0.86); c.closePath(); c.fill(); c.globalAlpha = 1;
  c.fillStyle = d[1]; c.fillRect(x, yb - h * 0.52, w, h * 0.24); c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(x + w * 0.15, yb - h * 0.48, w * 0.12, h * 0.16);
  c.fillStyle = d[2]; c.fillRect(x + w * 0.3, yb - h - 4, w * 0.4, 6);
}
/** the lit display window: 3 rows of dummies, price labels, select buttons, the つめたい / あったか〜い tags */
function vendDisplay(seed: number) {
  const r = rng(seed);
  return cv(0.86, 1.0, 420, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#fbfdff"); g.addColorStop(1, "#e3ebf2"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rows = 3, rh = H / rows, n = 8, cw = W / n;
    for (let k = 0; k < rows; k++) {
      const y0 = k * rh, yb = y0 + rh * 0.68, hot = k === rows - 1 ? n - 3 : n;
      c.fillStyle = "#d4dce4"; c.fillRect(0, yb, W, rh * 0.32);
      for (let i = 0; i < n; i++) {
        const d = DRINKS[Math.floor(r() * DRINKS.length)], can = r() < 0.35;
        bottle(c, i * cw + cw * 0.2, yb, cw * 0.6, rh * (can ? 0.72 : 0.6 + r() * 0.06), d, can);
        rrect(c, i * cw + cw * 0.12, yb + rh * 0.05, cw * 0.76, rh * 0.09, 2, "#ffffff");
        txt(c, `${[110, 130, 140, 160, 160, 180, 200][Math.floor(r() * 7)]}`, i * cw + cw / 2, yb + rh * 0.095, rh * 0.07, "#222", "center", "sans-serif");
        const cold = i < hot; rrect(c, i * cw + cw * 0.22, yb + rh * 0.18, cw * 0.56, rh * 0.06, 6, cold ? "#3d86e0" : "#e0463a");
      }
      font(c, rh * 0.055); c.textBaseline = "middle";
      c.fillStyle = "#2f6fd0"; c.fillRect(2, yb + rh * 0.26, W * (k === rows - 1 ? 5 / 8 : 1) - 4, rh * 0.055); txt(c, "つめたい", W * (k === rows - 1 ? 0.31 : 0.5), yb + rh * 0.288, rh * 0.05, "#ffffff");
      if (k === rows - 1) { c.fillStyle = "#d8302a"; c.fillRect(W * 5 / 8 + 2, yb + rh * 0.26, W * 3 / 8 - 4, rh * 0.055); txt(c, "あったか〜い", W * 0.81, yb + rh * 0.288, rh * 0.05, "#ffffff"); }
    }
    const gl = c.createLinearGradient(0, 0, W, H); gl.addColorStop(0, "rgba(255,255,255,0.0)"); gl.addColorStop(0.45, "rgba(255,255,255,0.18)"); gl.addColorStop(0.55, "rgba(255,255,255,0.0)"); c.fillStyle = gl; c.fillRect(0, 0, W, H);
  });
}
const VFRONT = new Map<VendKind, THREE.Texture>();
/** the painted front around the window: header, a lower advert panel, the money panel, the pickup flap, light wear */
function vendFront(k: VendKind) {
  let t = VFRONT.get(k);
  if (!t) {
    const v = VEND[k];
    t = cv(1.0, 1.83, 300, (c, W, H) => {
      c.fillStyle = v.body; c.fillRect(0, 0, W, H);
      const sh = c.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, "rgba(0,0,0,0.08)"); sh.addColorStop(0.5, "rgba(255,255,255,0.06)"); sh.addColorStop(1, "rgba(0,0,0,0.1)"); c.fillStyle = sh; c.fillRect(0, 0, W, H);
      // header strip (lit), window surround, the lower panel
      c.fillStyle = "#f4f4f2"; c.fillRect(W * 0.06, H * 0.015, W * 0.88, H * 0.045); c.fillStyle = v.trim; c.fillRect(W * 0.06, H * 0.055, W * 0.88, H * 0.006);
      c.fillStyle = "#1c1d20"; c.fillRect(W * 0.05, H * 0.07, W * 0.9, H * 0.57);
      c.fillStyle = "#26282c"; c.fillRect(W * 0.05, H * 0.66, W * 0.9, H * 0.17);
      c.fillStyle = "#3a3d42"; c.fillRect(W * 0.08, H * 0.68, W * 0.52, H * 0.13);
      c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(W * 0.1, H * 0.7, W * 0.48, H * 0.02);
      // money panel: LCD, coin slot, bill slot, return lever, the IC reader
      c.fillStyle = "#0c2a18"; c.fillRect(W * 0.66, H * 0.68, W * 0.24, H * 0.025); txt(c, "0", W * 0.86, H * 0.693, H * 0.02, "#6cff9a", "right", "monospace");
      c.fillStyle = "#9da3a9"; c.fillRect(W * 0.7, H * 0.715, W * 0.05, H * 0.03); c.fillStyle = "#111"; c.fillRect(W * 0.718, H * 0.72, W * 0.014, H * 0.02);
      c.fillStyle = "#9da3a9"; c.fillRect(W * 0.66, H * 0.755, W * 0.24, H * 0.022); c.fillStyle = "#111"; c.fillRect(W * 0.68, H * 0.762, W * 0.2, H * 0.008);
      rrect(c, W * 0.79, H * 0.712, W * 0.1, H * 0.035, 6, "#4a4f55"); c.fillStyle = "#3d86e0"; c.fillRect(W * 0.8, H * 0.79, W * 0.08, H * 0.02);
      // pickup flap and kick plate
      c.fillStyle = "#141518"; c.fillRect(W * 0.12, H * 0.86, W * 0.76, H * 0.1); c.fillStyle = "#2c2e33"; c.fillRect(W * 0.14, H * 0.87, W * 0.72, H * 0.075);
      txt(c, "とりだしぐち", W * 0.5, H * 0.905, H * 0.016, "#b9bcc0");
      c.fillStyle = "#2a2b2e"; c.fillRect(0, H * 0.975, W, H * 0.025);
      // wear: scuffs low down, a little grime at the base
      const gr = c.createLinearGradient(0, H * 0.85, 0, H); gr.addColorStop(0, "rgba(40,30,20,0)"); gr.addColorStop(1, "rgba(40,30,20,0.22)"); c.fillStyle = gr; c.fillRect(0, H * 0.85, W, H * 0.15);
      const rr = rng(5); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.05 + rr() * 0.08})`; c.fillRect(rr() * W, H * (0.84 + rr() * 0.14), 2 + rr() * 10, 1); }
    });
    VFRONT.set(k, t);
  }
  return t;
}
/** a drinks machine at (x, z) facing +x (dir 1) or -x (dir -1) */
function vend(R: THREE.Object3D, x: number, z: number, dir: 1 | -1, k: VendKind, seed: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = dir > 0 ? 0 : Math.PI; R.add(g);
  const v = VEND[k], body = pbr(v.body, { rough: 0.32, metal: 0.1 });
  box(g, 0.72, 1.81, 1.0, body, 0, 0.02, 0, 0.012);
  box(g, 0.66, 0.06, 0.96, pbr("#2a2b2e", { rough: 0.7 }), 0, 0, 0);
  box(g, 0.74, 0.03, 1.02, pbr(v.trim, { rough: 0.35, metal: 0.2 }), 0, 1.8, 0, 0.01);
  plane(g, 1.0, 1.83, mat(vendFront(k), { rough: 0.32 }), 0.361, 0.915, 0, Math.PI / 2);
  const disp = plane(g, 0.86, 0.98, mat(vendDisplay(seed), { rough: 0.08, glow: 0.85 }), 0.364, 1.83 * (1 - 0.355), 0, Math.PI / 2); disp.layers.set(NOINK);
  const hd = plane(g, 0.88, 0.08, pbr("#ffffff", { emissive: "#fffaf0", ei: 0.9 }), 0.363, 1.83 * (1 - 0.0375), 0, Math.PI / 2); hd.layers.set(NOINK);
  box(g, 0.05, 0.035, 0.18, pbr("#9da3a9", { rough: 0.3, metal: 0.8 }), 0.375, 1.83 * (1 - 0.745), -0.27, 0.008);
  box(g, 0.035, 0.2, 0.78, pbr("#1c1d20", { rough: 0.4 }), 0.37, 1.83 * (1 - 0.96), 0, 0.01);
  void vending;
  return g;
}
/** a vending corner: machines along z from z0, then the makers' recycling box, then (optionally) a station bin. The
 *  machines' backs sit at xBack (fronts 0.72 m further toward dir). Returns the bin's placement (or null). */
function vendCorner(R: THREE.Object3D, xBack: number, z0: number, dir: 1 | -1, kinds: VendKind[], seed: number, withBin: boolean) {
  let z = z0;
  kinds.forEach((k, i) => { vend(R, xBack + dir * 0.36, z + 0.5, dir, k, seed + i * 7); z += 1.05; });
  const rb = recycleBox(R, VEND[kinds[kinds.length - 1]].body); rb.position.set(xBack + dir * 0.51, 0, z + 0.25); rb.rotation.y = dir > 0 ? 0 : Math.PI; z += 0.6;
  return withBin ? at(xBack + dir * 0.52, z + 0.7, dir > 0 ? 0 : Math.PI) : null;
}

// ---------------- lamps, emergency stops, extinguishers ----------------
/** an open-air platform lamp: a grey pole with one arm (+x) or two (+x and -x) */
function lampProto(two: boolean) {
  const g = new THREE.Group();
  cyl(g, 0.13, 0.15, 0.3, M.pole, 0, 0, 0, 16); cyl(g, 0.06, 0.08, 4.6, M.pole, 0, 0.3, 0, 12);
  for (const s of two ? [1, -1] : [1]) {
    const arm = box(g, 0.9, 0.06, 0.06, M.pole, s * 0.4, 4.75, 0); arm.rotation.z = s * 0.12;
    box(g, 0.5, 0.12, 0.26, M.pole, s * 0.82, 4.72, 0, 0.04);
    box(g, 0.42, 0.03, 0.2, M.lens, s * 0.82, 4.7, 0, 0, false);
  }
  return g;
}
/** the platform emergency-stop post (非常停止): a light grey post, a red box with a big button on both faces */
function estopProto() {
  const g = new THREE.Group();
  const face = cv(0.26, 0.36, 500, (c, W, H) => {
    c.fillStyle = "#d3261e"; c.fillRect(0, 0, W, H);
    rrect(c, W * 0.06, H * 0.04, W * 0.88, H * 0.22, 8, "#ffffff");
    txt(c, "非常停止", W / 2, H * 0.11, H * 0.1, "#d3261e"); txt(c, "EMERGENCY STOP", W / 2, H * 0.205, H * 0.042, "#d3261e", "center", "sans-serif");
    c.fillStyle = "#ffd21a"; c.beginPath(); c.arc(W / 2, H * 0.55, W * 0.3, 0, 7); c.fill();
    c.fillStyle = "#1a1a1a"; c.beginPath(); c.arc(W / 2, H * 0.55, W * 0.24, 0, 7); c.fill();
    txt(c, "押す", W / 2, H * 0.84, H * 0.07, "#ffffff"); txt(c, "PUSH", W / 2, H * 0.92, H * 0.045, "#ffffff", "center", "sans-serif");
  });
  const fm = mat(face, { rough: 0.4, glow: 0.12 });
  box(g, 0.3, 0.025, 0.3, M.dark, 0, 0, 0, 0.01);
  box(g, 0.07, 1.16, 0.07, pbr("#e4e6e8", { rough: 0.45, metal: 0.3 }), 0, 0.02, 0, 0.012);
  box(g, 0.14, 0.38, 0.28, M.red, 0, 1.08, 0, 0.02);
  box(g, 0.16, 0.035, 0.3, M.red, 0, 1.46, 0, 0.012);
  const lamp = cyl(g, 0.045, 0.05, 0.08, pbr("#ff5a3a", { emissive: "#ff3a1a", ei: 0.8, rough: 0.3 }), 0, 1.495, 0, 16); void lamp;
  for (const s of [1, -1]) {
    plane(g, 0.26, 0.36, fm, s * 0.0715, 1.27, 0, s * Math.PI / 2);
    const b = cyl(g, 0.048, 0.052, 0.035, pbr("#ff2a1a", { rough: 0.3, emissive: "#ff1a0a", ei: 0.25 }), 0, 0, 0, 20); b.rotation.z = -s * Math.PI / 2; b.position.set(s * 0.085, 1.07 + 0.36 * 0.45, 0);
  }
  return g;
}
/** a red 消火器 box standing on the floor */
function extProto() {
  const g = new THREE.Group();
  const face = cv(0.4, 0.74, 400, (c, W, H) => {
    c.fillStyle = "#cf2a22"; c.fillRect(0, 0, W, H);
    rrect(c, W * 0.08, H * 0.05, W * 0.84, H * 0.22, 10, "#ffffff");
    txt(c, "消火器", W / 2, H * 0.14, H * 0.12, "#cf2a22");
    rrect(c, W * 0.18, H * 0.33, W * 0.64, H * 0.48, 12, "#7f1712");
    const g2 = c.createLinearGradient(W * 0.18, 0, W * 0.82, 0); g2.addColorStop(0, "rgba(255,255,255,0.05)"); g2.addColorStop(0.3, "rgba(255,255,255,0.28)"); g2.addColorStop(0.5, "rgba(255,255,255,0.05)");
    c.fillStyle = g2; c.fillRect(W * 0.18, H * 0.33, W * 0.64, H * 0.48);
    rrect(c, W * 0.38, H * 0.42, W * 0.24, H * 0.34, 14, "#e23a2e"); c.fillStyle = "#222"; c.fillRect(W * 0.44, H * 0.37, W * 0.12, H * 0.05);
    txt(c, "FIRE EXTINGUISHER", W / 2, H * 0.89, H * 0.04, "#ffffff", "center", "sans-serif");
  });
  box(g, 0.2, 0.04, 0.38, M.dark, 0, 0, 0, 0.01);
  box(g, 0.22, 0.74, 0.4, pbr("#cf2a22", { rough: 0.4, metal: 0.15 }), 0, 0.04, 0, 0.02);
  plane(g, 0.4, 0.74, mat(face, { rough: 0.4 }), 0.112, 0.41, 0, Math.PI / 2);
  return g;
}

// ---------------- the kiosk (売店) ----------------
function snackTex(wm: number, hm: number, rows: number, seed: number) {
  const r = rng(seed);
  return cv(wm, hm, 300, (c, W, H) => {
    c.fillStyle = "#f1eee6"; c.fillRect(0, 0, W, H);
    const rh = H / rows;
    for (let k = 0; k < rows; k++) {
      const yb = (k + 1) * rh - 6, kind = k === 0 ? "bottle" : "mix";
      c.fillStyle = "#d9d4c8"; c.fillRect(0, k * rh, W, 5);
      for (let x = 6; x < W - 30;) {
        const col = PACK[Math.floor(r() * PACK.length)], t = kind === "bottle" ? (r() < 0.8 ? 0 : 3) : Math.floor(r() * 4);
        if (t === 0) { // bottle
          const w = 22, h = rh * (0.62 + r() * 0.12);
          rrect(c, x, yb - h, w, h, 7, col); c.fillStyle = "rgba(255,255,255,0.75)"; c.fillRect(x + 2, yb - h * 0.6, w - 4, h * 0.22); c.fillStyle = "#333"; c.fillRect(x + 6, yb - h - 8, 10, 9); x += w + 4;
        } else if (t === 1) { // snack box
          const w = 34 + r() * 18, h = rh * (0.55 + r() * 0.3);
          c.fillStyle = col; c.fillRect(x, yb - h, w, h); c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(x + w / 2, yb - h * 0.55, w * 0.25, 0, 7); c.fill(); c.fillStyle = "rgba(0,0,0,0.18)"; c.fillRect(x + w - 4, yb - h, 4, h); x += w + 3;
        } else if (t === 2) { // crisp bag
          const w = 46 + r() * 14, h = rh * (0.6 + r() * 0.2);
          rrect(c, x, yb - h, w, h, 10, col); c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(x, yb - h, w, 6); c.fillStyle = "#fff6c8"; c.beginPath(); c.ellipse(x + w / 2, yb - h * 0.45, w * 0.3, h * 0.18, 0, 0, 7); c.fill(); x += w + 2;
        } else { // cup noodles / cans
          const w = 32, h = rh * 0.42;
          c.fillStyle = col; c.beginPath(); c.moveTo(x, yb - h); c.lineTo(x + w, yb - h); c.lineTo(x + w - 4, yb); c.lineTo(x + 4, yb); c.fill(); c.fillStyle = "#f4f4f4"; c.fillRect(x - 1, yb - h - 4, w + 2, 5); x += w + 4;
        }
        if (r() < 0.06) x += 14;
      }
      // price tags on the shelf lip
      for (let x = 30; x < W; x += 110 + r() * 60) { c.fillStyle = "#ffffff"; c.fillRect(x, (k + 1) * rh - 10, 44, 10); c.fillStyle = "#e0302a"; c.fillRect(x, (k + 1) * rh - 10, 10, 10); }
    }
  });
}
function paperTex(wm: number, hm: number, seed: number) {
  const r = rng(seed), heads = ["速報", "優勝", "新記録", "株価", "大雪", "号外", "快勝", "絶好調", "新幹線", "特集"], mast = ["東都新聞", "スポーツ日報", "経済タイムズ", "週刊ニュース", "日刊エキスポ", "夕刊フジミ"];
  return cv(wm, hm, 320, (c, W, H) => {
    c.fillStyle = "#e9e6de"; c.fillRect(0, 0, W, H);
    const tiers = 3, th = H / tiers;
    for (let k = 0; k < tiers; k++) {
      const y0 = k * th + 6, ph = th - 14;
      c.fillStyle = "#b9b4a8"; c.fillRect(0, y0 + ph + 2, W, 6);
      for (let x = 4; x < W - 10;) {
        const pw = 70 + r() * 18, sports = r() < 0.5, mag = !sports && r() < 0.4;
        c.save(); c.translate(x, y0); c.fillStyle = mag ? PACK[Math.floor(r() * 6)] : "#fbfaf6"; c.fillRect(0, 0, pw, ph);
        c.fillStyle = sports ? ["#d81e1e", "#1b56c8", "#e08a1a"][Math.floor(r() * 3)] : mag ? "#ffffff" : "#1d2f5c"; c.fillRect(4, 4, pw - 8, ph * 0.16);
        txt(c, mast[Math.floor(r() * mast.length)], pw / 2, 4 + ph * 0.08, ph * 0.075, sports || !mag ? "#fff" : "#222");
        if (sports) { txt(c, heads[Math.floor(r() * heads.length)], pw / 2, ph * 0.42, Math.min(ph * 0.26, pw * 0.36), r() < 0.5 ? "#d81e1e" : "#1a1a1a"); c.fillStyle = "#8f9aa6"; c.fillRect(8, ph * 0.62, pw - 16, ph * 0.28); }
        else if (mag) { c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.arc(pw / 2, ph * 0.6, pw * 0.28, 0, 7); c.fill(); txt(c, heads[Math.floor(r() * heads.length)], pw / 2, ph * 0.33, ph * 0.12, "#fff"); }
        else { for (let l = 0; l < 9; l++) { c.fillStyle = "rgba(40,40,40,0.55)"; c.fillRect(8, ph * (0.27 + l * 0.075), pw - 16 - (l % 3) * 8, 3); } txt(c, heads[Math.floor(r() * heads.length)], pw / 2, ph * 0.3, ph * 0.12, "#1a1a1a"); }
        c.restore(); x += pw * (0.82 + r() * 0.1);
      }
    }
  });
}
function fridgeTex(seed: number) {
  const r = rng(seed);
  return cv(0.98, 1.62, 300, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#f7fbff"); g.addColorStop(1, "#dfe9f2"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rows = 5, rh = (H - 20) / rows;
    for (let k = 0; k < rows; k++) {
      const yb = 10 + (k + 1) * rh - 6;
      c.fillStyle = "#c6d0da"; c.fillRect(0, yb, W, 7);
      for (let x = 10; x < W - 26; x += 27) {
        const col = PACK[Math.floor(r() * PACK.length)], h = rh * (0.7 + r() * 0.15), can = k >= 3 && r() < 0.6;
        void col; bottle(c, x, yb, 23, can ? h * 0.8 : h, DRINKS[Math.floor(r() * DRINKS.length)], can);
      }
    }
    // the door frame, the handle and a glare streak
    c.strokeStyle = "#9aa3ad"; c.lineWidth = 14; c.strokeRect(7, 7, W - 14, H - 14); c.fillStyle = "#8a939c"; c.fillRect(W - 30, H * 0.3, 10, H * 0.4);
    c.fillStyle = "rgba(255,255,255,0.22)"; c.beginPath(); c.moveTo(W * 0.15, 0); c.lineTo(W * 0.38, 0); c.lineTo(W * 0.05, H); c.lineTo(0, H); c.lineTo(0, H * 0.6); c.fill();
  });
}
function kiosk(R: THREE.Object3D, cx: number, cz: number) {
  const K = new THREE.Group(); K.position.set(cx, 0, cz); R.add(K);
  const white = pbr("#f4f3ef", { rough: 0.5 }), trim = pbr("#c7ccd2", { rough: 0.35, metal: 0.6 }), orange = "#d8732a";
  const XB = -1.45, XF = 1.15, ZL = 2.85, HB = 2.3; // back, front (+x, the serving side), half length, body height
  // shell: back wall, end walls, floor kick
  box(K, 0.1, HB, ZL * 2 - 0.2, white, XB + 0.05, 0, 0, 0.01);
  for (const s of [1, -1]) box(K, XF - XB, HB, 0.1, white, (XB + XF) / 2, 0, s * (ZL - 0.05), 0.015);
  box(K, XF - XB + 0.02, 0.1, ZL * 2 + 0.02, pbr("#5b6168", { rough: 0.6 }), (XB + XF) / 2, 0, 0, 0);
  // roof with the fascia: orange band with 売店 on the front and the -z end
  const fasciaF = cv(ZL * 2 + 0.1, 0.42, 300, (c, W, H) => {
    c.fillStyle = orange; c.fillRect(0, 0, W, H); c.fillStyle = "#ffffff"; c.fillRect(0, H - 8, W, 8); c.fillStyle = "#c95c0c"; c.fillRect(0, 0, W, 6);
    txt(c, "売店", W * 0.3, H * 0.5, H * 0.62, "#ffffff"); txt(c, "SHOP", W * 0.43, H * 0.56, H * 0.3, "#fff3d6", "center", "sans-serif");
    txt(c, "駅弁・おみやげ・新聞・飲物", W * 0.7, H * 0.52, H * 0.3, "#ffffff");
  });
  const fasciaE = cv(XF - XB + 0.1, 0.42, 300, (c, W, H) => { c.fillStyle = orange; c.fillRect(0, 0, W, H); c.fillStyle = "#ffffff"; c.fillRect(0, H - 8, W, 8); txt(c, "売店", W * 0.38, H * 0.5, H * 0.62, "#ffffff"); txt(c, "SHOP", W * 0.72, H * 0.56, H * 0.3, "#fff3d6", "center", "sans-serif"); });
  const roofM = [mat(fasciaF, { rough: 0.45, glow: 0.12 }), white, pbr("#d9dbdd", { rough: 0.7 }), white, white, mat(fasciaE, { rough: 0.45, glow: 0.12 })];
  const roof = new THREE.Mesh(new THREE.BoxGeometry(XF - XB + 0.1, 0.42, ZL * 2 + 0.1), roofM);
  roof.position.set((XB + XF) / 2 - 0.05 + 0.05, HB + 0.21, 0); roof.castShadow = roof.receiveShadow = true; K.add(roof);
  // the striped awning over the serving side, with its valance
  const stripes = cv(1, 0.2, 256, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#e9e2d2" : "#b85a26"; c.fillRect((i * W) / 8, 0, W / 8, H); } });
  stripes.wrapS = THREE.RepeatWrapping; stripes.repeat.set(ZL * 2 / 0.5, 1);
  const awM = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.75 });
  const aw = box(K, 0.42, 0.025, ZL * 2, awM, XF + 0.18, HB - 0.12, 0); aw.rotation.z = -0.52;
  box(K, 0.02, 0.13, ZL * 2, awM, XF + 0.36, HB - 0.36, 0);
  // the glowing drinks fridge at the -z end of the front
  const FZ0 = -ZL + 0.1, FZ1 = -1.6, FX0 = 0.35;
  box(K, XF - FX0, 2.08, FZ1 - FZ0, pbr("#eef1f4", { rough: 0.4, metal: 0.2 }), (FX0 + XF) / 2, 0, (FZ0 + FZ1) / 2, 0.02);
  const glass = plane(K, FZ1 - FZ0 - 0.12, 1.62, mat(fridgeTex(11), { rough: 0.15, glow: 0.95 }), XF + 0.002, 0.24 + 0.81, (FZ0 + FZ1) / 2, Math.PI / 2); glass.layers.set(NOINK);
  const head = cv(0.98, 0.16, 400, (c, W, H) => { c.fillStyle = "#1f6fd0"; c.fillRect(0, 0, W, H); txt(c, "つめたい お飲物", W / 2, H * 0.52, H * 0.6, "#ffffff"); });
  plane(K, FZ1 - FZ0 - 0.12, 0.16, mat(head, { glow: 0.5 }), XF + 0.002, 1.97, (FZ0 + FZ1) / 2, Math.PI / 2);
  // the counter with the newspaper rack on its front
  const CZ0 = FZ1 + 0.02, CZ1 = ZL - 0.1, CX0 = 0.72;
  box(K, XF - CX0, 0.9, CZ1 - CZ0, white, (CX0 + XF) / 2, 0, (CZ0 + CZ1) / 2, 0.01);
  box(K, XF - CX0 + 0.16, 0.05, CZ1 - CZ0 + 0.04, pbr("#c4946a", { rough: 0.45 }), (CX0 + XF) / 2 + 0.06, 0.9, (CZ0 + CZ1) / 2, 0.012);
  plane(K, CZ1 - CZ0 - 0.06, 0.8, mat(paperTex(CZ1 - CZ0 - 0.06, 0.8, 5), { rough: 0.7, glow: 0.08 }), XF + 0.002, 0.48, (CZ0 + CZ1) / 2, Math.PI / 2);
  for (const y of [0.08, 0.34, 0.6]) box(K, 0.07, 0.025, CZ1 - CZ0 - 0.06, trim, XF + 0.035, y, (CZ0 + CZ1) / 2, 0.008);
  // on the counter: two sweets trays and the till
  const sweets = cv(0.6, 0.3, 300, (c, W, H) => { const r = rng(3); c.fillStyle = "#f3efe6"; c.fillRect(0, 0, W, H); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { rrect(c, 6 + i * (W - 12) / 6, 6 + j * (H - 12) / 3, (W - 12) / 6 - 6, (H - 12) / 3 - 6, 6, PACK[Math.floor(r() * PACK.length)]); } });
  for (const z of [-0.9, 0.0]) {
    const tr = box(K, 0.3, 0.12, 0.6, white, 0.98, 0.95, z, 0.01); tr.rotation.z = 0.25;
    const tp = plane(K, 0.6, 0.3, mat(sweets, { rough: 0.6, glow: 0.1 }), 0.98 + 0.0, 1.0 + 0.085, z, Math.PI / 2, -Math.PI / 2 + 0.25); void tp;
  }
  box(K, 0.32, 0.16, 0.36, pbr("#2b2e33", { rough: 0.5 }), 0.88, 0.95, 1.9, 0.02);
  box(K, 0.04, 0.18, 0.26, pbr("#3a3e44", { rough: 0.4 }), 0.82, 1.11, 1.9, 0.01);
  // the back shelves of snacks and drinks (lit a little so they read inside the kiosk's shade)
  const SX = XB + 0.1;
  box(K, 0.42, 0.85, ZL * 2 - 0.2, white, SX + 0.21, 0, 0, 0.01);
  plane(K, ZL * 2 - 0.24, 1.4, mat(snackTex(ZL * 2 - 0.24, 1.4, 4, 21), { rough: 0.6, glow: 0.28 }), SX + 0.002, 0.85 + 0.7, 0, Math.PI / 2);
  for (const y of [0.85, 1.2, 1.55, 1.9]) box(K, 0.36, 0.022, ZL * 2 - 0.24, trim, SX + 0.18, y - 0.011, 0, 0.006);
  // the light inside, under the roof
  const lp = plane(K, 1.2, ZL * 2 - 0.6, pbr("#ffffff", { emissive: "#fff8ea", ei: 1.4 }), -0.2, HB - 0.002, 0, 0, Math.PI / 2); lp.layers.set(NOINK);
  // the price board on the -z end (faces the platform's open end) and an ekiben poster on the back
  const price = cv(1.1, 0.8, 300, (c, W, H) => {
    c.fillStyle = "#1d2f5c"; c.fillRect(0, 0, W, H); c.fillStyle = orange; c.fillRect(0, 0, W, H * 0.17);
    txt(c, "おしながき  PRICE", W / 2, H * 0.09, H * 0.1, "#ffffff");
    const items: [string, string][] = [["駅弁 各種", "1,180円"], ["おにぎり", "180円"], ["サンドイッチ", "390円"], ["お茶", "160円"], ["コーヒー", "150円"], ["新聞", "160円"], ["アイス", "230円"]];
    items.forEach(([a, b], i) => { const y = H * (0.25 + i * 0.105); txt(c, a, W * 0.07, y, H * 0.072, "#ffffff", "left"); txt(c, b, W * 0.93, y, H * 0.072, "#ffd84a", "right"); c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(W * 0.07, y + H * 0.045, W * 0.86, 2); });
  });
  box(K, 1.2, 0.9, 0.04, trim, -0.15, 1.05, -ZL - 0.02, 0.01);
  plane(K, 1.1, 0.8, mat(price, { rough: 0.5, glow: 0.15 }), -0.15, 1.5, -ZL - 0.042, Math.PI);
  const poster = cv(1.6, 1.0, 250, (c, W, H) => {
    c.fillStyle = "#fff4e0"; c.fillRect(0, 0, W, H); c.fillStyle = "#c8281e"; c.fillRect(0, 0, W, H * 0.22);
    txt(c, "名物 駅弁", W * 0.5, H * 0.11, H * 0.15, "#ffffff");
    // a bento box: lacquer tray, rice with an umeboshi, salmon, tamagoyaki, greens, a shrimp
    const bx = W * 0.12, by = H * 0.3, bw = W * 0.76, bh = H * 0.6;
    rrect(c, bx, by, bw, bh, 18, "#1a1a1a"); rrect(c, bx + 10, by + 10, bw - 20, bh - 20, 12, "#a3231b");
    const cell = (x: number, y: number, w: number, h: number, col: string) => rrect(c, bx + 18 + x * (bw - 36), by + 18 + y * (bh - 36), w * (bw - 36) - 8, h * (bh - 36) - 8, 8, col);
    cell(0, 0, 0.45, 1, "#fbfbf6"); c.fillStyle = "#d2283a"; c.beginPath(); c.arc(bx + 18 + 0.22 * (bw - 36), by + bh / 2, 16, 0, 7); c.fill();
    cell(0.45, 0, 0.3, 0.5, "#f08a5a"); cell(0.75, 0, 0.25, 0.5, "#f6d24a"); cell(0.45, 0.5, 0.3, 0.5, "#5aa83a"); cell(0.75, 0.5, 0.25, 0.5, "#f3a07a");
    txt(c, "1,180円", W * 0.82, H * 0.93, H * 0.09, "#c8281e");
  });
  plane(K, 1.6, 1.0, mat(poster, { rough: 0.55, glow: 0.08 }), XB - 0.002, 1.2, 0.6, -Math.PI / 2);
  return K;
}

// ---------------- the SUBSCRIBE sticker ----------------
function sticker(R: THREE.Object3D, x: number, y: number, z: number, ry: number) {
  const t = cv(0.11, 0.028, 2400, (c, W, H) => { rrect(c, 0, 0, W, H, H * 0.25, "#e5201b"); txt(c, "SUBSCRIBE", W / 2, H * 0.55, H * 0.62, "#ffffff", "center", "Montserrat, Arial, sans-serif"); });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 });
  plane(R, 0.11, 0.028, m, x, y, z, ry);
}

// ---------------- the build ----------------
export function build(R: THREE.Object3D) {
  M = mats();
  const G = new THREE.Group(); G.name = "props"; R.add(G);
  const cxs = PLATS.map((p) => (p.x0 + p.x1) / 2); // centre lines: -17.22, -4.5, 12.66
  const [c0, c1, c2] = cxs;
  const rows2: THREE.Matrix4[] = [], rows1: THREE.Matrix4[] = [], binsAt: THREE.Matrix4[] = [];
  /** two back-to-back seat rows centred in the band z0..z1 on centre line cx, with a walk-through gap between */
  const benchBand = (cx: number, z0: number, z1: number) => { const zc = (z0 + z1) / 2, d = SEAT_L / 2 + 0.5; if (z1 - z0 < 5) rows2.push(at(cx, zc)); else rows2.push(at(cx, zc - d), at(cx, zc + d)); };

  // --- P1 (ours): vending corner, three seat bands, the kiosk, a few extras further down
  const Z = P1_ZONES;
  const b1 = vendCorner(G, Z.vending[0], Z.vending[2] + 0.05, 1, ["red", "blue", "white"], 3, true); if (b1) binsAt.push(b1);
  benchBand(c1, Z.benchesA[2], Z.benchesA[3]); benchBand(c1, Z.benchesB[2], Z.benchesB[3]); benchBand(c1, Z.benchesC[2], Z.benchesC[3]);
  kiosk(G, (Z.kiosk[0] + Z.kiosk[1]) / 2, (Z.kiosk[2] + Z.kiosk[3]) / 2);
  benchBand(c1, 109, 115);
  const b1b = vendCorner(G, Z.vending[0], 129.2, 1, ["green", "white"], 31, true); if (b1b) binsAt.push(b1b);
  // the open part: single rows facing +x (the train), as in the old station
  rows1.push(at(-7.4, -16), at(-7.4, -1.0));

  // --- P0 (behind us; its track is on the +x side, so everything faces +x)
  const dx = Z.vending[0] - c1; // the machines' backs sit this far from the centre line (-1.1)
  const b0 = vendCorner(G, c0 + dx, Z.vending[2] + 0.05, 1, ["blue", "white"], 13, true); if (b0) binsAt.push(b0);
  const b0b = vendCorner(G, c0 + dx, 78.4, 1, ["red", "green"], 17, true); if (b0b) binsAt.push(b0b);
  for (const [z0, z1] of [[Z.benchesA[2], Z.benchesA[3]], [Z.benchesB[2], Z.benchesB[3]], [Z.benchesC[2], Z.benchesC[3]], [109, 115], [-12, -8]]) benchBand(c0, z0, z1);

  // --- P2 (across the tracks; its machines face -x, toward us)
  const b2 = vendCorner(G, c2 - dx, Z.vending[2] + 0.05, -1, ["white", "red"], 23, true); if (b2) binsAt.push(b2);
  const b2b = vendCorner(G, c2 - dx, 78.4, -1, ["blue", "white"], 29, true); if (b2b) binsAt.push(b2b);
  for (const [z0, z1] of [[Z.benchesA[2], Z.benchesA[3]], [Z.benchesB[2], Z.benchesB[3]], [Z.benchesC[2], Z.benchesC[3]], [109, 115], [-12, -8]]) benchBand(c2, z0, z1);
  stamp(G, seatRowProto(2), rows2);
  stamp(G, seatRowProto(1), rows1);
  stamp(G, binProto(), binsAt);
  // the SUBSCRIBE sticker: low on the paper compartment of P1's first bin (under the canopy)
  if (b1) { const p = new THREE.Vector3().setFromMatrixPosition(b1); sticker(G, p.x + 0.2035, 0.24, p.z + 0.52, Math.PI / 2); }

  // --- lamp posts in the open part (z < canopy start)
  stamp(G, lampProto(false), [8, -4, -28, -40].map((z) => at(-7.4, z)));
  stamp(G, lampProto(false), [8, -4, -16, -28, -40].map((z) => at(c0, z)));
  stamp(G, lampProto(true), [8, -4, -16, -28, -40].map((z) => at(c2, z)));

  // --- emergency-stop posts 1.8 m in from every track edge, ~40 m apart (faces along the platform)
  const ez = [-34, 26, 66, 106, 146], ex: number[] = [];
  PLATS.forEach((p) => { if (p.edges[0]) ex.push(p.x0 + 1.8); if (p.edges[1]) ex.push(p.x1 - 1.8); });
  stamp(G, estopProto(), ex.flatMap((x) => ez.map((z) => at(x, z, Math.PI / 2))));

  // --- 消火器 boxes on the open-end side of some canopy columns (0.3 m clear of the column)
  const ext: THREE.Matrix4[] = [];
  const col = (cx: number, cz: number) => { if (!COLS_Z.includes(cz)) return; ext.push(at(cx, cz - 0.22 - 0.3 - 0.11, Math.PI / 2)); };
  for (const z of [57, 97, 137]) col(c1, z);
  for (const z of [47, 77, 127]) col(c0, z);
  for (const z of [27, 87, 137]) col(c2, z);
  stamp(G, extProto(), ext);
  void rep; void photo;
}
