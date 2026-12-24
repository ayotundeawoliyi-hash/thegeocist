// THE LITTLE WREN ("the Teakettle"), the story's hero boat: a small western-rivers sternwheel packet of the 1850s-70s,
// built in code in the cartoon-shorts kit's painted look (kitpaint.ts + kit ink, rope and a cloth-style flag).
// Deck coordinates: the group stands at y = DECK_Y (0.45 above the kit sea), so y = 0 is the main deck; the bow points
// to +z. Hull x ±3.8, z -15 .. 8.6; the stern wheel turns behind it at z = -17.
//   main deck   : the Geocist boiler OUTSIDE on the open foredeck (firebox front at z = 2.2), coal bunker, crates, the
//                 stage on its boom and derrick, capstan, bitts; aft, under the boiler deck, the freight deck (cotton,
//                 sacks, barrels, crates) round a white deckhouse, and the two engines driving the wheel by pitman arms
//   boiler deck : y 2.5..2.66 on turned stanchions with fretwork brackets and scalloped gingerbread; the saloon with
//                 arched windows, transoms and green shutters; a promenade with a balustrade, deck chairs, life rings
//   hurricane   : y 4.76..4.9; the clerestory skylight, the pilot house (the big spoked wheel inside, the name board,
//                 a gilded wren weathervane), the bell on its frame, the whistle between the stacks, escape pipes
//   hog chains  : over three posts each side, down to the bow and the stern (the western boats' backbone)
// No rows of dots or holes anywhere (the user's rule): bands, straps, seams, planks and lines carry the detail.
// The static parts are merged per material at the end (few draw calls); the wheel, pitmans and flags move in update(t).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cyl, mesh, canvasTex, rng } from "../barings/real";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { K, wood } from "./kitpaint";
import { flatPaint } from "./kit/painted_wood";
import { roundedBox } from "./kit/materials";
import { inkOutline } from "./kit/ink";
import { Ropes, ropeMat, ropeTime } from "./kit/rope";
import { img, lathe, decal } from "./items";
import { boiler2, stack, coalBunker, shovel2, crate2, barrel2, BOILER_PLUG } from "./props2";
import { DECK_Y } from "./river";

type V3 = [number, number, number];
type O = THREE.Object3D;
const v3 = (p: V3) => new THREE.Vector3(...p);
const G0 = () => new THREE.Group();
/** box with its BOTTOM at y (as barings/real box) but a one-step rounded edge: the edge highlight at a third of the triangles */
const bx = (p: O, w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0) => {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const o = mesh(g, m); o.position.set(x, y + h / 2, z); p.add(o); return o;
};

// ---------------------------------------------------------------------------------------------------------------
// layout (deck coordinates)
// ---------------------------------------------------------------------------------------------------------------
const HW = 3.8, STERN = -15, BOW = 8.6, BOWS = 4.5;
const STK = 5.8;                                   // stack height above the smokebox top (y 2.12): short, a scrappy little boat
const BX = 0.5, BZ = 2.2, SZ = BZ - 4.85;          // boiler x, firebox front z, stacks z
const BD = 2.5, BDT = 2.66, HD = 4.76, HDT = 4.9;  // boiler deck underside / top, hurricane deck underside / top
const DZ0 = -2.1, DZ1 = -10.6, DW = 3.95, PX = 3.72;      // the boiler deck ends well before the wheel: open aft deck
const STA = [-2.3, -4.35, -6.45, -8.4, -10.45];   // stanchion stations along each side
const WY = 0.7, WZ = -17.0, WR = 1.9, WHW = 3.1;  // stern wheel centre, radius, bucket half width
const CX = 3.62, CR = 0.5, LP = 5.4, CHY = 0.62, EX = 3.5;      // crank x, crank radius, pitman length, crosshead y, engine x
const ESC = 7.35;                                   // escape-pipe tops
const PHZ = -5.0, HOGX = 3.3, HOGZ = [-7.6, -10.2], BELLZ = -6.95;
const SPIN = 1.5;                                   // wheel turn (rad/s)

// the stage: pivot on the deck, swung to port and raised (yaw, pitch), its length
const STAGE = { p: [-0.95, 0.12, 5.75] as V3, yaw: -0.33, pitch: -0.36, L: 6.6, W: 1.15 };
const stageMatrix = () => { const o = new THREE.Object3D(); o.position.set(...STAGE.p); o.rotation.set(STAGE.pitch, STAGE.yaw, 0, "YXZ"); o.updateMatrix(); return o.matrix; };
const stagePt = (along: number, across = 0, up = 0) => new THREE.Vector3(across, up, along).applyMatrix4(stageMatrix());

/** marks in deck coordinates (world y = DECK_Y + y when the boat sits at the origin) */
export const WREN_MARK = {
  deckY: DECK_Y,
  /** where the engineer stands (keep clear) */ eng: [-0.8, 0, 3.0] as V3,
  boilerFront: BZ,
  /** firebox front, centre, on the deck */ boiler: [BX, 0, BZ] as V3,
  /** the two glowing fire doors (centre between them) */ fireDoors: [BX, 0.45, BZ + 0.12] as V3,
  stacks: [[BX, 2.12, SZ], [-1.0, 2.12, SZ]] as V3[], stackTop: 2.12 + STK,
  boilerDeck: BDT, hurricaneDeck: HDT,
  /** pilot house: inside floor centre (sill +0.95 above it, ceiling +2.0), the wheel hub, where the pilot stands */
  pilotHouse: [0, HDT + 0.12, PHZ] as V3, pilotWheel: [0, HDT + 0.86, PHZ + 0.55] as V3, pilotStand: [0, HDT + 0.12, PHZ - 0.05] as V3,
  bell: [0, HDT + 0.65, BELLZ] as V3,
  whistle: [-0.25, HDT + 2.15, -2.85] as V3,
  /** steam sources: the two stack mouths and the two escape-pipe tops (for steam.ts emitters) */
  smoke: [[BX, 2.12 + STK - 0.14, SZ], [-1.0, 2.12 + STK - 0.14, SZ]] as V3[], escape: [[1.35, ESC + 0.3, -2.95], [-1.85, ESC + 0.3, -2.95]] as V3[],
  /** stern wheel hub; radius */ wheel: [0, WY, WZ] as V3, wheelR: WR,
  stageFoot: STAGE.p, stageTip: stagePt(STAGE.L).toArray() as V3,
  bow: [0, 0, BOW] as V3, stern: STERN,
  /** a good spot for a figure on the boiler deck front porch, and at the bow */
  porch: [2.0, BDT, -3.0] as V3, bowSpot: [0.9, 0, 6.0] as V3,
  /** the stern-wheel roof top (name boards on its sides and aft face) */ wheelRoof: 3.17,
};
/** overall sizes (deck coordinates): hull half beam, stem, stern transom, aft edge of the wheel, the highest point */
export const WREN_DIM = { halfBeam: HW, deckHalfWidth: DW, bow: BOW, stern: STERN, wheelAft: WZ - WR, roofAft: -19.3, top: 2.12 + STK + 0.6 };
/** sea foam round the hull (kit Sea capsules, x/z) and the wake (kit Sea wake) for the boat at the origin heading +z */
export const WREN_FOAM = [{ a: [0, -15.2] as [number, number], b: [0, 6.2] as [number, number], r: 3.75 }, { a: [-2.6, -17.0] as [number, number], b: [2.6, -17.0] as [number, number], r: 1.2 }];
export const WREN_WAKE = [{ c: [0, -3.2] as [number, number], dir: [0, 1] as [number, number], L: 23.6, B: 7.6, vel: 2.4 }];

// ---------------------------------------------------------------------------------------------------------------
// paint
// ---------------------------------------------------------------------------------------------------------------
const memo = new Map<string, THREE.Material>();
const once = <M extends THREE.Material>(k: string, f: () => M) => { let m = memo.get(k); if (!m) { m = f(); memo.set(k, m); } return m as M; };
/** warm cream in place of the kit's flat white (an old boat's paint, not a toy's): trim, siding with plank-to-plank
 *  tone variation, and the hull boards */
const C = {
  white: () => once("cream", () => flatPaint("#f1e4c8", 0.66)),
  siding: () => wood({ base: "#f0e2c4", metres: 1.5, width: 0.16, len: 0, nails: false, grain: 0.25, edge: 0.12, variation: 0.07, seed: 19 }),
  hullWhite: () => wood({ base: "#ecdcbc", metres: 2, width: 0.24, len: 3.2, grain: 0.3, edge: 0.14, seamWidth: 0.012, relief: 1.6, variation: 0.06, seed: 23 }),
};
/** a soft transparent paint layer (soot, rust stains, shade bands): never inked, never casts */
const film = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, basic = false) => once(key, () => {
  const t = canvasTex(w, h, draw); t.wrapS = THREE.RepeatWrapping;
  const o = { map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
  return basic ? new THREE.MeshBasicMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: 0.9 });
});
/** blue-violet shade band (top strong, fading down) under a deck overhang */
const aoMat = () => film("ao", 8, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgba(74,70,140,0.62)"); g.addColorStop(0.45, "rgba(96,94,160,0.28)"); g.addColorStop(1, "rgba(106,106,168,0)"); c.fillStyle = g; c.fillRect(0, 0, 8, 128); }, true);
/** soot: long soft grey-brown streaks running down from the top edge (no dots) */
const sootMat = () => film("soot", 512, 256, (c) => { const r = rng(77); c.filter = "blur(7px)";
  for (let i = 0; i < 9; i++) { const x = 30 + r() * 452, w = 26 + r() * 70, L = 90 + r() * 150, g = c.createLinearGradient(0, 0, 0, L); g.addColorStop(0, `rgba(58,48,44,${0.5 + r() * 0.25})`); g.addColorStop(1, "rgba(58,48,44,0)"); c.fillStyle = g; c.fillRect(x - w / 2, 0, w, L); }
  const g = c.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, "rgba(52,44,42,0.55)"); g.addColorStop(1, "rgba(52,44,42,0)"); c.fillStyle = g; c.fillRect(0, 0, 512, 60); });
/** a flat film plane (w x h) centred at (x, y, z) facing ry */
function filmPlane(G: O, m: THREE.Material, w: number, h: number, x: number, y: number, z: number, ry = 0) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; p.castShadow = false; p.receiveShadow = true; p.renderOrder = 2; G.add(p); return p;
}
/** shade bands on the four walls of a box cabin (half width hx, z0 front .. z1 aft) just under the deck above (yTop) */
function aoBox(G: O, hx: number, z0: number, z1: number, yTop: number, d = 0.5) {
  const zc = (z0 + z1) / 2, L = z0 - z1, y = yTop - d / 2;
  for (const s of [-1, 1]) filmPlane(G, aoMat(), L, d, s * (hx + 0.012), y, zc, s * Math.PI / 2);
  filmPlane(G, aoMat(), 2 * hx, d, 0, y, z0 + 0.012, 0); filmPlane(G, aoMat(), 2 * hx, d, 0, y, z1 - 0.012, Math.PI);
}
const M = {
  glass: () => once("glass", () => new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.05, map: canvasTex(128, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 60, 256); g.addColorStop(0, "#6fb2de"); g.addColorStop(0.55, "#2f6797"); g.addColorStop(1, "#1d3f66"); c.fillStyle = g; c.fillRect(0, 0, 128, 256);
    c.fillStyle = "rgba(255,255,255,0.5)"; c.beginPath(); c.moveTo(10, 256); c.lineTo(46, 256); c.lineTo(128, 96); c.lineTo(128, 52); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,0.28)"; c.beginPath(); c.moveTo(62, 256); c.lineTo(74, 256); c.lineTo(128, 150); c.lineTo(128, 128); c.closePath(); c.fill(); }) })),
  fan: () => once("fan", () => flatPaint("#2c5f8e", 0.25)),
  clear: () => once("clear", () => new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.05, map: canvasTex(128, 128, (c) => {
    c.fillStyle = "rgba(200,232,248,0.16)"; c.fillRect(0, 0, 128, 128);
    c.fillStyle = "rgba(255,255,255,0.42)"; c.beginPath(); c.moveTo(0, 128); c.lineTo(26, 128); c.lineTo(128, 30); c.lineTo(128, 6); c.closePath(); c.fill(); }) })),
  shutter: () => once("shutter", () => new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTex(64, 256, (c) => {
    c.fillStyle = "#2f7a4f"; c.fillRect(0, 0, 64, 256);
    for (let y = 22; y < 236; y += 13) { c.fillStyle = "#1f5a39"; c.fillRect(8, y, 48, 4); c.fillStyle = "#4d9a6a"; c.fillRect(8, y + 4, 48, 2); }
    c.strokeStyle = "#245f3e"; c.lineWidth = 8; c.strokeRect(4, 4, 56, 248); c.fillStyle = "#245f3e"; c.fillRect(4, 124, 56, 8); }) })),
  burlap: () => once("burlap", () => flatPaint("#eee2c6", 0.95)),
  sacking: () => once("sacking", () => flatPaint("#d6b77e", 0.95)),
  oakDk: () => K.oak("#6e4224"),
  oak: () => K.oak("#9a6236"),
  honey: () => K.pine("#d9a868"),
  boot: () => once("boot", () => flatPaint("#2f4a3c", 0.6)),
  gilt: () => once("gilt", () => new THREE.MeshStandardMaterial({ color: "#f3c24a", roughness: 0.3, metalness: 0.5, emissive: new THREE.Color("#5a3400"), emissiveIntensity: 0.25 })),
  lampRed: () => once("lampR", () => new THREE.MeshStandardMaterial({ color: "#e8452e", emissive: new THREE.Color("#ff3a20"), emissiveIntensity: 0.35, roughness: 0.25 })),
  lampGreen: () => once("lampG", () => new THREE.MeshStandardMaterial({ color: "#2fbf64", emissive: new THREE.Color("#22c060"), emissiveIntensity: 0.3, roughness: 0.25 })),
  lampWarm: () => once("lampW", () => new THREE.MeshStandardMaterial({ color: "#ffe0a0", emissive: new THREE.Color("#ffb040"), emissiveIntensity: 1.3, roughness: 0.3 })),
  skiff: () => once("skiff", () => flatPaint("#2f7a4f", 0.6)),
  bucket: () => once("bucket", () => flatPaint("#d23a2a", 0.5)),
  whiteDS: () => once("whiteDS", () => { const m = flatPaint("#f4efe4", 0.62); m.side = THREE.DoubleSide; return m; }),
};

