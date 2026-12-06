// set module "roads": (1) a big London-style roundabout (clockwise traffic, kerbs, a monument island with flowers,
// give-way lines, lane arrows, keep-left bollards, terraced houses and corner shops, lamp posts) with the white RHD
// hire hatch; shots nowheel / wipers (inside the hatch on the south approach), roundabout (aerial, wrong way), why (night,
// LAP 7). (2) a UK motorway at night with a huge green PATH DEPENDENCE gantry sign; shot path.
import * as THREE from "three";
import { SetModule, Cam, V3, keys, fz, lerp, lerp3, ease, ease5, cl, Ctx } from "../core";
import type { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, Batch, rbox, ctex, fit, LAT, sticker, metal, lit, litMap, rep, tree, bush, hills, paveTex, asphaltTex, grassTex, channelTex, TREE_COL, dirtTex, mesh, concreteTex, roadTex, lumpy } from "../kit";
import { makeCar, addDashboard, spinWheels, openDoor, setWipers, setIndicator, setLights, setStalk, setClusterArrow, doubleDecker } from "../cars";
import { Frame, boxUV, house, shopFront, lampPost, rbSignTex, giveWayTex, chevronTex, keepLeftTex, laneArrowTex, triMarkTex, decalMat, TAU, smooth, houseMats, roadWordTex } from "./roads_kit";
import { whip, Pose4, wearTex, softDecal, manholeTex, lookRightTex, busStopTex, softPuffTex, poolTex, streakTex, streakGeo, belisha } from "./roads_fx";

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
const rbDist = (t: number) => 70.7 + 9.6 * (t - 13.9) - 0.6 * Math.max(0, t - 15.2) ** 2;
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
const SATNAV: V3 = [0.74, 1.02, 0.06];      // windscreen-mounted sat-nav on the night car (car-local), faces the driver
const DS = 0.55; let FEET_Y = 0.55;     // seated card scale + feet height in the car (face at about eye height - 0.12)
const v3 = (v: THREE.Vector3, dx = 0, dy = 0, dz = 0): V3 => [v.x + dx, v.y + dy, v.z + dz];

