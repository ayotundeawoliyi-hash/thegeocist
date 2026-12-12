// set module "texas": a Ricks-Clips Texas highway (divided, 3 lanes each way, jersey barrier, gantry, water tower
// painted TEXAS, pumpjack, billboards, lone-star flag, ranch gate + cattle guard, scrub, live oaks, bluebonnets).
// Shots: texas 57.18 (establishing, purple pickup parked on the shoulder), door 58.72 (opens the RIGHT door),
// nowheel2 60.26 (stunned), crash 61.30 (he drives on the LEFT, head-on with a purple sedan at CRASH_T),
// mad 62.75 (both purple-faced drivers yelling by the crumpled cars, steam, hubcap wobble).
// Set space: the highway runs along z; northbound (toward -z) traffic keeps RIGHT on x > 0, southbound on x < 0.
import * as THREE from "three";
import { SetModule, Cam, V3, CRASH_T, cl, ease, out3, lerp, lerp3, walk, kick } from "../core";
import { inSeat, type Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, roadTex, grassTex, dirtTex, rep, tree, bush, hills, Batch, rbox, ctex, fit, LAT, sticker, metal, lumpy, TREE_COL, lit, channelTex } from "../kit";
import { makeCar, spinWheels, openDoor, crumple, setLights, setBrake } from "../cars";
import { waterTower, pumpjack, billboard, bbTex, flagPole, txFlagTex, ranchFence, ranchGate, mailbox, roadSign, speedTex, wrongWayTex, doNotEnterTex, gantryTex, pricklyPear, flowers, concM, tuft, delineator, airliner } from "./texas_props";

const W = 15, LEN = 760, Z0 = 90;                 // one carriageway is 15 m wide (3 lanes + a 3 m shoulder)
const LANES = [3.35, 6.95, 10.55];                 // lane centres (|x|) per carriageway
const PARK: V3 = [13.85, 0, 0];                    // his pickup on the northbound shoulder, facing -z
const P = { x: -10.55, z: -55 };                   // the head-on impact point (southbound outer lane = his LEFT)
const T0 = 61.3;                                    // the crash run starts
const TB = 61.7;                                    // brakes on (screech)
const dist = (tau: number) => 9 * tau + 3 * tau * tau;   // distance to the impact point at tau seconds before it
const H = (s: number) => { const x = Math.sin(s * 12.9898) * 43758.5453; return x - Math.floor(x); };
/** face timeline WITHOUT the 2-frame lead of core fz (exact cut-aligned swaps) */
const fx = (t: number, tl: [number, string][]) => { let f = tl[0][1]; for (const [s, k] of tl) if (t >= s) f = k; return f; };

let TRUCK: THREE.Group | null = null, SEDAN: THREE.Group | null = null, ROOT: THREE.Group | null = null;
let NT = 2.78, NS = 2.45;                           // half lengths (nose distance from the car centre) of the pickup / sedan
/** seated hero: canonical seat placement, plus an impact bounce (hop) and a forward lurch along the car's +x */
const seatAct = (k: string, car: THREE.Group | null, hop = 0, lurch = 0): Act[] => { if (!car) return []; const n = inSeat(car, k);
  return [{ ...n, x: n.x + lurch, hop, seatFree: true, shadow: false }]; };
