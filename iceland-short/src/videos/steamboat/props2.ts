// Detailed props for the steamboat short, in the cartoon-shorts kit's painted look (kitpaint.ts + kit ink): every prop
// has several readable layers of real parts (fittings, straps, handles, labels, tools, wear) and a few small companion
// items, so it holds up in a medium close-up. World metres, y up, every builder returns a Group with its base at y = 0.
// No rows or clusters of small dots, holes, rivets or rings anywhere (the user's rule): seams, straps, bands and planks
// carry the detail instead. Coins are plain solid gold discs (a lighter rim bevel, at most a faint embossed mark, never a
// dark centre); a heap of coins is a lumpy gold core with tilted, edge-on and stacked coins and nuggets on it, so only a
// few full faces show. Coal is rounded toon-shaded lumps (blue-slate, never black). Wear (soot, rust streaks, chipped
// paint, scuffs, stains) is painted on with transparent overlays, never with geometry dots. The wood here has no nails
// and no knots (plank ends are marked with a butt-joint line).
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, cyl, mesh, rng, canvasTex } from "../barings/real";
import { K, wood } from "./kitpaint";
import { flatPaint, paintedMetal } from "./kit/painted_wood";
import { roundedBox } from "./kit/materials";
import { img, lathe, decal } from "./items";

const g = () => new THREE.Group();
type V3 = [number, number, number];
type P2 = [number, number][];
const v3 = (p: V3) => new THREE.Vector3(...p);
/** a tube along points (pipes, rods, handles, rope ends) */
export const tube = (p: THREE.Object3D, pts: V3[], r: number, m: THREE.Material, seg = 48, closed = false) => {
  const o = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3), closed), seg, r, 10, closed), m); p.add(o); return o;
};
/** a pipe flange: a short fat disc around a pipe at p, facing dir */
const flange = (p: THREE.Object3D, at: V3, dir: V3, r: number, m: THREE.Material) => {
  const o = mesh(new THREE.CylinderGeometry(r, r, r * 0.5, 20), m); o.position.set(...at); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3(dir).normalize()); p.add(o); return o;
};
const memo = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) as T; };
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const M = {
  lagging: () => wood({ base: "#3f8a5c", metres: 0.8, width: 0.1, len: 0, nails: false, knots: 0, grain: 0.35, edge: 0.2, seamWidth: 0.01, vertical: true, box: false, seed: 21 }),
  velvet: () => once("velvet", () => flatPaint("#b3202f", 0.92)),
  leather: () => once("leather", () => flatPaint("#2f6a48", 0.7)),
  hide: () => once("hide", () => flatPaint("#a8693a", 0.8)),
  galv: () => once("galv", () => std({ color: "#aab3bd", roughness: 0.4, metalness: 0.3 })),
  paper: () => once("paper", () => flatPaint("#f3ead2", 0.85)),
  water: () => once("water", () => std({ color: "#3f86c8", roughness: 0.15, metalness: 0.1 })),
  glassClear: () => once("glassC", () => std({ color: "#d8eef8", roughness: 0.06, transparent: true, opacity: 0.4 })),
  flame: () => once("flame", () => std({ color: "#ffd27a", emissive: new THREE.Color("#ff9a2a"), emissiveIntensity: 2.4, roughness: 0.6 })),
  head: () => once("head", () => paintedMetal("#4d5869", { rough: 0.45, metal: 0.15 })),
  redIron: () => once("redIron", () => paintedMetal("#9c3426", { rough: 0.5, metal: 0.1 })),
  steel: () => once("steel", () => paintedMetal("#6f7a8a", { rough: 0.38, metal: 0.3 })),
  steelBright: () => once("steelB", () => paintedMetal("#d3d9e2", { rough: 0.28, metal: 0.5 })),
  lead: () => once("lead3", () => std({ color: "#7c859c", roughness: 0.78, metalness: 0.12 })),
  leadCut: () => once("leadCut", () => std({ color: "#7a8398", roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide })),
  join: () => once("joinM", () => new THREE.MeshBasicMaterial({ color: "#4a4660", side: THREE.DoubleSide })),
  molten: () => once("molten", () => std({ map: canvasTex(256, 256, (c) => {
    const gr = c.createRadialGradient(150, 110, 10, 128, 128, 128); gr.addColorStop(0, "#f4f6fa"); gr.addColorStop(0.55, "#b9c0cc"); gr.addColorStop(1, "#7d8594"); c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.arc(128, 128, 92, Math.PI * 1.15, Math.PI * 1.45); c.stroke(); }), roughness: 0.3, metalness: 0.35 })),
  goldDk: () => once("goldDk", () => std({ color: "#e0a22a", roughness: 0.32, metalness: 0.45, emissive: new THREE.Color("#5a3000"), emissiveIntensity: 0.3 })),
  silk: () => once("silk", () => flatPaint("#26262e", 0.35)),
  ribbon: () => once("ribbon", () => flatPaint("#7a1f28", 0.6)),
  rosewood: () => once("rosewood", () => flatPaint("#5a2a1c", 0.4)),
  wax: () => once("wax", () => flatPaint("#c4202a", 0.35)),
  enamel: () => once("enamel", () => flatPaint("#f1ead8", 0.4)),
  ink: () => once("inkD", () => std({ color: "#1d2a44", roughness: 0.08 })),
  hickory: () => pine("#c58c52"),
  ash: () => pine("#d6ab72"),
};
/** crate / bunker pine like K.pine, without nail dots or knots */
export const pine = (base = "#d2a466") => wood({ base, metres: 0.8, width: 0.16, len: 0, grain: 1.2, edge: 0.18, seamWidth: 0.008, nails: false, knots: 0, seed: 13 });
/** oak like K.oak, without knots */
export const oak = (base = "#8a5530") => wood({ base, metres: 1, width: 0.12, len: 0.9, grain: 1, edge: 0.16, seamWidth: 0.008, nails: false, knots: 0, seed: 11 });
/** the deck planking like K.deck, without nail dots or knots: the plank ends are a thin dark butt-joint line */
export const deckWood = () => wood({ base: "#dcb27a", metres: 1.8, width: 0.2, len: 2.6, grain: 1, variation: 0.08, edge: 0.18, knots: 0, nails: false, vertical: true });
/** cylinder with UVs in metres (for painted wood wrapped round it) */
function cylUV(r: number, h: number, seg = 48, open = false) {
  const geo = new THREE.CylinderGeometry(r, r, h, seg, 1, open), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * Math.PI * r) / 0.8, (uv.getY(i) * h) / 0.8);
  return geo;
}
/** lathe UVs in metres around and along (for painted staves) */
function latheUV(geo: THREE.LatheGeometry, rMean: number, h: number, metres = 0.9) {
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * Math.PI * rMean) / metres, (uv.getY(i) * h) / metres); return geo;
}
/** a transparent painted overlay (soot, wear) that the ink pass skips */
/** the preview's canvas textures come out with their soft alpha crushed (about a^2.2), so a 30 % soot wash all but
 *  vanishes: lift the alpha of a painted overlay texture once so it shows at the strength it was painted with */
const fixAlpha = (t: THREE.Texture) => {
  if (t.userData.alphaFixed) return; t.userData.alphaFixed = true; const cv = t.image as HTMLCanvasElement, c = cv.getContext("2d"); if (!c) return;
  // soften first, so the canvas's gradient dither does not turn into speckle when the alpha is lifted
  { const tmp = document.createElement("canvas"); tmp.width = cv.width; tmp.height = cv.height; const tc = tmp.getContext("2d")!; tc.filter = "blur(2px)"; tc.drawImage(cv, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(tmp, 0, 0); }
  const d = c.getImageData(0, 0, cv.width, cv.height), a = d.data, lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) lut[i] = Math.round(255 * Math.pow(i / 255, 1 / 2.2));
  for (let i = 3; i < a.length; i += 4) a[i] = lut[a[i]]; c.putImageData(d, 0, 0); t.needsUpdate = true; };
const overlay = (p: THREE.Object3D, t: THREE.Texture, w: number, h: number, x: number, y: number, z: number, rx = 0, ry = 0, basic = true) => {
  fixAlpha(t);
  // drawn in the opaque pass right after everything else (renderOrder 3) with plain alpha blending: in the transparent
  // pass some flat overlays went missing behind the set
  const bl = { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 } as const;
  const m = basic ? new THREE.MeshBasicMaterial({ map: t, ...bl }) : std({ map: t, roughness: 0.4, metalness: 0.3, ...bl });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0, "YXZ"); o.renderOrder = 3; o.userData.noInk = true; p.add(o); return o;
};
const SOOT = () => once("sootT", () => canvasTex(128, 256, (c) => {
  c.translate(64, 256); c.scale(1, 3.6); const gr = c.createRadialGradient(0, 0, 4, 0, 0, 60); gr.addColorStop(0, "rgba(30,16,12,0.62)"); gr.addColorStop(0.5, "rgba(30,16,12,0.3)"); gr.addColorStop(1, "rgba(30,16,12,0)");
  c.fillStyle = gr; c.fillRect(-64, -72, 128, 72); }));
const WORN = () => once("wornT", () => canvasTex(256, 256, (c) => {
  const gr = c.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "rgba(120,132,150,0.55)"); gr.addColorStop(0.6, "rgba(110,122,140,0.25)"); gr.addColorStop(1, "rgba(110,122,140,0)");
  c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = "rgba(170,180,196,0.45)"; c.lineWidth = 3; c.lineCap = "round";
  for (const [x0, y0, x1, y1] of [[60, 100, 170, 92], [80, 150, 200, 160], [100, 124, 150, 120]]) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 - 8, x1, y1); c.stroke(); } }));

