// Station part: all the signage on the three platforms, JR style in Japanese + English. Hanging boards come down
// from the deck underside (STN.roof) on thin rods with their bottoms at >= 2.4 m; ads and the safety poster sit on
// the canopy columns (platform centre lines at COLS_Z, r ~ 0.22) at eye height. Lit faces (LED, lightboxes) are on
// NOINK. Nothing new inside STAGE except the standing name board (kept exactly as in the old single-file station).
//   z 15.0  name board (upper tier, platform centre)   z 15.5  track-number boards over each platform half (lower)
//   z 21    LED departure boards (P1, P0, P2 centres)   z 61    a second LED board over P1
//   z 27/87 station clocks on P1 (x -2.6)              z 48    exit / transfer boards over each stair mouth
//   car-number plates: P1 track A at DOORS_A, elsewhere every 25 m (z = 10 + 25k) under the canopy only
//   x 9.15 / -13.73, z 40: name boards parallel to the track on P2 (facing -x, across to P1) and P0 (facing +x)
import * as THREE from "three";
import { STN, PLATS, DOORS_A, JP, NAVY, pbr, box, canvasTex, signTex, board, rod } from "./common";
import { NOINK } from "../../whitedeath/ink";

const LAT = "Montserrat, Inter, sans-serif";
type G = CanvasRenderingContext2D;
const COL_R = 0.22;
const steel = () => pbr("#9aa0a6", { rough: 0.4, metal: 0.6 });
const alu = () => pbr("#c9ced4", { rough: 0.35, metal: 0.55 });

// ---------------- canvas helpers ----------------
/** a canvas face of w x h metres at ppm px per metre */
const face = (w: number, h: number, draw: (g: G, W: number, H: number) => void, ppm = 256, falloff = 0.86) => {
  const W = Math.round(w * ppm), H = Math.round(h * ppm);
  return canvasTex(W, H, (g) => {
    draw(g, W, H);
    // the backlight: brighter in the middle, a touch dimmer at the edges (multiply)
    g.save(); g.globalCompositeOperation = "multiply"; g.setTransform(1, 0, 0, H / W, 0, 0);
    const gr = g.createRadialGradient(W / 2, W / 2, W * 0.05, W / 2, W / 2, W * 0.75);
    const e = Math.round(255 * falloff); gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, `rgb(${e},${e},${e})`);
    g.fillStyle = gr; g.fillRect(0, 0, W, W); g.restore();
  });
};
/** one line of text (px), shrunk to fit maxW */
function txt(g: G, t: string, x: number, y: number, px: number, col: string, o: { font?: string; weight?: string; align?: CanvasTextAlign; maxW?: number } = {}) {
  g.fillStyle = col; g.textAlign = o.align ?? "center"; g.textBaseline = "middle";
  let s = px; const set = () => { g.font = `${o.weight ?? "bold"} ${Math.round(s)}px ${o.font ?? JP}`; };
  set();
  if (o.maxW) { const w = g.measureText(t).width; if (w > o.maxW) { s *= o.maxW / w; set(); } }
  g.fillText(t, x, y);
}
/** a bold JR-style arrow centred at (x, y), s = length, a = direction (0 = right, PI/2 = down) */
function arrow(g: G, x: number, y: number, s: number, a: number, col: string) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath();
  const t = s * 0.15, hw = s * 0.36, hl = s * 0.42;
  g.moveTo(-s / 2, -t); g.lineTo(s / 2 - hl, -t); g.lineTo(s / 2 - hl, -hw); g.lineTo(s / 2, 0); g.lineTo(s / 2 - hl, hw); g.lineTo(s / 2 - hl, t); g.lineTo(-s / 2, t);
  g.closePath(); g.fill(); g.restore();
}
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// ---------------- sign bodies ----------------
/** a framed sign (origin = bottom centre of the frame), front face +z, back face -z (same texture unless given);
 *  glow > 0.3 makes it a lightbox (faces on NOINK) */
function sign(p: THREE.Object3D, w: number, h: number, t: THREE.Texture, o: { back?: THREE.Texture | null; frame?: string; depth?: number; edge?: number; glow?: number; rough?: number } = {}) {
  const g = new THREE.Group(); p.add(g);
  const e = o.edge ?? 0.04, d = o.depth ?? 0.14, glow = o.glow ?? 0.45;
  box(g, w + 2 * e, h + 2 * e, d, pbr(o.frame ?? "#8f969d", { rough: 0.32, metal: 0.75 }), 0, 0, 0, 0.012);
  const mk = (tt: THREE.Texture) => new THREE.MeshStandardMaterial({ map: tt, roughness: o.rough ?? 0.18, metalness: 0.05, emissive: "#ffffff", emissiveMap: tt, emissiveIntensity: glow, envMapIntensity: 1.3 });
  const sides: [number, THREE.Texture | null][] = [[1, t], [-1, o.back === undefined ? t : o.back]];
  for (const [s, tt] of sides) {
    if (!tt) continue;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mk(tt)); f.position.set(0, e + h / 2, s * (d / 2 + 0.002)); f.rotation.y = s > 0 ? 0 : Math.PI;
    f.receiveShadow = true; if (glow > 0.3) f.layers.set(NOINK); g.add(f);
  }
  return g;
}
/** hang a group (positioned, its origin at its bottom) from the deck on rods at local x offsets, from local y = top */
function hang(g: THREE.Object3D, top: number, xs: number[], r = 0.013) {
  const y1 = STN.roof - g.position.y;
  for (const x of xs) {
    rod(g, new THREE.Vector3(x, top - 0.02, 0), new THREE.Vector3(x, y1, 0), r, steel(), 6);
    box(g, 0.08, 0.03, 0.08, steel(), x, y1 - 0.03, 0);
  }
}
/** place: world position of the bottom centre, facing direction as a y rotation (0 = +z, PI = -z, -PI/2 = -x) */
const place = (g: THREE.Object3D, x: number, y: number, z: number, ry: number) => { g.position.set(x, y, z); g.rotation.y = ry; return g; };
const FACE_NEG_Z = Math.PI;

