// THE IRON QUEEN: the rival boat of the steamboat short, "the perfect boat". A big, proud Western-river SIDE-wheeler,
// built to read apart from the Little Wren (small, white, red trim, green shutters, one stern wheel) at a glance:
// a dark iron black-blue hull and fascias, crimson cabins, gold rails and trim, two great paddle boxes with the name
// board and a sunburst fan, tall twin black stacks with gilded feathered crowns and a gilt crown hung between them,
// three decks (main, boiler deck with the long saloon, hurricane deck with the texas) and a gilt pilot house on top.
// Her battery of four polished iron boilers stands on the open main deck forward, fire doors open, with the stokers'
// floor, coal bunkers and shovels in front of them, so the stokers' beat can be staged from the side or the bow.
// `glow` 0..1 heats the steel above the fires (the boiler bellies, the lower half of each boiler head and the crown
// plate over the fire doors) from dull red to bright cherry red, with a red light spilling on the stokers' floor.
// `wreck` is the quiet aftermath: a boiler torn open, the forward decks fallen in on it, one stack down across the
// guard and the other kinked, debris on deck and in the water, the boat listing and down by the bow; no fire, no people.
// World metres, y up, bow +z, the boat's centre at the origin; the kit sea is at y = 0 and the main deck at y = 0.6.
// No rows of dots anywhere (the user's rule): seams, bands, straps, slats and rails carry the detail.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mesh, rng, canvasTex } from "../barings/real";
import { K, wood } from "./kitpaint";
import { flatPaint, paintedMetal, paintedWood } from "./kit/painted_wood";
import { inkOutline } from "./kit/ink";
import { img, decal } from "./items";
import { shovel2, barrel2, pine as pine2, oak as oak2 } from "./props2";
import type { Foam } from "./kit/sea";

type V2 = [number, number];
type V3 = [number, number, number];

// ---------------- the boat's frame (deck-relative y inside the builder; the group stands at y = QUEEN_DECK) ----------------
/** main deck height above the water (the group's y) */
export const QUEEN_DECK = 0.6;
const HW = 5.0, GW = 6.6, BOW = 17.8, STERN = -16.4;        // hull half beam, guard half width, bow and stern z
const BD = 3.2, BDT = 3.4;                                   // boiler deck: underside, floor top
const HD = 6.2, HDT = 6.38;                                  // hurricane deck (roof): underside, top
const TXT = 8.45;                                            // texas roof top
const PB = { z: -2.6, hub: 2.0, R: 4.5, r: 3.5, x0: 5.15, x1: 7.5, y0: -0.25 };   // paddle box / wheel
const BX = [-2.1, -0.7, 0.7, 2.1], BR = 0.58, BY = 1.62, BF = 5.6, BL = 6.6, LG = 3.0;  // boilers: x, radius, centre y, front z, length, hot length
const STK = { x: 1.85, z: 4.85, r: 0.56, y0: 3.0, top: 17.8 };
const PH = { z: -1.8, s: 2.8 };                              // pilot house centre z and size, on the texas roof
const SIDE_POSTS = [5.45, 3.7, -7.4, -9.5, -11.6, -13.4];

/** marks for staging, world coordinates for a Queen at the origin (y = the deck the person stands on) */
export const QUEEN_MARK = {
  deckY: QUEEN_DECK,
  /** centre of each boiler's fire door (y = door centre), the stokers face -z to feed them */
  boilerFronts: BX.map((x) => [x, QUEEN_DECK + 0.55, BF + 0.2] as V3),
  /** where the four stokers stand (on the stokers' floor, facing -z toward the doors) */
  stokers: BX.map((x) => [x, QUEEN_DECK, 7.05] as V3),
  /** the coal bunkers (centres, on deck) and a spot by each for a stoker filling the shovel */
  coal: [[-4.3, QUEEN_DECK, 7.1], [4.3, QUEEN_DECK, 7.1]] as V3[],
  /** the plate that glows: the middle of the crown plate over the doors, and the outer boilers' bellies */
  glowPlate: [0, QUEEN_DECK + 0.97, BF + 0.17] as V3,
  bellies: [[-2.1 - BR, QUEEN_DECK + BY - 0.3, BF - 1.3], [2.1 + BR, QUEEN_DECK + BY - 0.3, BF - 1.3]] as V3[],
  /** the pilot's spot behind the wheel, facing +z */
  pilotHouse: [0, QUEEN_DECK + TXT, PH.z - 0.45] as V3,
  /** the gilt crown between the stacks, the stack tops (for smoke), the paddle wheel hubs */
  crown: [0, QUEEN_DECK + 13.1, STK.z] as V3,
  stackTops: [[-STK.x, QUEEN_DECK + STK.top + 0.9, STK.z], [STK.x, QUEEN_DECK + STK.top + 0.9, STK.z]] as V3[],
  wheels: [[-6.32, QUEEN_DECK + PB.hub, PB.z], [6.32, QUEEN_DECK + PB.hub, PB.z]] as V3[],
  /** the saloon promenade (boiler deck), forward, port and starboard */
  promenade: [[-4.0, QUEEN_DECK + BDT, 4.2], [4.0, QUEEN_DECK + BDT, 4.2]] as V3[],
  /** bow tip, stern, overall extents */
  bow: [0, QUEEN_DECK, BOW] as V3, stern: [0, QUEEN_DECK, STERN] as V3,
  size: { beam: 2 * HW, guards: 2 * GW, boxes: 2 * PB.x1, length: BOW - STERN, stackTop: QUEEN_DECK + STK.top + 1.0 },
};

/** the kit sea's foam round a Queen at the origin: the hull (two capsules, the fine bow) and the two paddle wheels */
export const QUEEN_FOAM: Foam[] = [
  { a: [0, -15.4], b: [0, 6.4], r: 5.05 },
  { a: [0, 6.4], b: [0, 14.2], r: 3.1 },
  { a: [-6.6, PB.z - 8.0], b: [-6.35, PB.z + 2.4], r: 1.25 },
  { a: [6.6, PB.z - 8.0], b: [6.35, PB.z + 2.4], r: 1.25 },
];
/** the kit sea's wake for a Queen at the origin under way (bow +z); push it into sea.wakes */
export const QUEEN_WAKE = { c: [0, -0.8] as V2, dir: [0, 1] as V2, L: 30.0, B: 10.4, vel: 2.4 };   // its spindle's bow sits inside the stem: the bow wave (waterFx) is drawn as geometry
/** foam and wake for a Queen moved to (x, z) (heading +z); vel 0 = stopped (the wreck drifting: use ~0.3) */
export function queenSea(x = 0, z = 0, vel = 2.4) {
  return {
    foam: QUEEN_FOAM.map((f) => ({ a: [f.a[0] + x, f.a[1] + z] as V2, b: [f.b[0] + x, f.b[1] + z] as V2, r: f.r })),
    wake: { ...QUEEN_WAKE, c: [QUEEN_WAKE.c[0] + x, QUEEN_WAKE.c[1] + z] as V2, vel },
  };
}

// ---------------- paint ----------------
const memo = new Map<string, THREE.Material>();
const once = <M extends THREE.Material>(k: string, f: () => M): M => { let m = memo.get(k); if (!m) { m = f(); memo.set(k, m); } return m as M; };
const PH_GLASS = () => once("phglass", () => new THREE.MeshStandardMaterial({ color: "#5a8fc0", roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false }));
const f3 = (n: number) => n.toFixed(3);
/** paint by position: `code` changes diffuseColor.rgb from vec3 p, the point in the mesh's own frame (the merged parts are
 *  built in the boat's frame, so p.y is the height over the main deck). For wear, soot and painted bands. */
const qpatch = <M extends THREE.MeshStandardMaterial>(m: M, key: string, code: string): M => {
  const ob = m.onBeforeCompile.bind(m), ok = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { ob(sh, r);
    sh.vertexShader = "varying vec3 vQP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vQP = position;");
    sh.fragmentShader = "varying vec3 vQP;\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n { vec3 p = vQP; ${code} }`); };
  m.customProgramCacheKey = () => ok() + "|" + key; return m;
};
/** the violet shade: where the sun does not reach (under the decks, the faces turned from the sun) the fill turns cool
 *  violet and a little deeper, so the warm sunlit gold and red stand out against blue-violet shadow, never grey-black */
const VIO = { value: 1 };
const vioMemo = new Map<THREE.Material, THREE.Material>();
const vio = (m: THREE.Material): THREE.Material => {
  if (!(m as THREE.MeshStandardMaterial).isMeshStandardMaterial || m.userData.vio) return m;
  let c = vioMemo.get(m); if (c) return c;
  c = m.clone(); c.userData = { ...m.userData, vio: true };
  c.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); sh.uniforms.uVio = VIO;
    sh.fragmentShader = "uniform float uVio;\n" + sh.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      { float dl = dot(reflectedLight.directDiffuse, vec3(0.3333)), al = dot(diffuseColor.rgb, vec3(0.3333)) + 0.03;
        float shd = (1.0 - smoothstep(0.06, 0.5, dl / al)) * uVio;
        reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(0.7, 0.68, 1.08), shd);
        reflectedLight.indirectSpecular *= mix(1.0, 0.75, shd); }`); };
  c.customProgramCacheKey = () => m.customProgramCacheKey() + "|vio";
  vioMemo.set(m, c); return c;
};
/** a window pane: the room behind it, cream curtains drawn back with red tie-backs under a red valance, a sky glint;
 *  lit = a lamp burning inside (warm glow) */
const winTex = (lit: boolean) => canvasTex(128, 256, (c) => {
  const gr = c.createLinearGradient(0, 0, 0, 256);
  if (lit) { gr.addColorStop(0, "#ffd27a"); gr.addColorStop(0.6, "#f6a24a"); gr.addColorStop(1, "#c8682e"); } else { gr.addColorStop(0, "#28305a"); gr.addColorStop(0.55, "#3a4678"); gr.addColorStop(1, "#4a4a72"); }
  c.fillStyle = gr; c.fillRect(0, 0, 128, 256);
  if (!lit) { c.fillStyle = "rgba(200,225,255,0.22)"; c.beginPath(); c.moveTo(40, 256); c.lineTo(128, 70); c.lineTo(128, 120); c.lineTo(64, 256); c.fill(); }
  for (const s of [-1, 1]) { c.save(); if (s > 0) { c.translate(128, 0); c.scale(-1, 1); }
    c.fillStyle = "#f2e4c2"; c.beginPath(); c.moveTo(0, 0); c.lineTo(50, 0); c.quadraticCurveTo(40, 90, 22, 150); c.quadraticCurveTo(34, 210, 36, 256); c.lineTo(0, 256); c.fill();
    c.strokeStyle = "rgba(150,110,70,0.55)"; c.lineWidth = 3; c.beginPath(); c.moveTo(26, 8); c.quadraticCurveTo(22, 90, 14, 148); c.moveTo(14, 156); c.quadraticCurveTo(22, 210, 22, 252); c.stroke();
    c.fillStyle = "#b8273d"; c.fillRect(6, 144, 26, 12); c.restore(); }
  c.fillStyle = "#9e2236"; c.fillRect(0, 0, 128, 22); c.fillStyle = "#e8b84a"; c.fillRect(0, 20, 128, 4);
});
const Q = {
  /** iron plating of the hull: black-blue plates with seams, a green-brown tide line at the water and rust-water streaks
   *  running down from the guard */
  hull: () => once("hull", () => { const m = paintedWood({ base: "#22304e", metres: 2.4, width: 0.42, len: 2.4, nails: false, knots: 0, grain: 0, edge: 0.08, variation: 0.04, seamWidth: 0.014, relief: 0.8, seed: 41 }); m.roughness = 0.5;
    return qpatch(m, "qhull", `float tide = 1.0 - smoothstep(-0.34, -0.17, p.y);
      float cz = p.z * 2.1 + p.x * 0.31, k = fract(sin(floor(cz) * 91.7) * 43758.5453), fx = fract(cz);
      float str = step(0.5, k) * smoothstep(0.02, 0.06, fx) * (1.0 - smoothstep(0.14 + 0.2 * k, 0.2 + 0.2 * k, fx)) * smoothstep(-0.32 + 0.24 * fract(k * 13.1), 0.0, p.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.034, 0.046, 0.026), tide * 0.8);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.058, 0.04), str * 0.55);`); }),
  navy: () => once("navy", () => paintedMetal("#273a62", { rough: 0.5, metal: 0.1 })),
  navyDk: () => once("navyDk", () => paintedMetal("#1c2846", { rough: 0.55, metal: 0.1 })),
  /** the guard's fascia: navy with dark water stain along its foot and pale scrapes where the landings rubbed it */
  guard: () => once("guard", () => qpatch(paintedMetal("#273a62", { rough: 0.5, metal: 0.1 }), "qguard", `
      float k = fract(sin(floor(p.z * 0.7 + p.x * 0.23) * 57.3) * 43758.5453), u = fract(p.z * 0.7 + p.x * 0.23);
      float scr = step(0.62, k) * (1.0 - smoothstep(0.3, 0.42, abs(u - 0.5))) * (1.0 - smoothstep(0.012, 0.03, abs(p.y + 0.12 + 0.1 * k - 0.04 * u)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.29, 0.38), scr * 0.55);
      diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(-0.34, -0.2, p.y));`)),
  crimson: () => once("crim", () => flatPaint("#b8273d", 0.55)),
  crimsonDk: () => once("crimDk", () => flatPaint("#8e1b2e", 0.6)),
  /** the rub stripe: crimson with darker scuffs where it takes the knocks */
  stripe: () => once("stripe", () => qpatch(flatPaint("#b8273d", 0.6), "qstripe", `
      float u = p.z * 0.55 + p.x * 0.19, k = fract(sin(floor(u) * 37.1) * 43758.5453), fu = fract(u);
      float sc = step(0.5, k) * (1.0 - smoothstep(0.18, 0.3, abs(fu - 0.3 - 0.4 * k)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.012, 0.014), sc * 0.6);`)),
  /** crimson clapboard with a lighter frieze band under the eaves and a little grime toward the floor */
  siding: (bot: number, top: number) => once(`siding${bot}_${top}`, () => qpatch(paintedWood({ base: "#b42a3e", metres: 1.5, width: 0.17, len: 0, nails: false, knots: 0, grain: 0.12, edge: 0.13, seamWidth: 0.01, seed: 31 }), `qsid${bot}_${top}`, `
      float band = smoothstep(${f3(top - 0.52)}, ${f3(top - 0.49)}, p.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + vec3(0.05, 0.012, 0.008), band);
      diffuseColor.rgb *= mix(0.84, 1.0, smoothstep(${f3(bot)}, ${f3(bot + 0.7)}, p.y));`)),
  cream: () => once("cream", () => flatPaint("#f4e6c4", 0.6)),
  /** the canvas-covered roof: wide cloths with clear seams and laps */
  roof: () => once("roof", () => paintedWood({ base: "#dac9a3", metres: 3.6, width: 0.6, len: 3.6, nails: false, knots: 0, grain: 0.35, edge: 0.07, variation: 0.06, seamWidth: 0.02, seam: "#8e7b5a", seed: 33 })),
  /** two golds: the bright leaf on the crowns, stars and arches; an older, duller gilt low down where hands and water reach */
  gold: () => once("gold", () => new THREE.MeshStandardMaterial({ color: "#f4c040", roughness: 0.36, metalness: 0.4, emissive: new THREE.Color("#6a3c00"), emissiveIntensity: 0.26 })),
  goldOld: () => once("goldOld", () => new THREE.MeshStandardMaterial({ color: "#cf9c3a", roughness: 0.52, metalness: 0.28, emissive: new THREE.Color("#3e2200"), emissiveIntensity: 0.18 })),
  brass: K.brass, brassDk: K.brassDk,
  boiler: () => once("boiler", () => paintedMetal("#8994a6", { rough: 0.3, metal: 0.32 })),
  ironDk: K.ironDk, glass: K.glass,
  /** stacks: blue-black iron with the soot of the fires climbing dark brown-black to the crown, y0..y1 in the mesh's frame */
  stack: (y0 = 12.6, y1 = 17.4) => once(`stk${y0}_${y1}`, () => qpatch(paintedMetal("#30333f", { rough: 0.55, metal: 0.08 }), `qstk${y0}_${y1}`, `
      float s = smoothstep(${f3(y0)}, ${f3(y1)}, p.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.007, 0.005), s * 0.95);`)),
  /** the deck: honey planks, butt joints as one dark seam line (no nails, no knots) */
  deck: () => once("deck", () => paintedWood({ base: "#d8ae76", metres: 1.8, width: 0.2, len: 2.6, grain: 1, variation: 0.08, edge: 0.18, knots: 0, nails: false, vertical: true, seamWidth: 0.012, seed: 43 })),
  /** the fire front and smoke box: navy gone brown and sooty, soot licking up over each fire door, the top smoked dark */
  sooty: () => once("sooty", () => qpatch(paintedMetal("#5a5266", { rough: 0.62, metal: 0.1 }), "qsooty", `
      float dx = min(min(abs(p.x + 2.1), abs(p.x + 0.7)), min(abs(p.x - 0.7), abs(p.x - 2.1)));
      float yy = p.y - 0.7;
      float tongue = (1.0 - smoothstep(0.1, 0.34, dx + 0.14 * clamp(yy, 0.0, 1.5))) * smoothstep(-0.04, 0.06, yy) * (1.0 - smoothstep(0.25, 1.45, yy));
      float top = smoothstep(2.3, 3.05, p.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.008, 0.006, 0.005), clamp(max(tongue * 0.9, top * 0.72), 0.0, 1.0));`)),
  /** the stokers' iron floor: brownish iron, black with coal dust toward the fires */
  floor: () => once("qfloor", () => qpatch(paintedMetal("#8a7666", { rough: 0.72, metal: 0.1 }), "qfloor", `
      float n = 1.0 - smoothstep(${f3(BF + 0.1)}, ${f3(BF + 0.9)}, p.z);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.035, 0.03), n * 0.55);`)),
  soot: () => once("soot", () => flatPaint("#2c2a2e", 0.9)),
  doorBlack: () => once("doorBlack", () => flatPaint("#141418", 0.9)),
  win: () => once("win", () => new THREE.MeshStandardMaterial({ map: winTex(false), roughness: 0.2, metalness: 0.1 })),
  winLit: () => once("winLit", () => { const t = winTex(true); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: "#ffffff", emissiveIntensity: 0.6, roughness: 0.3 }); }),
  /** frosted transom glass with an etched fan of rays */
  frost: () => once("frost", () => new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(256, 64, (c) => {
    c.fillStyle = "#dfe7ee"; c.fillRect(0, 0, 256, 64); c.strokeStyle = "rgba(120,140,170,0.6)"; c.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8); c.beginPath(); c.moveTo(128, 64); c.lineTo(128 - Math.cos(a) * 140, 64 - Math.sin(a) * 120); c.stroke(); } }) })),
  bale: () => once("bale", () => flatPaint("#efe3c4", 0.9)), bale2: () => once("bale2", () => flatPaint("#e4d3ad", 0.9)),
  strap: () => once("strap", () => flatPaint("#6a4426", 0.7)),
  log: () => once("log", () => flatPaint("#7a5536", 0.85)), log2: () => once("log2", () => flatPaint("#8e6a44", 0.85)),
  rope: () => once("qrope", () => flatPaint("#b48c56", 0.85)),
  tarp: () => once("tarp", () => flatPaint("#9a8f62", 0.9)),
  white: () => once("water", () => { const m = flatPaint("#f4fbff", 0.55); m.emissive = new THREE.Color("#2a4250"); m.emissiveIntensity = 0.5; return m; }),
  ember: () => once("ember", () => new THREE.MeshStandardMaterial({ color: "#ff8a2a", emissive: "#ff5a10", emissiveIntensity: 2.2, roughness: 0.8 })),
};

// ---------------- the heat: a ramp from cold iron through dull red to cherry red with a hot orange core ----------------
/** a heat mask (white = hottest) drawn on a canvas, linear */
const heatTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
};
const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 1) => {
  g.save(); g.translate(x, y); g.scale(rx, ry); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.45, `rgba(255,255,255,${a * 0.72})`); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
};
/** iron that heats with HEAT.value: the map says where (white = right over the fire) */
const heatMat = (HEAT: { value: number }, map: THREE.Texture, color = "#8994a6", rough = 0.3, metal = 0.32) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: "#ffffff", emissiveMap: map });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHeat = HEAT;
    sh.fragmentShader = "uniform float uHeat;\n" + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float hm = clamp(texture2D(emissiveMap, vEmissiveMapUv).r * (0.12 + 0.98 * uHeat) * smoothstep(0.0, 0.12, uHeat), 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.025, 0.02), smoothstep(0.06, 0.4, hm));`)
      .replace("#include <emissivemap_fragment>", `
        vec3 hc = mix(vec3(0.0), vec3(0.2, 0.008, 0.002), smoothstep(0.05, 0.28, hm));
        hc = mix(hc, vec3(0.62, 0.02, 0.012), smoothstep(0.28, 0.6, hm));
        hc = mix(hc, vec3(0.95, 0.07, 0.035), smoothstep(0.6, 0.85, hm));
        hc = mix(hc, vec3(1.0, 0.2, 0.06), smoothstep(0.85, 1.0, hm));
        totalEmissiveRadiance = hc * 1.15;`);
  };
  m.customProgramCacheKey = () => "qheat";
  return m;
};

