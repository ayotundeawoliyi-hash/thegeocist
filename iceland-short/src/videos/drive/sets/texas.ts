// set module "texas": a Ricks-Clips Texas highway (divided, 3 lanes each way, jersey barrier, gantry, water tower
// painted TEXAS, pumpjack, billboards, lone-star flag, ranch gate + cattle guard, scrub, live oaks, bluebonnets).
// Shots: texas 57.18 (establishing, purple pickup parked on the shoulder), door 58.72 (opens the RIGHT door),
// nowheel2 60.26 (stunned), crash 61.30 (he drives on the LEFT, head-on with a purple sedan at CRASH_T),
// mad 62.75 (both purple-faced drivers yelling by the crumpled cars, steam, hubcap wobble).
// Set space: the highway runs along z; northbound (toward -z) traffic keeps RIGHT on x > 0, southbound on x < 0.
import * as THREE from "three";
import { SetModule, Cam, V3, CRASH_T, cl, ease, ease5, out3, lerp, lerp3, fz, walk, kick } from "../core";
import type { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, roadTex, grassTex, dirtTex, rep, tree, bush, hills, Batch, rbox, ctex, fit, LAT, sticker, metal, lumpy, TREE_COL, lit, channelTex } from "../kit";
import { makeCar, spinWheels, openDoor, crumple } from "../cars";
import { waterTower, pumpjack, billboard, bbTex, flagPole, txFlagTex, ranchFence, ranchGate, mailbox, roadSign, speedTex, wrongWayTex, doNotEnterTex, gantryTex, pricklyPear, flowers, concM } from "./texas_props";

const W = 15, LEN = 760, Z0 = 90;                 // one carriageway is 15 m wide (3 lanes + a 3 m shoulder)
const LANES = [3.35, 6.95, 10.55];                 // lane centres (|x|) per carriageway
const PARK: V3 = [13.85, 0, 0];                    // his pickup on the northbound shoulder, facing -z
const P = { x: -10.55, z: -55 };                   // the head-on impact point (southbound outer lane = his LEFT)
const T0 = 61.3;                                    // the crash run starts
const dist = (tau: number) => 9 * tau + 3 * tau * tau;   // distance to the impact point at tau seconds before it
const H = (s: number) => { const x = Math.sin(s * 12.9898) * 43758.5453; return x - Math.floor(x); };

let TRUCK: THREE.Group | null = null, SEDAN: THREE.Group | null = null;
const seatAct = (k: string, car: THREE.Group | null, hop = 0): Act[] => { if (!car) return []; const sd = car.userData.driverSeat as THREE.Vector3;
  return [{ k, f: car, x: sd.x, y: sd.y - 0.3 + hop, z: sd.z, s: 0.7, shadow: false }]; };