// ---------------- traffic on the ring (clockwise = bearing increasing) ----------------
type Tr = { g: THREE.Group; r: number; b0: number; w: number; lane: "out" | "in"; swerve: number; meet: number; nb: number };
const traffic: Tr[] = [];
const heroBrg = (t: number) => { const h = hcAt(rbDist(t)); return Math.atan2(h.x, -h.z); };
/** swerve amount 0..1 of an outer-lane car dodging the wrong-way hatch (roundabout shot only) */
const bumpAt = (c: Tr, tt: number) => {
  if (c.lane !== "out" || c.swerve <= 0) return 0;
  const b = c.b0 + c.w * (tt - 13.9); let g = heroBrg(tt) - b; g = ((g % TAU) + TAU + Math.PI) % TAU - Math.PI; const gm = g * c.r;
  return (gm >= 0 ? smooth(13, 4.5, gm) : smooth(-12, -3, gm)) * smooth(14.7, 15.05, tt);
};
function ringPose(c: Tr, t: number, key: string): Pose {
  const night = key === "why";
  const pos = (tt: number): [number, number] => {
    if (night && c.lane === "out") return bpos(nightB(tt) + c.nb * D2R, c.r);      // at night the outer lane flows with him (constant gaps)
    const b = c.b0 + c.w * (tt - 13.9); let r = c.r;
    if (key === "roundabout") r -= c.swerve * bumpAt(c, tt);
    return bpos(b, r);
  };
  const [x, z] = pos(t), [x2, z2] = pos(t + 0.04); let yaw = yawOf(x2 - x, z2 - z);
  if (key === "roundabout" && c.lane === "out") { const k = bumpAt(c, t); yaw += 0.09 * Math.sin(24 * (t - c.meet)) * k * (1 - k) * 4; }
  return { x, z, yaw };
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
  const bt = new Batch(), paint = new Batch(), chevM: THREE.MeshStandardMaterial[] = [], globes: THREE.Mesh[] = [];
  const white = std("#f1f1ea", 0.6), kerbM = std("#d8d5cc", 0.85), kerbD = std("#b9b5ab", 0.85);
  // asphalt everywhere (roads show where nothing covers it)
  flat(R, LIM * 2, LIM * 2, stdMap(rep(asphaltTex("#85837f", "rd2"), LIM / 3, LIM / 3), { roughness: 0.9 }), 0, 0, 0);
  // four pavement corners (shape = quadrant minus the ring), kerbs along the edges
  const pave = stdMap(rep(paveTex("#d9cfbd", 64, "rd2"), 0.3, 0.3), { roughness: 0.88 });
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
  const colM = new THREE.MeshStandardMaterial({ color: "#ece4d2", roughness: 0.75, emissive: "#ffd9a0", emissiveIntensity: 0 }); cyl(R, 0.48, 0.58, 7.5, colM, 0, 7.05, 0, 24); Bs(R, 1.4, 0.4, 1.4, stone, 0, 10.8, 0, 0.05); const ball = mesh(new THREE.SphereGeometry(0.62, 28, 18), gold, 0, 11.9, 0, R); ball.userData.ink = 0.002;
  for (const a of [0, 90, 180, 270]) { const [x, z] = bpos((a + 0) * D2R, 0.86); panel(R, 1.1, 0.55, new THREE.MeshStandardMaterial({ map: monumentPlaque(), roughness: 0.4, metalness: 0.4 }), x * 1.005, 2.1, z * 1.005, Math.atan2(x, z)); }
  // ---- chevron boards facing each entry, island lamps ----
  for (const b of [0, 90, 180, 270]) { const [x, z] = bpos(b * D2R, RI - 0.7), ry = Math.atan2(x, z);
    const chM = new THREE.MeshStandardMaterial({ map: chevronTex(), roughness: 0.4, emissive: "#ffffff", emissiveMap: chevronTex(), emissiveIntensity: 0.18 }); chevM.push(chM);
    const ch = panel(R, 2.6, 0.95, chM, x, 1.25, z, ry);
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
    for (let d = RO + 2; d < LIM; d += 6) { if (bd === 180 && d > 25 && d < 33) continue; for (const l of [4, -4]) { const [x, z] = at(d, l); paint.add(FQ(0.12, 2.8), white, x, 0.025, z, ry); } }
    for (let d = s1 + 1; d < LIM; d += 4.5) { const [x, z] = at(d, 0); paint.add(FQ(0.12, d < s1 + 16 ? 4.2 : 2.2), white, x, 0.025, z, ry); }
    for (let d = s1; d < s1 + 16; d += 1.6) { if (bd === 180 && d < 31) continue; const [x, z] = at(d + 0.8, 0.2); paint.add(FQ(0.18, 1.4), white, x, 0.026, z, ry + 0.7); }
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
  sticker(R, 0.42, -AW - 0.6, 1.6, 54.16, 0);
  // ---- road detail: wear (tar seams, cracks, patches), manholes, a zebra with LOOK RIGHT + Belisha beacons, a BUS STOP box ----
  const wearM = [0, 1, 2].map((k) => softDecal(wearTex(k + 11), 0.9));
  let wi = 0; for (const [x, z, w, d, ry] of [[-3.5, 24, 7, 9, 0.1], [3.4, 27, 7, 10, -0.2], [-3.2, 40, 7, 12, 3.1], [3.5, 44, 7, 12, 0.3], [-4, 58, 7, 12, 1.5], [0, 11, 12, 6, 0.7], [11, 4, 8, 10, 2.2], [-11, -5, 9, 9, 4.1],
    [6, -12, 10, 8, 0.4], [-8, 10, 8, 8, 5.2], [-25, -3.5, 12, 7, 1.57], [26, 3.5, 12, 7, 1.57], [3.5, -28, 7, 12, 0], [-3.5, 72, 7, 12, 2.6], [3.5, 80, 7, 12, 0.9]] as [number, number, number, number, number][])
    flat(R, w, d, wearM[wi++ % 3], x, 0.012, z, ry);
  const mhM = softDecal(manholeTex());
  for (const [x, z] of [[-2.4, 22.5], [5.2, 36], [-5.8, 47], [2.2, 60], [10.5, -8.5], [-12.2, 6.5], [14.4, 1.8], [-1.5, -24]] as [number, number][]) flat(R, 0.75, 0.75, mhM, x, 0.018, z);
  // zebra across the south arm, 10 m before the give-way (sets up the crosswalk shot): bars, zig-zags, LOOK RIGHT, beacons
  const ZB = 28.7;
  for (let x = -6.75; x < 6.9; x += 1.0) if (Math.abs(x) > 1.1) paint.add(FQ(0.5, 3.0), white, x, 0.027, ZB, 0);
  for (const sx of [-1]) for (let i = 0; i < 9; i++) { const z = ZB + 2.2 + i * 1.0; paint.add(FQ(0.11, 1.12), white, sx * 6.6 + (i % 2 ? 0.16 : -0.16) * 0, 0.026, z + 0.5, i % 2 ? 0.28 : -0.28); }
  const lr = decalMat(lookRightTex()); flat(R, 3.4, 0.85, lr, -4.6, 0.03, ZB + 2.15); const lr2 = flat(R, 3.4, 0.85, lr, 4.6, 0.03, ZB - 2.15, Math.PI); lr2.userData.noInk = true;
  belisha(R, -7.75, ZB - 1.7, YP, globes); belisha(R, 7.75, ZB + 1.7, YP, globes); belisha(R, 0, ZB - 1.9, 0.2, globes);
  // yellow BUS STOP box on the southbound exit lane
  const yel = std("#f2c531", 0.6);
  for (let z = 33.5; z < 47; z += 1.2) { paint.add(FQ(0.12, 0.7), yel, 4.15, 0.026, z); paint.add(FQ(0.12, 0.7), yel, 6.85, 0.026, z); }
  for (const z of [33.1, 47.3]) for (let x = 4.3; x < 6.8; x += 0.9) paint.add(FQ(0.6, 0.12), yel, x + 0.3, 0.026, z);
  flat(R, 2.3, 5.2, decalMat(busStopTex()), 5.5, 0.03, 40.2, Math.PI);
  // parked bicycles by the bus shelter / phone box
  const bikeM = std("#1f5fbf", 0.4), tyreM = std("#141418", 0.8);
  for (const [b, off] of [[135, 0.0], [135, 0.7], [48, -2.6]] as [number, number][]) { const [x, z] = bpos(b * D2R, RO + 2.4 + off * 0.2), bk = new THREE.Group(); bk.position.set(x + off * 0.4, YP, z); bk.rotation.y = b * D2R + 0.4; R.add(bk);
    for (const wx of [-0.52, 0.52]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 24), tyreM); w.position.set(wx, 0.34, 0); bk.add(w); }
    const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6), bikeM); f1.position.set(0, 0.55, 0); f1.rotation.z = 1.2; bk.add(f1);
    const f2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), bikeM); f2.position.set(-0.22, 0.52, 0); f2.rotation.z = -0.35; bk.add(f2);
    const f3 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), bikeM); f3.position.set(0.42, 0.58, 0); f3.rotation.z = 0.3; bk.add(f3);
    B(bk, 0.22, 0.05, 0.1, "#1b1b1f", -0.3, 0.82, 0, 0.02); B(bk, 0.05, 0.04, 0.46, "#1b1b1f", 0.5, 0.86, 0, 0.015); }
  // night dressing: light pools under every street lamp, monument uplights
  const poolM = new THREE.MeshBasicMaterial({ map: poolTex("255,196,120"), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); poolM.userData.noInk = true;
  const pools = new Batch();
  for (const bc of [45, 135, 225, 315]) for (const o of [-17, 0, 17]) { const [x, z] = bpos((bc + o) * D2R, RO - 0.6); pools.add(FQ(10, 10), poolM, x, 0.16, z); }
  for (const bd of [0, 90, 180, 270]) for (const s of [-1, 1]) { const b = bd * D2R, u = bpos(b, 1), L = [Math.cos(b), Math.sin(b)]; for (let d = 30; d < 120; d += 24) pools.add(FQ(9, 9), poolM, u[0] * d + L[0] * s * (AW - 0.9), 0.16, u[1] * d + L[1] * s * (AW - 0.9)); }
  pools.flush(R, false);
  const upl: THREE.PointLight[] = [];
  for (const [x, z] of [[1.9, 1.9], [-1.9, 1.9], [1.9, -1.9], [-1.9, -1.9]] as [number, number][]) { const l = new THREE.PointLight("#ffcf8a", 7, 11, 1.4); l.position.set(x, 0.7, z); R.add(l); upl.push(l);
    B(R, 0.34, 0.2, 0.34, "#2a2c30", x, 0.34, z, 0.04); const lens = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.26), lit("#ffe3b0", 2.4)); lens.position.set(x, 0.45, z); lens.userData.noInk = true; R.add(lens); }
  const warmSun = new THREE.DirectionalLight("#ffd9b0", 0.8); warmSun.position.set(-70, 32, 55); R.add(warmSun, warmSun.target);
  // distant skyline (lit windows) + hills
  const tw = new THREE.MeshStandardMaterial({ color: "#7c86a8", roughness: 0.6, emissive: "#ffffff", emissiveMap: towerTex(), emissiveIntensity: 0.6, map: towerTex() });
  for (let i = 0; i < 14; i++) { const a = (-50 + i * 9) * D2R, r = 240 + (i % 3) * 40, h = 30 + ((i * 37) % 5) * 14; const [x, z] = bpos(a, r); const m = Bs(R, 14 + (i % 3) * 5, h, 14, tw, x, 0, z, 0.4); m.rotation.y = a; m.userData.noInk = true; }
  hills(R, { r: 330, h: 36, col: "#5a9a48", n: 18, seed: 7 });
  bt.flush(R); paint.flush(R, false);

  // ---- vehicles ----
  const hero = makeCar("hatch", { color: "#f6f7f9", plate: "LN26 TXS", plateStyle: "uk", rhd: true, interior: true });
  addDashboard(hero, { rhd: true, mph: 0, rpm: 0.9, gear: "D", msg1: "WELCOME TO THE UK", msg2: "DRIVE ON THE LEFT" }); R.add(hero); heroA = hero;
  const ud = hero.userData; EYE = ud.eye.clone(); FEET_Y = EYE.y - 0.12 - 0.395 * 2.6 * DS; SEAT = ud.driverSeat.clone(); PSEAT = (ud.passengerSeat ?? SEAT.clone().setZ(-SEAT.z)).clone(); PEYE = EYE.clone().setZ(-EYE.z);
  const night = makeCar("hatch", { color: "#f6f7f9", plate: "LN26 TXS", plateStyle: "uk", rhd: true, interior: true, lights: true });
  addDashboard(night, { rhd: true, mph: 14, rpm: 1.6, gear: "D", msg1: "LAP 7", msg2: "EXIT MISSED" }); R.add(night); heroN = night; setLights(night, true);
  // a sat-nav on the night car's windscreen showing LAP 7 (faces back toward the passenger seat)
  { const sn = new THREE.Group(); sn.position.set(SATNAV[0], SATNAV[1], SATNAV[2]); night.add(sn); sn.rotation.y = -1.13; sn.rotation.x = -0.12;
    B(sn, 0.25, 0.165, 0.03, "#121316", 0, 0, -0.012, 0.012); const scr = panel(sn, 0.23, 0.144, litMap(satnavTex(), 1.25), 0, 0, 0.005); scr.userData.noInk = true;
    const arm = cyl(sn, 0.012, 0.012, 0.2, "#121316", 0, 0.02, -0.1, 8); arm.rotation.x = Math.PI / 2; cyl(sn, 0.04, 0.04, 0.012, "#2a2c30", 0, 0.02, -0.2, 14).rotation.x = Math.PI / 2;
    sn.traverse((o) => (o.userData.noInk = true)); }
  const cabin = new THREE.PointLight("#9cc0ff", 1.2, 3.2, 1.5); cabin.position.set(EYE.x + 0.5, EYE.y - 0.15, 0); night.add(cabin);
  const navGlow = new THREE.PointLight("#8fc0ff", 1.5, 1.0, 1.2); navGlow.position.set(SATNAV[0] - 0.25, SATNAV[1] + 0.02, SATNAV[2] + 0.12); night.add(navGlow);
  const roofY = typeof ud.roofTop === "number" ? ud.roofTop : EYE.y + 0.2;
  const warm = new THREE.PointLight("#ffe2c0", 3.5, 2.5, 1.2); warm.position.set(EYE.x + 0.3, roofY - 0.12, 0); hero.add(warm);
  const foot = new THREE.PointLight("#ffd8b8", 1.0, 1.6, 1.2); foot.position.set(0.15, 0.48, 0); hero.add(foot);
  // the passenger side reads as a passenger side: glovebox lid (outlined), chrome latch, AIRBAG tag (on the dash face)
  { const gb = new THREE.Group(); gb.position.set(0.525, 0.7, -0.4); hero.add(gb);
    B(gb, 0.012, 0.22, 0.46, "#18191d", 0.004, 0, 0, 0.006); B(gb, 0.022, 0.2, 0.44, std("#44464d", 0.85), -0.008, 0, 0, 0.012);
    B(gb, 0.02, 0.028, 0.1, metal("#dfe3e8", 0.18), -0.024, 0.06, 0, 0.01);
    panel(gb, 0.16, 0.045, new THREE.MeshStandardMaterial({ map: ctex("rd_airbag", 256, 72, (g) => { g.fillStyle = "#2e3035"; g.fillRect(0, 0, 256, 72); g.fillStyle = "#e8e8ea"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "AIRBAG", 128, 38, 50, 230, LAT, "900"); }), roughness: 0.6 }), -0.004, 0.155, -0.05, -Math.PI / 2);
    gb.traverse((o) => (o.userData.noInk = true)); }
  // ring traffic (clockwise) + its drivers
  const mk = (type: string, color: string, lane: "out" | "in", b0: number, v: number, plate: string, swerve: number, meet: number, nb: number): Tr => {
    const g = type === "bus" ? doubleDecker({ color: "#d4121e" }) : makeCar(type as "sedan", { color, plate, plateStyle: "uk", rhd: true, lights: true }); R.add(g);
    const r = lane === "out" ? (type === "bus" ? ROUT + 0.4 : ROUT) : RIN, w = v / r;
    // a swerver starts where it meets the wrong-way hatch head-on at time `meet`
    const b = meet > 0 ? heroBrg(meet) - w * (meet - 13.9) : b0 * D2R;
    const c: Tr = { g, r, b0: b, w, lane, swerve, meet, nb }; traffic.push(c); return c; };
  // three swervers (on "wrong" 15.4, then 15.75, the bus at the end ~16.3), each capped at 2.2 m so it clears the inner lane
  mk("sedan", "#c8102e", "out", 0, 8, "RD19 ZPX", 2.2, 15.4, 62);
  mk("suv", "#3a5f9a", "out", 0, 8, "KX66 LMN", 2.2, 15.75, -75);
  mk("bus", "#d4121e", "out", 62, 8, "", 2.2, 0, 115);
  mk("van", "#ece6d6", "out", 27, 8, "BV70 QQT", 0, 0, 175);
  mk("cab", "#16161a", "in", 40, 6.2, "TAXI 1", 0, 0, 0);
  mk("hatch", "#2456b8", "in", 140, 6.2, "MN18 OPA", 0, 0, 0);
  mk("kei", "#3aa357", "in", 250, 6.2, "YT20 BBQ", 0, 0, 0);
  mk("classic", "#e8c44a", "in", 320, 6.2, "OLD 1E", 0, 0, 0);
  traffic[2].meet = 16.3;
  // tyre smoke + skid marks for the swervers (spawned on the swerve, deterministic)
  const puffTex = softPuffTex(), puffs: THREE.Sprite[] = [];
  for (let i = 0; i < 110; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: "#efe9f2", transparent: true, depthWrite: false, opacity: 0 })); sp.visible = false; R.add(sp); puffs.push(sp); }
  type Spawn = { s: number; x: number; z: number; k: number };
  const spawns: Spawn[] = [];
  const skidM = new THREE.MeshBasicMaterial({ color: "#1c1b20", transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); skidM.userData.noInk = true;
  const skids: { m: THREE.Mesh; ts: number[] }[] = [];
  for (const c of traffic) { if (c.swerve <= 0 || c.lane !== "out") continue;
    const half = c.r > ROUT ? 3.6 : 1.3, track = c.r > ROUT ? 1.0 : 0.75;
    for (const sd of [-1, 1]) { const pos: number[] = [], ts: number[] = []; let prev: [number, number] | null = null;
      for (let s = c.meet - 0.75; s <= Math.min(16.25, c.meet + 0.6); s += 0.035) { const k = bumpAt(c, s); const p = ringPose(c, s, "roundabout"); const [x, , z] = W(p, [-half, 0, sd * track]);
        if (k > 0.12 && k < 0.98 && Math.round(s / 0.035) % 2 === 0 && sd === 1) spawns.push({ s, x, z, k });
        if (k > 0.12 && k < 0.98 && Math.round(s / 0.035) % 2 === 1 && sd === -1) spawns.push({ s, x, z, k });
        if (prev && k > 0.18) { const dx = x - prev[0], dz = z - prev[1], L = Math.hypot(dx, dz) || 1, nx = (-dz / L) * 0.11, nz = (dx / L) * 0.11;
          pos.push(prev[0] - nx, 0.02, prev[1] - nz, x - nx, 0.02, z - nz, x + nx, 0.02, z + nz, prev[0] - nx, 0.02, prev[1] - nz, x + nx, 0.02, z + nz, prev[0] + nx, 0.02, prev[1] + nz); ts.push(s); }
        prev = [x, z]; }
      if (!pos.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, skidM); m.userData.noInk = true; m.renderOrder = 1; R.add(m); skids.push({ m, ts }); } }
  // arm traffic: queued at the west give-way, leaving north, approaching from the east
  const arm: { g: THREE.Group; f: (t: number) => Pose }[] = [];
  const am = (type: string, color: string, f: (t: number) => Pose) => { const g = makeCar(type as "sedan", { color, plateStyle: "uk", rhd: true, lights: true }); R.add(g); arm.push({ g, f }); };
  am("sedan", "#2b2f3a", () => ({ x: -(RO + 3.2), z: -4.6, yaw: 0 }));
  am("hatch", "#d9682a", () => ({ x: -(RO + 9.6), z: -4.4, yaw: 0 }));
  am("suv", "#5a6e8a", (t) => ({ x: -4.6, z: -(RO + 2 + ((9 * (t - 13.9) + 300) % 90)), yaw: Math.PI / 2 }));
  am("sedan", "#8a1a24", (t) => ({ x: Math.max(RO + 3.5, 60 - 8 * (t - 13.9)), z: 4.4, yaw: Math.PI }));
  am("cab", "#16161a", (t) => ({ x: 4.6, z: RO + 6 + ((8 * (t - 13.9) + 200) % 90), yaw: -Math.PI / 2 }));

  return { root: R, update: ({ t, shot }: Ctx) => {
    const k = shot.key, nightK = k === "why";
    hero.visible = !nightK; night.visible = nightK;
    const hp = heroPose(k, t); place(hero, hp);
    openDoor(hero, "fl", k === "nowheel" ? 0.25 : 0); setLights(hero, k === "roundabout");
    spinWheels(hero, k === "roundabout" ? rbDist(t) : k === "wipers" ? PARK.z - approach(t).z : 0);
    warm.visible = foot.visible = k === "nowheel" || k === "wipers"; warmSun.visible = !nightK;
    // wipers shot: LEFT stalk flicked at 11.6 (that's the wipers on an RHD car), strokes centred on 12.45 / 13.05 / 13.65;
    // he finds the RIGHT stalk at 12.55: the green arrow + indicators blink from 12.6
    const flick = k === "wipers" ? smooth(11.56, 11.64, t) : 0; setStalk(hero, -flick, "l");
    setStalk(hero, k === "wipers" ? smooth(12.5, 12.58, t) - smooth(13.2, 13.3, t) : 0, "r");
    const blink = k === "wipers" && t > 12.6 && Math.floor((t - 12.6) * 2.6) % 2 === 0; setClusterArrow(hero, blink, "r"); setIndicator(hero, "r", blink);
    const wp = k === "wipers" && t > 12.15 ? 0.5 * (1 - Math.cos((Math.PI * (t - 12.15)) / 0.6)) : 0; setWipers(hero, wp * 1.6);
    for (const c of traffic) { const p = ringPose(c, t, k); place(c.g, p); c.g.visible = k === "roundabout" || nightK; spinWheels(c.g, c.w * c.r * t); }
    for (const a of arm) { place(a.g, a.f(t)); a.g.visible = k === "roundabout" || nightK; }
    // smoke + skids (roundabout only)
    let pi = 0;
    if (k === "roundabout") for (const sp of spawns) { const age = t - sp.s; if (age < 0 || age > 0.9 || pi >= puffs.length) continue; const P = puffs[pi++], a = age / 0.9;
      P.visible = true; P.position.set(sp.x + age * 0.6, 0.35 + a * 0.9, sp.z - age * 0.4); const sc = 0.7 + 2.0 * Math.sqrt(a); P.scale.set(sc, sc, sc); (P.material as THREE.SpriteMaterial).opacity = 0.6 * (1 - a) * (0.4 + sp.k * 0.6); }
    for (let i = pi; i < puffs.length; i++) puffs[i].visible = false;
    for (const sk of skids) { let n = 0; if (k === "roundabout") while (n < sk.ts.length && sk.ts[n] <= t) n++; sk.m.geometry.setDrawRange(0, n * 6); sk.m.visible = n > 0; }
    // dusk vs night dressing
    for (const l of upl) l.visible = nightK; colM.emissiveIntensity = nightK ? 0.25 : 0; for (const m of chevM) m.emissiveIntensity = nightK ? 0.75 : 0.18;
    poolM.opacity = nightK ? 0.85 : 0.3; const bOn = Math.floor(t * 1.6) % 2 === 0; for (const g of globes) (g.material as THREE.MeshBasicMaterial).color.set(bOn ? "#ffae2a" : "#5a3a1a").multiplyScalar(bOn ? 1.8 : 1);
    if (nightK) { const np = nightPose(t); place(night, np); spinWheels(night, t * 6.2); const on = Math.floor(t * 2.4) % 2 === 0; setClusterArrow(night, on, "r"); setIndicator(night, "r", on); }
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
  // the key term: heavy yellow letters with a dark edge so they pop off the green
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  for (const [w, y, sz, mw] of [["PATH", 150, 200, 900], ["DEPENDENCE", 315, 158, 940]] as [string, number, number, number][]) {
    g.strokeStyle = "#063d1f"; g.lineWidth = 18; g.fillStyle = "#063d1f"; fit(g, w, 512, y + 6, sz, mw, LAT, "900");
    g.fillStyle = "#ffd21a"; fit(g, w, 512, y, sz, mw, LAT, "900"); }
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
  const rt = roadTex("ukmw2", [[0.6 / MW, 0.012, "#f2c531", 0, 0], [4.2 / MW, 0.011, "#f4f4f0", 150, 300], [7.8 / MW, 0.011, "#f4f4f0", 150, 300], [11.3 / MW, 0.016, "#f4f4f0", 0, 0]], "#7a7b82");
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
  const pool = new THREE.MeshBasicMaterial({ map: poolTex("255,196,118"), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  pool.userData.noInk = true; for (let z = 40; z > -400; z -= 40) for (const s of [1, -1]) flat(R, 16, 28, pool, s * 5.6, 0.03, z);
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
  B(R, gw, 0.08, 1.2, "#5d636b", gc, gy - 1.2, GZ + 0.9);   // walkway sits UNDER the signs (it used to cut across the sign face)
  sticker(R, 0.5, gx0 + 0.55, 1.6, GZ + 0.6, 0); sticker(R, 0.5, -11.55, gy - 0.72, GZ + 0.76, 0);
  // a little emergency phone box on the verge (orange), distance marker
  Bs(R, 0.5, 1.2, 0.4, "#ff8a1a", -MW - 3.2, 0, GZ + 20, 0.05); panel(R, 0.4, 0.3, litMap(ctex("rd_sos", 128, 96, (g) => { g.fillStyle = "#ff8a1a"; g.fillRect(0, 0, 128, 96); g.fillStyle = "#111"; g.font = `900 46px ${LAT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SOS", 64, 50); }), 1.0), -MW - 3.2, 0.95, GZ + 20.21);
  hills(R, { r: 420, h: 50, col: "#3d6e3a", n: 18, seed: 9 });
  bt.flush(R);
  // traffic + light streaks: northbound (left, away, red tails) / southbound (right, toward us, white heads).
  // The camera rides the lane-2 line (x -8.3 .. -8.0): no car comes within 25 m of it, no streak within 2 m sideways.
  const cars: { g: THREE.Group; x: number; z0: number; v: number }[] = [];
  const CARS: [string, string, number, number, number][] = [   // type, colour, x, z at 26.34, speed (m/s; - = away)
    ["suv", "#f2f2f4", -2.9, -30, -27], ["sedan", "#8a1020", -10.2, -48, -25], ["van", "#e8e4da", -2.9, -78, -26], ["hatch", "#1f4fa8", -6.4, -40, -29],
    ["sedan", "#2b2f3a", 6.0, -150, 27], ["hatch", "#c9ccd2", 2.6, -95, 29], ["suv", "#3b6e3a", 9.6, -60, 26], ["van", "#d9d2c0", 6.0, -230, 28]];
  for (const [type, c, x, z0, v] of CARS) { const g = makeCar(type as "sedan", { color: c, plateStyle: "uk", rhd: true, lights: true }); g.rotation.y = v < 0 ? Math.PI / 2 : -Math.PI / 2; setLights(g, true); R.add(g); cars.push({ g, x, z0, v }); }
  const streaks: Streak[] = [], sg = streakGeo(0.05, 0.04), sTex = streakTex();
  const sMat = (c: string, k: number) => { const m = new THREE.MeshBasicMaterial({ map: sTex, color: new THREE.Color(c).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); m.userData.noInk = true; return m; };
  const redM = sMat("#ff3a22", 2.6), whiteM = sMat("#fff2d8", 2.8);
  const SX = [-10.9, -10.3, -3.5, -2.3, 2.0, 3.2, 5.4, 6.6, 9.0, 10.2];
  for (let i = 0; i < 40; i++) { const x = SX[i % SX.length], away = x < 0, len = 12 + (i % 5) * 5;
    const m = new THREE.Mesh(sg, away ? redM : whiteM); m.userData.noInk = true; m.castShadow = false; m.scale.z = len; if (!away) m.rotation.y = Math.PI; R.add(m);
    streaks.push({ m, x, v: away ? -44 - (i % 4) * 6 : 48 + (i % 4) * 6, z0: -((i * 53) % 300), len }); m.position.y = away ? 0.7 : 0.62 + (i % 3) * 0.03; }
  return { root: R, update: ({ t }: Ctx) => {
    for (const c of cars) { const z = c.z0 + c.v * (t - 26.34); c.g.position.set(c.x, 0, z); c.g.visible = z > -560 && z < 80; spinWheels(c.g, Math.abs(c.v) * t); }
    for (const s of streaks) { const z = ((((s.z0 + s.v * t) % 300) + 300) % 300) - 240; s.m.position.set(s.x, s.m.position.y, z); }
  } };
}

// =====================================================================================
// shots (camera on absolute time so they cut the same in the dev sandbox and the final film)
// =====================================================================================
const T = (k: string, t: number, l: V3) => W(heroPose(k, t), l);
const camOf = (k: string, t: number, c: Pose4): Cam => ({ pos: T(k, t, c.p), look: T(k, t, c.l), fov: c.f, roll: c.r });
const K = (ks: [number, V3, V3, number, number][], t: number): Pose4 => { const c = keys(ks)(0, t); return { p: c.pos, l: c.look, f: c.fov, r: c.roll ?? 0 }; };
const tourist = (pose: string, face: string, who: "driver" | "passenger" = "driver"): Act => { const S = who === "driver" ? SEAT : PSEAT; return { k: `tourist_${pose}_${face}`, x: S.x, z: S.z, y: FEET_Y, s: DS, f: heroA ?? undefined }; };
const peds = (): Act[] => [
  { k: "londoner_rest_stunned", x: 9.0, z: 26.5, s: 1, y: YP }, { k: "crowd_05", x: -9.6, z: 24, y: YP }, { k: "crowd_12", x: 15.5, z: -12.6, y: YP }, { k: "crowd_18", x: -14.2, z: -14.6, y: YP },
  { k: "crowd_03", x: -9.0, z: 42, y: YP }, { k: "crowd_21", x: 12.4, z: 18.0, y: YP }, { k: "crowd_09", x: 13.4, z: 17.0, y: YP, flip: true }, { k: "crowd_14", x: 9.4, z: -32, y: YP },
  { k: "crowd_16", x: -8.1, z: 27.6, y: YP }, { k: "crowd_20", x: 8.3, z: 30.2, y: YP, flip: true },
];

// ---- nowheel (car-local): his POV from the LEFT seat (door ajar, empty dash), whip right to the wheel, then the view swings
//      round and flies OUT through the windscreen into a two-seat shot: him on the left holding an invisible wheel, the real wheel on the right
const NW_POV: [number, V3, V3, number, number][] = [
  [8.13, v3(PEYE, 0, 0, 0.02), v3(PEYE, 1.2, -0.28, 0.14), 68, 0.03], [8.42, v3(PEYE, 0.05, -0.02, 0.05), v3(PEYE, 1.2, -0.3, 0.18), 66, 0.03],
  [8.56, v3(PEYE, 0.06, -0.02, 0.12), v3(EYE, 0.8, -0.45, 0.0), 64, -0.02], [8.76, v3(PEYE, 0.08, -0.02, 0.14), v3(EYE, 0.8, -0.47, 0.0), 62, -0.03]];
const NW_OUT = (): Pose4 => ({ p: [3.2, 1.45, -0.1], l: [SEAT.x, 1.02, 0], f: 46, r: 0.04 });
const nowheelCam = (t: number): Pose4 => t < 8.76 ? K(NW_POV, t) : t < 9.04 ? whip(t, 8.76, 9.04, K(NW_POV, 8.76), NW_OUT(), false)
  : K([[9.04, NW_OUT().p, NW_OUT().l, 46, 0.04], [9.42, [2.95, 1.43, -0.1], NW_OUT().l, 44, 0.05]], t);
// ---- wipers (car-local): front medium (driver right, empty left seat) -> fly in through the glass into his POV (stalk flick 11.6,
//      strokes 12.45 / 13.05 / 13.65, arrow from 12.6) -> swing round and fly back out to a close-up: the blades cross his stunned face
const WP_FRONT: [number, V3, V3, number, number][] = [[10.82, [4.6, 1.55, 0.2], [-0.27, 1.08, 0.2], 40, 0.03], [11.36, [4.2, 1.52, 0.2], [-0.27, 1.08, 0.2], 39, 0.035]];
const WP_POV = (): [number, V3, V3, number, number][] => [[11.6, v3(EYE, 0.02, 0, 0), v3(EYE, 2.0, -0.12, -0.15), 64, 0.02], [12.9, v3(EYE, 0.07, -0.01, 0), v3(EYE, 2.0, -0.15, -0.18), 62, 0.03]];
const WP_CU = (): [number, V3, V3, number, number][] => [[13.08, [2.3, 1.42, SEAT.z - 0.1], [SEAT.x, EYE.y - 0.14, SEAT.z], 31, 0.04], [13.9, [2.1, 1.4, SEAT.z - 0.1], [SEAT.x, EYE.y - 0.14, SEAT.z], 29, 0.05]];
const wipersCam = (t: number): Pose4 => t < 11.36 ? K(WP_FRONT, t) : t < 11.6 ? whip(t, 11.36, 11.6, K(WP_FRONT, 11.36), K(WP_POV(), 11.6), true)
  : t < 12.9 ? K(WP_POV(), t) : t < 13.08 ? whip(t, 12.9, 13.08, K(WP_POV(), 12.9), K(WP_CU(), 13.08), false) : K(WP_CU(), t);
// ---- why (night): a low kerb shot of the hatch rounding the floodlit monument, fly onto his face through the windscreen,
//      then swing into his POV: the sat-nav and the cluster both say LAP 7 (in the pause after "happening?")
const kerbPos = (t: number): V3 => { const b = (213 + 2.5 * (t - 23.78)) * D2R, [x, z] = bpos(b, 21.2); return [x, 1.2 + 0.08 * (t - 23.78), z]; };
const kerbLook = (t: number): V3 => { const h = nightPose(t); return lerp3([h.x, 1.1, h.z], [0, 5.2, 0], 0.42); };
const WY_FACE = (): [number, V3, V3, number, number][] => [[24.86, [2.6, 1.45, SEAT.z - 0.1], [SEAT.x, EYE.y - 0.14, SEAT.z], 34, 0.04], [25.6, [2.35, 1.43, SEAT.z - 0.1], [SEAT.x, EYE.y - 0.14, SEAT.z], 32, 0.05]];
const WY_POV = (): [number, V3, V3, number, number][] => [[25.84, v3(EYE, 0.02, 0, 0), [SATNAV[0], SATNAV[1] - 0.12, SATNAV[2] + 0.02], 56, 0.03], [26.34, v3(EYE, 0.1, -0.02, -0.02), [SATNAV[0], SATNAV[1] - 0.13, SATNAV[2] + 0.02], 50, 0.04]];
const whyCam = (t: number): Cam => {
  const NW = (c: Pose4): Cam => ({ pos: W(nightPose(t), c.p), look: W(nightPose(t), c.l), fov: c.f, roll: c.r });
  if (t < 24.5) return { pos: kerbPos(t), look: kerbLook(t), fov: 56, roll: -0.05 };
  if (t < 24.86) { const k = ease5((t - 24.5) / 0.36), f = NW(K(WY_FACE(), 24.86)); return { pos: lerp3(kerbPos(t), f.pos, k), look: lerp3(kerbLook(t), f.look, k), fov: lerp(56, 34, k), roll: lerp(-0.05, 0.04, k) }; }
  if (t < 25.6) return NW(K(WY_FACE(), t));
  if (t < 25.84) return NW(whip(t, 25.6, 25.84, K(WY_FACE(), 25.6), K(WY_POV(), 25.84), true));
  return NW(K(WY_POV(), t));
};

export const SETS: SetModule[] = [
  {
    name: "roads", build: buildRB, shots: [
      // 8.13 "no steering wheel.": POV from the LEFT seat, whip to the wheel on the right, swing out through the glass to the two-seat reveal ('oh')
      { key: "nowheel", a: 8.13, tod: "dusk", near: 0.02, dof: 0.7, shadowR: 10, sunAz: 2.2, exposure: 1.3,
        cam: (_u, t) => camOf("nowheel", t, nowheelCam(t)),
        focus: (t) => t < 8.8 ? T("nowheel", t, v3(EYE, 0.8, -0.4, 0)) : T("nowheel", t, [PSEAT.x, EYE.y - 0.1, 0]),
        cast: (t) => [...(t < 8.9 ? [] : [tourist("drive", "oh", "passenger")]), { k: "crowd_07", x: -9.4, z: 70, y: YP }] },
      // 10.82 "and every time he signals, the wipers turn on."
      { key: "wipers", a: 10.82, tod: "dusk", near: 0.02, dof: 0.8, shadowR: 10, sunAz: 2.2, exposure: 1.3,
        cam: (_u, t) => camOf("wipers", t, wipersCam(t)),
        focus: (t) => (t >= 11.5 && t < 12.97) ? T("wipers", t, v3(EYE, 1.0, -0.12, -0.1)) : T("wipers", t, [SEAT.x, EYE.y - 0.12, SEAT.z]),
        cast: (t) => (t >= 11.5 && t < 12.97) ? [] : [tourist("drive", fz(t, [[10.82, "content"], [11.3, "smirk"], [12.97, "stunned"]]))] },
      // 13.90 "At the roundabout, he goes the wrong way.": horizon + sky, burst tilt onto the ring (5 deg Dutch), swerves (horns 15.45-16.0)
      { key: "roundabout", a: 13.9, tod: "dusk", shadowR: 42, sunAz: 2.4, sunEl: 30, exposure: 1.35,
        cam: (u, t) => { const c = keys([[13.9, [15, 18, 57], [0, 3.5, 6], 54, 0.087], [14.16, [14.4, 19.5, 55], [0.4, 3.0, 6], 54, 0.087], [14.52, [13, 37, 47], [4.2, 0, 4.5], 52, 0.087], [16.22, [12, 33, 41.5], [5, 0, 4.5], 51, 0.09]])(u, t);
          const sh = t > 15.45 && t < 16.0 ? 0.12 * Math.sin(t * 60) * (1 - (t - 15.45) / 0.55) : 0; return { ...c, roll: (c.roll ?? 0) + sh * 0.1 }; },
        cast: (t) => [tourist("drive", fz(t, [[13.9, "content"], [15.1, "nervous"], [15.5, "yell"]])), ...peds()] },
      // 23.78 "So why does this keep happening?": NIGHT, still going round, LAP 7, suspicious
      { key: "why", a: 23.78, tod: "night", near: 0.02, dof: 0.9, shadowR: 14, exposure: 1.2,
        cam: (_u, t) => whyCam(t),
        focus: (t) => t < 24.6 ? (() => { const h = nightPose(t); return [h.x, 1.0, h.z] as V3; })() : t < 25.7 ? W(nightPose(t), [SEAT.x, EYE.y - 0.12, SEAT.z]) : W(nightPose(t), SATNAV),
        cast: (t) => t >= 25.72 ? [] : [{ k: `tourist_drive_${fz(t, [[23.78, "suspicious"], [25.0, "nervous"], [25.3, "suspicious"]])}`, x: SEAT.x, z: SEAT.z, y: FEET_Y, s: DS, f: heroN ?? undefined }] },
    ],
  },
  {
    name: "roads_mw", build: buildMW, shots: [
      // 26.34 "Well, it's called path dependence.": low on the lane line looking down (dashes + streaks), burst tilt up to the gantry, push in
      { key: "path", a: 26.34, tod: "night", shadowR: 30, exposure: 1.3, dof: 0.4,
        cam: keys([[26.34, [-8.3, 0.5, 14], [-8.0, -3.5, 4], 50, 0.03], [27.12, [-8.25, 0.62, 4.5], [-8.0, -3.0, -5.5], 50, 0.035], [27.42, [-8.15, 0.95, 0], [-8, 7.6, -46], 46, 0.05], [28.16, [-8.0, 1.5, -18], [-8, 4.2, -46], 40, 0.06]]),
        focus: (t) => t < 27.15 ? [-8.0, 0.0, 0] : [-8, 8.4, GZ] },
    ],
  },
];