// ---------------- merged geometry: hundreds of small parts as one mesh per paint ----------------
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")), _s);
class Bag {
  private L = new Map<THREE.Material, THREE.BufferGeometry[]>();
  /** adds a geometry (consumed) placed by the matrix */
  add(g: THREE.BufferGeometry, m: THREE.Material, M?: THREE.Matrix4) {
    const q = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") q.deleteAttribute(k);
    q.clearGroups(); if (M) q.applyMatrix4(M);
    let a = this.L.get(m); if (!a) { a = []; this.L.set(m, a); } a.push(q); return this;
  }
  /** box centred at (x, y, z) in frame F, rotated (YXZ) */
  bc(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, F?: THREE.Matrix4, rx = 0, ry = 0, rz = 0, r = 0) {
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
    const M = mat4(x, y, z, rx, ry, rz); if (F) M.premultiply(F); return this.add(g, m, M);
  }
  /** box with its bottom at y */
  b(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0, F?: THREE.Matrix4) { return this.bc(w, h, d, m, x, y + h / 2, z, F, 0, 0, 0, r); }
  /** vertical cylinder from its base */
  c(r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 16, F?: THREE.Matrix4) {
    const M = mat4(x, y + h / 2, z); if (F) M.premultiply(F); return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), m, M);
  }
  /** a rod between two points */
  rod(a: V3, b: V3, r: number, m: THREE.Material, seg = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const M = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), _s);
    return this.add(new THREE.CylinderGeometry(r, r, L, seg), m, M);
  }
  flush(p: THREE.Object3D, cast = true) {
    for (const [m, gs] of this.L) { const g = mergeGeometries(gs, false); if (g) p.add(mesh(g, m, cast)); }
    this.L.clear(); return p;
  }
}

// ---------------- small builders ----------------
const shapeOf = (pts: V2[]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const ring = (outer: V2[], inner: V2[]) => { const s = shapeOf(outer); s.holes.push(new THREE.Path(inner.map(([x, y]) => new THREE.Vector2(x, y)).reverse())); return s; };
/** a flat plan shape (x, z) extruded downward from y = top by `depth` */
const slab = (s: THREE.Shape, depth: number, curve = 24) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: curve }); g.rotateX(Math.PI / 2); return g; };
/** a deck outline (plan) with a straight front at zf, straight sides to zs and a round stern to ze */
function outline(hw: number, zf: number, zs: number, ze: number, n = 7): V2[] {
  const sb: V2[] = [[hw, zf], [hw, zs]];
  for (let i = 1; i <= n; i++) { const t = i / n; sb.push([hw * (1 - t * t), (1 - t) ** 2 * zs + (1 - (1 - t) ** 2) * ze]); }
  const pb = sb.slice(0, -1).reverse().map(([x, z]) => [-x, z] as V2);
  return [...sb, ...pb];
}
/** a shape in the (u, v) plane turned to stand on a side face: u along -z (+x side) or +z (-x side), extruded outward */
const sideGeo = (s: THREE.Shape, depth: number, sx: number, bevel = 0) => {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 40 });
  g.rotateY(sx * Math.PI / 2); return g;
};
const star = (ro: number, ri: number) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? ri : ro; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; };
const latheGeo = (prof: V2[], seg: number, phi0 = 0, phiL = Math.PI * 2) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg, phi0, phiL);

/** an ornate rail from a to b (plan points) standing at y: square posts with flat gold caps, a gold top rail, a navy
 *  bottom rail and thin gold balusters between (lines, not dots) */
function ornRail(B: Bag, a: V2, b: V2, y: number, o: { h?: number; bal?: boolean; post?: number; top?: THREE.Material; balM?: THREE.Material; postM?: THREE.Material } = {}) {
  const h = o.h ?? 0.95, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return;
  const F = mat4(a[0], y, a[1], 0, Math.atan2(dx, dz), 0), top = o.top ?? Q.gold(), pm = o.postM ?? Q.navy(), bm = o.balM ?? Q.gold();
  B.bc(0.11, 0.08, L + 0.06, top, 0, h - 0.04, L / 2, F, 0, 0, 0, 0.02);
  B.bc(0.07, 0.06, L, pm, 0, 0.13, L / 2, F);
  if (o.bal !== false) B.bc(0.05, 0.05, L, pm, 0, h - 0.17, L / 2, F);
  const n = Math.max(1, Math.round(L / (o.post ?? 1.6)));
  for (let i = 0; i <= n; i++) { const z = (L * i) / n; B.bc(0.11, h - 0.06, 0.11, pm, 0, (h - 0.06) / 2, z, F); B.bc(0.15, 0.05, 0.15, top, 0, h + 0.02, z, F); }
  if (o.bal !== false) { const m = Math.max(2, Math.round(L / 0.17)); for (let i = 1; i < m; i++) { const z = (L * i) / m; if (Math.abs(((z / L) * n) % 1) < 0.06 || Math.abs(((z / L) * n) % 1) > 0.94) continue; B.bc(0.032, h - 0.34, 0.032, bm, 0, 0.16 + (h - 0.34) / 2, z, F); } }
}
/** gingerbread under a deck edge between two posts: a board with a shallow arched opening, with a gold edge */
function arch(B: Bag, a: V2, b: V2, yTop: number, h: number, m: THREE.Material, edge: THREE.Material) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.4) return;
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, -h); s.absellipse(L / 2, -h, L / 2 - 0.02, h * 0.78, 0, Math.PI, false); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 20 });
  g.rotateY(-Math.PI / 2);   // shape u -> +z of the frame
  const F = mat4(a[0], yTop, a[1], 0, Math.atan2(dx, dz), 0); B.add(g, m, F.clone().multiply(mat4(0.025, 0, 0)));
  // the gold bead along the arch
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) { const t = Math.PI * (i / 20); pts.push(new THREE.Vector3(0, -h + Math.sin(t) * h * 0.78, L / 2 + Math.cos(t) * (L / 2 - 0.02))); }
  B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.03, 6, false), edge, F);
}

/** a flag on a pole: a cloth grid streaming aft (-z) that waves in update(t); swallowtail cut by alpha */
type Flag = { mesh: THREE.Mesh; base: Float32Array; W: number; amp: number; ph: number };
function flag(W: number, H: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, tail = false) {
  const geo = new THREE.PlaneGeometry(W, H, 18, 6); geo.translate(W / 2, -H / 2, 0);
  const tx = canvasTex(512, Math.round((512 * H) / W), (g) => { const w = 512, h = Math.round((512 * H) / W); draw(g, w, h);
    if (tail) { g.globalCompositeOperation = "destination-out"; g.beginPath(); g.moveTo(w, 0); g.lineTo(w * 0.72, h / 2); g.lineTo(w, h); g.fill(); g.globalCompositeOperation = "source-over"; } });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.85, alphaTest: 0.5 }));
  m.castShadow = true; m.rotation.y = Math.PI / 2; m.userData.noInk = true;
  return { mesh: m, base: (geo.attributes.position.array as Float32Array).slice(), W, amp: 0.1 + 0.06 * W, ph: Math.random() * 0 + W } as Flag;
}
const houseFlag = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#b8273d"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#f2be3c"; g.fillRect(0, h * 0.08, w, h * 0.07); g.fillRect(0, h * 0.85, w, h * 0.07);
  // a gold crown in the middle: band, three points
  const cx = w * 0.42, cy = h * 0.52, s = h * 0.26;
  g.fillStyle = "#f2be3c"; g.beginPath(); g.moveTo(cx - s, cy + s * 0.5); g.lineTo(cx - s * 1.05, cy - s * 0.55); g.lineTo(cx - s * 0.5, cy - s * 0.05); g.lineTo(cx, cy - s * 0.8);
  g.lineTo(cx + s * 0.5, cy - s * 0.05); g.lineTo(cx + s * 1.05, cy - s * 0.55); g.lineTo(cx + s, cy + s * 0.5); g.closePath(); g.fill();
  g.fillRect(cx - s, cy + s * 0.6, s * 2, s * 0.28);
  g.strokeStyle = "#7a1424"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
};

// ---------------- the burst boiler (wreck): the back of the drum, the front plates peeled open like a burst can ----------------
function tornDrum(G: THREE.Group, x: number, r: () => number) {
  const iron = Q.boiler(), soot = once("sootIn", () => new THREE.MeshStandardMaterial({ color: "#4a3a34", roughness: 0.95, side: THREE.BackSide }));
  const LB = 1.7, L2 = BL - LB, back = new THREE.CylinderGeometry(BR, BR, L2, 40, 1, true);
  for (const m of [iron, soot]) { const o = mesh(back, m); o.rotation.x = Math.PI / 2; o.position.set(x, BY, BF - LB - L2 / 2); G.add(o); }
  const bh = mesh(new THREE.CircleGeometry(BR, 32), iron); bh.position.set(x, BY, BF - BL); bh.rotation.y = Math.PI; G.add(bh);
  const ih = mesh(new THREE.CircleGeometry(BR - 0.01, 32), soot); ih.position.set(x, BY, BF - BL + 0.02); ih.rotation.y = Math.PI; G.add(ih);
  // the front of the drum burst: nine plates torn along their seams and peeled outward like a trumpet, jagged ends
  const n = 9, D = (Math.PI * 2) / n, peel = [0.55, 0.95, 1.25, 0.8, 0, 1.1, 0.7, 0.45, 0.65], len = [1.5, 1.3, 1.6, 1.2, 0, 1.4, 1.65, 1.5, 1.3];
  for (let k = 0; k < n; k++) { if (!len[k]) continue;
    const th = k * D + D / 2 + 0.25, L = len[k], geo = new THREE.CylinderGeometry(BR, BR, L, 5, 3, true, th - D / 2 + 0.035, D - 0.07);
    geo.rotateX(Math.PI / 2); geo.translate(0, 0, L / 2);
    const P = geo.attributes.position as THREE.BufferAttribute;   // a jagged torn end, the plate curling outward toward it
    for (let i = 0; i < P.count; i++) { const z = P.getZ(i), u = z / L, k2 = 1 + 0.12 * u * u; P.setX(i, P.getX(i) * k2); P.setY(i, (P.getY(i)) * k2); if (z > L - 0.01) P.setZ(i, z - r() * 0.45); }
    geo.computeVertexNormals();
    const S = new THREE.Group(); S.position.set(x + BR * Math.sin(th), BY - BR * Math.cos(th), BF - LB); S.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(th), Math.sin(th), 0), peel[k]); G.add(S);
    for (const m of [iron, soot]) { const o = mesh(geo, m); o.position.set(-BR * Math.sin(th), BR * Math.cos(th), 0); S.add(o); }
  }
  const ring = mesh(new THREE.TorusGeometry(BR + 0.016, 0.035, 6, 40), Q.brass()); ring.position.set(x, BY, BF - LB); G.add(ring);
}

