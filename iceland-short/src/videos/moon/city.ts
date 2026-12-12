// Johannesburg round Soccer City (stadium-group coordinates, metres): a 60 m street grid painted on the ground, block
// after block of buildings (glass and concrete towers in a CBD cluster, offices, brick flats, Soweto-style township
// houses with corrugated roofs), landmarks (a Hillbrow-style TV tower, a Ponte-style cylinder tower with a sign, a
// Carlton-style slab, the painted Orlando cooling towers), yellow mine dumps, two elevated motorways, minibus taxis and
// cars on the roads, jacaranda and street trees, car parks with rows of cars and buses, street stalls with umbrellas,
// flag poles, billboards, and fans in yellow and green streaming over the concourse.
// Everything is merged into static batches (one mesh per material) in the no-shadow batch passed in.
import * as THREE from "three";
import { Batch, V, lam, quad, tri } from "./build";
import { ctex, rng } from "./paint";
import { txt, BRANDS } from "./art2010";
import { Flag } from "./places";
import { FlagCode } from "./art";

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const BLOCK = 60, RH = 6; // block pitch; half road width (roads are centred on multiples of 60 m)
const col = (c: string) => lam("c" + c, () => ({ color: c }));
const M4 = (x: number, y: number, z: number, ry = 0, s: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(...s));

