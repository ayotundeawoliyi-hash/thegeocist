// Islands: Samoa, 7 Sept 2009. Two places:
//  "islands_road": a palm-lined coast road at sunrise (turquoise lagoon, reef surf, fales, hibiscus, a white church with a
//     6:00 clock, a SWITCH DAY banner, power poles, a queue of LHD cars + the wooden bus that stop and slide into the LEFT lane).
//  "islands_port": the port of Apia by day: a cargo ship with a side ramp unloading right-hand-drive used cars with big
//     price tags, container stacks, ship-to-shore cranes, and the Samoan driver laughing next to a very cheap car.
// Shots: almost @48.22 (sunrise), samoa @49.74 (sunrise), cars @52.46 (day).
import * as THREE from "three";
import { SetModule, Cam, V3, cl, ease, out3, lerp, lerp3, fz } from "../core";
import type { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, roadTex, grassTex, dirtTex, rep, bush, hills, Batch, rbox, ctex, fit, LAT, sticker, metal, lumpy, concreteTex, lit, channelTex, plasterTex, woodTex, mesh } from "../kit";
import { makeCar, samoaBus, spinWheels } from "../cars";
import { palm, fale, hibiscus, signTex, tagTex, sizeOf } from "./islands_kit";

// =====================================================================================================
// ROAD (coast road at sunrise). Road along z (traffic in the shot heads -z), ocean on the -x side, village on +x.
// Left-hand traffic after the switch: a car heading -z keeps to x < 0.
// =====================================================================================================
const RW = 7.6, LANE = 1.8;
const T_STOP = 50.3, T_SW0 = 51.18, T_SW1 = 51.9, T_GO = 52.15;
type QCar = { g: THREE.Group; zs: number; len: number };

function waterTex() {
  return ctex("isl_water", 1024, 256, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 1024, 0);
    gr.addColorStop(0, "#1857a8"); gr.addColorStop(0.5, "#1c74c2"); gr.addColorStop(0.6, "#2793cf"); gr.addColorStop(0.64, "#41b9d6");
    gr.addColorStop(0.7, "#3fcfd2"); gr.addColorStop(0.86, "#4fdcd0"); gr.addColorStop(0.985, "#62e3d4"); gr.addColorStop(1, "#7eead8");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    // sandy patches + coral heads in the lagoon
    for (let i = 0; i < 70; i++) { const x = 680 + r() * 330, y = r() * 256; g.fillStyle = `rgba(${r() < 0.5 ? "150,240,220" : "40,150,170"},${0.12 + r() * 0.12})`; g.beginPath(); g.ellipse(x, y, 6 + r() * 22, 4 + r() * 14, r() * 3, 0, 7); g.fill(); }
    // reef surf band (white, broken)
    for (let i = 0; i < 260; i++) { const x = 640 + (r() - 0.5) * 18, y = r() * 256; g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; g.beginPath(); g.ellipse(x, y, 3 + r() * 8, 4 + r() * 12, 0, 0, 7); g.fill(); }
    // ripples parallel to the shore
    for (let i = 0; i < 1400; i++) { const x = r() * 1024, y = r() * 256; g.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.16})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y + 4 + r() * 9); g.stroke(); }
    // shore foam
    for (let i = 0; i < 160; i++) { const y = r() * 256; g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; g.beginPath(); g.ellipse(1021 - r() * 4, y, 1 + r() * 2, 3 + r() * 8, 0, 0, 7); g.fill(); }
  });
}

