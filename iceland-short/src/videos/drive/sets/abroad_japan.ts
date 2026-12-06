// JAPAN postcard (dusk): a narrow residential street. Two-storey houses behind block walls with blue-grey kawara roofs,
// lit windows, a little izakaya with red lanterns and a noren, a bank of glowing vending machines, concrete utility
// poles with transformers and a web of wires, a convex road mirror, cherry trees dropping petals, kei cars keeping
// LEFT, a salaryman at the vending machines, and a snow-capped volcano at the end of the street. Road along z, camera looks -z.
import * as THREE from "three";
import { SetModule, Ctx, fz } from "../core";
import { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, rep, Batch, rbox, ctex, sticker, lit, litMap, tree, metal, rng, jit, pick, lumpy, fit, LAT, mesh } from "../kit";
import { makeCar, spinWheels, setLights } from "../cars";
import { V, cable, swag, signTex, burst, bx, LB, abRoadTex } from "./abroad_util";

const RW = 2.75, JP = '"IPAGothic", "IPAゴシック", sans-serif';
const tileTex = (base: string) => ctex("ab_kawara" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let u = 0; u < 256; u += 32) { const gr = g.createLinearGradient(u, 0, u + 32, 0); gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(0.25, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(0,0,0,0.05)"); g.fillStyle = gr; g.fillRect(u, 0, 32, 256); }
  for (let v = 0; v < 256; v += 21) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, v, 256, 4); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, v + 15, 256, 3); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},0.05)`; g.fillRect(r() * 256, r() * 256, 3, 3); }
});
const sidingTex = (base: string) => ctex("ab_siding" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = "rgba(0,0,0,0.10)"; g.fillRect(0, y + 13, 256, 3); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, y, 256, 2); }
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(60,50,40,${0.02 + r() * 0.04})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 5 + r() * 20, 3 + r() * 12, 0, 0, 7); g.fill(); }
});
const blockTex = () => ctex("ab_jblock", 256, 128, (g, r) => {
  g.fillStyle = "#8f8f8a"; g.fillRect(0, 0, 256, 128);
  for (let y = 0, row = 0; y < 128; y += 32, row++) for (let x = row % 2 ? -32 : 0; x < 256; x += 64) { g.fillStyle = jit(r, "#c9c6bc", 0.06, 3, 0.1); g.fillRect(x + 2, y + 2, 60, 28); }
});
/** vending machine front: three rows of lit drink samples, price chips, buttons, a dark pickup slot */
const vendTex = (bg: string, seed: number) => ctex("ab_vend" + bg + seed, 256, 470, (g, r) => {
  g.fillStyle = bg; g.fillRect(0, 0, 256, 470);
  g.fillStyle = "#eaf6ff"; g.fillRect(14, 14, 228, 250);
  const cans = ["#e8262d", "#1d63c9", "#ffd21c", "#18a058", "#ff7a00", "#f2f2f2", "#7b3fd1", "#2b2b2b", "#e94e9a", "#8fd14f"];
  for (let row = 0; row < 3; row++) { const y = 20 + row * 82;
    for (let k = 0; k < 6; k++) { const x = 22 + k * 37, c = cans[Math.floor(r() * cans.length)], bottle = r() < 0.4;
      g.fillStyle = c; if (bottle) { g.fillRect(x + 7, y + 6, 14, 10); g.fillRect(x + 3, y + 16, 22, 40); } else g.fillRect(x + 2, y + 14, 26, 42);
      g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(x + 6, y + 18, 5, 34); g.fillStyle = "#ffffff"; g.fillRect(x + 2, y + 60, 28, 9); g.fillStyle = "#c81e1e"; g.font = "700 9px Arial"; g.fillText("¥" + (100 + Math.floor(r() * 6) * 20), x + 4, y + 68);
      g.fillStyle = r() < 0.8 ? "#2fe36a" : "#ff3b3b"; g.beginPath(); g.arc(x + 16, y + 76, 3.5, 0, 7); g.fill(); } }
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(14, 270, 228, 4);
  g.fillStyle = "#1b1b1f"; g.fillRect(150, 290, 80, 70); g.fillStyle = "#3a3a40"; g.fillRect(160, 300, 26, 8); g.fillRect(160, 318, 60, 30);
  g.fillStyle = "#ffffff"; g.font = `900 26px ${JP}`; g.fillText("つめた〜い", 22, 318);
  g.fillStyle = "#101014"; g.fillRect(30, 390, 196, 54); g.fillStyle = "#2a2a30"; g.fillRect(36, 396, 184, 42);
});
const norenTex = () => ctex("ab_noren", 512, 256, (g) => {
  g.fillStyle = "#1d2c5e"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#f4efe2"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 120px ${JP}`;
  ["居", "酒", "屋"].forEach((c, i) => g.fillText(c, 90 + i * 166, 120)); g.fillStyle = "#1d2c5e"; for (let i = 1; i < 3; i++) g.fillRect(i * 170 - 3, 0, 6, 256);
});
const stopTex = () => ctex("ab_tomare", 256, 230, (g) => {
  g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(128, 226); g.fill(); g.fillStyle = "#d4161c"; g.beginPath(); g.moveTo(16, 9); g.lineTo(240, 9); g.lineTo(128, 206); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 52px ${JP}`; g.fillText("止まれ", 128, 62);
});
const roadWordTex = () => ctex("ab_tomare_road", 512, 256, (g) => { g.clearRect(0, 0, 512, 256); g.fillStyle = "rgba(245,245,240,0.92)"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 210px ${JP}`; g.fillText("とまれ", 256, 140); });
const plateTex = () => ctex("ab_poleplate", 128, 384, (g) => { g.fillStyle = "#1d4fa3"; g.fillRect(0, 0, 128, 384); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `900 34px ${JP}`;
  ["桜", "町", "二"].forEach((c, i) => g.fillText(c, 64, 56 + i * 44)); g.save(); g.translate(64, 290); g.rotate(-Math.PI / 2); g.font = "900 30px Inter, Arial"; g.fillText("TheGeocist", 0, 10); g.restore(); });
