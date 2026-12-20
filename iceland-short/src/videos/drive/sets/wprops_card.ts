// Earl's credit card (shots 1 and 7): a modelled ISO/IEC 7810 ID-1 card, 85.60 x 53.98 x 0.76 mm, 3.18 mm corners,
// bevelled edge, clearcoat with fine scratches, an inset gold EMV chip with its contact-pad pattern, an embossed
// (displaced, silver-tipped) dummy number 4000 1234 5678 9010, a fictional bank NORTHWIND FROST BANK and holder
// EARL P. MOSS. The back has a magnetic stripe, a signature panel and the reversed (debossed) embossing.
//
//   const card = creditCard()                 // THREE.Group, card-local: x along the 85.6 mm side, y along 54 mm, z out of the front
//   card.userData.grip  -> Object3D at the thumb pad (front face); grip.userData.finger = the finger pad on the back
//   card.userData.edge  -> Object3D at the centre of the scraping (bottom long) edge; edge direction = card +x
//   scrapeRig(fg, card, path, o)  ->  { update(t) }: poses the card on the frosted pane with its edge touching the glass,
//        clears the frost exactly along the swept edge (mask repainted from the path every frame), throws curled shavings.
import * as THREE from "three";
import { cnv, ctx2, canTex, normalCanvas, rnd, rrPath, slab, finish, FONT, clamp01, smooth } from "./wprops_util";
import { FrostGlass, ScrapeSeg } from "./wprops_frost";

export const CARD = { W: 0.0856, H: 0.05398, T: 0.00076, R: 0.00318 };
const PX = 24;   // texture pixels per mm (2054 x 1296 front texture)
const TW = Math.round(85.6 * PX), TH = Math.round(53.98 * PX);
const mm = (v: number) => v * PX;
const NUMBER = "4000 1234 5678 9010";