// ---------------- textures ----------------
const CITY: Record<string, [string, string]> = { tokyo: ["東京方面", "for Tokyo"], osaka: ["新大阪方面", "for Shin-Osaka"] };
/** track number board: navy, yellow number, white direction */
function trackTex(no: number, dir: keyof typeof CITY, w: number, h: number) {
  const [jp, en] = CITY[dir];
  return face(w, h, (g, W, H) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = H * 0.025; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
    txt(g, `${no}`, H * 0.62, H * 0.53, H * 0.74, "#ffd23a", { font: LAT, weight: "900" });
    txt(g, "番線", H * 1.36, H * 0.6, H * 0.26, "#ffffff");
    txt(g, "Track", H * 1.36, H * 0.3, H * 0.15, "#ffd23a", { font: LAT, weight: "800" });
    g.fillStyle = "rgba(255,255,255,0.6)"; g.fillRect(H * 1.72, H * 0.2, H * 0.025, H * 0.6);
    const cx = (H * 1.75 + W) / 2, mw = W - H * 1.95;
    txt(g, jp, cx, H * 0.4, H * 0.4, "#ffffff", { maxW: mw });
    txt(g, `Track ${no}  ${en}`, cx, H * 0.79, H * 0.17, "#cfe0ff", { font: LAT, weight: "800", maxW: mw });
  });
}
/** the station name (the old board's layout, any size) */
const nameTex = (w: number, h: number) => signTex(w, h, "#ffffff", [
  { t: "しんこう", x: 0.5, y: 0.13, size: 0.11, col: "#333" },
  { t: "新港", x: 0.5, y: 0.38, size: 0.34, col: "#111" },
  { t: "Shinkō", x: 0.5, y: 0.6, size: 0.1, col: "#333", font: "sans-serif" },
  { t: "← 本町 Honmachi", x: 0.04, y: 0.86, size: 0.09, col: "#fff", align: "left" },
  { t: "東港 Higashi-Minato →", x: 0.96, y: 0.86, size: 0.09, col: "#fff", align: "right" },
], [{ y: 0.74, h: 0.26, col: "#2a5fc0" }]);
/** a crisper, hanging version of the name board (canvas at 320 px/m, Montserrat romaji) */
const nameTexHang = (w: number, h: number) => face(w, h, (g, W, H) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
  txt(g, "しんこう", W / 2, H * 0.13, H * 0.12, "#333");
  txt(g, "新　港", W / 2, H * 0.39, H * 0.36, "#111");
  txt(g, "Shinkō", W / 2, H * 0.63, H * 0.1, "#333", { font: LAT, weight: "800" });
  g.fillStyle = "#2a5fc0"; g.fillRect(0, H * 0.74, W, H * 0.26);
  txt(g, "← 本町 Honmachi", W * 0.03, H * 0.87, H * 0.1, "#fff", { align: "left" });
  txt(g, "東港 Higashi-Minato →", W * 0.97, H * 0.87, H * 0.1, "#fff", { align: "right" });
}, 320);