const shake2 = (t: number, a: number) => Math.sin(t * 60) * a;
type FxPiece = { m: THREE.Mesh; p0: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; glass: boolean; tl: number };

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); ROOT = R; const bt = new Batch(), bt2 = new Batch();   // bt2 = small ground detail, no ink
  // ---------------- ground ----------------
  flat(R, 1400, 1400, stdMap(rep(grassTex("#6fae36"), 330, 330)), 0, 0, Z0 - 500);
  const grav = stdMap(rep(dirtTex("#c4b393", "tx"), 2, 120), { roughness: 0.95 });
  for (const s of [1, -1]) flat(R, 3.2, LEN, grav, s * (W + 0.35 + 1.5), 0.012, Z0 - LEN / 2);
  // dry verge strips (Texas scrub) between the gravel and the fence
  const dry = stdMap(rep(grassTex("#93b44a"), 2, 160), { roughness: 0.95 });
  for (const s of [1, -1]) flat(R, 6, LEN, dry, s * (W + 6.4), 0.008, Z0 - LEN / 2);
  // gravel ranch drive from the gravel strip to the gate (starts past the shoulder gravel so no hard edge shows on it)
  flat(R, 12.6, 5.6, stdMap(rep(dirtTex("#c9b48e", "drv"), 2.4, 1)), W + 3.4 + 6.3, 0.016, 6.5);
  // ---------------- the two carriageways ----------------
  const rt = roadTex("tx_hwy", [[1.2 / W, 0.011, "#f2c531", 0, 0], [4.8 / W, 0.01, "#f6f6f2", 128, 384], [8.4 / W, 0.01, "#f6f6f2", 128, 384], [12 / W, 0.011, "#f6f6f2", 0, 0]], "#606168");
  for (const s of [1, -1]) { const m = stdMap(rep(rt, 1, LEN / 48), { roughness: 0.88 }); const o = flat(R, W, LEN, m, s * (W / 2 + 0.35), 0.02, Z0 - LEN / 2); if (s < 0) o.rotation.z = Math.PI; }
  // rumble strips on the shoulders (flat milled bars, no ink) + raised pavement markers on the lane lines
  const rum = new THREE.BoxGeometry(0.32, 0.006, 0.12), rumM = std("#66676e", 0.9), rpm = lit("#fff6d8", 1.2), rpy = lit("#ffc21a", 1.3);
  for (const s of [1, -1]) for (let z = Z0; z > Z0 - 260; z -= 0.6) bt2.add(rum, rumM, s * (W + 0.35 - 2.2), 0.022, z);
  for (const s of [1, -1]) for (let z = Z0 - 3; z > Z0 - 400; z -= 12) { for (const lx of [5.15, 8.75]) bt.add(rbox(0.12, 0.03, 0.12, 0.01), rpm, s * lx, 0.03, z); bt.add(rbox(0.12, 0.03, 0.12, 0.01), rpy, s * 1.55, 0.03, z - 6); }
  // painted arrows in the southbound lanes (pointing +z: the way traffic there is SUPPOSED to go)
  const arrowTex = ctex("tx_arrow", 128, 512, (g) => { g.fillStyle = "#f6f6f2"; g.fillRect(52, 0, 24, 330); g.beginPath(); g.moveTo(14, 300); g.lineTo(114, 300); g.lineTo(64, 500); g.closePath(); g.fill(); });
  const arM = new THREE.MeshStandardMaterial({ map: arrowTex, transparent: true, roughness: 0.8, depthWrite: false });
  for (const lx of LANES) for (const z of [-20, -95]) { const a = flat(R, 1.0, 4.2, arM, -lx, 0.03, z); a.rotation.z = Math.PI; }
  for (const lx of LANES) for (const z of [-30, -110]) flat(R, 1.0, 4.2, arM, lx, 0.03, z);
  // ---------------- jersey barrier (median) ----------------
  const jb = new THREE.Shape([new THREE.Vector2(-0.34, 0), new THREE.Vector2(-0.3, 0.08), new THREE.Vector2(-0.2, 0.3), new THREE.Vector2(-0.09, 0.84), new THREE.Vector2(0.09, 0.84), new THREE.Vector2(0.2, 0.3), new THREE.Vector2(0.3, 0.08), new THREE.Vector2(0.34, 0)]);
  const jm = new THREE.Mesh(new THREE.ExtrudeGeometry(jb, { depth: LEN, bevelEnabled: false }), concM()); jm.position.set(0, 0, Z0 - LEN); jm.castShadow = jm.receiveShadow = true; jm.userData.ink = 0.0025; R.add(jm);
  const amb = lit("#ffb21a", 1.4);
  for (let z = Z0 - 4; z > Z0 - LEN; z -= 12) for (const s of [1, -1]) bt.add(rbox(0.04, 0.1, 0.16, 0.01), amb, s * 0.16, 0.62, z, 0, s * 0.42);
  for (let z = Z0 - 2; z > Z0 - LEN; z -= 4) bt2.add(new THREE.BoxGeometry(0.7, 0.012, 0.02), std("#8f8b84"), 0, 0.005, z); // joints
  // ---------------- guard rails (W-beam on posts) ----------------
  const rail = (x: number, z0: number, z1: number, s: number) => { const L = z0 - z1, beam = new THREE.Group(); R.add(beam);
    B(beam, 0.06, 0.34, L, metal("#c3c8cf", 0.32), x, 0.62, (z0 + z1) / 2, 0.025); B(beam, 0.03, 0.06, L, metal("#9da3ab", 0.35), x + s * 0.03, 0.62, (z0 + z1) / 2, 0.01);
    for (let z = z0; z > z1; z -= 1.9) { bt.add(rbox(0.12, 0.72, 0.12, 0.02), std("#8d9299", 0.6), x + s * 0.12, 0.36, z); bt.add(rbox(0.08, 0.08, 0.04, 0.01), lit("#ffffff", 1.1), x - s * 0.04, 0.85, z); } };
  rail(W + 2.6, -14, -420, 1); rail(-(W + 2.6), Z0, -28, -1); rail(-(W + 2.6), -88, -420, -1);
  // ---------------- median light poles (84, 36, -12, -60 ... keep them off the crash frames' thirds) ----------------
  const gm = metal("#a9aeb6", 0.4);
  for (let z = Z0 - 6; z > Z0 - LEN; z -= 48) { cyl(R, 0.09, 0.14, 11, gm, 0, 5.5 + 0.84, z, 10); for (const s of [1, -1]) { const arm = B(R, 2.6, 0.1, 0.1, gm, s * 1.3, 11.4, z, 0.03); arm.rotation.z = s * 0.06;
    B(R, 0.85, 0.18, 0.36, "#d9dce0", s * 2.5, 11.35, z, 0.06); const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.26), lit("#fff1cf", 2.2)); lamp.position.set(s * 2.5, 11.24, z); R.add(lamp); } }
  // ---------------- overhead gantry with green signs ----------------
  const gz = -30;
  for (const s of [1, -1]) { cyl(R, 0.3, 0.34, 9.4, gm, s * (W + 1.6), 4.7, gz, 14); Bs(R, 1.3, 0.55, 1.3, concM(), s * (W + 1.6), 0, gz); }
  for (const y of [7.7, 9.0]) for (const dz of [-0.45, 0.45]) B(R, 2 * W + 4, 0.14, 0.14, gm, 0, y, gz + dz, 0.03);
  for (let x = -W - 1.4; x <= W + 1.4; x += 1.3) for (const dz of [-0.45, 0.45]) { bt.add(rbox(0.08, 1.3, 0.08, 0.02), gm, x, 8.35, gz + dz); bt.add(new THREE.BoxGeometry(0.05, 1.7, 0.05), gm, x + 0.65, 8.35, gz + dz, 0, 0.75); }
  const gsign = (x: number, w: number, tex: THREE.Texture, face: number) => { B(R, w + 0.12, 2.82, 0.14, "#5d636b", x, 8.3, gz + face * 0.55); panel(R, w, 2.7, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }), x, 8.3, gz + face * 0.63, face > 0 ? 0 : Math.PI);
    for (const k of [-0.3, 0.3]) { B(R, 0.12, 0.16, 0.5, "#3a3f46", x + k * w, 9.85, gz + face * 0.85, 0.03); } };
  gsign(4.2, 5.6, gantryTex("a", "Armadillo Springs", "Pecan Flats", "EXIT 58  1 MILE", "58"), 1);
  gsign(10.6, 4.6, gantryTex("b", "TheGeocist", "Next Right", "EXIT 59"), 1);
  gsign(-5.0, 5.6, gantryTex("c", "Bluebonnet", "Longhorn Lake", "EXIT 61", "58"), -1);
  gsign(-11.0, 4.6, gantryTex("d", "Tumbleweed", "City Center", "2 MILES"), -1);
  // ---------------- road signs ----------------
  roadSign(R, W + 2.0, -46, 0, speedTex(), 0.9, 1.15, 1.6);
  roadSign(R, -(W + 2.1), -72, 0, wrongWayTex(), 1.6, 1.05, 1.5);
  roadSign(R, -(W + 2.1), -82, 0, doNotEnterTex(), 1.0, 1.0, 1.6);
  roadSign(R, 1.3, -78, 0, wrongWayTex(), 1.3, 0.86, 1.2).rotation.y = -0.25;
  // mile marker + delineator posts along both shoulders
  const mmTex = ctex("tx_mile", 128, 320, (g) => { g.fillStyle = "#0f6b3c"; g.beginPath(); g.roundRect(0, 0, 128, 320, 14); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.roundRect(8, 8, 112, 304, 10); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "MILE", 64, 70, 40, 100, LAT, "800"); fit(g, "58", 64, 170, 96, 108, LAT, "900"); fit(g, "TX", 64, 262, 40, 100, LAT, "800"); });
  roadSign(R, W + 1.15, -16, -0.25, mmTex, 0.3, 0.75, 0.9);   // well behind him: it used to cover his face
  for (const s of [1, -1]) for (let z = Z0 - 1; z > -330; z -= 30) delineator(bt, s * (W + 1.0), z, s < 0);
  // ---------------- ranch side (east, x > 0) ----------------
  ranchFence(bt, W + 9, Z0, -300, [2.4, 10.6]); ranchFence(bt, -(W + 9), Z0, -300);
  const ranchTex = ctex("tx_ranch", 1024, 268, (g) => { g.fillStyle = "#3b2a1e"; g.fillRect(0, 0, 1024, 268); g.fillStyle = "#f2e3c4"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "★ GEOCIST RANCH ★", 512, 134, 150, 960, LAT, "900"); });
  ranchGate(R, W + 9, 6.5, ranchTex);
  const mbTex = ctex("tx_mb", 256, 96, (g) => { g.fillStyle = "#f2efe6"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#1b2a44"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 128, 50, 54, 236, LAT, "900"); });
  mailbox(R, W + 1.9, -4.2, mbTex);
  // utility cabinet with the hidden subscribe sticker (seen right of the truck in the opener, behind him in the door shot)
  { const cx = W + 5.6, cz = -2.0;
    Bs(R, 1.1, 0.14, 0.8, concM(), cx, 0, cz, 0.03); Bs(R, 0.95, 1.76, 0.62, std("#a7b0a2", 0.6), cx, 0.12, cz, 0.05); Bs(R, 1.05, 0.1, 0.72, std("#8d968a", 0.6), cx, 1.86, cz, 0.03);
    B(R, 0.02, 0.6, 0.03, std("#56605a"), cx + 0.3, 1.0, cz + 0.32); B(R, 0.9, 0.012, 0.02, std("#7d8679"), cx, 0.5, cz + 0.315); B(R, 0.06, 0.12, 0.02, "#e8c22a", cx - 0.3, 1.55, cz + 0.32);
    for (let i = 0; i < 5; i++) B(R, 0.32, 0.018, 0.02, std("#7d8679"), cx - 0.18, 1.2 + i * 0.05, cz + 0.315);
    sticker(R, 0.5, cx + 0.05, 1.6, cz + 0.322);
    cyl(R, 0.05, 0.05, 1.2, std("#4a4f55", 0.7), cx - 0.6, 0.6, cz, 8); }
  // water tower (TEXAS), pumpjack, flag
  waterTower(R, 31, -70, 1, -0.22);
  const pj = pumpjack(R, 33, -20, 0.95, 0.2);
  const fl = flagPole(R, W + 3.6, -24, 9.5, txFlagTex());
  // billboards
  const bb1 = bbTex("bbq", (g) => { const gr = g.createLinearGradient(0, 0, 0, 500); gr.addColorStop(0, "#f7c03a"); gr.addColorStop(1, "#e8742a"); g.fillStyle = gr; g.fillRect(0, 0, 1200, 500);
    g.fillStyle = "#4a1d0e"; g.textAlign = "left"; g.textBaseline = "middle"; fit(g, "BIG RON'S BBQ", 60, 140, 150, 760, LAT, "900"); fit(g, "Brisket as big as your truck", 64, 270, 70, 760, LAT, "800");
    g.fillStyle = "#fff"; g.beginPath(); g.roundRect(60, 350, 400, 100, 20); g.fill(); g.fillStyle = "#c8102e"; fit(g, "EXIT 58 →", 260 - 120 + 120, 400, 64, 360, LAT, "900");
    g.fillStyle = "#7a3418"; g.beginPath(); g.ellipse(1000, 260, 150, 110, 0, 0, 7); g.fill(); g.fillStyle = "#a54a22"; g.beginPath(); g.ellipse(980, 240, 120, 80, 0, 0, 7); g.fill(); });
  const bb2 = channelTex("#0b2f7a", "#ffffff", "Maps • Roads • Weird Rules");
  const bb3 = bbTex("boots", (g) => { g.fillStyle = "#1f8a9a"; g.fillRect(0, 0, 1200, 500); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "WORLD'S BIGGEST BOOTS", 600, 150, 120, 1100, LAT, "900");
    fit(g, "12 MILES  •  OPEN 24/7", 600, 300, 80, 900, LAT, "800"); g.fillStyle = "#8a4b22"; g.fillRect(470, 360, 90, 100); g.fillRect(470, 430, 170, 40); g.fillRect(640, 360, 90, 100); g.fillRect(640, 430, 170, 40); });
  billboard(R, -27, -24, 0.45, bb1, 12, 5, 7.5);
  billboard(R, 30, -112, -0.4, bb2, 11, 4.2, 7);
  billboard(R, -30, -128, 0.5, bb3, 12, 5, 7.5);
  // ---------------- vegetation: live oaks, mesquite, scrub, cactus, bluebonnets ----------------
  let n = 0;
  const near: [number, number][] = [[W + 9.5, 26], [W + 12.5, -16], [W + 22, -34], [W + 26, -98], [W + 12, -92], [W + 20, -120], [W + 14, -140],
    [-(W + 12), 24], [-(W + 13), 2], [-(W + 15), -14], [-(W + 12), -40], [-(W + 18), -52], [-(W + 13), -66], [-(W + 15), -98], [-(W + 12), -112], [-(W + 17), -150], [-(W + 13), -175], [W + 13, -170]];
  for (const [x, z] of near) { n++; tree(R, n % 3 === 0 ? "broad" : "oak", x, z, 1.45 + (n % 4) * 0.22, n * 3 + 1); }
  for (const s of [1, -1]) for (let z = Z0 - 6; z > -330; z -= 6 + (n % 4) * 2) { n++; const x = s * (W + 22 + (n % 6) * 3.2);
    if (n % 3 === 0) tree(R, "oak", x, z, 1.6 + (n % 3) * 0.3, n); else if (n % 3 === 1) bush(R, x, z, 1.6 + (n % 2) * 0.5, TREE_COL.oak[n % 3], n); }
  const fm = new THREE.MeshStandardMaterial({ color: "#3f8a2a", roughness: 0.95, vertexColors: true });
  for (const s of [1, -1]) for (let z = Z0; z > -620; z -= 8) for (let k = 0; k < 2; k++) { const rr = 3 + ((Math.abs(z * 7 + k * 13) % 5)) * 0.6; bt.add(lumpy(rr, z + k, 3), fm, s * (W + 40 + k * 9 + (Math.abs(z * 3) % 6)), rr * 1.3 + k, z + k * 3, 0, 0, 0, 1); }
  // scrub bushes + prickly pear along the verges, bluebonnet carpets
  for (const s of [1, -1]) for (let z = Z0 - 2; z > -260; z -= 5.5) { n++; const x = s * (W + 5 + (n % 5) * 0.8);
    if (Math.abs(z - 6.5) < 4 && s > 0) continue;
    if (n % 4 === 0) pricklyPear(bt, x, z, 0.9 + (n % 3) * 0.2, n); else if (n % 4 === 1) bush(R, x + s * 1.2, z, 0.7 + (n % 3) * 0.2, ["#6f9a3a", "#7ea548", "#5d8c32"][n % 3], n);
    if (n % 3 === 0 && z > -140) flowers(bt2, x - s * 1.4, z + 1.2, 18, 1.2, n); }
  flowers(bt2, W + 5.2, 1.0, 90, 2.2, 5); flowers(bt2, W + 3.4, -4.5, 60, 1.5, 6); flowers(bt2, W + 6.6, -10, 90, 2.4, 7); flowers(bt2, W + 4.0, -16, 60, 1.6, 8); flowers(bt2, W + 4.6, 12.5, 70, 1.8, 12);
  flowers(bt2, -(W + 4.5), -58, 50, 2.0, 9); flowers(bt2, -(W + 5.2), -50, 40, 1.8, 10); flowers(bt2, -(W + 3.8), -63, 34, 1.5, 11);
  // tumbleweeds by the ranch
  for (const [x, z, s] of [[W + 7.5, -1, 0.5], [-(W + 6.5), -47, 0.45]] as [number, number, number][]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), new THREE.MeshStandardMaterial({ color: "#b89a62", roughness: 1, wireframe: true })); m.position.set(x, s, z); m.userData.noInk = true; R.add(m); }
  // pebbles on the gravel + grass tufts on the verge and along the asphalt edge (un-inked so they never read as holes)
  { const stone = new THREE.IcosahedronGeometry(0.03, 0), sc = [std("#8a8278"), std("#a39a8c"), std("#6f6a64"), std("#b8ab94")], tc = [std("#7aa83e"), std("#93b44a"), std("#5f8f30"), std("#a6be5a")];
    for (let i = 0; i < 380; i++) { const x = W + 0.6 + H(i * 1.3) * 4.4, z = 32 - H(i * 2.7 + 1) * 70, sz = 0.6 + H(i * 5.1) * 1.4;
      bt2.add(stone, sc[i % 4], x, 0.02, z, H(i) * 6, H(i + 3) * 3, 0, sz);
      if (i % 3 === 0) tuft(bt2, W + 3.6 + H(i * 7.7) * 2.2, 32 - H(i * 3.3) * 70, 0.9 + H(i) * 0.6, i * 0.37, tc); }
    for (const s of [1, -1]) for (let z = 40; z > -140; z -= 0.9) { const k = H(z * 3.7 + s); if (k < 0.35) continue; tuft(bt2, s * (W + 0.45 + H(z * 1.9) * 0.5), z + H(z) * 0.6, 0.7 + k * 0.7, z * 1.3 + s, tc); } }
  bt.flush(R); bt2.flush(R, false);
  hills(R, { r: 480, h: 42, cols: ["#6e9e45", "#86b05a", "#a3c07c"], n: 18, seed: 7 });
  // the airliner heading home, descending across the sky with a contrail (the "he flies home" callback)
  const plane = airliner(); plane.scale.setScalar(0.9); R.add(plane);
  // ---------------- cars ----------------
  const truck = makeCar("pickup", { color: "#7a2fd0", plate: "HOWDY", plateStyle: "us", hubcaps: true }) as THREE.Group; R.add(truck);
  const sedan = makeCar("sedan", { color: "#8e44e6", plate: "YEEHAW", plateStyle: "us", hubcaps: true }) as THREE.Group; R.add(sedan);
  NT = truck.userData.len ?? 2.78; NS = sedan.userData.len ?? 2.45; TRUCK = truck; SEDAN = sedan;
  const traffic: { g: THREE.Group; x: number; z0: number; v: number }[] = [];
  ["#f2f2f4", "#2b2f3a", "#c9ccd2", "#1f4fa8", "#b01a2a", "#e8e4da", "#3b6e3a", "#d9d2c0", "#f0b21a", "#5a5f6a"].forEach((c, i) => {
    const g = makeCar((["suv", "sedan", "hatch", "pickup", "van"] as const)[i % 5], { color: c, plateStyle: "us", lite: true }) as THREE.Group; const nb = i % 2 === 0; g.rotation.y = nb ? Math.PI / 2 : -Math.PI / 2; R.add(g);
    const lane = nb ? [3.35, 6.95, 10.55][i % 3] : -[3.35, 6.95][i % 2];
    traffic.push({ g, x: lane, z0: -40 - i * 47, v: nb ? -(23 + (i % 3) * 3) : 25 + (i % 3) * 3 }); });
  // opener: three northbound cars sweeping past the low camera (57.2 - 58.7)
  const opCars = ([["sedan", "#c9ccd2", 10.55, 36, -27], ["suv", "#1f4fa8", 6.95, 8, -24], ["van", "#f2f2f4", 6.95, 58, -28]] as [string, string, number, number, number][]).map(([ty, c, x, z0, v]) => {
    const g = makeCar(ty, { color: c, plateStyle: "us" }) as THREE.Group; g.rotation.y = Math.PI / 2; R.add(g); return { g, x, z0, v }; });
  // crash A: one white SUV doing it RIGHT (southbound, heading +z in lane -6.95) swerves past him with the brakes on
  const suv = makeCar("suv", { color: "#f4f4f6", plateStyle: "us", lights: true }) as THREE.Group; suv.rotation.y = -Math.PI / 2; R.add(suv);
  // skid marks: grow from where the brakes went on to the current tyre position
  const skidTex = ctex("tx_skid", 64, 512, (g) => { for (let i = 0; i < 512; i++) { g.fillStyle = `rgba(20,18,20,${(0.25 + 0.35 * (i / 512)) * (0.8 + 0.2 * Math.sin(i * 0.3))})`; g.fillRect(8, i, 48, 1); } });
  const skidM = new THREE.MeshBasicMaterial({ map: skidTex, transparent: true, depthWrite: false, color: "#ffffff" }); skidM.userData.noInk = true;
  const skids: { m: THREE.Mesh; car: THREE.Group; sgn: number }[] = [];
  for (const [car, sgn] of [[truck, 1], [sedan, -1]] as [THREE.Group, number][]) for (const w of [-0.84, 0.84]) {
    const m = flat(R, 0.24, 1, skidM, P.x + w, 0.037, P.z); m.visible = false; if (sgn < 0) m.rotation.z = Math.PI; skids.push({ m, car, sgn }); }
  // ---------------- crash FX: debris, glass sparkle, dust, steam, the hubcap ----------------
  const fx = new THREE.Group(); R.add(fx); const pieces: FxPiece[] = [];
  const debrisM = [std("#7a2fd0", 0.35), std("#8e44e6", 0.35), std("#1b1c22", 0.7), std("#d7dbe0", 0.3), std("#ff7a1a", 0.4)];
  for (let i = 0; i < 34; i++) { const glass = i >= 22; const r1 = H(i + 1), r2 = H(i + 7.3), r3 = H(i * 3.1 + 2);
    const geo = glass ? new THREE.OctahedronGeometry(0.05 + r1 * 0.05, 0) : new THREE.BoxGeometry(0.08 + r1 * 0.22, 0.03 + r2 * 0.05, 0.06 + r3 * 0.16);
    const m = new THREE.Mesh(geo, glass ? lit(i % 2 ? "#e8fbff" : "#bfe8ff", 2.6) : debrisM[i % debrisM.length]); m.castShadow = !glass; m.userData.noInk = glass; m.visible = false; fx.add(m);
    const a = r1 * Math.PI * 2, up = 2.5 + r2 * 5.5, out = 2 + r3 * 4.5;
    pieces.push({ m, glass, p0: new THREE.Vector3(P.x + (r2 - 0.5) * 0.8, 0.8 + r3 * 0.4, P.z + (r1 - 0.5) * 0.6), v: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out * 0.8), w: new THREE.Vector3(r1 * 20, r2 * 16, r3 * 18), tl: 0.9 + r3 * 0.5 }); }
  // soft round puffs: 20 dust (impact) + 8 steam per car
  const puffGeo = new THREE.SphereGeometry(1, 20, 14);
  const mkPuff = (col: string, em: number) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: 1, transparent: true, opacity: 0.5, depthWrite: false, emissive: col, emissiveIntensity: em });
    const p = new THREE.Mesh(puffGeo, m); p.visible = false; p.userData.noInk = true; p.castShadow = false; p.renderOrder = 3; fx.add(p); return p; };
  const dust = Array.from({ length: 20 }, () => mkPuff("#efe6d6", 0.35)), steam = Array.from({ length: 16 }, () => mkPuff("#e8eef5", 0.6));
  // hubcap: nested groups (precession yaw -> tilt -> spin) around a copy of the kit's own chrome wheel cover
  const hubY = new THREE.Group(), hubT = new THREE.Group(), hubS = new THREE.Group(); hubY.add(hubT); hubT.add(hubS); fx.add(hubY);
  let HR = 0.264;
  { const kc = truck.userData.hubcap as THREE.Mesh | undefined;
    if (kc) { const g = kc.geometry.clone(); g.computeBoundingBox(); const bb = g.boundingBox!; g.translate(0, 0, -(bb.min.z + bb.max.z) / 2); g.rotateX(-Math.PI / 2); HR = Math.max(bb.max.x, 0.2);
      const m = new THREE.Mesh(g, kc.material); m.castShadow = true; m.userData.ink = 0.003; hubS.add(m);
      const back = cyl(hubS, HR * 0.98, HR * 0.98, 0.01, metal("#9aa1aa", 0.3), 0, -0.02, 0, 28); back.userData.noInk = true; }
    else { const d = cyl(hubS, HR, HR, 0.04, metal("#e3e7ec", 0.18), 0, 0, 0, 28); d.userData.ink = 0.004; } }
  hubY.visible = false;

  // ---------------- per-frame state ----------------
  const tmp = new THREE.Vector3();
  const truckAt = (t: number) => P.z + NT + dist(Math.max(0, CRASH_T - t)), sedanAt = (t: number) => P.z - NS - dist(Math.max(0, CRASH_T - t));
  const update = ({ t }: { t: number }) => {
    for (const c of traffic) { const z = ((c.z0 + c.v * t - Z0) % 640 - 640) % 640 + Z0 - 40; c.g.position.set(c.x, 0, z); spinWheels(c.g, Math.abs(c.v) * t); c.g.visible = !(t > T0 && Math.abs(c.x - P.x) < 1 && Math.abs(z - P.z) < 60); }
    for (const c of opCars) { const z = c.z0 + c.v * (t - 57.18); c.g.position.set(c.x, 0, z); spinWheels(c.g, -c.v * t); c.g.visible = t < 58.72; }
    // the airliner: descending right-to-left far up in the opener's sky
    { const k = (t - 57.18) / 1.54; plane.position.set(lerp(-6, -88, k), lerp(118, 106, k), -420); plane.rotation.set(0, Math.PI, -0.07); plane.visible = t < 58.72; }
    // the scripted SUV (crash A)
    { const ts = t - 61.6, z = truckAt(61.6) - 0.6 + 22 * ts, sw = cl((t - 61.42) / 0.3), x = -6.95 + 0.75 * ease(sw) - 0.25 * ease((t - 61.75) / 0.4);
      suv.position.set(x, 0, z); suv.rotation.set(0, -Math.PI / 2 - 0.08 * Math.sin(Math.PI * sw) + 0.04 * ease((t - 61.7) / 0.3), 0); spinWheels(suv, 22 * t); setBrake(suv, t > 61.45);
      suv.visible = t > T0 && t < 62.0; }
    // pumpjack nods, flag waves
    const ph = t * 2.2; pj.beam.rotation.z = 0.16 * Math.sin(ph); pj.crank.rotation.z = ph; fl.wave(t);
    // ----- the two purple cars -----
    const hc = truck.userData.hubcap as THREE.Object3D | undefined; if (hc) hc.visible = t < CRASH_T;
    if (t < T0) {
      truck.position.set(PARK[0], 0, PARK[2]); truck.rotation.set(0, Math.PI / 2, 0); crumple(truck, 0); spinWheels(truck, 0);
      openDoor(truck, "fr", doorK(t)); openDoor(truck, "fl", 0); setLights(truck, false);
      sedan.position.set(P.x, 0, -400); crumple(sedan, 0); openDoor(sedan, "fr", 0);
    } else {
      openDoor(truck, "fr", 0);
      const tau = CRASH_T - t, s = t - CRASH_T;
      if (tau > 0) { const d = dist(tau);
        truck.position.set(P.x, 0, truckAt(t)); truck.rotation.set(0, Math.PI / 2, 0); sedan.position.set(P.x, 0, sedanAt(t)); sedan.rotation.set(0, -Math.PI / 2, 0);
        const dip = t > TB ? 0.025 * Math.min(1, (t - TB) / 0.15) : 0; truck.rotation.z = -dip; sedan.rotation.z = -dip;
        spinWheels(truck, dist(1.1) - d); spinWheels(sedan, dist(1.1) - d); crumple(truck, 0); crumple(sedan, 0); openDoor(truck, "fl", 0); openDoor(sedan, "fr", 0);
        setLights(sedan, t > 61.72 && Math.floor(t * 8) % 2 === 0); setBrake(truck, t > TB); setBrake(sedan, t > TB);
      } else {
        const rb = out3(s / 0.45), k = ease(s / 0.12), pitch = s < 0.4 ? -0.11 * Math.sin(Math.PI * Math.min(1, s / 0.4)) : 0;
        truck.position.set(P.x - 0.12 * rb, Math.abs(Math.sin(pitch)) * NT * 0.9, P.z + NT + 0.35 * rb); truck.rotation.set(0, Math.PI / 2 + 0.07 * rb, pitch);
        sedan.position.set(P.x + 0.1 * rb, Math.abs(Math.sin(pitch)) * NS * 0.7, P.z - NS - 0.3 * rb); sedan.rotation.set(0, -Math.PI / 2 + 0.06 * rb, pitch * 0.8);
        crumple(truck, k); crumple(sedan, k); spinWheels(truck, dist(1.1) + 0.35 * rb); spinWheels(sedan, dist(1.1) + 0.3 * rb);
        setLights(sedan, false); setBrake(truck, false); setBrake(sedan, false);
        const dk = t > 62.75 ? ease((t - 62.75) / 0.25) * 0.85 : 0; openDoor(truck, "fl", dk); openDoor(sedan, "fr", dk);
      }
    }
    // ----- skid marks: from the brake point to the current front-tyre position -----
    for (const sk of skids) { const on = t > TB + 0.03; sk.m.visible = on; if (!on) continue;
      const tt = Math.min(t, CRASH_T), axF = sk.sgn > 0 ? 1.85 : 1.45, zc = sk.sgn > 0 ? truckAt(tt) : sedanAt(tt), zb = sk.sgn > 0 ? truckAt(TB) : sedanAt(TB);
      const a = zb - sk.sgn * axF + sk.sgn * 0.0, b = zc - sk.sgn * axF, L = Math.max(0.05, Math.abs(a - b));
      sk.m.scale.set(1, L, 1); sk.m.position.z = (a + b) / 2; }
    // ----- debris + glass -----
    const s = t - CRASH_T;
    for (const pc of pieces) { pc.m.visible = s >= 0 && (!pc.glass || s < pc.tl);
      if (!pc.m.visible) continue;
      const tl = (pc.v.y + Math.sqrt(pc.v.y * pc.v.y + 2 * 9.8 * pc.p0.y)) / 9.8, ss = Math.min(s, tl);
      pc.m.position.set(pc.p0.x + pc.v.x * ss, pc.p0.y + pc.v.y * ss - 4.9 * ss * ss, pc.p0.z + pc.v.z * ss);
      if (s > tl) { const sl = 1 - Math.exp(-(s - tl) * 6); pc.m.position.x += pc.v.x * 0.12 * sl; pc.m.position.z += pc.v.z * 0.12 * sl; pc.m.position.y = 0.03; pc.m.rotation.set(0, pc.w.y * tl, 0); }
      else pc.m.rotation.set(pc.w.x * ss, pc.w.y * ss, pc.w.z * ss);
      if (pc.glass) pc.m.scale.setScalar(1 - cl((s - pc.tl + 0.3) / 0.3)); }
    // ----- dust: soft puffs along both bumpers, growing, rising and fading over ~0.5 s -----
    dust.forEach((p, i) => { const a = s - (i % 4) * 0.025; p.visible = s >= 0 && a >= 0 && a < 0.6; if (!p.visible) return;
      const side = (i / 19 - 0.5) * 2.4, out = (H(i * 4.1) - 0.5) * 2, k = out3(a / 0.5), m = p.material as THREE.MeshStandardMaterial;
      p.position.set(P.x + side + Math.sign(side) * 0.9 * k, 0.35 + 1.2 * k * (0.6 + 0.4 * H(i)), P.z + out * (0.4 + 1.6 * k));
      p.scale.setScalar(0.25 + 0.75 * k * (0.8 + 0.4 * H(i * 2.3))); m.opacity = 0.55 * (1 - cl(a / 0.55)); });
    // ----- steam: 8 puffs per car from userData.steam, rising 2.5 m with a sideways drift -----
    steam.forEach((p, i) => { const car = i < 8 ? truck : sedan, j = i % 8, per = 1.1, a0 = t - 62.55 - j * (per / 8); p.visible = a0 >= 0; if (!p.visible) return;
      const a = a0 % per, q = a / per, sp = car.userData.steam as THREE.Vector3 | undefined, m = p.material as THREE.MeshStandardMaterial; tmp.copy(sp ?? new THREE.Vector3(1.6, 1.1, 0)); car.localToWorld(tmp); R.worldToLocal(tmp);
      p.position.set(tmp.x + Math.sin(j * 2.1 + t * 2.0) * 0.45 * q + 0.35 * q, tmp.y + 0.05 + 2.5 * Math.pow(q, 0.8), tmp.z + Math.cos(j * 1.7) * 0.5 * q);
      p.scale.setScalar(0.12 + 0.68 * Math.pow(q, 0.7)); m.opacity = 0.75 * cl(q / 0.12) * (1 - q) * cl((t - 62.55) / 0.2 + 0.2); });
    // ----- the hubcap: launched at impact (crash), drops into the mad shot, rolls past and wobbles to rest -----
    hubY.visible = s > 0;
    if (s > 0) {
      if (t < 62.75) { const a = s; hubY.position.set(P.x - 1.2 - a * 3.2, 0.6 + a * 9 - 4.9 * a * a, P.z + 0.6 - a * 1.5); hubY.rotation.set(0, 0.4, 0); hubT.rotation.set(0, 0, 1.1 + a * 3); hubS.rotation.set(0, a * 26, 0); }
      else { const x = -14.25, zL = P.z - 1.35, z1 = P.z + 0.55, tl = 62.91, tr = 63.75, te = 64.4;
        if (t < tl) { const a = t - 62.75; hubY.position.set(x + 0.4 * (1 - a / 0.16), Math.max(HR, 1.5 - 7 * a - 4.9 * a * a), zL - 0.3 * (1 - a / 0.16)); hubY.rotation.set(0, 0.3, 0); hubT.rotation.set(0, 0, 1.0 + a * 4); hubS.rotation.set(0, a * 30, 0); }
        else if (t < tr) { const k = (t - tl) / (tr - tl), d = (z1 - zL) * (1 - (1 - k) * (1 - k)), bounce = Math.abs(Math.sin(k * Math.PI * 2.5)) * 0.22 * (1 - k);
          hubY.position.set(x, HR + bounce, zL + d); hubY.rotation.set(0, Math.PI / 2 + 0.08 * Math.sin(k * 9), 0); hubT.rotation.set(0, 0, Math.PI / 2 - 0.08 - 0.12 * k); hubS.rotation.set(0, -d / HR, 0); }
        else { const k = cl((t - tr) / (te - tr)), th = (Math.PI / 2 - 0.2) * Math.pow(1 - k, 1.6) + 0.035, prec = (t - tr) * (7 + 26 * k);
          hubY.position.set(x, HR * Math.sin(th) + 0.02, z1); hubY.rotation.set(0, Math.PI / 2 + prec, 0); hubT.rotation.set(0, 0, th); hubS.rotation.set(0, -(z1 - zL) / HR, 0);
          if (t >= te) { hubY.rotation.set(0, Math.PI / 2 + (te - tr) * (7 + 26), 0); hubT.rotation.set(0, 0, 0.035); hubY.position.y = HR * Math.sin(0.035) + 0.02; } } }
    }
  };
  update({ t: 57.2 });
  return { root: R, update };
}