const shake2 = (t: number, a: number) => Math.sin(t * 60) * a;
type FxPiece = { m: THREE.Mesh; p0: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; glass: boolean; tl: number };

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch();
  // ---------------- ground ----------------
  flat(R, 1400, 1400, stdMap(rep(grassTex("#6fae36"), 330, 330)), 0, 0, Z0 - 500);
  const grav = stdMap(rep(dirtTex("#c4b393", "tx"), 2, 120), { roughness: 0.95 });
  for (const s of [1, -1]) flat(R, 3.2, LEN, grav, s * (W + 0.35 + 1.5), 0.012, Z0 - LEN / 2);
  // dry verge strips (Texas scrub) between the gravel and the fence
  const dry = stdMap(rep(grassTex("#93b44a"), 2, 160), { roughness: 0.95 });
  for (const s of [1, -1]) flat(R, 6, LEN, dry, s * (W + 6.4), 0.008, Z0 - LEN / 2);
  // gravel ranch drive from the shoulder to the gate
  flat(R, 16, 5.6, stdMap(rep(dirtTex("#c9b48e", "drv"), 3, 1)), W + 8, 0.016, 6.5);
  // ---------------- the two carriageways ----------------
  const rt = roadTex("tx_hwy", [[1.2 / W, 0.011, "#f2c531", 0, 0], [4.8 / W, 0.01, "#f6f6f2", 128, 384], [8.4 / W, 0.01, "#f6f6f2", 128, 384], [12 / W, 0.011, "#f6f6f2", 0, 0]], "#606168");
  for (const s of [1, -1]) { const m = stdMap(rep(rt, 1, LEN / 48), { roughness: 0.88 }); const o = flat(R, W, LEN, m, s * (W / 2 + 0.35), 0.02, Z0 - LEN / 2); if (s < 0) o.rotation.z = Math.PI; }
  // rumble strips on the shoulders + raised pavement markers on the lane lines
  const rum = new THREE.BoxGeometry(0.32, 0.012, 0.12), rumM = std("#55565c", 0.9), rpm = lit("#fff6d8", 1.2), rpy = lit("#ffc21a", 1.3);
  for (const s of [1, -1]) for (let z = Z0; z > Z0 - 260; z -= 0.6) bt.add(rum, rumM, s * (W + 0.35 - 2.2), 0.024, z);
  for (const s of [1, -1]) for (let z = Z0 - 3; z > Z0 - 400; z -= 12) { for (const lx of [5.15, 8.75]) bt.add(rbox(0.12, 0.03, 0.12, 0.01), rpm, s * lx, 0.03, z); bt.add(rbox(0.12, 0.03, 0.12, 0.01), rpy, s * 1.55, 0.03, z - 6); }
  // painted arrows in the southbound lanes (pointing +z: the way traffic there is SUPPOSED to go)
  const arrowTex = ctex("tx_arrow", 128, 512, (g) => { g.fillStyle = "#f6f6f2"; g.fillRect(52, 0, 24, 330); g.beginPath(); g.moveTo(14, 300); g.lineTo(114, 300); g.lineTo(64, 500); g.closePath(); g.fill(); });
  const arM = new THREE.MeshStandardMaterial({ map: arrowTex, transparent: true, roughness: 0.8, depthWrite: false });
  for (const lx of LANES) for (const z of [-20, -95]) { const a = flat(R, 1.0, 4.2, arM, -lx, 0.03, z); a.rotation.z = Math.PI; }
  for (const lx of LANES) for (const z of [-30, -110]) flat(R, 1.0, 4.2, arM, lx, 0.03, z);
  // ---------------- jersey barrier (median) ----------------
  const jb = new THREE.Shape([new THREE.Vector2(-0.34, 0), new THREE.Vector2(-0.3, 0.08), new THREE.Vector2(-0.2, 0.3), new THREE.Vector2(-0.09, 0.84), new THREE.Vector2(0.09, 0.84), new THREE.Vector2(0.2, 0.3), new THREE.Vector2(0.3, 0.08), new THREE.Vector2(0.34, 0)]);
  const jm = new THREE.Mesh(new THREE.ExtrudeGeometry(jb, { depth: LEN, bevelEnabled: false }), concM()); jm.position.set(0, 0, Z0 - LEN); jm.castShadow = jm.receiveShadow = true; jm.userData.ink = 0.0025; R.add(jm);
  for (let z = Z0 - 4; z > Z0 - LEN; z -= 12) for (const s of [1, -1]) bt.add(rbox(0.04, 0.1, 0.16, 0.01), lit("#ffb21a", 1.4), s * 0.16, 0.62, z, 0, s * 0.42);
  for (let z = Z0 - 2; z > Z0 - LEN; z -= 4) bt.add(new THREE.BoxGeometry(0.7, 0.012, 0.02), std("#8f8b84"), 0, 0.005, z); // joints
  // ---------------- guard rails (W-beam on posts) ----------------
  const rail = (x: number, z0: number, z1: number, s: number) => { const L = z0 - z1, beam = new THREE.Group(); R.add(beam);
    B(beam, 0.06, 0.34, L, metal("#c3c8cf", 0.32), x, 0.62, (z0 + z1) / 2, 0.025); B(beam, 0.03, 0.06, L, metal("#9da3ab", 0.35), x + s * 0.03, 0.62, (z0 + z1) / 2, 0.01);
    for (let z = z0; z > z1; z -= 1.9) { bt.add(rbox(0.12, 0.72, 0.12, 0.02), std("#8d9299", 0.6), x + s * 0.12, 0.36, z); bt.add(rbox(0.08, 0.08, 0.04, 0.01), lit("#ffffff", 1.1), x - s * 0.04, 0.85, z); } };
  rail(W + 2.6, -14, -420, 1); rail(-(W + 2.6), Z0, -28, -1); rail(-(W + 2.6), -88, -420, -1);
  // ---------------- median light poles ----------------
  const gm = metal("#a9aeb6", 0.4);
  for (let z = Z0 - 30; z > Z0 - LEN; z -= 48) { cyl(R, 0.09, 0.14, 11, gm, 0, 5.5 + 0.84, z, 10); for (const s of [1, -1]) { const arm = B(R, 2.6, 0.1, 0.1, gm, s * 1.3, 11.4, z, 0.03); arm.rotation.z = s * 0.06;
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
  // southbound face also gets a sign seen from the north (the wrong-way driver sees the BACK of everything)
  // ---------------- road signs ----------------
  roadSign(R, W + 2.0, -46, 0, speedTex(), 0.9, 1.15, 1.6);
  roadSign(R, -(W + 2.1), -72, 0, wrongWayTex(), 1.6, 1.05, 1.5);
  roadSign(R, -(W + 2.1), -82, 0, doNotEnterTex(), 1.0, 1.0, 1.6);
  roadSign(R, 1.3, -78, 0, wrongWayTex(), 1.3, 0.86, 1.2).rotation.y = -0.25;
  // ---------------- ranch side (east, x > 0) ----------------
  ranchFence(bt, W + 9, Z0, -300, [2.4, 10.6]); ranchFence(bt, -(W + 9), Z0, -300);
  const ranchTex = ctex("tx_ranch", 1024, 268, (g) => { g.fillStyle = "#3b2a1e"; g.fillRect(0, 0, 1024, 268); g.fillStyle = "#f2e3c4"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "★ GEOCIST RANCH ★", 512, 134, 150, 960, LAT, "900"); });
  ranchGate(R, W + 9, 6.5, ranchTex);
  const mbTex = ctex("tx_mb", 256, 96, (g) => { g.fillStyle = "#f2efe6"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#1b2a44"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 128, 50, 54, 236, LAT, "900"); });
  mailbox(R, W + 2.7, 4.6, mbTex);
  // utility cabinet with the hidden subscribe sticker (seen past the truck)
  Bs(R, 0.9, 1.5, 0.6, std("#a7b0a2", 0.6), W + 4.6, 0.05, -6.5, 0.05); Bs(R, 1.0, 0.1, 0.7, std("#8d968a", 0.6), W + 4.6, 1.55, -6.5, 0.03);
  B(R, 0.02, 0.5, 0.03, std("#56605a"), W + 4.6 + 0.2, 0.9, -6.19); Bs(R, 1.1, 0.12, 0.8, concM(), W + 4.6, 0, -6.5, 0.03);
  sticker(R, 0.5, W + 4.6, 1.15, -6.18);
  // water tower (TEXAS), pumpjack, flag, windmill-free skyline
  waterTower(R, 31, -70, 1, -0.7);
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
  const near: [number, number][] = [[W + 9.5, 26], [W + 12.5, -16], [W + 13, -40], [W + 16, -76], [W + 12, -92], [W + 20, -120], [W + 14, -140],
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
    if (n % 3 === 0) flowers(bt, x - s * 1.4, z + 1.2, 26, 1.3, n); }
  flowers(bt, W + 5.2, 1.0, 120, 2.2, 5); flowers(bt, W + 3.4, -4.5, 90, 1.6, 6); flowers(bt, W + 6.6, -10, 120, 2.4, 7); flowers(bt, W + 4.0, -16, 80, 1.6, 8);
  flowers(bt, -(W + 4.5), -58, 60, 2.0, 9); flowers(bt, -(W + 5.2), -50, 50, 1.8, 10); flowers(bt, -(W + 3.8), -63, 40, 1.5, 11);
  // tumbleweeds by the ranch
  for (const [x, z, s] of [[W + 7.5, -1, 0.5], [-(W + 6.5), -47, 0.45]] as [number, number, number][]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), new THREE.MeshStandardMaterial({ color: "#b89a62", roughness: 1, wireframe: true })); m.position.set(x, s, z); m.userData.noInk = true; R.add(m); }
  { const stone = new THREE.IcosahedronGeometry(0.03, 0), tuft = new THREE.ConeGeometry(0.05, 0.22, 4), sc = [std("#8a8278"), std("#a39a8c"), std("#6f6a64"), std("#b8ab94")], tc = [std("#7aa83e"), std("#93b44a"), std("#5f8f30")];
    for (let i = 0; i < 380; i++) { const x = W + 0.6 + H(i * 1.3) * 4.4, z = 32 - H(i * 2.7 + 1) * 70, sz = 0.6 + H(i * 5.1) * 1.4;
      bt.add(stone, sc[i % 4], x, 0.02, z, H(i) * 6, H(i + 3) * 3, 0, sz);
      if (i % 3 === 0) bt.add(tuft, tc[i % 3], W + 3.6 + H(i * 7.7) * 2.2, 0.1, 32 - H(i * 3.3) * 70, 0, (H(i * 9) - 0.5) * 0.5, 0, 0.8 + H(i) * 0.6); } }
  bt.flush(R);
  hills(R, { r: 480, h: 42, cols: ["#6e9e45", "#86b05a", "#a3c07c"], n: 18, seed: 7 });
  // ---------------- cars ----------------
  const truck = makeCar("pickup", { color: "#7a2fd0", plate: "HOWDY", plateStyle: "us" }) as THREE.Group; R.add(truck);
  const sedan = makeCar("sedan", { color: "#8e44e6", plate: "YEEHAW", plateStyle: "us" }) as THREE.Group; R.add(sedan);
  const nose = (c: THREE.Group) => { c.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c); return b.max.x - c.position.x; };
  const noseT = nose(truck), noseS = nose(sedan); TRUCK = truck; SEDAN = sedan;
  const traffic: { g: THREE.Group; x: number; z0: number; v: number }[] = [];
  ["#f2f2f4", "#2b2f3a", "#c9ccd2", "#1f4fa8", "#b01a2a", "#e8e4da", "#3b6e3a", "#d9d2c0", "#f0b21a", "#5a5f6a"].forEach((c, i) => {
    const g = makeCar((["suv", "sedan", "hatch", "pickup", "van"] as const)[i % 5], { color: c, plateStyle: "us" }) as THREE.Group; const nb = i % 2 === 0; g.rotation.y = nb ? Math.PI / 2 : -Math.PI / 2; R.add(g);
    const lane = nb ? [3.35, 6.95, 10.55][i % 3] : -[3.35, 6.95][i % 2];
    traffic.push({ g, x: lane, z0: -40 - i * 47, v: nb ? -(23 + (i % 3) * 3) : 25 + (i % 3) * 3 }); });
  // skid marks behind both cars (only after the brakes go on)
  const skidTex = ctex("tx_skid", 64, 512, (g) => { for (let i = 0; i < 512; i++) { g.fillStyle = `rgba(20,18,20,${(0.25 + 0.35 * (i / 512)) * (0.8 + 0.2 * Math.sin(i * 0.3))})`; g.fillRect(8, i, 48, 1); } });
  const skidM = new THREE.MeshBasicMaterial({ map: skidTex, transparent: true, depthWrite: false, color: "#ffffff" }); skidM.userData.noInk = true;
  const skids = new THREE.Group(); R.add(skids);
  for (const [sgn, nz, len] of [[1, noseT, 9], [-1, noseS, 10]] as [number, number, number][]) for (const w of [-0.82, 0.82]) {
    const m = flat(skids, 0.24, len, skidM, P.x + w, 0.035, P.z + sgn * (nz + 0.6 + len / 2)); if (sgn < 0) m.rotation.z = Math.PI; m.material = skidM; }
  // ---------------- crash FX: debris, glass sparkle, dust, steam, the hubcap ----------------
  const fx = new THREE.Group(); R.add(fx); const pieces: FxPiece[] = [];
  const debrisM = [std("#7a2fd0", 0.35), std("#8e44e6", 0.35), std("#1b1c22", 0.7), std("#d7dbe0", 0.3), std("#ff7a1a", 0.4)];
  for (let i = 0; i < 34; i++) { const glass = i >= 22; const r1 = H(i + 1), r2 = H(i + 7.3), r3 = H(i * 3.1 + 2);
    const geo = glass ? new THREE.OctahedronGeometry(0.05 + r1 * 0.05, 0) : new THREE.BoxGeometry(0.08 + r1 * 0.22, 0.03 + r2 * 0.05, 0.06 + r3 * 0.16);
    const m = new THREE.Mesh(geo, glass ? lit(i % 2 ? "#e8fbff" : "#bfe8ff", 2.6) : debrisM[i % debrisM.length]); m.castShadow = !glass; m.userData.noInk = glass; m.visible = false; fx.add(m);
    const a = r1 * Math.PI * 2, up = 2.5 + r2 * 5.5, out = 2 + r3 * 4.5;
    pieces.push({ m, glass, p0: new THREE.Vector3(P.x + (r2 - 0.5) * 0.8, 0.8 + r3 * 0.4, P.z + (r1 - 0.5) * 0.6), v: new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out * 0.8), w: new THREE.Vector3(r1 * 20, r2 * 16, r3 * 18), tl: 0.9 + r3 * 0.5 }); }
  const puffM: THREE.MeshStandardMaterial[] = [], puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 30; i++) { const m = new THREE.MeshStandardMaterial({ color: i < 10 ? "#e6dccb" : "#ffffff", roughness: 1, transparent: true, opacity: 0.9, depthWrite: false, emissive: i < 10 ? "#d8cdb8" : "#ffffff", emissiveIntensity: i < 10 ? 0.2 : 0.45 });
    const p = new THREE.Mesh(lumpy(0.5, i * 1.7, 3), m); p.visible = false; p.userData.noInk = true; fx.add(p); puffM.push(m); puffs.push(p); }
  // hubcap: nested groups (precession yaw -> tilt -> spin) around a chrome disc with spokes
  const hubY = new THREE.Group(), hubT = new THREE.Group(), hubS = new THREE.Group(); hubY.add(hubT); hubT.add(hubS); fx.add(hubY);
  const HR = 0.24; { const d = cyl(hubS, HR, HR, 0.04, metal("#e3e7ec", 0.18), 0, 0, 0, 28); d.userData.ink = 0.004; cyl(hubS, HR * 0.35, HR * 0.38, 0.06, metal("#b7bec7", 0.25), 0, 0.02, 0, 16);
    for (let k = 0; k < 5; k++) { const sp = B(hubS, HR * 1.4, 0.03, 0.05, metal("#c9ced6", 0.2), 0, 0.03, 0, 0.01); sp.rotation.y = (k / 5) * Math.PI; }
    const ring = mesh2(new THREE.TorusGeometry(HR, 0.025, 6, 28), metal("#f1f3f6", 0.15)); ring.rotation.x = Math.PI / 2; hubS.add(ring); }
  hubY.visible = false;

  // ---------------- per-frame state ----------------
  const tmp = new THREE.Vector3();
  const update = ({ t }: { t: number }) => {
    for (const c of traffic) { const z = ((c.z0 + c.v * t - Z0) % 640 - 640) % 640 + Z0 - 40; c.g.position.set(c.x, 0, z); spinWheels(c.g, Math.abs(c.v) * t); }
    // pumpjack nods, flag waves
    const ph = t * 2.2; pj.beam.rotation.z = 0.16 * Math.sin(ph); pj.crank.rotation.z = ph; fl.wave(t);
    // ----- the two purple cars -----
    if (t < T0) {
      truck.position.set(PARK[0], 0, PARK[2]); truck.rotation.set(0, Math.PI / 2, 0); crumple(truck, 0); spinWheels(truck, 0);
      openDoor(truck, "fr", t < 59.0 ? 0 : ease((t - 59.0) / 0.6) * 0.92); openDoor(truck, "fl", 0);
      sedan.position.set(P.x, 0, -400); crumple(sedan, 0);
    } else {
      openDoor(truck, "fr", 0);
      const tau = CRASH_T - t, s = t - CRASH_T;
      if (tau > 0) { const d = dist(tau);
        truck.position.set(P.x, 0, P.z + noseT + d); truck.rotation.set(0, Math.PI / 2, 0); sedan.position.set(P.x, 0, P.z - noseS - d); sedan.rotation.set(0, -Math.PI / 2, 0);
        const dip = t > 61.7 ? 0.025 * Math.min(1, (t - 61.7) / 0.15) : 0; truck.rotation.z = -dip; sedan.rotation.z = -dip;
        spinWheels(truck, dist(1.1) - d); spinWheels(sedan, dist(1.1) - d); crumple(truck, 0); crumple(sedan, 0); openDoor(truck, "fl", 0); openDoor(sedan, "fl", 0);
      } else {
        const rb = out3(s / 0.45), k = ease(s / 0.12), pitch = s < 0.4 ? -0.11 * Math.sin(Math.PI * Math.min(1, s / 0.4)) : 0;
        truck.position.set(P.x - 0.12 * rb, Math.abs(Math.sin(pitch)) * noseT * 0.9, P.z + noseT + 0.35 * rb); truck.rotation.set(0, Math.PI / 2 + 0.07 * rb, pitch);
        sedan.position.set(P.x + 0.1 * rb, Math.abs(Math.sin(pitch)) * noseS * 0.7, P.z - noseS - 0.3 * rb); sedan.rotation.set(0, -Math.PI / 2 + 0.06 * rb, pitch * 0.8);
        crumple(truck, k); crumple(sedan, k); spinWheels(truck, dist(1.1) + 0.35 * rb); spinWheels(sedan, dist(1.1) + 0.3 * rb);
        const dk = t > 62.75 ? 0.78 : 0; openDoor(truck, "fl", dk); openDoor(sedan, "fl", dk);
      }
    }
    skids.visible = t > 61.75;
    // ----- debris + glass -----
    const s = t - CRASH_T;
    for (const pc of pieces) { pc.m.visible = s >= 0 && (!pc.glass || s < pc.tl);
      if (!pc.m.visible) continue;
      const tl = (pc.v.y + Math.sqrt(pc.v.y * pc.v.y + 2 * 9.8 * pc.p0.y)) / 9.8, ss = Math.min(s, tl);
      pc.m.position.set(pc.p0.x + pc.v.x * ss, pc.p0.y + pc.v.y * ss - 4.9 * ss * ss, pc.p0.z + pc.v.z * ss);
      if (s > tl) { const sl = 1 - Math.exp(-(s - tl) * 6); pc.m.position.x += pc.v.x * 0.12 * sl; pc.m.position.z += pc.v.z * 0.12 * sl; pc.m.position.y = 0.03; pc.m.rotation.set(0, pc.w.y * tl, 0); }
      else pc.m.rotation.set(pc.w.x * ss, pc.w.y * ss, pc.w.z * ss);
      if (pc.glass) pc.m.scale.setScalar(1 - cl((s - pc.tl + 0.3) / 0.3)); }
    // ----- dust burst at impact + steam from both bonnets -----
    puffs.forEach((p, i) => { p.visible = false; if (s < 0) return;
      if (i < 10) { const a = s; if (a > 0.8) return; const ang = (i / 10) * Math.PI * 2 + 0.3, r = 0.5 + 2.2 * out3(a / 0.6);
        p.visible = true; p.position.set(P.x + Math.cos(ang) * r * 0.9, 0.5 + 0.6 * out3(a / 0.6) + (i % 3) * 0.15, P.z + Math.sin(ang) * r * 0.6); p.scale.setScalar(0.4 + 0.75 * out3(a / 0.5));
        puffM[i].opacity = 0.8 * (1 - cl((a - 0.2) / 0.6)); return; }
      const j = i - 10, car = j % 2 ? sedan : truck, ph = (j >> 1) * 0.125, per = 1.25, a0 = t - 62.55 - ph; if (a0 < 0) return; const a = a0 % per;
      const sp = car.userData.steam as THREE.Vector3 | undefined; tmp.copy(sp ?? new THREE.Vector3(1.6, 1.1, 0)); car.localToWorld(tmp);
      p.visible = true; p.position.set(tmp.x + Math.sin(j * 2.1 + a * 3) * 0.3 * a, tmp.y + 0.25 + a * 2.3, tmp.z + Math.cos(j * 1.3) * 0.35 * a); p.scale.setScalar(0.24 + a * 0.75);
      puffM[i].opacity = 0.95 * (1 - a / per) * cl(a / 0.1); });
    // ----- the hubcap: launched at impact (crash), lands + rolls past + wobbles to rest (mad) -----
    hubY.visible = s > 0;
    if (s > 0) {
      if (t < 62.85) { const a = s; hubY.position.set(P.x - 1.2 - a * 3.2, 0.6 + a * 9 - 4.9 * a * a, P.z + 0.6 - a * 1.5); hubY.rotation.set(0, 0.4, 0); hubT.rotation.set(0, 0, 1.1 + a * 3); hubS.rotation.set(0, a * 26, 0); }
      else { const z0 = P.z - 3.6, z1 = P.z + 0.35, tr = 63.75, te = 64.4, x = -14.2;
        if (t < tr) { const k = (t - 62.85) / (tr - 62.85), d = (z1 - z0) * (1 - (1 - k) * (1 - k)), bounce = Math.abs(Math.sin(k * Math.PI * 2.5)) * 0.25 * (1 - k);
          hubY.position.set(x, HR + bounce, z0 + d); hubY.rotation.set(0, 0.08 * Math.sin(k * 9), 0); hubT.rotation.set(0, 0, Math.PI / 2 - 0.08 - 0.12 * k); hubS.rotation.set(0, -d / HR, 0); }
        else { const k = cl((t - tr) / (te - tr)), th = (Math.PI / 2 - 0.2) * Math.pow(1 - k, 1.6) + 0.035, prec = (t - tr) * (7 + 26 * k);
          hubY.position.set(x, HR * Math.sin(th) + 0.02, z1); hubY.rotation.set(0, prec, 0); hubT.rotation.set(0, 0, th); hubS.rotation.set(0, -(z1 - z0) / HR, 0);
          if (t >= te) { hubY.rotation.set(0, (te - tr) * (7 + 26), 0); hubT.rotation.set(0, 0, 0.035); hubY.position.y = HR * Math.sin(0.035) + 0.02; } } }
    }
  };
  update({ t: 57.2 });
  return { root: R, update };
}
const mesh2 = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };

