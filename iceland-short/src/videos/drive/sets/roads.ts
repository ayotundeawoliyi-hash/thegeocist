// set module "roads": (1) a big London-style roundabout (clockwise traffic, kerbs, a monument island with flowers,
// give-way lines, lane arrows, keep-left bollards, terraced houses and corner shops, lamp posts) with the white RHD
// hire hatch; shots nowheel / wipers (inside the hatch on the south approach), roundabout (aerial, wrong way), why (night,
// LAP 7). (2) a UK motorway at night with a huge green PATH DEPENDENCE gantry sign; shot path.
import * as THREE from "three";
import { SetModule, Cam, V3, keys, fz, lerp, lerp3, ease, cl, Ctx } from "../core";
import type { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, Batch, rbox, ctex, fit, LAT, sticker, metal, lit, litMap, rep, tree, bush, hills, paveTex, asphaltTex, grassTex, channelTex, TREE_COL, dirtTex, mesh, concreteTex, roadTex, lumpy } from "../kit";
import { makeCar, addDashboard, spinWheels, openDoor, setWipers, setIndicator, setLights, setStalk, setClusterArrow, doubleDecker } from "../cars";
import { Frame, boxUV, house, shopFront, lampPost, rbSignTex, giveWayTex, chevronTex, keepLeftTex, laneArrowTex, triMarkTex, decalMat, TAU, smooth, houseMats, roadWordTex } from "./roads_kit";

// ---------------- roundabout geometry ----------------
const RI = 8, RO = 18, AW = 7, PW = 4, YP = 0.14, LIM = 150, FD = 13.4, ZC = Math.sqrt(RO * RO - AW * AW);
const D2R = Math.PI / 180;
type Pose = { x: number; z: number; yaw: number };
const yawOf = (dx: number, dz: number) => Math.atan2(-dz, dx);
const bpos = (b: number, r: number): [number, number] => [r * Math.sin(b), -r * Math.cos(b)];   // bearing b (0 = north = -z, clockwise from above)
const W = (p: Pose, l: V3): V3 => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + l[0] * c + l[2] * s, l[1], p.z - l[0] * s + l[2] * c]; };
const flatG = new Map<string, THREE.BufferGeometry>();
const FQ = (w: number, d: number) => { const k = w.toFixed(3) + "|" + d.toFixed(3); let g = flatG.get(k); if (!g) { g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2); flatG.set(k, g); } return g; };

