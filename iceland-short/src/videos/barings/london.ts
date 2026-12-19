// London sets: the street in front of the bank (Portland-stone portico, BARINGS on the frieze, brick neighbours,
// red phone box, pillar box, black lamp posts, a red double-decker) and the partners' boardroom (panelled walls,
// portraits, a long mahogany table, tall sash windows) which doubles as the 1803 room with a map of Louisiana.
import * as THREE from "three";
import { T, pbr, pbrTex, box, cyl, plane, put, canvasTex, glowPanel, windowUnit, beam, rng, Live, GLASS } from "./real";
import { FONT } from "../yahoo/logos";

export const STONE = "#e6dfd1";
const stoneM = (sx: number, sy: number) => pbrTex(T.stone(), sx, sy, { rough: 0.85 });
/** engraved lettering on stone (frieze) */
const frieze = (txt: string, w: number, h: number) => canvasTex(Math.round(w * 120), Math.round(h * 120), (g) => {
  const W = g.canvas.width, H = g.canvas.height; g.fillStyle = "#e4ddcf"; g.fillRect(0, 0, W, H);
  const r = rng(5); for (let i = 0; i < 9000; i++) { const v = r() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${0.05 * r()})`; g.fillRect(r() * W, r() * H, 2, 2); }
  g.font = FONT(800, H * 0.5); g.textAlign = "center"; g.textBaseline = "middle"; (g as unknown as { letterSpacing: string }).letterSpacing = `${H * 0.12}px`;
  g.fillStyle = "rgba(255,255,255,0.7)"; g.fillText(txt, W / 2 + 2, H / 2 + 3); g.fillStyle = "#4a4236"; g.fillText(txt, W / 2, H / 2);
  g.fillStyle = "rgba(120,110,95,0.5)"; g.fillRect(0, H * 0.08, W, 3); g.fillRect(0, H * 0.92, W, 3);
});
const fluted = () => T.plaster("#e8e1d3");

/** a classical column: base, slightly tapered shaft, square capital */
function column(p: THREE.Object3D, x: number, y: number, z: number, h: number, r = 0.36) {
  const m = pbr("#e9e2d4", { rough: 0.8 });
  box(p, r * 2.6, 0.28, r * 2.6, m, x, y, z, 0.03); cyl(p, r * 1.15, r * 1.2, 0.18, m, x, y + 0.28, z, 28);
  const sh = cyl(p, r * 0.9, r, h - 0.95, pbrTex(fluted(), 1, 1, { rough: 0.85 }), x, y + 0.46, z, 28); sh.castShadow = true;
  cyl(p, r * 1.2, r * 0.95, 0.16, m, x, y + h - 0.49, z, 28); box(p, r * 2.7, 0.33, r * 2.7, m, x, y + h - 0.33, z, 0.04);
}
/** a plain London terrace front: brick or stucco, 4-5 storeys of sash windows, a shopfront at street level */
export function terrace(p: THREE.Object3D, x0: number, x1: number, z: number, seed: number, face = 1) {
  const r = rng(seed), w = x1 - x0, cx = (x0 + x1) / 2, floors = 4 + Math.floor(r() * 2), fh = 3.3, H = 4.2 + floors * fh;
  const brick = r() < 0.6, col = ["#a8674a", "#9a5a3e", "#b8805a", "#8a4f3a"][Math.floor(r() * 4)];
  const wallM = brick ? pbrTex(T.brick(col), w / 4, H / 4, { rough: 0.9 }) : pbrTex(T.plaster(["#efe6d4", "#e9dcc6", "#f2ecdf"][Math.floor(r() * 3)]), w / 3, H / 3, { rough: 0.85 });
  const g = new THREE.Group(); g.position.set(cx, 0, z); g.rotation.y = face > 0 ? 0 : Math.PI; p.add(g);
  box(g, w, H, 12, wallM, 0, 0, -6);
  box(g, w + 0.2, 0.4, 0.5, pbr(STONE, { rough: 0.8 }), 0, H - 0.4, 0.1, 0.03); box(g, w + 0.1, 0.25, 0.3, pbr(STONE, { rough: 0.8 }), 0, 4.0, 0.08, 0.02);
  // shopfront
  const shopCol = ["#1f3d2e", "#2a2f4a", "#5a1f24", "#1d1d22", "#3a5a6a"][Math.floor(r() * 5)];
  box(g, w - 0.4, 3.4, 0.2, pbr(shopCol, { rough: 0.45 }), 0, 0.3, 0.05, 0.02);
  plane(g, w - 1.4, 2.0, GLASS(), 0, 1.5, 0.17);
  const names = ["COFFEE HOUSE", "NEWSAGENT", "TAILORS", "BOOKSHOP", "PHARMACY", "SANDWICH BAR", "WINE MERCHANT", "BUREAU DE CHANGE"];
  const nm = names[Math.floor(r() * names.length)];
  glowPanel(g, w - 1.0, 0.55, canvasTex(512, 64, (c) => { c.fillStyle = shopCol; c.fillRect(0, 0, 512, 64); c.font = FONT(800, 34); c.fillStyle = "#f2e2b0"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nm, 256, 34); }), 0, 3.25, 0.16, 0.15).userData.text = nm;
  // windows
  const n = Math.max(2, Math.round(w / 2.6));
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const wx = -w / 2 + (w * (i + 0.5)) / n, wy = 4.6 + f * fh;
    windowUnit(g, 1.1, f === 0 ? 2.2 : 1.9, wx, wy, 0.01, { frame: "#f4f1ea", bars: [1, 2], sill: brick ? STONE : "" });
    if (!brick) box(g, 1.5, 0.14, 0.16, pbr("#f4efe4"), wx, wy + (f === 0 ? 2.25 : 1.95), 0.05, 0.02);
  }
  return g;
}
/** London street furniture */
export function lampPost(p: THREE.Object3D, x: number, z: number) {
  const m = pbr("#1b1d22", { rough: 0.45, metal: 0.6 });
  cyl(p, 0.16, 0.2, 0.5, m, x, 0, z, 12); cyl(p, 0.07, 0.09, 4.4, m, x, 0.5, z, 12);
  const lan = box(p, 0.42, 0.6, 0.42, pbr("#fff2cf", { emissive: "#ffe2a8", ei: 0.4, rough: 0.3 }), x, 4.9, z, 0.04);
  box(p, 0.55, 0.1, 0.55, m, x, 5.5, z, 0.03); cyl(p, 0.02, 0.2, 0.22, m, x, 5.6, z, 4); return lan;
}
export function phoneBox(p: THREE.Object3D, x: number, z: number, ry = 0) {
  const g = new THREE.Group(); put(p, g, x, 0, z, ry); const red = pbr("#c8141c", { rough: 0.35 });
  box(g, 1.05, 0.12, 1.05, red, 0, 0, 0, 0.02); box(g, 0.95, 2.4, 0.95, red, 0, 0.12, 0, 0.03);
  box(g, 1.05, 0.25, 1.05, red, 0, 2.52, 0, 0.04); cyl(g, 0.2, 0.55, 0.22, red, 0, 2.77, 0, 4);
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2, gg = new THREE.Group(); gg.rotation.y = a; g.add(gg);
    plane(gg, 0.72, 1.7, GLASS(), 0, 1.25, 0.48);
    for (let j = 1; j < 6; j++) box(gg, 0.72, 0.03, 0.03, red, 0, 0.4 + j * 0.285, 0.485, 0, false);
    box(gg, 0.03, 1.7, 0.03, red, -0.12, 0.4, 0.485, 0, false); box(gg, 0.03, 1.7, 0.03, red, 0.12, 0.4, 0.485, 0, false);
    glowPanel(gg, 0.7, 0.16, canvasTex(256, 64, (c) => { c.fillStyle = "#1a1a1a"; c.fillRect(0, 0, 256, 64); c.font = FONT(800, 36); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("TELEPHONE", 128, 34); }), 0, 2.4, 0.49, 0.8);
  }
  return g;
}
export function pillarBox(p: THREE.Object3D, x: number, z: number) {
  const red = pbr("#c8141c", { rough: 0.35 });
  cyl(p, 0.28, 0.3, 1.35, red, x, 0, z, 24); const t = new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), red); t.position.set(x, 1.35, z); t.castShadow = true; p.add(t);
  box(p, 0.3, 0.05, 0.04, pbr("#1b1b1b"), x, 1.05, z + 0.28);
}
export function bus(p: THREE.Object3D) {
  const g = new THREE.Group(); p.add(g); const red = pbr("#d01a20", { rough: 0.3, env: 1.2 });
  box(g, 10.5, 1.4, 2.5, red, 0, 0.35, 0, 0.12); box(g, 10.5, 1.0, 2.5, red, 0, 2.6, 0, 0.12); box(g, 10.5, 0.5, 2.5, red, 0, 4.1, 0, 0.2);
  box(g, 10.4, 0.85, 2.42, GLASS(), 0, 1.75, 0, 0.05); box(g, 10.4, 0.5, 2.42, GLASS(), 0, 3.6, 0, 0.05);
  box(g, 10.52, 0.12, 2.52, pbr("#f2e6c8"), 0, 2.48, 0, 0.03);
  glowPanel(g, 2.2, 0.36, canvasTex(512, 84, (c) => { c.fillStyle = "#111"; c.fillRect(0, 0, 512, 84); c.font = FONT(800, 50); c.fillStyle = "#ffd23a"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("25  BANK", 256, 44); }), 5.26, 3.8, 0, 0.9, Math.PI / 2);
  const tyre = pbr("#1a1a1c", { rough: 0.8 });
  for (const [x, z] of [[-3.4, 1.1], [-3.4, -1.1], [3.6, 1.1], [3.6, -1.1]]) { const w = cyl(g, 0.5, 0.5, 0.3, tyre, 0, 0, 0, 20); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); }
  return g;
}

export type Street = { root: THREE.Group; bank: THREE.Group; banner: THREE.Object3D; crack: THREE.Mesh; bus: THREE.Group; coin: THREE.Group };
/** the street, bank front at z = 0 facing +z; road z 7..15 */
export function buildStreet(): Street {
  const R = new THREE.Group();
  // ground: pavement, granite kerb, road with markings, far pavement
  const pav = pbrTex(T.slabs(), 24, 2, { rough: 0.85 }); plane(R, 140, 7, pav, 0, 0.0, 3.5, 0, -Math.PI / 2);
  plane(R, 140, 4, pbrTex(T.slabs(), 24, 1.2, { rough: 0.85 }), 0, 0.0, 17, 0, -Math.PI / 2);
  const kerb = pbr("#9a9890", { rough: 0.7 }); box(R, 140, 0.15, 0.3, kerb, 0, -0.15, 7.0); box(R, 140, 0.15, 0.3, kerb, 0, -0.15, 15.0);
  const road = pbrTex(T.asphalt(), 30, 2, { rough: 0.9 }); plane(R, 140, 8, road, 0, -0.14, 11, 0, -Math.PI / 2);
  const mk = canvasTex(1024, 64, (c) => { c.clearRect(0, 0, 1024, 64); c.fillStyle = "#f2efe6"; for (let i = 0; i < 8; i++) c.fillRect(i * 128, 26, 72, 12); });
  const mm = new THREE.MeshStandardMaterial({ map: mk, transparent: true, roughness: 0.8 }); mk.wrapS = THREE.RepeatWrapping; mk.repeat.set(14, 1);
  plane(R, 140, 0.4, mm, 0, -0.13, 11, 0, -Math.PI / 2);
  const yl = pbr("#e8b81f", { rough: 0.8 }); for (const z of [7.35, 7.5]) plane(R, 140, 0.08, yl, 0, -0.135, z, 0, -Math.PI / 2);
  // the bank: stone front with a portico of six columns, frieze lettering, pediment, attic storey
  const B = new THREE.Group(); R.add(B);
  const W = 19, H = 15;
  box(B, W, H, 16, stoneM(W / 4, H / 4), 0, 0, -8);
  box(B, W + 0.4, 0.6, 16.4, pbr(STONE, { rough: 0.8 }), 0, H - 0.6, -8, 0.05); box(B, W + 0.6, 0.25, 16.6, pbr(STONE, { rough: 0.8 }), 0, H, -8, 0.04);
  box(B, W, 0.9, 0.3, stoneM(W / 4, 0.25), 0, 0, 0.1, 0.03);
  // podium + steps
  box(B, 14, 0.55, 3.0, stoneM(3.5, 0.15), 0, 0, 1.5, 0.03);
  for (let i = 0; i < 3; i++) box(B, 9 - i * 0.2, 0.18, 0.42, pbr("#ddd5c6", { rough: 0.75 }), 0, i * 0.18, 3.0 + (2 - i) * 0.42 + 0.21 - 0.42 * 0, 0.02);
  for (let i = 0; i < 6; i++) column(B, -6.5 + i * 2.6, 0.55, 2.2, 7.6);
  // entablature with the name, cornice, pediment
  const ent = box(B, 15.2, 1.7, 3.6, pbr(STONE, { rough: 0.8 }), 0, 8.15, 1.4, 0.03);
  glowPanel(B, 14.6, 1.1, frieze("BARINGS", 14.6, 1.1), 0, 9.0, 3.22, 0.0);
  ent.castShadow = true;
  box(B, 15.8, 0.36, 4.1, pbr(STONE, { rough: 0.8 }), 0, 9.85, 1.4, 0.04);
  const ped = new THREE.Shape([new THREE.Vector2(-7.9, 0), new THREE.Vector2(7.9, 0), new THREE.Vector2(0, 2.4)]);
  const pg = new THREE.ExtrudeGeometry(ped, { depth: 3.6, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1 }); pg.translate(0, 0, -0.4);
  const pm = new THREE.Mesh(pg, pbr(STONE, { rough: 0.8 })); pm.position.set(0, 10.2, 0); pm.castShadow = pm.receiveShadow = true; B.add(pm);
  // door with fanlight, windows between the columns, brass plaque
  box(B, 2.6, 4.4, 0.3, pbr("#2f5a46", { rough: 0.35 }), 0, 0.55, 0.05, 0.03);
  for (const s of [-1, 1]) for (const yy of [1.0, 2.7]) box(B, 0.95, 1.4, 0.08, pbr("#3a6a52", { rough: 0.35 }), s * 0.62, 0.55 + yy - 0.45, 0.22, 0.04);
  for (const s of [-1, 1]) cyl(B, 0.07, 0.07, 0.04, pbr("#c9a24a", { metal: 1, rough: 0.25 }), s * 0.14, 2.6, 0.25, 12).rotation.x = Math.PI / 2;
  const fan = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32, 0, Math.PI), GLASS()); fan.position.set(0, 5.0, 0.06); B.add(fan);
  box(B, 3.0, 0.22, 0.4, pbr(STONE), 0, 4.95, 0.1, 0.03);
  for (const s of [-1, 1]) for (const xx of [2.6, 5.2]) windowUnit(B, 1.3, 3.0, s * xx, 1.8, 0.02, { frame: "#f2efe8", bars: [1, 3], sill: STONE });
  for (const s of [-1, 1]) for (const xx of [8.3]) for (const yy of [1.6, 5.6, 9.6]) windowUnit(B, 1.3, 2.6, s * xx, yy, 0.02, { frame: "#f2efe8", bars: [1, 2], sill: STONE });
  for (let i = -2; i <= 2; i++) windowUnit(B, 1.4, 2.0, i * 2.8, 12.4, 0.02, { frame: "#f2efe8", bars: [1, 1], sill: STONE });
  glowPanel(B, 0.9, 0.62, canvasTex(256, 176, (c) => { const gr = c.createLinearGradient(0, 0, 256, 176); gr.addColorStop(0, "#f0d58a"); gr.addColorStop(1, "#a8812f"); c.fillStyle = gr; c.fillRect(0, 0, 256, 176);
    c.strokeStyle = "#7a5a1f"; c.lineWidth = 6; c.strokeRect(8, 8, 240, 160); c.fillStyle = "#3a2a10"; c.textAlign = "center"; c.font = FONT(800, 30); c.fillText("BARINGS", 128, 62); c.font = FONT(800, 18); c.fillText("BROTHERS & CO", 128, 96); c.fillText("EST. 1762", 128, 128); }), -1.9, 2.0, 0.08, 0.1);
  // union flag on the roof
  cyl(B, 0.05, 0.06, 5, pbr("#e8e8e8", { rough: 0.4, metal: 0.4 }), 4, 15.3, -3, 10);
  const flag = plane(B, 2.4, 1.2, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, map: canvasTex(480, 240, (c) => {
    c.fillStyle = "#1c2f6e"; c.fillRect(0, 0, 480, 240); const X = (w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(480, 240); c.moveTo(480, 0); c.lineTo(0, 240); c.stroke(); };
    X(48, "#ffffff"); X(16, "#c8102e"); c.fillStyle = "#ffffff"; c.fillRect(200, 0, 80, 240); c.fillRect(0, 80, 480, 80); c.fillStyle = "#c8102e"; c.fillRect(216, 0, 48, 240); c.fillRect(0, 96, 480, 48); }) }), 5.25, 19.6, -3);
  flag.castShadow = true;
  // the SOLD banner, hung across the columns (hidden until the sale)
  const banner = new THREE.Group(); banner.position.set(0, 7.5, 3.35); B.add(banner);
  const bt = canvasTex(1400, 300, (c) => { c.fillStyle = "#d8232a"; c.fillRect(0, 0, 1400, 300); c.strokeStyle = "#ffffff"; c.lineWidth = 14; c.strokeRect(20, 20, 1360, 260);
    c.font = FONT(900, 170); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SOLD  £1", 700, 160); });
  const bg = new THREE.PlaneGeometry(10, 2.0, 24, 4); const bp = bg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i) / 5; bp.setY(i, bp.getY(i) - 0.25 * (1 - x * x)); bp.setZ(i, 0.06 * Math.sin(x * 9)); } bg.computeVertexNormals(); bg.translate(0, -1.0, 0);
  const bm = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ map: bt, roughness: 0.75, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: bt, emissiveIntensity: 0.12 })); bm.castShadow = true; banner.add(bm);
  banner.visible = false;
  // neighbours (both sides of the street) and street furniture
  let s = 11;
  for (const [a, b] of [[-62, -47], [-47, -34], [-34, -22], [-22, -9.5], [9.5, 22], [22, 35], [35, 48], [48, 62]]) terrace(R, a, b, 0, s++);
  for (const [a, b] of [[-62, -48], [-48, -33], [-33, -19], [-19, -5], [-5, 9], [9, 23], [23, 37], [37, 62]]) terrace(R, a, b, 19, s++, -1);
  for (const x of [-26, -12, 12, 26, 40, -40]) lampPost(R, x, 6.4);
  for (const x of [-19, -5, 5, 19, 33, -33]) lampPost(R, x, 15.6);
  phoneBox(R, -11.2, 5.6); pillarBox(R, 10.6, 6.1);
  for (const x of [-8.5, -7.3, 7.3, 8.5]) cyl(R, 0.1, 0.12, 0.9, pbr("#1b1d22", { rough: 0.5, metal: 0.4 }), x, 0, 6.6, 12);
  // a crack that opens across the pavement when the bank sinks
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(26, 7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasTex(1024, 280, (c) => { c.clearRect(0, 0, 1024, 280); const r = rng(9); c.strokeStyle = "#1a1512"; c.lineCap = "round";
      const go = (x: number, y: number, a: number, w: number, n: number) => { c.lineWidth = w; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 26; y += Math.sin(a) * 26; c.lineTo(x, y); if (r() < 0.18 && w > 3) go(x, y, a + (r() - 0.5) * 2, w * 0.55, n - i); } c.stroke(); };
      go(0, 60, 0.05, 12, 40); go(1024, 220, Math.PI + 0.05, 10, 40); go(500, 0, 1.4, 8, 12); }) }));
  crack.position.set(0, 0.02, 4.0); crack.visible = false; R.add(crack);
  const bz = bus(R); bz.visible = false;
  // a pound coin (the ending) - gold, milled edge
  const coin = new THREE.Group(); R.add(coin); coin.visible = false;
  const face = canvasTex(512, 512, (c) => { const gr = c.createRadialGradient(220, 200, 40, 256, 256, 256); gr.addColorStop(0, "#ffe9a6"); gr.addColorStop(0.7, "#d9a93a"); gr.addColorStop(1, "#a87a1f"); c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "#8a6418"; c.lineWidth = 10; c.beginPath(); c.arc(256, 256, 230, 0, 7); c.stroke(); c.font = FONT(900, 230); c.fillStyle = "#8a6418"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("£1", 256, 270); });
  const gold = new THREE.MeshStandardMaterial({ color: "#e0b040", metalness: 1, roughness: 0.28 }), fm = new THREE.MeshStandardMaterial({ map: face, metalness: 0.9, roughness: 0.3, color: "#ffffff" });
  const cg = new THREE.CylinderGeometry(0.5, 0.5, 0.06, 48); const cm = new THREE.Mesh(cg, [gold, fm, fm]); cm.rotation.x = Math.PI / 2; cm.castShadow = true; coin.add(cm);
  return { root: R, bank: B, banner, crack, bus: bz, coin };
}

export type Room = { root: THREE.Group; tv: Live; tvSet: THREE.Object3D; easel: THREE.Object3D; candles: THREE.Object3D; chandelier: THREE.Object3D };
/** the partners' room: x -7..7, z -5..5, ceiling 4.6; windows on the left wall (x = -7), portraits right, door at the back */
export function buildRoom(): Room {
  const R = new THREE.Group(), W = 14, D = 10, H = 4.6;
  plane(R, W, D, pbrTex(T.wood("#7a4a2c"), 7, 5, { rough: 0.45 }), 0, 0, 0, 0, -Math.PI / 2);
  const rug = pbrTex(T.carpet("#6a1f24"), 3, 2, { rough: 0.95 }); plane(R, 9, 5.2, rug, 0, 0.012, 0, 0, -Math.PI / 2);
  plane(R, W, D, pbrTex(T.plaster("#f3eee2"), 4, 3, { rough: 0.9 }), 0, H, 0, 0, Math.PI / 2);
  const wall = pbrTex(T.plaster("#d9cdb0"), 4, 2, { rough: 0.9 }), pan = pbrTex(T.wood("#5a3420"), 4, 1, { rough: 0.5 });
  // back (z=-5), right (x=7), front (z=5) and left (x=-7) walls with wainscot panelling + dado rail + cornice
  const walls: [number, number, number, number, number][] = [[0, -D / 2, 0, W, 0], [W / 2, 0, -Math.PI / 2, D, 1], [0, D / 2, Math.PI, W, 2], [-W / 2, 0, Math.PI / 2, D, 3]];
  let lw = new THREE.Group();
  for (const [x, z, ry, len, k] of walls) {
    const g = new THREE.Group(); put(R, g, x, 0, z, ry); if (k === 3) lw = g;
    if (k !== 3) plane(g, len, H, wall, 0, H / 2, 0);
    box(g, len, 1.25, 0.06, pan, 0, 0, 0.03, 0.01);
    for (let i = 0; i < Math.floor(len / 1.4); i++) box(g, 1.05, 0.8, 0.03, pbrTex(T.wood("#6a3e26"), 1, 1, { rough: 0.45 }), -len / 2 + 0.7 + i * 1.4 + (len % 1.4) / 2, 0.2, 0.07, 0.02);
    box(g, len, 0.08, 0.1, pbr("#c9a24a", { metal: 0.8, rough: 0.3 }), 0, 1.25, 0.05, 0.01);
    box(g, len, 0.22, 0.2, pbr("#f2ecdf", { rough: 0.6 }), 0, H - 0.22, 0.1, 0.03);
    if (k === 3) for (const zz of [-2.6, 0, 2.6]) { // tall sash windows with a London view
      windowUnit(g, 1.7, 2.7, zz, 1.4, 0.02, { frame: "#f4f1ea", bars: [1, 3], sill: "#f2ecdf", glass: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.0, depthWrite: false }) });
      box(g, 0.5, 3.2, 0.12, pbr("#6a1f24", { rough: 0.9 }), zz - 1.15, 1.15, 0.1, 0.05); box(g, 0.5, 3.2, 0.12, pbr("#6a1f24", { rough: 0.9 }), zz + 1.15, 1.15, 0.1, 0.05);
    }
  }
  // window openings: cut the left wall by placing the view behind (a bright painted London skyline)
  const view = canvasTex(2048, 512, (c) => { const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#8fc0ec"); gr.addColorStop(1, "#e4f0f8"); c.fillStyle = gr; c.fillRect(0, 0, 2048, 512);
    const r = rng(4); for (let i = 0; i < 40; i++) { const x = r() * 2048, w = 60 + r() * 140, h = 120 + r() * 260; c.fillStyle = ["#c9c2b4", "#b8ad9c", "#d8d2c6", "#a8a29a"][i % 4]; c.fillRect(x, 512 - h, w, h);
      c.fillStyle = "rgba(60,70,90,0.35)"; for (let yy = 512 - h + 14; yy < 500; yy += 22) for (let xx = x + 8; xx < x + w - 10; xx += 18) c.fillRect(xx, yy, 9, 12); }
    c.fillStyle = "#b9b2a4"; c.beginPath(); c.arc(1200, 300, 90, Math.PI, 0); c.fill(); c.fillRect(1110, 300, 180, 212); c.fillRect(1192, 160, 16, 60); });
  const vm = new THREE.MeshBasicMaterial({ map: view, fog: false }); const vp = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), vm); vp.position.set(-W / 2 - 1.2, 2.6, 0); vp.rotation.y = Math.PI / 2; R.add(vp);
  // holes in the left wall where the windows are (the wall plane is replaced by strips)
  for (const [z0, z1] of [[-5, -3.45], [-1.75, -0.85], [0.85, 1.75], [3.45, 5]]) plane(lw, z1 - z0, H, wall, (z0 + z1) / 2, H / 2, 0);
  for (const zz of [-2.6, 0, 2.6]) { plane(lw, 1.7, 1.4, wall, zz, 0.7, 0); plane(lw, 1.7, H - 4.1, wall, zz, 4.1 + (H - 4.1) / 2, 0); }
  for (const zz of [-2.6, 0, 2.6]) beam(R, new THREE.Vector3(-W / 2 + 0.1, 3.9, zz), new THREE.Vector3(1, -0.62, 0.15), 1.6, 7.5, "#fff0d0", 0.13);
  // portraits on the right wall
  const portrait = (seed: number) => canvasTex(300, 380, (c) => { const r = rng(seed); c.fillStyle = "#2a2018"; c.fillRect(0, 0, 300, 380); const gr = c.createRadialGradient(150, 160, 20, 150, 190, 220); gr.addColorStop(0, "#6a5236"); gr.addColorStop(1, "#1f170f"); c.fillStyle = gr; c.fillRect(0, 0, 300, 380);
    c.fillStyle = "#151210"; c.beginPath(); c.ellipse(150, 330, 110, 90, 0, Math.PI, 0); c.fill(); c.fillStyle = "#e8d2b4"; c.beginPath(); c.ellipse(150, 170, 52, 64, 0, 0, 7); c.fill();
    c.fillStyle = ["#d8d2c8", "#3a2a1a", "#8a8580"][Math.floor(r() * 3)]; c.beginPath(); c.ellipse(150, 130, 58, 34, 0, Math.PI, 0); c.fill(); c.fillStyle = "#f4f2ec"; c.beginPath(); c.moveTo(130, 245); c.lineTo(170, 245); c.lineTo(150, 290); c.fill(); });
  const gilt = pbr("#c9a24a", { metal: 1, rough: 0.3 });
  for (const [z, s] of [[-2.8, 2], [0, 3], [2.8, 4]] as [number, number][]) { box(R, 0.1, 1.55, 1.25, gilt, W / 2 - 0.08, 1.95, z, 0.03); plane(R, 1.05, 1.32, new THREE.MeshStandardMaterial({ map: portrait(s), roughness: 0.5 }), W / 2 - 0.14, 2.72, z, -Math.PI / 2); }
  // fireplace at the back wall with a big gilt mirror
  box(R, 2.6, 1.3, 0.5, pbr("#ece6da", { rough: 0.4 }), 0, 0, -D / 2 + 0.25, 0.03); box(R, 1.2, 0.85, 0.1, pbr("#1a1512"), 0, 0.12, -D / 2 + 0.47);
  box(R, 2.9, 0.1, 0.62, pbr("#ece6da", { rough: 0.4 }), 0, 1.3, -D / 2 + 0.3, 0.02);
  box(R, 1.9, 1.6, 0.08, gilt, 0, 1.75, -D / 2 + 0.05, 0.03); plane(R, 1.7, 1.4, new THREE.MeshStandardMaterial({ color: "#bcc6cc", metalness: 1, roughness: 0.05 }), 0, 2.55, -D / 2 + 0.1);
  // long table + leather chairs
  const mah = pbrTex(T.wood("#5a2a18"), 2, 1, { rough: 0.25, env: 1.2 });
  box(R, 6.4, 0.08, 1.9, mah, 0, 0.74, -1.4, 0.03);
  for (const [x, z] of [[-2.9, -2.2], [2.9, -2.2], [-2.9, -0.6], [2.9, -0.6]]) box(R, 0.1, 0.74, 0.1, mah, x, 0, z);
  const leather = pbr("#4a1f16", { rough: 0.45 });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = -2.4 + i * 1.2, z = -1.4 + s * 1.25; if (s > 0) continue; box(R, 0.55, 0.12, 0.55, leather, x, 0.45, z, 0.05); box(R, 0.55, 0.7, 0.1, leather, x, 0.55, z + s * 0.25, 0.05); }
  // papers, a decanter
  for (let i = 0; i < 6; i++) box(R, 0.32, 0.01, 0.42, pbr("#f4f2ec"), -2.3 + i * 0.9, 0.82, -1.4 + (i % 2 ? 0.5 : -0.5), 0, false);
  // chandelier
  const ch = new THREE.Group(); ch.position.set(0, H, 0.3); R.add(ch);
  cyl(ch, 0.02, 0.02, 0.7, gilt, 0, -0.7, 0, 6); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 8, 32), gilt); ring.rotation.x = Math.PI / 2; ring.position.y = -0.75; ch.add(ring);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), pbr("#fff6dc", { emissive: "#ffe2a8", ei: 3 })); b.position.set(Math.cos(a) * 0.55, -0.66, Math.sin(a) * 0.55); ch.add(b); }
  // 1995: a TV on a stand (profit chart); 1803: an easel with a map + candles
  const tvSet = new THREE.Group(); put(R, tvSet, 3.6, 0, -3.8, -0.5);
  box(tvSet, 1.0, 0.8, 0.6, pbr("#2a2a2e", { rough: 0.5 }), 0, 0, 0, 0.04); box(tvSet, 1.3, 1.0, 0.8, pbr("#1e1e22", { rough: 0.35 }), 0, 0.8, 0, 0.08);
  const tv = new Live(640, 480); glowPanel(tvSet, 1.1, 0.8, tv.tex, 0, 1.3, 0.41, 1.0);
  const easel = new THREE.Group(); put(R, easel, 3.4, 0, -3.6, -0.45); easel.visible = false;
  const wd = pbr("#6a4428", { rough: 0.6 });
  for (const s of [-1, 1]) { const l = box(easel, 0.07, 2.4, 0.07, wd, s * 0.6, 0, 0); l.rotation.z = -s * 0.08; }
  const map = canvasTex(900, 700, (c) => { c.fillStyle = "#e9d9b0"; c.fillRect(0, 0, 900, 700); const r = rng(3); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(120,90,40,${0.06 * r()})`; c.fillRect(r() * 900, r() * 700, 3, 3); }
    c.fillStyle = "rgba(210,140,70,0.55)"; c.beginPath(); c.moveTo(380, 60); c.lineTo(560, 40); c.lineTo(600, 200); c.lineTo(640, 420); c.lineTo(600, 600); c.lineTo(520, 640); c.lineTo(470, 540); c.lineTo(300, 470); c.lineTo(250, 300); c.lineTo(160, 160); c.closePath(); c.fill();
    c.strokeStyle = "#6a4a20"; c.lineWidth = 4; c.stroke(); c.strokeStyle = "#4a7fb5"; c.lineWidth = 6; c.beginPath(); c.moveTo(600, 60); c.bezierCurveTo(640, 300, 580, 420, 560, 660); c.stroke();
    c.font = FONT(900, 64); c.fillStyle = "#4a2a10"; c.textAlign = "center"; c.fillText("LOUISIANA", 420, 360); c.font = FONT(800, 36); c.fillText("1803", 420, 410); c.strokeStyle = "#6a4a20"; c.lineWidth = 10; c.strokeRect(10, 10, 880, 680); });
  box(easel, 1.5, 1.15, 0.04, new THREE.MeshStandardMaterial({ map, roughness: 0.8 }), 0, 1.0, 0.06, 0);
  box(easel, 1.5, 0.06, 0.18, wd, 0, 0.94, 0.1);
  const candles = new THREE.Group(); R.add(candles); candles.visible = false;
  for (const x of [-2.2, 0, 2.2]) { cyl(candles, 0.08, 0.1, 0.25, gilt, x, 0.82, -1.4, 12); cyl(candles, 0.035, 0.035, 0.3, pbr("#f4efe0"), x, 1.07, -1.4, 10);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), pbr("#ffd27a", { emissive: "#ffb040", ei: 6 })); fl.scale.y = 1.8; fl.position.set(x, 1.43, -1.4); candles.add(fl); }
  return { root: R, tv, tvSet, easel, candles, chandelier: ch };
}
export { GLASS };