// ---------------- the hero part: the boiler battery ----------------
function boilers(G: THREE.Group, wreck: boolean, HEAT: { value: number }) {
  const B = new Bag(), r0 = rng(23);
  // heat masks: bellies (u around the lower half, v along the drum, front = top of the canvas), head halves, crown plate
  const mBelly = heatMat(HEAT, heatTex(256, 256, (g) => { blob(g, 128, 30, 92, 200); blob(g, 128, 20, 52, 110, 0.7); }));
  // the crown plate over the doors heats as ONE long band (hottest along its lower edge, soft at the ends), never as spots
  const mBand = heatMat(HEAT, heatTex(512, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "#fff"); g.fillStyle = gr; g.fillRect(14, 0, 484, 64);
    const ge = g.createLinearGradient(0, 0, 512, 0); ge.addColorStop(0, "#000"); ge.addColorStop(0.08, "rgba(0,0,0,0)"); ge.addColorStop(0.92, "rgba(0,0,0,0)"); ge.addColorStop(1, "#000"); g.fillStyle = ge; g.fillRect(0, 0, 512, 64); }), "#4e4c58", 0.5, 0.2);
  const iron = Q.boiler();
  BX.forEach((x, i) => {
    const torn = wreck && i === 2;
    // the drum: upper half, the hot front of the lower half, the rest of the lower half
    if (!torn) {
      const hot = mesh(new THREE.CylinderGeometry(BR, BR, LG, 48, 1, true, -Math.PI, Math.PI * 2), mBelly); hot.rotation.x = Math.PI / 2; hot.position.set(x, BY, BF - LG / 2); G.add(hot);
      const lo = mesh(new THREE.CylinderGeometry(BR, BR, BL - LG, 40, 1, true), iron); lo.rotation.x = Math.PI / 2; lo.position.set(x, BY, BF - LG - (BL - LG) / 2); G.add(lo);
      // the round heads stand hidden behind the one flat fire-front plate (below); bands round the drum, the back head
      for (const z of [BF - 0.3, BF - LG, BF - BL + 0.18]) B.add(new THREE.CylinderGeometry(BR + 0.016, BR + 0.016, 0.07, 40, 1, true), Q.brassDk(), mat4(x, BY, z, Math.PI / 2));
      B.add(new THREE.CircleGeometry(BR, 32), iron, mat4(x, BY, BF - BL, 0, Math.PI));
      B.add(new THREE.CircleGeometry(BR, 32), wreck ? Q.soot() : iron, mat4(x, BY, BF));   // the plain front head (seen only on the wreck)
      // a neck up to the steam drum
      B.c(0.12, 0.12, 0.3, Q.boiler(), x, BY + BR - 0.06, 2.2, 14);
    }
    if (torn) tornDrum(G, x, r0);
    // the iron saddle under the back half, the leg down to the mud drum
    for (const zz of [1.3, 0.35]) { B.b(BR * 2 + 0.06, 0.12, 0.2, Q.ironDk(), x, BY - BR - 0.1, zz); B.b(0.5, BY - BR - 0.1, 0.16, Q.navyDk(), x, 0, zz, 0.02); }
    B.c(0.1, 0.1, BY - BR - 0.35, Q.ironDk(), x, 0.35, -0.2, 12);
  });
  // THE FIRE FRONT: one flat sooty iron plate across all four boilers (hiding their round heads), long gilt straps
  if (!wreck) { B.b(5.94, 1.2, 0.1, Q.sooty(), 0, BY - BR - 0.06, BF + 0.07, 0.02);
    for (const y of [BY - BR + 0.06, BY - 0.02, BY + BR - 0.12]) B.b(5.98, 0.065, 0.05, Q.brassDk(), 0, y, BF + 0.13, 0.012);
    for (const sx of [-1, 1]) B.b(0.08, 1.22, 0.06, Q.brassDk(), sx * 2.95, BY - BR - 0.07, BF + 0.13, 0.015);
    // one long brass handrail across the plate on its brackets
    B.add(new THREE.CylinderGeometry(0.03, 0.03, 4.6, 10), Q.brass(), mat4(0.25, BY + 0.24, BF + 0.3, 0, 0, Math.PI / 2));
    for (const x of [-2.0, 0.25, 2.5]) B.b(0.05, 0.05, 0.2, Q.brassDk(), x, BY + 0.215, BF + 0.2);
    // the water gauge glass at the port end: a tall tube, the water standing low in it, brass cocks top and bottom, guard rods
    const gx = -2.62;
    B.c(0.04, 0.04, 0.72, Q.glass(), gx, BY - 0.42, BF + 0.24, 12); B.c(0.034, 0.034, 0.2, once("gaugeWater", () => flatPaint("#8fd0ee", 0.2)), gx, BY - 0.42, BF + 0.24, 12);
    for (const y of [BY - 0.5, BY + 0.3]) { B.b(0.16, 0.09, 0.16, Q.brass(), gx, y, BF + 0.2, 0.02); B.b(0.2, 0.025, 0.03, Q.brassDk(), gx + 0.12, y + 0.03, BF + 0.26); }
    for (const s of [-1, 1]) B.bc(0.014, 0.74, 0.014, Q.brass(), gx + s * 0.065, BY - 0.05, BF + 0.29); }
  else B.b(2.94, 1.2, 0.1, Q.soot(), -1.5, BY - BR - 0.06, BF + 0.07, 0.02);
  // mud drum across the back, steam drum across the top, the main steam pipe aft, safety valves with levers
  B.add(new THREE.CylinderGeometry(0.3, 0.3, 5.8, 24), Q.ironDk(), mat4(0, 0.36, -0.2, 0, 0, Math.PI / 2));
  for (const sx of [-1, 1]) B.add(new THREE.CircleGeometry(0.3, 24), Q.brass(), mat4(sx * 2.91, 0.36, -0.2, 0, (sx * Math.PI) / 2));
  B.add(new THREE.CylinderGeometry(0.38, 0.38, 6.1, 28), Q.boiler(), mat4(0, BY + BR + 0.5, 2.2, 0, 0, Math.PI / 2));
  for (const x of [-2.8, -1.4, 0, 1.4, 2.8]) B.add(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 28, 1, true), Q.brass(), mat4(x, BY + BR + 0.5, 2.2, 0, 0, Math.PI / 2));
  for (const sx of [-1, 1]) B.add(new THREE.CircleGeometry(0.38, 28), Q.ironDk(), mat4(sx * 3.05, BY + BR + 0.5, 2.2, 0, (sx * Math.PI) / 2));
  B.rod([0, BY + BR + 0.8, 2.0], [0, BY + BR + 0.82, -1.3], 0.09, Q.ironDk(), 14);
  for (const x of [-0.9, 0.9]) { B.c(0.08, 0.07, 0.12, Q.brass(), x, BY + BR + 0.84, 2.2, 14); B.bc(0.03, 0.03, 0.62, Q.ironDk(), x, BY + BR + 0.99, 2.42); B.bc(0.1, 0.1, 0.1, Q.ironDk(), x, BY + BR + 0.99, 2.7, undefined, 0, 0, 0, 0.02); }
  // THE STEAM GAUGE: a big brass gauge on the smoke box facing the stokers, a wide red danger arc, the needle pressed into it
  if (!wreck) { B.add(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 40), Q.brass(), mat4(0, 2.57, BF + 0.08, Math.PI / 2));
    B.add(new THREE.TorusGeometry(0.36, 0.035, 8, 40), Q.brassDk(), mat4(0, 2.57, BF + 0.14));
    B.b(0.14, 0.2, 0.08, Q.brassDk(), 0, 2.02, BF + 0.06, 0.02);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.33, 40), new THREE.MeshStandardMaterial({ roughness: 0.4, map: canvasTex(512, 512, (c) => {
      c.fillStyle = "#f6efd8"; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill();
      const A = (k: number) => Math.PI * (0.75 + 1.5 * k);   // 0..1 round the scale, from lower left clockwise
      c.strokeStyle = "#cf2a1e"; c.lineWidth = 64; c.beginPath(); c.arc(256, 256, 176, A(0.72), A(1)); c.stroke();
      c.strokeStyle = "#2a2622"; c.lineWidth = 8; c.beginPath(); c.arc(256, 256, 214, A(0), A(1)); c.stroke();
      for (let i = 0; i <= 10; i++) { const a = A(i / 10); c.lineWidth = i % 5 ? 7 : 14; c.beginPath(); c.moveTo(256 + 186 * Math.cos(a), 256 + 186 * Math.sin(a)); c.lineTo(256 + 214 * Math.cos(a), 256 + 214 * Math.sin(a)); c.stroke(); }
      c.fillStyle = "#2a2622"; c.textAlign = "center"; c.font = "bold 46px Georgia, serif"; c.fillText("STEAM", 256, 372); c.font = "bold 40px Georgia, serif";
      for (const [k, t] of [[0, "0"], [0.5, "100"], [1, "200"]] as [number, string][]) { const a = A(k); c.fillText(t, 256 + 138 * Math.cos(a), 256 + 138 * Math.sin(a) + 14); }
      const an = A(0.9); c.strokeStyle = "#14110f"; c.lineWidth = 16; c.lineCap = "round"; c.beginPath(); c.moveTo(256 - 40 * Math.cos(an), 256 - 40 * Math.sin(an)); c.lineTo(256 + 200 * Math.cos(an), 256 + 200 * Math.sin(an)); c.stroke();
      c.fillStyle = "#c9a04a"; c.beginPath(); c.arc(256, 256, 22, 0, 7); c.fill(); }) }));
    dial.position.set(0, 2.57, BF + 0.135); G.add(dial);
    // THE CHEAT: the safety valve on the smoke box top, its lever lashed down with rope and an extra weight hung on its end
    B.c(0.11, 0.08, 0.12, Q.brass(), 1.75, 3.0, BF - 0.05, 16); B.b(0.08, 0.1, 0.08, Q.brassDk(), 1.75, 3.08, BF - 0.05, 0.01);
    B.rod([1.62, 3.13, BF - 0.05], [3.65, 3.07, BF - 0.05], 0.03, Q.ironDk(), 8);
    B.add(latheGeo([[0, -0.16], [0.1, -0.14], [0.15, -0.05], [0.14, 0.05], [0.08, 0.12], [0, 0.14]], 14), Q.ironDk(), mat4(2.75, 2.84, BF - 0.05));      // its own ball weight
    B.rod([2.75, 3.08, BF - 0.05], [2.75, 2.97, BF - 0.05], 0.012, Q.ironDk(), 5);
    B.rod([3.55, 3.06, BF - 0.05], [3.58, 2.55, BF - 0.02], 0.015, Q.ironDk(), 5);                                                                     // the hung extra: a pig of iron
    B.bc(0.42, 0.16, 0.16, once("pigIron", () => paintedMetal("#56535e", { rough: 0.8, metal: 0.1 })), 3.58, 2.46, BF - 0.02, undefined, 0, 0.3, 0.08, 0.03);
    for (const dx of [-0.02, 0.03]) B.rod([3.42 + dx, 3.12, BF - 0.05 + dx], [3.62 + dx * 2, 0.06, BF + 0.62], 0.016, K.rope(), 5);                    // the lashing down to a deck ring
    B.add(new THREE.TorusGeometry(0.07, 0.018, 6, 14), Q.ironDk(), mat4(3.63, 0.03, BF + 0.62, Math.PI / 2));
    for (const y of [3.02, 3.08, 3.14]) B.add(new THREE.TorusGeometry(0.05, 0.016, 5, 12), K.rope(), mat4(3.44, y, BF - 0.05, 0, 0, Math.PI / 2)); }
  // the breeching (smoke box) over the front of the drums, its doors with strap hinges, the stack bases
  if (wreck) {   // only the port half of the breeching is left, blackened; a crumpled sheet hangs off its torn end
    B.b(3.0, 0.86, 1.25, Q.soot(), -1.5, 2.14, BF - 0.62, 0.05); B.b(3.04, 0.07, 1.31, Q.brassDk(), -1.5, 2.97, BF - 0.62, 0.02);
    B.bc(1.1, 0.05, 0.9, Q.soot(), 0.25, 2.55, BF - 0.5, undefined, 0.3, 0.4, -1.0, 0.02);
    B.b(1.0, 0.6, 0.05, Q.ironDk(), -2.1, 2.26, BF + 0.03, 0.02);
    const hd = new THREE.Group(); hd.position.set(1.5, 0.08, 7.7); hd.rotation.set(1.3, 0.5, 0.2, "YXZ"); G.add(hd);   // the blown-off head
    const hb = new Bag(); hb.add(new THREE.CylinderGeometry(BR + 0.03, BR + 0.03, 0.1, 40), Q.boiler()); hb.add(new THREE.TorusGeometry(BR + 0.03, 0.03, 6, 40), Q.brass(), mat4(0, 0.05, 0, Math.PI / 2));
    hb.bc(0.26, 0.04, 0.17, Q.ironDk(), 0, 0.07, 0.24, undefined, 0, 0, 0, 0.015); hb.flush(hd);
  } else {
  B.b(6.0, 0.86, 1.25, Q.sooty(), 0, 2.14, BF - 0.62, 0.05);
  B.b(6.08, 0.07, 1.31, Q.brass(), 0, 2.97, BF - 0.62, 0.02); B.b(6.08, 0.06, 1.31, Q.brass(), 0, 2.12, BF - 0.62, 0.02);
  }
  for (const x of [-2.1, -0.7, 0.7, 2.1]) { if (Math.abs(x) < 1 || (wreck && x > 0)) continue; B.b(1.0, 0.6, 0.05, Q.ironDk(), x, 2.26, BF + 0.03, 0.02); for (const yy of [2.36, 2.7]) B.b(0.62, 0.05, 0.03, Q.brassDk(), x - 0.15, yy, BF + 0.07); B.b(0.06, 0.16, 0.05, Q.brass(), x + 0.4, 2.5, BF + 0.08, 0.01); }
  // the furnace: brick setting, iron front with brass trim, four arched fire doors swung open, ash-pit doors
  B.b(5.9, BY - BR + 0.02, LG, K.brick(), 0, 0, BF - LG / 2, 0.02);
  B.b(5.94, BY - BR - 0.12, 0.12, wreck ? Q.ironDk() : Q.sooty(), 0, 0, BF + 0.06, 0.02);
  const band = mesh(new THREE.BoxGeometry(5.94, 0.2, 0.12), mBand); band.position.set(0, BY - BR - 0.04, BF + 0.06); G.add(band);
  B.b(6.02, 0.06, 0.16, Q.brass(), 0, BY - BR - 0.18, BF + 0.08, 0.015); B.b(6.02, 0.06, 0.16, Q.brass(), 0, 0, BF + 0.08, 0.015);
  for (const sx of [-1, 1]) B.b(0.1, BY - BR + 0.02, 0.16, Q.brass(), sx * 2.97, 0, BF + 0.08, 0.015);
  const fireTex = canvasTex(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 210, 10, 128, 170, 180); gr.addColorStop(0, "#fff6c0"); gr.addColorStop(0.35, "#ffc23a"); gr.addColorStop(0.75, "#ff7414"); gr.addColorStop(1, "#b8300c");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#fff0a0"; for (const [x, h] of [[55, 130], [110, 180], [165, 150], [212, 110]]) { c.beginPath(); c.moveTo(x - 28, 256); c.quadraticCurveTo(x - 10, 256 - h * 0.5, x, 256 - h); c.quadraticCurveTo(x + 12, 256 - h * 0.5, x + 28, 256); c.fill(); }
    c.fillStyle = "#3a2018"; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= 256; x += 32) c.quadraticCurveTo(x + 16, 232, x + 32, 248); c.lineTo(256, 256); c.fill(); });
  const fireM = new THREE.MeshStandardMaterial({ color: "#000000", emissiveMap: fireTex, emissive: "#ffffff", emissiveIntensity: 0.85, roughness: 1 });
  const dw = 0.22, dh = 0.3, dy = 0.24;
  const door = new THREE.Shape(); door.moveTo(-dw, 0); door.lineTo(dw, 0); door.lineTo(dw, dh); door.absarc(0, dh, dw, 0, Math.PI, false); door.lineTo(-dw, 0);
  const doorG = new THREE.ExtrudeGeometry(door, { depth: 0.04, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 14 });
  for (const x of BX) {
    if (wreck) { B.add(new THREE.ShapeGeometry(door, 14), Q.doorBlack(), mat4(x, dy, BF + 0.136)); }
    else { const op = new THREE.Mesh(new THREE.ShapeGeometry(door, 14), fireM); op.position.set(x, dy, BF + 0.136); G.add(op); }
    B.add(new THREE.ShapeGeometry(door, 14), Q.brass(), new THREE.Matrix4().compose(new THREE.Vector3(x, dy - 0.035, BF + 0.128), new THREE.Quaternion(), new THREE.Vector3(1.17, 1.13, 1)));
    // the door swung wide open on its hinge (left hinge), strap hinges, a latch
    const open = wreck ? 0.25 : 1.3;
    const F = mat4(x - dw - 0.02, dy, BF + 0.15, 0, open);
    const dg = doorG.clone(); dg.translate(dw, 0, -0.02); B.add(dg, Q.ironDk(), F.clone());
    for (const hy of [0.08, 0.34]) B.bc(0.34, 0.04, 0.012, Q.ironDk(), 0.17, hy, 0.035, F);
    B.bc(0.08, 0.035, 0.02, Q.brass(), 2 * dw - 0.05, 0.22, 0.04, F);
    B.c(0.018, 0.018, 0.5, Q.ironDk(), x - dw - 0.02, dy - 0.02, BF + 0.15, 8);
    // ash-pit door with three long damper slots
    B.b(0.5, 0.14, 0.03, Q.navyDk(), x, 0.05, BF + 0.13, 0.01);
    for (let k = 0; k < 3; k++) B.b(0.1, 0.022, 0.01, Q.doorBlack(), x - 0.15 + k * 0.15, 0.11, BF + 0.146);
  }
  B.flush(G);
  if (!wreck) {
    const fl = new THREE.PointLight("#ff8a3a", 2.2, 6, 2); fl.position.set(0, 0.55, BF + 0.9); G.add(fl);
    const fw = new THREE.PointLight("#ffb070", 3.2, 6.5, 2); fw.position.set(0.3, 1.5, BF + 1.7); G.add(fw);   // the fires' warm wash on the fire front
    const hl = new THREE.PointLight("#ff1e08", 0, 8, 2); hl.position.set(0, 1.0, BF + 1.4); G.add(hl);
    return { fireM, heatLight: hl };
  }
  return { fireM, heatLight: null as THREE.PointLight | null };
}

