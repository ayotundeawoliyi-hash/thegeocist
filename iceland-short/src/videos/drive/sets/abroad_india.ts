// INDIA postcard (golden hour): a busy bazaar street. Colourful 3-5 storey buildings with balconies, chajjas, window
// grilles, laundry, AC boxes and black rooftop water tanks; shops with painted signs, blade signs, awnings and marigold
// garlands; tangled overhead wires on concrete poles; yellow/black kerbs; bunting; auto-rickshaws and a painted
// HORN OK PLEASE truck keeping LEFT; a laughing rickshaw driver coming at the camera. Road along z, camera looks -z.
import * as THREE from "three";
import { SetModule, Ctx, fz, walk } from "../core";
import { Act } from "../cast";
import { B, Bs, cyl, std, stdMap, flat, panel, rep, Batch, rbox, ctex, sticker, channelTex, lit, plasterTex, paveTex, roadTex, dirtTex, tree, metal, rng, jit, pick, lumpy, TREE_COL } from "../kit";
import { rickshaw, decoTruck, makeCar, spinWheels } from "../cars_next";
import { V, cable, swag, bunting, signTex, burst, bx, LB, seatAct } from "./abroad_util";

const RW = 3.6;          // half road width (x)
const FP = 2.0;          // footpath width
const FX = RW + FP;      // building facade line
const SHOPS: [string, string, string, string][] = [
  ["SHARMA SWEETS", "PURE GHEE  •  SINCE 1972", "#d62828", "#fff3c4"], ["LAXMI CLOTH HOUSE", "SAREES  •  SUITS  •  DRESS", "#1d4fa3", "#ffe14d"],
  ["NEW RAJ MOBILE", "RECHARGE  •  REPAIR", "#f2c418", "#b3121a"], ["GANESH TEA STALL", "HOT CHAI  •  SNACKS", "#0f8a4a", "#ffffff"],
  ["KRISHNA HARDWARE", "PAINT  •  PIPES  •  TOOLS", "#7a1fa2", "#ffffff"], ["TheGeocist CHAI", "BEST CUTTING CHAI", "#ff6a13", "#ffffff"],
  ["MEHTA MEDICAL", "24 HOURS  •  CHEMIST", "#ffffff", "#0d7a3c"], ["ROYAL TAILORS", "SUITS STITCHED IN 1 DAY", "#111111", "#ffcc00"],
  ["DURGA JEWELLERS", "GOLD  •  SILVER", "#b3121a", "#ffd34d"], ["APNA DHABA", "VEG  •  NON-VEG", "#ffd400", "#c4161c"],
  ["SAI ELECTRICALS", "FANS  •  LIGHTS  •  WIRE", "#0b6fb8", "#ffffff"], ["GUPTA GENERAL STORE", "ALL ITEMS AVAILABLE", "#e94e77", "#ffffff"],
  ["BALAJI FOOTWEAR", "CHAPPALS  •  SHOES", "#2e9e44", "#fff7a8"], ["STAR PHOTO STUDIO", "PASSPORT PHOTO 10 MIN", "#1a1a1a", "#ff4fa3"],
];
const WALLS = ["#ef5d93", "#2fb6b0", "#f59e2a", "#a6cf3a", "#55a8e6", "#f4cf4c", "#a26ad1", "#ff7f5c", "#e8e1cf", "#3fc28a", "#f27fb0", "#ffb347"];
const BLADES: [string, string, string][] = [["HOTEL", "#c4161c", "#fff"], ["LODGE", "#1d4fa3", "#ffe14d"], ["CHAI", "#ff6a13", "#fff"], ["DOCTOR", "#ffffff", "#c4161c"], ["SWEETS", "#ffd400", "#c4161c"], ["XEROX", "#0f8a4a", "#fff"], ["TAILOR", "#7a1fa2", "#fff"], ["STD PCO", "#f2c418", "#1a1a1a"]];

