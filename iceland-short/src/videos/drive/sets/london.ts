// London (dusk + one day shot): a terraced street with sash windows, chimneys, railings and shop fronts (LEFTLANE
// RENT-A-CAR with the white right-hand-drive hatch parked in its bay on the LEFT kerb), red phone box, pillar box,
// black cab, red double-decker on the left, lamp posts, bollards, trees in planters, a zebra crossing with Belisha
// beacons and LOOK RIGHT painted at both kerbs, double yellow lines, and a gothic clock tower closing the street.
// Street runs along z; traffic heading -z keeps to x<0, traffic heading +z keeps to x>0 (UK: keep LEFT).
// Shots: fly 0.00, walk 2.10, see 4.33, opens 5.12, climbs 9.42, crosswalk 16.22 (dusk), fortune 44.50 (day).
import * as THREE from "three";
import { SetModule, keys, fz, walk, kick, cl, ease, lerp, out3 } from "../core";
import type { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, roadTex, rep, tree, Batch, rbox, sticker, metal, lit, litMap, concreteTex, paveTex, brickTex, plasterTex, channelTex, mesh, TREE_COL, lumpy, rng, pick, asphaltTex, hills } from "../kit";
import { makeCar, openDoor, spinWheels, setLights, setIndicator, doubleDecker } from "../cars";
import * as LP from "./london_paint";

type Side = 1 | -1;
const FX = 9;                                   // facade line |x|
const OUT = (s: Side, out: number) => s * (FX - out);
const RY = (s: Side) => (s < 0 ? Math.PI / 2 : -Math.PI / 2);
const ZC = -40;                                 // zebra crossing centre
const HATCH: [number, number] = [-3.9, 0];      // the hire car's parked spot (left kerb, facing -z)
const FZ = -80;                                 // the day shot's works (traffic island)