// ---------------- the door gag: his hand rides the door's free-edge handle ----------------
const DOOR0 = 58.85, DOOR1 = 59.42;
const doorK = (t: number) => (t < DOOR0 ? 0 : ease((t - DOOR0) / (DOOR1 - DOOR0)) * 0.92);
const DOOR_A = 58.72, DOOR_B = 60.26;
const doorCam = (u: number): Cam => { const k = 0.72 * out3(u * 2.6) + 0.28 * u;
  return { pos: lerp3([19.6, 1.5, 4.9], [19.0, 1.45, 4.1], k), look: lerp3([15.9, 1.3, -0.9], [16.0, 1.28, -1.0], k), fov: 46, roll: -0.03 }; };
const HAND = { r: 0.63, y: 1.16, s: 0.95 };          // reach sprite (flipped): ball hand 0.63 m left of the card centre, 1.16 m up at s 0.95
/** where to stand so the (flipped) reach hand covers the handle as seen from camera position cp */
function handlePose(t: number, cp: V3) {
  const truck = TRUCK, R = ROOT; if (!truck || !R) return { x: 15.6, z: -0.6, y: 0 };
  const d = truck.userData.doors?.fr as THREE.Object3D | undefined; if (!d) return { x: 15.6, z: -0.6, y: 0 };
  truck.updateMatrixWorld(true);
  const w = truck.userData.width ?? 0.98, h = new THREE.Vector3(0.45 - d.position.x, 1.15 - d.position.y, w + 0.03 - d.position.z); d.localToWorld(h); R.worldToLocal(h);
  const toC = new THREE.Vector3(cp[0] - h.x, 0, cp[2] - h.z).normalize(), hd = h.clone().addScaledVector(toC, 0.35);
  const yaw = Math.atan2(cp[0] - hd.x, cp[2] - hd.z), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  return { x: hd.x + HAND.r * rx, z: hd.z + HAND.r * rz, y: h.y - HAND.y };
}
const doorCast = (t: number): Act[] => {
  const u = cl((t - DOOR_A) / (DOOR_B - DOOR_A)), cp = doorCam(u).pos, hp = handlePose(t, cp);
  const face = fx(t, [[58.72, "content"], [59.5, "grin"]]);
  if (t < DOOR0) { const k = ease((t - DOOR_A) / (DOOR0 - DOOR_A)); return [{ k: `tourist_walk${(Math.floor(t / 0.15) % 2) + 1}_content`, x: hp.x + 0.7 * (1 - k), z: hp.z + 0.5 * (1 - k), y: 0, s: HAND.s, flip: true, hop: walk(t) }]; }
  const settle = t > DOOR1 ? 0.012 * Math.sin((t - DOOR1) * 5) : 0;
  return [{ k: `tourist_reach_${face}`, x: hp.x, z: hp.z, y: Math.max(-0.04, hp.y) + settle, s: HAND.s, flip: true, roll: t < DOOR1 ? -0.04 * Math.sin(Math.PI * cl((t - DOOR0) / (DOOR1 - DOOR0))) : 0 }];
};
// nowheel2 stands him where the door shot left him (beside the open door's free edge)
const NW = { x: 16.3, z: -0.75 };
// cab-centred point (z = 0, between both seats), x/y relative to the passenger seat
const inCab = (dx: number, dy: number, dz = 0): V3 => { const ps = TRUCK?.userData.passengerSeat as THREE.Vector3 | undefined; return inTruck(dx, dy, (ps ? -ps.z : 0) + dz); };
const inTruck = (dx: number, dy: number, dz: number): V3 => {
  const tr = TRUCK, ps = tr?.userData.passengerSeat as THREE.Vector3 | undefined;
  if (!tr || !ps) return [PARK[0] + dz, 1 + dy, PARK[2] - dx];
  tr.updateMatrixWorld(true); const v = tr.localToWorld(new THREE.Vector3(ps.x + dx, ps.y + dy, ps.z + dz)); return [v.x, v.y, v.z];
};

