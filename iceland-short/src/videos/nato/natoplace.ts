import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
// "Why Did America's Invisible Jet Lose to a 1960s Missile?": the sets.
//   village slot -> the Serbian countryside at night: farm fields, forest, a village with lit windows, a dirt road, the
//                   S-125 battery in a clearing (launcher with two missiles, the guidance radar van, the P-18 long-wave
//                   radar truck, the command van, camouflage nets), the F-117, two F-16s for the intro, missiles with
//                   exhaust + smoke trails, the explosion, the falling wreck, the parachute, the rescue helicopter;
//   stage slot   -> the map room: a lamp-lit table with a painted map of the Balkans in 1999;
//   press slot   -> a Belgrade street in daylight (the "Sorry, we didn't know it was invisible" signs);
//   clinic slot  -> the aviation museum: the wreck on display.
import * as THREE from "three";
import { mergeVertices, mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Batch, boxGeo, V, lam, quad } from "./build";
import { ctex, rng } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { txt } from "./art2010";
import { Life } from "./natolife";

const TAU = Math.PI * 2;
const col = (c: string) => lam("c" + c, () => ({ color: c }));
const phong = (c: string, sh = 40, sp = "#3a3a3a") => twoTone(new THREE.MeshPhongMaterial({ color: c, specular: sp, shininess: sh }));
const M4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V(...s));
const cyl = (r0: number, r1: number, h: number, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n).translate(0, h / 2, 0);
const flat = (x0: number, x1: number, z0: number, z1: number, y: number, u: number, v: number) => quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), u, v);
const ADD = (c: THREE.ColorRepresentation, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
const softDot = () => ctex("natoDot", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

// ---------------- textures ----------------
// periodic value noise (period p lattice cells) so ground textures tile without seams
const hsh2 = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const md = (a: number, p: number) => ((a % p) + p) % p;
const vnp = (x: number, y: number, p: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hsh2(md(xi, p), md(yi, p)), b = hsh2(md(xi + 1, p), md(yi, p)), c = hsh2(md(xi, p), md(yi + 1, p)), e = hsh2(md(xi + 1, p), md(yi + 1, p));
  return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
};
const fbmp = (x: number, y: number, p: number, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnp(x * f, y * f, p * f); f *= 2; a *= 0.5; } return s / (1 - Math.pow(0.5, oct)); };
const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const fieldsTex = () => ctex("natoFields3", 2048, 2048, (g) => {
  // Balkan farmland seen from the air (1600 m tile): blocks of long narrow strip-fields (ploughed earth, winter wheat,
  // stubble, meadow), thin grass margins, hedgerows and dirt tracks between blocks, woodlots, soft moisture variation
  const S = 2048, NB = 8, BS = S / NB, P = 16;
  const crops: [number, number, number][] = [[96, 76, 56], [78, 60, 45], [76, 98, 50], [92, 112, 58], [134, 120, 84], [100, 116, 66], [112, 106, 74], [84, 104, 56]];
  const wts = [0.2, 0.12, 0.18, 0.12, 0.12, 0.12, 0.08, 0.06];
  const pick = (h: number) => { let acc = 0; for (let i = 0; i < wts.length; i++) { acc += wts[i]; if (h < acc) return i; } return 0; };
  // per block: strip direction, strip cuts, block kind (0 strips, 1 pasture, 2 woodlot), edge kind (hedge or track)
  type Blk = { vert: boolean; cuts: number[]; crop: number[]; kind: number; edge: number };
  const blocks: Blk[] = [];
  for (let by = 0; by < NB; by++) for (let bx = 0; bx < NB; bx++) {
    const h = hsh2(bx * 7.13 + 0.5, by * 3.71 + 0.25), h2 = hsh2(bx * 1.9 + 4.1, by * 5.3 + 1.7);
    const cuts = [0], crop: number[] = []; let x = 0, k = 0;
    while (x < BS) { const w = 22 + hsh2(bx * 13 + k, by * 17 + k * 3) * 48; x = Math.min(BS, x + w); if (BS - x < 14) x = BS; cuts.push(x); crop.push(pick(hsh2(bx * 31 + k * 7.7, by * 29 + k * 1.3))); k++; }
    blocks.push({ vert: h < 0.5, cuts, crop, kind: h2 < 0.12 ? 2 : h2 < 0.24 ? 1 : 0, edge: hsh2(bx + 9.1, by + 2.2) < 0.4 ? 1 : 0 });
  }
  const im = g.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x / S) * P, v = (y / S) * P;
    const wx = md(x + (fbmp(u * 0.5, v * 0.5, P / 2, 3) - 0.5) * 90, S), wy = md(y + (fbmp(u * 0.5 + 3.3, v * 0.5 + 7.1, P / 2, 3) - 0.5) * 90, S);
    const bx = Math.floor(wx / BS), by = Math.floor(wy / BS), B = blocks[by * NB + bx];
    const lx = wx - bx * BS, ly = wy - by * BS, across = B.vert ? lx : ly, along = B.vert ? ly : lx;
    const fine = vnp(x * 0.5, y * 0.5, S / 2), mid = fbmp(u * 4, v * 4, P * 4, 3), macro = fbmp(u, v, P, 3);
    let r: number, gg: number, b: number;
    let si = 0; while (si < B.crop.length - 1 && across >= B.cuts[si + 1]) si++;
    if (B.kind === 2) { const t = mid; r = 40 + 18 * t; gg = 62 + 22 * t; b = 36 + 10 * t; }
    else if (B.kind === 1) { r = 98 + 16 * mid; gg = 118 + 16 * mid; b = 66 + 8 * mid; }
    else {
      [r, gg, b] = crops[B.crop[si]];
      const ci = B.crop[si];
      if (ci <= 1) { const fur = 0.92 + 0.08 * Math.sin(along * 1.9 + si); r *= fur; gg *= fur; b *= fur; } // furrows along the strip
      const sv = 0.9 + 0.2 * hsh2(bx * 5 + si, by * 9 + si); r *= sv; gg *= sv; b *= sv;
      const m = 0.88 + 0.24 * mid; r *= m; gg *= m; b *= m;
      // grass margin between strips
      const de = Math.min(across - B.cuts[si], B.cuts[si + 1] - across);
      if (de < 1.6 && si > 0 && across > 2) { const k = sst(1.6, 0.4, de) * 0.6; r += (88 - r) * k; gg += (108 - gg) * k; b += (62 - b) * k; }
    }
    // block edges: hedgerows (dark, lumpy) or dirt tracks (pale)
    const dEdge = Math.min(lx, BS - lx, ly, BS - ly);
    if (B.edge === 0) { const hw = 2.5 + 2.5 * vnp(x * 0.125, y * 0.125, S * 0.125); if (dEdge < hw) { const k = sst(hw, hw - 1.5, dEdge) * 0.9; r += (38 - r) * k; gg += (56 - gg) * k; b += (32 - b) * k; } }
    else if (dEdge < 2.2) { const k = sst(2.2, 0.8, dEdge) * 0.8; r += (150 - r) * k; gg += (134 - gg) * k; b += (100 - b) * k; }
    const lum = (0.86 + 0.28 * macro) * (0.96 + 0.08 * fine);
    const i = (y * S + x) * 4; d[i] = Math.min(255, r * lum); d[i + 1] = Math.min(255, gg * lum); d[i + 2] = Math.min(255, b * lum); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});
