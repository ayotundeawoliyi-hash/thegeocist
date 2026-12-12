// Kobe at dawn (a narrow shopping street of two-storey houses with tiled roofs, noren curtains, vertical shop signs,
// vending machines and wooden power poles with sagging wires) and Frankfurt airport (a bright terminal hall: terrazzo,
// check-in desks, white columns, a glass wall onto the apron with a parked jet, skylight beams, a split-flap board).
import * as THREE from "three";
import { T, pbr, pbrTex, box, cyl, plane, put, canvasTex, glowPanel, windowUnit, beam, rng, Live, GLASS } from "./real";
import { FONT } from "../yahoo/logos";

// ---------------- Kobe ----------------
export type Kobe = { root: THREE.Group; houses: THREE.Group[]; signs: THREE.Object3D[]; poles: THREE.Group[]; crack: THREE.Mesh };
const glyphSign = (seed: number, bg: string, fg: string) => canvasTex(96, 384, (c) => { const r = rng(seed); c.fillStyle = bg; c.fillRect(0, 0, 96, 384); c.strokeStyle = fg; c.lineWidth = 7; c.lineCap = "round";
  for (let k = 0; k < 4; k++) { const y = 30 + k * 88; for (let s = 0; s < 4; s++) { c.beginPath(); const x0 = 22 + r() * 30, y0 = y + r() * 50; c.moveTo(x0, y0); c.lineTo(x0 + (r() - 0.3) * 40, y0 + (r() - 0.3) * 40); c.stroke(); } }
  c.lineWidth = 6; c.strokeStyle = "rgba(0,0,0,0.25)"; c.strokeRect(3, 3, 90, 378); });