// ---------------------------------------------------------------- textures
type CardTex = { front: THREE.Texture; frontORM: THREE.Texture; frontN: THREE.Texture; ccRough: THREE.Texture; back: THREE.Texture; backORM: THREE.Texture; backN: THREE.Texture; emboss: HTMLCanvasElement; chip: THREE.Texture; chipN: THREE.Texture; chipORM: THREE.Texture };
let CT: CardTex | null = null;
/** the raised characters (front, card-texture space, white = raised) */
function embossLayer() {
  const c = cnv(TW, TH), g = ctx2(c); g.fillStyle = "#000"; g.fillRect(0, 0, TW, TH); g.fillStyle = "#fff";
  g.textBaseline = "alphabetic";
  // number: ISO 7811 position (baseline ~ 21.4 mm from the bottom), 4 groups, OCR-like mono
  g.font = `bold ${mm(5.0)}px "DejaVu Sans Mono", monospace`;
  const groups = NUMBER.split(" "); let x = mm(9.0);
  for (const gr of groups) { for (const ch of gr) { g.fillText(ch, x, TH - mm(19.2)); x += mm(4.05); } x += mm(2.6); }
  g.font = `bold ${mm(2.6)}px "DejaVu Sans Mono", monospace`;
  g.fillText("4000", mm(9.0), TH - mm(15.4));
  g.font = `bold ${mm(1.4)}px ${FONT}`; g.fillText("VALID", mm(33.8), TH - mm(12.2)); g.fillText("THRU", mm(33.8), TH - mm(10.6));
  g.font = `bold ${mm(3.0)}px "DejaVu Sans Mono", monospace`; g.fillText("12/29", mm(40.0), TH - mm(10.4));
  g.font = `bold ${mm(3.3)}px "DejaVu Sans Mono", monospace`; g.fillText("EARL P. MOSS", mm(9.0), TH - mm(5.0));
  return c;
}
function cardTextures(): CardTex {
  if (CT) return CT; const r = rnd(77);
  const emb = embossLayer(), embD = ctx2(emb).getImageData(0, 0, TW, TH).data;
  // ---- front colour
  const f = cnv(TW, TH), g = ctx2(f);
  const bg = g.createLinearGradient(0, 0, TW, TH); bg.addColorStop(0, "#0d2a4a"); bg.addColorStop(0.55, "#123f63"); bg.addColorStop(1, "#1d6a86"); g.fillStyle = bg; g.fillRect(0, 0, TW, TH);
  // aurora band + fine frost contour lines (printed design)
  g.globalAlpha = 0.5; const au = g.createLinearGradient(0, TH * 0.2, TW, TH * 0.75); au.addColorStop(0, "rgba(120,230,210,0)"); au.addColorStop(0.5, "rgba(120,230,210,0.55)"); au.addColorStop(1, "rgba(120,230,210,0)");
  g.fillStyle = au; g.beginPath(); g.moveTo(0, TH * 0.62); g.bezierCurveTo(TW * 0.3, TH * 0.35, TW * 0.6, TH * 0.75, TW, TH * 0.3); g.lineTo(TW, TH * 0.45); g.bezierCurveTo(TW * 0.6, TH * 0.9, TW * 0.3, TH * 0.5, 0, TH * 0.78); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = "rgba(200,235,255,0.09)"; g.lineWidth = mm(0.12);
  for (let i = 0; i < 34; i++) { g.beginPath(); for (let x = 0; x <= TW; x += 20) { const y = TH * (i / 30) + Math.sin(x / TW * 6 + i * 0.7) * mm(2.2) + Math.sin(x / TW * 17 + i) * mm(0.5); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  // big faint snowflake mark on the right
  const flake = (cx: number, cy: number, R: number, w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round";
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, ca = Math.cos(a), sa = Math.sin(a); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + ca * R, cy + sa * R); g.stroke();
      for (const t of [0.45, 0.72]) { const px = cx + ca * R * t, py = cy + sa * R * t, L = R * (0.32 - t * 0.18);
        for (const s of [-1, 1]) { const b = a + s * Math.PI / 4; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * L, py + Math.sin(b) * L); g.stroke(); } } } };
  flake(mm(68), mm(26), mm(20), mm(0.9), "rgba(220,245,255,0.10)");
  // bank mark: a compass-north arrow inside a snowflake ring + wordmark
  flake(mm(10.5), mm(7.4), mm(3.2), mm(0.42), "rgba(240,250,255,0.95)");
  g.fillStyle = "#e9f6ff"; g.beginPath(); g.moveTo(mm(10.5), mm(4.0)); g.lineTo(mm(11.4), mm(7.4)); g.lineTo(mm(10.5), mm(6.8)); g.lineTo(mm(9.6), mm(7.4)); g.closePath(); g.fill();
  g.fillStyle = "#f4fbff"; g.font = `800 ${mm(3.3)}px ${FONT}`; g.textBaseline = "middle";
  (g as unknown as { letterSpacing: string }).letterSpacing = `${mm(0.35)}px`; g.fillText("NORTHWIND", mm(15.5), mm(6.2));
  g.font = `600 ${mm(1.9)}px ${FONT}`; (g as unknown as { letterSpacing: string }).letterSpacing = `${mm(0.55)}px`; g.fillStyle = "#a9e6f0"; g.fillText("FROST BANK", mm(15.6), mm(9.4));
  (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
  g.font = `700 ${mm(2.2)}px ${FONT}`; g.fillStyle = "rgba(235,248,255,0.85)"; g.textAlign = "right"; g.fillText("DEBIT", TW - mm(6), mm(6.6));
  // fictional network mark (two interlocked rings, not any real scheme), bottom right, silver foil
  const ring = (cx: number, cy: number, R: number) => { const gr = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gr.addColorStop(0, "#f4f6f8"); gr.addColorStop(0.5, "#9aa4ad"); gr.addColorStop(1, "#e3e8ec"); g.strokeStyle = gr; g.lineWidth = mm(1.1); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke(); };
  ring(TW - mm(14.2), TH - mm(8.2), mm(3.4)); ring(TW - mm(9.8), TH - mm(8.2), mm(3.4));
  g.font = `700 ${mm(1.35)}px ${FONT}`; g.fillStyle = "rgba(230,240,248,0.9)"; g.fillText("NORTHPAY", TW - mm(6.0), TH - mm(3.1)); g.textAlign = "left";
  // chip recess (darker cavity edge around the module)
  const CX = mm(9.6), CY = mm(18.2), CW = mm(11.8), CH = mm(9.8);
  g.fillStyle = "rgba(0,0,0,0.55)"; rrPath(g, CX - mm(0.35), CY - mm(0.35), CW + mm(0.7), CH + mm(0.7), mm(1.6)); g.fill();
  // embossed characters: silver tipping foil on the raised tops
  const tip = cnv(TW, TH), tg = ctx2(tip); tg.drawImage(emb, 0, 0); tg.globalCompositeOperation = "source-in";
  const sg = tg.createLinearGradient(0, TH * 0.5, 0, TH); sg.addColorStop(0, "#f3f5f7"); sg.addColorStop(0.5, "#b9c1c8"); sg.addColorStop(1, "#eef1f4"); tg.fillStyle = sg; tg.fillRect(0, 0, TW, TH);
  // emboss mask is white-on-black: use it as alpha
  { const td = tg.getImageData(0, 0, TW, TH); for (let i = 0; i < TW * TH; i++) td.data[i * 4 + 3] = embD[i * 4]; tg.putImageData(td, 0, 0); }
  g.drawImage(tip, 0, 0);
  // printing wear: tiny scuffs at the corners
  for (let i = 0; i < 160; i++) { const corner = r() < 0.5 ? 0 : 1, x = corner ? TW - r() * mm(6) : r() * mm(6), y = r() < 0.5 ? r() * mm(5) : TH - r() * mm(5); g.fillStyle = `rgba(230,240,245,${0.1 + r() * 0.2})`; g.fillRect(x, y, 1 + r() * 3, 1 + r() * 2); }
  // ---- front ORM (G roughness, B metalness): print 0.35, foil 0.25 + metal
  const orm = cnv(TW, TH), og = ctx2(orm), oi = og.createImageData(TW, TH);
  for (let i = 0; i < TW * TH; i++) { const e = embD[i * 4] / 255; oi.data[i * 4] = 255; oi.data[i * 4 + 1] = (0.42 - 0.2 * e) * 255; oi.data[i * 4 + 2] = e * 230; oi.data[i * 4 + 3] = 255; }
  og.putImageData(oi, 0, 0);
  // ring marks are foil too
  og.globalCompositeOperation = "lighter"; og.strokeStyle = "rgb(0,0,200)"; og.lineWidth = mm(1.1); for (const cx of [TW - mm(14.2), TW - mm(9.8)]) { og.beginPath(); og.arc(cx, TH - mm(8.2), mm(3.4), 0, Math.PI * 2); og.stroke(); }
  og.globalCompositeOperation = "source-over";
  // ---- front height -> normal (raised characters, with soft shoulders)
  const SC = 2; const hw = Math.floor(TW / SC), hh = Math.floor(TH / SC), hc = cnv(hw, hh), hg = ctx2(hc); hg.filter = "blur(1.2px)"; hg.drawImage(emb, 0, 0, hw, hh); hg.filter = "none";
  const hfD = hg.getImageData(0, 0, hw, hh).data, hf = new Float32Array(hw * hh); for (let i = 0; i < hf.length; i++) hf[i] = hfD[i * 4] / 255;
  const frontN = normalCanvas(hf, hw, hh, 9);
  const hfB = new Float32Array(hw * hh); for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) hfB[y * hw + x] = -hf[y * hw + (hw - 1 - x)];
  const backN = normalCanvas(hfB, hw, hh, 7);
  // ---- clearcoat roughness: smooth, with fine scratches (pocket wear) and a few longer ones
  const cc = cnv(1024, 646), cg = ctx2(cc); cg.fillStyle = "rgb(0,22,0)"; cg.fillRect(0, 0, 1024, 646); cg.lineCap = "round";
  for (let i = 0; i < 420; i++) { const x = r() * 1024, y = r() * 646, a = (r() - 0.5) * 0.9 + (r() < 0.5 ? 0 : Math.PI / 2) * 0.3, L = 6 + r() * 60;
    cg.strokeStyle = `rgba(0,${120 + r() * 120},0,${0.3 + r() * 0.5})`; cg.lineWidth = 0.6 + r() * 0.8; cg.beginPath(); cg.moveTo(x, y); cg.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * L * 0.5 + (r() - 0.5) * 6, x + Math.cos(a) * L, y + Math.sin(a) * L); cg.stroke(); }
  for (let i = 0; i < 9; i++) { const x = r() * 1024, y = r() * 646, a = r() * Math.PI, L = 150 + r() * 300; cg.strokeStyle = "rgba(0,200,0,0.55)"; cg.lineWidth = 0.9; cg.beginPath(); cg.moveTo(x, y); cg.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); cg.stroke(); }
  for (let i = 0; i < 2500; i++) { cg.fillStyle = `rgba(0,${80 + r() * 100},0,0.5)`; cg.fillRect(r() * 1024, r() * 646, 1, 1); }
  // ---- back
  const b = cnv(TW, TH), bgc = ctx2(b);
  const bb = bgc.createLinearGradient(0, 0, TW, TH); bb.addColorStop(0, "#123b5d"); bb.addColorStop(1, "#0d2a48"); bgc.fillStyle = bb; bgc.fillRect(0, 0, TW, TH);
  bgc.fillStyle = "#111214"; bgc.fillRect(0, mm(5.54), TW, mm(10.29));                      // magnetic stripe (ISO position)
  bgc.fillStyle = "#f1efe6"; bgc.fillRect(mm(6), mm(19.5), mm(52), mm(8.2));                // signature panel
  bgc.strokeStyle = "rgba(120,160,200,0.35)"; bgc.lineWidth = mm(0.15); for (let x = mm(6); x < mm(58); x += mm(1.2)) { bgc.beginPath(); bgc.moveTo(x, mm(19.5)); bgc.lineTo(x + mm(2), mm(27.7)); bgc.stroke(); }
  bgc.fillStyle = "#1a2c66"; bgc.font = `italic 600 ${mm(4.2)}px "DejaVu Serif", serif`; bgc.textBaseline = "middle"; bgc.fillText("Earl P. Moss", mm(9), mm(23.8));
  bgc.fillStyle = "#fff"; bgc.fillRect(mm(59), mm(19.5), mm(12), mm(8.2)); bgc.fillStyle = "#111"; bgc.font = `italic 700 ${mm(3.2)}px "DejaVu Sans Mono", monospace`; bgc.fillText("123", mm(61), mm(23.8));
  bgc.fillStyle = "rgba(225,240,250,0.82)"; bgc.font = `500 ${mm(1.45)}px ${FONT}`;
  ["This card is issued by Northwind Frost Bank and remains its property.", "Not a real card. Sample for illustration only. Customer service 0-000-000-0000."].forEach((s, i) => bgc.fillText(s, mm(6), mm(32 + i * 2.4)));
  // hologram square
  const hgx = mm(60), hgy = mm(36.5), hgr = bgc.createLinearGradient(hgx, hgy, hgx + mm(16), hgy + mm(10)); ["#d8f3ff", "#f5d8ff", "#d8ffe6", "#fff3c8", "#d8e6ff"].forEach((c, i) => hgr.addColorStop(i / 4, c)); bgc.fillStyle = hgr; bgc.fillRect(hgx, hgy, mm(16), mm(10));
  bgc.strokeStyle = "rgba(90,110,140,0.5)"; bgc.lineWidth = mm(0.2); flakeOn(bgc, hgx + mm(8), hgy + mm(5), mm(3.8));
  // reversed embossing shows on the back as debossed, unprinted shapes (slightly paler)
  const rev = cnv(TW, TH), rg = ctx2(rev); rg.translate(TW, 0); rg.scale(-1, 1); rg.drawImage(emb, 0, 0);
  { const d = rg.getImageData(0, 0, TW, TH); for (let i = 0; i < TW * TH; i++) { const e = d.data[i * 4]; d.data[i * 4] = 210; d.data[i * 4 + 1] = 225; d.data[i * 4 + 2] = 235; d.data[i * 4 + 3] = e * 0.22; } rg.setTransform(1, 0, 0, 1, 0, 0); rg.putImageData(d, 0, 0); }
  bgc.drawImage(rev, 0, 0);
  const borm = cnv(64, 64), bo = ctx2(borm); bo.fillStyle = "rgb(255,105,0)"; bo.fillRect(0, 0, 64, 64); bo.fillStyle = "rgb(255,60,0)"; bo.fillRect(0, 64 * 5.54 / 53.98, 64, 64 * 10.29 / 53.98);
  // ---- EMV chip module: 11.8 x 9.8 mm, gold, contact pads separated by etched gaps
  const CPX = 60, cw = Math.round(11.8 * CPX), ch = Math.round(9.8 * CPX), chip = cnv(cw, ch), cgx = ctx2(chip);
  const gold = cgx.createLinearGradient(0, 0, cw, ch); gold.addColorStop(0, "#f2d58a"); gold.addColorStop(0.45, "#d2a956"); gold.addColorStop(1, "#f0cf7e"); cgx.fillStyle = gold; cgx.fillRect(0, 0, cw, ch);
  const gap = cnv(cw, ch), gg = ctx2(gap); gg.fillStyle = "#fff"; gg.fillRect(0, 0, cw, ch); gg.strokeStyle = "#000"; gg.lineWidth = 0.22 * CPX; gg.lineCap = "round"; gg.lineJoin = "round";
  { const x1 = cw * 0.34, x2 = cw * 0.66, y1 = ch * 0.28, y2 = ch * 0.72;
    // centre pad (ground) with rounded waist, three pads each side split by horizontal gaps
    gg.beginPath(); gg.moveTo(x1, 0); gg.lineTo(x1, y1); gg.bezierCurveTo(x1 - cw * 0.06, ch * 0.42, x1 - cw * 0.06, ch * 0.58, x1, y2); gg.lineTo(x1, ch); gg.stroke();
    gg.beginPath(); gg.moveTo(x2, 0); gg.lineTo(x2, y1); gg.bezierCurveTo(x2 + cw * 0.06, ch * 0.42, x2 + cw * 0.06, ch * 0.58, x2, y2); gg.lineTo(x2, ch); gg.stroke();
    for (const yy of [0.34, 0.66]) { gg.beginPath(); gg.moveTo(0, ch * yy); gg.lineTo(x1 - cw * 0.045, ch * yy); gg.stroke(); gg.beginPath(); gg.moveTo(x2 + cw * 0.045, ch * yy); gg.lineTo(cw, ch * yy); gg.stroke(); }
    gg.beginPath(); gg.moveTo(x1, y1); gg.lineTo(x2, y1); gg.stroke(); gg.beginPath(); gg.moveTo(x1, y2); gg.lineTo(x2, y2); gg.stroke(); }
  cgx.globalCompositeOperation = "multiply"; { const d = gg.getImageData(0, 0, cw, ch); const t2 = cnv(cw, ch), t2g = ctx2(t2), id = t2g.createImageData(cw, ch); for (let i = 0; i < cw * ch; i++) { const v = d.data[i * 4]; id.data[i * 4] = 60 + v * 0.76; id.data[i * 4 + 1] = 45 + v * 0.82; id.data[i * 4 + 2] = 30 + v * 0.88; id.data[i * 4 + 3] = 255; } t2g.putImageData(id, 0, 0); cgx.drawImage(t2, 0, 0); }
  cgx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 260; i++) { cgx.strokeStyle = `rgba(255,245,210,${0.08 + r() * 0.18})`; cgx.lineWidth = 0.6 + r(); const x = r() * cw, y = r() * ch, a = r() * Math.PI; cgx.beginPath(); cgx.moveTo(x, y); cgx.lineTo(x + Math.cos(a) * (8 + r() * 40), y + Math.sin(a) * (8 + r() * 40)); cgx.stroke(); }
  const gapF = new Float32Array(cw * ch); { const d = gg.getImageData(0, 0, cw, ch).data; for (let i = 0; i < gapF.length; i++) gapF[i] = d[i * 4] / 255; }
  const chipN = normalCanvas(gapF, cw, ch, 3);
  const chipO = cnv(cw, ch), co = ctx2(chipO); { const d = gg.getImageData(0, 0, cw, ch).data, id = co.createImageData(cw, ch); for (let i = 0; i < cw * ch; i++) { const v = d[i * 4] / 255; id.data[i * 4] = 255; id.data[i * 4 + 1] = (0.55 - 0.33 * v) * 255; id.data[i * 4 + 2] = (0.2 + 0.8 * v) * 255; id.data[i * 4 + 3] = 255; } co.putImageData(id, 0, 0); }
  CT = { front: canTex(f), frontORM: canTex(orm, false), frontN: canTex(frontN, false), ccRough: canTex(cc, false), back: canTex(b), backORM: canTex(borm, false), backN: canTex(backN, false), emboss: emb,
    chip: canTex(chip), chipN: canTex(chipN, false), chipORM: canTex(chipO, false) };
  return CT;
}
function flakeOn(g: CanvasRenderingContext2D, cx: number, cy: number, R: number) { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); } }

