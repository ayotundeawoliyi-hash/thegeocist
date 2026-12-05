// The street under the Canal Road flyover (Causeway Bay style), all in cel-shaded toon pieces with ink outlines.
// Axes: the street + flyover run along x. Pavement under the deck z -12..4.5, road z 4.7..16.3 (tram tracks at z 11 / 14),
// far pavement to z 20.5 where the front row of towers stands (facing -z); a back row of towers at z -20 (facing +z).
// The granny stalls sit in a row at z = -2 facing +z, under the deck, in front of the piers (pier line z = -4.5).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { B, Bs, cyl, panel, toon, ttoon, lit, litMap, mesh, rbox, neonTex, facadeTex, shopTex, streetSign, banner, card, subTex, paveTex, tactileTex, asphaltTex, concreteTex,
  tigerTex, puffTex, skylineTex, certTex, sealTex, noteTex, ctex, rng, CJK, LAT, fit, drawDoll } from "./tl";

export const STALLS = [-12.4, -7.8, -3.2, 3.0, 7.6, 12.2];
export const MAIN = { x: 3.0, z: -2.0 };
export type Street = {
  root: THREE.Group; neon: { m: THREE.MeshBasicMaterial; k: number; key: string }[]; facades: THREE.MeshToonMaterial[]; lamps: THREE.MeshBasicMaterial[];
  tram: THREE.Group; tram2: THREE.Group; taxis: THREE.Group[]; minibus: THREE.Group; smoke: THREE.Sprite[]; flames: THREE.Mesh[]; tips: THREE.Mesh[];
  title: THREE.Group; titleMats: THREE.MeshBasicMaterial[]; pigeons: THREE.Sprite[]; ring: THREE.Mesh; dust: THREE.Sprite[];
  slipper: THREE.Group; doll: THREE.Mesh; dollTex: THREE.CanvasTexture; dollG: CanvasRenderingContext2D; pen: THREE.Group; note: THREE.Mesh; notes: THREE.Mesh[];
  cert: THREE.Group; stamp: THREE.Group; seal: THREE.Mesh; lantern: THREE.Group; pts: THREE.PointLight[]; skyline: THREE.Mesh; skyMats: THREE.MeshBasicMaterial[];
  coins: THREE.Mesh[]; cashFan: THREE.Group;
};

/** static batching: many small parts of one material become one mesh (keeps draw calls low) */
class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0, rz = 0, rx = 0) {
    const c = g.clone(); c.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    for (const k of Object.keys(c.attributes)) if (!["position", "normal", "uv"].includes(k)) c.deleteAttribute(k);
    const l = this.parts.get(m) ?? []; l.push(c.index ? c.toNonIndexed() : c); this.parts.set(m, l);
  }
  flush(p: THREE.Object3D, ink = true) { for (const [m, l] of this.parts) { const g = mergeGeometries(l, false); if (!g) continue; const o = mesh(g, m, 0, 0, 0, p); o.userData.noInk = !ink; } this.parts.clear(); }
}

const pigeonTex = (up: boolean) => ctex("hk_pigeon" + (up ? "u" : "d"), 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128); g.strokeStyle = "#15121a"; g.lineWidth = 4; g.lineJoin = "round";
  g.fillStyle = "#8a93a6"; g.beginPath(); g.ellipse(64, 74, 30, 18, -0.15, 0, 6.3); g.fill(); g.stroke();
  g.beginPath(); g.arc(92, 58, 12, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = "#6fae8a"; g.fillRect(84, 66, 12, 6);
  g.fillStyle = "#f2a23a"; g.beginPath(); g.moveTo(103, 58); g.lineTo(112, 61); g.lineTo(103, 63); g.fill(); g.fillStyle = "#15121a"; g.beginPath(); g.arc(95, 55, 2.5, 0, 6.3); g.fill();
  g.fillStyle = "#6f788a"; g.beginPath(); if (up) { g.moveTo(52, 66); g.lineTo(30, 14); g.lineTo(72, 60); } else { g.moveTo(48, 70); g.lineTo(20, 102); g.lineTo(76, 76); } g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(36, 78); g.lineTo(12, 86); g.lineTo(38, 70); g.fill(); g.stroke();
});
export const PIGEON = { up: () => pigeonTex(true), down: () => pigeonTex(false) };