// ---------------- the paddle boxes and wheels ----------------
let fanTex: THREE.Texture | null = null;
function paddleBox(G: THREE.Group, sx: number, wheels: THREE.Group[], wreck: boolean) {
  const B = new Bag(), R = PB.R, hub = PB.hub, z0 = PB.z, xo = sx * PB.x1;
  // the face: a tall panel with a round top, the inner panel, the housing over the wheel, the end walls
  const face = new THREE.Shape(); face.moveTo(-R, PB.y0); face.lineTo(R, PB.y0); face.lineTo(R, hub); face.absarc(0, hub, R, 0, Math.PI, false); face.lineTo(-R, PB.y0);
  const fg = sideGeo(face, 0.16, sx); B.add(fg, Q.navy(), mat4(sx * (PB.x1 - 0.16), 0, z0));
  B.add(sideGeo(face, 0.1, sx), Q.navyDk(), mat4(sx * PB.x0, 0, z0));
  B.add(new THREE.CylinderGeometry(R, R, PB.x1 - PB.x0, 48, 1, true, 0, Math.PI), Q.navyDk(), mat4(sx * (PB.x0 + PB.x1) / 2, hub, z0, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) B.b(PB.x1 - PB.x0, hub - PB.y0, 0.1, Q.navyDk(), sx * (PB.x0 + PB.x1) / 2, PB.y0, z0 + s * (R - 0.05));
  // the arch moulding, the edge mouldings, the hub line, a gold ridge strip over the housing
  B.add(new THREE.TorusGeometry(R - 0.02, 0.08, 8, 64, Math.PI), Q.gold(), mat4(xo + sx * 0.02, hub, z0, 0, (sx * Math.PI) / 2));
  for (const s of [-1, 1]) B.b(0.1, hub - PB.y0, 0.16, Q.goldOld(), xo + sx * 0.03, PB.y0, z0 + s * (R - 0.08), 0.02);
  B.b(0.1, 0.12, 2 * R - 0.1, Q.goldOld(), xo + sx * 0.03, PB.y0, z0, 0.02);
  B.add(new THREE.TorusGeometry(R + 0.01, 0.06, 6, 64, Math.PI), Q.gold(), mat4(sx * (PB.x0 + 0.05), hub, z0, 0, (sx * Math.PI) / 2));
  // the sunburst: painted wedges in the arch, gold slats along the rays, a gold half sun at the hub
  fanTex ??= canvasTex(512, 512, (c) => {
    const n = 14; c.fillStyle = "#273a62"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI;
      c.fillStyle = i % 2 ? "#f4e2b8" : "#b8273d"; c.beginPath(); c.moveTo(256, 256); c.arc(256, 256, 256, -a0, -a1, true); c.closePath(); c.fill(); }
    const gr = c.createRadialGradient(256, 256, 60, 256, 256, 256); gr.addColorStop(0, "rgba(255,210,120,0.35)"); gr.addColorStop(1, "rgba(255,210,120,0)"); c.fillStyle = gr; c.fillRect(0, 0, 512, 512);
  });
  const fan = new THREE.Mesh(new THREE.CircleGeometry(R - 0.5, 56, 0, Math.PI), new THREE.MeshStandardMaterial({ map: fanTex, roughness: 0.6 }));
  fan.position.set(xo + sx * 0.012, hub + 0.06, z0); fan.rotation.y = (sx * Math.PI) / 2; fan.receiveShadow = true; G.add(fan);
  B.add(new THREE.TorusGeometry(R - 0.48, 0.05, 6, 56, Math.PI), Q.gold(), mat4(xo + sx * 0.03, hub + 0.06, z0, 0, (sx * Math.PI) / 2));
  for (let k = 1; k < 14; k++) { const a = (k / 14) * Math.PI, rm = (R - 0.5 + 1.0) / 2, L = R - 0.5 - 1.0;
    B.bc(0.07, L, 0.07, Q.gold(), xo + sx * 0.04, hub + 0.06 + Math.sin(a) * rm, z0 + Math.cos(a) * rm, undefined, Math.PI / 2 - a); }
  const half = new THREE.Shape(); half.moveTo(1.0, 0); half.absarc(0, 0, 1.0, 0, Math.PI, false); half.lineTo(1.0, 0);
  B.add(sideGeo(half, 0.12, sx, 0.03), Q.gold(), mat4(xo, hub + 0.06, z0));
  const half2 = new THREE.Shape(); half2.moveTo(0.62, 0); half2.absarc(0, 0, 0.62, 0, Math.PI, false); half2.lineTo(0.62, 0);
  B.add(sideGeo(half2, 0.06, sx), Q.crimson(), mat4(xo + sx * 0.165, hub + 0.07, z0));
  // the name board under the fan (gold backing, the painted board), panels below it
  B.b(0.1, 1.02, 6.3, Q.gold(), xo + sx * 0.03, 0.86, z0, 0.03);
  decal(G, img("name_queen.png"), 6.1, 0.89, xo + sx * 0.085, 0.86 + 0.51, z0, (sx * Math.PI) / 2);
  for (const s of [-1, 1]) { B.b(0.06, 0.78, 3.4, Q.crimson(), xo + sx * 0.03, PB.y0 + 0.16, z0 + s * 2.05, 0.02); B.b(0.08, 0.06, 3.5, Q.gold(), xo + sx * 0.04, PB.y0 + 0.92, z0 + s * 2.05, 0.01); B.b(0.08, 0.06, 3.5, Q.goldOld(), xo + sx * 0.04, PB.y0 + 0.13, z0 + s * 2.05, 0.01); }
  // the gold star on top of the arch
  if (!wreck || sx < 0) { B.b(0.5, 0.18, 0.5, Q.gold(), xo - sx * 0.25, hub + R - 0.02, z0, 0.03);
    B.add(sideGeo(star(0.62, 0.27), 0.12, sx, 0.02), Q.gold(), mat4(xo - sx * 0.31, hub + R + 0.72, z0)); }
  B.flush(G);
  // the wheel: two rims, twelve arms each, twelve red buckets, the shaft
  const W = new THREE.Group(); W.position.set(sx * 6.32, hub, z0); G.add(W); wheels.push(W);
  const wb = new Bag(), r = PB.r;
  for (const s of [-1, 1]) { wb.add(new THREE.TorusGeometry(r - 0.25, 0.06, 6, 48), Q.ironDk(), mat4(s * 0.85, 0, 0, 0, Math.PI / 2));
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; wb.bc(0.07, r - 0.3, 0.07, Q.ironDk(), s * 0.85, Math.cos(a) * (r - 0.3) / 2, Math.sin(a) * (r - 0.3) / 2, undefined, a); } }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.13; wb.bc(1.95, 0.6, 0.09, Q.crimson(), 0, Math.cos(a) * (r - 0.3), Math.sin(a) * (r - 0.3), undefined, a); }
  wb.add(new THREE.CylinderGeometry(0.2, 0.2, 2.6, 16), Q.ironDk(), mat4(-sx * 0.6, 0, 0, 0, 0, Math.PI / 2));
  wb.flush(W);
}

// ---------------- crown ornament (between the stacks) ----------------
function crown(s = 1) {
  const G = new THREE.Group(), B = new Bag(), gold = Q.gold();
  B.add(latheGeo([[0.62, 0], [0.66, 0.05], [0.62, 0.1], [0.6, 0.32], [0.64, 0.36], [0.6, 0.4], [0.5, 0.4], [0.5, 0], [0.62, 0]], 32), gold);
  B.add(new THREE.CylinderGeometry(0.615, 0.615, 0.12, 32, 1, true), Q.crimson(), mat4(0, 0.2, 0));
  // five points, each a pointed blade bent slightly out
  const pt = new THREE.Shape(); pt.moveTo(-0.24, 0); pt.quadraticCurveTo(-0.1, 0.18, 0, 0.62); pt.quadraticCurveTo(0.1, 0.18, 0.24, 0); pt.lineTo(-0.24, 0);
  const pg = new THREE.ExtrudeGeometry(pt, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 8 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const M = mat4(Math.sin(a) * 0.58, 0.38, Math.cos(a) * 0.58, 0.14, a); B.add(pg.clone(), gold, M); }
  // the velvet cap and two arches crossing over it, the star on top
  B.add(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), Q.crimson(), new THREE.Matrix4().compose(new THREE.Vector3(0, 0.38, 0), new THREE.Quaternion(), new THREE.Vector3(1, 0.95, 1)));
  for (const a of [0, Math.PI / 2]) B.add(new THREE.TorusGeometry(0.5, 0.05, 6, 24, Math.PI), gold, mat4(0, 0.4, 0, 0, a));
  B.add(latheGeo([[0.0, 0], [0.12, 0.02], [0.08, 0.12], [0, 0.16]], 12), gold, mat4(0, 0.88, 0));
  const st = new THREE.ExtrudeGeometry(star(0.3, 0.13), { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); st.translate(0, 0, -0.035);
  B.add(st, gold, mat4(0, 1.32, 0)); B.add(st.clone(), gold, mat4(0, 1.32, 0, 0, Math.PI / 2));
  B.flush(G); G.scale.setScalar(s); return G;
}

// ---------------- a stack with a gilded feathered crown ----------------
function stackGeo(B: Bag, x: number, y: number, z: number, h: number, r: number, m: THREE.Material = Q.stack()) {
  B.add(latheGeo([[r + 0.16, 0], [r + 0.16, 0.1], [r, 0.26], [r, h], [r - 0.05, h], [r - 0.05, h - 0.4]], 28), m, mat4(x, y, z));
  B.add(new THREE.CircleGeometry(r - 0.04, 24), Q.doorBlack(), mat4(x, y + h - 0.4, z, -Math.PI / 2));
  for (const f of [0.3, 0.58, 0.8]) B.add(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.16, 28), Q.gold(), mat4(x, y + h * f, z));
  // the crown: a flared gold collar and fourteen feathers bent outward
  B.add(latheGeo([[r, 0], [r + 0.09, 0.2], [r + 0.14, 0.28], [r - 0.02, 0.28], [r - 0.02, 0]], 28), Q.gold(), mat4(x, y + h - 0.02, z));
  const fe = new THREE.Shape(); fe.moveTo(-0.13, 0); fe.quadraticCurveTo(-0.14, 0.38, 0, 0.86); fe.quadraticCurveTo(0.14, 0.38, 0.13, 0); fe.lineTo(-0.13, 0);
  const fg = new THREE.ExtrudeGeometry(fe, { depth: 0.035, bevelEnabled: false, curveSegments: 8 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; B.add(fg.clone(), Q.gold(), mat4(x + Math.sin(a) * (r + 0.1), y + h + 0.2, z + Math.cos(a) * (r + 0.1), 0.5, a)); }
}

// ---------------- cargo and clutter: she is a working packet, loaded to the guards ----------------
/** a heap of coal as one faceted mound (big flat facets catching the light, a few big lumps at its foot: no gravel of dots) */
function coalMound(rx: number, rz: number, h: number, seed: number, lumps = true) {
  const G = new THREE.Group(), g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.16 * Math.sin(x * 5.1 + seed) * Math.cos(z * 4.3 - seed * 0.7) + 0.08 * Math.sin(y * 7.3 + seed);
    P.setXYZ(i, x * k * rx, Math.max(0, y) * k * h, z * k * rz); }
  g.computeVertexNormals();
  const m = once("coalM", () => new THREE.MeshStandardMaterial({ color: "#34333f", roughness: 0.45, metalness: 0.15, flatShading: true }));
  G.add(mesh(g, m));
  const r = rng(seed);
  if (lumps) for (const [a, d, s] of [[0.4, 1.05, 0.15], [2.3, 1.1, 0.12], [4.4, 1.0, 0.17]]) { const l = mesh(new THREE.DodecahedronGeometry(s, 0), m); l.position.set(Math.cos(a) * rx * d, s * 0.6, Math.sin(a) * rz * d); l.rotation.set(r() * 3, r() * 3, r() * 3); G.add(l); }
  return G;
}
/** a plank broken off: length along z, width along x, thickness along y, both ends splintered in zigzags */
function jagGeo(L: number, w: number, t: number, r: () => number, ends: [boolean, boolean] = [true, true]) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(L, 0);
  if (ends[1]) { s.lineTo(L - 0.06 - 0.1 * r(), w * 0.22); s.lineTo(L + 0.02, w * 0.42); s.lineTo(L - 0.2 - 0.15 * r(), w * 0.62); s.lineTo(L - 0.05, w * 0.8); s.lineTo(L - 0.3 - 0.2 * r(), w); }
  else s.lineTo(L, w);
  if (ends[0]) { s.lineTo(0.25 + 0.2 * r(), w); s.lineTo(0.04, w * 0.78); s.lineTo(0.18 + 0.1 * r(), w * 0.55); s.lineTo(-0.02, w * 0.36); s.lineTo(0.1, w * 0.16); s.lineTo(0, 0); }
  else s.lineTo(0, w);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.translate(-L / 2, -w / 2, -t / 2);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
}
/** a coal bunker: a plank bin on corner posts with a cap rail and a low front board, heaped above its walls with coal
 *  (one faceted mound; light enough to use four of) */