function house(p: THREE.Object3D, x: number, z: number, w: number, side: number, seed: number) {
  const r = rng(seed), g = new THREE.Group(); put(p, g, x, 0, z, side > 0 ? -Math.PI / 2 : Math.PI / 2);
  const wallC = ["#efe6d6", "#e2d6c0", "#d8cfc2", "#f2ece0", "#cdbfa8"][Math.floor(r() * 5)], H = 6.2 + r() * 1.2;
  box(g, w, H, 7, pbrTex(T.plaster(wallC), w / 3, H / 3, { rough: 0.9 }), 0, 0, -3.5);
  // ground floor shopfront: dark timber, sliding glass, a noren curtain
  const tim = pbr("#4a3022", { rough: 0.6 });
  box(g, w - 0.3, 2.6, 0.15, tim, 0, 0, 0.05, 0.02); plane(g, w - 1.2, 2.0, GLASS(), 0, 1.1, 0.14);
  for (let i = 1; i < 4; i++) box(g, 0.05, 2.0, 0.05, tim, -w / 2 + 0.6 + (i * (w - 1.2)) / 4, 0.1, 0.16, 0, false);
  const nc = ["#1f3a6a", "#6a1f24", "#2a4a2a", "#3a2a4a"][Math.floor(r() * 4)];
  const nt = canvasTex(256, 128, (c) => { c.fillStyle = nc; c.fillRect(0, 0, 256, 128); c.fillStyle = "#f4f2ec"; c.beginPath(); c.arc(128, 60, 28, 0, 7); c.fill(); c.fillStyle = nc; c.fillRect(104, 56, 48, 8); for (let i = 1; i < 4; i++) c.clearRect(i * 64 - 2, 70, 4, 58); });
  const nm = new THREE.MeshStandardMaterial({ map: nt, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  const no = plane(g, 1.6, 0.8, nm, 0, 1.9, 0.3); no.castShadow = true;
  // awning, first-floor windows with a rail, tiled roof (hip, blue-grey tiles)
  box(g, w, 0.08, 1.0, pbr("#5a5f66", { rough: 0.6 }), 0, 2.75, 0.5, 0.02);
  for (let i = 0; i < Math.max(1, Math.floor(w / 2.4)); i++) windowUnit(g, 1.4, 1.2, -w / 2 + (w * (i + 0.5)) / Math.max(1, Math.floor(w / 2.4)), 3.9, 0.02, { frame: "#e8e2d4", bars: [2, 0], sill: "" });
  box(g, w - 0.4, 0.06, 0.06, pbr("#8a8f96", { metal: 0.6, rough: 0.4 }), 0, 3.85, 0.35); for (let i = 0; i < 10; i++) box(g, 0.03, 0.5, 0.03, pbr("#8a8f96", { metal: 0.6, rough: 0.4 }), -w / 2 + 0.3 + i * (w - 0.6) / 9, 3.35, 0.35, 0, false);
  const tile = tex2(); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1, false, Math.PI / 4), pbrTex(tile, 4, 2, { rough: 0.5, env: 1.2 }));
  roof.scale.set(w * 0.78, 1.9, 7 * 0.82); roof.position.set(0, H + 0.95, -3.5); roof.castShadow = roof.receiveShadow = true; g.add(roof);
  box(g, w + 0.5, 0.18, 7.5, pbr("#3a3f48", { rough: 0.5 }), 0, H, -3.5, 0.04);
  // a vertical sign on the front corner
  const sgn = new THREE.Group(); put(g, sgn, w / 2 - 0.35, 3.0, 0.55, 0);
  glowPanel(sgn, 0.5, 2.0, glyphSign(seed * 3 + 1, ["#ffffff", "#ffd23a", "#d8232a", "#1f3a6a"][Math.floor(r() * 4)], ["#d8232a", "#16161c", "#ffffff", "#ffffff"][Math.floor(r() * 4)]), 0, 1.0, 0, 0.25, Math.PI / 2);
  box(sgn, 0.08, 2.1, 0.55, pbr("#d8d4cc"), 0, -0.05, 0, 0.01);
  return { g, sgn };
}
let TILE: { map: THREE.Texture; normal?: THREE.Texture } | null = null;
const tex2 = () => TILE ?? (TILE = { map: canvasTex(256, 256, (c) => { c.fillStyle = "#4a5260"; c.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) { c.fillStyle = j % 2 ? "#566070" : "#434b58"; c.fillRect(0, j * 32, 256, 4); for (let i = 0; i < 8; i++) { c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(i * 32 + (j % 2) * 16, j * 32 + 4, 6, 28); } } }) });
function pole(p: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group(); put(p, g, x, 0, z, 0); const m = pbr("#8a8478", { rough: 0.8 });
  cyl(g, 0.13, 0.17, 9, m, 0, 0, 0, 12); box(g, 2.0, 0.12, 0.12, pbr("#5a554c"), 0, 8.0, 0); box(g, 1.4, 0.1, 0.1, pbr("#5a554c"), 0, 7.2, 0);
  cyl(g, 0.22, 0.22, 0.7, pbr("#7a7f86", { metal: 0.5, rough: 0.4 }), 0.4, 6.0, 0.25, 14);
  return g;
}
function wires(p: THREE.Object3D, pts: THREE.Vector3[], y: number) {
  const m = new THREE.MeshStandardMaterial({ color: "#1a1a1c", roughness: 0.8 });
  for (let i = 0; i < pts.length - 1; i++) for (const dx of [-0.9, -0.3, 0.3, 0.9]) {
    const a = pts[i].clone().add(new THREE.Vector3(dx, y, 0)), b = pts[i + 1].clone().add(new THREE.Vector3(dx, y, 0));
    const mid = a.clone().lerp(b, 0.5); mid.y -= 0.55;
    const c = new THREE.QuadraticBezierCurve3(a, mid, b); const t = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.018, 5), m); p.add(t);
  }
}
function vending(p: THREE.Object3D, x: number, z: number, ry: number, col: string) {
  const g = new THREE.Group(); put(p, g, x, 0, z, ry); box(g, 1.0, 1.85, 0.75, pbr(col, { rough: 0.35 }), 0, 0, 0, 0.04);
  glowPanel(g, 0.8, 0.75, canvasTex(256, 240, (c) => { c.fillStyle = "#f4f6f8"; c.fillRect(0, 0, 256, 240); const cols = ["#d8232a", "#2f6fd0", "#2fa36b", "#ffb020", "#16161c", "#e85d9e"];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { c.fillStyle = cols[(i + j * 2) % 6]; c.fillRect(14 + i * 39, 20 + j * 74, 24, 48); c.fillStyle = "#ffffff"; c.fillRect(14 + i * 39, 30 + j * 74, 24, 8); } }), 0, 1.3, 0.38, 1.0);
  box(g, 0.8, 0.25, 0.05, pbr("#1b1b1f"), 0, 0.25, 0.37);
}
export function buildKobe(): Kobe {
  const R = new THREE.Group();
  plane(R, 7, 90, pbrTex(T.asphalt(), 2, 26, { rough: 0.85, tint: "#c8c4be" }), 0, 0, -20, 0, -Math.PI / 2);
  for (const s of [-1, 1]) { plane(R, 1.4, 90, pbrTex(T.slabs(), 0.6, 26, { rough: 0.85 }), s * 4.2, 0.08, -20, 0, -Math.PI / 2); box(R, 0.2, 0.1, 90, pbr("#9a9890"), s * 3.5, 0, -20); }
  const lines = canvasTex(64, 512, (c) => { c.clearRect(0, 0, 64, 512); c.fillStyle = "#f2efe6"; c.fillRect(4, 0, 6, 512); c.fillRect(54, 0, 6, 512); });
  plane(R, 6.6, 90, new THREE.MeshStandardMaterial({ map: lines, transparent: true, roughness: 0.8 }), 0, 0.01, -20, 0, -Math.PI / 2);
  const houses: THREE.Group[] = [], signs: THREE.Object3D[] = []; let s = 3;
  for (const side of [-1, 1]) { let z = 12; while (z > -60) { const w = 4.5 + rng(s)() * 3; const h = house(R, side * 4.9, z - w / 2, w, side, s++); houses.push(h.g); signs.push(h.sgn); z -= w + 0.15; } }
  const poles: THREE.Group[] = [], pp: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i++) { const z = 8 - i * 11; poles.push(pole(R, 3.7, z)); pp.push(new THREE.Vector3(3.7, 0, z)); }
  wires(R, pp, 8.05); wires(R, pp, 7.25);
  vending(R, -3.9, 3.2, Math.PI / 2, "#d8232a"); vending(R, -3.9, 2.0, Math.PI / 2, "#2f6fd0"); vending(R, 3.95, -6.5, -Math.PI / 2, "#f4f2ec");
  // red paper lanterns at an izakaya
  for (const z of [-2.4, -3.6]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), pbr("#e0262b", { emissive: "#ff5a30", ei: 1.2 })); l.scale.y = 1.3; l.position.set(-3.7, 2.4, z); R.add(l); }
  // hills at the end of the street (Rokko) and a hazy dawn
  const hill = new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#7a8aa8", roughness: 1 })); hill.scale.set(3.4, 0.3, 1); hill.position.set(0, -2, -230); (hill.material as THREE.MeshStandardMaterial).color.set("#8fa6b8"); R.add(hill);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(5, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 1,
    map: canvasTex(256, 820, (c) => { c.clearRect(0, 0, 256, 820); const r = rng(21); c.strokeStyle = "#16120f"; c.lineCap = "round"; const go = (x: number, y: number, a: number, w: number, n: number) => { c.lineWidth = w; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * 22; y += Math.sin(a) * 22; c.lineTo(x, y); if (r() < 0.15 && w > 3) go(x, y, a + (r() - 0.5) * 2.4, w * 0.5, 8); } c.stroke(); }; go(128, 820, -Math.PI / 2, 14, 40); }) }));
  crack.position.set(0.3, 0.02, -2); crack.visible = false; R.add(crack);
  return { root: R, houses, signs, poles, crack };
}