// LED departure board: text drawn at one canvas px per LED, then redrawn as round dots
const LED_COLS = 224, LED_ROWS = 60, LED_W = 2.6, LED_H = (2.6 / LED_COLS) * LED_ROWS;
const AMBER = "#ff9a1c", GREEN = "#46ff5c", RED = "#ff3a2a", WHITE = "#ffe6c4";
const LC = { name: 3, num: 88, time: 96, dest: 150, track: 221 };
type Seg = { t: string; x: number; col: string; lat?: boolean; align?: CanvasTextAlign };
type Dep = { kind: "のぞみ" | "ひかり" | "こだま"; no: string; time: string; dest: string; track: number };
const KIND_COL = { のぞみ: AMBER, ひかり: RED, こだま: "#3c8cff" };
const depRow = (d: Dep): Seg[] => [
  { t: d.kind, x: LC.name, col: KIND_COL[d.kind] }, { t: d.no, x: LC.num, col: GREEN, lat: true, align: "right" },
  { t: d.time, x: LC.time, col: GREEN, lat: true }, { t: d.dest, x: LC.dest, col: AMBER }, { t: `${d.track}`, x: LC.track, col: GREEN, lat: true, align: "right" },
];
/** the channel's quiet easter egg: an out-of-service train whose "destination" is SUBSCRIBE */
const EGG: Seg[] = [{ t: "回送", x: LC.name, col: WHITE }, { t: "SUBSCRIBE", x: LC.time, col: AMBER, lat: true }];
function ledTex(rows: Seg[][]) {
  const s = document.createElement("canvas"); s.width = LED_COLS; s.height = LED_ROWS;
  const g = s.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, LED_COLS, LED_ROWS);
  rows.forEach((segs, i) => {
    const cy = 3 + i * 19 + 8;
    for (const sg of segs) {
      g.fillStyle = sg.col; g.textAlign = sg.align ?? "left"; g.textBaseline = "middle";
      g.font = sg.lat ? `800 15px ${LAT}` : `bold 16px ${JP}`; g.fillText(sg.t, sg.x, cy + (sg.lat ? 1 : 0));
    }
  });
  const d = g.getImageData(0, 0, LED_COLS, LED_ROWS).data, P = 6;
  return canvasTex(LED_COLS * P, LED_ROWS * P, (c) => {
    c.fillStyle = "#060606"; c.fillRect(0, 0, LED_COLS * P, LED_ROWS * P);
    for (let y = 0; y < LED_ROWS; y++) for (let x = 0; x < LED_COLS; x++) {
      const i = (y * LED_COLS + x) * 4, m = Math.max(d[i], d[i + 1], d[i + 2]), cx = x * P + P / 2, cy = y * P + P / 2;
      if (m > 105) {
        const k = 255 / m, col = `rgb(${Math.round(d[i] * k)},${Math.round(d[i + 1] * k)},${Math.round(d[i + 2] * k)})`;
        c.globalAlpha = 0.28; c.fillStyle = col; c.beginPath(); c.arc(cx, cy, P * 0.62, 0, 7); c.fill();
        c.globalAlpha = 1; c.beginPath(); c.arc(cx, cy, P * 0.4, 0, 7); c.fill();
      } else { c.fillStyle = "#1c1a18"; c.beginPath(); c.arc(cx, cy, P * 0.3, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
  });
}
/** the printed column headings above the LED area */
const ledHeader = () => face(LED_W, 0.12, (g, W, H) => {
  g.fillStyle = "#16171a"; g.fillRect(0, 0, W, H);
  const at = (dot: number) => (dot / LED_COLS) * W;
  const head = (j: string, e: string, dot: number, align: CanvasTextAlign = "left") => {
    g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = "#e8e8e8";
    g.font = `bold ${Math.round(H * 0.5)}px ${JP}`; const jw = g.measureText(j).width;
    g.fillText(j, at(dot), H * 0.52);
    g.font = `800 ${Math.round(H * 0.32)}px ${LAT}`; g.fillStyle = "#a9b4c2";
    g.fillText(e, at(dot) + (align === "left" ? jw + H * 0.2 : -jw - H * 0.2), H * 0.55);
  };
  head("列車", "Train", LC.name); head("時刻", "Time", LC.time); head("行先", "For", LC.dest); head("番線", "Track", LC.track, "right");
});
/** a double-sided LED departure board hung at (x, z), bottom at 2.55 */
function ledBoard(p: THREE.Object3D, x: number, z: number, front: Seg[][], back: Seg[][]) {
  const W = LED_W + 0.2, H = 0.05 + LED_H + 0.02 + 0.12 + 0.05, D = 0.2;
  const g = place(new THREE.Group(), x, 2.55, z, FACE_NEG_Z); p.add(g);
  box(g, W, H, D, pbr("#1c1e22", { rough: 0.38, metal: 0.6 }), 0, 0, 0, 0.02);
  box(g, W - 0.6, 0.05, 0.1, pbr("#2a2c31", { rough: 0.5, metal: 0.4 }), 0, H, 0);
  const hdr = ledHeader();
  const ledM = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ color: "#ffffff", map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 1.5, roughness: 0.12, envMapIntensity: 1.4 });
  const hdrM = new THREE.MeshStandardMaterial({ map: hdr, roughness: 0.5, emissive: "#ffffff", emissiveMap: hdr, emissiveIntensity: 0.15 });
  for (const [s, rows] of [[1, front], [-1, back]] as const) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(LED_W, LED_H), ledM(ledTex(rows as Seg[][])));
    f.position.set(0, 0.05 + LED_H / 2, s * (D / 2 + 0.003)); f.rotation.y = s > 0 ? 0 : Math.PI; f.layers.set(NOINK); g.add(f);
    const hd = new THREE.Mesh(new THREE.PlaneGeometry(LED_W, 0.12), hdrM);
    hd.position.set(0, 0.05 + LED_H + 0.02 + 0.06, s * (D / 2 + 0.002)); hd.rotation.y = f.rotation.y; g.add(hd);
  }
  hang(g, H + 0.05, [-1.0, 1.0], 0.016);
  return g;
}

