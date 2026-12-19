// THE GOLDEN FLEECE BANK VAULT — the richest miner's own strongroom, an interior set in the cartoon-shorts look
// (chunky painted parts, ink outlines from the kit, warm lamp light, blue fill in the shadows, gold that sparkles).
//
// World metres, y up. Origin = the floor of the bank lobby at the middle of the round vault doorway, on the lobby face
// of the vault's front wall (z = 0). The vault room lies behind it (z < 0, x -3.2..3.2, z -0.6..-7.6, a brick barrel
// vault springing at 2.7 m, crown 3.95 m); the lobby is in front (z > 0, x -5.2..5.2, z 0..9.2, 5.4 m high).
// The round door (opening radius 1.12 m, centre 1.32 m up) hangs on its hinge pillar at x = 1.62, z = 0.32 and stands
// swung open into the lobby (about 112°), its inner face with the bolt-work and the time lock towards the lobby's middle,
// its outer face with the brass handwheel, combination dial, maker's plate and the ring lettering turned to the right.
//
//   const V = goldenFleeceVault();  scene.add(V.group);  inkOutline(V.group, { width: 0.02, min: 3.2, max: 7 });
//   const look = vaultLighting(scene, river);           // dims/redirects the kit sun and sky for the interior
//   every frame: look(); V.update(t, cam);              // gold glints twinkle, lamp flames flicker
//   V.marks.miner / doorway / sill / desk: where characters stand ({ pos, ry }: ry = facing, 0 = towards +z)
//   V.marks.cams: good camera placements [x, y, z, lx, ly, lz, fov]
//   V.door.set(angle): swing the door (0 = shut, 1.95 = the set's open pose)
//
// The user's rules: no clusters or rows of small dots, holes, rivets or bolts. The detail is bands, straps, seams,
// planks, long bars, lettering and real small props. Coins are solid gold discs with a bevelled edge (no rings).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, cyl, mesh, rng } from "../barings/real";
import { K } from "./kitpaint";
import { flatPaint, paintedMetal } from "./kit/painted_wood";
import { lathe } from "./items";
import { strongbox2, scale as balance, tube, pouch } from "./props2";
import type { River } from "./river";

type V3 = [number, number, number];
const g = () => new THREE.Group();
const memo = new Map<string, unknown>();
const once = <T>(k: string, f: () => T): T => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) as T; };
const SERIF = `"DejaVu Serif", "Bitstream Charter", Georgia, serif`;

// ---------------- layout ----------------
const A = 3.2;           // inside faces of the vault's side walls at x = ±A
const ZF = -0.6;         // inside face of the front wall
const ZB = -7.6;         // inside face of the back wall
const HS = 2.7;          // springing of the barrel vault
const RISE = 1.25;       // its rise (crown at HS + RISE)
const DC = 1.32, RO = 1.12;          // door centre height, opening radius
const LX = 5.2, LZ = 9.2, LH = 5.4;  // lobby half width, depth, height
const PIL = [-2.4, -5.0];            // stone pilasters and arch ribs along the vault
const PX = 1.62, PZ = 0.32;          // hinge pillar axis
const OPEN = 1.78;                   // the door's open angle (rad)

// ======================================================================================================
// PAINT
// ======================================================================================================
const cvs = (w: number, h: number, draw: (q: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); return c; };
const texOf = (c: HTMLCanvasElement, srgb = true, wrap = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const rgba = (c: THREE.Color, a: number) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;

/** box-projected canvas material (kitpaint's trick: uv from the object-space position, `metres` = one repeat) */
const boxMat = (c: HTMLCanvasElement, metres: number, o: { rough?: number; bump?: HTMLCanvasElement; relief?: number } = {}) => {
  const m = new THREE.MeshStandardMaterial({ map: texOf(c), bumpMap: o.bump ? texOf(o.bump, false) : null, bumpScale: o.relief ?? 1, roughness: o.rough ?? 0.85 });
  const U = { uScale: { value: 1 / metres } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = "uniform float uScale;\n" + sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      { vec3 an = abs(normal); vec2 q = an.x > an.y && an.x > an.z ? position.zy : (an.y > an.z ? position.xz : position.xy); q *= uScale;
        vMapUv = q; ${o.bump ? "vBumpMapUv = q;" : ""} }`); };
  m.customProgramCacheKey = () => "vboxp" + (o.bump ? "b" : "");
  return m;
};
/** canvas material on the mesh's own UVs (in repeats) */
const uvMat = (c: HTMLCanvasElement, o: { rough?: number; bump?: HTMLCanvasElement; relief?: number } = {}) =>
  new THREE.MeshStandardMaterial({ map: texOf(c), bumpMap: o.bump ? texOf(o.bump, false) : null, bumpScale: o.relief ?? 1, roughness: o.rough ?? 0.85 });

/** painted brick (kitpaint's drawing): rows of clean bricks, cream joints with relief, a light top edge */
const brickCanvas = (base: string, mortar: string, seed: number) => once(`bc${base}${seed}`, () => {
  const W = 512, rows = 8, cols = 4, bh = W / rows, bw = W / cols, j = 8, R = rnd(seed * 7919), B = new THREE.Color(base);
  const b = cvs(W, W, (q) => { q.fillStyle = "#000"; q.fillRect(0, 0, W, W); });
  const c = cvs(W, W, (q) => {
    q.fillStyle = mortar; q.fillRect(0, 0, W, W); const gb = b.getContext("2d")!;
    for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
      const x = k * bw + (r % 2 ? bw / 2 : 0), y = r * bh, cl = B.clone().multiplyScalar(0.93 + R() * 0.14);
      q.fillStyle = `#${cl.getHexString()}`; q.fillRect(x + j / 2, y + j / 2, bw - j, bh - j);
      q.fillStyle = "rgba(255,232,200,0.24)"; q.fillRect(x + j / 2, y + j / 2, bw - j, 6);
      q.fillStyle = "rgba(60,20,10,0.18)"; q.fillRect(x + j / 2, y + bh - j / 2 - 6, bw - j, 6);
      gb.fillStyle = "#fff"; gb.fillRect(x + j / 2, y + j / 2, bw - j, bh - j);
    } });
  const bb = cvs(W, W, (q) => { q.filter = "blur(2px)"; q.drawImage(b, 0, 0); });
  return { c, bb };
});
/** dressed stone blocks (ashlar): big blocks with a lighter top edge, a darker foot, fine cream joints */
const ashlarCanvas = (base: string, seed: number) => once(`as${base}${seed}`, () => {
  const W = 512, rows = 3, cols = 2, bh = W / rows, bw = W / cols, j = 6, R = rnd(seed * 7919), B = new THREE.Color(base);
  const b = cvs(W, W, (q) => { q.fillStyle = "#000"; q.fillRect(0, 0, W, W); });
  const c = cvs(W, W, (q) => {
    q.fillStyle = `#${B.clone().multiplyScalar(0.58).getHexString()}`; q.fillRect(0, 0, W, W); const gb = b.getContext("2d")!;
    for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
      const x = k * bw + (r % 2 ? bw / 2 : 0), y = r * bh, cl = B.clone().multiplyScalar(0.95 + R() * 0.1);
      q.fillStyle = `#${cl.getHexString()}`; q.fillRect(x + j / 2, y + j / 2, bw - j, bh - j);
      q.fillStyle = "rgba(255,244,222,0.32)"; q.fillRect(x + j / 2, y + j / 2, bw - j, 9); q.fillRect(x + j / 2, y + j / 2, 7, bh - j);
      q.fillStyle = "rgba(90,50,20,0.16)"; q.fillRect(x + j / 2, y + bh - j / 2 - 10, bw - j, 10);
      // a few long soft tool strokes across the face (painted, not noise)
      q.strokeStyle = rgba(B.clone().multiplyScalar(0.86), 0.35); q.lineWidth = 3;
      for (let s = 0; s < 2; s++) { const yy = y + bh * (0.3 + 0.4 * R()); q.beginPath(); q.moveTo(x + 20 + R() * 30, yy); q.lineTo(x + bw - 30 - R() * 40, yy + (R() - 0.5) * 8); q.stroke(); }
      gb.fillStyle = "#fff"; gb.fillRect(x + j / 2, y + j / 2, bw - j, bh - j);
    } });
  const bb = cvs(W, W, (q) => { q.filter = "blur(2px)"; q.drawImage(b, 0, 0); });
  return { c, bb };
});
/** polished floor tiles: cream and oxblood squares, thin dark grout, a lighter edge and one soft sheen stroke per tile */
const tileCanvas = () => once("tiles", () => {
  // 8 x 8 tiles per repeat (4.8 m), each tile's tone varied by about ±5 %, and a few big soft gloss shapes laid across
  // the whole floor (never one identical sheen stroke per tile)
  const W = 1024, n = 8, s = W / n, cols = ["#f1e2c2", "#a8362c"], R = rnd(4242);
  const c = cvs(W, W, (q) => {
    q.fillStyle = "#4a2416"; q.fillRect(0, 0, W, W);
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
      const x = i * s, y = k * s, col = new THREE.Color(cols[(i + k) % 2]).multiplyScalar(0.95 + R() * 0.1);
      q.fillStyle = `#${col.getHexString()}`; q.fillRect(x + 2, y + 2, s - 4, s - 4);
      q.fillStyle = rgba(col.clone().lerp(new THREE.Color("#fff6e4"), 0.35), 0.7); q.fillRect(x + 2, y + 2, s - 4, 4); q.fillRect(x + 2, y + 2, 4, s - 4);
      q.fillStyle = rgba(col.clone().multiplyScalar(0.7), 0.5); q.fillRect(x + 2, y + s - 6, s - 4, 4); q.fillRect(x + s - 6, y + 2, 4, s - 4);
    }
    for (let j = 0; j < 9; j++) { const x0 = R() * W, y0 = R() * W, rw = 150 + R() * 170, rh = 34 + R() * 40, a = -0.75 + (R() - 0.5) * 0.4, al = 0.1 + R() * 0.08;
      for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { q.save(); q.translate(x0 + dx, y0 + dy); q.rotate(a); q.scale(rw / rh, 1);
        const gr = q.createRadialGradient(0, 0, 0, 0, 0, rh); gr.addColorStop(0, `rgba(255,250,236,${al})`); gr.addColorStop(1, "rgba(255,250,236,0)"); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, rh, 0, 7); q.fill(); q.restore(); } }
  });
  return c;
});
/** a soft round blob (alpha falls off to the edge): floor light pools and corner shade */
const softTex = () => once("softT", () => texOf(cvs(256, 256, (q) => { const gr = q.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); }), true, false));
/** an irregular scuff: a few overlapping long soft smears (no specks) */
const scuffTex = (seed: number) => once(`scuff${seed}`, () => texOf(cvs(512, 256, (q) => { const R = rnd(seed * 31 + 7);
  for (let i = 0; i < 6; i++) { const x = 140 + R() * 230, y = 95 + R() * 66, ry = 26 + R() * 22, sx = 2.2 + R() * 2.2; q.save(); q.translate(x, y); q.rotate((R() - 0.5) * 0.35); q.scale(sx, 1);
    const gr = q.createRadialGradient(0, 0, 0, 0, 0, ry); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, ry, 0, 7); q.fill(); q.restore(); } }), true, false));
/** a painted floor overlay (light pool, shade, scuff): a flat unlit quad just above the floor, never inked */
const floorDecal = (p: THREE.Object3D, tex: THREE.Texture, x: number, z: number, w: number, d: number, color: string, opacity: number, o: { add?: boolean; ry?: number; y?: number } = {}) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.rotation.set(-Math.PI / 2, 0, o.ry ?? 0); m.position.set(x, o.y ?? 0.003, z); m.renderOrder = 2; m.userData.noInk = true; m.castShadow = false; m.receiveShadow = false; p.add(m); return m; };

/** a warm HDR room for the metals to reflect: dark brown, a bright lamp-lit band, hot lamp spots and one cool patch */
function roomEnv(tint: [number, number, number], cool: number) {
  return once(`env${tint}${cool}`, () => {
    const W = 256, H = 128, d = new Float32Array(W * H * 4);
    const lamps: V3[] = [[0.3, 0.35, 1], [1.4, 0.22, 0.8], [2.6, 0.42, 1], [-1.0, 0.3, 0.9], [-2.2, 0.18, 0.8], [0.9, 1.05, 1.3], [-0.4, 0.02, 0.5], [-2.9, 0.6, 0.7]];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const lon = ((x + 0.5) / W) * 2 * Math.PI - Math.PI, lat = ((y + 0.5) / H) * Math.PI - Math.PI / 2;
      let r: number, gg: number, b: number;
      if (lat > 0) { const k = lat / (Math.PI / 2); r = 0.5 - 0.3 * k; gg = 0.3 - 0.18 * k; b = 0.13 - 0.07 * k; }
      else { const k = -lat / (Math.PI / 2); r = 0.22 - 0.16 * k; gg = 0.1 - 0.07 * k; b = 0.05 - 0.035 * k; }
      const band = Math.exp(-(((lat - 0.12) / 0.13) ** 2)) * Math.max(0, Math.sin(lon * 3 + 0.6));
      r += 1.2 * band; gg += 0.95 * band; b += 0.55 * band;
      const dl0 = Math.atan2(Math.sin(lon - 2.4), Math.cos(lon - 2.4)), door = Math.exp(-((dl0 / 0.4) ** 2 + ((lat - 0.1) / 0.35) ** 2));
      r += 0.3 * cool * door; gg += 0.5 * cool * door; b += 0.95 * cool * door;
      for (const [lo, la, s] of lamps) { const dl = Math.atan2(Math.sin(lon - lo), Math.cos(lon - lo)); const q = Math.exp(-((dl * Math.cos(la)) ** 2 + (lat - la) ** 2) / 0.005); r += 26 * s * q; gg += 22 * s * q; b += 15 * s * q; }
      const i = (y * W + x) * 4; d[i] = r * tint[0]; d[i + 1] = gg * tint[1]; d[i + 2] = b * tint[2]; d[i + 3] = 1;
    }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType);
    t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true;
    return t;
  });
}
const warmEnv = () => roomEnv([1, 1, 1], 1);
const coolEnv = () => roomEnv([0.8, 0.95, 1.25], 2.2);

/** cartoon gold: metals go white at grazing angles (Fresnel f90 = 1), which bleaches the tops of distant bars; here the
 *  grazing reflectance is capped so gold stays gold at every angle */
const goldShader = <T extends THREE.MeshStandardMaterial>(m: T) => {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n\tmaterial.specularF90 = 0.22;"); };
  m.customProgramCacheKey = () => "vgold"; return m; };
/** the vault's paint box */
const M = {
  gold: () => once("gold", () => goldShader(new THREE.MeshStandardMaterial({ color: "#ffd84a", metalness: 0.92, roughness: 0.2, envMap: warmEnv(), envMapIntensity: 1.1, emissive: new THREE.Color("#9a6400"), emissiveIntensity: 0.16 }))),
  goldHeap: () => once("goldHeap", () => goldShader(new THREE.MeshStandardMaterial({ color: "#f5bc2c", metalness: 0.85, roughness: 0.38, envMap: warmEnv(), envMapIntensity: 1.0, emissive: new THREE.Color("#7a4800"), emissiveIntensity: 0.2 }))),
  goldBar: () => once("goldBar", () => goldShader(new THREE.MeshStandardMaterial({ color: "#ffd645", map: barTex(), metalness: 0.92, roughness: 0.22, envMap: warmEnv(), envMapIntensity: 1.1, emissive: new THREE.Color("#9a6400"), emissiveIntensity: 0.14 }))),
  // a big coin: less mirror than the bars, more glow, so its rim never goes dark and its face stays within about 10 %
  coin: () => once("coin", () => goldShader(new THREE.MeshStandardMaterial({ color: "#f7c232", metalness: 0.85, roughness: 0.38, envMap: warmEnv(), envMapIntensity: 1.0, emissive: new THREE.Color("#8a5600"), emissiveIntensity: 0.3 }))),
  brass: () => once("brass", () => new THREE.MeshStandardMaterial({ color: "#d09a3e", metalness: 0.75, roughness: 0.34, envMap: warmEnv(), envMapIntensity: 0.85 })),
  brassDk: () => once("brassDk", () => new THREE.MeshStandardMaterial({ color: "#9c6c2a", metalness: 0.65, roughness: 0.4, envMap: warmEnv(), envMapIntensity: 0.7 })),
  steel: () => once("steel", () => new THREE.MeshStandardMaterial({ color: "#a9bad0", metalness: 0.82, roughness: 0.26, envMap: coolEnv(), envMapIntensity: 1.0 })),
  steelDk: () => once("steelDk", () => new THREE.MeshStandardMaterial({ color: "#62738c", metalness: 0.62, roughness: 0.34, envMap: coolEnv(), envMapIntensity: 0.8 })),
  pan: () => once("pan", () => paintedMetal("#3b3f4c", { rough: 0.45, metal: 0.25 })),
  steelIn: () => once("steelIn", () => { const m = M.steel().clone(); m.side = THREE.BackSide; return m; }),
  iron: () => once("iron", () => paintedMetal("#2f5f5a", { rough: 0.5, metal: 0.15 })),
  ironDk: () => once("ironDk", () => paintedMetal("#22403e", { rough: 0.55, metal: 0.12 })),
  velvet: () => once("velvet", () => flatPaint("#b01f30", 0.88)),
  sack: () => once("sack", () => flatPaint("#e2b57c", 0.9)),
  velvetDk: () => once("velvetDk", () => flatPaint("#7c1222", 0.9)),
  brick: () => once("brick", () => { const B = brickCanvas("#b0533a", "#ead6b0", 6); return boxMat(B.c, 0.9, { bump: B.bb, relief: 1.5, rough: 0.9 }); }),
  brickUV: () => once("brickUV", () => { const B = brickCanvas("#a84c36", "#e3cca4", 9); return uvMat(B.c, { bump: B.bb, relief: 1.5, rough: 0.9 }); }),
  stone: () => once("stone", () => { const S = ashlarCanvas("#e2c594", 3); return boxMat(S.c, 1.8, { bump: S.bb, relief: 1.2, rough: 0.88 }); }),
  stoneDk: () => once("stoneDk", () => { const S = ashlarCanvas("#c7a375", 5); return boxMat(S.c, 1.5, { bump: S.bb, relief: 1.2, rough: 0.88 }); }),
  trim: () => once("trim", () => flatPaint("#ecd9b2", 0.7)),
  floor: () => once("floor", () => { const m = boxMat(tileCanvas(), 4.8, { rough: 0.32 }); m.envMap = warmEnv(); m.envMapIntensity = 0.35; return m; }),
  plaster: () => once("plaster", () => flatPaint("#f1e0bf", 0.86)),
  oak: () => K.oak("#80492a"),
  oakDk: () => K.oak("#5c331c"),
  paper: () => once("paper", () => flatPaint("#f4ead0", 0.85)),
  leather: () => once("leather", () => flatPaint("#6e2a1c", 0.6)),
  navy: () => once("navy", () => flatPaint("#1f3157", 0.55)),
  glass: () => once("glass", () => new THREE.MeshStandardMaterial({ color: "#dff0f6", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, envMap: coolEnv(), envMapIntensity: 1.2 })),
  glare: () => once("glare", () => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.32, depthWrite: false })),
  shade: () => once("shade", () => new THREE.MeshStandardMaterial({ color: "#fff1d0", emissive: new THREE.Color("#ffbf62"), emissiveIntensity: 1.7, roughness: 0.5 })),
  flame: () => once("flame", () => new THREE.MeshStandardMaterial({ color: "#ffe08a", emissive: new THREE.Color("#ff9a2a"), emissiveIntensity: 3.0, roughness: 0.6 })),
  sky: () => once("sky", () => new THREE.MeshStandardMaterial({ color: "#cfe6f6", emissive: new THREE.Color("#bfe0ff"), emissiveIntensity: 1.1, roughness: 0.9 })),
};

