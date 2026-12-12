// The lunar arena (village slot, ORIGIN.village): a turf pitch with markings, two goals, low bleachers of astronaut
// fans (instanced cards), floodlights, a scoreboard, ad boards; round it a concrete apron and a little Moon base
// (domes + tunnels, solar arrays, a dish, a lander, a rover, flags on stiff rods); out on the plain grey regolith
// with craters and rocks to the mountains, the distance markers along the kick line, and the trajectory tubes
// (drawn out per frame with setDrawRange) for the 45-degree and 211 km/h kicks and the main kick's straight line.
import * as THREE from "three";
import { Batch, boxGeo, V, lam, quad } from "./build";
import { pitchHD, netTex, FlagCode, flagTex } from "./art";
import { txt } from "./art2010";
import { ctex, rng } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { PITCH, GOAL, BLEACH, MARKS, markAt, DIR, SPOT, parab, flightT, K_45, K_211, K_MAIN, V3 } from "./story";
import { FanStand, Seat, seatAt, seatTex } from "./fans";
import { Flag } from "./places";
import { ballMesh } from "./balls";

const TAU = Math.PI * 2;
const col = (c: string) => lam("c" + c, () => ({ color: c }));
const M4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s: V3 = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(...s));
const cyl = (r0: number, r1: number, h: number, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n).translate(0, h / 2, 0);
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number, u0 = 0, v0 = 0) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u0 + u, v0 + v, u0, v0);
const noink = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => c.layers.set(NOINK)); return o; };

// ---------------- textures ----------------
/** 1024 px = 30 m of regolith: grey dust, pebbles, little craters with lit and shaded rims */
const regolith = () => ctex("regolith", 1024, 1024, (g, r) => {
  g.fillStyle = "#8d8c88"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,118,112,0.35)" : "rgba(170,168,160,0.3)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 20 + r() * 120, 12 + r() * 80, r() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,60,58,0.35)" : "rgba(220,218,210,0.35)"; g.fillRect(r() * 1024, r() * 1024, 2 + r() * 3, 2 + r() * 2); }
  for (let i = 0; i < 70; i++) { // small craters
    const x = r() * 1024, y = r() * 1024, rr = 6 + r() * r() * 46;
    g.fillStyle = "rgba(70,70,68,0.55)"; g.beginPath(); g.ellipse(x, y, rr, rr * 0.92, 0, 0, TAU); g.fill();
    g.strokeStyle = "rgba(225,222,214,0.7)"; g.lineWidth = Math.max(2, rr * 0.18); g.beginPath(); g.arc(x, y, rr, Math.PI * 0.9, Math.PI * 1.9); g.stroke();
    g.strokeStyle = "rgba(40,40,40,0.5)"; g.beginPath(); g.arc(x, y, rr, Math.PI * 1.95, Math.PI * 0.85); g.stroke();
  }
  // a few boot prints and rover tracks
  for (let k = 0; k < 3; k++) { g.strokeStyle = "rgba(60,60,58,0.4)"; g.lineWidth = 10; g.setLineDash([14, 10]); g.beginPath(); const y0 = r() * 1024; g.moveTo(0, y0); g.bezierCurveTo(300, y0 + 200, 700, y0 - 200, 1024, y0 + 60); g.stroke(); g.setLineDash([]); }
});
const apronTex = () => ctex("moonApron", 512, 512, (g, r) => {
  g.fillStyle = "#b7b6b1"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.1)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.strokeStyle = "rgba(80,80,80,0.5)"; g.lineWidth = 3; for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  g.fillStyle = "rgba(245,197,24,0.7)"; for (let k = 0; k < 512; k += 64) g.fillRect(k, 250, 34, 10);
});
const panelTex = () => ctex("solarPanel", 512, 256, (g) => {
  g.fillStyle = "#1b2f6a"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#8aa6e0"; g.lineWidth = 3; for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.moveTo(40, 0); g.lineTo(140, 0); g.lineTo(60, 256); g.lineTo(-40, 256); g.fill();
});
const domeTex = () => ctex("domePanels", 512, 256, (g) => {
  g.fillStyle = "#e9ecf0"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#9aa3ad"; g.lineWidth = 3; for (let x = 0; x <= 512; x += 43) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = "#2a3a5a"; for (let x = 20; x < 512; x += 86) g.fillRect(x, 190, 22, 14);
  g.fillStyle = "#d23b3b"; g.fillRect(0, 236, 512, 10);
});
const markTex = (m: number) => ctex("mark" + m, 512, 256, (g) => {
  g.fillStyle = "#16161c"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#ffd23a"; g.lineWidth = 16; g.strokeRect(10, 10, 492, 236);
  txt(g, m >= 1000 ? `${m / 1000} km` : `${m} m`, 256, 132, 150, "#ffd23a");
});
const moonBoard = () => ctex("moonBoard", 1024, 512, (g) => {
  g.fillStyle = "#0c2a3b"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#1b3f9e"; g.fillRect(14, 12, 996, 62); g.strokeStyle = "#e8ecf0"; g.lineWidth = 4; g.strokeRect(14, 12, 996, 62);
  txt(g, "★ LUNAR ARENA · SEA OF TRANQUILITY ★", 512, 45, 40, "#ffd23a");
  txt(g, "EARTH XI", 262, 130, 58, "#f4f6f8"); txt(g, "MOON XI", 762, 130, 58, "#f4f6f8");
  for (const [x, n] of [[168, "0"], [666, "0"]] as const) { g.fillStyle = "#06090e"; g.fillRect(x, 186, 190, 214); g.strokeStyle = "#d8dde4"; g.lineWidth = 5; g.strokeRect(x, 186, 190, 214); txt(g, n, x + 95, 296, 180, "#f8f8f2"); }
  g.fillStyle = "#e8ecf0"; g.fillRect(470, 280, 84, 22);
  g.fillStyle = "#1b3f9e"; g.fillRect(14, 430, 996, 66); g.strokeStyle = "#e8ecf0"; g.lineWidth = 4; g.strokeRect(14, 430, 996, 66);
  txt(g, "GRAVITY 1.62 m/s²  ·  AIR: NONE", 512, 465, 40, "#ffd23a");
});
const adMoon = () => ctex("adMoon", 2048, 128, (g) => {
  const ads: [string, string, string][] = [["ZEBRA COLA", "#d23b3b", "#ffffff"], ["KUDU SPACE LINES", "#132a63", "#e8c45a"], ["SAVANNA MOBILE", "#f07a1a", "#ffffff"], ["MOON CHEESE CO.", "#f5c518", "#16161c"]];
  ads.forEach(([s, b, f], i) => { g.fillStyle = b; g.fillRect(i * 512, 0, 512, 128); txt(g, s, i * 512 + 256, 66, 58, f); g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(i * 512 + 509, 0, 3, 128); });
});
/** the Earth as seen from the Moon, computed per pixel: a lit sphere with Africa toward us (rough real coastlines,
 *  noisy edges), jungle / savanna / desert by latitude, ice, oceans with a sun glint, swirling fbm clouds, a soft
 *  terminator into the night side, and a thin blue atmosphere glowing round the rim */