// ---------------------------------------------------------------- textures
/** one 60 m block: half a road on every edge (dashed centre line at the seam, zebra crossings), kerb + pavement, lot */
const groundTex = () => ctex("cityGround", 1024, 1024, (g, r) => {
  const px = 1024 / BLOCK, rd = RH * px, sw = 3.2 * px;
  g.fillStyle = "#4a4d55"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  // pavement and lot
  g.fillStyle = "#c4c0b4"; g.fillRect(rd, rd, 1024 - 2 * rd, 1024 - 2 * rd);
  g.strokeStyle = "rgba(90,85,75,0.35)"; g.lineWidth = 2;
  for (let k = rd; k <= 1024 - rd; k += 26) { g.beginPath(); g.moveTo(k, rd); g.lineTo(k, rd + sw); g.moveTo(k, 1024 - rd - sw); g.lineTo(k, 1024 - rd); g.moveTo(rd, k); g.lineTo(rd + sw, k); g.moveTo(1024 - rd - sw, k); g.lineTo(1024 - rd, k); g.stroke(); }
  g.fillStyle = "#e6e2d6"; g.fillRect(rd - 4, rd - 4, 1024 - 2 * rd + 8, 6); g.fillRect(rd - 4, 1024 - rd - 2, 1024 - 2 * rd + 8, 6);
  g.fillRect(rd - 4, rd - 4, 6, 1024 - 2 * rd + 8); g.fillRect(1024 - rd - 2, rd - 4, 6, 1024 - 2 * rd + 8);
  const l0 = rd + sw;
  g.fillStyle = "#9a978a"; g.fillRect(l0, l0, 1024 - 2 * l0, 1024 - 2 * l0);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,150,80,0.35)" : "rgba(160,130,90,0.3)"; g.beginPath(); g.ellipse(l0 + r() * (1024 - 2 * l0), l0 + r() * (1024 - 2 * l0), 20 + r() * 60, 10 + r() * 40, r() * 3, 0, TAU); g.fill(); }
  // dashed centre lines on the seams, edge lines, zebra crossings near the corners
  g.fillStyle = "#f2f0e8";
  for (let k = rd; k < 1024 - rd; k += 48) { g.fillRect(k, 0, 26, 3); g.fillRect(k, 1021, 26, 3); g.fillRect(0, k, 3, 26); g.fillRect(1021, k, 3, 26); }
  g.fillStyle = "#e8c43a"; g.fillRect(rd + 2, 8, 1024 - 2 * rd - 4, 3); g.fillRect(rd + 2, 1013, 1024 - 2 * rd - 4, 3); g.fillRect(8, rd + 2, 3, 1024 - 2 * rd - 4); g.fillRect(1013, rd + 2, 3, 1024 - 2 * rd - 4);
  g.fillStyle = "#f2f0e8";
  for (const [x0, y0, horiz] of [[rd + 8, 0, 0], [1024 - rd - 40, 0, 0], [rd + 8, 1024 - rd, 0], [1024 - rd - 40, 1024 - rd, 0], [0, rd + 8, 1], [0, 1024 - rd - 40, 1], [1024 - rd, rd + 8, 1], [1024 - rd, 1024 - rd - 40, 1]] as const)
    for (let k = 4; k < rd; k += 14) { if (horiz) g.fillRect(x0 + k, y0, 8, 32); else g.fillRect(x0, y0 + k, 32, 8); }
});
const motorwayTex = () => ctex("motorway", 512, 512, (g, r) => {
  g.fillStyle = "#3d4048"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.08)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.fillStyle = "#f2f0e8"; for (const y of [128, 384]) for (let x = 0; x < 512; x += 64) g.fillRect(x, y - 3, 34, 6);
  g.fillStyle = "#e8c43a"; g.fillRect(0, 252, 512, 8); g.fillStyle = "#f2f0e8"; g.fillRect(0, 14, 512, 5); g.fillRect(0, 493, 512, 5);
});
type FacadeKind = "glass" | "glassDark" | "office" | "brick" | "plaster" | "house" | "ponte";
const FT: Record<FacadeKind, number> = { glass: 24, glassDark: 24, office: 24, brick: 16, plaster: 16, house: 8, ponte: 0 };
const facadeTex = (k: FacadeKind) => ctex("facade_" + k, 512, 512, (g, r) => {
  if (k === "glass" || k === "glassDark") { // curtain wall: 6 bays x 7 floors, reflections
    const dark = k === "glassDark";
    g.fillStyle = dark ? "#263244" : "#4f86b0"; g.fillRect(0, 0, 512, 512);
    for (let fl = 0; fl < 7; fl++) for (let bay = 0; bay < 6; bay++) {
      const x = bay * 85.3, y = fl * 73.1, lit = r();
      const gr = g.createLinearGradient(x, y, x + 85, y + 73);
      gr.addColorStop(0, dark ? "#3a4d6a" : "#8cc0e0"); gr.addColorStop(0.55, dark ? "#1e2a3c" : "#4a7fb0"); gr.addColorStop(1, dark ? "#2c3b54" : "#6aa2cc");
      g.fillStyle = gr; g.fillRect(x + 3, y + 3, 79, 67);
      if (lit < 0.12) { g.fillStyle = "rgba(255,236,180,0.55)"; g.fillRect(x + 3, y + 3, 79, 67); }
    }
    g.fillStyle = "rgba(255,255,255,0.18)"; for (let i = 0; i < 3; i++) { g.beginPath(); const x = 60 + i * 170; g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 40, 512); g.lineTo(x - 100, 512); g.fill(); }
    g.fillStyle = dark ? "#121820" : "#2d4560"; for (let fl = 0; fl <= 7; fl++) g.fillRect(0, fl * 73.1 - 3, 512, 6); for (let b = 0; b <= 6; b++) g.fillRect(b * 85.3 - 2, 0, 4, 512);
  } else if (k === "office") { // concrete with strip windows
    g.fillStyle = "#d9d0bf"; g.fillRect(0, 0, 512, 512);
    for (let fl = 0; fl < 7; fl++) {
      const y = fl * 73.1 + 18;
      g.fillStyle = "#2f4560"; g.fillRect(0, y, 512, 38);
      for (let x = 0; x < 512; x += 42) { g.fillStyle = r() < 0.15 ? "rgba(255,236,180,0.6)" : "rgba(140,180,220,0.25)"; g.fillRect(x + 3, y + 3, 36, 32); }
      g.fillStyle = "#b9ae99"; g.fillRect(0, y + 38, 512, 6);
    }
    for (let x = 0; x < 512; x += 42) { g.fillStyle = "#cfc5b1"; g.fillRect(x, 0, 3, 512); }
  } else if (k === "brick") { // flats: brick, white-framed windows, balconies
    g.fillStyle = "#a5583c"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(60,25,15,0.35)"; g.lineWidth = 2;
    for (let y = 0; y < 512; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); for (let x = (y / 12) % 2 ? 0 : 14; x < 512; x += 28) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 12); g.stroke(); } }
    for (let fl = 0; fl < 5; fl++) for (let bay = 0; bay < 4; bay++) {
      const x = bay * 128 + 30, y = fl * 102.4 + 22;
      g.fillStyle = "#f1ede4"; g.fillRect(x - 5, y - 5, 78, 62);
      g.fillStyle = r() < 0.15 ? "#f3dc9c" : "#2b3a52"; g.fillRect(x, y, 68, 52); g.fillStyle = "#f1ede4"; g.fillRect(x + 32, y, 4, 52);
      if (bay % 2 === 0) { g.fillStyle = "#e6e0d2"; g.fillRect(x - 12, y + 52, 92, 8); g.fillStyle = "#3a3f5c"; for (let k = 0; k < 92; k += 10) g.fillRect(x - 12 + k, y + 32, 3, 20); g.fillRect(x - 12, y + 30, 92, 3); }
      if (r() < 0.3) { g.fillStyle = ["#d23b3b", "#2f62c9", "#f2c230", "#2f8a4f"][Math.floor(r() * 4)]; g.fillRect(x + 6, y + 40, 18, 12); } // washing on the rail
    }
  } else if (k === "plaster") { // white plaster, blue windows, awnings
    g.fillStyle = "#ece6d8"; g.fillRect(0, 0, 512, 512);
    for (let fl = 0; fl < 5; fl++) for (let bay = 0; bay < 4; bay++) {
      const x = bay * 128 + 34, y = fl * 102.4 + 26;
      g.fillStyle = "#c9bfa9"; g.fillRect(x - 4, y + 50, 68, 6);
      g.fillStyle = r() < 0.15 ? "#f3dc9c" : "#4f7fae"; g.fillRect(x, y, 60, 50); g.fillStyle = "#ece6d8"; g.fillRect(x + 28, y, 4, 50); g.fillRect(x, y + 22, 60, 3);
    }
    g.fillStyle = "rgba(150,130,100,0.15)"; for (let i = 0; i < 6; i++) g.fillRect(r() * 512, 0, 4, 512);
  } else if (k === "house") { // one township house front, light wall (tinted by the material colour): door + two windows
    g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "rgba(0,0,0,0.06)"; for (let i = 0; i < 400; i++) g.fillRect(r() * 512, r() * 512, 3, 3);
    g.fillStyle = "#6a4a32"; g.fillRect(96, 160, 90, 190); g.fillStyle = "#e8c45a"; g.fillRect(168, 260, 8, 8); // door
    for (const x of [260, 380]) { g.fillStyle = "#ffffff"; g.fillRect(x - 6, 170, 92, 82); g.fillStyle = "#33465e"; g.fillRect(x, 176, 80, 70); g.fillStyle = "#ffffff"; g.fillRect(x + 38, 176, 4, 70); }
    g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 340, 512, 172); // plinth
  } else { // ponte: 54 floors of windows round the cylinder (texture wraps once)
    g.fillStyle = "#b7ada0"; g.fillRect(0, 0, 512, 512);
    for (let fl = 0; fl < 54; fl++) for (let x = 0; x < 512; x += 8) { g.fillStyle = r() < 0.12 ? "#f3dc9c" : r() < 0.5 ? "#3b4a60" : "#4d5c72"; g.fillRect(x + 1, fl * 9.48 + 2, 6, 5); }
  }
});
const roofTex = (k: string, base: string, corr: boolean) => ctex("cityRoof" + k, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  if (corr) { for (let x = 0; x < 256; x += 8) { g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x, 0, 3, 256); g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(x + 4, 0, 2, 256); } if (r() < 2) { g.fillStyle = "rgba(120,60,30,0.25)"; for (let i = 0; i < 6; i++) g.fillRect(r() * 256, r() * 256, 30, 14); } }
  else { for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"; g.fillRect(r() * 256, r() * 256, 2, 2); } g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 4; g.strokeRect(4, 4, 248, 248); }
});
const billboardTex = (i: number) => ctex("billboard" + i, 1024, 384, (g) => {
  const b = BRANDS[i % BRANDS.length];
  g.save(); g.scale(1024 / b.w, 1.5); b.draw(g, 0, b.w, 256); g.restore();
  g.strokeStyle = "#f4f1ea"; g.lineWidth = 16; g.strokeRect(8, 8, 1008, 368);
});
const ponteSign = () => ctex("ponteSign", 2048, 256, (g) => {
  g.fillStyle = "#f07a1a"; g.fillRect(0, 0, 2048, 256);
  for (let k = 0; k < 2; k++) { txt(g, "SAVANNA MOBILE", 512 + k * 1024, 132, 150, "#ffffff"); }
});
const orlandoTex = (k: number) => ctex("orlando" + k, 1024, 512, (g, r) => { // painted cooling tower: bold murals
  const pal = k ? ["#e23d3d", "#f5c518", "#2f62c9", "#1f9a52", "#f07a1a", "#ffffff"] : ["#1f9a52", "#f5c518", "#e23d3d", "#7b5ac9", "#1fb5b5", "#ffffff"];
  g.fillStyle = pal[0]; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i++) { g.fillStyle = pal[1 + (i % 5)]; g.beginPath(); g.ellipse(r() * 1024, r() * 512, 40 + r() * 120, 30 + r() * 90, r() * 3, 0, TAU); g.fill(); }
  g.fillStyle = "#16161c"; g.fillRect(0, 360, 1024, 26);
  txt(g, k ? "SOWETO" : "ORLANDO", 256, 220, 120, "#ffffff", { ol: 14 }); txt(g, k ? "SOWETO" : "ORLANDO", 768, 220, 120, "#ffffff", { ol: 14 });
});
const stallTex = () => ctex("stallAwning", 256, 256, (g) => { for (let x = 0; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? "#f5c518" : "#1f9a52"; g.fillRect(x, 0, 32, 256); } });