function buildRoad(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const bt = new Batch(), bn = new Batch();
  const LEN = 520, Z1 = 60, ZC = Z1 - LEN / 2;
  // ---- ground: road, verges, beach, lagoon, open sea ----
  const rt = roadTex("isl_road", [[0.3 / RW, 0.12 / RW, "#f4f2ea", 0, 0], [(RW - 0.3) / RW, 0.12 / RW, "#f4f2ea", 0, 0], [0.5, 0.11 / RW, "#f4f2ea", 150, 230]], "#9c9690");
  flat(R, RW, LEN, stdMap(rep(rt, 1, LEN / 48), { roughness: 0.88, emissive: new THREE.Color("#5a4c40"), emissiveMap: rep(rt, 1, LEN / 48), emissiveIntensity: 0.32 }), 0, 0.02, ZC);
  // soft dusty shoulders
  for (const s of [-1, 1]) flat(R, 0.9, LEN, stdMap(rep(dirtTex("#b8a27a", "sh"), 0.4, LEN / 4)), s * (RW / 2 + 0.4), 0.012, ZC);
  flat(R, 420, 1100, stdMap(rep(grassTex("#58ad35"), 105, 275)), RW / 2 + 210, 0, ZC - 150);
  flat(R, 2.2, LEN, stdMap(rep(grassTex("#62b23a"), 0.6, LEN / 4)), -RW / 2 - 0.9, 0.004, ZC);
  flat(R, 24, LEN + 400, stdMap(rep(dirtTex("#f0dcae", "sand"), 6, (LEN + 400) / 4)), -5.6 - 12, 0.006, ZC - 100);
  const wt = waterTex(), wm = stdMap(rep(wt, 1, 1400 / 75), { roughness: 0.5, metalness: 0.0, envMapIntensity: 0.3, emissive: new THREE.Color("#ffffff"), emissiveMap: rep(wt, 1, 1400 / 75), emissiveIntensity: 0.38 });
  flat(R, 300, 1400, wm, -9.6 - 150, 0.03, ZC - 200);
  flat(R, 3000, 3000, std("#1d68b8", 0.3), -309.6 - 1500, 0.02, ZC - 200);
  flat(R, 3000, 1200, std("#1d68b8", 0.3), 0, 0.01, -1100);
  // far islands across the sea + the green mountain interior
  const isl = std("#4f8f4a", 0.95);
  for (const [x, z, w, h] of [[-420, -520, 160, 46], [-330, -560, 90, 30], [-620, -300, 120, 34]] as [number, number, number, number][]) { const m = mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), isl, x, 0, z, R); m.scale.set(w, h, w * 0.5); m.userData.noInk = true; m.castShadow = false; }
  hills(R, { r: 430, h: 70, cols: ["#3f8f3a", "#5aa648", "#80ba6a"], n: 14, seed: 7, arc: [-0.12, 2.7] });

  // ---- beach details: rocks, an outrigger canoe, driftwood ----
  const rockM = std("#7d7a76", 0.9);
  for (let i = 0; i < 26; i++) { const z = 40 - i * 13 - (i % 3) * 3, s = 0.35 + (i % 4) * 0.2; bt.add(lumpy(1, i * 1.7, 2), rockM, -9.0 - (i % 3) * 0.7, s * 0.2, z, i, 0, 0, s); }
  const canoe = new THREE.Group(); canoe.position.set(-7.6, 0, 3); canoe.rotation.y = 0.5; R.add(canoe);
  { const hull = mesh(new THREE.CapsuleGeometry(0.32, 4.4, 6, 12), std("#3a7fd0", 0.6), 0, 0.3, 0, canoe); hull.rotation.x = Math.PI / 2; hull.scale.set(1, 1, 0.75);
    B(canoe, 0.5, 0.06, 4.0, std("#f2e7c9"), 0, 0.5, 0, 0.02);
    const fl = mesh(new THREE.CapsuleGeometry(0.11, 2.6, 4, 8), std("#e9d8b0"), 1.9, 0.14, 0, canoe); fl.rotation.x = Math.PI / 2;
    for (const z of [-0.9, 0.9]) { const bm = B(canoe, 2.1, 0.07, 0.07, std("#8a6238"), 0.95, 0.52, z, 0.02); bm.rotation.z = -0.15; } }
  // ---- palms: the beach line (leaning to the sea), a cluster the camera rises over, and village palms ----
  let n = 0;
  for (let z = 50; z > -300; z -= 7 + (n % 3) * 2.5) { n++; if (z > 2 && z < 24) continue; palm(bt, bn, -6.4 - (n % 4) * 0.9, z, 8.5 + (n % 5) * 1.3, 0.24 + (n % 3) * 0.06, -1.9 + (n % 2) * 0.5, n); }
  palm(bt, bn, -7.6, 17.5, 7.2, 0.18, -2.2, 101); palm(bt, bn, -6.2, 14.6, 6.4, 0.15, -1.2, 102); palm(bt, bn, -8.4, 12.2, 8.0, 0.25, -2.6, 103);
  for (let i = 0; i < 40; i++) { const x = 14 + (i * 7.3) % 40, z = 40 - i * 7.7; palm(bt, bn, x, z, 9 + (i % 4) * 1.6, 0.1 + (i % 3) * 0.06, i * 1.3, 200 + i); }
  // ---- hibiscus hedges + bushes (red / pink / yellow flowers) ----
  for (let i = 0; i < 36; i++) { const z = 36 - i * 5.4; hibiscus(R, bt, bn, RW / 2 + 1.6 + (i % 2) * 0.4, z, 0.9 + (i % 3) * 0.2, i, i % 5 === 0 ? "#ffd23a" : i % 4 === 0 ? "#ff6fae" : "#e8203a"); }
  for (let i = 0; i < 16; i++) hibiscus(R, bt, bn, -RW / 2 - 1.3 - (i % 2) * 0.5, 30 - i * 13, 0.8, 50 + i, i % 3 ? "#e8203a" : "#ff6fae");
  // ---- the village: fales on stone platforms, a church, a shop, a bus shelter ----
  for (const [x, z, s, sd] of [[13, 8, 1, 1], [12.5, -6, 0.9, 2], [27, 0, 1.15, 3], [14, -21, 1, 4], [13, -78, 1.1, 5], [29, -88, 1, 6], [14, -100, 0.95, 7], [13, -128, 1, 8], [15, -150, 1, 9], [30, -135, 1.1, 10]] as [number, number, number, number][]) fale(R, bt, x, z, s, sd);
  church(R, bt, 24, -44);
  shop(R, bt, 6.9, -14.5);
  // painted white stones lining the driveways + a stone wall with colourful posts
  const wst = std("#f4f1ea", 0.8);
  for (let z = 30; z > -170; z -= 1.1) { if (Math.abs(z + 14.5) < 2.2 || Math.abs(z + 44) < 3) continue; bt.add(lumpy(0.2, z, 1), wst, RW / 2 + 0.75, 0.08, z, z, 0, 0, 1); }
  // ---- power poles + sagging wires, street lamps still glowing at dawn ----
  const pole = std("#8b7d6b", 0.9), wireM = std("#25232a", 0.7), insM = std("#dfe4ea", 0.4);
  const poles: number[] = []; for (let z = 34; z > -260; z -= 26) poles.push(z);
  for (const z of poles) { const x = RW / 2 + 1.1; bt.add(new THREE.CylinderGeometry(0.11, 0.15, 8.4, 10), pole, x, 4.2, z); bt.add(rbox(0.12, 0.14, 2.2, 0.03), pole, x, 7.7, z);
    for (const dz of [-0.9, 0, 0.9]) bt.add(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 8), insM, x, 7.86, z + dz);
    bt.add(rbox(0.5, 0.12, 0.2, 0.04), std("#d9dce0", 0.5), x - 0.7, 7.1, z); bn.add(new THREE.BoxGeometry(0.4, 0.03, 0.14), lit("#fff1cf", 2.4), x - 0.75, 7.03, z); bt.add(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), pole, x - 0.35, 7.2, z, 0, Math.PI / 2); }
  for (let i = 0; i < poles.length - 1; i++) for (const dz of [-0.9, 0, 0.9]) { const x = RW / 2 + 1.1, a = new THREE.Vector3(x, 7.93, poles[i]), b2 = new THREE.Vector3(x + dz * 0.0, 7.93, poles[i + 1]); const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(new THREE.Vector3(x + dz, lerp(a.y, b2.y, u) - 0.7 * 4 * u * (1 - u), lerp(a.z, b2.z, u))); }
    bn.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.016, 4), wireM, 0, 0, 0); }
  // ---- the SWITCH DAY banner across the road + bunting + the 6:00 clock ----
  const bz = -26;
  for (const s of [-1, 1]) { const x = s * (RW / 2 + 0.9); bt.add(new THREE.CylinderGeometry(0.13, 0.16, 7.4, 12), std("#f4f1ea", 0.7), x, 3.7, bz); for (let k = 0; k < 6; k++) bt.add(new THREE.CylinderGeometry(0.168, 0.168, 0.35, 12), std(["#d8262f", "#1f5fc8"][k % 2], 0.6), x, 0.6 + k * 1.1, bz);
    bt.add(new THREE.SphereGeometry(0.2, 12, 8), std("#ffd23a", 0.5), x, 7.5, bz); }
  const ban = panel(R, RW + 1.0, 1.7, new THREE.MeshStandardMaterial({ map: signTex("isl_banner", 1024, 200, "#d8262f", "#ffffff", ["SWITCH DAY 2009", "FROM 6:00 AM WE DRIVE ON THE LEFT  ←"], [120, 46], "#1f5fc8"), roughness: 0.8, side: THREE.DoubleSide }), 0, 5.9, bz);
  ban.castShadow = true; B(R, RW + 1.1, 0.08, 0.08, std("#f4f1ea"), 0, 6.8, bz, 0.03); B(R, RW + 1.1, 0.06, 0.06, std("#f4f1ea"), 0, 5.02, bz, 0.02);
  const flagC = ["#d8262f", "#ffd23a", "#1f5fc8", "#ffffff", "#2bb673"];
  for (const [zA, zB, yA] of [[bz, bz - 0.01, 7.2]] as [number, number, number][]) for (let k = 0; k < 22; k++) { const u = (k + 0.5) / 22, x = lerp(-RW / 2 - 0.9, RW / 2 + 0.9, u), y = yA - 0.9 * 4 * u * (1 - u);
    const tri = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.38, 0], 3)); tri.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2)); tri.computeVertexNormals();
    bn.add(tri, new THREE.MeshStandardMaterial({ color: flagC[k % 5], side: THREE.DoubleSide, roughness: 0.8 }), x, y, lerp(zA, zB, u)); }
  // roadside clock on the sea side, facing the oncoming queue (sticker on its post at eye height)
  const ck = new THREE.Group(); ck.position.set(-RW / 2 - 1.0, 0, -9); ck.rotation.y = 0.35; R.add(ck);
  cyl(ck, 0.09, 0.11, 4.2, std("#2b3a55", 0.5), 0, 2.1, 0); Bs(ck, 0.5, 0.3, 0.5, std("#cfcac0"), 0, 0, 0);
  const rim = cyl(ck, 0.72, 0.72, 0.22, std("#d8262f", 0.4), 0, 4.75, 0, 32); rim.rotation.x = Math.PI / 2;
  const cf = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.5 })); cf.position.set(0, 4.75, 0.115); cf.userData.noInk = true; ck.add(cf);
  B(ck, 1.7, 0.5, 0.08, std("#1f5fc8", 0.5), 0, 3.75, 0, 0.04);
  panel(ck, 1.6, 0.42, new THREE.MeshStandardMaterial({ map: signTex("isl_6am", 512, 128, "#1f5fc8", "#ffffff", ["6:00 AM  ·  7 SEPT"], [70]), roughness: 0.6 }), 0, 3.75, 0.045);
  sticker(ck, 0.5, 0, 1.6, 0.115);
  // keep-left road signs (blue circle, white arrow down-left) on the verges
  for (const [x, z] of [[-RW / 2 - 0.9, -40], [-RW / 2 - 0.9, -95], [RW / 2 + 0.6, 12]] as [number, number][]) { cyl(R, 0.04, 0.04, 2.3, metal("#b9bec6"), x, 1.15, z, 8); const s = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), new THREE.MeshStandardMaterial({ map: keepLeftTex(), roughness: 0.5 })); s.position.set(x, 2.3, z + 0.05); s.userData.noInk = true; R.add(s);
    const bk = cyl(R, 0.39, 0.39, 0.03, std("#c9ced6", 0.4), x, 2.3, z, 24); bk.rotation.x = Math.PI / 2; }
  // painted KEEP LEFT words + arrows in the left lane
  for (const z of [-14, -60]) flat(R, 2.6, 3.4, new THREE.MeshStandardMaterial({ map: roadWordTex(), transparent: true, roughness: 0.9, depthWrite: false }), -LANE, 0.03, z);
  // distant people at the roadside (alive)
  bt.flush(R); bn.flush(R, false);

  // ---- the queue: hero hatch (Samoan driver), sedan, the wooden bus, suv, pickup, classic, van; LHD (pre-switch cars) ----
  const spec: [string, string, string][] = [["hatch", "#14b3a4", "WS 2009"], ["sedan", "#e0322d", "S 1962"], ["bus", "#f2b21b", ""], ["suv", "#f4f4f2", "APIA 7"], ["pickup", "#2f6fe0", "UPOLU"], ["classic", "#f08a24", "S 44"], ["van", "#8c4fd0", "TALOFA"]];
  const q: QCar[] = []; let zs = 0;
  spec.forEach(([ty, col, pl], i) => {
    const g = ty === "bus" ? samoaBus({ color: col, color2: "#1f8fd6" }) : makeCar(ty as "sedan", { color: col, plate: pl, plateStyle: "ws", rhd: false });
    const len = sizeOf(g).x; if (i) zs -= q[i - 1].len / 2 + 2.3 + len / 2;
    g.rotation.y = Math.PI / 2; R.add(g); q.push({ g, zs, len });
  });
  // the far, other-direction queue (oncoming, also stopped) far down the road
  const far: THREE.Group[] = [];
  ["#ffffff", "#2a2d36", "#d9c23a", "#2bb673"].forEach((c, i) => { const g = makeCar((["suv", "sedan", "kei", "hatch"] as const)[i], { color: c, plateStyle: "ws" }); g.rotation.y = -Math.PI / 2; g.position.set(LANE, 0, -120 - i * 7.5); R.add(g); far.push(g); });
  const update = ({ t }: { t: number }) => {
    const sw = ease((t - T_SW0) / (T_SW1 - T_SW0)), steer = Math.sin(Math.PI * cl((t - T_SW0) / (T_SW1 - T_SW0)));
    q.forEach((c, i) => {
      // roll in and stop (decelerate), wait, slide into the LEFT lane in unison, then pull away
      const d0 = t < T_STOP ? 0.5 * 3.6 * Math.pow(T_STOP - t, 2) : 0, d1 = t > T_GO ? 0.5 * 2.2 * Math.pow(t - T_GO, 2) : 0;
      const lag = i * 0.03, k = ease((t - T_SW0 - lag) / (T_SW1 - T_SW0)), st = Math.sin(Math.PI * cl((t - T_SW0 - lag) / (T_SW1 - T_SW0)));
      c.g.position.set(lerp(LANE, -LANE, k), 0, c.zs + d0 - d1); c.g.rotation.y = Math.PI / 2 + 0.2 * st;
      spinWheels(c.g, -(c.zs + d0 - d1));
      void sw; void steer;
    });
    // the far oncoming queue swaps too (heading +z: their left is +x)
    far.forEach((g, i) => { const k = ease((t - T_SW0 - 0.1 - i * 0.03) / (T_SW1 - T_SW0)); g.position.x = lerp(-LANE, LANE, k); g.rotation.y = -Math.PI / 2 + 0.2 * Math.sin(Math.PI * k); });
  };
  update({ t: 48.22 });
  return { root: R, update, q };
}