const stripeTex = () => ctex("ab_jstripe", 64, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#1b1b1b" : "#f2c418"; g.beginPath(); g.moveTo(0, i * 40); g.lineTo(64, i * 40 - 30); g.lineTo(64, i * 40 + 10); g.lineTo(0, i * 40 + 40); g.fill(); } });

/** a lit shoji window: warm paper behind a wooden lattice */
const shojiTex = () => ctex("ab_shoji", 256, 192, (g) => { const gr = g.createRadialGradient(128, 96, 10, 128, 96, 150); gr.addColorStop(0, "#fff3d6"); gr.addColorStop(1, "#f4c98a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#5a3a22"; for (let x = 0; x <= 256; x += 42) g.fillRect(x - 3, 0, 6, 192); for (let y = 0; y <= 192; y += 48) g.fillRect(0, y - 3, 256, 6); g.fillRect(0, 0, 256, 10); g.fillRect(0, 182, 256, 10); });
/** vertical lit kanban: やきとり in red brush-ish type on white, a red top band */
const kanbanTex = () => ctex("ab_kanban", 160, 576, (g) => { g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, 160, 576); g.fillStyle = "#c81e1e"; g.fillRect(0, 0, 160, 70); g.fillRect(0, 548, 160, 28);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 52px ${JP}`; g.fillText("酒", 80, 38);
  g.fillStyle = "#1a1a1a"; g.font = `900 104px ${JP}`; ["や", "き", "と", "り"].forEach((c, i) => g.fillText(c, 80, 130 + i * 112)); g.strokeStyle = "#c81e1e"; g.lineWidth = 8; g.strokeRect(6, 74, 148, 468); });
/** red chochin paper: vertical ribs, a big black kanji front and back (u wraps around the lantern) */
const chochinTex = (kj: string) => ctex("ab_choch" + kj, 512, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#b81a16"); gr.addColorStop(0.5, "#ef3a2a"); gr.addColorStop(1, "#b81a16"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(60,0,0,0.35)"; for (let y = 8; y < 256; y += 18) g.fillRect(0, y, 512, 3);
  g.fillStyle = "#141010"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 150px ${JP}`; g.fillText(kj, 128, 132); g.fillText(kj, 384, 132); });
/** the vending-machine header strip with the channel name (white on red) */
const vendHeadTex = () => ctex("ab_vendhead", 512, 120, (g) => { g.fillStyle = "#d4161c"; g.fillRect(0, 0, 512, 120); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "TheGeocist", 256, 62, 96, 480, LAT, "900"); });
type Mover = { o: THREE.Object3D; x: number; z0: number; v: number; dir: 1 | -1 };
function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch(), wires = new Batch(), r = rng(19);
  const Z1 = 14, Z0 = -170;
  // ---------- ground ----------
  flat(R, 600, 600, std("#6f6a62", 0.95), 0, -0.02, -150);
  const rt = abRoadTex("jp_road", [[0.06, 0.018, "#f4f4ee", 0, 0], [0.94, 0.018, "#f4f4ee", 0, 0]], "#8e8b8c");
  flat(R, RW * 2, Z1 - Z0, stdMap(rep(rt, 1, (Z1 - Z0) / 30), { roughness: 0.9 }), 0, 0.01, (Z1 + Z0) / 2);
  flat(R, 0.42, Z1 - Z0, std("#3f9a5a", 0.85), -RW + 0.42, 0.015, (Z1 + Z0) / 2);   // green school-route strip (left)
  const tm = flat(R, 2.2, 1.1, new THREE.MeshStandardMaterial({ map: roadWordTex(), transparent: true, roughness: 0.8, depthWrite: false }), -1.35, 0.022, -5.2); tm.renderOrder = 1;
  flat(R, 2.4, 0.3, std("#f2f2ee", 0.8), -1.4, 0.021, -6.6);   // stop line
  for (let i = 0; i < 70; i++) flat(R, 0.07, 0.05, std(pick(r, ["#f7b7cf", "#f9cddd", "#f29abd"]), 0.8), (r() - 0.5) * RW * 2.2, 0.022, 6 - r() * 50, r() * 3);   // petals
  { const mt = ctex("ab_manhole", 256, 256, (g) => { g.fillStyle = "#4a4a50"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = "#2a2a30"; g.lineWidth = 6;
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.fillStyle = k % 2 ? "#f29abd" : "#f7b7cf"; g.beginPath(); g.ellipse(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52, 40, 24, a, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = "#ffd56a"; g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill(); g.stroke(); g.strokeStyle = "#2a2a30"; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); });
    const mh = flat(R, 0.8, 0.8, new THREE.MeshStandardMaterial({ map: mt, transparent: true, roughness: 0.5, metalness: 0.3, depthWrite: false }), 0.9, 0.021, -4.2); mh.renderOrder = 1;
    for (let i = 0; i < 60; i++) flat(R, 0.07, 0.05, std(pick(r, ["#f7b7cf", "#f9cddd", "#f29abd"]), 0.8), (r() - 0.3) * 3, 0.023, 2.5 - r() * 9, r() * 3); }
  const ditch = std("#9d9b94", 0.85), grate = std("#3c3c40", 0.5);
  for (const s of [-1, 1]) for (let z = Z1; z > Z0; z -= 0.6) { bt.add(bx(0.42, 0.06, 0.56), z % 3.6 < 0.6 ? grate : ditch, s * (RW + 0.21), 0.03, z); }
  // ---------- houses, walls, shops ----------
  const block = stdMap(rep(blockTex(), 4, 2), { roughness: 0.9 }), cap = std("#b9b6ad", 0.8);
  const roofCols = ["#3e4b5e", "#4a5466", "#38424f", "#5b4a44", "#3e4b5e"], wallCols = ["#efe7d6", "#f4f1ea", "#d9d4c8", "#e8dcc2", "#dfe6ea", "#cbb89a", "#f0e0c8"];
  const frameM = metal("#b8bcc2", 0.4), glassM = std("#2b3442", 0.3), warm = lit("#ffcf8a", 1.6), warm2 = lit("#ffe0b0", 1.35), railM = std("#6b6f76", 0.5);
  const house = (side: number, zc: number, w: number, setback: number, wall: boolean, seed: number) => {
    const ry0 = side < 0 ? Math.PI / 2 : -Math.PI / 2, fx = side * (RW + 0.45 + setback), L = new LB(bt, fx, zc, ry0), D = 8, H = 6.0;
    const wc = pick(r, wallCols), wm = stdMap(rep(sidingTex(wc), w / 3, 2), { roughness: 0.85 });
    const body = new THREE.Mesh(rbox(w, H, D, 0.04), wm); body.position.copy(L.pt(0, H / 2, -D / 2)); body.rotation.y = ry0; body.castShadow = body.receiveShadow = true; R.add(body);
    // gable roof, ridge along the street: two tiled slabs + ridge + eave boards
    const rc = pick(r, roofCols), tm2 = stdMap(rep(tileTex(rc), 3, 4), { roughness: 0.55, metalness: 0.15 }), rise = 1.7, half = D / 2 + 0.6, sl = Math.hypot(half, rise), ang = Math.atan2(rise, half);
    for (const s2 of [-1, 1]) { const g = new THREE.BoxGeometry(w + 1.0, 0.14, sl); const m = new THREE.Mesh(g, tm2); m.position.copy(L.pt(0, H + rise / 2, -D / 2 + s2 * half / 2)); m.rotation.set(0, ry0, 0); m.rotateX(s2 * ang); m.castShadow = m.receiveShadow = true; m.userData.ink = 0.0022; R.add(m); }
    L.add(new THREE.CylinderGeometry(0.16, 0.16, w + 1.1, 10), std("#2e3440", 0.5), 0, H + rise + 0.06, -D / 2, 0, Math.PI / 2);
    L.add(bx(w + 1.05, 0.18, 0.12), std("#e9e6df", 0.6), 0, H - 0.08, 0.62);   // fascia / gutter
    // windows (upper + ground), some warmly lit, eaves above, a balcony with a laundry pole
    const nW = Math.max(1, Math.floor(w / 2.6));
    for (let f = 0; f < 2; f++) for (let k = 0; k < nW; k++) {
      const x = -w / 2 + (w / nW) * (k + 0.5), y = f ? 4.3 : 1.6, on = r() < 0.75;
      L.add(bx(1.3, 1.1, 0.05), on ? (r() < 0.5 ? warm : warm2) : glassM, x, y, 0.02);
      L.add(bx(1.42, 0.07, 0.1), frameM, x, y + 0.58, 0.05); L.add(bx(1.42, 0.07, 0.12), frameM, x, y - 0.58, 0.06); L.add(bx(0.06, 1.1, 0.1), frameM, x - 0.68, y, 0.05); L.add(bx(0.06, 1.1, 0.1), frameM, x + 0.68, y, 0.05); L.add(bx(0.05, 1.1, 0.08), frameM, x, y, 0.06);
      L.add(bx(1.7, 0.06, 0.45), std("#5a5f66", 0.6), x, y + 0.78, 0.22);
      if (on && r() < 0.5) L.add(bx(0.55, 1.0, 0.03), std(pick(r, ["#f2e4c4", "#e9d2a8", "#d8e2ea"]), 0.9), x - 0.33, y, 0.06);   // curtain
    }
    if (r() < 0.6) { const bw = Math.min(w - 0.6, 3.4); L.add(bx(bw, 0.12, 0.9), std("#cfcbc2", 0.7), 0, 3.3, 0.45); L.add(bx(bw, 0.06, 0.06), railM, 0, 4.25, 0.88);
      for (let b = 0; b <= Math.floor(bw / 0.15); b++) L.add(bx(0.03, 0.9, 0.03), railM, -bw / 2 + b * 0.15, 3.8, 0.88);
      L.add(new THREE.CylinderGeometry(0.02, 0.02, bw, 6), metal("#c9ced6", 0.3), 0, 5.0, 0.7, 0, Math.PI / 2);
      for (let k = 0; k < 3; k++) L.add(bx(0.5, 0.7, 0.02), std(pick(r, ["#ffffff", "#9fc3e8", "#f3b6c8", "#ffe08a"]), 0.9), -bw / 2 + 0.5 + k * 0.9, 4.6, 0.7); }
    L.add(bx(0.8, 0.6, 0.3), std("#e4e2dc", 0.5), w / 2 - 0.7, 0.35, 0.3);   // AC outdoor unit
    L.add(bx(0.06, H, 0.08), std("#8e939a", 0.5), -w / 2 + 0.15, H / 2, 0.08);   // drain pipe
    if (wall) {   // block wall on the road edge with a cap, a gate and a little hedge
      const wl = new LB(bt, side * (RW + 0.5), zc, ry0);
      wl.add(bx(w - 1.6, 1.3, 0.15), block, -0.8, 0.65, 0); wl.add(bx(w - 1.5, 0.08, 0.22), cap, -0.8, 1.34, 0);
      wl.add(bx(0.3, 1.5, 0.3), cap, w / 2 - 1.6, 0.75, 0); wl.add(bx(0.3, 1.5, 0.3), cap, w / 2, 0.75, 0);
      for (let b = 0; b < 8; b++) wl.add(bx(0.03, 1.1, 0.03), std("#4d5158", 0.5), w / 2 - 1.5 + b * 0.18, 0.6, 0);
      const hp = wl.pt(-0.8, 1.6, -0.6); const hb = new THREE.Mesh(lumpy(0.6, seed, 3), new THREE.MeshStandardMaterial({ color: "#3e8a35", vertexColors: true, roughness: 0.95 })); hb.position.copy(hp); hb.scale.set(w * 0.5, 0.6, 0.8); hb.rotation.y = ry0; hb.userData.ink = 0.002; R.add(hb);
    }
    return { L, H };
  };
  // left side (izakaya near the camera), right side (vending nook near the camera)
  const zs = { l: [8, 1, -9, -18.5, -27, -36, -45.5, -55, -64, -74, -84, -95, -106, -118, -130, -142], r: [9, -999, -23.5, -32, -41, -50.5, -60, -70, -80, -91, -102, -113, -125, -137] };
  zs.l.forEach((z, i) => { house(-1, z, 7.6 + (i % 3) * 0.6, i === 3 ? 2.4 : 0.4 + (i % 2) * 1.2, i % 3 !== 1, i); });
  zs.r.forEach((z, i) => z > -900 && house(1, z, 7.4 + (i % 2) * 0.8, 0.5 + ((i + 1) % 2) * 1.0, i % 3 !== 0, 30 + i));
  // izakaya (left, z ~ -9): wooden front, noren, red lanterns, lit sign
  { const z = -14.6, w = 7.2, ry0 = -Math.PI / 2, L = new LB(bt, RW + 0.45, z, ry0), H = 5.6, D = 8;
    const wood = std("#6e4a2e", 0.8), wood2 = std("#4a3020", 0.8);
    const body = new THREE.Mesh(rbox(w, H, D, 0.04), stdMap(rep(sidingTex("#d8c7a6"), 2, 2), { roughness: 0.85 })); body.position.copy(L.pt(0, H / 2, -D / 2)); body.rotation.y = ry0; R.add(body); body.castShadow = body.receiveShadow = true;
    L.add(bx(w, 2.6, 0.12), wood2, 0, 1.3, 0.04); for (let k = 0; k < 14; k++) L.add(bx(0.05, 2.4, 0.06), wood, -w / 2 + 0.25 + k * 0.5, 1.3, 0.13);
    L.add(bx(2.4, 2.0, 0.05), warm, -0.6, 1.1, 0.16);   // glowing sliding door
    const nr = panel(R, 2.4, 0.95, stdMap(norenTex(), { roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0, ry0); nr.position.copy(L.pt(-0.6, 2.05, 0.3));
    L.add(bx(w + 0.8, 0.12, 1.2), std("#2e3440", 0.5), 0, 2.8, 0.55, 0, 0, 0.25);   // small tiled awning
    const sg = panel(R, 3.4, 0.8, litMap(signTex("izk", "やきとり 鳥まる", "", "#f6efe0", "#b3121a", { fam: JP }), 1.15), 0, 0, 0, ry0); sg.position.copy(L.pt(0.5, 3.6, 0.16));
    const lanCap = std("#1a1a1a", 0.5), pts: THREE.Vector2[] = [];
    for (let j = 0; j <= 32; j++) { const h = j / 32; pts.push(new THREE.Vector2(0.06 + 0.25 * Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * h)), 0.7) * (1 + 0.035 * Math.cos(h * Math.PI * 2 * 9)), -0.42 + 0.84 * h)); }
    const chG = new THREE.LatheGeometry(pts, 28);
    const chochin = (x: number, y: number, z: number, kj: string, sc: number) => { const tx = chochinTex(kj), m = new THREE.MeshStandardMaterial({ map: tx, emissive: new THREE.Color("#ffffff"), emissiveMap: tx, emissiveIntensity: 0.95, roughness: 0.7 });
      const o = mesh(chG, m, x, y, z, R); o.rotation.y = -Math.PI / 2; o.scale.setScalar(sc); o.userData.ink = 0.0022; o.castShadow = false;
      cyl(R, 0.13 * sc, 0.15 * sc, 0.08 * sc, lanCap, x, y + 0.44 * sc, z); cyl(R, 0.15 * sc, 0.13 * sc, 0.08 * sc, lanCap, x, y - 0.44 * sc, z); cyl(R, 0.008, 0.008, 0.5, lanCap, x, y + 0.7 * sc, z); };
    chochin(2.42, 2.25, -11.55, "酒", 1.0); chochin(2.42, 2.25, -13.3, "鳥", 1.0);
    // the gable end facing the camera (+z wall at z = -11): shoji window (lit), a dark window, AC unit, drainpipe, beer crates, kanban
    { const wz = z + w / 2 + 0.005, fr = std("#4a3020", 0.7);
      panel(R, 1.3, 0.95, litMap(shojiTex(), 1.35), 5.4, 3.75, wz + 0.02); Bs(R, 1.46, 0.08, 0.14, fr, 5.4, 3.23, wz + 0.05, 0.02); Bs(R, 1.46, 0.08, 0.1, fr, 5.4, 4.22, wz + 0.04, 0.02);
      for (const d of [-0.69, 0.69]) B(R, 0.08, 1.05, 0.1, fr, 5.4 + d, 3.75, wz + 0.04, 0.02);
      B(R, 1.7, 0.06, 0.4, std("#3e4b5e", 0.5), 5.4, 4.42, wz + 0.2, 0.02);
      B(R, 1.1, 0.9, 0.04, glassM, 8.7, 3.75, wz + 0.02, 0.01); for (const d of [-0.58, 0.58]) B(R, 0.07, 0.95, 0.09, frameM, 8.7 + d, 3.75, wz + 0.04, 0.01); B(R, 1.24, 0.07, 0.12, frameM, 8.7, 3.28, wz + 0.05, 0.01); B(R, 1.24, 0.07, 0.1, frameM, 8.7, 4.22, wz + 0.04, 0.01);
      for (let b = 1; b < 6; b++) B(R, 0.025, 0.85, 0.025, railM, 8.7 - 0.55 + b * 0.183, 3.75, wz + 0.1, 0.005);
      const ac = B(R, 0.86, 0.62, 0.32, std("#e6e4de", 0.5), 9.7, 0.36, wz + 0.17, 0.04); ac.castShadow = true; const fan = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), std("#3a3c40", 0.6)); fan.position.set(9.55, 0.36, wz + 0.335); fan.userData.noInk = true; R.add(fan);
      cyl(R, 0.05, 0.05, 5.5, std("#8e939a", 0.5), 3.42, 2.75, wz + 0.07, 10); cyl(R, 0.05, 0.05, 0.4, std("#8e939a", 0.5), 3.42, 0.1, wz + 0.25, 10).rotation.x = Math.PI / 2;
      const crate = [std("#f2c418", 0.6), std("#d4261c", 0.6)], btl = std("#5a2c12", 0.3);
      for (let i = 0; i < 5; i++) { const cx = 6.6 + (i % 2) * 0.48 + (i > 3 ? 0.24 : 0), cy = Math.floor(i / 2) * 0.3; Bs(R, 0.45, 0.28, 0.34, crate[i % 2], cx, cy, wz + 0.22, 0.02);
        if (i >= 3) for (let k = 0; k < 4; k++) cyl(R, 0.03, 0.03, 0.12, btl, cx - 0.12 + k * 0.08, cy + 0.33, wz + 0.22, 8); }
      // kanban on a bracket sticking out from the street corner, both faces lit
      const kx = 2.62, kz = wz - 0.45, ky = 4.05, km = litMap(kanbanTex(), 1.25);
      B(R, 0.68, 2.3, 0.14, std("#1a1a1a", 0.5), kx, ky, kz, 0.02); panel(R, 0.6, 2.2, km, kx, ky, kz + 0.075); panel(R, 0.6, 2.2, km, kx, ky, kz - 0.075, Math.PI);
      for (const yy of [ky + 1.0, ky - 1.0]) B(R, 0.75, 0.06, 0.06, std("#2b2b30", 0.5), (kx + 3.25) / 2 + 0.05, yy, kz, 0.01); }
    // a string of small lanterns across the frontage
    swag(L.pt(-w / 2, 3.25, 0.95), L.pt(w / 2, 3.25, 0.95), 0.2, 9).forEach((p, j) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lit(j % 2 ? "#ff6a2a" : "#ffd56a", 1.4)); m.scale.y = 1.3; m.position.copy(p).add(V(0, -0.15, 0)); R.add(m); });
    L.add(new THREE.CylinderGeometry(0.16, 0.16, w + 1.1, 10), std("#2e3440", 0.5), 0, H + 1.5, -D / 2, 0, Math.PI / 2);
    for (const s2 of [-1, 1]) { const half = D / 2 + 0.6, rise = 1.5, sl = Math.hypot(half, rise), ang = Math.atan2(rise, half); const m = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.14, sl), stdMap(rep(tileTex("#3e4b5e"), 3, 4), { roughness: 0.55, metalness: 0.15 }));
      m.position.copy(L.pt(0, H + rise / 2, -D / 2 + s2 * half / 2)); m.rotation.set(0, ry0, 0); m.rotateX(s2 * ang); m.castShadow = true; m.userData.ink = 0.0022; R.add(m); }
    for (let k = 0; k < 3; k++) L.add(new THREE.CylinderGeometry(0.22, 0.2, 0.5, 12), std(pick(r, ["#7a4a2a", "#3f5a7a"]), 0.7), 2.6 + k * 0.1, 0.25, 0.4 + k * 0.45);   // plant pots / barrels
    for (let k = 0; k < 2; k++) { const lp = L.pt(2.7, 0.75, 0.45 + k * 0.5); const pl = new THREE.Mesh(lumpy(0.35, 7 + k, 2), new THREE.MeshStandardMaterial({ color: "#3f9a2c", vertexColors: true })); pl.position.copy(lp); pl.userData.ink = 0.002; R.add(pl); }
  }
  // vending machine nook (right, z ~ -5): 3 machines angled toward the street, a bin, a concrete pad
  const vend: THREE.Vector3[] = [];
  { const cols = ["#f4f4f2", "#c8202a", "#1d4fa3", "#f4f4f2"];
    Bs(R, 2.0, 0.06, 4.6, std("#b9b6ad", 0.85), RW + 1.2, 0, -7.9);
    for (let k = 0; k < 3; k++) { const z = -6.4 - k * 1.12, x = RW + 1.0, ry = -Math.PI / 2 + 0.45, g = new THREE.Group(); g.position.set(x, 0.06, z); g.rotation.y = ry; R.add(g);
      Bs(g, 1.04, 1.84, 0.8, std(cols[k], 0.4), 0, 0, -0.4, 0.04);
      const fr = panel(g, 0.96, 1.76, litMap(vendTex(cols[k], k), 1.15), 0, 0.94, 0.005); fr.userData.noInk = true;
      if (k === 0) { B(g, 1.06, 0.28, 0.82, std("#2a2a2e", 0.5), 0, 1.98, -0.4, 0.03); panel(g, 0.96, 0.22, litMap(vendHeadTex(), 1.25), 0, 1.98, 0.015); }
      else { B(g, 1.06, 0.14, 0.82, std("#2a2a2e", 0.5), 0, 1.9, -0.4, 0.03); panel(g, 0.9, 0.1, lit("#bfe4ff", 1.6), 0, 1.9, 0.015); }
      vend.push(new THREE.Vector3(x, 0, z)); }
    cyl(R, 0.24, 0.22, 0.75, std("#2a5fa8", 0.6), RW + 0.55, 0.43, -5.6); cyl(R, 0.25, 0.25, 0.06, std("#e9e9ec", 0.6), RW + 0.55, 0.83, -5.6);
    sticker(R, 0.5, RW + 1.05, 1.5, -5.75, 0.45);   // on the side of the first machine (camera side)
    Bs(R, 0.2, 2.4, 6.0, block, RW + 2.2, 0, -7.9);
    const coolM = new THREE.MeshBasicMaterial({ map: ctex("ab_coolpool", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(205,235,255,0.7)"); gr.addColorStop(0.55, "rgba(180,220,255,0.28)"); gr.addColorStop(1, "rgba(170,210,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    coolM.userData.noInk = true; const cp = flat(R, 2.2, 3.4, coolM, RW + 0.15, 0.09, -7.6); cp.renderOrder = 1;
    // a bicycle parked by the machines (basket, kickstand lean) + a traffic cone at the road edge
    { const bk = new THREE.Group(); bk.position.set(RW + 0.32, 0, -4.7); bk.rotation.set(0, Math.PI / 2 + 0.25, 0.12); R.add(bk);
      const tyre = std("#1b1b1d", 0.6), fr2 = std("#2f6fb8", 0.35), ch = metal("#c9ced6", 0.3);
      for (const wx of [-0.52, 0.52]) { const w2 = mesh(new THREE.TorusGeometry(0.31, 0.028, 8, 28), tyre, wx, 0.33, 0, bk); w2.userData.ink = 0.0015; mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), ch, wx, 0.33, 0, bk).rotation.x = Math.PI / 2; }
      const tube = (a: THREE.Vector3, b2: THREE.Vector3, rr: number, m: THREE.Material) => { const d = b2.clone().sub(a), o = mesh(new THREE.CylinderGeometry(rr, rr, d.length(), 8), m, (a.x + b2.x) / 2, (a.y + b2.y) / 2, (a.z + b2.z) / 2, bk); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.userData.ink = 0.0015; };
      const bb = V(0, 0.33, 0), seat = V(-0.18, 0.86, 0), head = V(0.4, 0.88, 0);
      tube(V(-0.52, 0.33, 0), bb, 0.02, fr2); tube(bb, seat, 0.024, fr2); tube(bb, head, 0.026, fr2); tube(V(-0.52, 0.33, 0), seat, 0.018, fr2); tube(V(0.52, 0.33, 0), head, 0.022, ch); tube(head, V(0.38, 1.02, 0), 0.02, ch);
      mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), ch, 0.38, 1.02, 0, bk).rotation.x = Math.PI / 2; B(bk, 0.24, 0.06, 0.13, std("#1b1b1d", 0.6), -0.18, 0.89, 0, 0.03);
      B(bk, 0.3, 0.2, 0.34, metal("#d8dce2", 0.4), 0.62, 0.92, 0, 0.02); }
    { const cone = new THREE.Group(); cone.position.set(RW - 0.25, 0, -3.3); R.add(cone); Bs(cone, 0.38, 0.04, 0.38, std("#1b1b1d", 0.6), 0, 0, 0, 0.02);
      mesh(new THREE.ConeGeometry(0.15, 0.62, 16), std("#ff6a13", 0.45), 0, 0.35, 0, cone); mesh(new THREE.CylinderGeometry(0.085, 0.112, 0.12, 16), std("#f4f4f2", 0.4), 0, 0.4, 0, cone).userData.noInk = true; } }
  // ---------- poles, wires, road mirror, stop sign, lamps ----------
  const poleM = std("#b4b2ab", 0.8), wireM = std("#17171a", 0.7), trM = std("#9aa0a6", 0.5), stripe = stdMap(stripeTex(), { roughness: 0.7 });
  const poles: { x: number; z: number; top: number }[] = [];
  const poolM = new THREE.MeshBasicMaterial({ map: ctex("ab_pool", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,214,150,0.8)"); gr.addColorStop(0.5, "rgba(255,190,120,0.32)"); gr.addColorStop(1, "rgba(255,180,110,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  poolM.userData.noInk = true;
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = 2 - i * 17 + (s > 0 ? 0.5 : 0), x = s * (RW + 0.25), top = 10 + r() * 0.8; poles.push({ x, z, top });
    bt.add(new THREE.CylinderGeometry(0.13, 0.19, top, 10), poleM, x, top / 2, z);
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.6, 12, 1, true), stripe); sl.position.set(x, 0.8, z); sl.userData.noInk = true; R.add(sl);
    for (const y of [top - 0.3, top - 1.1]) { bt.add(bx(0.1, 0.1, 1.7), poleM, x, y, z); for (const d of [-0.7, -0.35, 0.35, 0.7]) bt.add(new THREE.CylinderGeometry(0.04, 0.055, 0.16, 6), std("#f0ece4", 0.4), x, y + 0.12, z + d); }
    if (i % 2 === 0) { bt.add(new THREE.CylinderGeometry(0.3, 0.3, 1.0, 14), trM, x - s * 0.45, top - 3.0, z); bt.add(new THREE.CylinderGeometry(0.26, 0.26, 0.9, 14), trM, x - s * 0.45, top - 4.2, z + 0.1); }
    for (let k = 0; k < 10; k++) bt.add(bx(0.22, 0.03, 0.03), std("#555", 0.5), x, 2.3 + k * 0.42, z + (k % 2 ? 0.14 : -0.14), k % 2 ? 0 : Math.PI / 2);   // step bolts
    // street lamp arm with a glowing head (dusk)
    bt.add(bx(1.1, 0.06, 0.06), std("#d7d9dc", 0.5), x - s * 0.55, 5.6, z); const lh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.22), lit("#fff1cf", 2.2)); lh.position.set(x - s * 1.05, 5.52, z); R.add(lh); bt.add(bx(0.55, 0.14, 0.26), std("#d7d9dc", 0.5), x - s * 1.05, 5.62, z);
    { const pool = flat(R, 5.5, 5.5, poolM, x - s * 1.6, 0.025, z); pool.renderOrder = 1; }
    const pp = panel(R, 0.28, 0.84, stdMap(plateTex(), { roughness: 0.6 }), x, 2.6, z + 0.2, 0); pp.castShadow = false; }
  for (const s of [-1, 1]) { const ps = poles.filter((p) => Math.sign(p.x) === s);
    for (let i = 0; i + 1 < ps.length; i++) { const a = ps[i], b = ps[i + 1];
      for (let k = 0; k < 7; k++) { const dz = (r() - 0.5) * 1.2; wires.add(cable(V(a.x + (r() - 0.5) * 1.2, a.top - 0.2 - k * 0.45, a.z), V(b.x + (r() - 0.5) * 1.2, b.top - 0.2 - k * 0.45, b.z + dz * 0.1), 0.3 + r() * 0.6, k < 3 ? 0.02 : 0.012), wireM, 0, 0, 0); } } }
  for (let i = 0; i + 1 < poles.length; i++) { const a = poles[i], b = poles[i + 1]; for (let k = 0; k < 5; k++) wires.add(cable(V(a.x, a.top - 0.3 - k * 0.5, a.z), V(b.x, b.top - 0.3 - k * 0.5, b.z), 0.4 + r() * 0.5, 0.014), wireM, 0, 0, 0);
    for (let k = 0; k < 3; k++) { const s = Math.sign(a.x); wires.add(cable(V(a.x, a.top - 2.4 - k * 0.4, a.z), V(s * (RW + 1.3 + r()), 4.6 + r(), a.z - 3 - r() * 6), 0.25, 0.01), wireM, 0, 0, 0);
      wires.add(cable(V(a.x, a.top - 2.4 - k * 0.4, a.z), V(-s * (RW + 1.0 + r()), 4.8 + r(), a.z - 2 - r() * 6), 0.4, 0.01), wireM, 0, 0, 0); } }
  wires.flush(R, false);
  // convex road mirror (orange pole) + stop sign at the little side lane on the right
  { const x = RW + 0.35, z = -19.5; bt.add(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 10), std("#f07a1a", 0.5), x, 1.7, z);
    const mg = new THREE.Group(); mg.position.set(x - 0.1, 3.4, z); mg.rotation.y = -0.9; R.add(mg);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 24), std("#f07a1a", 0.5)); mg.add(rim);
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 12, 0, Math.PI * 2, 0, 0.6), metal("#e8eef5", 0.05)); mirror.rotation.x = Math.PI / 2; mirror.scale.z = 0.4; mg.add(mirror);
    bt.add(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), metal("#c9ced6", 0.4), -RW - 0.3, 1.3, -24); const st = panel(R, 0.78, 0.7, stdMap(stopTex(), { roughness: 0.5, transparent: true }), -RW - 0.3, 2.35, -23.94, 0); st.castShadow = true; }
  // cherry trees overhanging the walls, + a few far ones
  { const t1 = tree(R, "cherry", -(RW + 1.5), -20, 1.4, 3); t1.rotation.z = -0.22; const t2 = tree(R, "cherry", RW + 1.7, -19.2, 1.4, 5); t2.rotation.z = 0.12; }
  tree(R, "cherry", -(RW + 3.0), -40, 1.3, 8); tree(R, "cherry", RW + 3.2, -66, 1.3, 11); tree(R, "cherry", -(RW + 3.2), -92, 1.2, 13);
  // ---------- the snow-capped volcano (far, hazy) ----------
  { const H = 170, Rr = 300, X = -25, Z = -900, pts: THREE.Vector2[] = [];
    for (let j = 0; j <= 40; j++) { const h = (j / 40) * 0.965; pts.push(new THREE.Vector2(Rr * Math.pow(1 - h, 1.6) + 6, h * H)); }
    pts.push(new THREE.Vector2(7, H * 0.955)); pts.push(new THREE.Vector2(1, H * 0.95));   // small crater
    const g = new THREE.LatheGeometry(pts.reverse(), 72), p = g.attributes.position, col: number[] = [], c = new THREE.Color(), cs = new THREE.Color("#fff4fa"), cpk = new THREE.Color("#ffc9df"), c0 = new THREE.Color("#9a9ad6"), c1 = new THREE.Color("#b9b6e8");
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), h = y / H, edge = 0.6 + 0.07 * Math.sin(a * 9) + 0.04 * Math.sin(a * 23) + 0.03 * Math.sin(a * 41);
      const k = THREE.MathUtils.smoothstep(h, edge - 0.02, edge + 0.02); c.copy(c0).lerp(c1, Math.min(1, h * 1.4)); const sn = cs.clone().lerp(cpk, THREE.MathUtils.clamp(x / (Rr * 0.2), 0, 1) * 0.7); c.lerp(sn, k); col.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const vol = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, fog: false, emissive: new THREE.Color("#3a2a5a"), emissiveIntensity: 0.2, side: THREE.DoubleSide })); vol.position.set(X, -5, Z); vol.userData.noInk = true; R.add(vol);
    for (let i = 0; i < 10; i++) { const a = -0.9 + i * 0.2; const hm = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(i % 2 ? "#5d6a8a" : "#6a7496", 0.95)); hm.position.set(Math.sin(a) * 430, -2, -Math.cos(a) * 430); hm.scale.set(70 + (i % 3) * 25, 22 + (i % 4) * 8, 50); hm.userData.noInk = true; R.add(hm); }
  }
  bt.flush(R);
  // ---------- kei cars (LEFT) ----------
  const movers: Mover[] = [];
  const kei = (col: string, plate: string, driver: string) => makeCar("kei", { color: col, plate, plateStyle: "jp", rhd: true, lights: true, driver });
  const add = (o: THREE.Object3D, x: number, z0: number, v: number, dir: 1 | -1) => { o.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; R.add(o); movers.push({ o, x, z0, v, dir }); try { setLights(o, true); } catch { /* stand-in */ } return o; };
  add(kei("#f2f0e8", "58-12", "crowd_02_drive"), -1.35, -16.5, 4.5, -1);
  const onc = add(kei("#7fc7e0", "33-80", "crowd_04_drive"), 1.35, -30, 6.5, 1);
  add(kei("#e6c23a", "21-07", "crowd_09_drive"), -1.35, -48, 5, -1);
  const pk = makeCar("kei", { color: "#d8d2c8", plate: "11-45", plateStyle: "jp", rhd: true, lite: true, driver: false }); pk.position.set(2.0, 0, -40); pk.rotation.y = -Math.PI / 2; R.add(pk);
  // falling cherry petals (deterministic, driven by t)
  const petM = new THREE.MeshStandardMaterial({ color: "#f7b7cf", roughness: 0.8, side: THREE.DoubleSide, emissive: new THREE.Color("#f29abd"), emissiveIntensity: 0.25 }); petM.userData.noInk = true;
  const pr = rng(404), petals = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.055), petM); m.userData.noInk = true; R.add(m); return { m, x: -1.5 + pr() * 5.5, z: -3 - pr() * 14, ph: pr() * 10, sp: 0.5 + pr() * 0.5 }; });
  const update = ({ t }: Ctx) => { const T = t - 21.6; for (const m of movers) { const z = m.z0 + m.dir * m.v * T; m.o.position.set(m.x, 0, z); spinWheels(m.o, m.v * T); }
    for (const q of petals) { const f = ((t * q.sp * 0.22 + q.ph) % 1 + 1) % 1; q.m.position.set(q.x + Math.sin(t * 1.3 + q.ph) * 0.4 + f * 1.2, 5.2 - f * 5.1, q.z + Math.cos(t * 0.9 + q.ph) * 0.3); q.m.rotation.set(t * 2.1 + q.ph, t * 1.7 + q.ph * 2, t * 1.1); } };
  return { root: R, update, onc, vend };
}

let ONC: THREE.Object3D | null = null;
export const JAPAN: SetModule = {
  name: "abroad-japan",
  build: (root) => { const b = build(root); ONC = b.onc; return { root: b.root, update: b.update }; },
  shots: [{
    key: "japan", a: 21.6, tod: "dusk",
    cam: burst(21.6, 0.98, [-0.3, 0.55, 6.6], [0.6, 1.1, 2.4], [3.0, 3.9, -36], [6.0, 2.4, -36], 52, 48, -0.07, -0.035),
    dof: 0.7, focus: [2.5, 1.9, -8.2], shadowR: 26, sunAz: 3.05, sunEl: 20, fog: [60, 1700], exposure: 1.0,
    cast: (t) => {
      const out: Act[] = [];
      out.push({ k: fz(t, [[21.6, "salary_rest_oh"], [22.15, "salary_rest_content"]]), x: 2.5, z: -8.2, y: 0.0, s: 1.0, roll: Math.sin(t * 2.4) * 0.015 });
      out.push({ k: "crowd_17", x: -2.6, z: -21, s: 0.95 }); out.push({ k: "crowd_21", x: 2.3, z: -36, s: 0.95, flip: true });
      return out;
    },
  }],
};
