// Ron's digital tire pressure gauge (shots 8, 13, 18-22, 25, 26, 29): a moulded handheld body (graphite faceplate,
// orange rubber bumper), a recessed backlit LCD with big 7-segment digits, a bar graph with a printed red WARN band
// at 26 PSI, two rubber buttons, a chrome stem bent 30 degrees and a brass/chrome dual-seal chuck.
//
//   const g = tireGauge()            // THREE.Group, gauge-local: y up the body (LCD at the top), z out of the display
//   g.userData.setValue(psi, on?)    // redraws the LCD (on = false shows a blank, unpowered screen)
//   g.userData.grip                  // Object3D where the palm wraps the body (thumb on the face, fingers on the back)
//   g.userData.tip                   // Object3D at the chuck mouth (put this on the valve stem)
// Size: 64 x 100 x 27 mm body, 212 mm overall. The digits are 21 mm tall (about a third of the body width).
import * as THREE from "three";
import { cnv, ctx2, canTex, slab, rubber, chrome, brass, plastic, finish, FONT, rrPath, mesh } from "./wprops_util";

const LW = 640, LH = 400;   // LCD canvas
// 7-segment digit: segments a..g as polygons in a 1 x 2 box
const SEG: Record<string, number[]> = { "0": [1, 1, 1, 1, 1, 1, 0], "1": [0, 1, 1, 0, 0, 0, 0], "2": [1, 1, 0, 1, 1, 0, 1], "3": [1, 1, 1, 1, 0, 0, 1], "4": [0, 1, 1, 0, 0, 1, 1],
  "5": [1, 0, 1, 1, 0, 1, 1], "6": [1, 0, 1, 1, 1, 1, 1], "7": [1, 1, 1, 0, 0, 0, 0], "8": [1, 1, 1, 1, 1, 1, 1], "9": [1, 1, 1, 1, 0, 1, 1], "-": [0, 0, 0, 0, 0, 0, 1], " ": [0, 0, 0, 0, 0, 0, 0] };