// ---------------------------------------------------------------- geometry helpers
/** four walls of an axis box, facade tiled every T metres (u0 jitters where the window grid starts) */
const walls = (b: Batch, m: THREE.Material, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, T: number, u0 = 0) => {
  const w = x1 - x0, d = z1 - z0, h = y1 - y0, v = h / T;
  b.add(quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), u0 + w / T, v, u0, 0), m);
  b.add(quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), u0 + w / T, v, u0, 0), m);
  b.add(quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), u0 + d / T, v, u0, 0), m);
  b.add(quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), u0 + d / T, v, u0, 0), m);
};
const top = (b: Batch, m: THREE.Material, x0: number, z0: number, x1: number, z1: number, y: number, t = 8) =>
  b.add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / t, (z1 - z0) / t), m);
const box = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
  walls(b, m, x0, z0, x1, z1, y0, y1, 1e6); top(b, m, x0, z0, x1, z1, y1, 1e6);
};
/** a gabled township house, ridge along x (rot swaps to a ridge along z) */
const house = (b: Batch, wall: THREE.Material, roof: THREE.Material, cx: number, cz: number, w: number, d: number, h: number, alongZ: boolean) => {
  const [hw, hd] = alongZ ? [d / 2, w / 2] : [w / 2, d / 2];
  const x0 = cx - hw, x1 = cx + hw, z0 = cz - hd, z1 = cz + hd, rh = 1.1, o = 0.35;
  walls(b, wall, x0, z0, x1, z1, 0, h, FT.house, 0);
  if (!alongZ) {
    const zm = cz;
    b.add(quad(V(x0 - o, h, z1 + o), V(x1 + o, h, z1 + o), V(x1 + o, h + rh, zm), V(x0 - o, h + rh, zm), (x1 - x0) / 3, 1), roof);
    b.add(quad(V(x1 + o, h, z0 - o), V(x0 - o, h, z0 - o), V(x0 - o, h + rh, zm), V(x1 + o, h + rh, zm), (x1 - x0) / 3, 1), roof);
    b.add(tri(V(x0, h, z0), V(x0, h, z1), V(x0, h + rh, zm)), wall); b.add(tri(V(x1, h, z1), V(x1, h, z0), V(x1, h + rh, zm)), wall);
  } else {
    const xm = cx;
    b.add(quad(V(x1 + o, h, z1 + o), V(x1 + o, h, z0 - o), V(xm, h + rh, z0 - o), V(xm, h + rh, z1 + o), (z1 - z0) / 3, 1), roof);
    b.add(quad(V(x0 - o, h, z0 - o), V(x0 - o, h, z1 + o), V(xm, h + rh, z1 + o), V(xm, h + rh, z0 - o), (z1 - z0) / 3, 1), roof);
    b.add(tri(V(x0, h, z1), V(x1, h, z1), V(xm, h + rh, z1)), wall); b.add(tri(V(x1, h, z0), V(x0, h, z0), V(xm, h + rh, z0)), wall);
  }
};
const CAR_COLS = ["#f4f1ea", "#f4f1ea", "#c9ced6", "#2a2d35", "#d23b3b", "#2f62c9", "#9aa3ad", "#1f6a4a", "#f2c230", "#7a2a2a"];
/** a car (or a white minibus taxi) centred at x,z heading along x (ry rotates) */
const car = (b: Batch, x: number, z: number, ry: number, c: string, kind: "car" | "taxi" | "bus" = "car", y = 0) => {
  const m = M4(x, y, z, ry);
  const L = kind === "bus" ? 12 : kind === "taxi" ? 5.2 : 4.3, W = kind === "bus" ? 2.6 : kind === "taxi" ? 2.0 : 1.8;
  const H = kind === "bus" ? 3.3 : kind === "taxi" ? 2.1 : 0.85;
  const body = new THREE.BoxGeometry(L, H, W).translate(0, H / 2 + 0.25, 0);
  b.add(body, col(c), m);
  const glass = col("#2a3444");
  if (kind === "car") b.add(new THREE.BoxGeometry(L * 0.5, 0.62, W * 0.88).translate(-0.15, H + 0.25 + 0.31, 0), glass, m);
  else b.add(new THREE.BoxGeometry(L * 0.86, H * 0.34, W * 1.02).translate(kind === "taxi" ? -0.1 : 0, H * 0.72 + 0.25, 0), glass, m);
  if (kind === "taxi") b.add(new THREE.BoxGeometry(L * 0.9, 0.18, W * 1.03).translate(0, H * 0.42 + 0.25, 0), col("#d23b3b"), m); // taxi stripe
  if (kind === "bus") b.add(new THREE.BoxGeometry(L * 1.01, 0.4, W * 1.03).translate(0, H * 0.4 + 0.25, 0), col("#f5c518"), m);
  b.add(new THREE.BoxGeometry(L * 0.7, 0.5, W * 1.04).translate(0, 0.3, 0), col("#16161c"), m); // wheels band
};
const tree = (b: Batch, x: number, z: number, s: number, jac: boolean, r: () => number) => {
  b.add(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 3.2 * s, 5).translate(0, 1.6 * s, 0), col("#6a4a32"), M4(x, 0, z));
  const c = jac ? ["#9b7fd1", "#8a6cc4", "#a98fe0"][Math.floor(r() * 3)] : ["#4f8a3c", "#5d9a44", "#46803a", "#6aa04a"][Math.floor(r() * 4)];
  b.add(new THREE.IcosahedronGeometry(2.6 * s, 0).scale(1, 0.75, 1).translate(0, 4.2 * s, 0), col(c), M4(x, 0, z, r() * 3));
};
const person = (b: Batch, x: number, z: number, c: string, r: () => number) => {
  const h = 1.6 + r() * 0.2;
  b.add(new THREE.CylinderGeometry(0.22, 0.26, h * 0.62, 6).translate(0, h * 0.31, 0), col(c), M4(x, 0, z));
  b.add(new THREE.IcosahedronGeometry(0.17, 0).translate(0, h * 0.62 + 0.17, 0), col(["#6b4430", "#8a5a3c", "#4a2e20", "#c08a64", "#e8c0a0"][Math.floor(r() * 5)]), M4(x, 0, z));
  if (r() < 0.35) b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 8).translate(0, h * 0.62 + 0.32, 0), col(["#f5c518", "#1f9a52", "#e23d3d"][Math.floor(r() * 3)]), M4(x, 0, z)); // makarapa
};