// ---------------------------------------------------------------- the card
export function creditCard() {
  const T = cardTextures(), g = new THREE.Group(); g.name = "creditCard";
  const { W, H, T: TH_, R } = CARD;
  const geo = slab(W, H, TH_, R, 0.00012, 12);
  const front = new THREE.MeshPhysicalMaterial({ map: T.front, roughnessMap: T.frontORM, metalnessMap: T.frontORM, roughness: 1, metalness: 1, normalMap: T.frontN, normalScale: new THREE.Vector2(1, 1),
    clearcoat: 1, clearcoatRoughness: 1, clearcoatRoughnessMap: T.ccRough, envMapIntensity: 1.25 });
  const back = new THREE.MeshPhysicalMaterial({ map: T.back, roughnessMap: T.backORM, roughness: 1, metalness: 0, normalMap: T.backN, normalScale: new THREE.Vector2(0.8, 0.8), clearcoat: 0.8, clearcoatRoughness: 1, clearcoatRoughnessMap: T.ccRough, envMapIntensity: 1.0 });
  // PVC core edge: white laminate core between the printed outer films
  const edgeTex = (() => { const c = cnv(8, 64), e = ctx2(c); e.fillStyle = "#14385a"; e.fillRect(0, 0, 8, 64); e.fillStyle = "#e9e6dc"; e.fillRect(0, 12, 8, 40); return canTex(c); })();
  const side = new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: edgeTex, roughness: 0.45, clearcoat: 0.4, envMapIntensity: 0.9 });
  // sides: map v across the thickness (z) so the laminate layers show on the edge
  { const p = geo.attributes.position, uv = geo.attributes.uv as THREE.BufferAttribute, sd = geo.groups.find((q) => q.materialIndex === 1)!;
    for (let i = sd.start; i < sd.start + sd.count; i++) uv.setXY(i, 0.5, clamp01(p.getZ(i) / TH_ + 0.5)); }
  for (const m of [front, back, side]) m.userData.noInk = true;
  const body = new THREE.Mesh(geo, [back, side, front]); body.castShadow = body.receiveShadow = true; g.add(body);
  // embossed characters as real relief (0.35 mm), only where the characters are (alpha-tested displaced strip)
  const bandY0 = 3.0, bandY1 = 28.0, bw = W - 0.012, bh = (bandY1 - bandY0) / 1000;
  const eg = new THREE.PlaneGeometry(bw, bh, 900, 150), ep = eg.attributes.position, euv = eg.attributes.uv as THREE.BufferAttribute;
  const embCtx = ctx2(T.emboss), ed = embCtx.getImageData(0, 0, TW, TH).data;
  const sample = (u: number, v: number) => { const x = Math.min(TW - 1, Math.max(0, Math.round(u * (TW - 1)))), y = Math.min(TH - 1, Math.max(0, Math.round((1 - v) * (TH - 1)))); return ed[(y * TW + x) * 4] / 255; };
  for (let i = 0; i < ep.count; i++) { const x = ep.getX(i), y = ep.getY(i) + (bandY0 / 1000 + bh / 2) - H / 2; const u = (x + W / 2) / W, v = (y + H / 2) / H; euv.setXY(i, u, v); ep.setXYZ(i, x, y, sample(u, v) * 0.00035); }
  eg.computeVertexNormals();
  const embMat = front.clone(); embMat.alphaMap = canTex(T.emboss, false); embMat.alphaTest = 0.45; embMat.transparent = false; embMat.normalScale.set(1.4, 1.4);
  // alphaMap reads green: emboss canvas is grey so any channel works
  const emb = new THREE.Mesh(eg, embMat); emb.position.z = TH_ / 2 + 0.00001; emb.castShadow = true; emb.receiveShadow = true; g.add(emb);
  // chip module (slightly proud of the surface, rounded corners)
  const cw = 0.0118, ch = 0.0098, chipG = new THREE.ShapeGeometry(roundedShape(cw, ch, 0.0012), 6); { const p = chipG.attributes.position, uv = chipG.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / cw + 0.5, p.getY(i) / ch + 0.5); }
  const chipM = new THREE.MeshPhysicalMaterial({ map: T.chip, normalMap: T.chipN, roughnessMap: T.chipORM, metalnessMap: T.chipORM, roughness: 1, metalness: 1, envMapIntensity: 1.6, clearcoat: 0.2 });
  const chip = new THREE.Mesh(chipG, chipM); chip.position.set(-W / 2 + 0.0096 + cw / 2, H / 2 - 0.0182 - ch / 2, TH_ / 2 + 0.00003); g.add(chip);
  // anchors for hands and for scraping
  const grip = new THREE.Object3D(); grip.name = "grip"; grip.position.set(0.012, 0.004, TH_ / 2); g.add(grip);
  const finger = new THREE.Object3D(); finger.position.set(0.012, 0.004, -TH_ / 2); g.add(finger); grip.userData.finger = finger;
  const edge = new THREE.Object3D(); edge.name = "edge"; edge.position.set(0, -H / 2, 0); g.add(edge);
  g.userData.grip = grip; g.userData.edge = edge;
  finish(g); emb.castShadow = false; chip.castShadow = false;
  return g;
}
function roundedShape(w: number, h: number, r: number) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }

// ---------------------------------------------------------------- scraping
/** Where the card's scraping edge is at time t, in the pane's local frame (metres, z = 0 is the frost face).
 *  x, y = centre of the contacting edge; ang = direction the card is pushed (radians in the pane plane);
 *  tilt = card angle to the glass (rad, ~0.6); on = edge pressed on the glass (false = lifted). */
export type ScrapePose = { x: number; y: number; ang: number; tilt?: number; on: boolean; lift?: number };
export type ScrapePath = (t: number) => ScrapePose;
/** Back-and-forth strokes that open a peephole: n strokes of length L from (x, y), pushing in direction ang, each
 *  stroke shifted sideways by `step`; the card lifts and returns between strokes. Times t0.. t0 + n * dur. */
export function peepholePath(o: { x: number; y: number; ang: number; L: number; n: number; step: number; t0: number; dur: number; tilt?: number }): ScrapePath {
  return (t: number) => {
    const k = (t - o.t0) / o.dur, i = Math.max(0, Math.min(o.n - 1, Math.floor(k))), f = clamp01(k - i);
    const push = f < 0.78 ? smooth(0, 0.78, f) : 1 - smooth(0.78, 1, f), on = k >= 0 && k < o.n && f < 0.8;
    // each stroke is a slight arc (a wrist pivots) with its own small angle, like a real hand
    const jit = (((i * 0.618) % 1) - 0.5) * 0.22, a = o.ang + jit, side = (i - (o.n - 1) / 2) * o.step, ca = Math.cos(a), sa = Math.sin(a);
    const d = -o.L / 2 + o.L * push, bow = 0.06 * o.L * (1 - (2 * d / o.L) ** 2);
    const turn = -0.5 * (2 * d / o.L) * 0.06;
    return { x: o.x + ca * d - sa * (side + bow), y: o.y + sa * d + ca * (side + bow), ang: a + turn, tilt: o.tilt ?? 0.62, on: on && k >= 0, lift: on ? 0 : 0.006 * Math.sin(Math.PI * clamp01((f - 0.78) / 0.22)) };
  };
}
const G_ACC = 9.81;
/** Drives one card on one frosted pane. The card is posed (in the pane's parent space) so its bottom edge lies on the
 *  frost face, tilted back from the push direction; the mask is repainted from the path on every update (so any
 *  frame renders on its own); ice shavings curl off the leading edge and fall under gravity.
 *  Add rig.shavings to the pane's group (done for you). */