// ---------------- the hero's paths (pure functions of absolute time) ----------------
const ROUT = 15.3, RIN = 11.0;
const HPTS: [number, number][] = [[-5.2, 95], [-5.2, 50], [-5.0, 31], [-4.4, 24], [-2.6, 19.3], [0.6, 16.4]];
for (let b = 165; b >= 0; b -= 15) HPTS.push(bpos(b * D2R, ROUT));
const HC = new THREE.CatmullRomCurve3(HPTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal", 0.5), HL = HC.getLength();
const hcAt = (d: number): Pose => { const u = cl(d / HL), p = HC.getPointAt(u), tg = HC.getTangentAt(u); return { x: p.x, z: p.z, yaw: yawOf(tg.x, tg.z) }; };
/** roundabout shot: distance along the path */
const rbDist = (t: number) => 64 + 9.6 * (t - 13.9) - 0.6 * Math.max(0, t - 15.2) ** 2;
/** nowheel (parked) + wipers (pulls away slowly) on the south approach */
const PARK: Pose = { x: -5.5, z: 64, yaw: Math.PI / 2 };
const approach = (t: number): Pose => { const k = Math.max(0, t - 11.2), d = 0.75 * k * k; return { x: PARK.x + 0.25 * ease(k / 2.5), z: PARK.z - d, yaw: Math.PI / 2 - 0.03 * Math.sin(Math.min(1, k / 2.6) * Math.PI) }; };
/** night: still going round (now clockwise), lap 7 */
const nightB = (t: number) => (205 + (6.2 / ROUT / D2R) * (t - 23.78)) * D2R;
const nightPose = (t: number): Pose => { const b = nightB(t), [x, z] = bpos(b, ROUT); return { x, z, yaw: -b }; };
const heroPose = (key: string, t: number): Pose => key === "roundabout" ? hcAt(rbDist(t)) : key === "why" ? nightPose(t) : t < 10.82 ? PARK : approach(t);

// filled in by build (car-local seat / eye points)
let EYE = new THREE.Vector3(-0.4, 1.24, 0.36), PEYE = new THREE.Vector3(-0.4, 1.24, -0.36), SEAT = new THREE.Vector3(-0.25, 1.0, 0.36), PSEAT = new THREE.Vector3(-0.25, 1.0, -0.36);
let heroA: THREE.Group | null = null, heroN: THREE.Group | null = null;
const DS = 0.55; let FEET_Y = 0.55;     // seated card scale + feet height in the car (face at about eye height - 0.12)
const v3 = (v: THREE.Vector3, dx = 0, dy = 0, dz = 0): V3 => [v.x + dx, v.y + dy, v.z + dz];

// ---------------- traffic on the ring (clockwise = bearing increasing) ----------------
type Tr = { g: THREE.Group; r: number; b0: number; w: number; lane: "out" | "in"; swerve: number };
const traffic: Tr[] = [];
const MEET_T = 15.55;
function ringPose(c: Tr, t: number, key: string): Pose {
  const pos = (tt: number): [number, number] => {
    const b = c.b0 + c.w * (tt - 13.9); let r = c.r;
    if (key === "roundabout" && c.lane === "out") { const h = hcAt(rbDist(tt)), hb = Math.atan2(h.x, -h.z); let g = hb - b; g = ((g % TAU) + TAU + Math.PI) % TAU - Math.PI; const gm = g * c.r;
      const bump = gm >= 0 ? smooth(13, 4.5, gm) : smooth(-12, -3, gm); r -= c.swerve * bump * smooth(14.7, 15.05, tt); }
    return bpos(b, r);
  };
  const [x, z] = pos(t), [x2, z2] = pos(t + 0.04); return { x, z, yaw: yawOf(x2 - x, z2 - z) };
}
const place = (g: THREE.Object3D, p: Pose) => { g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; };

// ---------------- painted textures (our own wording) ----------------
const satnavTex = () => ctex("rd_satnav", 512, 320, (g) => {
  g.fillStyle = "#0b1626"; g.fillRect(0, 0, 512, 320); g.fillStyle = "#16314f"; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = "#5fa8ff"; g.lineWidth = 26; g.beginPath(); g.arc(150, 170, 80, 0, TAU); g.stroke();
  for (const a of [0, 1.57, 3.14, 4.71]) { g.beginPath(); g.moveTo(150 + Math.cos(a) * 80, 170 + Math.sin(a) * 80); g.lineTo(150 + Math.cos(a) * 150, 170 + Math.sin(a) * 150); g.stroke(); }
  g.fillStyle = "#ffcf3a"; g.beginPath(); g.moveTo(232, 150); g.lineTo(250, 192); g.lineTo(214, 192); g.closePath(); g.fill();
  g.strokeStyle = "#ffcf3a"; g.lineWidth = 6; g.setLineDash([12, 10]); g.beginPath(); g.arc(150, 170, 104, -0.3, 4.6); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "LAP 7", 395, 120, 96, 210, LAT, "900");
  g.fillStyle = "#ffcf3a"; fit(g, "TAKE EXIT 1", 395, 200, 34, 210, LAT, "800"); g.fillStyle = "#9fc2ea"; fit(g, "recalculating...", 395, 250, 28, 210, LAT, "700");
  g.fillStyle = "#0f8a4a"; g.fillRect(0, 0, 512, 34); g.fillStyle = "#fff"; g.textAlign = "left"; fit(g, "↻  ROUNDABOUT", 14, 18, 24, 300, LAT, "800");
});
const monumentPlaque = () => ctex("rd_plaque", 256, 128, (g) => { g.fillStyle = "#3a2c1c"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#d9b44a"; g.lineWidth = 6; g.strokeRect(8, 8, 240, 112); g.fillStyle = "#e8c860"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "KEEP LEFT", 128, 50, 40, 210, '"DejaVu Serif", serif', "800"); fit(g, "EST. 1835", 128, 92, 26, 200, '"DejaVu Serif", serif', "700"); });
const busAdTex = () => ctex("rd_busad", 1024, 256, (g) => { g.fillStyle = "#1d5fbf"; g.fillRect(0, 0, 1024, 256); g.fillStyle = "#ffcf3a"; g.fillRect(0, 196, 1024, 60); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 512, 100, 150, 900, LAT, "900"); g.fillStyle = "#1d2a44"; fit(g, "MAPS • ROADS • WHY", 512, 226, 40, 800, LAT, "900"); });

// =====================================================================================
// build: roundabout set
// =====================================================================================
function buildRB(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const bt = new Batch(), paint = new Batch();
  const white = std("#f1f1ea", 0.6), kerbM = std("#d8d5cc", 0.85), kerbD = std("#b9b5ab", 0.85);
  // asphalt everywhere (roads show where nothing covers it)
  flat(R, LIM * 2, LIM * 2, stdMap(rep(asphaltTex("#74757c", "rd"), LIM / 3, LIM / 3), { roughness: 0.9 }), 0, 0, 0);
  // four pavement corners (shape = quadrant minus the ring), kerbs along the edges
  const pave = stdMap(rep(paveTex("#c9c3b8", 64, "rd"), 0.3, 0.3), { roughness: 0.88 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const sh = new THREE.Shape(); const P = (x: number, z: number) => new THREE.Vector2(x, -z);
    const pts: THREE.Vector2[] = [P(sx * AW, sz * ZC), P(sx * AW, sz * LIM), P(sx * LIM, sz * LIM), P(sx * LIM, sz * AW), P(sx * ZC, sz * AW)];
    const a0 = Math.atan2(sz * AW, sx * ZC), a1 = Math.atan2(sz * ZC, sx * AW);
    for (let i = 1; i < 24; i++) { const a = a0 + ((a1 - a0) * i) / 24; pts.push(P(RO * Math.cos(a), RO * Math.sin(a))); }
    sh.setFromPoints(pts); const g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, pave); m.position.y = YP; m.receiveShadow = true; m.userData.noInk = true; R.add(m);
    // kerbs
    for (let z = ZC; z < LIM; z += 2) bt.add(boxUV(0.26, 0.18, 2.0, 1), (Math.floor(z / 2) % 2) ? kerbM : kerbD, sx * (AW + 0.05), 0.09, sz * (z + 1));
    for (let x = ZC; x < LIM; x += 2) bt.add(boxUV(2.0, 0.18, 0.26, 1), (Math.floor(x / 2) % 2) ? kerbM : kerbD, sx * (x + 1), 0.09, sz * (AW + 0.05));
    const n = 22; for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n, len = (RO * Math.abs(a1 - a0)) / n + 0.04; const x = (RO + 0.05) * Math.cos(a), z = (RO + 0.05) * Math.sin(a);
      bt.add(boxUV(len, 0.18, 0.26, 1), i % 2 ? kerbM : kerbD, x, 0.09, z, -a + Math.PI / 2 + Math.PI / 2); }
  }
  // drains along the kerbs
  for (const b of [0, 90, 180, 270]) for (const s of [-1, 1]) for (let d = 26; d < 100; d += 14) { const u = bpos(b * D2R, 1), L = [Math.cos(b * D2R), Math.sin(b * D2R)];
    bt.add(boxUV(0.4, 0.03, 0.7, 1), metal("#3a3c42", 0.5), u[0] * d + L[0] * s * (AW - 0.35), 0.015, u[1] * d + L[1] * s * (AW - 0.35), Math.atan2(u[0], u[1])); }

  // ---- central island: grass, kerb ring, flower ring, monument column, little trees ----
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, 0.24, 72), [std("#cfcbc2", 0.85), stdMap(rep(grassTex("#5fae2e"), 3, 3)), std("#cfcbc2")]);
  isl.position.y = 0.12; isl.receiveShadow = true; isl.userData.ink = 0.0016; R.add(isl);
  for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; bt.add(boxUV((TAU * RI) / 64 + 0.03, 0.26, 0.32, 1), i % 2 ? kerbM : std("#ecebe6", 0.8), Math.sin(a) * (RI - 0.1), 0.13, -Math.cos(a) * (RI - 0.1), a + Math.PI); }
  const bed = new THREE.Mesh(new THREE.RingGeometry(RI - 2.3, RI - 0.8, 64).rotateX(-Math.PI / 2), stdMap(rep(dirtTex("#6b4a30", "rd"), 3, 3))); bed.position.y = 0.25; bed.userData.noInk = true; bed.receiveShadow = true; R.add(bed);
  const flowerCols = ["#e8343c", "#ffd23a", "#b04fd8", "#ffffff", "#ff7aa8", "#ff8a2a"].map((c) => std(c, 0.7));
  const fg = new THREE.SphereGeometry(0.13, 7, 5);
  for (let i = 0; i < 420; i++) { const a = (i / 420) * TAU * 3 + (i % 7) * 0.13, r = RI - 2.1 + ((i * 37) % 13) / 10; bt.add(fg, flowerCols[Math.floor(i / 3) % 6], Math.sin(a) * r, 0.33 + ((i * 11) % 5) * 0.02, -Math.cos(a) * r); }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.1; bush(R, Math.sin(a) * (RI - 3.2), -Math.cos(a) * (RI - 3.2), 0.55, TREE_COL.broad[i % 3], i + 40); }
  // monument: stepped Portland-stone plinth, column, gilded ball + a brass plaque
  const stone = std("#ece4d2", 0.75), gold = new THREE.MeshPhysicalMaterial({ color: "#e0b03a", metalness: 0.9, roughness: 0.25, clearcoat: 1 });
  Bs(R, 3.4, 0.4, 3.4, stone, 0, 0.24, 0, 0.05); Bs(R, 2.6, 0.4, 2.6, stone, 0, 0.64, 0, 0.05); Bs(R, 1.7, 2.0, 1.7, stone, 0, 1.04, 0, 0.06); Bs(R, 2.0, 0.3, 2.0, stone, 0, 3.0, 0, 0.05);
  cyl(R, 0.48, 0.58, 7.5, stone, 0, 7.05, 0, 24); Bs(R, 1.4, 0.4, 1.4, stone, 0, 10.8, 0, 0.05); const ball = mesh(new THREE.SphereGeometry(0.62, 28, 18), gold, 0, 11.9, 0, R); ball.userData.ink = 0.002;
  for (const a of [0, 90, 180, 270]) { const [x, z] = bpos((a + 0) * D2R, 0.86); panel(R, 1.1, 0.55, new THREE.MeshStandardMaterial({ map: monumentPlaque(), roughness: 0.4, metalness: 0.4 }), x * 1.005, 2.1, z * 1.005, Math.atan2(x, z)); }
  // ---- chevron boards facing each entry, island lamps ----
  for (const b of [0, 90, 180, 270]) { const [x, z] = bpos(b * D2R, RI - 0.7), ry = Math.atan2(x, z);
    const ch = panel(R, 2.6, 0.95, new THREE.MeshStandardMaterial({ map: chevronTex(), roughness: 0.4, emissive: "#ffffff", emissiveMap: chevronTex(), emissiveIntensity: 0.18 }), x, 1.25, z, ry);
    for (const s of [-1, 1]) { const px = x + Math.cos(ry) * s * 1.0, pz = z - Math.sin(ry) * s * 1.0; bt.add(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), metal("#9aa0a8", 0.4), px - Math.sin(ry) * 0.05, 0.85, pz - Math.cos(ry) * 0.05); }
    B(R, 2.7, 1.05, 0.05, "#2a2c30", x - Math.sin(ry) * 0.04, 1.25, z - Math.cos(ry) * 0.04).rotation.y = ry; ch.position.y = 1.25; }
  for (const b of [45, 225]) { const [x, z] = bpos(b * D2R, RI - 1.2); lampPost(bt, x, z, Math.atan2(x, z), 7.8, 0.24); }

  // ---- arms: splitter islands, keep-left bollards, markings, signs ----
  const bollardFace = litMap(keepLeftTex(), 1.25), giveM = new THREE.MeshStandardMaterial({ map: giveWayTex(), transparent: true, alphaTest: 0.2, roughness: 0.4, emissive: "#ffffff", emissiveMap: giveWayTex(), emissiveIntensity: 0.15 });
  const rbM = new THREE.MeshStandardMaterial({ map: rbSignTex(), transparent: true, alphaTest: 0.2, roughness: 0.4, emissive: "#ffffff", emissiveMap: rbSignTex(), emissiveIntensity: 0.15 });
  const arrL = decalMat(laneArrowTex("leftahead")), arrA = decalMat(laneArrowTex("ahead")), tri = decalMat(triMarkTex()), slow = decalMat(roadWordTex("SLOW"));
  for (const bd of [0, 90, 180, 270]) {
    const b = bd * D2R, u = bpos(b, 1), L: [number, number] = [Math.cos(b), Math.sin(b)], ry = Math.atan2(u[0], u[1]);
    const at = (d: number, l: number): [number, number] => [u[0] * d + L[0] * l, u[1] * d + L[1] * l];
    // splitter island (raised, kerbed, paved) + bollard
    const s0 = RO + 1.2, s1 = RO + 12; { const [x, z] = at((s0 + s1) / 2, 0); const isl2 = B(R, 1.8, 0.2, s1 - s0, std("#d0ccc2", 0.85), x, 0.1, z, 0.12); isl2.rotation.y = ry; }
    { const [x, z] = at(s0 + 0.6, 0); bt.add(new THREE.CylinderGeometry(0.3, 0.34, 1.0, 16), std("#f4f4f2", 0.4), x, 0.7, z); bt.add(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 16), std("#1d2a44", 0.5), x, 1.22, z);
      const pf = panel(R, 0.42, 0.42, bollardFace, x + u[0] * -0.31, 0.75, z + u[1] * -0.31, ry + Math.PI); pf.userData.noInk = true;
      const [x2, z2] = at(s1 - 1.2, 0); bt.add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), metal("#9aa0a8", 0.4), x2, 1.3, z2);
      panel(R, 0.9, 0.9, rbM, x2 - u[0] * 0.06, 2.3, z2 - u[1] * 0.06, ry); }
    // give-way sign on the left verge of the entry
    { const [x, z] = at(RO + 6, AW + 0.9); bt.add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), metal("#9aa0a8", 0.4), x, 1.3, z); panel(R, 0.95, 0.95, giveM, x + u[0] * 0.06, 2.3, z + u[1] * 0.06, ry); }
    // give-way double broken lines on the entry (along the ring edge)
    for (const rr of [RO + 0.3, RO + 0.85]) for (let l = 1.3; l < AW - 0.2; l += 0.9) { const [x, z] = at(Math.sqrt(rr * rr - l * l) + 0, l); paint.add(FQ(0.55, 0.2), white, x, 0.025, z, ry); }
    // lane lines: entry divider, exit divider, splitter edge lines, centre line further out
    for (let d = RO + 2; d < LIM; d += 6) { for (const l of [4, -4]) { const [x, z] = at(d, l); paint.add(FQ(0.12, 2.8), white, x, 0.025, z, ry); } }
    for (let d = s1 + 1; d < LIM; d += 4.5) { const [x, z] = at(d, 0); paint.add(FQ(0.12, d < s1 + 16 ? 4.2 : 2.2), white, x, 0.025, z, ry); }
    for (let d = s1; d < s1 + 16; d += 1.6) { const [x, z] = at(d + 0.8, 0.2); paint.add(FQ(0.18, 1.4), white, x, 0.026, z, ry + 0.7); }
    for (const l of [1.15, -1.15]) { const [x, z] = at((s0 + s1 + 16) / 2, l * (1 + 0)); paint.add(FQ(0.12, s1 + 16 - s0), white, x, 0.025, z, ry); }
    // painted arrows, give-way triangles, SLOW
    for (const [l, m] of [[5.5, arrL], [2.5, arrA]] as [number, THREE.Material][]) { const [x, z] = at(RO + 17, l); flat(R, 0.9, 4.2, m, x, 0.03, z, ry).userData.noInk = true;
      const [x2, z2] = at(RO + 7, l); flat(R, 1.4, 3.0, tri, x2, 0.03, z2, ry); }
    { const [x, z] = at(RO + 26, 4); flat(R, 4.6, 4.5, slow, x, 0.03, z, ry); }
  }
  // ring lane divider (dashed circle) + clockwise arrows painted on both circulating lanes
  for (const bd of [20, 65, 110, 155, 200, 245, 290, 335]) for (const rr of [RIN + 0.2, ROUT]) { const b = bd * D2R, [x, z] = bpos(b, rr); flat(R, 0.9, 4.0, arrA, x, 0.03, z, Math.atan2(-Math.cos(b), -Math.sin(b))); }
  for (let i = 0; i < 90; i++) { if (i % 2) continue; const a = (i / 90) * TAU, [x, z] = bpos(a, 13.1); paint.add(FQ(0.12, 0.9 * (TAU * 13.1) / 90), white, x, 0.025, z, a + Math.PI / 2); }

  // ---- terraced houses along every arm (both sides), corner shops nearest the ring ----
  const shops: [string, string, [string, string]][] = [["FISH & CHIPS", "#1d4f9a", ["#1d4f9a", "#f4f1e8"]], ["CORNER SHOP", "#1f7a3a", ["#2a8a42", "#f4f1e8"]], ["TheGeocist", "#c2261c", ["#c2261c", "#f4f1e8"]], ["BAKERY", "#7a3f1c", ["#e07a2a", "#fff3dc"]],
    ["LAUNDRETTE", "#2a6aa8", ["#2a6aa8", "#eef4fa"]], ["CAFÉ", "#1e1e24", ["#c22a3a", "#ffffff"]], ["FLORIST", "#6a2f8a", ["#8a3fb0", "#f8eefc"]], ["NEWSAGENT", "#8a1a24", ["#2a2a30", "#e8c44a"]]];
  let seed = 1, shopI = 0;
  for (const bd of [0, 90, 180, 270]) for (const s of [-1, 1]) {
    const b = bd * D2R, u = bpos(b, 1), L: [number, number] = [Math.cos(b), Math.sin(b)];
    const nx = -L[0] * s, nz = -L[1] * s, ry = Math.atan2(nx, nz);   // facade faces the arm's centre line
    let d = 23.2; const hw = 5.4, H0 = 7.2;
    while (d < 112) { const H = H0 + ((seed * 7) % 3) * 0.35, x = u[0] * d + L[0] * s * FD, z = u[1] * d + L[1] * s * FD; const f = new Frame(bt, x, z, ry, YP);
      const isShop = d < 25; house(f, hw, H, 9, seed, { stuccoGround: seed % 3 === 0, lights: 0.4, shop: isShop });
      if (isShop) { const S = shops[shopI++ % shops.length]; shopFront(R, f, hw, S[0], S[1], seed, S[2]); }
      seed++; d += hw; }
    // end gables (at the ring end of each row)
  }
  // back gardens (grass) + garden trees between the rows
  const gm = stdMap(rep(grassTex("#58a52c"), 12, 30), { roughness: 0.95 });
  for (const bd of [0, 90, 180, 270]) for (const s of [-1, 1]) { const b = bd * D2R, u = bpos(b, 1), L = [Math.cos(b), Math.sin(b)], dm = 67, lm = FD + 9 + 9;
    const o = flat(R, 18, 90, gm, u[0] * dm + L[0] * s * lm, YP + 0.01, u[1] * dm + L[1] * s * lm, Math.atan2(u[0], u[1])); o.userData.noInk = true;
    for (let d = 30; d < 108; d += 13) { const k = (bd + d + s * 5) % 4; tree(R, k === 0 ? "oak" : "broad", u[0] * d + L[0] * s * (FD + 14 + (d % 3) * 2), u[1] * d + L[1] * s * (FD + 14 + (d % 3) * 2), 1.0 + (d % 4) * 0.12, d + bd, YP); } }
  // pavement trees + lamps along the arms
  for (const bd of [0, 90, 180, 270]) for (const s of [-1, 1]) { const b = bd * D2R, u = bpos(b, 1), L = [Math.cos(b), Math.sin(b)], ry = Math.atan2(-L[0] * s, -L[1] * s);
    for (let d = 30; d < 120; d += 24) lampPost(bt, u[0] * d + L[0] * s * (AW + 0.6), u[1] * d + L[1] * s * (AW + 0.6), ry, 7.6, YP);
    for (let d = 40; d < 120; d += 24) { tree(R, "broad", u[0] * d + L[0] * s * (AW + 2.4), u[1] * d + L[1] * s * (AW + 2.4), 0.85, d * 3 + bd + s, YP); bt.add(boxUV(1.2, 0.04, 1.2, 1), metal("#2a2c30", 0.6), u[0] * d + L[0] * s * (AW + 2.4), YP + 0.02, u[1] * d + L[1] * s * (AW + 2.4)); } }
  // lamps around the ring
  for (const bc of [45, 135, 225, 315]) for (const o of [-17, 0, 17]) { const a = (bc + o) * D2R, [x, z] = bpos(a, RO + 0.9); lampPost(bt, x, z, Math.atan2(-x, -z), 8, YP); }
  // corner furniture: red phone box, pillar box, bus shelter (with ad + sticker), benches, bins, bollards, trees
  const red = new THREE.MeshPhysicalMaterial({ color: "#d0141e", roughness: 0.3, clearcoat: 1 });
  { const [x, z] = bpos(135 * D2R, RO + 4.2); const ph = new THREE.Group(); ph.position.set(x, YP, z); ph.rotation.y = Math.atan2(-x, -z); R.add(ph);
    Bs(ph, 1.0, 2.5, 1.0, red, 0, 0, 0, 0.05); Bs(ph, 1.1, 0.25, 1.1, red, 0, 2.5, 0, 0.08); B(ph, 0.6, 0.18, 0.06, lit("#fff6e0", 1.3), 0, 2.38, 0.52);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) B(ph, 0.2, 0.32, 0.03, std("#20303a", 0.2), -0.24 + i * 0.24, 0.7 + j * 0.4, 0.5, 0.01); }
  { const [x, z] = bpos(225 * D2R, RO + 3.2); cyl(R, 0.32, 0.32, 1.3, red, x, YP + 0.65, z, 18); cyl(R, 0.38, 0.35, 0.22, red, x, YP + 1.38, z, 18); B(R, 0.3, 0.05, 0.05, "#111", x + 0.2, YP + 1.05, z + 0.22); }
  { const [x, z] = bpos(48 * D2R, RO + 4.6), ry = Math.atan2(-x, -z), sg = new THREE.Group(); sg.position.set(x, YP, z); sg.rotation.y = ry; R.add(sg);
    for (const sx of [-1.8, 1.8]) Bs(sg, 0.08, 2.5, 0.08, metal("#2a2c30", 0.4), sx, 0, -0.6); Bs(sg, 3.9, 0.12, 1.5, std("#2a2c30", 0.4), 0, 2.5, -0.1, 0.03);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 0.04), new THREE.MeshPhysicalMaterial({ color: "#bfe0f0", transparent: true, opacity: 0.25, roughness: 0.05 })); gl.position.set(0, 1.3, -0.65); sg.add(gl);
    panel(sg, 1.3, 1.9, litMap(busAdTex(), 1.1), 1.9, 1.35, -0.55, Math.PI / 2); B(sg, 2.4, 0.08, 0.4, woodTexM(), 0, 0.55, -0.4); sticker(sg, 0.5, -1.74, 1.6, -0.55, Math.PI / 2); }
  for (const bc of [135, 315]) { const [x, z] = bpos(bc * D2R, RO + 2.5); const ry = Math.atan2(-x, -z); const bn = new THREE.Group(); bn.position.set(x, YP, z); bn.rotation.y = ry; R.add(bn);
    for (const i of [0, 1, 2]) Bs(bn, 1.8, 0.07, 0.14, woodTexM(), 0, 0.45, -0.2 + i * 0.16, 0.02); Bs(bn, 1.8, 0.4, 0.07, woodTexM(), 0, 0.55, -0.3, 0.02); for (const sx of [-0.8, 0.8]) Bs(bn, 0.07, 0.45, 0.5, metal("#222", 0.4), sx, 0, -0.1); }
  for (const bc of [30, 60, 120, 150, 210, 240, 300, 330]) { const [x, z] = bpos(bc * D2R, RO + 0.7); bt.add(new THREE.CylinderGeometry(0.11, 0.13, 0.9, 10), std("#1b1c20", 0.4), x, YP + 0.45, z); bt.add(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), std("#d9b44a", 0.4), x, YP + 0.78, z); }
  for (const bc of [70, 200, 290]) { const [x, z] = bpos(bc * D2R, RO + 3.6); cyl(R, 0.28, 0.24, 0.9, std("#1f4a2a", 0.5), x, YP + 0.45, z, 14); cyl(R, 0.3, 0.3, 0.08, std("#2a2a2a"), x, YP + 0.92, z, 14); }
  for (const bc of [20, 160, 250, 340, 110]) { const [x, z] = bpos(bc * D2R, RO + 5.5); tree(R, "broad", x, z, 0.95, bc, YP); }
  // the hire hatch's kerb: a lamp post with a subscribe sticker next to where it is parked
  lampPost(bt, -AW - 0.6, PARK.z - 2.5, Math.PI / 2, 7.6, YP); sticker(R, 0.5, -AW - 0.45, 1.75, PARK.z - 2.5, Math.PI / 2);
  // distant skyline (lit windows) + hills
  const tw = new THREE.MeshStandardMaterial({ color: "#7c86a8", roughness: 0.6, emissive: "#ffffff", emissiveMap: towerTex(), emissiveIntensity: 0.6, map: towerTex() });
  for (let i = 0; i < 14; i++) { const a = (-50 + i * 9) * D2R, r = 240 + (i % 3) * 40, h = 30 + ((i * 37) % 5) * 14; const [x, z] = bpos(a, r); const m = Bs(R, 14 + (i % 3) * 5, h, 14, tw, x, 0, z, 0.4); m.rotation.y = a; m.userData.noInk = true; }
  hills(R, { r: 330, h: 36, col: "#5a9a48", n: 18, seed: 7 });
  bt.flush(R); paint.flush(R, false);

  // ---- vehicles ----
  const hero = makeCar("hatch", { color: "#f4f4f1", plate: "LH21 TXS", plateStyle: "uk", rhd: true, interior: true });
  addDashboard(hero, { rhd: true, mph: 0, rpm: 0.9, gear: "D", msg1: "WELCOME TO THE UK", msg2: "DRIVE ON THE LEFT" }); R.add(hero); heroA = hero;
  const ud = hero.userData; EYE = ud.eye.clone(); FEET_Y = EYE.y - 0.12 - 0.395 * 2.6 * DS; SEAT = ud.driverSeat.clone(); PSEAT = (ud.passengerSeat ?? SEAT.clone().setZ(-SEAT.z)).clone(); PEYE = EYE.clone().setZ(-EYE.z);
  const night = makeCar("hatch", { color: "#f4f4f1", plate: "LH21 TXS", plateStyle: "uk", rhd: true, interior: true, lights: true });
  addDashboard(night, { rhd: true, mph: 14, rpm: 1.6, gear: "D", msg1: "LAP 7", msg2: "EXIT MISSED" }); R.add(night); heroN = night; setLights(night, true);
  // a sat-nav on the night car's windscreen showing LAP 7 (faces back toward the passenger seat)
  { const sn = new THREE.Group(); sn.position.set(EYE.x + 0.66, EYE.y - 0.12, -0.02); night.add(sn); sn.rotation.y = -Math.PI / 2 - 0.55;
    B(sn, 0.25, 0.165, 0.03, "#121316", 0, 0, -0.012, 0.012); const scr = panel(sn, 0.23, 0.144, litMap(satnavTex(), 1.25), 0, 0, 0.005); scr.userData.noInk = true; cyl(sn, 0.012, 0.012, 0.12, "#121316", 0, -0.12, -0.02, 8); }
  const cabin = new THREE.PointLight("#9cc0ff", 1.6, 3.2, 1.5); cabin.position.set(EYE.x + 0.5, EYE.y - 0.15, 0); night.add(cabin);
  const warm = new THREE.PointLight("#ffd9b0", 1.2, 3.5, 1.5); warm.position.set(EYE.x + 0.2, EYE.y + 0.1, 0); hero.add(warm);
  // ring traffic (clockwise) + its drivers
  const mk = (type: string, color: string, lane: "out" | "in", b0: number, v: number, plate: string, swerve = 3.4): Tr => {
    const g = type === "bus" ? doubleDecker({ color: "#d4121e" }) : makeCar(type as "sedan", { color, plate, plateStyle: "uk", rhd: true, lights: true }); R.add(g);
    const r = lane === "out" ? (type === "bus" ? ROUT + 0.4 : ROUT) : RIN; const c: Tr = { g, r, b0: b0 * D2R, w: v / r, lane, swerve }; traffic.push(c); return c; };
  const hb = (() => { const h = hcAt(rbDist(MEET_T)); return Math.atan2(h.x, -h.z) / D2R; })();
  const w0 = (8 / ROUT) / D2R * (MEET_T - 13.9);
  mk("sedan", "#c8102e", "out", hb - w0 - 4, 8, "RD19 ZPX");
  mk("bus", "#d4121e", "out", hb - w0 - 62, 8, "", 2.2);
  mk("suv", "#c9ccd2", "out", hb - w0 - 128, 8, "KX66 LMN");
  mk("van", "#ece6d6", "out", hb - w0 - 205, 8, "BV70 QQT");
  mk("cab", "#16161a", "in", 40, 6.2, "TAXI 1");
  mk("hatch", "#2456b8", "in", 140, 6.2, "MN18 OPA");
  mk("kei", "#3aa357", "in", 250, 6.2, "YT20 BBQ");
  mk("classic", "#e8c44a", "in", 320, 6.2, "OLD 1E");
  // arm traffic: queued at the west give-way, leaving north, approaching from the east
  const arm: { g: THREE.Group; f: (t: number) => Pose }[] = [];
  const am = (type: string, color: string, f: (t: number) => Pose) => { const g = makeCar(type as "sedan", { color, plateStyle: "uk", rhd: true, lights: true }); R.add(g); arm.push({ g, f }); };
  am("sedan", "#2b2f3a", () => ({ x: -(RO + 3.2), z: -4.6, yaw: 0 }));
  am("hatch", "#d9682a", () => ({ x: -(RO + 9.6), z: -4.4, yaw: 0 }));
  am("suv", "#5a6e8a", (t) => ({ x: -4.6, z: -(RO + 2 + ((9 * (t - 13.9) + 300) % 90)), yaw: Math.PI / 2 }));
  am("sedan", "#8a1a24", (t) => ({ x: Math.max(RO + 3.5, 60 - 8 * (t - 13.9)), z: 4.4, yaw: Math.PI }));
  am("cab", "#16161a", (t) => ({ x: 4.6, z: RO + 6 + ((8 * (t - 13.9) + 200) % 90), yaw: -Math.PI / 2 }));

  return { root: R, update: ({ t, shot }: Ctx) => {
    const k = shot.key;
    hero.visible = k !== "why"; night.visible = k === "why";
    const hp = heroPose(k, t); place(hero, hp);
    openDoor(hero, "fl", k === "nowheel" ? 1 : 0); setLights(hero, k === "roundabout");
    spinWheels(hero, k === "roundabout" ? rbDist(t) : k === "wipers" ? PARK.z - approach(t).z : 0);
    // wipers shot: stalk flick at 11.6, indicator + cluster arrow blinking, wipers sweep (strokes centred on 12.45 / 13.05 / 13.65)
    const flick = k === "wipers" ? smooth(11.52, 11.66, t) : 0; setStalk(hero, flick);
    const blink = k === "wipers" && t > 11.6 && Math.floor((t - 11.6) * 2.6) % 2 === 0; setClusterArrow(hero, blink); setIndicator(hero, "r", blink);
    const wp = k === "wipers" && t > 12.15 ? 0.5 * (1 - Math.cos((Math.PI * (t - 12.15)) / 0.6)) : 0; setWipers(hero, wp * 1.55);
    for (const c of traffic) { const p = ringPose(c, t, k); place(c.g, p); c.g.visible = k === "roundabout" || k === "why"; spinWheels(c.g, c.w * c.r * t); }
    for (const a of arm) { place(a.g, a.f(t)); a.g.visible = k === "roundabout" || k === "why"; }
    if (k === "why") { const np = nightPose(t); place(night, np); spinWheels(night, t * 6.2); setClusterArrow(night, Math.floor(t * 2.4) % 2 === 0); setIndicator(night, "l", Math.floor(t * 2.4) % 2 === 0); }
  } };
}
const woodTexM = () => std("#8a5a32", 0.8);
const towerTex = () => ctex("rd_tower", 256, 512, (g, r) => { g.fillStyle = "#30364a"; g.fillRect(0, 0, 256, 512); for (let y = 8; y < 512; y += 22) for (let x = 8; x < 256; x += 20) { g.fillStyle = r() < 0.4 ? "#ffd98a" : "#3c4560"; g.fillRect(x, y, 12, 14); } });