// ---------------- painted wear: soot, rust streaks, chipped paint, scuffs, stains (soft shapes and lines, never dots) ----------------
const SOOTC = "58,46,58";   // #3A2E3A
const blob = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rgb: string, a: number, rot = 0) => {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx); const gr = c.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.6, `rgba(${rgb},${a * 0.55})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = gr; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); };
/** a rust streak: a tapering wavy line running down from (x, y), length l px */
const streak = (c: CanvasRenderingContext2D, x: number, y: number, l: number, w: number, a = 0.55, seed = 1) => {
  const r = rng(seed); for (let k = 0; k < 3; k++) { const ox = (r() - 0.5) * w * 1.6, ll = l * (0.55 + r() * 0.45), ww = w * (0.45 + r() * 0.6);
    const gr = c.createLinearGradient(0, y, 0, y + ll); gr.addColorStop(0, `rgba(150,72,34,${a})`); gr.addColorStop(0.5, `rgba(132,70,44,${a * 0.6})`); gr.addColorStop(1, "rgba(120,70,60,0)");
    c.strokeStyle = gr; c.lineWidth = ww; c.lineCap = "round"; c.beginPath(); c.moveTo(x + ox, y); for (let t = 0; t <= 1.001; t += 0.1) c.lineTo(x + ox + Math.sin(t * 5 + k) * w * 0.25, y + t * ll); c.stroke(); } };
/** an elongated chip in the paint along an edge: bare dark iron with a pale broken paint rim */
const chip = (c: CanvasRenderingContext2D, x: number, y: number, len: number, th: number, ang: number, seed: number) => {
  const r = rng(seed), pts: [number, number][] = []; for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2, rr = (0.75 + r() * 0.5); pts.push([Math.cos(t) * len * 0.5 * rr, Math.sin(t) * th * 0.5 * rr]); }
  c.save(); c.translate(x, y); c.rotate(ang); const path = () => { c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); };
  path(); c.fillStyle = "rgba(240,170,140,0.7)"; c.save(); c.scale(1.18, 1.35); c.fill(); c.restore(); path(); c.fillStyle = "rgba(62,52,66,0.92)"; c.fill(); c.restore(); };
/** the red firebox front (1.66 x 1.0 m, 400 px/m): soot licking up round the two door arches, chipped paint along the
 *  edges, boot scuffs along the bottom */
const FIREFRONT = () => once("fireFrontT23", () => canvasTex(664, 400, (c) => {
  const X = (x: number) => (x + 0.83) * 400, Y = (y: number) => (1.0 - y) * 400;
  for (const sx of [-1, 1]) { blob(c, X(sx * 0.26), Y(0.74), 120, 90, SOOTC, 0.38); blob(c, X(sx * 0.26), Y(0.86), 90, 70, SOOTC, 0.3); blob(c, X(sx * 0.26 - sx * 0.2), Y(0.5), 40, 120, SOOTC, 0.16); }
  blob(c, X(0), Y(0.92), 260, 50, SOOTC, 0.22);
  let sd = 1; for (const [x, y, l, t, a] of [[-0.8, 0.82, 60, 13, 1.57], [-0.79, 0.4, 44, 10, 1.5], [0.8, 0.66, 52, 12, 1.62], [0.79, 0.24, 36, 9, 1.55], [-0.45, 0.93, 54, 11, 0.05], [0.35, 0.94, 40, 9, -0.06], [0.1, 0.06, 64, 12, 0.02], [-0.62, 0.07, 46, 10, -0.04], [0.6, 0.08, 40, 9, 0.08]]) chip(c, X(x), Y(y), l, t, a, sd++);
  c.lineCap = "round"; for (const [x0, x1, y, a] of [[-0.7, -0.38, 0.12, 0.3], [-0.2, 0.16, 0.1, 0.35], [0.3, 0.72, 0.13, 0.28], [-0.5, -0.1, 0.17, 0.18]]) { c.strokeStyle = `rgba(${SOOTC},${a})`; c.lineWidth = 7; c.beginPath(); c.moveTo(X(x0), Y(y)); c.quadraticCurveTo(X((x0 + x1) / 2), Y(y) + 5, X(x1), Y(y) - 2); c.stroke(); }
}));
/** the boiler's front head (flat middle, r 0.42, 600 px/m): soot gathered at the top, rust streaks run down from under
 *  the maker's plate, the handhole yoke and the plug */
const HEADWEAR = () => once("headWearT2", () => canvasTex(512, 512, (c) => {
  const X = (x: number) => 256 + x * 600, Y = (y: number) => 256 - y * 600;
  c.save(); c.beginPath(); c.arc(256, 256, 246, 0, 7); c.clip();
  const gr = c.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, `rgba(${SOOTC},0.6)`); gr.addColorStop(1, `rgba(${SOOTC},0)`); c.fillStyle = gr; c.fillRect(0, 0, 512, 300);
  for (const [x, y, l, w, sd] of [[-0.16, 0.06, 120, 14, 1], [0.15, 0.05, 90, 12, 2], [0.03, 0.04, 70, 10, 3], [-0.16, -0.25, 80, 12, 4], [0.17, -0.25, 70, 11, 5], [0.245, -0.33, 60, 10, 6]]) streak(c, X(x), Y(y), l, w, 0.32, sd);
  c.restore();
}));
/** the drum's top (wrapped round the lagging, u around, v along: v = 0 at the stack end): soot thick at the back and
 *  over the top, a few drips down the sides, rust streaks running down both sides from the steam dome */
const DRUMWEAR = () => once("drumWearT3", () => canvasTex(512, 512, (c) => {
  const gr = c.createLinearGradient(0, 512, 0, 0); gr.addColorStop(0, `rgba(${SOOTC},0.75)`); gr.addColorStop(0.5, `rgba(${SOOTC},0.45)`); gr.addColorStop(1, `rgba(${SOOTC},0.26)`);
  c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
  const vy = (v: number) => (1 - v) * 512, r = rng(8); c.lineCap = "round";
  for (const v of [0.71, 0.74, 0.69]) for (const sx of [-1, 1]) { const y = vy(v) + (r() - 0.5) * 10;
    c.strokeStyle = "rgba(150,72,34,0.5)"; c.lineWidth = 5 + r() * 4; c.beginPath(); c.moveTo(256 + sx * 40, y); c.quadraticCurveTo(256 + sx * 130, y + (r() - 0.5) * 16, 256 + sx * 230, y + (r() - 0.5) * 20); c.stroke(); }
  for (let k = 0; k < 7; k++) { const v = 0.05 + r() * 0.5, sx = r() < 0.5 ? -1 : 1; c.strokeStyle = `rgba(${SOOTC},0.3)`; c.lineWidth = 5; c.beginPath(); c.moveTo(256 + sx * 60, vy(v)); c.lineTo(256 + sx * 230, vy(v) + (r() - 0.5) * 10); c.stroke(); }
}));
/** rust streaks running down the steam dome from under its brass cap band */
/** (painted at full strength; shown at about 45 % opacity, which keeps the soft soot free of banding) */
const DOMEWEAR = () => once("domeWearT2", () => canvasTex(512, 256, (c) => {
  const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, `rgba(${SOOTC},0.85)`); gr.addColorStop(0.5, `rgba(${SOOTC},0.22)`); gr.addColorStop(1, `rgba(${SOOTC},0)`); c.fillStyle = gr; c.fillRect(0, 0, 512, 256);
  let sd = 20; for (const x of [70, 150, 205, 300, 370, 440]) streak(c, x, 8, 150 + (x % 70), 10, 1, sd++); }));
/** grime on a crate face: darker scuffed corners and edges, a few scrapes */
const CRATEWEAR = () => once("crateWearT23", () => canvasTex(256, 256, (c) => {
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) blob(c, x, y, 110, 110, "70,42,30", 0.7);
  const gr = c.createLinearGradient(0, 256, 0, 170); gr.addColorStop(0, "rgba(70,42,30,0.35)"); gr.addColorStop(1, "rgba(70,42,30,0)"); c.fillStyle = gr; c.fillRect(0, 170, 256, 86);
  c.lineCap = "round"; for (const [x0, y0, x1, y1] of [[30, 200, 110, 190], [150, 40, 230, 52], [20, 120, 60, 104]]) { c.strokeStyle = "rgba(255,236,200,0.35)"; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = "rgba(70,42,30,0.3)"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0 + 4); c.lineTo(x1, y1 + 4); c.stroke(); } }));
/** the coal dust ground into the deck in front of the bunker */
const COALDUST = () => once("coalDustT4", () => canvasTex(512, 512, (c) => { c.scale(1, 1.6);
  blob(c, 256, 90, 230, 90, "46,49,72", 1); blob(c, 330, 170, 160, 70, "46,49,72", 0.7, 0.2);
  const r = rng(3); c.lineCap = "round"; for (let k = 0; k < 9; k++) { const x = 80 + r() * 340, y = 80 + r() * 120; c.strokeStyle = `rgba(46,49,72,${0.15 + r() * 0.2})`; c.lineWidth = 10 + r() * 18; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40, y + 50 + r() * 40, x + 20 + r() * 60, y + 110 + r() * 60); c.stroke(); } }));
/** a dark ring of dried water where the bucket has stood (one ring, soft) */
const RINGSTAIN = () => once("ringStainT23", () => canvasTex(256, 256, (c) => {
  c.strokeStyle = "rgba(40,34,52,0.45)"; c.lineWidth = 12; c.beginPath(); c.ellipse(128, 128, 104, 98, 0.2, 0, 7); c.stroke();
  blob(c, 128, 128, 120, 112, "40,34,52", 0.18); c.strokeStyle = "rgba(40,34,52,0.25)"; c.lineWidth = 6; c.beginPath(); c.ellipse(138, 122, 112, 104, 0.2, 0.4, 2.2); c.stroke(); }));
/** the warm spill of the fire on the deck and the hearth plate in front of the doors (added light) */
const SPILL = () => once("spillT", () => canvasTex(256, 256, (c) => {
  for (const sx of [-1, 1]) { const gr = c.createRadialGradient(128 + sx * 44, 0, 4, 128 + sx * 44, 0, 200); gr.addColorStop(0, "rgba(255,150,60,0.4)"); gr.addColorStop(0.35, "rgba(255,120,40,0.16)"); gr.addColorStop(1, "rgba(255,110,40,0)"); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); } }));
const additive = (t: THREE.Texture) => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 });
/** a wrapped overlay: part of an open cylinder (radius r, height h, round y) carrying a transparent painted texture */
const wrap = (p: THREE.Object3D, t: THREE.Texture, r: number, h: number, th0: number, thL: number) => { fixAlpha(t);
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true, th0, thL), new THREE.MeshBasicMaterial({ map: t, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  o.renderOrder = 3; o.userData.noInk = true; p.add(o); return o; };

// ======================================================================================================
// MOUNDS: the coin heap, the coal heap, gold dust (one smooth or faceted shell, a few big pieces on top)
// ======================================================================================================
/** a mound over an ellipse rx x rz, height h, rim at y = 0. H(u, a) gives the height at radius fraction u, angle a */
function moundGeo(rx: number, rz: number, h: number, o: { seed?: number; rings?: number; segs?: number; wob?: number; pow?: number; jit?: number; bump?: number; freq?: number } = {}) {
  const r = rng(o.seed ?? 1), rings = o.rings ?? 10, segs = o.segs ?? 40, wob = o.wob ?? 0.1, pw = o.pow ?? 0.7, jit = o.jit ?? 0, bp = o.bump ?? 0, fq = o.freq ?? 50;
  const ph = [r() * 6, r() * 6, r() * 6, r() * 6, r() * 6];
  const H0 = (u: number, a: number) => { const f = Math.max(0, 1 - u * u); return h * Math.pow(f, pw) * (1 + wob * (Math.sin(a * 2 + ph[0]) * 0.6 + Math.sin(a * 3 + ph[1]) * u * 0.6 + Math.sin(u * 5 + ph[2]) * 0.4)); };
  const B = (u: number, a: number) => { const x = rx * u * Math.cos(a), z = rz * u * Math.sin(a), f = Math.max(0, 1 - u * u);
    return bp * Math.min(1, f * 3) * (Math.sin(x * fq + ph[3]) * Math.sin(z * fq * 0.93 + ph[4]) + 0.5 * Math.sin((x * 0.8 - z * 0.6) * fq * 1.7)); };
  const H = (u: number, a: number) => H0(u, a) + B(u, a);
  const pos: number[] = [0, H(0, 0), 0], uv: number[] = [0.5, 0.5], idx: number[] = [];
  for (let i = 1; i <= rings; i++) for (let j = 0; j < segs; j++) {
    const u = i / rings, a = (j / segs) * Math.PI * 2, e = i < rings ? 1 : 0, jx = 1 + e * jit * 0.35 * (r() - 0.5), jy = 1 + e * jit * (r() - 0.5);
    pos.push(rx * u * Math.cos(a) * jx, e * H(u, a) * jy, rz * u * Math.sin(a) * jx); uv.push(0.5 + 0.5 * u * Math.cos(a), 0.5 + 0.5 * u * Math.sin(a));
  }
  const V = (i: number, j: number) => 1 + (i - 1) * segs + (((j % segs) + segs) % segs);
  for (let j = 0; j < segs; j++) idx.push(0, V(1, j + 1), V(1, j));
  for (let i = 1; i < rings; i++) for (let j = 0; j < segs; j++) idx.push(V(i, j), V(i, j + 1), V(i + 1, j), V(i, j + 1), V(i + 1, j + 1), V(i + 1, j));
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeVertexNormals();
  /** height at local (x, z) */
  const at = (x: number, z: number) => { const ux = x / rx, uz = z / rz; return H(Math.min(1, Math.hypot(ux, uz)), Math.atan2(uz, ux)); };
  /** the bump (lump) term alone at local (x, z): > 0 on the lumps, < 0 in the hollows */
  const bumpAt = (x: number, z: number) => { const ux = x / rx, uz = z / rz; return B(Math.min(1, Math.hypot(ux, uz)), Math.atan2(uz, ux)); };
  return { geo, at, bumpAt };
}
/** toon coal colouring by vertex normal: slate base #2E3148, a lit side #4B5270 towards the key light (upper front
 *  left), a cool blue rim on the grazing tops and a faint violet bounce underneath. Never black. */
const COAL_C = { base: new THREE.Color("#25273a"), lit: new THREE.Color("#3f455f"), rim: new THREE.Color("#5a6c94"), bounce: new THREE.Color("#342c48") };
function toonCoal(geo: THREE.BufferGeometry, seed: number) {
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, col = new Float32Array(n * 3), r = rng(seed), c = new THREE.Color(), nv = new THREE.Vector3();
  const L = new THREE.Vector3(-0.45, 0.8, 0.4).normalize(), Rm = new THREE.Vector3(0.6, 0.5, -0.6).normalize();
  for (let i = 0; i < n; i++) {
    nv.fromBufferAttribute(N, i); const d = nv.dot(L), rm = nv.dot(Rm), j = (r() - 0.5) * 0.06;
    c.copy(COAL_C.base);
    if (d > 0.25) c.lerp(COAL_C.lit, Math.min(1, (d - 0.25) / 0.35));
    if (rm > 0.7) c.lerp(COAL_C.rim, Math.min(0.35, (rm - 0.7) / 0.3));
    if (nv.y < -0.2) c.lerp(COAL_C.bounce, Math.min(1, (-0.2 - nv.y) / 0.5));
    col[i * 3] = c.r + j; col[i * 3 + 1] = c.g + j; col[i * 3 + 2] = c.b + j;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); return geo;
}
const COALM = () => once("coalT", () => std({ vertexColors: true, roughness: 0.9, metalness: 0.0, emissive: new THREE.Color("#0e0f1a"), emissiveIntensity: 1 }));
const COALMOUND = COALM;
/** one rounded coal lump (a subdivided, dented, slightly squashed boulder), centre at (x, y, z), radius about s */
export function coalLump(p: THREE.Object3D, x: number, y: number, z: number, s: number, seed: number) {
  const r = rng(seed); let geo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 1); geo.deleteAttribute("normal"); geo.deleteAttribute("uv"); geo = mergeVertices(geo);
  const k = [r() * 6, r() * 6, r() * 6, 0.85 + r() * 0.4, 0.62 + r() * 0.2], P = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i);
    const d = 1 + 0.16 * Math.sin(v.x * 2.1 + k[0]) * Math.sin(v.y * 2.4 + k[1]) + 0.12 * Math.sin(v.z * 2.9 + k[2]) * Math.sin(v.x * 1.7) - 0.18 * Math.max(0, v.dot(new THREE.Vector3(Math.cos(k[0]), 0.3, Math.sin(k[0])).normalize()) - 0.55);
    // two flat cleavage faces cut it blocky (coal breaks in planes), then squash
    let x = v.x * d, y = v.y * d, z = v.z * d; const cl = 0.72 + 0.1 * Math.sin(k[1]); x = Math.max(-cl, Math.min(cl, x)); z = Math.max(-0.85, Math.min(0.85, z)); y = Math.min(y, 0.7);
    P.setXYZ(i, x * k[3], y * k[4], z); }
  geo.computeVertexNormals();
  const o = mesh(toonCoal(geo, seed + 3), COALM()); o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5); p.add(o); return o;
}
/** a heap of coal: a low rounded mound (lump-sized bumps, toon slate colour) covered with rounded lumps of 4 to 12 cm.
 *  lumps is a minimum count; bigger heaps get more. Returns the group (base y = 0) */
export function coalHeap(rx = 0.5, rz = 0.4, h = 0.35, seed = 5, lumps = 10) {
  const G = g(), r = rng(seed + 11), m = moundGeo(rx * 0.92, rz * 0.92, h * 0.72, { seed, rings: 12, segs: 36, wob: 0.14, pow: 0.8, jit: 0.15, bump: Math.min(0.03, h * 0.08), freq: 34 });
  toonCoal(m.geo, seed); G.add(mesh(m.geo, COALMOUND()));
  const count = Math.max(lumps, Math.min(150, Math.round((rx * rz) / 0.0021)));
  for (let i = 0; i < count; i++) { const u = Math.pow(r(), 0.7) * 0.97, a = r() * 6.28, x = rx * 0.92 * u * Math.cos(a), z = rz * 0.92 * u * Math.sin(a), s = (0.03 + r() * r() * 0.04) * Math.min(1, h / 0.25 + 0.45);
    coalLump(G, x, m.at(x, z) + s * 0.25, z, s, seed * 31 + i); }
  return G;
}

// ======================================================================================================
// THE FUSIBLE PLUG — the hero: a brass plug with a hex head and a soft lead core
// ======================================================================================================
/** profile of the plug's threaded brass body, from the hex top up to the tip (k = scale); returns [outer, top] */
function plugBody(k: number): [P2, number] {
  const Hh = 0.014 * k, prof: P2 = [[0.0125 * k, Hh], [0.0125 * k, Hh + 0.003 * k]];
  let y = Hh + 0.0045 * k; const pitch = 0.0042 * k, top = Hh + 0.046 * k;
  while (y < top - 0.006 * k) { const ro = 0.0124 * k - 0.0016 * k * ((y - Hh) / (0.046 * k)), ri = ro - 0.0016 * k;
    prof.push([ri, y], [ro, y + pitch * 0.42], [ro, y + pitch * 0.58], [ri, y + pitch]); y += pitch; }
  prof.push([0.0104 * k, y + 0.0012 * k], [0.0104 * k, top - 0.0018 * k], [0.0086 * k, top]);
  return [prof, top];
}
/** THE FUSIBLE PLUG at true size (s = 1: 3.3 cm across the hex flats, 6 cm tall), standing on its hex head with the
 *  threaded end up: a chamfered brass hex, a short neck, a slightly tapered body with crisp V threads (bands), a
 *  chamfered tip, and the soft grey LEAD core filling the tapered bore, showing as a domed grey disc in the tip and in
 *  the middle of the hex face. `cut: true` takes a 120° wedge out (facing +z) to show the lead core inside. */
export function plug2(s = 1, o: { cut?: boolean } = {}) {
  const G = g(), I = g(), k = s, cut = !!o.cut; G.add(I); if (cut) I.rotation.y = Math.PI / 3;
  const brass = K.brass(), lead = M.lead(), Hh = 0.014 * k, R = 0.0192 * k, ch = 0.0022 * k;
  const rc0 = 0.0074 * k, [body, top] = plugBody(k), rc1 = 0.0058 * k, rcAt = (y: number) => rc0 + ((rc1 - rc0) * y) / top;
  const phiL = cut ? (Math.PI * 4) / 3 : Math.PI * 2;
  const L = (prof: P2, m: THREE.Material, seg: number) => { const o2 = mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg, 0, phiL), m); I.add(o2); return o2; };
  // hex head (a 6-sided lathe: chamfered top and bottom edges catch the light)
  const hexP: P2 = [[rcAt(0), 0], [R * 0.86, 0], [R, ch], [R, Hh - ch], [R * 0.86, Hh], [0.0125 * k, Hh]];
  L(hexP, brass, cut ? 4 : 6);
  // threaded body down to the tip, and the bore filled with lead
  const bodyP: P2 = [...body, [rcAt(top), top]];
  L(bodyP, brass, cut ? 32 : 48);
  // the lead core: it sags out of the tip a little and slumps over the lip like a half-melted candle end
  const leadP: P2 = [[0, -0.0006 * k], [rc0 * 0.7, -0.0005 * k], [rc0, 0], [rc1, top], [rc1 * 1.18, top + 0.0005 * k], [rc1 * 1.22, top + 0.0013 * k], [rc1 * 0.95, top + 0.0024 * k], [rc1 * 0.5, top + 0.0027 * k], [0, top + 0.0022 * k]];
  L(leadP, lead, cut ? 16 : 24);
  if (!cut) { const dr = tube(I, [[rc1 * 1.1, top + 0.0012 * k, 0], [rc1 * 1.5, top - 0.0004 * k, 0.0004 * k], [0.0102 * k, top - 0.0035 * k, 0.0008 * k]], 0.0011 * k, lead, 10); dr.rotation.y = 0.6; }
  if (cut) {
    // section faces at phi = 0 and phi = 240°: brass (hex + body, outside the bore) and lead (the core)
    const brassSec: P2 = [[rcAt(0), 0], [R, 0], [R, Hh], ...body, [rcAt(top), top]];
    const leadSec: P2 = [[0, -0.0006 * k], [rc0, 0], ...leadP.slice(3)];
    const sec = (pts: P2, m: THREE.Material, phi: number, flip: boolean) => {
      const sh = new THREE.Shape(pts.map(([r, y]) => new THREE.Vector2(flip ? -r : r, y))), o2 = mesh(new THREE.ShapeGeometry(sh), m);
      o2.rotation.y = flip ? phi + Math.PI / 2 : phi - Math.PI / 2; I.add(o2);
    };
    // the join between brass and lead: a thin dark tinning line along the bore
    const jw = 0.00055 * k, joinSec: P2 = [[rc0 - jw, 0], [rc0 + jw, 0], [rc1 + jw, top], [rc1 - jw, top]];
    for (const [phi, flip] of [[0, false], [(Math.PI * 4) / 3, true]] as [number, boolean][]) { sec(brassSec, K.brassDk(), phi, flip); sec(leadSec, M.leadCut(), phi, flip); }
    const sj = (phi: number, flip: boolean) => { const sh = new THREE.Shape(joinSec.map(([r, y]) => new THREE.Vector2(flip ? -r : r, y))), o2 = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.join());
      o2.rotation.y = flip ? phi + Math.PI / 2 : phi - Math.PI / 2; o2.position.add(new THREE.Vector3(Math.cos(phi + (flip ? 0.02 : -0.02)), 0, -Math.sin(phi)).multiplyScalar(0)); o2.renderOrder = 1; (o2.material as THREE.Material).polygonOffset = true; (o2.material as THREE.Material).polygonOffsetFactor = -2; I.add(o2); };
    sj(0, false); sj((Math.PI * 4) / 3, true);
  }
  return G;
}
/** height of the plug's hex head at scale s (to seat it on a plate) */
export const PLUG_HEX = 0.014;
/** a piece of boiler plate (w x h, facing +z, base at y = 0, a slight curve) with the fusible plug screwed in at its
 *  centre: hex head out, lead core showing, a straw-to-blue heat tint round it and a lap seam strap along the bottom.
 *  plug: false shows the freshly drilled and tapped hole instead (one dark bore with a bright cut lip). */
export function plugPlate(o: { plug?: boolean; w?: number; h?: number; s?: number } = {}) {
  const G = g(), w = o.w ?? 0.36, h = o.h ?? 0.28, t = 0.024, s = o.s ?? 1, Rb = 1.6;
  const geo = new THREE.BoxGeometry(w, h, t, 18, 1, 1), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setZ(i, P.getZ(i) - (x * x) / (2 * Rb)); }
  geo.computeVertexNormals(); const pl = mesh(geo, M.head()); pl.position.set(0, h / 2, 0); G.add(pl);
  const cz = t / 2, cy = h * 0.55;
  const tint = once("tintT3", () => canvasTex(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 128, 6, 128, 128, 126); gr.addColorStop(0, "rgba(214,178,116,1)"); gr.addColorStop(0.35, "rgba(170,110,70,0.75)"); gr.addColorStop(0.6, "rgba(86,84,150,0.45)"); gr.addColorStop(1, "rgba(60,70,110,0)");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256); }));
  (overlay(G, tint, 0.1, 0.1, 0, cy, cz + 0.0015, 0, 0, false).material as THREE.Material).opacity = 0.3;
  // a scorch ring round the plug, the brass flange it screws through, and the lap seams of the plates (lines, no rivets)
  overlay(G, once("scorchT3", () => canvasTex(256, 256, (c) => { const gr = c.createRadialGradient(128, 128, 40, 128, 128, 126); gr.addColorStop(0, "rgba(58,46,58,0)"); gr.addColorStop(0.45, "rgba(70,40,40,1)"); gr.addColorStop(0.7, "rgba(58,46,58,0.55)"); gr.addColorStop(1, "rgba(58,46,58,0)"); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); })), 0.16, 0.16, 0, cy, cz + 0.0012).material.opacity = 0.3;
  if (o.plug !== false) { const fl = lathe(G, [[0.0125 * s, 0], [0.025 * s, 0], [0.027 * s, 0.002 * s], [0.023 * s, 0.004 * s], [0.0125 * s, 0.004 * s]], K.brass(), 40); fl.rotation.x = Math.PI / 2; fl.position.set(0, cy, cz - 0.001); }
  // soot gathered along the top of the plate and rust streaks bleeding down from the upper lap (bent to the plate's curve)
  { const wv = overlay(G, DOMEWEAR(), w, h * 0.7, 0, h * 0.62, cz + 0.0012); (wv.material as THREE.Material).opacity = 0.42; const pg = new THREE.PlaneGeometry(w, h * 0.7, 18, 1), PP = pg.attributes.position;
    for (let i = 0; i < PP.count; i++) { const x = PP.getX(i); PP.setZ(i, -(x * x) / (2 * Rb)); } wv.geometry = pg; }
  box(G, w + 0.004, 0.024, 0.008, K.iron(), 0, h - 0.03, cz + 0.002, 0.003);   // upper plate's lap edge
  box(G, 0.022, h - 0.08, 0.008, K.iron(), w * 0.32, 0.05, cz + 0.002, 0.003); // a vertical butt strap
  box(G, 0.004, h - 0.08, 0.004, flatPaint("#2a2c3c", 0.9), w * 0.32 - 0.013, 0.05, cz + 0.0025, 0); // its caulked seam line
  if (o.plug !== false) { const pg = plug2(s); pg.rotation.x = -Math.PI / 2; pg.position.set(0, cy, cz + PLUG_HEX * s); G.add(pg); }
  else {
    const bore = mesh(new THREE.CircleGeometry(0.0118 * s, 28), flatPaint("#1e1c2c", 0.9)); bore.position.set(0, cy, cz + 0.0025); G.add(bore);
    const lip = mesh(new THREE.RingGeometry(0.0118 * s, 0.0152 * s, 28), M.steelBright()); lip.position.set(0, cy, cz + 0.0027); G.add(lip);
  }
  // the lap seam: a second plate edge and a cover strap along the bottom
  box(G, w + 0.004, 0.05, 0.014, K.iron(), 0, 0.02, cz + 0.004, 0.005);
  box(G, w + 0.004, 0.018, 0.02, K.ironDk(), 0, 0.0, cz + 0.002, 0.004);
  return G;
}
/** a plumber's lead ladle: iron bowl with a pouring lip, long iron handle with a wooden grip, molten lead in it */
export function leadLadle() {
  const G = g();
  lathe(G, [[0, 0], [0.04, 0.002], [0.062, 0.02], [0.07, 0.048], [0.074, 0.052], [0.066, 0.052], [0.058, 0.024], [0.036, 0.01], [0, 0.008]], K.ironDk(), 32);
  box(G, 0.04, 0.012, 0.04, K.ironDk(), 0.07, 0.042, 0, 0.005).rotation.z = 0.35;
  const mol = mesh(new THREE.CircleGeometry(0.06, 32), M.molten()); mol.rotation.x = -Math.PI / 2; mol.position.y = 0.04; G.add(mol);
  const H = g(); H.position.set(-0.066, 0.04, 0); H.rotation.z = Math.PI / 2 + 0.22; G.add(H);
  cyl(H, 0.007, 0.008, 0.36, K.ironDk(), 0, 0, 0, 8);
  lathe(H, [[0.009, 0], [0.016, 0.02], [0.016, 0.13], [0.012, 0.15], [0, 0.152]], oak("#6e4224"), 14, 0, 0.3, 0);
  return G;
}
/** a pig of soft lead (a stamped bar), base y = 0 */
export function leadPig() {
  const G = g(), w0 = 0.3, d0 = 0.1, w1 = 0.26, d1 = 0.07, h = 0.07;
  const v = [[-w0 / 2, 0, -d0 / 2], [w0 / 2, 0, -d0 / 2], [w0 / 2, 0, d0 / 2], [-w0 / 2, 0, d0 / 2], [-w1 / 2, h, -d1 / 2], [w1 / 2, h, -d1 / 2], [w1 / 2, h, d1 / 2], [-w1 / 2, h, d1 / 2]];
  const f = [[0, 1, 2, 3], [7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], pos: number[] = [];
  for (const q of f) for (const i of [q[0], q[1], q[2], q[0], q[2], q[3]]) pos.push(...v[i]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); G.add(mesh(geo, M.lead()));
  const st = once("pigT", () => canvasTex(512, 160, (c) => { c.textAlign = "center"; c.font = "bold 92px Georgia, serif"; c.fillStyle = "rgba(255,255,255,0.55)"; c.fillText("GALENA", 258, 112); c.fillStyle = "rgba(70,74,86,0.85)"; c.fillText("GALENA", 254, 108); }));
  decal(G, st, 0.22, 0.068, 0, h + 0.001, 0, 0, -Math.PI / 2, { rough: 0.6, metal: 0.2 });
  return G;
}

// ======================================================================================================
// THE GEOCIST HEATING CO. BOILER, No. 7 — the hero prop
// ======================================================================================================
export const BOILER_Y = 1.42;
/** where boiler2({ plug: true }) puts the fusible plug (local; it sticks out +z from the front head) */
export const BOILER_PLUG = new THREE.Vector3(0.245, BOILER_Y - 0.31, 0.1);
let FIRE: THREE.Texture | null = null;
/** the fire seen through a door arch: dark violet-red firebox roof, flame tongues licking up from the fire bed, the
 *  bed itself an ember gradient (#FFE07A at the heart, #FF6A1E, #B8321A at the back) with a jagged top of coals */
const fireTex = () => FIRE ??= canvasTex(256, 256, (c) => {
  const bg = c.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, "#3a1426"); bg.addColorStop(0.45, "#8a2a1c"); bg.addColorStop(1, "#d8501c"); c.fillStyle = bg; c.fillRect(0, 0, 256, 256);
  const tongue = (x: number, h: number, w: number, lean: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w, 256);
    c.bezierCurveTo(x - w * 0.9, 256 - h * 0.5, x + lean * 0.4 - w * 0.2, 256 - h * 0.75, x + lean, 256 - h); c.bezierCurveTo(x + lean * 0.3 + w * 0.3, 256 - h * 0.6, x + w, 256 - h * 0.35, x + w, 256); c.fill(); };
  for (const [x, h, w, l] of [[40, 170, 36, -14], [96, 220, 42, 10], [150, 196, 40, -8], [206, 160, 36, 12], [128, 120, 60, 0]]) tongue(x, h, w, l, "#ff6a1e");
  for (const [x, h, w, l] of [[44, 120, 22, -8], [98, 168, 26, 6], [152, 146, 24, -6], [204, 112, 22, 8]]) tongue(x, h, w, l, "#ffb23a");
  for (const [x, h, w, l] of [[98, 104, 12, 4], [152, 90, 12, -3]]) tongue(x, h, w, l, "#ffe07a");
  // the fire bed: a jagged band of glowing coal with an ember gradient
  const bed = c.createLinearGradient(0, 256, 0, 190); bed.addColorStop(0, "#ffe07a"); bed.addColorStop(0.45, "#ff6a1e"); bed.addColorStop(1, "#b8321a");
  c.fillStyle = bed; c.beginPath(); c.moveTo(0, 256); const r = rng(4); for (let x = 0; x <= 256; x += 16) c.lineTo(x, 200 + r() * 22); c.lineTo(256, 256); c.fill();
  c.strokeStyle = "rgba(120,30,20,0.55)"; c.lineWidth = 5; c.lineCap = "round"; for (const [x0, x1, y] of [[14, 70, 236], [90, 150, 230], [170, 240, 238], [50, 110, 250], [140, 200, 250]]) { c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y - 8, x1, y); c.stroke(); }
});
/** drum along z with the front head facing +z at z = 0, drum centre at y = 1.42: green lagging in brass bands with two
 *  lagging seam straps; a dished iron front head with the maker's plate, a handhole yoke, the water-gauge glass on its
 *  enamel FULL/LOW plate in a brass guard frame, three try-cocks, the pressure gauge on a pigtail siphon; a steam dome
 *  with a brass cap, the safety valve with its lever and ball, the whistle with its pull rod; the main steam pipe with
 *  flanges and a stop valve running aft and down; a feed pump; two iron saddles; the brick firebox with a red iron
 *  front, arched fire doors open on the glowing coals, soot above them, the ash-pit door with damper slots; the stack.
 *  o.plug adds the fusible plug on the front head (at BOILER_PLUG). o.kit (default true) adds the stoker's things on a
 *  worn hearth plate in front: water bucket and dipper, coal pail, poker and slice bar, an oil can on the ledge and a
 *  rag over the front. */
export function boiler2(o: { L?: number; R?: number; stack?: number; light?: boolean; plug?: boolean; kit?: boolean } = {}) {
  const G = g(), L = o.L ?? 4.6, R = o.R ?? 0.62, Y = BOILER_Y;
  // drum: lagging between the iron heads, brass bands, two seam straps
  const lag = mesh(cylUV(R, L - 0.2, 64), M.lagging()); lag.rotation.x = Math.PI / 2; lag.position.set(0, Y, -L / 2); G.add(lag);
  for (const z of [-0.14, -0.95, -L / 2, -L + 0.95, -L + 0.14]) { const b = mesh(new THREE.CylinderGeometry(R + 0.018, R + 0.018, 0.07, 64), K.brass()); b.rotation.x = Math.PI / 2; b.position.set(0, Y, z); G.add(b); }
  for (const a of [-0.85, 0.85]) { const S = g(); S.position.set(0, Y, 0); S.rotation.z = a; G.add(S); box(S, 0.05, 0.02, L - 0.3, K.ironDk(), 0, R - 0.006, -L / 2, 0.007); }
  // front head: a dished iron end (flat in the middle, rolled to the rim), a brass ring
  const HP: P2 = [[0, -0.07], [R + 0.03, -0.07], [R + 0.03, 0], [R - 0.02, 0.03], [0.5, 0.08], [0.42, 0.095], [0, 0.095]];
  const head = lathe(G, HP, M.head(), 64); head.rotation.x = Math.PI / 2; head.position.set(0, Y, -0.03);
  const headZ = (r: number) => { for (let i = HP.length - 1; i > 3; i--) { const [r0, z0] = HP[i], [r1, z1] = HP[i - 1]; if (r >= r0 && r <= r1) return -0.03 + z0 + ((z1 - z0) * (r - r0)) / (r1 - r0); } return 0.0; };
  const ring = mesh(new THREE.TorusGeometry(R + 0.02, 0.026, 8, 64), K.brass()); ring.position.set(0, Y, 0.0); G.add(ring);
  overlay(G, HEADWEAR(), 0.853, 0.853, 0, Y, 0.0662);
  { const dw = wrap(G, DRUMWEAR(), R + 0.004, L - 0.2, Math.PI - 1.25, 2.5); dw.rotation.x = Math.PI / 2; dw.position.set(0, Y, -L / 2); }
  // the maker's plate on a brass oval backing
  { const ov = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 48), K.brassDk()); ov.scale.set(1, 1, 0.56); ov.rotation.x = Math.PI / 2; ov.position.set(0, Y + 0.2, 0.071); G.add(ov);
    decal(G, img("maker_plate.png"), 0.56, 0.3, 0, Y + 0.2, 0.079, 0, 0, { metal: 0.6, rough: 0.35 }); }
  // handhole plate and yoke with its big nut
  { const hh = mesh(roundedBox(0.3, 0.2, 0.04, 0.02), K.iron()); hh.position.set(0, Y - 0.2, 0.08); G.add(hh);
    box(G, 0.42, 0.05, 0.04, K.ironDk(), 0, Y - 0.225, 0.11, 0.012);
    const nut = mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.05, 6), K.brass()); nut.rotation.x = Math.PI / 2; nut.position.set(0, Y - 0.2, 0.145); G.add(nut); }
  // water gauge: top and bottom brass cocks with red wheel handles, the glass with the water in it, the enamel FULL/LOW
  // plate behind it in a brass frame, two guard rods in front
  const gx = -0.4, gy0 = Y - 0.36, gy1 = Y + 0.16, gz = 0.17;
  for (const yy of [gy0, gy1]) { const r0 = Math.hypot(gx, yy - Y), z0 = headZ(r0), c = mesh(new THREE.CylinderGeometry(0.042, 0.042, gz - z0 + 0.03, 14), K.brass()); c.rotation.x = Math.PI / 2; c.position.set(gx, yy, (gz + z0) / 2 + 0.01); G.add(c);
    const w = mesh(new THREE.TorusGeometry(0.036, 0.01, 6, 18), K.red()); w.position.set(gx - 0.08, yy, gz); w.rotation.y = Math.PI / 2; G.add(w); box(G, 0.08, 0.014, 0.014, K.brass(), gx - 0.04, yy - 0.007, gz); }
  { const ph = gy1 - gy0 - 0.06, pz = gz - 0.04;
    const pm = std({ map: img("gauge_plate.png"), roughness: 0.4 }); const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.075, ph), pm); pp.position.set(gx, gy0 + 0.03 + ph / 2, pz + 0.006); G.add(pp);
    box(G, 0.1, ph + 0.02, 0.012, K.brassDk(), gx, gy0 + 0.02, pz, 0.004);
    for (const sx of [-1, 1]) box(G, 0.014, ph + 0.03, 0.03, K.brass(), gx + sx * 0.05, gy0 + 0.015, pz + 0.01, 0.005);
    cyl(G, 0.021, 0.021, ph, M.glassClear(), gx, gy0 + 0.03, gz, 14);
    cyl(G, 0.016, 0.016, ph * 0.58, M.water(), gx, gy0 + 0.03, gz, 12);
    for (const sx of [-1, 1]) cyl(G, 0.0065, 0.0065, ph, K.brass(), gx + sx * 0.034, gy0 + 0.03, gz + 0.03, 8); }
  // three try-cocks with lever handles, stepped on the right
  for (let i = 0; i < 3; i++) { const yy = Y - 0.3 + i * 0.17, z0 = headZ(Math.hypot(0.42, yy - Y)), c = mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.15 - z0 + 0.06, 12), K.brass()); c.rotation.x = Math.PI / 2; c.position.set(0.42, yy, (0.15 + z0) / 2); G.add(c);
    box(G, 0.1, 0.02, 0.02, K.brassDk(), 0.44, yy + 0.022, 0.16, 0.007); }
  // the fusible plug on the front head
  if (o.plug) { const pg = plug2(2.2); pg.rotation.x = -Math.PI / 2; const z0 = headZ(Math.hypot(BOILER_PLUG.x, BOILER_PLUG.y - Y)); pg.position.set(BOILER_PLUG.x, BOILER_PLUG.y, z0 + PLUG_HEX * 2.2); G.add(pg); }
  // pressure gauge on a pigtail siphon above the head
  { const px = 0.32, py = Y + R + 0.28;
    tube(G, [[px, Y + R - 0.05, -0.08], [px, Y + R + 0.02, -0.08], [px + 0.07, Y + R + 0.07, -0.08], [px, Y + R + 0.12, -0.08], [px - 0.07, Y + R + 0.07, -0.06], [px, Y + R + 0.04, -0.04], [px, py - 0.14, -0.02]], 0.013, K.brass(), 64);
    const cs = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 40), K.brass()); cs.rotation.x = Math.PI / 2; cs.position.set(px, py, 0.0); G.add(cs);
    const dial = once("bdial", () => canvasTex(256, 256, (c) => {
      c.fillStyle = "#f6f0de"; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill();
      c.strokeStyle = "#c62a20"; c.lineWidth = 18; c.beginPath(); c.arc(128, 128, 100, Math.PI * 1.95, Math.PI * 2.25); c.stroke();
      c.strokeStyle = "#2a2a2a"; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + 1.5 * i / 10); c.lineWidth = i % 5 ? 4 : 7; c.beginPath(); c.moveTo(128 + (i % 5 ? 98 : 86) * Math.cos(a), 128 + (i % 5 ? 98 : 86) * Math.sin(a)); c.lineTo(128 + 114 * Math.cos(a), 128 + 114 * Math.sin(a)); c.stroke(); }
      c.fillStyle = "#2a2a2a"; c.font = "bold 28px Georgia, serif"; c.textAlign = "center"; c.fillText("LBS", 128, 190); c.font = "bold 22px Georgia, serif"; c.fillText("0", 62, 200); c.fillText("150", 196, 200);
      c.strokeStyle = "#1b1b1b"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 92 * Math.cos(-0.45), 128 + 92 * Math.sin(-0.45)); c.stroke();
      c.fillStyle = "#1b1b1b"; c.beginPath(); c.arc(128, 128, 14, 0, 7); c.fill(); }));
    const dm = new THREE.Mesh(new THREE.CircleGeometry(0.135, 40), std({ map: dial, roughness: 0.35 })); dm.position.set(px, py, 0.042); G.add(dm);
    const bz = mesh(new THREE.TorusGeometry(0.142, 0.016, 8, 40), K.brassDk()); bz.position.set(px, py, 0.044); G.add(bz); }
  // steam dome (iron, brass foot band and cap), safety valve, whistle
  const dz = -1.3;
  lathe(G, [[0.3, 0], [0.3, 0.06], [0.27, 0.08], [0.27, 0.36], [0.23, 0.44], [0.13, 0.48], [0, 0.49]], K.iron(), 48, 0, Y + R - 0.1, dz);
  { const b = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 48), K.brass()); b.position.set(0, Y + R - 0.06, dz); G.add(b);
    const b2 = mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.04, 48), K.brass()); b2.position.set(0, Y + R + 0.2, dz); G.add(b2); }
  lathe(G, [[0.14, 0], [0.14, 0.04], [0.06, 0.08], [0, 0.09]], K.brass(), 32, 0, Y + R + 0.38, dz);
  { const w2 = wrap(G, DOMEWEAR(), 0.274, 0.2, -1.9, 3.8); w2.position.set(0, Y + R + 0.08, dz); (w2.material as THREE.Material).opacity = 0.5; }
  const sv = Y + R + 0.46;
  lathe(G, [[0.055, 0], [0.055, 0.12], [0.08, 0.14], [0.08, 0.18], [0.03, 0.2], [0, 0.2]], K.brass(), 24, 0, sv, dz);
  box(G, 0.026, 0.22, 0.026, K.ironDk(), 0, sv, dz - 0.24, 0.006);
  box(G, 0.032, 0.032, 0.72, K.ironDk(), 0, sv + 0.2, dz + 0.1, 0.008);
  const ball = mesh(new THREE.SphereGeometry(0.08, 20, 14), K.ironDk()); ball.position.set(0, sv + 0.21, dz + 0.42); G.add(ball);
  { const wx = 0.32, wz = -2.05;
    cyl(G, 0.026, 0.026, 0.48, K.brass(), wx, Y + R - 0.05, wz, 12);
    lathe(G, [[0.04, 0], [0.05, 0.03], [0.05, 0.05], [0.062, 0.06], [0.062, 0.28], [0.07, 0.3], [0.07, 0.33], [0.035, 0.37], [0.012, 0.42], [0, 0.43]], K.brass(), 28, wx, Y + R + 0.43, wz);
    box(G, 0.16, 0.02, 0.02, K.brassDk(), wx + 0.06, Y + R + 0.47, wz, 0.006);
    cyl(G, 0.006, 0.006, 0.9, K.ironDk(), wx + 0.14, Y + R - 0.42, wz, 6);
    const kn = mesh(new THREE.SphereGeometry(0.03, 12, 10), oak("#7a4a28")); kn.position.set(wx + 0.14, Y + R - 0.44, wz); G.add(kn); }
  // main steam pipe from the dome aft and down through the deck, with flanges and a big stop valve wheel
  { const m = K.ironDk(), pts: V3[] = [[0, Y + R + 0.3, dz - 0.3], [0, Y + R + 0.42, dz - 0.6], [-0.3, Y + R + 0.42, dz - 1.4], [-0.68, Y + R + 0.2, dz - 2.0], [-0.82, Y - 0.3, dz - 2.4], [-0.82, 0.02, dz - 2.6]];
    tube(G, pts, 0.055, m, 80);
    flange(G, [-0.3, Y + R + 0.42, dz - 1.4], [0, 0, -1], 0.1, m); flange(G, [-0.82, Y - 0.3, dz - 2.4], [0, 1, -0.4], 0.1, m);
    const vb = mesh(new THREE.SphereGeometry(0.11, 18, 14), K.brass()); vb.position.set(-0.3, Y + R + 0.42, dz - 1.15); G.add(vb);
    cyl(G, 0.015, 0.015, 0.18, K.brass(), -0.3, Y + R + 0.48, dz - 1.15, 8);
    const wh = mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 28), K.red()); wh.rotation.x = Math.PI / 2; wh.position.set(-0.3, Y + R + 0.66, dz - 1.15); G.add(wh);
    for (let k = 0; k < 3; k++) { const s = box(G, 0.2, 0.014, 0.014, K.red(), -0.3, Y + R + 0.653, dz - 1.15, 0.004); s.rotation.y = (k * Math.PI) / 3; } }
  // feed pump on the deck beside the boiler, its pipe up into the drum through a check valve
  { const px = -0.98, pz = -0.75;
    box(G, 0.34, 0.08, 0.34, K.ironDk(), px, 0, pz, 0.015);
    lathe(G, [[0.09, 0], [0.09, 0.4], [0.11, 0.42], [0.11, 0.46], [0.05, 0.5], [0, 0.5]], K.iron(), 24, px, 0.08, pz);
    box(G, 0.03, 0.03, 0.5, K.ironDk(), px, 0.62, pz + 0.1, 0.008).rotation.x = -0.3;
    tube(G, [[px + 0.08, 0.35, pz], [px + 0.25, 0.4, pz], [-R + 0.05, Y - 0.3, pz - 0.05]], 0.025, K.brass(), 32);
    const cv = mesh(new THREE.SphereGeometry(0.05, 14, 10), K.brass()); cv.position.set(-R + 0.02, Y - 0.32, pz - 0.05); G.add(cv); }
  // two iron saddles under the back half of the drum
  for (const z of [-2.6, -3.9]) { const s = new THREE.Shape(); s.moveTo(-R - 0.1, 0); s.lineTo(R + 0.1, 0); s.lineTo(R + 0.1, Y - 0.3); s.absarc(0, Y, R + 0.005, -0.35, -Math.PI + 0.35, true); s.lineTo(-R - 0.1, 0);
    const sg = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 24 }); sg.translate(0, 0, -0.07); const sm = mesh(sg, K.ironDk()); sm.position.z = z; G.add(sm); }
  // firebox: brick sides, a red iron front with brass trim and corner posts, fire doors on strap hinges, the ash pit
  const fw = 2 * R + 0.36, fz = 2.2;
  box(G, fw, 0.98, fz, K.brick(), 0, 0, -fz / 2 + 0.02, 0.02);
  box(G, fw + 0.1, 0.06, fz + 0.04, K.ironDk(), 0, 0.98, -fz / 2 + 0.02, 0.02);
  for (const sx of [-1, 1]) { for (const z of [-0.6, -1.4, -2.05]) box(G, 0.05, 0.98, 0.07, K.ironDk(), sx * (fw / 2 + 0.02), 0, z, 0.01);
    box(G, 0.04, 0.06, fz - 0.1, K.ironDk(), sx * (fw / 2 + 0.035), 0.85, -fz / 2 + 0.02, 0.01); }
  box(G, fw + 0.06, 1.0, 0.08, M.redIron(), 0, 0, 0.06, 0.02);
  for (const sx of [-1, 1]) box(G, 0.07, 1.0, 0.1, K.ironDk(), sx * (fw / 2), 0, 0.065, 0.015);
  box(G, fw + 0.12, 0.06, 0.12, K.brass(), 0, 0.96, 0.06, 0.018); box(G, fw + 0.12, 0.05, 0.12, K.brass(), 0, 0.0, 0.06, 0.015);
  box(G, fw - 0.1, 0.03, 0.02, K.brassDk(), 0, 0.74, 0.105, 0.006);   // a brass moulding under the top band
  const arch = new THREE.Shape(); arch.moveTo(-0.17, 0); arch.lineTo(0.17, 0); arch.lineTo(0.17, 0.24); arch.absarc(0, 0.24, 0.17, 0, Math.PI, false); arch.lineTo(-0.17, 0);
  const fireM = once("fireM", () => new THREE.MeshBasicMaterial({ map: fireTex() }));
  for (const sx of [-1, 1]) {
    const x = sx * 0.26;
    const op = new THREE.Mesh(new THREE.ShapeGeometry(arch, 16), fireM); op.position.set(x, 0.3, 0.104); G.add(op);
    for (const gy of [0.05, 0.11]) box(G, 0.33, 0.016, 0.014, K.ironDk(), x, 0.3 + gy, 0.11, 0.004);   // grate bars across the fire bed
    const rim = mesh(new THREE.ShapeGeometry(arch, 16), K.brass()); rim.scale.setScalar(1.16); rim.position.set(x, 0.27, 0.102); G.add(rim);
    overlay(G, SOOT(), 0.4, 0.3, x, 0.86, 0.1032);
    const d = new THREE.Group(); d.position.set(x + sx * 0.19, 0.3, 0.12); d.rotation.y = sx * 1.75; G.add(d);
    const dg = new THREE.ExtrudeGeometry(arch, { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 16 }); dg.translate(-sx * 0.17, 0, 0);
    const dm = mesh(dg, K.ironDk()); dm.position.z = -0.017; d.add(dm);
    for (const hy of [0.08, 0.3]) box(d, 0.3, 0.035, 0.012, K.iron(), -sx * 0.15, hy, 0.03, 0.005);   // strap hinges
    box(d, 0.1, 0.03, 0.02, K.brass(), -sx * 0.3, 0.2, 0.035, 0.006);
    const kn = mesh(new THREE.SphereGeometry(0.026, 12, 10), K.brass()); kn.position.set(-sx * 0.33, 0.14, 0.05); d.add(kn);
    cyl(G, 0.018, 0.018, 0.4, K.ironDk(), x + sx * 0.19, 0.28, 0.13, 8);   // hinge pin
  }
  // ash-pit door with damper slots (long thin slots: lines, not dots) and a brass slide bar
  box(G, 0.7, 0.18, 0.03, K.ironDk(), 0, 0.07, 0.11, 0.01);
  for (let i = 0; i < 3; i++) box(G, 0.17, 0.024, 0.01, flatPaint("#141418", 0.9), -0.19 + i * 0.19, 0.15, 0.127, 0, false);
  box(G, 0.62, 0.025, 0.025, K.brass(), 0, 0.2, 0.13, 0.006);
  // painted wear on the red front: soot licking up round the doors, chipped paint along the edges, boot scuffs
  overlay(G, FIREFRONT(), fw + 0.06, 1.0, 0, 0.5, 0.1018);
  // the fire lights the stokehold: a warm point light just inside the doors and a painted warm spill on the floor
  if (o.light !== false) { const f = new THREE.PointLight("#ff9a3a", 1.6, 2.0, 1.4); f.position.set(0, 0.32, 0.55); G.add(f); }
  { const sp = new THREE.Mesh(new THREE.PlaneGeometry(fw + 0.6, 1.3), additive(SPILL())); sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.031, 0.75); sp.renderOrder = 2; G.add(sp); }
  // the stoker's things
  if (o.kit !== false) {
    box(G, fw + 0.5, 0.024, 0.8, K.ironDk(), 0, 0, 0.5, 0.008);
    box(G, fw + 0.44, 0.012, 0.74, K.iron(), 0, 0.016, 0.5, 0.004);
    overlay(G, WORN(), 0.9, 0.5, 0, 0.0295, 0.48, -Math.PI / 2, 0, false);
    // poker and slice bar leaning on the right side of the firebox
    { const P = g(); P.position.set(fw / 2 + 0.2, 0.0, -0.35); P.rotation.set(-0.12, 0, 0.16); G.add(P);
      cyl(P, 0.013, 0.013, 1.3, K.ironDk(), 0, 0, 0, 8); const r = mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 16), K.ironDk()); r.position.y = 1.34; r.rotation.y = Math.PI / 2; P.add(r);
      cyl(P, 0.012, 0.012, 1.2, K.iron(), 0.0, 0, 0.12, 8); box(P, 0.02, 0.04, 0.12, K.iron(), 0.0, 1.2, 0.12, 0.004); }
    const pail = coalPail(); pail.position.set(fw / 2 + 0.05, 0.024, 0.62); pail.rotation.y = -0.5; G.add(pail);
    const bk = waterBucket(); bk.position.set(-fw / 2 + 0.02, 0.024, 0.68); bk.rotation.y = 0.6; G.add(bk);
    const oc = oilCan(); oc.position.set(-0.68, 1.04, -0.02); oc.rotation.y = 0.9; G.add(oc);
    const rg = rag(0.2, 0.46); rg.position.set(0.6, 1.02, 0.1); rg.rotation.y = 0.12; G.add(rg);
  }
  // the stack: a smokebox at the back, damper wheel, then the stack itself
  const st = o.stack ?? 8.5, sx0 = -L - 0.25;
  box(G, 0.95, 0.95, 0.95, K.ironDk(), 0, Y - 0.25, sx0, 0.03);
  { const dd = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 32), K.iron()); dd.rotation.z = Math.PI / 2; dd.position.set(0.48, Y + 0.2, sx0); G.add(dd); }
  stack(G, 0, Y + 0.7, sx0, st);
  return G;
}

/** a steamboat stack: iron pipe with a base flange, a damper lever, a brass band and a crown of flared "feathers" */
export function stack(G: THREE.Object3D, x: number, y: number, z: number, h: number, r = 0.34) {
  lathe(G, [[r + 0.1, 0], [r + 0.1, 0.06], [r, 0.12], [r, h], [0, h]], K.stack(), 40, x, y, z);
  box(G, 0.05, 0.05, 0.5, K.ironDk(), x + r, y + 0.9, z + 0.1, 0.01).rotation.x = 0.3;
  const band = mesh(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.1, 40), K.brass()); band.position.set(x, y + h * 0.62, z); G.add(band);
  // the crown: a flared collar and 12 pointed feathers bent outwards (each a thin curved blade)
  lathe(G, [[r, 0], [r + 0.05, 0.12], [r + 0.08, 0.16], [r - 0.02, 0.16], [r - 0.02, 0]], K.brass(), 40, x, y + h, z);
  const n = 12, fe = new THREE.Shape(); fe.moveTo(-0.07, 0); fe.quadraticCurveTo(-0.08, 0.22, 0, 0.46); fe.quadraticCurveTo(0.08, 0.22, 0.07, 0); fe.lineTo(-0.07, 0);
  const fg = new THREE.ExtrudeGeometry(fe, { depth: 0.02, bevelEnabled: false, curveSegments: 8 });
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, f = mesh(fg, K.stack()); f.position.set(x + Math.sin(a) * (r + 0.05), y + h + 0.12, z + Math.cos(a) * (r + 0.05)); f.rotation.set(0, a, 0, "YXZ"); f.rotateX(0.42); G.add(f); }
}

// ---------------- the stoker's small things ----------------
/** a wooden water bucket: painted staves, two iron hoops, an iron bail, water inside, a tin dipper leaning in it */
export function waterBucket() {
  const G = g(), H = 0.3, r0 = 0.135, r1 = 0.165;
  const og = latheUV(new THREE.LatheGeometry([new THREE.Vector2(r0, 0), new THREE.Vector2(r1, H)], 28), (r0 + r1) / 2, H, 0.6);
  G.add(mesh(og, wood({ base: "#5d8fb8", metres: 0.6, box: false, width: 0.07, len: 0, nails: false, knots: 0, grain: 1.2, edge: 0.2, seamWidth: 0.009, variation: 0.1, seed: 31 })));
  lathe(G, [[0, 0.03], [r0 - 0.012, 0.03], [r1 - 0.014, H], [r1, H]].reverse() as P2, oak("#7a5230"), 28);
  for (const u of [0.18, 0.78]) { const y = u * H, rr = r0 + (r1 - r0) * u + 0.006; const hp = mesh(new THREE.CylinderGeometry(rr + 0.002, rr - 0.002, 0.035, 28, 1, true), K.ironDk()); hp.position.y = y; G.add(hp); }
  const wt = mesh(new THREE.CircleGeometry(r1 - 0.02, 28), M.water()); wt.rotation.x = -Math.PI / 2; wt.position.y = H - 0.06; G.add(wt);
  for (const sx of [-1, 1]) box(G, 0.03, 0.05, 0.012, K.ironDk(), sx * (r1 + 0.004), H - 0.06, 0, 0.004).rotation.y = Math.PI / 2;
  const bail = mesh(new THREE.TorusGeometry(r1 + 0.01, 0.006, 6, 24, Math.PI), K.ironDk()); bail.position.y = H - 0.035; bail.rotation.set(0, 0, 0); bail.rotateX(-0.9); G.add(bail);
  // the dipper: a tin cup with a long flat handle, leaning on the rim
  const D = g(); D.position.set(-0.06, H - 0.085, 0.01); D.rotation.set(0, Math.PI / 2, 0.55, "ZYX"); G.add(D);
  lathe(D, [[0, 0], [0.045, 0], [0.05, 0.05], [0.046, 0.05], [0.041, 0.004], [0, 0.004]], M.galv(), 20);
  box(D, 0.018, 0.006, 0.3, M.galv(), 0, 0.04, 0.18, 0.002);
  overlay(G, RINGSTAIN(), 0.36, 0.36, 0.05, 0.0012, 0.04, -Math.PI / 2, 0);   // where it stood before
  return G;
}
/** a galvanised coal pail heaped with faceted coal, iron bail */
export function coalPail() {
  const G = g();
  lathe(G, [[0, 0], [0.15, 0], [0.19, 0.3], [0.2, 0.31], [0.19, 0.31], [0.15, 0.015], [0, 0.015]], M.galv(), 32);
  for (const y of [0.06, 0.27]) { const b = mesh(new THREE.CylinderGeometry(0.157 + y * 0.135 + 0.006, 0.157 + y * 0.135 + 0.002, 0.025, 32, 1, true), K.iron()); b.position.y = y; G.add(b); }
  const h = coalHeap(0.17, 0.17, 0.12, 19, 4); h.position.y = 0.25; G.add(h);
  const hd = mesh(new THREE.TorusGeometry(0.2, 0.008, 6, 24, Math.PI), K.ironDk()); hd.position.y = 0.3; hd.rotation.set(0, 0.4, 0); hd.rotateX(0.7); G.add(hd);
  return G;
}
/** an engineer's long-spout oil can: a squat red tin body, a brass top with the thumb pump, a long tapering spout */
export function oilCan() {
  const G = g();
  lathe(G, [[0, 0], [0.085, 0], [0.09, 0.008], [0.088, 0.04], [0.078, 0.05]], M.redIron(), 32);
  lathe(G, [[0.078, 0.05], [0.05, 0.085], [0.032, 0.1], [0.03, 0.12], [0.036, 0.125], [0, 0.128]], K.brass(), 32);
  const S = g(); S.position.set(0.02, 0.115, 0); S.rotation.z = -0.95; G.add(S);
  cyl(S, 0.004, 0.011, 0.32, K.brass(), 0, 0, 0, 10);
  box(G, 0.012, 0.06, 0.02, K.brassDk(), -0.03, 0.12, 0, 0.004).rotation.z = 0.5;   // thumb pump lever
  const hd = mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 16, Math.PI * 1.2), K.brassDk()); hd.position.set(-0.07, 0.06, 0); hd.rotation.z = Math.PI * 0.4; G.add(hd);
  return G;
}
/** a stoker's rag hanging over a rod or an edge (the rod runs along x through the origin; radius rr) */
export function rag(w = 0.22, len = 0.5, rr = 0.03, shift = 0.12) {
  const geo = new THREE.BoxGeometry(w, 0.006, len, 6, 1, 28), P = geo.attributes.position, half = (Math.PI * rr) / 2;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), ty = P.getY(i), s = P.getZ(i) + shift * len, as = Math.abs(s), sg = Math.sign(s) || 1;
    let zc: number, yc: number, nz: number, ny: number;
    if (as <= half) { const th = s / rr; zc = rr * Math.sin(th); yc = rr * Math.cos(th); nz = Math.sin(th); ny = Math.cos(th); }
    else { const d = as - half; zc = sg * (rr + 0.012 * Math.sin(x * 28 + s * 9) * Math.min(1, d / 0.08) + 0.04 * d); yc = -d; nz = sg; ny = 0; }
    const flare = 1 + 0.18 * Math.max(0, as - half) / len;
    P.setXYZ(i, x * flare, yc + ny * ty, zc + nz * ty);
  }
  geo.computeVertexNormals();
  const t = once("ragT2", () => canvasTex(128, 256, (c) => { c.fillStyle = "#f0e4c6"; c.fillRect(0, 0, 128, 256); c.fillStyle = "#c8402e"; for (const y of [20, 44, 206, 230]) c.fillRect(0, y, 128, 12);
    c.strokeStyle = "rgba(120,96,60,0.25)"; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(20 + i * 22, 70); c.quadraticCurveTo(30 + i * 22, 128, 18 + i * 22, 190); c.stroke(); }
    blob(c, 70, 170, 60, 80, "96,80,70", 0.4, 0.3); blob(c, 40, 230, 40, 30, "58,46,58", 0.35); }));
  const G = g(); G.add(mesh(geo, once("ragM", () => std({ map: t, roughness: 0.95 })))); return G;
}

// ======================================================================================================
// THE MINER'S GOLD
// ======================================================================================================
export const COIN_R = 0.03, COIN_T = 0.0065;
/** the coin face: plain solid gold (#E8B030) with a lighter bevelled rim (#F6CF5A) and a very faint embossed eagle-wing
 *  mark (a few % lighter / darker than the face, never a dark centre) */
const coinFace = () => once("coinT2", () => canvasTex(256, 256, (c) => {
  c.fillStyle = "#e8b030"; c.fillRect(0, 0, 256, 256);
  const gr = c.createLinearGradient(40, 30, 220, 230); gr.addColorStop(0, "rgba(255,226,130,0.22)"); gr.addColorStop(0.55, "rgba(255,226,130,0)"); gr.addColorStop(1, "rgba(200,144,30,0.12)");
  c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  { const rb = c.createRadialGradient(128, 128, 96, 128, 128, 128); rb.addColorStop(0, "rgba(246,207,90,0)"); rb.addColorStop(0.6, "rgba(246,207,90,0.85)"); rb.addColorStop(1, "rgba(246,207,90,0.6)");
    c.fillStyle = rb; c.fillRect(0, 0, 256, 256); }
  // the faint emboss: two broad wing strokes (lighter above, a hair darker below), no enclosed shapes
  c.lineCap = "round"; c.lineWidth = 16;
  for (const [dy, col] of [[3, "rgba(212,152,34,0.35)"], [0, "rgba(246,204,92,0.55)"]] as [number, string][]) {
    c.strokeStyle = col; c.beginPath(); c.moveTo(70, 120 + dy); c.quadraticCurveTo(100, 92 + dy, 128, 128 + dy); c.quadraticCurveTo(156, 92 + dy, 186, 120 + dy); c.stroke(); }
}));
const coinMats = () => once("coinM2", () => {
  const face = std({ map: coinFace(), roughness: 0.55, metalness: 0.18, emissive: new THREE.Color("#3a2200"), emissiveIntensity: 0.12 });
  const edge = std({ color: "#d79c26", roughness: 0.5, metalness: 0.2, emissive: new THREE.Color("#3a2200"), emissiveIntensity: 0.12 });
  return [edge, face, face]; });
let COIN_G: THREE.CylinderGeometry | null = null;
/** a solid gold coin (a $20 piece) centred at (x, y, z): a plain gold disc with a lighter rim, no dark mark */
export function coin(p: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  COIN_G ??= new THREE.CylinderGeometry(COIN_R, COIN_R, COIN_T, 28);
  const c = g(); c.position.set(x, y, z); c.rotation.set(rx, ry, rz); p.add(c);
  c.add(mesh(COIN_G, coinMats())); return c;
}
/** a neat stack of n coins standing at (x, y, z) */
export function coinStack(p: THREE.Object3D, x: number, z: number, n: number, seed = 1, y = 0) {
  const r = rng(seed); for (let i = 0; i < n; i++) coin(p, x + (r() - 0.5) * 0.005, y + COIN_T / 2 + i * COIN_T, z + (r() - 0.5) * 0.005, (r() - 0.5) * 0.04, r() * 6, (r() - 0.5) * 0.04);
}
/** gold ramp: violet-brown shadow, mid gold, warm highlight */
const GOLD_RAMP = [new THREE.Color("#7a4e3a"), new THREE.Color("#c48a2a"), new THREE.Color("#e0a428"), new THREE.Color("#f2c246"), new THREE.Color("#ffd866")];
const ramp = (cols: THREE.Color[], t: number, out: THREE.Color) => { const u = Math.min(0.999, Math.max(0, t)) * (cols.length - 1), i = Math.floor(u); return out.copy(cols[i]).lerp(cols[i + 1], u - i); };
const HEAPM = () => once("heapM2", () => std({ vertexColors: true, roughness: 0.78, metalness: 0.05, emissive: new THREE.Color("#2a1400"), emissiveIntensity: 0.2 }));
/** a heap of coins: a low gold core with coin-scale lumps (painted with the gold ramp: deep violet-brown in the hollows,
 *  warm highlight on the tops), covered with coins lying tilted, edge-on and in short slumped stacks, a few small nuggets.
 *  Coins sit at steep angles so only a few full faces show. rx x rz, height h, rim at y = 0; n is a minimum coin count. */
export function coinHeap(rx = 0.25, rz = 0.2, h = 0.14, seed = 3, n = 12) {
  const G = g(), r = rng(seed + 7), fq = 95, bp = Math.min(0.011, h * 0.09);
  const m = moundGeo(rx * 0.94, rz * 0.94, h * 0.82, { seed, rings: 22, segs: 72, wob: 0.12, pow: 0.75, bump: bp, freq: fq });
  { const P = m.geo.attributes.position, N = m.geo.attributes.normal, col = new Float32Array(P.count * 3), c = new THREE.Color(), L = new THREE.Vector3(-0.35, 0.85, 0.4).normalize(), nv = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i);
      nv.fromBufferAttribute(N, i); const lit = nv.dot(L), hol = Math.max(-1, Math.min(1, m.bumpAt(x, z) / (bp * 1.5 || 1)));
      ramp(GOLD_RAMP, 0.12 + 0.3 * lit + 0.36 * hol + (r() - 0.5) * 0.14, c); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    m.geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); }
  G.add(mesh(m.geo, HEAPM()));
  const up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ax = new THREE.Vector3();
  const slope = (x: number, z: number) => { const e = 0.01; return nrm.set(-(m.at(x + e, z) - m.at(x - e, z)) / (2 * e), 1, -(m.at(x, z + e) - m.at(x, z - e)) / (2 * e)).normalize(); };
  const count = Math.max(n, Math.min(80, Math.round((Math.PI * rx * rz) / (Math.PI * COIN_R * COIN_R) * 1.25)));
  for (let i = 0; i < count; i++) {
    const u = Math.pow(r(), 0.6) * 0.97, a = r() * 6.28, x = rx * u * Math.cos(a), z = rz * u * Math.sin(a);
    slope(x, z); const tilt = 0.55 + r() * 0.95;   // steep: most coins stand half up, on edge, poking out of the heap
    const c = coin(G, x, m.at(x, z) + COIN_R * Math.sin(tilt) * 0.35, z);
    q.setFromUnitVectors(up, nrm); ax.set(Math.cos(r() * 6.28), 0, Math.sin(r() * 6.28)); q2.setFromAxisAngle(ax, tilt); c.quaternion.copy(q).multiply(q2);
  }
  // short slumped stacks leaning on the slope (edges, not faces), and a few nuggets
  const ns = Math.max(1, Math.round(count / 18));
  for (let k = 0; k < ns; k++) {
    const u = 0.25 + r() * 0.5, a = r() * 6.28, x = rx * u * Math.cos(a), z = rz * u * Math.sin(a), S = g(); slope(x, z);
    S.position.set(x, m.at(x, z) - 0.004, z); S.quaternion.setFromUnitVectors(up, nrm); S.rotateX((r() - 0.5) * 0.9); S.rotateZ((r() - 0.5) * 0.9); G.add(S);
    const nn = 4 + Math.floor(r() * 4); for (let i = 0; i < nn; i++) coin(S, (r() - 0.5) * 0.006 + i * 0.0025, COIN_T / 2 + i * COIN_T, (r() - 0.5) * 0.006, (r() - 0.5) * 0.08, r() * 6, (r() - 0.5) * 0.08);
  }
  for (let k = 0; k < Math.max(1, Math.round(count / 14)); k++) { const u = Math.sqrt(r()) * 0.8, a = r() * 6.28, x = rx * u * Math.cos(a), z = rz * u * Math.sin(a); nugget(G, x, m.at(x, z) - 0.008, z, COIN_R * (0.5 + r() * 0.4), seed * 13 + k); }
  return G;
}
/** a smooth gold nugget: a lumpy ball (deterministic bumps) */
export function nugget(p: THREE.Object3D, x: number, y: number, z: number, s: number, seed: number) {
  const geo = new THREE.SphereGeometry(1, 14, 10), P = geo.attributes.position, r = rng(seed);
  const k = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i), d = 1 + 0.16 * Math.sin(v.x * 2.3 + k[0]) * Math.sin(v.y * 2.7 + k[1]) + 0.1 * Math.sin(v.z * 3.1 + k[2]); P.setXYZ(i, v.x * d * 1.15, v.y * d * 0.72, v.z * d); }
  geo.computeVertexNormals(); const o = mesh(geo, K.gold()); o.position.set(x, y + s * 0.6, z); o.scale.setScalar(s); o.rotation.y = r() * 6; p.add(o); return o;
}
/** sack body geometry (canvas sack, gathered neck) */
function sackGeo(prof: P2, folds = 7) {
  const geo = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 40), P = geo.attributes.position, top = prof[prof.length - 1][1];
  for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i), a = Math.atan2(v.z, v.x), t = Math.max(0, (v.y - top * 0.77) / (top * 0.23)); const k = 1 + 0.08 * t * Math.sin(a * folds) + 0.03 * Math.sin(a * 3 + v.y * 9); P.setXYZ(i, v.x * k, v.y, v.z * k); }
  geo.computeVertexNormals(); return geo;
}
let TAG: THREE.Texture | null = null;
/** a canvas gold-dust sack: a full belly, a gathered neck tied with rope, two loose rope ends with a paper tag, the stamp */
export function sack2(G: THREE.Object3D, x: number, z: number, s = 1, ry = 0) {
  const S = g(); S.position.set(x, 0, z); S.scale.setScalar(s); S.rotation.y = ry; G.add(S);
  S.add(mesh(sackGeo([[0, 0], [0.13, 0.004], [0.2, 0.04], [0.225, 0.12], [0.215, 0.21], [0.18, 0.28], [0.11, 0.335], [0.055, 0.36], [0.05, 0.375], [0.075, 0.4], [0.1, 0.44], [0.085, 0.47], [0, 0.465]]), K.canvas()));
  const tie = mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 24), K.rope()); tie.rotation.x = Math.PI / 2; tie.position.y = 0.37; S.add(tie);
  tube(S, [[0.05, 0.37, 0.03], [0.1, 0.33, 0.07], [0.11, 0.26, 0.1]], 0.009, K.rope(), 16);
  tube(S, [[0.04, 0.37, 0.04], [0.06, 0.31, 0.1], [0.04, 0.24, 0.13]], 0.009, K.rope(), 16);
  TAG ??= canvasTex(128, 192, (c) => { c.fillStyle = "#efe2bf"; c.fillRect(0, 0, 128, 192); c.strokeStyle = "#8a6a3a"; c.lineWidth = 6; c.strokeRect(6, 6, 116, 180); c.fillStyle = "#3a2a1a"; c.textAlign = "center"; c.font = "bold 30px Georgia, serif"; c.fillText("G.F.", 64, 70); c.font = "italic 26px Georgia, serif"; c.fillText("50 oz", 64, 120); c.fillText("No. 12", 64, 158); });
  const tg = new THREE.Mesh(roundedBox(0.06, 0.09, 0.004, 0.002), [K.canvas(), K.canvas(), K.canvas(), K.canvas(), std({ map: TAG, roughness: 0.9 }), K.canvas()]); tg.position.set(0.115, 0.22, 0.12); tg.rotation.set(0.1, 0.5, 0.15); S.add(tg);
  decal(S, img("sack_stamp.png"), 0.22, 0.22, 0, 0.17, 0.222, 0, 0, { rough: 0.95 });
  return S;
}
/** an open gold-dust sack: the neck rolled down, a heap of dust showing, a little spill in front */
export function dustSack(G: THREE.Object3D, x: number, z: number, s = 1, ry = 0) {
  const S = g(); S.position.set(x, 0, z); S.scale.setScalar(s); S.rotation.y = ry; G.add(S);
  S.add(mesh(sackGeo([[0, 0], [0.13, 0.004], [0.2, 0.04], [0.225, 0.12], [0.22, 0.2], [0.2, 0.27], [0.215, 0.3], [0.24, 0.31], [0.225, 0.33], [0.19, 0.325]], 9), K.canvas()));
  const roll = mesh(new THREE.TorusGeometry(0.215, 0.026, 10, 40), K.canvas()); roll.rotation.x = Math.PI / 2; roll.position.y = 0.305; S.add(roll);
  const d = moundGeo(0.19, 0.19, 0.07, { seed: 4, rings: 6, segs: 28, wob: 0.15 }), dm = mesh(d.geo, K.gold()); dm.position.y = 0.29; S.add(dm);
  nugget(S, 0.04, 0.33, 0.02, 0.028, 77); nugget(S, -0.06, 0.32, -0.03, 0.022, 78);
  decal(S, img("sack_stamp.png"), 0.22, 0.22, 0, 0.15, 0.226, 0, 0, { rough: 0.95 });
  const sp = moundGeo(0.16, 0.1, 0.025, { seed: 9, rings: 5, segs: 24, wob: 0.3 }), spm = mesh(sp.geo, K.gold()); spm.position.set(0.05, 0, 0.28); S.add(spm);
  return S;
}
/** a leather drawstring pouch (a miner's poke / a money bag), slumped, its base at height y */
export function pouch(p: THREE.Object3D, x: number, z: number, s = 1, ry = 0, col?: string, y = 0) {
  const S = g(); S.position.set(x, y, z); S.scale.setScalar(s); S.rotation.y = ry; p.add(S);
  const geo = sackGeo([[0, 0], [0.06, 0.003], [0.085, 0.02], [0.09, 0.045], [0.076, 0.075], [0.042, 0.098], [0.028, 0.106], [0.032, 0.116], [0.046, 0.13], [0.036, 0.142], [0, 0.14]], 6);
  const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + y * y * 1.4); P.setY(i, y * 0.85); } geo.computeVertexNormals();
  S.add(mesh(geo, col ? flatPaint(col, 0.8) : M.hide()));
  const tie = mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 18), K.rope()); tie.rotation.x = Math.PI / 2; tie.position.set(0.018, 0.09, 0); S.add(tie);
  tube(S, [[0.04, 0.09, 0.02], [0.08, 0.07, 0.05], [0.1, 0.01, 0.07]], 0.004, K.rope(), 12);
  tube(S, [[0.035, 0.09, 0.025], [0.05, 0.06, 0.07], [0.04, 0.005, 0.1]], 0.004, K.rope(), 12);
  return S;
}
/** a miner's pick: an iron head curving to two points, a hickory handle with a swell at the end */
export function pick() {
  const G = g(), hd = g(); G.add(hd);
  const crv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.26, -0.05, 0), new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0.26, -0.05, 0));
  const tg = new THREE.TubeGeometry(crv, 24, 0.022, 8, false), P = tg.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), t = 1 - Math.pow(Math.abs(x) / 0.26, 2.5), c = crv.getPoint((x + 0.26) / 0.52); P.setXYZ(i, x, c.y + (P.getY(i) - c.y) * (0.25 + 0.75 * t), (P.getZ(i)) * (0.3 + 0.7 * t)); }
  tg.computeVertexNormals(); hd.add(mesh(tg, K.ironDk()));
  box(hd, 0.07, 0.07, 0.06, K.ironDk(), 0, -0.005, 0, 0.01);
  const sh = cyl(G, 0.018, 0.022, 0.86, M.hickory(), 0, -0.86, 0, 10); void sh;
  lathe(G, [[0.022, 0], [0.028, 0.04], [0.026, 0.09], [0, 0.095]].map(([r, y]) => [r, y]) as P2, M.hickory(), 12, 0, -0.95, 0).rotation.x = Math.PI;
  return G;
}
/** a balance scale: a brass pillar on an oak base with a drawer, the beam with its pointer over an arc, two pans hung on
 *  three thin rods each, nuggets in one pan and a brass weight in the other */
export function scale() {
  const G = g();
  box(G, 0.5, 0.08, 0.24, oak("#6e4224"), 0, 0, 0, 0.012);
  box(G, 0.46, 0.012, 0.2, oak("#8a5530"), 0, 0.08, 0, 0.004);
  box(G, 0.22, 0.045, 0.01, oak("#5e3a20"), 0, 0.018, 0.12, 0.004);
  const kn = mesh(new THREE.SphereGeometry(0.012, 10, 8), K.brass()); kn.position.set(0, 0.04, 0.128); G.add(kn);
  lathe(G, [[0.06, 0.09], [0.06, 0.11], [0.024, 0.14], [0.018, 0.55], [0.03, 0.57], [0.03, 0.6], [0, 0.62]], K.brass(), 20);
  // the arc index at the top of the pillar, the pointer hanging from the beam
  const ar = mesh(new THREE.TorusGeometry(0.07, 0.005, 6, 20, Math.PI * 0.5), K.brassDk()); ar.rotation.z = Math.PI * 0.25; ar.position.set(0, 0.47, 0.025); G.add(ar);
  const beam = g(); beam.position.y = 0.6; beam.rotation.z = 0.06; G.add(beam);
  box(beam, 0.52, 0.022, 0.022, K.brass(), 0, -0.011, 0, 0.006);
  box(beam, 0.008, 0.14, 0.006, K.ironDk(), 0, -0.14, 0.028, 0.002);
  for (const sx of [-1, 1]) { const px = sx * 0.25; const ball = mesh(new THREE.SphereGeometry(0.016, 12, 10), K.brass()); ball.position.set(px, 0, 0); beam.add(ball);
    for (const a of [0, 2.1, 4.2]) tube(beam, [[px, 0, 0], [px + Math.cos(a) * 0.085, -0.26, Math.sin(a) * 0.085]], 0.0028, K.brassDk(), 4);
    const pan = lathe(beam, [[0, -0.29], [0.06, -0.29], [0.1, -0.27], [0.106, -0.255], [0.1, -0.255], [0.058, -0.28], [0, -0.28]], K.brass(), 28); pan.position.x = px;
    if (sx > 0) { nugget(beam, px - 0.03, -0.282, 0.0, 0.026, 41); nugget(beam, px + 0.025, -0.282, 0.02, 0.022, 42); }
    else lathe(beam, [[0, 0], [0.026, 0], [0.026, 0.03], [0.012, 0.036], [0.012, 0.05], [0.018, 0.055], [0, 0.06]], K.brass(), 16, px, -0.28, 0); }
  return G;
}
/** a low-contrast embossed bar stamp: GOLDEN FLEECE / FINE GOLD in a frame, a hair darker than the gold with a light
 *  lower-right edge (reads as pressed into the metal, never as a print) */
const BARSTAMP = () => once("barStamp", () => canvasTex(512, 192, (c) => {
  c.textAlign = "center"; c.textBaseline = "middle";
  const draw = (col: string, dx: number, dy: number) => { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 7; c.strokeRect(20 + dx, 16 + dy, 472, 160);
    c.font = "bold 66px Georgia, serif"; c.fillText("GOLDEN FLEECE", 256 + dx, 72 + dy); c.font = "bold 44px Georgia, serif"; c.fillText("FINE GOLD", 256 + dx, 134 + dy); };
  draw("rgba(255,236,150,0.75)", 3, 3); draw("rgba(186,128,26,0.55)", 0, 0); }));
const BARM = () => once("barM", () => [0, 1, 2].map((i) => std({ color: ["#e2a42a", "#e8ad30", "#d89c26"][i], roughness: 0.5, metalness: 0.25, emissive: new THREE.Color("#4a2800"), emissiveIntensity: 0.2 })));
const BAREDGE = () => once("barEdge", () => new THREE.MeshBasicMaterial({ color: "#ffe07a" }));
/** a gold bar (frustum, base y = 0), sized by s (about 0.3 x 0.13 x 0.075 at 1) with a warm highlight line along its top
 *  edges; stamp adds the embossed mark on top */
export function ingot2(p: THREE.Object3D, x: number, y: number, z: number, ry = 0, s = 1, stamp = false, tone = 0) {
  const w0 = 0.3 * s, d0 = 0.13 * s, w1 = 0.25 * s, d1 = 0.095 * s, h = 0.075 * s, o = g(); o.position.set(x, y, z); o.rotation.y = ry; p.add(o);
  const v = [[-w0 / 2, 0, -d0 / 2], [w0 / 2, 0, -d0 / 2], [w0 / 2, 0, d0 / 2], [-w0 / 2, 0, d0 / 2], [-w1 / 2, h, -d1 / 2], [w1 / 2, h, -d1 / 2], [w1 / 2, h, d1 / 2], [-w1 / 2, h, d1 / 2]];
  const f = [[0, 1, 2, 3], [7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], pos: number[] = [];
  for (const q of f) for (const i of [q[0], q[1], q[2], q[0], q[2], q[3]]) pos.push(...v[i]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  o.add(mesh(geo, BARM()[tone % 3]));
  const E = g(); E.userData.noInk = true; o.add(E);
  for (const [a, b] of [[4, 5], [5, 6], [6, 7], [7, 4], [2, 6], [3, 7]]) {
    const A = new THREE.Vector3(...(v[a] as V3)), Bv = new THREE.Vector3(...(v[b] as V3)), l = A.distanceTo(Bv), e = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, l), BAREDGE());
    e.position.copy(A).add(Bv).multiplyScalar(0.5); e.position.y += 0.0006; e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), Bv.clone().sub(A).normalize()); E.add(e); }
  if (stamp) decal(o, BARSTAMP(), w1 * 0.86, d1 * 0.8, 0, h + 0.0015, 0, 0, -Math.PI / 2, { rough: 0.45, metal: 0.25 });
  return o;
}
/** the miner's pile: two stacks of ingots on a pallet, a heap of coins with two coin stacks, three sacks and an open
 *  one, a pan of nuggets, the scale, the open strongbox, a pick and a poke */
export function gold2() {
  const G = g();
  // pallet of planks under the ingots
  for (let i = 0; i < 6; i++) box(G, 0.16, 0.035, 0.9, pine("#c89a5e"), -0.83 + i * 0.17, 0.06, 0.42, 0.006);
  for (const z of [0.05, 0.42, 0.79]) box(G, 1.0, 0.06, 0.08, oak("#7a4a28"), -0.4, 0, z, 0.008);
  // ingots: two stacks of rows, long side along z, each bar a little different in size, offset and turn; only the top
  // and front bars carry the (embossed) stamp
  { const r = rng(17);
    for (const [z0, rows] of [[0.24, [4, 3, 2, 1]], [0.6, [4, 3, 2]]] as [number, number[]][])
      rows.forEach((n, row) => { for (let i = 0; i < n; i++) { const s = 0.92 + r() * 0.16, top = row === rows.length - 1 || (z0 > 0.5 && i === n - 1);
        ingot2(G, -0.4 + (i - (n - 1) / 2) * 0.134 + (r() - 0.5) * 0.014 + (row % 2) * 0.01, 0.095 + row * 0.072, z0 + (r() - 0.5) * 0.03, Math.PI / 2 + (r() - 0.5) * (r() < 0.3 ? 0.22 : 0.06), s, top, i + row); } });
    // two loose bars: one leaning against the stack, one on the deck
    const lb = ingot2(G, -0.02, 0.0, 0.52, Math.PI / 2 + 0.1, 1.0, true, 1); lb.rotation.z = 0.62; lb.position.set(-0.08, 0.03, 0.5);
    ingot2(G, -0.25, 0.0, 0.98, 0.5, 0.96, true, 2); }
  // coins: a heap with two bars leaning out of it, two stacks (edges), and a short trail spilling over the deck
  const hp = coinHeap(0.24, 0.2, 0.15, 3, 18); hp.position.set(0.37, 0, 0.78); G.add(hp);
  { const b1 = ingot2(hp, 0.08, 0.04, -0.02, 0.4, 0.9, true, 0); b1.rotation.set(0.0, 0.4, -0.55, "YXZ");
    const b2 = ingot2(hp, -0.1, 0.02, 0.06, 2.2, 0.85, false, 1); b2.rotation.set(0.5, 2.2, 0.0, "YXZ"); }
  coinStack(G, 0.62, 0.74, 9, 2); coinStack(G, 0.68, 0.84, 13, 5);
  for (const [x, z, rx, a] of [[0.36, 1.02, 0.5, 0.3], [0.27, 1.12, 0.05, 1.8], [0.2, 1.24, 1.45, 2.5]]) coin(G, x, rx > 1 ? COIN_R : COIN_T / 2 + Math.sin(rx) * COIN_R * 0.9, z, rx, a, 0.02);
  coin(G, 0.56, 0.026, 0.62, 1.25, 0.3, 0);
  // sacks
  sack2(G, 0.55, 0.06, 1, 0.3); sack2(G, 0.88, -0.14, 0.9, -0.5); dustSack(G, 0.86, 0.36, 0.9, 0.9);
  pouch(G, 0.22, 0.4, 1.1, -0.6);
  // a gold pan of nuggets
  { const pan = g(); pan.position.set(-0.1, 0, 1.08); G.add(pan);
    lathe(pan, [[0, 0], [0.16, 0], [0.24, 0.07], [0.25, 0.075], [0.235, 0.075], [0.155, 0.012], [0, 0.012]], K.ironDk(), 40);
    for (let i = 0; i < 5; i++) nugget(pan, Math.cos(i * 1.3) * 0.075, 0.012, Math.sin(i * 1.3) * 0.065, 0.032 + (i % 3) * 0.01, 10 + i); }
  const sc = scale(); sc.position.set(1.33, 0, 0.25); sc.rotation.y = 0.9; G.add(sc);
  const B = strongbox2(); B.position.set(-0.55, 0, -0.5); B.rotation.y = 0.25; G.add(B);
  const pk = pick(); pk.position.set(0.1, 0.03, -0.42); pk.rotation.set(Math.PI / 2 - 0.04, 1.1, 0, "YXZ"); G.add(pk);
  return G;
}

/** the strongbox: an open oak chest (floor and four walls lined with red velvet) with iron corner brackets and straps,
 *  drop handles at the ends, a brass staple with the padlock hanging open; the curved lid thrown back on its hinges,
 *  oak inside with the mine's paper label, iron straps round its curve, the hasp at its front edge; heaped above the
 *  rim with a mound of coins and two bars, a few coins spilled. o.open: lid angle in radians (0 shut) */
export function strongbox2(o: { open?: number } = {}) {
  const B = g(), oakM = oak("#8a5530"), oakDk = oak("#6a4022"), iron = K.ironDk(), w = 0.66, d = 0.44, h = 0.34, t = 0.035;
  // body
  box(B, w, 0.04, d, oakM, 0, 0, 0, 0.008);
  for (const sz of [-1, 1]) box(B, w, h, t, oakM, 0, 0, sz * (d / 2 - t / 2), 0.008);
  for (const sx of [-1, 1]) box(B, t, h, d - 0.004, oakM, sx * (w / 2 - t / 2), 0, 0, 0.008);
  box(B, w + 0.03, 0.05, d + 0.03, oakDk, 0, 0, 0, 0.012);
  // velvet lining showing at the rim
  for (const sz of [-1, 1]) box(B, w - 2 * t, 0.07, 0.008, M.velvet(), 0, h - 0.075, sz * (d / 2 - t - 0.004), 0.002);
  for (const sx of [-1, 1]) box(B, 0.008, 0.07, d - 2 * t, M.velvet(), sx * (w / 2 - t - 0.004), h - 0.075, 0, 0.002);
  // iron: L corner brackets, two straps round the body, a top band
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(B, 0.1, h + 0.01, 0.014, iron, sx * (w / 2 - 0.045), 0.005, sz * (d / 2 + 0.003), 0.005); box(B, 0.014, h + 0.01, 0.1, iron, sx * (w / 2 + 0.003), 0.005, sz * (d / 2 - 0.045), 0.005); }
  for (const x of [-0.17, 0.17]) box(B, 0.05, h - 0.02, d + 0.014, iron, x, 0.03, 0, 0.006);
  // drop handles at the ends
  for (const sx of [-1, 1]) { box(B, 0.018, 0.06, 0.16, iron, sx * (w / 2 + 0.01), h * 0.62, 0, 0.005);
    const rg = mesh(new THREE.TorusGeometry(0.055, 0.011, 8, 20, Math.PI), iron); rg.rotation.set(0, Math.PI / 2, Math.PI); rg.position.set(sx * (w / 2 + 0.03), h * 0.66, 0); rg.rotateX(sx * 0.3); B.add(rg); }
  // the brass staple and the padlock hanging open from it
  box(B, 0.09, 0.1, 0.014, K.brass(), 0, h - 0.12, d / 2 + 0.008, 0.004);
  { const st = mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 14, Math.PI), K.brassDk()); st.position.set(0, h - 0.07, d / 2 + 0.02); st.rotation.x = -Math.PI / 2; B.add(st);
    const pl = g(); pl.position.set(0, h - 0.08, d / 2 + 0.03); pl.rotation.set(0.25, 0, 0.12); B.add(pl);
    box(pl, 0.08, 0.075, 0.032, K.brass(), 0, -0.13, 0, 0.012);
    box(pl, 0.005, 0.02, 0.003, flatPaint("#5a3c1a", 0.9), 0, -0.11, 0.0165, 0.001);   // the keyhole: one short slot
    const S = g(); S.position.set(-0.024, -0.06, 0); S.rotation.y = 1.1; pl.add(S);
    tube(S, [[0, -0.03, 0], [0, 0.02, 0], [0.006, 0.042, 0], [0.024, 0.052, 0], [0.042, 0.042, 0], [0.048, 0.02, 0], [0.048, 0.004, 0]], 0.007, M.steel(), 28); }
  // the gold: a mound of coins, two bars and a few loose coins on top, strays on the floor
  const hp = coinHeap((w - 2 * t) / 2 + 0.01, (d - 2 * t) / 2 + 0.01, 0.13, 9, 16); hp.position.y = h - 0.06; B.add(hp);
  { const b1 = ingot2(B, 0.08, h + 0.03, 0.02, 0.4, 1, true, 0); b1.rotation.set(0, 0.4, -0.35, "YXZ"); ingot2(B, -0.12, h + 0.01, -0.06, -0.3, 0.95, false, 2); }
  for (const [x, z, a] of [[0.24, d / 2 + 0.12, 0.4], [0.38, d / 2 + 0.06, 2], [0.12, d / 2 + 0.2, 1]]) coin(B, x, COIN_T / 2, z, 0.03, a, 0.02);
  coin(B, 0.27, 0.05, d / 2 + 0.025, -1.2, 0.2, 0);
  // the lid: a curved shell (extruded arch) hinged at the back top edge, thrown back
  const rise = 0.12, lt = 0.03, Rr = (d * d / 4 + rise * rise) / (2 * rise), cy = rise - Rr;
  const arcShape = (ro: number, ri: number) => { const s = new THREE.Shape(), ao = Math.asin(-cy / ro), ai = Math.asin(-cy / ri);
    s.moveTo(d / 2 + ro * Math.cos(ao), 0); s.absarc(d / 2, cy, ro, ao, Math.PI - ao, false); s.lineTo(d / 2 - ri * Math.cos(ai), 0); s.absarc(d / 2, cy, ri, Math.PI - ai, ai, true); s.lineTo(d / 2 + ro * Math.cos(ao), 0); return s; };
  const toX = (geo: THREE.BufferGeometry, len: number, x0: number) => geo.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, x0 + len / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  const Ld = new THREE.Group(); Ld.position.set(0, h, -d / 2); Ld.rotation.x = -(o.open ?? 1.82); B.add(Ld);
  Ld.add(mesh(toX(new THREE.ExtrudeGeometry(arcShape(Rr, Rr - lt), { depth: w, bevelEnabled: false, curveSegments: 20 }), w, 0), oakM));
  for (const x of [-0.17, 0.17, -w / 2 + 0.03, w / 2 - 0.03]) Ld.add(mesh(toX(new THREE.ExtrudeGeometry(arcShape(Rr + 0.007, Rr - lt - 0.005), { depth: 0.05, bevelEnabled: false, curveSegments: 20 }), 0.05, x), iron));
  // the label pasted inside the lid (a curved patch facing into the lid)
  const lab = once("boxLab2", () => canvasTex(512, 256, (c) => { c.fillStyle = "#efe0b8"; c.fillRect(0, 0, 512, 256); c.strokeStyle = "#7a1f28"; c.lineWidth = 10; c.strokeRect(14, 14, 484, 228); c.lineWidth = 3; c.strokeRect(30, 30, 452, 196);
    c.fillStyle = "#3a2414"; c.textAlign = "center";
    const fit = (t: string, font: string, y: number, maxW = 380) => { c.font = font; const k = Math.min(1, maxW / c.measureText(t).width); c.save(); c.translate(256, y); c.scale(k, 1); c.fillText(t, 0, 0); c.restore(); };
    fit("GOLDEN FLEECE", "bold 54px Georgia, serif", 100); fit("BANK", "bold 40px Georgia, serif", 150); fit("S. P. Whitmore, Pres't", "italic 28px Georgia, serif", 198, 340); }));
  { const ri = Rr - lt - 0.002, lg = new THREE.PlaneGeometry(0.3, 0.15, 1, 12), P = lg.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = P.getY(i) / ri; P.setXYZ(i, P.getX(i), cy + ri * Math.cos(a), d / 2 + ri * Math.sin(a)); }
    lg.computeVertexNormals(); const lo = new THREE.Mesh(lg, std({ map: lab, roughness: 0.85 })); Ld.add(lo); }
  // hasp at the lid's front edge, hinge knuckles at the back
  box(Ld, 0.07, 0.012, 0.12, K.brass(), 0, 0.0, d + 0.01, 0.005).rotation.x = 0.5;
  for (const x of [-0.17, 0.17]) { const kk = cyl(B, 0.014, 0.014, 0.09, iron, x, h - 0.045, -d / 2 - 0.006, 10); kk.rotation.z = Math.PI / 2; kk.position.y = h; }
  return B;
}

// ======================================================================================================
// COAL, SHOVEL, CRATE, BARREL
// ======================================================================================================
/** a coal bunker: plank walls on corner posts with a cap rail, a low front board, a faceted coal heap that rises above
 *  the walls and spills over the front, a few big lumps on the deck */
export function coalBunker(seed = 7) {
  const G = g(), r = rng(seed), W = 1.3, D = 1.0, H = 0.5, pl = pine("#a87444"), post = oak("#6e4224");
  box(G, W, H, 0.05, pl, 0, 0, -D / 2, 0.01); for (const sx of [-1, 1]) box(G, 0.05, H, D, pl, sx * W / 2, 0, 0, 0.01);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(G, 0.09, H + 0.08, 0.09, post, sx * W / 2, 0, sz * D / 2, 0.014);
  box(G, W + 0.08, 0.05, 0.1, post, 0, H, -D / 2, 0.01); for (const sx of [-1, 1]) box(G, 0.1, 0.05, D + 0.02, post, sx * W / 2, H, 0, 0.01);
  box(G, W - 0.04, 0.12, 0.05, pl, 0, 0, D / 2, 0.01); box(G, W - 0.04, 0.11, 0.05, pl, 0, 0.12, D / 2, 0.01);   // two loose front boards
  for (const sx of [-1, 1]) box(G, 0.04, 0.34, 0.07, post, sx * (W / 2 - 0.07), 0, D / 2 + 0.01, 0.008);   // slot cleats for the front boards
  const hp = coalHeap(W * 0.47, D * 0.52, 0.44, seed, 18); hp.position.set(0, 0.01, -0.02); G.add(hp);
  // lumps spilled over the front boards onto the deck (no mound)
  for (let i = 0; i < 12; i++) { const a = (r() - 0.5) * 2.2, d2 = 0.06 + r() * r() * 0.32, s = 0.026 + r() * 0.022; coalLump(G, 0.1 + Math.sin(a) * d2 * 1.4, s * 0.5, D / 2 + 0.07 + Math.cos(a) * d2, s, seed * 53 + i); }
  for (const [x, z, s] of [[-0.42, 0.78, 0.045], [0.55, 0.84, 0.04], [-0.12, 0.98, 0.035], [0.32, 1.02, 0.028], [-0.3, 0.92, 0.025]]) coalLump(G, x, s * 0.45, z + r() * 0.02, s, seed * 7 + Math.round(x * 100));
  // coal dust ground into the deck in front of the bunker mouth
  overlay(G, COALDUST(), 1.5, 0.9, 0.05, 0.003, D / 2 + 0.42, -Math.PI / 2, 0).material.opacity = 0.55;
  return G;
}
/** a fireman's coal scoop: a D-shaped dished blade (0.30 wide, 0.36 long, the sides and heel curving up 6 cm) in dark
 *  iron with a worn bright steel front edge, a rolled lip round the sides and heel, a tapered socket running up into a
 *  0.9 m ash shaft, a D-grip at the end, and a few coal lumps left in the blade. Lies with its blade on y = 0, mouth to
 *  +z, the shaft rising gently towards -z */
export function shovel2() {
  const G = g(), hw = 0.15, Ln = 0.36, t = 0.006, nu = 16, nv = 14;
  // the blade surface: u across (-1..1), v from the mouth (0) to the heel (1)
  const half = (v: number) => hw * (v < 0.55 ? 1 : Math.sqrt(Math.max(0.0, 1 - Math.pow((v - 0.55) / 0.45, 2) * 0.82)));
  const P = (u: number, v: number): V3 => [u * half(v), 0.06 * Math.max(Math.pow(Math.abs(u), 2.4), Math.pow(v, 2.6)) + 0.004, Ln / 2 - v * Ln];
  const pos: number[] = [], col: number[] = [], idx: number[] = [], dark = new THREE.Color("#3b3f55"), worn = new THREE.Color("#9aa3b5"), c = new THREE.Color();
  for (const layer of [0, 1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = -1 + (2 * i) / nu, v = j / nv, p = P(u, v); pos.push(p[0], p[1] - layer * t, p[2]);
    c.copy(dark).lerp(worn, layer ? 0 : Math.max(0, 1 - v / 0.12) * 0.9 + (Math.abs(u) < 0.6 && v < 0.5 ? 0.08 : 0)); col.push(c.r, c.g, c.b); }
  const I = (layer: number, i: number, j: number) => layer * (nu + 1) * (nv + 1) + j * (nu + 1) + i;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    idx.push(I(0, i, j), I(0, i + 1, j), I(0, i, j + 1), I(0, i + 1, j), I(0, i + 1, j + 1), I(0, i, j + 1));
    idx.push(I(1, i, j), I(1, i, j + 1), I(1, i + 1, j), I(1, i + 1, j), I(1, i, j + 1), I(1, i + 1, j + 1)); }
  const rimLoop: [number, number][] = []; for (let i = 0; i <= nu; i++) rimLoop.push([i, 0]); for (let j = 1; j <= nv; j++) rimLoop.push([nu, j]); for (let i = nu - 1; i >= 0; i--) rimLoop.push([i, nv]); for (let j = nv - 1; j > 0; j--) rimLoop.push([0, j]);
  for (let k = 0; k < rimLoop.length; k++) { const [i0, j0] = rimLoop[k], [i1, j1] = rimLoop[(k + 1) % rimLoop.length]; idx.push(I(0, i0, j0), I(1, i0, j0), I(0, i1, j1), I(0, i1, j1), I(1, i0, j0), I(1, i1, j1)); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  G.add(mesh(geo, once("scoopM", () => std({ vertexColors: true, roughness: 0.5, metalness: 0.25 }))));
  // the rolled lip along the sides and round the heel (not across the mouth)
  const lip: V3[] = []; for (let j = 1; j <= nv; j++) lip.push(P(1, j / nv)); for (let i = nu - 1; i >= 1; i--) lip.push(P(-1 + (2 * i) / nu, 1)); for (let j = nv; j >= 1; j--) lip.push(P(-1, j / nv));
  tube(G, lip.map((p) => [p[0] * 1.02, p[1] + 0.003, p[2]] as V3), 0.0065, K.ironDk(), 80);
  // socket: a tapered iron sleeve from the heel up into the shaft, with a strap down the back of the blade
  const ang = 0.1, dir = new THREE.Vector3(0, Math.sin(ang), -Math.cos(ang)), s0 = new THREE.Vector3(0, 0.05, -Ln / 2 + 0.03);
  const so = mesh(new THREE.CylinderGeometry(0.021, 0.034, 0.17, 14), K.ironDk()); so.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); so.position.copy(s0).addScaledVector(dir, 0.085); G.add(so);
  box(G, 0.04, 0.008, 0.16, K.ironDk(), 0, 0.034, -Ln / 2 + 0.1, 0.003);
  // the ash shaft and the D-grip
  const sh = g(); sh.position.copy(s0).addScaledVector(dir, 0.15); sh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); G.add(sh);
  cyl(sh, 0.018, 0.019, 0.9, M.ash(), 0, 0, 0, 12);
  { const D = g(); D.position.y = 0.9; D.rotation.y = Math.PI / 2; sh.add(D);
    for (const sx of [-1, 1]) { const pr = tube(D, [[0, 0, 0], [sx * 0.03, 0.05, 0], [sx * 0.05, 0.12, 0]], 0.012, M.ash(), 12); void pr; }
    const gr = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 12), M.ash()); gr.rotation.z = Math.PI / 2; gr.position.y = 0.125; D.add(gr);
    const fr = mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.05, 12), K.ironDk()); fr.position.y = 0.0; D.add(fr); }
  // a few lumps left in the blade
  for (const [x, z, s, sd] of [[-0.04, 0.02, 0.03, 3], [0.05, -0.05, 0.026, 4], [0.0, -0.1, 0.032, 5], [0.07, 0.05, 0.02, 6]]) coalLump(G, x, 0.02 + s * 0.3, z, s, 900 + sd);
  return G;
}
/** a stencil texture, each line shrunk to fit inside the frame */
const STENCIL = (lines: [string, number][], frame = true) => canvasTex(512, 512, (c) => {
  c.fillStyle = "#2c2a3a"; c.textAlign = "center"; c.textBaseline = "alphabetic"; const total = lines.reduce((a, [, s]) => a + s * 1.05, 0), y0 = 256 - total / 2; let y = y0;
  for (const [t, s] of lines) { c.font = `bold ${s}px Georgia, serif`; const wdt = c.measureText(t).width, k = Math.min(1, 360 / wdt); c.save(); c.translate(256, y + s * 0.82); c.scale(k, 1); c.fillText(t, 0, 0); c.restore(); y += s * 1.05; }
  if (frame) { c.strokeStyle = "#2c2a3a"; c.lineWidth = 8; c.strokeRect(48, y0 - 26, 416, total + 46); }
});
let crateT: THREE.Texture | null = null, crateL: THREE.Texture | null = null;
/** a pine crate: plank faces, frame battens, iron corner caps, rope handles, the Geocist stencil front and back, a
 *  shipping label on the side */
export function crate2(s = 0.7) {
  const G = g(); crateT ??= STENCIL([["GEOCIST", 84], ["HEATING CO.", 54], ["BOILER PARTS", 40]]);
  crateL ??= canvasTex(256, 192, (c) => { c.fillStyle = "#f1e6c8"; c.fillRect(0, 0, 256, 192); c.strokeStyle = "#7a1f28"; c.lineWidth = 6; c.strokeRect(8, 8, 240, 176); c.fillStyle = "#2c2418"; c.textAlign = "center";
    c.font = "bold 26px Georgia, serif"; c.fillText("FROM ST. LOUIS", 128, 52); c.font = "italic 22px Georgia, serif"; c.fillText("per steamer", 128, 86); c.font = "bold 28px Georgia, serif"; c.fillText("COPPER", 128, 128); c.fillText("LANDING", 128, 162); });
  box(G, s, s, s, pine(), 0, 0, 0, 0.012);
  const bat = oak("#8a5f36");
  for (const z of [-1, 1]) { decal(G, crateT, s * 0.8, s * 0.8, 0, s / 2, z * (s / 2 + 0.016), z > 0 ? 0 : Math.PI);
    for (const y of [0, s - 0.07]) box(G, s + 0.02, 0.07, 0.028, bat, 0, y, z * s / 2, 0.008);
    for (const x of [-1, 1]) box(G, 0.07, s - 0.14, 0.028, bat, x * (s / 2 - 0.035), 0.07, z * s / 2, 0.008); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, s - 0.06]) box(G, 0.07, 0.065, 0.07, K.ironDk(), x * (s / 2 - 0.025), y - 0.003, z * (s / 2 - 0.025), 0.01);
  for (const x of [-1, 1]) tube(G, [[x * (s / 2 + 0.01), s * 0.62, -0.1], [x * (s / 2 + 0.05), s * 0.55, 0], [x * (s / 2 + 0.01), s * 0.62, 0.1]], 0.013, K.rope(), 12);
  decal(G, crateL, 0.2, 0.15, s / 2 + 0.003, s * 0.32, 0.06, Math.PI / 2, 0, { rough: 0.9 }).rotation.z = 0.05;
  // grime: scuffed, darker corners and bottom edge on every side, a worn top
  for (const z of [-1, 1]) overlay(G, CRATEWEAR(), s + 0.02, s, 0, s / 2, z * (s / 2 + 0.0175), 0, z > 0 ? 0 : Math.PI);
  for (const x of [-1, 1]) overlay(G, CRATEWEAR(), s, s, x * (s / 2 + 0.005), s / 2, 0, 0, x * Math.PI / 2);
  overlay(G, CRATEWEAR(), s, s, 0, s + 0.002, 0, -Math.PI / 2, 0);
  return G;
}
let barrelT: THREE.Texture | null = null;
/** a barrel: painted staves, four iron hoops, a plank lid inside the chime, a bung, a stencil */
export function barrel2(col = "#c08440") {
  const G = g(), H = 0.82, rad = (y: number) => 0.27 + 0.05 * Math.sin((Math.PI * y) / H), prof: THREE.Vector2[] = [];
  barrelT ??= canvasTex(512, 256, (c) => { c.fillStyle = "#2c2a3a"; c.textAlign = "center"; c.font = "bold 70px Georgia, serif"; c.fillText("SALT PORK", 256, 110); c.font = "bold 40px Georgia, serif"; c.fillText("ST. LOUIS", 256, 170); });
  for (let i = 0; i <= 16; i++) { const y = (i / 16) * H; prof.push(new THREE.Vector2(rad(y), y)); }
  const geo = new THREE.LatheGeometry(prof, 40), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * Math.PI * 0.32) / 0.9, (uv.getY(i) * H) / 0.9);
  G.add(mesh(geo, wood({ base: col, metres: 0.9, box: false, width: 0.1, len: 0, nails: false, knots: 0, grain: 1.5, edge: 0.2, seamWidth: 0.011, variation: 0.11 })));
  for (const u of [0.07, 0.24, 0.76, 0.93]) { const y = u * H; const hp = mesh(new THREE.CylinderGeometry(rad(y + 0.03) + 0.008, rad(y - 0.03) + 0.008, 0.06, 40, 1, true), K.ironDk()); hp.position.y = y; G.add(hp); }
  lathe(G, [[rad(H) - 0.018, H - 0.045], [rad(H) - 0.018, H - 0.002], [rad(H), H]].reverse() as P2, oak("#8a5a2c"), 40);
  const lid = mesh(new THREE.CylinderGeometry(rad(H) - 0.02, rad(H) - 0.02, 0.02, 28), oak("#b87c3c")); lid.position.y = H - 0.035; G.add(lid);
  box(G, 0.4, 0.008, 0.04, oak("#8a5a2c"), 0, H - 0.026, 0.06, 0.003);
  box(G, 0.06, 0.024, 0.014, flatPaint("#b57c3e", 0.8), 0, H * 0.5 - 0.012, rad(H / 2) - 0.006, 0.005);   // the bung: a flat oak plug driven into the bilge stave
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(rad(H / 2) + 0.003, rad(H / 2) + 0.003, 0.22, 32, 1, true, -0.7, 1.4), std({ map: barrelT, transparent: true, alphaTest: 0.4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  lb.position.y = H * 0.62; G.add(lb);
  return G;
}

// ======================================================================================================
// THE CONTRACT DESK AND THE ENGINE TELEGRAPH
// ======================================================================================================
/** an open ledger (spread w x d) lying at (x, y, z): cloth-covered boards with leather corners, two page blocks, the
 *  pages ruled in red and blue with entries */
export function ledger(p: THREE.Object3D, x: number, y: number, z: number, ry = 0, w = 0.46, d = 0.32) {
  const L = g(); L.position.set(x, y, z); L.rotation.y = ry; p.add(L);
  for (const sx of [-1, 1]) { box(L, w / 2 + 0.012, 0.008, d + 0.02, M.ribbon(), sx * (w / 4 + 0.004), 0, 0, 0.003);
    for (const sz of [-1, 1]) { const cn = box(L, 0.05, 0.009, 0.05, oak("#4a2a18"), sx * (w / 2 - 0.012), 0, sz * (d / 2 - 0.012), 0.003); cn.rotation.y = Math.PI / 4; }
    box(L, w / 2 - 0.01, 0.014, d - 0.01, M.paper(), sx * (w / 4 + 0.002), 0.008, 0, 0.005); }
  const tx = once("ledgerT", () => canvasTex(1024, 704, (c) => {
    c.fillStyle = "#f6eed8"; c.fillRect(0, 0, 1024, 704);
    for (const ox of [0, 512]) {
      c.strokeStyle = "rgba(70,110,170,0.45)"; c.lineWidth = 2; for (let yy = 110; yy < 680; yy += 40) { c.beginPath(); c.moveTo(ox + 30, yy); c.lineTo(ox + 482, yy); c.stroke(); }
      c.strokeStyle = "rgba(190,40,40,0.7)"; c.lineWidth = 3; for (const xx of [90, 360, 372]) { c.beginPath(); c.moveTo(ox + xx, 70); c.lineTo(ox + xx, 680); c.stroke(); }
      c.fillStyle = "#2a2440"; c.font = "italic 26px Georgia, serif"; c.textAlign = "left";
      const rows = ox === 0 ? [["June 2", "Freight, Copper Landing", "40.00"], ["June 6", "Wood, 12 cords", "36.00"], ["June 9", "Steamer Wren, wharfage", "8.50"], ["June 11", "Assay, 3 bars", "12.00"], ["June 13", "Hauling to the Mint", "95.00"]]
        : [["June 14", "Golden Fleece, contract", "500.00"], ["", "Bonus per trip", "100.00"], ["June 14", "Recorded, No. 1187", ""], ["", "", ""], ["", "Total", "600.00"]];
      rows.forEach(([a, b, cc], i) => { const yy = 104 + i * 80; c.fillText(a, ox + 26, yy); c.fillText(b, ox + 100, yy); c.textAlign = "right"; c.fillText(cc, ox + 478, yy); c.textAlign = "left"; });
      c.font = "bold 30px Georgia, serif"; c.fillStyle = "#5a2020"; c.fillText(ox === 0 ? "1871 — Accounts" : "Contracts", ox + 120, 52);
    }
    const sh = c.createLinearGradient(452, 0, 572, 0); sh.addColorStop(0, "rgba(120,90,50,0)"); sh.addColorStop(0.5, "rgba(120,90,50,0.35)"); sh.addColorStop(1, "rgba(120,90,50,0)"); c.fillStyle = sh; c.fillRect(452, 0, 120, 704); }));
  const pg = new THREE.PlaneGeometry(w - 0.02, d - 0.012, 24, 1), P = pg.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = Math.abs(P.getX(i)) / ((w - 0.02) / 2); P.setZ(i, 0.007 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.1)), 0.6)); }
  pg.computeVertexNormals(); const pm = new THREE.Mesh(pg, std({ map: tx, roughness: 0.85 })); pm.rotation.x = -Math.PI / 2; pm.position.y = 0.0225; pm.receiveShadow = true; L.add(pm);
  return L;
}
/** a flat ribbon (width w, a thin band, not a tube) along pts, twisting `twist` radians end to end, its far end cut
 *  in a swallow-tail notch. Double-sided, so the ink pass leaves it alone */
export function ribbonBand(p: THREE.Object3D, pts: V3[], w: number, m: THREE.Material, twist = 0, notch = true) {
  const cv = new THREE.CatmullRomCurve3(pts.map(v3)), N = 40, pos: number[] = [], idx: number[] = [], up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), tg = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const t = i / N, P0 = cv.getPointAt(t); cv.getTangentAt(t, tg); side.crossVectors(up, tg).normalize(); nrm.crossVectors(tg, side).normalize();
    const a = twist * t; const sd = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(nrm, Math.sin(a));
    const back = notch && i === N ? -w * 0.9 : 0; const C = P0.clone().addScaledVector(tg, back);
    for (const k of [-1, 0, 1]) { const q = k === 0 ? C : P0.clone().addScaledVector(sd, (k * w) / 2); pos.push(q.x, q.y, q.z); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, b = a + 1, c = a + 3, d = a + 4; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o;
}
/** a top hat (black silk, a dark ribbon band), base y = 0 */
export function topHat() {
  const G = g();
  lathe(G, [[0.085, 0.004], [0.15, 0.0], [0.166, 0.014], [0.162, 0.022], [0.145, 0.012], [0.086, 0.014]], M.silk(), 40);
  lathe(G, [[0.086, 0.01], [0.084, 0.06], [0.089, 0.165], [0.091, 0.172], [0.083, 0.178], [0, 0.179]], M.silk(), 40);
  const bd = mesh(new THREE.CylinderGeometry(0.0868, 0.0862, 0.036, 40, 1, true), M.ribbon()); bd.position.y = 0.032; G.add(bd);
  G.scale.set(1, 1, 0.86); return G;
}
/** a brass spittoon (period office furniture), base y = 0 */
export function spittoon() {
  const G = g();
  lathe(G, [[0, 0], [0.1, 0], [0.13, 0.03], [0.142, 0.08], [0.125, 0.13], [0.075, 0.16], [0.08, 0.172], [0.125, 0.198], [0.135, 0.214], [0.124, 0.214], [0.066, 0.18], [0.05, 0.13], [0, 0.13]], K.brass(), 40);
  return G;
}
/** the agent's pedestal desk: drawer pedestals towards the chair (-z), panelled fronts towards the visitor (+z), a
 *  green leather top with a gilt border; on it the contract with its ribbon on a blotter, an open ledger, the inkwell
 *  and a quill in a pen tray, a seal and a stick of red wax, a money pouch with a coin stack, a hand bell, an oil lamp
 *  with a glowing chimney, a top hat; a spindle-back chair behind and a brass spittoon beside it */
export function desk2(light = true) {
  const G = g(), oakM = oak("#7e4e2c"), oakDk = oak("#5e3a20"), oakLt = oak("#9a643a");
  for (const sx of [-1, 1]) { const px = sx * 0.52;
    box(G, 0.46, 0.7, 0.72, oakM, px, 0.02, 0, 0.012); box(G, 0.5, 0.04, 0.76, oakDk, px, 0, 0, 0.012);
    for (let i = 0; i < 3; i++) { const y = 0.08 + i * 0.21; box(G, 0.4, 0.18, 0.02, oakLt, px, y, -0.365, 0.008);
      const pull = mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 14, Math.PI), K.brass()); pull.rotation.set(0, Math.PI, Math.PI); pull.position.set(px, y + 0.09, -0.385); G.add(pull);
      box(G, 0.08, 0.035, 0.008, K.brass(), px, y + 0.09, -0.378, 0.003); }
    // panelled front towards the visitor: a raised panel in a frame
    box(G, 0.36, 0.5, 0.018, oakDk, px, 0.12, 0.365, 0.006); box(G, 0.3, 0.44, 0.022, oakLt, px, 0.15, 0.368, 0.01); }
  box(G, 0.6, 0.12, 0.02, oakDk, 0, 0.6, -0.36, 0.006);
  box(G, 0.6, 0.66, 0.02, oakM, 0, 0.06, 0.34, 0.006); box(G, 0.48, 0.5, 0.02, oakLt, 0, 0.12, 0.35, 0.008);
  box(G, 1.64, 0.05, 0.88, oakM, 0, 0.72, 0, 0.015);
  box(G, 1.66, 0.02, 0.9, oakDk, 0, 0.7, 0, 0.008);
  box(G, 1.4, 0.006, 0.68, M.leather(), 0, 0.77, 0, 0);
  { const bd = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.31, 4, 1).rotateZ(Math.PI / 4).scale(2.2, 1.05, 1).rotateX(-Math.PI / 2), flatPaint("#d8a648", 0.5)); bd.position.y = 0.777; G.add(bd); }
  const T = 0.776;
  // blotter (with leather ends) and the contract
  box(G, 0.6, 0.008, 0.46, flatPaint("#e6dcc2", 0.9), 0.02, T, 0.04, 0.002);
  for (const sx of [-1, 1]) box(G, 0.06, 0.012, 0.47, M.ribbon(), 0.02 + sx * 0.3, T, 0.04, 0.003);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), std({ map: img("contract.png"), roughness: 0.75 }));
  paper.rotation.set(-Math.PI / 2, 0, 0.06); paper.position.set(0.02, T + 0.011, 0.05); paper.receiveShadow = true; G.add(paper);
  // the red silk ribbon: two flat tails from the seal, one lying on the paper, one running off the paper and over the
  // front edge of the desk, both cut in swallow tails; the red wax seal sits on their crossing
  { const rm = once("ribbonM", () => { const m = flatPaint("#c0262e", 0.55); m.side = THREE.DoubleSide; return m; }), y0 = T + 0.0125;
    ribbonBand(G, [[0.12, y0, 0.23], [0.16, y0, 0.28], [0.2, y0, 0.31], [0.24, y0 - 0.001, 0.34], [0.27, T + 0.003, 0.37]], 0.03, rm, 0.5);
    ribbonBand(G, [[0.12, y0, 0.23], [0.08, y0, 0.28], [0.05, y0, 0.33], [0.03, T + 0.004, 0.38], [0.02, T + 0.002, 0.43], [0.018, T - 0.01, 0.452], [0.02, T - 0.07, 0.456]], 0.03, rm, -0.6);
    lathe(G, [[0, 0], [0.034, 0], [0.038, 0.003], [0.032, 0.007], [0.022, 0.009], [0, 0.009]], M.wax(), 14, 0.12, y0 + 0.0005, 0.23).rotation.y = 0.4;
    lathe(G, [[0, 0], [0.019, 0], [0.019, 0.002], [0, 0.002]], once("waxIn", () => flatPaint("#a81c24", 0.4)), 18, 0.12, y0 + 0.0095, 0.23); }
  // the ledger, open at the left
  ledger(G, -0.5, T, 0.04, 0.12, 0.44, 0.3);
  // a few loose papers under the lamp at the back left
  for (let i = 0; i < 3; i++) box(G, 0.24, 0.006, 0.3, M.paper(), -0.55 + (i % 2) * 0.012, T + i * 0.007, -0.24 + i * 0.004, 0.002).rotation.y = (i - 1) * 0.07;
  // pen tray, inkwell and quill
  box(G, 0.26, 0.022, 0.08, oakDk, 0.36, T, -0.27, 0.008);
  lathe(G, [[0, 0], [0.055, 0], [0.06, 0.04], [0.045, 0.07], [0.026, 0.08], [0.03, 0.095], [0, 0.095]], M.ink(), 24, 0.3, T + 0.022, -0.27);
  cyl(G, 0.003, 0.003, 0.2, K.ironDk(), 0.4, T + 0.026, -0.262, 6).rotation.z = Math.PI / 2;   // a dip pen in the tray
  const Q = g(); Q.position.set(0.32, T + 0.11, -0.25); Q.rotation.set(0.0, 0.2, -0.9); G.add(Q);
  cyl(Q, 0.004, 0.006, 0.3, flatPaint("#efe6d0", 0.6), 0, -0.05, 0, 8);
  const vane = new THREE.Shape(); vane.moveTo(0, 0); vane.quadraticCurveTo(0.05, 0.1, 0.004, 0.26); vane.quadraticCurveTo(-0.03, 0.12, 0, 0);
  const vm = mesh(new THREE.ShapeGeometry(vane, 12), once("vaneM", () => { const m = flatPaint("#f7f3ea", 0.7); m.side = THREE.DoubleSide; return m; })); Q.add(vm);
  // seal and a stick of sealing wax beside the contract
  lathe(G, [[0.02, 0], [0.02, 0.008], [0.012, 0.012], [0.009, 0.03], [0.015, 0.052], [0.019, 0.07], [0.013, 0.086], [0, 0.09]], M.rosewood(), 16, 0.34, T, 0.1);
  { const b = cyl(G, 0.021, 0.021, 0.008, K.brass(), 0.34, T, 0.1, 16); b.position.y = T + 0.004; }
  box(G, 0.12, 0.016, 0.016, M.wax(), 0.2, T, -0.22, 0.003).rotation.y = 0.35;   // the stick of sealing wax beside the inkwell
  // the money pouch with a stack of coins
  pouch(G, 0.56, 0.2, 1.0, 2.4, "#8a5a32", T); coinStack(G, 0.44, 0.25, 7, 4, T); coin(G, 0.47, T + COIN_T / 2, 0.32, 0.03, 0.5, 0.02);
  // hand bell
  lathe(G, [[0, 0], [0.05, 0], [0.045, 0.01], [0.03, 0.05], [0.015, 0.06], [0.008, 0.09], [0.015, 0.1], [0, 0.105]], K.brass(), 24, 0.7, T, 0.06);
  // oil lamp: brass font, glass chimney, flame (back left, on the papers)
  const lx = -0.56, lz = -0.25, ly = T + 0.02;
  lathe(G, [[0, 0], [0.08, 0], [0.08, 0.02], [0.03, 0.05], [0.025, 0.12], [0.07, 0.16], [0.075, 0.22], [0.05, 0.25], [0.035, 0.26], [0, 0.26]], K.brass(), 32, lx, ly, lz);
  lathe(G, [[0.03, 0], [0.05, 0.05], [0.052, 0.1], [0.03, 0.16], [0.028, 0.3], [0, 0.3]], M.glassClear(), 28, lx, ly + 0.26, lz);
  const fl = mesh(new THREE.SphereGeometry(0.018, 12, 10), M.flame(), false); fl.scale.set(1, 2, 1); fl.position.set(lx, ly + 0.315, lz); G.add(fl);
  if (light) { const pl = new THREE.PointLight("#ffb050", 0.6, 3, 2); pl.position.set(lx, ly + 0.35, lz); G.add(pl); }
  // the agent's top hat on the back right corner
  const hat = topHat(); hat.position.set(0.62, T, -0.2); hat.rotation.y = 0.3; G.add(hat);
  // the chair behind
  const C = g(); C.position.set(0, 0, -0.78); G.add(C);
  box(C, 0.5, 0.05, 0.46, oakM, 0, 0.45, 0, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(C, 0.022, 0.018, 0.45, oakDk, sx * 0.21, 0, sz * 0.19, 10);
  for (const sx of [-1, 1]) cyl(C, 0.022, 0.02, 0.55, oakDk, sx * 0.21, 0.5, -0.2, 10);
  for (let i = 0; i < 5; i++) cyl(C, 0.01, 0.01, 0.42, oakM, -0.14 + i * 0.07, 0.52, -0.2, 6);
  box(C, 0.5, 0.08, 0.05, oakM, 0, 0.98, -0.2, 0.015);
  const sp = spittoon(); sp.position.set(1.0, 0, 0.2); G.add(sp);
  return G;
}
/** the pilot house engine telegraph: a turned brass pedestal on a moulded oak plinth, the round head with a domed top
 *  and finial, the order dial behind glass with the order pointer and a red answer pointer, the handle lever with its
 *  grip and latch, a brass bezel each side */
export function telegraph2() {
  const G = g();
  box(G, 0.64, 0.06, 0.64, oak("#5e3a20"), 0, 0, 0, 0.015);
  box(G, 0.56, 0.05, 0.56, oak("#7a4a28"), 0, 0.06, 0, 0.012);
  lathe(G, [[0.21, 0.11], [0.21, 0.14], [0.17, 0.16], [0.1, 0.22], [0.075, 0.32], [0.068, 0.85], [0.09, 0.9], [0.11, 0.95], [0, 0.96]], K.brass(), 40);
  for (const y of [0.4, 0.62]) { const band = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 28), K.brassDk()); band.position.y = y; G.add(band); }
  const hd = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 56), K.brass()); hd.rotation.x = Math.PI / 2; hd.position.set(0, 1.22, 0); G.add(hd);
  for (const sz of [-1, 1]) { const bz = mesh(new THREE.TorusGeometry(0.265, 0.022, 8, 56), K.brassDk()); bz.position.set(0, 1.22, sz * 0.085); G.add(bz); }
  lathe(G, [[0.18, 0], [0.16, 0.06], [0.1, 0.1], [0.03, 0.12], [0.03, 0.18], [0.05, 0.2], [0, 0.24]], K.brass(), 32, 0, 1.46, 0);
  const fm = new THREE.Mesh(new THREE.CircleGeometry(0.235, 56), std({ map: img("dial.png"), roughness: 0.4 })); fm.position.set(0, 1.22, 0.081); G.add(fm);
  { const pg = g(); pg.position.set(0, 1.22, 0.084); pg.rotation.z = -0.98; G.add(pg); box(pg, 0.016, 0.155, 0.006, flatPaint("#1b1b1b", 0.5), 0, -0.02, 0, 0.003);
    const ag = g(); ag.position.set(0, 1.22, 0.089); ag.rotation.z = -1.1; G.add(ag); box(ag, 0.01, 0.125, 0.005, K.red(), 0, -0.01, 0, 0.002); }
  const hub = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16), K.brassDk()); hub.rotation.x = Math.PI / 2; hub.position.set(0, 1.22, 0.094); G.add(hub);
  const gl2 = new THREE.Mesh(new THREE.CircleGeometry(0.24, 40), M.glassClear()); gl2.position.set(0, 1.22, 0.1); G.add(gl2);
  const hl = once("glintT", () => canvasTex(128, 128, (c) => { c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.arc(64, 64, 50, Math.PI * 1.1, Math.PI * 1.45); c.stroke(); c.lineWidth = 5; c.beginPath(); c.arc(64, 64, 38, Math.PI * 1.15, Math.PI * 1.3); c.stroke(); }));
  overlay(G, hl, 0.44, 0.44, 0, 1.22, 0.102);
  const lev = new THREE.Group(); lev.position.set(0.3, 1.22, 0); lev.rotation.z = -0.5; G.add(lev);
  box(lev, 0.045, 0.4, 0.032, K.brassDk(), 0, 0, 0, 0.012);
  box(lev, 0.03, 0.08, 0.04, K.brass(), 0.02, 0.3, 0, 0.008);
  const grip = mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.13, 14), oak("#2a1b14")); grip.position.y = 0.44; lev.add(grip);
  const hub2 = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 20), K.brass()); hub2.rotation.z = Math.PI / 2; hub2.position.set(0.28, 1.22, 0); G.add(hub2);
  return G;
}