function clockTex() {
  return ctex("isl_clock", 512, 512, (g) => {
    g.fillStyle = "#fffdf4"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
    g.fillStyle = "#1b1b22"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 64px ${LAT}`;
    for (let h = 1; h <= 12; h++) { const a = (h / 12) * Math.PI * 2; g.fillText(String(h), 256 + Math.sin(a) * 190, 256 - Math.cos(a) * 190); }
    for (let m = 0; m < 60; m++) { const a = (m / 60) * Math.PI * 2, r0 = m % 5 ? 232 : 220; g.lineWidth = m % 5 ? 3 : 7; g.strokeStyle = "#1b1b22"; g.beginPath(); g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); g.lineTo(256 + Math.sin(a) * 244, 256 - Math.cos(a) * 244); g.stroke(); }
    g.lineCap = "round"; g.strokeStyle = "#1b1b22"; g.lineWidth = 20; g.beginPath(); g.moveTo(256, 256); g.lineTo(256, 380); g.stroke();       // hour hand: 6
    g.lineWidth = 12; g.beginPath(); g.moveTo(256, 256); g.lineTo(256, 76); g.stroke();                                                       // minute hand: 12
    g.fillStyle = "#d8262f"; g.beginPath(); g.arc(256, 256, 18, 0, 7); g.fill();
  });
}
function keepLeftTex() {
  return ctex("isl_keepleft", 256, 256, (g) => {
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.fillStyle = "#1f5fc8"; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.fill();
    g.save(); g.translate(128, 128); g.rotate(Math.PI * 0.75); g.fillStyle = "#fff"; g.fillRect(-14, -60, 28, 80); g.beginPath(); g.moveTo(-42, 18); g.lineTo(42, 18); g.lineTo(0, 70); g.fill(); g.restore();
  });
}
function roadWordTex() {
  return ctex("isl_roadword", 256, 340, (g) => {
    g.clearRect(0, 0, 256, 340); g.fillStyle = "rgba(246,244,236,0.95)"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `900 70px ${LAT}`; g.save(); g.scale(1, 1.6); g.fillText("LEFT", 128, 40); g.restore();
    g.beginPath(); g.moveTo(150, 330); g.lineTo(150, 200); g.lineTo(190, 200); g.lineTo(128, 120); g.lineTo(66, 200); g.lineTo(106, 200); g.lineTo(106, 330); g.fill();
  });
}

/** a big white Samoan church facing the road (-x): nave, gable roof, front tower with belfry, spire, cross and a clock at 6:00 */
function church(R: THREE.Group, bt: Batch, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2; R.add(g);
  const wall = stdMap(rep(plasterTex("#f7f3ea", "ch"), 2, 2)), trim = std("#2aa7c0", 0.6), roof = std("#c8382e", 0.6), white = std("#ffffff", 0.7);
  Bs(g, 12, 0.6, 24, std("#b9b2a4"), 0, 0, -10); for (let k = 0; k < 3; k++) Bs(g, 5, 0.2, 0.6, std("#cfc8ba"), 0, 0.2 * k, 2.3 + 0.6 * (2 - k));
  Bs(g, 10.6, 7.6, 20, wall, 0, 0.6, -10.5);
  const sh = new THREE.Shape([new THREE.Vector2(-6, 0), new THREE.Vector2(6, 0), new THREE.Vector2(0, 4.4)]);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 21, bevelEnabled: false }); const rm = new THREE.Mesh(rg, roof); rm.position.set(0, 8.2, -21); rm.castShadow = rm.receiveShadow = true; g.add(rm);
  const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-5.3, 0), new THREE.Vector2(5.3, 0), new THREE.Vector2(0, 3.9)]), { depth: 0.3, bevelEnabled: false }), wall); gab.position.set(0, 8.2, -0.8); g.add(gab);
  B(g, 10.9, 0.3, 20.3, trim, 0, 8.25, -10.5, 0.05);
  // tower
  Bs(g, 4.8, 13.5, 4.4, wall, 0, 0.6, 1.6); B(g, 5.1, 0.35, 4.7, trim, 0, 8.4, 1.6, 0.06); B(g, 5.1, 0.35, 4.7, trim, 0, 14.1, 1.6, 0.06);
  Bs(g, 3.6, 3.4, 3.4, wall, 0, 14.25, 1.6);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.7, 6.5, 4, 1), roof); spire.rotation.y = Math.PI / 4; spire.position.set(0, 17.65 + 3.25, 1.6); spire.castShadow = true; g.add(spire);
  B(g, 0.18, 1.6, 0.18, std("#f2c94c", 0.3), 0, 24.8, 1.6, 0.04); B(g, 0.9, 0.18, 0.18, std("#f2c94c", 0.3), 0, 25.1, 1.6, 0.04);
  // windows / door / clock (panels on the faces)
  const winM = new THREE.MeshStandardMaterial({ map: archWinTex(), roughness: 0.4 });
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const p = panel(g, 1.4, 3.0, winM, s * 5.32, 3.6, -3.6 - k * 3.8, s * Math.PI / 2); void p; }
  panel(g, 2.2, 3.6, new THREE.MeshStandardMaterial({ map: archWinTex("#7a4a26", "#f7f3ea", true), roughness: 0.6 }), 0, 2.4, 3.82);
  panel(g, 1.3, 2.4, winM, 0, 6.6, 3.82);
  const bel = new THREE.MeshStandardMaterial({ map: archWinTex("#1b2030", "#f7f3ea"), roughness: 0.6 });
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; panel(g, 1.4, 2.2, bel, Math.sin(a) * 1.82, 15.9, 1.6 + Math.cos(a) * 1.72, a); }
  const clk = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40), new THREE.MeshStandardMaterial({ map: clockTex(), roughness: 0.5 })); clk.position.set(0, 11.3, 3.83); clk.userData.noInk = true; g.add(clk);
  const cr = cyl(g, 1.28, 1.28, 0.12, std("#2aa7c0", 0.5), 0, 11.3, 3.78, 32); cr.rotation.x = Math.PI / 2;
  // flagpole + Samoan-style flag, flowering bushes in front
  cyl(R, 0.06, 0.08, 10, metal("#dfe3e8"), x - 7.5, 5, z + 7, 8);
  panel(R, 2.0, 1.1, new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.8, side: THREE.DoubleSide }), x - 6.45, 9.3, z + 7, Math.PI / 2 - 0.3);
}
function flagTex() {
  return ctex("isl_flag", 256, 140, (g) => { g.fillStyle = "#d21f2b"; g.fillRect(0, 0, 256, 140); g.fillStyle = "#1c2f8a"; g.fillRect(0, 0, 128, 70); g.fillStyle = "#fff";
    for (const [x, y, r] of [[64, 16, 7], [40, 34, 7], [88, 30, 7], [62, 56, 8], [76, 42, 4]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } });
}
function archWinTex(glass = "#2c5a9a", frame = "#ffffff", door = false) {
  return ctex("isl_arch" + glass + frame + door, 256, 512, (g) => {
    g.fillStyle = "#f7f3ea"; g.fillRect(0, 0, 256, 512);
    g.fillStyle = frame === "#ffffff" ? "#2aa7c0" : "#c9c1b0"; g.beginPath(); g.moveTo(10, 512); g.lineTo(10, 128); g.arc(128, 128, 118, Math.PI, 0); g.lineTo(246, 512); g.fill();
    const gr = g.createLinearGradient(0, 30, 0, 512); gr.addColorStop(0, new THREE.Color(glass).offsetHSL(0, 0, 0.15).getStyle()); gr.addColorStop(1, glass);
    g.fillStyle = gr; g.beginPath(); g.moveTo(30, 500); g.lineTo(30, 128); g.arc(128, 128, 98, Math.PI, 0); g.lineTo(226, 500); g.fill();
    g.strokeStyle = door ? "rgba(40,20,10,0.6)" : frame; g.lineWidth = door ? 6 : 8;
    if (door) { g.beginPath(); g.moveTo(128, 40); g.lineTo(128, 500); g.stroke(); for (const y of [200, 330, 440]) { g.strokeRect(44, y - 50, 70, 90); g.strokeRect(142, y - 50, 70, 90); } g.fillStyle = "#e8c35a"; g.beginPath(); g.arc(112, 300, 8, 0, 7); g.arc(144, 300, 8, 0, 7); g.fill(); }
    else { g.beginPath(); g.moveTo(128, 30); g.lineTo(128, 500); for (const y of [200, 290, 380]) { g.moveTo(30, y); g.lineTo(226, y); } g.stroke(); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(44, 140, 30, 340); }
  });
}
/** a little roadside shop (fale koloa) facing the road, with the channel sign on top */
function shop(R: THREE.Group, bt: Batch, x: number, z: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2; R.add(g);
  const wood = stdMap(rep(woodTex("#5fb8c9", "shop"), 1, 1.2)), trim = std("#ffffff", 0.7);
  Bs(g, 3.6, 0.25, 2.8, std("#bdb6a8"), 0, 0, 0); Bs(g, 3.4, 2.5, 2.5, wood, 0, 0.25, -0.1);
  B(g, 2.4, 1.0, 0.1, std("#1d2330", 0.3), 0, 1.75, 1.17, 0.02); B(g, 2.6, 0.12, 0.6, trim, 0, 1.18, 1.35, 0.03);
  const roof = B(g, 4.2, 0.12, 3.6, std("#c8382e", 0.5), 0, 3.0, 0.1, 0.03); roof.rotation.x = 0.1;
  panel(g, 3.4, 1.27, new THREE.MeshStandardMaterial({ map: channelTex("#e2382a", "#ffffff", "FALE KOLOA · OPEN 6 AM"), roughness: 0.6 }), 0, 3.85, 1.0);
  B(g, 3.5, 1.35, 0.1, std("#ffffff", 0.6), 0, 3.85, 0.93, 0.03);
  for (const s of [-1, 1]) B(g, 0.1, 1.0, 0.1, std("#ffffff"), s * 1.4, 3.2, 0.9, 0.02);
  // counter goods: coconuts + bananas + a cooler
  for (let k = 0; k < 6; k++) mesh(new THREE.SphereGeometry(0.13, 10, 8), std(k % 2 ? "#6b8f2a" : "#7b5a32"), -0.9 + k * 0.32, 1.34, 1.38, g);
  for (let k = 0; k < 4; k++) { const b = mesh(new THREE.CapsuleGeometry(0.04, 0.22, 4, 6), std("#ffd23a", 0.6), 0.9 + k * 0.08, 1.33, 1.4, g); b.rotation.z = 1.2; }
  Bs(g, 0.7, 0.5, 0.45, std("#2f6fe0", 0.4), 1.2, 0.25, 1.75, 0.08); void bt;
}

// =====================================================================================================
// PORT (day): quay along x at z = -10 (water beyond), ship moored alongside, side ramp at x = RX down to the quay (cars head +z).
// =====================================================================================================
const RX = 9.5, DECK_Y = 1.9, QZ = -10.6, RAMP_END = -0.6;
function rampPath(s: number): { y: number; z: number; pitch: number } {
  const a = 5, rl = Math.hypot(RAMP_END - QZ, DECK_Y), ang = Math.atan2(DECK_Y, RAMP_END - QZ);
  if (s < a) return { y: DECK_Y, z: QZ - a + s, pitch: 0 };
  if (s < a + rl) { const k = (s - a) / rl; const pe = Math.min(1, Math.min(s - a, a + rl - s) / 1.6); return { y: DECK_Y * (1 - k), z: lerp(QZ, RAMP_END, k), pitch: -ang * pe }; }
  return { y: 0, z: RAMP_END + (s - a - rl), pitch: 0 };
}
function buildPort(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R);
  const bt = new Batch(), bn = new Batch();
  // quay deck: concrete slabs with painted parking bays + yellow safety line; harbour water; hills across the bay
  const ct = ctex("isl_quay", 512, 512, (g, r) => { const c = concreteTex("#bdb8ae", "q").image as HTMLCanvasElement; g.drawImage(c, 0, 0);
    g.strokeStyle = "rgba(70,66,60,0.45)"; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(40,36,30,${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, 7); g.fill(); } });
  flat(R, 220, 120, stdMap(rep(ct, 22, 12), { roughness: 0.9 }), 0, 0, QZ + 60);
  flat(R, 200, 0.35, std("#f2c531", 0.6), 0, 0.012, QZ + 0.6);
  for (let x = -40; x <= 40; x += 3) if (Math.abs(x - RX) > 5) flat(R, 0.12, 5.5, std("#f4f2ea", 0.7), x, 0.011, 10);
  flat(R, 200, 0.12, std("#f4f2ea", 0.7), 0, 0.011, 12.8); flat(R, 200, 0.12, std("#f4f2ea", 0.7), 0, 0.011, 7.2);
  B(R, 220, 2.2, 0.8, stdMap(rep(concreteTex("#a9a49a", "qw"), 40, 1)), 0, -1.1, QZ + 0.4, 0.05);
  const hw = ctex("isl_harb", 512, 512, (g, r) => { g.fillStyle = "#1f9fbe"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 1600; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? "255,255,255" : "10,70,120"},${0.08 + r() * 0.14})`; g.lineWidth = 1.5; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 12, y + (r() - 0.5) * 2); g.stroke(); } });
  flat(R, 1600, 900, stdMap(rep(hw, 300, 170), { roughness: 0.15, metalness: 0.05, envMapIntensity: 1.2 }), 0, -1.4, QZ - 450);
  hills(R, { r: 340, h: 110, cols: ["#3d8c38", "#57a446", "#7cb866"], n: 12, seed: 11, arc: [-1.0, 1.0] });
  // bollards + fenders on the quay edge
  for (let x = -60; x <= 60; x += 7) { bt.add(new THREE.CylinderGeometry(0.22, 0.26, 0.6, 14), std("#2a2c33", 0.5), x, 0.3, QZ + 1.1); bt.add(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 14), std("#2a2c33", 0.5), x, 0.62, QZ + 1.1);
    bt.add(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 14), std("#f2c531", 0.5), x, 0.45, QZ + 1.1);
    bt.add(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 14), std("#18181b", 0.9), x + 3.5, -0.8, QZ - 0.1, 0, Math.PI / 2); }
  // the ship
  ship(R, bt, bn);
  // ramp (steel, ribbed, side rails) + the door opening in the hull
  const rl = Math.hypot(RAMP_END - QZ, DECK_Y), ang = Math.atan2(DECK_Y, RAMP_END - QZ);
  const rampTex = ctex("isl_ramp", 256, 512, (g) => { g.fillStyle = "#6f7680"; g.fillRect(0, 0, 256, 512); for (let y = 0; y < 512; y += 32) { g.fillStyle = "#4c525b"; g.fillRect(0, y, 256, 10); g.fillStyle = "#9aa1ab"; g.fillRect(0, y + 10, 256, 3); } g.fillStyle = "#f2c531"; g.fillRect(0, 0, 18, 512); g.fillRect(238, 0, 18, 512); });
  const ramp = new THREE.Group(); ramp.position.set(RX, DECK_Y / 2, (QZ + RAMP_END) / 2); ramp.rotation.x = ang; R.add(ramp);
  B(ramp, 6.4, 0.25, rl + 0.4, std("#565c66", 0.6), 0, -0.14, 0, 0.04);
  const rp = flat(ramp, 6.2, rl + 0.3, stdMap(rep(rampTex, 1, rl / 3)), 0, 0.0, 0); void rp;
  for (const s of [-1, 1]) { B(ramp, 0.12, 0.9, rl, std("#f2c531", 0.5), s * 3.2, 0.45, 0, 0.03); for (let k = 0; k < 6; k++) B(ramp, 0.08, 0.9, 0.08, std("#f2c531", 0.5), s * 3.2, 0.45, -rl / 2 + k * (rl / 5), 0.02); }
  panel(R, 7.2, 4.2, new THREE.MeshBasicMaterial({ map: doorTex() }), RX, DECK_Y + 2.05, -11.58);
  panel(R, 9.0, 1.4, new THREE.MeshStandardMaterial({ map: signTex("isl_usedban", 1024, 160, "#ffd23a", "#d8262f", ["USED CARS FROM AUSTRALIA + NZ"], [96], "#d8262f"), roughness: 0.7 }), RX, 7.1, -11.45);
  // container stacks (left + right of the frame) and on the far quay
  containers(R, bt);
  // cranes
  crane(R, bt, -9.5); crane(R, bt, 29);
  // light towers
  for (const [x, z] of [[-14, 18], [24, 22], [-40, 6]] as [number, number][]) { bt.add(new THREE.CylinderGeometry(0.18, 0.28, 22, 10), metal("#b9bec6", 0.4), x, 11, z); bt.add(rbox(2.6, 1.2, 0.4, 0.06), std("#d9dce0", 0.5), x, 22.4, z); bn.add(new THREE.BoxGeometry(2.4, 1.0, 0.05), lit("#fff4d6", 1.6), x, 22.4, z + 0.21); }
  // the gate sign
  const gs = new THREE.Group(); gs.position.set(-6.5, 0, 17.5); gs.rotation.y = 0.25; R.add(gs);
  for (const s of [-1, 1]) cyl(gs, 0.09, 0.09, 3.6, std("#2b3a55", 0.5), s * 1.6, 1.8, 0, 10);
  panel(gs, 3.6, 1.6, new THREE.MeshStandardMaterial({ map: signTex("isl_lot", 768, 340, "#ffd23a", "#d8262f", ["USED CARS!", "FROM AUSTRALIA + NZ", "RIGHT-HAND DRIVE · CHEAP"], [120, 52, 40], "#d8262f"), roughness: 0.6 }), 0, 3.0, 0.07);
  B(gs, 3.7, 1.7, 0.1, std("#ffffff", 0.6), 0, 3.0, 0, 0.03);
  bt.flush(R); bn.flush(R, false);

  // parked used cars (RHD, AU/NZ plates) with big price tags on their roofs
  const lot: [string, string, string, number, number, number][] = [
    ["sedan", "#c9ccd2", "$900", 4.6, 8.6, -Math.PI / 2], ["hatch", "#d3102a", "$750", 1.2, 8.6, -Math.PI / 2], ["suv", "#2b2f3a", "$1500", -2.4, 8.6, -Math.PI / 2],
    ["van", "#f4f4f2", "$1100", 14.0, 8.6, -Math.PI / 2], ["cab", "#f2c531", "$600", 17.6, 8.6, -Math.PI / 2], ["classic", "#3b6e3a", "$400", 21.2, 8.6, -Math.PI / 2],
  ];
  lot.forEach(([ty, col, price, x, z, ry], i) => { const c = makeCar(ty as "sedan", { color: col, rhd: true, plateStyle: i % 2 ? "au" : "jp", plate: i % 2 ? "NSW 4X" : "AKL 77" }); c.position.set(x, 0, z); c.rotation.y = ry; R.add(c); priceTag(R, c, price, 1.0); });
  // the Samoan's bargain: a tiny kei car with a giant tag
  const cheap = makeCar("kei", { color: "#f4e9c8", rhd: true, plateStyle: "ws", plate: "CHEAP" }); cheap.position.set(2.9, 0, 13.9); cheap.rotation.y = -1.0; R.add(cheap); priceTag(R, cheap, "$300", 1.2, 0.35);
  
  // ramp cars: come out of the hull, down the ramp, onto the quay
  const rc: { p: THREE.Group; c: THREE.Group; s0: number; s1: number; d: string }[] = [];
  ([["hatch", "#1f4fa8", "$800", 13.5, 21.5, "crowd_03_drive"], ["sedan", "#e8e4da", "$950", 6.0, 15.0, "crowd_07_drive"], ["suv", "#8a1020", "$1200", -1.5, 8.4, "crowd_10_drive"]] as [string, string, string, number, number, string][]).forEach(([ty, col, pr, s0, s1, d], i) => {
    const p = new THREE.Group(); p.position.x = RX; p.rotation.y = -Math.PI / 2; R.add(p);
    const c = makeCar(ty as "sedan", { color: col, rhd: true, plateStyle: i % 2 ? "au" : "jp" }); p.add(c); priceTag(c, c, pr, 0.9, 0, true);
    rc.push({ p, c, s0, s1, d }); });
  const update = ({ t }: { t: number }) => {
    const u = cl((t - 52.46) / 2.82);
    rc.forEach((r) => { const s = lerp(r.s0, r.s1, 1 - Math.pow(1 - u, 1.6)); const P = rampPath(s); r.p.position.set(RX, P.y, P.z); r.c.rotation.z = P.pitch; spinWheels(r.c, s); });
  };
  update({ t: 52.46 });
  return { root: R, update, rc, cheap };
}
/** big fluorescent starburst price tag on a stick on a car's roof; facing world +z (or the car's nose with nose=true) */
function priceTag(parent: THREE.Object3D, car: THREE.Group, price: string, s = 1, ry = 0, nose = false) {
  const sz = sizeOf(car), h = sz.y;
  const m = new THREE.MeshStandardMaterial({ map: tagTex(price), transparent: true, alphaTest: 0.2, roughness: 0.6, side: THREE.DoubleSide });
  if (nose) { const p = panel(car, 1.1 * s, 1.1 * s, m, 0.4, h + 0.55 * s, 0, Math.PI / 2); p.castShadow = true; cyl(car, 0.015, 0.015, 0.5, std("#333"), 0.4, h + 0.05, 0, 6).userData.isl_tag = true; return p; }
  const w = new THREE.Vector3(); car.getWorldPosition(w); const par = parent === car ? car : parent;
  const p = panel(par, 1.1 * s, 1.1 * s, m, car.position.x, h + 0.55 * s, car.position.z, ry); p.castShadow = true;
  cyl(par, 0.015, 0.015, 0.5, std("#333"), car.position.x, h + 0.05, car.position.z, 6); return p;
}
function roadArrowTex() {
  return ctex("isl_arrow", 128, 256, (g) => { g.clearRect(0, 0, 128, 256); g.fillStyle = "rgba(246,244,236,0.92)"; g.beginPath(); g.moveTo(44, 250); g.lineTo(44, 110); g.lineTo(14, 110); g.lineTo(64, 10); g.lineTo(114, 110); g.lineTo(84, 110); g.lineTo(84, 250); g.fill(); });
}
function doorTex() {
  return ctex("isl_door", 512, 360, (g) => { g.fillStyle = "#e9e4d8"; g.fillRect(0, 0, 512, 360); g.fillStyle = "#14171d"; g.fillRect(16, 16, 480, 344);
    const gr = g.createLinearGradient(0, 16, 0, 360); gr.addColorStop(0, "#2b303a"); gr.addColorStop(1, "#0c0e12"); g.fillStyle = gr; g.fillRect(28, 26, 456, 334);
    for (let i = 0; i < 4; i++) { g.fillStyle = "#fff6d8"; g.fillRect(70 + i * 110, 40, 60, 10); }
    g.fillStyle = "#f2c531"; for (let i = 0; i < 12; i++) { g.fillRect(i * 44, 0, 22, 16); } });
}
function ship(R: THREE.Group, bt: Batch, bn: Batch) {
  const g = new THREE.Group(); R.add(g); const zc = -19.6, beam = 16, L0 = -58, L1 = 44;
  const plan = new THREE.Shape(); plan.moveTo(L0, -beam / 2); plan.lineTo(L1 - 14, -beam / 2); plan.quadraticCurveTo(L1 - 2, -beam / 2, L1 + 4, 0); plan.quadraticCurveTo(L1 - 2, beam / 2, L1 - 14, beam / 2); plan.lineTo(L0, beam / 2); plan.closePath();
  const part = (y0: number, h: number, mat: THREE.Material, inset = 0) => { const s = inset ? new THREE.Shape(plan.getPoints(24).map((p) => new THREE.Vector2(p.x * (1 - inset * 0.002), p.y * (1 - inset / 8)))) : plan;
    const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 }); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.set(0, y0, zc); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  part(-4, 2.75, std("#b8262c", 0.6)); part(-1.25, 6.4, std("#1d3f86", 0.35)); part(5.15, 0.5, std("#ffffff", 0.5)); part(5.65, 0.35, std("#1d3f86", 0.35));
  // hull name + "draft" marks
  panel(g, 16, 2.2, new THREE.MeshStandardMaterial({ map: signTex("isl_shipname", 1024, 140, "rgba(0,0,0,0)", "#ffffff", ["PACIFIC MOANA  ·  APIA"], [96]), transparent: true, roughness: 0.4 }), -12, 3.4, zc + beam / 2 + 0.02);
  for (let k = 0; k < 4; k++) panel(g, 0.5, 0.35, new THREE.MeshBasicMaterial({ color: "#ffffff" }), 36 + 0.6 * k, -0.4 + k * 0.5, zc + beam / 2 + 0.03);
  // superstructure at the stern: 4 decks, window rows, bridge wings, funnel
  const sx = 22, win = new THREE.MeshStandardMaterial({ map: ctex("isl_win", 512, 64, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 512, 64); for (let i = 0; i < 12; i++) { c.fillStyle = "#1e3550"; c.fillRect(8 + i * 42, 18, 30, 30); c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(10 + i * 42, 20, 8, 26); } }), roughness: 0.4 });
  for (let k = 0; k < 4; k++) { const w = 13 - k * 1.2, d = 14 - k * 0.6; Bs(g, w, 2.6, d, std("#f6f6f2", 0.5), sx, 6 + k * 2.6, zc, 0.12); panel(g, w - 0.6, 1.2, win, sx, 7.4 + k * 2.6, zc + d / 2 + 0.02); }
  B(g, 3, 0.4, 20, std("#f6f6f2", 0.5), sx + 4, 16.2, zc, 0.1);
  const fun = cyl(g, 1.6, 1.9, 7, std("#ffffff", 0.4), sx - 3, 19.5, zc, 20); void fun; cyl(g, 1.62, 1.62, 1.6, std("#d8262f", 0.4), sx - 3, 21.8, zc, 20); cyl(g, 1.65, 1.65, 0.4, std("#1d3f86", 0.4), sx - 3, 23.1, zc, 20);
  cyl(g, 0.12, 0.12, 8, std("#f6f6f2"), sx + 3, 21, zc, 8); B(g, 0.1, 0.1, 4, std("#f6f6f2"), sx + 3, 23.5, zc, 0.02);
  // deck cargo: containers mid-ship + a forward mast with derricks
  const cc = ["#d8262f", "#1f5fc8", "#2bb673", "#f08a24", "#ffd23a", "#11a0b0"], ctx = corrTex();
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < (i + j) % 3 + 1; k++) bt.add(rbox(6.0, 2.55, 2.4, 0.06), stdMap(ctx, { color: cc[(i * 3 + j * 5 + k) % 6] }), -44 + i * 6.3, 7.3 + k * 2.6, zc - 4.5 + j * 2.5);
  cyl(g, 0.3, 0.35, 14, std("#f2c531", 0.5), 36, 13, zc, 10); for (const s of [-1, 1]) { const d = cyl(g, 0.15, 0.2, 12, std("#f2c531", 0.5), 36, 12, zc + s * 3, 8); d.rotation.x = s * 0.7; }
  // railings along the deck edge
  for (let x = L0 + 1; x < L1 - 14; x += 1.5) bn.add(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 5), std("#ffffff", 0.5), x, 6.5, zc + beam / 2 - 0.15);
  B(g, L1 - 14 - L0, 0.06, 0.06, std("#ffffff", 0.5), (L0 + L1 - 14) / 2, 7.0, zc + beam / 2 - 0.15, 0.02);
  // mooring lines to the bollards
  for (const [x0, x1] of [[-50, -46], [38, 42]]) { const pts = [new THREE.Vector3(x0, 6, zc + beam / 2), new THREE.Vector3((x0 + x1) / 2, 1.2, QZ + 0.5), new THREE.Vector3(x1, 0.6, QZ + 1.1)]; bn.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.05, 5), std("#e8dcc0", 0.8), 0, 0, 0); }
}
function corrTex() {
  return ctex("isl_corr", 512, 256, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 256); for (let x = 0; x < 512; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "#c9c9c9"); gr.addColorStop(0.5, "#ffffff"); gr.addColorStop(1, "#a9a9a9"); g.fillStyle = gr; g.fillRect(x, 6, 16, 244); }
    g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, 512, 6); g.fillRect(0, 250, 512, 6); g.fillStyle = "rgba(120,70,40,0.25)"; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * 0 + i * 17, 236, 6, 14); });
}
function containers(R: THREE.Group, bt: Batch) {
  const cc = ["#d8262f", "#1f5fc8", "#2bb673", "#f08a24", "#ffd23a", "#11a0b0", "#8c4fd0"], ctx = corrTex();
  const stack = (x: number, z: number, rows: number, cols: number, ry: number, seed: number) => { for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const hk = 1 + ((i * 7 + j * 3 + seed) % 3);
    for (let k = 0; k < hk; k++) { const lx = i * 2.55, lz = j * 6.3; const c = Math.cos(ry), s = Math.sin(ry); bt.add(rbox(2.45, 2.55, 6.1, 0.06), stdMap(ctx, { color: cc[(i * 5 + j * 3 + k * 2 + seed) % 7] }), x + lx * c + lz * s, 1.28 + k * 2.6, z - lx * s + lz * c, ry); } } };
  stack(-13, -4, 3, 2, 0, 1); stack(-34, 4, 5, 4, 0, 4); stack(17, -3.6, 3, 2, 0, 2); stack(40, 2, 5, 4, 0, 5);
  // a single close stack on the left edge of the frame: carries the channel name and the sticker
  // a wooden crate by the Samoan (carries the hidden sticker), tyres, drums
  const cr = new THREE.Group(); cr.position.set(1.0, 0, 16.2); cr.rotation.y = 0.3; R.add(cr);
  Bs(cr, 1.5, 1.4, 1.2, stdMap(rep(woodTex("#c4935a", "crate"), 1, 1)), 0, 0, 0, 0.04);
  for (const y of [0.15, 1.25]) B(cr, 1.56, 0.14, 1.26, std("#8a6238"), 0, y, 0, 0.02);
  panel(cr, 1.2, 0.34, new THREE.MeshStandardMaterial({ map: signTex("isl_crate", 512, 144, "rgba(0,0,0,0)", "#3a2a1a", ["TO: APIA · SAMOA"], [80]), transparent: true, roughness: 0.8 }), 0, 0.75, 0.61);
  // electrical cabinet by the ramp lane (hidden subscribe sticker at eye height) + a port speed sign
  const eb = new THREE.Group(); eb.position.set(7.6, 0, 12.6); eb.rotation.y = -0.15; R.add(eb);
  Bs(eb, 0.9, 1.95, 0.5, std("#9aa3ad", 0.5), 0, 0, 0, 0.05); Bs(eb, 1.0, 0.08, 0.6, std("#7d858f", 0.5), 0, 1.95, 0, 0.02); Bs(eb, 1.0, 0.12, 0.6, std("#5d636b", 0.6), 0, 0, 0, 0.02);
  panel(eb, 0.3, 0.26, new THREE.MeshStandardMaterial({ map: signTex("isl_volt", 128, 112, "#ffd23a", "#141018", ["⚡"], [80], "#141018"), roughness: 0.6 }), -0.2, 1.15, 0.255);
  sticker(eb, 0.5, 0.05, 1.6, 0.256, 0);
  cyl(R, 0.04, 0.04, 2.6, metal("#b9bec6"), 11.2, 1.3, 13.2, 8);
  { const sg = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshStandardMaterial({ map: signTex("isl_10", 256, 256, "#ffffff", "#141018", ["10"], [130], "#d8262f"), roughness: 0.5 })); sg.position.set(11.2, 2.5, 13.25); sg.userData.noInk = true; R.add(sg); }
  for (let k = 0; k < 3; k++) { const ty = cyl(R, 0.4, 0.4, 0.26, std("#1c1c20", 0.9), 1.9, 0.13 + k * 0.27, 14.6, 20); void ty; }
  for (const [x, z, c] of [[9.4, 15.6, "#1f5fc8"], [10.1, 16.2, "#d8262f"], [9.7, 16.9, "#1f5fc8"]] as [number, number, string][]) { cyl(R, 0.3, 0.3, 0.9, std(c, 0.5), x, 0.45, z, 16); cyl(R, 0.31, 0.31, 0.05, std("#2a2c33"), x, 0.3, z, 16); cyl(R, 0.31, 0.31, 0.05, std("#2a2c33"), x, 0.62, z, 16); }
  // painted arrows + hatching on the quay, traffic cones, a pallet
  for (const z of [3, 9]) flat(R, 1.4, 2.4, new THREE.MeshStandardMaterial({ map: roadArrowTex(), transparent: true, roughness: 0.9, depthWrite: false }), RX, 0.013, z, Math.PI);
  for (const [x, z] of [[6.4, 2], [12.6, 2], [6.6, 6.5]] as [number, number][]) { cyl(R, 0.05, 0.22, 0.7, std("#ff6a1a", 0.5), x, 0.35, z, 12); cyl(R, 0.13, 0.15, 0.1, std("#ffffff", 0.5), x, 0.42, z, 12); Bs(R, 0.5, 0.04, 0.5, std("#ff6a1a", 0.5), x, 0, z, 0.02); }
  for (let k = 0; k < 3; k++) Bs(R, 1.2, 0.1, 1.0, stdMap(rep(woodTex("#c4935a", "pal"), 0.5, 0.5)), 2.6, k * 0.14, 18.6, 0.01);
  for (const [x, z, w, d] of [[6.0, 11.0, 2.4, 1.1], [2.2, 5.2, 3.0, 1.4], [12.8, 6.4, 1.6, 0.9]] as [number, number, number, number][]) { const pd = flat(R, w, d, new THREE.MeshStandardMaterial({ color: "#7d8a98", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55, depthWrite: false }), x, 0.008, z); pd.scale.set(1, 1, 1); }
  // deck container with the channel name, facing the quay
  panel(R, 5.8, 2.2, new THREE.MeshStandardMaterial({ map: channelTex("rgba(0,0,0,0)", "#ffffff", "AUS · NZ · SAMOA"), transparent: true, roughness: 0.6 }), 1.7, 9.9, -15.37);
}
function crane(R: THREE.Group, bt: Batch, x: number) {
  const red = std("#d8262f", 0.5), wh = std("#f4f4f2", 0.5), H = 30;
  for (const dx of [-5, 5]) for (const z of [QZ + 2, 8]) bt.add(rbox(0.9, H, 0.9, 0.1), (dx < 0 ? red : wh), x + dx, H / 2, z);
  for (const z of [QZ + 2, 8]) bt.add(rbox(11, 1.2, 1.0, 0.1), red, x, 12, z);
  for (const dx of [-5, 5]) bt.add(rbox(1.0, 1.2, 19, 0.1), red, x + dx, H, (QZ + 10) / 2 - 0.5);
  bt.add(rbox(12, 1.6, 1.6, 0.1), red, x, H + 0.4, QZ + 2); bt.add(rbox(1.6, 1.6, 52, 0.1), red, x, H + 1.6, QZ - 14);
  bt.add(rbox(4, 3, 4, 0.2), wh, x, H + 3.6, 2); bt.add(rbox(2.2, 2, 2.2, 0.15), std("#2b3a55", 0.4), x, H - 0.4, QZ - 8);
  for (let k = 0; k < 12; k++) bt.add(new THREE.BoxGeometry(0.15, 2.4, 0.15), red, x, H + 1.6, QZ + 8 - k * 4, 0, 0, 0.6);
  for (const dx of [-0.5, 0.5]) bt.add(new THREE.CylinderGeometry(0.03, 0.03, 12, 4), std("#2a2c33"), x + dx, H - 7.4, QZ - 8);
  bt.add(rbox(2.6, 0.5, 6.2, 0.06), std("#f2c531", 0.5), x, H - 13.5, QZ - 8);
  bt.add(rbox(14, 0.2, 0.3, 0.05), std("#8d9299"), x, 0.1, QZ + 2); bt.add(rbox(14, 0.2, 0.3, 0.05), std("#8d9299"), x, 0.1, 8); void R;
}