// ---------------- canvas lettering ----------------
const rrect = (q: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { q.beginPath(); q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath(); };
/** the stamp on top of every bar: a border and "GOLDEN FLEECE / FINE GOLD" (top face = upper 72 % of the canvas) */
const barTex = () => once("barTex", () => texOf(cvs(512, 256, (q) => {
  q.fillStyle = "#ffffff"; q.fillRect(0, 0, 512, 256);
  const sg = q.createLinearGradient(0, 213, 0, 241); sg.addColorStop(0, "#ffffff"); sg.addColorStop(0.45, "#fff0c8"); sg.addColorStop(1, "#c9a252"); q.fillStyle = sg; q.fillRect(0, 196, 512, 60);
  q.strokeStyle = "rgba(255,255,255,0.9)"; q.lineWidth = 3; q.beginPath(); q.moveTo(0, 215); q.lineTo(512, 215); q.stroke();
  const ink = "#b9761c"; q.strokeStyle = ink; q.lineWidth = 8; rrect(q, 26, 20, 460, 140, 18); q.stroke();
  q.fillStyle = ink; q.textAlign = "center"; q.textBaseline = "middle";
  q.font = `bold 52px ${SERIF}`; q.fillText("GOLDEN FLEECE", 256, 70); q.font = `bold 34px ${SERIF}`; q.fillText("FINE GOLD   400 OZ", 256, 124);
}), true, false));
/** lettering round a ring (RingGeometry UVs are planar: the ring covers rIn..1 of the canvas half-width) */
const ringTex = (text: string, rIn: number, bg: string, fg: string, edge: string) => once(`ring${text}`, () => texOf(cvs(1024, 1024, (q) => {
  const C = 512; q.fillStyle = bg; q.beginPath(); q.arc(C, C, C, 0, 7); q.arc(C, C, C * rIn, 0, 7, true); q.fill();
  q.strokeStyle = edge; q.lineWidth = 10; for (const r of [0.975, rIn + 0.025]) { q.beginPath(); q.arc(C, C, C * r, 0, 7); q.stroke(); }
  const rt = C * (rIn + 1) / 2 - 2, fs = C * (1 - rIn) * 0.52; q.font = `bold ${fs}px ${SERIF}`; q.fillStyle = fg; q.textAlign = "center"; q.textBaseline = "middle";
  const chars = [...text], ws = chars.map((ch) => q.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0), gap = (2 * Math.PI * rt - tot) / chars.length;
  let a = -Math.PI / 2 - (ws[0] / 2) / rt;
  chars.forEach((ch, i) => { const am = a + (ws[i] / 2) / rt; q.save(); q.translate(C + rt * Math.cos(am), C + rt * Math.sin(am)); q.rotate(am + Math.PI / 2); q.fillText(ch, 0, 0); q.restore(); a += (ws[i] + gap) / rt; });
}), true, false));
/** a painted sign board: background, gilt border, one or two lines of lettering */
const signTex = (lines: [string, number][], w: number, h: number, bg: string, fg: string, o: { border?: string; shadow?: string; font?: string } = {}) =>
  once(`sign${lines.map((l) => l[0]).join("|")}${w}${bg}`, () => texOf(cvs(w, h, (q) => {
    q.fillStyle = bg; q.fillRect(0, 0, w, h);
    if (o.border) { q.strokeStyle = o.border; q.lineWidth = h * 0.04; rrect(q, h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14, h * 0.08); q.stroke(); }
    q.textAlign = "center"; q.textBaseline = "middle";
    const tot = lines.reduce((s, l) => s + l[1], 0); let y = (h - tot * h) / 2;
    for (const [t, k] of lines) { const fs = h * k * 0.78; q.font = `bold ${fs}px ${o.font ?? SERIF}`;
      const mw = q.measureText(t).width, sx = Math.min(1, (w * 0.86) / mw); q.save(); q.translate(w / 2, y + (h * k) / 2); q.scale(sx, 1);
      if (o.shadow) { q.fillStyle = o.shadow; q.fillText(t, fs * 0.05, fs * 0.06); } q.fillStyle = fg; q.fillText(t, 0, 0); q.restore(); y += h * k; }
  }), true, false));
/** a dial face: cream, a few tick bars and numbers (combination dial) or 12 hour bars and two hands (clock) */
const dialTex = (kind: "combo" | "clock") => once(`dial${kind}`, () => texOf(cvs(512, 512, (q) => {
  const C = 256; q.fillStyle = "#f3e6c6"; q.beginPath(); q.arc(C, C, C, 0, 7); q.fill();
  q.strokeStyle = "#3a2414"; q.lineCap = "round";
  if (kind === "combo") {
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * Math.PI - Math.PI / 2, L = i % 2 ? 26 : 50; q.lineWidth = i % 2 ? 7 : 11; q.beginPath(); q.moveTo(C + Math.cos(a) * (C - 16), C + Math.sin(a) * (C - 16)); q.lineTo(C + Math.cos(a) * (C - 16 - L), C + Math.sin(a) * (C - 16 - L)); q.stroke(); }
    q.fillStyle = "#3a2414"; q.font = `bold 54px ${SERIF}`; q.textAlign = "center"; q.textBaseline = "middle";
    for (let i = 0; i < 10; i += 2) { const a = (i / 10) * 2 * Math.PI - Math.PI / 2; q.fillText(String(i * 10), C + Math.cos(a) * (C - 120), C + Math.sin(a) * (C - 120)); }
  } else {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, L = i % 3 ? 34 : 60; q.lineWidth = i % 3 ? 10 : 18; q.beginPath(); q.moveTo(C + Math.cos(a) * (C - 18), C + Math.sin(a) * (C - 18)); q.lineTo(C + Math.cos(a) * (C - 18 - L), C + Math.sin(a) * (C - 18 - L)); q.stroke(); }
    q.lineWidth = 20; q.beginPath(); q.moveTo(C, C); q.lineTo(C + 90, C - 90); q.stroke(); q.lineWidth = 13; q.beginPath(); q.moveTo(C, C); q.lineTo(C - 40, C - 165); q.stroke();
    q.fillStyle = "#3a2414"; q.font = `bold 40px ${SERIF}`; q.textAlign = "center"; q.fillText("72 HOURS", C, C + 120);
  }
}), true, false));
/** brushed steel for the door face: a cool steel base with long straight horizontal streaks, lighter towards the top */
const brushedTex = () => once("brushed", () => texOf(cvs(512, 512, (q) => {
  const gr = q.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#dfe7f1"); gr.addColorStop(0.55, "#b9c6d6"); gr.addColorStop(1, "#9eacbf"); q.fillStyle = gr; q.fillRect(0, 0, 512, 512);
  const R = rnd(77);
  for (let i = 0; i < 60; i++) { const y = R() * 512, h = 1 + R() * 3, x0 = R() * 200 - 100, L = 260 + R() * 360; q.fillStyle = R() < 0.5 ? `rgba(255,255,255,${0.1 + R() * 0.16})` : `rgba(60,72,92,${0.06 + R() * 0.1})`; q.fillRect(x0, y, L, h); }
  const sh = q.createLinearGradient(0, 120, 0, 230); sh.addColorStop(0, "rgba(255,255,255,0)"); sh.addColorStop(0.5, "rgba(255,255,255,0.22)"); sh.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = sh; q.fillRect(0, 120, 512, 110);
}), true, false));
/** a dust sack's canvas, wrapped round the lathe (u round, v up the profile, near-isotropic): woven tan canvas drawn as
 *  faint long crossing lines, soft gathered folds from the neck, a darker crease band under the tie, a cool violet foot
 *  where it sits in the shade of its neighbours, and the GOLDEN FLEECE / GOLD DUST stamp three times round (every view
 *  shows one), each turned a little */
const SACK_V = { neck: 0.775, creaseBot: 0.68, belly: 0.385 };
const sackTex = (variant: number) => once(`sackTex${variant}`, () => texOf(cvs(1536, 768, (q) => {
  const W = 1536, H = 768, R = rnd(variant * 97 + 13), Y = (v: number) => (1 - v) * H;
  const base = new THREE.Color(["#d9ac6c", "#d2a262", "#dcb274", "#cf9e5e"][variant % 4]);
  q.fillStyle = `#${base.getHexString()}`; q.fillRect(0, 0, W, H);
  // weave: long crossing lines, faint
  q.lineWidth = 2; for (let y = 0; y < H; y += 26) { q.strokeStyle = `rgba(120,80,40,${0.035 + R() * 0.025})`; q.beginPath(); q.moveTo(0, y + R() * 3); q.lineTo(W, y + R() * 3); q.stroke(); }
  for (let x = 0; x < W; x += 26) { q.strokeStyle = `rgba(255,240,210,${0.04 + R() * 0.03})`; q.beginPath(); q.moveTo(x + R() * 3, 0); q.lineTo(x + R() * 3, H); q.stroke(); }
  // gathered folds running down from the neck, fading out over the belly
  for (let i = 0; i < 16; i++) { const x = (i + R() * 0.6) * (W / 16), yb = Y(SACK_V.belly + 0.05 + R() * 0.1);
    const gr = q.createLinearGradient(0, Y(SACK_V.neck), 0, yb); gr.addColorStop(0, "rgba(110,66,30,0.32)"); gr.addColorStop(1, "rgba(110,66,30,0)");
    q.strokeStyle = gr; q.lineWidth = 9 + R() * 8; q.lineCap = "round"; q.beginPath(); q.moveTo(x, Y(SACK_V.neck)); q.quadraticCurveTo(x + (R() - 0.5) * 40, (Y(SACK_V.neck) + yb) / 2, x + (R() - 0.5) * 70, yb); q.stroke();
    q.strokeStyle = "rgba(255,236,200,0.18)"; q.lineWidth = 5; q.beginPath(); q.moveTo(x + 12, Y(SACK_V.neck)); q.lineTo(x + 18 + (R() - 0.5) * 30, (Y(SACK_V.neck) + yb) / 2); q.stroke(); }
  // the crease under the tie: a darker band, and the tuft above the tie a touch lighter
  { const gr = q.createLinearGradient(0, Y(SACK_V.neck), 0, Y(SACK_V.creaseBot)); gr.addColorStop(0, "rgba(96,54,22,0.55)"); gr.addColorStop(0.5, "rgba(96,54,22,0.35)"); gr.addColorStop(1, "rgba(96,54,22,0)"); q.fillStyle = gr; q.fillRect(0, Y(SACK_V.neck), W, Y(SACK_V.creaseBot) - Y(SACK_V.neck)); }
  { const gr = q.createLinearGradient(0, 0, 0, Y(SACK_V.neck)); gr.addColorStop(0, "rgba(255,240,210,0.25)"); gr.addColorStop(1, "rgba(255,240,210,0)"); q.fillStyle = gr; q.fillRect(0, 0, W, Y(SACK_V.neck)); }
  // a cool violet foot (where neighbouring sacks shade it)
  { const gr = q.createLinearGradient(0, Y(0.3), 0, H); gr.addColorStop(0, "rgba(92,70,140,0)"); gr.addColorStop(0.6, "rgba(92,70,140,0.4)"); gr.addColorStop(1, "rgba(80,60,130,0.6)"); q.fillStyle = gr; q.fillRect(0, Y(0.3), W, H - Y(0.3)); }
  // the stamp, three times round
  for (let k = 0; k < 3; k++) { const cx = (k + 0.5) * (W / 3), cy = Y(SACK_V.belly), a = (R() - 0.5) * 0.24 + [-0.06, 0.05, 0.02, -0.03][variant % 4];
    q.save(); q.translate(cx, cy); q.rotate(a); q.globalAlpha = 0.86;
    q.strokeStyle = "#6e2a18"; q.lineWidth = 7; rrect(q, -190, -96, 380, 192, 26); q.stroke(); q.lineWidth = 3; rrect(q, -176, -82, 352, 164, 18); q.stroke();
    q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = "#6e2a18"; q.font = `bold 50px ${SERIF}`; q.fillText("GOLDEN", 0, -42, 330); q.fillText("FLEECE", 0, 10, 330);
    q.fillStyle = "#a3261c"; q.font = `bold 36px ${SERIF}`; q.fillText("GOLD DUST", 0, 58, 320); q.restore(); }
}), true, true));
/** the red runner: red pile with a worn, paler walking path down the middle, threadbare patches along the edges and a
 *  grubby foot at the door end (u across, v along; v = 0 at the door end) */