const bladeTex = (t: string, bg: string, fg: string) => ctex("ab_blade" + t, 160, 512, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 160, 512); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, 144, 496);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; const n = t.length, step = 470 / n; g.font = `900 ${Math.min(96, step * 0.9)}px Inter, Arial, sans-serif`;
  for (let i = 0; i < n; i++) g.fillText(t[i], 80, 22 + step * (i + 0.5));
});
/** a painted goods wall inside a shop (shelves of colourful packets, cloth bolts, pots) */
const goodsTex = (seed: number) => ctex("ab_goods" + seed, 512, 384, (g, r) => {
  g.fillStyle = "#3a2618"; g.fillRect(0, 0, 512, 384);
  const pal = ["#e63946", "#f4a261", "#2a9d8f", "#e9c46a", "#ffffff", "#8338ec", "#ff006e", "#3a86ff", "#06d6a0", "#ffbe0b"];
  for (let row = 0; row < 4; row++) { const y = 20 + row * 92; g.fillStyle = "#6b4a2f"; g.fillRect(0, y + 78, 512, 10);
    for (let x = 6; x < 506;) { const w = 14 + r() * 36, h = 30 + r() * 46; g.fillStyle = pal[Math.floor(r() * pal.length)]; g.fillRect(x, y + 78 - h, w, h); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(x + 2, y + 78 - h + 2, w * 0.3, h - 4); x += w + 3; } }
  const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, "rgba(0,0,0,0.45)"); gr.addColorStop(1, "rgba(0,0,0,0.05)"); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
});
/** yellow / black painted kerb stripes (u along the kerb) */
const kerbTex = () => ctex("ab_inkerb", 256, 32, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#1d1d1f" : "#f2c418"; g.fillRect(i * 64, 0, 64, 32); } g.fillStyle = "rgba(90,70,40,0.25)"; g.fillRect(0, 24, 256, 8); });
const hornTex = () => ctex("ab_horn", 1024, 512, (g, r) => {
  g.fillStyle = "#f6d21c"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i++) { g.fillStyle = pick(r, ["#e8262d", "#1d8f3c", "#1d63c9", "#ff7a00", "#d8268f"]); g.beginPath(); g.arc(40 + (i % 13) * 79, i < 13 ? 36 : 476, 22, 0, 7); g.fill(); }
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#c4161c"; g.font = "900 150px Inter, Arial, sans-serif"; g.fillText("HORN", 512, 150);
  g.fillStyle = "#1d4fa3"; g.font = "900 120px Inter, Arial, sans-serif"; g.fillText("OK", 512, 268); g.fillStyle = "#127a3a"; g.font = "900 140px Inter, Arial, sans-serif"; g.fillText("PLEASE", 512, 390);
});

type Mover = { o: THREE.Object3D; x: number; z0: number; v: number; dir: 1 | -1 };

