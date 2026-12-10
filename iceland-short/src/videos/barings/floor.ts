// The Singapore trading floor, built as a doll's house over a cross-section of the ground:
//   room x -12..12, z -10..6 (the front, z = 6, is open), floor at y 0, ceiling 6.2. An octagonal stepped pit in the
//   middle, the big price boards + NIKKEI 225 chart on the back wall, booths with 1995 CRT screens, windows on the left
//   wall onto Singapore towers. Under the floor: soil strata cut clean at z = 6, and the secret account: a shaft under
//   the trader's desk (x -6.5) that grows deeper (hole(d)), lit by red lanterns, with an "88888" sign, a ladder marked
//   QUIT, and a chute down which the red LOSS crates slide.
import * as THREE from "three";
import { T, pbr, pbrTex, box, cyl, plane, put, canvasTex, glowPanel, windowUnit, beam, rng, Live, GLASS, worldUV, tex } from "./real";
import { FONT } from "../yahoo/logos";

export const HOLE_X = -6.5, HOLE_W = 5.2, HOLE_Z0 = 0.6, CUT_Z = 6;
/** the chute: top end (under the trapdoor), angle (rad, about z), length */
export const CHUTE: [number, number, number] = [HOLE_X - 1.3, -0.2, 3.6], CHUTE_A = -1.15, CHUTE_L = 6.2;
const RW = 24, RD = 16, RH = 6.2;