const runnerTex = () => once("runner", () => texOf(cvs(256, 1024, (q) => {
  const R = rnd(55); q.fillStyle = "#b01e2f"; q.fillRect(0, 0, 256, 1024);
  // pile: a few big soft tone patches (no stripes)
  for (let i = 0; i < 10; i++) { const x = R() * 256, y = R() * 1024, rr = 60 + R() * 90; const gr = q.createRadialGradient(x, y, 0, x, y, rr);
    const c = R() < 0.5 ? "120,10,26" : "214,64,72"; gr.addColorStop(0, `rgba(${c},0.22)`); gr.addColorStop(1, `rgba(${c},0)`); q.fillStyle = gr; q.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
  // dark edges (pile flattened less at the sides)
  { const gr = q.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(70,0,14,0.35)"); gr.addColorStop(0.16, "rgba(70,0,14,0)"); gr.addColorStop(0.84, "rgba(70,0,14,0)"); gr.addColorStop(1, "rgba(70,0,14,0.35)"); q.fillStyle = gr; q.fillRect(0, 0, 256, 1024); }
  // the walking path: a soft pale wavering band, paler towards the door end (canvas bottom)
  for (let y = 0; y < 1024; y += 4) { const t = y / 1024, cx = 128 + Math.sin(y * 0.006) * 14, w = 58 + 22 * t, a = 0.2 + 0.2 * t;
    const gr = q.createLinearGradient(cx - w, 0, cx + w, 0); gr.addColorStop(0, "rgba(232,140,128,0)"); gr.addColorStop(0.5, `rgba(232,140,128,${a})`); gr.addColorStop(1, "rgba(232,140,128,0)"); q.fillStyle = gr; q.fillRect(cx - w, y, 2 * w, 4); }
  // threadbare edges: long irregular pale wedges biting in from both edges
  for (const side of [0, 1]) for (let i = 0; i < 5; i++) { const y = 60 + R() * 880, h = 90 + R() * 150, d = 16 + R() * 20;
    q.fillStyle = "rgba(230,170,140,0.45)"; q.beginPath(); const e = side ? 256 : 0, sgn = side ? -1 : 1;
    q.moveTo(e, y); q.quadraticCurveTo(e + sgn * d, y + h * 0.3, e + sgn * d * 0.6, y + h * 0.6); q.quadraticCurveTo(e + sgn * d * 0.3, y + h * 0.85, e, y + h); q.closePath(); q.fill(); }
  // grubby door end
  { const gr = q.createLinearGradient(0, 1024, 0, 800); gr.addColorStop(0, "rgba(60,24,20,0.45)"); gr.addColorStop(1, "rgba(60,24,20,0)"); q.fillStyle = gr; q.fillRect(0, 800, 256, 224); }
}), true, false));
/** the end panel of a shelf: painted iron with the clerk's chalk tally (long strokes in fives) and a chalked word */
const tallyTex = (seed: number, word: string) => once(`tally${seed}${word}`, () => texOf(cvs(256, 1024, (q) => {
  const R = rnd(seed * 13 + 5); q.fillStyle = "#2c5a55"; q.fillRect(0, 0, 256, 1024);
  { const gr = q.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,255,0.08)"); gr.addColorStop(1, "rgba(0,0,0,0.12)"); q.fillStyle = gr; q.fillRect(0, 0, 256, 1024); }
  q.strokeStyle = "rgba(240,236,222,0.85)"; q.lineCap = "round"; q.fillStyle = "rgba(240,236,222,0.85)";
  q.font = `italic bold 40px ${SERIF}`; q.textAlign = "center"; q.fillText(word, 128, 560, 220);
  const groups = 2 + (seed % 3);
  for (let gi = 0; gi < groups; gi++) { const gx = 40 + (gi % 2) * 108, gy = 610 + Math.floor(gi / 2) * 120;
    q.lineWidth = 7; for (let k = 0; k < 4; k++) { const x = gx + k * 18 + (R() - 0.5) * 3; q.beginPath(); q.moveTo(x, gy + (R() - 0.5) * 6); q.lineTo(x + (R() - 0.5) * 6, gy + 84 + (R() - 0.5) * 6); q.stroke(); }
    q.lineWidth = 6; q.beginPath(); q.moveTo(gx - 10, gy + 70); q.lineTo(gx + 72, gy + 14); q.stroke(); }
  // a smudge where a sleeve rubbed the chalk
  const gr = q.createRadialGradient(150, 470, 0, 150, 470, 90); gr.addColorStop(0, "rgba(240,236,222,0.14)"); gr.addColorStop(1, "rgba(240,236,222,0)"); q.fillStyle = gr; q.fillRect(40, 380, 240, 180);
}), true, false));
/** the deposit ledger, open: two ruled pages with a red margin rule and the miner's entries */
const ledgerTex = () => once("ledger", () => texOf(cvs(1024, 640, (q) => {
  q.fillStyle = "#f6ecd2"; q.fillRect(0, 0, 1024, 640);
  const gr = q.createLinearGradient(452, 0, 572, 0); gr.addColorStop(0, "rgba(120,80,40,0)"); gr.addColorStop(0.5, "rgba(120,80,40,0.45)"); gr.addColorStop(1, "rgba(120,80,40,0)"); q.fillStyle = gr; q.fillRect(452, 0, 120, 640);
  // every page keeps a clear margin (8 % at the outer edges, more at the gutter) so no letter ever reaches a page edge;
  // three columns per page (date | name | ounces) with a ruled gap between the date and the name
  const pg = [{ x0: 48, x1: 452 }, { x0: 586, x1: 976 }];
  q.strokeStyle = "rgba(70,110,190,0.45)"; q.lineWidth = 2;
  for (const p of pg) for (let y = 160; y < 600; y += 40) { q.beginPath(); q.moveTo(p.x0 - 8, y); q.lineTo(p.x1 + 8, y); q.stroke(); }
  q.strokeStyle = "rgba(200,40,40,0.7)"; q.lineWidth = 3;
  for (const x of [48 + 92, 48 + 97, 586 + 92, 586 + 97]) { q.beginPath(); q.moveTo(x, 76); q.lineTo(x, 596); q.stroke(); }
  q.fillStyle = "#3a2414"; q.textBaseline = "alphabetic"; q.font = `bold 30px ${SERIF}`; q.textAlign = "center";
  q.fillText("GOLDEN FLEECE BANK", 250, 58, 380); q.fillText("DEPOSITS  1871", 781, 58, 360);
  q.font = `italic 27px ${SERIF}`; q.fillStyle = "#2a1d40";
  const row = (p: { x0: number; x1: number }, i: number, d: string, w: string, oz: string, dateW: number) => { const y = 152 + i * 40;
    q.textAlign = "left"; if (d) { q.font = `italic 22px ${SERIF}`; q.fillText(d, p.x0, y, 84); q.font = `italic 27px ${SERIF}`; } q.fillText(w, p.x0 + dateW, y, (oz ? p.x1 - 108 : p.x1) - (p.x0 + dateW));
    if (oz) { q.textAlign = "right"; q.fillText(oz, p.x1, y, 100); } };
  const L: [string, string, string][] = [["June 2", "Whitmore, S. P.", "1,240 oz"], ["June 3", "Whitmore, S. P.", "980 oz"], ["June 5", "Whitmore, S. P.", "2,115 oz"], ["June 7", "Whitmore, S. P.", "1,760 oz"], ["June 9", "Gold dust, 40 sacks", "3,200 oz"], ["June 10", "Bars, 60", "24,000 oz"], ["June 12", "Nuggets, case", "412 oz"]];
  L.forEach(([d, w, oz], i) => row(pg[0], i, d, w, oz, 110));
  const R: [string, string, string][] = [["June 13", "Whitmore, S. P.", "2,030 oz"], ["June 14", "Contract of Carriage", ""], ["", "Fastest boat to the Mint", ""], ["", "$500 the trip", ""], ["", "$100 bonus each trip", ""], ["", "Total in vault", "41,640 oz"]];
  R.forEach(([d, w, oz], i) => row(pg[1], i, d, w, oz, 110));
  q.strokeStyle = "#2a1d40"; q.lineWidth = 3; q.beginPath(); q.moveTo(856, 366); q.lineTo(976, 366); q.moveTo(856, 372); q.lineTo(976, 372); q.stroke();
}), true, false));
/** a 4-point star glint (additive) */
const glintTex = () => once("glint", () => { const t = texOf(cvs(128, 128, (q) => {
  const C = 64, gr = q.createRadialGradient(C, C, 0, C, C, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,240,200,0.5)"); gr.addColorStop(1, "rgba(255,220,150,0)");
  q.fillStyle = gr; q.fillRect(0, 0, 128, 128); q.fillStyle = "rgba(255,250,230,0.95)";
  for (const [dx, dy] of [[1, 0], [0, 1]]) { q.beginPath(); q.moveTo(C - dx * 62, C - dy * 62); q.lineTo(C + dy * 5, C + dx * 5); q.lineTo(C + dx * 62, C + dy * 62); q.lineTo(C - dy * 5, C - dx * 5); q.closePath(); q.fill(); }
}), true, false); return t; });

/** a soft round glow (painted lamp halo) */
const glowTex = () => once("glowT", () => texOf(cvs(128, 128, (q) => { const gr = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,236,190,1)"); gr.addColorStop(0.25, "rgba(255,210,140,0.55)"); gr.addColorStop(0.6, "rgba(255,180,100,0.15)"); gr.addColorStop(1, "rgba(255,160,80,0)"); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); }), true, false));
const glow = (p: THREE.Object3D, x: number, y: number, z: number, size: number, opacity = 0.55) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: "#ffe2b0", blending: THREE.AdditiveBlending, transparent: true, opacity, depthWrite: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.renderOrder = 5; p.add(s); return s; };

// ======================================================================================================
// GEOMETRY HELPERS
// ======================================================================================================
/** reverse a geometry's winding and normals (to see a tube or a shell from the inside, front-faced and inked) */
const flip = (geo: THREE.BufferGeometry) => { const ix = geo.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); }
  const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return geo; };
/** open cylinder along z from z0 (radius r0) to z1 (radius r1) */
const cylZ = (r0: number, r1: number, z0: number, z1: number, seg = 72) => new THREE.CylinderGeometry(r1, r0, z1 - z0, seg, 1, true).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
/** flat annulus (or disc when rIn = 0) at z facing +z (dir 1) or -z (dir -1) */
const annZ = (rIn: number, rOut: number, z: number, dir: 1 | -1, seg = 72) => { const q = rIn > 0 ? new THREE.RingGeometry(rIn, rOut, seg) : new THREE.CircleGeometry(rOut, seg); if (dir < 0) q.rotateY(Math.PI); return q.translate(0, 0, z); };
/** a stepped solid of revolution about z: steps [r, z0, z1] from back to front, crisp edges (merged, so the ink wraps the corners) */
function steppedZ(steps: [number, number, number][], seg = 72) {
  const parts: THREE.BufferGeometry[] = [annZ(0, steps[0][0], steps[0][1], -1, seg)];
  steps.forEach(([r, z0, z1], i) => { parts.push(cylZ(r, r, z0, z1, seg));
    const nx = steps[i + 1]; if (nx) { if (nx[0] > r) parts.push(annZ(r, nx[0], z1, -1, seg)); else if (nx[0] < r) parts.push(annZ(nx[0], r, z1, 1, seg)); } });
  const L = steps[steps.length - 1]; parts.push(annZ(0, L[0], L[2], 1, seg));
  return mergeGeometries(parts.map((p) => { p.deleteAttribute("uv"); return p; }))!;
}
/** a stepped ring (a frame round a hole): outer radius steps [rOut, z0, z1], the hole radius rIn, lined inside */
function ringZ(rIn: number, steps: [number, number, number][], seg = 72) {
  const parts: THREE.BufferGeometry[] = [];
  steps.forEach(([r, z0, z1], i) => { parts.push(cylZ(r, r, z0, z1, seg)); const nx = steps[i + 1];
    if (nx) parts.push(nx[0] < r ? annZ(nx[0], r, z1, 1, seg) : annZ(r, nx[0], z1, -1, seg)); else parts.push(annZ(rIn, r, z1, 1, seg)); });
  parts.push(annZ(rIn, steps[0][0], steps[0][1], -1, seg));
  parts.push(flip(cylZ(rIn, rIn, steps[0][1], steps[steps.length - 1][2], seg)));
  return mergeGeometries(parts.map((p) => { p.deleteAttribute("uv"); return p; }))!;
}
const add = (p: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
/** a box between two points in the xz plane (beams, rails, arms) */
const span = (p: THREE.Object3D, a: V3, b: V3, w: number, h: number, m: THREE.Material, r = 0.01) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const o = mesh(r > 0 ? new THREE.BoxGeometry(1, 1, 1) : new THREE.BoxGeometry(1, 1, 1), m); o.scale.set(w, h, L);
  o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.lookAt(o.position.clone().add(d)); p.add(o); return o;
};
/** a group turned so its local y runs along z (for lathe parts on the door face) */
const faceZ = (p: THREE.Object3D, x: number, y: number, z: number, back = false) => { const q = g(); q.position.set(x, y, z); q.rotation.x = back ? -Math.PI / 2 : Math.PI / 2; p.add(q); return q; };

// ---------------- instanced gold (one draw call for every bar, one for every coin) ----------------
class Instancer {
  items: { p: THREE.Object3D; m: THREE.Matrix4 }[] = [];
  constructor(public geo: THREE.BufferGeometry, public mat: THREE.Material) {}
  add(p: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) {
    this.items.push({ p, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)) });
  }
  addQ(p: THREE.Object3D, pos: THREE.Vector3, q: THREE.Quaternion, s = 1) { this.items.push({ p, m: new THREE.Matrix4().compose(pos, q, new THREE.Vector3(s, s, s)) }); }
  build(root: THREE.Object3D, ink = true) {
    root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert();
    const im = new THREE.InstancedMesh(this.geo, this.mat, this.items.length);
    this.items.forEach((it, i) => im.setMatrixAt(i, inv.clone().multiply(it.p.matrixWorld).multiply(it.m)));
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.needsUpdate = true; im.userData.noInk = !ink; root.add(im); return im;
  }
}
/** a gold bar: a trapezoid with a chamfered top edge (flat facets so every face catches its own light); the top face
 *  carries the stamp (upper part of barTex), the sides a plain area. 0.30 x 0.13 at the foot, 0.085 high */
function barGeo() {
  return once("barGeo", () => {
    const w0 = 0.3, d0 = 0.13, w1 = 0.252, d1 = 0.09, h = 0.085, c = 0.014;
    const ring = (w: number, d: number, y: number): V3[] => [[-w / 2, y, -d / 2], [w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2]];
    const A0 = ring(w0, d0, 0), Bm = ring(w1 + 2 * c * 0.5, d1 + 2 * c * 0.5, h - c), Ct = ring(w1 - c, d1 - c, h);
    const pos: number[] = [], uv: number[] = [];
    const tri = (a: V3, b: V3, cc: V3, ua: number[], ub: number[], uc: number[]) => {
      const n = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...cc).sub(new THREE.Vector3(...a))), mid = new THREE.Vector3(...a).add(new THREE.Vector3(...b)).add(new THREE.Vector3(...cc)).divideScalar(3).sub(new THREE.Vector3(0, h / 2, 0));
      if (n.dot(mid) < 0) { pos.push(...a, ...cc, ...b); uv.push(...ua, ...uc, ...ub); } else { pos.push(...a, ...b, ...cc); uv.push(...ua, ...ub, ...uc); } };
    const side = (p: V3) => [0.5 + (p[0] + p[2]) / 0.6, 0.06 + p[1] * 1.2];
    const quad = (a: V3, b: V3, cc: V3, d: V3, f = side) => { tri(a, b, cc, f(a), f(b), f(cc)); tri(a, cc, d, f(a), f(cc), f(d)); };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(A0[i], A0[j], Bm[j], Bm[i]); quad(Bm[i], Bm[j], Ct[j], Ct[i]); }
    const top = (p: V3) => [0.5 + p[0] / (w1 - c) * 0.94, 0.66 + (-p[2] / (d1 - c)) * 0.6];
    quad(Ct[0], Ct[1], Ct[2], Ct[3], top); quad(A0[0], A0[1], A0[2], A0[3]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    return geo;
  });
}
/** a big cartoon coin (about 2.5 x a real double eagle): a solid disc with a rounded edge */
const coinGeo = () => once("coinGeo", () => new THREE.LatheGeometry([[0.0001, 0], [0.118, 0], [0.128, 0.008], [0.13, 0.018], [0.127, 0.028], [0.116, 0.035], [0.08, 0.038], [0.0001, 0.039]].map(([r, y]) => new THREE.Vector2(r, y)), 40));

/** a smooth gold nugget (props2's lumpy ball, in the vault's gold) */
function nug(p: THREE.Object3D, x: number, y: number, z: number, s: number, seed: number) {
  const geo = new THREE.SphereGeometry(1, 14, 10), P = geo.attributes.position, r = rng(seed), k = [r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i), d = 1 + 0.17 * Math.sin(v.x * 2.3 + k[0]) * Math.sin(v.y * 2.7 + k[1]) + 0.11 * Math.sin(v.z * 3.1 + k[2]); P.setXYZ(i, v.x * d * 1.15, v.y * d * 0.74, v.z * d); }
  geo.computeVertexNormals(); const o = mesh(geo, M.gold()); o.position.set(x, y + s * 0.62, z); o.scale.setScalar(s); o.rotation.y = r() * 6; p.add(o); return o;
}
/** props2's gold in the vault's gold paint; a coin's brass rim matches its face so it reads as one solid disc */
function regild(o: THREE.Object3D) {
  o.traverse((c) => { const me = c as THREE.Mesh; if (!me.isMesh) return;
    if (me.material === K.gold()) me.material = M.gold();
    const gp = (me.geometry as THREE.TorusGeometry).parameters as { radius?: number; tube?: number } | undefined;
    if (me.material === K.brass() && gp && gp.radius !== undefined && gp.radius < 0.035 && (gp.tube ?? 1) < 0.005) { me.material = M.gold(); me.userData.noInk = true; }
    const cp = (me.geometry as THREE.CylinderGeometry).parameters as { radiusTop?: number; height?: number } | undefined;
    if (me.material === M.gold() && cp && cp.radiusTop !== undefined && cp.radiusTop < 0.035 && (cp.height ?? 1) < 0.01) me.userData.noInk = true; });
  return o;
}

// ======================================================================================================
// THE VAULT DOOR
// ======================================================================================================
/** the round door, centre at the origin, outer face towards +z: a polished stepped plug and flange, the outer face with
 *  the lettered ring, the brass handwheel (rim and six spokes with turned grips), the combination dial and the maker's
 *  plate; the inner face with the bolt-work (four long bars that slide out through the edge, their guides and the
 *  connecting bar, the crank hub) and the brass time-lock box with two clocks behind glass; the hinge arms and collars */
function vaultDoor() {
  const D = g(), S = M.steel(), Sd = M.steelDk(), B = M.brass();
  // body: plug steps (back) to the flange, then a bevel to the face
  add(D, steppedZ([[1.03, -0.52, -0.3], [1.09, -0.3, -0.12], [1.15, -0.12, 0.0], [1.27, 0.0, 0.08]]), S);
  add(D, mergeGeometries([cylZ(1.27, 1.2, 0.08, 0.135), annZ(0, 1.2, 0.135, 1)].map((p) => { p.deleteAttribute("uv"); return p; }))!, S);
  // a polished brass band let into the face and the enamelled ring lettering inside it
  add(D, ringZ(0.84, [[1.14, 0.13, 0.15]]), B);
  { const r = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.12, 96), new THREE.MeshStandardMaterial({ map: ringTex("GOLDEN FLEECE BANK ★ COPPER LANDING ★ ", 0.86 / 1.12, "#1f3157", "#f6cd5c", "#f6cd5c"), roughness: 0.3, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }));
    r.position.z = 0.1505; D.add(r); }
  // the polished face inside the band: brushed steel, long straight horizontal streaks (no rings anywhere)
  { const f = new THREE.Mesh(new THREE.CircleGeometry(0.85, 72), new THREE.MeshStandardMaterial({ map: brushedTex(), color: "#ffffff", metalness: 0.7, roughness: 0.32, envMap: coolEnv(), envMapIntensity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
    f.position.z = 0.1356; f.userData.noInk = true; D.add(f); }
  // the handwheel
  const W = g(); W.position.z = 0.2; D.add(W);
  { const h = lathe(faceZ(W, 0, 0, -0.065), [[0, 0], [0.2, 0], [0.195, 0.05], [0.175, 0.11], [0.14, 0.17], [0.09, 0.215], [0.045, 0.24], [0, 0.245]], B, 48); h.userData.noInk = true; }
  const rim = mesh(new THREE.TorusGeometry(0.52, 0.042, 14, 72), B); rim.position.z = 0.16; W.add(rim);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2;
    const sp = mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.56, 12), B); sp.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.16); sp.rotation.z = a - Math.PI / 2; W.add(sp);
    const gq = g(); gq.position.set(Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0.16); gq.rotation.z = a - Math.PI / 2; W.add(gq);
    lathe(gq, [[0, -0.02], [0.034, -0.02], [0.03, 0.0], [0.042, 0.05], [0.04, 0.11], [0.026, 0.14], [0, 0.145]], B, 16); }
  // combination dial (top) and the maker's plate (bottom)
  { const q = faceZ(D, 0, 0.7, 0.15); lathe(q, [[0, 0], [0.15, 0], [0.15, 0.02], [0.135, 0.04], [0.0, 0.04]], B, 40);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.12, 40), new THREE.MeshStandardMaterial({ map: dialTex("combo"), roughness: 0.4 })); f.position.set(0, 0.7, 0.192); D.add(f);
    lathe(faceZ(D, 0, 0.7, 0.19), [[0, 0], [0.05, 0], [0.047, 0.025], [0.04, 0.05], [0.022, 0.064], [0, 0.067]], B, 24);
    const mk = mesh(new THREE.ConeGeometry(0.022, 0.05, 3), B); mk.position.set(0, 0.86, 0.155); mk.rotation.z = Math.PI; D.add(mk); }
  { box(D, 0.5, 0.19, 0.02, B, 0, -0.81, 0.14, 0.008);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.155), new THREE.MeshStandardMaterial({ map: signTex([["GEOCIST SAFE & LOCK CO.", 0.42], ["CINCINNATI, O.  ·  1869", 0.3]], 1024, 340, "#d6a443", "#3a210e", { border: "#3a210e" }), metalness: 0.55, roughness: 0.35, envMap: warmEnv(), envMapIntensity: 0.6 }));
    p.position.set(0, -0.715, 0.1605); D.add(p); }
  // ---- inner face: cover plate, bolt-work, time lock ----
  add(D, steppedZ([[0.9, -0.58, -0.52]]), Sd);
  const ys = [-0.62, -0.2, 0.2, 0.62];
  for (const y of ys) {
    const re = Math.sqrt(1.03 * 1.03 - y * y), x0 = -0.32, x1 = -(re + 0.36);
    box(D, x0 - x1, 0.13, 0.09, S, (x0 + x1) / 2, y - 0.065, -0.41, 0.03);                 // the bolt, through the edge
    box(D, 0.05, 0.15, 0.1, B, x1 + 0.06, y - 0.075, -0.41, 0.012);                       // its brass collar near the tip
    const xi = -Math.min(0.84, Math.sqrt(0.9 * 0.9 - y * y) - 0.04);
    box(D, Math.abs(xi + 0.1), 0.1, 0.05, S, (xi - 0.1) / 2, y - 0.05, -0.62, 0.02);      // its slide on the cover plate
    box(D, 0.07, 0.16, 0.035, Sd, xi + 0.2, y - 0.08, -0.65, 0.01);                       // guide strap over the slide
  }
  box(D, 0.09, 1.42, 0.05, S, -0.16, -0.71, -0.665, 0.02);                                // connecting bar
  lathe(faceZ(D, 0, 0, -0.58, true), [[0, 0], [0.24, 0], [0.24, 0.04], [0.2, 0.07], [0.09, 0.09], [0.07, 0.14], [0, 0.15]], B, 40);
  span(D, [0, 0, -0.68], [-0.16, 0.3, -0.69], 0.07, 0.03, B);
  // time lock: a brass box with two clocks behind glass, its label strip
  { const T = g(); T.position.set(0.36, 0.34, -0.58); D.add(T);
    box(T, 0.56, 0.36, 0.03, B, 0, 0, -0.015, 0.008);
    for (const sx of [-1, 1]) box(T, 0.035, 0.36, 0.13, B, sx * 0.262, 0, -0.065, 0.008);
    for (const y of [0, 0.325]) box(T, 0.56, 0.035, 0.13, B, 0, y, -0.065, 0.008);
    box(T, 0.6, 0.06, 0.04, M.brassDk(), 0, -0.07, -0.03, 0.01);
    for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.1, 36), new THREE.MeshStandardMaterial({ map: dialTex("clock"), roughness: 0.4 }));
      f.rotation.y = Math.PI; f.position.set(sx * 0.13, 0.18, -0.04); T.add(f);
      lathe(faceZ(T, sx * 0.13, 0.18, -0.03, true), [[0.1, 0], [0.115, 0], [0.115, 0.03], [0.1, 0.03]], M.brassDk(), 36); }
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.29), M.glass()); gl.rotation.y = Math.PI; gl.position.set(0, 0.18, -0.12); T.add(gl);
    const gz = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.36), M.glare()); gz.rotation.set(0, Math.PI, 0.6); gz.position.set(-0.08, 0.18, -0.125); T.add(gz);
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.05), new THREE.MeshStandardMaterial({ map: signTex([["TIME LOCK", 1]], 512, 64, "#9c6c2a", "#2a1608"), roughness: 0.4, metalness: 0.4 }));
    lb.rotation.y = Math.PI; lb.position.set(0, -0.04, -0.052); T.add(lb); }
  // hinge arms and the collars that ride the pillar (pillar axis at local x = PX, z = 0.26)
  for (const y of [-0.82, 0.82]) {
    box(D, 0.5, 0.36, 0.05, S, 1.0, y - 0.18, 0.15, 0.02);
    span(D, [0.85, y, 0.2], [PX, y, 0.26], 0.13, 0.2, S);
    const c = cyl(D, 0.18, 0.18, 0.24, Sd, PX, y - 0.12, 0.26, 32); void c;
    box(D, 0.4, 0.04, 0.4, B, PX, y + 0.12, 0.26, 0.015).geometry = new THREE.CylinderGeometry(0.2, 0.2, 0.04, 32);
  }
  return D;
}