/** car-number plate (blue, big white number, reserved / non-reserved band) */
function carTex(n: number) {
  return face(0.5, 0.5, (g, W, H) => {
    g.fillStyle = "#1f5fbf"; g.fillRect(0, 0, W, H);
    txt(g, `${n}`, W * 0.36, H * 0.38, H * 0.6, "#ffffff", { font: LAT, weight: "900" });
    txt(g, "号車", W * 0.75, H * 0.3, H * 0.17, "#ffffff");
    txt(g, `Car ${n}`, W * 0.75, H * 0.52, H * 0.11, "#d6e4ff", { font: LAT, weight: "800" });
    const free = n <= 3;
    g.fillStyle = free ? "#2f9a4a" : "#ffffff"; g.fillRect(0, H * 0.72, W, H * 0.28);
    txt(g, free ? "自由席" : "指定席", W * 0.5, H * 0.81, H * 0.14, free ? "#ffffff" : "#c8201a");
    txt(g, free ? "Non-reserved" : "Reserved", W * 0.5, H * 0.94, H * 0.08, free ? "#ffffff" : "#c8201a", { font: LAT, weight: "800" });
  }, 320);
}
function carPlate(p: THREE.Object3D, x: number, z: number, n: number) {
  const g = place(sign(p, 0.5, 0.5, carTex(n), { frame: "#b4bac1", edge: 0.025, depth: 0.08, glow: 0.38 }), x, 2.6, z, FACE_NEG_Z);
  hang(g, 0.55, [-0.17, 0.17], 0.01);
}

/** exit (yellow) + transfer (orange) board over a stair mouth */
const exitTex = (w: number, h: number) => face(w, h, (g, W, H) => {
  const split = W * 0.5;
  g.fillStyle = "#f2c419"; g.fillRect(0, 0, split, H);
  g.fillStyle = "#f08a1e"; g.fillRect(split, 0, W - split, H);
  g.fillStyle = "#1a1a1a"; g.fillRect(split - H * 0.015, 0, H * 0.03, H);
  arrow(g, H * 0.5, H * 0.5, H * 0.66, Math.PI / 2, "#1a1a1a");
  txt(g, "出口", H * 1.55, H * 0.4, H * 0.46, "#1a1a1a");
  txt(g, "Exit", H * 1.55, H * 0.8, H * 0.2, "#1a1a1a", { font: LAT, weight: "800" });
  txt(g, "中央口", (H * 2.4 + split) / 2, H * 0.4, H * 0.28, "#1a1a1a", { maxW: split - H * 2.5 });
  txt(g, "Central", (H * 2.4 + split) / 2, H * 0.78, H * 0.16, "#1a1a1a", { font: LAT, weight: "800" });
  arrow(g, split + H * 0.5, H * 0.5, H * 0.66, Math.PI / 2, "#1a1a1a");
  const cx = (split + H * 1.0 + W) / 2, mw = W - split - H * 1.15;
  txt(g, "在来線のりかえ", cx, H * 0.4, H * 0.36, "#1a1a1a", { maxW: mw });
  txt(g, "Transfer to JR Lines", cx, H * 0.8, H * 0.18, "#1a1a1a", { font: LAT, weight: "800", maxW: mw });
}, 320);

/** station clock: white face, black hands at 14:31, black rim, two faces (axis along z) */
const clockFace = () => canvasTex(512, 512, (g) => {
  const c = 256; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r0 = big ? 196 : 214, r1 = 232;
    g.strokeStyle = "#111"; g.lineWidth = big ? 16 : 5; g.beginPath();
    g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); g.stroke();
  }
});
function clock(p: THREE.Object3D, x: number, z: number) {
  const R = 0.3, D = 0.12, yc = 2.95;
  const g = place(new THREE.Group(), x, yc, z, 0); p.add(g);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, D, 40), pbr("#202226", { rough: 0.3, metal: 0.7 }));
  rim.rotation.x = Math.PI / 2; rim.castShadow = true; g.add(rim);
  const fm = new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.12, emissive: "#ffffff", emissiveMap: clockFace(), emissiveIntensity: 0.35, envMapIntensity: 1.3 });
  const black = pbr("#111214", { rough: 0.5 }), red = pbr("#d8261c", { rough: 0.5 });
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(R, 48), fm); f.position.z = s * (D / 2 + 0.002); f.rotation.y = s > 0 ? 0 : Math.PI; g.add(f);
    // hands: hour 2.5 + 31/60 h, minute 31, second 8 (clockwise as seen from that face)
    const hand = (len: number, wid: number, ang: number, m: THREE.Material, dz: number, tail = 0.05) => {
      const hg = new THREE.Group(); hg.position.z = s * (D / 2 + dz); hg.rotation.z = -s * ang; g.add(hg);
      const b = new THREE.Mesh(new THREE.BoxGeometry(wid, len + tail, 0.008), m); b.position.y = (len - tail) / 2; hg.add(b);
    };
    hand(R * 0.55, 0.035, ((2 + 31 / 60) / 12) * Math.PI * 2, black, 0.008);
    hand(R * 0.82, 0.024, (31 / 60) * Math.PI * 2, black, 0.016);
    hand(R * 0.86, 0.007, (8 / 60) * Math.PI * 2, red, 0.024, 0.08);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 16), black); cap.rotation.x = Math.PI / 2; cap.position.z = s * (D / 2 + 0.03); g.add(cap);
  }
  rod(g, new THREE.Vector3(0, R + 0.02, 0), new THREE.Vector3(0, STN.roof - yc, 0), 0.02, steel(), 8);
  box(g, 0.12, 0.04, 0.12, steel(), 0, STN.roof - yc - 0.04, 0);
}