// ---------------------------------------------------------------------------------------------------------------
// small geometry helpers
// ---------------------------------------------------------------------------------------------------------------
/** a cylinder rod from a to b */
function rod(G: O, a: V3, b: V3, r: number, m: THREE.Material, seg = 8) {
  const A = v3(a), d = v3(b).sub(A), L = d.length(), c = mesh(new THREE.CylinderGeometry(r, r, L, seg), m);
  c.position.copy(A).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); G.add(c); return c;
}
/** a box from a to b (its length along the line), w across, h up */
function beam(G: O, a: V3, b: V3, w: number, h: number, m: THREE.Material) {
  const A = v3(a), Bv = v3(b), L = A.distanceTo(Bv), o = mesh(new THREE.BoxGeometry(w, h, L), m);
  o.position.copy(A).lerp(Bv, 0.5); o.lookAt(o.position.clone().add(Bv.clone().sub(A))); G.add(o); return o;
}
/** a group at (x, y, z) turned by ry */
const at = (G: O, x: number, y: number, z: number, ry = 0) => { const g = G0(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g); return g; };
/** turned post profile (height h, shaft radius r): base, a vase, a long shaft, rings and a cap */
const turned = (h: number, r: number): [number, number][] => [[r * 1.4, 0], [r * 1.4, 0.09], [r * 1.05, 0.13], [r * 1.0, 0.2], [r * 1.5, 0.3], [r * 1.65, 0.4], [r * 1.35, 0.5], [r * 0.85, 0.6],
  [r * 0.8, h * 0.55], [r * 0.85, h - 0.42], [r * 1.25, h - 0.36], [r * 1.25, h - 0.3], [r * 0.8, h - 0.25], [r * 0.85, h - 0.16], [r * 1.45, h - 0.1], [r * 1.45, h], [0, h]];
function post(G: O, x: number, y: number, z: number, h: number, r = 0.08, m: THREE.Material = C.white()) { lathe(G, turned(h, r), m, 10, x, y, z); }
/** scalloped gingerbread valance: a board of length L whose lower edge is a row of hanging rounded tongues (local x along) */
function scallopGeo(L: number, h = 0.17, s = 0.44, depth = 0.035) {
  const n = Math.max(1, Math.round(L / s)), w = L / n, sh = new THREE.Shape(), top = 0.06;
  sh.moveTo(0, 0); sh.lineTo(0, -top);
  for (let i = 0; i < n; i++) { const x0 = i * w; sh.quadraticCurveTo(x0 + w / 2, -top - 2 * (h - top), x0 + w, -top); }
  sh.lineTo(L, 0); sh.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 6 }); g.translate(-L / 2, 0, -depth / 2); return g;
}
function valance(G: O, a: [number, number], b: [number, number], y: number, h = 0.17) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), m = mesh(scallopGeo(L, h), C.white());
  m.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); m.rotation.y = Math.atan2(dz, dx) * -1; G.add(m); return m;
}
/** fretwork bracket: a solid quarter with an S-curved edge and a scroll tongue (local +x out from the post, down -y) */
let BRK: THREE.BufferGeometry | null = null;
function bracket(G: O, x: number, y: number, z: number, ry: number) {
  if (!BRK) { const a = 0.52, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(a, 0); s.lineTo(a, -0.07);
    s.bezierCurveTo(a * 0.62, -0.07, a * 0.62, -0.2, a * 0.42, -0.2); s.bezierCurveTo(a * 0.2, -0.2, 0.1, -0.3, 0.07, -a); s.lineTo(0, -a); s.lineTo(0, 0);
    BRK = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: false, curveSegments: 8 }); BRK.translate(0, 0, -0.0225); }
  const m = mesh(BRK, C.white()); m.position.set(x, y, z); m.rotation.y = ry; G.add(m); return m;
}
/** the two brackets of a side stanchion (fore and aft along z) and of a front one (along x) */
const sideBrackets = (G: O, x: number, y: number, z: number) => { bracket(G, x, y, z, -Math.PI / 2); bracket(G, x, y, z, Math.PI / 2); };
const frontBrackets = (G: O, x: number, y: number, z: number) => { bracket(G, x, y, z, 0); bracket(G, x, y, z, Math.PI); };
/** a balustrade from a to b: newel posts, a chunky top rail, a bottom rail and square balusters (vertical lines) */
function balustrade(G: O, a: [number, number], b: [number, number], y: number, o: { h?: number; step?: number; m?: THREE.Material; balusters?: boolean } = {}) {
  const h = o.h ?? 0.85, m = o.m ?? C.white(), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  const R = at(G, a[0], y, a[1], Math.atan2(dx, dz));
  bx(R, 0.11, 0.075, L + 0.06, m, 0, h - 0.075, L / 2);
  bx(R, 0.07, 0.05, L, m, 0, 0.1, L / 2);
  for (const z of [0, L]) { bx(R, 0.12, h + 0.05, 0.12, m, 0, 0, z); bx(R, 0.15, 0.05, 0.15, K.red(), 0, h + 0.05, z); }
  if (o.balusters !== false) { const n = Math.max(2, Math.round(L / (o.step ?? 0.36))); for (let i = 1; i < n; i++) bx(R, 0.035, h - 0.225, 0.035, m, 0, 0.15, (L * i) / n); }
  else { bx(R, 0.06, 0.045, L, m, 0, h * 0.5, L / 2); const n = Math.max(1, Math.round(L / 1.6)); for (let i = 1; i < n; i++) bx(R, 0.08, h, 0.08, m, 0, 0, (L * i) / n); }
  return R;
}
/** a simple rail (posts, top and middle rail) for the open foredeck and the roof */
function lowRail(G: O, a: [number, number], b: [number, number], y: number, h = 0.75) { return balustrade(G, a, b, y, { h, balusters: false }); }
/** a solid painted board bulwark: cream boards, a red stripe, an oak cap rail, end posts (a calm flat shape) */
function bulwark(G: O, a: [number, number], b: [number, number], y: number, h = 0.62) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), R = at(G, a[0], y, a[1], Math.atan2(dx, dz));
  bx(R, 0.07, h, L, C.siding(), 0, 0, L / 2); bx(R, 0.085, 0.09, L, K.red(), 0, h - 0.2, L / 2);
  bx(R, 0.16, 0.07, L + 0.1, M.oak(), 0, h, L / 2, 0.01);
  for (const z of [0, L]) bx(R, 0.13, h + 0.05, 0.13, C.white(), 0, 0, z, 0.01);
  return R;
}

// ---------------------------------------------------------------------------------------------------------------
// the hull
// ---------------------------------------------------------------------------------------------------------------
function hullShape(hw: number) {
  const s = new THREE.Shape(), k = hw / HW, tip = BOW + (hw - HW) * 0.9;
  s.moveTo(-hw, STERN - (hw - HW)); s.lineTo(hw, STERN - (hw - HW)); s.lineTo(hw, BOWS); s.quadraticCurveTo(hw, 7.8 * k + (1 - k) * BOWS, 0, tip); s.quadraticCurveTo(-hw, 7.8 * k + (1 - k) * BOWS, -hw, BOWS); s.lineTo(-hw, STERN - (hw - HW));
  return s;
}
/** rake the bow and the stern and pull the sides in a little with depth (the hull is a flat-bottomed river hull) */
function warpHull(g: THREE.BufferGeometry) {
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), d = THREE.MathUtils.clamp(-y / 0.95, 0, 1); let x = P.getX(i), z = P.getZ(i);
    if (z > 3) z = 3 + (z - 3) * (1 - 0.17 * d);
    if (z < -13.6) z = -13.6 + (z + 13.6) * (1 - 0.32 * d);
    x *= 1 - 0.035 * d; P.setXYZ(i, x, y, z); }
  g.computeVertexNormals();
}
function hullBand(G: O, hw: number, top: number, bot: number, mats: THREE.Material | THREE.Material[]) {
  const g = new THREE.ExtrudeGeometry(hullShape(hw), { depth: top - bot, bevelEnabled: false, curveSegments: 30 });
  g.rotateX(Math.PI / 2); g.translate(0, top, 0); warpHull(g); const m = mesh(g, mats); G.add(m); return m;
}
function hull(B: O) {
  hullBand(B, HW, 0, -1.0, [K.deck(), C.hullWhite()]);
  hullBand(B, HW + 0.07, -0.015, -0.2, K.red());                 // the wale (rubbing strake) round the deck edge
  hullBand(B, HW + 0.025, -0.3, -0.345, K.red());                // a red pin stripe
  hullBand(B, HW + 0.02, -0.4, -0.66, M.boot());                 // the boot-top at the waterline
  // a few patched planks (the old girl has been mended): off-white boards proud of the side, one raw unpainted pine
  // plank on the starboard bow and a grey weathered board let into the red wale
  const patch = flatPaint("#e2d2b0", 0.7);
  for (const [s, z, w] of [[1, -9.2, 0.9], [-1, -4.0, 1.1]] as [number, number, number][]) bx(B, 0.03, 0.13, w, patch, s * (HW + 0.005), -0.27, z, 0);
  bx(B, 0.04, 0.16, 1.5, M.honey(), HW + 0.01, -0.29, 1.9, 0.01);
  bx(B, 0.04, 0.15, 1.2, flatPaint("#a99c86", 0.85), HW + 0.075, -0.19, -1.3, 0.01);
  // the waterline stain: rust and river scum soaking up from the water into the paint (soft bands, no flecks)
  const d = 0.3, stain = film("stain", 1024, 64, (c) => { const r = rng(5);
    const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "rgba(128,70,34,0)"); g.addColorStop(0.45, "rgba(128,70,34,0.28)"); g.addColorStop(1, "rgba(104,58,30,0.72)"); c.fillStyle = g; c.fillRect(0, 0, 1024, 64);
    c.filter = "blur(4px)"; for (let i = 0; i < 7; i++) { const x = r() * 1024, w = 60 + r() * 160, h = 20 + r() * 28, gg = c.createLinearGradient(0, 64 - h, 0, 64); gg.addColorStop(0, "rgba(112,56,26,0)"); gg.addColorStop(1, "rgba(112,56,26,0.5)"); c.fillStyle = gg; c.fillRect(x, 64 - h, w, h); } });
  (stain as THREE.MeshStandardMaterial).map!.repeat.set(1 / 6, 1 / d); (stain as THREE.MeshStandardMaterial).map!.offset.set(0, -(1 - d) / d);
  hullBand(B, HW + 0.032, -0.14, -0.14 - d, stain).castShadow = false;
}

// ---------------------------------------------------------------------------------------------------------------
// windows, doors and small fittings
// ---------------------------------------------------------------------------------------------------------------
/** an arched window with a transom (fanlight), white casing, an arched hood mould with a red keystone, a sill and green
 *  louvred shutters; built facing local +z with its sill at y = 0 */