// ======================================================================================================
// THE GOLD
// ======================================================================================================
type Gold = { bars: Instancer; coins: Instancer; glints: THREE.Vector3[] };
/** a pyramid of bars on a shelf or pallet along x: rows deep (z), layers up; brick bond (each layer half a bar in) */
function barPile(G: Gold, p: THREE.Object3D, x0: number, x1: number, y: number, zs: number[], layers: number[], r: () => number) {
  zs.forEach((z, k) => { const n = Math.floor((x1 - x0) / 0.31), L = layers[k] ?? layers[0];
    for (let l = 0; l < L && n - l > 0; l++) { const m = n - l, w = m * 0.31;
      for (let i = 0; i < m; i++) G.bars.add(p, x0 + (x1 - x0 - w) / 2 + 0.155 + i * 0.31 + (r() - 0.5) * 0.01, y + l * 0.086, z + (r() - 0.5) * 0.008, 0, (r() - 0.5) * 0.03, 0); } });
}
/** a heap of coins in the cartoon manner: ONE smooth sculpted gold mound (a main hump and two soft lobes), with only a
 *  handful (5-8) of big coins lying flush on its slopes and two loose ones on the floor.
 *  The coins are not inked and their faces sit within about 10 % of their rims: the heap reads as one shining mass with
 *  a few solid discs on it, never as a pattern of rings */
function coinHeap(G: Gold, p: THREE.Object3D, x: number, z: number, R: number, H: number, seed: number, nCoins = 7) {
  const r = rng(seed), lobes: [number, number, number, number][] = [[0, 0, H, R * 0.66]];
  for (let i = 0; i < 2; i++) { const a = seed + i * 2.6 + r() * 0.6; lobes.push([Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, H * (0.5 + 0.15 * r()), R * (0.42 + 0.1 * r())]); }
  const h = (u: number, v: number) => { let y = 0; for (const [lx, lz, lh, lw] of lobes) y = Math.max(y, lh * Math.exp(-((u - lx) ** 2 + (v - lz) ** 2) / (lw * lw)));
    const d = Math.min(1, Math.hypot(u, v) / R); return y * (1 - d ** 4) - 0.004; };
  const nr = 30, ns = 96, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nr; i++) for (let j = 0; j < ns; j++) { const rho = Math.max(0.0005, (i / nr) * R), a = (j / ns) * Math.PI * 2, u = Math.cos(a) * rho, v = Math.sin(a) * rho; pos.push(u, Math.max(0, h(u, v)), v); }
  for (let i = 0; i < nr; i++) for (let j = 0; j < ns; j++) { const a0 = i * ns + j, a1 = i * ns + ((j + 1) % ns), b0 = a0 + ns, b1 = a1 + ns; idx.push(a0, a1, b0, a1, b1, b0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const o = mesh(geo, M.goldHeap()); o.position.set(x, 0, z); p.add(o);
  const up = new THREE.Vector3(0, 1, 0), e = 0.01;
  const placed: [number, number][] = [];
  for (let i = 0, tries = 0; i < nCoins && tries < 400; tries++) { const rho = (0.25 + 0.6 * r()) * R, phi = r() * Math.PI * 2, u = Math.cos(phi) * rho, v = Math.sin(phi) * rho, y = h(u, v);
    if (y < 0.03 || placed.some(([pu, pv]) => Math.hypot(pu - u, pv - v) < 0.3)) continue;
    placed.push([u, v]); i++;
    const n = new THREE.Vector3(-(h(u + e, v) - h(u - e, v)) / (2 * e), 1, -(h(u, v + e) - h(u, v - e)) / (2 * e)).normalize();
    const stand = false, q = new THREE.Quaternion().setFromUnitVectors(up, n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.12, r() * 6, 0)));
    G.coins.addQ(p, new THREE.Vector3(x + u, y + (stand ? -0.05 : 0.004), z + v), q, 1); }
  for (let i = 0; i < 2; i++) { const a = seed * 1.3 + i * 2.4, d = R * (1.08 + 0.12 * i); G.coins.add(p, x + Math.cos(a) * d, 0.001, z + Math.sin(a) * d, 0, r() * 6, 0, 0.9); }
  G.glints.push(new THREE.Vector3(x - R * 0.1, H * 1.0, z + R * 0.15), new THREE.Vector3(x + R * 0.45, H * 0.55, z + R * 0.45));
  return h;
}

/** iron cage shelving along x (front towards +z): angle-iron uprights, oak shelf boards with an iron lip, a cornice;
 *  every level stacked with bars; `gates`: the middle bay gets two barred gates swung open, one with a padlock */
function shelfUnit(G: Gold, L: number, H: number, Dp: number, levels: number[], bays: number, seed: number, gates = false, ends: [number, number] = [0, 0]) {
  const S = g(), I = M.iron(), r = rng(seed), bw = L / bays;
  for (let b = 0; b <= bays; b++) { const x = -L / 2 + b * bw;
    for (const z of [-Dp / 2 + 0.03, Dp / 2 - 0.03]) box(S, 0.06, H, 0.06, I, x, 0, z, 0.008);
    for (const y of [0.08, H - 0.1]) box(S, 0.04, 0.05, Dp - 0.06, I, x, y, 0, 0.006); }
  for (const y of levels) { box(S, L, 0.045, Dp, M.oak(), 0, y - 0.045, 0, 0.01); box(S, L + 0.02, 0.07, 0.035, I, 0, y - 0.06, Dp / 2, 0.008); }
  box(S, L + 0.16, 0.1, Dp + 0.1, M.oakDk(), 0, H, 0, 0.015); box(S, L + 0.22, 0.05, Dp + 0.16, M.oak(), 0, H + 0.1, 0, 0.012);
  box(S, L + 0.1, 0.06, Dp + 0.04, I, 0, 0, 0, 0.01);
  levels.forEach((y, li) => { for (let b = 0; b < bays; b++) {
    const x0 = -L / 2 + b * bw + 0.06, x1 = x0 + bw - 0.12, k = r();
    if (li > 0 && k < 0.14) { // a pair of dust sacks and a short stack of bars
      for (const [u, s] of [[0.22, 0.68], [0.55, 0.62]]) { const sk = vaultSack(S, x0 + u, -0.02, s, -0.4 + r() * 0.8, Math.floor(r() * 12)); sk.position.y = y; }
      barPile(G, S, x0 + 0.8, x1, y, [-Dp / 2 + 0.11, Dp / 2 - 0.12], [2, 1], r);
    } else barPile(G, S, x0, x1, y, [-Dp / 2 + 0.11, Dp / 2 - 0.12], [3 + (r() < 0.6 ? 1 : 0), 2 + (r() < 0.6 ? 1 : 0)], r);
  } });
  // brass label plates, one per bay on the cornice
  for (let b = 0; b < bays; b++) { const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.07), new THREE.MeshStandardMaterial({ map: signTex([[`No. ${seed % 10 + b + 1}   400 OZ`, 1]], 512, 104, "#d6a443", "#3a210e", { border: "#3a210e" }), metalness: 0.5, roughness: 0.35, envMap: warmEnv(), envMapIntensity: 0.6 }));
    lb.position.set(-L / 2 + (b + 0.5) * bw, H + 0.05, Dp / 2 + 0.053); S.add(lb); }
  if (gates) { const x0 = -bw / 2, x1 = bw / 2;
    for (const [hx, sgn] of [[x0, 1], [x1, -1]] as [number, number][]) {
      const Gt = g(); Gt.position.set(hx, 0, Dp / 2 + 0.04); Gt.rotation.y = sgn * -1.25; S.add(Gt);
      const gw = bw / 2 - 0.02;
      for (const y of [0.12, H / 2, H - 0.2]) box(Gt, gw, 0.05, 0.03, I, (sgn * gw) / 2, y, 0, 0.008);
      for (const xx of [0.02, gw - 0.02]) box(Gt, 0.05, H - 0.2, 0.035, I, sgn * xx, 0.08, 0, 0.008);
      const nr = Math.round(gw / 0.15); for (let k = 1; k < nr; k++) cyl(Gt, 0.012, 0.012, H - 0.26, I, (sgn * k * gw) / nr, 0.12, 0, 8);
      span(Gt, [sgn * 0.03, 0.15, 0], [sgn * (gw - 0.03), H / 2, 0], 0.035, 0.03, I);
      if (sgn > 0) { box(Gt, 0.12, 0.14, 0.025, M.brass(), sgn * (gw - 0.06), H / 2 - 0.2, 0.03, 0.01); }
    } }
  // end panels: painted iron boards with the clerk's chalk tally and a brass number plate (No. 1-6) at eye height
  ends.forEach((no, k) => { if (!no) return; const sx = k ? 1 : -1;
    box(S, 0.03, H - 0.02, Dp + 0.02, M.ironDk(), sx * (L / 2 + 0.05), 0.02, 0, 0.008);
    const pnl = new THREE.Mesh(new THREE.PlaneGeometry(Dp - 0.04, H - 0.12), new THREE.MeshStandardMaterial({ map: tallyTex(no, ["BARS", "400s", "CHECKED", "BARS", "DUST", "NUGGETS"][(no - 1) % 6]), roughness: 0.75 }));
    pnl.rotation.y = sx * Math.PI / 2; pnl.position.set(sx * (L / 2 + 0.067), (H - 0.02) / 2 + 0.02, 0); S.add(pnl);
    box(S, 0.016, 0.16, 0.24, M.brassDk(), sx * (L / 2 + 0.072), 1.5, 0, 0.006);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.13), new THREE.MeshStandardMaterial({ map: signTex([[`No. ${no}`, 1]], 384, 240, "#e0ad4a", "#2a1608", { border: "#2a1608" }), metalness: 0.5, roughness: 0.32, envMap: warmEnv(), envMapIntensity: 0.6 }));
    pl.rotation.y = sx * Math.PI / 2; pl.position.set(sx * (L / 2 + 0.0815), 1.58, 0); S.add(pl); });
  return S;
}

// ---------------- the golden fleece on its cartouche, with a sunburst and the GOLDEN FLEECE ribbon ----------------
/** the golden fleece (the bank's emblem, the same idea as the pediment on Front Street): a ram's hide slung by a sling
 *  from a gilt bar, its body folded and sagging with a big lobed fleece edge, the head hanging at the left (a short blunt
 *  muzzle, a big-lobed forelock, a closed eye, a horn curled tight and solid against the head), four legs hanging with
 *  hoof bands, a curl of tail. Long carved lines suggest the locks of wool. In the x-y plane facing +z, about 1.15 wide */
function fleeceEmblem() {
  const F = g(), m = M.gold(), m2 = M.goldHeap(), TAU = Math.PI * 2;
  const ex = (par: THREE.Object3D, sh: THREE.Shape, d: number, mat: THREE.Material = m, bv = 0.022, bend = 0) => {
    const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 14 }); geo.translate(0, 0, -d / 2);
    if (bend) { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setZ(i, P.getZ(i) - bend * x * x); } geo.computeVertexNormals(); }
    const o = mesh(geo, mat); par.add(o); return o; };
  // the bar, its finials
  { const b = mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.0, 18), m2); b.rotation.z = Math.PI / 2; b.position.set(0, 0.27, 0.03); F.add(b);
    for (const sx of [-1, 1]) { const f = mesh(new THREE.SphereGeometry(0.05, 18, 12), m2); f.scale.set(1.2, 0.9, 0.9); f.position.set(sx * 0.53, 0.27, 0.03); F.add(f); } }
  // the body: a fat bean of fleece with a big-lobed edge, lifted in the middle by the sling so both ends droop
  const sag = (x: number) => -0.11 * (x / 0.4) ** 2;
  { const sh = new THREE.Shape(), N = 120;
    for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, k = 1 + 0.16 * Math.abs(Math.sin(a * 6)), px = Math.cos(a) * 0.38 * (1 + 0.07 * Math.abs(Math.sin(a * 6))), py = Math.sin(a) * 0.13 * k + sag(px) + 0.02;
      if (i) sh.lineTo(px, py); else sh.moveTo(px, py); }
    ex(F, sh, 0.09, m, 0.035, 0.22); }
  // one long fold line along the hide (a line, never dots)
  { const pts: V3[] = []; for (let k = 0; k <= 16; k++) { const x = -0.28 + (k / 16) * 0.56; pts.push([x, sag(x) + 0.0 + 0.01 * Math.sin(k * 1.3), 0.085 - 0.22 * x * x]); } tube(F, pts, 0.008, m2, 40); }
  // the sling: a narrow strap round the hide's middle up to the bar
  { const sh = new THREE.Shape(); sh.moveTo(-0.03, -0.12); sh.lineTo(0.03, -0.12); sh.lineTo(0.024, 0.29); sh.lineTo(-0.024, 0.29); sh.closePath(); const o = ex(F, sh, 0.02, M.brassDk(), 0.01); o.position.z = 0.1; }
  // four limp legs dangling (front pair near the head, hind pair at the right): slim, a knee, a dark hoof band
  for (const [lx, ang, len] of [[-0.27, 0.32, 0.27], [-0.16, 0.1, 0.25], [0.17, -0.12, 0.25], [0.28, -0.34, 0.28]] as [number, number, number][]) {
    const L = new THREE.Shape(); L.moveTo(-0.04, 0.03); L.lineTo(0.04, 0.03); L.quadraticCurveTo(0.03, -len * 0.4, 0.022, -len * 0.55); L.lineTo(0.03, -len * 0.86); L.lineTo(0.034, -len);
    L.lineTo(-0.024, -len); L.lineTo(-0.02, -len * 0.86); L.lineTo(-0.026, -len * 0.55); L.quadraticCurveTo(-0.035, -len * 0.4, -0.04, 0.03); L.closePath();
    const o = ex(F, L, 0.035, m, 0.012); o.position.set(lx, sag(lx) - 0.07, -0.22 * lx * lx); o.rotation.z = ang;
    const hf = mesh(new THREE.BoxGeometry(0.066, 0.03, 0.06), M.brassDk()); hf.position.set(0.005, -len * 0.93, 0); o.add(hf); }
  // the tail: one fat lobe at the right end
  { const t = new THREE.Shape(); t.moveTo(0.33, -0.02); t.quadraticCurveTo(0.5, -0.04, 0.47, -0.19); t.quadraticCurveTo(0.44, -0.27, 0.39, -0.22); t.quadraticCurveTo(0.42, -0.12, 0.32, -0.1); t.closePath(); const o = ex(F, t, 0.05, m, 0.018); o.position.z = -0.04; }
  // the head in profile, hanging down at the left: rounded brow, a Roman nose to a short blunt muzzle, a closed eye,
  // a hanging ear, two big lobes of forelock and the horn curled tight round the ear (a solid spiral over a boss)
  const Hd = g(); Hd.position.set(-0.43, -0.1, 0.02); Hd.rotation.z = 0.95; F.add(Hd);
  { const sh = new THREE.Shape(); sh.moveTo(0.09, 0.07); sh.quadraticCurveTo(0.0, 0.13, -0.1, 0.07); sh.quadraticCurveTo(-0.19, 0.03, -0.215, -0.05); sh.quadraticCurveTo(-0.22, -0.11, -0.17, -0.115);
    sh.quadraticCurveTo(-0.1, -0.12, -0.04, -0.09); sh.quadraticCurveTo(0.06, -0.08, 0.1, -0.03); sh.quadraticCurveTo(0.12, 0.03, 0.09, 0.07); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.025, bevelSegments: 4, curveSegments: 16 }); geo.translate(0, 0, -0.035); Hd.add(mesh(geo, m)); }
  tube(Hd, [[-0.11, 0.0, 0.075], [-0.085, -0.02, 0.08], [-0.055, -0.005, 0.076]], 0.01, M.navy(), 10);
  tube(Hd, [[-0.2, -0.095, 0.06], [-0.17, -0.1, 0.066], [-0.14, -0.09, 0.064]], 0.006, M.brassDk(), 8);
  { const ear = mesh(new THREE.SphereGeometry(0.055, 16, 12), m); ear.scale.set(1.5, 0.5, 0.45); ear.position.set(0.06, -0.075, 0.05); ear.rotation.z = 0.5; Hd.add(ear); }
  for (const [fx, fy, fs] of [[-0.05, 0.09, 0.048], [0.01, 0.105, 0.052]] as V3[]) { const c = mesh(new THREE.SphereGeometry(fs, 16, 12), m2); c.scale.set(1.15, 0.8, 0.75); c.position.set(fx, fy, 0.03); Hd.add(c); }
  { const pts: THREE.Vector3[] = [], n = 40, cx = 0.045, cy = 0.0;
    for (let i = 0; i <= n; i++) { const t = i / n, a = 2.2 - t * TAU * 1.1, rr = 0.075 * (1 - 0.7 * t); pts.push(new THREE.Vector3(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.075 + 0.015 * t)); }
    const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, 60, 1, 12, false), P = geo.attributes.position;
    for (let i = 0; i <= 60; i++) { const t = i / 60, c = curve.getPointAt(t), rad = 0.036 * (1 - t) + 0.02 * t;
      for (let j = 0; j <= 12; j++) { const k = i * 13 + j, v = new THREE.Vector3().fromBufferAttribute(P, k).sub(c).multiplyScalar(rad); P.setXYZ(k, c.x + v.x, c.y + v.y, c.z + v.z); } }
    geo.computeVertexNormals(); Hd.add(mesh(geo, m2));
    const boss = mesh(new THREE.SphereGeometry(0.042, 16, 12), m2); boss.scale.set(1, 1, 0.6); boss.position.set(cx, cy, 0.08); Hd.add(boss); }
  return F;
}
function ramHead(withRibbon = true) {
  const R = g(), m2 = M.goldHeap();
  // sunburst rays behind (long thin wedges, alternating lengths)
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + 0.09, L = i % 2 ? 0.82 : 1.1, sh = new THREE.Shape(); sh.moveTo(0, -0.05); sh.lineTo(L, 0); sh.lineTo(0, 0.05); sh.closePath();
    const ry = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), m2); ry.rotation.z = a; ry.position.z = -0.14; R.add(ry); }
  // cartouche: an oval plate with a moulded rim
  { const sh = new THREE.Shape(); sh.absellipse(0, 0, 0.62, 0.5, 0, Math.PI * 2, false, 0);
    const c = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 3, curveSegments: 48 }), M.navy()); c.position.z = -0.12; R.add(c);
    const rim = mesh(new THREE.TorusGeometry(1, 0.035, 10, 72), m2); rim.scale.set(0.65, 0.53, 1); rim.position.z = -0.06; R.add(rim); }
  const F = fleeceEmblem(); F.position.set(0.02, 0.02, 0.0); R.add(F);
  if (withRibbon) {
    const geo = new THREE.PlaneGeometry(1.5, 0.22, 30, 1), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), u = x / 0.75; P.setXYZ(i, x, P.getY(i) + 0.08 * u * u, 0.08 - 0.16 * u * u); }
    geo.computeVertexNormals();
    const rb = mesh(geo, new THREE.MeshStandardMaterial({ map: signTex([["GOLDEN FLEECE", 1]], 1024, 150, "#b21f2e", "#ffd25a", { shadow: "#5a0a12" }), roughness: 0.75 })); rb.position.set(0, -0.6, 0.08); R.add(rb);
    for (const sx of [-1, 1]) { const t = mesh(new THREE.BoxGeometry(0.22, 0.2, 0.012), M.velvetDk()); t.position.set(sx * 0.82, -0.47, -0.08); t.rotation.set(0, sx * 0.6, sx * -0.25); R.add(t); }
  }
  return R;
}