// ---------------- crash cameras ----------------
const truckZ = (t: number) => P.z + NT + dist(Math.max(0, CRASH_T - t));
const sedanZ = (t: number) => P.z - NS - dist(Math.max(0, CRASH_T - t));
const CA2 = 61.72, CB = 61.98;
/** crash: A = tracking ahead of his truck looking back through the windscreen (2-3 deg down: no gantry strips);
 *  A2 = the mirror insert on driver2 (sedan headlights flashing); B = low 3/4 wide on the outer shoulder, meeting point ~55 % down */
const crashCam = (_u: number, t: number): Cam => {
  if (t < CA2) { const tz = truckZ(t), k = out3((t - T0) / 0.42); return { pos: [P.x - 2.4 - 0.4 * k, 1.55 - 0.1 * k, tz - 7.6 + 1.6 * k], look: [P.x - 0.5, 1.2, tz - 0.4], fov: 40, roll: 0.04 }; }
  if (t < CB) { const sz = sedanZ(t), k = out3((t - CA2) / 0.26); return { pos: [P.x + 2.0 + 0.2 * k, 1.45, sz + 7 - 1.2 * k], look: [P.x + 0.4, 1.2, sz + 0.3], fov: 40, roll: -0.05 }; }
  const bk = 0.6 * out3((t - CB) / 0.3) + 0.4 * cl((t - CB) / 0.77);
  return { pos: lerp3([-16.4, 1.3, P.z - 10.4], [-15.6, 1.3, P.z - 9.4], bk), look: lerp3([P.x - 0.2, 1.05, P.z + 1.0], [P.x - 0.2, 1.02, P.z + 0.8], bk), fov: 40, roll: -0.06 };
};
const madCam = (u: number, t: number): Cam => { const k = ease(u), kk = t > 64.4 && t < 64.47 ? (Math.floor(t * 30) % 2 ? 0.05 : -0.05) : 0;
  return { pos: [lerp(-23.6, -22.2, k) + kk, 1.62 + kk * 0.6, P.z + 0.05 * Math.sin(t * 2)], look: [-11.6, 1.42, P.z + 0.05], fov: lerp(44, 40, k), roll: 0.035 + 0.008 * Math.sin(t * 3) }; };