// ---------------- ads and posters (made-up brands only) ----------------
const AD_W = 0.728, AD_H = 1.03, AD_PPM = 420;
const fujiAd = () => face(AD_W, AD_H, (g, W, H) => {
  const sky = g.createLinearGradient(0, 0, 0, H * 0.66); sky.addColorStop(0, "#69b4ea"); sky.addColorStop(1, "#e3f2fb");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // the mountain and its snow cap
  const mt = g.createLinearGradient(0, 0, W, 0); mt.addColorStop(0, "#6f8fbd"); mt.addColorStop(0.5, "#56739f"); mt.addColorStop(1, "#38527a");
  g.fillStyle = mt; g.beginPath(); g.moveTo(-W * 0.05, H * 0.66); g.lineTo(W * 0.42, H * 0.27); g.lineTo(W * 0.58, H * 0.27); g.lineTo(W * 1.05, H * 0.66); g.closePath(); g.fill();
  const haze = g.createLinearGradient(0, H * 0.45, 0, H * 0.66); haze.addColorStop(0, "rgba(220,235,248,0)"); haze.addColorStop(1, "rgba(220,235,248,0.55)"); g.fillStyle = haze; g.fillRect(0, H * 0.45, W, H * 0.21);
  g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(W * 0.42, H * 0.27); g.lineTo(W * 0.58, H * 0.27); g.lineTo(W * 0.69, H * 0.36);
  for (let i = 0; i <= 8; i++) g.lineTo(W * (0.69 - i * 0.0475), H * (i % 2 ? 0.4 : 0.36) + (i === 4 ? H * 0.02 : 0));
  g.closePath(); const sn = g.createLinearGradient(W * 0.4, 0, W * 0.7, 0); sn.addColorStop(0, "#ffffff"); sn.addColorStop(1, "#cfdbe8"); g.fillStyle = sn; g.fill();
  // lake, far shore, reflection
  const lake = g.createLinearGradient(0, H * 0.66, 0, H * 0.8); lake.addColorStop(0, "#3d86c4"); lake.addColorStop(1, "#2e6aa3");
  g.fillStyle = lake; g.fillRect(0, H * 0.66, W, H * 0.14);
  g.fillStyle = "#2f6b3a"; g.fillRect(0, H * 0.645, W, H * 0.02);
  g.fillStyle = "rgba(255,255,255,0.35)"; for (let i = 0; i < 7; i++) g.fillRect(W * (0.38 + (i % 3) * 0.04), H * (0.69 + i * 0.012), W * 0.12, 2);
  // cherry branch in the top corner
  g.strokeStyle = "#5a3a2a"; g.lineWidth = W * 0.02; g.beginPath(); g.moveTo(W * 1.02, H * 0.04); g.quadraticCurveTo(W * 0.75, H * 0.08, W * 0.6, H * 0.2); g.stroke();
  const pink = ["#f7b6c8", "#f4a3bb", "#fbd0dc"];
  for (let i = 0; i < 26; i++) { const t = i / 25, bx = W * (1.0 - t * 0.42) + Math.sin(i * 2.3) * W * 0.05, by = H * (0.05 + t * 0.15) + Math.cos(i * 1.7) * H * 0.03; g.fillStyle = pink[i % 3]; g.beginPath(); g.arc(bx, by, W * 0.03, 0, 7); g.fill(); }
  // headline and brand band
  txt(g, "ひと息、富士へ。", W * 0.33, H * 0.1, H * 0.06, "#14325e", { maxW: W * 0.6 });
  txt(g, "Slow down at Mt. Fuji", W * 0.33, H * 0.16, H * 0.024, "#14325e", { font: LAT, weight: "800" });
  g.fillStyle = "#ffffff"; g.fillRect(0, H * 0.8, W, H * 0.2);
  txt(g, "ふじみ旅行", W * 0.5, H * 0.855, H * 0.06, "#d8261c");
  txt(g, "FUJIMI TRAVEL", W * 0.5, H * 0.905, H * 0.026, "#14325e", { font: LAT, weight: "900" });
  txt(g, "富士五湖 2泊3日  ¥29,800〜", W * 0.5, H * 0.955, H * 0.03, "#333", { maxW: W * 0.9 });
}, AD_PPM);
const bentoAd = () => face(AD_W, AD_H, (g, W, H) => {
  g.fillStyle = "#fff3df"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#c8201a"; g.fillRect(0, 0, W, H * 0.16);
  txt(g, "駅弁まつり", W / 2, H * 0.07, H * 0.075, "#ffffff");
  txt(g, "EKIBEN FAIR", W / 2, H * 0.135, H * 0.028, "#ffe3a0", { font: LAT, weight: "900" });
  // the bento, top down: lacquer box with six compartments
  const bx = W * 0.1, by = H * 0.22, bw = W * 0.8, bh = H * 0.42;
  g.fillStyle = "#2a1a16"; rr(g, bx - 8, by - 8, bw + 16, bh + 16, 14); g.fill();
  g.fillStyle = "#b01d18"; rr(g, bx - 4, by - 4, bw + 8, bh + 8, 10); g.fill();
  const cw = bw / 3, ch = bh / 2;
  const cell = (i: number, j: number, draw: (x: number, y: number, w: number, h: number) => void) => {
    const x = bx + i * cw + 4, y = by + j * ch + 4, w = cw - 8, h = ch - 8; g.fillStyle = "#3a2420"; g.fillRect(x - 2, y - 2, w + 4, h + 4); draw(x, y, w, h);
  };
  cell(0, 0, (x, y, w, h) => { g.fillStyle = "#fbfaf4"; g.fillRect(x, y, w, h); g.fillStyle = "#d4263a"; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.16, 0, 7); g.fill(); g.fillStyle = "#222"; for (let k = 0; k < 14; k++) g.fillRect(x + ((k * 37) % w), y + ((k * 53) % h), 3, 2); });
  cell(1, 0, (x, y, w, h) => { g.fillStyle = "#f08a5d"; rr(g, x + w * 0.1, y + h * 0.2, w * 0.8, h * 0.6, 10); g.fill(); g.strokeStyle = "#fbd3bf"; g.lineWidth = 3; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + w * (0.1 + k * 0.2), y + h * 0.22); g.lineTo(x + w * (0.18 + k * 0.2), y + h * 0.78); g.stroke(); } });
  cell(2, 0, (x, y, w, h) => { for (let k = 0; k < 3; k++) { g.fillStyle = "#f6cf3a"; g.fillRect(x + w * 0.1, y + h * (0.12 + k * 0.27), w * 0.8, h * 0.22); g.fillStyle = "#e0b020"; g.fillRect(x + w * 0.1, y + h * (0.12 + k * 0.27) + h * 0.1, w * 0.8, 3); } });
  cell(0, 1, (x, y, w, h) => { for (let k = 0; k < 4; k++) { g.fillStyle = "#a8642a"; g.beginPath(); g.ellipse(x + w * (0.3 + (k % 2) * 0.4), y + h * (0.3 + Math.floor(k / 2) * 0.4), w * 0.2, h * 0.17, k, 0, 7); g.fill(); } });
  cell(1, 1, (x, y, w, h) => { for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? "#3e9a3a" : "#2f7f2c"; g.beginPath(); g.arc(x + w * (0.22 + (k % 3) * 0.28), y + h * (0.32 + Math.floor(k / 3) * 0.38), w * 0.15, 0, 7); g.fill(); } });
  cell(2, 1, (x, y, w, h) => { g.fillStyle = "#f2b7c6"; g.fillRect(x + w * 0.12, y + h * 0.2, w * 0.76, h * 0.25); g.fillStyle = "#f4e27a"; g.fillRect(x + w * 0.12, y + h * 0.55, w * 0.76, h * 0.25); });
  txt(g, "特製 幕の内弁当", W / 2, H * 0.72, H * 0.055, "#2a1a16", { maxW: W * 0.9 });
  txt(g, "¥1,280", W / 2, H * 0.8, H * 0.07, "#c8201a", { font: LAT, weight: "900" });
  g.fillStyle = "#2a1a16"; g.fillRect(0, H * 0.87, W, H * 0.13);
  txt(g, "さくら亭", W / 2, H * 0.915, H * 0.045, "#ffffff");
  txt(g, "SAKURA-TEI  ·  2F 改札内", W / 2, H * 0.965, H * 0.022, "#f4d9a0", { maxW: W * 0.9 });
}, AD_PPM);
const teaAd = () => face(AD_W, AD_H, (g, W, H) => {
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#f3faea"); bg.addColorStop(1, "#a9d986"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // leaves
  for (let i = 0; i < 9; i++) { g.save(); g.translate(W * (0.15 + ((i * 0.37) % 0.75)), H * (0.2 + ((i * 0.23) % 0.6))); g.rotate(i * 1.3); g.fillStyle = i % 2 ? "#5da83a" : "#3f8a2a"; g.beginPath(); g.ellipse(0, 0, W * 0.07, W * 0.03, 0, 0, 7); g.fill(); g.restore(); }
  // the bottle
  const bx = W * 0.2, bw = W * 0.3, by = H * 0.28, bh = H * 0.5;
  g.fillStyle = "#2f7a2a"; rr(g, bx + bw * 0.3, by - H * 0.1, bw * 0.4, H * 0.06, 6); g.fill();
  g.fillStyle = "rgba(220,240,210,0.9)"; rr(g, bx + bw * 0.25, by - H * 0.05, bw * 0.5, H * 0.07, 8); g.fill();
  const liq = g.createLinearGradient(bx, 0, bx + bw, 0); liq.addColorStop(0, "#7cc24a"); liq.addColorStop(0.5, "#a8dc6a"); liq.addColorStop(1, "#5ea83a");
  g.fillStyle = liq; rr(g, bx, by, bw, bh, 22); g.fill();
  g.fillStyle = "#ffffff"; g.fillRect(bx, by + bh * 0.3, bw, bh * 0.38);
  g.fillStyle = "#2f7a2a"; g.fillRect(bx, by + bh * 0.3, bw, bh * 0.05); g.fillRect(bx, by + bh * 0.63, bw, bh * 0.05);
  txt(g, "緑", bx + bw / 2, by + bh * 0.42, bw * 0.42, "#1f5a1c"); txt(g, "茶", bx + bw / 2, by + bh * 0.55, bw * 0.42, "#1f5a1c");
  g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(bx + bw * 0.12, by + bh * 0.05, bw * 0.08, bh * 0.22);
  // copy, vertical (tategaki) on the right
  const col = (t: string, x: number, y0: number, s: number, c: string) => { for (let i = 0; i < t.length; i++) txt(g, t[i], x, y0 + i * s * 1.05, s, c); };
  col("しずく緑茶", W * 0.78, H * 0.2, H * 0.075, "#1f5a1c");
  col("やすらぎの一杯", W * 0.63, H * 0.26, H * 0.036, "#2f6b2a");
  g.fillStyle = "#d8261c"; g.beginPath(); g.arc(W * 0.17, H * 0.12, W * 0.1, 0, 7); g.fill();
  txt(g, "新発売", W * 0.17, H * 0.12, W * 0.055, "#ffffff");
  g.fillStyle = "#1f5a1c"; g.fillRect(0, H * 0.88, W, H * 0.12);
  txt(g, "SHIZUKU GREEN TEA", W / 2, H * 0.915, H * 0.03, "#ffffff", { font: LAT, weight: "900", maxW: W * 0.9 });
  txt(g, "みどり園 MIDORIEN  525ml", W / 2, H * 0.962, H * 0.022, "#d9f0c8", { maxW: W * 0.9 });
}, AD_PPM);
/** the safety poster (green cross, 安全第一 / 指差確認, a pointing hand) */
const safetyTex = () => face(0.6, 0.85, (g, W, H) => {
  g.fillStyle = "#fffdf2"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#1d7a3a"; g.fillRect(0, 0, W, H * 0.07); g.fillRect(0, H * 0.96, W, H * 0.04);
  const cx = W / 2, cy = H * 0.19, s = W * 0.13; g.fillRect(cx - s, cy - s / 3, 2 * s, (2 * s) / 3); g.fillRect(cx - s / 3, cy - s, (2 * s) / 3, 2 * s);
  txt(g, "安全第一", W / 2, H * 0.4, H * 0.12, "#1d7a3a");
  txt(g, "SAFETY FIRST", W / 2, H * 0.48, H * 0.035, "#1d7a3a", { font: LAT, weight: "900" });
  txt(g, "指差確認", W / 2, H * 0.6, H * 0.1, "#c0201a");
  // a pointing hand: fist + index finger
  const hx = W * 0.42, hy = H * 0.79; g.fillStyle = "#f2c9a0"; g.strokeStyle = "#222"; g.lineWidth = 4;
  rr(g, hx - W * 0.1, hy - H * 0.05, W * 0.2, H * 0.11, 14); g.fill(); g.stroke();
  rr(g, hx + W * 0.06, hy - H * 0.035, W * 0.24, H * 0.04, 10); g.fill(); g.stroke();
  for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(hx + W * 0.1, hy + H * (0.0 + k * 0.022)); g.lineTo(hx + W * 0.02, hy + H * (0.0 + k * 0.022)); g.stroke(); }
  txt(g, "ヨシ!", W * 0.82, H * 0.86, H * 0.05, "#c0201a");
}, 320);