// ---------------------------------------------------------------- the city
export type CityOpts = { asphalt: [number, number]; ring: [number, number] };
export const buildCity = (G: THREE.Group, b: Batch, flags: Flag[], o: CityOpts) => {
  const r = rng(2010), R = 1200;
  const [ax, az] = o.asphalt;
  // ground: the street grid (asphalt car park round the stadium is drawn over it by the caller)
  const gt = groundTex(); gt.anisotropy = 16;
  const gm = lam("cityGroundM", () => ({ map: gt }));
  // (a frame round the car park, not one big sheet: from the aerial shots a sheet under the pitch z-fights with it)
  const gq = (x0: number, x1: number, z0: number, z1: number) =>
    b.add(quad(V(x0, -0.06, z1), V(x1, -0.06, z1), V(x1, -0.06, z0), V(x0, -0.06, z0), (x1 + 1320) / BLOCK, (1320 - z0) / BLOCK, (x0 + 1320) / BLOCK, (1320 - z1) / BLOCK), gm);
  gq(-1320, 1320, az, 1320); gq(-1320, 1320, -1320, -az); gq(-1320, -ax, -az, az); gq(ax, 1320, -az, az);

  const fac = (k: FacadeKind) => lam("facadeM_" + k, () => ({ map: facadeTex(k) }));
  const roofFlat = lam("cityRoofFlat", () => ({ map: roofTex("flat", "#8d8f94", false) }));
  const roofCols = ["#b5452e", "#3f6fa8", "#5a8a4a", "#8a5a3c", "#9aa3ad", "#c96a2a"];
  const roofCorr = roofCols.map((c, i) => lam("cityRoofCorr" + i, () => ({ map: roofTex("corr" + i, c, true) })));
  const houseCols = ["#f4e3b8", "#cfe3f2", "#f2c9b8", "#d8ecc8", "#f4f1ea", "#f0d58a", "#e3c6e8"];
  const houseWalls = houseCols.map((c, i) => lam("houseWall" + i, () => ({ map: facadeTex("house"), color: c })));
  const rooftopM = col("#6d7178"), tankM = col("#c9ced6");

  // reserved areas: landmarks, mine dumps, motorways
  const CBD = { x: -560, z: -700 };
  const DUMPS: [number, number, number, number, number][] = [[560, -540, 150, 105, 42], [-470, 380, 125, 85, 34], [760, 330, 110, 80, 30], [-900, -60, 120, 85, 36]];
  const LAND: [number, number, number][] = [[-470, -640, 22], [-650, -560, 40], [-560, -790, 30], [880, -760, 70]];
  const MW = { z: -300, x: 360 };
  const blocked = (x: number, z: number, pad: number) => {
    if (Math.abs(x) < ax + 10 + pad && Math.abs(z) < az + 10 + pad) return true;
    for (const [dx, dz, r0] of DUMPS) if (Math.hypot(x - dx, z - dz) < r0 + 8 + pad) return true;
    for (const [lx, lz, lr] of LAND) if (Math.hypot(x - lx, z - lz) < lr + pad) return true;
    return false;
  };
  const township = (x: number, z: number) => (x < -230 && z > 120) || (x > 420 && z > -120) || (x > 160 && z > 640);

  // ---- blocks
  for (let i = -20; i < 20; i++) for (let j = -20; j < 20; j++) {
    const lx0 = i * BLOCK + RH + 3.4, lz0 = j * BLOCK + RH + 3.4, lw = BLOCK - 2 * (RH + 3.4);
    const cx = lx0 + lw / 2, cz = lz0 + lw / 2, d = Math.hypot(cx, cz);
    if (d > R || blocked(cx, cz, lw / 2)) continue;
    const dc = Math.hypot(cx - CBD.x, cz - CBD.z), roll = r();
    if (dc < 330) { // CBD towers
      const tall = 55 + 170 * Math.exp(-dc / 170) * (0.55 + 0.6 * r());
      const two = r() < 0.45;
      const cells = two ? [[lx0, lz0, lx0 + lw * 0.46, lz0 + lw], [lx0 + lw * 0.54, lz0, lx0 + lw, lz0 + lw]] : [[lx0 + 3, lz0 + 3, lx0 + lw - 3, lz0 + lw - 3]];
      for (const [x0, z0, x1, z1] of cells) {
        const h = two ? tall * (0.5 + 0.5 * r()) : tall, k: FacadeKind = (["glass", "glassDark", "office", "glass"] as FacadeKind[])[Math.floor(r() * 4)];
        walls(b, fac(k), x0, z0, x1, z1, 0, h, FT[k], Math.floor(r() * 6) / 6);
        top(b, roofFlat, x0, z0, x1, z1, h);
        if (h > 90 && r() < 0.6) { // setback crown
          const ix = (x1 - x0) * 0.2, iz = (z1 - z0) * 0.2, h2 = h + 8 + r() * 18;
          walls(b, fac(k), x0 + ix, z0 + iz, x1 - ix, z1 - iz, h, h2, FT[k]); top(b, roofFlat, x0 + ix, z0 + iz, x1 - ix, z1 - iz, h2);
          if (r() < 0.5) b.add(new THREE.CylinderGeometry(0.4, 0.6, 18, 6).translate(0, h2 + 9, 0), col("#d23b3b"), M4((x0 + x1) / 2, 0, (z0 + z1) / 2));
        } else box(b, rooftopM, x0 + 3, h, z0 + 3, x0 + 9, h + 4, z0 + 8);
      }
      continue;
    }
    if (township(cx, cz)) { // township: 4 x 4 houses, a few trees, washing lines
      if (roll < 0.06) { for (let k = 0; k < 6; k++) tree(b, lx0 + r() * lw, lz0 + r() * lw, 0.9 + r() * 0.4, r() < 0.3, r); continue; }
      for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) {
        if (r() < 0.12) continue;
        const hx = lx0 + (a + 0.5) * (lw / 4) + (r() - 0.5) * 1.2, hz = lz0 + (c + 0.5) * (lw / 4) + (r() - 0.5) * 1.2;
        house(b, houseWalls[Math.floor(r() * houseWalls.length)], roofCorr[Math.floor(r() * roofCorr.length)], hx, hz, 6.2 + r() * 1.6, 5 + r() * 1.4, 2.7 + r() * 0.4, r() < 0.5);
      }
      if (d < 900 && r() < 0.5) tree(b, lx0 + r() * lw, lz0 + r() * lw, 0.8 + r() * 0.4, r() < 0.25, r);
      continue;
    }
    if (roll < 0.07 && d < 1000) { // park with trees
      b.add(quad(V(lx0, 0.02, lz0 + lw), V(lx0 + lw, 0.02, lz0 + lw), V(lx0 + lw, 0.02, lz0), V(lx0, 0.02, lz0), 4, 4), col("#6aa04a"));
      for (let k = 0; k < 14; k++) tree(b, lx0 + 3 + r() * (lw - 6), lz0 + 3 + r() * (lw - 6), 0.9 + r() * 0.6, r() < 0.4, r);
      continue;
    }
    if (roll < 0.13 && d < 1000) { // car park
      for (let a = 0; a < 5; a++) for (let c = 0; c < 14; c++) if (r() < 0.65) car(b, lx0 + 4 + a * 8.4, lz0 + 1.5 + c * 2.9, Math.PI / 2, CAR_COLS[Math.floor(r() * CAR_COLS.length)]);
      continue;
    }
    // mid-rise: 2 x 2 cells, taller toward the CBD
    const boost = 1 + 2.2 * Math.exp(-dc / 420);
    for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) {
      if (r() < 0.12) continue;
      const cw = lw / 2, fx = 11 + r() * (cw - 13), fz = 11 + r() * (cw - 13);
      const x0 = lx0 + a * cw + (cw - fx) * (a ? 0.15 : 0.85), z0 = lz0 + c * cw + (cw - fz) * (c ? 0.15 : 0.85);
      const h = Math.min(70, (5 + r() * r() * 24) * boost), k: FacadeKind = (["brick", "plaster", "office", "plaster", "brick", "glass"] as FacadeKind[])[Math.floor(r() * 6)];
      walls(b, fac(k), x0, z0, x0 + fx, z0 + fz, 0, h, FT[k], Math.floor(r() * 4) / 4);
      top(b, roofFlat, x0, z0, x0 + fx, z0 + fz, h);
      if (r() < 0.6) box(b, rooftopM, x0 + 1.5, h, z0 + 1.5, x0 + 4.5, h + 2.2, z0 + 3.8); // lift / AC housing
      if (r() < 0.5) b.add(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 10).translate(0, h + 1.9, 0), tankM, M4(x0 + fx - 2.2, 0, z0 + fz - 2.2)); // water tank
    }
    if (d < 1000) for (let k = 0; k < 4; k++) if (r() < 0.55) { // street trees on the pavement
      const s = r() * lw, e = Math.floor(r() * 4), off = -1.8;
      const [tx, tz] = e === 0 ? [lx0 + s, lz0 + off] : e === 1 ? [lx0 + s, lz0 + lw - off] : e === 2 ? [lx0 + off, lz0 + s] : [lx0 + lw - off, lz0 + s];
      tree(b, tx, tz, 0.8 + r() * 0.3, r() < 0.45, r);
    }
  }

  // ---- traffic on the street grid: cars, white minibus taxis, a few buses
  for (let k = 0; k < 1700; k++) {
    const alongX = r() < 0.5, line = Math.round((r() * 2 - 1) * 19) * BLOCK, s = (r() * 2 - 1) * R, lane = (r() < 0.5 ? -1 : 1) * 2.6;
    const x = alongX ? s : line + lane, z = alongX ? line + lane : s;
    if (Math.hypot(x, z) > R - 20 || blocked(x, z, -6)) continue;
    if (((s % BLOCK) + BLOCK) % BLOCK < 10 || ((s % BLOCK) + BLOCK) % BLOCK > 50) continue; // keep junctions clear
    const kr = r(), kind = kr < 0.3 ? "taxi" : kr < 0.34 ? "bus" : "car";
    car(b, x, z, (alongX ? 0 : Math.PI / 2) + (lane > 0 ? 0 : Math.PI), kind === "taxi" ? "#f4f1ea" : kind === "bus" ? "#2f62c9" : CAR_COLS[Math.floor(r() * CAR_COLS.length)], kind);
  }

  // ---- motorways on pillars (one along z = -300, a flyover along x = 360), with traffic
  const mwM = lam("motorwayM", () => ({ map: motorwayTex() })), conc = col("#d6d1c4"), concD = col("#a9a497");
  const motorway = (alongX: boolean, c: number, y: number, w: number) => {
    const L = R + 60;
    const [x0, x1, z0, z1] = alongX ? [-L, L, c - w / 2, c + w / 2] : [c - w / 2, c + w / 2, -L, L];
    b.add(alongX ? quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / 30, 1) : quad(V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), V(x0, y, z1), (z1 - z0) / 30, 1), mwM);
    walls(b, conc, x0, z0, x1, z1, y - 1.6, y, 1e6);
    b.add(quad(V(x0, y - 1.6, z0), V(x1, y - 1.6, z0), V(x1, y - 1.6, z1), V(x0, y - 1.6, z1)), concD);
    if (alongX) { box(b, conc, x0, y, z0, x1, y + 1.0, z0 + 0.4); box(b, conc, x0, y, z1 - 0.4, x1, y + 1.0, z1); box(b, conc, x0, y, c - 0.3, x1, y + 0.8, c + 0.3); }
    else { box(b, conc, x0, y, z0, x0 + 0.4, y + 1.0, z1); box(b, conc, x1 - 0.4, y, z0, x1, y + 1.0, z1); box(b, conc, c - 0.3, y, z0, c + 0.3, y + 0.8, z1); }
    for (let s = -L + 20; s < L; s += 36) { const [px, pz] = alongX ? [s, c] : [c, s]; box(b, concD, px - 1.4, 0, pz - 2.6, px + 1.4, y - 1.6, pz + 2.6); }
    for (let k = 0; k < 150; k++) {
      const s = (r() * 2 - 1) * L, lane = [-6.2, -2.6, 2.6, 6.2][Math.floor(r() * 4)];
      const [x, z] = alongX ? [s, c + lane] : [c + lane, s];
      const kr = r();
      car(b, x, z, (alongX ? 0 : Math.PI / 2) + (lane > 0 ? 0 : Math.PI), kr < 0.25 ? "#f4f1ea" : CAR_COLS[Math.floor(r() * CAR_COLS.length)], kr < 0.25 ? "taxi" : kr < 0.3 ? "bus" : "car", y);
    }
  };
  motorway(true, MW.z, 9, 18); motorway(false, MW.x, 16, 18);

  // ---- mine dumps: flat-topped yellow hills with terraces
  const dumpTex = ctex("mineDump", 512, 256, (g, rr) => {
    g.fillStyle = "#dcc275"; g.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 32) { g.fillStyle = "rgba(150,110,50,0.35)"; g.fillRect(0, y, 512, 5); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = rr() < 0.5 ? "rgba(255,250,220,0.15)" : "rgba(120,90,40,0.12)"; g.fillRect(rr() * 512, rr() * 256, 3, 2); }
  });
  for (const [x, z, r0, r1, h] of DUMPS) {
    const sideG = new THREE.CylinderGeometry(r1, r0, h, 48, 3, true).translate(0, h / 2, 0);
    const uv = sideG.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 1.5);
    b.add(sideG, lam("dumpSide", () => ({ map: dumpTex })), M4(x, 0, z));
    b.add(new THREE.CircleGeometry(r1, 48).rotateX(-Math.PI / 2).translate(0, h, 0), col("#e6d08a"), M4(x, 0, z));
    for (let k = 0; k < 10; k++) { const a = r() * TAU; tree(b, x + Math.cos(a) * (r1 * 0.8 * r()), z + Math.sin(a) * (r1 * 0.8 * r()), 0.7, false, r); }
  }

  // ---- landmarks
  { // TV tower (Hillbrow-style): tapered shaft, pod with dark windows, red and white mast
    const [x, , ] = LAND[0], z = LAND[0][1];
    b.add(new THREE.CylinderGeometry(6, 10, 190, 16).translate(0, 95, 0), col("#cfc9bc"), M4(x, 0, z));
    b.add(new THREE.CylinderGeometry(15, 13, 8, 24).translate(0, 182, 0), col("#cfc9bc"), M4(x, 0, z));
    b.add(new THREE.CylinderGeometry(15.3, 15.3, 7, 24, 1, true).translate(0, 192, 0), col("#2b3a52"), M4(x, 0, z));
    b.add(new THREE.CylinderGeometry(14, 15, 4, 24).translate(0, 197.5, 0), col("#cfc9bc"), M4(x, 0, z));
    for (let k = 0; k < 6; k++) b.add(new THREE.CylinderGeometry(1.6 - k * 0.2, 1.8 - k * 0.2, 12, 8).translate(0, 205 + k * 12, 0), col(k % 2 ? "#f4f1ea" : "#d23b3b"), M4(x, 0, z));
  }
  { // Ponte-style cylinder tower with the sign crown
    const [x, z] = [LAND[1][0], LAND[1][1]];
    const pg = new THREE.CylinderGeometry(32, 32, 170, 40, 1, true).translate(0, 85, 0);
    const uv = pg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i));
    b.add(pg, lam("ponteM", () => ({ map: facadeTex("ponte") })), M4(x, 0, z));
    b.add(new THREE.CircleGeometry(32, 40).rotateX(-Math.PI / 2).translate(0, 170, 0), roofFlat, M4(x, 0, z));
    const sg = new THREE.CylinderGeometry(32.6, 32.6, 14, 40, 1, true).translate(0, 182, 0);
    const suv = sg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < suv.count; i++) suv.setXY(i, suv.getX(i) * 2, suv.getY(i));
    b.add(sg, lam("ponteSignM", () => ({ map: ponteSign(), side: THREE.DoubleSide })), M4(x, 0, z));
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; box(b, rooftopM, x + Math.cos(a) * 31 - 0.4, 170, z + Math.sin(a) * 31 - 0.4, x + Math.cos(a) * 31 + 0.4, 176, z + Math.sin(a) * 31 + 0.4); }
  }
  { // Carlton-style slab, the city's tallest box
    const [x, z] = [LAND[2][0], LAND[2][1]];
    walls(b, fac("glassDark"), x - 22, z - 18, x + 22, z + 18, 0, 222, FT.glassDark); top(b, roofFlat, x - 22, z - 18, x + 22, z + 18, 222);
    box(b, rooftopM, x - 8, 222, z - 6, x + 8, 230, z + 6);
  }
  { // the two painted cooling towers (Orlando, Soweto)
    for (const k of [0, 1]) {
      const x = LAND[3][0] + (k ? 34 : -34), z = LAND[3][1];
      const pts: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const u = i / 16, y = u * 95; pts.push(new THREE.Vector2(18 + 9 * ((u - 0.68) / 0.68) ** 2 * (u < 0.68 ? 1 : 0.5), y)); }
      const lg = new THREE.LatheGeometry(pts, 40);
      b.add(lg, lam("orlandoM" + k, () => ({ map: orlandoTex(k), side: THREE.DoubleSide })), M4(x, 0, z));
    }
  }

  // ---- round the stadium: car-park rows, buses, taxis, stalls, flags, billboards, fans walking in
  const [ea, eb] = o.ring;
  for (let x = -ax + 6; x < ax - 4; x += 3.0) for (let z = -az + 8; z < az - 8; z += 9) {
    if ((x / (ea + 14)) ** 2 + (z / (eb + 14)) ** 2 < 1) continue;
    if (Math.abs(z) < 14 || Math.abs(x) < 10) continue; // the walkways to the gates stay open
    if (r() < 0.62) car(b, x, z, Math.PI / 2 + (r() < 0.5 ? 0 : Math.PI), CAR_COLS[Math.floor(r() * CAR_COLS.length)], r() < 0.12 ? "taxi" : "car");
  }
  for (let k = 0; k < 16; k++) car(b, -ax + 10 + k * 3.6, az - 4, Math.PI / 2, k % 3 ? "#f4f1ea" : "#2f62c9", k % 3 ? "taxi" : "bus"); // taxi rank
  for (let k = 0; k < 8; k++) car(b, ax - 8, -az + 20 + k * 14, 0, ["#2f62c9", "#f4f1ea", "#1f9a52"][k % 3], "bus");
  const awning = lam("stallAwningM", () => ({ map: stallTex(), side: THREE.DoubleSide }));
  const fanCols = ["#f5c518", "#f5c518", "#1f9a52", "#f5c518", "#1f9a52", "#e23d3d", "#2f62c9", "#f4f1ea", "#16161c"];
  for (const [gx, gz, dirx, dirz] of [[0, 1, 0, 1], [0, -1, 0, -1], [1, 0, 1, 0], [-1, 0, -1, 0]] as const) {
    // walkway from the gate: stalls either side, fans on it, flags along it
    const e0 = gx ? ea : eb, len = (gx ? ax : az) - e0 + 8;
    for (let s = 6; s < len; s += 7) {
      for (const side of [-1, 1]) {
        const px = gx ? gx * (e0 + s) : side * 9, pz = gz ? gz * (e0 + s) : side * 9;
        if (s % 14 < 7) { box(b, col("#e8e4da"), px - 1.4, 0, pz - 1.4, px + 1.4, 1.0, pz + 1.4); b.add(new THREE.ConeGeometry(2.6, 1.0, 8).translate(0, 2.9, 0), awning, M4(px, 0, pz)); b.add(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 4).translate(0, 1.2, 0), col("#9aa3ad"), M4(px, 0, pz)); }
        else flags.push(new Flag(G, b, (["RSA", "RSA", "RSA", "BRA", "ESP", "NED", "GER", "MEX"] as FlagCode[])[Math.floor(r() * 8)], px, pz, 7, 2.2, gx ? Math.PI / 2 : 0));
      }
    }
    for (let k = 0; k < 360; k++) {
      const s = r() * (len + 10), w = (r() * 2 - 1) * 6.5;
      const px = gx ? gx * (e0 + 2 + s) : w, pz = gz ? gz * (e0 + 2 + s) : w;
      person(b, px, pz, fanCols[Math.floor(r() * fanCols.length)], r);
    }
    void dirx; void dirz;
  }
  for (let k = 0; k < 700; k++) { // fans milling on the concourse ring
    const a = r() * TAU, rr = 1.03 + r() * 0.09;
    const px = Math.cos(a) * ea * rr, pz = Math.sin(a) * eb * rr;
    person(b, px, pz, fanCols[Math.floor(r() * fanCols.length)], r);
  }
  for (let k = 0; k < 10; k++) { // billboards on poles, facing out to the roads, printed both sides
    const a = (k / 10) * TAU + 0.31, px = Math.cos(a) * (ax + 4) * 1.02, pz = Math.sin(a) * (az + 4) * 1.02;
    const ry = -a + Math.PI / 2;
    for (const sx of [-4, 4]) b.add(new THREE.CylinderGeometry(0.35, 0.35, 11, 6).translate(sx, 5.5, 0), col("#5d6476"), M4(px, 0, pz, ry));
    b.add(new THREE.BoxGeometry(15, 5.6, 0.5).translate(0, 13.8, 0), col("#2a2d35"), M4(px, 0, pz, ry));
    const bm = lam("billboardM" + (k % BRANDS.length), () => ({ map: billboardTex(k) }));
    b.add(new THREE.PlaneGeometry(14.4, 5.2).translate(0, 13.8, 0.27), bm, M4(px, 0, pz, ry));
    b.add(new THREE.PlaneGeometry(14.4, 5.2).rotateY(Math.PI).translate(0, 13.8, -0.27), bm, M4(px, 0, pz, ry));
  }
  for (let k = 0; k < 90; k++) { // trees round the car park edge
    const a = r() * TAU, s = 1.0 + r() * 0.03;
    const px = Math.max(-ax - 4, Math.min(ax + 4, Math.cos(a) * ax * 1.6 * s)), pz = Math.max(-az - 4, Math.min(az + 4, Math.sin(a) * az * 1.6 * s));
    tree(b, px, pz, 1.0 + r() * 0.4, r() < 0.5, r);
  }
};