export const SETS: SetModule[] = [{
  name: "texas", build, shots: [
    { key: "texas", a: 57.18, tod: "day", dof: 0.35, shadowR: 30, sunAz: 2.2,
      cam: (u) => { const k = 0.72 * out3(u * 2.0) + 0.28 * u; return { pos: lerp3([15.0, 0.8, 17.8], [14.95, 0.72, 12.8], k), look: lerp3([17.3, 2.4, -40], [17.0, 1.9, -40], k), fov: 52, roll: lerp(0.026, 0.05, k) }; },
      focus: (t) => [lerp(17.9, 16.6, cl((t - 57.18) / 1.54)), 1.6, lerp(5.8, 3.6, cl((t - 57.18) / 1.54))],
      cast: (t) => { const k = cl((t - 57.18) / 1.54), w = Math.floor(t / 0.18) % 2;
        return [{ k: `tourist_walk${w + 1}_${fx(t, [[57.18, "content"], [57.95, "grin"]])}`, x: lerp(17.9, 16.6, k), z: lerp(5.8, 3.6, k), hop: walk(t), flip: true }]; } },
    { key: "door", a: DOOR_A, tod: "day", dof: 0.9, shadowR: 16, sunAz: 2.0,
      cam: (u) => doorCam(u), focus: (t) => { const p = handlePose(t, doorCam(cl((t - DOOR_A) / (DOOR_B - DOOR_A))).pos); return [p.x, 1.4, p.z]; },
      cast: doorCast },
    { key: "nowheel2", a: 60.26, tod: "day", dof: 0.8, shadowR: 10, sunAz: 2.0, near: 0.03,
      // he sits in the RIGHT (passenger) seat of his LHD pickup: an empty dash in front of him, the wheel on the far side
      // head-on through the windscreen: him stunned on one side, the steering wheel in front of the EMPTY seat beside him
      cam: (u, t) => { const k = ease(u), j = t > 60.45 && t < 60.57 ? Math.sin(Math.PI * (t - 60.45) / 0.12) : 0;
        return { pos: lerp3(inCab(2.7, 0.8), inCab(2.35, 0.74), k), look: lerp3(inCab(0.1, 0.54, 0.03), inCab(0.1, 0.52, 0.03), k), fov: 53 - j * 4, roll: 0.02 }; },
      focus: () => inTruck(0, 0.6, 0),
      cast: (t) => TRUCK ? [{ ...inSeat(TRUCK, `tourist_drive_${fx(t, [[60.26, "grin"], [60.42, "stunned"]])}`, "passenger"), hop: t > 60.45 && t < 60.57 ? 0.05 * Math.sin(Math.PI * (t - 60.45) / 0.12) : 0 }] : [] },
    { key: "crash", a: 61.3, tod: "day", dof: 0.4, shadowR: 26, sunAz: 2.5, cam: crashCam, shake: (t) => kick(t, CRASH_T, 0.16),
      focus: (t) => (t < CA2 ? [P.x - 0.42, 1.6, truckZ(t) - 0.5] : t < CB ? [P.x + 0.4, 1.5, sedanZ(t) + 0.3] : [P.x, 1.0, P.z]),
      cast: (t) => { const s = t - CRASH_T, b = s > 0 && s < 0.3 ? 0.08 * Math.sin(s * 40) * (1 - s / 0.3) : 0, l = s > 0 && s < 0.35 ? 0.1 * Math.sin(Math.PI * cl(s / 0.18)) : 0;
        return [...seatAct(`tourist_drive_${fx(t, [[61.3, "content"], [61.55, "oh"], [62.05, "stunned"]])}`, TRUCK, b, l), ...seatAct(`driver2_drive_${fx(t, [[61.3, "content"], [61.62, "oh"], [62.1, "stunned"]])}`, SEDAN, -b, l)]; } },
    { key: "mad", a: 62.75, tod: "day", dof: 0.9, shadowR: 14, sunAz: 2.3, cam: madCam,
      shake: (t) => kick(t, 62.95, 0.02) + kick(t, 63.35, 0.02),
      focus: [-13.6, 1.8, P.z],
      cast: (t) => { const tp = fx(t, [[62.75, "fist_angry"], [62.95, "fist_yell"], [63.35, "shrug_yell"], [63.7, "fist_angry"], [64.05, "fist_yell"]]);
        const dp = fx(t, [[62.75, "shrug_angry"], [62.95, "shrug_yell"], [63.35, "fist_yell"], [63.7, "shrug_angry"], [64.05, "fist_yell"]]);
        const end = t > 64.05 ? 1.6 : 1, sh = (p: string, ph: number) => (p.startsWith("fist") ? shake2(t + ph, 0.035 * end) : 0);
        return [{ k: `tourist_purple_${tp}`, x: -13.6, z: P.z + 1.25, roll: sh(tp, 0), hop: Math.abs(sh(tp, 0)) * 0.8 + (t > 64.05 && t < 64.2 ? 0.05 : 0), flip: true },
          { k: `driver2_purple_${dp}`, x: -13.6, z: P.z - 1.25, roll: sh(dp, 0.05), hop: Math.abs(sh(dp, 0.05)) * 0.8 + (t > 64.05 && t < 64.2 ? 0.04 : 0), flip: true }]; } },
  ],
}];