const G = new Map<string, THREE.BufferGeometry>();
const bx = (w: number, h: number, d: number) => { const k = `b${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`; let g = G.get(k); if (!g) { g = new THREE.BoxGeometry(w, h, d); G.set(k, g); } return g; };
const pl = (w: number, h: number) => { const k = `p${w.toFixed(3)}|${h.toFixed(3)}`; let g = G.get(k); if (!g) { g = new THREE.PlaneGeometry(w, h); G.set(k, g); } return g; };
const cy = (rt: number, rb: number, h: number, n = 12) => { const k = `c${rt}|${rb}|${h}|${n}`; let g = G.get(k); if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, n); G.set(k, g); } return g; };
/** box with world-scaled UVs (s metres per texture tile) so one tiled material can be shared and batched */
const boxU = (w: number, h: number, d: number, s: number) => {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, (uv.getX(k) * dims[f][0]) / s, (uv.getY(k) * dims[f][1]) / s); }
  return g;
};
/** piecewise-linear path on absolute time: [[t, x, z], ...] */
const path = (t: number, p: [number, number, number][]): [number, number] => {
  if (t <= p[0][0]) return [p[0][1], p[0][2]];
  for (let i = 1; i < p.length; i++) if (t <= p[i][0]) { const k = (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return [lerp(p[i - 1][1], p[i][1], k), lerp(p[i - 1][2], p[i][2], k)]; }
  const l = p[p.length - 1]; return [l[1], l[2]];
};
const stride = (t: number) => (Math.floor(t / 0.18) % 2 ? "walk2" : "walk1");

type House = { s: Side; z0: number; W: number; fl: number; wall: number; shop?: string; door: string; seed: number };
type Car = THREE.Group;

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const bt = new Batch(), bn = new Batch();
  // ---------------- materials ----------------
  const trim = std("#f3efe6", 0.7), stoneM = std("#d9d2c2", 0.85), iron = std("#1b1b22", 0.45), brass = metal("#d8a84a", 0.3), dark = std("#24232a", 0.6);
  const WALLS = [
    stdMap(brickTex("#c69a62", "#e6dac4", "lnY")), stdMap(brickTex("#a8452e", "#dccdb8", "lnR")), stdMap(brickTex("#8a3a2c", "#d0c2ae", "lnD")),
    stdMap(plasterTex("#f4ead8", "lnC")), stdMap(plasterTex("#f6c4cf", "lnP")), stdMap(plasterTex("#c9ead6", "lnM")), stdMap(plasterTex("#c8dcf4", "lnB")), stdMap(plasterTex("#f8e3a0", "lnS")),
  ];
  const WSC = [1.8, 1.8, 1.8, 3, 3, 3, 3, 3];
  const RUST = ["#efe6d4", "#efe6d4", "#efe6d4", "#efe6d4", "#f8d4dc", "#d8f0e2", "#d8e6f8", "#fbecbc"].map((c) => stdMap(LP.rustTex(c)));
  const slate = new THREE.MeshStandardMaterial({ map: rep(LP.slateTex(), 0.5, 0.5), roughness: 0.75 });
  const winLit = [0, 1, 2].map((k) => litMap(LP.winTex(k), 1.0));
  const winDark = [3, 4].map((k) => new THREE.MeshStandardMaterial({ map: LP.winTex(k), roughness: 0.12, metalness: 0.35 }));
  const fanM = lit("#ffd890", 1.15), lantern = lit("#ffe2a6", 2.3), beaconOn = lit("#ffb020", 2.6), beaconOff = std("#b8741a", 0.4);
  const doorCols = ["#1f3f8a", "#b0182a", "#141418", "#1f6b45", "#f2c531", "#6a2a8a", "#2a8aa0"];
  const potM = std("#c0623a", 0.8), red = new THREE.MeshPhysicalMaterial({ color: "#d4141e", roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const goldM = new THREE.MeshStandardMaterial({ color: "#f0b828", roughness: 0.28, metalness: 0.75, emissive: new THREE.Color("#6a4a08"), emissiveIntensity: 0.35 });
  const dayLamps: { m: THREE.MeshBasicMaterial; dusk: THREE.Color; day: THREE.Color }[] = [];
  const dayable = (m: THREE.MeshBasicMaterial, dayCol: string) => { dayLamps.push({ m, dusk: m.color.clone(), day: new THREE.Color(dayCol) }); return m; };
  dayable(lantern, "#f4efe2"); winLit.forEach((m) => dayable(m, "#8f8a90")); dayable(fanM, "#bfb8a8");

  // ---------------- ground, road, pavements, kerbs ----------------
  flat(R, 700, 700, std("#8c8780", 0.95), 0, -0.02, -80);
  const ASPH = "#7a7b82";
  const rt = roadTex("lnC", [[0.5, 0.014, "#f4f4f0", 256, 256]], ASPH);
  const roadSeg = (z1: number, z2: number, lines = true) => { const L = z1 - z2, m = lines ? stdMap(rep(rt, 1, L / 24), { roughness: 0.9 }) : stdMap(rep(asphaltTex(ASPH), 2, L / 5), { roughness: 0.9 }); flat(R, 10, L, m, 0, 0.01, (z1 + z2) / 2); };
  roadSeg(45, ZC + 10); roadSeg(ZC + 10, ZC - 10, false); roadSeg(ZC - 10, -128);
  flat(R, 120, 13, stdMap(rep(asphaltTex(ASPH), 24, 2.6), { roughness: 0.9 }), 0, 0.012, -134.5);
  // zebra paint (transparent decal on the plain stretch)
  { const zm = new THREE.MeshStandardMaterial({ map: LP.texAniso(LP.zebraTex()), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }); flat(R, 10, 20, zm, 0, 0.02, ZC); }
  // the hire bay on the left kerb + the bus stop box on the left further down
  { const m = new THREE.MeshStandardMaterial({ map: LP.bayTex(), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); flat(R, 2.3, 9, m, -3.85, 0.02, 0); }
  { const m = new THREE.MeshStandardMaterial({ map: LP.busBayTex(), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); flat(R, 2.6, 14, m, -3.7, 0.02, -95); }
  // double yellow lines (skip the bay, the zig-zags and the bus stop)
  const yel = std("#f2c531", 0.6); const yl = (x: number, z1: number, z2: number) => { for (const dx of [0, 0.2]) bn.add(pl(0.1, z1 - z2), yel, x + dx * Math.sign(x) * -1, 0.018, (z1 + z2) / 2, 0, 0, -Math.PI / 2); };
  for (const s of [-1, 1] as Side[]) { const x = s * 4.62; const gaps: [number, number][] = s < 0 ? [[45, 4.6], [-4.6, ZC + 10.2], [ZC - 10.2, -87.8], [-102.2, -127]] : [[45, ZC + 10.2], [ZC - 10.2, -127]]; for (const [a, b] of gaps) yl(x, a, b); }
  // pavements + granite kerbs (both sides) and the far cross-street pavement
  const pave = stdMap(paveTex("#c4bfb5", 64, "ln")), kerbM = stdMap(concreteTex("#cdc9c0", "lnk"));
  for (const s of [-1, 1]) { bt.add(boxU(3.7, 0.15, 172, 4.8), pave, s * 7.15, 0.075, -42); bt.add(boxU(0.3, 0.17, 172, 0.9), kerbM, s * 5.15, 0.085, -42); }
  bt.add(boxU(120, 0.15, 5, 4.8), pave, 0, 0.075, -143.5);
  // gullies + manholes + puddles
  const grate = std("#2a2a30", 0.5), cover = metal("#6c6c72", 0.45);
  for (let z = 38; z > -126; z -= 13) for (const s of [-1, 1]) { bt.add(bx(0.42, 0.03, 0.62), grate, s * 4.72, 0.02, z); for (let k = -2; k <= 2; k++) bn.add(bx(0.36, 0.035, 0.03), dark, s * 4.72, 0.022, z + k * 0.11); }
  for (let z = 30; z > -126; z -= 37) { const c = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), cover, 1.3 * ((z % 2) ? 1 : -1), 0.02, z, R); c.userData.noInk = true; }
  const pud = new THREE.MeshStandardMaterial({ color: "#7c84a0", roughness: 0.04, metalness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 });
  for (const [x, z, w, d] of [[-4.2, 9, 1.6, 0.9], [3.4, -18, 1.2, 0.7], [-2.6, -58, 2.0, 1.0], [4.1, -31, 1.0, 0.6], [-4.5, -44.5, 1.1, 0.6]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), pud); p.scale.set(w, d, 1); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.022, z); p.userData.noInk = true; p.receiveShadow = true; R.add(p); }

  // ---------------- terraced houses ----------------
  const win = (s: Side, z: number, y: number, w: number, h: number, glass: THREE.Material, brick: boolean, flower = false, r = Math.random) => {
    const ry = RY(s);
    bn.add(pl(w - 0.12, h - 0.12), glass, OUT(s, 0.02), y, z, ry);
    bt.add(bx(w, 0.1, 0.13), trim, OUT(s, 0.05), y + h / 2 - 0.05, z, ry); bt.add(bx(w, 0.1, 0.13), trim, OUT(s, 0.05), y - h / 2 + 0.05, z, ry);
    bt.add(bx(0.1, h, 0.13), trim, OUT(s, 0.05), y, z - w / 2 + 0.05, ry); bt.add(bx(0.1, h, 0.13), trim, OUT(s, 0.05), y, z + w / 2 - 0.05, ry);
    bn.add(bx(w - 0.1, 0.07, 0.09), trim, OUT(s, 0.05), y, z, ry);
    bn.add(bx(0.045, h - 0.1, 0.06), trim, OUT(s, 0.04), y, z, ry);
    for (const f of [-0.25, 0.25]) bn.add(bx(w - 0.1, 0.04, 0.06), trim, OUT(s, 0.04), y + f * h, z, ry);
    bt.add(bx(w + 0.26, 0.1, 0.26), stoneM, OUT(s, 0.13), y - h / 2 - 0.05, z, ry);
    if (brick) { bt.add(bx(w + 0.3, 0.24, 0.07), stoneM, OUT(s, 0.035), y + h / 2 + 0.12, z, ry); bt.add(bx(0.22, 0.28, 0.09), stoneM, OUT(s, 0.045), y + h / 2 + 0.13, z, ry); }
    else { bt.add(bx(w + 0.36, 0.13, 0.22), trim, OUT(s, 0.11), y + h / 2 + 0.2, z, ry); bt.add(bx(w + 0.2, 0.08, 0.12), trim, OUT(s, 0.06), y + h / 2 + 0.1, z, ry); }
    if (flower) { bt.add(bx(w - 0.05, 0.24, 0.26), std(pick(r, ["#2f5a3a", "#8a3a2c", "#1f3f8a"]), 0.7), OUT(s, 0.25), y - h / 2 + 0.07, z, ry);
      for (let i = 0; i < 4; i++) { const zz = z - w / 2 + 0.18 + i * ((w - 0.36) / 3); bt.add(lumpy(0.16, i + z, 2), std(TREE_COL.broad[i % 3], 0.95), OUT(s, 0.26), y - h / 2 + 0.25, zz);
        for (let k = 0; k < 2; k++) bn.add(new THREE.IcosahedronGeometry(0.055, 0), std(pick(r, ["#ff4f7a", "#ffd23a", "#ff7a2a", "#ffffff", "#c84ad8"]), 0.6), OUT(s, 0.36 + r() * 0.08), y - h / 2 + 0.3 + r() * 0.1, zz + (r() - 0.5) * 0.2); } }
  };
  const railing = (s: Side, z1: number, z2: number, out: number, wall = true) => {
    const L = Math.abs(z2 - z1), zc = (z1 + z2) / 2, ry = RY(s); if (L < 0.3) return;
    if (wall) bt.add(bx(L, 0.32, 0.26), stoneM, OUT(s, out), 0.15 + 0.16, zc, ry);
    const y0 = wall ? 0.47 : 0.15; bn.add(bx(L, 0.045, 0.05), iron, OUT(s, out), y0 + 0.92, zc, ry); bn.add(bx(L, 0.04, 0.045), iron, OUT(s, out), y0 + 0.12, zc, ry);
    for (let z = Math.min(z1, z2) + 0.07; z < Math.max(z1, z2); z += 0.14) { bn.add(bx(0.028, 0.98, 0.028), iron, OUT(s, out), y0 + 0.49, z, ry); bn.add(new THREE.ConeGeometry(0.035, 0.1, 4), iron, OUT(s, out), y0 + 1.02, z); }
  };
  const shopFront = (h: House, ry: number, GF: number) => {
    const { s, z0, W } = h, kind = h.shop!, zc = z0 + W / 2;
    const C: Record<string, [string, string, string, string, string, boolean]> = {
      rent: ["#0f7d6b", "LEFTLANE", "RENT-A-CAR  ·  CAR HIRE", "#0f7d6b", "#ffffff", false], maps: ["#1d4fa8", "TheGeocist", "MAPS · GLOBES · ATLASES", "#1d4fa8", "#ffffff", false],
      cafe: ["#e86a8a", "Café Drizzle", "TEA · CAKES · TOASTIES", "#fff4f0", "#b0304a", true], pub: ["#1f4a32", "The Crown & Kettle", "FREE HOUSE · EST. 1888", "#1f4a32", "#e8c25a", true],
      news: ["#d8262e", "NEWS & SWEETS", "LOTTERY · TOP-UPS · MILK", "#d8262e", "#ffffff", false], bake: ["#7a4a2a", "Bramble Bakery", "FRESH BREAD DAILY", "#f6e6c8", "#7a4a2a", true],
      chip: ["#1d5fbf", "THE CODFATHER", "FISH & CHIPS", "#1d5fbf", "#ffe14a", false],
    };
    const [col, name, sub, fbg, ffg, serif] = C[kind] ?? C.news; const cm = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.35, clearcoat: 0.6 });
    bt.add(bx(0.34, GF, 0.26), cm, OUT(s, 0.13), GF / 2, z0 + 0.17, ry); bt.add(bx(0.34, GF, 0.26), cm, OUT(s, 0.13), GF / 2, z0 + W - 0.17, ry);
    bt.add(bx(W - 0.1, 0.82, 0.3), cm, OUT(s, 0.15), GF - 0.45, zc, ry); bt.add(bx(W + 0.06, 0.16, 0.44), cm, OUT(s, 0.22), GF - 0.0, zc, ry);
    panel(R, W - 0.6, 0.64, litMap(LP.fasciaTex(kind, name, sub, fbg, ffg, serif, kind === "pub" ? "#e8c25a" : ""), 0.95), OUT(s, 0.305), GF - 0.45, zc, ry);
    const dz = s < 0 ? z0 + W - 0.95 : z0 + 0.95, wz1 = s < 0 ? z0 + 0.34 : z0 + 1.55, wz2 = s < 0 ? z0 + W - 1.55 : z0 + W - 0.34, ww = wz2 - wz1, wc = (wz1 + wz2) / 2;
    bt.add(bx(ww, 0.55, 0.16), cm, OUT(s, 0.08), 0.15 + 0.275, wc, ry);
    const shopGlass = litMap(LP.shopTex(kind), 0.92); dayable(shopGlass, "#d8d2c8");
    panel(R, ww, 2.2, shopGlass, OUT(s, 0.03), 0.7 + 1.1, wc, ry);
    for (const k of [0, 1, 2, 3]) bt.add(bx(0.08, 2.25, 0.12), cm, OUT(s, 0.06), 1.8, wz1 + (k / 3) * ww, ry);
    bt.add(bx(ww, 0.08, 0.14), cm, OUT(s, 0.07), 2.92, wc, ry);
    panel(R, 0.95, 2.35, litMap(LP.winTex(2), 0.9), OUT(s, 0.012), 0.15 + 1.2, dz, ry); bt.add(bx(1.2, 0.12, 0.2), cm, OUT(s, 0.05), 2.62, dz, ry);
    bt.add(bx(0.06, 0.7, 0.06), brass, OUT(s, 0.05), 1.3, dz + (s < 0 ? -0.3 : 0.3), ry);
    if (kind === "cafe") { const aw = new THREE.Group(); aw.position.set(OUT(s, 0.0), 3.15, wc); aw.rotation.order = "YXZ"; aw.rotation.set(0.42, ry, 0); R.add(aw);
      mesh(new THREE.BoxGeometry(ww + 0.2, 0.05, 1.6), new THREE.MeshStandardMaterial({ map: rep(LP.stripeTex("#e86a8a", "#ffffff"), (ww + 0.2) / 2, 1), roughness: 0.8 }), 0, 0, 0.8, aw);
      mesh(new THREE.BoxGeometry(ww + 0.2, 0.25, 0.04), new THREE.MeshStandardMaterial({ map: rep(LP.stripeTex("#e86a8a", "#ffffff"), (ww + 0.2) / 2, 1), roughness: 0.8 }), 0, -0.12, 1.6, aw); }
    if (kind === "pub") { const hs = new THREE.Group(); hs.position.set(OUT(s, 0.9), 4.5, z0 + 0.7); R.add(hs); B(hs, 1.2, 0.07, 0.07, iron, 0, 0.62, 0); const bd = new THREE.MeshStandardMaterial({ map: LP.fasciaTex("pubh", "Crown", "& KETTLE", "#1f4a32", "#e8c25a", true, "#e8c25a"), roughness: 0.6 });
      mesh(new THREE.BoxGeometry(1.0, 0.9, 0.06), [std("#1f4a32"), std("#1f4a32"), std("#1f4a32"), std("#1f4a32"), bd, bd], 0, 0, 0, hs);
      // hanging baskets
      for (const z of [z0 + 0.4, z0 + W - 0.4]) { bt.add(lumpy(0.32, z, 3), std("#3f9a2c", 0.95), OUT(s, 0.5), 3.4, z); for (let i = 0; i < 6; i++) bn.add(new THREE.IcosahedronGeometry(0.07, 0), std(["#ff4f7a", "#ffffff", "#c84ad8"][i % 3], 0.6), OUT(s, 0.5 + Math.cos(i) * 0.25), 3.3 + Math.sin(i * 2) * 0.15, z + Math.sin(i) * 0.25); } }
  };
  const house = (h: House) => {
    const { s, z0, W, fl } = h, zc = z0 + W / 2, ry = RY(s), r = rng(h.seed), GF = 3.8, FH = 3.1, Hr = GF + fl * FH, H = Hr + 0.9, brick = h.wall < 3;
    bt.add(boxU(W, H, 10, WSC[h.wall]), WALLS[h.wall], OUT(s, -5), H / 2, zc, ry);
    if (!h.shop) bt.add(boxU(W, GF - 0.2, 0.06, 3), RUST[h.wall], OUT(s, 0.03), 0.15 + (GF - 0.2) / 2, zc, ry);
    bt.add(bx(W, 0.2, 0.24), trim, OUT(s, 0.12), GF + 0.1, zc, ry);
    bt.add(bx(W + 0.02, 0.34, 0.38), trim, OUT(s, 0.19), Hr - 0.05, zc, ry); bt.add(bx(W, 0.12, 0.34), trim, OUT(s, 0.02), H + 0.06, zc, ry);
    if (!brick) { bt.add(bx(0.3, H - GF, 0.08), trim, OUT(s, 0.04), GF + (H - GF) / 2, z0 + 0.15, ry); }
    // upper floors
    const nw = W >= 6.4 ? 3 : 2, glassFor = () => (r() < 0.47 ? winLit[Math.floor(r() * 3)] : winDark[Math.floor(r() * 2)]);
    for (let f = 0; f < fl; f++) { const wh = f === 0 ? 2.05 : f === fl - 1 ? 1.45 : 1.75, yb = GF + f * FH, y = yb + 0.62 + wh / 2;
      for (let i = 0; i < nw; i++) { const z = z0 + ((i + 0.5) / nw) * W; win(s, z, y, 1.05, wh, glassFor(), brick, f === 1 && r() < 0.5, r); }
      if (f === 0 && !brick && r() < 0.75) { bt.add(bx(W - 0.6, 0.12, 0.75), trim, OUT(s, 0.37), yb + 0.36, zc, ry); railing(s, z0 + 0.35, z0 + W - 0.35, 0.72, false);
        // lift the balcony railing to the slab
      } }
    // roof: slate behind the parapet, chimney stack on the party wall, sometimes a dormer
    { const sh = new THREE.Shape(), X = (a: number) => s * (FX + a); sh.moveTo(X(-0.05), Hr + 0.1); sh.lineTo(X(5), Hr + 3.2); sh.lineTo(X(10.05), Hr + 0.1); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }); g.translate(0, 0, z0); bt.add(g, slate, 0, 0, 0); }
    const chm = WALLS[r() < 0.5 ? 1 : 2]; bt.add(boxU(0.95, 3.4, 2.5, 1.8), chm, OUT(s, -3.4), Hr + 1.7, z0, ry); bt.add(bx(1.15, 0.18, 2.7), stoneM, OUT(s, -3.4), Hr + 3.45, z0, ry);
    for (const a of [-0.85, -0.3, 0.3, 0.85]) bt.add(cy(0.12, 0.15, 0.55, 10), potM, s * (FX + 3.4 + a), Hr + 3.8, z0);
    if (r() < 0.55) { bt.add(bx(1.7, 1.5, 1.6), slate, OUT(s, -1.6), Hr + 1.0, zc, ry); bt.add(bx(1.9, 0.14, 1.8), trim, OUT(s, -1.6), Hr + 1.8, zc, ry); bn.add(pl(1.0, 0.95), glassFor(), OUT(s, -0.79), Hr + 0.95, zc, ry);
      bt.add(bx(1.15, 0.08, 0.1), trim, OUT(s, -0.78), Hr + 0.45, zc, ry); bt.add(bx(1.15, 0.08, 0.1), trim, OUT(s, -0.78), Hr + 1.45, zc, ry); }
    bn.add(cy(0.05, 0.05, H, 8), iron, OUT(s, 0.09), H / 2, z0 + 0.12); bt.add(bx(0.24, 0.3, 0.24), iron, OUT(s, 0.12), Hr - 0.4, z0 + 0.12, ry);
    // ground floor
    if (h.shop) { shopFront(h, ry, GF); return; }
    const dz = h.seed % 2 ? z0 + 1.05 : z0 + W - 1.05, dm = new THREE.MeshPhysicalMaterial({ color: h.door, roughness: 0.25, clearcoat: 1 });
    bt.add(bx(1.7, 0.15, 0.9), stoneM, OUT(s, 0.45), 0.225, dz, ry); bt.add(bx(1.7, 0.15, 0.45), stoneM, OUT(s, 0.22), 0.375, dz, ry);
    bt.add(rbox(1.02, 2.25, 0.1, 0.02), dm, OUT(s, 0.0), 0.45 + 1.125, dz, ry);
    for (const [a, b] of [[-0.22, 1.05], [0.22, 1.05], [-0.22, 1.95], [0.22, 1.95]]) bn.add(bx(0.32, 0.72, 0.04), dm, OUT(s, 0.06), b, dz + a, ry);
    bn.add(new THREE.SphereGeometry(0.05, 10, 8), brass, OUT(s, 0.1), 1.5, dz, ry); bn.add(bx(0.32, 0.07, 0.03), brass, OUT(s, 0.07), 1.2, dz, ry);
    for (const sd of [-1, 1]) bt.add(bx(0.18, 2.75, 0.16), trim, OUT(s, 0.08), 0.45 + 1.37, dz + sd * 0.68, ry);
    bt.add(bx(1.7, 0.24, 0.3), trim, OUT(s, 0.14), 3.45, dz, ry);
    bn.add(new THREE.CircleGeometry(0.47, 20, 0, Math.PI), fanM, OUT(s, 0.015), 2.74, dz, ry);
    for (let k = 0; k < 5; k++) { const a = (k / 4) * Math.PI; bn.add(bx(0.03, 0.45, 0.03), trim, OUT(s, 0.03), 2.74 + Math.sin(a) * 0.22, dz + Math.cos(a) * 0.22, ry, 0, 0); }
    const wz = [dz < zc ? z0 + W * 0.68 : z0 + W * 0.32]; if (W > 6.4) wz[0] = dz < zc ? z0 + W * 0.6 : z0 + W * 0.4;
    for (const z of wz) win(s, z, 2.0, 1.25, 2.1, glassFor(), brick, false, r);
    railing(s, z0 + 0.05, dz - 0.92, 1.05); railing(s, dz + 0.92, z0 + W - 0.05, 1.05);
    for (const sd of [-1, 1]) { const z = dz + sd * 0.9; for (let o = 0.15; o < 1.05; o += 0.14) bn.add(bx(0.028, 0.95, 0.028), iron, OUT(s, o), 0.45 + 0.47, z); bn.add(bx(0.95, 0.045, 0.05), iron, OUT(s, 0.6), 1.38, z, 0); }
  };
  // lay the terraces: the hire office sits on the left at z -3.5..3.5
  const houses: House[] = []; let seed = 11; const rr = rng(77);
  const mk = (s: Side, z0: number, W: number, shop?: string): House => ({ s, z0, W, fl: 2 + (rr() < 0.55 ? 1 : 0), wall: Math.floor(rr() * 8), shop, door: pick(rr, doorCols), seed: seed++ });
  const LSH: Record<number, string> = { [-1]: "maps", [-2]: "cafe", [-6]: "news", [-12]: "pub", [3]: "bake" };
  const RSH: Record<number, string> = { 2: "pub", 5: "chip", 9: "news", 13: "cafe", 20: "bake" };
  houses.push({ ...mk(-1, -3.5, 7, "rent"), wall: 3, fl: 3 });
  { let z = 3.5, i = 1; while (z < 45) { const W = 5.6 + rr() * 1.8; houses.push(mk(-1, z, W, LSH[i])); z += W; i++; } }
  { let z = -3.5, i = -1; while (z > -127) { let W = 5.6 + rr() * 1.8; if (z - W < -127) W = z + 127; houses.push(mk(-1, z - W, W, LSH[i])); z -= W; i--; } }
  { let z = 45, i = 0; while (z > -127) { let W = 5.6 + rr() * 1.8; if (z - W < -127) W = z + 127; houses.push(mk(1, z - W, W, RSH[i])); z -= W; i++; } }
  houses.forEach((h) => { if (h.shop === "maps") { h.wall = 0; h.fl = 3; } house(h); });

  // ---------------- street furniture ----------------
  const lamps: [number, number][] = [];
  for (let z = 30; z > -126; z -= 16) { lamps.push([-5.55, z - 4]); lamps.push([5.55, z - 12]); }
  const lampPost = (x: number, z: number) => {
    bt.add(cy(0.17, 0.2, 0.7, 12), iron, x, 0.15 + 0.35, z); bt.add(cy(0.13, 0.17, 0.12, 12), iron, x, 0.86, z); bt.add(cy(0.065, 0.085, 3.4, 10), iron, x, 0.15 + 0.7 + 1.7, z);
    for (const y of [1.6, 3.6]) bt.add(cy(0.09, 0.09, 0.08, 10), brass, x, y, z);
    bt.add(bx(0.7, 0.05, 0.05), iron, x, 3.75, z); for (const sd of [-1, 1]) bt.add(new THREE.SphereGeometry(0.05, 8, 6), iron, x, 3.75, z + sd * 0.35, Math.PI / 2);
    bt.add(cy(0.1, 0.16, 0.18, 4), iron, x, 4.36, z, Math.PI / 4); bn.add(cy(0.24, 0.15, 0.62, 4), lantern, x, 4.75, z, Math.PI / 4);
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + (k * Math.PI) / 2; bn.add(bx(0.03, 0.64, 0.03), iron, x + Math.cos(a) * 0.2, 4.75, z + Math.sin(a) * 0.2); }
    bt.add(new THREE.ConeGeometry(0.34, 0.32, 4), iron, x, 5.22, z, Math.PI / 4); bt.add(new THREE.SphereGeometry(0.06, 8, 6), brass, x, 5.42, z);
  };
  for (const [x, z] of lamps) lampPost(x, z);
  const poolM = new THREE.MeshBasicMaterial({ map: LP.poolTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }); poolM.userData.noInk = true;
  const pools: THREE.Mesh[] = [];
  for (const [x, z] of lamps) { const p = flat(R, 6, 6, poolM, x * 0.88, 0.17, z); pools.push(p); }
  // trees in square planters
  const planter = std("#3c4a44", 0.7);
  for (const [x, z] of [[-6.1, 9], [6.1, 2], [-6.1, -14], [6.1, -22], [-6.1, -31], [6.1, -54], [-6.1, -60], [6.1, -70], [-6.1, -110], [6.1, -116], [-6.1, 26], [6.1, 22], [6.1, 36]]) {
    bt.add(rbox(1.3, 0.6, 1.3, 0.06), planter, x, 0.45, z); bt.add(bx(1.1, 0.05, 1.1), std("#5a3a24", 0.95), x, 0.74, z); tree(R, z % 3 ? "broad" : "oak", x, z, 0.72, Math.abs(z) + 3, 0.7);
    for (let k = 0; k < 4; k++) bn.add(new THREE.IcosahedronGeometry(0.07, 0), std(["#ff4f7a", "#ffd23a", "#ffffff", "#c84ad8"][k], 0.6), x + Math.cos(k * 1.7) * 0.4, 0.8, z + Math.sin(k * 1.7) * 0.4);
  }
  // bollards (black with a gold band) along the kerb near the office and the crossing
  const bollard = (x: number, z: number) => { bt.add(cy(0.1, 0.12, 0.9, 12), iron, x, 0.6, z); bt.add(new THREE.SphereGeometry(0.1, 12, 8), iron, x, 1.05, z); bn.add(cy(0.112, 0.112, 0.06, 12), brass, x, 0.95, z); };
  for (const z of [6.5, 8.0, -6.5, -8.0]) bollard(-5.55, z);
  for (const z of [ZC + 3.2, ZC + 4.4, ZC - 3.2, ZC - 4.4]) { bollard(-5.55, z); bollard(5.55, z); }
  // Belisha beacons (blink), both kerbs, both ends of the crossing
  const beacons: THREE.Mesh[] = [];
  const band = new THREE.MeshStandardMaterial({ map: rep(LP.bandTex(), 1, 1), roughness: 0.5 });
  for (const s of [-1, 1]) for (const z of [ZC - 2.75, ZC + 2.75]) { const x = s * 5.6; mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 12), band, x, 0.15 + 1.3, z, R); bt.add(cy(0.12, 0.14, 0.25, 12), iron, x, 0.27, z);
    const gl = mesh(new THREE.SphereGeometry(0.32, 20, 14), beaconOn, x, 3.05, z, R); gl.userData.noInk = true; beacons.push(gl); bt.add(cy(0.09, 0.09, 0.1, 12), iron, x, 2.75, z); }
  // red phone box (near the office) and a pillar box
  const phone = new THREE.Group(); phone.position.set(-7.6, 0.15, -12.6); phone.rotation.y = Math.PI / 2; R.add(phone);
  { Bs(phone, 1.08, 0.12, 1.08, red, 0, 0, 0, 0.02); Bs(phone, 0.98, 2.35, 0.98, red, 0, 0.12, 0, 0.04); B(phone, 1.06, 0.3, 1.06, red, 0, 2.62, 0, 0.05);
    const dome = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 20, 1, false, 0, Math.PI), red, 0, 2.77, 0, phone); dome.rotation.z = Math.PI / 2; dome.scale.set(1, 1, 0.35);
    const dome2 = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 20, 1, false, 0, Math.PI), red, 0, 2.77, 0, phone); dome2.rotation.set(0, Math.PI / 2, Math.PI / 2); dome2.scale.set(1, 1, 0.35);
    mesh(new THREE.SphereGeometry(0.08, 10, 8), metal("#d8a84a"), 0, 2.98, 0, phone);
    const tel = litMap(LP.phoneTex(), 1.1); dayable(tel, "#f4f4f4");
    const glow = litMap(LP.winTex(2), 0.75);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, f = new THREE.Group(); f.rotation.y = a; phone.add(f); panel(f, 0.78, 0.17, tel, 0, 2.48, 0.535);
      panel(f, 0.72, 1.62, glow, 0, 1.42, 0.493); for (let i = 1; i < 3; i++) B(f, 0.035, 1.62, 0.05, red, -0.36 + i * 0.24, 1.42, 0.5, 0.01); for (let j = 1; j < 8; j++) B(f, 0.72, 0.035, 0.05, red, 0, 0.61 + j * 0.2025, 0.5, 0.01); }
    sticker(phone, 0.5, 0, 1.6, 0.54, 0); }
  const pbox = new THREE.Group(); pbox.position.set(5.85, 0.15, -3.5); R.add(pbox);
  { cyl(pbox, 0.29, 0.31, 0.18, iron, 0, 0.09, 0, 20); cyl(pbox, 0.28, 0.28, 1.18, red, 0, 0.77, 0, 24); cyl(pbox, 0.33, 0.33, 0.1, red, 0, 1.4, 0, 24);
    const d = mesh(new THREE.SphereGeometry(0.31, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 1.44, 0, pbox); d.scale.y = 0.55; B(pbox, 0.36, 0.05, 0.08, iron, 0.26, 1.18, 0, 0.01);
    panel(pbox, 0.22, 0.16, new THREE.MeshStandardMaterial({ map: LP.signTex("post", 128, 96, "#f4f1e6", "#141418", "LETTERS"), roughness: 0.5 }), 0.285, 0.9, 0, Math.PI / 2);
    B(pbox, 0.03, 0.18, 0.18, metal("#d8a84a"), 0.29, 1.08, 0, 0.01); }
  // litter bins, a bench, a street-name plate, telecom cabinet, A-board
  const bin = (x: number, z: number) => { bt.add(cy(0.27, 0.24, 0.95, 16), iron, x, 0.15 + 0.475, z); bn.add(cy(0.28, 0.28, 0.07, 16), brass, x, 0.95, z); bt.add(cy(0.3, 0.3, 0.06, 16), iron, x, 1.13, z); };
  bin(-5.8, -10.5); bin(5.8, -36.5); bin(5.8, 12); bin(-5.8, -64);
  { const bz = 13; bt.add(bx(0.5, 0.06, 1.9), std("#8a5a34", 0.8), -8.4, 0.62, bz); bt.add(bx(0.06, 0.45, 1.9), std("#8a5a34", 0.8), -8.66, 0.9, bz); for (const dz of [-0.85, 0.85]) bt.add(bx(0.5, 0.5, 0.06), iron, -8.4, 0.38, bz + dz); }
  panel(R, 1.3, 0.41, new THREE.MeshStandardMaterial({ map: LP.streetTex("a", "PUDDLE LANE", "W1"), roughness: 0.5 }), OUT(-1, -0.02), 3.1, -9.3, RY(-1));
  panel(R, 1.3, 0.41, new THREE.MeshStandardMaterial({ map: LP.streetTex("a", "PUDDLE LANE", "W1"), roughness: 0.5 }), OUT(1, -0.02), 3.1, -45.5, RY(1));
  { const cab = new THREE.Group(); cab.position.set(6.3, 0.15, -44.2); cab.rotation.y = -Math.PI / 2 + 0.0; R.add(cab); Bs(cab, 1.1, 1.25, 0.45, std("#2f5a3a", 0.55), 0, 0, 0, 0.04); B(cab, 1.16, 0.06, 0.5, std("#2f5a3a", 0.55), 0, 1.28, 0, 0.02);
    for (const x of [-0.27, 0.27]) B(cab, 0.48, 1.0, 0.02, std("#28503a", 0.55), x, 0.65, 0.23, 0.01); sticker(cab, 0.5, 0.0, 0.78, 0.245, 0); }
  { const ab = new THREE.Group(); ab.position.set(-6.0, 0.15, -16.0); ab.rotation.y = Math.PI / 2 + 0.3; R.add(ab); const am = new THREE.MeshStandardMaterial({ map: LP.signTex("aboard", 256, 384, "#1f2a24", "#ffffff", "TEA £2", "& CAKE"), roughness: 0.8 });
    for (const sd of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(0.62, 0.95, 0.04), [std("#8a5a34"), std("#8a5a34"), std("#8a5a34"), std("#8a5a34"), am, am], 0, 0.47, sd * 0.16, ab); p.rotation.x = sd * -0.18; } }
  // bus shelter on the left at the stop (day shot) with a TheGeocist poster
  { const sh = new THREE.Group(); sh.position.set(-7.4, 0.15, -97); sh.rotation.y = Math.PI / 2; R.add(sh); const glass = new THREE.MeshStandardMaterial({ color: "#cfe6f4", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35 });
    for (const x of [-1.9, 1.9]) for (const z of [-0.6, 0.6]) cyl(sh, 0.05, 0.05, 2.5, iron, x, 1.25, z, 10); B(sh, 4.2, 0.12, 1.6, iron, 0, 2.55, 0, 0.03);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.0), glass); back.position.set(0, 1.25, -0.6); sh.add(back);
    panel(sh, 1.2, 1.8, litMap(channelTex("#1d5fbf", "#ffffff", "MAPS FOR CURIOUS PEOPLE"), 1.0), 1.25, 1.3, -0.57); B(sh, 1.3, 1.9, 0.08, iron, 1.25, 1.3, -0.62, 0.02);
    B(sh, 2.0, 0.08, 0.4, std("#c0c4ca"), -0.6, 0.55, -0.35, 0.02);
    const fl = new THREE.Group(); fl.position.set(-2.4, 0, 0.9); sh.add(fl); cyl(fl, 0.05, 0.05, 3.0, iron, 0, 1.5, 0, 10); panel(fl, 0.6, 0.6, new THREE.MeshStandardMaterial({ map: LP.signTex("bus", 256, 256, "#d8262e", "#ffffff", "BUS", "STOP 47", "#ffffff"), roughness: 0.5, side: THREE.DoubleSide }), 0, 2.7, 0.06); }
  // Distant pedestrians are cast cards (see shots). Clock tower closing the street.
  {
    const T = new THREE.Group(); T.position.set(0, 0, -168); R.add(T); const st = new THREE.MeshStandardMaterial({ map: rep(LP.stoneTex(), 2, 6), roughness: 0.85 }), st2 = std("#e7d6a8", 0.85);
    Bs(T, 14, 2, 14, st2, 0, 0, 0, 0.1); Bs(T, 11, 50, 11, st, 0, 2, 0, 0.1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { Bs(T, 1.6, 54, 1.6, st2, sx * 5.4, 0, sz * 5.4, 0.1); const pn = mesh(new THREE.ConeGeometry(0.9, 4, 4), std("#2a2e44", 0.6), sx * 5.4, 56, sz * 5.4, T); pn.rotation.y = Math.PI / 4; mesh(new THREE.SphereGeometry(0.25, 10, 8), metal("#e8b830", 0.3), sx * 5.4, 58.2, sz * 5.4, T); }
    Bs(T, 13, 13, 13, st2, 0, 52, 0, 0.15); B(T, 13.8, 0.8, 13.8, std("#c9b27a"), 0, 52.2, 0, 0.1); B(T, 13.8, 0.8, 13.8, std("#c9b27a"), 0, 65, 0, 0.1);
    const face = litMap(LP.clockTex(), 1.25, true); dayable(face, "#f4efe2");
    for (let k = 0; k < 4; k++) { const f = new THREE.Group(); f.rotation.y = (k * Math.PI) / 2; T.add(f); panel(f, 10, 10, face, 0, 58.5, 6.56); B(f, 11.4, 1.2, 0.5, metal("#e8b830", 0.35), 0, 52.9, 6.4, 0.1); }
    Bs(T, 9.5, 6, 9.5, st, 0, 65.4, 0, 0.1); for (let k = 0; k < 4; k++) { const f = new THREE.Group(); f.rotation.y = (k * Math.PI) / 2; T.add(f); for (let i = -1; i <= 1; i++) B(f, 1.4, 4, 0.2, std("#3a3550"), i * 2.6, 68.4, 4.75, 0.6); }
    const sp = mesh(new THREE.ConeGeometry(7.2, 20, 4, 1), std("#30354e", 0.55), 0, 81.4, 0, T); sp.rotation.y = Math.PI / 4;
    mesh(new THREE.CylinderGeometry(0.15, 0.3, 6, 8), metal("#e8b830", 0.3), 0, 94, 0, T); mesh(new THREE.SphereGeometry(0.6, 12, 10), metal("#e8b830", 0.3), 0, 92, 0, T);
    // plaza + the low civic buildings flanking it
    flat(R, 60, 34, stdMap(rep(paveTex("#d8d0c0", 64, "pl"), 8, 5)), 0, 0.03, -163);
    for (const s of [-1, 1]) { Bs(R, 26, 18, 30, new THREE.MeshStandardMaterial({ map: rep(LP.stoneTex(), 6, 2), roughness: 0.85 }), s * 26, 0, -168, 0.2); B(R, 26.6, 1.2, 30.6, std("#c9b27a"), s * 26, 18, -168, 0.1); }
    for (const x of [-12, 12]) for (const z of [-152, -184]) tree(R, "oak", x, z, 1.2, x + z);
  }
  // street ends: a terrace across the +z end (closes the view behind the office) with roofs + chimneys
  { const fr = rng(21); for (let x = -26; x < 26; x += 6.5) { const h = 11 + fr() * 4, base = pick(fr, ["#b5643f", "#c69a62", "#9a4a34", "#e8d8bc"]), m = new THREE.MeshStandardMaterial({ map: rep(LP.farFacadeTex(base, base), 1, 1), roughness: 0.85 });
      const g = new THREE.BoxGeometry(6.5, h, 8); mesh(g, [m, m, m, m, m, m], x + 3.25, h / 2, 56, R); bt.add(bx(6.6, 0.4, 8.4), trim, x + 3.25, h + 0.2, 56); 
      const sh = new THREE.Shape(); sh.moveTo(52, h); sh.lineTo(56, h + 2.6); sh.lineTo(60, h); sh.closePath(); const rg = new THREE.ExtrudeGeometry(sh, { depth: 6.5, bevelEnabled: false }); rg.rotateY(-Math.PI / 2); rg.translate(x + 6.5, 0, 0); bt.add(rg, slate, 0, 0, 0);
      bt.add(bx(0.8, 2.2, 1.8), WALLS[1], x, h + 1.6, 56); for (const a2 of [-0.5, 0, 0.5]) bt.add(cy(0.11, 0.13, 0.5, 8), potM, x, h + 2.95, 56 + a2); } }
  hills(R, { r: 430, h: 34, cols: ["#5e9a4a", "#78ad5e", "#98c07e"], n: 18, seed: 8 });
  sticker(R, 0.5, OUT(-1, 0.045), 1.6, -1.6, RY(-1));
  // city behind the terraces: blocky rooftops, a few towers on the skyline, park trees
  { const br = rng(5), cols = [std("#b98a62", 0.9), std("#a8574a", 0.9), std("#e8dcc6", 0.9), std("#cdb8a0", 0.9), std("#9a6a50", 0.9)], roofs = std("#4a5266", 0.8);
    for (const s of [-1, 1]) for (let z = 60; z > -230; z -= 9 + br() * 6) for (const X of [26, 42, 60, 82]) { const w = 8 + br() * 10, h = 9 + br() * 14 + (X > 50 ? br() * 10 : 0), d = 8 + br() * 8, x = s * (X + br() * 6);
      bt.add(bx(d, h, w), pick(br, cols), x, h / 2, z); bt.add(bx(d + 0.3, 0.6, w + 0.3), roofs, x, h + 0.3, z); if (br() < 0.5) bt.add(bx(1.2, 2.2, 0.9), cols[1], x + 1.5, h + 1.1, z + 1); }
        const fm = new THREE.MeshStandardMaterial({ color: "#3d8f2a", roughness: 0.95, vertexColors: true });
    for (let i = 0; i < 40; i++) { const x = (br() < 0.5 ? -1 : 1) * (22 + br() * 70), z = 50 - br() * 280, rr2 = 3 + br() * 3; bt.add(lumpy(rr2, i, 3), fm, x, rr2 * 1.2, z); }
  }

  // ---------------- cars ----------------
  const uk = (type: string, color: string, plate: string, extra: Record<string, unknown> = {}): Car => { const c = makeCar(type, { color, plate, plateStyle: "uk", rhd: true, ...extra }); R.add(c); return c; };
  const hatch = uk("hatch", "#f6f7f9", "LN26 TXS", { driver: false, interior: true }); hatch.position.set(HATCH[0], 0, HATCH[1]); hatch.rotation.y = Math.PI / 2;
  const bus = doubleDecker({ color: "#d4121e", route: "47", dest: "CLOCK TOWER" }); R.add(bus); bus.rotation.y = Math.PI / 2;
  const cab = uk("cab", "#16161a", "TX26 CAB"); cab.rotation.y = Math.PI / 2;
  // parked on the left of their direction: right side of the street faces +z
  const parked: [string, string, string, number, number, number][] = [["classic", "#2e7d4f", "MN61 OKE", 3.95, 9.5, -1], ["van", "#eef0f2", "VN19 PLM", 3.95, -13, -1], ["hatch", "#1f5fbf", "BL70 UEE", 3.95, -29, -1],
    ["sedan", "#c9ccd2", "SL22 VER", 3.95, -62, -1], ["kei", "#f2c531", "YE11 OWW", -3.95, -66, 1], ["sedan", "#7a1420", "RD18 WIN", -3.95, 16, 1], ["classic", "#d4141e", "RE64 DDY", -3.95, -20, 1], ["hatch", "#6a2a8a", "PU15 RPL", 3.95, -106, -1]];
  for (const [t, c, p, x, z, d] of parked) { const car = uk(t, c, p, { driver: false, lite: true }); car.position.set(x, 0, z); car.rotation.y = d > 0 ? Math.PI / 2 : -Math.PI / 2; }
  // moving traffic (both directions on the correct side)
  const traffic: { c: Car; x: number; z0: number; v: number }[] = [];
  ([["sedan", "#2b2f3a", -1.6, 120, -9], ["suv", "#c9ccd2", 1.6, -120, 8], ["hatch", "#d4141e", 1.6, -160, 9], ["van", "#eef0f2", -1.6, -10, -8.5], ["cab", "#16161a", 1.6, -200, 10]] as [string, string, number, number, number][])
    .forEach(([t, c, x, z0, v], i) => { const car = uk(t, c, "TR" + i + " AFF", { lite: true }); car.rotation.y = v < 0 ? Math.PI / 2 : -Math.PI / 2; traffic.push({ c: car, x, z0, v }); });

  // ---------------- the day shot: switching sides costs a fortune ----------------
  const F = new THREE.Group(); R.add(F);
  // traffic island with the KEEP LEFT sign (half unbolted)
  bt.add(boxU(1.5, 0.15, 4.4, 0.9), kerbM, 0, 0.075, FZ);
  const keepPost = new THREE.Group(); keepPost.position.set(0, 0.15, FZ + 1.6); F.add(keepPost);
  cyl(keepPost, 0.06, 0.06, 1.7, metal("#9aa0a8", 0.4), 0, 0.85, 0, 10); cyl(keepPost, 0.2, 0.24, 0.8, std("#f4f4f0", 0.5), 0, 0.4, 0, 14);
  const keepSign = new THREE.Group(); keepSign.position.set(-0.32, 1.95, 0.08); keepPost.add(keepSign);
  { const disc = new THREE.Group(); disc.position.set(0.32, -0.3, 0); keepSign.add(disc); const d = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 32), std("#b8bcc4", 0.5), 0, 0, -0.03, disc); d.rotation.x = Math.PI / 2;
    panel(disc, 0.8, 0.8, new THREE.MeshStandardMaterial({ map: LP.keepLeftTex(), transparent: true, alphaTest: 0.3, roughness: 0.4 }), 0, 0, 0.0); mesh(new THREE.SphereGeometry(0.035, 8, 6), metal("#9aa0a8"), -0.3, 0.3, 0.02, disc); }
  // traffic light being turned round (pole on the right kerb)
  const tl = new THREE.Group(); tl.position.set(5.5, 0.15, FZ - 6); F.add(tl); cyl(tl, 0.08, 0.1, 3.4, std("#2a2a30", 0.5), 0, 1.7, 0, 12); cyl(tl, 0.13, 0.13, 0.3, std("#2a2a30", 0.5), 0, 0.15, 0, 12);
  const head = new THREE.Group(); head.position.set(0, 3.1, 0); tl.add(head);
  { B(head, 0.6, 1.5, 0.08, std("#f4f4f0", 0.5), 0, 0, -0.17, 0.03); B(head, 0.4, 1.25, 0.3, std("#18181c", 0.5), 0, 0, 0, 0.04); B(head, 0.5, 1.4, 0.04, std("#18181c"), 0, 0, -0.2, 0.02);
    [["#ff2a1a", 0.4], ["#ffb020", 0], ["#2ad860", -0.4]].forEach(([c, y], i) => { const lm = mesh(new THREE.CircleGeometry(0.12, 20), i === 0 ? lit(c as string, 2.2) : std(c as string, 0.3), 0, y as number, 0.16, head); lm.userData.noInk = true; B(head, 0.3, 0.06, 0.16, std("#18181c"), 0, (y as number) + 0.16, 0.22, 0.02); }); }
  // A-frame ladder by the light
  { const ld = new THREE.Group(); ld.position.set(6.2, 0.15, FZ - 6.9); ld.rotation.y = 0.3; F.add(ld); const al = metal("#c9ced6", 0.4);
    for (const sd of [-1, 1]) for (const zz of [-0.25, 0.25]) { const rl = mesh(new THREE.BoxGeometry(0.05, 2.3, 0.05), al, sd * 0.32, 1.1, zz, ld); rl.rotation.x = sd * 0.0; rl.rotation.z = sd * 0.15; }
    for (let y = 0.3; y < 2.1; y += 0.32) B(ld, 0.05, 0.04, 0.55, al, 0.32 - y * 0.15, y, 0, 0.01); B(ld, 0.45, 0.06, 0.6, al, 0, 2.22, 0, 0.02); }
  // the bus door (taken off, wheeled round on a trolley) + the empty doorway
  const doorTrolley = new THREE.Group(); F.add(doorTrolley);
  { Bs(doorTrolley, 1.3, 0.12, 0.7, std("#3a6ad0", 0.5), 0, 0.14, 0, 0.03); for (const x of [-0.5, 0.5]) for (const z of [-0.28, 0.28]) { const w = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), dark, x, 0.08, z, doorTrolley); w.rotation.x = Math.PI / 2; }
    cyl(doorTrolley, 0.025, 0.025, 1.0, metal(), -0.62, 0.75, 0, 8);
    const dg = new THREE.Group(); dg.position.set(0, 1.4, 0); dg.rotation.z = 0.1; doorTrolley.add(dg); for (const x of [-0.27, 0.27]) { B(dg, 0.52, 2.2, 0.07, red, x, 0, 0, 0.02); panel(dg, 0.38, 1.9, new THREE.MeshStandardMaterial({ color: "#bfe0f4", roughness: 0.05, metalness: 0.3 }), x, 0.0, 0.04); } B(dg, 0.06, 2.2, 0.08, std("#141418"), 0, 0, 0, 0.01); }
  const hole = new THREE.Group(); F.add(hole);
  { panel(hole, 1.15, 2.3, std("#141418", 0.9), 0, 1.55, 0); const hz = new THREE.MeshStandardMaterial({ map: rep(LP.hazardTex(), 1, 1), roughness: 0.6 }); panel(hole, 1.35, 0.14, hz, 0, 2.76, 0.01); panel(hole, 1.35, 0.14, hz, 0, 0.36, 0.01);
    const hv = panel(hole, 2.5, 0.14, hz, -0.62, 1.55, 0.01); hv.rotation.z = Math.PI / 2; const hv2 = panel(hole, 2.5, 0.14, hz, 0.62, 1.55, 0.01); hv2.rotation.z = Math.PI / 2; }
  // cones + barriers + the SWITCHING SIDES board
  const coneM = std("#ff6a12", 0.5), white = std("#f4f4f0", 0.5);
  const cone = (x: number, z: number) => { const c = new THREE.Group(); c.position.set(x, 0, z); F.add(c); Bs(c, 0.42, 0.05, 0.42, std("#1b1b22"), 0, 0, 0, 0.02); mesh(new THREE.ConeGeometry(0.17, 0.72, 16), coneM, 0, 0.41, 0, c); mesh(new THREE.CylinderGeometry(0.095, 0.12, 0.13, 16), white, 0, 0.45, 0, c); };
  for (const [x, z] of [[-0.9, FZ + 2.9], [0.9, FZ + 2.9], [-1.0, FZ - 2.5], [1.0, FZ - 2.6], [4.4, FZ - 9], [4.4, FZ - 11], [4.3, FZ - 18], [-0.6, FZ - 10.5], [-0.4, FZ - 19], [2.6, FZ + 1.3], [-1.9, FZ - 7]]) cone(x, z);
  const hz2 = new THREE.MeshStandardMaterial({ map: rep(LP.hazardTex(), 2, 1), roughness: 0.6 });
  for (const [x, z, a] of [[0.0, FZ - 20.5, 0], [4.1, FZ - 14, Math.PI / 2], [-0.9, FZ - 14, Math.PI / 2]]) { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = a; F.add(b); B(b, 2.0, 0.28, 0.05, hz2, 0, 0.95, 0, 0.02); B(b, 2.0, 0.28, 0.05, hz2, 0, 0.45, 0, 0.02); for (const sx of [-0.95, 0.95]) { B(b, 0.06, 1.15, 0.06, white, sx, 0.6, 0, 0.01); B(b, 0.12, 0.08, 0.7, std("#1b1b22"), sx, 0.04, 0, 0.02); } }
  { const ab = new THREE.Group(); ab.position.set(-3.3, 0, FZ + 0.2); ab.rotation.y = 0.35; F.add(ab); const sm = new THREE.MeshStandardMaterial({ map: LP.signTex("switch", 512, 384, "#ffd21a", "#141418", "SWITCHING SIDES", "EXPECT DELAYS", "#141418"), roughness: 0.6 });
    for (const sd of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(1.3, 1.0, 0.04), [white, white, white, white, sm, sm], 0, 1.0, sd * 0.25, ab); p.rotation.x = sd * -0.25; } B(ab, 0.04, 1.3, 0.04, white, 0.6, 0.65, 0, 0.01); B(ab, 0.04, 1.3, 0.04, white, -0.6, 0.65, 0, 0.01);
    sticker(ab, 0.5, 0, 0.62, -0.42, Math.PI); }
  // the money: a growing pile of pound coins, coins pouring from a sack on a crane hook, and the giant price tag
  const PILE: [number, number] = [1.9, FZ - 14.5];
  const pile = new THREE.Group(); pile.position.set(PILE[0], 0, PILE[1]); F.add(pile);
  { const coinG = new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), cm = new THREE.MeshStandardMaterial({ map: LP.coinTex(), roughness: 0.3, metalness: 0.7, emissive: new THREE.Color("#5a3a00"), emissiveIntensity: 0.3 });
    const base = mesh(new THREE.ConeGeometry(2.3, 1.9, 40, 6), goldM, 0, 0.95, 0, pile); base.userData.ink = 0.0025;
    const pb = new Batch(), pr = rng(9);
    for (let i = 0; i < 420; i++) { const a = pr() * Math.PI * 2, rr2 = Math.sqrt(pr()) * 2.25, y = 1.9 * (1 - rr2 / 2.3) + 0.02; pb.add(coinG, cm, Math.cos(a) * rr2, y, Math.sin(a) * rr2, pr() * 6, (pr() - 0.5) * 1.2, (pr() - 0.5) * 1.2); }
    for (let i = 0; i < 60; i++) { const a = pr() * Math.PI * 2, rr2 = 2.2 + pr() * 1.4; pb.add(coinG, cm, Math.cos(a) * rr2, 0.03 + pr() * 0.04, Math.sin(a) * rr2, pr() * 6, (pr() - 0.5) * 0.3, (pr() - 0.5) * 0.3); }
    pb.flush(pile, false); }
  // money bags drop from the sky one after another, squash onto the growing pile and splash coins out
  const BAG_T = [45.75, 46.15, 46.5, 46.95, 47.35, 47.7];
  const BAG_AT: [number, number][] = [[0, 0.1], [-0.85, 0.55], [0.9, 0.45], [-0.45, -0.75], [0.65, -0.6], [0.05, 0.95]];
  const bags: THREE.Group[] = [];
  { const sm = std("#a8804e", 0.95), tie = std("#6a4a2a"), cord = std("#c8262e", 0.6);
    const pm = new THREE.MeshStandardMaterial({ map: LP.signTex("sackp", 256, 256, "rgba(0,0,0,0)", "#3a2410", "£"), transparent: true, roughness: 0.9 });
    BAG_T.forEach((_, i) => { const g = new THREE.Group(); F.add(g); const inner = new THREE.Group(); inner.position.y = 0.62; g.add(inner);
      const body = mesh(lumpy(1.0, 4, 4), sm, 0, 0, 0, inner); body.scale.set(0.62, 0.66, 0.6);
      mesh(new THREE.CylinderGeometry(0.17, 0.3, 0.3, 14), sm, 0, 0.72, 0, inner);
      mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 20), cord, 0, 0.66, 0, inner).rotation.x = Math.PI / 2;
      mesh(new THREE.ConeGeometry(0.24, 0.24, 12), tie, 0, 0.98, 0, inner).rotation.x = Math.PI;
      panel(inner, 0.62, 0.62, pm, 0, 0.02, 0.62);
      g.rotation.y = (i % 2 ? -1 : 1) * 0.25; g.visible = false; bags.push(g); }); }
  const falling: THREE.Mesh[] = []; { const cg = new THREE.CylinderGeometry(0.17, 0.17, 0.04, 16), fm2 = new THREE.MeshStandardMaterial({ map: LP.coinTex(), roughness: 0.25, metalness: 0.7, emissive: new THREE.Color("#5a3a00"), emissiveIntensity: 0.35 });
    for (let i = 0; i < 48; i++) { const c = mesh(cg, fm2, 0, 0, 0, F); c.userData.noInk = true; c.visible = false; falling.push(c); } }
  const tag = new THREE.Group(); tag.position.set(PILE[0] - 3.4, 0, PILE[1] + 4.6); F.add(tag);
  { const tm = new THREE.MeshStandardMaterial({ map: LP.tagTex(), transparent: true, alphaTest: 0.4, roughness: 0.55, side: THREE.DoubleSide }); const p = panel(tag, 2.7, 4.05, tm, 0, 2.05, 0); p.castShadow = true;
    const back = new THREE.Shape([new THREE.Vector2(0, 2.0), new THREE.Vector2(1.3, 1.05), new THREE.Vector2(1.3, -1.98), new THREE.Vector2(-1.3, -1.98), new THREE.Vector2(-1.3, 1.05)]);
    const bg = new THREE.ExtrudeGeometry(back, { depth: 0.06, bevelEnabled: false }); mesh(bg, std("#efe0a0", 0.7), 0, 2.05, -0.08, tag);
    const str = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 3.27, 0.02), new THREE.Vector3(0.6, 3.9, 0.1), new THREE.Vector3(1.6, 3.2, -0.5), new THREE.Vector3(2.4, 1.9, -2.2)]);
    mesh(new THREE.TubeGeometry(str, 30, 0.035, 6), std("#c8262e", 0.6), 0, 0, 0, tag); }
  // a poster for the channel on the hoarding behind the works + a subscribe sticker on the barrier (day)
  F.visible = false;

  bt.flush(R, true); bn.flush(R, false);

  // ---------------- animation ----------------
  let lastDay: boolean | null = null;
  const hatchDriver = new THREE.Object3D(); hatch.add(hatchDriver);
  const update = ({ t, shot }: { t: number; shot: { key: string; tod: string } }) => {
    const day = shot.tod === "day";
    if (day !== lastDay) { lastDay = day; for (const L of dayLamps) L.m.color.copy(day ? L.day : L.dusk); poolM.opacity = day ? 0 : 0.55; for (const p of pools) p.visible = !day; }
    const blink = Math.floor(t * 2.6) % 2 === 0; for (const b of beacons) b.material = blink ? beaconOn : beaconOff;
    const k = shot.key; F.visible = k === "fortune";
    // the hire car: parked in its bay, or (crosswalk) racing the WRONG way down the near lane toward -z
    if (k === "crosswalk") { const z = ZC - 14 * (t - 16.85) - 6 * Math.max(0, t - 17.2) ** 2 + 3 * Math.max(0, 16.5 - t); hatch.position.set(2.05, 0, z); hatch.rotation.y = Math.PI / 2; spinWheels(hatch, -z); setLights(hatch, true); }
    else { hatch.position.set(HATCH[0], 0, HATCH[1]); hatch.rotation.y = Math.PI / 2; spinWheels(hatch, 0); setLights(hatch, false); }
    openDoor(hatch, "fl", k === "opens" ? ease((t - 6.08) / 0.5) * 0.95 : 0);
    // the double-decker passes on the left during the opening; parked at the stop (door off) in the day shot
    bus.userData.driver = k === "fortune" ? false : undefined;
    if (k === "fortune") { bus.position.set(-3.65, 0, -95); bus.visible = true; hole.position.set(-3.65 + 1.3, 0, -95 - 3.5); hole.rotation.y = Math.PI / 2; }
    else if (t < 9) { const z = 14 - 12 * t; bus.position.set(-1.7, 0, z); bus.visible = true; spinWheels(bus, -z); }
    else bus.visible = false;
    // black cab: drives up the far side early on; squeezes past in the near lane while he climbs in; waits at the zebra
    if (k === "climbs") { const z = -0.5 - 14 * (t - 10.3); cab.position.set(-0.75, 0, z); spinWheels(cab, -z); }
    else if (k === "crosswalk") cab.position.set(-2.4, 0, ZC + 6.2);
    else if (k === "fortune") cab.position.set(-2.2, 0, 200);
    else { const z = 44 - 9 * t; cab.position.set(-1.9, 0, z); spinWheels(cab, -z); }
    setLights(cab, !day); setLights(bus, !day);
    if (k === "crosswalk" || k === "climbs") setIndicator(cab, "r", false);
    for (const c of traffic) { const z = ((((c.z0 + c.v * t + 160) % 340) + 340) % 340) - 180; c.c.position.set(c.x, 0, z); c.c.visible = !(k === "fortune" && z < -60 && z > -110) && !(k === "crosswalk" && Math.abs(z - ZC) < 14); spinWheels(c.c, z); setLights(c.c, !day); }
    // fortune animation
    if (k === "fortune") {
      const u = cl((t - 44.5) / 3.7);
      head.rotation.y = Math.PI * ease((t - 44.7) / 3.2) + 0.04 * Math.sin(t * 20) * (t < 47.9 ? 1 : 0);
      keepSign.rotation.z = -0.55 - 0.08 * Math.sin(t * 5.5);
      const dt = ease((t - 44.5) / 3.4); doorTrolley.position.set(lerp(1.0, -1.2, dt), 0, lerp(-99.8, -98.0, dt)); doorTrolley.rotation.y = Math.PI / 2 + 0.3;
      const g = 0.45 + 0.55 * ease((t - 45.0) / 2.9); pile.scale.set(g, g * (0.9 + 0.1 * g), g);
      const topY = 1.9 * g * (0.9 + 0.1 * g), R0 = 2.3 * g;
      // bags: cartoon drop (fast gravity), squash-and-stretch landing, then a little wobble
      bags.forEach((bg, i) => { const tl = BAG_T[i], [ox, oz] = BAG_AT[i], gl = 0.45 + 0.55 * ease((tl - 45.0) / 2.9), r = Math.hypot(ox, oz) * gl;
        const yl = Math.max(0, 1.9 * gl * (0.9 + 0.1 * gl) * (1 - r / (2.3 * gl))) - 0.12, H = 11, G = 26, fall = Math.sqrt((2 * H) / G), s0 = t - (tl - fall);
        bg.visible = s0 > 0; if (!bg.visible) return;
        const inner = bg.children[0];
        if (t < tl) { bg.position.set(PILE[0] + ox * gl, yl + H - 0.5 * G * s0 * s0, PILE[1] + oz * gl); inner.scale.set(0.92, 1.14, 0.92); bg.rotation.z = 0.15 * Math.sin(t * 9 + i); }
        else { const s = t - tl, q = Math.exp(-s * 6.5) * Math.cos(s * 21) * 0.38; bg.position.set(PILE[0] + ox * gl, yl, PILE[1] + oz * gl); inner.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6); bg.rotation.z = (i % 2 ? -1 : 1) * 0.12 * (1 - Math.exp(-s * 4)); }
      });
      // coins splash out of the pile on every landing (8 per bag), then lie on the ground
      falling.forEach((c, j) => { const i = Math.floor(j / 8) % BAG_T.length, s = t - BAG_T[i]; c.visible = s > 0; if (s <= 0) return;
        const a = j * 2.39996 + i, sp = 2.2 + ((j * 7) % 5) * 0.45, vy = 4.2 + ((j * 3) % 4) * 0.8, [ox, oz] = BAG_AT[i];
        const x0 = PILE[0] + ox * g * 0.8, z0 = PILE[1] + oz * g * 0.8, y0 = topY * 0.85, y = y0 + vy * s - 8 * s * s;
        const land = (vy + Math.sqrt(vy * vy + 32 * y0)) / 16, ss = Math.min(s, land);
        c.position.set(x0 + Math.cos(a) * sp * ss, Math.max(0.03, y0 + vy * ss - 8 * ss * ss), z0 + Math.sin(a) * sp * ss);
        if (s < land) c.rotation.set(t * 9 + j, t * 4 + j, t * 6); else c.rotation.set(0.05 * Math.sin(j), j, 0.05 * Math.cos(j)); });
      void R0;
      const tp = cl((t - 46.55) / 0.35), sc = tp <= 0 ? 0.001 : tp < 1 ? out3(tp) * (1 + 0.25 * Math.sin(tp * Math.PI)) : 1 + 0.03 * Math.sin((t - 46.9) * 6) * Math.exp(-(t - 46.9) * 1.5);
      tag.scale.setScalar(sc * 1.3); tag.rotation.set(-0.08, 0.1 + 0.03 * Math.sin(t * 1.7), 0.05 * Math.sin(t * 1.3));
    }
  };
  (R.userData as { hatch: Car }).hatch = hatch; void hatchDriver;
  return { root: R, update, hatch, cab, bus };
}