function build(root: THREE.Group) {
  const R = new THREE.Group(); root.add(R); const bt = new Batch(), wires = new Batch(), r = rng(77);
  const Z1 = 16, Z0 = -230;
  // ---------- ground: road, footpaths, kerbs, drains ----------
  flat(R, 400, 500, stdMap(rep(dirtTex("#c9a27a", "in"), 80, 100)), 0, -0.01, -100);
  const rt = roadTex("in_road", [[0.5, 0.012, "#efe6cf", 90, 150], [0.035, 0.01, "#e9dfc6", 0, 0], [0.965, 0.01, "#e9dfc6", 0, 0]], "#86817a");
  flat(R, RW * 2, Z1 - Z0, stdMap(rep(rt, 1, (Z1 - Z0) / 40), { roughness: 0.92 }), 0, 0.01, (Z1 + Z0) / 2);
  // dusty edge strips and patches
  for (let i = 0; i < 40; i++) flat(R, 0.8 + r() * 1.6, 1.5 + r() * 4, new THREE.MeshStandardMaterial({ color: "#b99a74", transparent: true, opacity: 0.35 + r() * 0.2, roughness: 1, depthWrite: false }), (r() < 0.5 ? -1 : 1) * (RW - 0.5 - r() * 0.6), 0.015, Z1 - r() * 140);
  const pave = stdMap(rep(paveTex("#c8b79c", 64, "in"), FP / 2, (Z1 - Z0) / 2), { roughness: 0.9 });
  const kerbM = stdMap(rep(kerbTex(), (Z1 - Z0) / 2, 1), { roughness: 0.7 });
  for (const s of [-1, 1]) {
    const fp = new THREE.Mesh(new THREE.BoxGeometry(FP, 0.2, Z1 - Z0), pave); fp.position.set(s * (RW + FP / 2), 0.1, (Z1 + Z0) / 2); fp.receiveShadow = true; fp.userData.noInk = true; R.add(fp);
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, Z1 - Z0), kerbM); kb.position.set(s * (RW + 0.06), 0.12, (Z1 + Z0) / 2); kb.receiveShadow = true; kb.userData.ink = 0.0016; R.add(kb);
    // kerb texture runs along z: rotate UVs by using a box whose long side is z: fine at this scale
    for (let z = Z1 - 2; z > -120; z -= 6 + r() * 5) bt.add(bx(0.5, 0.03, 0.9), std("#4a4a4c", 0.6), s * (RW + 0.45), 0.205, z);   // drain covers
  }
  { const slow = ctex("ab_slow", 256, 640, (g) => { g.clearRect(0, 0, 256, 640); g.fillStyle = "rgba(246,240,226,0.9)"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 190px Inter, Arial, sans-serif"; ["S", "L", "O", "W"].forEach((c, i) => g.fillText(c, 128, 90 + i * 150)); });
    const sm = flat(R, 1.5, 3.6, new THREE.MeshStandardMaterial({ map: slow, transparent: true, roughness: 0.8, depthWrite: false }), -1.8, 0.022, -8.5); sm.renderOrder = 1;
    const hump = ctex("ab_hump2", 64, 512, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#1d1d1f" : "#f2c418"; g.fillRect(0, i * 32, 64, 32); } g.fillStyle = "rgba(80,60,40,0.18)"; for (let i = 0; i < 300; i++) g.fillRect((i * 37) % 64, (i * 53) % 512, 3, 3); });
    const hg = new THREE.CylinderGeometry(0.55, 0.55, RW * 2, 18, 1, true, -0.5, 1.0); hg.rotateX(-Math.PI / 2); hg.rotateY(Math.PI / 2);
    const hm = new THREE.Mesh(hg, stdMap(rep(hump, 1, 3), { roughness: 0.7 })); hm.position.set(0, -0.47, -1.4); hm.userData.noInk = true; hm.receiveShadow = true; R.add(hm);
    const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 20), std("#4a4644", 0.6)); mh.position.set(0.9, 0.02, -5.5); mh.userData.noInk = true; R.add(mh);
    for (let i = 0; i < 90; i++) flat(R, 0.06, 0.06, std(pick(r, ["#ff8a00", "#ffc300", "#ff5f00", "#e8262d"]), 0.8), (r() - 0.5) * 6.8, 0.024, 1.5 - r() * 20, r() * 3);
    for (let i = 0; i < 8; i++) flat(R, 0.4 + r() * 0.5, 0.3 + r() * 0.4, new THREE.MeshStandardMaterial({ color: "#5a3b2c", transparent: true, opacity: 0.35, roughness: 0.6, depthWrite: false }), (r() - 0.5) * 6, 0.021, 1 - r() * 25, r() * 3); }
  // ---------- buildings ----------
  const plas = (c: string) => stdMap(plasterTex(c, "in"), { roughness: 0.88 });
  const glass = std("#2a3340", 0.35), dark = std("#24170f", 0.9), frameW = std("#f3eee2", 0.7), iron = std("#2b2b30", 0.5), tank = std("#1c1c1f", 0.5);
  const shutCols = ["#1f8a5b", "#2a63b8", "#b8322a", "#e0b21c", "#1aa3a3"].map((c) => std(c, 0.7));
  const cloth = ["#e63946", "#ffbe0b", "#3a86ff", "#ff006e", "#06d6a0", "#fb5607", "#ffffff", "#8338ec"].map((c) => std(c, 0.9));
  const mari = [std("#ff8a00", 0.8), std("#ffc300", 0.8), std("#ff5f00", 0.8)], bead = new THREE.IcosahedronGeometry(0.065, 0);
  const potM = std("#b5532d", 0.8), leafM = new THREE.MeshStandardMaterial({ color: "#3f9a2c", roughness: 0.95, vertexColors: true }), leafG = lumpy(0.28, 4, 2);
  let shopI = 0, bladeI = 0;
  const building = (side: number, zc: number, w: number, floors: number, col: string, detail: boolean) => {
    // local frame: facade at z=0 facing the street (+z local), x along the street
    const ry0 = side < 0 ? Math.PI / 2 : -Math.PI / 2, L = new LB(bt, side * FX, zc, ry0);
    const gh = 4.0, fh = 3.1, H = gh + floors * fh, D = 10, wall = plas(col), band = std(jit(r, col, 0.3, 8, 0.2), 0.8);
    const body = new THREE.Mesh(rbox(w, H, D, 0.05), wall); const bp = L.pt(0, H / 2, -D / 2); body.position.copy(bp); body.rotation.y = ry0; body.castShadow = body.receiveShadow = true; R.add(body);
    for (let i = 0; i < floors; i++) L.add(bx(w + 0.12, 0.2, 0.3), band, 0, gh + i * fh - 0.1, 0.1);
    L.add(bx(w + 0.12, 0.8, 0.22), band, 0, H + 0.4, 0); L.add(bx(0.22, 0.8, D), band, -w / 2, H + 0.4, -D / 2); L.add(bx(0.22, 0.8, D), band, w / 2, H + 0.4, -D / 2);
    // rooftop: water tanks, stair hut, dish, rods
    if (detail || r() < 0.6) { const tx = (r() - 0.5) * w * 0.5; const tk = new THREE.CylinderGeometry(0.55, 0.6, 1.2, 14); L.add(tk, tank, tx, H + 0.6 + 0.4, -2.5); L.add(new THREE.CylinderGeometry(0.2, 0.55, 0.25, 14), tank, tx, H + 1.85, -2.5);
      L.add(bx(2.2, 2.4, 2.4), wall, -tx * 0.6, H + 1.2, -6); for (let k = 0; k < 4; k++) L.add(bx(0.06, 1.2, 0.06), iron, -w / 2 + 0.4 + k * 0.3, H + 1.0, -0.3); }
    if (r() < 0.4) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 6, 0, Math.PI * 2, 0, 1.1), std("#e9e9ec", 0.5)); d.position.copy(L.pt(w * 0.3, H + 1.0, -1)); d.rotation.set(-0.9, ry0, 0); R.add(d); }
    // ---- ground floor shop ----
    const ow = w - 0.9, S = SHOPS[shopI++ % SHOPS.length];
    L.add(bx(ow, 2.6, 0.05), dark, 0, 1.5, 0.03);
    if (detail) { const gp = new THREE.Mesh(new THREE.PlaneGeometry(ow - 0.2, 2.2), stdMap(goodsTex(shopI % 5), { roughness: 0.9 })); gp.position.copy(L.pt(0, 1.45, 0.07)); gp.rotation.y = ry0; gp.userData.noInk = true; R.add(gp);
      L.add(bx(ow * 0.8, 0.95, 0.6), std(pick(r, ["#7a4a2a", "#3a5a8a", "#8a2a2a"]), 0.8), 0, 0.68, 0.45);
      for (let k = 0; k < 6; k++) L.add(bx(0.22 + r() * 0.2, 0.18 + r() * 0.25, 0.25), pick(r, cloth), -ow * 0.35 + k * ow * 0.14, 1.2 + 0.1, 0.45); }
    for (const sx of [-1, 1]) L.add(bx(0.4, gh - 0.3, 0.35), band, sx * (w / 2 - 0.2), (gh - 0.3) / 2 + 0.2, 0.1);
    L.add(new THREE.CylinderGeometry(0.17, 0.17, ow, 10), metal("#9a9ea6", 0.5), 0, 2.95, 0.18, 0, Math.PI / 2);  // rolled shutter
    L.add(bx(ow + 0.4, 0.05, 1.3), std(pick(r, ["#2f7fd1", "#d93a2f", "#e8a21a", "#1f9a5a", "#c9ccd2"]), 0.6), 0, 2.75, 0.68, 0, 0, 0.22);  // awning
    const sg = panel(R, ow + 0.2, 0.78, stdMap(signTex("in" + S[0], S[0], S[1], S[2], S[3], { border: S[3] }), { roughness: 0.6 }), 0, 0, 0, ry0); sg.position.copy(L.pt(0, 3.5, 0.33));
    L.add(bx(ow + 0.32, 0.88, 0.1), iron, 0, 3.5, 0.26);
    // marigold garlands swagged across the sign and down the pillars
    if (detail) { const n = 3; for (let k = 0; k < n; k++) { const a = L.pt(-ow / 2 + (k * ow) / n, 3.08, 0.42), b = L.pt(-ow / 2 + ((k + 1) * ow) / n, 3.08, 0.42);
        swag(a, b, 0.22, 12).forEach((p, j) => bt.add(bead, mari[(j + k) % 3], p.x, p.y, p.z)); }
      for (const sx of [-1, 1]) for (let j = 0; j < 14; j++) { const p = L.pt(sx * (ow / 2 + 0.05), 3.05 - j * 0.11, 0.4); bt.add(bead, mari[j % 3], p.x, p.y, p.z); } }
    // ---- upper floors ----
    const nW = Math.max(1, Math.floor(w / 2.3));
    for (let f = 0; f < floors; f++) {
      const y0 = gh + f * fh, balc = detail && r() < 0.55, shut = pick(r, shutCols);
      for (let k = 0; k < nW; k++) {
        const x = -w / 2 + (w / nW) * (k + 0.5), wy = y0 + 1.5;
        L.add(bx(1.0, 1.4, 0.06), glass, x, wy, 0.02);
        if (detail) { L.add(bx(1.16, 0.09, 0.12), frameW, x, wy + 0.74, 0.06); L.add(bx(1.16, 0.09, 0.14), frameW, x, wy - 0.74, 0.07); L.add(bx(0.09, 1.4, 0.12), frameW, x - 0.54, wy, 0.06); L.add(bx(0.09, 1.4, 0.12), frameW, x + 0.54, wy, 0.06);
          for (let b = 1; b < 5; b++) L.add(bx(0.03, 1.3, 0.03), iron, x - 0.5 + b * 0.2, wy, 0.12);
          L.add(bx(1.6, 0.07, 0.55), band, x, wy + 0.98, 0.27);   // chajja sunshade
          if (!balc) { L.add(bx(0.48, 1.36, 0.05), shut, x - 0.8, wy, 0.1, 0.5); L.add(bx(0.48, 1.36, 0.05), shut, x + 0.8, wy, 0.1, -0.5); } }
        else L.add(bx(1.4, 0.07, 0.4), band, x, wy + 0.95, 0.2);
        if (detail && r() < 0.3) { L.add(bx(0.8, 0.55, 0.32), std("#ecebe6", 0.5), x + 0.95, wy - 0.4, 0.2); L.add(bx(0.5, 0.42, 0.02), iron, x + 0.95, wy - 0.4, 0.37); }
      }
      if (balc) {
        const bw = w * (0.55 + r() * 0.35), bxp = (r() - 0.5) * (w - bw);
        L.add(bx(bw, 0.16, 1.1), band, bxp, y0 + 0.08, 0.55);
        L.add(bx(bw, 0.07, 0.07), iron, bxp, y0 + 1.05, 1.07);
        for (let b = 0; b <= Math.floor(bw / 0.14); b++) L.add(bx(0.03, 0.9, 0.03), iron, bxp - bw / 2 + b * 0.14, y0 + 0.6, 1.07);
        for (const sx of [-1, 1]) L.add(bx(0.07, 0.9, 1.1), iron, bxp + sx * bw / 2, y0 + 0.6, 0.55);
        // laundry on a line + pots
        const nl = 2 + Math.floor(r() * 3); for (let k = 0; k < nl; k++) L.add(bx(0.42 + r() * 0.2, 0.6 + r() * 0.3, 0.02), pick(r, cloth), bxp - bw / 2 + 0.4 + k * (bw - 0.6) / nl, y0 + 0.75, 1.12);
        for (let k = 0; k < 2; k++) { const px = bxp - bw / 2 + 0.3 + k * (bw - 0.6); L.add(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 10), potM, px, y0 + 0.3, 0.75); L.add(leafG, leafM, px, y0 + 0.62, 0.75); }
      }
    }
    // blade sign facing the camera (+z world) on some buildings
    if (detail && r() < 0.6) { const Bd = BLADES[bladeI++ % BLADES.length], m = stdMap(bladeTex(...Bd), { roughness: 0.6 }); const p = L.pt(side < 0 ? w * 0.3 : -w * 0.3, gh + 1.6 + r() * 2.2, 0.85);
      for (const ry of [0, Math.PI]) { const o = panel(R, 0.62, 2.0, m, p.x, p.y, p.z + (ry ? -0.04 : 0.04), ry); o.castShadow = true; } B(R, 0.7, 2.1, 0.06, std("#2b2b30"), p.x, p.y, p.z);
      B(R, 0.05, 0.05, 0.8, iron, p.x, p.y + 0.9, p.z, 0.01); }
    return H;
  };
  for (const side of [-1, 1]) {
    let z = Z1 + 2;
    while (z > Z0 + 20) {
      const w = 4.6 + r() * 3.4, near = z > -95, fl = 2 + Math.floor(r() * 3);
      building(side, z - w / 2, w, fl, WALLS[Math.floor(r() * WALLS.length)], near);
      z -= w + (r() < 0.15 ? 0.6 : 0);
    }
  }
  // the channel banner across the street + bunting
  const ban = panel(R, 6.2, 1.25, stdMap(channelTex("#ff6a13", "#ffffff", "MAIN BAZAAR ROAD"), { roughness: 0.8, side: THREE.DoubleSide }), 0, 7.6, -46);
  ban.castShadow = true; for (const s of [-1, 1]) wires.add(cable(V(s * 3.1, 8.2, -46), V(s * FX, 8.6, -46), 0.05, 0.012), iron, 0, 0, 0);
  const bcols = ["#ff6a13", "#ffffff", "#138808", "#ff3d8b", "#1d63c9", "#ffd400"];
  for (const z of [-8, -27, -64, -88]) bunting(R, V(-FX, 7.2 + r(), z), V(FX, 7.0 + r(), z - 3), 0.7, bcols, 0.3);
  for (const z of [-17, -38]) bunting(R, V(-FX, 6.3, z), V(FX, 6.6, z + 4), 0.5, bcols.slice().reverse(), 0.28);
  // ---------- poles + tangled wires ----------
  const poleM = std("#b9b3a6", 0.85), insM = std("#e8e2d8", 0.5), trM = std("#8f969c", 0.5), wireM = std("#1a1a1d", 0.7);
  const poles: { s: number; z: number; top: number }[] = [];
  for (const s of [-1, 1]) for (let z = 9 - (s > 0 ? 5 : 0); z > -150; z -= 12) { const x = s * (RW + 0.35), top = 8.4 + r() * 0.6; poles.push({ s, z, top });
    bt.add(new THREE.CylinderGeometry(0.09, 0.15, top, 8), poleM, x, top / 2, z);
    for (const y of [top - 0.25, top - 0.95]) { bt.add(bx(0.1, 0.1, 1.5), poleM, x, y, z); bt.add(bx(1.6, 0.1, 0.1), poleM, x, y, z); for (const d of [-0.65, -0.3, 0.3, 0.65]) { bt.add(new THREE.CylinderGeometry(0.035, 0.05, 0.14, 6), insM, x + d, y + 0.11, z); bt.add(new THREE.CylinderGeometry(0.035, 0.05, 0.14, 6), insM, x, y + 0.11, z + d); } }
    if (Math.abs(z) % 36 < 12) { bt.add(new THREE.CylinderGeometry(0.32, 0.32, 0.9, 12), trM, x - s * 0.45, 5.6, z); bt.add(bx(0.7, 0.08, 0.7), trM, x - s * 0.45, 5.1, z); }
    for (let k = 0; k < 3; k++) bt.add(bx(0.35, 0.45, 0.2), pick(r, [std("#9aa0a8", 0.6), std("#5b6470", 0.6), std("#d8d2c4", 0.6)]), x, 3.2 + k * 0.6, z + s * 0.12);   // junction boxes
    if (r() < 0.6) bt.add(bx(0.5, 0.7, 0.02), std(pick(r, ["#ffd400", "#e63946", "#3a86ff", "#ffffff"]), 0.7), x - s * 0.13, 2.4, z, 0, 0, 0);   // pasted posters
  }
  for (const s of [-1, 1]) { const ps = poles.filter((p) => p.s === s);
    for (let i = 0; i + 1 < ps.length; i++) { const a = ps[i], b = ps[i + 1], x = s * (RW + 0.35);
      for (let k = 0; k < 7; k++) { const ya = a.top - 0.15 - k * 0.32 - r() * 0.2, yb = b.top - 0.15 - k * 0.32 - r() * 0.2, dx = (r() - 0.5) * 1.3;
        wires.add(cable(V(x + dx, ya, a.z), V(x + dx * 0.7, yb, b.z), 0.25 + r() * 0.9, 0.012 + r() * 0.012), wireM, 0, 0, 0); }
      for (let k = 0; k < 4; k++) { const fy = 4.5 + r() * 5, fz = a.z - r() * 12; wires.add(cable(V(x, a.top - 0.5 - r(), a.z), V(s * FX, fy, fz), 0.2 + r() * 0.6, 0.011), wireM, 0, 0, 0); }
      for (let k = 0; k < 4; k++) { const ya = a.top - 0.5 - r() * 1.5; wires.add(cable(V(x + (r() - 0.5) * 0.4, ya, a.z + 0.1), V(x + (r() - 0.5) * 0.6, ya - r() * 0.6, a.z - 0.6 - r() * 2), 0.6 + r() * 1.2, 0.013), wireM, 0, 0, 0); }   // dangling loops
      const coil = new THREE.TorusGeometry(0.35 + r() * 0.2, 0.025, 4, 18); wires.add(coil, wireM, x, a.top - 2.2, a.z, r() * 3, 0.3, 0.2);
    } }
  // across the street, between facing poles and diagonally
  const L1 = poles.filter((p) => p.s < 0), R1 = poles.filter((p) => p.s > 0);
  for (let i = 0; i < Math.min(L1.length, R1.length); i++) for (let k = 0; k < 4; k++) { const a = L1[i], b = R1[i + (k % 2)] ?? R1[i];
    wires.add(cable(V(-(RW + 0.35), a.top - 0.3 - k * 0.35, a.z), V(RW + 0.35, b.top - 0.3 - k * 0.3, b.z), 0.5 + r() * 0.8, 0.012), wireM, 0, 0, 0); }
  wires.flush(R, false);
  // sticker on the near right pole + a pasted channel poster
  sticker(R, 0.5, RW + 0.35, 1.65, 4.15 - 12 + 0.16);
  sticker(R, 0.5, -(RW + 0.35) + 0.16, 1.6, -3, Math.PI / 2);
  // street-end silhouettes (temple dome / tower) in the haze
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std("#f1e6d2", 0.8)); dome.position.set(-8, 22, -260); dome.scale.y = 1.25; R.add(dome);
  Bs(R, 16, 22, 14, std("#e9d7bd", 0.85), -8, 0, -262); cyl(R, 0.2, 0.6, 5, std("#e0b040", 0.4), -8, 31, -260);
  for (const s of [-1, 1]) { Bs(R, 3, 30, 3, std("#ecdcc4", 0.85), -8 + s * 9, 0, -258); const m = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std("#f1e6d2", 0.8)); m.position.set(-8 + s * 9, 30, -258); R.add(m); }
  for (let i = 0; i < 6; i++) tree(R, "banyan", (i % 2 ? 1 : -1) * (14 + r() * 12), -150 - i * 22, 2.2, 40 + i);
  bt.flush(R);
  // ---------- vehicles ----------
  const movers: Mover[] = [];
  const hero = rickshaw({ color: "#1f9b4a", color2: "#f5c518" }); R.add(hero); hero.rotation.y = -Math.PI / 2;
  const truck = decoTruck({ color: "#e0562a", color2: "#2a8fd0" }); R.add(truck); truck.rotation.y = Math.PI / 2;
  const hornP = panel(R, 2.1, 1.05, stdMap(hornTex(), { roughness: 0.6 }), 0, 0, 0); hornP.visible = false;   // fallback HORN OK PLEASE board (used only if the truck has none)
  const addCar = (o: THREE.Object3D, x: number, z0: number, v: number, dir: 1 | -1) => { o.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2; R.add(o); movers.push({ o, x, z0, v, dir }); return o; };
  addCar(rickshaw({ color: "#1f9b4a", color2: "#f5c518" }), -1.8, -34, 5, -1);
  addCar(rickshaw({ color: "#1d1d1d", color2: "#f5c518" }), 1.8, -46, 6, 1);
  addCar(makeCar("cab", { color: "#1c1c1c", color2: "#f5c518", plateStyle: "in", rhd: true, plate: "MH 01 4417", lite: true }), -1.8, -62, 6, -1);
  addCar(rickshaw({ color: "#1f9b4a", color2: "#f5c518" }), 1.8, -80, 7, 1);
  addCar(makeCar("hatch", { color: "#e8e8ea", plateStyle: "in", rhd: true, plate: "DL 3C 2290", lite: true }), -1.8, -96, 6, -1);
  const park = (o: THREE.Object3D, x: number, z: number, ry: number) => { o.position.set(x, 0, z); o.rotation.y = ry; R.add(o); return o; };
  park(rickshaw({ color: "#1f9b4a", color2: "#f5c518" }), -RW + 0.8, -22, Math.PI / 2 + 0.12);
  park(rickshaw({ color: "#f5c518", color2: "#1f9b4a" }), RW - 0.8, -30, -Math.PI / 2 - 0.1);
  park(makeCar("hatch", { color: "#c8102e", plateStyle: "in", rhd: true, plate: "UP 32 7781", lite: true }), -RW + 1.0, -54, Math.PI / 2);
  // a cow resting by the right kerb (simple toy cow)
  const cow = new THREE.Group(); cow.position.set(RW - 0.9, 0, -24); cow.rotation.y = 2.2; R.add(cow);
  const cw = std("#f4f1ea", 0.8), ch = std("#3a2c22", 0.8);
  B(cow, 1.5, 0.75, 0.75, cw, 0, 0.95, 0, 0.3); B(cow, 0.45, 0.32, 0.5, cw, 0.25, 1.38, 0, 0.15); B(cow, 0.55, 0.42, 0.38, cw, 0.92, 1.2, 0, 0.14); B(cow, 0.2, 0.2, 0.32, std("#e9a2a2", 0.7), 1.22, 1.12, 0, 0.08);
  for (const [lx, lz] of [[0.55, 0.22], [0.55, -0.22], [-0.55, 0.22], [-0.55, -0.22]]) B(cow, 0.14, 0.62, 0.14, cw, lx, 0.31, lz, 0.05);
  for (const s of [-1, 1]) { const h = cyl(cow, 0.02, 0.05, 0.3, ch, 0.85, 1.5, s * 0.15, 8); h.rotation.x = s * 0.5; }
  const tail = cyl(cow, 0.03, 0.03, 0.7, cw, -0.76, 0.75, 0, 6); tail.rotation.z = 0.2;
  const garl = new Batch(); swag(V(0.7, 1.15, -0.25), V(0.7, 1.15, 0.25), 0.15, 9).forEach((p, j) => garl.add(bead, mari[j % 3], p.x, p.y, p.z)); garl.flush(cow);
  // ---------- update ----------
  const update = ({ t }: Ctx) => {
    const T = t - 20.9;
    const hz = -11.5 + T * 9.5; hero.position.set(1.75, 0, hz); spinWheels(hero, T * 9.5);
    const tz = -15 - T * 6; truck.position.set(-1.8, 0, tz); spinWheels(truck, T * 6);
    if (truck.userData.kind === "box") { hornP.visible = true; hornP.position.set(-1.8, 1.65, tz + 3.32); hornP.rotation.y = 0; }
    for (const m of movers) { const z = m.z0 + m.dir * m.v * T; m.o.position.set(m.x, 0, z); spinWheels(m.o, m.v * T); }
  };
  return { root: R, update, hero };
}