export const earthTex = () => ctex("earthReal", 1024, 1024, (g) => {
  const S = 1024, R = 470, C = 512, im = g.createImageData(S, S), d = im.data;
  const hsh = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), e = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  const fbm = (x: number, y: number, o = 5) => { let s2 = 0, amp = 0.5, f = 1; for (let i = 0; i < o; i++) { s2 += amp * vn(x * f, y * f); f *= 2.03; amp *= 0.5; } return s2; };
  const P = (pts: number[][]) => pts;
  const LAND = [
    P([[-17, 21], [-13, 28], [-6, 35.8], [10, 37.2], [20, 32], [32, 31.5], [34, 28], [43, 12], [51, 11.8], [41, -1.5], [40, -15], [35, -24], [27, -33.5], [20, -34.8], [17.5, -29], [12, -17], [13, -9], [9, -1], [5, 4.5], [-4, 5], [-8, 4.5], [-13, 8], [-17, 14.5]]), // Africa
    P([[35, 31], [48, 30], [57, 25], [59, 22], [52, 16], [44, 12.5], [42.5, 16], [39, 21], [35, 28]]), // Arabia
    P([[44, -12], [50, -15], [47, -25], [43.5, -22], [44.5, -16]]), // Madagascar
    P([[-9.5, 37], [-9, 43.5], [-1.5, 44], [-4.5, 48.5], [3, 51], [9, 54.5], [14, 54], [23, 54], [30, 46], [41, 41.5], [36, 36.5], [27, 36.5], [24, 38], [19, 40], [15.5, 38], [13, 41], [7, 43.5], [3, 42], [-0.5, 38.5], [-5.6, 36]]), // Europe
    P([[-35, -6], [-39, -14], [-41, -22.5], [-48, -26], [-53, -34], [-58, -38.5], [-65, -42], [-68, -50], [-75, -53], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 1], [-77, 8], [-72, 12], [-62, 10.5], [-52, 5], [-50, 0]]), // South America
  ];
  const inPoly = (pts: number[][], x: number, y: number) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const L = [-0.62, 0.3, 0.72], Ln = Math.hypot(...L), sx = L[0] / Ln, sy = L[1] / Ln, sz = L[2] / Ln;
  const lon0 = 18, lat0 = 8, tilt = 0.2;
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const i = (py * S + px) * 4, x = (px - C) / R, y = -(py - C) / R, r2 = x * x + y * y;
    if (r2 > 1.0) { // the atmosphere halo just outside the limb
      const rr = Math.sqrt(r2), h = Math.max(0, 1 - (rr - 1) / 0.045);
      const lit = Math.max(0, (x * sx + y * sy) / rr * 0.7 + 0.5);
      d[i] = 90; d[i + 1] = 170; d[i + 2] = 255; d[i + 3] = Math.round(255 * h * h * (0.25 + 0.75 * lit) * 0.9); continue;
    }
    const z = Math.sqrt(1 - r2);
    // view rotation: lat0 tilt about x, small roll
    const yr = y * Math.cos(tilt) - x * Math.sin(tilt), xr = x * Math.cos(tilt) + y * Math.sin(tilt);
    const cl = Math.cos((lat0 * Math.PI) / 180), sl = Math.sin((lat0 * Math.PI) / 180);
    const y2 = yr * cl + z * sl, z2 = -yr * sl + z * cl;
    const lat = (Math.asin(Math.max(-1, Math.min(1, y2))) * 180) / Math.PI, lon = (Math.atan2(xr, z2) * 180) / Math.PI + lon0;
    const nx = fbm(lon * 0.09, lat * 0.09, 4), wob = (nx - 0.5) * 5;
    let land = false; for (const pg of LAND) if (inPoly(pg, lon + wob, lat + wob * 0.8)) { land = true; break; }
    const ice = Math.abs(lat) > 70 + (nx - 0.5) * 8;
    let cr: number, cg: number, cb: number;
    if (ice) { cr = 235; cg = 240; cb = 245; }
    else if (land) {
      const dry = Math.max(0, 1 - Math.abs(Math.abs(lat) - 22) / 11) * (lat > 0 ? 1 : 0.6) + (lon > 35 && lat > 12 ? 0.6 : 0), n2 = fbm(lon * 0.3, lat * 0.3, 4);
      const k = Math.max(0, Math.min(1, dry * 1.1 + (n2 - 0.5) * 0.6));
      const jungle = Math.max(0, 1 - Math.abs(lat) / 9);
      cr = 52 + 150 * k + 10 * n2; cg = 92 + 90 * k - 30 * jungle; cb = 38 + 70 * k;
      if (Math.abs(lat) > 40) { cr = 70 + 40 * n2; cg = 100 + 30 * n2; cb = 55; }
    } else { const n3 = fbm(lon * 0.15 + 9, lat * 0.15, 3); cr = 10 + 18 * n3; cg = 44 + 30 * n3; cb = 110 + 45 * n3; }
    // clouds: swirled fbm, a band of storms near the equator
    const sw = fbm(lon * 0.05 + 3, lat * 0.05, 3) * 6;
    const cv = fbm(lon * 0.11 + Math.cos(sw) * 2.5, lat * 0.16 + Math.sin(sw) * 2.5, 6) + 0.12 * Math.exp(-((lat - 6) ** 2) / 60) - 0.08 * Math.exp(-((Math.abs(lat) - 25) ** 2) / 40);
    const cloud = Math.max(0, Math.min(1, (cv - 0.5) / 0.16));
    cr = cr + (248 - cr) * cloud; cg = cg + (250 - cg) * cloud; cb = cb + (255 - cb) * cloud;
    // light: diffuse with a soft terminator, night side dark, ocean glint, atmospheric scatter toward the rim
    const ndl = x * sx + y * sy + z * sz, day = Math.max(0, Math.min(1, (ndl + 0.06) / 0.32));
    const diff = 0.06 + 0.94 * Math.max(0, ndl) ** 0.85;
    const hx = sx, hy = sy, hz = sz + 1, hn = Math.hypot(hx, hy, hz), spec = !land && !ice ? Math.pow(Math.max(0, (x * hx + y * hy + z * hz) / hn), 80) * (1 - cloud) * 220 : 0;
    const rim = Math.pow(1 - z, 2.2);
    let r3 = cr * diff * day + spec + 70 * rim * day, g3 = cg * diff * day + spec + 120 * rim * day, b3 = cb * diff * day + spec + 200 * rim * day;
    const night = 1 - day; r3 += 4 * night; g3 += 6 * night; b3 += 14 * night;
    d[i] = Math.min(255, r3); d[i + 1] = Math.min(255, g3); d[i + 2] = Math.min(255, b3); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});