/** soil strata for the cut face: grass + topsoil, brown clays, sand band, pebbles, roots (world-space UVs, 1 unit = 1 m / 16) */
const soil = () => tex("soil", 512, 1024, (g, w, h, r) => {
  const bands: [number, string][] = [[0, "#5a4230"], [0.06, "#6f5640"], [0.2, "#806650"], [0.33, "#957a5e"], [0.42, "#b59c7c"], [0.47, "#7e6650"], [0.62, "#6c5442"], [0.78, "#5c4636"], [0.9, "#4c3a2e"], [1, "#4c3a2e"]];
  for (let i = 0; i < bands.length - 1; i++) { const y0 = bands[i][0] * h, y1 = bands[i + 1][0] * h; const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, bands[i][1]); gr.addColorStop(1, bands[i + 1][1]); g.fillStyle = gr; g.fillRect(0, y0, w, y1 - y0 + 1); }
  for (let i = 0; i < 26000; i++) { const v = r() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${0.07 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); }
  for (let i = 0; i < 260; i++) { const x = r() * w, y = h * (0.08 + r() * 0.9), s = 2 + r() * 7; g.fillStyle = ["#9a8a78", "#b8aa98", "#7a6a5a", "#c8bca8"][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(60,35,20,0.6)"; for (let i = 0; i < 30; i++) { g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * w, y = r() * h * 0.15; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 20; y += 6 + r() * 10; g.lineTo(x, y); } g.stroke(); }
}, (g, w, h, r) => { for (let i = 0; i < 260; i++) { const x = r() * w, y = h * (0.08 + r() * 0.9), s = 2 + r() * 7; g.fillStyle = "#e0e0e0"; g.beginPath(); g.ellipse(x, y, s, s * 0.7, 0, 0, 7); g.fill(); } for (let i = 0; i < 20000; i++) { const v = r() < 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${0.4 * r()})`; g.fillRect(r() * w, r() * h, 2, 2); } }, 2.5);

/** LED price board (amber/green/red dot-matrix rows) */
function priceBoard(g: CanvasRenderingContext2D, w: number, h: number, t: number, crash: number) {
  g.fillStyle = "#0b0d10"; g.fillRect(0, 0, w, h);
  const rows = [["NIKKEI 225", 19.2], ["JGB 10Y", 0.3], ["EURO YEN", 0.1], ["NK MAR95", 19.1], ["NK JUN95", 19.0], ["SGX BOND", -0.2]] as [string, number][];
  const r = rng(Math.floor(t * 4) + 3);
  g.font = FONT(800, h / 9); g.textBaseline = "middle";
  rows.forEach(([nm, v], i) => {
    const y = h * (0.12 + i * 0.152), down = crash > 0 && i !== 1 && i !== 5;
    g.fillStyle = "#ffb020"; g.textAlign = "left"; g.fillText(nm, w * 0.03, y);
    const val = down ? (v * 1000 - crash * (900 + i * 70)) : v * 1000 + (r() - 0.5) * 30;
    g.fillStyle = "#e9e3c8"; g.textAlign = "right"; g.fillText(val.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ","), w * 0.66, y);
    const ch = down ? -crash * (900 + i * 70) : (r() - 0.4) * 60;
    g.fillStyle = ch < 0 ? "#ff3b30" : "#36e070"; g.fillText((ch < 0 ? "▼ " : "▲ ") + Math.abs(ch).toFixed(0), w * 0.97, y);
  });
  // LED dot mask
  g.fillStyle = "rgba(0,0,0,0.35)"; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5); for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1.5, h);
}
/** the NIKKEI chart: wobbles up, then (crash 0..1) plunges */
export function nikkeiChart(g: CanvasRenderingContext2D, w: number, h: number, t: number, crash: number, label = "NIKKEI 225") {
  g.fillStyle = "#06101c"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(90,140,200,0.25)"; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, (h * i) / 6); g.lineTo(w, (h * i) / 6); g.stroke(); g.beginPath(); g.moveTo((w * i) / 6, 0); g.lineTo((w * i) / 6, h); g.stroke(); }
  g.font = FONT(900, h * 0.1); g.fillStyle = "#e9eef5"; g.textAlign = "left"; g.textBaseline = "top"; g.fillText(label, w * 0.04, h * 0.05);
  const N = 60, pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N; let v = 0.45 + 0.08 * Math.sin(u * 13 + t * 2) + 0.05 * Math.sin(u * 31 + t * 3) - u * 0.05;
    if (crash > 0 && u > 0.55) v -= crash * ((u - 0.55) / 0.45) ** 1.3 * 0.7;
    pts.push([w * (0.04 + u * 0.92), h * (1 - Math.max(0.04, Math.min(0.92, v)))]);
  }
  const col = crash > 0.05 ? "#ff3b30" : "#36e070";
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, crash > 0.05 ? "rgba(255,59,48,0.35)" : "rgba(54,224,112,0.35)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(pts[0][0], h); for (const p of pts) g.lineTo(p[0], p[1]); g.lineTo(pts[N][0], h); g.fill();
  g.strokeStyle = col; g.lineWidth = h * 0.02; g.lineJoin = "round"; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
  if (crash > 0.05) { g.font = FONT(900, h * 0.16); g.fillStyle = "#ff3b30"; g.textAlign = "right"; g.fillText("▼ CRASH", w * 0.96, h * 0.05); }
}
/** 1995 CRT monitor: beige rounded box with a glowing screen (screen texture given) */
function crt(p: THREE.Object3D, x: number, y: number, z: number, ry: number, t: THREE.Texture, s = 1) {
  const g = new THREE.Group(); put(p, g, x, y, z, ry); g.scale.setScalar(s);
  const beige = pbr("#d9d2bf", { rough: 0.55 });
  box(g, 0.5, 0.42, 0.5, beige, 0, 0.08, -0.05, 0.06); box(g, 0.3, 0.08, 0.3, beige, 0, 0, -0.05, 0.02);
  glowPanel(g, 0.4, 0.31, t, 0, 0.3, 0.205, 1.1);
  return g;
}
const screenTex = (seed: number, col = "#36e070") => canvasTex(256, 192, (c) => { const r = rng(seed); c.fillStyle = "#04140a"; c.fillRect(0, 0, 256, 192); c.font = FONT(800, 15); c.fillStyle = col;
  for (let i = 0; i < 9; i++) { c.fillText(["NK", "JGB", "EY", "SGX", "NKM", "ACC"][Math.floor(r() * 6)] + "  " + (10000 + r() * 9000).toFixed(0) + "  " + (r() < 0.5 ? "+" : "-") + (r() * 90).toFixed(0), 10, 22 + i * 19); } });

export type Floor = {
  root: THREE.Group; board: Live; chart: Live; desk: Live; deskScreen: THREE.Object3D;
  hole: (depth: number) => void; crates: THREE.InstancedMesh; holeSign: Live; holeSignMesh: THREE.Mesh; quit: THREE.Object3D; trap: THREE.Object3D; light: THREE.PointLight;
  bigSign: Live; bigSignMesh: THREE.Mesh; lanterns: THREE.Object3D; chartMesh: THREE.Mesh;
};
export function buildFloor(): Floor {
  const R = new THREE.Group();
  // ---------- the room ----------
  const carpet = pbrTex(T.carpet("#5a6478"), 12, 8, { rough: 0.95 }); plane(R, RW, RD, carpet, 0, 0, -2, 0, -Math.PI / 2);
  const ceil = pbrTex(T.ceiling(), RW / 1.2, RD / 1.2, { rough: 0.9 }); plane(R, RW, RD, ceil, 0, RH, -2, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) plane(R, 1.2, 0.6, pbr("#ffffff", { emissive: "#f4f8ff", ei: 1.6 }), -10 + i * 4, RH - 0.01, -8.5 + j * 4, 0, Math.PI / 2);
  const wallM = pbrTex(T.plaster("#e8e6e0"), 6, 2, { rough: 0.9 });
  plane(R, RW, RH, wallM, 0, RH / 2, -10); // back
  plane(R, RD, RH, wallM, RW / 2, RH / 2, -2, -Math.PI / 2); // right
  // left wall: windows onto the city (bands of wall above / below, mullions)
  const lw = new THREE.Group(); put(R, lw, -RW / 2, 0, -2, Math.PI / 2);
  plane(lw, RD, 1.0, wallM, 0, 0.5, 0); plane(lw, RD, 1.0, wallM, 0, RH - 0.5, 0);
  for (let i = 0; i <= 6; i++) box(lw, 0.14, RH - 2, 0.2, pbr("#9aa3ad", { metal: 0.7, rough: 0.35 }), -RD / 2 + (RD * i) / 6, 1.0, 0.0, 0.01);
  box(lw, RD, 0.12, 0.3, pbr("#c9ccd0", { rough: 0.5 }), 0, 0.94, 0.1);
  const skin = new THREE.MeshStandardMaterial({ color: "#a8c8e0", transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false });
  plane(lw, RD, RH - 2, skin, 0, RH / 2, -0.05);
  for (let i = 0; i < 6; i++) beam(R, new THREE.Vector3(-RW / 2 + 0.2, RH - 1.2, -9 + i * 2.7), new THREE.Vector3(1, -0.55, -0.15), 2.2, 11, "#fff4dc", 0.1);
  // skirting + cut edges of the slab and walls (clean concrete band on the doll's-house cut)
  const conc = pbr("#d8d6d0", { rough: 0.85 });
  box(R, RW + 1, 0.5, 0.4, conc, 0, -0.5, CUT_Z - 0.2); box(R, RW + 1, 0.4, 0.4, conc, 0, RH, CUT_Z - 0.2);
  box(R, 0.5, RH + 0.4, RD + 0.4, conc, -RW / 2 - 0.25, 0, -2, 0); box(R, 0.5, RH + 0.4, RD + 0.4, conc, RW / 2 + 0.25, 0, -2, 0);
  box(R, RW + 1, 0.5, RD + 0.4, conc, 0, RH, -2); box(R, RW + 1, RH + 0.4, 0.4, conc, 0, 0, -10.2);
  // back wall: the price board, the chart, clocks, the exchange name in steel letters
  const board = new Live(1600, 400), chart = new Live(1024, 640);
  box(R, 15.4, 3.2, 0.25, pbr("#15171c", { rough: 0.4 }), -1.6, 1.9, -9.85, 0.03);
  glowPanel(R, 15, 2.85, board.tex, -1.6, 3.5, -9.7, 1.25);
  box(R, 6.0, 3.9, 0.25, pbr("#15171c", { rough: 0.4 }), 8.4, 1.55, -9.85, 0.03);
  const chartMesh = glowPanel(R, 5.7, 3.6, chart.tex, 8.4, 3.5, -9.7, 1.15); chartMesh.name = "chart";
  const name = canvasTex(2048, 160, (c) => { c.clearRect(0, 0, 2048, 160); c.font = FONT(900, 92); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#c9ced6"; c.fillText("SINGAPORE INTERNATIONAL MONETARY EXCHANGE", 1024, 84); });
  plane(R, 15, 1.15, new THREE.MeshStandardMaterial({ map: name, transparent: true, metalness: 0.85, roughness: 0.3, alphaTest: 0.3 }), -1.6, 5.45, -9.86);
  for (const [i, city] of ["TOKYO", "SINGAPORE", "LONDON", "NEW YORK"].entries()) {
    const x = 5.9 + i * 1.7, cl = canvasTex(256, 300, (c) => { c.clearRect(0, 0, 256, 300); c.fillStyle = "#f4f2ec"; c.beginPath(); c.arc(128, 118, 106, 0, 7); c.fill(); c.lineWidth = 12; c.strokeStyle = "#1b1d22"; c.stroke();
      const hr = [8, 7, 23, 10][i], a1 = ((hr % 12) / 12) * Math.PI * 2 - Math.PI / 2, a2 = -Math.PI / 2 + 0.6; c.lineCap = "round"; c.lineWidth = 10; c.beginPath(); c.moveTo(128, 118); c.lineTo(128 + Math.cos(a1) * 56, 118 + Math.sin(a1) * 56); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(128, 118); c.lineTo(128 + Math.cos(a2) * 84, 118 + Math.sin(a2) * 84); c.stroke();
      c.font = FONT(800, 30); c.fillStyle = "#c9ced6"; c.textAlign = "center"; c.fillText(city, 128, 280); });
    plane(R, 1.3, 1.52, new THREE.MeshStandardMaterial({ map: cl, transparent: true, alphaTest: 0.3, roughness: 0.5 }), x, 5.4, -9.85);
  }
  // the pit: octagonal tiers stepping up outward, brass rail on top
  const prof = [[2.4, 0], [2.4, 0.22], [3.2, 0.22], [3.2, 0.44], [4.0, 0.44], [4.0, 0.66], [4.9, 0.66], [4.9, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const pit = new THREE.Mesh(new THREE.LatheGeometry(prof, 8), pbrTex(T.carpet("#3c4a66"), 4, 1, { rough: 0.95 })); pit.rotation.y = Math.PI / 8; pit.position.set(1.5, 0, -3.5); pit.receiveShadow = pit.castShadow = true; R.add(pit);
  for (const [r0, y] of [[3.2, 0.22], [4.0, 0.44], [4.9, 0.66]] as [number, number][]) { const e = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(r0 - 0.03, y - 0.03), new THREE.Vector2(r0 + 0.01, y + 0.005)], 8), pbr("#c9a24a", { metal: 1, rough: 0.3 })); e.rotation.y = Math.PI / 8; e.position.copy(pit.position); R.add(e); }
  // booths along the right wall and the back-left corner: desks, CRTs, phones, papers
  const lam = pbr("#ece8de", { rough: 0.5 }), dark = pbr("#2a2d34", { rough: 0.5 });
  const desk = (x: number, z: number, ry: number, n: number, seed: number) => {
    const g = new THREE.Group(); put(R, g, x, 0, z, ry);
    box(g, n * 1.3, 0.06, 0.9, lam, 0, 0.76, 0, 0.02); box(g, n * 1.3, 0.72, 0.06, pbr("#5a6478", { rough: 0.6 }), 0, 0.02, -0.42, 0.01);
    box(g, n * 1.3, 1.0, 0.06, pbr("#7a8498", { rough: 0.8 }), 0, 0.8, -0.45, 0.02);
    for (let i = 0; i < n; i++) { const xx = -n * 0.65 + 0.65 + i * 1.3; crt(g, xx - 0.15, 0.82, -0.15, 0, screenTex(seed + i, i % 3 === 2 ? "#ffb020" : "#36e070"));
      box(g, 0.2, 0.08, 0.26, dark, xx + 0.38, 0.82, 0.1, 0.03); box(g, 0.24, 0.01, 0.32, pbr("#f4f2ec"), xx + 0.05, 0.82, 0.24, 0, false); }
    return g;
  };
  desk(RW / 2 - 0.6, -5, -Math.PI / 2, 5, 10); desk(RW / 2 - 0.6, 2.2, -Math.PI / 2, 3, 20); desk(-6.5, -8.8, 0, 3, 30); desk(-10.6, -4.2, Math.PI / 2, 3, 40);
  // the trader's own desk, front left, right above the shaft (his screen is live)
  const own = new THREE.Group(); put(R, own, HOLE_X + 0.6, 0, 2.6, 0.25);
  box(own, 2.0, 0.06, 0.9, lam, 0, 0.76, 0, 0.02); box(own, 2.0, 0.72, 0.06, pbr("#5a6478", { rough: 0.6 }), 0, 0.02, -0.42, 0.01);
  const deskT = new Live(512, 384); const ds = crt(own, -0.3, 0.82, -0.12, 0, deskT.tex, 1.25);
  box(own, 0.42, 0.03, 0.16, pbr("#d9d2bf"), -0.3, 0.82, 0.25, 0.01); box(own, 0.2, 0.08, 0.26, dark, 0.55, 0.82, 0.1, 0.03);
  // ---------- Singapore outside the windows ----------
  const towers = new THREE.Group(); R.add(towers); const r = rng(77);
  const gl = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.15, metalness: 0.6, envMapIntensity: 1.4 });
  for (let i = 0; i < 18; i++) { const x = -34 - r() * 50, z = -50 + i * 4 + r() * 2, h = 20 + r() * 60, w = 5 + r() * 6;
    const m = box(towers, w, h, w, gl(["#7fa6c4", "#8fb4c9", "#b8c9d4", "#6f93b0", "#d0d8de"][i % 5]), x, 0, z, 0.2, false);
    m.receiveShadow = false; if (r() < 0.5) box(towers, w * 1.04, 0.5, w * 1.04, pbr("#e8ecef"), x, h * (0.3 + r() * 0.5), z, 0.05, false); }
  for (let i = 0; i < 8; i++) { const x = -17 - r() * 6, z = -14 + i * 2.6; cyl(towers, 0.12, 0.16, 5, pbr("#8a6a4a", { rough: 0.9 }), x, 0, z, 8, false); // palms
    for (let k = 0; k < 7; k++) { const fr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), pbr("#3f8a3a", { rough: 0.8, side: THREE.DoubleSide })); fr.position.set(x, 5, z); fr.rotation.set(-0.5, (k / 7) * Math.PI * 2, 0, "YXZ"); fr.translateX(1.1); towers.add(fr); } }
  // ---------- the ground in cross-section ----------
  const soilM = worldUV(pbrTex(soil(), 1, 1, { rough: 1 }), 1 / 16);
  const E = new THREE.Group(); R.add(E);
  const DEEP = 60, L = -140, Rr = 140, ZB = -30, hx0 = HOLE_X - HOLE_W / 2, hx1 = HOLE_X + HOLE_W / 2;
  box(E, hx0 - L, DEEP, CUT_Z - ZB, soilM, (L + hx0) / 2, -DEEP - 0.5, (CUT_Z + ZB) / 2, 0, false);
  box(E, Rr - hx1, DEEP, CUT_Z - ZB, soilM, (Rr + hx1) / 2, -DEEP - 0.5, (CUT_Z + ZB) / 2, 0, false);
  box(E, HOLE_W, DEEP, HOLE_Z0 - ZB, soilM, HOLE_X, -DEEP - 0.5, (HOLE_Z0 + ZB) / 2, 0, false); // behind the shaft
  const bottom = box(E, HOLE_W, DEEP, CUT_Z - HOLE_Z0, soilM, HOLE_X, -DEEP - 0.5, (CUT_Z + HOLE_Z0) / 2, 0, false); // under the shaft (moves down)
  // grass verge either side of the building, on top of the cut
  const grass = pbrTex(tex("grassTop", 256, 256, (g, w, h, rr) => { g.fillStyle = "#5f9a3a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = rr() < 0.5 ? "rgba(140,200,90,0.35)" : "rgba(40,90,30,0.3)"; g.fillRect(rr() * w, rr() * h, 2, 3); } }), 8, 6, { rough: 0.95 });
  for (const [x0, x1] of [[L, -RW / 2 - 0.5], [RW / 2 + 0.5, Rr]]) { box(E, x1 - x0, 0.5, CUT_Z - ZB, grass, (x0 + x1) / 2, -0.5, (CUT_Z + ZB) / 2, 0, false); }
  // the shaft: back wall lit warm, red lanterns, the 88888 sign, a ladder to the trapdoor marked QUIT, the chute, crates
  const holeSign = new Live(1024, 400);
  const sg = glowPanel(R, 3.6, 1.4, holeSign.tex, HOLE_X, -2.2, HOLE_Z0 + 0.05, 0.9); sg.name = "holeSign";
  const lanterns = new THREE.Group(); R.add(lanterns);
  const lanM = pbr("#e0262b", { emissive: "#ff3a20", ei: 1.4, rough: 0.5 }), goldM = pbr("#e0b040", { metal: 1, rough: 0.3 });
  for (const [x, y, z] of [[HOLE_X - 1.7, -0.9, 2.2], [HOLE_X + 1.7, -1.2, 3.0], [HOLE_X - 1.5, -4.6, 1.6], [HOLE_X + 1.6, -5.0, 2.4], [HOLE_X - 1.6, -8.6, 2.0], [HOLE_X + 1.5, -9.2, 1.4], [HOLE_X, -12.5, 2.8], [HOLE_X - 1.4, -16, 2.0], [HOLE_X + 1.5, -19.6, 1.8], [HOLE_X - 1.2, -23, 2.4]]) {
    cyl(lanterns, 0.01, 0.01, 1.0, pbr("#222"), x, y, z, 4, false);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), lanM); b.scale.y = 0.85; b.position.set(x, y - 0.1, z); lanterns.add(b);
    cyl(lanterns, 0.2, 0.2, 0.08, goldM, x, y + 0.18, z, 12, false); cyl(lanterns, 0.2, 0.2, 0.08, goldM, x, y - 0.46, z, 12, false);
    const ts = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.32, 8), pbr("#ffcc33", { emissive: "#ffaa00", ei: 0.4 })); ts.position.set(x, y - 0.66, z); lanterns.add(ts);
  }
  const light = new THREE.PointLight("#ff9a5a", 0, 30, 1.2); light.position.set(HOLE_X, -3, 3.5); R.add(light);
  // trapdoor + chute from the trader's desk down into the shaft
  const trap = new THREE.Group(); R.add(trap);
  box(trap, 1.6, 0.04, 1.6, pbr("#111317", { rough: 0.9 }), HOLE_X, 0.005, 3.6, 0, false);
  const chute = new THREE.Group(); put(trap, chute, CHUTE[0], CHUTE[1], CHUTE[2], 0); chute.rotation.z = CHUTE_A;
  const steel = pbr("#a8adb5", { metal: 0.85, rough: 0.35 });
  box(chute, CHUTE_L, 0.06, 1.1, steel, CHUTE_L / 2, -0.06, 0, 0.01); box(chute, CHUTE_L, 0.4, 0.05, steel, CHUTE_L / 2, -0.06, -0.55); box(chute, CHUTE_L, 0.4, 0.05, steel, CHUTE_L / 2, -0.06, 0.55);
  // ladder up the back of the shaft, with a QUIT sign at the top
  const quit = new THREE.Group(); R.add(quit);
  const wood = pbr("#b98a52", { rough: 0.7 });
  for (const s of [-1, 1]) box(quit, 0.1, 26, 0.1, wood, HOLE_X + 1.6 + s * 0.3, -26, 1.2);
  for (let i = 0; i < 52; i++) box(quit, 0.6, 0.06, 0.08, wood, HOLE_X + 1.6, -25.6 + i * 0.5, 1.2, 0, false);
  glowPanel(quit, 1.4, 0.6, canvasTex(420, 180, (c) => { c.fillStyle = "#f4f2ec"; c.fillRect(0, 0, 420, 180); c.lineWidth = 14; c.strokeStyle = "#1a1d22"; c.strokeRect(7, 7, 406, 166); c.font = FONT(900, 120); c.fillStyle = "#2f8a4c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("QUIT", 210, 96); }), HOLE_X + 1.6, -0.9, 1.32, 0.35);
  // LOSS crates (instanced): positions set per frame
  const crateT = canvasTex(256, 256, (c) => { c.fillStyle = "#c8282e"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#7a1418"; c.lineWidth = 16; c.strokeRect(8, 8, 240, 240); c.beginPath(); c.moveTo(8, 8); c.lineTo(248, 248); c.stroke();
    c.fillStyle = "#ffffff"; c.fillRect(30, 96, 196, 64); c.font = FONT(900, 52); c.fillStyle = "#c8282e"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("LOSS", 128, 130); });
  const crates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({ map: crateT, roughness: 0.7 }), 200);
  crates.castShadow = crates.receiveShadow = true; crates.count = 0; R.add(crates);
  // the hole itself: the block under the shaft drops to -depth; side walls of the shaft are the neighbouring blocks
  const hole = (d: number) => { bottom.position.y = -d - DEEP / 2; };
  hole(3);
  // a big sign that can show any line (the concept, the total)
  const bigSign = new Live(1024, 400);
  const bigSignMesh = glowPanel(R, 4.2, 1.64, bigSign.tex, HOLE_X, -12.5, HOLE_Z0 + 0.05, 1.0); bigSignMesh.visible = false;
  return { root: R, board, chart, desk: deskT, deskScreen: ds, hole, crates, holeSign, holeSignMesh: sg, quit, trap, light, bigSign, bigSignMesh, lanterns, chartMesh };
}
export { GLASS };