export function buildStreet(root: THREE.Group): Street {
  const R = new THREE.Group(); R.name = "street"; root.add(R);
  const r = rng(77), neon: Street["neon"] = [], facades: THREE.MeshToonMaterial[] = [], lamps: THREE.MeshBasicMaterial[] = [];
  const bt = new Batch();
  const tex = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
  const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; o.userData.noInk = true; R.add(o); return o; };
  const neonMat = (t: THREE.Texture, k: number, key: string) => { const m = litMap(t, k); neon.push({ m, k, key }); return m; };

  // ---------- ground ----------
  flat(160, 17, ttoon(tex(paveTex(), 80, 8.5)), 0, 0.012, -3.75);
  flat(160, 4.2, ttoon(tex(paveTex(), 80, 2.1)), 0, 0.012, 18.4);
  flat(160, 11.6, ttoon(tex(asphaltTex(), 40, 3)), 0, 0, 10.5);
  flat(160, 0.55, ttoon(tex(tactileTex(), 300, 1)), 0, 0.016, 4.0);
  flat(160, 0.55, ttoon(tex(tactileTex(), 300, 1)), 0, 0.016, 16.9);
  flat(160, 8, ttoon(tex(asphaltTex(), 40, 2)), 0, 0, -16); // back lane
  for (const z of [4.6, 16.4]) B(R, 160, 0.16, 0.26, "#c9c5bc", 0, 0.06, z, 0.03);
  B(R, 160, 0.16, 0.26, "#c9c5bc", 0, 0.06, -12.1, 0.03);
  // lane paint, tram rails, crossing, road words
  const white = toon("#f4f2ea"), yel = toon("#f2c230"), rail = toon("#8c8f98");
  for (let x = -78; x < 78; x += 6) bt.add(new THREE.BoxGeometry(3, 0.01, 0.14), white, x, 0.006, 8.6);
  bt.add(new THREE.BoxGeometry(160, 0.01, 0.12), yel, 0, 0.006, 5.0); bt.add(new THREE.BoxGeometry(160, 0.01, 0.12), yel, 0, 0.006, 5.2);
  for (const z0 of [11.0, 14.0]) { for (const dz of [-0.535, 0.535]) bt.add(new THREE.BoxGeometry(160, 0.03, 0.09), rail, 0, 0.012, z0 + dz); bt.add(new THREE.BoxGeometry(160, 0.008, 1.5), toon("#5c5d66"), 0, 0.004, z0); }
  for (let i = 0; i < 9; i++) bt.add(new THREE.BoxGeometry(0.55, 0.012, 11.4), white, -24 + i * 1.1, 0.008, 10.5);
  bt.flush(R, false);
  const word = (t: string, x: number, z: number, w: number, d: number, px: number, fam: string) => { const tx = ctex("rw_" + t, 512, 256, (g) => { g.clearRect(0, 0, 512, 256); g.fillStyle = "#f4f2ea"; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.scale(1, 1.5); fit(g, t, 256, 85, px, 480, fam, "900"); g.restore(); });
    const m = new THREE.MeshToonMaterial({ map: tx, transparent: true }); const o = flat(w, d, m, x, 0.01, z); o.rotation.z = Math.PI / 2; return o; };
  word("慢", 9, 6.7, 2.2, 1.6, 200, CJK); word("SLOW", 11.4, 6.7, 2.2, 1.6, 150, LAT); word("望右 LOOK RIGHT →", -24.2, 5.6, 1.0, 4.6, 70, CJK);

  // ---------- towers (front row faces -z at z 20.5; back row faces +z at z -20) ----------
  const WALLS = ["#e8dcc4", "#c9d8d0", "#e6c4b4", "#cdd6e4", "#efe6a8", "#d9d2c6", "#b9c9b0", "#f0d0c0"];
  const styles = WALLS.map((w, i) => facadeTex("s" + i, w, 16, 5, 100 + i));
  const SHOPS: [string, string, string][] = [["茶餐廳", "CAFE", "#c4161c"], ["金行", "GOLD", "#b8862a"], ["大藥房", "PHARMACY", "#1f8a50"], ["找換店", "MONEY EXCH", "#2f5fb0"], ["鞋城", "SHOE CITY", "#d8262d"],
    ["燒臘", "BBQ", "#a8321c"], ["眼鏡", "OPTICAL", "#2a8aa8"], ["士多", "STORE", "#e07a1e"], ["涼茶", "HERBAL TEA", "#2c5d4a"], ["電器", "ELECTRIC", "#5a3fa8"], ["冰室", "ICE CAFE", "#2fa3a0"], ["地產", "PROPERTY", "#d8572d"]];
  const NEONS: [string, string, string][] = [["茶餐廳", "#ff3b4e", ""], ["金行", "#ffd34a", "GOLD"], ["押", "#ff4040", ""], ["大藥房", "#3dff8a", ""], ["找換店", "#4ad8ff", "EXCHANGE"], ["麻雀館", "#ff5ad8", ""],
    ["海鮮酒家", "#5a9cff", ""], ["鞋城", "#ff8a2a", "SHOES"], ["眼鏡", "#3ff0ff", ""], ["時裝", "#ff4fa8", ""], ["雲吞麵", "#ffe14a", ""], ["酒店", "#b46aff", "HOTEL"], ["涼茶", "#64ff64", ""], ["燒臘", "#ff6a3a", ""], ["冰室", "#57d6ff", ""], ["理髮", "#ff7ad0", ""]];
  let ni = 0, si = 0;
  const tower = (x: number, w: number, h: number, front: boolean, k: number) => {
    const st = styles[k % styles.length], d = 14, z = front ? 20.5 + d / 2 : -20 - d / 2;
    const m = ttoon(tex(st.day, w / 13, h / 48), { emissiveMap: tex(st.night, w / 13, h / 48), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0 }); facades.push(m);
    const top = toon(["#8a8f98", "#a8a49a", "#7a828c"][k % 3]);
    const o = mesh(new THREE.BoxGeometry(w, h, d), [m, m, top, top, m, m], x, h / 2, z, R); o.userData.ink = 0.0028;
    // roof clutter: water tanks, antenna, billboard frame
    Bs(R, w * 0.3, 2.2, 3, "#9aa2ac", x - w * 0.2, h, z, 0.1); cyl(R, 0.05, 0.05, 6, "#555", x + w * 0.3, h + 3, z);
    const fz = front ? 20.5 : -20, s = front ? -1 : 1;
    // shopfront + awning + signboard
    const sh = SHOPS[si++ % SHOPS.length], sm = ttoon(shopTex(sh[0] + si, sh[0], sh[1], sh[2], si * 7), { emissive: new THREE.Color(0.6, 0.55, 0.45), emissiveIntensity: 0 });
    sm.userData.shop = true; facades.push(sm);
    panel(R, w - 0.6, 4.2, sm, x, 2.1, fz + s * 0.02, front ? Math.PI : 0);
    B(R, w - 0.4, 0.18, 1.4, toon(["#2f5fb0", "#c4161c", "#1f8a50", "#e8e2d0"][k % 4]), x, 4.55, fz + s * 0.7, 0.04);
    // vertical neon signs sticking out over the street
    { const HS: [string, string, string][] = [["金滿樓酒家", "GOLDEN RESTAURANT", "#ffd34a"], ["新興大藥房", "PHARMACY", "#3dff8a"], ["永利找換", "MONEY EXCHANGE", "#4ad8ff"], ["鴻運麻雀", "MAHJONG", "#ff5ad8"], ["大快活", "FAST FOOD", "#ff6a3a"], ["鞋城", "SHOE CITY", "#ff8a2a"], ["金都眼鏡", "OPTICAL", "#3ff0ff"], ["雲吞麵家", "WONTON NOODLES", "#ffe14a"]];
      const [zh, en, col] = HS[(k * 3 + (front ? 0 : 5)) % HS.length], hm = neonMat(neonTex("h" + zh, zh, col, false, en), 1.0, zh), dk = toon("#1a1622"), fi = front ? 5 : 4;
      const mats: THREE.Material[] = [dk, dk, dk, dk, dk, dk]; mats[fi] = hm; const hb = mesh(new THREE.BoxGeometry(Math.min(w - 1.2, 8), 1.6, 0.25), mats, x, 5.6, fz + s * 0.2, R); hb.userData.ink = 0.0026; }
    const nn = w > 11 ? 3 : 2;
    for (let j = 0; j < nn; j++) { const [txt, col, sub] = NEONS[ni++ % NEONS.length], len = txt.length, sh2 = Math.max(2.2, len * 1.25 + (sub ? 0.6 : 0)), sw = 1.25, y0 = 6.8 + (k * 3 + j * 5) % 8;
      const sx = x - w * 0.36 + (j + 0.5) * (w * 0.72 / nn), sz = fz + s * (0.3 + sw * 0.5 + 0.6), nm = neonMat(neonTex(txt, txt, col, true, sub), 1.0, txt), dark = toon("#1a1622");
      const sgn = mesh(new THREE.BoxGeometry(0.3, sh2, sw + 1.2), [nm, nm, dark, dark, dark, dark], sx, y0 + sh2 / 2, sz, R); sgn.userData.noInk = false; sgn.userData.ink = 0.0026;
      for (const dy of [0.3, sh2 - 0.3]) B(R, 0.08, 0.08, 1.4, "#3a3a44", sx, y0 + dy, fz + s * 0.7, 0.02); }
    // window AC boxes + cages (3D, lower floors near the street)
    if (front || Math.abs(x) < 30) for (let f = 2; f < 6; f++) for (let c = 0; c < Math.floor(w / 2.6); c++) { if (r() > 0.32) continue;
      const ax = x - w / 2 + 1.3 + c * 2.6 + (r() - 0.5) * 0.6, ay = f * 3 + 0.6; Bs(R, 0.8, 0.5, 0.45, "#dfe2e6", ax, ay, fz + s * 0.25, 0.04); }
  };
  for (const front of [true, false]) { let x = -80, k = front ? 0 : 3; while (x < 80) { const w = 9 + r() * 7, h = 30 + r() * 38; tower(x + w / 2, w, h, front, k++); x += w + 0.2; } }

  // ---------- bamboo scaffolding on one tower (front row) ----------
  { const bam = toon("#c9a46a"), pts: THREE.BufferGeometry[] = []; const x0 = -18, x1 = -6, zf = 20.0;
    for (let x = x0; x <= x1; x += 1.0) { const g = new THREE.CylinderGeometry(0.035, 0.035, 22, 5); g.translate(x, 11 + 4.6, zf); pts.push(g); }
    for (let y = 5; y <= 27; y += 1.2) { const g = new THREE.CylinderGeometry(0.03, 0.03, x1 - x0, 5); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, y, zf - 0.05); pts.push(g); }
    for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(0.03, 0.03, 9, 5); g.rotateZ(0.9); g.translate(x0 + 2 + i * 2, 12 + (i % 2) * 6, zf - 0.08); pts.push(g); }
    const m = mesh(mergeGeometries(pts.map((g) => g.toNonIndexed()))!, bam, 0, 0, 0, R); m.userData.noInk = true;
    const net = new THREE.MeshToonMaterial({ color: "#2fa36a", transparent: true, opacity: 0.55, side: THREE.DoubleSide }); panel(R, 12, 9, net, -12, 20, 19.92, Math.PI); }

  // ---------- the flyover ----------
  const conc = ttoon(tex(concreteTex("deck", "#b9b4aa"), 20, 2)), concD = ttoon(tex(concreteTex("deckd", "#9d988f"), 30, 1)), pierM = ttoon(tex(concreteTex("pier", "#c2bdb2"), 1, 3));
  B(R, 170, 1.0, 14, conc, 0, 7.5, -4, 0.08);
  for (const z of [-9.6, -6.8, -4, -1.2, 1.6]) B(R, 170, 0.9, 0.6, concD, 0, 6.55, z, 0.06);
  for (const z of [3.05, -11.05]) { B(R, 170, 1.05, 0.34, "#cfcabd", 0, 8.5, z, 0.06); for (let x = -84; x < 84; x += 2.4) bt.add(new THREE.BoxGeometry(0.08, 0.6, 0.08), toon("#5c6a72"), x, 9.3, z); bt.add(new THREE.BoxGeometry(170, 0.08, 0.1), toon("#5c6a72"), 0, 9.6, z); }
  for (let x = -75; x < 80; x += 25) { cyl(R, 0.09, 0.12, 8, "#5c6a72", x, 12.5, 2.9); B(R, 2.2, 0.12, 0.2, "#5c6a72", x - 1, 16.4, 2.9, 0.04); const lm = lit("#ffb050", 2.2); lamps.push(lm); mesh(rbox(0.7, 0.18, 0.36), lm, x - 1.9, 16.3, 2.9, R).userData.noInk = true; }
  for (const x of [-45, -22.5, 0, 22.5, 45]) { B(R, 2.0, 5.3, 1.7, pierM, x, 2.65, -4.5, 0.14); B(R, 2.6, 0.9, 13.6, conc, x, 5.65, -4, 0.1); }
  // the flyover's name plates + the under-deck sodium lamps + cable trays + pipes
  const fly = ttoon(streetSign("fly", "堅拿道天橋", "CANAL ROAD FLYOVER")); panel(R, 2.4, 0.94, fly, 0, 5.65, 2.81);
  for (let x = -60; x <= 60; x += 6) for (const z of [-6.8, -1.2]) { const lm = lit(z > -3 ? "#ffb25a" : "#e8f4ff", 2.4); lamps.push(lm); mesh(rbox(0.55, 0.14, 0.26), lm, x + (z > -3 ? 3 : 0), 6.03, z, R).userData.noInk = true; B(R, 0.62, 0.08, 0.3, "#5c5c66", x + (z > -3 ? 3 : 0), 6.12, z, 0.02); }
  B(R, 170, 0.16, 0.5, "#6c7a84", 0, 6.95, -8.2, 0.03); cyl(R, 0.12, 0.12, 170, "#4f7a6a", 0, 6.8, -3, 10).rotation.z = Math.PI / 2;
  // street signs on the kerb + posts
  const ss = ttoon(streetSign("cr", "堅拿道西", "CANAL ROAD WEST")); cyl(R, 0.05, 0.05, 2.9, "#5c6a72", -14, 1.45, 4.2); panel(R, 1.5, 0.58, ss, -14, 2.7, 4.27); panel(R, 1.5, 0.58, ss, -14, 2.7, 4.13, Math.PI);
  const ss2 = ttoon(streetSign("cb", "銅鑼灣", "CAUSEWAY BAY")); cyl(R, 0.05, 0.05, 2.9, "#5c6a72", 18, 1.45, 4.2); panel(R, 1.5, 0.58, ss2, 18, 2.7, 4.27);

  // ---------- pedestrian railings (the HK grey railing), street lamps, traffic lights, bins, hydrant ----------
  const railM = toon("#a9b0b6");
  for (const [z, x0, x1] of [[4.35, -70, -25.5], [4.35, -22.5, 70], [16.65, -70, -25.5], [16.65, -22.5, 70]] as [number, number, number][]) {
    for (let x = x0; x <= x1; x += 1.6) bt.add(new THREE.BoxGeometry(0.07, 1.05, 0.07), railM, x, 0.52, z);
    for (const y of [1.02, 0.62, 0.22]) bt.add(new THREE.BoxGeometry(x1 - x0, 0.06, 0.05), railM, (x0 + x1) / 2, y, z);
    for (let x = x0 + 0.2; x < x1; x += 0.4) bt.add(new THREE.BoxGeometry(0.025, 0.4, 0.025), railM, x, 0.42, z); }
  bt.flush(R, true);
  for (let x = -60; x <= 60; x += 20) { cyl(R, 0.08, 0.11, 8.5, "#6c7a84", x + 5, 4.25, 16.9); B(R, 2.4, 0.12, 0.16, "#6c7a84", x + 5, 8.4, 15.8, 0.03).rotation.y = Math.PI / 2; const lm = lit("#ffd890", 2.3); lamps.push(lm); mesh(rbox(0.36, 0.14, 0.7), lm, x + 5, 8.3, 14.7, R).userData.noInk = true; }
  const tl = (x: number, z: number, ry: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; R.add(g); cyl(g, 0.07, 0.07, 3.4, "#3a3f47", 0, 1.7, 0);
    B(g, 0.36, 0.95, 0.28, "#2a2d33", 0, 3.0, 0.18, 0.05); const cols = ["#ff3030", "#ffb020", "#30ff70"]; cols.forEach((c, i) => { const m = lit(c, i === 2 ? 2.2 : 0.25); mesh(new THREE.CircleGeometry(0.1, 16), m, 0, 3.3 - i * 0.3, 0.33, g); });
    B(g, 0.3, 0.6, 0.22, "#2a2d33", 0, 1.9, 0.16, 0.04); mesh(new THREE.CircleGeometry(0.09, 12), lit("#30ff70", 2), 0, 1.75, 0.28, g); return g; };
  tl(-25.5, 4.35, 0); tl(-22.5, 16.65, Math.PI);
  const bin = (x: number, z: number) => { Bs(R, 0.52, 0.86, 0.42, "#f08c1e", x, 0, z, 0.08); B(R, 0.56, 0.1, 0.46, "#5c6066", x, 0.9, z, 0.03); panel(R, 0.34, 0.2, ttoon(card("bin", 256, 150, "#ffffff", [["垃圾 LITTER", 75, "#1f8a50", 64]])), x, 0.55, z + 0.215); };
  bin(-9.6, 3.6); bin(15.5, 3.6); bin(5, 17.3); bin(-30, 17.3);
  cyl(R, 0.13, 0.15, 0.7, "#d8262d", -5.4, 0.35, 3.7); cyl(R, 0.16, 0.16, 0.08, "#d8262d", -5.4, 0.72, 3.7);
  // newspaper kiosk on the far pavement
  { const g = new THREE.Group(); g.position.set(-34, 0, 18.4); R.add(g); Bs(g, 2.4, 2.2, 1.4, "#1f6a40", 0, 0, 0, 0.06); Bs(g, 2.7, 0.15, 1.8, "#2a8a50", 0, 2.2, 0.1, 0.04);
    for (let i = 0; i < 10; i++) { const c = ["#e04b4b", "#3f8fd6", "#f2c230", "#ffffff", "#43a86b", "#ea6fa4"][i % 6]; B(g, 0.3, 0.4, 0.03, c, -1 + (i % 5) * 0.5, 0.8 + Math.floor(i / 5) * 0.5, -0.72, 0.01); } }

  // ---------- the back of the under-bridge area: railing, parked carts, posters on piers ----------
  const POST: [string, string][] = [["吉舖招租", "#f2c230"], ["招聘", "#e04b4b"], ["SALE 大減價", "#3f8fd6"], ["補習", "#43a86b"], ["搬屋", "#ea6fa4"], ["TheGeocist", "#15121a"]];
  for (const x of [-45, -22.5, 22.5, 45, 0]) { POST.forEach(([t, c], i) => { if (x === 0 && i > 1) return; const m = ttoon(card("po" + i, 256, 340, c, [[t, 120, c === "#15121a" || c === "#3f8fd6" || c === "#e04b4b" ? "#ffffff" : "#15121a", 70], ["☎ 9123 4567", 250, "#333", 36]]));
      panel(R, 0.5, 0.66, m, x - 0.62 + (i % 3) * 0.6, 1.4 + Math.floor(i / 3) * 0.8, -3.64, 0).rotation.z = (r() - 0.5) * 0.1; }); }
  panel(R, 0.36, 0.135, litMap(subTex(), 1.0), -22.5 + 0.5, 3.2, -3.64);
  for (let x = -68; x < 68; x += 1.5) bt.add(new THREE.BoxGeometry(0.06, 1.0, 0.06), railM, x, 0.5, -11.6);
  bt.add(new THREE.BoxGeometry(136, 0.06, 0.06), railM, 0, 1.0, -11.6); bt.add(new THREE.BoxGeometry(136, 0.06, 0.06), railM, 0, 0.5, -11.6); bt.flush(R, true);
  for (const x of [-20, -16.5, 18, 21]) { const g = new THREE.Group(); g.position.set(x, 0, -10.5); R.add(g); Bs(g, 1.2, 0.08, 0.7, "#7a5a3a", 0, 0.35, 0); for (const sx of [-0.55, 0.55]) cyl(g, 0.16, 0.16, 0.06, "#2a2a30", sx, 0.16, 0.36).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) Bs(g, 0.5, 0.35, 0.4, ["#c9a46a", "#d8d2c0", "#a87a4a"][i % 3], -0.28 + (i % 2) * 0.55, 0.43 + Math.floor(i / 2) * 0.36, 0); }

  // ---------- the granny stalls ----------
  const red = toon("#d8262d"), gold = toon("#e2b23a");
  const smoke: THREE.Sprite[] = [], flames: THREE.Mesh[] = [], tips: THREE.Mesh[] = [];
  const pm = new THREE.SpriteMaterial({ map: puffTex(), color: "#9a94a8", transparent: true, opacity: 0.45, depthWrite: false });
  const mat = ttoon(ctex("hk_mat", 512, 320, (g) => { g.fillStyle = "#6a1018"; g.fillRect(0, 0, 512, 320); g.strokeStyle = "#ffd34a"; g.lineWidth = 10; g.strokeRect(14, 14, 484, 292);
    g.fillStyle = "#ffd34a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold 120px ${CJK}`; g.fillText("打小人", 256, 160); }));
  const tiger = new THREE.MeshToonMaterial({ map: tigerTex(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
  const joss = ttoon(card("joss", 256, 160, "#e8c45a", [["", 0, "#000", 10]], "#b8862a"));
  const priceTex = ttoon(card("price", 300, 400, "#fffdf6", [["打小人", 90, "#c4161c", 90], ["$50", 230, "#15121a", 130], ["每位 EACH", 340, "#c4161c", 50]], "#c4161c"));
  STALLS.forEach((sx, si2) => { const g = new THREE.Group(); g.position.set(sx, 0, -2); R.add(g); const main = si2 === 3;
    // tiny red plastic stool (seat + four legs + cut-out sides)
    B(g, 0.38, 0.05, 0.38, red, 0, 0.3, -0.12, 0.02); for (const [lx, lz] of [[-0.16, -0.28], [0.16, -0.28], [-0.16, 0.04], [0.16, 0.04]]) B(g, 0.05, 0.3, 0.05, red, lx, 0.15, lz, 0.01);
    // cloth mat, brick, dolls, joss paper, tiger, incense pot, candles, tangerines
    const mt = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.86), mat); mt.rotation.x = -Math.PI / 2; mt.position.set(0, 0.02, 0.72); mt.userData.noInk = true; mt.receiveShadow = true; g.add(mt);
    Bs(g, 0.3, 0.09, 0.15, "#b5502f", 0.05, 0.02, 0.72, 0.015);
    const dm = new THREE.MeshToonMaterial({ map: ctex("dollS" + si2, 256, 320, (c) => drawDoll(c, ["MAY", "BOSS", "EX", "", "UNCLE", "KEN"][si2])), transparent: true, alphaTest: 0.3 });
    const dl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.25), dm); dl.rotation.x = -Math.PI / 2; dl.rotation.z = 0.2; dl.position.set(0.05, 0.116, 0.72); dl.userData.noInk = true; g.add(dl);
    for (let i = 0; i < 3; i++) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.14), joss); j.position.set(-0.34 + i * 0.02, 0.03 + i * 0.022, 0.98); j.rotation.y = i * 0.2; g.add(j); }
    const tg = panel(g, 0.38, 0.24, tiger, 0.5, 0.14, 1.0); tg.rotation.y = -0.2;
    cyl(g, 0.1, 0.085, 0.15, "#d8a83a", -0.5, 0.095, 0.62); cyl(g, 0.105, 0.105, 0.025, "#b8862a", -0.5, 0.17, 0.62); cyl(g, 0.095, 0.095, 0.02, "#d8c8a0", -0.5, 0.18, 0.62); for (let i = 0; i < 3; i++) { const ix = -0.53 + i * 0.03, iz = 0.62 + (i - 1) * 0.02;
      cyl(g, 0.006, 0.006, 0.3, "#b8643a", ix, 0.32, iz, 5).rotation.z = (i - 1) * 0.08; const tp = mesh(new THREE.SphereGeometry(0.011, 6, 4), lit("#ff6a20", 3), ix + (i - 1) * 0.012, 0.47, iz, g); tp.userData.noInk = true; tips.push(tp); }
    for (let i = 0; i < 4; i++) { const sp = new THREE.Sprite(pm.clone()); sp.userData = { x: sx - 0.5, z: -2 + 0.62, ph: i / 4 + si2 * 0.13 }; R.add(sp); smoke.push(sp); }
    for (const [cx, cz] of [[0.52, 0.55], [0.64, 0.62]]) { cyl(g, 0.026, 0.026, 0.18, "#e83a3a", cx, 0.09, cz, 8); cyl(g, 0.045, 0.05, 0.03, "#d8a83a", cx, 0.015, cz, 10); const fl = mesh(new THREE.ConeGeometry(0.018, 0.05, 8), lit("#ffb030", 2.6), cx, 0.21, cz, g); fl.userData.noInk = true; flames.push(fl); }
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.045, 10, 8), toon("#f28a1e"), -0.12 + i * 0.09, 0.07, 1.08, g);
    // banner on a stand behind, price card, red bucket, bags
    cyl(g, 0.02, 0.02, 1.7, "#5c4a3a", -0.78, 0.85, -0.42); B(g, 0.5, 0.03, 0.03, "#5c4a3a", -0.78, 1.68, -0.42, 0.01);
    panel(g, 0.44, 1.3, ttoon(banner("dsy", "打小人", "$50")), -0.78, 1.0, -0.4);
    cyl(g, 0.015, 0.015, 0.9, "#5c4a3a", 0.72, 0.45, -0.2, 5); panel(g, 0.32, 0.42, priceTex, 0.72, 0.95, -0.18);
    cyl(g, 0.14, 0.11, 0.3, ["#d8262d", "#2f6fd0", "#2fa36a"][si2 % 3], -0.8, 0.15, 0.3); Bs(g, 0.3, 0.25, 0.18, "#e8e4f0", 0.85, 0, 0.35, 0.06);
    if (main) { Bs(g, 0.42, 0.28, 0.42, red, 0.55, 0, 1.55, 0.03); }
  });
  // strings of little red lanterns under the deck + cardboard / crates at the pier feet
  { const lm = lit("#ff4a3a", 1.6); lamps.push(lm); const rope = toon("#2a2024");
    for (const [x0, x1] of [[-17, -1.2], [1.2, 17]] as [number, number][]) { const n = Math.round((x1 - x0) / 0.9);
      for (let i = 0; i <= n; i++) { const x = x0 + (i / n) * (x1 - x0), sag = 0.45 * Math.sin((i / n) * Math.PI); bt.add(new THREE.SphereGeometry(0.11, 10, 8), lm, x, 5.55 - sag, -3.05);
        if (i < n) { const g = new THREE.CylinderGeometry(0.008, 0.008, 0.95, 4); g.rotateZ(Math.PI / 2 + 0.45 * Math.cos((i + 0.5) / n * Math.PI) * Math.PI / n * 1.6); bt.add(g, rope, x + 0.45 * (x1 - x0) / n / 0.9 * 0.9, 5.66 - 0.45 * Math.sin(((i + 0.5) / n) * Math.PI), -3.05); } } }
    bt.flush(R, false);
    for (const x of [-22.5, 0, 22.5]) { Bs(R, 0.6, 0.45, 0.45, "#c9a46a", x + 1.4, 0, -3.5, 0.03); Bs(R, 0.5, 0.35, 0.4, "#d8b880", x + 1.35, 0.45, -3.55, 0.03); Bs(R, 0.45, 0.3, 0.35, "#2f6fd0", x - 1.4, 0, -3.4, 0.04);
      for (let i = 0; i < 4; i++) Bs(R, 0.4, 0.05, 0.4, "#d8262d", x - 1.45, 0.3 + i * 0.07, -3.4, 0.01); } }
  // the big neon title under the deck (打小人), flickers on at "Da Siu Yan"
  const title = new THREE.Group(); title.position.set(MAIN.x, 4.2, -3.55); R.add(title); const titleMats: THREE.MeshBasicMaterial[] = [];
  { B(title, 4.4, 1.5, 0.3, "#1a1622", 0, 0, -0.16, 0.06); for (const sx of [-1.6, 1.6]) cyl(title, 0.025, 0.025, 1.3, "#3a3a44", sx, 1.4, -0.16, 6);
    const m = litMap(neonTex("title", "打小人", "#ff2a4a", false, "VILLAIN HITTING"), 1.0); titleMats.push(m); panel(title, 4.2, 1.05, m, 0, 0, 0.0); }
  // red lantern over the main stall
  const lantern = new THREE.Group(); lantern.position.set(MAIN.x + 1.6, 5.4, -2.6); R.add(lantern);
  { const lm = lit("#ff3a2a", 1.5); lamps.push(lm); const s = mesh(new THREE.SphereGeometry(0.32, 16, 12), lm, 0, 0, 0, lantern); s.scale.y = 0.8; B(lantern, 0.3, 0.08, 0.3, gold, 0, 0.27, 0, 0.03); B(lantern, 0.3, 0.08, 0.3, gold, 0, -0.27, 0, 0.03);
    cyl(lantern, 0.008, 0.008, 0.6, "#15121a", 0, 0.6, 0, 4); for (let i = 0; i < 5; i++) cyl(lantern, 0.008, 0.008, 0.25, "#e2b23a", -0.06 + i * 0.03, -0.43, 0, 4); }

  // ---------- certificate (pinned to the pier) + the stamp + the seal ----------
  const cert = new THREE.Group(); cert.position.set(MAIN.x - 3.0, 2.0, -3.55); R.add(cert);
  B(cert, 1.62, 1.18, 0.06, "#7a4a22", 0, 0, -0.03, 0.02); panel(cert, 1.5, 1.06, ttoon(certTex()), 0, 0, 0.005);
  const seal = panel(cert, 0.3, 0.3, new THREE.MeshBasicMaterial({ map: sealTex(), transparent: true, opacity: 0.95 }), 0.48, -0.3, 0.008); seal.rotation.z = -0.12;
  const stamp = new THREE.Group(); R.add(stamp); B(stamp, 0.34, 0.34, 0.12, "#c4161c", 0, 0, 0.06, 0.02); B(stamp, 0.3, 0.3, 0.12, "#7a4a22", 0, 0, 0.18, 0.02); cyl(stamp, 0.06, 0.08, 0.26, "#7a4a22", 0, 0, 0.36).rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.1, 12, 10), toon("#7a4a22"), 0, 0, 0.52, stamp);

  // ---------- props for the inserts: slipper, the paper doll being written + pen, the $50 notes, coins, cash fan ----------
  const slipper = new THREE.Group(); R.add(slipper);
  { const sh = new THREE.Shape(); sh.moveTo(-0.05, 0); sh.bezierCurveTo(-0.08, 0.1, -0.075, 0.22, -0.035, 0.27); sh.bezierCurveTo(-0.01, 0.3, 0.03, 0.3, 0.05, 0.27); sh.bezierCurveTo(0.085, 0.2, 0.08, 0.1, 0.05, 0); sh.bezierCurveTo(0.03, -0.025, -0.03, -0.025, -0.05, 0);
    const sole = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }), toon("#8a2430"), 0, 0, 0, slipper); sole.rotation.x = -Math.PI / 2; sole.position.y = 0;
    const ins = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }), toon("#d9b48a"), 0, 0.037, 0, slipper); ins.rotation.x = -Math.PI / 2; ins.scale.set(0.86, 0.9, 1); ins.position.z = -0.012;
    const st = mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 20, Math.PI), toon("#2f5aa8"), 0, 0.04, -0.16, slipper); st.scale.set(1, 0.8, 1.4); }
  slipper.scale.setScalar(1.0);
  const dc = document.createElement("canvas"); dc.width = 512; dc.height = 640; const dollG = dc.getContext("2d")!; const dollTex = new THREE.CanvasTexture(dc); dollTex.colorSpace = THREE.SRGBColorSpace;
  const doll = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshToonMaterial({ map: dollTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); doll.userData.noInk = true; doll.receiveShadow = true; R.add(doll);
  const pen = new THREE.Group(); R.add(pen); cyl(pen, 0.012, 0.012, 0.22, "#2f5fb0", 0, 0.11, 0, 10); mesh(new THREE.ConeGeometry(0.012, 0.03, 10), toon("#e8e4d8"), 0, -0.015, 0, pen).rotation.x = Math.PI; cyl(pen, 0.013, 0.013, 0.05, "#15121a", 0, 0.2, 0, 10);
  const nm = new THREE.MeshToonMaterial({ map: noteTex(), side: THREE.DoubleSide }); const note = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), nm); note.userData.noInk = true; R.add(note);
  const notes: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) { const n = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), nm); n.userData.noInk = true; R.add(n); notes.push(n); }
  const coins: THREE.Mesh[] = []; const cm = toon("#e8c45a"); for (let i = 0; i < 10; i++) { const c = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 16), cm, 0, -50, 0, R); coins.push(c); }
  const cashFan = new THREE.Group(); R.add(cashFan); for (let i = 0; i < 7; i++) { const n = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), nm); n.geometry.translate(0.12, 0, 0); n.rotation.z = -0.5 + i * 0.17; n.position.z = i * 0.002; n.userData.noInk = true; cashFan.add(n); }

  // ---------- pigeons, the echo ring, falling dust ----------
  const pigeons: THREE.Sprite[] = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: PIGEON.down(), transparent: true, alphaTest: 0.3 })); s.scale.setScalar(0.42); s.userData = { x: -8 + i * 1.3 + (i % 3) * 0.4, y: i < 8 ? 6.02 + 0.0 : 0.02, z: i < 8 ? (i % 2 ? -6.8 : -1.2) : 2.4 + (i % 3) * 0.5, ph: i * 0.7 }; R.add(s); pigeons.push(s); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 1.2), transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })); ring.userData.noInk = true; R.add(ring);
  const dust: THREE.Sprite[] = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: "#c8c0b0", transparent: true, opacity: 0, depthWrite: false })); s.userData = { x: -10 + (i * 7.3) % 24, z: -9 + (i * 3.7) % 12, ph: (i * 0.37) % 1 }; R.add(s); dust.push(s); }

  // ---------- vehicles ----------
  const wheel = (g: THREE.Group, x: number, z: number, rr: number) => { const w = cyl(g, rr, rr, 0.22, "#22222a", x, rr, z, 14); w.rotation.x = Math.PI / 2; w.userData.wheel = rr; cyl(g, rr * 0.55, rr * 0.55, 0.24, "#b8bcc4", x, rr, z, 10).rotation.x = Math.PI / 2; };
  const glass = toon("#2b3c55"), winLit = ttoon(ctex("tramwin", 512, 128, (g) => { g.fillStyle = "#2b3c55"; g.fillRect(0, 0, 512, 128); for (let i = 0; i < 8; i++) { g.fillStyle = "#ffe8b0"; g.fillRect(8 + i * 63, 10, 54, 108); g.fillStyle = "rgba(43,60,85,0.45)"; g.fillRect(8 + i * 63, 10, 54, 50); } }), { emissive: new THREE.Color(1, 0.9, 0.7), emissiveIntensity: 0.0 });
  facades.push(winLit);
  const adTex = ctex("tramad", 1024, 200, (g) => { const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, "#ffcf3a"); gr.addColorStop(1, "#ff7a2a"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 200);
    g.fillStyle = "#15121a"; g.beginPath(); g.arc(110, 100, 70, 0, 6.3); g.fill(); g.strokeStyle = "#ffcf3a"; g.lineWidth = 8; g.beginPath(); g.arc(110, 100, 52, 0, 6.3); g.stroke(); g.beginPath(); g.ellipse(110, 100, 22, 52, 0, 0, 6.3); g.stroke(); g.beginPath(); g.moveTo(58, 100); g.lineTo(162, 100); g.stroke();
    g.fillStyle = "#15121a"; g.textAlign = "left"; g.textBaseline = "middle"; fit(g, "TheGeocist", 210, 84, 120, 560, LAT, "900"); g.font = `bold 46px ${CJK}`; g.fillText("地理冷知識", 214, 162); g.fillStyle = "#fff"; g.fillRect(800, 50, 190, 100); g.fillStyle = "#e62117"; fit(g, "SUBSCRIBE", 895, 100, 40, 170, LAT, "900"); });
  const mkTram = (dest: string) => { const g = new THREE.Group(); R.add(g); const grn = toon("#1f8a50"), crm = toon("#f2ead2");
    Bs(g, 11.6, 1.95, 2.35, grn, 0, 0.42, 0, 0.18); B(g, 11.65, 0.24, 2.4, crm, 0, 2.48, 0, 0.06); Bs(g, 11.5, 1.85, 2.35, grn, 0, 2.6, 0, 0.22); B(g, 11.2, 0.22, 2.1, crm, 0, 4.55, 0, 0.1);
    for (const s of [-1, 1]) { const ry = s > 0 ? 0 : Math.PI; panel(g, 10.4, 0.95, winLit, 0, 1.75, s * 1.185, ry); panel(g, 10.4, 0.9, winLit, 0, 3.75, s * 1.185, ry); panel(g, 9.6, 0.62, ttoon(adTex), 0, 2.95, s * 1.19, ry); }
    for (const s of [-1, 1]) { panel(g, 1.9, 0.9, glass, s * 5.81, 1.85, 0, s * Math.PI / 2); const dm = litMap(card("dest" + dest, 512, 128, "#111", [[dest, 64, "#ffd34a", 80]], ""), 1.4); panel(g, 1.6, 0.4, dm, s * 5.76, 4.12, 0, s * Math.PI / 2);
      const hl = mesh(new THREE.CircleGeometry(0.13, 14), lit("#fff4d0", 2.2), s * 5.82, 0.85, 0.7, g); hl.rotation.y = s * Math.PI / 2; const hl2 = hl.clone(); hl2.position.z = -0.7; g.add(hl2); }
    const pole = cyl(g, 0.03, 0.03, 4.2, "#2a2a30", -2.5, 6.4, 0, 6); pole.rotation.z = -1.05; B(g, 1.2, 0.25, 0.6, "#2a2a30", -1.2, 4.75, 0, 0.04);
    for (const x of [-3.6, 3.6]) for (const z of [-0.6, 0.6]) wheel(g, x, z, 0.36); return g; };
  const tram = mkTram("跑馬地 HAPPY VALLEY"), tram2 = mkTram("筲箕灣 SHAU KEI WAN");
  // overhead tram wires + poles
  for (const z of [11, 14]) cyl(R, 0.012, 0.012, 170, "#15121a", 0, 6.5, z, 4).rotation.z = Math.PI / 2;
  for (let x = -70; x < 70; x += 28) { cyl(R, 0.09, 0.11, 7, "#3f6a54", x, 3.5, 16.2); B(R, 0.08, 0.08, 6, "#3f6a54", x, 6.7, 13.3, 0.02); }
  const mkTaxi = (k: number) => { const g = new THREE.Group(); R.add(g); const body = toon("#d8262d");
    Bs(g, 4.5, 0.72, 1.72, body, 0, 0.28, 0, 0.16); Bs(g, 2.4, 0.62, 1.6, toon("#e4e4e0"), -0.25, 0.98, 0, 0.16);
    for (const s of [-1, 1]) panel(g, 2.1, 0.46, glass, -0.25, 1.3, s * 0.805, s > 0 ? 0 : Math.PI);
    for (const s of [-1, 1]) { const ws = panel(g, 1.4, 0.5, glass, -0.25 + s * 1.21, 1.28, 0, s * Math.PI / 2); ws.rotation.x = 0; }
    B(g, 0.5, 0.2, 0.26, lit("#ffe8a0", 1.6), -0.25, 1.72, 0, 0.04).userData.noInk = true; panel(g, 0.42, 0.16, litMap(card("taxi", 256, 96, "#ffe8a0", [["TAXI 的士", 48, "#c4161c", 60]], ""), 1.3), -0.25, 1.72, 0.135);
    for (const z of [-0.6, 0.6]) { const h = mesh(new THREE.CircleGeometry(0.1, 12), lit("#fff4d0", 2.2), 2.26, 0.7, z, g); h.rotation.y = Math.PI / 2; const t2 = mesh(new THREE.CircleGeometry(0.08, 12), lit("#ff2020", 1.8), -2.26, 0.75, z, g); t2.rotation.y = -Math.PI / 2; }
    panel(g, 0.5, 0.14, ttoon(card("plate" + k, 256, 72, "#ffd34a", [["GEOCIST", 38, "#111", 54]], "#111")), 2.27, 0.5, 0, Math.PI / 2);
    for (const x of [-1.5, 1.4]) for (const z of [-0.82, 0.82]) wheel(g, x, z, 0.32); return g; };
  const taxis = [0, 1, 2, 3].map(mkTaxi);
  const minibus = new THREE.Group(); R.add(minibus);
  { Bs(minibus, 6.6, 1.7, 2.2, toon("#f2ead2"), 0, 0.3, 0, 0.2); Bs(minibus, 6.5, 0.5, 2.15, toon("#d8262d"), 0, 2.0, 0, 0.2);
    for (const s of [-1, 1]) panel(minibus, 5.2, 0.62, glass, -0.4, 1.62, s * 1.105, s > 0 ? 0 : Math.PI);
    panel(minibus, 1.9, 0.8, glass, 3.31, 1.5, 0, Math.PI / 2); panel(minibus, 1.3, 0.42, ttoon(card("mb", 400, 130, "#d8262d", [["銅鑼灣 CAUSEWAY BAY", 65, "#ffffff", 70]], "")), 3.32, 2.05, 0, Math.PI / 2);
    for (const x of [-2.2, 2.2]) for (const z of [-0.98, 0.98]) wheel(minibus, x, z, 0.36); }

  // ---------- distant skyline ring (towers beyond the street) ----------
  const skyMats = [false, true].map((n) => { const m = new THREE.MeshBasicMaterial({ map: skylineTex(n), transparent: true, alphaTest: 0.1, side: THREE.BackSide, fog: false, depthWrite: false }); m.userData.noInk = true; return m; });
  const skyline = new THREE.Mesh(new THREE.CylinderGeometry(420, 420, 210, 64, 1, true), skyMats[1]); skyline.position.y = 100; skyline.renderOrder = -5; skyline.userData.noInk = true;
  (skyMats[0].map as THREE.Texture).repeat.set(4, 1); (skyMats[1].map as THREE.Texture).repeat.set(4, 1); R.add(skyline);

  // ---------- lights under the deck ----------
  const pts: THREE.PointLight[] = []; for (const [x, c] of [[-10, "#ffd8a8"], [-1, "#fff0dc"], [MAIN.x + 1.6, "#ff8a5a"], [11, "#ffd8a8"], [-20, "#fff0dc"], [20, "#ffd8a8"]] as [number, string][]) { const p = new THREE.PointLight(c, 30, 16, 1.4); p.position.set(x, 5.2, -1.8); R.add(p); pts.push(p); }
  for (const [x, z, c] of [[-28, 15, "#ff3bd0"], [14, 15, "#3ad8ff"], [-4, 17, "#ff4040"], [34, 15, "#ffd34a"]] as [number, number, string][]) { const p = new THREE.PointLight(c, 40, 22, 1.4); p.position.set(x, 8, z); R.add(p); pts.push(p); }

  return { root: R, neon, facades, lamps, tram, tram2, taxis, minibus, smoke, flames, tips, title, titleMats, pigeons, ring, dust, slipper, doll, dollTex, dollG, pen, note, notes, cert, stamp, seal, lantern, pts, skyline, skyMats, coins, cashFan };
}