function seg7(g: CanvasRenderingContext2D, ch: string, x: number, y: number, w: number, h: number, on: string, off: string) {
  const t = w * 0.2, sk = w * 0.12, s = SEG[ch] ?? SEG[" "], hh = h / 2;
  const P = (px: number, py: number): [number, number] => [x + px + sk * (1 - py / h), y + py];
  const hor = (py: number) => [P(t * 0.55, py), P(t, py - t / 2), P(w - t, py - t / 2), P(w - t * 0.55, py), P(w - t, py + t / 2), P(t, py + t / 2)];
  const ver = (px: number, y0: number, y1: number) => [P(px, y0 + t * 0.55), P(px + t / 2, y0 + t), P(px + t / 2, y1 - t), P(px, y1 - t * 0.55), P(px - t / 2, y1 - t), P(px - t / 2, y0 + t)];
  const polys = [hor(t / 2), ver(w - t / 2, 0, hh), ver(w - t / 2, hh, h), hor(h - t / 2), ver(t / 2, hh, h), ver(t / 2, 0, hh), hor(hh)];
  polys.forEach((pl, i) => { g.fillStyle = s[i] ? on : off; g.beginPath(); pl.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); });
}
function drawLCD(g: CanvasRenderingContext2D, psi: number, on: boolean) {
  const bgc = g.createLinearGradient(0, 0, 0, LH); bgc.addColorStop(0, on ? "#cfe6c2" : "#7d8a78"); bgc.addColorStop(1, on ? "#b5d6a8" : "#6f7c6b"); g.fillStyle = bgc; g.fillRect(0, 0, LW, LH);
  const ink = on ? "#101a12" : "#2e382d", ghost = on ? "rgba(20,40,20,0.07)" : "rgba(20,40,20,0.05)";
  // big digits: two integer digits + small decimal
  const v = Math.max(0, Math.min(99.9, psi)), ip = Math.floor(v + 1e-6), dp = Math.round((v - ip) * 10) % 10;
  const s = on ? String(ip).padStart(2, " ") : "  ";
  seg7(g, s[0], 40, 30, 150, 236, ink, ghost); seg7(g, s[1], 220, 30, 150, 236, ink, ghost);
  g.fillStyle = on ? ink : ghost; g.fillRect(392, 244, 22, 22);                                   // decimal point
  seg7(g, on ? String(dp) : " ", 428, 130, 74, 136, ink, ghost);
  g.fillStyle = on ? ink : ghost; g.font = `800 52px ${FONT}`; g.fillText("PSI", 520, 120);
  // LOW indicator with a tire symbol (lit at or below the warning line)
  const low = on && psi <= 26.05;
  g.fillStyle = low ? ink : ghost; g.font = `800 40px ${FONT}`; g.fillText("LOW", 522, 200);
  g.strokeStyle = low ? ink : ghost; g.lineWidth = 7; g.beginPath(); g.arc(566, 250, 20, Math.PI * 0.15, Math.PI * 0.85, true); g.stroke(); g.beginPath(); g.moveTo(546, 268); g.lineTo(586, 268); g.stroke();
  // bar graph: 20 segments spanning 20..40 PSI
  for (let i = 0; i < 20; i++) { const x = 40 + i * 28.5, lit = on && 20 + i + 0.5 <= v; g.fillStyle = lit ? ink : ghost; g.fillRect(x, 310, 22, 52); }
}
/** the printed bezel strip under the LCD: scale 20..40 with a red WARN band from 20 to 26 */
function bezelTex() {
  const W = 640, H = 120, c = cnv(W, H), g = ctx2(c); g.fillStyle = "#24272b"; g.fillRect(0, 0, W, H);
  const x0 = 40, step = 28.5, X = (p: number) => x0 + (p - 20) * step;
  g.fillStyle = "#d8261e"; g.fillRect(X(20), 8, X(26) - X(20), 34);
  g.fillStyle = "#fff"; g.font = `900 30px ${FONT}`; g.textBaseline = "middle"; g.fillText("WARN", X(20) + 14, 26);
  g.fillStyle = "#e9e9e6"; for (let p = 20; p <= 40; p++) g.fillRect(X(p) - 1.5, 46, 3, p % 5 ? 10 : 20);
  g.font = `800 30px ${FONT}`; g.textAlign = "center"; for (const p of [20, 25, 30, 35, 40]) g.fillText(String(p), X(p) + 11, 92);
  g.fillStyle = "#d8261e"; g.fillRect(X(26) - 2, 4, 4, 60);
  return canTex(c);
}
function labelTex() {
  const c = cnv(512, 256), g = ctx2(c); g.fillStyle = "#24272b"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#f0f0ec"; g.textAlign = "center"; g.font = `800 34px ${FONT}`; g.fillText("ON/OFF", 128, 240); g.fillText("UNIT", 384, 240);
  g.font = `700 34px ${FONT}`; g.fillStyle = "#f08a24"; g.fillText("DIGITAL TIRE GAUGE", 256, 40); g.fillStyle = "#c9c9c4"; g.font = `600 24px ${FONT}`; g.fillText("0 - 150 PSI  ·  0.5 PSI STEPS", 256, 76);
  return canTex(c);
}
export function tireGauge() {
  const G = new THREE.Group(); G.name = "tireGauge";
  const BW = 0.064, BH = 0.1, BD = 0.027;
  // rubber bumper (orange) and the graphite faceplate shell sitting in it
  const bump = mesh(slab(BW, BH, BD * 0.86, 0.014, 0.004, 10), rubber("#e0701c").clone(), G, 0, 0, -0.0012); (bump.material as THREE.MeshStandardMaterial).normalScale.set(0.22, 0.22);
  const face = mesh(slab(BW - 0.006, BH - 0.006, BD, 0.011, 0.0035, 10), plastic("#2a2d31", 0.42), G, 0, 0, 0.0008);
  face.name = "body";
  // LCD: dark recessed bezel, backlit panel, glass cover
  const lcdW = 0.05, lcdH = 0.031, lcdY = 0.022, zf = 0.0008 + BD / 2;
  mesh(slab(lcdW + 0.006, lcdH + 0.006, 0.0016, 0.003, 0.0006, 6), plastic("#101113", 0.5), G, 0, lcdY, zf + 0.0002);
  const lc = cnv(LW, LH), lg = ctx2(lc), lt = canTex(lc);
  const lcdM = new THREE.MeshStandardMaterial({ map: lt, emissiveMap: lt, emissive: new THREE.Color("#9fcf8a"), emissiveIntensity: 0.55, roughness: 0.6 });
  lcdM.userData.noInk = true;
  mesh(new THREE.PlaneGeometry(lcdW, lcdH), lcdM, G, 0, lcdY, zf + 0.00115);
  const glassM = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.12, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false }); glassM.userData.noInk = true;
  const gl = mesh(new THREE.PlaneGeometry(lcdW + 0.002, lcdH + 0.002), glassM, G, 0, lcdY, zf + 0.0016); gl.castShadow = false;
  // printed WARN scale strip under the LCD
  const bz = new THREE.MeshStandardMaterial({ map: bezelTex(), roughness: 0.5 }); bz.userData.noInk = true;
  mesh(new THREE.PlaneGeometry(lcdW, lcdW * 120 / 640), bz, G, 0, lcdY - lcdH / 2 - 0.0062, zf + 0.0003);
  // label area + two rubber buttons
  const lb = new THREE.MeshStandardMaterial({ map: labelTex(), roughness: 0.5 }); lb.userData.noInk = true;
  mesh(new THREE.PlaneGeometry(0.05, 0.025), lb, G, 0, -0.026, zf + 0.0002);
  for (const bx of [-0.0125, 0.0125]) { const b = mesh(new THREE.CylinderGeometry(0.0048, 0.0052, 0.0028, 24), rubber(bx < 0 ? "#c9561a" : "#3a3d42"), G, bx, -0.0292, zf + 0.0014); b.rotation.x = Math.PI / 2; }
  // lanyard loop at the top
  const loop = mesh(new THREE.TorusGeometry(0.0055, 0.0016, 10, 24), rubber("#e0701c"), G, 0, BH / 2 + 0.002, -0.001); loop.rotation.y = Math.PI / 2;
  // collar, chrome stem with a 30 deg bend, brass hex, chrome chuck with a dark rubber seal
  const col = mesh(new THREE.CylinderGeometry(0.0085, 0.011, 0.012, 24), rubber("#1d1f22"), G, 0, -BH / 2 - 0.004, 0);
  col.name = "collar";
  const stemPath = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -BH / 2 - 0.008, 0), new THREE.Vector3(0, -BH / 2 - 0.05, 0), new THREE.Vector3(0, -BH / 2 - 0.066, -0.003), new THREE.Vector3(0, -BH / 2 - 0.085, -0.014)]);
  mesh(new THREE.TubeGeometry(stemPath, 40, 0.0034, 16, false), chrome(), G);
  const end = stemPath.getPoint(1), tan = stemPath.getTangent(1).normalize();
  const chuck = new THREE.Group(); chuck.position.copy(end); chuck.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), tan); G.add(chuck);
  const prof = [[0.0035, 0], [0.006, 0.001], [0.0062, 0.006], [0.0072, 0.007], [0.0072, 0.019], [0.0066, 0.022], [0.0058, 0.024], [0.0035, 0.0242]].map(([r, y]) => new THREE.Vector2(r, y));
  const ch = mesh(new THREE.LatheGeometry(prof, 32), chrome(), chuck); ch.rotation.x = Math.PI;
  const hex = mesh(new THREE.CylinderGeometry(0.0078, 0.0078, 0.006, 6), brass(), chuck, 0, -0.004, 0);
  hex.name = "hex";
  const seal = mesh(new THREE.TorusGeometry(0.0034, 0.0012, 10, 24), rubber("#111"), chuck, 0, -0.0242, 0); seal.rotation.x = Math.PI / 2;
  const tip = new THREE.Object3D(); tip.position.set(0, -0.0245, 0); chuck.add(tip);
  const grip = new THREE.Object3D(); grip.position.set(0, -0.022, 0); G.add(grip);
  G.userData.grip = grip; G.userData.tip = tip;
  let last = "";
  G.userData.setValue = (psi: number, on = true) => { const k = psi.toFixed(1) + on; if (k === last) return; last = k; drawLCD(lg, psi, on); lt.needsUpdate = true; lcdM.emissiveIntensity = on ? 0.55 : 0; };
  G.userData.setValue(26);
  finish(G); gl.castShadow = false;
  void rrPath;
  return G;
}