// ======================================================================================================
// FURNITURE AND FITTINGS
// ======================================================================================================
/** a gas wall bracket: brass back plate, a swan-neck arm, a gas cock with its little lever, a frosted tulip shade */
function sconce(p: THREE.Object3D, x: number, y: number, z: number, ry: number, light: number, lights: THREE.PointLight[]) {
  const S = g(); S.position.set(x, y, z); S.rotation.y = ry; p.add(S);
  box(S, 0.13, 0.26, 0.03, M.brass(), 0, -0.13, 0.015, 0.012);
  lathe(faceZ(S, 0, 0, 0.03), [[0.05, 0], [0.05, 0.02], [0.03, 0.04], [0.025, 0.06], [0, 0.065]], M.brass(), 20);
  tube(S, [[0, 0, 0.06], [0, 0.02, 0.2], [0, 0.1, 0.3], [0, 0.18, 0.32]], 0.018, M.brass(), 24);
  box(S, 0.06, 0.012, 0.012, M.brassDk(), 0.03, 0.055, 0.22, 0.004);
  lathe(S, [[0.035, 0], [0.04, 0.02], [0.03, 0.04], [0.045, 0.05], [0, 0.05]].map(([r, h]) => [r, h]) as [number, number][], M.brass(), 20, 0, 0.17, 0.32);
  lathe(S, [[0.035, 0], [0.06, 0.03], [0.095, 0.1], [0.105, 0.15], [0.095, 0.17], [0.085, 0.165], [0.0, 0.12]], M.shade(), 28, 0, 0.215, 0.32);
  glow(S, 0, 0.33, 0.34, 0.75);
  if (light > 0) { const L = new THREE.PointLight("#ffd08e", light, 9, 1.8); L.position.set(x, y + 0.33, z); L.position.add(new THREE.Vector3(0, 0, 0.62).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry)); p.add(L); lights.push(L); }
  return S;
}
/** a three-arm gasolier hanging from the crown of the vault */
function gasolier(p: THREE.Object3D, x: number, z: number, lights: THREE.PointLight[], o: { top?: number; y0?: number; light?: number; spot?: boolean } = {}) {
  const G = g(); G.position.set(x, 0, z); p.add(G); const top = o.top ?? HS + RISE, Y = (o.y0 ?? 2.86) - 2.86;
  cyl(G, 0.018, 0.018, top - 3.05 - Y, M.brass(), 0, 3.05 + Y, 0, 10);
  lathe(G, [[0, 0], [0.09, 0], [0.09, 0.02], [0.03, 0.06], [0.03, 0.08], [0.0, 0.08]], M.brass(), 24, 0, top - 0.08, 0);
  lathe(G, [[0, 0], [0.04, 0.0], [0.1, 0.05], [0.11, 0.1], [0.06, 0.16], [0.03, 0.2], [0.03, 0.24], [0, 0.24]], M.brass(), 28, 0, 2.86 + Y, 0);
  lathe(G, [[0, 0], [0.03, 0.03], [0.02, 0.07], [0, 0.08]], M.brassDk(), 16, 0, 2.8 + Y, 0);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, c = Math.cos(a), s = Math.sin(a);
    tube(G, [[c * 0.08, 2.95 + Y, s * 0.08], [c * 0.3, 2.9 + Y, s * 0.3], [c * 0.48, 2.98 + Y, s * 0.48], [c * 0.52, 3.1 + Y, s * 0.52]], 0.016, M.brass(), 24);
    lathe(G, [[0.03, 0], [0.045, 0.03], [0.035, 0.05], [0, 0.05]], M.brass(), 16, c * 0.52, 3.08 + Y, s * 0.52);
    lathe(G, [[0.03, 0], [0.06, 0.03], [0.1, 0.11], [0.11, 0.16], [0.1, 0.18], [0.09, 0.175], [0, 0.12]], M.shade(), 24, c * 0.52, 3.12 + Y, s * 0.52);
    glow(G, c * 0.52, 3.24 + Y, s * 0.52, 0.8); }
  const L = new THREE.PointLight("#ffd494", o.light ?? 4, 14, 1.5); L.position.set(x, 3.0 + Y, z); p.add(L); lights.push(L);
  if (o.spot !== false) {
    // the treasure light: a warm spot from the gasolier down onto the gold, with a crisp shadow
    const Sp = new THREE.SpotLight("#ffe4b0", 20, 12, 0.95, 0.7, 1.4); Sp.position.set(x + 0.3, 3.35, z + 1.2); Sp.target.position.set(x - 0.2, 0, z - 1.4);
    Sp.castShadow = true; Sp.shadow.mapSize.set(2048, 2048); Sp.shadow.bias = -0.0004; Sp.shadow.normalBias = 0.02; Sp.shadow.radius = 2; Sp.shadow.camera.near = 0.3; Sp.shadow.camera.far = 10;
    p.add(Sp, Sp.target); lights.push(Sp as unknown as THREE.PointLight); }
  return G;
}
/** a brass oil lamp with a glass chimney and a flame */
function oilLamp(p: THREE.Object3D, x: number, y: number, z: number, lights: THREE.PointLight[], flames: THREE.Mesh[]) {
  const G = g(); G.position.set(x, y, z); p.add(G);
  lathe(G, [[0, 0], [0.08, 0], [0.08, 0.02], [0.03, 0.05], [0.025, 0.11], [0.075, 0.15], [0.08, 0.2], [0.05, 0.23], [0.035, 0.24], [0, 0.24]], M.brass(), 32);
  lathe(G, [[0.03, 0.24], [0.052, 0.29], [0.054, 0.34], [0.03, 0.4], [0.026, 0.52], [0, 0.52]], M.glass(), 24);
  const f = mesh(new THREE.SphereGeometry(0.018, 12, 10), M.flame(), false); f.scale.set(1, 2.1, 1); f.position.y = 0.3; G.add(f); flames.push(f);
  glow(G, 0, 0.32, 0, 0.45, 0.6);
  const L = new THREE.PointLight("#ffbe70", 1.3, 5, 1.8); L.position.set(x, y + 0.36, z + 0.2); p.add(L); lights.push(L);
  return G;
}
/** the clerk's standing ledger desk: oak, a sloped top with the big ledger open on it, a gallery shelf with the inkwell
 *  and quill and the oil lamp, a flat counter end with the money scale; a tall stool. Front (the writer's side) = +z */
function ledgerDesk(lights: THREE.PointLight[], flames: THREE.Mesh[]) {
  const G = g(), oak = M.oak(), dk = M.oakDk();
  for (const sx of [-0.7, 0.7]) for (const sz of [-0.27, 0.27]) box(G, 0.07, 0.86, 0.07, dk, sx, 0, sz, 0.012);
  box(G, 1.46, 0.07, 0.6, dk, 0, 0.12, 0, 0.01);   // stretcher shelf
  box(G, 1.5, 0.22, 0.62, oak, 0, 0.66, 0, 0.012);  // carcass (drawer box)
  for (const x of [-0.36, 0.36]) { box(G, 0.6, 0.16, 0.02, dk, x, 0.69, 0.31, 0.008); box(G, 0.12, 0.03, 0.02, M.brass(), x, 0.76, 0.326, 0.006); }
  // sloped writing top (rises to the back)
  const T = g(); T.position.set(-0.18, 0.88, 0.0); T.rotation.x = 0.2; G.add(T);
  box(T, 0.9, 0.04, 0.6, oak, 0, -0.02, 0, 0.01); box(T, 0.9, 0.03, 0.025, dk, 0, 0.02, 0.29, 0.006);
  // the ledger: leather boards, two page blocks rising in a V to the spine, the spread on top, a ribbon
  // (the page blocks stay below the printed spread everywhere, so no block edge ever covers the writing)
  const Lg = g(); Lg.position.set(0.05, 0.02, 0.02); T.add(Lg);
  box(Lg, 0.84, 0.02, 0.5, M.leather(), 0, 0, 0, 0.008);
  for (const sx of [-1, 1]) box(Lg, 0.37, 0.036, 0.46, M.paper(), sx * 0.225, 0.016, 0, 0.006);
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.46, 32, 1), new THREE.MeshStandardMaterial({ map: ledgerTex(), roughness: 0.85 }));
  { const P = sp.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const u = Math.abs(P.getX(i)) / 0.41; P.setZ(i, -0.012 * Math.exp(-u * u * 60) + 0.006 * Math.min(1, u * 1.5)); } sp.geometry.computeVertexNormals(); }
  sp.rotation.x = -Math.PI / 2; sp.position.y = 0.062; sp.userData.noInk = true; Lg.add(sp);
  tube(Lg, [[0.0, 0.07, -0.22], [0.02, 0.06, 0.0], [0.05, 0.02, 0.27], [0.06, -0.08, 0.3]], 0.008, M.velvet(), 12);
  // gallery shelf at the back with inkwell, quill and lamp
  box(G, 1.5, 0.05, 0.2, oak, 0, 1.0, -0.22, 0.01); box(G, 1.5, 0.12, 0.03, dk, 0, 1.05, -0.315, 0.008);
  lathe(G, [[0, 0], [0.05, 0], [0.055, 0.035], [0.04, 0.06], [0.024, 0.07], [0.028, 0.085], [0, 0.085]], new THREE.MeshStandardMaterial({ color: "#1d2a44", roughness: 0.08 }), 24, -0.45, 1.05, -0.22);
  { const Q = g(); Q.position.set(-0.43, 1.14, -0.2); Q.rotation.set(0.1, 0.4, -0.5); G.add(Q);
    cyl(Q, 0.004, 0.006, 0.3, flatPaint("#efe6d0", 0.6), 0, -0.06, 0, 8);
    const vane = new THREE.Shape(); vane.moveTo(0, 0); vane.quadraticCurveTo(0.05, 0.1, 0.004, 0.26); vane.quadraticCurveTo(-0.03, 0.12, 0, 0);
    const vm = mesh(new THREE.ExtrudeGeometry(vane, { depth: 0.004, bevelEnabled: false, curveSegments: 10 }), flatPaint("#f7f3ea", 0.7)); vm.position.set(0, 0.0, -0.002); Q.add(vm); }
  oilLamp(G, 0.05, 1.05, -0.22, lights, flames);
  // flat counter end with the money scale
  box(G, 0.5, 0.05, 0.62, oak, 0.52, 0.88, 0, 0.01);
  const sc = regild(balance()); sc.position.set(0.52, 0.93, 0.02); sc.scale.setScalar(0.75); G.add(sc);
  for (let i = 0; i < 4; i++) box(G, 0.09, 0.012, 0.12, M.paper(), -0.6 + i * 0.012, 1.05 + i * 0.012, -0.2, 0.003).rotation.y = (i - 2) * 0.08;
  // tall stool
  const St = g(); St.position.set(-0.25, 0, 0.62); G.add(St);
  lathe(St, [[0, 0], [0.2, 0], [0.2, 0.05], [0, 0.06]], oak, 28, 0, 0.72, 0);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6; span(St, [Math.cos(a) * 0.12, 0.72, Math.sin(a) * 0.12], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], 0.04, 0.04, dk); }
  const ring = mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 28), M.brass()); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; St.add(ring);
  return G;
}
/** the glass-fronted specimen case: oak carcass with a cornice and a plinth of drawers, three red velvet shelves of big
 *  nuggets each with its card, two glazed doors with one muntin bar, painted glare stripes on the glass */
function nuggetCase() {
  const G = g(), oak = M.oak(), dk = M.oakDk(), W = 1.3, H = 2.0, Dp = 0.46;
  box(G, W, 0.62, Dp, oak, 0, 0, 0, 0.012);
  for (const x of [-0.32, 0.32]) { box(G, 0.56, 0.24, 0.02, dk, x, 0.08, Dp / 2, 0.008); box(G, 0.56, 0.24, 0.02, dk, x, 0.35, Dp / 2, 0.008);
    for (const y of [0.2, 0.47]) box(G, 0.12, 0.03, 0.02, M.brass(), x, y, Dp / 2 + 0.012, 0.006); }
  box(G, W, H - 0.62, 0.03, dk, 0, 0.62, -Dp / 2 + 0.015, 0.008);
  for (const sx of [-1, 1]) box(G, 0.05, H - 0.62, Dp, oak, sx * (W / 2 - 0.025), 0.62, 0, 0.01);
  box(G, W + 0.1, 0.1, Dp + 0.08, dk, 0, H, 0, 0.015); box(G, W + 0.16, 0.05, Dp + 0.12, oak, 0, H + 0.1, 0, 0.012);
  { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.09), new THREE.MeshStandardMaterial({ map: signTex([["SPECIMENS OF NATIVE GOLD", 1]], 1024, 150, "#d6a443", "#3a210e", { border: "#3a210e" }), metalness: 0.5, roughness: 0.35, envMap: warmEnv(), envMapIntensity: 0.6 }));
    pl.position.set(0, H + 0.05, Dp / 2 + 0.042); G.add(pl); }
  const names = [["AMERICAN RIVER", "FEATHER RIVER", "EL DORADO"], ["COPPER LANDING", "YUBA", "MOTHER LODE"], ["THE WHITMORE", "", "BIG BAR"]];
  [0.66, 1.08, 1.5].forEach((y, k) => {
    box(G, W - 0.1, 0.035, Dp - 0.06, M.velvet(), 0, y - 0.035, -0.01, 0.006);
    for (let i = 0; i < 3; i++) { const x = -0.4 + i * 0.4, s = k === 2 && i === 0 ? 0.11 : 0.055 + ((i + k) % 3) * 0.012;
      if (names[k][i] === "") continue;
      nug(G, x, y, -0.04, s, 70 + k * 7 + i);
      const c = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), new THREE.MeshStandardMaterial({ map: signTex([[names[k][i], 0.6], [`${12 + i * 7 + k * 5} OZ`, 0.4]], 512, 192, "#f4ead0", "#3a2414", { border: "#8a5a2a" }), roughness: 0.8 }));
      c.rotation.x = -0.7; c.position.set(x, y + 0.03, 0.12); G.add(c); } });
  // doors: oak frames with one muntin, glass, glare
  for (const sx of [-1, 1]) { const Dr = g(); Dr.position.set(sx * 0.31, 0.62, Dp / 2 + 0.012); G.add(Dr);
    for (const y of [0, H - 0.68]) box(Dr, 0.6, 0.06, 0.03, oak, 0, y, 0, 0.008);
    for (const x of [-0.27, 0.27]) box(Dr, 0.06, H - 0.62, 0.03, oak, x, 0, 0, 0.008);
    box(Dr, 0.54, 0.03, 0.02, oak, 0, (H - 0.62) / 2, 0, 0.006);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, H - 0.74), M.glass()); gl.position.set(0, (H - 0.62) / 2, 0.0); Dr.add(gl);
    for (const [ox, w] of [[-0.06, 0.07], [0.06, 0.025]] as [number, number][]) { const gz = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.7), M.glare()); gz.position.set(ox, 0.75, 0.005); gz.rotation.z = 0.55; Dr.add(gz); }
    box(Dr, 0.025, 0.1, 0.03, M.brass(), -sx * 0.22, 0.6, 0.02, 0.008); }
  return G;
}
/** a brass stanchion and the velvet rope */
function stanchion(p: THREE.Object3D, x: number, z: number) {
  lathe(p, [[0, 0], [0.17, 0], [0.17, 0.025], [0.12, 0.05], [0.05, 0.09], [0.035, 0.14], [0.03, 0.78], [0.045, 0.8], [0.045, 0.83], [0.03, 0.85], [0.055, 0.89], [0.06, 0.93], [0.045, 0.97], [0, 0.98]], M.brass(), 28, x, 0, z);
}
function velvetRope(p: THREE.Object3D, a: V3, b: V3, sag = 0.2) {
  // a true catenary through both hooks with the given sag at mid-span
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), c = (() => { let c = L; for (let i = 0; i < 40; i++) c = (L * L) / (8 * Math.max(1e-3, sag)) * (1 + (L * L) / (48 * c * c)); return c; })();
  const cat = (t: number) => c * (Math.cosh(((t - 0.5) * L) / c) - Math.cosh(L / (2 * c)));
  const pts: V3[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + cat(t), a[2] + (b[2] - a[2]) * t]); }
  tube(p, pts, 0.028, M.velvet(), 32);
  for (const e of [a, b]) cyl(p, 0.035, 0.035, 0.06, M.brass(), e[0], e[1] - 0.03, e[2], 12);
}

/** a bank teller counter along x, customers on the +z side: an oak counter with sunk panels, a marble top, a brass
 *  grille of upright rods with arched wicket windows (a little shelf at each), a cornice and lettered signs */
function tellerCage(L: number, wickets: [number, string][]) {
  const T = g(), x0 = -L / 2;
  box(T, L, 1.05, 0.7, M.oak(), 0, 0, 0, 0.015);
  const np = Math.max(2, Math.round(L / 1.3)); for (let i = 0; i < np; i++) box(T, L / np - 0.16, 0.7, 0.02, M.oakDk(), x0 + (i + 0.5) * (L / np), 0.18, 0.36, 0.008);
  box(T, L + 0.1, 0.06, 0.86, M.trim(), 0, 1.05, 0, 0.015);
  box(T, L, 0.08, 0.06, M.brass(), 0, 1.11, 0.25, 0.01); box(T, L, 0.08, 0.06, M.brass(), 0, 2.3, 0.25, 0.01);
  box(T, L + 0.1, 0.2, 0.1, M.oakDk(), 0, 2.38, 0.25, 0.015);
  for (let x = x0 + 0.1; x < L / 2; x += 0.15) { if (wickets.some(([w]) => Math.abs(x - w) < 0.36)) continue; cyl(T, 0.011, 0.011, 1.19, M.brass(), x, 1.11, 0.25, 8); }
  for (const [w, label] of wickets) {
    const ar = mesh(new THREE.TorusGeometry(0.36, 0.025, 8, 32, Math.PI), M.brass()); ar.position.set(w, 1.75, 0.25); T.add(ar);
    for (const s of [-1, 1]) cyl(T, 0.022, 0.022, 0.64, M.brass(), w + s * 0.36, 1.11, 0.25, 10);
    box(T, 0.6, 0.02, 0.2, M.oakDk(), w, 1.11, 0.42, 0.005);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(1.2, 0.09 * label.length + 0.2), 0.16), new THREE.MeshStandardMaterial({ map: signTex([[label, 1]], 1024, 180, "#1f3157", "#ffcf4d", { border: "#ffcf4d" }), roughness: 0.5 }));
    sg.position.set(w, 2.48, 0.31); T.add(sg); }
  return T;
}

// ---------------- sacks, lived-in props ----------------
const SACK_PROF: [number, number][] = [[0.0001, 0], [0.14, 0.006], [0.205, 0.04], [0.228, 0.105], [0.224, 0.175], [0.2, 0.245], [0.158, 0.3], [0.1, 0.343], [0.062, 0.368], [0.056, 0.385], [0.072, 0.405], [0.096, 0.438], [0.088, 0.466], [0.045, 0.48], [0.0001, 0.478]];
/** the sack body: the profile resampled evenly along its length (so the wrapped canvas is not stretched), then slumped
 *  and lumped a little (three variants) */