function archWindow(G: O, w = 0.62, h = 1.05, shutters = true) {
  const gl = bx(G, w, h, 0.03, M.glass(), 0, 0, 0);
  void gl;
  const fan = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 16, 0, Math.PI), M.fan()); fan.position.set(0, h + 0.05, 0.016); G.add(fan);
  for (const a of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) { const r = mesh(new THREE.BoxGeometry(0.025, w / 2, 0.02).translate(0, w / 4, 0), C.white()); r.position.set(0, h + 0.05, 0.025); r.rotation.z = a - Math.PI / 2; G.add(r); }
  bx(G, 0.035, h, 0.03, C.white(), 0, 0, 0.03); bx(G, w, 0.035, 0.03, C.white(), 0, h * 0.5, 0.03);
  bx(G, w + 0.04, 0.07, 0.05, C.white(), 0, h - 0.01, 0.035);                    // transom bar
  for (const s of [-1, 1]) bx(G, 0.07, h + 0.06, 0.06, C.white(), s * (w / 2 + 0.035), 0, 0.03);
  bx(G, w + 0.26, 0.06, 0.12, C.white(), 0, -0.06, 0.05);                         // sill
  const ring = new THREE.Shape(); ring.absarc(0, 0, w / 2 + 0.11, 0, Math.PI, false); ring.lineTo(-w / 2 - 0.01, 0); ring.absarc(0, 0, w / 2 + 0.01, Math.PI, 0, true); ring.lineTo(w / 2 + 0.11, 0);
  const hm = mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.07, bevelEnabled: false, curveSegments: 14 }), C.white()); hm.position.set(0, h + 0.05, 0.0); G.add(hm);
  bx(G, 0.1, 0.15, 0.09, K.red(), 0, h + 0.05 + w / 2 + 0.02, 0.03);              // keystone
  if (shutters) for (const s of [-1, 1]) { const sw = w * 0.5; const sh = bx(G, sw, h + 0.05, 0.035, M.shutter(), s * (w / 2 + 0.08 + sw / 2), 0, 0.02); void sh; }
}
/** a panelled door with an arched fanlight above, facing local +z, threshold at y = 0 */
function archDoor(G: O, w = 0.9, h = 1.75, m: THREE.Material = M.oak(), double = false, arch = true) {
  bx(G, w, h, 0.05, m, 0, 0, 0);
  const n = double ? 2 : 1;
  for (let i = 0; i < n; i++) { const cx = n === 1 ? 0 : (i - 0.5) * (w / 2), pw = w / n - 0.2;
    for (const [y0, ph] of [[0.12, h * 0.38], [h * 0.56, h * 0.34]]) { bx(G, pw, ph, 0.03, M.oakDk(), cx, y0, 0.03); bx(G, pw - 0.1, ph - 0.1, 0.03, m, cx, y0 + 0.05, 0.045); }
    const kn = mesh(new THREE.SphereGeometry(0.035, 10, 8), K.brass()); kn.position.set(cx + (n === 1 ? w * 0.36 : (i ? -1 : 1) * (w / 4 - 0.08)), h * 0.48, 0.07); G.add(kn); }
  if (double) bx(G, 0.03, h, 0.03, M.oakDk(), 0, 0, 0.05);
  if (!arch) { // a flat transom light with two bars and a cap
    bx(G, w, 0.24, 0.03, M.glass(), 0, h + 0.07, 0); for (const x of [-w / 6, w / 6]) bx(G, 0.03, 0.24, 0.03, C.white(), x, h + 0.07, 0.02);
    bx(G, w + 0.08, 0.07, 0.06, C.white(), 0, h, 0.03); bx(G, w + 0.22, 0.07, 0.1, C.white(), 0, h + 0.31, 0.04);
    for (const s of [-1, 1]) bx(G, 0.08, h + 0.31, 0.07, C.white(), s * (w / 2 + 0.04), 0, 0.03);
    return; }
  const fan = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 18, 0, Math.PI), M.fan()); fan.position.set(0, h + 0.07, 0.01); G.add(fan);
  for (const a of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) { const r = mesh(new THREE.BoxGeometry(0.025, w / 2, 0.02).translate(0, w / 4, 0), C.white()); r.position.set(0, h + 0.07, 0.02); r.rotation.z = a - Math.PI / 2; G.add(r); }
  bx(G, w + 0.08, 0.07, 0.06, C.white(), 0, h, 0.03);
  for (const s of [-1, 1]) bx(G, 0.08, h + 0.07, 0.07, C.white(), s * (w / 2 + 0.04), 0, 0.03);
  const ring = new THREE.Shape(); ring.absarc(0, 0, w / 2 + 0.12, 0, Math.PI, false); ring.lineTo(-w / 2, 0); ring.absarc(0, 0, w / 2, Math.PI, 0, true); ring.lineTo(w / 2 + 0.12, 0);
  const hm = mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.07, bevelEnabled: false, curveSegments: 14 }), C.white()); hm.position.set(0, h + 0.07, 0); G.add(hm);
  bx(G, 0.11, 0.16, 0.09, K.red(), 0, h + 0.07 + w / 2 + 0.03, 0.03);
}
/** a green freight door, battened, with a white Z brace and an iron strap hinge pair, facing +z */
function freightDoor(G: O, w = 1.4, h = 2.0) {
  bx(G, w, h, 0.05, K.green(), 0, 0, 0);
  for (const s of [-1, 1]) bx(G, 0.09, h + 0.06, 0.07, C.white(), s * (w / 2 + 0.045), 0, 0.01);
  bx(G, w + 0.18, 0.09, 0.07, C.white(), 0, h, 0.01);
  for (const y of [0.18, h - 0.28]) bx(G, w - 0.08, 0.1, 0.03, C.white(), 0, y, 0.035);
  const d = Math.hypot(w - 0.2, h - 0.6), br = mesh(new THREE.BoxGeometry(0.1, d, 0.03), C.white()); br.position.set(0, h / 2 - 0.05, 0.035); br.rotation.z = Math.atan2(w - 0.2, h - 0.6); G.add(br);
  for (const y of [0.32, h - 0.42]) bx(G, 0.5, 0.05, 0.02, K.ironDk(), -w / 2 + 0.25, y, 0.06);
  bx(G, 0.05, 0.22, 0.04, K.ironDk(), w / 2 - 0.12, h * 0.45, 0.06);
}
/** a ring buoy: four quarters, white and red, hanging from a peg; faces +z */
function lifeRing(G: O, x: number, y: number, z: number, ry = 0) {
  const R = at(G, x, y, z, ry);
  for (let k = 0; k < 4; k++) { const q = mesh(new THREE.TorusGeometry(0.27, 0.075, 10, 12, Math.PI / 2), k % 2 ? K.red() : C.white()); q.rotation.z = (k * Math.PI) / 2 + Math.PI / 4; R.add(q); }
  bx(R, 0.06, 0.06, 0.12, M.oakDk(), 0, 0.27, -0.06);
  return R;
}
/** a lantern: brass base and cap, a warm glowing glass, four guard wires and a bail; base at y = 0 */
function lantern(G: O, x: number, y: number, z: number, glow: THREE.Material = M.lampWarm(), s = 1) {
  const L = at(G, x, y, z); L.scale.setScalar(s);
  lathe(L, [[0.08, 0], [0.09, 0.03], [0.07, 0.06], [0, 0.065]], K.brass(), 16);
  lathe(L, [[0.055, 0.06], [0.07, 0.12], [0.07, 0.2], [0.05, 0.27], [0, 0.27]], glow, 16);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; bx(L, 0.012, 0.22, 0.012, K.ironDk(), Math.cos(a) * 0.085, 0.055, Math.sin(a) * 0.085); }
  lathe(L, [[0.09, 0.27], [0.09, 0.29], [0.05, 0.35], [0.025, 0.4], [0.03, 0.42], [0, 0.43]], K.ironDk(), 16);
  const b = mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 16, Math.PI), K.ironDk()); b.position.y = 0.42; L.add(b);
  return L;
}
/** a deck chair: slatted seat and back, arms, painted; base at y = 0, facing +z */
function chair(G: O, x: number, y: number, z: number, ry: number, m: THREE.Material) {
  const C = at(G, x, y, z, ry);
  for (const sx of [-1, 1]) { bx(C, 0.045, 0.44, 0.045, m, sx * 0.24, 0, 0.2); bx(C, 0.045, 0.95, 0.045, m, sx * 0.24, 0, -0.2); bx(C, 0.05, 0.04, 0.5, m, sx * 0.26, 0.64, 0.0); bx(C, 0.04, 0.2, 0.04, m, sx * 0.26, 0.44, 0.2); }
  for (let i = 0; i < 4; i++) bx(C, 0.5, 0.03, 0.09, m, 0, 0.42, -0.17 + i * 0.115);
  const bk = at(C, 0, 0.5, -0.21); bk.rotation.x = -0.18;
  for (let i = 0; i < 3; i++) bx(bk, 0.46, 0.09, 0.03, m, 0, 0.1 + i * 0.13, 0);
  bx(C, 0.5, 0.04, 0.04, m, 0, 0.12, 0.2); bx(C, 0.04, 0.04, 0.4, m, 0, 0.12, 0);
  return C;
}
/** a cotton bale: burlap with four iron ties round it (bands); base at y = 0, long along z */
function bale(G: O, x: number, y: number, z: number, ry = 0) {
  const b = at(G, x, y, z, ry), m = mesh(roundedBox(0.74, 0.62, 1.2, 0.1), M.burlap()); m.position.y = 0.31; b.add(m);
  for (const k of [-0.42, -0.14, 0.14, 0.42]) bx(b, 0.765, 0.645, 0.035, K.iron(), 0, -0.012, k);
  return b;
}
/** a grain sack: a plump pillow with a red stripe and a tied ear; base at y = 0, long along z */
function sack(G: O, x: number, y: number, z: number, ry = 0, rz = 0) {
  const s = at(G, x, y, z, ry); s.rotation.z = rz;
  const m = mesh(roundedBox(0.5, 0.27, 0.8, 0.12), M.sacking()); m.position.y = 0.135; m.scale.set(1, 1, 1); s.add(m);
  bx(s, 0.505, 0.275, 0.08, K.red(), 0, -0.002, 0.12);
  lathe(s, [[0.06, 0], [0.04, 0.04], [0.05, 0.09], [0.0, 0.1]], M.sacking(), 10, 0, 0.13, 0.4).rotation.x = Math.PI / 2;
  return s;
}
/** horn cleat on a block; along z */
function cleat(G: O, x: number, y: number, z: number, ry = 0) {
  const C = at(G, x, y, z, ry); bx(C, 0.1, 0.06, 0.14, K.ironDk(), 0, 0, 0);
  const h = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 10), K.ironDk()); h.rotation.x = Math.PI / 2; h.position.y = 0.1; C.add(h);
  return C;
}
/** a pair of mooring bitts: two stout posts on a base with a cross bar */
function bitts(G: O, x: number, z: number, ry = 0) {
  const B = at(G, x, 0, z, ry);
  bx(B, 0.85, 0.06, 0.34, M.oakDk(), 0, 0, 0);
  for (const s of [-1, 1]) { const p = mesh(roundedBox(0.2, 0.58, 0.2, 0.04), M.oak()); p.position.set(s * 0.26, 0.35, 0); B.add(p); bx(B, 0.24, 0.06, 0.24, K.ironDk(), s * 0.26, 0.6, 0); }
  bx(B, 0.62, 0.08, 0.08, M.oakDk(), 0, 0.38, 0);
  return B;
}