function bunker(seed: number) {
  const G = new THREE.Group(), B = new Bag(), W = 1.3, D = 1.0, H = 0.5, pl = pine2("#a87444"), post = oak2("#6e4224");
  B.b(W, H, 0.05, pl, 0, 0, -D / 2 + 0.025); for (const sx of [-1, 1]) B.b(0.05, H, D, pl, sx * (W / 2 - 0.025), 0, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.b(0.09, H + 0.08, 0.09, post, sx * W / 2, 0, sz * D / 2, 0.014);
  B.b(W + 0.08, 0.05, 0.1, post, 0, H, -D / 2); for (const sx of [-1, 1]) B.b(0.1, 0.05, D + 0.02, post, sx * W / 2, H, 0);
  B.b(W - 0.06, 0.22, 0.05, pl, 0, 0, D / 2 - 0.02, 0.01);
  B.flush(G); const hp = coalMound(W * 0.46, D * 0.48, 0.66, seed, false); hp.position.set(0, 0.02, -0.03); G.add(hp);
  return G;
}
/** a cotton bale: a pressed cream block with three brown iron straps round it (bottom on y) */
function bale(B: Bag, x: number, y: number, z: number, ry = 0, tone = 0, rx = 0, rz = 0) {
  const F = mat4(x, y + 0.36, z, rx, ry, rz);
  B.add(new RoundedBoxGeometry(1.3, 0.72, 0.7, 2, 0.13), tone ? Q.bale2() : Q.bale(), F);
  for (const u of [-0.42, 0, 0.42]) B.add(new THREE.BoxGeometry(0.055, 0.745, 0.725), Q.strap(), F.clone().multiply(mat4(u, 0, 0)));
}
/** a crib of cordwood: logs laid across (x0..x1) in staggered rows between two plank end walls that hide the log ends,
 *  so it reads as long bark bands, never as a wall of round ends */
function woodpile(B: Bag, x0: number, x1: number, z0: number, z1: number, rows: number, seed: number) {
  const r = rng(seed), L = x1 - x0, xc = (x0 + x1) / 2, R = 0.105;
  for (let k = 0; k < rows; k++) { const y = R + k * R * 1.75, off = (k % 2) * R, last = k === rows - 1;
    for (let z = z0 + R + off + (last ? 0.35 : 0); z <= z1 - R - (last ? 0.5 : 0); z += 2 * R + 0.012)
      B.add(new THREE.CylinderGeometry(R * (0.88 + 0.22 * r()), R * (0.88 + 0.22 * r()), L - 0.03, 7, 1, true), r() < 0.5 ? Q.log() : Q.log2(), mat4(xc + (r() - 0.5) * 0.05, y, z, 0, 0, Math.PI / 2 + (r() - 0.5) * 0.03)); }
  const H = R + rows * R * 1.75 + 0.02, ep = pine2("#a2723f"), post = oak2("#6e4224");
  for (const x of [x0 - 0.035, x1 + 0.035]) { B.b(0.06, H, z1 - z0 + 0.06, ep, x, 0, (z0 + z1) / 2, 0.01);
    for (const z of [z0 - 0.03, z1 + 0.03]) B.b(0.1, H + 0.14, 0.1, post, x, 0, z, 0.015); }
}
function cargo(G: THREE.Group, wreck: boolean, fwdRoof: THREE.Object3D, root: THREE.Object3D) {
  const B = new Bag(), r = rng(91);
  // cotton bales piled on the forward main deck, three high to starboard, two to port (the wreck: blown about, two in the river)
  if (!wreck) {
    for (const [x, z, ry, t] of [[1.95, 8.8, 0.02, 0], [3.35, 8.85, -0.03, 1], [2.0, 9.55, 0, 1], [3.3, 9.6, 0.04, 0]]) bale(B, x, 0, z, ry, t);
    for (const [x, z, ry, t] of [[2.0, 9.15, 0.06, 0], [3.3, 9.25, -0.05, 1]]) bale(B, x, 0.72, z, ry, t);
    bale(B, 2.65, 1.44, 9.2, 0.14, 0);
  } else {
    bale(B, 2.3, 0, 9.0, 0.5, 0, 0, 0.1); bale(B, 3.4, 0.1, 10.2, -0.9, 1, 0.3, 0.4);
    const FB = new Bag(); bale(FB, 10.4, -0.48, 14.5, 0.7, 0, 0.12, -0.18); bale(FB, -6.9, -0.5, 13.0, -0.4, 1, -0.1, 0.15); FB.flush(root);
  }
  for (const [x, z, ry, t] of [[-1.5, 10.35, -0.04, 1], [-1.45, 11.05, 0.05, 0]]) bale(B, x, 0, z, ry, t);
  bale(B, -1.5, 0.72, 10.7, 0.1, 0);
  // cordwood stacked along the guards beside the stoke-hold
  woodpile(B, -6.12, -4.98, 3.5, 6.35, 6, 3); woodpile(B, 4.98, 6.0, 5.55, 6.9, 5, 4);
  // the hawser, coiled down on the forecastle, its end led to the bitts
  { const pts: THREE.Vector3[] = [], n = 5 * 28; for (let i = 0; i <= n; i++) { const a = (i / 28) * Math.PI * 2; pts.push(new THREE.Vector3(1.6 + Math.cos(a) * 0.4, 0.05 + (i / n) * 0.36, 14.55 + Math.sin(a) * 0.4)); }
    B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.048, 6, false), Q.rope());
    B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[2.0, 0.41, 14.55], [2.5, 0.15, 13.6], [2.9, 0.05, 12.4], [3.15, 0.35, 11.7], [3.2, 0.52, 11.55]].map((p) => new THREE.Vector3(...(p as V3)))), 30, 0.045, 6, false), Q.rope()); }
  // a third barrel by the starboard pair, a small crate on it
  { const b3 = barrel2("#9c6634"); b3.position.set(4.72, 0, 4.85); b3.rotation.y = 0.4; G.add(b3);
    B.b(0.5, 0.42, 0.42, pine2("#c79a5e"), 4.72, 0.82, 4.85, 0.01); for (const y of [0.84, 1.18]) B.b(0.53, 0.05, 0.45, oak2("#7a5030"), 4.72, y, 4.85, 0.005); }
  // the fire buckets: a navy board with a gold edge hung off the forward port post, three red buckets with lids on pegs
  { const z = 5.62; B.b(1.5, 0.16, 0.05, Q.navy(), -4.1, 1.82, z, 0.01); B.b(1.54, 0.03, 0.06, Q.goldOld(), -4.1, 1.98, z, 0.005); B.bc(0.05, 0.05, 0.3, Q.ironDk(), -3.38, 1.9, z - 0.12);
    for (const x of [-4.62, -4.1, -3.58]) { B.rod([x, 1.86, z + 0.02], [x, 1.86, z + 0.12], 0.015, Q.ironDk(), 5);
      B.add(latheGeo([[0, 0], [0.12, 0], [0.155, 0.32], [0.16, 0.335], [0, 0.335]], 18), Q.crimson(), mat4(x, 1.36, z + 0.2));
      B.add(new THREE.CylinderGeometry(0.163, 0.163, 0.05, 18, 1, true), Q.goldOld(), mat4(x, 1.6, z + 0.2));
      B.add(new THREE.TorusGeometry(0.15, 0.01, 4, 12, Math.PI), Q.ironDk(), mat4(x, 1.69, z + 0.2)); } }
  // ---- the roof: soot drifted aft from the stacks, vent cowls, a tarpaulined crate, the skylight down the texas ----
  { const soot = canvasTex(256, 256, (c) => { c.clearRect(0, 0, 256, 256);
      for (const u of [69, 187]) for (let k = 0; k < 5; k++) { const x = u + k * 5, y = 205 - k * 38, gr = c.createRadialGradient(x, y, 2, x, y, 46 + k * 8); gr.addColorStop(0, `rgba(42,30,26,${0.8 - k * 0.12})`); gr.addColorStop(0.5, `rgba(42,30,26,${0.45 - k * 0.07})`); gr.addColorStop(1, "rgba(42,30,26,0)");
        c.save(); c.translate(x, y); c.scale(0.8, 1.45); c.translate(-x, -y); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); c.restore(); }
      c.lineCap = "round"; for (const [x, w] of [[60, 9], [78, 6], [178, 8], [196, 6]]) { const gl = c.createLinearGradient(0, 215, 0, 40); gl.addColorStop(0, "rgba(42,30,26,0.55)"); gl.addColorStop(1, "rgba(42,30,26,0)");
        c.strokeStyle = gl; c.lineWidth = w; c.beginPath(); c.moveTo(x, 215); c.quadraticCurveTo(x + 6, 130, x + 14, 40); c.stroke(); } });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ map: soot, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    sp.rotation.x = -Math.PI / 2; sp.position.set(0, HDT + 0.006, 2.6); sp.userData.noInk = true; sp.receiveShadow = true; fwdRoof.add(sp); }
  for (const sx of [-1, 1]) { const x = sx * 4.5, z = -8.2, h = 0.95, R = 0.3;
    B.c(0.17, 0.17, h, Q.cream(), x, HDT, z, 14); B.c(0.24, 0.24, 0.1, Q.navy(), x, HDT, z, 14);
    B.add(new THREE.TorusGeometry(R, 0.17, 10, 10, Math.PI / 2), Q.cream(), mat4(x, HDT + h, z + R, 0, Math.PI / 2));
    B.add(latheGeo([[0.17, 0], [0.22, 0.12], [0.33, 0.3], [0.36, 0.36]], 18), Q.cream(), mat4(x, HDT + h + R, z + R, Math.PI / 2));
    B.add(latheGeo([[0.155, 0.0], [0.2, 0.12], [0.31, 0.3], [0.34, 0.355]], 18), once("cowlIn", () => { const m = flatPaint("#c22a32", 0.6); m.side = THREE.BackSide; return m; }), mat4(x, HDT + h + R, z + R, Math.PI / 2));
    B.add(new THREE.TorusGeometry(0.36, 0.025, 6, 18), Q.goldOld(), mat4(x, HDT + h + R, z + R + 0.36)); }
  { const g = new RoundedBoxGeometry(1.4, 0.85, 1.05, 3, 0.14), P = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (y > 0.2) P.setY(i, y - 0.05 * Math.max(0, Math.cos(x * 2.4)) * Math.max(0, Math.cos(z * 3.0)) - 0.02 * Math.sin(x * 7 + z * 5));
      if (y < -0.25) { P.setX(i, x * 1.06); P.setZ(i, z * 1.06); } }
    g.computeVertexNormals(); B.add(g, Q.tarp(), mat4(4.65, HDT + 0.42, -11.6, 0, 0.2));
    for (const dz of [-0.28, 0.28]) { const F = mat4(4.65, HDT, -11.6, 0, 0.2); const p = (x: number, y: number) => new THREE.Vector3(x, y, dz).applyMatrix4(F).toArray() as V3;
      B.rod(p(-0.76, 0.05), p(-0.7, 0.86), 0.022, Q.rope(), 5); B.rod(p(-0.7, 0.86), p(0.7, 0.86), 0.022, Q.rope(), 5); B.rod(p(0.7, 0.86), p(0.76, 0.05), 0.022, Q.rope(), 5); } }
  { const z = -6.15, L = 5.0; B.b(1.35, 0.22, L, Q.cream(), 0, TXT, z, 0.02);
    for (const sx of [-1, 1]) { B.bc(0.72, 0.05, L - 0.05, Q.glass(), sx * 0.33, TXT + 0.33, z, undefined, 0, 0, -sx * 0.42);
      for (let k = 0; k <= 6; k++) B.bc(0.74, 0.035, 0.05, Q.goldOld(), sx * 0.33, TXT + 0.36, z - L / 2 + 0.05 + (k * (L - 0.1)) / 6, undefined, 0, 0, -sx * 0.42); }
    B.b(0.1, 0.07, L + 0.06, Q.gold(), 0, TXT + 0.46, z, 0.02); }
  void r; B.flush(G);
}

// ---------------- the water she throws at speed ----------------
/** a fat curled bow wave rolling off each side of the stem, a churned white pile under and astern of each paddle box,
 *  arcs of spray sheets flung aft off the wheels; in the boat's frame (the water at y = -QUEEN_DECK) */
const waterV = () => once("waterV", () => { const q = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }); q.emissive = new THREE.Color("#24404c"); q.emissiveIntensity = 0.5; return q; });
function waterFx() {
  const W = new THREE.Group(), wy = -QUEEN_DECK, lobes: THREE.Mesh[] = [], sprays: THREE.Mesh[] = [], m = Q.white();
  const a = new THREE.Vector2(HW, 5.5), b = new THREE.Vector2(HW, 13.2), c = new THREE.Vector2(0, BOW - 0.2);
  const hullAt = (t: number) => { const p = a.clone().multiplyScalar((1 - t) ** 2).add(b.clone().multiplyScalar(2 * t * (1 - t))).add(c.clone().multiplyScalar(t * t));
    const d = b.clone().sub(a).multiplyScalar(2 * (1 - t)).add(c.clone().sub(b).multiplyScalar(2 * t)).normalize(); return { p, n: new THREE.Vector2(d.y, -d.x) }; };
  const NU = 48, NV = 20;
  for (const sx of [-1, 1]) {
    const pos: number[] = [], idx: number[] = [];
    const col: number[] = [], cw = new THREE.Color("#ffffff"), cb = new THREE.Color("#8fdbe0"), cc = new THREE.Color();
    for (let i = 0; i <= NU; i++) { const u = i / NU, { p, n } = hullAt(1 - 0.52 * u);
      // biggest just aft of the stem, peeling away from the hull and dying out aft
      const out = 0.02 + 2.3 * Math.pow(u, 1.25), R = 0.76 * THREE.MathUtils.smoothstep(u, 0, 0.14) * Math.pow(1 - u, 0.9) * (1 + 0.05 * Math.sin(u * 17));
      const ox = p.x + n.x * (out + R * 0.35), oz = p.y + n.y * (out + R * 0.35), oy = wy - 0.2 + R * 0.25;
      for (let j = 0; j <= NV; j++) { const th = (j / NV) * Math.PI * 2, lump = 1 + 0.08 * Math.sin(3 * th + u * 19) * Math.min(1, u * 6);
        const s = Math.cos(th) * R * 0.55 * lump + 0.75 * R * Math.max(0, Math.sin(th)) ** 3, y = Math.sin(th) * R * 1.45 * lump;
        pos.push(sx * (ox + n.x * s), oy + y, oz + n.y * s); cc.copy(cb).lerp(cw, THREE.MathUtils.smoothstep(oy + y, wy + 0.1, wy + 0.7)); col.push(cc.r, cc.g, cc.b); } }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const A = i * (NV + 1) + j, A2 = A + NV + 1;
      if (sx < 0) idx.push(A, A + 1, A2, A2, A + 1, A2 + 1); else idx.push(A, A2, A + 1, A2, A2 + 1, A + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const o = mesh(g, waterV(), false); W.add(o); lobes.push(o);
  }
  // the churn: lumpy white heaps (lumps: big, few) outboard of each wheel and trailing aft
  const lump = (seed: number) => { const g0 = new THREE.IcosahedronGeometry(1, 2); g0.deleteAttribute("uv"); g0.deleteAttribute("normal"); const g = mergeVertices(g0), P = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.13 * Math.sin(x * 4.2 + seed) * Math.cos(z * 3.6 - seed) + 0.06 * Math.sin(y * 6 + seed * 2); P.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals(); return g; };
  const CG: THREE.BufferGeometry[] = [], cw = new THREE.Color("#ffffff"), cb = new THREE.Color("#8fdbe0"), cc = new THREE.Color();
  for (const sx of [-1, 1]) for (const [x, z, rx, ry, rz, sd] of [[7.25, PB.z + 0.8, 0.9, 0.42, 1.5, 1], [7.35, PB.z - 1.6, 1.05, 0.62, 1.8, 2], [7.4, PB.z - 3.9, 1.15, 0.78, 1.7, 3], [7.5, PB.z - 6.0, 1.05, 0.6, 1.6, 4], [7.65, PB.z - 7.9, 0.9, 0.4, 1.4, 5], [6.9, PB.z - 5.2, 0.8, 0.3, 1.5, 6]])
  { const g = lump(sd + (sx > 0 ? 0 : 7)); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(sx * x, wy, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sx * 0.08, 0)), new THREE.Vector3(rx, ry, rz)));
    const P = g.attributes.position as THREE.BufferAttribute, col: number[] = []; for (let i = 0; i < P.count; i++) { cc.copy(cb).lerp(cw, THREE.MathUtils.smoothstep(P.getY(i), wy + 0.02, wy + 0.4)); col.push(cc.r, cc.g, cc.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); CG.push(g); }
  W.add(mesh(mergeGeometries(CG, false)!, waterV(), false));
  // spray: thin crescent sheets thrown up and aft off the wheel, fanned outward
  // each sheet: a curved tapering arc of water flung up and falling aft (a crescent ribbon, never droplets)
  const swoosh = (L: number, H: number, w: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(L * 0.42, H * 1.3, L, H * 0.05); s.quadraticCurveTo(L * 0.5, H * (1.3 - w), 0.3, -0.03); return s; };
  for (const sx of [-1, 1]) [[2.6, 1.5, 0.6, 0.2, 0.2, 0.0], [3.4, 1.9, 0.55, 0.42, 0.05, 0.25], [2.2, 1.1, 0.65, 0.65, 0.3, 0.45], [3.0, 1.4, 0.6, 0.9, -0.05, 0.15], [1.8, 0.9, 0.7, 0.1, 0.45, -0.1], [2.8, 1.7, 0.5, 0.55, 0.15, 0.6]].forEach(([L, H, w, yaw, pitch, lift], k) => {
    const g = new THREE.ExtrudeGeometry(swoosh(L, H, w), { depth: 0.04, bevelEnabled: false, curveSegments: 14 });
    const o = mesh(g, m, false); o.position.set(sx * (6.6 + 0.25 * k), wy + 0.35 + lift, PB.z - PB.R + 0.7); o.rotation.set(sx * 0.25, Math.PI / 2 - sx * yaw, pitch, "YXZ"); W.add(o); sprays.push(o); });
  const update = (t: number) => { lobes.forEach((o, i) => { o.scale.y = 1 + 0.05 * Math.sin(t * 3.1 + i * 1.7); });
    sprays.forEach((o, i) => { o.scale.set(1 + 0.07 * Math.sin(t * 6.3 + i * 1.9), 1 + 0.12 * Math.sin(t * 8.1 + i * 2.3), 1); }); };
  return { W, update };
}

// ---------------- the wreck's blast marks: scorch, splinters, a twisted guy, embers, half-sunk wreckage ----------------
function wreckFx(G: THREE.Group, root: THREE.Object3D) {
  const r = rng(404), B = new Bag();
  // a black-brown scorch fan on the deck before the burst boiler: long rays, darkest at the boiler
  const fan = canvasTex(512, 512, (c) => { c.clearRect(0, 0, 512, 512); const cx = 256, cy = 40;
    const gr = c.createRadialGradient(cx, cy, 10, cx, cy, 300); gr.addColorStop(0, "rgba(28,16,10,0.95)"); gr.addColorStop(0.5, "rgba(48,28,16,0.6)"); gr.addColorStop(1, "rgba(48,28,16,0)");
    c.fillStyle = gr; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 300, 0.12, Math.PI - 0.12); c.fill();
    c.lineCap = "round"; for (let i = 0; i < 26; i++) { const a = 0.2 + (i / 25) * (Math.PI - 0.4) + (r() - 0.5) * 0.08, L = 220 + r() * 230;
      c.strokeStyle = `rgba(30,18,12,${0.35 + 0.3 * r()})`; c.lineWidth = 10 + r() * 14; c.beginPath(); c.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); c.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); c.stroke(); } });
  const sm = new THREE.MeshStandardMaterial({ map: fan, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 });
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), sm); sc.rotation.x = -Math.PI / 2; sc.position.set(0.9, 0.035, BF + 3.6); sc.userData.noInk = true; sc.receiveShadow = true; G.add(sc);
  // splintered planks on the foredeck, a few leaning, the deck torn up in front of the boiler
  for (let i = 0; i < 14; i++) { const x = -2.0 + r() * 6.2, z = 6.3 + r() * 4.0, Lp = 1.1 + r() * 1.8, lean = r() < 0.4;
    B.add(jagGeo(Lp, 0.2 + r() * 0.08, 0.06, r), [Q.deck(), Q.cream(), Q.crimson(), Q.deck(), Q.navy(), Q.soot()][i % 6], mat4(x, 0.06 + (lean ? 0.32 : r() * 0.06), z, lean ? 0.38 : (r() - 0.5) * 0.1, r() * Math.PI, (r() - 0.5) * 0.25)); }
  for (const [x, z, ry] of [[0.2, 6.5, 0.3], [1.3, 6.9, -0.5], [2.4, 6.2, 1.2]]) B.add(jagGeo(1.0, 0.2, 0.07, r, [false, true]), Q.deck(), mat4(x, 0.18, z, 0.55, ry, 0.1));
  // embers: a few glowing slivers, long strokes, in the scorched wreckage
  for (const [x, z, L, a] of [[0.4, 6.6, 0.7, 0.3], [1.6, 7.1, 0.55, -0.9], [0.9, 7.9, 0.8, 1.4], [2.2, 6.4, 0.5, 0.6]]) B.bc(0.04, 0.035, L, Q.ember(), x, 0.1, z, undefined, 0.05, a, 0.1);
  // the port stack's guy, snapped and twisted, kinking down over the guard
  B.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-2.25, 10.4, 4.95], [-3.1, 8.9, 5.5], [-2.85, 8.2, 5.8], [-3.9, 6.6, 6.3], [-3.55, 5.7, 6.6], [-4.7, 4.3, 7.1], [-4.35, 3.65, 7.3], [-5.1, 2.6, 7.6], [-4.9, 2.1, 7.7]].map((p) => new THREE.Vector3(...(p as V3))), false, "catmullrom", 0.15), 90, 0.024, 5, false), Q.ironDk());
  B.flush(G);
  // floating wreckage, half sunk at angles: planks with broken ends, a crimson cabin panel with its window, an arch board
  const FD = new Bag(), fr = rng(77);
  for (const [x, z, Lp, k, tilt] of [[9.0, 7.0, 2.2, 0, 0.25], [11.5, 10.5, 1.6, 1, -0.3], [8.2, 17.5, 2.6, 2, 0.18], [12.8, 16.0, 1.4, 0, -0.35], [6.0, 21.5, 2.0, 1, 0.2], [-1.5, 22.0, 1.8, 0, -0.22], [13.5, 4.5, 2.0, 3, 0.3], [10.0, -2.0, 1.5, 0, -0.2], [-8.8, 9.0, 1.7, 0, 0.26]] as number[][])
    FD.add(jagGeo(Lp, 0.24, 0.07, fr), [Q.deck(), Q.cream(), Q.crimson(), Q.navy()][k], mat4(x, -0.04, z, tilt, fr() * Math.PI, (fr() - 0.5) * 0.3));
  { const F = mat4(10.6, -0.35, 13.6, -0.55, 0.9, 0.15); FD.bc(1.9, 1.3, 0.08, Q.siding(BDT, HD), 0, 0, 0, F); FD.bc(0.62, 0.9, 0.1, Q.cream(), 0.2, 0.1, 0.02, F); FD.bc(0.5, 0.75, 0.11, Q.win(), 0.2, 0.1, 0.03, F); FD.bc(1.95, 0.09, 0.12, Q.goldOld(), 0, 0.66, 0, F); }
  { const s = new THREE.Shape(), L = 2.6, h = 0.5; s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, -h); s.absellipse(L / 2, -h, L / 2 - 0.02, h * 0.78, 0, Math.PI, false); s.lineTo(0, 0);
    FD.add(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 14 }), Q.cream(), mat4(-4.5, 0.0, 19.0, -1.25, 0.6, 0.1)); }
  FD.flush(root);
}