const sackGeoV = (variant: number) => once(`sackGeo${variant}`, () => {
  const curve = new THREE.SplineCurve(SACK_PROF.map(([r, y]) => new THREE.Vector2(r, y)));
  const geo = new THREE.LatheGeometry(curve.getSpacedPoints(44).map((v) => new THREE.Vector2(Math.max(0.0001, v.x), v.y)), 48), P = geo.attributes.position, R = rng(variant * 17 + 3), k = [R() * 6, R() * 6, R() * 6];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), body = Math.max(0, Math.min(1, (0.34 - y) / 0.2)) * Math.min(1, y / 0.03 + 0.2);
    const f = 1 + body * (0.06 * Math.sin(2 * a + k[0]) + 0.035 * Math.sin(3 * a + k[1]) + 0.04 * Math.sin(a + k[2])), sag = 1 + 0.05 * Math.max(0, 1 - Math.abs(y - 0.08) / 0.1);
    P.setXYZ(i, x * f * sag, y * (1 - 0.04 * variant * body), z * f * sag); }
  geo.computeVertexNormals(); return geo; });
const sackMat = (variant: number) => once(`sackMat${variant}`, () => new THREE.MeshStandardMaterial({ map: sackTex(variant), roughness: 0.92 }));
/** a GOLDEN FLEECE / GOLD DUST sack: stamped canvas, the cinch rope wound round the neck, two rope tails, one ending in
 *  a flat lead seal */
function vaultSack(p: THREE.Object3D, x: number, z: number, s = 1, ry = 0, seed = 1) {
  const S = g(); S.position.set(x, 0, z); S.scale.setScalar(s); S.rotation.y = ry; p.add(S);
  S.add(mesh(sackGeoV(seed % 3), sackMat(seed % 4)));
  for (const [y, r] of [[0.38, 0.06], [0.395, 0.062]]) { const tie = mesh(new THREE.TorusGeometry(r, 0.012, 8, 28), K.rope()); tie.rotation.x = Math.PI / 2; tie.position.y = y; S.add(tie); }
  tube(S, [[0.05, 0.385, 0.035], [0.09, 0.35, 0.09], [0.11, 0.28, 0.13], [0.115, 0.22, 0.155]], 0.009, K.rope(), 16);
  tube(S, [[0.035, 0.385, 0.05], [0.04, 0.33, 0.12], [0.02, 0.27, 0.165]], 0.009, K.rope(), 16);
  const seal = mesh(new THREE.BoxGeometry(0.03, 0.05, 0.012), paintedMetal("#8d929c", { rough: 0.5, metal: 0.4 })); seal.position.set(0.118, 0.195, 0.158); seal.rotation.set(-0.45, 0.3, 0.12); S.add(seal);
  return S;
}
/** a sack tipped on its side with its mouth open, gold dust run out across the floor in a fan, a few nuggets in it */
function spilledSack(p: THREE.Object3D, x: number, z: number, ry: number) {
  const S = g(); S.position.set(x, 0, z); S.rotation.y = ry; p.add(S);
  // the body: the sack profile cut off below the neck and flared into an open mouth, lying along +x
  const prof: [number, number][] = [[0.0001, 0], [0.14, 0.006], [0.205, 0.04], [0.228, 0.105], [0.224, 0.175], [0.2, 0.245], [0.168, 0.3], [0.15, 0.33], [0.16, 0.355], [0.18, 0.37]];
  const B = g(); B.rotation.z = -Math.PI / 2 + 0.08; B.position.set(-0.03, 0.2, 0); S.add(B);
  const out = mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40), sackMat(1)); B.add(out);
  const inn = mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r - 0.008), y)), 40), flatPaint("#9a7448", 0.95)); (inn.material as THREE.Material).side = THREE.BackSide; inn.userData.noInk = true; B.add(inn);
  const lip = mesh(new THREE.TorusGeometry(0.18, 0.016, 8, 32), M.sack()); lip.rotation.x = Math.PI / 2; lip.position.y = 0.37; B.add(lip);
  // the dust inside and the fan of dust run out over the floor (a smooth low tongue, widening as it goes)
  const h = (u: number, v: number) => { const t = Math.max(0, u) / 0.75, w = 0.14 + 0.24 * t; return 0.07 * Math.exp(-t * 1.6) * Math.max(0, 1 - (v / w) ** 2) * Math.min(1, (0.8 - u) / 0.12); };
  { const nu = 40, nv = 20, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = -0.05 + (i / nu) * 0.85, t = Math.max(0, u) / 0.75, w = 0.14 + 0.24 * t, v = (j / nv - 0.5) * 2 * w; pos.push(u, Math.max(0, h(u, v)) + 0.001, v); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const d = mesh(geo, M.goldHeap()); d.position.set(0.34, 0, 0); S.add(d); }
  nug(S, 0.6, 0.01, 0.06, 0.05, 91);
  // its cinch rope lying loose
  tube(S, [[0.36, 0.02, 0.18], [0.5, 0.01, 0.3], [0.66, 0.01, 0.28], [0.74, 0.01, 0.36]], 0.009, K.rope(), 16);
  return S;
}
/** the clerk's ledger trolley: two oak tiers on iron-tyred wheels and a push handle; a pile of big ledgers on top, a row
 *  standing below, a loose sheet. Long axis along x, handle at -x */
function ledgerTrolley() {
  const G = g(), oak = M.oak(), dk = M.oakDk(), I = M.ironDk();
  for (const y of [0.2, 0.64]) { box(G, 0.82, 0.035, 0.46, oak, 0, y, 0, 0.01); for (const sz of [-1, 1]) box(G, 0.82, 0.06, 0.025, dk, 0, y + 0.035, sz * 0.22, 0.006); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(G, 0.04, 0.56, 0.04, dk, sx * 0.39, 0.12, sz * 0.21, 0.008);
  // push handle
  for (const sz of [-1, 1]) span(G, [-0.39, 0.66, sz * 0.21], [-0.52, 0.98, sz * 0.21], 0.035, 0.035, dk);
  { const hb = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 12), M.brass()); hb.rotation.x = Math.PI / 2; hb.position.set(-0.52, 0.98, 0); G.add(hb); }
  // two big wheels at +x (iron tyre, oak felloe, six spokes, brass hub) and two small casters at -x
  for (const sz of [-1, 1]) { const Wh = g(); Wh.position.set(0.24, 0.17, sz * 0.27); G.add(Wh);
    Wh.add(mesh(new THREE.TorusGeometry(0.15, 0.022, 10, 36), I)); const fe = mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 36), oak); Wh.add(fe);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI; const sp = mesh(new THREE.BoxGeometry(0.26, 0.016, 0.014), oak); sp.rotation.z = a; Wh.add(sp); }
    const hub = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 16), M.brass()); hub.rotation.x = Math.PI / 2; Wh.add(hub);
    const cs = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), I); cs.rotation.x = Math.PI / 2; cs.position.set(-0.6, -0.12, 0); Wh.add(cs); }
  box(G, 0.04, 0.02, 0.6, I, 0.24, 0.165, 0, 0.006);
  // ledgers: a pile on top, a row standing below (leather boards in three colours with gilt bands on the spines)
  const L = ["#6e2a1c", "#2f4f3a", "#24345a", "#7a4a22"].map((c) => flatPaint(c, 0.6));
  [[0.0, 0.1, 0.32, 0.07, 0], [0.0, 0.17, 0.3, 0.06, 0.12], [0.02, 0.23, 0.31, 0.065, -0.08], [-0.01, 0.295, 0.28, 0.05, 0.2]].forEach(([dx, dy, w, h, ry], i) => {
    const b = box(G, w, h, 0.38, L[i % 4], -0.12 + dx, 0.6 + dy - 0.03, 0, 0.012); b.rotation.y = ry;
    box(b, w * 0.9, h * 0.8, 0.395, M.paper(), 0, h * 0.1, 0, 0.004);
    for (const bx of [-0.36, 0.36]) box(b, 0.02, h + 0.004, 0.4, M.brass(), bx * w, -0.002, 0, 0.002); });
  for (let i = 0; i < 6; i++) { const h = 0.3 + (i % 3) * 0.035, w = 0.07, b = box(G, w, h, 0.34, L[(i + 1) % 4], -0.3 + i * 0.085, 0.235, 0, 0.01); b.rotation.z = i === 5 ? -0.22 : 0;
    for (const by of [0.2, 0.75]) box(b, w + 0.006, 0.018, 0.345, M.brass(), 0, by * h, 0, 0.002); }
  { const sh = mesh(new THREE.BoxGeometry(0.22, 0.004, 0.3), M.paper()); sh.position.set(0.22, 0.685, 0.02); sh.rotation.set(0.02, 0.4, 0.03); G.add(sh); }
  return G;
}
/** a brass platform scale for weighing the dust and the bars (an 1860s beam scale): an iron base with a brass band,
 *  an oak platform, a brass column at the back with the beam, its sliding poise and the hanger with its weights */
function platformScale(G: Gold) {
  const S = g(), I = M.ironDk(), B = M.brass();
  box(S, 0.62, 0.12, 0.5, I, 0, 0, 0, 0.02); box(S, 0.64, 0.035, 0.52, B, 0, 0.1, 0, 0.008);
  box(S, 0.54, 0.035, 0.42, M.oak(), 0, 0.135, 0.02, 0.008);
  lathe(S, [[0, 0], [0.07, 0], [0.07, 0.03], [0.045, 0.06], [0.035, 0.1], [0.03, 0.85], [0.045, 0.87], [0.045, 0.92], [0.03, 0.94], [0, 0.95]], B, 24, -0.22, 0.1, -0.21);
  const bm = g(); bm.position.set(-0.22, 0.92, -0.21); bm.rotation.z = -0.04; S.add(bm);
  box(bm, 0.62, 0.035, 0.03, B, 0.25, -0.018, 0, 0.008);
  box(bm, 0.06, 0.06, 0.05, M.brassDk(), 0.3, -0.03, 0, 0.01);
  box(bm, 0.04, 0.12, 0.012, B, -0.04, -0.06, 0, 0.004);
  { tube(bm, [[0.55, 0, 0], [0.55, -0.2, 0]], 0.006, M.brassDk(), 6); lathe(bm, [[0, 0], [0.045, 0], [0.045, 0.025], [0.02, 0.03], [0.02, 0.06], [0, 0.06]], B, 20, 0.55, -0.27, 0); }
  // what is on it: two bars and a tied pouch
  G.bars.add(S, 0.05, 0.17, 0.05, 0, 0.3, 0); G.bars.add(S, 0.08, 0.255, 0.03, 0, 0.05, 0);
  pouch(S, 0.18, 0.14, 1.3, 2.5, "#7a4a2a", 0.17);
  return S;
}
/** a corn broom: a long handle and a flat straw head bound with two stitched bands */
function broom() {
  const G = g();
  cyl(G, 0.016, 0.016, 1.15, flatPaint("#b98a52", 0.6), 0, 0.3, 0, 10);
  const sh = new THREE.Shape(); sh.moveTo(-0.07, 0.34); sh.lineTo(0.07, 0.34); sh.quadraticCurveTo(0.17, 0.12, 0.16, 0.0); sh.lineTo(-0.16, 0.0); sh.quadraticCurveTo(-0.17, 0.12, -0.07, 0.34); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 10 }); geo.translate(0, 0, -0.02);
  G.add(mesh(geo, flatPaint("#e2bd62", 0.9)));
  for (let i = 0; i < 6; i++) tube(G, [[-0.14 + i * 0.056, 0.02, 0.034], [-0.1 + i * 0.04, 0.3, 0.03]], 0.0035, flatPaint("#c49a3c", 0.9), 4);
  for (const [y, w] of [[0.25, 0.12], [0.31, 0.09]]) box(G, w * 2 + 0.03, 0.025, 0.075, flatPaint("#2f5a3a", 0.7), 0, y, 0, 0.006);
  return G;
}
/** the clerk's frock coat hung by its collar on a brass peg (a peg board on the wall); facing +z, top of the peg at y=0 */
function coatOnPeg() {
  const G = g(), cloth = flatPaint("#6e4a32", 0.85), dk = flatPaint("#4a2e1e", 0.85);
  box(G, 0.34, 0.09, 0.025, M.oakDk(), 0, -0.06, -0.012, 0.008);
  { const pg = mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.11, 12), M.brass()); pg.rotation.x = Math.PI / 2 - 0.25; pg.position.set(0, -0.02, 0.05); G.add(pg); }
  // the body: narrow at the hung collar, wide at the skirt, a little sway
  const body = new THREE.Shape(); body.moveTo(-0.07, -0.02); body.quadraticCurveTo(-0.2, -0.06, -0.2, -0.2); body.lineTo(-0.25, -0.98); body.quadraticCurveTo(0, -1.02, 0.24, -0.96); body.lineTo(0.2, -0.2); body.quadraticCurveTo(0.2, -0.06, 0.07, -0.02); body.closePath();
  const geo = new THREE.ExtrudeGeometry(body, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 12 }); geo.translate(0, 0, 0.03);
  { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setZ(i, P.getZ(i) + 0.05 * Math.min(1, -y)); } geo.computeVertexNormals(); }
  G.add(mesh(geo, cloth));
  // sleeves hanging at the sides, collar and lapels, the centre opening and the tail vent as long seams
  for (const sx of [-1, 1]) { const sl = new THREE.Shape(); sl.moveTo(0, 0); sl.lineTo(0.09, 0); sl.lineTo(0.1, -0.58); sl.lineTo(0.0, -0.6); sl.closePath();
    const sg = new THREE.ExtrudeGeometry(sl, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 }); const o = mesh(sg, cloth); o.position.set(sx * 0.2 - (sx < 0 ? 0.09 : 0), -0.13, 0.1); o.rotation.z = sx * 0.04; G.add(o);
    box(o, 0.1, 0.05, 0.075, dk, 0.05, -0.6, 0.03, 0.01); }
  for (const sx of [-1, 1]) tube(G, [[sx * 0.06, -0.04, 0.115], [sx * 0.1, -0.16, 0.125], [sx * 0.04, -0.4, 0.13]], 0.014, dk, 12);
  tube(G, [[0, -0.4, 0.135], [0.01, -0.7, 0.14], [0.0, -0.98, 0.135]], 0.007, dk, 12);
  { const sc = new THREE.Shape(); sc.moveTo(-0.04, 0); sc.lineTo(0.04, 0); sc.lineTo(0.05, -0.62); sc.lineTo(-0.03, -0.6); sc.closePath();
    const o = mesh(new THREE.ExtrudeGeometry(sc, { depth: 0.015, bevelEnabled: false }), flatPaint("#b2382e", 0.85)); o.position.set(0.06, -0.06, 0.15); o.rotation.z = 0.06; G.add(o);
    for (const y of [-0.15, -0.45]) box(o, 0.09, 0.025, 0.018, flatPaint("#e7c56a", 0.85), 0.005, y, 0.0, 0.003); }
  return G;
}
/** a hurricane lantern hung on an iron bracket (bracket plate on the -z side): wire bail, brass fount, glass globe,
 *  a flame and its warm light */
function hangingLantern(p: THREE.Object3D, x: number, y: number, z: number, lights: THREE.PointLight[], flames: THREE.Mesh[], intensity = 1.6) {
  const G = g(); G.position.set(x, y, z); p.add(G);
  box(G, 0.06, 0.14, 0.015, M.ironDk(), 0, 0.12, -0.2, 0.004);
  span(G, [0, 0.24, -0.2], [0, 0.24, 0], 0.025, 0.025, M.ironDk());
  tube(G, [[0, 0.24, 0], [0.02, 0.22, 0.0], [0.0, 0.2, 0]], 0.006, M.ironDk(), 8);
  tube(G, [[-0.08, -0.15, 0], [-0.06, 0.05, 0], [0, 0.2, 0], [0.06, 0.05, 0], [0.08, -0.15, 0]], 0.005, M.ironDk(), 24);
  lathe(G, [[0, -0.34], [0.085, -0.34], [0.09, -0.3], [0.075, -0.25], [0.04, -0.24], [0, -0.24]], M.brass(), 24);
  lathe(G, [[0.04, -0.24], [0.075, -0.19], [0.08, -0.12], [0.06, -0.07], [0.035, -0.05], [0, -0.05]], M.glass(), 24);
  lathe(G, [[0.035, -0.06], [0.06, -0.05], [0.05, -0.02], [0, -0.01]], M.brassDk(), 20);
  for (const sx of [-1, 1]) tube(G, [[sx * 0.085, -0.3, 0], [sx * 0.09, -0.15, 0], [sx * 0.04, -0.05, 0]], 0.005, M.ironDk(), 10);
  const f = mesh(new THREE.SphereGeometry(0.016, 12, 10), M.flame(), false); f.scale.set(1, 2, 1); f.position.y = -0.16; G.add(f); flames.push(f);
  glow(G, 0, -0.15, 0, 0.5, 0.65);
  const L = new THREE.PointLight("#ffbe70", intensity, 4.5, 1.6); L.position.set(x, y - 0.1, z + 0.15); p.add(L); lights.push(L);
  return G;
}
/** the padlocked nugget cage: an oak plinth and lid, an iron frame with round bars (long lines), a barred door with a
 *  hasp and a brass padlock; a mound of nuggets and two leather pokes inside, a brass NUGGETS plate. Front = +z */