/** a flat poster frame or lightbox strapped to a round column, facing direction ry, centre height yc */
function colPanel(p: THREE.Object3D, cx: number, cz: number, ry: number, w: number, h: number, yc: number, t: THREE.Texture, lit: boolean) {
  const d = lit ? 0.07 : 0.025;
  const g = place(sign(p, w, h, t, { back: null, frame: lit ? "#c3c8ce" : "#b9bfc6", edge: lit ? 0.04 : 0.015, depth: d, glow: lit ? 0.5 : 0.05, rough: lit ? 0.15 : 0.6 }),
    cx + Math.sin(ry) * (COL_R + d / 2 + 0.004), yc - h / 2 - (lit ? 0.04 : 0.015), cz + Math.cos(ry) * (COL_R + d / 2 + 0.004), ry);
  // two straps round the column
  const strap = new THREE.CylinderGeometry(COL_R + 0.006, COL_R + 0.006, 0.035, 28, 1, true);
  for (const y of [yc - h / 2 + 0.12, yc + h / 2 - 0.12]) { const s = new THREE.Mesh(strap, alu()); s.position.set(cx, y, cz); p.add(s); }
  return g;
}

// ---------------- build ----------------
export function build(R: THREE.Object3D) {
  const root = new THREE.Group(); root.name = "signs"; R.add(root);
  const pc = PLATS.map((q) => (q.x0 + q.x1) / 2);

  // --- 6. the standing name board at the open end (exactly as before)
  const name = nameTex(3.4, 1.3);
  const nb = board(root, 3.4, 1.3, name, "#d0d4d9"); nb.position.set(-5.9, 1.35, 6.0);
  for (const s of [-1, 1]) box(root, 0.1, 1.4, 0.1, pbr("#c9cdd2", { rough: 0.4, metal: 0.5 }), -5.9 + s * 1.45, 0, 6.0);

  // --- 1 + 6. the canopy start on each platform: name board (upper tier, centre) and track boards (lower tier, halves)
  const TB_W = 2.5, TB_H = 0.55, NB_W = 2.7, NB_H = 0.86;
  const hangName = nameTexHang(NB_W, NB_H);
  const trackBoard = (x: number, no: number, dir: keyof typeof CITY) => {
    const g = place(sign(root, TB_W, TB_H, trackTex(no, dir, TB_W, TB_H), { frame: "#7d848c" }), x, 2.5, STN.canopy0 + 1.5, FACE_NEG_Z);
    hang(g, TB_H + 0.08, [-TB_W * 0.36, TB_W * 0.36]);
  };
  PLATS.forEach((q, i) => {
    const g = place(sign(root, NB_W, NB_H, hangName, { frame: "#b4bac1", glow: 0.4 }), pc[i], 3.18, STN.canopy0 + 1.0, FACE_NEG_Z);
    hang(g, NB_H + 0.08, [-NB_W * 0.36, NB_W * 0.36]);
    const half = (q.x1 - q.x0) / 4;
    if (i === 1) { trackBoard(-2.4, 14, "tokyo"); trackBoard(-6.6, 15, "osaka"); }
    if (i === 0) trackBoard(pc[0] + half + 0.1, 15, "osaka");
    if (i === 2) { trackBoard(pc[2] - half + 0.05, 13, "tokyo"); trackBoard(pc[2] + half - 0.05, 12, "osaka"); }
  });
  // name boards parallel to the track: P2 facing -x (across to P1), P0 facing +x (across to P1 too)
  const sideName = nameTexHang(3.0, 0.95);
  for (const [x, ry] of [[PLATS[2].x0 + 1.0, -Math.PI / 2], [PLATS[0].x1 - 1.0, Math.PI / 2]] as const) {
    const g = place(sign(root, 3.0, 0.95, sideName, { frame: "#b4bac1", glow: 0.4 }), x, 2.6, 40, ry);
    hang(g, 0.95 + 0.08, [-1.1, 1.1]);
  }

  // --- 2. LED departure boards
  const d14: Dep[] = [{ kind: "のぞみ", no: "23", time: "14:32", dest: "東京", track: 14 }, { kind: "ひかり", no: "511", time: "14:47", dest: "東京", track: 14 }];
  const d15: Dep[] = [{ kind: "のぞみ", no: "46", time: "14:36", dest: "新大阪", track: 15 }, { kind: "こだま", no: "735", time: "14:52", dest: "名古屋", track: 15 }];
  const d1312: Dep[] = [{ kind: "ひかり", no: "642", time: "14:40", dest: "東京", track: 13 }, { kind: "のぞみ", no: "218", time: "14:44", dest: "新大阪", track: 12 }];
  const rows = (ds: Dep[]) => [...ds.map(depRow), EGG];
  ledBoard(root, pc[1], 21, rows(d14), rows(d15));
  ledBoard(root, pc[1], 61, rows(d14), rows(d15));
  ledBoard(root, pc[0], 21, rows(d15), rows(d15));
  ledBoard(root, pc[2], 21, rows(d1312), rows(d1312));

  // --- 3. car-number plates above the boarding marks (only under the canopy)
  const under = (z: number) => z >= STN.canopy0 && z <= STN.canopy1 - 1;
  DOORS_A.forEach((z, k) => { if (under(z)) carPlate(root, -1.9, z, k + 1); });
  const edgesX: number[] = [PLATS[1].x0 + 1.9, PLATS[0].x1 - 1.9, PLATS[2].x0 + 1.9, PLATS[2].x1 - 1.9];
  for (const x of edgesX) for (let k = 0; 10 + 25 * k < STN.canopy1; k++) { const z = 10 + 25 * k; if (under(z)) carPlate(root, x, z, k + 1); }

  // --- 4. exit / transfer boards over each stair mouth
  const EX_W = 3.2, EX_H = 0.55, ex = exitTex(EX_W, EX_H);
  for (const x of pc) {
    const g = place(sign(root, EX_W, EX_H, ex, { frame: "#7d848c" }), x, 2.55, 47.9, FACE_NEG_Z);
    hang(g, EX_H + 0.08, [-EX_W * 0.38, EX_W * 0.38]);
  }

  // --- 5. station clocks on P1
  clock(root, -2.6, 27); clock(root, -2.6, 87);

  // --- 7. on the columns: ads (lightboxes) and the safety poster, facing along the platform or across the tracks
  const fuji = fujiAd(), bento = bentoAd(), tea = teaAd(), safety = safetyTex();
  const ad = (x: number, z: number, ry: number, t: THREE.Texture) => colPanel(root, x, z, ry, AD_W, AD_H, 1.55, t, true);
  ad(pc[1], 17, FACE_NEG_Z, fuji);
  colPanel(root, pc[1], 27, FACE_NEG_Z, 0.6, 0.85, 1.5, safety, false);
  ad(pc[1], 37, FACE_NEG_Z, bento);
  ad(pc[1], 57, FACE_NEG_Z, tea);
  ad(pc[1], 67, FACE_NEG_Z, fuji);
  ad(pc[2], 27, -Math.PI / 2, tea); ad(pc[2], 37, -Math.PI / 2, fuji);
  ad(pc[0], 27, Math.PI / 2, bento); ad(pc[0], 37, Math.PI / 2, tea);

  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.receiveShadow = true; } });
}
