// London set: hand-painted canvas textures (windows, shop interiors, fascia signs, the zebra crossing with LOOK RIGHT,
// the rental bay, slate, the clock face, beacon stripes, road signs, the giant price tag). All wording is our own.
import * as THREE from "three";
import { ctex, fit, LAT, jit, pick, asphaltTex } from "../kit";

type G = CanvasRenderingContext2D;
export const SERIF = 'Georgia, "DejaVu Serif", serif';

/** sash-window glass: 0..2 = lit rooms (warm, curtains), 3..4 = dark glass with a sky reflection */
export const winTex = (k: number) => ctex("ln_win" + k, 128, 224, (g, r) => {
  if (k < 3) {
    const gr = g.createLinearGradient(0, 0, 0, 224); gr.addColorStop(0, ["#ffe6ae", "#ffdca4", "#fff0c8"][k]); gr.addColorStop(1, ["#f0a058", "#e48a5e", "#eeb070"][k]);
    g.fillStyle = gr; g.fillRect(0, 0, 128, 224);
    g.fillStyle = "rgba(150,80,40,0.35)"; g.fillRect(46, 78, 36, 28); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(50, 82, 28, 20);
    g.fillStyle = "rgba(110,60,30,0.4)"; g.fillRect(0, 170, 128, 54);
    const rg = g.createRadialGradient(64, 34, 3, 64, 34, 80); rg.addColorStop(0, "rgba(255,255,235,0.95)"); rg.addColorStop(1, "rgba(255,255,235,0)"); g.fillStyle = rg; g.fillRect(0, 0, 128, 224);
    g.fillStyle = "#3a2a20"; g.fillRect(62, 0, 4, 22); g.fillStyle = ["#f6efe0", "#ffe9b0", "#f3d0d8"][k]; g.beginPath(); g.moveTo(48, 36); g.lineTo(80, 36); g.lineTo(72, 20); g.lineTo(56, 20); g.fill();
    const cc = ["#c0392b", "#2e7d4f", "#3a5bb0"][k];
    for (const sd of [0, 1]) { g.save(); if (sd) { g.translate(128, 0); g.scale(-1, 1); }
      g.fillStyle = cc; g.beginPath(); g.moveTo(0, 0); g.lineTo(36, 0); g.quadraticCurveTo(14, 120, 26, 224); g.lineTo(0, 224); g.fill();
      g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 3; for (const x of [8, 18, 27]) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x * 0.5, 120, x * 0.8, 224); g.stroke(); }
      g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(4, 0, 4, 224); g.restore(); }
    g.fillStyle = "#6a4a30"; g.fillRect(0, 0, 128, 7);
  } else {
    const gr = g.createLinearGradient(0, 0, 0, 224); gr.addColorStop(0, k === 3 ? "#b8b4ec" : "#a8c4f0"); gr.addColorStop(0.55, k === 3 ? "#5a5aa0" : "#4a6aa8"); gr.addColorStop(1, "#262a4a");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 224);
    g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.moveTo(10, 224); g.lineTo(60, 0); g.lineTo(84, 0); g.lineTo(34, 224); g.fill();
    g.fillStyle = "rgba(255,255,255,0.12)"; g.beginPath(); g.moveTo(70, 224); g.lineTo(110, 0); g.lineTo(120, 0); g.lineTo(80, 224); g.fill();
    g.fillStyle = "rgba(240,235,225,0.55)"; g.fillRect(0, 0, 128, 40 + r() * 30);
  }
});
/** lit shop interiors seen through the display glass */
export const shopTex = (kind: string) => ctex("ln_shop" + kind, 512, 320, (g, r) => {
  const warm = kind === "pub" ? ["#ffcf7a", "#c8742e"] : ["#fff4dc", "#f2d6a8"];
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, warm[0]); gr.addColorStop(1, warm[1]); g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
  g.fillStyle = "rgba(255,255,255,0.5)"; for (let x = 40; x < 512; x += 120) g.fillRect(x, 6, 60, 8);
  const shelves = (cols: string[]) => { for (let y = 70; y < 250; y += 60) { g.fillStyle = "#8a5a34"; g.fillRect(10, y + 40, 492, 8);
    for (let x = 16; x < 496; x += 14 + r() * 10) { g.fillStyle = pick(r, cols); const h = 18 + r() * 20; g.fillRect(x, y + 40 - h, 10 + r() * 6, h); } } };
  if (kind === "rent") {
    g.fillStyle = "#0f7d6b"; g.fillRect(0, 230, 512, 90); g.fillStyle = "#e9e2d2"; g.fillRect(150, 200, 260, 70); g.fillStyle = "#0f7d6b"; g.fillRect(150, 200, 260, 14);
    const poster = (x: number, y: number, t1: string, t2: string, bg: string) => { g.fillStyle = bg; g.fillRect(x, y, 150, 110); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t1, x + 75, y + 34, 26, 136, LAT, "900"); fit(g, t2, x + 75, y + 78, 22, 136, LAT, "800");
      g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.roundRect(x + 30, y + 92, 90, 12, 6); g.fill(); };
    poster(20, 40, "CARS FROM", "£29 / DAY", "#d8262e"); poster(342, 40, "REMEMBER:", "KEEP LEFT", "#1d5fbf");
    g.fillStyle = "#333"; g.fillRect(250, 130, 60, 44); g.fillStyle = "#9fd0ff"; g.fillRect(254, 134, 52, 34);
  } else if (kind === "cafe") {
    shelves(["#f6c8d8", "#ffe08a", "#c98a5a", "#fff", "#e86a6a"]);
    g.fillStyle = "#6b3e22"; g.fillRect(0, 262, 512, 58); for (let x = 30; x < 512; x += 110) { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x + 30, 262, 34, 8, 0, 0, 7); g.fill(); g.fillStyle = "#e86a6a"; g.beginPath(); g.arc(x + 30, 252, 10, 0, 7); g.fill(); }
  } else if (kind === "pub") {
    shelves(["#2e7d32", "#8d2a1e", "#d8a52a", "#f0e0b0", "#4a2a14"]);
    g.fillStyle = "#4a2410"; g.fillRect(0, 250, 512, 70); g.fillStyle = "#d8a52a"; g.fillRect(0, 250, 512, 8);
    for (let x = 60; x < 512; x += 90) { g.fillStyle = "#c08a2a"; g.fillRect(x, 220, 10, 30); }
  } else if (kind === "maps") {
    g.fillStyle = "#1d5fbf"; g.fillRect(0, 250, 512, 70);
    for (let i = 0; i < 4; i++) { const x = 70 + i * 120, y = 150 + (i % 2) * 20; g.fillStyle = "#6b4a2a"; g.fillRect(x - 4, y + 40, 8, 50); g.fillRect(x - 24, y + 88, 48, 8);
      g.fillStyle = "#3a8fe0"; g.beginPath(); g.arc(x, y, 42, 0, 7); g.fill(); g.fillStyle = "#4cb84a"; g.beginPath(); g.ellipse(x - 12, y - 8, 16, 22, 0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 18, y + 14, 12, 10, 0, 0, 7); g.fill();
      g.strokeStyle = "#d8a52a"; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 48, -2.4, 0.8); g.stroke(); }
    g.fillStyle = "#f4ecd0"; g.fillRect(150, 20, 220, 90); g.strokeStyle = "#3a8fe0"; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(160, 30 + i * 14); g.bezierCurveTo(220, 20 + i * 16, 280, 50 + i * 10, 360, 34 + i * 12); g.stroke(); }
  } else {
    shelves(["#e84a3a", "#3a8fe0", "#ffd23a", "#4cb84a", "#ffffff", "#f08ac0"]);
    g.fillStyle = "#e9e2d2"; g.fillRect(300, 230, 212, 90);
  }
  g.fillStyle = "rgba(255,255,255,0.16)"; g.beginPath(); g.moveTo(0, 320); g.lineTo(120, 0); g.lineTo(170, 0); g.lineTo(50, 320); g.fill();
});
/** a painted fascia board: big name + optional small line */
export const fasciaTex = (key: string, name: string, sub: string, bg: string, fg: string, serif = false, accent = "") => ctex("ln_fas" + key, 1024, 160, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 160); g.strokeStyle = accent || fg; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 140);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  if (sub) { fit(g, name, 512, 64, 84, 940, serif ? SERIF : LAT, serif ? "700" : "900"); g.fillStyle = accent || fg; fit(g, sub, 512, 126, 34, 900, LAT, "800"); }
  else fit(g, name, 512, 84, 100, 940, serif ? SERIF : LAT, serif ? "700" : "900");
});
/** generic flat sign texture with one or two lines */
export const signTex = (key: string, w: number, h: number, bg: string, fg: string, l1: string, l2 = "", border = "") => ctex("ln_sg" + key, w, h, (g) => {
  g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, h, Math.min(w, h) * 0.08); g.fill();
  if (border) { g.strokeStyle = border; g.lineWidth = Math.min(w, h) * 0.06; g.beginPath(); g.roundRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth, Math.min(w, h) * 0.06); g.stroke(); }
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  if (l2) { fit(g, l1, w / 2, h * 0.36, h * 0.3, w * 0.86, LAT, "900"); fit(g, l2, w / 2, h * 0.7, h * 0.24, w * 0.86, LAT, "800"); } else fit(g, l1, w / 2, h / 2 + 2, h * 0.5, w * 0.86, LAT, "900");
});
/** stucco with rusticated (horizontal grooved) courses */
export const rustTex = (base: string) => ctex("ln_rust" + base, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(${r() < 0.6 ? "80,70,60" : "255,255,255"},${0.03 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 5 + r() * 25, 3 + r() * 12, 0, 0, 7); g.fill(); }
  for (let y = 0; y < 256; y += 32) { g.fillStyle = "rgba(60,50,40,0.35)"; g.fillRect(0, y, 256, 3); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, y + 3, 256, 2); }
});
/** slate roof: courses run along v (the ridge direction) so they read across the slope */
export const slateTex = () => ctex("ln_slate", 256, 256, (g, r) => {
  g.fillStyle = "#3e4656"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) for (let y = (x / 32) % 2 ? -16 : 0; y < 256; y += 32) { g.fillStyle = jit(r, "#5d6880", 0.12, 6, 0.15); g.fillRect(x + 2, y + 2, 28, 29); g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x + 2, y + 2, 4, 29); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(120,140,90,0.25)"; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 4, 0, 7); g.fill(); }
});
/** gothic stone panels for the clock tower (tall arched recesses) */
export const stoneTex = () => ctex("ln_stone", 256, 512, (g, r) => {
  g.fillStyle = "#e2cf9e"; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,95,60" : "255,250,230"},${0.04 + r() * 0.06})`; g.fillRect(r() * 256, r() * 512, 4 + r() * 20, 2 + r() * 8); }
  for (let x = 16; x < 256; x += 60) { g.fillStyle = "rgba(110,80,40,0.62)"; g.beginPath(); g.moveTo(x, 500); g.lineTo(x, 70); g.quadraticCurveTo(x + 22, 20, x + 44, 70); g.lineTo(x + 44, 500); g.fill();
    g.fillStyle = "rgba(255,248,220,0.5)"; g.fillRect(x - 3, 40, 3, 470); }
  for (let y = 0; y < 512; y += 128) { g.fillStyle = "rgba(110,85,50,0.5)"; g.fillRect(0, y, 256, 6); }
});
/** clock face: ivory dial, gold rim, roman numerals, hands at ~6:40 */
export const clockTex = () => ctex("ln_clock", 512, 512, (g) => {
  g.fillStyle = "rgba(0,0,0,0)"; g.clearRect(0, 0, 512, 512);
  g.fillStyle = "#d8a52a"; g.beginPath(); g.arc(256, 256, 252, 0, 7); g.fill(); g.fillStyle = "#1c2a4a"; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.fill();
  const gr = g.createRadialGradient(256, 256, 20, 256, 256, 220); gr.addColorStop(0, "#fffbea"); gr.addColorStop(1, "#f6e6b8"); g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 222, 0, 7); g.fill();
  g.fillStyle = "#1c2a4a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 40px ${SERIF}`;
  const N = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  N.forEach((n, i) => { const a = (i / 12) * Math.PI * 2; g.save(); g.translate(256 + Math.sin(a) * 180, 256 - Math.cos(a) * 180); g.rotate(a); g.fillText(n, 0, 0); g.restore(); });
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; g.fillStyle = "#1c2a4a"; g.beginPath(); g.arc(256 + Math.sin(a) * 210, 256 - Math.cos(a) * 210, i % 5 ? 3 : 6, 0, 7); g.fill(); }
  const hand = (a: number, l: number, w: number) => { g.save(); g.translate(256, 256); g.rotate(a); g.fillStyle = "#141018"; g.beginPath(); g.moveTo(-w, 20); g.lineTo(-w * 0.6, -l); g.lineTo(0, -l - 16); g.lineTo(w * 0.6, -l); g.lineTo(w, 20); g.fill(); g.restore(); };
  hand(((6 + 40 / 60) / 12) * Math.PI * 2, 110, 12); hand((40 / 60) * Math.PI * 2, 170, 8);
  g.fillStyle = "#d8a52a"; g.beginPath(); g.arc(256, 256, 14, 0, 7); g.fill();
});
/** Belisha beacon pole: black and white bands */
export const bandTex = () => ctex("ln_band", 32, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#151515" : "#f4f4f0"; g.fillRect(0, i * 32, 32, 32); } });
/** soft round light pool on the pavement (additive) */
export const poolTex = () => ctex("ln_pool", 256, 256, (g) => {
  const rg = g.createRadialGradient(128, 128, 4, 128, 128, 126); rg.addColorStop(0, "rgba(255,214,150,0.85)"); rg.addColorStop(0.5, "rgba(255,190,120,0.3)"); rg.addColorStop(1, "rgba(255,180,110,0)");
  g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
});
const arrow = (g: G, x: number, y: number, len: number, th: number) => { g.beginPath(); g.moveTo(x, y - th / 2); g.lineTo(x + len - th * 1.4, y - th / 2); g.lineTo(x + len - th * 1.4, y - th * 1.3); g.lineTo(x + len, y); g.lineTo(x + len - th * 1.4, y + th * 1.3); g.lineTo(x + len - th * 1.4, y + th / 2); g.lineTo(x, y + th / 2); g.fill(); };
/** the zebra-crossing paint (transparent): 10 m (x) by 20 m (z), centred on the crossing. Canvas x -> world x, canvas y -> world z (top = -z).
 *  Stripes, give-way studs/dashes, kerb + centre zig-zags and LOOK RIGHT -> at both kerbs, each facing the people waiting there. */
export const zebraTex = () => ctex("ln_zebra", 1024, 2048, (g, r) => {
  const PX = 102.4, X = (x: number) => (x + 5) * PX, Y = (z: number) => (z + 10) * PX, paint = "#f7f5ee";
  g.clearRect(0, 0, 1024, 2048); g.fillStyle = paint;
  for (let x = -2.85; x < 2.9; x += 1.2) g.fillRect(X(x), Y(-2.5), 0.62 * PX, 5 * PX);
  for (const z of [-3.2, 3.2]) for (let x = -4.9; x < 4.9; x += 0.9) g.fillRect(X(x), Y(z) - 0.1 * PX, 0.55 * PX, 0.2 * PX);
  g.strokeStyle = paint; g.lineWidth = 0.11 * PX; g.lineJoin = "miter";
  for (const xs of [-4.55, -0.2, 0.2, 4.55]) for (const sg of [-1, 1]) { g.beginPath(); let k = 0; for (let z = 3.6; z <= 10.01; z += 0.8, k++) { const xx = xs + (k % 2 ? 0.28 : -0.28) * (xs < 0 ? 1 : -1); const p = [X(xx), Y(sg * z)]; if (k === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); } g.stroke(); }
  // LOOK / RIGHT -> on two lines (letters 0.6 m tall) at each kerb, upright for the people waiting there:
  // the +x side reads toward -z (letter tops toward -x), the -x side reads toward +z
  for (const sd of [1, -1]) for (const [line, off] of [["LOOK", 3.62], ["RIGHT", 4.24]] as [string, number][]) {
    g.save(); g.translate(X(sd * off), Y(0)); g.rotate(sd > 0 ? -Math.PI / 2 : Math.PI / 2);
    g.textAlign = "left"; g.textBaseline = "middle"; g.font = `900 ${0.46 * PX}px ${LAT}`; const w0 = g.measureText("RIGHT").width, tot = w0 + 1.0 * PX, x0 = -tot / 2;
    g.fillText(line, x0, 0); if (line === "RIGHT") arrow(g, x0 + w0 + 0.16 * PX, 0, 0.84 * PX, 0.17 * PX); g.restore(); }
  // wear
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.5})`; g.fillRect(r() * 1024, r() * 2048, 1 + r() * 3, 1 + r() * 3); }
  g.globalCompositeOperation = "source-over";
});
/** the hire-car bay on the left kerb (2.3 m x 9 m): dashed edge + HIRE CARS ONLY (reads from the road side) */
export const bayTex = () => ctex("ln_bay", 256, 1024, (g, r) => {
  g.clearRect(0, 0, 256, 1024); g.fillStyle = "#f7f5ee";
  for (let y = 10; y < 1014; y += 60) g.fillRect(226, y, 18, 36); g.fillRect(10, 8, 236, 16); g.fillRect(10, 1000, 236, 16);
  g.save(); g.translate(150, 512); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 64px ${LAT}`; g.fillText("HIRE CARS ONLY", 0, 0); g.restore();
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 600; i++) { g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(r() * 256, r() * 1024, 2, 2); } g.globalCompositeOperation = "source-over";
});
/** the yellow BUS STOP box (2.6 m x 14 m) */
export const busBayTex = () => ctex("ln_busbay", 256, 1024, (g) => {
  g.clearRect(0, 0, 256, 1024); g.fillStyle = "#f2c531"; g.fillRect(8, 0, 14, 1024); g.fillRect(8, 0, 240, 14); g.fillRect(8, 1010, 240, 14);
  g.save(); g.translate(130, 512); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 92px ${LAT}`; g.fillText("BUS STOP", 0, 0); g.restore();
});
/** blue KEEP LEFT disc (arrow pointing down-left) */
export const keepLeftTex = () => ctex("ln_keep", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = "#1557c0"; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.fill();
  g.save(); g.translate(128, 128); g.rotate((3 * Math.PI) / 4); g.fillStyle = "#fff"; arrow(g, -80, 0, 160, 34); g.restore();
});
/** gold coin face with a pound sign */
export const coinTex = () => ctex("ln_coin", 128, 128, (g) => {
  g.fillStyle = "#e9b521"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#a87a10"; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke();
  g.fillStyle = "#b8860b"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 70px ${LAT}`; g.fillText("£", 64, 68); g.fillStyle = "rgba(255,255,220,0.5)"; g.fillText("£", 60, 64);
});
/** the giant price tag: £££ + COST: A FORTUNE */
export const tagTex = () => ctex("ln_tag", 512, 768, (g) => {
  g.clearRect(0, 0, 512, 768);
  const shape = () => { g.beginPath(); g.moveTo(256, 10); g.lineTo(500, 190); g.lineTo(500, 740); g.quadraticCurveTo(500, 760, 480, 760); g.lineTo(32, 760); g.quadraticCurveTo(12, 760, 12, 740); g.lineTo(12, 190); g.closePath(); };
  shape(); g.fillStyle = "#fff1b8"; g.fill(); g.lineWidth = 16; g.strokeStyle = "#d8262e"; g.stroke();
  g.fillStyle = "#3a2a1a"; g.beginPath(); g.arc(256, 150, 34, 0, 7); g.fill(); g.fillStyle = "#c8a24a"; g.beginPath(); g.arc(256, 150, 24, 0, 7); g.fill(); g.fillStyle = "#3a2a1a"; g.beginPath(); g.arc(256, 150, 14, 0, 7); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#d8262e"; fit(g, "£££", 256, 330, 210, 440, LAT, "900");
  g.fillStyle = "#141018"; fit(g, "COST:", 256, 500, 110, 440, LAT, "900"); fit(g, "A FORTUNE", 256, 620, 100, 450, LAT, "900");
  g.strokeStyle = "rgba(216,38,46,0.5)"; g.lineWidth = 6; g.setLineDash([18, 12]); g.beginPath(); g.moveTo(40, 420); g.lineTo(472, 420); g.stroke(); g.setLineDash([]);
});
/** UK street name plate (our own names) */
export const streetTex = (key: string, name: string, dist: string) => ctex("ln_st" + key, 512, 160, (g) => {
  g.fillStyle = "#f8f6ef"; g.fillRect(0, 0, 512, 160); g.strokeStyle = "#141018"; g.lineWidth = 8; g.strokeRect(10, 10, 492, 140);
  g.fillStyle = "#141018"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, name, 236, 78, 72, 400, LAT, "900"); g.fillStyle = "#d8262e"; fit(g, dist, 462, 78, 56, 70, LAT, "900");
  g.fillStyle = "#141018"; fit(g, "BOROUGH OF DRIZZLEBY", 256, 136, 18, 300, LAT, "700");
});
/** red phone-box crown fascia */
export const phoneTex = () => signTex("phone", 512, 96, "#141418", "#ffffff", "TELEPHONE");
/** road surface without lines (for the zebra stretch) */
export const plainRoad = (base: string) => asphaltTex(base, "ln");
export const hazardTex = () => ctex("ln_haz", 256, 64, (g) => { for (let i = -2; i < 12; i++) { g.fillStyle = i % 2 ? "#d8262e" : "#ffffff"; g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 64, 0); g.lineTo(i * 32 + 32, 64); g.fill(); } });
export const stripeTex = (a: string, b: string) => ctex("ln_stp" + a + b, 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, 64); } g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 54, 256, 10); });
export const texAniso = (t: THREE.Texture) => { t.anisotropy = 16; return t; };
/** distant terrace facade: brick with a grid of sash windows (some lit) for the street ends */
export const farFacadeTex = (base: string, key: string) => ctex("ln_far" + key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.08)"; g.fillRect(r() * 512, r() * 512, 8, 3); }
  g.fillStyle = "#f3efe6"; g.fillRect(0, 150, 512, 10); g.fillRect(0, 0, 512, 12);
  for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) { const x = 34 + c * 124, y = 186 + row * 108 - (row ? 0 : 0); const litw = r() < 0.45;
    g.fillStyle = "#f3efe6"; g.fillRect(x - 6, y - 6, 68, 92); g.fillStyle = litw ? "#ffc879" : "#4a5a8a"; g.fillRect(x, y, 56, 80); g.fillStyle = "#f3efe6"; g.fillRect(x + 26, y, 4, 80); g.fillRect(x, y + 38, 56, 4); }
  for (let c = 0; c < 4; c++) { const x = 34 + c * 124; g.fillStyle = "#f3efe6"; g.fillRect(x - 6, 40, 68, 92); g.fillStyle = r() < 0.4 ? "#ffc879" : "#4a5a8a"; g.fillRect(x, 46, 56, 80); g.fillStyle = "#f3efe6"; g.fillRect(x + 26, 46, 4, 80); g.fillRect(x, 84, 56, 4); }
});