/** The sheriff's evidence bag holding a prop (shot 13: Ron's gauge on the cruiser seat). A clear polyethylene zip bag
 *  (wrinkled, soft-edged pillow shape) with a red EVIDENCE print block and a write-on panel. Lies on its back (y up). */
export function evidenceBag(content?: THREE.Object3D) {
  const G = new THREE.Group(); G.name = "evidenceBag";
  const W = 0.2, L = 0.28;
  // pillow-shaped bag: a subdivided plane puffed over the contents, with crinkles
  const geo = new THREE.PlaneGeometry(W, L, 40, 56), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const ex = 1 - Math.pow(Math.abs(x) / (W / 2), 4), ey = 1 - Math.pow(Math.abs(y) / (L / 2), 4);
    const puff = 0.016 * Math.max(0, ex) * Math.max(0, ey) + 0.0012 * Math.sin(x * 260 + y * 90) * Math.sin(y * 180) * ex * ey; p.setZ(i, puff); }
  geo.computeVertexNormals();
  const film = new THREE.MeshPhysicalMaterial({ color: "#f4f8fb", roughness: 0.18, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false });
  film.userData.noInk = true;
  const top = new THREE.Mesh(geo, film); top.rotation.x = -Math.PI / 2; top.position.y = 0.004; top.renderOrder = 4; G.add(top);
  const bot = new THREE.Mesh(new THREE.PlaneGeometry(W, L), film); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.0005; G.add(bot);
  // print: red EVIDENCE band, chain-of-custody lines, zip seal across the top
  const c = cnv(512, 720), g = ctx2(c); g.clearRect(0, 0, 512, 720);
  g.fillStyle = "rgba(200,24,24,0.95)"; g.fillRect(0, 70, 512, 120); g.fillStyle = "#fff"; g.font = `900 92px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("EVIDENCE", 256, 132);
  g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(40, 470, 432, 210); g.strokeStyle = "rgba(200,24,24,0.9)"; g.lineWidth = 4; g.strokeRect(40, 470, 432, 210);
  g.fillStyle = "#b01818"; g.font = `700 26px ${FONT}`; g.textAlign = "left"; ["CASE NO.  2412-07", "ITEM:  TIRE GAUGE", "OFFICER:  D."].forEach((t, i) => g.fillText(t, 58, 510 + i * 58));
  g.fillStyle = "#1b2a6b"; g.font = `italic 600 30px "DejaVu Serif", serif`; g.fillText("Ron's?!", 300, 626);
  g.fillStyle = "rgba(60,60,70,0.55)"; g.fillRect(0, 18, 512, 14);
  const pm = new THREE.MeshStandardMaterial({ map: canTex(c), transparent: true, roughness: 0.4, depthWrite: false }); pm.userData.noInk = true;
  const print = new THREE.Mesh(geo.clone(), pm); print.rotation.x = -Math.PI / 2; print.position.y = 0.0044; print.renderOrder = 5; G.add(print);
  if (content) { content.position.set(0, 0.0135, 0.02); content.rotation.set(-Math.PI / 2, 0, 0.25); G.add(content); }
  finish(G); top.castShadow = false; print.castShadow = false; bot.castShadow = false;
  return G;
}