// ---------------- Frankfurt airport ----------------
export type Air = { root: THREE.Group; board: Live; jet: THREE.Group };
/** the split-flap departures board; flip 0..1 turns the rows into the concept name */
export function departures(g: CanvasRenderingContext2D, w: number, h: number, t: number, flip: number) {
  g.fillStyle = "#121418"; g.fillRect(0, 0, w, h);
  g.font = FONT(900, h * 0.075); g.fillStyle = "#ffd23a"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("ABFLUG  DEPARTURES", w * 0.03, h * 0.07);
  const rows = [["08:15", "LONDON", "LH 4730", "A12"], ["08:40", "SINGAPORE", "LH 778", "B44"], ["09:05", "PARIS", "AF 1419", "A20"], ["09:20", "NEW YORK", "LH 400", "B20"], ["09:45", "TOKYO", "JL 408", "B40"], ["10:10", "ROME", "LH 230", "A16"]];
  const big = ["", "ESCALATION", "OF", "COMMITMENT", "", ""];
  const cw = w / 26, chH = h * 0.11, chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  rows.forEach((row, i) => {
    const y = h * (0.2 + i * 0.135), line = (row[0] + " " + row[1].padEnd(11) + row[2].padEnd(8) + row[3]).padEnd(25);
    const target = big[i] ? big[i].padStart(Math.floor((25 + big[i].length) / 2)).padEnd(25) : " ".repeat(25);
    for (let k = 0; k < 25; k++) {
      const x = w * 0.02 + k * cw * 1.0, start = 0.15 + k * 0.012 + i * 0.05, u = (flip - start) / 0.25;
      let ch = line[k];
      if (u >= 1) ch = target[k]; else if (u > 0) ch = chars[Math.floor((t * 30 + k * 7 + i * 3) % chars.length)];
      g.fillStyle = "#23262c"; g.fillRect(x, y - chH / 2, cw * 0.9, chH); g.fillStyle = "#0a0b0d"; g.fillRect(x, y - 1, cw * 0.9, 2);
      if (ch !== " ") { g.font = FONT(800, chH * 0.78); g.textAlign = "center"; g.fillStyle = u >= 1 && big[i] ? "#ffd23a" : "#f2f2ee"; g.fillText(ch, x + cw * 0.45, y + chH * 0.04); }
    }
  });
}
export function buildAirport(): Air {
  const R = new THREE.Group(), W = 26, D = 18, H = 9;
  plane(R, W, D, pbrTex(T.terrazzo("#dedad2"), W / 4, D / 4, { rough: 0.18, env: 1.3 }), 0, 0, -1, 0, -Math.PI / 2);
  const wallM = pbrTex(T.plaster("#f2f0ea"), 6, 2, { rough: 0.85 });
  plane(R, W, H, wallM, 0, H / 2, -10); plane(R, D, H, wallM, -W / 2, H / 2, -1, Math.PI / 2); plane(R, W, H, wallM, 0, H / 2, 8, Math.PI);
  // ceiling: white slats with a long skylight; sun beams through it
  plane(R, W, D, pbr("#f4f4f2", { rough: 0.7 }), 0, H, -1, 0, Math.PI / 2);
  for (let i = 0; i < 26; i++) box(R, 0.12, 0.3, D, pbr("#e8e8e6", { rough: 0.6 }), -W / 2 + 0.5 + i, H - 0.3, -1, 0, false);
  plane(R, 4, D, pbr("#ffffff", { emissive: "#eef6ff", ei: 1.4 }), 2, H - 0.02, -1, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) beam(R, new THREE.Vector3(2.5, H - 0.1, -8 + i * 3.4), new THREE.Vector3(-0.35, -1, 0.1), 2.4, 12, "#fff6e0", 0.12);
  // glass wall on the right onto the apron, with a parked jet
  const gw = new THREE.Group(); put(R, gw, W / 2, 0, -1, -Math.PI / 2); R.add(gw);
  plane(gw, D, H, new THREE.MeshStandardMaterial({ color: "#bcd8ec", transparent: true, opacity: 0.15, roughness: 0.05, metalness: 0.3, depthWrite: false }), 0, H / 2, 0);
  for (let i = 0; i <= 6; i++) box(gw, 0.16, H, 0.25, pbr("#9aa3ad", { metal: 0.7, rough: 0.35 }), -D / 2 + (D * i) / 6, 0, 0.1);
  for (const y of [3, 6]) box(gw, D, 0.12, 0.2, pbr("#9aa3ad", { metal: 0.7, rough: 0.35 }), 0, y, 0.1);
  plane(R, 120, 120, pbr("#8a8d90", { rough: 0.9 }), W / 2 + 60, -0.05, -1, 0, -Math.PI / 2);
  const jet = new THREE.Group(); put(R, jet, W / 2 + 26, 0, -4, 0.35); const white = pbr("#f4f6f8", { rough: 0.3 });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(1.9, 26, 8, 20), white); fus.rotation.z = Math.PI / 2; fus.position.y = 4.2; fus.castShadow = true; jet.add(fus);
  const wing = box(jet, 7, 0.35, 30, white, 1, 3.3, 0, 0.1); wing.rotation.y = 0.15;
  const tail = box(jet, 4.2, 6, 0.3, pbr("#1f3a6a", { rough: 0.35 }), -13, 5.5, 0, 0.1); tail.rotation.z = -0.25;
  for (const z of [-5, 5]) { const e = cyl(jet, 0.9, 0.9, 3, pbr("#d8dce0", { metal: 0.4, rough: 0.3 }), 2, 2.1, z, 18); e.rotation.z = Math.PI / 2; }
  box(jet, 22, 0.5, 0.02, pbr("#1f3a6a"), 0, 4.6, 1.9, 0);
  // the departures board on the back wall, the airport name above
  const board = new Live(1300, 720);
  box(R, 13.6, 7.8, 0.35, pbr("#2a2d34", { rough: 0.4 }), 0, 3.8, -9.8, 0.05);
  glowPanel(R, 13, 7.2, board.tex, 0, 7.7, -9.6, 1.1);
  const nm = canvasTex(2048, 200, (c) => { c.clearRect(0, 0, 2048, 200); c.font = FONT(900, 120); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#1f3a6a"; c.fillText("FLUGHAFEN FRANKFURT", 1024, 104); });
  plane(R, 14, 1.4, new THREE.MeshStandardMaterial({ map: nm, transparent: true, alphaTest: 0.3, roughness: 0.4 }), 0, 1.15 + 0.0, -9.6).position.y = 2.95;
  // check-in desks along the left wall, columns, hanging signs, benches
  for (let i = 0; i < 4; i++) { const z = -6 + i * 3.6; box(R, 1.2, 1.05, 2.4, pbr("#e6e2da", { rough: 0.4 }), -W / 2 + 2.2, 0, z, 0.04); box(R, 0.06, 2.4, 2.2, pbr("#1f3a6a", { rough: 0.4 }), -W / 2 + 1.0, 0.9, z, 0.02);
    glowPanel(R, 1.6, 0.5, canvasTex(320, 100, (c) => { c.fillStyle = "#1f3a6a"; c.fillRect(0, 0, 320, 100); c.font = FONT(900, 54); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(`${101 + i * 4}-${104 + i * 4}`, 160, 54); }), -W / 2 + 1.05, 3.2, z, 0.6, Math.PI / 2); }
  for (const [x, z] of [[-5, -4], [5, -4], [-5, 4], [5, 4]]) cyl(R, 0.45, 0.45, H, pbr("#f4f4f2", { rough: 0.5 }), x, 0, z, 28);
  const hang = (txt: string, x: number, z: number, ry = 0) => { const g = new THREE.Group(); put(R, g, x, 5.6, z, ry); for (const s of [-1, 1]) cyl(g, 0.015, 0.015, 3.4, pbr("#888"), s * 1.2, 0.5, 0, 4, false);
    glowPanel(g, 3.2, 0.7, canvasTex(640, 140, (c) => { c.fillStyle = "#ffd23a"; c.fillRect(0, 0, 640, 140); c.font = FONT(900, 60); c.fillStyle = "#16161c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 320, 74); }), 0, 0.35, 0, 0.7); };
  hang("✈ ABFLUG  GATES B", -3, 1.5); hang("AUSGANG  EXIT →", 6, -3, -0.3);
  for (const x of [-2.5, 2.5]) { box(R, 3.2, 0.08, 0.6, pbr("#3a3f48", { metal: 0.5, rough: 0.4 }), x, 0.45, 5.5, 0.03); for (const s of [-1, 1]) box(R, 0.08, 0.45, 0.5, pbr("#8a8f96", { metal: 0.7, rough: 0.3 }), x + s * 1.4, 0, 5.5); }
  return { root: R, board, jet };
}
export { GLASS, windowUnit };