export function scrapeRig(fg: FrostGlass, card: THREE.Group, path: ScrapePath, o: { t0: number; t1: number; shavings?: number } = { t0: 0, t1: 2 }) {
  const N = o.shavings ?? 140, r = rnd(5);
  // curled ribbon of ice (one shared geometry), 0.8 mm wide
  const rib = (() => { const pts: number[] = [], idx: number[] = [], seg = 14, w = 0.0008;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 1.5, rr = 0.0011 * (1 - i / seg * 0.45); const x = Math.sin(a) * rr, y = (1 - Math.cos(a)) * rr;
      pts.push(x, y, -w / 2, x, y, w / 2); if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); gg.setIndex(idx); gg.computeVertexNormals(); return gg; })();
  const iceM = new THREE.MeshStandardMaterial({ color: "#f3f8fc", roughness: 0.35, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.2, transparent: true, opacity: 0.93 });
  iceM.userData.noInk = true;
  const sh = new THREE.InstancedMesh(rib, iceM, N); sh.castShadow = true; sh.receiveShadow = true; sh.userData.noInk = true; sh.frustumCulled = false; fg.group.add(sh);
  // emission schedule: sample the path, spawn shavings where the card moves fast while pressed
  type P = { tb: number; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; s: number; life: number };
  const parts: P[] = [], dt = 1 / 240, cand: { t: number; sp: number; pose: ScrapePose; dir: [number, number] }[] = [];
  let prev = path(o.t0);
  for (let t = o.t0 + dt; t <= o.t1; t += dt) { const q = path(t), sp = Math.hypot(q.x - prev.x, q.y - prev.y) / dt; if (q.on && prev.on && sp > 0.08) cand.push({ t, sp, pose: q, dir: [(q.x - prev.x), (q.y - prev.y)] }); prev = q; }
  for (let i = 0; i < N && cand.length; i++) {
    const c = cand[Math.floor(r() * cand.length)], ea = c.pose.ang + Math.PI / 2, along = (r() - 0.5) * CARD.W * 0.95, dl = Math.hypot(c.dir[0], c.dir[1]) || 1;
    const p = new THREE.Vector3(c.pose.x + Math.cos(ea) * along + (c.dir[0] / dl) * 0.0015, c.pose.y + Math.sin(ea) * along + (c.dir[1] / dl) * 0.0015, 0.0008);
    const spd = c.sp * (0.25 + r() * 0.7), v = new THREE.Vector3((c.dir[0] / dl) * spd + Math.cos(ea) * (r() - 0.5) * 0.25, (c.dir[1] / dl) * spd + Math.sin(ea) * (r() - 0.5) * 0.25, 0.15 + r() * 0.55);
    parts.push({ tb: c.t, p, v, w: new THREE.Vector3(r() * 30 - 15, r() * 30 - 15, r() * 30 - 15), s: 0.6 + r() * 1.3, life: 0.5 + r() * 0.8 });
  }
  const segsUntil = (t: number) => { const segs: ScrapeSeg[] = []; let a = path(o.t0); const HW = CARD.W / 2;
    const ends = (q: ScrapePose): [[number, number], [number, number]] => { const ea = q.ang + Math.PI / 2; return [[q.x - Math.cos(ea) * HW, q.y - Math.sin(ea) * HW], [q.x + Math.cos(ea) * HW, q.y + Math.sin(ea) * HW]]; };
    for (let s = o.t0 + 1 / 240; s <= Math.min(t, o.t1) + 1e-6; s += 1 / 240) { const b = path(s); if (a.on && b.on) { const [a0, b0] = ends(a), [a1, b1] = ends(b); segs.push({ a0, b0, a1, b1 }); } a = b; }
    return segs; };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), pos = new THREE.Vector3(), gw = new THREE.Vector3();
  const basis = new THREE.Matrix4(), ex = new THREE.Vector3(), by = new THREE.Vector3(), nz = new THREE.Vector3(), cpos = new THREE.Vector3();
  return { shavings: sh, path, update: (t: number) => {
    fg.paintScrape(segsUntil(t), (Math.round(Math.min(t, o.t1) * 240)).toString());
    // card pose in pane space: edge along e, body leaning back from the push direction d by the tilt angle
    const P = path(Math.min(Math.max(t, o.t0), o.t1)), tilt = P.tilt ?? 0.62, d = new THREE.Vector3(Math.cos(P.ang), Math.sin(P.ang), 0);
    ex.set(-Math.sin(P.ang), Math.cos(P.ang), 0);              // card +x along the edge
    by.copy(d).multiplyScalar(-Math.cos(tilt)).add(new THREE.Vector3(0, 0, Math.sin(tilt))).normalize();   // card +y: up and back
    nz.crossVectors(ex, by).normalize();
    basis.makeBasis(ex, by, nz);
    cpos.set(P.x, P.y, (P.lift ?? 0) + 0.0001).addScaledVector(by, CARD.H / 2).addScaledVector(nz, CARD.T / 2 * (nz.z > 0 ? 1 : -1) * 0);
    basis.setPosition(cpos);
    // pane space -> card parent space
    fg.group.updateMatrixWorld(); m4.multiplyMatrices(fg.group.matrixWorld, basis);
    if (card.parent) { card.parent.updateMatrixWorld(); m4.premultiply(new THREE.Matrix4().copy(card.parent.matrixWorld).invert()); }
    m4.decompose(card.position, card.quaternion, card.scale);
    // shavings: ballistic in pane space, gravity taken from the pane's world orientation
    fg.group.getWorldQuaternion(q); gw.set(0, -G_ACC, 0).applyQuaternion(q.clone().invert());
    parts.forEach((p, i) => { const a = t - p.tb;
      if (a < 0 || a > p.life) { m4.makeScale(0, 0, 0); sh.setMatrixAt(i, m4); return; }
      pos.copy(p.p).addScaledVector(p.v, a).addScaledVector(gw, 0.5 * a * a);
      if (pos.z < 0.0004) pos.z = 0.0004;
      e.set(p.w.x * a, p.w.y * a, p.w.z * a); q.setFromEuler(e); s3.setScalar(p.s * (a < 0.03 ? a / 0.03 : 1));
      m4.compose(pos, q, s3); sh.setMatrixAt(i, m4); });
    sh.instanceMatrix.needsUpdate = true;
  } };
}