// billowy fire and smoke puffs (alpha-shaped by noise so they read as volumes, not soft dots)
const puffShape = (x: number, y: number, S: number, v: number) => {
  const dx = x / S - 0.5, dy = y / S - 0.5, dd = Math.hypot(dx, dy) * 2;
  const n = fbmp(x / S * 6 + v * 3.1, y / S * 6 + v * 7.7, 1e6, 4), n2 = fbmp(x / S * 14 + v, y / S * 14 - v, 1e6, 3);
  return { dd, dy, n, n2, dens: sst(0.98, 0.35, dd + (n - 0.5) * 0.7 + (n2 - 0.5) * 0.18) };
};
const fireTex = (v: number) => ctex("natoFire" + v, 256, 256, (g) => {
  const S = 256, im = g.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const { dd, n, n2, dens } = puffShape(x, y, S, v), heat = Math.max(0, Math.min(1, dens * (1.15 - dd * 0.7) + (n2 - 0.5) * 0.5));
    const r = 255, gg = 40 + 215 * sst(0.15, 0.85, heat), b = 10 + 220 * sst(0.7, 1.0, heat);
    const i = (y * S + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255 * dens * (0.55 + 0.45 * heat) * (0.8 + 0.4 * n);
  }
  g.putImageData(im, 0, 0);
});
const smokeTex = (v: number) => ctex("natoSmoke" + v, 256, 256, (g) => {
  const S = 256, im = g.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const { dy, n, n2, dens } = puffShape(x, y, S, v + 11), sh = 0.55 + 0.45 * sst(0.4, -0.4, dy * 2) + (n2 - 0.5) * 0.35;
    const c = Math.max(0, Math.min(255, 255 * sh));
    const i = (y * S + x) * 4; d[i] = c; d[i + 1] = c; d[i + 2] = c; d[i + 3] = 235 * dens * (0.7 + 0.3 * n);
  }
  g.putImageData(im, 0, 0);
});
const scopeTex = (blip: number, key: string) => ctex("scope" + key, 512, 512, (g) => { // a green radar CRT with a sweep and (maybe) a faint blip
  g.fillStyle = "#0b1a10"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(90,255,140,0.35)"; g.lineWidth = 2;
  for (const rr of [60, 120, 180, 240]) { g.beginPath(); g.arc(256, 256, rr, 0, TAU); g.stroke(); }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 240, 256 + Math.sin(a) * 240); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(110,255,150,${Math.random() * 0.12})`; g.fillRect(256 + (Math.random() - 0.5) * 480, 256 + (Math.random() - 0.5) * 480, 2, 2); }
  if (blip > 0) { const gr = g.createRadialGradient(340, 170, 0, 340, 170, 18); gr.addColorStop(0, `rgba(180,255,190,${0.55 * blip})`); gr.addColorStop(1, "rgba(180,255,190,0)"); g.fillStyle = gr; g.fillRect(300, 130, 80, 80); }
});
const mapTex = () => ctex("balkanMapReal", 1536, 1536, (g) => {
  // a satellite-style relief map, lon 13..25, lat 39..47.5
  const S = 1536, X = (lon: number) => ((lon - 13) / 12) * S, Y = (lat: number) => ((47.5 - lat) / 8.5) * S;
  const LON = (x: number) => 13 + (x / S) * 12, LAT = (y: number) => 47.5 - (y / S) * 8.5;
  const hsh = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), e = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  const fbm = (x: number, y: number) => { let s2 = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s2 += a * vn(x * f, y * f); f *= 2.03; a *= 0.5; } return s2; };
  const inP = (pts: number[][], x: number, y: number) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  const BAL = [[13, 47.5], [25, 47.5], [25, 39], [20.0, 39.0], [19.9, 39.7], [19.4, 40.3], [19.4, 40.8], [19.5, 41.3], [19.4, 41.9], [18.5, 42.4], [18.0, 42.6], [17.0, 43.0], [16.0, 43.5], [15.2, 44.3], [14.6, 45.0], [13.7, 45.6], [13, 45.7]];
  const ITA = [[13, 42.6], [14.2, 42.1], [15.2, 41.9], [16.0, 41.4], [17.0, 41.0], [18.0, 40.6], [18.5, 40.1], [18.2, 39.8], [17.4, 40.3], [16.8, 40.4], [16.5, 39.6], [16.1, 39.0], [13, 39]];
  // mountain belts: the Dinaric Alps along the coast, the Balkan range, the Šar and Prokletije, the Carpathian bend
  const mtn = (lo: number, la: number) => {
    const din = Math.exp(-(((lo - 13.5) * 0.62 - (46 - la) * 0.92 - 0.0) ** 2 + 0) / 0.35) * 0; void din;
    const dCoast = Math.abs((la - 45.2) + (lo - 15.0) * 0.72) / 1.0; const dinaric = Math.max(0, 1 - Math.abs(dCoast - 0.9) / 1.1) * (lo < 21 ? 1 : 0.3);
    const balkan = Math.exp(-(((la - 42.8) - (lo - 22) * 0.12) ** 2) / 0.25) * (lo > 21.8 ? 1 : 0);
    const south = Math.exp(-(((la - 42.2) ** 2) + ((lo - 20.6) ** 2) * 0.4) / 0.35);
    const carp = Math.exp(-(((lo - 22.6) ** 2) * 1.2 + ((la - 45.2) ** 2) * 0.8) / 0.5);
    const pannon = la > 44.9 && lo > 17.5 && lo < 22 ? -0.8 : 0;
    return Math.max(0, Math.min(1, dinaric * 0.9 + balkan + south + carp * 0.8 + pannon));
  };
  const im = g.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, lo = LON(x), la = LAT(y), n = fbm(lo * 2.2, la * 2.2), n2 = 0.5 + 0.35 * (fbm(lo * 6 + 7, la * 6) - 0.5);
    const land = (inP(BAL, lo + (n - 0.5) * 0.08, la) || inP(ITA, lo + (n - 0.5) * 0.08, la));
    if (!land) { const dep = 0.6 + 0.4 * n; d[i] = 18 * dep; d[i + 1] = 58 * dep; d[i + 2] = 104 * dep + 10; d[i + 3] = 255; continue; }
    const m = mtn(lo, la), h = m * (0.55 + 0.6 * n) + 0.15 * n2;
    const hx = (fbm((lo + 0.02) * 2.2, la * 2.2) - n) * 16 * (0.2 + m), shade = Math.max(0.7, Math.min(1.22, 1 + hx));
    let r: number, gg: number, b: number;
    if (h > 0.62) { r = 120; gg = 112; b = 96; } else if (h > 0.4) { r = 92; gg = 104; b = 66; } else if (la > 44.9 && lo > 18.5 && lo < 22) { r = 112 + 12 * n2; gg = 128 + 10 * n2; b = 74; } else { r = 70 + 30 * n2; gg = 104 + 25 * n2; b = 56 + 10 * n2; }
    d[i] = Math.min(255, r * shade); d[i + 1] = Math.min(255, gg * shade); d[i + 2] = Math.min(255, b * shade); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const line = (pts: number[][], c: string, w: number, dash?: number[]) => { g.save(); if (dash) g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath(); pts.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la)))); g.stroke(); g.restore(); };
  // rivers: Danube, Sava, Drina, Morava, Tisza
  line([[18.9, 47.5], [18.95, 46.6], [18.9, 45.9], [19.35, 45.3], [19.85, 45.25], [20.3, 45.0], [20.46, 44.82], [21.0, 44.75], [21.6, 44.65], [22.2, 44.55], [22.5, 44.6], [22.7, 44.25], [22.9, 43.95], [23.6, 43.8], [25, 43.65]], "#4a8ac8", 5);
  line([[15.9, 45.6], [16.8, 45.25], [17.6, 45.15], [18.6, 45.05], [19.2, 44.9], [19.8, 44.75], [20.46, 44.82]], "#4a8ac8", 3.5);
  line([[19.35, 43.4], [19.3, 44.0], [19.2, 44.6], [19.2, 44.9]], "#4a8ac8", 3);
  line([[21.1, 44.65], [21.3, 44.1], [21.5, 43.7], [21.85, 43.3], [21.7, 42.9]], "#4a8ac8", 3);
  line([[20.1, 46.3], [20.2, 45.7], [20.25, 45.15]], "#4a8ac8", 3);
  // borders: FRY in red, Kosovo dashed, Montenegro dotted
  const FRY = [[19.0, 46.17], [20.26, 46.12], [21.1, 45.8], [21.4, 45.2], [22.0, 44.65], [22.7, 44.5], [22.6, 44.2], [22.4, 43.8], [22.9, 43.2], [22.4, 42.6], [22.3, 42.3], [21.6, 42.25], [21.0, 42.0], [20.6, 41.9], [20.5, 42.2], [20.0, 42.5], [19.6, 42.6], [19.4, 41.9], [18.9, 42.3], [18.5, 42.45], [18.7, 43.0], [19.2, 43.5], [19.5, 44.0], [19.1, 44.4], [19.3, 44.9], [19.0, 45.5], [18.9, 45.9], [19.0, 46.17]];
  g.save(); g.beginPath(); FRY.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la)))); g.fillStyle = "rgba(220,60,40,0.12)"; g.fill(); g.restore();
  line(FRY, "rgba(20,10,10,0.6)", 7); line(FRY, "#e85a3a", 3.5);
  const KOS = [[20.0, 42.6], [20.3, 43.0], [20.8, 43.27], [21.5, 42.9], [21.7, 42.4], [21.4, 42.2], [20.6, 41.9], [20.5, 42.2], [20.0, 42.5], [20.0, 42.6]];
  g.save(); g.beginPath(); KOS.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Y(la)) : g.moveTo(X(lo), Y(la)))); g.fillStyle = "rgba(255,90,60,0.22)"; g.fill(); g.restore();
  line(KOS, "#ffd2c0", 3, [10, 8]); line([[19.2, 43.5], [19.7, 43.1], [20.0, 42.6]], "rgba(255,255,255,0.6)", 2.5, [3, 7]);
  const lab = (lo: number, la: number, t: string, px: number, c = "#ffffff") => { g.save(); g.shadowColor = "rgba(0,0,0,0.8)"; g.shadowBlur = 8; txt(g, t, X(lo), Y(la), px, c, { w: 800, spacing: 4 }); g.restore(); };
  const city = (lo: number, la: number, t: string, big = false) => { g.fillStyle = "#ffffff"; g.strokeStyle = "#16161c"; g.lineWidth = 4; g.beginPath(); g.arc(X(lo), Y(la), big ? 11 : 7, 0, TAU); g.fill(); g.stroke(); lab(lo, la + 0.17, t, big ? 40 : 30); };
  city(20.46, 44.82, "BELGRADE", true); city(21.17, 42.66, "PRIŠTINA"); city(19.26, 42.44, "PODGORICA"); city(19.85, 45.25, "NOVI SAD"); city(21.9, 43.32, "NIŠ");
  lab(20.9, 44.15, "YUGOSLAVIA", 48, "#ffe0d0"); lab(20.95, 42.55, "KOSOVO", 34, "#ffd2c0");
  for (const [lo, la, t] of [[17.6, 44.3, "BOSNIA"], [16.0, 45.75, "CROATIA"], [19.6, 46.9, "HUNGARY"], [23.4, 45.7, "ROMANIA"], [23.7, 42.9, "BULGARIA"], [21.7, 41.45, "MACEDONIA"], [20.0, 40.6, "ALBANIA"], [15.6, 40.7, "ITALY"]] as [number, number, string][]) lab(lo, la, t, 32, "rgba(255,255,255,0.85)");
  lab(16.7, 42.4, "ADRIATIC SEA", 34, "rgba(200,225,255,0.75)");
  txt(g, "subscribe to TheGeocist", 1400, 1515, 16, "rgba(255,255,255,0.22)", { w: 600, align: "right" }); // a secret stamp
});
const facadeTex = (k: number) => ctex("bgFacade" + k, 512, 512, (g, r) => {
  const walls = ["#d8cdb8", "#c9b9a0", "#e2dbcc", "#b8a88e"]; g.fillStyle = walls[k % 4]; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2000; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
  for (let fl = 0; fl < 4; fl++) for (let b = 0; b < 4; b++) {
    const x = 36 + b * 120, y = 40 + fl * 120;
    g.fillStyle = "#e9e2d2"; g.fillRect(x - 8, y - 8, 76, 96); g.fillStyle = r() < 0.2 ? "#f3dc9c" : "#3b4658"; g.fillRect(x, y, 60, 80);
    g.fillStyle = "#e9e2d2"; g.fillRect(x + 28, y, 4, 80); g.fillRect(x, y + 34, 60, 4);
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x - 10, y + 88, 80, 8);
  }
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 490, 512, 22);
});
const signTex = () => ctex("invisibleSign", 1024, 512, (g) => {
  g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = "#16161c"; g.lineWidth = 14; g.strokeRect(10, 10, 1004, 492);
  txt(g, "SORRY,", 512, 110, 120, "#c8102e", { w: 900 });
  txt(g, "WE DIDN'T KNOW", 512, 235, 110, "#16161c", { w: 900 });
  txt(g, "IT WAS INVISIBLE", 512, 355, 110, "#16161c", { w: 900 });
  txt(g, "IZVINITE, NISMO ZNALI DA JE NEVIDLJIV", 512, 455, 40, "#5a5a5a", { w: 800 });
});
const plaqueTex = () => ctex("museumPlaque", 1024, 512, (g) => {
  g.fillStyle = "#1d2230"; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "#c9a24a"; g.lineWidth = 10; g.strokeRect(14, 14, 996, 484);
  txt(g, "F-117A NIGHTHAWK", 512, 120, 86, "#ffffff"); txt(g, "SHOT DOWN 27 MARCH 1999", 512, 240, 56, "#c9a24a", { w: 800 });
  txt(g, "NEAR BUĐANOVCI, SERBIA", 512, 330, 46, "#c9ced6", { w: 700 }); txt(g, "S-125 NEVA · 3rd BATTALION, 250th BRIGADE", 512, 400, 36, "#9aa3ad", { w: 700 });
  txt(g, "subscribe to TheGeocist", 512, 466, 22, "rgba(201,162,74,0.55)", { w: 600 });
});

const brickFacade = (k: number) => ctex("brickFac" + k, 1024, 1024, (g, r) => {
  // red brick, two floors of tall arched windows (lit or dark), plaster cornices and sills
  g.fillStyle = ["#9a4a32", "#a55538", "#8e4430"][k % 3]; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < 1024; x += 32) { g.fillStyle = `rgba(${r() < 0.5 ? "60,20,10" : "200,120,90"},${0.06 + r() * 0.12})`; g.fillRect(x + 1, y + 1, 30, 14); }
  g.strokeStyle = "rgba(210,200,185,0.45)"; g.lineWidth = 2; for (let y = 0; y < 1024; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  for (let fl = 0; fl < 2; fl++) for (let bay = 0; bay < 3; bay++) {
    const x = 90 + bay * 320, y = 150 + fl * 460, w = 200, h = 300;
    g.fillStyle = "#e2d8c4"; g.beginPath(); g.moveTo(x - 18, y + h + 18); g.lineTo(x - 18, y + 100); g.arc(x + w / 2, y + 100, w / 2 + 18, Math.PI, 0); g.lineTo(x + w + 18, y + h + 18); g.closePath(); g.fill();
    const lit = r() < 0.3; g.fillStyle = lit ? "#f2d79a" : "#26303e"; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + 100); g.arc(x + w / 2, y + 100, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.fill();
    g.strokeStyle = "#e9e2d2"; g.lineWidth = 10; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + 140); g.lineTo(x + w, y + 140); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 12, y + 110, 60, 160);
    g.fillStyle = "#d9cfba"; g.fillRect(x - 26, y + h + 12, w + 52, 18);
  }
  g.fillStyle = "#e2d8c4"; g.fillRect(0, 0, 1024, 40); g.fillRect(0, 520, 1024, 26); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 40, 1024, 8); g.fillRect(0, 546, 1024, 6);
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(40,30,20,0.12)"; g.fillRect(r() * 1024, 940 + r() * 80, 8, 80); } // grime at the base
});
const cobbleTex = () => ctex("bgCobble", 1024, 1024, (g, r) => {
  g.fillStyle = "#5a5652"; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 28) for (let x = (y / 28) % 2 ? -18 : 0; x < 1024; x += 36) { const c = 90 + r() * 50; g.fillStyle = `rgb(${c},${c - 4},${c - 10})`; g.beginPath(); g.ellipse(x + 18, y + 14, 16, 12, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,0.12)"; g.beginPath(); g.ellipse(x + 13, y + 9, 7, 4, 0, 0, TAU); g.fill(); }
  for (let i = 0; i < 9; i++) { const x = r() * 1024, y = r() * 1024, gr = g.createRadialGradient(x, y, 0, x, y, 60 + r() * 80); gr.addColorStop(0, "rgba(40,55,75,0.85)"); gr.addColorStop(0.7, "rgba(60,75,95,0.6)"); gr.addColorStop(1, "rgba(60,75,95,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 140, 70, r() * 3, 0, TAU); g.fill(); } // puddles
});
const mudTex = () => ctex("natoMud", 1024, 1024, (g, r) => {
  g.fillStyle = "#4a3e2e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? `rgba(90,75,55,${0.2 + r() * 0.3})` : `rgba(30,24,16,${0.2 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 6 + r() * 30, 4 + r() * 16, r() * 3, 0, TAU); g.fill(); }
  for (let k = 0; k < 4; k++) { const y0 = 200 + k * 180 + r() * 40; for (const o of [0, 70]) { g.strokeStyle = "rgba(25,20,14,0.6)"; g.lineWidth = 22; g.beginPath(); g.moveTo(0, y0 + o); g.bezierCurveTo(300, y0 + o + 60, 700, y0 + o - 60, 1024, y0 + o + 20); g.stroke(); g.strokeStyle = "rgba(255,240,210,0.06)"; g.lineWidth = 4; g.setLineDash([6, 8]); g.stroke(); g.setLineDash([]); } } // tyre ruts
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(70,95,45,0.5)"; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, TAU); g.fill(); } // grass tufts
});
const oliveTex = () => ctex("olivePanels2", 1024, 1024, (g, r) => {
  const S = 1024, im = g.createImageData(S, S), d = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { // olive drab with soft mottling, rain streaks and dust collecting low down
    const m = fbmp(x / 128, y / 128, 8, 4), fine = vnp(x / 3, y / 3, S / 3), streak = vnp(x / 5, y / 90, S / 5) ** 3, dust = sst(0.55, 1.0, y / S) * (0.6 + 0.4 * m);
    let r0 = 88 + 18 * m, g0 = 98 + 18 * m, b0 = 64 + 10 * m; const k = 1 - 0.18 * streak; r0 *= k; g0 *= k; b0 *= k;
    r0 += (122 - r0) * dust * 0.55; g0 += (108 - g0) * dust * 0.55; b0 += (80 - b0) * dust * 0.55; const f2 = 0.95 + 0.1 * fine;
    const i = (y * S + x) * 4; d[i] = r0 * f2; d[i + 1] = g0 * f2; d[i + 2] = b0 * f2; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (const k of [256, 512, 768]) { g.fillStyle = "rgba(25,30,18,0.55)"; g.fillRect(k - 2, 0, 3, S); g.fillStyle = "rgba(255,255,240,0.12)"; g.fillRect(k + 1, 0, 2, S); } // panel seams + lit edge
  g.fillStyle = "rgba(25,30,18,0.55)"; g.fillRect(0, 510, S, 3); g.fillStyle = "rgba(255,255,240,0.12)"; g.fillRect(0, 513, S, 2);
  for (const k of [0, 256, 512, 768, 1024]) for (let y = 14; y < S; y += 32) { g.fillStyle = "rgba(20,24,14,0.6)"; g.beginPath(); g.arc(k + 9, y, 3.2, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,230,0.18)"; g.beginPath(); g.arc(k + 8, y - 1, 1.4, 0, TAU); g.fill(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "70,50,30" : "40,36,26"},${0.15 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * S, 880 + r() * 140, 6 + r() * 26, 3 + r() * 10, 0, 0, TAU); g.fill(); } // mud spatter
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(200,200,180,${0.1 + r() * 0.15})`; g.lineWidth = 1; g.beginPath(); const x = r() * S, y = r() * S; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 12); g.stroke(); } // scratches
  txt(g, "ЈНА 21-347", 640, 380, 54, "rgba(235,235,215,0.75)", { w: 800, spacing: 6 }); // army stencil
});
/** the channel sign (like a creator's in-scene banner): a dark plaque, a red play button, TheGeocist, SUBSCRIBE */
export const geoSign = () => ctex("geoSign", 1024, 320, (g) => {
  g.fillStyle = "#1d2030"; g.fillRect(0, 0, 1024, 320); g.strokeStyle = "#4a4f62"; g.lineWidth = 16; g.strokeRect(8, 8, 1008, 304);
  g.fillStyle = "#e1261c"; g.beginPath(); g.roundRect(60, 80, 190, 140, 40); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(130, 112); g.lineTo(130, 188); g.lineTo(192, 150); g.closePath(); g.fill();
  txt(g, "TheGeocist", 620, 128, 104, "#ffffff", { w: 900 });
  g.fillStyle = "#e1261c"; g.beginPath(); g.roundRect(430, 196, 380, 78, 14); g.fill(); txt(g, "SUBSCRIBE", 620, 236, 50, "#ffffff", { w: 900, spacing: 4 });
});

// ---------------- aircraft + hardware ----------------
/** skin textures with panel lines (planar-mapped onto the jets) */
const f117Skin = () => ctex("f117Skin", 1024, 1024, (g, r) => {
  g.fillStyle = "#353943"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 140; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)"; g.fillRect(r() * 1024, r() * 1024, 40 + r() * 200, 30 + r() * 160); } // RAM tile mottling
  g.strokeStyle = "rgba(15,16,20,0.75)"; g.lineWidth = 3;
  for (let i = 0; i < 60; i++) { const x = r() * 1024, y = r() * 1024, w = 60 + r() * 220, h = 40 + r() * 160; g.strokeRect(x, y, w, h); }
  g.strokeStyle = "rgba(200,205,215,0.12)"; g.lineWidth = 2; for (let k = 0; k < 1024; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 300, 1024); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); } // fasteners
});
const f16Skin = () => ctex("f16Skin", 1024, 1024, (g, r) => {
  g.fillStyle = "#8f979f"; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = "#7a838d"; for (let i = 0; i < 9; i++) { g.beginPath(); const x = r() * 1024, y = r() * 1024; g.ellipse(x, y, 120 + r() * 160, 60 + r() * 90, r() * 3, 0, TAU); g.fill(); } // two-tone grey
  g.strokeStyle = "rgba(40,45,52,0.55)"; g.lineWidth = 2.5;
  for (let k = 0; k < 1024; k += 92) { g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); }
  for (let i = 0; i < 70; i++) { const x = r() * 1024, y = r() * 1024; g.strokeRect(x, y, 30 + r() * 90, 20 + r() * 60); }
  for (let i = 0; i < 1200; i++) { g.fillStyle = "rgba(30,30,35,0.3)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  g.fillStyle = "rgba(60,60,60,0.15)"; for (let i = 0; i < 30; i++) g.fillRect(r() * 1024, r() * 1024, 4, 80 + r() * 120); // streaks
});
const planarUV = (geo: THREE.BufferGeometry, sx: number, sz: number) => {
  const p = geo.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / sx + 0.5 + p.getY(i) * 0.03; uv[i * 2 + 1] = p.getZ(i) / sz + 0.5; }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
};
/** F-117A Nighthawk (20.1 m long, 13.2 m span): the faceted body, 67.5-degree leading edges, the sawtooth trailing
 *  edge with the flat 'platypus' exhaust, the framed five-pane cockpit, grilled intakes, the canted ruddervators */
/** a pilot under the canopy: torso + harness, helmet with a tinted visor, oxygen mask and hose */
const pilot = (suit = "#5d6448", helmet = "#e8e8e4"): THREE.Group => {
  const p = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12).scale(1.1, 0.8, 0.8), phong(suit, 20)); torso.position.y = -0.15; p.add(torso);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.12), phong("#2a2c30", 20)); seat.position.set(0, 0.05, 0.28); p.add(seat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), phong(helmet, 80, "#ffffff")); head.position.y = 0.3; p.add(head);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 10, Math.PI * 0.75, Math.PI * 0.5, Math.PI * 0.32, Math.PI * 0.3), new THREE.MeshPhongMaterial({ color: "#1a1d26", specular: "#ffd88a", shininess: 160 })); visor.position.copy(head.position); p.add(visor);
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8).scale(1, 1, 1.3), phong("#6a6e74", 30)); mask.position.set(0, 0.22, -0.15); p.add(mask);
  const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), phong("#3a3d42", 20)); hose.position.set(0.05, 0.08, -0.12); hose.rotation.x = 0.4; p.add(hose);
  return p;
};
export const f117 = (): THREE.Group => {
  const g = new THREE.Group(), tex = f117Skin();
  const skin = twoTone(new THREE.MeshPhongMaterial({ map: tex, color: "#c8ccd6", specular: "#c8d0e0", shininess: 40, side: THREE.DoubleSide }));
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const tris: THREE.Vector3[][] = [];
  const T = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => { tris.push([a, b, c]); tris.push([c.clone().setX(-c.x), b.clone().setX(-b.x), a.clone().setX(-a.x)]); };
  const N = P(0, 0.05, -10.0), C1 = P(-0.62, 0.62, -6.1), CT = P(0, 1.32, -4.5), C3 = P(-0.8, 1.12, -2.9), S1 = P(0, 1.62, -1.2), S2 = P(0, 1.42, 4.8), TL = P(0, 0.95, 8.9);
  const L0 = P(-1.0, 0.08, -7.2), L1 = P(-2.6, 0.3, -2.6), W = P(-6.6, 0.0, 4.4), E1 = P(-5.3, 0.05, 6.7), E2 = P(-3.2, 0.12, 5.5), E3 = P(-1.95, 0.18, 9.7), E4 = P(-0.9, 0.3, 9.1);
  const B0 = P(0, -0.32, -6.0), B1 = P(-1.3, -0.4, 0), B2 = P(0, -0.45, 3.0), B3 = P(-1.2, -0.3, 7.5);
  // top
  T(N, C1, L0); T(C1, L1, L0); T(C1, C3, L1); T(C3, S1, L1); T(S1, S2, L1); T(L1, S2, W); T(S2, E1, W); T(S2, E2, E1); T(S2, E3, E2); T(S2, TL, E3); T(TL, E4, E3);
  T(N, CT, C1); T(CT, C3, C1); T(CT, S1, C3);
  // bottom
  T(L0, B0, N); T(L1, B1, L0); T(B0, L0, B1); T(W, B1, L1); T(W, B2, B1); T(E1, B2, W); T(E2, B2, E1); T(E3, B3, E2); T(B3, B2, E2); T(E4, B3, E3); T(TL, P(0, -0.3, 8.5), E4); T(E4, P(0, -0.3, 8.5), B3);
  const pos: number[] = []; for (const [a, b, c] of tris) pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const raw = new THREE.BufferGeometry(); raw.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const geo = mergeVertices(raw, 1e-3); geo.computeVertexNormals(); planarUV(geo, 14, 20); // shared vertices -> soft, rounded shading
  const body = new THREE.Mesh(geo, skin); body.castShadow = true; g.add(body);
  // ruddervators: swept, canted ~50 degrees outward
  for (const s of [-1, 1]) {
    const fs = new THREE.Shape([new THREE.Vector2(0, -0.5), new THREE.Vector2(3.0, -0.5), new THREE.Vector2(4.1, 2.5), new THREE.Vector2(2.7, 2.6)]);
    const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }).rotateY(-Math.PI / 2).translate(0.045, 0, 0); planarUV(fg, 4, 6); // a thin solid plate: lit on both faces
    const fin = new THREE.Mesh(fg, skin); fin.position.set(s * 0.62, 1.12, 4.6); /* root sunk into the spine */ fin.rotation.z = -s * 0.85; fin.castShadow = true; g.add(fin);
  }
  // cockpit: five flat panes in a dark frame
  const glass = new THREE.MeshPhongMaterial({ color: "#8a7a40", specular: "#ffe7a0", shininess: 160, flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const pl117 = pilot("#4a4e44", "#8a8e94"); pl117.scale.setScalar(0.9); pl117.position.set(0, 1.05, -4.6); g.add(pl117);
  const pane = (pts: THREE.Vector3[]) => { const pg = new THREE.BufferGeometry().setFromPoints(pts); pg.computeVertexNormals(); const m = new THREE.Mesh(pg, glass); g.add(m); };
  const lift = (v: THREE.Vector3) => v.clone().add(P(0, 0.28, 0)); // a raised faceted canopy over the pilot (clear of the hull: no flicker)
  pane([lift(P(-0.5, 0.66, -5.9)), lift(P(0.5, 0.66, -5.9)), lift(P(0, 1.27, -4.6))]);
  for (const s of [-1, 1]) pane([lift(P(s * 0.52, 0.68, -5.8)), lift(P(s * 0.74, 1.05, -3.1)), lift(P(s * 0.05, 1.27, -4.5))]);
  const fr = [P(-0.5, 0.68, -5.9), P(0.5, 0.68, -5.9), P(0.5, 0.68, -5.9), P(0, 1.29, -4.6), P(0, 1.29, -4.6), P(-0.5, 0.68, -5.9), P(0, 1.29, -4.6), P(-0.74, 1.06, -3.1), P(0, 1.29, -4.6), P(0.74, 1.06, -3.1)].map((v) => v.add(P(0, 0.3, 0)));
  const frame = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(fr), new THREE.LineBasicMaterial({ color: "#111216" }));
  g.add(frame);
  // intakes with grilles, the platypus exhaust slot, IR heat shield tiles
  const grille = new THREE.MeshBasicMaterial({ map: ctex("f117Grille", 128, 64, (gg) => { gg.fillStyle = "#0b0c0f"; gg.fillRect(0, 0, 128, 64); gg.strokeStyle = "#3a3d44"; gg.lineWidth = 2; for (let k = 0; k < 128; k += 6) { gg.beginPath(); gg.moveTo(k, 0); gg.lineTo(k, 64); gg.stroke(); } for (let k = 0; k < 64; k += 6) { gg.beginPath(); gg.moveTo(0, k); gg.lineTo(128, k); gg.stroke(); } }) });
  for (const s of [-1, 1]) { const ig = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), grille); ig.position.set(s * 1.25, 1.02, -2.2); ig.rotation.set(-0.35, s * 0.9, 0); g.add(ig); }
  const slot = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 0.5), new THREE.MeshBasicMaterial({ color: "#07080a", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); slot.position.set(0, 0.6, 8.7); g.add(slot);
  const shield = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.4).rotateX(-Math.PI / 2 + 0.2), phong("#6a5a48", 30, "#8a7a6a")); shield.position.set(0, 0.68, 8.0); (shield.material as THREE.Material).polygonOffset = true; (shield.material as THREE.Material).polygonOffsetFactor = -2; (shield.material as THREE.Material).polygonOffsetUnits = -4; g.add(shield);
  return g;
};
/** F-16C for the intro: area-ruled fuselage with the chin intake, LERX strakes, 40-degree wings with wingtip AIM-9s,
 *  anhedral stabilators, ventral fins, a framed bubble canopy, a petal nozzle, two-tone grey with panel lines, roundels */
export const f16 = (): THREE.Group => {
  const g = new THREE.Group(), tex = f16Skin();
  const grey = twoTone(new THREE.MeshPhongMaterial({ map: tex, color: "#ffffff", specular: "#c9d0d8", shininess: 55 }));
  const greyD = twoTone(new THREE.MeshPhongMaterial({ map: tex, color: "#d8dde2", specular: "#c9d0d8", shininess: 55, side: THREE.DoubleSide }));
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 60; i++) { const u = i / 60, z = -7.5 + u * 15; let rr = 0.78; if (u < 0.22) rr = 0.78 * Math.pow(u / 0.22, 0.6); if (u > 0.9) rr = 0.78 - (u - 0.9) * 2.4; prof.push(new THREE.Vector2(Math.max(0.02, rr), z)); }
  const fus = new THREE.Mesh(new THREE.LatheGeometry(prof, 48).rotateX(Math.PI / 2), grey); fus.scale.set(0.95, 0.9, 1); fus.castShadow = true; g.add(fus);
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.0, 6).rotateX(Math.PI / 2).translate(0, 0, -8.0), phong("#2a2a2a", 40)); g.add(pitot);
  // chin intake: an open scoop under the forward fuselage
  const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 4.4, 20, 1, true).rotateX(Math.PI / 2).scale(1.15, 0.8, 1), greyD); intake.position.set(0, -0.78, -0.8); g.add(intake);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.48, 20).scale(1.15, 0.8, 1), new THREE.MeshBasicMaterial({ color: "#0c0d10" })); mouth.position.set(0, -0.78, -3.0); mouth.rotation.y = Math.PI; g.add(mouth);
  const flatS = (pts: number[][], y: number, mat: THREE.Material) => { const sh = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x, z) : sh.moveTo(x, z))); const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 12 }).rotateX(Math.PI / 2); planarUV(ge, 12, 16); const m = new THREE.Mesh(ge, mat); m.position.y = y; return m; };
  for (const s of [-1, 1]) {
    const w = flatS([[0.6, -1.2], [4.9, 2.4], [4.9, 3.5], [0.6, 4.0]], 0.05, grey); w.scale.x = s; g.add(w);
    const lerx = flatS([[0.55, -4.8], [1.1, -1.2], [0.6, -1.2]], 0.08, grey); lerx.scale.x = s; g.add(lerx);
    const st = flatS([[0.6, 5.0], [3.0, 6.6], [3.0, 7.4], [0.6, 7.3]], -0.05, grey); st.scale.x = s; st.rotation.z = s * 0.08; g.add(st);
    const vf = flatS([[0, 0], [0.0, 1.2], [0.6, 1.6]], 0, greyD); vf.rotation.set(0, 0, s * 1.35); vf.position.set(s * 0.45, -0.6, 4.2); g.add(vf);
    // wingtip AIM-9 on its rail
    const aim = new THREE.Group(); aim.add(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.9, 10).rotateX(Math.PI / 2), phong("#e8e8e2", 40)));
    aim.add(new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.3, 10).rotateX(-Math.PI / 2).translate(0, 0, -1.6), phong("#6a6a62", 40)));
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.3, 0.3).translate(0, 0.2, 1.2), phong("#e8e8e2", 30)); f.rotation.z = (k / 4) * TAU + Math.PI / 4; aim.add(f); }
    aim.position.set(s * 5.0, 0.02, 2.8); g.add(aim);
  }
  const fin = new THREE.BufferGeometry().setFromPoints([V(0, 0, 3.4), V(0, 0, 7.1), V(0, 3.3, 7.5), V(0, 0, 3.4), V(0, 3.3, 7.5), V(0, 3.1, 6.1)]); fin.computeVertexNormals(); planarUV(fin, 6, 8);
  const fm = new THREE.Mesh(fin, greyD); fm.position.y = 0.55; g.add(fm);
  const code = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshBasicMaterial({ map: ctex("tailAV", 128, 64, (cg) => { cg.clearRect(0, 0, 128, 64); cg.fillStyle = "rgba(40,44,50,0.9)"; cg.font = "900 44px Inter, DejaVu Sans, sans-serif"; cg.textAlign = "center"; cg.textBaseline = "middle"; cg.fillText("AV", 64, 34); }), transparent: true, side: THREE.DoubleSide }));
  code.position.set(0.03, 2.3, 6.4); code.rotation.y = Math.PI / 2; g.add(code);
  const star = new THREE.Mesh(new THREE.CircleGeometry(0.35, 24), new THREE.MeshBasicMaterial({ map: ctex("usafStar", 128, 128, (cg) => { cg.clearRect(0, 0, 128, 128); cg.fillStyle = "#4a5260"; cg.beginPath(); cg.arc(64, 64, 60, 0, TAU); cg.fill(); cg.fillStyle = "#c9ced6"; cg.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 22 : 54; cg.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } cg.fill(); }), transparent: true }));
  star.position.set(0.86, -0.4, -0.6); star.rotation.y = Math.PI / 2; g.add(star);
  // canopy with a frame, petal nozzle, afterburner
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 16, 0, TAU, 0, Math.PI / 2).scale(1, 0.95, 3.3), new THREE.MeshPhongMaterial({ color: "#b8d0e0", specular: "#ffffff", shininess: 160, transparent: true, opacity: 0.32, depthWrite: false }));
  canopy.position.set(0, 0.6, -4.1); canopy.renderOrder = 2; g.add(canopy);
  const cbow = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.035, 8, 24, Math.PI), phong("#3a3f48", 40)); cbow.position.set(0, 0.6, -3.2); g.add(cbow); // canopy frame bow
  const pl16 = pilot("#5d6448"); pl16.scale.setScalar(0.95); pl16.position.set(0, 0.62, -4.25); g.add(pl16);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 24, Math.PI), phong("#2a2d32", 40)); bow.position.set(0, 0.6, -3.2); g.add(bow);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 1.2, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 7.9), twoTone(new THREE.MeshPhongMaterial({ color: "#5a5048", specular: "#c0b0a0", shininess: 60, side: THREE.DoubleSide }))); g.add(noz);
  const ab = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.6, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 10.2), ADD(new THREE.Color(2.4, 1.3, 0.5), 0.85)); ab.layers.set(NOINK); g.add(ab);
  const abCore = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.0, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 9.4), ADD(new THREE.Color(3, 3, 2.6), 0.9)); abCore.layers.set(NOINK); g.add(abCore);
  for (const s of [-1, 1]) { const navL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: s < 0 ? new THREE.Color(3, 0.2, 0.2) : new THREE.Color(0.2, 3, 0.4) })); navL.position.set(s * 4.95, 0.1, 2.0); navL.layers.set(NOINK); g.add(navL); }
  return g;
};
/** S-125 (SA-3) missile: two-stage body, big booster fins, small canards, ~6 m long, nose toward -z */
export const missile = (): THREE.Group => {
  const g = new THREE.Group(), white = phong("#d7d9d2", 30, "#666666"), dark = phong("#5b6355", 20);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 3.4, 16).rotateX(Math.PI / 2).translate(0, 0, -0.9), white));
  g.add(new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.2, 16).rotateX(-Math.PI / 2).translate(0, 0, -3.2), white));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.2, 16).rotateX(Math.PI / 2).translate(0, 0, 1.9), dark));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + Math.PI / 4;
    const bf = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.1, 1.2).translate(0, 0.8, 2.2), dark); bf.rotation.z = a; g.add(bf);
    const cf = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.45, 0.5).translate(0, 0.38, -2.2), white); cf.rotation.z = a; g.add(cf);
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.5, 0.8).translate(0, 0.42, 0.2), white); wf.rotation.z = a; g.add(wf);
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.6, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, 4.3), ADD(new THREE.Color(3.2, 1.9, 0.7), 0.9)); flame.layers.set(NOINK); flame.name = "flame"; g.add(flame);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(3, 1.8, 0.8), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.scale.setScalar(2.2); glow.position.z = 3.4; glow.layers.set(NOINK); glow.name = "glow"; g.add(glow);
  return g;
};
// a rescue helicopter (Pave Hawk style): faired fuselage, glass nose, cabin windows, engine hump, tapered tail boom
// with a fin and a 4-blade tail rotor, a 4-blade main rotor (+ blur disc), wheels, blinking nav lights, a searchlight
const helicopter = (): THREE.Group => {
  const g = new THREE.Group(), m = phong("#3a4034", 30, "#888888"), dk = phong("#22261e", 20), gl = phong("#1a2430", 140, "#cfe0ff");
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 5.2, 10, 20).rotateX(Math.PI / 2), m); body.scale.set(1, 1.08, 1); g.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.42, 24, 16, 0, TAU, 0, Math.PI / 2).rotateX(-Math.PI / 2), gl); nose.position.set(0, 0.25, -3.2); nose.scale.set(1, 0.9, 0.9); g.add(nose);
  for (const s2 of [-1, 1]) { for (let k = 0; k < 3; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.9), gl); w.position.set(s2 * 1.48, 0.35, -1.2 + k * 1.15); g.add(w); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.6, 1.8), dk); door.position.set(s2 * 1.5, -0.2, 0.8); g.add(door);
    const sp = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.6, 6, 10).rotateX(Math.PI / 2), m); sp.position.set(s2 * 1.75, -0.6, 0.3); g.add(sp);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 16).rotateZ(Math.PI / 2), dk); wh.position.set(s2 * 1.55, -1.75, -1.6); g.add(wh);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), dk); st.position.set(s2 * 1.5, -1.3, -1.6); g.add(st); }
  const hump = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 2.6, 6, 12).rotateX(Math.PI / 2), m); hump.position.set(0, 1.55, 0.2); hump.scale.set(1.4, 0.8, 1); g.add(hump);
  for (const s2 of [-1, 1]) { const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.6, 12).rotateX(Math.PI / 2), dk); ex.position.set(s2 * 0.9, 1.5, 1.9); g.add(ex); }
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.75, 7.5, 14).rotateX(Math.PI / 2), m); boom.position.set(0, 0.55, 6.6); g.add(boom);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.6, 1.3), m); fin.position.set(0, 1.7, 10.2); fin.rotation.x = -0.35; g.add(fin);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 0.8), m); stab.position.set(0, 0.6, 9.6); g.add(stab);
  const tail = new THREE.Group(); tail.name = "tail"; tail.position.set(0.25, 2.4, 10.5); g.add(tail);
  for (let k = 0; k < 4; k++) { const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.5, 0.16).translate(0, 0.75, 0), dk); b2.rotation.x = (k / 4) * TAU; tail.add(b2); }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.8, 10), dk); mast.position.set(0, 2.3, -0.3); g.add(mast);
  const rotor = new THREE.Group(); rotor.name = "rotor"; rotor.position.set(0, 2.75, -0.3); g.add(rotor);
  rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 12), dk));
  for (let k = 0; k < 4; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 8.2).translate(0, 0, 4.2), dk); bl.rotation.y = (k / 4) * TAU; rotor.add(bl); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(8.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#c8ccd4", transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide })); blur.position.y = 2.72; blur.position.z = -0.3; blur.layers.set(NOINK); g.add(blur);
  const dot = (c: THREE.Color, x: number, y: number, z: number, sc: number, name: string) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.position.set(x, y, z); sp.scale.setScalar(sc); sp.name = name; sp.layers.set(NOINK); g.add(sp); };
  dot(new THREE.Color(3, 0.3, 0.2), -1.9, -0.4, 0.3, 0.9, "navL"); dot(new THREE.Color(0.3, 3, 0.6), 1.9, -0.4, 0.3, 0.9, "navR"); dot(new THREE.Color(3, 0.25, 0.15), 0, 2.0, 0.9, 1.4, "beacon"); dot(new THREE.Color(3, 3, 3), 0, 1.0, 11.0, 1.1, "strobe");
  const lamp = new THREE.Group(); lamp.name = "lamp"; lamp.position.set(0, -1.5, -2.6); lamp.rotation.x = 0.45; g.add(lamp);
  lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.4, 12), dk));
  dot(new THREE.Color(3, 3, 2.6), 0, -1.75, -2.75, 1.6, "lampDot");
  const cone = new THREE.Mesh(new THREE.ConeGeometry(5.5, 30, 32, 1, true).translate(0, -15, 0), ADD(new THREE.Color(0.95, 0.97, 1.0), 0.05)); cone.layers.set(NOINK); lamp.add(cone);
  const spot = new THREE.SpotLight("#f2f4ff", 900, 80, 0.22, 0.6, 1.4); spot.name = "spot"; spot.position.set(0, 0, 0); lamp.add(spot); const tg = new THREE.Object3D(); tg.position.set(0, -30, 0); lamp.add(tg); spot.target = tg;
  return g;
};
const parachute = (): THREE.Group => {
  const g = new THREE.Group();
  const canopyTex = ctex("chute", 512, 256, (cg) => { for (let k = 0; k < 16; k++) { cg.fillStyle = k % 2 ? "#e8e4d8" : "#d4581f"; cg.fillRect(k * 32, 0, 32, 256); } });
  const c = new THREE.Mesh(new THREE.SphereGeometry(4.2, 32, 12, 0, TAU, 0, Math.PI * 0.42), twoTone(new THREE.MeshLambertMaterial({ map: canopyTex, side: THREE.DoubleSide })));
  c.position.y = 6.2; g.add(c);
  const pts: number[] = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; pts.push(Math.cos(a) * 3.1, 9.0, Math.sin(a) * 3.1, 0, 1.8, 0); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#d8d8d8" })));
  return g;
};

export type Boom = { halo: THREE.Sprite; flash: THREE.Sprite; balls: THREE.Sprite[]; smoke: THREE.Sprite[]; trail: THREE.Sprite[]; flames: THREE.Sprite[]; sparks: THREE.Points; sparkV: Float32Array; debris: THREE.Mesh[] };
export type NatoParts = {
  jet: THREE.Group; wreck: THREE.Group; f16s: THREE.Group[]; missiles: THREE.Group[]; trails: THREE.Points[]; trailPos: Float32Array[];
  fire: THREE.Group; boom: Boom; life: Life; heli: THREE.Group; chute: THREE.Group; seat: THREE.Group; seatSmoke: THREE.Sprite[]; canopy: THREE.Mesh; crash: THREE.Group; wash: THREE.Sprite[]; p18: THREE.Group; scope: THREE.Mesh; scopeMats: THREE.MeshBasicMaterial[];
  waves: THREE.Mesh[]; routes: THREE.Group; launcherYaw: THREE.Group; convoy: THREE.Group;
};

export let vigil: THREE.Group | null = null;
export const buildNato = (groups: Record<string, THREE.Group>): NatoParts => {
  const r = rng(1999);
  // =============== the countryside at night (village slot) ===============
  const G = groups.village, b = new Batch(), nb = new Batch();
  const ft = fieldsTex(); ft.anisotropy = 16;
  nb.add(flat(-20000, 20000, -20000, 20000, 0, 40000 / 1600, 40000 / 1600), lam("natoFieldsM", () => ({ map: ft })));
  // forest (like the reference): fluffy broadleaf crowns built from several lumpy smooth blobs, layered conifers,
  // many leaf tones, no ink outlines; dense round the clearing, in belts out to the horizon
  const tb = new Batch(), barkM = col("#5a4030");
  const leafMs = ["#3f7a34", "#4f8a3a", "#5d9640", "#6a8f3a", "#7a9a3e", "#4a7040", "#8a8a3a", "#56803c"].map((c) => col(c));
  const conMs = ["#2c5a36", "#34663c", "#2a4f3a", "#3d6e40"].map((c) => col(c));
  const blob = (seed: number) => { const g0 = mergeVertices(new THREE.IcosahedronGeometry(1, 1).deleteAttribute("normal").deleteAttribute("uv"), 1e-4), p0 = g0.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p0.count; k++) { const x = p0.getX(k), y = p0.getY(k), z = p0.getZ(k), n = 0.82 + 0.3 * hsh2(x * 3.1 + seed, y * 2.7 + z * 1.3 + seed); p0.setXYZ(k, x * n, y * n, z * n); }
    g0.computeVertexNormals(); return g0; };
  const crowns = [0, 1, 2, 3, 4, 5].map((v) => { const parts: THREE.BufferGeometry[] = []; const nL = 3 + (v % 3);
    for (let k = 0; k < nL; k++) { const a = k * 2.3 + v, rr = k === 0 ? 0 : 1.1 + 0.4 * hsh2(v, k), sc = k === 0 ? 2.4 : 1.5 + 0.6 * hsh2(k, v); parts.push(blob(v * 10 + k).scale(sc, sc * 0.85, sc).translate(Math.cos(a) * rr, 4.6 + (k === 0 ? 0.4 : 0.9 * hsh2(v + 3, k)), Math.sin(a) * rr)); }
    const m = mergeGeometries(parts.map((q) => q.index ? q.toNonIndexed() : q), false)!; return m; });
  const firs = [0, 1, 2, 3].map((v) => { const parts: THREE.BufferGeometry[] = []; for (let k = 0; k < 4; k++) { const rr = 2.3 - k * 0.5, h = 3.2 - k * 0.4; parts.push(new THREE.ConeGeometry(rr, h, 9).translate(0, 2.2 + k * 1.75 + h / 2, 0).rotateY(v + k)); } return mergeGeometries(parts.map((q) => q.toNonIndexed()), false)!; });
  const tree = (x: number, z: number, s: number) => {
    if (r() < 0.45) { tb.add(firs[Math.floor(r() * 4)], conMs[Math.floor(r() * 4)], M4(x, 0, z, r() * 6, 0, 0, [s, s * (0.9 + r() * 0.4), s])); tb.add(new THREE.CylinderGeometry(0.15, 0.25, 2.4, 5).translate(0, 1.2, 0), barkM, M4(x, 0, z, 0, 0, 0, [s, s, s])); }
    else { tb.add(new THREE.CylinderGeometry(0.16, 0.3, 4.2, 5).translate(0, 2.1, 0), barkM, M4(x, 0, z, 0, 0, 0, [s, s, s])); tb.add(crowns[Math.floor(r() * 6)], leafMs[Math.floor(r() * leafMs.length)], M4(x, 0, z, r() * 6, 0, 0, [s, s * (0.85 + r() * 0.3), s])); }
  };
  for (let i = 0; i < 3200; i++) { const a = r() * TAU, d = 38 + Math.sqrt(r()) * 430; if (Math.abs(Math.sin(a) * d) < 8 && Math.cos(a) > 0) continue; tree(Math.cos(a) * d, Math.sin(a) * d, 0.75 + r() * 0.6); }
  for (let i = 0; i < 4200; i++) { const belt = Math.floor(r() * 12), a0 = belt * 0.52, a = a0 + r() * 0.3, d = 500 + r() * 2600; tree(Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 0.7); }
  { const tg = new THREE.Group(); G.add(tg); tb.build(tg, false); } // inked like the reference
  // a grassy meadow round the clearing (tufts, dry patches, wildflowers) under the forest ring
  { const gt = ctex("natoMeadow", 512, 512, (g2, rr) => {
      const im = g2.createImageData(512, 512), d = im.data;
      for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const m = fbmp(x / 64, y / 64, 8, 4), dry = sst(0.55, 0.75, fbmp(x / 128 + 5, y / 128, 4, 3)), f = 0.9 + 0.2 * vnp(x / 2, y / 2, 256);
        const i = (y * 512 + x) * 4; d[i] = (78 + 40 * dry + 14 * m) * f; d[i + 1] = (104 + 14 * dry + 16 * m) * f; d[i + 2] = (50 + 8 * dry) * f; d[i + 3] = 255; }
      g2.putImageData(im, 0, 0);
      for (let i = 0; i < 5200; i++) { const x = rr() * 512, y = rr() * 512, l = 4 + rr() * 9, a = -Math.PI / 2 + (rr() - 0.5) * 0.9; g2.strokeStyle = rr() < 0.5 ? `rgba(40,62,26,${0.35 + rr() * 0.3})` : `rgba(160,170,90,${0.25 + rr() * 0.3})`; g2.lineWidth = 1 + rr(); g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g2.stroke(); }
      for (let i = 0; i < 160; i++) { g2.fillStyle = ["#e8e2c8", "#d8c050", "#b8a0d0"][Math.floor(rr() * 3)]; g2.beginPath(); g2.arc(rr() * 512, rr() * 512, 1.4, 0, TAU); g2.fill(); }
    }); gt.anisotropy = 16;
    // a disc that fades out at its rim (vertex alpha), so from the air it melts into the fields: no hard circle
    const n = 96, pos: number[] = [0, 0.01, 0], uv: number[] = [0, 0], cl: number[] = [1, 1, 1, 1], idx: number[] = [];
    for (let k = 0; k <= n; k++) { const a = (k / n) * TAU, R = 150 + 60 * fbmp((k / n) * 12, 0.5, 12, 3);
      for (const [RR, al] of [[R, 1], [R + 180, 0]] as [number, number][]) { pos.push(Math.cos(a) * RR, 0.01, Math.sin(a) * RR); uv.push((Math.cos(a) * RR) / 10, (Math.sin(a) * RR) / 10); cl.push(1, 1, 1, al); }
      if (k) { const i0 = 1 + (k - 1) * 2, i1 = 1 + k * 2; idx.push(0, i1, i0, i0, i1, i0 + 1, i1, i1 + 1, i0 + 1); } }
    const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); mg.setAttribute("color", new THREE.Float32BufferAttribute(cl, 4)); mg.setIndex(idx); mg.computeVertexNormals();
    const mm = lam("natoMeadowM2", () => ({ map: gt, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    const me = new THREE.Mesh(mg, mm); me.receiveShadow = true; me.layers.set(NOINK); G.add(me);
  }
  // wooden power poles and sagging wires along the dirt road
  { const poleM = col("#5a4632"), wire: number[] = [], pts: THREE.Vector3[] = [];
    for (let k = 0; k < 24; k++) { const x = -150 + k * 40, z = 20 + (x - 300) * -0.1 - 7; pts.push(V(x, 8.6, z)); b.add(new THREE.CylinderGeometry(0.13, 0.18, 9.2, 7).translate(0, 4.6, 0), poleM, M4(x, 0, z, 0.1, 0, (hsh2(k, 1) - 0.5) * 0.05)); b.add(new THREE.BoxGeometry(0.14, 0.14, 2.2).translate(0, 8.6, 0), poleM, M4(x, 0, z, 0.1)); }
    for (let k = 0; k + 1 < pts.length; k++) for (const off of [-0.9, 0, 0.9]) for (let q = 0; q < 12; q++) { const a0 = q / 12, a1 = (q + 1) / 12, P0 = pts[k].clone().lerp(pts[k + 1], a0), P1 = pts[k].clone().lerp(pts[k + 1], a1); wire.push(P0.x, P0.y - 1.1 * Math.sin(a0 * Math.PI) + 0.05, P0.z + off, P1.x, P1.y - 1.1 * Math.sin(a1 * Math.PI) + 0.05, P1.z + off); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3)); const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: "#1a1c22" })); wl.layers.set(NOINK); G.add(wl);
  }
  // villages: white walls, red tile roofs, warm lit windows (emissive points)
  const wallM = col("#cfc7b6"), roofM = col("#8a3f2a");
  const winPts: number[] = [];
  const village = (cx: number, cz: number, n: number) => {
    for (let k = 0; k < n; k++) {
      const x = cx + (r() - 0.5) * 220, z = cz + (r() - 0.5) * 160, w = 7 + r() * 4, d = 6 + r() * 3, h = 3.2 + r() * 2.5, ry = Math.round(r() * 3) * (Math.PI / 2) + (r() - 0.5) * 0.2;
      nb.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), wallM, M4(x, 0, z, ry));
      const roof = new THREE.CylinderGeometry(0.01, d * 0.72, w + 0.6, 4, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 4).scale(1, 0.55, 1).translate(0, h + d * 0.28, 0);
      nb.add(roof, roofM, M4(x, 0, z, ry));
      if (r() < 0.75) { const wx = x + Math.cos(ry) * (w * 0.2), wz = z - Math.sin(ry) * (w * 0.2); winPts.push(wx + Math.sin(ry) * (d / 2 + 0.05), h * 0.45, wz + Math.cos(ry) * (d / 2 + 0.05)); }
    }
  };
  village(-700, -900, 60); village(900, -1500, 50); village(-1400, 600, 45); village(1600, 400, 35); village(300, 1400, 40);
  const lampPts: number[] = []; for (let i = 0; i < 70; i++) { const v = [[-700, -900], [900, -1500], [-1400, 600], [1600, 400], [300, 1400]][i % 5]; lampPts.push(v[0] + (r() - 0.5) * 220, 6, v[1] + (r() - 0.5) * 160); }
  const lights = (pts: number[], size: number, c: THREE.Color) => {
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const p = new THREE.Points(gg, new THREE.PointsMaterial({ map: softDot(), size, sizeAttenuation: true, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    p.layers.set(NOINK); G.add(p);
  };
  lights(winPts, 3.2, new THREE.Color(2.6, 1.7, 0.7)); lights(lampPts, 9, new THREE.Color(2.4, 1.5, 0.6));
  // ---- the wider country: hill ranges on the horizon, a river, distant towns and the road lamps between them ----
  const hillRing = (R0: number, hMax: number, c: string, seed: number) => {
    const n = 480, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU, q = i / n, h = hMax * (0.2 + 0.8 * fbmp(q * 24 + seed, seed * 1.7, 24, 5) ** 1.4), R1 = R0 + 900 * Math.sin(a * 3 + seed);
      pos.push(Math.cos(a) * R1, -30, Math.sin(a) * R1, Math.cos(a) * (R1 + 1400), h, Math.sin(a) * (R1 + 1400), Math.cos(a) * (R1 + 2800), h * 0.55, Math.sin(a) * (R1 + 2800));
      if (i < n) for (let rw = 0; rw < 2; rw++) { const v0 = i * 3 + rw, v1 = v0 + 3; idx.push(v0, v1, v0 + 1, v1, v1 + 1, v0 + 1); }
    }
    const gh = new THREE.BufferGeometry(); gh.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gh.setIndex(idx); gh.computeVertexNormals();
    const m = new THREE.Mesh(gh, twoTone(new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }))); m.frustumCulled = false; G.add(m);
  };
  hillRing(6200, 420, "#3c5a3a", 1.3); hillRing(9800, 900, "#40566a", 4.7); hillRing(14500, 1500, "#4a5c7a", 8.1);
  { // a wide river winding across the plain (the Sava), sky-coloured with a moonlit sheen
    const pos: number[] = [], idx: number[] = []; const zr = (x: number) => 2300 + 650 * Math.sin(x / 1900) + 280 * Math.sin(x / 730 + 1);
    for (let i = 0, x = -20000; x <= 20000; x += 60, i++) { const w = 70 + 20 * Math.sin(x / 900), dz = (zr(x + 1) - zr(x - 1)) / 2, nl = Math.hypot(1, dz); pos.push(x + (dz / nl) * w, 0.5, zr(x) - (1 / nl) * w, x - (dz / nl) * w, 0.5, zr(x) + (1 / nl) * w); if (x > -20000) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1); }
    const gr = new THREE.BufferGeometry(); gr.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gr.setIndex(idx);
    const rv = new THREE.Mesh(gr, new THREE.MeshBasicMaterial({ color: "#5a74b0", side: THREE.DoubleSide })); rv.layers.set(NOINK); rv.frustumCulled = false; G.add(rv);
  }
  const roadSegs: [number, number, number, number][] = [];
  { // distant towns (warm window light + white street lights) and the lamp-lined roads between them
    const town: number[] = [], road: number[] = [], C: [number, number][] = [];
    for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 2600 + r() * 11000; C.push([Math.cos(a) * d, Math.sin(a) * d]); }
    C.forEach(([cx, cz], i) => { const n = 30 + Math.floor(r() * (i % 5 === 0 ? 160 : 70)), sp = i % 5 === 0 ? 420 : 180; for (let k = 0; k < n; k++) { const g1 = (r() + r() + r() - 1.5) * sp, g2 = (r() + r() + r() - 1.5) * sp; town.push(cx + g1, 4, cz + g2); } });
    for (let i = 0; i < C.length; i++) { let jb = -1, db = 1e9; for (let j = 0; j < C.length; j++) { if (j === i) continue; const dd = Math.hypot(C[i][0] - C[j][0], C[i][1] - C[j][1]); if (dd < db && (j > i || r() < 0.3)) { db = dd; jb = j; } } if (jb < 0 || db > 6000) continue; roadSegs.push([C[i][0], C[i][1], C[jb][0], C[jb][1]]); const n = Math.floor(db / 90); for (let k = 1; k < n; k++) { const q = k / n, bend = Math.sin(q * Math.PI) * 300 * Math.sin(i * 1.7); road.push(C[i][0] + (C[jb][0] - C[i][0]) * q + bend, 5, C[i][1] + (C[jb][1] - C[i][1]) * q - bend * 0.5); } }
    lights(town, 22, new THREE.Color(2.8, 1.9, 0.9)); lights(road, 14, new THREE.Color(2.6, 1.5, 0.55));
  }
  // dirt road into the clearing
  nb.add(new THREE.PlaneGeometry(5, 900).rotateX(-Math.PI / 2).translate(0, 0.03, 0), col("#6a5a44"), M4(300, 0, 20, Math.PI / 2 + 0.1));
  // ---- the battery in the clearing ----
  { const cg = new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2).translate(0, 0.02, 0); const uv = cg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4);
    nb.add(cg, lam("natoMudM", () => ({ map: mudTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));
    const pud = twoTone(new THREE.MeshPhongMaterial({ color: "#1a2234", specular: "#d8e4ff", shininess: 160 }));
    for (const [x, z, w, d] of [[-6, 9, 4, 2.2], [8, -6, 3, 1.6], [2, 14, 5, 2.5], [-12, -8, 3.5, 1.8], [18, 4, 2.6, 1.4]]) nb.add(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(w, 1, d).translate(x, 0.035, z), pud);
    const bag = phong("#8a7a58", 10);
    for (let k = 0; k < 26; k++) { const a = (k / 26) * TAU * 0.78 + 0.9; for (let row = 0; row < 3; row++) nb.add(new THREE.CapsuleGeometry(0.22, 0.55, 4, 8).rotateZ(Math.PI / 2).scale(1, 0.75, 1.2), bag, M4(Math.cos(a) * 6.2, 0.2 + row * 0.32, Math.sin(a) * 6.2, -a + (row % 2) * 0.15)); } }
  const olive = twoTone(new THREE.MeshPhongMaterial({ map: oliveTex(), color: "#ffffff", specular: "#3a3a3a", shininess: 18 })), oliveD = phong("#3a452c", 15), steel = phong("#5d6476", 40, "#8a8a8a"), black = phong("#1d1f22", 10), canvas = col("#5a6040");
  // launcher: 4-wheel trailer base with jacks, a turntable, two rails angled up (the launcher yaw/elev group is dynamic)
  b.add(boxGeo(V(-1.6, 0.6, -2.6), V(1.6, 1.2, 2.6)), olive, M4(0, 0, 0));
  for (const [x, z] of [[-1.9, -2.4], [1.9, -2.4], [-1.9, 2.4], [1.9, 2.4]]) { b.add(cyl(0.12, 0.2, 0.7), steel, M4(x, 0, z)); b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 12), steel, M4(x, 0.03, z)); }
  b.add(cyl(1.1, 1.2, 0.5), steel, M4(0, 1.2, 0));
  const launcherYaw = new THREE.Group(); launcherYaw.position.set(0, 1.7, 0); G.add(launcherYaw);
  const elev = new THREE.Group(); elev.rotation.x = 0.55; elev.name = "elev"; launcherYaw.add(elev);
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 6.4), steel); rail.position.set(s * 0.7, 0.2, 0); elev.add(rail); }
  elev.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 1.2).translate(0, -0.2, 1.8), oliveD));
  // guidance radar van (SNR-125): box truck + an antenna cabin with a big rectangular dish and two smaller troughs
  const truck = (x: number, z: number, ry: number, len = 8) => {
    const T = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g, m, M4(x, 0, z, ry));
    const zf = len / 2; // front of the truck (+z local)
    // ribbed box body (K-66 style shelter) with a door, a step ladder, vents and a roof rack
    T(new RoundedBoxGeometry(2.5, 2.4, len - 2.9, 3, 0.12).translate(0, 2.2, -1.45), olive);
    for (let k = 0; k <= 6; k++) T(boxGeo(V(-1.29, 1.05, -zf + 0.25 + k * (len - 3.4) / 6), V(1.29, 3.38, -zf + 0.37 + k * (len - 3.4) / 6)), oliveD);
    T(boxGeo(V(-1.29, 3.4, -zf + 0.1), V(1.29, 3.52, zf - 2.9)), oliveD);
    T(boxGeo(V(1.255, 1.3, -zf + 1.6), V(1.3, 3.0, -zf + 2.5)), oliveD); T(boxGeo(V(1.29, 2.1, -zf + 2.3), V(1.34, 2.2, -zf + 2.42)), steel);
    for (let k = 0; k < 4; k++) T(boxGeo(V(1.3, 0.45 + k * 0.28, -zf + 1.75), V(1.75, 0.5 + k * 0.28, -zf + 2.35)), steel);
    T(boxGeo(V(-1.29, 2.7, -zf + 0.6), V(-1.24, 3.1, -zf + 1.4)), black);
    // cab: rounded body, sloped bonnet, split windscreen, grille slats, bumper, headlights, mirrors, roof hatch
    T(new RoundedBoxGeometry(2.4, 1.55, 1.9, 4, 0.22).translate(0, 2.45, zf - 1.95), oliveD);
    T(new RoundedBoxGeometry(2.0, 0.9, 1.6, 4, 0.18).translate(0, 1.75, zf - 0.55), oliveD);
    T(new THREE.BoxGeometry(1.9, 0.1, 1.5).rotateX(-0.18).translate(0, 2.25, zf - 0.6), olive);
    for (const sx of [-0.52, 0.52]) T(new THREE.BoxGeometry(0.92, 0.62, 0.05).rotateX(-0.22).translate(sx, 2.72, zf - 1.0), phong("#2a3440", 90, "#9ab0c8"));
    for (const sx of [-1.21, 1.21]) T(new THREE.BoxGeometry(0.05, 0.5, 0.9).translate(sx, 2.7, zf - 1.9), phong("#2a3440", 90, "#9ab0c8"));
    for (let k = 0; k < 7; k++) T(boxGeo(V(-0.75 + k * 0.25, 1.25, zf + 0.24), V(-0.66 + k * 0.25, 2.05, zf + 0.3)), black);
    T(boxGeo(V(-1.3, 0.85, zf + 0.25), V(1.3, 1.15, zf + 0.5)), black);
    for (const sx of [-0.95, 0.95]) { T(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 16).rotateX(Math.PI / 2).translate(sx, 1.7, zf + 0.28), phong("#d8d0b0", 120, "#ffffff")); T(new THREE.BoxGeometry(0.06, 0.3, 0.2).translate(sx * 1.32, 2.85, zf - 1.15), black); }
    T(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14).translate(0, 3.24, zf - 2.0), oliveD);
    // rounded wheel arches over each axle, wheels with hubs, a spare wheel, a fuel tank
    for (const zz of [-zf + 1.2, -zf + 2.6, zf - 1.2]) for (const sv of [-1, 1]) {
      const wx = x + Math.cos(ry) * sv * 1.25 + Math.sin(ry) * zz, wz = z - Math.sin(ry) * sv * 1.25 + Math.cos(ry) * zz;
      b.add(new THREE.CylinderGeometry(0.58, 0.58, 0.46, 22).rotateZ(Math.PI / 2), black, M4(wx, 0.58, wz, ry));
      b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 14).rotateZ(Math.PI / 2), oliveD, M4(wx, 0.58, wz, ry));
      b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.54, 8).rotateZ(Math.PI / 2), steel, M4(wx, 0.58, wz, ry));
      for (let tr = 0; tr < 12; tr++) { const a = (tr / 12) * TAU; b.add(new THREE.BoxGeometry(0.48, 0.07, 0.12), black, M4(wx + Math.cos(ry) * 0 + Math.sin(ry) * Math.cos(a) * 0.58, 0.58 + Math.sin(a) * 0.58, wz + Math.cos(ry) * Math.cos(a) * 0.58, ry, a)); }
      if (zz > 0) b.add(new THREE.TorusGeometry(0.72, 0.1, 6, 20, Math.PI).rotateY(Math.PI / 2), oliveD, M4(wx + Math.cos(ry) * sv * 0.05, 0.62, wz - Math.sin(ry) * sv * 0.05, ry));
    }
    T(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 18).rotateZ(Math.PI / 2).translate(-1.3, 1.9, -zf + 3.4), black);
    T(new THREE.CylinderGeometry(0.28, 0.28, 1.0, 14).rotateX(Math.PI / 2).translate(-1.15, 0.95, zf - 3.0), oliveD);
    T(boxGeo(V(-1.25, 0.9, -zf - 0.05), V(1.25, 1.0, zf + 0.1)), black); // chassis rail
  };
  truck(-16, 6, 0.4); b.add(boxGeo(V(-2.2, 3.4, -1.6), V(2.2, 6.2, 1.6)), steel, M4(-16, 0, 6, 0.4)); b.add(boxGeo(V(-2.0, 3.6, -1.62), V(2.0, 6.0, -1.5)), phong("#7a828c", 60, "#bbbbbb"), M4(-16, 0, 6, 0.4));
  // a stencil on the guidance van's side (a secret)
  { const st = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.45), new THREE.MeshBasicMaterial({ map: ctex("stencilGeo", 512, 104, (gg) => { gg.clearRect(0, 0, 512, 104); txt(gg, "SUBSCRIBE · THEGEOCIST", 256, 54, 40, "rgba(230,230,220,0.7)", { w: 900, spacing: 3, fam: '"DejaVu Sans Mono", monospace' }); }), transparent: true, depthWrite: false }));
    st.position.set(-16 + Math.cos(0.4) * 1.22, 2.2, 6 - Math.sin(0.4) * 1.22); st.rotation.y = 0.4 + Math.PI / 2; G.add(st); }
  // camouflage net over the command van
  truck(14, 10, -0.6);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(14, 10, 28, 20).rotateX(-Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ map: ctex("camoNet2", 512, 512, (cg, rr) => {
    cg.clearRect(0, 0, 512, 512); cg.strokeStyle = "rgba(70,74,52,0.7)"; cg.lineWidth = 1.2; // the mesh of cords
    for (let k = 0; k <= 512; k += 16) { cg.beginPath(); cg.moveTo(k, 0); cg.lineTo(k + 8, 512); cg.stroke(); cg.beginPath(); cg.moveTo(0, k); cg.lineTo(512, k + 8); cg.stroke(); }
    for (let i = 0; i < 900; i++) { // garnish: small cut leaf-shaped scrim pieces in four tones
      cg.fillStyle = ["#6f7f48", "#8a8a56", "#7a6a46", "#5e6c3c"][Math.floor(rr() * 4)]; const x = rr() * 512, y = rr() * 512, a = rr() * TAU, l = 7 + rr() * 9;
      cg.beginPath(); cg.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); cg.quadraticCurveTo(x + Math.sin(a) * l * 0.5, y - Math.cos(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); cg.quadraticCurveTo(x - Math.sin(a) * l * 0.5, y + Math.cos(a) * l * 0.5, x - Math.cos(a) * l, y - Math.sin(a) * l); cg.fill();
    } }), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, emissive: new THREE.Color(0.10, 0.11, 0.08) })));
  const np = net.geometry.attributes.position as THREE.BufferAttribute; for (let k = 0; k < np.count; k++) { const x = np.getX(k), z = np.getZ(k); np.setY(k, 4.2 - 0.06 * (x * x + z * z) / 4 + 0.2 * Math.sin(x * 2 + z)); } net.geometry.computeVertexNormals();
  net.position.set(14, 0, 10); net.rotation.y = -0.6; net.layers.set(NOINK); G.add(net);
  // P-18 long-wave radar: a truck with a mast and two rows of big Yagi antennas (the array rotates)
  truck(10, -18, 1.2, 9);
  const p18 = new THREE.Group(); p18.position.set(10, 3.4, -18); G.add(p18);
  p18.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 5, 8).translate(0, 2.5, 0), steel));
  const boom = (y: number) => { const bm = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 0.12), steel); bm.position.set(0, y, 0); p18.add(bm);
    for (let k = 0; k < 8; k++) { const x = -4 + k * 1.15; const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.2, 6).rotateX(Math.PI / 2).translate(x, y, 1.9), steel); p18.add(rod);
      for (let e = 0; e < 5; e++) { const el = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4 - e * 0.12, 4).rotateZ(Math.PI / 2).translate(x, y, 0.4 + e * 0.8), steel); p18.add(el); } } };
  boom(5.0); boom(6.6);
  // crates, a generator, tyre tracks, cables
  for (let i = 0; i < 8; i++) b.add(new THREE.BoxGeometry(1.4, 0.8, 0.9).translate(0, 0.4, 0), olive, M4(-6 + (i % 4) * 1.6, 0, -10 - Math.floor(i / 4) * 1.1, 0.2));
  b.add(boxGeo(V(-1.2, 0, -0.8), V(1.2, 1.4, 0.8)), oliveD, M4(6, 0, 16, 0.3));
  // ---- dynamic: jets, missiles, trails, fire, helicopter, parachute, waves, routes, the convoy ----
  const noInk = (o: THREE.Object3D) => { o.traverse((c) => { const m = (c as THREE.Mesh).material as THREE.Material | undefined; if (!m || m.transparent || (c as THREE.Line).isLine) c.layers.set(NOINK); }); return o; };
  const jet = noInk(f117()) as THREE.Group; jet.visible = false; G.add(jet);
  const wreck = noInk(f117()) as THREE.Group; wreck.visible = false; G.add(wreck);
  const f16s = [0, 1, 2, 3].map(() => { const j = noInk(f16()) as THREE.Group; j.visible = false; G.add(j); return j; });
  const missiles = [missile(), missile(), missile()]; missiles.forEach((m) => { m.visible = false; G.add(m); });
  const trailPos: Float32Array[] = [], trails: THREE.Points[] = [];
  for (let k = 0; k < 3; k++) {
    const n = 420, pa = new Float32Array(n * 3); trailPos.push(pa);
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
    const p = new THREE.Points(gg, new THREE.PointsMaterial({ map: softDot(), size: 1.4, sizeAttenuation: true, color: new THREE.Color(0.72, 0.72, 0.72), transparent: true, opacity: 0.32, depthWrite: false, fog: true }));
    p.frustumCulled = false; p.visible = false; G.add(p); trails.push(p);
  }
  // ---- the airburst: flash, fireball, smoke, sparks, debris; then the burning wreck's flames and smoke trail ----
  const fire = new THREE.Group(); G.add(fire); fire.visible = false;
  const fT = [0, 1, 2].map(fireTex), sT = [0, 1, 2].map(smokeTex);
  const spr = (map: THREE.Texture, add: boolean, order: number) => {
    const s2 = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, fog: false, transparent: true }));
    s2.layers.set(NOINK); s2.renderOrder = order; fire.add(s2); return s2;
  };
  const rdir = () => { const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q, z * 0.8, Math.sin(a) * q] as [number, number, number]; };
  const puff = (s2: THREE.Sprite) => { s2.userData = { d: rdir(), sp: 0.5 + r() * 0.7, sz: 0.7 + r() * 0.6, rot: r() * TAU, spin: (r() - 0.5) * 0.8 }; return s2; };
  const halo = spr(softDot(), true, 3), flash = spr(fT[0], true, 4);
  const balls = Array.from({ length: 22 }, (_, k) => puff(spr(fT[k % 3], true, 3)));
  const smoke = Array.from({ length: 26 }, (_, k) => puff(spr(sT[k % 3], false, 1)));
  const trail = Array.from({ length: 34 }, (_, k) => puff(spr(sT[k % 3], false, 1)));
  const flames = Array.from({ length: 14 }, (_, k) => puff(spr(fT[k % 3], true, 2)));
  const nS = 180, sparkP = new Float32Array(nS * 3), sparkV = new Float32Array(nS * 3);
  for (let k = 0; k < nS; k++) { const dd = rdir(), sp = 25 + r() * 70; sparkV.set([dd[0] * sp, dd[1] * sp + 10, dd[2] * sp], k * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sparkP, 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: softDot(), size: 0.9, sizeAttenuation: true, color: new THREE.Color(2.4, 1.4, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sparks.frustumCulled = false; sparks.layers.set(NOINK); sparks.renderOrder = 4; fire.add(sparks);
  const shardM = col("#2a2c33");
  const debris = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3 + r() * 0.7, 0.06, 0.2 + r() * 0.5), shardM); m.layers.set(NOINK); const dd = rdir(), sp = 15 + r() * 30; m.userData = { v: [dd[0] * sp, dd[1] * sp + 8, dd[2] * sp], w: [r() * 9, r() * 9, r() * 9] }; fire.add(m); return m; });
  const blast = { halo, flash, balls, smoke, trail, flames, sparks, sparkV, debris };
  const heli = helicopter(); heli.visible = false; G.add(heli);
  const chute = parachute(); chute.visible = false; G.add(chute);
  // the ejection: the seat (with a rocket flame + a smoke trail), the canopy that blows off, the crash fire, rotor dust
  const seat = new THREE.Group(); seat.visible = false; G.add(seat);
  { const sm = phong("#2a2c30", 30), ym = phong("#d8b13a", 40); seat.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.9), sm)); const bk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.2), sm); bk.position.set(0, 0.7, 0.45); seat.add(bk);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.3), sm); hr.position.set(0, 1.55, 0.45); seat.add(hr); for (const s2 of [-1, 1]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.12), ym); rl.position.set(s2 * 0.5, 0.6, 0.55); seat.add(rl); }
    const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: fT[0], color: new THREE.Color(3, 1.7, 0.6), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); fl.name = "flame"; fl.position.set(0, -1.2, 0.2); fl.scale.set(1.6, 3.4, 1); fl.layers.set(NOINK); seat.add(fl); }
  const seatSmoke = Array.from({ length: 26 }, (_, k) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sT[k % 3], color: new THREE.Color(0.55, 0.55, 0.58), transparent: true, depthWrite: false })); sp.visible = false; sp.layers.set(NOINK); G.add(sp); return sp; });
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 10, 0, Math.PI, 0, Math.PI / 2), phong("#1a2430", 140, "#cfe0ff")); canopy.scale.set(0.7, 0.6, 1.6); canopy.visible = false; G.add(canopy);
  const crash = new THREE.Group(); crash.visible = false; G.add(crash);
  { const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: new THREE.Color(1.6, 0.6, 0.15), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.scale.setScalar(90); glow.position.y = 8; glow.layers.set(NOINK); crash.add(glow);
    for (let k = 0; k < 6; k++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: fT[k % 3], color: new THREE.Color(2.6, 1.2, 0.35), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); f.position.set((k - 2.5) * 4, 6 + (k % 2) * 3, 0); f.scale.setScalar(14 + (k % 3) * 4); f.name = "f" + k; f.layers.set(NOINK); crash.add(f); }
    for (let k = 0; k < 10; k++) { const sm = new THREE.Sprite(new THREE.SpriteMaterial({ map: sT[k % 3], color: new THREE.Color(0.22, 0.2, 0.2), transparent: true, opacity: 0.8, depthWrite: false })); sm.position.set((k % 3 - 1) * 5 + k * 1.5, 18 + k * 9, -k * 2); sm.scale.setScalar(20 + k * 4); sm.name = "s" + k; sm.layers.set(NOINK); crash.add(sm); } }
  const wash = Array.from({ length: 14 }, (_, k) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sT[k % 3], color: new THREE.Color(0.5, 0.48, 0.44), transparent: true, opacity: 0, depthWrite: false })); sp.visible = false; sp.layers.set(NOINK); G.add(sp); return sp; });
  const waves: THREE.Mesh[] = [];
  for (let k = 0; k < 10; k++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 64, Math.PI * 0.7), ADD(new THREE.Color(0.4, 1.6, 2.4), 0.9)); w.visible = false; w.layers.set(NOINK); G.add(w); waves.push(w); }
  const routes = new THREE.Group(); G.add(routes); routes.visible = false;
  for (let k = 0; k < 4; k++) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push(V(-2400 + u * 4800, 430 + k * 40, -300 + 160 * Math.sin(u * 3 + 0.4 + k * 0.5) + k * 30)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 4, 6, false), ADD(new THREE.Color(2.4, 0.7, 0.5), 0.75 - k * 0.1)); tube.layers.set(NOINK); routes.add(tube); }
  const convoy = new THREE.Group(); G.add(convoy); convoy.visible = false;
  for (let k = 0; k < 3; k++) { const t = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 7).translate(0, 2.1, 0), olive); t.add(body); const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 2.0).translate(0, 1.85, -4.4), oliveD); t.add(cab);
    for (const zz of [-4.4, -1.5, 2.0]) for (const s of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 14).rotateZ(Math.PI / 2), black); wh.position.set(s * 1.25, 0.55, zz); t.add(wh); }
    t.position.set(0, 0, k * 11); convoy.add(t); }
  // the scope (a screen in the command van, used as a close-up card in the world)
  const scopeMats = [scopeTex(0, "0"), scopeTex(1, "1")].map((t) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.4, 1.4, 1.4) }));
  const scope = new THREE.Mesh(new THREE.CircleGeometry(0.55, 48), scopeMats[0]); scope.position.set(13.2, 1.9, 9.2); scope.rotation.y = -0.6 + Math.PI; scope.layers.set(NOINK); G.add(scope);
  b.add(boxGeo(V(-0.9, 1.1, -0.2), V(0.9, 2.8, 0.25)), phong("#3a3f46", 30), M4(13.2, 0, 9.4, -0.6 + Math.PI));
  b.build(G); nb.build(G, false);

  // =============== the map room (stage slot) ===============
  { const S = groups.stage, sb = new Batch();
    sb.add(flat(-12, 12, -12, 12, 0, 6, 6), lam("mapRoomFloor", () => ({ map: ctex("mapFloor", 256, 256, (g2, rr) => { g2.fillStyle = "#3a2e24"; g2.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) { g2.fillStyle = rr() < 0.5 ? "#33281f" : "#40332a"; g2.fillRect(0, y, 256, 30); } }) })));
    sb.add(boxGeo(V(-3.2, 0.85, -2.4), V(3.2, 0.95, 2.4)), phong("#4a3626", 40, "#7a6a5a"));
    for (const [x, z] of [[-2.9, -2.1], [2.9, -2.1], [-2.9, 2.1], [2.9, 2.1]]) sb.add(boxGeo(V(x - 0.1, 0, z - 0.1), V(x + 0.1, 0.85, z + 0.1)), phong("#3a2a1e", 30));
    sb.add(quad(V(-12, 0, -6), V(12, 0, -6), V(12, 6, -6), V(-12, 6, -6)), col("#2a2a30"));
    sb.build(S);
    const map = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ map: mapTex() })));
    (map.material as THREE.MeshLambertMaterial).map!.anisotropy = 16; map.position.set(0, 0.96, 0); S.add(map);
    const gs = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.81), new THREE.MeshBasicMaterial({ map: geoSign() })); gs.position.set(0.6, 0.975, -1.55); gs.rotation.x = -Math.PI / 2; gs.layers.set(NOINK); S.add(gs);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.4, 24, 1, true), phong("#2f4a3a", 60)); lampShade.position.set(0, 3.0, 0); S.add(lampShade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.8) })); bulb.position.set(0, 2.85, 0); bulb.layers.set(NOINK); S.add(bulb);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(), color: new THREE.Color(0.5, 0.42, 0.28), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pool.position.set(0, 0.965, 0); pool.layers.set(NOINK); S.add(pool);
  }
  // =============== a Belgrade street in daylight (press slot) ===============
  { const B = groups.press, sb = new Batch();
    const cob = cobbleTex(); cob.anisotropy = 16;
    sb.add(flat(-40, 40, -40, 40, 0, 80 / 12, 80 / 12), twoTone(new THREE.MeshPhongMaterial({ map: cob, specular: "#5a6a80", shininess: 50 })));
    sb.add(boxGeo(V(-40, 0, -10), V(40, 0.18, -7.5)), col("#9a948a")); // pavement kerb
    for (let k = 0; k < 7; k++) { const x = -30 + k * 10, h = 15 + (k % 3) * 2.5; const fm = lam("brickFacM" + (k % 3), () => ({ map: brickFacade(k % 3) }));
      sb.add(quad(V(x - 5, 0, -10), V(x + 5, 0, -10), V(x + 5, h, -10), V(x - 5, h, -10), 1, h / 10), fm);
      sb.add(boxGeo(V(x - 5.1, h, -10.6), V(x + 5.1, h + 0.7, -9.6)), col("#d9cfba"));
      sb.add(boxGeo(V(x - 5, h + 0.7, -11), V(x + 5, h + 2.6, -10.2)), col("#7a3a28"));
      sb.add(boxGeo(V(x - 0.18, 0, -10.05), V(x + 0.18, h, -9.9)), col("#c9bfa8")); }
    for (let k = 0; k < 4; k++) { const x = -24 + k * 16; sb.add(cyl(0.08, 0.1, 5.2, 10), col("#2a2d32"), M4(x, 0, -8.2)); sb.add(new THREE.SphereGeometry(0.3, 12, 8), col("#f2e8c8"), M4(x, 5.3, -8.2)); }
    // a parked Zastava Yugo
    { const yu = phong("#b8202a", 70, "#ffffff"), tyre = phong("#1d1f22", 10), gl = phong("#2a3444", 110, "#ffffff");
      sb.add(new THREE.BoxGeometry(3.5, 0.75, 1.55).translate(0, 0.62, 0), yu, M4(7.5, 0, -6.4)); sb.add(new THREE.BoxGeometry(2.0, 0.62, 1.42).translate(0.15, 1.28, 0), gl, M4(7.5, 0, -6.4));
      for (const [wx, wz] of [[-1.1, -0.78], [1.1, -0.78], [-1.1, 0.78], [1.1, 0.78]]) sb.add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14).rotateX(Math.PI / 2), tyre, M4(7.5 + wx, 0.3, -6.4 + wz)); }
    sb.build(B);
    const graf = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), new THREE.MeshBasicMaterial({ map: ctex("graffitiGeo", 512, 144, (gg) => { gg.clearRect(0, 0, 512, 144); gg.save(); gg.translate(256, 76); gg.rotate(-0.06); txt(gg, "SUBSCRIBE TO", 0, -26, 34, "rgba(30,30,40,0.85)", { w: 900, italic: true }); txt(gg, "THEGEOCIST", 0, 22, 60, "rgba(240,240,240,0.9)", { w: 900, italic: true, ol: 4, olc: "rgba(30,30,40,0.7)" }); gg.restore(); }), transparent: true, depthWrite: false }));
    graf.position.set(10.5, 1.2, -9.95); B.add(graf);
    // a candle vigil on the cobbles (shot 14): candles in a heart, flowers, photo frames; flames glow
    const V0g = new THREE.Group(); V0g.visible = false; B.add(V0g); vigil = V0g;
    const vr = rng(14), flames: number[] = [], cw = new THREE.MeshPhongMaterial({ color: "#f4efe2", emissive: new THREE.Color(0.25, 0.18, 0.08) });
    for (let i = 0; i < 70; i++) { const a = (i / 70) * TAU, hx = 16 * Math.pow(Math.sin(a), 3), hz = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); const x = hx * 0.11 + (vr() - 0.5) * 0.1, z = 3.2 + hz * 0.11, h = 0.18 + vr() * 0.2;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h * 0.7, 10), cw); c.position.set(x, h * 0.35, z); V0g.add(c); flames.push(x, h * 0.7 + 0.04, z); }
    for (let i = 0; i < 26; i++) { const x = (vr() - 0.5) * 2.2, z = 3.0 + (vr() - 0.5) * 1.4, h = 0.14 + vr() * 0.12; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h * 0.7, 8), cw); c.position.set(x, h * 0.35, z); V0g.add(c); flames.push(x, h * 0.7 + 0.04, z); }
    { const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(flames, 3)); const fp = new THREE.Points(gg, new THREE.PointsMaterial({ map: softDot(), size: 0.16, color: new THREE.Color(3.2, 1.9, 0.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); fp.layers.set(NOINK); V0g.add(fp);
      const halo = new THREE.Points(gg, new THREE.PointsMaterial({ map: softDot(), size: 0.55, color: new THREE.Color(0.9, 0.5, 0.15), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.layers.set(NOINK); V0g.add(halo); }
    const fl = ["#e2453c", "#f2f2f0", "#f2c230", "#c25a7a"];
    for (let i = 0; i < 14; i++) { const bq = new THREE.Group(); bq.position.set(-2.4 + (i % 7) * 0.8 + (vr() - 0.5) * 0.3, 0, 1.0 + Math.floor(i / 7) * 0.5 + (vr() - 0.5) * 0.3); bq.rotation.y = vr() * 6; V0g.add(bq);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.6, 6).rotateZ(Math.PI / 2.3), col("#4f8a3e")); st.position.y = 0.06; bq.add(st);
      for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), col(fl[(i + k) % 4])); f.position.set(0.25 + (vr() - 0.5) * 0.15, 0.12 + vr() * 0.06, (vr() - 0.5) * 0.18); bq.add(f); } }
    for (let i = 0; i < 3; i++) { const fr = new THREE.Group(); fr.position.set(-1 + i, 0.32, 1.8); fr.rotation.x = -0.35; V0g.add(fr); fr.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.04), col("#2a2420")));
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.46), new THREE.MeshBasicMaterial({ map: ctex("vigilPhoto" + i, 128, 172, (g2) => { g2.fillStyle = ["#c9c2b0", "#b8b0a0", "#d0c8b6"][i]; g2.fillRect(0, 0, 128, 172); g2.fillStyle = "#5a5048"; g2.beginPath(); g2.arc(64, 70, 30, 0, TAU); g2.fill(); g2.fillRect(28, 110, 72, 62); }) })); ph.position.z = 0.025; fr.add(ph); }

    const gs = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.12), new THREE.MeshBasicMaterial({ map: geoSign() })); gs.position.set(-2.2, 4.0, -9.9); gs.layers.set(NOINK); B.add(gs);
  }
  const life = new Life(G, roadSegs);
  // =============== the aviation museum (clinic slot) ===============
  { const Mu = groups.clinic, sb = new Batch(), NI = (o: THREE.Object3D) => { o.traverse((c) => c.layers.set(NOINK)); return o; };
    // polished terrazzo floor: big pale tiles, fine stone speckle, a glossy highlight
    const floorT = ctex("museumTerrazzo", 1024, 1024, (g2, rr) => {
      const im = g2.createImageData(1024, 1024), d = im.data;
      for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) { const m = fbmp(x / 256, y / 256, 4, 3); const i = (y * 1024 + x) * 4, c = 206 + 14 * m; d[i] = c; d[i + 1] = c - 3; d[i + 2] = c - 9; d[i + 3] = 255; }
      g2.putImageData(im, 0, 0);
      for (let i = 0; i < 26000; i++) { g2.fillStyle = ["rgba(90,90,96,0.5)", "rgba(150,120,90,0.45)", "rgba(250,250,250,0.6)", "rgba(60,70,80,0.4)"][Math.floor(rr() * 4)]; g2.fillRect(rr() * 1024, rr() * 1024, 1 + rr() * 2.5, 1 + rr() * 2.5); }
      g2.strokeStyle = "rgba(120,116,108,0.55)"; g2.lineWidth = 3; for (let k = 0; k <= 1024; k += 512) { g2.beginPath(); g2.moveTo(k, 0); g2.lineTo(k, 1024); g2.stroke(); g2.beginPath(); g2.moveTo(0, k); g2.lineTo(1024, k); g2.stroke(); }
    }); floorT.anisotropy = 16;
    sb.add(flat(-30, 30, -30, 30, 0, 20, 20), twoTone(new THREE.MeshPhongMaterial({ map: floorT, specular: "#ffffff", shininess: 90 })));
    // the hall's glass curtain wall (like Belgrade's round aviation museum): daylight, trees and the airfield outside
    const outT = ctex("museumOutside", 2048, 512, (g2, rr) => {
      const gr = g2.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#8fc0ec"); gr.addColorStop(0.55, "#cfe4f4"); gr.addColorStop(0.72, "#e8f0ee"); gr.addColorStop(1, "#9fb88a"); g2.fillStyle = gr; g2.fillRect(0, 0, 2048, 512);
      for (let i = 0; i < 14; i++) { const x = rr() * 2048, y = 40 + rr() * 140; g2.fillStyle = "rgba(255,255,255,0.7)"; for (let k = 0; k < 7; k++) { g2.beginPath(); g2.ellipse(x + k * 22 - 70, y + Math.sin(k) * 8, 30 + rr() * 26, 14 + rr() * 10, 0, 0, TAU); g2.fill(); } }
      for (let x = 0; x < 2048; x += 6) { const h = 50 + 40 * fbmp(x / 120, 0.3, 2048 / 120, 3); g2.fillStyle = ["#5d7f52", "#6a8a58", "#4f7048"][Math.floor(rr() * 3)]; g2.beginPath(); g2.ellipse(x, 370 - h * 0.5, 14, h * 0.6, 0, 0, TAU); g2.fill(); }
      g2.fillStyle = "#8fa678"; g2.fillRect(0, 372, 2048, 140); g2.fillStyle = "#a7aaa6"; g2.fillRect(0, 400, 2048, 30);
      for (const [x, sc] of [[400, 1], [1250, 0.8], [1700, 1.1]] as [number, number][]) { g2.fillStyle = "#c8ccd2"; g2.fillRect(x - 90 * sc, 388 - 12 * sc, 180 * sc, 14 * sc); g2.fillRect(x - 20 * sc, 360 - 12 * sc, 18 * sc, 40 * sc); g2.fillStyle = "#b0b6be"; g2.fillRect(x - 140 * sc, 392 - 10 * sc, 280 * sc, 5 * sc); } // aircraft parked outside
    });
    const outside = new THREE.Mesh(new THREE.PlaneGeometry(64, 16), new THREE.MeshBasicMaterial({ map: outT, color: new THREE.Color(1.15, 1.15, 1.15) })); outside.position.set(0, 6.5, -12); NI(outside); Mu.add(outside);
    const steel = phong("#3a3f48", 60, "#9aa0aa");
    sb.add(boxGeo(V(-30, 0, -8.6), V(30, 1.1, -8)), phong("#cfcac0", 20)); // low wall under the glazing
    for (let k = -10; k <= 10; k++) sb.add(boxGeo(V(k * 2.8 - 0.07, 1.1, -8.4), V(k * 2.8 + 0.07, 10, -8.2)), steel); // mullions
    for (const y of [1.1, 4.2, 7.3, 10]) sb.add(boxGeo(V(-30, y - 0.07, -8.4), V(30, y + 0.07, -8.2)), steel); // transoms
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), new THREE.MeshBasicMaterial({ color: "#bcd4ee", transparent: true, opacity: 0.16, depthWrite: false })); glass.position.set(0, 5.5, -8.3); NI(glass); Mu.add(glass);
    // side walls (white plaster) and the ceiling: steel trusses and track spotlights aimed at the exhibits
    for (const sx of [-16, 16]) sb.add(quad(V(sx, 0, 14), V(sx, 0, -8.6), V(sx, 11, -8.6), V(sx, 11, 14), 4, 2), col("#ece8e0"));
    sb.add(quad(V(-30, 11, 14), V(30, 11, 14), V(30, 11, -12), V(-30, 11, -12), 6, 3), col("#d8d6d2"));
    for (let k = -2; k <= 3; k++) { const z = k * 4 - 2; sb.add(boxGeo(V(-16, 9.9, z - 0.12), V(16, 10.3, z + 0.12)), steel); sb.add(boxGeo(V(-16, 10.6, z - 0.12), V(16, 10.9, z + 0.12)), steel); for (let x = -15; x <= 15; x += 1.5) sb.add(new THREE.BoxGeometry(0.06, 0.8, 0.06).rotateZ(((x / 1.5) % 2 ? 1 : -1) * 0.6).translate(x, 10.45, z), steel); }
    const beamT = ctex("museumBeam", 64, 256, (g2) => { const gr = g2.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,246,220,0.55)"); gr.addColorStop(1, "rgba(255,246,220,0)"); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 256); });
    const spot = (x: number, z: number, tx: number, tz: number) => {
      const from = V(x, 9.85, z), to = V(tx, 0.6, tz), dir = to.clone().sub(from), L = dir.length();
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.45, 12), phong("#1f2228", 60, "#888888")); can.position.copy(from); can.lookAt(to); can.rotateX(Math.PI / 2); Mu.add(can);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.4) })); lens.position.copy(from).addScaledVector(dir.clone().normalize(), 0.24); lens.lookAt(to); NI(lens); Mu.add(lens);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, L, 24, 1, true).translate(0, -L / 2, 0), new THREE.MeshBasicMaterial({ map: beamT, color: new THREE.Color(1, 0.97, 0.9), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      cone.position.copy(from); cone.quaternion.setFromUnitVectors(V(0, -1, 0), dir.clone().normalize()); NI(cone); Mu.add(cone);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDot(), color: new THREE.Color(0.35, 0.32, 0.26), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pool.position.set(tx, 0.02, tz); NI(pool); Mu.add(pool);
    };
    spot(-3, 2, 0, -1.6); spot(3, 2, 0.8, -1.2); spot(-9, 2, -10.5, -4.5); spot(9, 2, 10.5, -4.5);
    // the exhibit: a low dark plinth with a brushed-steel edge, the wreck (canopy, wing) on it, chrome stanchions + red ropes
    sb.add(boxGeo(V(-4, 0, -3.5), V(4, 0.25, 3.5)), phong("#2e3238", 30)); sb.add(boxGeo(V(-4.05, 0.25, -3.55), V(4.05, 0.3, 3.55)), phong("#a8adb5", 80, "#ffffff"));
    const chrome = phong("#c9ced6", 120, "#ffffff"), rope = phong("#9a1424", 40, "#ff8080");
    const posts: THREE.Vector3[] = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, px = Math.cos(a) * 5.0, pz = -0.4 + Math.sin(a) * 3.9; posts.push(V(px, 0.95, pz)); sb.add(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 10).translate(px, 0.475, pz), chrome); sb.add(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 16).translate(px, 0.025, pz), chrome); sb.add(new THREE.SphereGeometry(0.06, 10, 8).translate(px, 0.97, pz), chrome); }
    for (let k = 0; k < posts.length; k++) { const A = posts[k], Bq = posts[(k + 1) % posts.length], mid = A.clone().lerp(Bq, 0.5); mid.y -= 0.22; sb.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, mid, Bq), 12, 0.025, 6), rope); }
    sb.build(Mu);
    const w = f117(); w.traverse((c) => { const m = (c as THREE.Mesh).material as THREE.Material | undefined; if (!m || m.transparent) c.layers.set(NOINK); }); w.scale.setScalar(0.42); w.position.set(0.2, 0.9, -1.6); w.rotation.set(0.12, -0.6, 0.18); Mu.add(w);
    // other aircraft on show: a silver jet on stands to the left, a missile on a launch rail to the right
    const mig = NI(f16()) as THREE.Group; mig.scale.setScalar(0.62); mig.position.set(-10.5, 1.6, -4.5); mig.rotation.set(-0.08, 0.7, 0.05); mig.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && (m.material as THREE.MeshPhongMaterial).color) { const mm = (m.material as THREE.MeshPhongMaterial).clone(); mm.color.set("#b8bec6"); m.material = mm; } }); Mu.add(mig);
    for (const [x, z] of [[-10.5, -4.5], [-11.6, -3.4], [-9.4, -5.6]] as [number, number][]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.4, 8).translate(0, 0.7, 0), steel); st.position.set(x, 0, z); Mu.add(st); }
    const ms = NI(missile()) as THREE.Group; ms.scale.setScalar(0.9); ms.position.set(10.5, 2.0, -4.5); ms.rotation.set(-0.95, -0.4, 0); ["flame", "glow"].forEach((n) => { const o = ms.getObjectByName(n); if (o) o.visible = false; }); Mu.add(ms);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 5).translate(0, 0, 0), phong("#5a6448", 20)); rail.position.set(10.5, 1.5, -4.2); rail.rotation.set(-0.95 + Math.PI / 2 - Math.PI / 2, -0.4, 0); Mu.add(rail);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 2.4).translate(0, 0.3, 0), phong("#5a6448", 20)); base.position.set(10.5, 0, -4.5); Mu.add(base);
    // a glass display case: the pilot's helmet and a piece of the canopy frame
    const cx = -4.8, cz = 4.6; const caseB = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.9).translate(0, 0.45, 0), phong("#e9e5dc", 20)); caseB.position.set(cx, 0, cz); Mu.add(caseB);
    const glassC = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.9).translate(0, 1.25, 0), new THREE.MeshPhongMaterial({ color: "#d8ecff", transparent: true, opacity: 0.18, specular: "#ffffff", shininess: 120, depthWrite: false })); glassC.position.set(cx, 0, cz); NI(glassC); Mu.add(glassC);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14, 0, TAU, 0, Math.PI * 0.62), phong("#5a6270", 70, "#cccccc")); helm.position.set(cx - 0.3, 1.02, cz); Mu.add(helm);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 10, -0.9, 1.8, 0.9, 0.6), phong("#e0b040", 120, "#ffffff")); visor.position.copy(helm.position); Mu.add(visor);
    const frag = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.35), phong("#2a2d35", 40)); frag.position.set(cx + 0.3, 0.98, cz); frag.rotation.set(0.2, 0.5, 0.1); Mu.add(frag);
    // freestanding exhibit boards with photos and text
    const boardT = (k: number) => ctex("museumBoard" + k, 512, 640, (g2, rr) => {
      g2.fillStyle = "#f4f1ea"; g2.fillRect(0, 0, 512, 640); g2.fillStyle = "#1d2230"; g2.fillRect(0, 0, 512, 70);
      txt(g2, k ? "27 MARCH 1999" : "OPERATION ALLIED FORCE", 256, 46, 30, "#ffffff", { w: 800 });
      const gr = g2.createLinearGradient(0, 90, 0, 330); gr.addColorStop(0, k ? "#0c1630" : "#5a6a7a"); gr.addColorStop(1, k ? "#2a3a60" : "#9aa8b4"); g2.fillStyle = gr; g2.fillRect(30, 90, 452, 240);
      if (k) { g2.fillStyle = "#ffb050"; g2.beginPath(); g2.arc(300, 180, 22, 0, TAU); g2.fill(); g2.strokeStyle = "rgba(255,255,255,0.6)"; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(120, 320); g2.quadraticCurveTo(220, 260, 290, 190); g2.stroke(); }
      else { g2.fillStyle = "#2a2e36"; g2.beginPath(); g2.moveTo(150, 220); g2.lineTo(360, 200); g2.lineTo(250, 240); g2.closePath(); g2.fill(); }
      for (let ln = 0; ln < 9; ln++) { g2.fillStyle = "rgba(40,44,52,0.55)"; g2.fillRect(34, 360 + ln * 26, 300 + rr() * 140, 9); }
      if (k) txt(g2, "subscribe · TheGeocist", 256, 618, 16, "rgba(80,84,92,0.5)", { w: 600 });
    });
    for (const [x, z, ry, k] of [[-7.2, 1.0, 0.55, 0], [7.4, 0.6, -0.5, 1]] as [number, number, number, number][]) {
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.0), new THREE.MeshBasicMaterial({ map: boardT(k), color: new THREE.Color(0.95, 0.95, 0.95) })); bd.position.set(x, 1.6, z); bd.rotation.y = ry; NI(bd); Mu.add(bd);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.1, 0.06), phong("#2a2e36", 30)); back.position.set(x - Math.sin(ry) * 0.04, 1.6, z - Math.cos(ry) * 0.04); back.rotation.y = ry; Mu.add(back);
      for (const sx of [-0.7, 0.7]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8).translate(0, 0.3, 0), steel); leg.position.set(x + Math.cos(ry) * sx, 0, z - Math.sin(ry) * sx); Mu.add(leg); }
    }
    // benches, a potted plant, the channel banner hung from the trusses on cables
    for (const [x, z] of [[-6.5, 8.5], [6.5, 8.8]] as [number, number][]) { const bn = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.6).translate(0, 0.45, 0), phong("#7a5a3a", 40)); bn.position.set(x, 0, z); Mu.add(bn); for (const s2 of [-0.9, 0.9]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.5).translate(0, 0.22, 0), steel); lg.position.set(x + s2, 0, z); Mu.add(lg); } }
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.6, 16).translate(0, 0.3, 0), phong("#e8e4dc", 30)); pot.position.set(-13.5, 0, 3); Mu.add(pot);
    const plant = new THREE.Mesh(crowns[2].clone().scale(0.3, 0.3, 0.3), col("#4f8a3a")); plant.position.set(-13.5, -0.6, 3); Mu.add(plant);
    const gs = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.31), new THREE.MeshBasicMaterial({ map: geoSign() })); gs.position.set(0, 6.2, -6.5); NI(gs); Mu.add(gs);
    for (const sx of [-1.8, 1.8]) { const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 3.4, 4).translate(0, 1.7, 0), steel); cab.position.set(sx, 6.85, -6.5); Mu.add(cab); }
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: plaqueTex() })); plaque.position.set(3.4, 1.0, 3.6); plaque.rotation.set(-0.5, -0.3, 0); plaque.layers.set(NOINK); Mu.add(plaque);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8).translate(0, 0.45, 0), phong("#9aa3ad", 60)); stand.position.set(3.4, 0, 3.8); Mu.add(stand);
  }
  void signTex; void canvas;
  return { jet, wreck, f16s, missiles, trails, trailPos, fire, boom: blast, life, heli, chute, seat, seatSmoke, canopy, crash, wash, p18, scope, scopeMats, waves, routes, launcherYaw, convoy };
};
export { signTex };