// ---------------------------------------------------------------------------------------------------------------
// a flag (the kit cloth's wave, without the photo weave): corners in the local XY plane, painted drawing, wind in update
// ---------------------------------------------------------------------------------------------------------------
type Flag = THREE.Mesh & { tick: (t: number) => void };
type Draw = (g: CanvasRenderingContext2D, W: number, H: number) => void;
function flag(o: { corners: [number, number][]; draw: Draw; back?: Draw; px: [number, number]; belly?: number; wind?: number; cutout?: boolean }): Flag {
  const [A, Bc, C, D] = o.corners, nu = 24, nv = 10, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv;
    const x0 = A[0] + (Bc[0] - A[0]) * u, y0 = A[1] + (Bc[1] - A[1]) * u, x1 = D[0] + (C[0] - D[0]) * u, y1 = D[1] + (C[1] - D[1]) * u;
    pos.push(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, 0); uv.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const tex = (d: Draw, flip: boolean) => { const cv = document.createElement("canvas"); cv.width = o.px[0]; cv.height = o.px[1]; d(cv.getContext("2d")!, o.px[0], o.px[1]);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (flip) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; } return t; };
  const U = { uT: { value: 0 }, uBe: { value: o.belly ?? 0.15 }, uWi: { value: o.wind ?? 0.8 } };
  const mat = new THREE.MeshStandardMaterial({ map: tex(o.draw, false), roughness: 0.9, side: o.back ? THREE.FrontSide : THREE.DoubleSide, shadowSide: THREE.DoubleSide, alphaTest: o.cutout ? 0.5 : 0 });
  const wave = (sh: THREE.WebGLProgramParametersWithUniforms) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = "uniform float uT, uBe, uWi;\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        float su = uv.x, sv = uv.y;
        float ph = uT * 7.0 - su * 9.0 + sv * 1.5;
        float zz = (uBe * sin(PI * sv) * 0.4 + uWi * 0.12 * sin(ph)) * su;
        float dzu = uWi * 0.12 * (sin(ph) - 9.0 * su * cos(ph));
        objectNormal = normalize(vec3(-dzu * 0.6, 0.0, 1.0));`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed.z += zz; transformed.y -= 0.05 * su * su * (1.0 + 0.3 * sin(uT * 2.1));"); };
  mat.onBeforeCompile = wave; mat.customProgramCacheKey = () => "wrenflag";
  const m = new THREE.Mesh(geo, mat) as unknown as Flag; m.castShadow = true; m.receiveShadow = true; m.userData.noMerge = true; m.userData.noInk = true;
  if (o.back) { const bm = new THREE.MeshStandardMaterial({ map: tex(o.back, true), roughness: 0.9, side: THREE.BackSide, alphaTest: o.cutout ? 0.5 : 0 }); bm.onBeforeCompile = wave; bm.customProgramCacheKey = () => "wrenflag";
    const b = new THREE.Mesh(geo, bm); b.castShadow = false; b.receiveShadow = true; b.userData.noInk = true; m.add(b); }
  m.tick = (t) => { U.uT.value = t; };
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// merge the static meshes per material (one draw call each); groups marked userData.noMerge keep their own meshes
// ---------------------------------------------------------------------------------------------------------------
function flatten(root: O) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map<string, { m: THREE.Material; cast: boolean; recv: boolean; g: THREE.BufferGeometry[] }>(), dead: THREE.Mesh[] = [];
  const walk = (o: O) => {
    if (o !== root && o.userData.noMerge) return;
    const me = o as THREE.Mesh;
    if (me.isMesh && !(me as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(me.material) && !me.userData.noInk && me.geometry.attributes.position) {
      let g = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      const T = new THREE.Matrix4().multiplyMatrices(inv, me.matrixWorld); g.applyMatrix4(T); g.clearGroups(); g.morphAttributes = {};
      if (T.determinant() < 0) for (const k of ["position", "normal", "uv"]) { const a = g.attributes[k] as THREE.BufferAttribute, n = a.itemSize;
        for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c++) { const t = a.array[(i + 1) * n + c]; (a.array as Float32Array)[(i + 1) * n + c] = a.array[(i + 2) * n + c]; (a.array as Float32Array)[(i + 2) * n + c] = t; } }
      const mt = me.material as THREE.Material, key = mt.uuid + (me.castShadow ? "c" : "") + (me.receiveShadow ? "r" : "");
      let b = buckets.get(key); if (!b) { b = { m: mt, cast: me.castShadow, recv: me.receiveShadow, g: [] }; buckets.set(key, b); } b.g.push(g); dead.push(me);
    }
    for (const c of [...o.children]) walk(c);
  };
  walk(root);
  for (const me of dead) { const kids = me.children.filter((c) => !(c as THREE.Mesh).isMesh); for (const k of kids) { me.parent?.add(k); } me.removeFromParent(); }
  for (const b of buckets.values()) { const m = new THREE.Mesh(mergeGeometries(b.g, false), b.m); m.castShadow = b.cast; m.receiveShadow = b.recv; root.add(m); }
}

// ---------------------------------------------------------------------------------------------------------------
// the parts
// ---------------------------------------------------------------------------------------------------------------
/** the open foredeck: boiler, twin stack, coal, cargo, the stage and its derrick, capstan, bitts, jackstaff, rails */
function foredeck(B: O, ropes: Ropes, o: { fireLight?: boolean }) {
  const bo = boiler2({ stack: STK, light: o.fireLight !== false, plug: true }); bo.position.set(BX, 0, BZ); B.add(bo);
  // the fusible plug (the story's payoff) gets a red tie ribbon and a hanging tag so it reads in the foredeck shots
  { const px = BX + BOILER_PLUG.x, py = BOILER_PLUG.y, pz = BZ + 0.2;
    const rb = mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 20), K.red()); rb.position.set(px, py, pz); B.add(rb);
    for (const s of [-1, 1]) { const t = bx(B, 0.035, 0.2, 0.012, K.red(), px + s * 0.035, py - 0.22, pz + 0.01); t.rotation.z = s * 0.25; }
    const tag = at(B, px + 0.02, py - 0.27, pz + 0.03, 0); tag.rotation.z = 0.12;
    bx(tag, 0.34, 0.15, 0.012, flatPaint("#f6ecd2", 0.8), 0, -0.15, 0, 0.004);
    decal(tag, once("plugTag", () => canvasTex(512, 224, (c) => { c.fillStyle = "#b8321f"; c.font = "bold 92px Georgia, serif"; c.textAlign = "center"; c.fillText("FUSIBLE", 256, 100); c.fillText("PLUG", 256, 200); }) as unknown as THREE.Material) as unknown as THREE.Texture, 0.3, 0.13, 0, -0.075, 0.008); }
  // the twin stack on its own uptake, joined to the boiler's smokebox by a breeching
  bx(B, 0.82, 2.12, 0.9, K.ironDk(), -1.0, 0, SZ, 0.03);
  bx(B, 1.2, 0.55, 0.7, K.ironDk(), -0.42, 1.5, SZ, 0.03);
  bx(B, 0.86, 0.06, 0.94, K.brass(), -1.0, 2.06, SZ, 0.01);
  { const d = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 28), K.iron()); d.rotation.x = Math.PI / 2; d.position.set(-1.0, 0.75, SZ + 0.47); B.add(d);
    bx(B, 0.16, 0.04, 0.03, K.brass(), -1.0, 0.73, SZ + 0.5, 0.005); }
  stack(B, -1.0, 2.12, SZ, STK);
  // coal bunker on the port side, the shovel stuck in the heap, a second pail
  const cb = coalBunker(9); cb.position.set(-2.35, 0, 1.0); B.add(cb);
  const sh = shovel2(); sh.position.set(-2.05, 0.42, 1.05); sh.rotation.set(-0.55, 0.5, 0.15); B.add(sh);
  // crates and barrels on the starboard side
  const c1 = crate2(0.72); c1.position.set(2.75, 0, 0.55); c1.rotation.y = -0.25; B.add(c1);
  const c2 = crate2(0.58); c2.position.set(2.78, 0.72, 0.58); c2.rotation.y = 0.05; B.add(c2);
  const b1 = barrel2(); b1.position.set(3.0, 0, 1.6); B.add(b1);
  const b2 = barrel2("#a8703c"); b2.position.set(2.3, 0, 1.75); b2.rotation.y = 1.2; B.add(b2);
  // the engineer's long-spouted oil can on the hearth
  { const C = at(B, BX + 1.12, 0.02, BZ + 0.5, -0.6); lathe(C, [[0.0, 0], [0.11, 0], [0.11, 0.06], [0.06, 0.16], [0.025, 0.2], [0, 0.21]], K.brass(), 20);
    rod(C, [0.03, 0.08, 0], [0.32, 0.3, 0], 0.01, K.brassDk(), 6); const hd = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), K.ironDk()); hd.position.set(-0.08, 0.12, 0); hd.rotation.z = Math.PI / 2; C.add(hd); }
  // rails round the bow and along the foredeck sides (a gap on the port bow where the stage swings out)
  const bow: [number, number][] = []; for (let k = 0; k <= 10; k++) { const t = k / 10, a = Math.PI * (1 - t); bow.push([Math.cos(a) * (HW - 0.12), BOWS + Math.sin(a) * 3.9]); }
  for (let k = 0; k < 10; k++) { if (k === 3) continue; lowRail(B, bow[k], bow[k + 1], 0); }
  bulwark(B, [-(HW - 0.12), -1.9], [-(HW - 0.12), BOWS], 0); bulwark(B, [HW - 0.12, -1.9], [HW - 0.12, BOWS], 0);
  // bitts, cleats, capstan
  bitts(B, 2.95, 6.15, 0.5); bitts(B, -2.95, 3.7, -0.2);
  for (const s of [-1, 1]) for (const z of [-0.6, -7.2, -13.9]) cleat(B, s * (HW - 0.22), 0, z);
  const cap = at(B, 0.6, 0, 6.6);
  lathe(cap, [[0.34, 0], [0.34, 0.08], [0.25, 0.12], [0.21, 0.2], [0.19, 0.48], [0.24, 0.56], [0.33, 0.6], [0.33, 0.7], [0.2, 0.76], [0, 0.78]], K.ironDk(), 24);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; const w = bx(cap, 0.05, 0.34, 0.07, K.iron(), Math.cos(a) * 0.21, 0.16, Math.sin(a) * 0.21); w.rotation.y = -a; }
  lathe(cap, [[0.2, 0.76], [0.2, 0.8], [0.1, 0.84], [0, 0.85]], K.brass(), 20);
  { const bar = bx(cap, 1.5, 0.07, 0.07, M.oak(), 0.0, 0.64, 0.0); bar.rotation.y = 0.5; }
  // jackstaff at the stem: white, a gilt ball; the name pennant streams aft from it
  cyl(B, 0.06, 0.035, 4.6, C.white(), 0, 0, 8.05, 12);
  bx(B, 0.2, 0.18, 0.2, M.oakDk(), 0, 0, 8.05, 0.02);
  { const b = mesh(new THREE.SphereGeometry(0.09, 16, 12), M.gilt()); b.position.set(0, 4.66, 8.05); B.add(b); }
  // the derrick (stage mast) and the stage on its boom
  const mx = -0.75, mz = 5.25, mh = 7.4;
  cyl(B, 0.13, 0.085, mh, C.white(), mx, 0, mz, 14);
  bx(B, 0.4, 0.14, 0.4, M.oakDk(), mx, 0, mz, 0.02);
  for (const y of [1.0, 3.2, 5.6]) cyl(B, 0.125 - y * 0.006, 0.125 - y * 0.006, 0.1, K.red(), mx, y, mz, 14);
  { const b = mesh(new THREE.SphereGeometry(0.12, 16, 12), M.gilt()); b.position.set(mx, mh + 0.08, mz); B.add(b); }
  const S = G0(); S.applyMatrix4(stageMatrix()); B.add(S);
  bx(S, STAGE.W, 0.08, STAGE.L, K.deck(), 0, 0, STAGE.L / 2);
  for (const s of [-1, 1]) bx(S, 0.08, 0.24, STAGE.L, C.white(), s * (STAGE.W / 2 + 0.04), -0.14, STAGE.L / 2);
  for (let i = 1; i < 13; i++) bx(S, STAGE.W - 0.1, 0.03, 0.05, M.oakDk(), 0, 0.08, (i * STAGE.L) / 13);
  bx(S, STAGE.W + 0.2, 0.12, 0.16, K.red(), 0, -0.04, STAGE.L);
  for (let i = 0; i <= 4; i++) { const z = 0.4 + (i * (STAGE.L - 0.6)) / 4; bx(S, 0.06, 0.85, 0.06, C.white(), -(STAGE.W / 2 + 0.04), 0.08, z); }
  bx(S, 0.07, 0.06, STAGE.L - 0.5, C.white(), -(STAGE.W / 2 + 0.04), 0.88, 0.25 + (STAGE.L - 0.5) / 2);
  const tipA = stagePt(STAGE.L - 0.3, -STAGE.W / 2, 0.05), tipB = stagePt(STAGE.L - 0.3, STAGE.W / 2, 0.05), mid = stagePt(STAGE.L * 0.8, 0, 0);
  const boomFoot: V3 = [mx, 2.6, mz], boomTip: V3 = [mid.x - 0.25, mid.y + 2.6, mid.z];
  rod(B, boomFoot, boomTip, 0.07, M.oak(), 10);
  rod(B, [boomTip[0], boomTip[1] - 0.05, boomTip[2]], [boomTip[0], boomTip[1] + 0.05, boomTip[2]], 0.1, K.ironDk(), 12);
  bx(B, 0.26, 0.2, 0.26, K.ironDk(), mx, 2.5, mz, 0.02);
  const bt = v3(boomTip), blk = mesh(roundedBox(0.14, 0.26, 0.1, 0.04), M.oakDk()); blk.position.set(bt.x, bt.y - 0.25, bt.z); B.add(blk);
  ropes.rope(v3([mx, mh - 0.1, mz]), bt, { sag: 0.04, r: 0.02 });
  ropes.rope(v3([bt.x, bt.y - 0.38, bt.z]), tipA, { sag: 0.0, r: 0.02 }); ropes.rope(v3([bt.x, bt.y - 0.38, bt.z]), tipB, { sag: 0.0, r: 0.02 });
  ropes.rope(v3([bt.x, bt.y - 0.38, bt.z]), v3([mx + 0.15, 1.1, mz + 0.1]), { sag: 0.05, r: 0.018 });
  ropes.coil([0.0, 0, 5.6], 0.34, 5, 0.022);
  ropes.coil([2.05, 0, 5.55], 0.3, 5, 0.02);
  // the engineer's lunch pail (tin, a lid and a wire bail) and a TOOLS chest, both off the engineer's spot
  { const Lp = at(B, -1.95, 0, 4.0, 0.4); lathe(Lp, [[0, 0], [0.15, 0], [0.16, 0.22], [0.165, 0.24], [0, 0.24]], K.lead(), 24);
    lathe(Lp, [[0, 0.24], [0.17, 0.24], [0.17, 0.27], [0.1, 0.3], [0.05, 0.34], [0, 0.34]], K.iron(), 24);
    const bl = mesh(new THREE.TorusGeometry(0.16, 0.01, 6, 20, Math.PI), K.ironDk()); bl.position.y = 0.24; bl.rotation.z = 0.5; Lp.add(bl);
    bx(Lp, 0.36, 0.035, 0.08, K.red(), 0, 0.1, 0.15).rotation.y = 0.0; }
  { const T = at(B, 2.95, 0, -0.45, 0.2), s = 0.62; bx(T, 0.95, s, s, K.pine("#c99a5c"), 0, 0, 0, 0.015);
    for (const y of [0.04, s - 0.1]) { bx(T, 0.97, 0.07, s + 0.02, M.oakDk(), 0, y, 0, 0.01); }
    bx(T, 0.99, 0.06, s + 0.04, K.navy(), 0, s, 0, 0.01);
    const tt = once("toolsTex", () => canvasTex(512, 160, (c) => { c.fillStyle = "#2a2a3a"; c.font = "bold 120px Georgia, serif"; c.textAlign = "center"; c.fillText("TOOLS", 256, 128); }) as unknown as THREE.Material) as unknown as THREE.Texture;
    decal(T, tt, 0.7, 0.22, 0, s / 2 + 0.02, s / 2 + 0.012); decal(T, tt, 0.52, 0.16, 0.49, s / 2 + 0.02, 0, Math.PI / 2); }
  // two lanterns hanging under the boiler deck's front edge, a ring buoy on the front stanchions
  for (const s of [-1, 1]) { rod(B, [s * 2.95, BD, DZ0 - 0.15], [s * 2.95, BD - 0.35, DZ0 - 0.15], 0.012, K.ironDk(), 6); lantern(B, s * 2.95, BD - 0.78, DZ0 - 0.15); }
  // fire-bucket rack on the deckhouse front, starboard: a red board lettered FIRE, an oak rail, four red buckets
  { const R = at(B, 1.95, 0, -3.36);
    bx(R, 1.3, 0.26, 0.04, K.red(), 0, 1.78, 0);
    decal(R, canvasTex(512, 96, (c) => { c.fillStyle = "#f6efe0"; c.font = "bold 74px Georgia, serif"; c.textAlign = "center"; c.fillText("FIRE", 256, 74); }), 1.0, 0.19, 0, 1.91, 0.025);
    bx(R, 1.3, 0.07, 0.12, M.oak(), 0, 1.5, 0.05);
    for (let i = 0; i < 4; i++) { const x = -0.48 + i * 0.32; const bk = lathe(R, [[0.0, 0], [0.09, 0], [0.12, 0.26], [0.125, 0.28], [0.11, 0.28], [0, 0.27]], M.bucket(), 16, x, 1.13, 0.15); void bk;
      const bd = mesh(new THREE.CylinderGeometry(0.124, 0.118, 0.035, 16, 1, true), C.white()); bd.position.set(x, 1.33, 0.15); R.add(bd);
      bx(R, 0.05, 0.05, 0.16, M.oakDk(), x, 1.42, 0.06); } }
}

/** the main deck under the boiler deck: deckhouse, stanchions, cargo on the guards, the two engines (static parts) */
function mainDeck(B: O, ropes: Ropes) {
  const z0 = -3.4, z1 = -10.2, hx = 2.3;
  bx(B, 2 * hx, BD, z0 - z1, C.siding(), 0, 0, (z0 + z1) / 2, 0.03);
  bx(B, 2 * hx + 0.08, 0.14, z0 - z1 + 0.08, K.red(), 0, 0, (z0 + z1) / 2, 0.01);
  for (const s of [-1, 1]) {
    const W = at(B, s * (hx + 0.005), 0.14, -5.6, s * Math.PI / 2); freightDoor(W, 1.5, 1.95);
    for (const z of [-7.6, -9.1]) { const w = at(B, s * (hx + 0.005), 1.0, z, s * Math.PI / 2); archWindow(w, 0.5, 0.75, false); }
  }
  { const D = at(B, -1.85, 0.14, z0 + 0.005); archDoor(D, 0.8, 1.65, K.green()); }
  { const D = at(B, 0.5, 0.14, z1 - 0.005, Math.PI); archDoor(D, 1.1, 1.75, K.green(), true, false); }
  aoBox(B, hx, z0, z1, BD, 0.55);
  // soot from the stacks streaked down the deckhouse front
  filmPlane(B, sootMat(), 2.6, 1.1, -0.4, BD - 0.55, z0 + 0.02, 0);
  // the open aft deck: a cordwood pile in a plank bin (long split logs lengthwise, two iron bands over them), a
  // coiled hawser, a washtub hung on the deckhouse's aft wall, a mop
  { const P = at(B, -0.75, 0, -12.0), Lg = 1.9, r = rng(9);
    const split = new THREE.Shape(); split.moveTo(-0.13, 0); split.lineTo(0.13, 0); split.lineTo(0.1, 0.12); split.quadraticCurveTo(0, 0.2, -0.1, 0.12); split.lineTo(-0.13, 0);
    const sg = new THREE.ExtrudeGeometry(split, { depth: Lg, bevelEnabled: false, curveSegments: 5 }); sg.translate(0, 0, -Lg / 2);
    const bark = [K.oak("#7a5232"), K.oak("#8e6238"), K.oak("#6a4428")];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) { const lg = mesh(sg, bark[(i + row) % 3]); lg.position.set(-0.65 + row * 0.13 + i * 0.26, row * 0.17, (r() - 0.5) * 0.12); lg.rotation.z = (r() - 0.5) * 0.3; P.add(lg); }
    for (const z of [-Lg / 2 - 0.05, Lg / 2 + 0.05]) { bx(P, 1.75, 0.62, 0.08, K.board("#9a6a3c"), 0.0, 0, z, 0.01); bx(P, 1.8, 0.08, 0.1, M.oakDk(), 0, 0.62, z, 0.01); }
    for (const z of [-0.45, 0.45]) { const bnd = mesh(new THREE.TorusGeometry(0.82, 0.03, 6, 24, Math.PI), K.ironDk()); bnd.scale.set(1, 0.62, 1); bnd.position.set(0.0, 0.05, z); P.add(bnd); } }
  ropes.coil([1.55, 0, -11.6], 0.46, 6, 0.042);
  { const T = at(B, -1.35, 1.05, z1 - 0.06, Math.PI); bx(T, 0.06, 0.06, 0.1, M.oakDk(), 0, 0.42, 0.0);
    const tub = lathe(T, [[0, 0], [0.32, 0], [0.4, 0.3], [0.42, 0.32], [0.38, 0.31], [0, 0.29]], flatPaint("#aeb8c2", 0.5), 28); tub.scale.set(1, 0.6, 1); tub.rotation.x = -Math.PI / 2; tub.position.set(0, 0, 0.05);
    for (const y of [0.1, 0.2]) { const b = mesh(new THREE.CylinderGeometry(0.33 + y * 0.27, 0.33 + y * 0.27, 0.025, 28, 1, true), K.iron()); b.rotation.x = Math.PI / 2; b.position.set(0, 0, 0.05 + y); T.add(b); } }
  { const Mp = at(B, 1.95, 0, z1 - 0.12, Math.PI); const st = rod(Mp, [0, 0.1, 0], [0.05, 1.7, -0.25], 0.025, M.honey(), 6); void st; lathe(Mp, [[0, 0], [0.16, 0.0], [0.12, 0.22], [0.03, 0.3], [0, 0.3]], M.burlap(), 10, 0, 0, 0); }
  // stanchions with brackets carrying the boiler deck, front pair at x ±2.2
  for (const s of [-1, 1]) {
    for (const z of STA) { post(B, s * PX, 0, z, BD); sideBrackets(B, s * PX, BD, z); }
    post(B, s * 2.2, 0, -2.3, BD); frontBrackets(B, s * 2.2, BD, -2.3);
    bracket(B, s * PX, BD, -2.3, s > 0 ? Math.PI : 0);
  }
  // cargo on the guards (starboard: cotton, barrels, sacks; port: crates, sacks, cotton)
  const r = rng(31);
  bale(B, 3.05, 0, -4.35, 0.03); bale(B, 3.0, 0, -5.65, -0.04); bale(B, 3.02, 0.62, -5.0, 0.08); bale(B, 2.95, 0, -7.0, 0.05);
  for (const [x, z, c] of [[3.25, -7.9, "#c08440"], [2.7, -8.05, "#a8703c"]] as [number, number, string][]) { const b = barrel2(c); b.position.set(x, 0, z); b.rotation.y = r() * 6; B.add(b); }
  const c1 = crate2(0.7); c1.position.set(-3.0, 0, -4.1); c1.rotation.y = 0.15; B.add(c1);
  const c2 = crate2(0.7); c2.position.set(-3.05, 0, -4.9); c2.rotation.y = -0.1; B.add(c2);
  const c3 = crate2(0.6); c3.position.set(-3.0, 0.7, -4.5); c3.rotation.y = 0.3; B.add(c3);
  sack(B, -3.0, 0, -5.9, 0.05); sack(B, -2.95, 0, -6.75, -0.08); sack(B, -3.0, 0.27, -6.3, 0.12); sack(B, -2.55, 0, -7.45, 1.45);
  bale(B, -3.0, 0, -7.85, -0.05);
  sack(B, 2.9, 0, -3.15, 1.5); sack(B, 3.0, 0.27, -3.2, 1.62);
  // the engines: a timber bed, the cylinder with brass bands, the steam chest, steam and exhaust pipes, the guides
  for (const s of [-1, 1]) {
    const x = s * EX;
    bx(B, 0.62, 0.3, 2.4, M.oakDk(), x, 0, -9.6, 0.02);
    const cy = mesh(new THREE.CylinderGeometry(0.27, 0.27, 1.5, 28), K.iron()); cy.rotation.x = Math.PI / 2; cy.position.set(x, CHY, -9.35); B.add(cy);
    for (const z of [-8.6, -10.1]) { const h = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.08, 28), K.ironDk()); h.rotation.x = Math.PI / 2; h.position.set(x, CHY, z); B.add(h); }
    for (const z of [-9.0, -9.7]) { const b = mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.07, 28), K.brass()); b.rotation.x = Math.PI / 2; b.position.set(x, CHY, z); B.add(b); }
    bx(B, 0.3, 0.26, 1.1, K.ironDk(), x, CHY + 0.22, -9.35, 0.02);
    cyl(B, 0.06, 0.06, BD - CHY - 0.48, K.ironDk(), x - s * 0.05, CHY + 0.48, -9.0, 10);
    rod(B, [x, CHY + 0.4, -9.8], [x - s * 0.35, BD, -10.2], 0.05, K.iron());
    bx(B, 0.5, 0.1, 2.3, M.oakDk(), x, 0.3, -11.2, 0.01);
    for (const yy of [CHY - 0.16, CHY + 0.12]) bx(B, 0.06, 0.05, 2.2, K.iron(), x, yy, -11.25, 0.005);
    bx(B, 0.24, 0.55, 0.14, K.ironDk(), x, 0.3, -12.35, 0.01);
  }
}

/** the boiler deck: slab, fascia, gingerbread, the saloon cabin with arched windows, the promenade rail, chairs */
function boilerDeck(B: O) {
  const zc = (DZ0 + DZ1) / 2, L = DZ0 - DZ1;
  bx(B, 2 * DW, BDT - BD, L, K.deck(), 0, BD, zc, 0.01);
  for (const s of [-1, 1]) { bx(B, 0.06, 0.34, L, C.white(), s * (DW + 0.02), BD - 0.16, zc); bx(B, 0.03, 0.07, L, K.red(), s * (DW + 0.06), BD - 0.06, zc); valance(B, [s * (DW + 0.02), DZ1], [s * (DW + 0.02), DZ0], BD - 0.16); }
  for (const z of [DZ0 + 0.02, DZ1 - 0.02]) { const f = z > -5 ? 1 : -1; bx(B, 2 * DW + 0.1, 0.34, 0.06, C.white(), 0, BD - 0.16, z); bx(B, 2 * DW + 0.1, 0.07, 0.03, K.red(), 0, BD - 0.06, z + f * 0.04); valance(B, [-DW, z], [DW, z], BD - 0.16); }
  // the saloon
  const cz0 = -4.0, cz1 = -9.9, cx = 2.9, ch = HD - BDT;
  bx(B, 2 * cx, ch, cz0 - cz1, C.siding(), 0, BDT, (cz0 + cz1) / 2, 0.03);
  bx(B, 2 * cx + 0.1, 0.1, cz0 - cz1 + 0.1, C.white(), 0, HD - 0.1, (cz0 + cz1) / 2, 0.01);
  bx(B, 2 * cx + 0.12, 0.05, cz0 - cz1 + 0.12, K.red(), 0, HD - 0.15, (cz0 + cz1) / 2, 0.005);
  bx(B, 2 * cx + 0.06, 0.12, cz0 - cz1 + 0.06, M.oakDk(), 0, BDT, (cz0 + cz1) / 2, 0.005);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = cz0 - 0.75 - i * 1.45, w = at(B, s * (cx + 0.005), BDT + 0.38, z, s * Math.PI / 2); archWindow(w, 0.62, 0.95); }
  { const D = at(B, 0, BDT, cz0 + 0.005); archDoor(D, 1.15, 1.58, M.oak(), true, false); }
  for (const x of [-1.85, 1.85]) { const w = at(B, x, BDT + 0.38, cz0 + 0.005); archWindow(w, 0.62, 0.95); }
  for (const x of [-1.6, 1.6]) { const w = at(B, x, BDT + 0.38, cz1 - 0.005, Math.PI); archWindow(w, 0.62, 0.95); }
  aoBox(B, cx, cz0, cz1, HD - 0.15, 0.5);
  // soot streaks down the saloon front behind the stacks, and on the boiler-deck fascia over them
  filmPlane(B, sootMat(), 3.4, 1.5, -0.25, HD - 0.15 - 0.75, cz0 + 0.03, 0);
  { const D = at(B, 0, BDT, cz1 - 0.005, Math.PI); archDoor(D, 0.85, 1.58, M.oak(), false, false); }
  // promenade stanchions (boiler deck to the roof) with brackets, and the balustrade
  for (const s of [-1, 1]) {
    for (const z of STA) { post(B, s * PX, BDT, z, HD - BDT, 0.07); sideBrackets(B, s * PX, HD, z); }
    post(B, s * 2.2, BDT, -2.3, HD - BDT, 0.07); frontBrackets(B, s * 2.2, HD, -2.3); bracket(B, s * PX, HD, -2.3, s > 0 ? Math.PI : 0);
    balustrade(B, [s * 3.86, DZ0 - 0.06], [s * 3.86, DZ1 + 0.06], BDT);
  }
  balustrade(B, [-3.86, DZ0 - 0.06], [3.86, DZ0 - 0.06], BDT);
  balustrade(B, [-3.86, DZ1 + 0.06], [3.86, DZ1 + 0.06], BDT);
  // deck chairs on the porch and the promenade, a small table
  chair(B, 2.75, BDT, -3.05, 0.55, K.green()); chair(B, -2.9, BDT, -3.2, -0.45, K.green());
  chair(B, 3.35, BDT, -7.3, Math.PI / 2 + 0.25, M.honey()); chair(B, 3.35, BDT, -10.1, Math.PI / 2 - 0.15, K.green());
  { const T = at(B, -2.0, BDT, -3.3); lathe(T, [[0.18, 0], [0.18, 0.03], [0.05, 0.06], [0.04, 0.62], [0.3, 0.64], [0.3, 0.68], [0, 0.69]], M.oak(), 20); }
  // ring buoys on the front rail and the stern rail
  lifeRing(B, 1.75, BDT + 0.42, DZ0 + 0.02, 0); lifeRing(B, -1.55, BDT + 0.42, DZ1 - 0.02, Math.PI);
}

/** the hurricane deck (the saloon roof) with its fascia, the clerestory, rail, and on top the pilot house etc. */
function hurricaneDeck(B: O, ropes: Ropes) {
  const z0 = -2.0, z1 = DZ1, zc = (z0 + z1) / 2, L = z0 - z1;
  bx(B, 2 * DW, HDT - HD, L, K.deck(), 0, HD, zc, 0.01);
  for (const s of [-1, 1]) { bx(B, 0.06, 0.32, L, C.white(), s * (DW + 0.02), HD - 0.14, zc); bx(B, 0.03, 0.07, L, K.red(), s * (DW + 0.06), HD - 0.04, zc); valance(B, [s * (DW + 0.02), z1], [s * (DW + 0.02), z0], HD - 0.14); }
  for (const z of [z0 + 0.02, z1 - 0.02]) { const f = z > -5 ? 1 : -1; bx(B, 2 * DW + 0.1, 0.32, 0.06, C.white(), 0, HD - 0.14, z); bx(B, 2 * DW + 0.1, 0.07, 0.03, K.red(), 0, HD - 0.04, z + f * 0.04); valance(B, [-DW, z], [DW, z], HD - 0.14); }
  // a light rail round the roof
  for (const s of [-1, 1]) lowRail(B, [s * 3.86, z0 - 0.05], [s * 3.86, z1 + 0.05], HDT, 0.55);
  lowRail(B, [-3.86, z1 + 0.05], [3.86, z1 + 0.05], HDT, 0.55);
  // the clerestory skylight down the middle of the saloon roof: a raised lantern with a band of panes and a red roof
  const kz0 = -7.6, kz1 = -10.1, kL = kz0 - kz1, kzc = (kz0 + kz1) / 2;
  bx(B, 2.2, 0.5, kL, C.siding(), 0, HDT, kzc, 0.02);
  const panes = canvasTex(1024, 64, (c) => { c.fillStyle = "#f4efe4"; c.fillRect(0, 0, 1024, 64); const n = 8, w = 1024 / n;
    for (let i = 0; i < n; i++) { const g = c.createLinearGradient(i * w, 0, i * w + w, 64); g.addColorStop(0, "#5f9fd0"); g.addColorStop(1, "#24507c"); c.fillStyle = g; c.fillRect(i * w + 10, 9, w - 20, 46);
      c.fillStyle = "rgba(255,255,255,0.45)"; c.beginPath(); c.moveTo(i * w + 18, 55); c.lineTo(i * w + 34, 55); c.lineTo(i * w + 60, 9); c.lineTo(i * w + 44, 9); c.fill();
    } });
  const pm = new THREE.MeshStandardMaterial({ map: panes, roughness: 0.3 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(kL - 0.3, 0.34), pm); p.position.set(s * 1.106, HDT + 0.25, kzc); p.rotation.y = s * Math.PI / 2; p.receiveShadow = true; B.add(p); }
  for (const z of [kz0 + 0.005, kz1 - 0.005]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.34), pm); p.position.set(0, HDT + 0.25, z); p.rotation.y = z > kzc ? 0 : Math.PI; B.add(p); }
  bx(B, 2.62, 0.09, kL + 0.4, K.red(), 0, HDT + 0.5, kzc, 0.02);
  bx(B, 1.2, 0.12, kL + 0.1, K.red(), 0, HDT + 0.58, kzc, 0.03);
  bx(B, 2.3, 0.06, kL + 0.12, C.white(), 0, HDT + 0.46, kzc, 0.005);
  pilotHouse(B, ropes);
  aoBox(B, 1.25, PHZ + 1.25, PHZ - 1.25, HDT + 1.06, 0.3);
  // the bell on its frame, on the centreline behind the pilot house (clear of it from the front)
  bell(B, 0, HDT, BELLZ, ropes);
  // the big name board across the front of the hurricane deck, where no stack can cover it: a navy board with a gilt
  // edge and cream serif capitals, on two posts
  { const N = at(B, 0, HDT, -2.12), w = 3.5, h = 0.66;
    for (const x of [-1.2, 1.2]) bx(N, 0.1, 0.25, 0.1, M.oakDk(), x, 0, -0.06);
    bx(N, w + 0.12, h + 0.12, 0.08, M.gilt(), 0, 0.16, 0, 0.02); bx(N, w, h, 0.1, K.navy(), 0, 0.22, 0, 0.02);
    const nt = canvasTex(1024, 192, (c) => { c.fillStyle = "#f6ead0"; c.font = "bold 128px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("LITTLE WREN", 512, 104); });
    decal(N, nt, w - 0.2, (w - 0.2) * 0.1875, 0, 0.22 + h / 2, 0.056);
    decal(N, nt, w - 0.2, (w - 0.2) * 0.1875, 0, 0.22 + h / 2, -0.056, Math.PI);
    bx(N, w + 0.2, 0.06, 0.16, K.red(), 0, 0.16 + h + 0.12, 0, 0.01); }
  // the whistle between the stacks, the escape pipes outside them, the stack brace and guys
  { const wx = -0.25, wz = -2.85;
    cyl(B, 0.045, 0.045, 1.75, K.ironDk(), wx, HDT, wz, 10);
    lathe(B, [[0.06, 0], [0.08, 0.05], [0.08, 0.09], [0.11, 0.11], [0.11, 0.52], [0.125, 0.54], [0.125, 0.6], [0.07, 0.66], [0.035, 0.74], [0, 0.76]], K.brass(), 28, wx, HDT + 1.75, wz);
    bx(B, 0.3, 0.03, 0.03, K.brassDk(), wx + 0.12, HDT + 1.82, wz, 0.005);
    ropes.line([v3([wx + 0.26, HDT + 1.82, wz]), v3([wx + 0.3, HDT + 1.75, wz - 0.6]), v3([0.3, HDT + 2.1, PHZ + 1.3])], 0.008); }
  for (const [x, top] of [[1.35, ESC], [-1.85, ESC]] as [number, number][]) {
    cyl(B, 0.085, 0.085, top - HDT, K.stack(), x, HDT, -2.95, 14);
    lathe(B, [[0.085, 0], [0.13, 0.22], [0.15, 0.3], [0.13, 0.3], [0.08, 0.04]], K.stack(), 16, x, top, -2.95);
    cyl(B, 0.1, 0.1, 0.08, K.brass(), x, top - 1.3, -2.95, 14);
    rod(B, [x, top - 1.2, -2.95], [x > 0 ? BX + 0.3 : -1.3, top - 1.2, SZ], 0.025, K.ironDk());
  }
  rod(B, [BX, 2.12 + STK - 1.6, SZ], [-1.0, 2.12 + STK - 1.6, SZ], 0.035, K.ironDk());
  for (const [x, ex] of [[BX, 3.75], [-1.0, -3.75]] as [number, number][]) rod(B, [x, 2.12 + STK - 2.2, SZ], [ex, HDT + 0.05, -2.55], 0.016, K.iron(), 6).userData.noInk = true;
}

/** the pilot house: panelled base with the name board, arched windows all round, a hip roof with gingerbread eaves,
 *  the big spoked wheel inside, bell pulls, side lights, a gilded wren weathervane */
function pilotHouse(B: O, ropes: Ropes) {
  const P = at(B, 0, HDT, PHZ), a = 1.25;
  bx(P, 2 * a + 0.3, 0.1, 2 * a + 0.3, C.white(), 0, 0, 0, 0.02);
  for (const s of [-1, 1]) { bx(P, 2 * a, 0.96, 0.1, C.siding(), 0, 0.1, s * (a - 0.05), 0.01); bx(P, 0.1, 0.96, 2 * a, C.siding(), s * (a - 0.05), 0.1, 0, 0.01); }
  bx(P, 2 * a - 0.15, 0.02, 2 * a - 0.15, K.deck(), 0, 0.1, 0);
  for (const s of [-1, 1]) { bx(P, 2 * a + 0.14, 0.08, 0.1, K.red(), 0, 0.98, s * (a + 0.02), 0.01); bx(P, 0.1, 0.08, 2 * a + 0.14, K.red(), s * (a + 0.02), 0.98, 0, 0.01); }
  // name board on the front, raised panels on the sides
  bx(P, 2.42, 0.44, 0.04, K.red(), 0, 0.33, a + 0.01, 0.01);
  decal(P, img("name_wren.png"), 2.32, 0.34, 0, 0.55, a + 0.04);
  for (const s of [-1, 1]) for (const z of [-0.55, 0.55]) { bx(P, 0.03, 0.5, 0.9, C.white(), s * (a + 0.005), 0.3, z, 0.005); bx(P, 0.03, 0.36, 0.76, K.red(), s * (a + 0.012), 0.37, z, 0.005); }
  { const z = -a - 0.005; bx(P, 2.0, 0.5, 0.03, C.white(), 0, 0.3, z, 0.005); bx(P, 1.86, 0.36, 0.03, K.red(), 0, 0.37, z - 0.008, 0.005); }
  // window band: four arch-pierced panels, clear glass, corner posts
  const wh = 1.22, wy = 1.06;
  const panel = (n: number) => { const w = 2 * a, s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, wh); s.lineTo(-w / 2, wh); s.lineTo(-w / 2, 0);
    const ow = n === 3 ? 0.56 : 0.7, sp = wh - 0.1 - ow / 2;
    for (let i = 0; i < n; i++) { const cx = -w / 2 + ((i + 0.5) * w) / n, h = new THREE.Path(); h.moveTo(cx - ow / 2, 0.06); h.lineTo(cx + ow / 2, 0.06); h.lineTo(cx + ow / 2, sp); h.absarc(cx, sp, ow / 2, 0, Math.PI, false); h.lineTo(cx - ow / 2, 0.06); s.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -0.03); return g; };
  const p3 = panel(3), p2 = panel(2);
  for (const [ry, g] of [[0, p3], [Math.PI / 2, p3], [-Math.PI / 2, p3], [Math.PI, p2]] as [number, THREE.BufferGeometry][]) {
    const F = at(P, 0, wy, 0, ry); const m = mesh(g, C.white()); m.position.z = a - 0.03; F.add(m);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(2 * a - 0.1, wh - 0.1), M.clear()); gl.position.set(0, wh / 2, a - 0.07); F.add(gl); }
  for (const [x, z] of [[-a, -a], [a, -a], [-a, a], [a, a]]) bx(P, 0.15, wh, 0.15, C.white(), x, wy, z, 0.02);
  // cornice, eaves valance, the hip roof (a four-sided lathe, flat faces) and the ceiling inside
  bx(P, 2 * a + 0.12, 0.06, 2 * a + 0.12, C.white(), 0, wy + wh - 0.08, 0, 0.0);
  bx(P, 2 * a + 0.3, 0.13, 2 * a + 0.3, C.white(), 0, wy + wh, 0, 0.02);
  bx(P, 2 * a + 0.34, 0.05, 2 * a + 0.34, K.red(), 0, wy + wh + 0.06, 0, 0.01);
  const ey = wy + wh + 0.13;
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const F = at(P, 0, 0, 0, ry); const m = mesh(scallopGeo(3.14, 0.15, 0.4), C.white()); m.position.set(0, ey, 1.57); F.add(m); }
  bx(P, 3.16, 0.02, 3.16, C.white(), 0, ey - 0.01, 0);
  const rg = new THREE.LatheGeometry([[2.28, 0], [2.2, 0.05], [1.75, 0.2], [1.0, 0.44], [0.28, 0.6], [0, 0.62]].map(([r, y]) => new THREE.Vector2(r, y)), 4).toNonIndexed();
  rg.rotateY(Math.PI / 4); rg.computeVertexNormals(); const roof = mesh(rg, K.red()); roof.position.y = ey; P.add(roof);
  bx(P, 2 * a - 0.1, 0.04, 2 * a - 0.1, C.white(), 0, ey - 0.1, 0);
  // the stovepipe at the back of the roof, a cap on it
  cyl(P, 0.07, 0.07, 0.95, K.stack(), 0.85, ey, -0.8, 14); lathe(P, [[0.07, 0], [0.16, 0.06], [0.16, 0.1], [0, 0.16]], K.stack(), 16, 0.85, ey + 1.0, -0.8);
  lathe(P, [[0.16, 0], [0.16, 0.1], [0.12, 0.14], [0.2, 0.3], [0.21, 0.42], [0.16, 0.56], [0.17, 0.6], [0.06, 0.64], [0, 0.65]], K.stack(), 18, 0.85, 0.12, -0.8);
  cyl(P, 0.05, 0.05, ey - 0.75, K.stack(), 0.85, 0.76, -0.8, 10);
  // the gilded finial and the wren weathervane
  lathe(P, [[0.16, 0], [0.16, 0.06], [0.07, 0.12], [0.06, 0.22], [0.13, 0.32], [0.13, 0.37], [0.05, 0.45], [0.04, 0.5], [0, 0.52]], M.gilt(), 24, 0, ey + 0.56, 0);
  cyl(P, 0.018, 0.018, 0.75, M.gilt(), 0, ey + 1.0, 0, 8);
  { const s = new THREE.Shape(); s.moveTo(0.27, 0.07); s.lineTo(0.19, 0.11); s.quadraticCurveTo(0.16, 0.21, 0.07, 0.15); s.quadraticCurveTo(0.02, 0.11, -0.08, 0.1);
    s.lineTo(-0.2, 0.3); s.quadraticCurveTo(-0.26, 0.31, -0.27, 0.25); s.lineTo(-0.15, 0.03); s.quadraticCurveTo(-0.08, -0.12, 0.08, -0.07); s.quadraticCurveTo(0.17, -0.03, 0.2, 0.04); s.lineTo(0.27, 0.07);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -0.0175);
    const w = mesh(g, M.gilt()); w.scale.setScalar(1.5); w.position.set(0.0, ey + 1.78, 0); w.rotation.y = 0.5; P.add(w);
    const ar = at(P, 0, ey + 1.55, 0, 0.5); bx(ar, 0.6, 0.03, 0.03, M.gilt(), 0, 0, 0); const tip = new THREE.Shape(); tip.moveTo(0, -0.08); tip.lineTo(0.16, 0); tip.lineTo(0, 0.08); tip.lineTo(0, -0.08);
    const tm = mesh(new THREE.ExtrudeGeometry(tip, { depth: 0.025, bevelEnabled: false }), M.gilt()); tm.position.set(0.3, 0.015, -0.0125); ar.add(tm);
    const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(-0.14, 0.12); fin.lineTo(-0.14, -0.1); fin.lineTo(0, 0); const fm = mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.025, bevelEnabled: false }), M.gilt()); fm.position.set(-0.28, 0.015, -0.0125); ar.add(fm); }
  // inside: the big pilot wheel half sunk in its slot, the lazy bench, two bell pulls
  const W = at(P, 0, 0.86, 0.55);
  const rim = mesh(new THREE.TorusGeometry(0.8, 0.05, 8, 40), M.oak()); W.add(rim);
  const rim2 = mesh(new THREE.TorusGeometry(0.6, 0.022, 6, 36), K.brass()); W.add(rim2);
  const hub = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 20), K.brass()); hub.rotation.x = Math.PI / 2; W.add(hub);
  for (let k = 0; k < 10; k++) { const ang = (k / 10) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
    const sp = mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.7, 8), M.oak()); sp.position.set(c * 0.45, s * 0.45, 0); sp.rotation.z = ang - Math.PI / 2; W.add(sp);
    const hd = lathe(W, [[0.028, 0], [0.04, 0.05], [0.03, 0.11], [0.036, 0.16], [0.02, 0.2], [0, 0.21]], M.oakDk(), 8); hd.position.set(c * 0.83, s * 0.83, 0); hd.rotation.z = ang - Math.PI / 2; }
  for (const z of [0.43, 0.67]) bx(P, 1.9, 0.22, 0.07, M.oakDk(), 0, 0.1, z, 0.01);
  bx(P, 1.4, 0.08, 0.48, M.oak(), -0.3, 0.52, -0.92); bx(P, 1.4, 0.4, 0.08, M.oak(), -0.3, 0.12, -0.7); bx(P, 1.4, 0.5, 0.06, M.oak(), -0.3, 0.6, -1.12);
  for (const x of [-0.55, 0.62]) { ropes.rope(v3([x, HDT + ey - 0.12, PHZ + 0.15]), v3([x, HDT + 1.62, PHZ + 0.15]), { sag: 0, r: 0.012 });
    const hd = mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), K.brass()); hd.position.set(x, 1.55, 0.15); P.add(hd); }
  // the pilot's things: a brass speaking tube to the engine room with a flared mouth, a hanging lantern, a river chart
  // pinned on the back wall, a stool, a race pennant
  { const st = [[1.0, 0.1, 0.95], [1.0, 1.05, 0.95], [0.98, 1.22, 0.85], [0.9, 1.3, 0.7]].map((q) => v3(q as V3));
    P.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(st), 16, 0.035, 8), K.brass()));
    const mo = lathe(P, [[0.035, 0], [0.05, 0.06], [0.09, 0.12], [0.1, 0.14]], K.brass(), 20, 0.9, 1.3, 0.7); mo.rotation.x = -Math.PI / 2 - 0.4;
    for (const y of [0.4, 0.8]) bx(P, 0.12, 0.04, 0.04, K.ironDk(), 1.0, y, 1.0); }
  rod(P, [-0.75, ey - 0.06, -0.3], [-0.75, ey - 0.42, -0.3], 0.01, K.ironDk(), 6); lantern(P, -0.75, ey - 0.86, -0.3, M.lampWarm(), 1.0);
  { const ct = canvasTex(256, 320, (c) => { c.fillStyle = "#efe0b8"; c.fillRect(0, 0, 256, 320); c.strokeStyle = "#7a5a34"; c.lineWidth = 6; c.strokeRect(8, 8, 240, 304);
      c.strokeStyle = "#3f7fb8"; c.lineWidth = 18; c.lineCap = "round"; c.beginPath(); c.moveTo(70, 300); c.bezierCurveTo(220, 240, 20, 170, 150, 110); c.bezierCurveTo(230, 70, 120, 40, 170, 12); c.stroke();
      c.fillStyle = "#5a3e22"; c.font = "bold 30px Georgia, serif"; c.textAlign = "center"; c.fillText("RIVER", 70, 60); c.fillStyle = "#b8321f"; c.beginPath(); c.moveTo(200, 250); c.lineTo(214, 290); c.lineTo(186, 290); c.fill(); });
    bx(P, 0.5, 0.62, 0.015, flatPaint("#efe0b8", 0.9), 0, wy + 0.25, -a + 0.1); decal(P, ct, 0.48, 0.6, 0, wy + 0.56, -a + 0.11); }
  { const S = at(P, 0.35, 0.12, -0.35); lathe(S, [[0, 0.55], [0.2, 0.55], [0.2, 0.6], [0, 0.62]], M.oak(), 18);
    for (let k = 0; k < 3; k++) { const ang = (k / 3) * Math.PI * 2; rod(S, [Math.cos(ang) * 0.06, 0.55, Math.sin(ang) * 0.06], [Math.cos(ang) * 0.2, 0, Math.sin(ang) * 0.2], 0.022, M.oakDk(), 6); } }
  { const pt = canvasTex(512, 256, (c) => { c.fillStyle = "#c8402e"; c.beginPath(); c.moveTo(0, 0); c.lineTo(512, 128); c.lineTo(0, 256); c.fill(); c.fillStyle = "#24365e"; c.fillRect(0, 0, 70, 256);
      c.fillStyle = "#f6ead0"; c.font = "bold 82px Georgia, serif"; c.textBaseline = "middle"; c.fillText("WREN", 92, 130); });
    decal(P, pt, 0.7, 0.35, -0.68, ey - 0.4, a - 0.12); }
  // outside: a green stripe round the foot of the lower walls, and one coil of rope hung on a peg on the starboard side
  for (const s of [-1, 1]) { bx(P, 2 * a + 0.04, 0.09, 0.03, K.green(), 0, 0.14, s * (a + 0.01)); bx(P, 0.03, 0.09, 2 * a + 0.04, K.green(), s * (a + 0.01), 0.14, 0); }
  { const rc = flatPaint("#9a7448", 0.9); for (const [dx, dy] of [[0, 0], [0.02, -0.03], [-0.015, -0.05]]) { const t = mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 24), rc); t.scale.set(1, 1.25, 1); t.position.set(a + 0.06 + 0.02, 0.6 + dy, -0.62 + dx); t.rotation.y = Math.PI / 2; P.add(t); }
    bx(P, 0.12, 0.05, 0.05, M.oakDk(), a + 0.05, 0.88, -0.62); }
  // side lights: red to port, green to starboard, on boards on the window band corners
  for (const s of [-1, 1]) { bx(P, 0.05, 0.36, 0.5, C.white(), s * (a + 0.1), wy + 0.2, a - 0.3, 0.01);
    const lx = s * (a + 0.23), lz = a - 0.22;
    lathe(P, [[0.11, 0], [0.11, 0.05], [0.085, 0.07], [0.085, 0.26], [0.1, 0.27], [0.1, 0.3], [0, 0.3]], K.ironDk(), 16, lx, wy + 0.19, lz);
    const L = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.17, 16, 1, false, s > 0 ? -0.35 : -Math.PI / 2 - 0.35, Math.PI / 2 + 0.7), s < 0 ? M.lampRed() : M.lampGreen()); L.position.set(lx, wy + 0.355, lz); P.add(L);
    lathe(P, [[0.14, 0], [0.12, 0.05], [0.06, 0.11], [0.02, 0.16], [0, 0.17]], K.ironDk(), 12, lx, wy + 0.48, lz); }
}

/** the bell: a turned-post frame with a red beam and gilt balls, the brass bell on a yoke, a crank lever and its pull */
function bell(B: O, x: number, y: number, z: number, ropes: Ropes) {
  const F = at(B, x, y, z);
  bx(F, 1.05, 0.1, 0.42, M.oakDk(), 0, 0, 0, 0.02);
  for (const s of [-1, 1]) { post(F, s * 0.42, 0.1, 0, 1.1, 0.055); const b = mesh(new THREE.SphereGeometry(0.07, 14, 10), M.gilt()); b.position.set(s * 0.42, 1.28, 0); F.add(b); }
  bx(F, 1.0, 0.1, 0.13, K.red(), 0, 1.1, 0, 0.02);
  const arch = new THREE.Shape(); arch.moveTo(-0.4, 0); arch.quadraticCurveTo(0, 0.34, 0.4, 0); arch.lineTo(-0.4, 0);
  const am = mesh(new THREE.ExtrudeGeometry(arch, { depth: 0.05, bevelEnabled: false, curveSegments: 10 }), C.white()); am.position.set(0, 1.2, -0.025); F.add(am);
  rod(F, [-0.42, 0.97, 0], [0.55, 0.97, 0], 0.028, K.ironDk());
  bx(F, 0.42, 0.1, 0.14, M.oakDk(), 0, 0.92, 0, 0.02);
  lathe(F, [[0, 0.4], [0.11, 0.39], [0.13, 0.3], [0.16, 0.18], [0.21, 0.07], [0.25, 0.01], [0.27, 0.0], [0.285, 0.03], [0.26, 0.07], [0.215, 0.14], [0.18, 0.26], [0.16, 0.38], [0.11, 0.45], [0, 0.47]], K.brass(), 32, 0, 0.45, 0);
  const cl = mesh(new THREE.SphereGeometry(0.05, 12, 10), K.ironDk()); cl.position.set(0, 0.5, 0); F.add(cl);
  bx(F, 0.04, 0.42, 0.04, K.ironDk(), 0.55, 0.97, 0, 0.005).rotation.x = 0.4;
  ropes.line([v3([x + 0.55, y + 1.37, z + 0.08]), v3([x + 0.5, y + 1.6, z + 0.5]), v3([0.55, y + 1.9, PHZ - 1.2])], 0.008);
}

/** on the roof: two cowl ventilators, a water cask on its chocks, a bench; the pilot-house stovepipe is in pilotHouse */
function roofGear(B: O) {
  for (const [x, z, ry] of [[2.35, -9.4, 0.25]] as [number, number, number][]) {
    const V = at(B, x, HDT, z, ry);
    bx(V, 0.38, 0.06, 0.38, K.ironDk(), 0, 0, 0, 0.01);
    cyl(V, 0.12, 0.13, 0.62, C.white(), 0, 0.06, 0, 18);
    const el = mesh(new THREE.TorusGeometry(0.18, 0.12, 12, 16, Math.PI / 2), C.white()); el.position.set(0, 0.68, 0.18); el.rotation.y = Math.PI / 2; V.add(el);
    const mo = lathe(V, [[0.12, 0], [0.15, 0.08], [0.21, 0.16], [0.25, 0.21]], M.whiteDS(), 20, 0, 0.86, 0.18); mo.rotation.x = Math.PI / 2;
    const inn = new THREE.Mesh(new THREE.CircleGeometry(0.125, 20), K.red()); inn.position.set(0, 0.86, 0.2); V.add(inn);
    bx(V, 0.36, 0.05, 0.05, K.red(), 0, 0.62, 0, 0.01);
  }
  { const C = at(B, -3.05, HDT, -6.9, 0.0); for (const z of [-0.25, 0.25]) bx(C, 0.5, 0.16, 0.1, M.oakDk(), 0, 0, z, 0.01);
    const bc = barrel2("#b98448"); bc.rotation.x = Math.PI / 2; bc.position.set(0, 0.42, -0.41); C.add(bc); }

}

/** hog chains: iron rods over three posts each side, from the bow down to the stern, with turnbuckles */
function hogChains(B: O) {
  for (const s of [-1, 1]) {
    const x = s * HOGX, pts: V3[] = [[x, 0.08, 4.75], [x, HDT + 1.75, HOGZ[0]], [x, HDT + 1.65, HOGZ[1]], [x, 0.3, -14.9]];
    for (let i = 0; i < pts.length - 1; i++) { const r = rod(B, pts[i], pts[i + 1], 0.032, K.iron(), 8); r.userData.noInk = true; }
    for (const [i, t] of [[0, 0.33], [2, 0.55]] as [number, number][]) { const a = v3(pts[i]), b = v3(pts[i + 1]), c = a.clone().lerp(b, t), d = b.clone().sub(a).normalize();
      const tb = lathe(B, [[0.05, -0.3], [0.08, -0.24], [0.085, 0.24], [0.05, 0.3], [0, 0.3]], K.iron(), 12); tb.position.copy(c); tb.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      for (const e of [-0.25, 0.25]) { const r = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), K.ironDk()); r.position.copy(c).addScaledVector(d, e); r.quaternion.copy(tb.quaternion); B.add(r); } }
    for (const p of pts.slice(1, 3)) { bx(B, 0.18, p[1] - HDT - 0.04, 0.18, C.white(), x, HDT, p[2], 0.02); bx(B, 0.22, 0.08, 0.22, K.red(), x, p[1] - 0.12, p[2], 0.01); bx(B, 0.12, 0.1, 0.26, K.ironDk(), x, p[1] - 0.06, p[2], 0.01); }
    bx(B, 0.3, 0.06, 0.4, K.ironDk(), x, 0, 4.72, 0.01); bx(B, 0.12, 0.2, 0.12, K.ironDk(), x, 0.04, 4.72, 0.01);
  }
}

/** the stern wheel (a group that turns): shaft, hubs, four sets of ten arms, wooden rims, red radial buckets and the
 *  two crank arms; the fixed cylinder timbers, bearings, wheel roof with name boards, and the stern flagstaff */
function sternWheel(B: O) {
  const W = at(B, 0, WY, WZ); W.userData.noMerge = true;
  const shaft = mesh(new THREE.CylinderGeometry(0.13, 0.13, 2 * CX + 0.1, 16), K.ironDk()); shaft.rotation.z = Math.PI / 2; W.add(shaft);
  const n = 10, armX = [-2.85, 0, 2.85];
  for (const ax of armX) {
    const hb = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 20), K.iron()); hb.rotation.z = Math.PI / 2; hb.position.x = ax; W.add(hb);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const arm = mesh(new THREE.BoxGeometry(0.09, WR - 0.3, 0.13), C.white()); arm.position.set(ax, c * (WR / 2 + 0.1), s * (WR / 2 + 0.1)); arm.rotation.x = a; W.add(arm);
      const a2 = a + Math.PI / n, rr = 1.45 * Math.cos(Math.PI / n), seg = mesh(new THREE.BoxGeometry(0.1, 0.12, 2 * 1.45 * Math.sin(Math.PI / n) + 0.04), C.white()); seg.position.set(ax, Math.cos(a2) * rr, Math.sin(a2) * rr); seg.rotation.x = a2; W.add(seg); }
  }
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, bk = mesh(new THREE.BoxGeometry(2 * WHW, 0.62, 0.07), K.red()); bk.position.set(0, Math.cos(a) * (WR - 0.31), Math.sin(a) * (WR - 0.31)); bk.rotation.x = a; W.add(bk);
    const st = mesh(new THREE.BoxGeometry(2 * WHW + 0.02, 0.07, 0.08), K.ironDk()); st.position.set(0, Math.cos(a) * (WR - 0.05), Math.sin(a) * (WR - 0.05)); st.rotation.x = a; W.add(st); }
  for (const sx of [-1, 1]) { const ph = sx > 0 ? 0 : Math.PI / 2, c = Math.cos(ph), s = Math.sin(ph);
    const arm = mesh(new THREE.BoxGeometry(0.08, CR + 0.24, 0.2), K.iron()); arm.position.set(sx * CX, c * CR / 2, s * CR / 2); arm.rotation.x = ph; W.add(arm);
    const pin = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 12), K.brass()); pin.rotation.z = Math.PI / 2; pin.position.set(sx * (CX + 0.08), c * CR, s * CR); W.add(pin); }
  // fixed: the cylinder timbers with knee braces, the bearings, posts and the wheel roof
  for (const s of [-1, 1]) {
    const x = s * 3.36;
    bx(B, 0.26, 0.6, 4.7, M.oak(), x, 0, -17.0, 0.02);
    bx(B, 0.34, 0.3, 0.5, K.ironDk(), x, 0.55, WZ, 0.02);
    bx(B, 0.4, 0.1, 0.6, K.brass(), x, 0.85, WZ, 0.01);
    for (const z of [-15.05, -19.0]) bx(B, 0.16, 3.05 - 0.0, 0.16, C.white(), x, 0, z, 0.02);
    beam(B, [x, 0.6, -18.2], [x, 2.7, -19.0], 0.1, 0.1, C.white());
    beam(B, [x, 0.6, -15.8], [x, 2.7, -15.05], 0.1, 0.1, C.white());
    bx(B, 0.22, 0.05, 4.2, K.red(), x, 0.6, -17.0, 0.005);
  }
  const rz0 = -14.85, rz1 = -19.25, rzc = (rz0 + rz1) / 2, rL = rz0 - rz1, rw = 3.62;
  bx(B, 2 * rw, 0.12, rL, K.red(), 0, 3.05, rzc, 0.02);
  for (const s of [-1, 1]) { bx(B, 0.06, 0.5, rL, C.white(), s * (rw + 0.03), 2.72, rzc, 0.01); valance(B, [s * (rw + 0.03), rz1], [s * (rw + 0.03), rz0], 2.72, 0.15);
    const nb = decal(B, img("name_wren.png"), 2.5, 0.366, s * (rw + 0.065), 2.97, rzc, s * Math.PI / 2); void nb; }
  bx(B, 2 * rw + 0.12, 0.5, 0.06, C.white(), 0, 2.72, rz1 - 0.03, 0.01); valance(B, [-rw, rz1 - 0.03], [rw, rz1 - 0.03], 2.72, 0.15);
  decal(B, img("name_wren.png"), 2.7, 0.395, 0, 2.97, rz1 - 0.065, Math.PI);
  for (const s of [-1, 1]) bx(B, 0.12, 0.06, rL + 0.06, C.white(), s * (rw + 0.02), 3.17, rzc, 0.01);
  bx(B, 2 * rw + 0.16, 0.06, 0.12, C.white(), 0, 3.17, rz1 - 0.02, 0.01);
  // the flagstaff at the stern
  cyl(B, 0.05, 0.035, 3.2, C.white(), 0, 3.17, rz1 + 0.15, 12);
  { const b = mesh(new THREE.SphereGeometry(0.08, 14, 10), M.gilt()); b.position.set(0, 6.45, rz1 + 0.15); B.add(b); }
  return W;
}

/** the wheel working the river: cartoon sheets of water pouring off the rising buckets aft and off the bucket ends,
 *  and a big bright foam mound boiling up behind the wheel (solid lumps and ribbons, no droplet spray). Water level is
 *  y = -DECK_Y in deck coordinates. Returns its tick. */
function wheelWater(B: O) {
  const G = at(B, 0, 0, 0); G.userData.noMerge = true; G.userData.noInk = true;
  const wl = -DECK_Y;
  // the sheet texture: long vertical streaks (lines, not dots), clear edges, fading out at the foot; scrolled downward
  const tex = canvasTex(256, 256, (c) => { const r = rng(3); const g = c.createLinearGradient(0, 0, 256, 0); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, i % 2 ? "rgba(255,255,255,0.92)" : `rgba(170,226,242,${0.62 + r() * 0.15})`);
    c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const edge = canvasTex(64, 64, (c) => { const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, "#000"); g.addColorStop(0.2, "#fff"); g.addColorStop(0.8, "#fff"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    const v = c.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, "rgba(0,0,0,0.85)"); v.addColorStop(0.18, "rgba(0,0,0,0)"); c.fillStyle = v; c.fillRect(0, 0, 64, 64); });
  edge.colorSpace = THREE.NoColorSpace;
  const sheetM = new THREE.MeshStandardMaterial({ color: "#ffffff", map: tex, alphaMap: edge, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.25, emissive: new THREE.Color("#9fd8ea"), emissiveIntensity: 0.35 });
  sheetM.alphaMap!.wrapS = THREE.ClampToEdgeWrapping;
  /** a sheet hanging from p0 (top) and arcing out along dir (unit [dx, dz] in plane) down to the water; width w along `across` */
  const sheet = (x: number, z: number, w: number, out: [number, number], across: [number, number], top: number, reach: number) => {
    const g = new THREE.PlaneGeometry(1, 1, 4, 12), P = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, v = 0.5 - P.getY(i);    // v 0 top .. 1 foot
      const h = top + (wl - 0.05 - top) * v, o = reach * Math.sin(v * Math.PI * 0.75) + 0.12 * Math.sin(u * 7 + x) * v;
      const a = (u - 0.5) * w * (1 + 0.35 * v);
      P.setXYZ(i, x + across[0] * a + out[0] * o, h, z + across[1] * a + out[1] * o); uv.setXY(i, u, 1 - v); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, sheetM); m.renderOrder = 3; m.castShadow = false; G.add(m); return m;
  };
  const back = WZ - Math.sqrt(WR * WR - (WY - 0.6) ** 2);
  for (const [x, w, tp] of [[-2.05, 1.55, WY + 0.55], [0.05, 1.7, WY + 0.75], [2.1, 1.5, WY + 0.45]] as [number, number, number][]) sheet(x, back - 0.05 + (WY + 0.8 - tp) * 0.25, w, [0, -1], [1, 0], tp, 0.75);
  for (const s of [-1, 1]) for (const [dz, tp] of [[-0.9, WY + 0.4], [0.5, WY - 0.1]] as [number, number][]) sheet(s * (WHW + 0.12), WZ + dz, 0.9, [s, 0], [0, 1], tp, 0.45);
  // the foam mound: a few big soft lumps overlapping into one bright mass that trails off aft
  const fm = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, emissive: new THREE.Color("#cfeefa"), emissiveIntensity: 0.18 });
  const lumps: { m: THREE.Mesh; y: number; k: number; s: THREE.Vector3 }[] = [], lg = new THREE.SphereGeometry(1, 20, 12);
  const L: [number, number, number, number, number][] = [[-1.9, back - 0.6, 1.4, 1.0, 0.75], [0.1, back - 0.7, 1.7, 1.1, 0.9], [2.0, back - 0.55, 1.35, 1.0, 0.7], [-1.0, back - 2.0, 1.5, 1.3, 0.55], [1.2, back - 2.1, 1.4, 1.3, 0.5], [0.1, back - 3.4, 1.7, 1.6, 0.35], [-3.0, back + 0.6, 0.8, 1.1, 0.45], [3.05, back + 0.6, 0.8, 1.1, 0.45]];
  L.forEach(([x, z, sx, sz, sy], i) => { const m = new THREE.Mesh(lg, fm); m.position.set(x, wl - sy * 0.25, z); m.scale.set(sx, sy, sz); m.castShadow = false; m.receiveShadow = true; G.add(m); lumps.push({ m, y: wl - sy * 0.25, k: i * 1.7, s: m.scale.clone() }); });
  return (t: number) => {
    tex.offset.y = t * 1.6;
    for (const l of lumps) { const q = Math.sin(t * 3.1 + l.k), q2 = Math.sin(t * 2.3 + l.k * 1.3); l.m.scale.set(l.s.x * (1 + 0.06 * q2), l.s.y * (1 + 0.18 * q), l.s.z * (1 + 0.05 * q)); l.m.position.y = l.y + 0.04 * q; }
  };
}

/** the skiff on its davits off the port side, aft: a green lapstrake boat with thwarts and oars */
function skiff(B: O, ropes: Ropes) {
  const x = -4.55, zc = -5.55, y = 3.62;
  const s = new THREE.Shape(); s.moveTo(-0.5, -1.7); s.lineTo(0.5, -1.7); s.quadraticCurveTo(0.62, 0.4, 0, 1.8); s.quadraticCurveTo(-0.62, 0.4, -0.5, -1.7);
  /** the hull narrows and shortens with depth; the sheer rises to both ends */
  const boatGeo = (depth: number, top: number, kx: number, kz: number) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 }); g.rotateX(Math.PI / 2); g.scale(kx, 1, kz); g.translate(0, top, 0);
    const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const yy = P.getY(i), d = THREE.MathUtils.clamp(-yy / 0.5, 0, 1); P.setX(i, P.getX(i) * (1 - 0.45 * d)); P.setZ(i, P.getZ(i) * (1 - 0.12 * d)); P.setY(i, yy + 0.1 * (P.getZ(i) / 1.8) ** 2); }
    g.computeVertexNormals(); return g; };
  const S = at(B, x, y, zc); S.add(mesh(boatGeo(0.5, 0, 1, 1), [M.honey(), M.skiff()]));
  S.add(mesh(boatGeo(0.08, 0.035, 1.04, 1.02), C.white()));
  for (const z of [-0.9, 0.0, 0.8]) bx(S, 0.95 - Math.abs(z) * 0.15, 0.05, 0.22, M.oak(), 0, 0.02, z);
  for (const sx of [-0.18, 0.18]) { const oar = at(S, sx, 0.1, 0.0); bx(oar, 0.05, 0.04, 2.6, M.honey(), 0, 0, 0); bx(oar, 0.12, 0.02, 0.5, M.honey(), 0, 0, 1.2); oar.rotation.z = sx * 0.4; }
  // davits: iron arms curving out over the side, blocks and falls
  for (const z of [zc - 1.35, zc + 1.35]) {
    const pts: V3[] = [[-3.7, HDT, z], [-3.75, HDT + 0.9, z], [-3.95, HDT + 1.35, z], [-4.35, HDT + 1.45, z], [x, HDT + 1.3, z]];
    const c = new THREE.CatmullRomCurve3(pts.map(v3)); B.add(mesh(new THREE.TubeGeometry(c, 20, 0.05, 8), K.ironDk()));
    const bk = mesh(roundedBox(0.1, 0.22, 0.1, 0.03), M.oakDk()); bk.position.set(x, HDT + 1.08, z); B.add(bk);
    ropes.rope(v3([x, HDT + 0.97, z]), v3([x, y + 0.1, z + (z < zc ? 0.2 : -0.2)]), { sag: 0, r: 0.015 });
  }
}

/** washing day: a line between the two starboard hog-chain posts with two shirts and a checked towel (cloth that
 *  waves in update); returns the cloths */
function laundry(B: O, ropes: Ropes) {
  const x = HOGX, y = HDT + 1.45, z0 = HOGZ[0] - 0.1, z1 = HOGZ[1] + 0.1;
  ropes.rope(v3([x, y, z0]), v3([x, y, z1]), { sag: 0.12, r: 0.012 });
  const sagAt = (z: number) => { const u = (z - z0) / (z1 - z0); return y - 0.12 * 4 * u * (1 - u) - 0.02; };
  /** draw upright in unit coordinates (sx across 0..1, sy down 0..1): the cloth's u runs down from the line */
  const up = (f: (g: CanvasRenderingContext2D) => void, back = false): Draw => (g, W, H) => { if (back) g.setTransform(0, -H, -W, 0, W, H); else g.setTransform(0, -H, W, 0, 0, H); f(g); g.setTransform(1, 0, 0, 1, 0, 0); };
  const shirtF = (body: string, trim: string) => (g: CanvasRenderingContext2D) => { g.fillStyle = body; g.beginPath(); g.moveTo(0.3, 0); g.lineTo(0.7, 0); g.lineTo(1, 0.08); g.lineTo(1, 0.42); g.lineTo(0.82, 0.42); g.lineTo(0.8, 1); g.lineTo(0.2, 1); g.lineTo(0.18, 0.42); g.lineTo(0, 0.42); g.lineTo(0, 0.08); g.closePath(); g.fill();
    g.fillStyle = trim; g.fillRect(0.485, 0.04, 0.03, 0.96); g.beginPath(); g.moveTo(0.36, 0); g.lineTo(0.5, 0.12); g.lineTo(0.64, 0); g.closePath(); g.fill(); g.fillRect(0, 0.36, 0.18, 0.05); g.fillRect(0.82, 0.36, 0.18, 0.05); };
  const towelF = (g: CanvasRenderingContext2D) => { g.fillStyle = "#f4ead6"; g.fillRect(0, 0, 1, 1); g.fillStyle = "rgba(196,58,44,0.8)"; for (let i = 0; i < 4; i++) { g.fillRect(i * 0.25 + 0.06, 0, 0.13, 1); g.fillRect(0, i * 0.25 + 0.06, 1, 0.13); } };
  const out: Flag[] = [];
  type DF = (g: CanvasRenderingContext2D) => void;
  for (const [zc, w, h, d] of [[HOGZ[0] - 0.55, 0.78, 0.82, shirtF("#5f86b8", "#3d5f8e")], [HOGZ[0] - 1.35, 0.5, 0.62, towelF], [HOGZ[0] - 2.1, 0.8, 0.84, shirtF("#c0573a", "#8e3524")]] as [number, number, number, DF][]) {
    const f = flag({ corners: [[0, 0], [0, -h], [w, -h], [w, 0]], px: [256, 256], belly: 0.08, wind: 0.35, cutout: true, draw: up(d), back: up(d, true) });
    f.position.set(x + 0.03, sagAt(zc), zc + w / 2); f.rotation.y = Math.PI / 2; B.add(f); out.push(f);
    for (const dz of [0.06, w - 0.06]) bx(B, 0.035, 0.1, 0.03, M.oak(), x, sagAt(zc + w / 2 - dz) - 0.05, zc + w / 2 - dz);
  }
  return out;
}

/** the moving engine parts (crosshead, piston rod, pitman) per side */
function engineMovers(B: O) {
  const out: { s: number; ch: THREE.Mesh; pr: THREE.Mesh; pm: THREE.Object3D }[] = [];
  for (const s of [-1, 1]) {
    const G = at(B, 0, 0, 0); G.userData.noMerge = true;
    const ch = mesh(new THREE.BoxGeometry(0.2, 0.24, 0.22), K.brass()); G.add(ch);
    const pr = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10).rotateX(Math.PI / 2).translate(0, 0, -0.5), K.iron()); G.add(pr);
    const pm = G0(); G.add(pm);
    bx(pm, 0.11, 0.15, LP - 0.2, M.oak(), 0, -0.075, 0);
    for (const e of [-1, 1]) bx(pm, 0.13, 0.19, 0.36, K.ironDk(), 0, -0.095, e * (LP / 2 - 0.25), 0.01);
    bx(pm, 0.115, 0.04, LP - 0.9, K.red(), 0, 0.075, 0);
    out.push({ s, ch, pr, pm });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// the boat
// ---------------------------------------------------------------------------------------------------------------
export type Wren = THREE.Group & {
  /** turn the wheel and engines, wave the flags, sway the ropes at time t (s) */
  update: (t: number) => void;
};
/** the Little Wren (deck at DECK_Y, bow +z). o.ink (default true) inks it like the other set pieces; o.fireLight puts a
 *  warm point light in the firebox (default true); o.spin = wheel speed in rad/s (0 stops it). */
export function littleWren2(o: { ink?: boolean; fireLight?: boolean; spin?: number } = {}): Wren {
  const B = G0() as Wren; B.position.y = DECK_Y; B.name = "LittleWren";
  const ropes = new Ropes();
  hull(B);
  foredeck(B, ropes, o);
  mainDeck(B, ropes);
  boilerDeck(B);
  hurricaneDeck(B, ropes);
  hogChains(B);
  roofGear(B);
  skiff(B, ropes);
  const W = sternWheel(B); flatten(W);
  const water = wheelWater(B);
  const wash = laundry(B, ropes);
  const mv = engineMovers(B);
  // flags: the name pennant on the jackstaff and the house flag at the stern (they stream aft)
  const penDraw = (back: boolean): Draw => (g, w, h) => {
    g.fillStyle = "#c8402e"; g.fillRect(0, 0, w, h); g.fillStyle = "#f4efe4"; g.fillRect(0, h * 0.42, w, h * 0.16);
    g.fillStyle = "#24365e"; g.fillRect(back ? w * 0.8 : 0, 0, w * 0.2, h); g.fillStyle = "#f4efe4"; g.font = `bold ${h * 0.34}px Georgia, serif`; g.textBaseline = "middle";
    g.textAlign = back ? "right" : "left"; g.fillText("LITTLE WREN", back ? w * 0.76 : w * 0.24, h * 0.27); };
  const pen = flag({ corners: [[0, 0], [2.6, 0.17], [2.6, 0.27], [0, 0.46]], px: [1024, 192], belly: 0.05, wind: 1, draw: penDraw(false), back: penDraw(true) });
  pen.position.set(0, 4.15, 8.05); pen.rotation.y = Math.PI / 2; B.add(pen);
  // the house flag: a swallowtail with a W on a navy disc; the back face has its own mirrored layout so that its
  // texture (flipped for the back) shows the W the right way round from behind too
  const hfDraw = (back: boolean): Draw => (g, w, h) => { const X = (x: number) => (back ? w - x : x);
    g.fillStyle = "#c8402e"; g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(w), 0); g.lineTo(X(w * 0.74), h / 2); g.lineTo(X(w), h); g.lineTo(X(0), h); g.closePath(); g.fill();
    g.fillStyle = "#f4efe4"; g.fillRect(back ? w * 0.14 : 0, h * 0.36, w * 0.86, h * 0.28);
    g.fillStyle = "#24365e"; g.beginPath(); g.arc(X(w * 0.3), h / 2, h * 0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#f6c23c"; g.font = `bold ${h * 0.42}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("W", X(w * 0.3), h * 0.52); };
  const hf = flag({ corners: [[0, 0], [1.5, 0], [1.5, 0.95], [0, 0.95]], px: [512, 324], belly: 0.12, wind: 0.8, cutout: true, draw: hfDraw(false), back: hfDraw(true) });
  hf.position.set(0, 5.35, -19.1); hf.rotation.y = Math.PI / 2; B.add(hf);
  const rm = ropes.mesh(ropeMat("#9a7448", { sway: 0.0 })); rm.userData.noMerge = true; B.add(rm);
  flatten(B);
  B.traverse((m) => { if ((m as THREE.Mesh).isMesh) (m as THREE.Mesh).receiveShadow = true; });
  if (o.ink !== false) inkOutline(B, { width: 0.02, min: 3.2, max: 7 });
  const spin = o.spin ?? SPIN, P = new THREE.Vector3(), CH = new THREE.Vector3(), d = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  B.update = (t: number) => {
    ropeTime.value = t; pen.tick(t); hf.tick(t); water(t); for (const f of wash) f.tick(t);
    const a = spin * t; W.rotation.x = a;
    for (const m of mv) {
      const ph = a + (m.s > 0 ? 0 : Math.PI / 2);
      P.set(m.s * CX, WY + CR * Math.cos(ph), WZ + CR * Math.sin(ph));
      CH.set(m.s * EX, CHY, P.z + Math.sqrt(LP * LP - (P.y - CHY) ** 2));
      m.ch.position.copy(CH);
      m.pr.position.copy(CH); m.pr.scale.set(1, 1, CH.z - -10.1 >= 0 ? 0.01 : -(CH.z + 10.1)); m.pr.rotation.y = Math.PI;
      m.pm.position.copy(P).lerp(CH, 0.5); d.copy(CH).sub(P).normalize(); m.pm.quaternion.setFromUnitVectors(Z, d);
    }
  };
  B.update(0);
  return B;
}