// ---------------- shots ----------------
let REF: { hatch: Car; cab: Car; bus: Car } | null = null;
const buildSet = (root: THREE.Group) => { const b = build(root); REF = { hatch: b.hatch, cab: b.cab, bus: b.bus }; return { root: b.root, update: b.update as never }; };
const seatAct = (car: Car | undefined, k: string, s = 0.7, side: "driver" | "passenger" = "driver"): Act[] => {
  if (!car) return []; const p = (side === "driver" ? car.userData.driverSeat : car.userData.passengerSeat) as THREE.Vector3 | undefined; if (!p) return [];
  return [{ k, x: p.x + 0.05, y: p.y - 0.62, z: p.z, s, f: car, shadow: false }];
};
const people = (list: [string, number, number, number?][]): Act[] => list.map(([k, x, z, hop]) => ({ k, x, z, y: 0.15, hop: hop ?? 0 }));

export const SETS: SetModule[] = [{
  name: "london", build: buildSet, ink: 0.003,
  shots: [
    // drone drop from the clock tower down to the hire office; the double-decker rolls past on the LEFT
    { key: "fly", a: 0.0, tod: "dusk", shadowR: 40, sunAz: 2.4,
      cam: keys([[0, [3.5, 61, -104], [0, 53, -168], 40, 0.0], [0.95, [2.5, 26, -40], [-1, 6, -60], 46, 0.03], [2.1, [0.3, 4.0, 13.0], [-5.4, 1.3, 1.0], 50, 0.035]]),
      cast: (t) => [...seatAct(REF?.bus, "crowd_03_drive", 0.85), ...seatAct(REF?.cab, "crowd_07_drive", 0.7),
        ...people([["crowd_12", -7.4, 9 - t * 0.6, walk(t, 0.6)], ["crowd_18", 7.2, -6 + t * 0.7, walk(t + 0.2, 0.6)], ["crowd_05", 6.8, -20], ["crowd_21", -7.0, -26 - t * 0.6, walk(t, 0.5)]])] },
    // the Texan strolls out of LEFTLANE to the LEFT (passenger) door
    { key: "walk", a: 2.1, tod: "dusk", dof: 0.7, shadowR: 16,
      cam: keys([[2.1, [-3.4, 1.15, -6.6], [-6.2, 1.35, 1.6], 44, -0.035], [4.33, [-3.6, 1.15, -5.6], [-6.0, 1.4, 1.2], 43, -0.03]]),
      focus: (t) => { const [x, z] = path(t, [[2.1, -8.5, 2.6], [3.95, -5.6, 0.9]]); return [x, 1.6, z]; },
      cast: (t) => { const [x, z] = path(t, [[2.1, -8.5, 2.6], [3.95, -5.6, 0.9]]); const moving = t < 3.95;
        const f = fz(t, [[2.1, "content"], [2.6, "grin"], [3.4, "content"]]);
        return [{ k: `tourist_${moving ? stride(t) : "reach"}_${f}`, x, z, y: 0.15, hop: moving ? walk(t) : 0, flip: true },
          ...people([["crowd_14", 7.3, -8 + (t - 2) * 0.8, walk(t, 0.5)], ["crowd_00", -7.2, -16 + (t - 2) * 0.6, walk(t + 0.3, 0.5)]])]; } },
    // close-up, push in, content
    { key: "see", a: 4.33, tod: "dusk", dof: 1.6, shadowR: 10, focus: [-5.55, 1.8, 0.85],
      cam: keys([[4.33, [-4.78, 1.78, 4.15], [-5.55, 1.66, 0.85], 44, -0.035], [5.12, [-4.92, 1.78, 3.65], [-5.55, 1.68, 0.85], 43, -0.03]]),
      cast: () => [{ k: "tourist_reach_content", x: -5.55, z: 0.85, y: 0.15 }] },
    // the left door swings open on its hinge; the camera slides round to look inside (empty passenger side)
    { key: "opens", a: 5.12, tod: "dusk", dof: 0.9, shadowR: 12,
      focus: (t) => (t < 6.9 ? [-5.35, 1.3, 1.3] : [-4.0, 1.0, -0.35]),
      cam: keys([[5.12, [-8.55, 1.35, -4.5], [-5.0, 1.2, 0.6], 46, 0.03], [6.75, [-8.35, 1.38, -3.9], [-5.0, 1.15, 0.5], 46, 0.03], [7.8, [-7.35, 2.05, 2.3], [-4.3, 0.85, -0.35], 46, 0.0], [9.42, [-7.1, 1.98, 2.0], [-4.2, 0.85, -0.35], 45, 0.0]]),
      cast: (t) => { const f = fz(t, [[5.12, "content"], [6.1, "grin"], [7.0, "content"]]); const [x, z] = path(t, [[6.45, -5.45, 1.3], [7.3, -5.4, 3.1]]);
        return [{ k: `tourist_${t < 6.5 ? "reach" : t < 7.3 ? stride(t) : "rest"}_${f}`, x, z, y: 0.15, hop: t > 6.5 && t < 7.3 ? walk(t) : 0, flip: true }]; } },
    // quick follow: round the bonnet to the RIGHT door, nervous (a cab squeezes past)
    { key: "climbs", a: 9.42, tod: "dusk", dof: 0.6, shadowR: 14,
      focus: (t) => { const [x, z] = path(t, [[9.42, -5.1, -1.7], [9.75, -4.9, -2.8], [10.2, -2.6, -2.95], [10.6, -2.3, -1.4]]); return [x, 1.4, z]; },
      cam: keys([[9.42, [-4.6, 1.2, -8.6], [-4.7, 1.25, -1.9], 46, -0.035], [10.82, [-2.6, 1.3, -7.6], [-2.5, 1.3, -1.2], 46, 0.03]]),
      shake: (t) => kick(t, 10.33, 0.03),
      cast: (t) => { const [x, z] = path(t, [[9.42, -5.1, -1.7], [9.75, -4.9, -2.8], [10.2, -2.6, -2.95], [10.6, -2.3, -1.4]]); const moving = t < 10.6;
        return [{ k: `tourist_${moving ? stride(t * 1.3) : "reach"}_nervous`, x, z, y: 0, hop: moving ? walk(t * 1.3, 1.2) : 0, flip: t < 10.2 },
          ...seatAct(REF?.cab, "crowd_07_drive", 0.7)]; } },
    // ground level at the zebra: LOOK RIGHT in the foreground; his hatch whooshes past the wrong way, the Londoner jumps back
    { key: "crosswalk", a: 16.22, tod: "dusk", dof: 0.7, shadowR: 16, focus: (t) => [t < 16.62 ? 3.25 : 3.9, 1.5, ZC - 0.75],
      cam: keys([[16.22, [8.75, 1.5, -39.55], [2.5, 0.42, -39.95], 54, -0.035], [16.8, [8.7, 1.48, -39.6], [2.5, 0.44, -39.98], 54, -0.045], [19.0, [8.4, 1.42, -39.7], [2.5, 0.48, -40.0], 52, -0.03]]),
      shake: (t) => kick(t, 16.86, 0.05),
      cast: (t) => { const lk = t < 16.62 ? "rest_suspicious" : t < 17.25 ? "jump_stunned" : t < 17.9 ? "rest_stunned" : "point_unimpressed";
        const hop = t >= 16.62 && t < 17.25 ? 0.32 * Math.sin(((t - 16.62) / 0.63) * Math.PI) : 0; const back = t >= 16.62 ? 0.45 * out3((t - 16.62) / 0.4) : 0;
        return [{ k: `londoner_${lk}`, x: 3.25 + back * 1.4, z: ZC - 0.75, y: 0, hop, roll: t >= 16.62 && t < 17.25 ? -0.08 : 0 }, ...seatAct(REF?.hatch, t < 16.86 ? "tourist_drive_nervous" : "tourist_drive_stunned", 0.7), ...seatAct(REF?.cab, "crowd_05_drive", 0.7),
          ...people([["crowd_16", -6.2, ZC - 2.1], ["crowd_09", -6.9, ZC + 1.0], ["crowd_22", 7.6, ZC - 9 + (t - 16) * 0.5, walk(t, 0.5)]])]; } },
    // day: the switch-over works - signs swapped, a light turned round, the bus door moved, the coins pour, the price tag
    { key: "fortune", a: 44.5, tod: "day", dof: 0.5, shadowR: 30, sunAz: 2.3,
      focus: (t) => (t < 45.9 ? [0.4, 1.6, -78.3] : t < 46.6 ? [5.4, 2.2, -86] : [1.0, 1.6, -93]),
      cam: keys([[44.5, [2.7, 1.3, -70.8], [0.1, 1.6, -78.6], 42, 0.035], [45.8, [3.6, 1.85, -74.2], [4.6, 2.3, -86.0], 44, 0.02], [46.75, [2.0, 5.2, -71.8], [0.6, 2.2, -93.5], 48, -0.025], [48.22, [1.7, 5.7, -74.6], [0.6, 2.2, -94.5], 48, -0.02]]),
      cast: (t) => { const f = t < 47.0 ? "nervous" : "stunned"; const f2 = t < 47.0 ? "nervous" : "oh"; const wz = path(t, [[44.5, -1.9, -76.4], [46.5, -1.35, -77.6]]);
        return [{ k: `worker2_wrench_${f}`, x: 0.95, z: FZ + 1.3, y: 0.15 }, { k: `worker3_carry_${f}`, x: wz[0], z: wz[1], hop: t < 46.5 ? walk(t, 0.6) : 0 },
          { k: `worker1_wrench_${f2}`, x: 6.05, z: FZ - 6.8, y: 1.0 }, { k: `worker1_rest_${f}`, x: lerp(1.6, -0.5, ease((t - 44.5) / 3.4)), z: lerp(-100.4, -98.6, ease((t - 44.5) / 3.4)) },
          { k: `worker2_carry_${f}`, x: 3.4, z: FZ - 18.5 }, { k: `worker3_rest_${f2}`, x: 4.3, z: FZ - 12.2 }, { k: "crowd_11", x: 7.4, z: FZ - 3, y: 0.15 }, { k: "crowd_19", x: 7.0, z: FZ + 4, y: 0.15 }, { k: "londoner_rest_unimpressed", x: -6.4, z: FZ - 2, y: 0.15 }]; } },
  ],
}];