// =====================================================================================================
// shots
// =====================================================================================================
let ROAD: ReturnType<typeof buildRoad> | null = null;
let PORT: ReturnType<typeof buildPort> | null = null;
const at = (t: number, a: number, b: number) => cl((t - a) / (b - a));
/** the hero car's position (same motion as the road update; analytic because the camera is evaluated before the set update) */
const heroPos = (t: number) => { const d0 = t < T_STOP ? 0.5 * 3.6 * Math.pow(T_STOP - t, 2) : 0, d1 = t > T_GO ? 0.5 * 2.2 * Math.pow(t - T_GO, 2) : 0;
  return new THREE.Vector3(lerp(LANE, -LANE, ease((t - T_SW0) / (T_SW1 - T_SW0))), 0, d0 - d1); };
/** seated driver card: scale DS, feet sunk so the head top sits just under the roof (car height cached per car) */
const DS = 0.62;
const seatY = (c: THREE.Object3D) => { let h = c.userData.isl_h as number | undefined; if (h == null) { c.updateMatrixWorld(true); const inv = c.matrixWorld.clone().invert(), bb = new THREE.Box3();
  c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.outline && !m.userData.isl_tag && !(m.geometry instanceof THREE.PlaneGeometry)) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))); } });
  h = bb.max.y; c.userData.isl_h = h; c.userData.isl_w = Math.min(-bb.min.z, bb.max.z); } return h - 0.05 - 0.855 * 2.6 * DS; };