function nuggetCage() {
  const C = g(), I = M.iron(), W = 0.86, H = 1.25, Dp = 0.5;
  box(C, W + 0.06, 0.12, Dp + 0.06, M.oakDk(), 0, 0, 0, 0.012);
  box(C, W - 0.04, 0.03, Dp - 0.04, M.velvet(), 0, 0.12, 0, 0.004);
  box(C, W + 0.08, 0.05, Dp + 0.08, M.oak(), 0, H, 0, 0.01);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(C, 0.045, H - 0.12, 0.045, I, sx * (W / 2 - 0.02), 0.12, sz * (Dp / 2 - 0.02), 0.006);
  for (const y of [0.13, H - 0.06]) { for (const sz of [-1, 1]) box(C, W, 0.045, 0.03, I, 0, y, sz * (Dp / 2 - 0.02), 0.006); for (const sx of [-1, 1]) box(C, 0.03, 0.045, Dp, I, sx * (W / 2 - 0.02), y, 0, 0.006); }
  // a shelf half-way and what is on it
  box(C, W - 0.06, 0.03, Dp - 0.06, M.oak(), 0, 0.66, 0, 0.006);
  { const geo = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); const d = mesh(geo, M.goldHeap()); d.scale.set(0.3, 0.13, 0.17); d.position.set(-0.05, 0.15, 0); C.add(d); }
  for (let i = 0; i < 6; i++) nug(C, -0.28 + i * 0.11, 0.15 + (i % 2 ? 0.07 : 0.02), (i % 3 - 1) * 0.08, 0.045 + (i % 3) * 0.012, 120 + i);
  pouch(C, -0.18, 0.02, 1.5, 0.4, "#7a4a2a", 0.69); pouch(C, 0.16, -0.04, 1.35, 2.2, "#5e3820", 0.69);
  nug(C, 0.02, 0.69, 0.1, 0.06, 131);
  // bars: sides and back fixed, front on the door
  const bars = (x0: number, x1: number, z0: number, z1: number, n: number, par: THREE.Object3D) => { for (let k = 1; k < n; k++) { const t = k / n; cyl(par, 0.011, 0.011, H - 0.24, I, x0 + (x1 - x0) * t, 0.16, z0 + (z1 - z0) * t, 8); } };
  bars(-W / 2 + 0.02, W / 2 - 0.02, -Dp / 2 + 0.02, -Dp / 2 + 0.02, 8, C);
  for (const sx of [-1, 1]) bars(sx * (W / 2 - 0.02), sx * (W / 2 - 0.02), -Dp / 2 + 0.02, Dp / 2 - 0.02, 4, C);
  const Dr = g(); Dr.position.set(-W / 2 + 0.03, 0, Dp / 2 + 0.01); C.add(Dr);
  for (const y of [0.18, H / 2, H - 0.12]) box(Dr, W - 0.06, 0.04, 0.025, I, (W - 0.06) / 2, y, 0, 0.006);
  for (const x of [0.01, W - 0.07]) box(Dr, 0.04, H - 0.28, 0.03, I, x, 0.16, 0, 0.006);
  bars(0.0, W - 0.06, 0, 0, 7, Dr);
  // hasp and padlock at the right edge, half-way up
  box(C, 0.03, 0.12, 0.02, M.ironDk(), W / 2 - 0.02, H / 2 - 0.06, Dp / 2 + 0.035, 0.004);
  { const pl = g(); pl.position.set(W / 2 - 0.06, H / 2 - 0.14, Dp / 2 + 0.06); C.add(pl);
    box(pl, 0.09, 0.095, 0.04, M.brass(), 0, -0.05, 0, 0.018);
    const sh = mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 20, Math.PI), M.steel()); sh.position.y = 0.045; pl.add(sh);
    for (const sx of [-1, 1]) cyl(pl, 0.008, 0.008, 0.03, M.steel(), sx * 0.03, 0.015, 0, 8);
    box(pl, 0.008, 0.03, 0.004, M.ironDk(), 0, -0.02, 0.021, 0.002); }
  { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.08), new THREE.MeshStandardMaterial({ map: signTex([["NUGGETS", 1]], 512, 120, "#d6a443", "#3a210e", { border: "#3a210e" }), metalness: 0.5, roughness: 0.35, envMap: warmEnv(), envMapIntensity: 0.6 }));
    t.position.set(0, H - 0.04, Dp / 2 + 0.042); C.add(t); }
  return C;
}

// ======================================================================================================
// THE ROOM
// ======================================================================================================
/** the barrel vault: an elliptical half-tube across x (span 2A, rise RISE) from z0 to z1, seen from below, brick
 *  courses running along the vault (UVs in metres / 0.9) */
function vaultShell(z0: number, z1: number, n = 48) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []; let s = 0, px = 0, py = 0;
  for (let i = 0; i <= n; i++) { const t = (Math.PI * i) / n, x = A * Math.cos(t), y = HS + RISE * Math.sin(t); if (i) s += Math.hypot(x - px, y - py); px = x; py = y;
    const nx = -Math.cos(t) / A, ny = -Math.sin(t) / RISE, l = Math.hypot(nx, ny);
    for (const z of [z0, z1]) { pos.push(x, y, z); nor.push(nx / l, ny / l, 0); uv.push(z / 0.9, s / 0.9); } }
  for (let i = 0; i < n; i++) { const a0 = i * 2, a1 = a0 + 1, b0 = a0 + 2, b1 = a0 + 3; idx.push(a0, a1, b0, a1, b1, b0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return geo;
}
/** a stone arch rib under the vault at z (band of width w, depth d), and its pilasters down to the floor */
function archRib(p: THREE.Object3D, z: number, w = 0.32, d = 0.14) {
  const sh = new THREE.Shape(), n = 48;
  for (let i = 0; i <= n; i++) { const t = (Math.PI * i) / n; const x = (A + 0.02) * Math.cos(t), y = HS + (RISE + 0.02) * Math.sin(t); if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const t = (Math.PI * i) / n; sh.lineTo((A - d) * Math.cos(t), HS + (RISE - d) * Math.sin(t)); }
  const o = mesh(new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 4 }), M.trim()); o.position.z = z - w / 2; o.castShadow = false; p.add(o);
  for (const sx of [-1, 1]) { const pl = box(p, d, HS, w, M.stone(), sx * (A - d / 2), 0, z, 0.01); pl.castShadow = false;
    const cap = box(p, d + 0.08, 0.14, w + 0.08, M.trim(), sx * (A - d / 2 - 0.04), HS - 0.14, z, 0.015); cap.castShadow = false; }
}
const noCast = (o: THREE.Object3D) => { o.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).castShadow = false; }); return o; };

/** merges every static, opaque mesh under `root` that shares a material (plain paint or box-projected paint, whose look
 *  does not depend on the mesh's own UVs) into one mesh per material, in root's frame: a few dozen draw calls instead of
 *  a thousand (and the ink pass makes one outline per merged mesh). Skips `skip` subtrees, meshes with children,
 *  transparent or UV-mapped materials and instanced meshes. */