let HERO: THREE.Object3D | null = null;
const CROWD = ["crowd_00", "crowd_03", "crowd_05", "crowd_07", "crowd_09", "crowd_11", "crowd_13", "crowd_14", "crowd_16", "crowd_18", "crowd_20", "crowd_22", "crowd_01", "crowd_06", "crowd_10", "crowd_15", "crowd_19", "crowd_23"];
export const INDIA: SetModule = {
  name: "abroad-india",
  build: (root) => { const b = build(root); HERO = b.hero; return { root: b.root, update: b.update }; },
  shots: [{
    key: "india", a: 20.9, tod: "golden",
    cam: burst(20.9, 0.7, [-0.8, 3.1, 6.2], [0.15, 1.0, 2.3], [1.0, 2.6, -16], [1.35, 1.2, -14], 55, 50, 0.08, 0.045),
    dof: 0.8, focus: (t) => [1.75, 1.5, -11.5 + (t - 20.9) * 9.5 + 0.6], shadowR: 30, sunAz: 3.12, sunEl: 34, fog: [25, 330],
    cast: (t) => {
      const T = t - 20.9, out: Act[] = [];
      const d = seatAct(HERO, fz(t, [[20.9, "rickshaw_drive_big_laugh"]]), 0.68); if (d) out.push(d);
      // footpath crowds (both sides), shoppers at counters, people crossing far away
      for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, z = -3 - i * 3.6 - (i % 3) * 1.1, x = s * (RW + 0.7 + ((i * 7) % 5) * 0.28);
        const moving = i % 3 === 0; const dz = moving ? (i % 2 ? 1.1 : -1.1) * T : 0;
        out.push({ k: CROWD[i % CROWD.length], x, z: z + dz, y: 0.2, s: 0.92 + ((i * 3) % 4) * 0.03, hop: moving ? walk(t + i) : 0, roll: Math.sin(t * 3 + i) * 0.02, flip: i % 4 === 1 }); }
      out.push({ k: "crowd_02", x: -1.2 + T * 1.2, z: -34, s: 0.92, hop: walk(t, 1) });
      out.push({ k: "crowd_08", x: 0.4 - T * 1.0, z: -41, s: 0.9, hop: walk(t + 0.3, 1), flip: true });
      out.push({ k: "crowd_12", x: 2.6, z: -27, s: 0.9 });
      return out;
    },
  }],
};