/** 'almost': crane up from among the beach palms, over the fronds, to the coast road with the queue rolling in */
const camAlmost = (_u: number, t: number): Cam => {
  const k = at(t, 48.22, 49.74), e = 0.25 * k + 0.75 * ease(k);
  return { pos: lerp3([-9.4, 4.6, 24.0], [-19.0, 9.5, 15.0], e), look: lerp3([-4.0, 6.6, 4.0], [-5.0, 2.4, -30], e), fov: lerp(50, 46, e), roll: lerp(0.05, 0.025, e) };
};
/** 'samoa': low, behind-left of the queue at the sea side; slow push, quick ease-out push-in on the slide */
const camSamoa = (_u: number, t: number): Cam => {
  // beat 1: close on the hero driver at his window (he sees 6:00); beat 2: ease-out pull back + up to reveal the whole queue; beat 3: creep while they slide LEFT
  const d1 = at(t, 49.74, 50.55), b = out3(at(t, 50.55, 51.25)), d3 = at(t, 51.25, 52.46);
  const hc = heroPos(t), hz = hc.z - 0.05;
  const p1: V3 = [-1.55 - 0.35 * d1, 1.5 + 0.06 * d1, hz - 0.5 + 0.25 * d1], l1: V3 = [hc.x - 0.3, 1.2, hz + 0.05];
  const p2 = lerp3([-5.7, 3.1, 12.8], [-5.2, 2.85, 11.7], d3), l2 = lerp3([-0.2, 1.0, -16], [-0.7, 1.0, -16], d3);
  return { pos: lerp3(p1, p2, b), look: lerp3(l1, l2, b), fov: lerp(44, 42, b), roll: lerp(0.05, -0.03, b) };
};
/** 'cars': low on the quay beside the Samoan + his bargain kei car; the ship, ramp and cars behind; slow push-in */
const camCars = (_u: number, t: number): Cam => {
  const d = at(t, 52.46, 55.28), b = out3(at(t, 52.46, 52.9));
  return { pos: [4.0 + 0.2 * d + 0.2 * b, 1.4 + 0.05 * d, 24.0 - 1.2 * d - 0.6 * b], look: [6.8, 2.3 + 0.2 * d, -8], fov: 54, roll: -0.035 + 0.015 * d };
};