function mergeStatic(root: THREE.Object3D, skip: Set<THREE.Object3D>) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), found: THREE.Mesh[] = [];
  const projected = (m: THREE.Material) => { const k = m.customProgramCacheKey ? m.customProgramCacheKey() : ""; return k === "woodpc" || k.startsWith("vboxp") || k === "stonep"; };
  const walk = (o: THREE.Object3D) => { if (skip.has(o)) return; o.children.forEach(walk);
    const me = o as THREE.Mesh; if (!me.isMesh || (me as THREE.InstancedMesh).isInstancedMesh || o.children.length || !me.visible || Array.isArray(me.material)) return;
    const mt = me.material as THREE.MeshStandardMaterial; if (mt.transparent || (mt.map && !projected(mt)) || !(mt as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
    found.push(me); };
  walk(root);
  const buckets = new Map<string, { m: THREE.Material; cast: boolean; noInk: boolean; geos: THREE.BufferGeometry[] }>();
  for (const me of found) {
    let q = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone();
    const keep = new THREE.BufferGeometry(); keep.setAttribute("position", q.attributes.position); keep.setAttribute("normal", q.attributes.normal ?? (q.computeVertexNormals(), q.attributes.normal));
    keep.setAttribute("uv", q.attributes.uv ?? new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q = keep;
    q.applyMatrix4(inv.clone().multiply(me.matrixWorld));
    const k = `${(me.material as THREE.Material).uuid}|${me.castShadow}|${!!me.userData.noInk}`;
    let b = buckets.get(k); if (!b) { b = { m: me.material as THREE.Material, cast: me.castShadow, noInk: !!me.userData.noInk, geos: [] }; buckets.set(k, b); }
    b.geos.push(q); me.parent!.remove(me);
  }
  for (const b of buckets.values()) { const geo = mergeGeometries(b.geos); if (!geo) continue;
    const o = new THREE.Mesh(geo, b.m); o.castShadow = b.cast; o.receiveShadow = true; o.userData.noInk = b.noInk; root.add(o); }
}

// ======================================================================================================
// THE SET
// ======================================================================================================
export type Mark = { pos: V3; ry: number };
export type VaultMarks = { miner: Mark; doorway: Mark; sill: Mark; desk: Mark; clerk: Mark; cams: Record<string, number[]> };

/** the Golden Fleece Bank vault and the end of its lobby; see the header for the layout and use */
export function goldenFleeceVault() {
  const V = g(); V.name = "goldenFleeceVault";
  const shell = g(); V.add(shell);
  const lights: THREE.PointLight[] = [], flames: THREE.Mesh[] = [];
  const G: Gold = { bars: new Instancer(barGeo(), M.goldBar()), coins: new Instancer(coinGeo(), M.coin()), glints: [] };

  // ---------------- floor (one tiled floor for the vault and the lobby) ----------------
  { const f = box(shell, 2 * LX + 0.4, 0.1, LZ - ZB + 0.6, M.floor(), 0, -0.1, (LZ + ZB) / 2, 0); f.castShadow = false;
    // a stone border round the vault floor
    for (const sx of [-1, 1]) box(shell, 0.3, 0.012, ZF - ZB, M.stoneDk(), sx * (A - 0.15), 0, (ZF + ZB) / 2, 0).castShadow = false;
    box(shell, 2 * A, 0.012, 0.3, M.stoneDk(), 0, 0, ZB + 0.15, 0).castShadow = false; }

  // ---------------- vault walls and vault ----------------
  for (const sx of [-1, 1]) {
    box(shell, 0.3, HS, ZF - ZB + 0.3, M.brick(), sx * (A + 0.15), 0, (ZF + ZB) / 2 - 0.15, 0);
    box(shell, 0.08, 0.36, ZF - ZB, M.stone(), sx * (A - 0.04), 0, (ZF + ZB) / 2, 0.01);                // plinth
    box(shell, 0.16, 0.16, ZF - ZB, M.trim(), sx * (A - 0.06), HS - 0.16, (ZF + ZB) / 2, 0.02);          // string course at the springing
  }
  box(shell, 2 * A + 0.6, HS + RISE + 0.3, 0.3, M.brick(), 0, 0, ZB - 0.15, 0);
  box(shell, 2 * A, 0.36, 0.08, M.stone(), 0, 0, ZB + 0.04, 0.01);
  box(shell, 2 * A, 0.16, 0.16, M.trim(), 0, HS - 0.16, ZB + 0.06, 0.02);
  { const vs = mesh(vaultShell(ZB, ZF), M.brickUV()); shell.add(vs); }
  for (const z of PIL) archRib(shell, z);
  archRib(shell, ZB + 0.16, 0.3, 0.1); archRib(shell, ZF - 0.16, 0.3, 0.1);

  // ---------------- the front wall: stone facade on the lobby side, brick inside, the round opening ----------------
  { const sh = new THREE.Shape(); sh.moveTo(-LX, 0); sh.lineTo(LX, 0); sh.lineTo(LX, LH); sh.lineTo(-LX, LH); sh.closePath();
    const h = new THREE.Path(); h.absarc(0, DC, RO + 0.02, 0, Math.PI * 2, true); sh.holes.push(h);
    const f = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 64 }), M.stone()); f.position.z = -0.3; shell.add(f);
    const si = new THREE.Shape(); si.moveTo(-A - 0.3, 0); si.lineTo(A + 0.3, 0); si.lineTo(A + 0.3, HS + RISE + 0.3); si.lineTo(-A - 0.3, HS + RISE + 0.3); si.closePath(); si.holes.push(h);
    const b = mesh(new THREE.ExtrudeGeometry(si, { depth: 0.3, bevelEnabled: false, curveSegments: 64 }), M.brick()); b.position.z = -0.6; shell.add(b);
    // the steel lining and frame rings (lobby side stepped, vault side plain), the threshold and steps
    const fr = g(); fr.position.y = DC; shell.add(fr);
    add(fr, ringZ(RO, [[1.47, 0.0, 0.045], [1.34, 0.045, 0.09]]), M.steel());
    add(fr, flip(cylZ(RO, RO, -0.62, 0.0)), M.steel());
    add(fr, ringZ(RO, [[1.3, -0.65, -0.6]].map(([r, a, b]) => [r, a, b]) as [number, number, number][]), M.steelDk()).rotation.y = 0;
    const sill = box(shell, 0.82, 0.26, 0.74, M.steelDk(), 0, 0.0, -0.3, 0.02); void sill;
    box(shell, 0.78, 0.012, 0.72, M.brass(), 0, 0.26, -0.3, 0.004);
    for (const z of [0.3, ZF - 0.3]) { box(shell, 1.3, 0.13, 0.42, M.stoneDk(), 0, 0, z, 0.02); }
  }
  // the lobby face: pilasters with capitals, a cornice, the gilded sign and a ram's head over it, two bracket lamps
  for (const sx of [-1, 1]) {
    box(shell, 0.62, 0.42, 0.22, M.stoneDk(), sx * 2.25, 0, 0.11, 0.02);
    box(shell, 0.5, 3.6, 0.16, M.stone(), sx * 2.25, 0.42, 0.08, 0.02);
    for (const k of [0, 1, 2]) box(shell, 0.04, 3.3, 0.02, M.trim(), sx * 2.25 + (k - 1) * 0.13, 0.55, 0.17, 0.008);   // fluting as three raised lines
    box(shell, 0.64, 0.12, 0.24, M.trim(), sx * 2.25, 4.02, 0.12, 0.02);
    box(shell, 0.58, 0.14, 0.2, M.brass(), sx * 2.25, 4.14, 0.1, 0.02);
    box(shell, 0.68, 0.1, 0.26, M.trim(), sx * 2.25, 4.28, 0.13, 0.02);
    sconce(shell, sx * 2.25, 2.35, 0.16, 0, 0, lights);
  }
  box(shell, 2 * LX, 0.36, 0.3, M.trim(), 0, 4.38, 0.15, 0.03); box(shell, 2 * LX, 0.12, 0.42, M.stoneDk(), 0, 4.74, 0.21, 0.02);
  box(shell, 2 * LX, 0.4, 0.06, M.stoneDk(), 0, 0, 0.03, 0.01);
  { box(shell, 3.3, 0.66, 0.08, M.brass(), 0, 2.98, 0.04, 0.02);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.14, 0.52), new THREE.MeshStandardMaterial({ map: signTex([["GOLDEN FLEECE BANK", 1]], 2048, 340, "#1f3157", "#ffcf4d", { border: "#ffcf4d", shadow: "#0a1428" }), roughness: 0.45, emissive: new THREE.Color("#3a2a10"), emissiveIntensity: 0.0 }));
    s.position.set(0, 3.31, 0.122); shell.add(s);
    const rh = ramHead(false); rh.scale.setScalar(0.62); rh.position.set(0, 3.98, 0.2); shell.add(rh); }
  { const L = new THREE.PointLight("#ffd69e", 3.5, 9, 1.6); L.position.set(0, 2.6, 1.2); shell.add(L); lights.push(L); }

  // ---------------- the lobby: walls, wainscot, ceiling, the teller cage, the velvet rope aisle ----------------
  for (const sx of [-1, 1]) {
    box(shell, 0.2, LH, LZ, M.plaster(), sx * (LX + 0.1), 0, LZ / 2, 0).castShadow = false;
    box(shell, 0.08, 1.1, LZ, M.oakDk(), sx * (LX - 0.04), 0, LZ / 2, 0.01);
    box(shell, 0.12, 0.08, LZ, M.oak(), sx * (LX - 0.06), 1.1, LZ / 2, 0.02);
    box(shell, 0.2, 0.3, LZ, M.trim(), sx * (LX - 0.1), LH - 0.3, LZ / 2, 0.02);
  }
  box(shell, 2 * LX, LH, 0.2, M.plaster(), 0, 0, LZ + 0.1, 0).castShadow = false;
  box(shell, 2 * LX, 1.1, 0.08, M.oakDk(), 0, 0, LZ - 0.04, 0.01);
  box(shell, 2 * LX + 0.4, 0.2, LZ + 0.4, M.plaster(), 0, LH, LZ / 2, 0).castShadow = false;
  for (const z of [2.4, 5.0, 7.6]) box(shell, 2 * LX, 0.26, 0.3, M.oakDk(), 0, LH - 0.26, z, 0.02);
  // tall windows in the lobby's end wall (daylight)
  for (const x of [-2.6, 2.6]) { box(shell, 1.5, 2.9, 0.12, M.oak(), x, 1.4, LZ - 0.06, 0.02);
    box(shell, 1.3, 2.7, 0.02, M.sky(), x, 1.5, LZ - 0.12, 0);
    box(shell, 0.06, 2.7, 0.05, M.oak(), x, 1.5, LZ - 0.14, 0.01); for (const y of [2.4, 3.3]) box(shell, 1.3, 0.05, 0.05, M.oak(), x, y, LZ - 0.14, 0.01);
    box(shell, 1.7, 0.1, 0.24, M.trim(), x, 1.32, LZ - 0.12, 0.02); box(shell, 1.7, 0.16, 0.2, M.trim(), x, 4.3, LZ - 0.1, 0.02); }
  // regulator clock between the windows
  { const C = g(); C.position.set(0, 2.2, LZ - 0.1); shell.add(C);
    box(C, 0.5, 1.3, 0.16, M.oakDk(), 0, 0, -0.08, 0.03); lathe(faceZ(C, 0, 1.05, -0.02, true), [[0, 0], [0.26, 0], [0.26, 0.06], [0.22, 0.09], [0, 0.09]], M.oakDk(), 40);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), new THREE.MeshStandardMaterial({ map: dialTex("clock"), roughness: 0.4 })); f.rotation.y = Math.PI; f.position.set(0, 1.05, -0.115); C.add(f);
    cyl(C, 0.012, 0.012, 0.5, M.brass(), 0, 0.3, -0.12, 8); lathe(faceZ(C, 0, 0.32, -0.12, true), [[0, 0], [0.08, 0], [0.08, 0.02], [0, 0.025]], M.brass(), 24); }
  // the teller counters: one across the far end of the lobby (seen through the door from inside the vault), one along the left
  { const T1 = tellerCage(9.0, [[-1.45, "PAYING TELLER"], [1.45, "RECEIVING TELLER"]]); T1.position.set(0, 0, LZ - 1.35); T1.rotation.y = Math.PI; shell.add(T1);
    const T2 = tellerCage(4.6, [[0.2, "EXCHANGE"]]); T2.position.set(-LX + 1.1, 0, 4.1); T2.rotation.y = Math.PI / 2; shell.add(T2);
    // brass spittoon by the counter (an 1870s bank had one)
    lathe(shell, [[0, 0], [0.16, 0], [0.18, 0.04], [0.17, 0.13], [0.11, 0.18], [0.09, 0.2], [0.14, 0.25], [0.13, 0.26], [0.08, 0.215], [0, 0.2]], M.brass(), 32, -LX + 1.75, 0, 2.2);
    gasolier(shell, 0, 4.6, lights, { top: LH, y0: 3.9, light: 4.5, spot: false }); }
  // a painted scuff on the lobby floor where the door's foot swings
  { const sc = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.78, 40, 1, -3.3, 1.78), new THREE.MeshBasicMaterial({ color: "#4a2412", transparent: true, opacity: 0.16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    sc.rotation.x = -Math.PI / 2; sc.position.set(PX, 0.003, PZ); shell.add(sc); }
  // velvet-rope queue lane out in the lobby, every post clear of the door's swing (the door sweeps a circle of about
  // 2.95 m round its hinge at x = 1.62, z = 0.32; every post stands at least 3.25 m from it)
  { const rows: [number, number[]][] = [[-1.05, [2.3, 3.65, 5.0]], [0.85, [3.65, 5.0]]];
    for (const [x, zs] of rows) { zs.forEach((z) => stanchion(shell, x, z)); for (let i = 0; i < zs.length - 1; i++) velvetRope(shell, [x, 0.89, zs[i]], [x, 0.89, zs[i + 1]], 0.24); }
    // a rope across the back of the lane's left row closes it off from the door's arc, hung on the facade pilaster
    velvetRope(shell, [-1.05, 0.89, 2.3], [-2.25, 0.89, 0.3], 0.26); }

  // ---------------- the vault door on its hinge pillar ----------------
  const P = g(); P.position.set(PX, DC, PZ); V.add(P);
  const D = vaultDoor(); D.position.set(-PX, 0, -0.26); P.add(D);
  P.rotation.y = OPEN;
  { const Pl = g(); Pl.position.set(PX, 0, PZ); V.add(Pl);
    box(Pl, 0.42, 0.16, 0.42, M.steelDk(), 0, 0, 0, 0.03);
    cyl(Pl, 0.12, 0.12, DC + 1.5, M.steel(), 0, 0.16, 0, 32);
    for (const y of [0.3, DC - 0.55, DC + 0.55, DC + 1.48]) cyl(Pl, 0.145, 0.145, 0.07, M.brass(), 0, y, 0, 32);
    lathe(Pl, [[0, 0], [0.16, 0], [0.16, 0.05], [0.1, 0.1], [0.06, 0.18], [0, 0.2]], M.brass(), 32, 0, DC + 1.66, 0);
    box(Pl, 0.3, 0.14, 0.42, M.steelDk(), -0.08, DC + 1.52, -0.12, 0.02); }

  // ---------------- inside: shelving, the ram, lamps ----------------
  const back = shelfUnit(G, 2 * A - 1.1, 2.36, 0.52, [0.2, 0.74, 1.28, 1.82], 3, 1, true, [1, 2]); back.position.set(0, 0, ZB + 0.38); V.add(back);
  { const r1 = shelfUnit(G, -PIL[1] + PIL[0] - 0.42, 2.36, 0.5, [0.2, 0.74, 1.28, 1.82], 2, 4, false, [3, 4]); r1.position.set(-A + 0.36, 0, (PIL[0] + PIL[1]) / 2); r1.rotation.y = Math.PI / 2; V.add(r1);
    const r2 = shelfUnit(G, 1.72, 2.36, 0.5, [0.2, 0.74, 1.28, 1.82], 2, 6, false, [5, 6]); r2.position.set(-A + 0.36, 0, PIL[1] - 0.16 - 0.86); r2.rotation.y = Math.PI / 2; V.add(r2); }
  { const rh = ramHead(true); rh.position.set(0, 3.16, ZB + 0.22); V.add(rh); }
  // a brass rail along the top of the back shelves and an oak rolling ladder hooked on it
  { const zr = ZB + 0.38 + 0.26 + 0.08, yr = 2.22, Lg = g(); V.add(Lg);
    const rl = mesh(new THREE.CylinderGeometry(0.02, 0.02, 2 * A - 1.0, 12), M.brass()); rl.rotation.z = Math.PI / 2; rl.position.set(0, yr, zr); Lg.add(rl);
    for (const xx of [-2.45, 0, 2.45]) box(Lg, 0.04, 0.04, 0.1, M.brass(), xx, yr - 0.02, zr - 0.05, 0.01);
    // the sliding ladder: honey oak, wide flat treads with brass nosings, brass hooks over the rail, brass rollers at the foot
    const lo = K.oak("#c08a50"), foot: V3 = [1.32, 0, zr + 0.8], len = Math.hypot(yr + 0.06, 0.8), La = g(); La.position.set(...foot); La.rotation.x = -Math.atan2(0.8, yr + 0.06); Lg.add(La);
    for (const sx of [-1, 1]) box(La, 0.065, len, 0.1, lo, sx * 0.25, 0, 0, 0.014);
    for (let i = 1; i <= 7; i++) { box(La, 0.47, 0.035, 0.11, lo, 0, i * (len / 8.2), 0.0, 0.008); box(La, 0.47, 0.014, 0.018, M.brass(), 0, i * (len / 8.2) + 0.024, 0.055, 0.004); }
    for (const sx of [-1, 1]) { box(La, 0.05, 0.14, 0.05, M.brass(), sx * 0.25, len - 0.04, -0.06, 0.012); tube(La, [[sx * 0.25, len + 0.08, -0.06], [sx * 0.25, len + 0.13, -0.11], [sx * 0.25, len + 0.08, -0.15]], 0.014, M.brass(), 10);
      const rw = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 18), M.brass()); rw.rotation.z = Math.PI / 2; rw.position.set(sx * 0.25, 0.045, 0.0); La.add(rw); } }
  sconce(V, -A + 0.14, 2.1, PIL[1] + 0.0, Math.PI / 2, 0, lights);
  sconce(V, A - 0.14, 2.1, PIL[1], -Math.PI / 2, 4.5, lights);
  sconce(V, -A + 0.14, 2.1, PIL[0], Math.PI / 2, 4, lights);
  sconce(V, A - 0.14, 2.1, PIL[0], -Math.PI / 2, 0, lights);
  gasolier(V, 0, -4.4, lights);

  // ---------------- a red runner up the aisle from the door to the miner's spot (gold border bands, gold hem) ----------------
  { const z0 = -1.2, z1 = -4.15, Rn = g(); V.add(Rn);
    box(Rn, 1.1, 0.014, z0 - z1, M.velvet(), 0, 0, (z0 + z1) / 2, 0.005);
    for (const sx of [-1, 1]) box(Rn, 0.045, 0.016, z0 - z1 - 0.08, M.brass(), sx * 0.44, 0, (z0 + z1) / 2, 0.004);
    for (const zz of [z0 - 0.03, z1 + 0.03]) box(Rn, 1.1, 0.017, 0.05, M.brass(), 0, 0, zz, 0.004);
    // the worn pile: a paler walking path, threadbare edges, a grubby door end (painted on a sheet laid on the runner)
    { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.84, z0 - z1 - 0.1), new THREE.MeshStandardMaterial({ map: runnerTex(), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2 }));
      w.rotation.x = -Math.PI / 2; w.position.set(0, 0.0145, (z0 + z1) / 2); w.userData.noInk = true; Rn.add(w); }
    // the near corner kicked up into a dog-ear
    { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.2, 0); sh.lineTo(0, 0.16); sh.closePath(); const o = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }), M.velvetDk());
      o.rotation.set(-Math.PI / 2 + 0.55, 0, 0); o.position.set(-0.55, 0.012, z0 - 0.02); o.rotation.order = "YXZ"; o.rotation.y = Math.PI / 2 + 0.25; Rn.add(o); } }

  // ---------------- the gold on the floor ----------------
  { // a pallet with a big pyramid of bars in front of the back shelves
    const pal = g(); pal.position.set(0.0, 0, ZB + 1.15); V.add(pal);
    for (let i = 0; i < 7; i++) box(pal, 0.2, 0.04, 0.9, K.pine("#c08e52"), -0.66 + i * 0.22, 0.07, 0, 0.006);
    for (const z of [-0.35, 0, 0.35]) box(pal, 1.56, 0.07, 0.1, M.oakDk(), 0, 0, z, 0.008);
    barPile(G, pal, -0.75, 0.75, 0.11, [-0.3, -0.15, 0.0, 0.15, 0.3], [5, 5, 5, 4, 3], rng(31));
    G.glints.push(new THREE.Vector3(0.1, 0.55, ZB + 1.1)); }
  const hA = coinHeap(G, V, -1.35, -5.75, 0.85, 0.52, 3, 6);
  coinHeap(G, V, 0.95, -5.2, 0.5, 0.28, 8, 5);
  { const sb = regild(strongbox2()); sb.position.set(1.55, 0, -5.95); sb.rotation.y = -0.55; V.add(sb);
  }
  // the brass platform scale by the gold (two bars and a poke on it)
  { const sc = platformScale(G); sc.position.set(0.78, 0, -4.55); sc.rotation.y = -0.5; V.add(sc); }
  // gold pan of nuggets
  { const pan = g(); pan.position.set(-0.55, 0, -4.35); pan.rotation.z = 0.0; V.add(pan);
    lathe(pan, [[0, 0], [0.17, 0], [0.26, 0.075], [0.27, 0.08], [0.255, 0.08], [0.165, 0.013], [0, 0.013]], M.pan(), 40);
    for (let i = 0; i < 5; i++) nug(pan, Math.cos(i * 1.25) * 0.085, 0.012, Math.sin(i * 1.25) * 0.075, 0.045 + (i % 3) * 0.012, 10 + i);
    nug(pan, 0, 0.02, 0, 0.06, 19);
    G.glints.push(new THREE.Vector3(-0.55, 0.12, -4.35)); }
  // loose bars by the heaps, one leaning on the mound
  G.bars.add(V, -0.2, 0, -5.1, 0, 0.7, 0); G.bars.add(V, -0.05, 0, -4.98, 0, 0.2, 0); G.bars.add(V, -0.13, 0.086, -5.03, 0, 0.45, 0);
  G.bars.add(V, -1.3, hA(0.05, 0.03) - 0.01, -5.72, 0.12, 0.9, 0.05); G.bars.add(V, -1.05, hA(0.3, 0.3) - 0.02, -5.45, -0.35, 2.2, 0.2);
  // the sacks of dust: a heap in the front-left bay (every one stamped, turned so a stamp faces the room), one tipped over
  // and spilling, a hanging lantern on the shelf end giving them a warm key from the lamp side
  { const r = rng(5), H = g(); V.add(H); let n = 0;
    const face = (x: number, z: number) => Math.atan2(0.2 - x, -1.0 - z) + (r() - 0.5) * 0.5;   // turn a stamp roughly towards the doorway
    const base: [number, number, number][] = [[-2.85, -2.2, 1.25], [-2.35, -2.28, 1.2], [-1.83, -2.1, 1.15], [-2.82, -1.62, 1.2], [-2.3, -1.65, 1.25], [-1.78, -1.5, 1.1], [-2.78, -1.05, 1.15], [-2.22, -0.98, 1.05]];
    for (const [x, z, s] of base) { const S = vaultSack(H, x, z, s, face(x, z), n++); S.rotation.x = (r() - 0.5) * 0.12; S.rotation.z = (r() - 0.5) * 0.12; }
    const mid: [number, number, number][] = [[-2.6, -1.92, 1.12], [-2.08, -1.85, 1.08], [-2.55, -1.36, 1.1], [-2.05, -1.3, 1.0]];
    for (const [x, z, s] of mid) { const S = vaultSack(H, x, z, s, face(x, z), n++); S.position.y = 0.3; S.rotation.x = (r() - 0.5) * 0.25; S.rotation.z = (r() - 0.5) * 0.25; }
    { const S = vaultSack(H, -2.33, -1.62, 1.12, face(-2.3, -1.6), n++); S.position.y = 0.62; S.rotation.z = 0.1; }
    // violet shade pooled between and under the sacks
    floorDecal(H, softTex(), -2.3, -1.6, 2.2, 1.9, "#3b2d63", 0.5);
    spilledSack(H, -1.45, -1.35, -0.35);
    hangingLantern(V, -2.6, 1.55, -2.43, lights, flames, 2.6); }
  // a broom leaning on the right-hand pilaster, a coat on its peg over the desk, the ledger trolley and the nugget cage
  { const b = broom(); b.position.set(2.62, 0, -5.28); b.rotation.set(0.0, -Math.PI / 2 + 0.3, 0.0, "YXZ"); b.rotation.x = 0; b.rotation.z = 0; const tilt = g(); tilt.position.copy(b.position); tilt.rotation.z = -0.2; V.add(tilt); b.position.set(0, 0, 0); tilt.add(b); }
  { const c = coatOnPeg(); c.position.set(A - 0.01, 2.3, -2.28); c.rotation.y = -Math.PI / 2; V.add(c); }
  { const t = ledgerTrolley(); t.position.set(2.15, 0, -3.0); t.rotation.y = Math.PI / 2 + 0.25; V.add(t); }
  { const c = nuggetCage(); c.position.set(A - 0.3, 0, -4.38); c.rotation.y = -Math.PI / 2; V.add(c); }

  // ---------------- the floor's paint: a warm pool under the gasolier, violet shade in the corners, scuffs ----------------
  floorDecal(V, softTex(), 0, -4.4, 4.2, 4.2, "#ffc878", 0.2, { add: true });
  floorDecal(V, softTex(), 0, -1.0, 2.6, 2.4, "#ffc878", 0.08, { add: true });
  for (const [x, z, w, d] of [[-A + 0.2, ZB + 0.2, 3.0, 3.0], [A - 0.2, ZB + 0.2, 3.0, 3.0], [-A + 0.1, ZF - 0.1, 2.2, 2.2], [A - 0.1, ZF - 0.1, 2.2, 2.2]] as [number, number, number, number][]) floorDecal(V, softTex(), x, z, w, d, "#2c2350", 0.55);
  for (const z of [-3.1, -4.3]) floorDecal(V, softTex(), -A + 0.6, z, 1.0, 1.6, "#2c2350", 0.3);
  { const sc: [number, number, number, number, number, number][] = [[-2.15, -3.2, 1.2, 0.55, 1.5, 1], [-2.2, -6.3, 1.0, 0.5, 1.4, 2], [-0.9, -6.55, 1.4, 0.6, 0.1, 3], [1.05, -6.6, 1.3, 0.55, -0.2, 4], [2.2, -3.0, 1.1, 0.5, 1.7, 5], [0.0, -0.9, 1.3, 0.6, 0.1, 6], [2.25, -1.55, 1.0, 0.5, 1.6, 7]];
    for (const [x, z, w, d, ry, seed] of sc) floorDecal(V, scuffTex(seed), x, z, w, d, "#4a2a16", 0.2, { ry }); }

  // ---------------- the ledger desk and the specimen case ----------------
  const desk = ledgerDesk(lights, flames); desk.position.set(A - 0.38, 0, -1.55); desk.rotation.y = -Math.PI / 2; V.add(desk);
  const nc = nuggetCase(); nc.position.set(A - 0.3, 0, (PIL[1] + ZB) / 2 + 0.05); nc.rotation.y = -Math.PI / 2; V.add(nc);

  // ---------------- build the instanced gold, the glints ----------------
  G.bars.build(V); G.coins.build(V, false);
  const glintMat = new THREE.SpriteMaterial({ map: glintTex(), color: "#fff4d8", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  const extra: V3[] = [[0.6, 1.9, ZB + 0.55], [-1.6, 1.36, ZB + 0.6], [1.9, 0.82, ZB + 0.6], [-A + 0.65, 1.9, -3.2], [-A + 0.62, 0.83, -6.0], [0.12, 3.35, ZB + 0.45], [-0.2, 3.06, ZB + 0.5], [1.48, 0.5, -5.85]];
  const glints = [...G.glints, ...extra.map((e) => new THREE.Vector3(...e))].map((p, i) => { const s = new THREE.Sprite(glintMat); s.position.copy(p); s.userData.base = 0.2 + (i % 3) * 0.06; s.userData.ph = i * 1.7; s.renderOrder = 6; V.add(s); return s; });

  // walls, vault and floor never cast shadows (the key light comes in through them); everything receives
  noCast(shell); V.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh) me.receiveShadow = true; });
  for (const o of [shell]) o.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).castShadow = false; });
  // the facade fittings and lobby furniture may cast (stanchions, teller cage): re-enable on small pieces
  shell.traverse((c) => { const me = c as THREE.Mesh; if (me.isMesh && me.geometry) { me.geometry.computeBoundingSphere(); if (me.geometry.boundingSphere!.radius < 1.2) me.castShadow = true; } });

  V.traverse((c) => { const me = c as THREE.Mesh; if (me.isMesh && me.material === K.canvas()) me.material = M.sack(); });
  // a warm glow in the doorway, seen only from the lobby side (the gold "shining" out of the vault)
  { const gp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: glowTex(), color: "#ffd890", blending: THREE.AdditiveBlending, transparent: true, opacity: 0.22, depthWrite: false }));
    gp.position.set(0, DC, ZF - 0.25); gp.renderOrder = 5; V.add(gp); }
  // one draw call per material for everything that never moves (the door merges inside its own pivot)
  mergeStatic(D, new Set()); mergeStatic(V, new Set<THREE.Object3D>([P, ...flames]));

  const marks: VaultMarks = {
    miner: { pos: [0, 0, -3.75], ry: 0 },              // in front of his gold, facing the door
    doorway: { pos: [0, 0, 0.85], ry: Math.PI },       // in the lobby at the door, facing into the vault
    sill: { pos: [0, 0.27, -0.3], ry: Math.PI },       // standing in the round opening on the steel sill
    desk: { pos: [A - 1.15, 0, -1.6], ry: Math.PI / 2 }, // at the ledger desk, facing the ledger (+x)
    clerk: { pos: [A - 1.15, 0, -1.6], ry: Math.PI / 2 },
    cams: {
      reveal: [-0.8, 1.2, 7.0, 0.45, 1.85, -1.0, 56],    // lobby, through the open round door (door swung to the right)
      wide: [1.6, 1.7, -0.9, -0.6, 1.4, -6.5, 62],       // inside, from beside the doorway: shelves, heaps, ram, gasolier
      bars: [-0.5, 1.8, -5.0, 0.5, 1.15, -7.1, 44],      // close on the back bay of stacked bars
      bars2: [-1.15, 1.6, -3.6, -3.0, 1.05, -4.3, 42],   // close on the left-wall shelves
      sacks: [-0.4, 1.3, -0.95, -2.3, 0.45, -1.8, 48],   // the heap of GOLDEN FLEECE GOLD DUST sacks
      wheel: [4.7, 1.42, 1.4, 1.65, 1.32, 1.96, 64],     // the door face: handwheel, dial, ring lettering, plate
      inner: [-0.6, 1.4, 3.4, 1.6, 1.35, 1.9, 44],       // the door's inner face: bolt bars and time lock
      hero: [0.9, 0.42, -1.2, -0.35, 1.5, -5.8, 60],     // low angle up at the miner on marks.miner
      desk: [1.2, 1.75, -0.95, 2.85, 0.9, -1.6, 48],     // the ledger desk
      reverse: [0.6, 1.6, -5.6, 0.0, 1.25, 0.5, 60],     // from the back of the vault out to the lobby
      side: [-1.4, 1.65, -1.2, 1.8, 1.4, -5.2, 60],      // inside, looking to the right wall (strongbox, specimen case)
      lobby: [3.6, 2.2, 7.4, -0.5, 1.6, 0.0, 66],        // the banking hall: teller cages, facade, vault door
      ram: [0.3, 2.6, -5.2, 0.0, 3.1, -7.4, 40],         // the gold ram's head over the back shelves
    },
  };
  const door = { pivot: P, set: (a: number) => { P.rotation.y = a; } };
  const update = (t: number) => {
    glints.forEach((s) => { const k = 0.5 + 0.5 * Math.sin(t * 2.1 + s.userData.ph); s.scale.setScalar(s.userData.base * (0.3 + 0.7 * k * k)); });
    flames.forEach((f, i) => { f.scale.y = 2.1 + 0.25 * Math.sin(t * 9 + i * 2) + 0.12 * Math.sin(t * 23 + i); });
    lights.forEach((L, i) => { const b = L.userData.base ?? (L.userData.base = L.intensity); L.intensity = b * (1 + 0.035 * Math.sin(t * 7.3 + i * 1.9) + 0.02 * Math.sin(t * 17 + i)); });
  };
  return { group: V, marks, door, update, lights };
}

/** turns the harness's outdoor light into the vault's: the sun becomes a soft warm key from the front-right-top (as if
 *  through the lobby), a blue-violet sky fill for blue shadows, a dark background. Returns a per-frame function
 *  (the river's load() resets the environment after setup, so it re-applies the interior values every frame). */
export function vaultLighting(scene: THREE.Scene, river: River, o: { key?: number; fill?: number } = {}) {
  const L = river.light; L.move(new THREE.Vector3(0.42, 0.82, 0.4)); L.sun.intensity = o.key ?? 0.5; L.sun.color.set("#ffe2b8");
  L.sky.color.set("#7088d0"); L.sky.groundColor.set("#6a3a22"); L.sky.intensity = o.fill ?? 0.5;
  const bg = new THREE.Color("#1c110a");
  return () => { scene.environmentIntensity = 0.22; scene.background = bg; scene.fog = null; };
}