// =====================================================================================
// build: UK motorway at night (gantry "PATH DEPENDENCE")
// =====================================================================================
const MW = 14.4, GZ = -46;
const gantryTex = () => ctex("rd_pathdep", 1024, 512, (g) => {
  g.fillStyle = "#0b7a3e"; g.beginPath(); g.roundRect(0, 0, 1024, 512, 26); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.beginPath(); g.roundRect(14, 14, 996, 484, 18); g.stroke();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "PATH", 512, 150, 190, 900, LAT, "900"); fit(g, "DEPENDENCE", 512, 315, 150, 920, LAT, "900");
  g.fillStyle = "#ffcf3a"; g.beginPath(); g.roundRect(330, 400, 364, 78, 12); g.fill(); g.fillStyle = "#111"; fit(g, "KEEP LEFT  ↑", 512, 440, 54, 340, LAT, "900");
});
const gantry2Tex = () => ctex("rd_gantry2", 768, 512, (g) => {
  g.fillStyle = "#0b7a3e"; g.beginPath(); g.roundRect(0, 0, 768, 512, 24); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 12; g.beginPath(); g.roundRect(12, 12, 744, 488, 16); g.stroke();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 384, 150, 120, 680, LAT, "900"); fit(g, "1066 ← → 1835", 384, 280, 72, 660, LAT, "800");
  g.fillStyle = "#1f5fbf"; g.beginPath(); g.roundRect(244, 360, 280, 100, 14); g.fill(); g.fillStyle = "#fff"; fit(g, "↗ EXIT 1", 384, 412, 60, 260, LAT, "900");
});
const matrixTex = (s: string) => ctex("rd_matrix" + s, 256, 256, (g) => { g.fillStyle = "#060606"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#ff3a2a"; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 100, 0, TAU); g.stroke();
  g.fillStyle = "#ffd25a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, s, 128, 132, 110, 150, LAT, "900"); for (let i = 0; i < 400; i++) { g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect((i % 20) * 13, Math.floor(i / 20) * 13, 3, 256); } });
type Streak = { m: THREE.Mesh; x: number; v: number; z0: number; len: number };
function buildMW(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch();
  const grass = stdMap(rep(grassTex("#4f9a2c"), 120, 120), { roughness: 0.95 }); flat(R, 800, 800, grass, 0, -0.02, -200).userData.noInk = true;
  // two carriageways: hard shoulder (left) + 3 lanes; white lane dashes, solid edge lines, yellow line by the central barrier, red/amber studs
  const rt = roadTex("ukmw", [[0.6 / MW, 0.012, "#f2c531", 0, 0], [4.2 / MW, 0.011, "#f4f4f0", 150, 300], [7.8 / MW, 0.011, "#f4f4f0", 150, 300], [11.3 / MW, 0.016, "#f4f4f0", 0, 0]], "#6a6b72");
  for (const s of [1, -1]) { const o = flat(R, MW, 700, stdMap(rep(rt, 1, 700 / 40), { roughness: 0.85 }), s * (MW / 2 + 0.5), 0.0, -250); if (s < 0) o.rotation.z = Math.PI; o.userData.noInk = true; }
  for (const s of [1, -1]) for (let z = 60; z > -500; z -= 6) { bt.add(boxUV(0.12, 0.04, 0.16, 1), lit(s ? "#ffb21a" : "#ff2a1a", 1.6), s * 1.1, 0.02, z); bt.add(boxUV(0.12, 0.04, 0.16, 1), lit("#ff3020", 1.5), s * 11.9, 0.02, z); }
  // central concrete barrier
  const jb = new THREE.Shape([new THREE.Vector2(-0.34, 0), new THREE.Vector2(-0.3, 0.08), new THREE.Vector2(-0.2, 0.3), new THREE.Vector2(-0.09, 0.9), new THREE.Vector2(0.09, 0.9), new THREE.Vector2(0.2, 0.3), new THREE.Vector2(0.3, 0.08), new THREE.Vector2(0.34, 0)]);
  const jm = new THREE.Mesh(new THREE.ExtrudeGeometry(jb, { depth: 600, bevelEnabled: false }), stdMap(rep(concreteTex(), 0.5, 0.5), { roughness: 0.92 })); jm.position.set(0, 0, -540); jm.castShadow = jm.receiveShadow = true; jm.userData.ink = 0.0025; R.add(jm);
  for (let z = 56; z > -500; z -= 10) for (const s of [1, -1]) bt.add(rbox(0.04, 0.1, 0.16, 0.01), lit("#ffb21a", 1.6), s * 0.17, 0.65, z, 0, s * 0.42);
  // verge: armco barriers + marker posts, embankments, tree walls
  for (const s of [1, -1]) { const x = s * (MW + 1.6); B(R, 0.08, 0.32, 600, metal("#b9bec6", 0.35), x, 0.62, -240, 0.03);
    for (let z = 58; z > -540; z -= 2.5) bt.add(rbox(0.12, 0.7, 0.12, 0.02), std("#8d9299", 0.6), x + s * 0.1, 0.35, z);
    for (let z = 50; z > -500; z -= 25) { bt.add(boxUV(0.14, 1.1, 0.14, 1), std("#f4f4f2", 0.5), x + s * 1.2, 0.55, z); bt.add(boxUV(0.15, 0.12, 0.15, 1), lit(s > 0 ? "#ff3020" : "#ffb21a", 1.5), x + s * 1.2, 0.98, z); } }
  let n = 0; for (const s of [1, -1]) for (let z = 50; z > -360; z -= 8 + (n % 3) * 3) { n++; tree(R, n % 4 ? "broad" : "oak", s * (MW + 7 + (n % 5) * 2.4), z, 1.5 + (n % 4) * 0.3, n); if (n % 2) bush(R, s * (MW + 4.5), z - 3, 1.1, TREE_COL.broad[n % 3], n); }
  const fm = new THREE.MeshStandardMaterial({ color: "#3d8f2a", roughness: 0.95, vertexColors: true });
  for (const s of [1, -1]) for (let z = 50; z > -500; z -= 7) for (let k = 0; k < 2; k++) { const rr = 3 + (((z * 7 + k * 13) % 5) + 5) % 5 * 0.6; bt.add(lumpy(rr, z + k, 3), fm, s * (MW + 18 + k * 7 + ((z * 3) % 4)), rr * 1.6 + k, z + k * 2, 0, 0, 0, 1); }
  // central lighting columns (twin arms) with glowing heads
  const gmM = metal("#a9aeb6", 0.4);
  for (let z = 40; z > -500; z -= 40) { cyl(R, 0.1, 0.15, 12, gmM, 0, 6.9, z, 10); for (const s of [1, -1]) { B(R, 2.6, 0.1, 0.1, gmM, s * 1.3, 12.7, z, 0.03); B(R, 0.9, 0.18, 0.36, "#d9dce0", s * 2.6, 12.6, z, 0.06);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.26), lit("#ffe0a0", 2.8)); l.position.set(s * 2.6, 12.5, z); l.userData.noInk = true; R.add(l); } }
  // pools of lamp light on the road
  const pool = new THREE.MeshBasicMaterial({ map: ctex("rd_pool", 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,214,150,0.5)"); gr.addColorStop(1, "rgba(255,214,150,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  pool.userData.noInk = true; for (let z = 40; z > -400; z -= 40) for (const s of [1, -1]) flat(R, 13, 16, pool, s * 5.5, 0.03, z);
  // THE GANTRY: two lattice legs, a deep box truss across the northbound (left) carriageway, the big sign + a second sign, lane signals, walkway, lamps
  const gx0 = -MW - 2.6, gx1 = 1.6, gw = gx1 - gx0, gc = (gx0 + gx1) / 2, gy = 7.4;
  for (const x of [gx0, gx1]) { for (const dz of [-0.5, 0.5]) for (const dx of [-0.5, 0.5]) bt.add(boxUV(0.18, gy + 2.6, 0.18, 1), gmM, x + dx, (gy + 2.6) / 2, GZ + dz);
    for (let y = 0.6; y < gy + 2.2; y += 1.0) for (const dz of [-0.5, 0.5]) bt.add(new THREE.BoxGeometry(0.06, 1.4, 0.06), gmM, x, y + 0.5, GZ + dz, Math.PI / 2, 0.78);
    Bs(R, 1.8, 0.5, 1.8, "#cfcac0", x, 0, GZ); }
  for (const y of [gy, gy + 2.4]) for (const dz of [-0.5, 0.5]) bt.add(boxUV(gw + 1, 0.16, 0.16, 1), gmM, gc, y, GZ + dz);
  for (let x = gx0; x < gx1; x += 1.2) for (const dz of [-0.5, 0.5]) { bt.add(boxUV(0.08, 2.4, 0.08, 1), gmM, x, gy + 1.2, GZ + dz); bt.add(new THREE.BoxGeometry(0.06, 2.7, 0.06), gmM, x + 0.6, gy + 1.2, GZ + dz, 0, 0.46); }
  const signM = new THREE.MeshStandardMaterial({ map: gantryTex(), roughness: 0.45, emissive: "#ffffff", emissiveMap: gantryTex(), emissiveIntensity: 0.55 });
  B(R, 8.4, 4.3, 0.16, "#4d535b", -8.0, gy + 1.0, GZ + 0.62); panel(R, 8.2, 4.1, signM, -8.0, gy + 1.0, GZ + 0.72);
  B(R, 4.6, 3.1, 0.16, "#4d535b", -1.6, gy + 1.0, GZ + 0.62); panel(R, 4.5, 3.0, new THREE.MeshStandardMaterial({ map: gantry2Tex(), roughness: 0.45, emissive: "#ffffff", emissiveMap: gantry2Tex(), emissiveIntensity: 0.5 }), -1.6, gy + 1.0, GZ + 0.72);
  // sign lights (on a bar under the sign, glowing)
  for (const x of [-11, -8, -5, -2.6, -0.6]) { B(R, 0.5, 0.14, 0.5, "#30343a", x, gy - 1.45, GZ + 1.4); const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.4), lit("#fff4d8", 3)); l.position.set(x, gy - 1.53, GZ + 1.4); l.userData.noInk = true; R.add(l); bt.add(boxUV(0.06, 0.06, 0.9, 1), gmM, x, gy - 1.42, GZ + 0.95); }
  // lane signals (smart motorway) hanging under the truss over each lane
  for (const [x, s] of [[-12.3, "50"], [-9.0, "50"], [-5.4, "50"], [-1.8, "50"]] as [number, string][]) { B(R, 1.3, 1.3, 0.3, "#1b1d22", x, gy - 0.55, GZ - 0.1, 0.05); panel(R, 1.15, 1.15, litMap(matrixTex(s), 1.4), x, gy - 0.55, GZ + 0.06); }
  B(R, gw, 0.08, 1.2, "#5d636b", gc, gy - 0.1, GZ + 0.9);
  sticker(R, 0.5, gx0 + 0.55, 1.6, GZ + 0.6, Math.PI / 2 * 0);
  // a little emergency phone box on the verge (orange), distance marker
  Bs(R, 0.5, 1.2, 0.4, "#ff8a1a", -MW - 3.2, 0, GZ + 20, 0.05); panel(R, 0.4, 0.3, litMap(ctex("rd_sos", 128, 96, (g) => { g.fillStyle = "#ff8a1a"; g.fillRect(0, 0, 128, 96); g.fillStyle = "#111"; g.font = `900 46px ${LAT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SOS", 64, 50); }), 1.0), -MW - 3.2, 0.95, GZ + 20.21);
  hills(R, { r: 420, h: 50, col: "#3d6e3a", n: 18, seed: 9 });
  bt.flush(R);
  // traffic + light streaks: northbound (left, away, red tails) / southbound (right, toward us, white heads)
  const cars: { g: THREE.Group; x: number; z0: number; v: number }[] = [];
  ["#f2f2f4", "#2b2f3a", "#c9ccd2", "#1f4fa8", "#8a1020", "#e8e4da", "#3b6e3a", "#d9d2c0"].forEach((c, i) => {
    const away = i % 2 === 0, g = makeCar((["suv", "sedan", "hatch", "van"] as const)[i % 4], { color: c, plateStyle: "uk", rhd: true, lights: true }); g.rotation.y = away ? Math.PI / 2 : -Math.PI / 2; setLights(g, true); R.add(g);
    cars.push({ g, x: (away ? -1 : 1) * [9.6, 6.0, 2.6][i % 3], z0: -10 - i * 21, v: away ? -24 - (i % 3) * 3 : 26 + (i % 3) * 3 });
  });
  const streaks: Streak[] = [], sg = new THREE.BoxGeometry(0.16, 0.1, 1);
  for (let i = 0; i < 44; i++) { const away = i % 2 === 0, lane = [9.6, 6.0, 2.6][i % 3], side = (i >> 1) % 2 ? 0.62 : -0.62, len = 14 + (i % 5) * 4;
    const m = new THREE.Mesh(sg, lit(away ? "#ff2a1a" : "#fff0d0", away ? 3.2 : 3.6)); m.userData.noInk = true; m.castShadow = false; m.scale.z = len; R.add(m);
    streaks.push({ m, x: (away ? -1 : 1) * lane + side, v: away ? -46 - (i % 4) * 6 : 50 + (i % 4) * 6, z0: -(i * 37) % 260, len }); m.position.y = away ? 0.72 : 0.62; }
  return { root: R, update: ({ t }: Ctx) => {
    for (const c of cars) { const z = ((((c.z0 + c.v * t) % 200) + 200) % 200) - 170; c.g.position.set(c.x, 0, z); spinWheels(c.g, Math.abs(c.v) * t); }
    for (const s of streaks) { const z = ((((s.z0 + s.v * t) % 260) + 260) % 260) - 200; s.m.position.set(s.x, s.m.position.y, z); }
  } };
}

// =====================================================================================
// shots (camera on absolute time so they cut the same in the dev sandbox and the final film)
// =====================================================================================
const T = (k: string, t: number, l: V3) => W(heroPose(k, t), l);
/** a camera riding in the car: [time, local pos, local look, fov, roll] keys, converted to world each frame */
const rideCam = (k: string, ks: [number, V3, V3, number, number][]) => (_u: number, t: number): Cam => {
  const c = keys(ks.map(([tt, p, l, f, r]) => [tt, p, l, f, r]))(_u, t); return { pos: T(k, t, c.pos), look: T(k, t, c.look), fov: c.fov, roll: c.roll };
};
const tourist = (pose: string, face: string, x = 0, z = 0): Act => ({ k: `tourist_${pose}_${face}`, x: SEAT.x + 0.04 + x, z: SEAT.z + z, y: FEET_Y, s: DS, f: heroA ?? undefined });
const peds = (t: number): Act[] => [
  { k: "londoner_rest_stunned", x: 9.0, z: 26.5, s: 1, y: YP }, { k: "crowd_05", x: -9.6, z: 24, y: YP }, { k: "crowd_12", x: 15.5, z: -12.6, y: YP }, { k: "crowd_18", x: -14.2, z: -14.6, y: YP },
  { k: "crowd_03", x: -9.0, z: 42, y: YP }, { k: "crowd_21", x: 12.4, z: 18.0, y: YP }, { k: "crowd_09", x: 13.4, z: 17.0, y: YP, flip: true }, { k: "crowd_14", x: 9.4, z: -34 + 1.2 * (t - 13.9), y: YP, hop: 0.05 * Math.abs(Math.sin(t * 9)) },
];

export const SETS: SetModule[] = [
  {
    name: "roads", build: buildRB, shots: [
      // 8.13 "no steering wheel.": his POV from the LEFT seat (empty dash), whip right to the wheel, then cut-in: his face, 'oh'
      { key: "nowheel", a: 8.13, tod: "dusk", near: 0.02, dof: 0.7, shadowR: 10, sunAz: 2.2,
        cam: (u, t) => t < 8.84
          ? rideCam("nowheel", [[8.13, v3(PEYE, 0.0, 0.0, 0.02), v3(PEYE, 1.2, -0.42, 0.04), 78, 0.03], [8.5, v3(PEYE, 0.06, -0.02, 0.05), v3(PEYE, 1.2, -0.45, 0.1), 76, 0.03], [8.72, v3(PEYE, 0.06, -0.02, 0.12), v3(EYE, 0.9, -0.42, 0.0), 74, -0.02], [8.84, v3(PEYE, 0.08, -0.02, 0.14), v3(EYE, 0.9, -0.44, 0.0), 72, -0.03]])(u, t)
          : rideCam("nowheel", [[8.84, [3.4, 1.62, PSEAT.z - 0.12], [PSEAT.x, EYE.y - 0.22, PSEAT.z], 30, 0.05], [9.42, [3.1, 1.58, PSEAT.z - 0.08], [PSEAT.x, EYE.y - 0.22, PSEAT.z], 29, 0.06]])(u, t),
        focus: (t) => t < 8.84 ? T("nowheel", t, v3(EYE, 0.8, -0.4, 0)) : T("nowheel", t, [PSEAT.x, EYE.y - 0.12, PSEAT.z]),
        cast: (t) => [...(t < 8.84 ? [] : [tourist("drive", "oh", 0, PSEAT.z - SEAT.z)]), { k: "crowd_07", x: -9.4, z: 70, y: YP }] },
      // 10.82 "and every time he signals, the wipers turn on.": flick (11.6), wipers sweep (12.15 ->), his face stunned
      { key: "wipers", a: 10.82, tod: "dusk", near: 0.02, dof: 0.8, shadowR: 10, sunAz: 2.2,
        cam: (u, t) => t < 11.78
          ? rideCam("wipers", [[10.82, v3(PEYE, -1.0, 0.06, 0.2), [SEAT.x + 0.4, EYE.y - 0.32, SEAT.z - 0.12], 60, -0.03], [11.78, v3(PEYE, -0.85, 0.04, 0.24), [SEAT.x + 0.44, EYE.y - 0.34, SEAT.z - 0.12], 57, -0.045]])(u, t)
          : t < 12.98 ? rideCam("wipers", [[11.78, v3(EYE, 0.02, 0.02, 0), v3(EYE, 2.0, -0.38, -0.25), 80, 0.02], [12.98, v3(EYE, 0.08, 0.0, 0), v3(EYE, 2.0, -0.32, -0.3), 78, 0.03]])(u, t)
          : rideCam("wipers", [[12.98, v3(PEYE, -1.05, 0.06, 0.05), [SEAT.x + 0.25, EYE.y - 0.24, SEAT.z - 0.02], 50, 0.05], [13.9, v3(PEYE, -0.92, 0.04, 0.08), [SEAT.x + 0.25, EYE.y - 0.23, SEAT.z - 0.02], 47, 0.06]])(u, t),
        focus: (t) => (t >= 11.78 && t < 12.98) ? T("wipers", t, v3(EYE, 0.9, -0.1, 0)) : T("wipers", t, [SEAT.x, EYE.y - 0.12, SEAT.z]),
        cast: (t) => (t >= 11.78 && t < 12.98) ? [] : [tourist("drive", fz(t, [[10.82, "content"], [11.6, "oh"], [12.5, "stunned"]]))] },
      // 13.90 "At the roundabout, he goes the wrong way.": aerial, 5 deg Dutch, clockwise traffic, his hatch anti-clockwise, swerves (horns 15.45-16.0)
      { key: "roundabout", a: 13.9, tod: "dusk", shadowR: 40, sunAz: 2.4, sunEl: 30, exposure: 1.2,
        cam: (u, t) => { const h = hcAt(rbDist(t)), c = keys([[13.9, [9, 44, 46], [0, 0, 8], 56, 0.087], [14.9, [9, 35, 37], [2, 0, 8], 54, 0.087], [16.22, [10, 27, 29], [5, 0, 6], 54, 0.09]])(u, t);
          const sh = t > 15.45 && t < 16.0 ? 0.12 * Math.sin(t * 60) * (1 - (t - 15.45) / 0.55) : 0; return { ...c, look: lerp3(lerp3(c.look, [h.x, 0, h.z], 0.45), [0, 0, 0], 0).map((v, i) => v + (i === 2 ? 7 : 0)) as V3, roll: (c.roll ?? 0) + sh * 0.1 }; },
        cast: (t) => { const h = hcAt(rbDist(t)); void h; return [tourist("drive", fz(t, [[13.9, "content"], [15.1, "nervous"], [15.5, "yell"]])), ...peds(t)]; } },
      // 23.78 "So why does this keep happening?": NIGHT, still in the roundabout, LAP 7, suspicious
      { key: "why", a: 23.78, tod: "night", near: 0.02, dof: 0.9, shadowR: 12, exposure: 1.15,
        cam: (u, t) => { const c = keys([[23.78, v3(PEYE, -1.0, 0.05, 0.02), [SEAT.x + 0.5, EYE.y - 0.26, SEAT.z - 0.1], 60, -0.05], [26.34, v3(PEYE, -0.82, 0.03, 0.06), [SEAT.x + 0.48, EYE.y - 0.25, SEAT.z - 0.1], 56, -0.07]])(u, t);
          return { pos: W(nightPose(t), c.pos), look: W(nightPose(t), c.look), fov: c.fov, roll: c.roll }; },
        focus: (t) => W(nightPose(t), [SEAT.x, EYE.y - 0.12, SEAT.z]),
        cast: (t) => [{ k: `tourist_drive_${fz(t, [[23.78, "suspicious"], [24.3, "suspicious"], [25.1, "nervous"], [25.6, "suspicious"]])}`, x: SEAT.x + 0.04, z: SEAT.z, y: FEET_Y, s: DS, f: heroN ?? undefined }] },
    ],
  },
  {
    name: "roads_mw", build: buildMW, shots: [
      // 26.34 "Well, it's called path dependence.": low on the lane lines, tilt up to the gantry sign, light streaks under it
      { key: "path", a: 26.34, tod: "night", shadowR: 30, exposure: 1.1, dof: 0.4,
        cam: keys([[26.34, [-6.2, 0.55, 14], [-6.6, -0.6, 2], 50, 0.03], [26.9, [-6.4, 0.75, 10], [-6.9, 0.4, -6], 50, 0.035], [27.55, [-6.8, 1.3, -2], [-7.6, 6.6, -46], 52, 0.05], [28.16, [-7.0, 1.5, -9], [-7.8, 8.2, -46], 52, 0.06]]),
        focus: (t) => t < 27.1 ? [-6.8, 0.2, -4] : [-8, 8.4, GZ] },
    ],
  },
];