// ---------------- cameras ----------------
const truckZ = (t: number) => P.z + 2.78 + dist(Math.max(0, CRASH_T - t));
/** crash: A = tracking ahead of his truck looking back at the windscreen; B = low 3/4 wide on the outer shoulder watching both cars meet */
const crashCam = (_u: number, t: number): Cam => {
  const tz = truckZ(t), A = { pos: [P.x - 2.4, 1.55, tz - 7.6] as V3, look: [P.x - 0.5, 1.55, tz - 0.4] as V3 };
  if (t < 61.84) { const k = out3((t - 61.3) / 0.5); return { pos: [A.pos[0] - 0.5 * k, A.pos[1] - 0.15 * k, A.pos[2] + 1.8 * k], look: A.look, fov: 40, roll: 0.04 }; }
  const bk = 0.6 * out3((t - 61.84) / 0.3) + 0.4 * cl((t - 61.84) / 0.9);
  return { pos: lerp3([-16.0, 2.05, P.z - 10.9], [-15.3, 1.9, P.z - 9.6], bk), look: lerp3([P.x - 0.1, 1.3, P.z + 1.2], [P.x - 0.1, 1.25, P.z + 0.9], bk), fov: 40, roll: -0.07 };
};

export const SETS: SetModule[] = [{
  name: "texas", build, shots: [
    { key: "texas", a: 57.18, tod: "day", dof: 0.5, shadowR: 30, sunAz: 2.2,
      cam: (u) => { const k = 0.72 * out3(u * 2.0) + 0.28 * u; return { pos: lerp3([16.6, 1.25, 17.8], [15.7, 1.15, 13.6], k), look: lerp3([18.0, 4.4, -40], [15.0, 3.5, -30], k), fov: 46, roll: lerp(0.01, 0.035, k) }; },
      cast: (t) => { const k = cl((t - 57.18) / 1.54), w = Math.floor(t / 0.18) % 2;
        return [{ k: `tourist_walk${w + 1}_${fz(t, [[57.18, "content"], [57.95, "grin"]])}`, x: lerp(17.4, 16.0, k), z: lerp(5.2, 1.5, k), hop: walk(t), flip: true }]; } },
    { key: "door", a: 58.72, tod: "day", dof: 0.9, shadowR: 16, sunAz: 2.0,
      cam: (u) => { const k = 0.72 * out3(u * 2.6) + 0.28 * u; return { pos: lerp3([20.6, 1.6, -3.2], [19.4, 1.55, -2.6], k), look: lerp3([15.4, 1.5, -0.3], [15.3, 1.5, -0.2], k), fov: 44, roll: -0.04 }; },
      focus: [15.6, 1.6, 0.6],
      cast: (t) => [{ k: t < 58.95 ? `tourist_walk${(Math.floor(t / 0.18) % 2) + 1}_content` : `tourist_reach_${fz(t, [[58.72, "content"], [59.3, "grin"]])}`, x: t < 58.95 ? lerp(15.9, 15.62, cl((t - 58.72) / 0.23)) : 15.62, z: t < 58.95 ? lerp(1.05, 0.65, cl((t - 58.72) / 0.23)) : 0.65, hop: t < 58.95 ? walk(t) : 0 }] },
    { key: "nowheel2", a: 60.26, tod: "day", dof: 1.4, shadowR: 10, sunAz: 2.0, near: 0.03,
      cam: (u, t) => { const k = 0.72 * out3(u * 2.4) + 0.28 * u, j = t > 60.3 && t < 60.42 ? (60.42 - t) * 0.6 : 0;
        return { pos: lerp3([18.9, 1.9, -2.9], [18.3, 1.92, -2.3], k), look: lerp3([15.45, 1.7, 0.55], [15.5, 1.75, 0.6], k), fov: 40 - j * 20, roll: -0.05 }; },
      focus: [15.62, 1.9, 0.65],
      cast: (t) => [{ k: `tourist_rest_${fz(t, [[60.26, "content"], [60.3, "stunned"]])}`, x: 15.62, z: 0.65, hop: t > 60.3 && t < 60.4 ? 0.06 : 0 }] },
    { key: "crash", a: 61.3, tod: "day", dof: 0.4, shadowR: 26, sunAz: 2.5, cam: crashCam, shake: (t) => kick(t, CRASH_T, 0.16),
      focus: (t) => (t < 61.84 ? [P.x - 0.42, 1.6, truckZ(t) - 0.5] : [P.x, 1.2, P.z]),
      cast: (t) => { const b = t > CRASH_T && t < CRASH_T + 0.3 ? 0.08 * Math.sin((t - CRASH_T) * 40) : 0;
        return [...seatAct(`tourist_drive_${fz(t, [[61.3, "content"], [61.55, "oh"], [62.05, "stunned"]])}`, TRUCK, b), ...seatAct(`driver2_drive_${fz(t, [[61.3, "content"], [61.6, "oh"], [62.1, "stunned"]])}`, SEDAN, -b)]; } },
    { key: "mad", a: 62.75, tod: "day", dof: 1.0, shadowR: 14, sunAz: 2.3,
      cam: (u, t) => { const k = ease(u); return { pos: lerp3([-21.4, 1.45, P.z + 1.7], [-20.0, 1.5, P.z + 1.45], k), look: lerp3([-12.0, 2.3, P.z + 0.0], [-12.0, 2.35, P.z - 0.05], k), fov: 48, roll: 0.045 + 0.01 * Math.sin(t * 3) }; },
      shake: (t) => kick(t, 62.95, 0.02) + kick(t, 63.35, 0.02),
      focus: [-12.8, 1.9, P.z],
      cast: (t) => { const tp = fz(t, [[62.75, "fist_angry"], [62.95, "fist_yell"], [63.35, "shrug_angry"], [63.7, "fist_yell"], [64.05, "rest_angry"]]);
        const dp = fz(t, [[62.75, "fist_yell"], [62.95, "shrug_angry"], [63.35, "fist_yell"], [63.7, "fist_angry"], [64.05, "rest_yell"]]);
        const sh = (p: string, ph: number) => (p.startsWith("fist") ? shake2(t + ph, 0.035) : 0);
        return [{ k: `tourist_purple_${tp}`, x: -12.95, z: P.z + 1.18, roll: sh(tp, 0), hop: Math.abs(sh(tp, 0)) * 0.6 + (t > 64.05 && t < 64.2 ? 0.05 : 0) },
          { k: `driver2_purple_${dp}`, x: -13.05, z: P.z - 1.22, roll: sh(dp, 0.05), hop: Math.abs(sh(dp, 0.05)) * 0.6, flip: true }]; } },
  ],
}];