export type MoonParts = { fans: FanStand[]; ball: THREE.Mesh; tubes: { main: THREE.Mesh; d45: THREE.Mesh; d211: THREE.Mesh }; line: THREE.Mesh };

/** trajectory tube along a kick, drawn out with setDrawRange */
const tube = (k: typeof K_45, r: number, n: number, color: string) => {
  const T = flightT(k), pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) { const p = parab(k, (T * i) / n); pts.push(V(p[0], p[1], p[2])); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 8, false);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.15), fog: false }));
  m.frustumCulled = false; m.layers.set(NOINK); m.visible = false;
  return m;
};

export const buildMoon = (G: THREE.Group): MoonParts => {
  const b = new Batch(), nb = new Batch(), r = rng(1969), { hw, hl } = PITCH;
  // ---- the plain ----
  const rg = regolith(); rg.anisotropy = 16;
  const gm = lam("regolithM", () => ({ map: rg }));
  const R = 4800, T = 30;
  const inner = 74; // the apron covers the middle
  const gq = (x0: number, x1: number, z0: number, z1: number) => nb.add(flat(x0, x1, z0, z1, -0.05, (x1 - x0) / T, (z1 - z0) / T, (x0 + R) / T, (R - z1) / T), gm);
  gq(-R, R, inner + 14, R); gq(-R, R, -R, -inner - 14); gq(-R, -inner, -inner - 14, inner + 14); gq(inner, R, -inner - 14, inner + 14);
  const ap = lam("apronM", () => ({ map: apronTex() }));
  { const px = hw + 1.5, pz = hl + 18.5; const aq = (x0: number, x1: number, z0: number, z1: number) => nb.add(flat(x0, x1, z0, z1, -0.02, (x1 - x0) / 16, (z1 - z0) / 16), ap);
    aq(-inner, inner, pz, inner + 14); aq(-inner, inner, -inner - 14, -pz); aq(-inner, -px, -pz, pz); aq(px, inner, -pz, pz); }
  // craters: raised rims (lathe) + a darker floor, scattered out to the mountains, kept off the arena
  const rimM = col("#9e9c96"), floorM = col("#6f6e6a");
  for (let i = 0; i < 360; i++) {
    const a = r() * TAU, d = 110 + Math.sqrt(r()) * 2900, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 3 + r() * r() * 70;
    const pts = [new THREE.Vector2(s * 0.62, 0.02), new THREE.Vector2(s * 0.9, s * 0.07), new THREE.Vector2(s, s * 0.09), new THREE.Vector2(s * 1.35, 0.0)];
    nb.add(new THREE.LatheGeometry(pts, 28), rimM, M4(x, -0.05, z));
    nb.add(new THREE.CircleGeometry(s * 0.66, 28).rotateX(-Math.PI / 2), floorM, M4(x, -0.02, z));
  }
  const rockM = col("#7d7b76");
  for (let i = 0; i < 700; i++) {
    const a = r() * TAU, d = 80 + Math.sqrt(r()) * 2600, s = 0.2 + r() * r() * 2.4;
    nb.add(new THREE.DodecahedronGeometry(s, 0).scale(1, 0.6, 1.2), rockM, M4(Math.cos(a) * d, s * 0.25, Math.sin(a) * d, r() * 3, r() * 0.5));
  }
  // rounded lunar mountains on the horizon (jittered icosahedra, two rings), not sharp cones
  const mtM = col("#8a8984"), mtM2 = col("#6f6e6a");
  for (let i = 0; i < 70; i++) {
    const far = i % 2, a = (i / 70) * TAU + r() * 0.06, d = (far ? 4300 : 3600) + r() * 250, h = (far ? 300 : 140) + r() * (far ? 420 : 220), w = 380 + r() * 420;
    const g = new THREE.SphereGeometry(1, 40, 20), pa = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pa.count; k++) {
      const X = pa.getX(k), Y = pa.getY(k), Z = pa.getZ(k);
      const j = 0.86 + 0.1 * Math.sin(X * 5.1 + Z * 3.7 + i) + 0.05 * Math.sin(X * 13.3 - Z * 11.1 + i * 2) + 0.025 * Math.sin(X * 29 + Z * 31);
      pa.setXYZ(k, X * j, Math.max(-0.2, Y) * j * (0.85 + 0.15 * Math.sin(X * 3 + i)), Z * j);
    }
    g.computeVertexNormals();
    nb.add(g, far ? mtM2 : mtM, M4(Math.cos(a) * d, -h * 0.15, Math.sin(a) * d, r() * 3, 0, 0, [w, h, w * 0.8]));
  }
  // ---- the pitch ----
  const turf = lam("pitchHD", () => ({ map: pitchHD() }));
  if (turf.map) { turf.map.anisotropy = 16; turf.map.needsUpdate = true; }
  const ext = hw + 1.5, extz = hl + 18.5;
  b.add(flat(-ext, ext, -extz, extz, 0, (2 * ext) / 10.5, (2 * extz) / 10.5, 0.5, 0.5 + hl / 10.5), turf);
  const lines = new Batch(), lw = 0.12, lm = twoTone(new THREE.MeshLambertMaterial({ color: "#f2f2ea", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const strip = (x0: number, x1: number, z0: number, z1: number) => lines.add(flat(x0, x1, z0, z1, 0.012, 1, 1), lm);
  strip(-hw - lw / 2, -hw + lw / 2, -hl, hl); strip(hw - lw / 2, hw + lw / 2, -hl, hl);
  strip(-hw, hw, -hl - lw / 2, -hl + lw / 2); strip(-hw, hw, hl - lw / 2, hl + lw / 2); strip(-hw, hw, -lw / 2, lw / 2);
  for (const s of [-1, 1]) {
    const z0 = s * hl, zP = s * (hl - 16.5), zG = s * (hl - 5.5);
    strip(-20.16 - lw / 2, -20.16 + lw / 2, Math.min(z0, zP), Math.max(z0, zP)); strip(20.16 - lw / 2, 20.16 + lw / 2, Math.min(z0, zP), Math.max(z0, zP));
    strip(-20.16, 20.16, zP - lw / 2, zP + lw / 2);
    strip(-9.16 - lw / 2, -9.16 + lw / 2, Math.min(z0, zG), Math.max(z0, zG)); strip(9.16 - lw / 2, 9.16 + lw / 2, Math.min(z0, zG), Math.max(z0, zG));
    strip(-9.16, 9.16, zG - lw / 2, zG + lw / 2);
    lines.add(new THREE.CircleGeometry(0.16, 16).rotateX(-Math.PI / 2), lm, M4(0, 0.012, s * (hl - 11)));
    lines.add(new THREE.RingGeometry(9.15 - lw / 2, 9.15 + lw / 2, 48, 1, s > 0 ? Math.PI + 0.927 : 0.927, Math.PI - 2 * 0.927).rotateX(-Math.PI / 2), lm, M4(0, 0.012, s * (hl - 11)));
  }
  lines.add(new THREE.RingGeometry(9.15 - lw / 2, 9.15 + lw / 2, 96).rotateX(-Math.PI / 2), lm, M4(0, 0.012, 0));
  const lg = new THREE.Group(); lines.build(lg, false); noink(lg); G.add(lg);
  // goals (white frames, nets)
  const white = col("#f4f4f0"), net = new THREE.MeshLambertMaterial({ map: netTex(), alphaTest: 0.45, side: THREE.DoubleSide, color: "#ffffff" });
  twoTone(net, 0.4);
  for (const s of [-1, 1]) {
    const z = s * hl, zb = s * (hl + GOAL.d);
    for (const x of [-GOAL.hw, GOAL.hw]) b.add(cyl(0.07, 0.07, GOAL.h), white, M4(x, 0, z));
    b.add(new THREE.CylinderGeometry(0.07, 0.07, 2 * GOAL.hw + 0.14, 12).rotateZ(Math.PI / 2), white, M4(0, GOAL.h, z));
    const ng = new THREE.Group();
    const back = new THREE.PlaneGeometry(2 * GOAL.hw, GOAL.h - 1.0, 16, 8).translate(0, (GOAL.h - 1.0) / 2, 0);
    const uv = back.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 2);
    const bm = new THREE.Mesh(back, net); bm.position.set(0, 0, zb); ng.add(bm);
    for (const gg of [quad(V(-GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h - 1.0, zb), V(-GOAL.hw, GOAL.h - 1.0, zb), 6, 2),
      quad(V(-GOAL.hw, 0, z), V(-GOAL.hw, 0, zb), V(-GOAL.hw, GOAL.h - 1.0, zb), V(-GOAL.hw, GOAL.h, z), 2, 2),
      quad(V(GOAL.hw, 0, zb), V(GOAL.hw, 0, z), V(GOAL.hw, GOAL.h, z), V(GOAL.hw, GOAL.h - 1.0, zb), 2, 2)]) ng.add(new THREE.Mesh(gg, net));
    noink(ng); G.add(ng);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // corner flags hang straight down: there is no wind
    b.add(cyl(0.025, 0.025, 1.5, 6), col("#f4f1ea"), M4(sx * hw, 0, sz * hl));
    b.add(new THREE.PlaneGeometry(0.3, 0.42).translate(0, 1.27, 0), lam("cornerFlag", () => ({ color: "#f5c518", side: THREE.DoubleSide })), M4(sx * hw + 0.02, 0, sz * hl, 0.6));
  }
  // ad boards round the pitch
  const adM = new THREE.MeshBasicMaterial({ map: adMoon(), color: new THREE.Color(1.1, 1.1, 1.1) });
  const board = (x0: number, z0: number, x1: number, z1: number) => { // face toward the pitch centre
    const n = V(-(z1 - z0), 0, x1 - x0).normalize(), c = V((x0 + x1) / 2, 0, (z0 + z1) / 2), inward = c.clone().negate().dot(n) > 0;
    const [a, bb] = inward ? [V(x0, 0, z0), V(x1, 0, z1)] : [V(x1, 0, z1), V(x0, 0, z0)];
    const L = a.distanceTo(bb);
    b.add(quad(a.clone().setY(0.05), bb.clone().setY(0.05), bb.clone().setY(0.9), a.clone().setY(0.9), L / 8, 1), adM);
    b.add(quad(bb.clone().setY(0), a.clone().setY(0), a.clone().setY(0.95), bb.clone().setY(0.95)), col("#1f2333"));
  };
  const bx = hw + 3.2, bz = hl + 3.2;
  board(-bx, bz, bx, bz); board(bx, -bz, -bx, -bz); board(bx, bz, bx, -bz); board(-bx, -bz, -bx, bz);
  // ---- bleachers + astronaut fans ----
  const seats: Seat[][] = [[], [], [], []], riser = col("#565c6e"), tread = lam("seatTread", () => ({ map: seatTex() })), wall = col("#3a3f5c");
  const side = (k: number, len: number, m: THREE.Matrix4) => {
    const { y0, rows, rd, rise } = BLEACH, rnd = rng(500 + k);
    b.add(boxGeo(V(-len / 2, 0, -0.2), V(len / 2, y0, 0)), col("#2f62c9"), m);
    for (let i = 0; i < rows; i++) {
      const d0 = i * rd, d1 = (i + 1) * rd, ya = y0 + i * rise, yb = y0 + (i + 1) * rise;
      b.add(quad(V(len / 2, ya, d0), V(-len / 2, ya, d0), V(-len / 2, yb, d0), V(len / 2, yb, d0), len / 2, 1), riser, m);
      b.add(quad(V(len / 2, yb, d0), V(-len / 2, yb, d0), V(-len / 2, yb, d1), V(len / 2, yb, d1), len, 1), tread, m);
      for (let x = -len / 2 + 0.4; x < len / 2 - 0.3; x += 0.62) {
        if ((((x + len / 2) % 10) + 10) % 10 < 1.1 || rnd() < 0.06) continue;
        seatAt(seats[k], m, x + (rnd() - 0.5) * 0.1, yb, d0 + 0.4 * rd, Math.PI, rnd, x, d0);
      }
    }
    const top = y0 + rows * rise, back = rows * rd;
    // a proper grandstand: glass front panels + handrail, a cantilever roof on steel columns, light strip under it
    const glassM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.88, 1.0), transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    b.add(quad(V(len / 2, y0, -0.05), V(-len / 2, y0, -0.05), V(-len / 2, y0 + 1.0, -0.05), V(len / 2, y0 + 1.0, -0.05)), glassM, m);
    b.add(boxGeo(V(-len / 2, y0 + 1.0, -0.1), V(len / 2, y0 + 1.07, 0.0)), col("#d9dde2"), m);
    for (let x = -len / 2; x <= len / 2; x += 2) b.add(boxGeo(V(x - 0.03, y0, -0.1), V(x + 0.03, y0 + 1.0, 0.0)), col("#9aa3ad"), m);
    const rh = top + 4.6, roofM = col("#eef0f3"), steelR = col("#6d7582");
    b.add(boxGeo(V(-len / 2 - 0.5, rh, -1.2), V(len / 2 + 0.5, rh + 0.35, back + 0.8), 0, true), roofM, m);
    b.add(boxGeo(V(-len / 2 - 0.5, rh - 0.5, -1.25), V(len / 2 + 0.5, rh + 0.35, -1.1)), col("#2f62c9"), m);
    for (let x = -len / 2 + 4; x < len / 2; x += 12) {
      b.add(boxGeo(V(x - 0.18, top, back + 0.2), V(x + 0.18, rh, back + 0.55)), steelR, m);
      const L2 = Math.hypot(back + 1.0, 2.2), ang = Math.atan2(2.2, back + 1.0);
      b.add(new THREE.BoxGeometry(0.16, 0.16, L2).rotateX(ang).translate(x, rh - 1.1, (back - 1.0) / 2), steelR, m);
    }
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.25).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.0) }));
    strip.applyMatrix4(new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(0, rh - 0.02, 0.4))); strip.layers.set(NOINK); G.add(strip);
    b.add(boxGeo(V(-len / 2, 0, back), V(len / 2, top + 1.1, back + 0.4)), wall, m);
    b.add(boxGeo(V(-len / 2, top + 1.1, back - 0.1), V(len / 2, top + 1.2, back + 0.5)), col("#f5c518"), m);
    b.add(boxGeo(V(-len / 2, 0, 0), V(len / 2, top, back)), col("#2f3446"), m);
  };
  const g0 = BLEACH.gap, L1 = 2 * hl + 2 * g0, L2 = 2 * hw + 2 * g0;
  side(0, L1, M4(hw + g0, 0, 0, Math.PI / 2)); side(1, L1, M4(-hw - g0, 0, 0, -Math.PI / 2));
  side(2, L2, M4(0, 0, hl + g0, 0)); side(3, L2, M4(0, 0, -hl - g0, Math.PI));
  const fans = seats.map((s) => new FanStand(G, s));
  // floodlights (masts at the corners) + scoreboard behind the north end
  const steel = col("#5d6476");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (hw + 14), z = sz * (hl + 16);
    b.add(boxGeo(V(x - 0.5, 0, z - 0.5), V(x + 0.5, 32, z + 0.5)), steel);
    b.add(boxGeo(V(x - 3.5, 32, z - 0.4), V(x + 3.5, 35, z + 0.4)), steel);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.8, 1.7) }));
    face.position.set(x, 33.5, z); face.lookAt(0, 0, 0); face.translateZ(0.45); face.layers.set(NOINK); G.add(face);
  }
  const sbz = hl + g0 + BLEACH.rows * BLEACH.rd + 4;
  b.add(boxGeo(V(-9, 6, sbz), V(9, 15.2, sbz + 1.0)), col("#262a3a"));
  for (const x of [-6, 6]) b.add(boxGeo(V(x - 0.4, 0, sbz + 0.2), V(x + 0.4, 6, sbz + 0.8)), steel);
  const sb = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 8.2), new THREE.MeshBasicMaterial({ map: moonBoard(), color: new THREE.Color(1.1, 1.1, 1.1) }));
  sb.position.set(0, 10.6, sbz - 0.02); sb.rotation.y = Math.PI; sb.layers.set(NOINK); G.add(sb);
  // ---- the Moon base beside the arena ----
  const domeM = lam("domeM", () => ({ map: domeTex() })), tubeM = col("#d6d9de"), foil = col("#d9a63a"), dark = col("#2a2d35");
  const domes: [number, number, number][] = [[-120, 30, 16], [-150, -10, 11], [-118, -48, 13], [-170, 40, 9]];
  for (const [x, z, s] of domes) {
    const dg = new THREE.SphereGeometry(s, 32, 12, 0, TAU, 0, Math.PI / 2);
    const uv = dg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 2);
    nb.add(dg, domeM, M4(x, 0, z));
    nb.add(new THREE.CylinderGeometry(s * 1.02, s * 1.04, 1.2, 32).translate(0, 0.6, 0), col("#9aa3ad"), M4(x, 0, z));
  }
  const tunnel = (a: [number, number], c: [number, number]) => {
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
    nb.add(new THREE.CylinderGeometry(2.0, 2.0, L, 16).rotateZ(Math.PI / 2), tubeM, M4((a[0] + c[0]) / 2, 2.0, (a[1] + c[1]) / 2, -Math.atan2(dz, dx)));
  };
  tunnel([-120, 30], [-150, -10]); tunnel([-150, -10], [-118, -48]); tunnel([-120, 30], [-170, 40]); tunnel([-120, 30], [-84, 30]);
  const pm = lam("panelM", () => ({ map: panelTex(), side: THREE.DoubleSide }));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const x = 110 + i * 14, z = -40 + j * 22;
    nb.add(cyl(0.2, 0.2, 2.6, 6), steel, M4(x, 0, z));
    nb.add(new THREE.PlaneGeometry(12, 6).rotateX(-Math.PI / 2 + 0.6), pm, M4(x, 3.0, z));
  }
  { // dish
    const pts: THREE.Vector2[] = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(u * 9, u * u * 3.5)); }
    const dish = new THREE.LatheGeometry(pts, 32).rotateX(-0.7);
    nb.add(dish, lam("dishM", () => ({ color: "#e9ecf0", side: THREE.DoubleSide })), M4(120, 12, 40));
    nb.add(cyl(0.6, 0.9, 12, 10), steel, M4(120, 0, 40));
  }
  { // lander: a gold-foil descent stage on four legs, a grey ascent cabin
    const x = 96, z = 70;
    nb.add(new THREE.BoxGeometry(5, 3, 5).translate(0, 3.2, 0), foil, M4(x, 0, z, 0.785));
    nb.add(new THREE.CylinderGeometry(2.4, 2.8, 3, 8).translate(0, 6.2, 0), col("#c9ced6"), M4(x, 0, z));
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU; nb.add(new THREE.CylinderGeometry(0.15, 0.15, 5, 6).rotateZ(0.6).translate(0, 2.2, 0), steel, M4(x + Math.cos(a) * 3, 0, z + Math.sin(a) * 3, -a)); nb.add(new THREE.CylinderGeometry(0.8, 0.8, 0.15, 12), steel, M4(x + Math.cos(a) * 4.4, 0.08, z + Math.sin(a) * 4.4)); }
  }
  { // rover
    const x = 70, z = -78;
    nb.add(new THREE.BoxGeometry(4, 0.5, 2.4).translate(0, 1.0, 0), col("#c9ced6"), M4(x, 0, z, 0.4));
    for (const [wx, wz] of [[-1.5, -1.3], [1.5, -1.3], [-1.5, 1.3], [1.5, 1.3]]) nb.add(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 16).rotateX(Math.PI / 2), dark, M4(x + wx * Math.cos(0.4) + wz * Math.sin(0.4), 0.55, z - wx * Math.sin(0.4) + wz * Math.cos(0.4), 0.4));
    nb.add(new THREE.CylinderGeometry(0.05, 0.05, 2, 6).translate(0, 2.2, 0), steel, M4(x - 1, 0, z));
  }
  // stiff flags on the rim (a rod along the top: no air to hold them out)
  const flags: Flag[] = [];
  const codes: FlagCode[] = ["RSA", "BRA", "ESP", "NED", "GER", "JPN", "URU", "MEX"];
  // lunar flags: a polished pole with a ball cap and a horizontal rod along the top (no air, so the cloth is held out),
  // the cloth hanging from the rod with soft vertical folds and a slight sag, lit like fabric
  const poleM = twoTone(new THREE.MeshPhongMaterial({ color: "#d9dde2", specular: "#ffffff", shininess: 70 }));
  const capM = twoTone(new THREE.MeshPhongMaterial({ color: "#d4a63a", specular: "#fff0b0", shininess: 90 }));
  const zF = -(hl + g0 + BLEACH.rows * BLEACH.rd + 2.5);
  codes.forEach((c, i) => {
    const x = -hw + 4 + i * 9.4, H = 9, w = 3.2, h = w * 0.64;
    nb.add(new THREE.CylinderGeometry(0.06, 0.08, H, 12).translate(0, H / 2, 0), poleM, M4(x, 0, zF));
    nb.add(new THREE.SphereGeometry(0.13, 16, 10), capM, M4(x, H + 0.08, zF));
    nb.add(new THREE.CylinderGeometry(0.035, 0.035, w + 0.1, 8).rotateZ(Math.PI / 2).translate(w / 2, 0, 0), poleM, M4(x, H - 0.12, zF));
    const geo = new THREE.PlaneGeometry(w, h, 28, 10).translate(w / 2, -h / 2, 0), pa = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pa.count; k++) {
      const u = pa.getX(k) / w, v = -pa.getY(k) / h;
      pa.setZ(k, 0.07 * Math.sin(u * 17 + i) * (0.4 + 0.6 * v) + 0.04 * Math.sin(u * 41 + v * 3 + i * 2) * v);
      pa.setY(k, pa.getY(k) - 0.06 * v * v * Math.sin(u * Math.PI));
    }
    geo.computeVertexNormals();
    const cloth = new THREE.Mesh(geo, twoTone(new THREE.MeshPhongMaterial({ map: flagTex(c), side: THREE.DoubleSide, specular: "#2a2a2a", shininess: 12 })));
    cloth.position.set(x + 0.06, H - 0.16, zF); cloth.castShadow = true; G.add(cloth);
  });
  void flags;
  // ---- distance markers along the kick line ----
  for (const m of MARKS) {
    const p = markAt(m), big = m >= 1000, h = big ? 24 : 8, w = big ? 22 : 7;
    const sx = -DIR[1] * (big ? 26 : 9), sz = DIR[0] * (big ? 26 : 9);
    nb.add(cyl(big ? 0.6 : 0.15, big ? 0.6 : 0.15, h, 8), col("#e8e8ea"), M4(p[0] + sx, 0, p[2] + sz));
    const sm = new THREE.MeshBasicMaterial({ map: markTex(m), side: THREE.DoubleSide });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), sm);
    sign.position.set(p[0] + sx, h + w / 4 - 0.4, p[2] + sz); sign.rotation.y = Math.atan2(-DIR[1], DIR[0]); sign.layers.set(NOINK); G.add(sign);
    nb.add(new THREE.PlaneGeometry(big ? 70 : 22, big ? 2.4 : 0.8).rotateX(-Math.PI / 2), lam("markLine", () => ({ color: "#ffd23a" })), M4(p[0], 0.03, p[2], Math.atan2(DIR[0], DIR[1])));
  }
  // ---- trajectory tubes + the straight laser line on the ground ----
  const tubes = { main: tube(K_MAIN, 0.07, 120, "#ffd23a"), d45: tube(K_45, 1.6, 160, "#ffd23a"), d211: tube(K_211, 5.5, 200, "#ff8a3a") };
  for (const t of Object.values(tubes)) G.add(t);
  const lineG = new THREE.PlaneGeometry(0.35, 320).rotateX(-Math.PI / 2).translate(0, 0.04, -160);
  const line = new THREE.Mesh(lineG, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.3, 0.2), fog: false }));
  line.position.set(SPOT[0], 0, SPOT[2]); line.rotation.y = Math.atan2(-DIR[0], -DIR[1]); line.layers.set(NOINK); line.visible = false; G.add(line);
  // the ball
  const ball = ballMesh("six", 0.17, 20); G.add(ball);
  b.build(G); nb.build(G, false);
  return { fans, ball, tubes, line };
};