// ---------------- the whole boat ----------------
export type QueenBoat = THREE.Group & {
  /** 0 = cold iron .. 1 = bright cherry red (the crown plate over the fire doors, the boiler bellies) */
  setGlow: (v: number) => void;
  /** 0 = lying still (no bow wave, churn or spray) .. 1 = racing (default); the wreck has none */
  setSpeed: (v: number) => void;
  /** flags wave, wheels turn (not on the wreck) */
  update: (t: number) => void;
  marks: typeof QUEEN_MARK;
};
export function ironQueen(o: { glow?: number; wreck?: boolean; ink?: boolean; speed?: number } = {}): QueenBoat {
  const wreck = !!o.wreck, root = new THREE.Group() as QueenBoat, G = new THREE.Group(); G.position.y = QUEEN_DECK; root.add(G);
  const B = new Bag(), r = rng(17);
  // ---- hull: iron plating below the guards, the guard deck with a notch for each wheel, the rub stripes ----
  const hull = new THREE.Shape(); hull.moveTo(0, STERN + 0.2); hull.quadraticCurveTo(HW, STERN + 0.2, HW, STERN + 2.0); hull.lineTo(HW, 5.5); hull.quadraticCurveTo(HW, 13.2, 0, BOW - 0.2); hull.quadraticCurveTo(-HW, 13.2, -HW, 5.5); hull.lineTo(-HW, STERN + 2.0); hull.quadraticCurveTo(-HW, STERN + 0.2, 0, STERN + 0.2);
  const hm = mesh(slab(hull, 1.7), Q.hull()); hm.position.y = -0.3; G.add(hm);
  const guardPts = (k: number): THREE.Shape => {
    const g = new THREE.Shape(), w = GW * k, zn0 = PB.z - PB.R + 0.6, zn1 = PB.z + PB.R - 0.6, xi = PB.x0 * k;
    g.moveTo(0, STERN * k); g.quadraticCurveTo(w, STERN * k, w, (STERN + 3.0) * k); g.lineTo(w, zn0); g.lineTo(xi, zn0); g.lineTo(xi, zn1); g.lineTo(w, zn1); g.lineTo(w, 4.5);
    g.quadraticCurveTo(w, 6.8, 5.0 * k, 8.4); g.quadraticCurveTo(4.0 * k, 14.2, 0, BOW * k + (k - 1) * 0.3);
    g.quadraticCurveTo(-4.0 * k, 14.2, -5.0 * k, 8.4); g.quadraticCurveTo(-w, 6.8, -w, 4.5); g.lineTo(-w, zn1); g.lineTo(-xi, zn1); g.lineTo(-xi, zn0); g.lineTo(-w, zn0); g.lineTo(-w, (STERN + 3.0) * k); g.quadraticCurveTo(-w, STERN * k, 0, STERN * k);
    return g; };
  const dk = mesh(slab(guardPts(1), 0.34), [Q.deck(), Q.guard()]); G.add(dk);
  { const s1 = mesh(slab(guardPts(1.012), 0.13), Q.stripe()); s1.position.y = -0.17; G.add(s1);
    const s2 = mesh(slab(guardPts(1.016), 0.045), Q.goldOld()); s2.position.y = -0.025; G.add(s2);
    const s3 = mesh(slab(hull, 0.06), Q.goldOld()); s3.position.y = -0.42; s3.scale.set(1.012, 1, 1.004); G.add(s3); }
  // ---- the bow: a solid bulwark round the forecastle with a gold cap rail, the name boards, the jackstaff ----
  const bowCurve = new THREE.QuadraticBezierCurve(new THREE.Vector2(5.0, 8.4), new THREE.Vector2(4.0, 14.2), new THREE.Vector2(0, BOW));
  const bp = bowCurve.getPoints(9).map((p) => [p.x - 0.06 * Math.sign(p.x || 1), p.y - 0.05] as V2);
  const bw: V2[] = [[GW - 0.08, 6.0], [GW - 0.08, 6.6], [5.9, 7.7], ...bp];
  for (const sx of [-1, 1]) for (let i = 0; i < bw.length - 1; i++) {
    const a = bw[i], b = bw[i + 1], dx = (b[0] - a[0]) * sx, dz = b[1] - a[1], L = Math.hypot(dx, dz), F = mat4(sx * a[0], 0, a[1], 0, Math.atan2(dx, dz));
    B.bc(0.12, 0.66, L + 0.12, Q.guard(), 0, 0.33, L / 2, F); B.bc(0.2, 0.07, L + 0.14, Q.goldOld(), 0, 0.68, L / 2, F); B.bc(0.135, 0.06, L + 0.12, Q.stripe(), 0, 0.5, L / 2, F);
  }
  for (const sx of [-1, 1]) { const t = 0.36, p = bowCurve.getPoint(t), d = bowCurve.getTangent(t), n = new THREE.Vector2(d.y, -d.x).normalize();
    decal(G, img("name_queen.png"), 2.7, 0.4, sx * (p.x + n.x * 0.02), 0.27, p.y + n.y * 0.02, Math.atan2(sx * n.x, n.y)); }
  B.c(0.07, 0.05, 5.6, Q.gold(), 0, 0.2, BOW - 0.75, 10); B.b(0.5, 0.5, 0.4, Q.navy(), 0, 0, BOW - 0.75, 0.04);
  // ---- forecastle fittings: capstan, two pairs of bitts, the landing stage on its derrick (port side) ----
  B.add(latheGeo([[0.55, 0], [0.55, 0.1], [0.36, 0.16], [0.3, 0.6], [0.36, 0.72], [0.48, 0.76], [0.48, 0.86], [0, 0.88]], 24), Q.ironDk(), mat4(0, 0, 13.4));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; B.bc(0.08, 0.5, 0.08, Q.brass(), Math.sin(a) * 0.34, 0.42, 13.4 + Math.cos(a) * 0.34, undefined, 0, a, 0.08); }
  B.bc(1.9, 0.07, 0.07, K.oak("#8a5530"), 0, 0.8, 13.4, undefined, 0, 0.5); B.bc(1.9, 0.07, 0.07, K.oak("#8a5530"), 0, 0.8, 13.4, undefined, 0, 0.5 + Math.PI / 2);
  for (const sx of [-1, 1]) for (const dz of [-0.35, 0.35]) { B.c(0.17, 0.17, 0.62, Q.ironDk(), sx * 3.2, 0, 11.2 + dz, 16); B.c(0.21, 0.21, 0.07, Q.brass(), sx * 3.2, 0.62, 11.2 + dz, 16); }
  for (const sx of [-1, 1]) B.bc(0.12, 0.12, 0.7, Q.ironDk(), sx * 3.2, 0.42, 11.2);
  { const S = new THREE.Group(); S.position.set(-4.1, 0.05, 9.0); S.rotation.set(-0.45, -0.12, 0, "YXZ"); G.add(S);
    const sb = new Bag(), Ls = 10.2;
    sb.b(1.5, 0.1, Ls, Q.deck(), 0, 0, Ls / 2, 0.02);
    for (const s of [-1, 1]) { sb.b(0.12, 0.22, Ls, Q.navy(), s * 0.78, -0.05, Ls / 2, 0.02); for (let i = 0; i <= 6; i++) sb.b(0.06, 0.9, 0.06, Q.ironDk(), s * 0.78, 0.15, 0.6 + (i * (Ls - 1.2)) / 6); sb.rod([s * 0.78, 1.05, 0.6], [s * 0.78, 1.05, Ls - 0.6], 0.03, K.rope(), 6); }
    for (let i = 0; i < 22; i++) sb.b(1.5, 0.03, 0.06, Q.navyDk(), 0, 0.1, 0.3 + i * 0.45);
    sb.flush(S);
    // the derrick mast stands inboard of the stage, which hangs swung out over the port bow, clear of the boiler fronts
    const mx = -3.15, mz = 12.4;
    B.c(0.16, 0.12, 9.6, K.oak("#9a6236"), mx, 0, mz, 14); B.c(0.2, 0.2, 0.12, Q.gold(), mx, 9.55, mz, 14);
    B.b(0.8, 0.5, 0.8, Q.navy(), mx, 0, mz, 0.04);
    for (const s of [-0.7, 0.7]) { const t = new THREE.Vector3(s, 0.2, Ls - 0.4).applyEuler(S.rotation).add(S.position); B.rod([mx, 9.3, mz], [t.x, t.y, t.z], 0.025, K.rope(), 5); }
    B.rod([mx, 8.6, mz], [-2.5, 0.6, 14.8], 0.02, K.rope(), 5); }
  // ---- the stokers' floor: iron plates in front of the furnace; coal bunkers either side, shovels, barrow, bucket ----
  B.b(6.2, 0.03, 2.3, Q.floor(), 0, 0, BF + 1.3, 0.01);
  for (const x of [-1.4, 0, 1.4]) B.b(0.025, 0.035, 2.3, Q.ironDk(), x, 0, BF + 1.3);
  for (const sx of [-1, 1]) for (const dz of [-0.68, 0.68]) { const cb = bunker(sx > 0 ? 7 + (dz > 0 ? 1 : 0) : 9 + (dz > 0 ? 1 : 0)); cb.position.set(sx * 4.3, 0, 7.1 + dz); cb.rotation.y = -sx * Math.PI / 2; G.add(cb); }
  { const s1 = shovel2(); s1.position.set(-3.7, 0.6, 6.7); s1.rotation.set(-0.95, 0.4, 0.15, "YXZ"); G.add(s1);

    // the working heap tipped out on the deck behind the stokers, two shovels driven into it, one dropped beside it
    const hp = coalMound(0.85, 0.7, 0.62, 12); hp.position.set(-1.55, 0.0, 8.55); G.add(hp);
    const s3 = shovel2(); s3.position.set(-1.8, 0.36, 8.5); s3.rotation.set(1.15, 0.6, 0.12, "YXZ"); G.add(s3);
    const s4 = shovel2(); s4.position.set(-1.15, 0.32, 8.4); s4.rotation.set(1.05, -0.7, -0.1, "YXZ"); G.add(s4);
  }
  { const X = new THREE.Group(); X.position.set(-2.95, 0, 8.6); X.rotation.y = 0.35; G.add(X); const xb = new Bag();   // a coal barrow
    xb.add(latheGeo([[0.0, 0], [0.32, 0], [0.48, 0.42], [0.44, 0.42], [0.28, 0.04], [0, 0.04]], 4, Math.PI / 4), Q.navy(), new THREE.Matrix4().compose(new THREE.Vector3(0, 0.3, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1.5)));
    xb.add(latheGeo([[0, 0.3], [0.42, 0.3], [0.3, 0.44], [0, 0.48]], 4, Math.PI / 4), K.coal(), new THREE.Matrix4().compose(new THREE.Vector3(0, 0.3, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1.5)));
    xb.add(new THREE.TorusGeometry(0.22, 0.05, 6, 20), Q.ironDk(), mat4(0, 0.22, 0.75, 0, Math.PI / 2)); xb.c(0.03, 0.03, 0.4, Q.ironDk(), 0, 0, 0.75, 8);
    for (const s of [-1, 1]) { xb.rod([s * 0.3, 0.25, 0.72], [s * 0.36, 0.55, -1.0], 0.03, K.oak("#8a5530"), 6); xb.rod([s * 0.3, 0.3, -0.4], [s * 0.3, 0, -0.5], 0.025, Q.ironDk(), 6); }
    xb.flush(X); }
  { const P = new Bag(); P.add(latheGeo([[0, 0], [0.17, 0], [0.21, 0.32], [0.22, 0.33], [0.21, 0.33], [0.17, 0.015], [0, 0.015]], 24), Q.navy(), mat4(2.85, 0, 8.05));
    P.add(new THREE.CircleGeometry(0.2, 20), new THREE.MeshStandardMaterial({ color: "#3f86c8", roughness: 0.2 }), mat4(2.85, 0.25, 8.05, -Math.PI / 2));
    P.add(new THREE.TorusGeometry(0.21, 0.01, 6, 16, Math.PI), Q.ironDk(), mat4(2.85, 0.33, 8.05));
    // poker and slice bar leaning against the furnace front at its ends
    P.rod([-3.05, 0, BF + 0.35], [-3.02, 1.5, BF + 0.18], 0.02, Q.ironDk(), 6); P.rod([-3.2, 0, BF + 0.4], [-3.12, 1.42, BF + 0.2], 0.018, K.iron(), 6);
    P.rod([3.1, 0, BF + 0.4], [3.04, 1.45, BF + 0.2], 0.02, Q.ironDk(), 6);
    P.flush(G); }
  { const b1 = barrel2("#b07a3e"); b1.position.set(5.4, 0, 5.0); G.add(b1); const b2 = barrel2("#a86e38"); b2.position.set(5.55, 0, 4.2); b2.rotation.y = 1.2; G.add(b2); }
  // ---- the boiler battery ----
  const HEAT = { value: 0 }, fire = boilers(G, wreck, HEAT);
  // ---- the forward decks hang in pivot groups (identity on the proud boat; the wreck drops them onto the boilers):
  //      the boiler deck's port and starboard forward halves hinge at z = 0, the forward roof at z = 1 ----
  const pivot = (y: number, z: number) => { const p = new THREE.Group(); p.position.set(0, y, z); G.add(p); const i = new THREE.Group(); i.position.set(0, -y, -z); p.add(i); return { p, i }; };
  const bdP = pivot(BDT, 0), bdS = pivot(BDT, 0), rfF = pivot(HDT, 1.0);
  const BP = new Bag(), BS = new Bag(), RF = new Bag();
  // ---- cargo and clutter: cotton bales, cordwood, barrels, the hawser, fire buckets, the roof's gear ----
  cargo(G, wreck, rfF.i, root);
  // ---- main deck posts (under the boiler deck), the bulkhead behind the boilers, the aft engine room walls ----
  const gone = (x: number, z: number) => wreck && x > 0 && z > 3;        // the blast took the starboard forward posts
  const drop = (z: number) => (wreck && z > 0 ? z * 0.09 : 0);           // the port half sags onto the breeching
  for (const sx of [-1, 1]) for (const z of SIDE_POSTS) { if (gone(sx, z)) continue; const h = BD - drop(z);
    B.b(0.18, h, 0.18, Q.navy(), sx * 6.42, 0, z, 0.02); B.b(0.26, 0.12, 0.26, Q.gold(), sx * 6.42, h - 0.42, z, 0.02); B.b(0.26, 0.1, 0.26, Q.goldOld(), sx * 6.42, 0, z, 0.02); }
  for (const x of [-3.3, 3.3]) { if (gone(x, 5.45)) continue; const h = BD - drop(5.45); B.b(0.18, h, 0.18, Q.navy(), x, 0, 5.45, 0.02); B.b(0.26, 0.12, 0.26, Q.gold(), x, h - 0.42, 5.45, 0.02); }
  if (wreck) { B.bc(0.18, 2.1, 0.18, Q.navy(), 6.0, 1.0, 5.9, undefined, 0.35, 0, -0.55, 0.02); B.bc(0.18, 1.3, 0.18, Q.navy(), 3.3, 0.65, 5.45, undefined, 0, 0, 0, 0.02);
    B.bc(0.16, 1.6, 0.16, Q.navy(), 2.7, 0.12, 7.4, undefined, 1.45, 0.6, 0, 0.02); }
  B.b(10.2, BD, 0.14, Q.navyDk(), 0, 0, -1.45, 0.02);
  B.b(1.3, 2.3, 0.08, Q.crimson(), 0, 0, -1.36, 0.02); B.b(1.45, 0.1, 0.1, Q.gold(), 0, 2.3, -1.34, 0.02);
  for (const sx of [-1, 1]) {
    B.b(0.12, BD, PB.z + PB.R + 1.45 - (PB.z - PB.R), Q.navyDk(), sx * 5.1, 0, (PB.z + PB.R + 1.45 + PB.z - PB.R) / 2 - 0.7, 0.02);
    const z0 = PB.z - PB.R - 0.05, z1 = -13.3, zc = (z0 + z1) / 2;
    B.b(0.14, BD, z0 - z1, wood({ base: "#273a62", metres: 1.5, width: 0.17, len: 0, nails: false, grain: 0.1, edge: 0.1, seed: 35 }), sx * 6.3, 0, zc, 0.02);
    for (const z of [-8.45, -10.55, -12.4]) { B.b(0.06, 2.2, 1.35, Q.crimson(), sx * 6.38, 0.06, z, 0.02); B.b(0.08, 0.1, 1.5, Q.gold(), sx * 6.39, 2.26, z, 0.015); for (const dz of [-0.72, 0.72]) B.b(0.08, 2.3, 0.08, Q.gold(), sx * 6.39, 0.02, z + dz, 0.015);
      B.b(0.07, 0.04, 1.2, Q.crimsonDk(), sx * 6.41, 1.1, z); }
    B.b(0.1, 0.12, z0 - z1 + 0.1, Q.gold(), sx * 6.36, BD - 0.18, zc, 0.02);
  }
  ornRail(B, [-5.9, -13.6], [-3.2, -15.8], 0, { h: 0.85, top: Q.goldOld(), balM: Q.goldOld() }); ornRail(B, [-3.2, -15.8], [3.2, -15.8], 0, { h: 0.85, top: Q.goldOld(), balM: Q.goldOld() }); ornRail(B, [3.2, -15.8], [5.9, -13.6], 0, { h: 0.85, top: Q.goldOld(), balM: Q.goldOld() });
  // ---- the paddle boxes and wheels ----
  const wheels: THREE.Group[] = [];
  for (const sx of [-1, 1]) paddleBox(G, sx, wheels, wreck);
  // ---- boiler deck: the floor (aft, port-forward, starboard-forward), the fascia, a cream ceiling, arches, the rail ----
  const fwdBD = 5.75, brk: V2[] = [[0.25, fwdBD], [0.6, 4.3], [-0.15, 3.0], [0.55, 1.4], [0.0, 0.0]];
  const halves = (w: number, zf: number): [V2[], V2[]] => [[[-w, 0], [-w, zf], ...brk.map(([x, z]) => [x, Math.min(z, zf)] as V2)], [[w, 0], [0, 0], ...brk.slice(0, -1).reverse().map(([x, z]) => [x, Math.min(z, zf)] as V2), [w, zf]]];
  const ceilM = wood({ base: "#f1e3c0", metres: 1.2, width: 0.1, len: 0, nails: false, grain: 0.1, edge: 0.08, seamWidth: 0.008, seed: 37 });
  { const f0 = mesh(slab(shapeOf(outline(6.55, 0.0, -13.4, -16.0)), 0.2), [Q.deck(), Q.navy()]); f0.position.y = BDT; G.add(f0);
    const ce = mesh(slab(shapeOf(outline(6.5, 0.0, -13.4, -15.9)), 0.03), ceilM); ce.position.y = BD + 0.01; G.add(ce);
    const [hp, hs] = halves(6.55, fwdBD), [cp, cs] = halves(6.5, fwdBD - 0.05);
    for (const [pts, cpts, tgt] of [[hp, cp, bdP.i], [hs, cs, bdS.i]] as [V2[], V2[], THREE.Group][]) {
      const f = mesh(slab(shapeOf(pts), 0.2), [Q.deck(), Q.navy()]); f.position.y = BDT; tgt.add(f);
      const c = mesh(slab(shapeOf(cpts), 0.03), wreck && tgt === bdS.i ? Q.soot() : ceilM); c.position.y = BD + 0.01; tgt.add(c); }
    if (!wreck) { const f1 = mesh(slab(ring(outline(6.6, fwdBD + 0.05, -13.4, -16.05), outline(6.2, fwdBD - 0.3, -13.4, -15.6)), 0.12), Q.crimson()); f1.position.y = BD + 0.1; G.add(f1);
      const f2 = mesh(slab(ring(outline(6.63, fwdBD + 0.08, -13.4, -16.08), outline(6.2, fwdBD - 0.3, -13.4, -15.6)), 0.05), Q.gold()); f2.position.y = BD + 0.2; G.add(f2); }
    else { const f1 = mesh(slab(ring(outline(6.6, 0.0, -13.4, -16.05), outline(6.2, -0.3, -13.4, -15.6)), 0.12), Q.crimson()); f1.position.y = BD + 0.1; G.add(f1);
      for (const [sx, T] of [[-1, BP], [1, BS]] as [number, Bag][]) { T.b(0.06, 0.12, fwdBD, Q.crimson(), sx * 6.58, BD - 0.02, fwdBD / 2); T.b(6.3, 0.12, 0.06, Q.crimson(), sx * 3.3, BD - 0.02, fwdBD + 0.03); } } }
  const archPosts = (sx: number) => SIDE_POSTS.map((z) => [sx * 6.42, z] as V2);
  const AB = new Bag();
  for (const sx of [-1, 1]) { const pp = archPosts(sx); for (let i = 0; i < pp.length - 1; i++) { if (pp[i][1] > PB.z && pp[i + 1][1] < PB.z) continue; const fw = pp[i][1] > 0;
    if (fw && wreck && sx > 0) continue; arch(fw ? (sx < 0 ? BP : BS) : AB, [pp[i][0] + sx * 0.06, pp[i][1] - 0.09], [pp[i + 1][0] + sx * 0.06, pp[i + 1][1] + 0.09], BD, 0.52, Q.cream(), Q.gold()); } }
  for (const [a, b] of [[-6.42, -3.3], [-3.3, 3.3], [3.3, 6.42]] as V2[]) { if (wreck && a > -4) continue; arch(a > 0 ? BS : BP, [a + 0.09, 5.55], [b - 0.09, 5.55], BD, a === -3.3 ? 0.62 : 0.52, Q.cream(), Q.gold()); }
  AB.flush(G);
  const bdRail = new Bag();
  ornRail(BP, [-6.42, 5.6], [0.25, 5.6], BDT); if (!wreck) ornRail(BS, [0.25, 5.6], [6.42, 5.6], BDT); else ornRail(BS, [1.6, 5.6], [6.42, 5.6], BDT);
  for (const sx of [-1, 1]) { ornRail(sx < 0 ? BP : BS, [sx * 6.42, 5.6], [sx * 6.42, PB.z + PB.R - 0.1], BDT); ornRail(bdRail, [sx * 6.42, PB.z - PB.R + 0.1], [sx * 6.42, -13.4], BDT);
    const st = outline(6.42, 5.6, -13.4, -15.9).slice(1, 9); if (sx < 0) st.forEach((p) => (p[0] = -p[0]));
    for (let i = 0; i < st.length - 1; i++) ornRail(bdRail, st[i], st[i + 1], BDT, { post: 3 }); }
  bdRail.flush(G);
  // hurricane-deck posts along the promenade rail, with gold capitals (the forward ones stand on the forward halves)
  for (const sx of [-1, 1]) for (const z of SIDE_POSTS) { if (gone(sx, z)) continue; const T = z > 0 ? (sx < 0 ? BP : BS) : B; T.b(0.14, HD - BDT, 0.14, Q.navy(), sx * 6.42, BDT, z, 0.02); T.b(0.22, 0.1, 0.22, Q.gold(), sx * 6.42, HD - 0.36, z, 0.02); }
  for (const x of [-3.3, 3.3]) { if (gone(x, 5.5)) continue; const T = x < 0 ? BP : BS; T.b(0.14, HD - BDT, 0.14, Q.navy(), x, BDT, 5.5, 0.02); T.b(0.22, 0.1, 0.22, Q.gold(), x, HD - 0.36, 5.5, 0.02); }
  // ---- the main saloon cabin: crimson clapboard, tall windows with cream frames and gold arched heads, pilasters ----
  const CB = new Bag(), cz0 = 2.4, cz1 = -14.0, ch = HD - BDT;
  CB.b(9.2, ch, cz0 - cz1, Q.siding(BDT, HD), 0, BDT, (cz0 + cz1) / 2, 0.04);
  CB.b(9.3, 0.18, cz0 - cz1 + 0.1, Q.navy(), 0, BDT, (cz0 + cz1) / 2, 0.02);
  CB.b(9.34, 0.1, cz0 - cz1 + 0.14, Q.gold(), 0, HD - 0.22, (cz0 + cz1) / 2, 0.02);
  const winHead = new THREE.Shape(); winHead.moveTo(-0.44, 0); winHead.absarc(0, 0, 0.44, 0, Math.PI, false); winHead.lineTo(-0.44, 0);
  const win = (x: number, z: number, face: number, w = 0.7, h = 1.45, y = BDT + 0.62, lit = false) => {   // a window on a wall facing +-x
    const F = mat4(x, 0, z, 0, (face * Math.PI) / 2);
    CB.bc(w, h, 0.06, lit && !wreck ? Q.winLit() : Q.win(), 0, y + h / 2, 0.0, F);
    CB.bc(w + 0.2, 0.1, 0.1, Q.cream(), 0, y + h + 0.05, 0.03, F, 0, 0, 0, 0.02); CB.bc(w + 0.26, 0.1, 0.14, Q.cream(), 0, y - 0.05, 0.05, F, 0, 0, 0, 0.02);
    for (const s of [-1, 1]) CB.bc(0.1, h, 0.1, Q.cream(), s * (w / 2 + 0.05), y + h / 2, 0.03, F, 0, 0, 0, 0.02);
    CB.bc(w, 0.05, 0.05, Q.cream(), 0, y + h * 0.55, 0.03, F);
    const hg = new THREE.ExtrudeGeometry(winHead, { depth: 0.07, bevelEnabled: false, curveSegments: 16 }); hg.scale((w + 0.2) / 0.88, 0.75, 1);
    CB.add(hg, Q.gold(), F.clone().multiply(mat4(0, y + h + 0.1, 0.0)));
  };
  const wz: number[] = []; for (let z = 1.45; z > -13.4; z -= 1.62) wz.push(z);
  for (const sx of [-1, 1]) { wz.forEach((z, i) => win(sx * 4.6, z, sx, 0.7, 1.45, BDT + 0.62, (sx > 0 && (i === 2 || i === 6)) || (sx < 0 && i === 4)));
    for (let i = 0; i < wz.length - 1; i++) CB.b(0.08, ch - 0.4, 0.14, Q.gold(), sx * 4.63, BDT + 0.18, (wz[i] + wz[i + 1]) / 2, 0.02); }
  // the cabin front: double doors with glazed panels, two windows each side
  { const F = mat4(0, 0, cz0, 0, 0);
    CB.bc(1.6, 2.35, 0.08, Q.cream(), 0, BDT + 1.175, 0.03, F, 0, 0, 0, 0.02);
    for (const s of [-1, 1]) { CB.bc(0.62, 1.0, 0.05, Q.frost(), s * 0.37, BDT + 1.55, 0.08, F); CB.bc(0.62, 0.62, 0.05, Q.crimsonDk(), s * 0.37, BDT + 0.5, 0.08, F); }
    CB.bc(1.9, 0.12, 0.12, Q.gold(), 0, BDT + 2.42, 0.06, F, 0, 0, 0, 0.02);
    CB.bc(1.5, 0.26, 0.05, Q.frost(), 0, BDT + 2.62, 0.05, F); CB.bc(1.62, 0.05, 0.08, Q.gold(), 0, BDT + 2.77, 0.06, F);   // the frosted transom
    for (const x of [-3.3, -2.0, 2.0, 3.3]) win(x, cz0, 0, 0.66, 1.4); }
  CB.flush(G);
  // ---- hurricane deck (roof): canvas-covered with a navy fascia, gold line and arches under its edge; the forward
  //      part (z > 1) is its own piece in the roof pivot ----
  const roof = G;
  { const r0 = mesh(slab(shapeOf(outline(6.7, 1.0, -13.4, -16.1)), 0.18), [Q.roof(), Q.navy()]); r0.position.y = HDT; roof.add(r0);
    const r1 = mesh(slab(shapeOf([[-6.7, 1.0], [6.7, 1.0], [6.7, 5.85], [-6.7, 5.85]]), 0.18), [Q.roof(), Q.navy()]); r1.position.y = HDT; rfF.i.add(r1);
    const f2 = mesh(slab(shapeOf(outline(6.74, 1.0, -13.4, -16.14)), 0.05), Q.gold()); f2.position.y = HD + 0.03; roof.add(f2);
    const f3 = mesh(slab(shapeOf([[-6.74, 1.0], [6.74, 1.0], [6.74, 5.89], [-6.74, 5.89]]), 0.05), Q.gold()); f3.position.y = HD + 0.03; rfF.i.add(f3); }
  { const RB = new Bag();
    for (const sx of [-1, 1]) { const pp = archPosts(sx); for (let i = 0; i < pp.length - 1; i++) { if (pp[i][1] > PB.z && pp[i + 1][1] < PB.z) continue; arch(pp[i][1] > 1 ? RF : RB, [pp[i][0] + sx * 0.06, pp[i][1] - 0.08], [pp[i + 1][0] + sx * 0.06, pp[i + 1][1] + 0.08], HD, 0.4, Q.cream(), Q.gold()); } }
    for (const [a, b] of [[-6.42, -3.3], [-3.3, 3.3], [3.3, 6.42]] as V2[]) arch(RF, [a + 0.08, 5.55], [b - 0.08, 5.55], HD, 0.42, Q.cream(), Q.gold());
    // the roof rail: navy posts, a gold top rail (no balusters), round the roof edge
    const ro = outline(6.55, 5.7, -13.4, -15.95);
    const rr = { h: 0.7, bal: false, post: 2.2 }, zA = PB.z + PB.R + 0.1, zB = PB.z - PB.R - 0.1;
    for (let i = 0; i < ro.length; i++) { const a = ro[i], b = ro[(i + 1) % ro.length];
      if (Math.abs(a[0]) > 6 && Math.abs(b[0]) > 6 && Math.min(a[1], b[1]) < zA && Math.max(a[1], b[1]) > zB) {
        const hi = a[1] > b[1] ? a : b, lo = a[1] > b[1] ? b : a; ornRail(RF, hi, [hi[0], zA], HDT, rr); ornRail(RB, [lo[0], zB], lo, HDT, rr); continue; }
      ornRail(Math.min(a[1], b[1]) > 1 ? RF : RB, a, b, HDT, rr); }
    // the clerestory along the saloon roof: a long glazed band with gold mullions (fore and aft of the texas)
    for (const [za, zb] of [[2.2, -0.2], [-9.8, -13.4]] as V2[]) { if (wreck && za > 0) continue; const L = za - zb, zc = (za + zb) / 2;
      RB.b(4.2, 0.7, L, Q.cream(), 0, HDT, zc, 0.03); RB.b(4.26, 0.32, L + 0.06, Q.glass(), 0, HDT + 0.22, zc);
      for (let z = za - 0.45; z > zb + 0.2; z -= 0.9) for (const sx of [-1, 1]) RB.b(0.05, 0.36, 0.06, Q.gold(), sx * 2.14, HDT + 0.2, z);
      RB.b(4.7, 0.12, L + 0.4, Q.roof(), 0, HDT + 0.7, zc, 0.03); RB.b(4.76, 0.06, L + 0.46, Q.gold(), 0, HDT + 0.7, zc, 0.01); }
    RB.flush(roof); }
  // ---- the texas: a crimson cabin on the roof with cream windows, its roof with a gold edge ----
  const TB = new Bag(), tz0 = -0.4, tz1 = -9.6;
  TB.b(5.2, TXT - 0.15 - HDT, tz0 - tz1, Q.siding(HDT, TXT - 0.15), 0, HDT, (tz0 + tz1) / 2, 0.04);
  TB.b(5.3, 0.14, tz0 - tz1 + 0.1, Q.navy(), 0, HDT, (tz0 + tz1) / 2, 0.02);
  TB.b(6.0, 0.15, tz0 - tz1 + 0.9, Q.roof(), 0, TXT - 0.15, (tz0 + tz1) / 2, 0.03); TB.b(6.06, 0.06, tz0 - tz1 + 0.96, Q.gold(), 0, TXT - 0.16, (tz0 + tz1) / 2, 0.01);
  for (const sx of [-1, 1]) for (let z = -1.6; z > -9.2; z -= 1.5) { const F = mat4(sx * 2.6, 0, z, 0, (sx * Math.PI) / 2);
    TB.bc(0.55, 0.85, 0.05, sx > 0 && z < -4 && z > -5 && !wreck ? Q.winLit() : Q.win(), 0, HDT + 1.0, 0, F); TB.bc(0.72, 0.09, 0.1, Q.cream(), 0, HDT + 1.47, 0.03, F, 0, 0, 0, 0.02); TB.bc(0.76, 0.09, 0.12, Q.cream(), 0, HDT + 0.54, 0.04, F, 0, 0, 0, 0.02);
    for (const s of [-1, 1]) TB.bc(0.09, 0.85, 0.09, Q.cream(), s * 0.32, HDT + 1.0, 0.03, F); }
  TB.bc(0.9, 1.75, 0.06, Q.crimsonDk(), 0, HDT + 0.875, tz0 + 0.02); TB.bc(1.04, 0.1, 0.1, Q.gold(), 0, HDT + 1.8, tz0 + 0.04);
  TB.flush(G);
  // ---- the gilt pilot house: crimson panels in gold frames, glass all round with gold mullions, a gold square dome ----
  const PHG = new THREE.Group(); PHG.position.set(0, TXT, PH.z); G.add(PHG);
  { const P = new Bag(), s = PH.s, h1 = 0.95, h2 = 1.2;
    P.b(s, h1, s, Q.crimson(), 0, 0, 0, 0.03);
    for (const [x, z, ry] of [[0, s / 2, 0], [0, -s / 2, Math.PI], [s / 2, 0, Math.PI / 2], [-s / 2, 0, -Math.PI / 2]] as V3[]) { const F = mat4(x, 0, z, 0, ry);
      for (const u of [-0.62, 0.62]) { P.bc(1.05, 0.06, 0.05, Q.gold(), u, 0.2, 0.02, F); P.bc(1.05, 0.06, 0.05, Q.gold(), u, 0.78, 0.02, F); P.bc(0.06, 0.58, 0.05, Q.gold(), u - 0.5, 0.49, 0.02, F); P.bc(0.06, 0.58, 0.05, Q.gold(), u + 0.5, 0.49, 0.02, F); }
      for (const u of [-0.47, 0.47]) P.bc(0.07, h2, 0.07, Q.gold(), u, h1 + h2 / 2, -0.04, F); }
    P.b(s - 0.12, h2, s - 0.12, PH_GLASS(), 0, h1, 0);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as V2[]) P.b(0.16, h1 + h2 + 0.1, 0.16, Q.gold(), (x * s) / 2, 0, (z * s) / 2, 0.03);
    P.b(s + 0.14, 0.1, s + 0.14, Q.gold(), 0, 0, 0, 0.02); P.b(s + 0.1, 0.08, s + 0.1, Q.gold(), 0, h1 - 0.04, 0, 0.02);
    P.b(s + 0.2, 0.2, s + 0.2, Q.navy(), 0, h1 + h2, 0, 0.03); P.b(s + 0.5, 0.1, s + 0.5, Q.gold(), 0, h1 + h2 + 0.2, 0, 0.03);
    const dome = latheGeo([[2.1, 0], [2.0, 0.12], [1.5, 0.32], [0.95, 0.6], [0.6, 0.9], [0.36, 1.12], [0.2, 1.32], [0, 1.4]], 4, Math.PI / 4).toNonIndexed(); dome.computeVertexNormals();
    P.add(dome, Q.gold(), mat4(0, h1 + h2 + 0.3, 0));
    P.add(latheGeo([[0.14, 0], [0.1, 0.3], [0.16, 0.42], [0.06, 0.62], [0.03, 1.0], [0, 1.05]], 12), Q.gold(), mat4(0, h1 + h2 + 1.62, 0));
    const st = new THREE.ExtrudeGeometry(star(0.36, 0.15), { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }); st.translate(0, 0, -0.04);
    P.add(st, Q.gold(), mat4(0, h1 + h2 + 2.95, 0)); P.add(st.clone(), Q.gold(), mat4(0, h1 + h2 + 2.95, 0, 0, Math.PI / 2));
    // the big wheel inside, half sunk in its slot, spokes and handles
    P.add(new THREE.TorusGeometry(0.95, 0.05, 6, 40), K.oak("#7a4a28"), mat4(0, 0.85, 0.45)); P.add(new THREE.TorusGeometry(0.18, 0.06, 6, 20), Q.brass(), mat4(0, 0.85, 0.45));
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; P.bc(0.05, 1.22, 0.05, K.oak("#8a5530"), Math.sin(a) * 0.61, 0.85 + Math.cos(a) * 0.61, 0.45, undefined, 0, 0, -a); }
    P.flush(PHG);
    decal(PHG, img("name_queen.png"), 2.4, 0.35, 0, 0.5, s / 2 + 0.035); }
  // ---- the stacks, the crown hung between them on a spreader, the guys; the bell; the escape pipes ----
  const SB = new Bag();
  const crownG = crown(1.5);
  if (!wreck) {
    for (const sx of [-1, 1]) stackGeo(SB, sx * STK.x, STK.y0, STK.z, STK.top - STK.y0, STK.r);
    SB.bc(2 * STK.x, 0.14, 0.14, Q.navyDk(), 0, 14.9, STK.z, undefined, 0, 0, 0, 0.03); SB.bc(2 * STK.x - 0.9, 0.07, 0.18, Q.gold(), 0, 15.0, STK.z, undefined, 0, 0, 0, 0.02);
    for (const sx of [-1, 1]) { SB.add(new THREE.CylinderGeometry(STK.r + 0.05, STK.r + 0.05, 0.22, 24), Q.gold(), mat4(sx * STK.x, 14.95, STK.z)); SB.rod([sx * 0.45, 14.85, STK.z], [sx * 0.42, 14.2, STK.z], 0.03, Q.gold(), 6); }
    crownG.position.set(0, 12.2, STK.z); G.add(crownG);
    for (const sx of [-1, 1]) { const top: V3 = [sx * (STK.x + 0.2), 12.0, STK.z];
      SB.rod(top, [sx * 5.9, HDT + 0.05, 5.4], 0.022, Q.ironDk(), 5); SB.rod(top, [sx * 5.4, HDT + 0.05, 0.9], 0.022, Q.ironDk(), 5); SB.rod(top, [sx * 2.6, HDT + 0.05, 5.5], 0.022, Q.ironDk(), 5); }
  } else {
    // the port stack still stands, kinked: its top third bent over to port and aft, a crumpled black collar at the kink
    const S = new THREE.Group(); S.position.set(-STK.x, STK.y0, STK.z); S.rotation.set(-0.05, 0, 0.06); G.add(S);
    const kb = new Bag(), hk = 8.2, rr = rng(5);
    kb.add(latheGeo([[STK.r + 0.16, 0], [STK.r + 0.16, 0.1], [STK.r, 0.26], [STK.r, hk]], 28), Q.stack(6.0, 10.5));
    kb.add(new THREE.CylinderGeometry(STK.r + 0.03, STK.r + 0.03, 0.16, 28), Q.gold(), mat4(0, 4.4, 0));
    const col = new THREE.CylinderGeometry(STK.r + 0.1, STK.r + 0.02, 0.6, 14, 2); const cp = col.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) { const k = 1 + (rr() - 0.5) * 0.22; cp.setX(i, cp.getX(i) * k); cp.setZ(i, cp.getZ(i) * k); cp.setY(i, cp.getY(i) + (rr() - 0.5) * 0.12); }
    col.computeVertexNormals(); kb.add(col, Q.soot(), mat4(0, hk, 0)); kb.flush(S);
    const T = new THREE.Group(); T.position.set(0, hk + 0.15, 0); T.rotation.set(-0.4, 0.3, 0.95, "YXZ"); S.add(T);
    const tb = new Bag(); stackGeo(tb, 0, 0, 0, STK.top - STK.y0 - hk - 0.3, STK.r, Q.stack(1.2, 6.0)); tb.flush(T);
    // two slack guys still hanging from it, the spreader bar and the crown fallen onto the sagging forward roof
    for (const [a, b] of [[[-2.2, 10.6, 4.9], [-5.9, HDT - 0.3, 5.3]], [[-2.2, 10.6, 4.9], [-5.2, HDT - 0.05, 1.2]]] as [V3, V3][]) {
      const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.4, (a[2] + b[2]) / 2];
      SB.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, b].map((p) => new THREE.Vector3(...p))), 16, 0.022, 5, false), Q.ironDk()); }
    RF.rod([-2.6, HDT + 0.09, 4.2], [0.9, HDT + 0.09, 2.3], 0.08, Q.navyDk(), 8);
    crownG.position.set(-0.3, HDT + 0.95, 3.0); crownG.rotation.set(0.25, 0.7, 1.42, "YXZ"); rfF.i.add(crownG);
  }
  // the escape pipes aft of the paddle boxes, a brass flare on top
  for (const sx of [-1, 1]) { SB.c(0.15, 0.15, 11.2 - HDT, Q.stack(9.4, 11.3), sx * 3.9, HDT, PB.z - PB.R - 0.3, 16); SB.add(latheGeo([[0.15, 0], [0.24, 0.3], [0.21, 0.32], [0.12, 0.05]], 16), Q.brass(), mat4(sx * 3.9, 11.2, PB.z - PB.R - 0.3)); }
  // the bell between the stacks: a gold bell in a navy yoke on gold posts (on the forward roof)
  { const bz = 3.4; for (const sx of [-1, 1]) { RF.b(0.14, 1.6, 0.14, Q.navy(), sx * 0.6, HDT, bz, 0.02); RF.b(0.2, 0.1, 0.2, Q.gold(), sx * 0.6, HDT + 1.6, bz, 0.02); }
    RF.b(1.4, 0.14, 0.18, Q.gold(), 0, HDT + 1.45, bz, 0.03);
    RF.add(latheGeo([[0.05, 0.62], [0.16, 0.6], [0.2, 0.5], [0.24, 0.25], [0.34, 0.06], [0.4, 0.0], [0.36, -0.02], [0, 0.0]], 28), Q.gold(), mat4(0, HDT + 0.75, bz));
    RF.add(new THREE.TorusGeometry(0.36, 0.035, 6, 28), Q.brassDk(), mat4(0, HDT + 0.78, bz, Math.PI / 2)); }
  // ---- hog chains: the iron trusses that keep the long hull straight, over hog posts on the roof ----
  for (const sx of [-1, 1]) { const x = sx * 3.5, pts: V3[] = wreck ? [[x, 7.2, 2.5], [x, 8.6, 1.6], [x, 9.3, -2.0], [x, 9.0, -6.6], [x, 7.6, -10.6], [x, HDT, -12.9]] : [[x, HDT, 5.6], [x, 7.6, 4.2], [x, 8.6, 1.6], [x, 9.3, -2.0], [x, 9.0, -6.6], [x, 7.6, -10.6], [x, HDT, -12.9]];
    SB.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 60, 0.05, 6, false), Q.ironDk());
    for (const [z, y] of [[1.6, 8.6], [-2.0, 9.3], [-6.6, 9.0], [-10.6, 7.6]] as V2[]) { SB.b(0.16, y - HDT, 0.16, K.oak("#7a5030"), x, HDT, z, 0.02); SB.b(0.22, 0.1, 0.22, Q.ironDk(), x, y - 0.05, z, 0.02); }
  }
  // the yawl on the roof aft, upside down on chocks, and the stern flagstaff
  { const Y = new THREE.Group(); Y.position.set(0, HDT + 0.32, -14.2); Y.rotation.y = Math.PI / 2; G.add(Y);
    const hullY = latheGeo([[0, -0.0], [0.42, 0.02], [0.6, 0.18], [0.62, 0.42]], 20, 0, Math.PI); const yb = new Bag();
    yb.add(hullY, Q.cream(), new THREE.Matrix4().compose(new THREE.Vector3(0, 0.42, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new THREE.Vector3(3.2, 1, 1)));
    yb.b(4.0, 0.06, 0.08, Q.crimson(), 0, 0.03, 0.6, 0.01); yb.b(4.0, 0.06, 0.08, Q.crimson(), 0, 0.03, -0.6, 0.01);
    for (const x of [-1.2, 1.2]) yb.b(0.2, 0.32, 1.4, Q.navy(), x, -0.32, 0, 0.02);
    yb.flush(Y); }
  SB.c(0.06, 0.045, 4.6, Q.gold(), 0, HDT, -15.4, 10); SB.b(0.4, 0.3, 0.4, Q.navy(), 0, HDT, -15.4, 0.03);
  SB.flush(G);
  B.flush(G); BP.flush(bdP.i); BS.flush(bdS.i); RF.flush(rfF.i);
  // ---- the wreck: the forward decks fall in, the boat settles, lists to starboard and dips her bow; debris ----
  if (wreck) {
    bdP.p.rotation.x = 0.09; bdS.p.position.set(0.6, BDT - 0.08, 0); bdS.i.position.x = -0.6; bdS.p.rotation.set(0.07, 0, -0.29); rfF.p.rotation.set(0.11, 0, -0.1);
    G.position.y = QUEEN_DECK - 0.12; G.rotation.set(0.018, 0, -0.045); G.updateMatrixWorld(true);
    // the starboard stack, fallen from the breeching across the starboard bow into the river, its crown in the water
    const A = new THREE.Vector3(2.3, 2.55, 4.5), Bw = G.worldToLocal(new THREE.Vector3(12.6, 0.2, 7.6)), d = Bw.clone().sub(A), L = d.length();
    const FS = new THREE.Group(); FS.position.copy(A); FS.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); FS.rotateY(0.5); G.add(FS);
    const fb = new Bag(); stackGeo(fb, 0, 0, 0, L, STK.r, Q.stack(L - 4.8, L - 0.4)); fb.flush(FS);
    // the blast marks, splintered planks, embers, the twisted guy, the half-sunk wreckage
    wreckFx(G, root);
    const RL = new THREE.Group(); RL.position.set(-0.4, 0.12, 9.2); RL.rotation.set(0, 0.5, Math.PI / 2 - 0.15, "YXZ"); G.add(RL);
    const rl = new Bag(); ornRail(rl, [0, 0], [0, 2.4], 0); rl.flush(RL);
    // two barrels and a crate afloat, low in the water
    for (const [x, z, ry] of [[10.8, 12.2, 0.4], [7.6, 19.6, 2.0]]) { const bb = barrel2("#b07a3e"); bb.position.set(x, 0.08, z); bb.rotation.set(Math.PI / 2 - 0.3, ry, 0.2, "YXZ"); root.add(bb); }
    { const cr = new THREE.Group(); cr.position.set(12.0, -0.12, 8.4); cr.rotation.set(0.2, 0.7, 0.15); root.add(cr); const cb = new Bag(); cb.b(0.7, 0.7, 0.7, pine2(), 0, -0.35, 0, 0.02); for (const y of [-0.3, 0.25]) cb.b(0.74, 0.07, 0.74, oak2("#8a5f36"), 0, y, 0, 0.01); cb.flush(cr); }
  }
  // ---- flags: the house flag aft, a swallowtail at the jackstaff, a long pennant over the pilot house ----
  const flags: Flag[] = [];
  const addFlag = (f: Flag, x: number, y: number, z: number) => { f.mesh.position.set(x, y, z); G.add(f.mesh); flags.push(f); };
  addFlag(flag(2.7, 1.6, houseFlag), 0, HDT + 4.55, -15.45);
  addFlag(flag(1.9, 1.15, houseFlag, true), 0, 5.75, BOW - 0.78);
  addFlag(flag(3.4, 0.6, (g, w, h) => { g.fillStyle = "#b8273d"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h / 2); g.lineTo(0, h); g.fill(); g.fillStyle = "#f2be3c"; g.beginPath(); g.moveTo(0, h * 0.36); g.lineTo(w * 0.92, h / 2); g.lineTo(0, h * 0.64); g.fill(); }), 0, TXT + 3.6, -9.0);
  { const sp = new Bag(); sp.c(0.05, 0.035, 3.7, Q.gold(), 0, TXT, -9.0, 8); sp.b(0.3, 0.2, 0.3, Q.navy(), 0, TXT, -9.0, 0.02); sp.flush(G); }
  // ---- the water she throws under way (bow wave, paddle churn, spray); setSpeed(0) for a Queen lying still ----
  const fx = wreck ? null : waterFx(); if (fx) G.add(fx.W);
  G.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; });
  // ---- the violet shade on every surface of hers (cool violet where the sun does not reach) ----
  root.traverse((ob) => { const m = ob as THREE.Mesh; if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(vio) : vio(m.material); });
  void r;

  // ---- the glow ----
  root.setGlow = (v: number) => {
    const g = THREE.MathUtils.clamp(v, 0, 1); HEAT.value = wreck ? 0 : g;
    if (fire.heatLight) fire.heatLight.intensity = 9 * g * g;
    fire.fireM.emissiveIntensity = 0.85 + 0.3 * g;
  };
  root.setGlow(o.glow ?? 0);
  let speed = 1;
  root.setSpeed = (v: number) => { speed = THREE.MathUtils.clamp(v, 0, 1); if (fx) { fx.W.visible = speed > 0.02; fx.W.scale.set(1, 0.35 + 0.65 * speed, 1); } };
  root.setSpeed(o.speed ?? 1);
  root.update = (t: number) => {
    if (!wreck) for (const W of wheels) W.rotation.x = t * 0.9 * speed;
    fx?.update(t);
    for (const f of flags) { const P = f.mesh.geometry.attributes.position as THREE.BufferAttribute, b = f.base, n = P.count;
      for (let i = 0; i < n; i++) { const u = Math.max(0, b[i * 3] / f.W), x = b[i * 3], y = b[i * 3 + 1];
        if (wreck) { P.setX(i, x * 0.32); P.setY(i, y - x * 0.62 * u); P.setZ(i, 0.07 * Math.sin(x * 7.0 + 0.4 * Math.sin(t * 0.7)) * u); }   // limp: hanging down the staff in folds
        else { P.setZ(i, f.amp * Math.pow(u, 1.2) * Math.sin(x * 2.6 - t * 7.0 + y * 0.8 + f.ph) + 0.04 * u * Math.sin(t * 3.1 + x)); P.setY(i, y - 0.05 * u * u); } }
      P.needsUpdate = true; f.mesh.geometry.computeVertexNormals(); }
  };
  root.update(0);
  root.marks = QUEEN_MARK;
  if (o.ink !== false) inkOutline(root, { width: 0.02, min: 3.2, max: 7 });
  return root;
}