const roadCast = (t: number): Act[] => {
  if (!ROAD) return [];
  const q = ROAD.q, out: Act[] = [];
  const drv = (i: number, k: string) => { const c = q[i].g, s = c.userData.driverSeat as THREE.Vector3; if (s) { const y = seatY(c), hf = c.userData.halfW as ((x: number) => number) | undefined, hw = typeof hf === "function" ? hf(s.x) : Math.min(0.95, c.userData.isl_w as number);
    out.push({ k, f: c, x: s.x + 0.25, y, z: -(hw - 0.2), s: DS, shadow: false }); } };   // leaning to the open driver window (LHD: car-left = -z)
  drv(0, "samoan_drive_" + fz(t, [[48.0, "content"], [50.2, "wow"], [52.2, "big_laugh"]]));
  ["crowd_01_drive", "crowd_05_drive", "crowd_08_drive", "crowd_02_drive", "crowd_11_drive", "crowd_06_drive"].forEach((k, i) => drv(i + 1, k));
  // villagers watching at the roadside (land side), a kid
  for (const [k, x, z, s] of [["crowd_14", 6.2, -3, 1], ["crowd_19", 6.6, -6.5, 0.8], ["crowd_04", 5.9, -21, 1], ["crowd_21", 6.4, -33, 1], ["crowd_12", -5.6, -38, 1], ["crowd_16", 6.2, -52, 1]] as [string, number, number, number][])
    out.push({ k, x, z, s, hop: t > 51.4 && t < 52.3 ? 0.08 * Math.abs(Math.sin((t - 51.4) * 9 + x)) : 0 });
  return out;
};
const portCast = (t: number): Act[] => {
  if (!PORT) return [];
  const out: Act[] = [];
  const f = fz(t, [[52.46, "rest_grin"], [52.98, "rest_big_laugh"], [53.86, "wave_big_laugh"], [54.9, "rest_big_laugh"]]);
  out.push({ k: "samoan_" + f, x: 4.55, z: 17.3, hop: f.includes("laugh") ? 0.03 * Math.abs(Math.sin(t * 14)) : 0 });
  PORT.rc.forEach((r) => { const s = r.c.userData.driverSeat as THREE.Vector3; if (s) out.push({ k: r.d, f: r.c, x: s.x + 0.3, y: seatY(r.c), z: s.z, s: DS, shadow: false }); });
  // buyers + a dock worker in the back
  for (const [k, x, z] of [["crowd_09", 2.8, 10.6], ["crowd_17", 12.6, 10.4], ["crowd_22", 15.8, 11.2], ["worker3_rest_oh", 6.3, 1.2]] as [string, number, number][]) out.push({ k, x, z });
  return out;
};

export const SETS: SetModule[] = [
  { name: "islands_road", build: (root) => { ROAD = buildRoad(root); return { root: ROAD.root, update: ROAD.update }; }, shots: [
    { key: "almost", a: 48.22, tod: "sunrise", cam: camAlmost, cast: roadCast, shadowR: 45, sunAz: 2.5, sunEl: 40 },
    { key: "samoa", a: 49.74, tod: "sunrise", cam: camSamoa, cast: roadCast, dof: 0.7, sunEl: 40, focus: (t) => { const c = heroPos(t); return [c.x - 0.36, 1.25, c.z - 0.05]; }, shadowR: 30, sunAz: 2.0 },
  ] },
  { name: "islands_port", build: (root) => { PORT = buildPort(root); return { root: PORT.root, update: PORT.update }; }, shots: [
    { key: "cars", a: 52.46, tod: "day", cam: camCars, cast: portCast, dof: 0.9, focus: [4.55, 2.0, 17.3], shadowR: 34, sunAz: 2.5 },
  ] },
];
