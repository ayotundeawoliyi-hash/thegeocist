// The steamboat short's river, rebuilt with the cartoon-shorts kit (kit/, MIT): the kit's painted sea as the river
// (swell turned down to a river chop, painted crest and trough strokes, foam round the hull and a wake), the kit's
// afternoon light (strong warm sun with a crisp shadow fitted to the frame, low blue fill, a Poly Haven CC0 HDRI for
// the environment light under the kit's painted sky with its clouds and sun halo), painted plank wood and iron on the
// Little Wren and her props, and the kit's ink line on every set piece.
// World metres, y up. The kit sea is fixed at y = 0, so the Little Wren's main deck stands at DECK_Y = 0.45 (her
// freeboard). The boat points to +z: foredeck z 0..6, the boiler front at z = 2.2, the cabin z -3.5 .. -13.
// Our trees, banks, brick and grass are painted in the kit's manner (kitpaint.ts).
import * as THREE from "three";
import { Sea, type Wave, type SeaColors } from "./kit/sea";
import { palette, mountLight, paintedSky, setSky, type Light } from "./kit/light";
import { inkOutline, INK } from "./kit/ink";
import { box, cyl, mesh, rng } from "../barings/real";
import { boiler, coalPile, shovel, crate, barrel, img, lathe, decal } from "./items";
import { K, paintedGrass } from "./kitpaint";
import { flatPaint } from "./kit/painted_wood";

export const DECK_Y = 0.45;
export const MARK = { eng: [-0.8, 0, 3.0] as [number, number, number], boilerFront: 2.2 };

/** the afternoon preset (the kit example's, with a river's water and our sun from the right-front) */
export const AFTERNOON = {
  hdr: "sky/kloppenheim_06_puresky_2k.hdr",
  sun: [0.62, 0.55, 0.56] as [number, number, number], strength: 3.5, fill: 1.45, warm: "#fff0d6", soft: 1.6,
  env: 0.3, fog: [160, 1500] as [number, number], fogColor: "#cfe3f2", skyCol: "#dbe6fa", groundCol: "#f3dcbc",
  painted: { top: "#3a8ee4", hor: "#ffe4c2", halo: 0.9 },
  water: { near: "#178a9e", far: "#36aab6", crest: "#66d6cc", sky: "#3aa4e4", horizon: "#a6e6ea", foam: "#ffffff", stroke: 1, sunGlint: 0.7, fog: "#c4e6ee", fogD: [240, 1600], warm: 0.12 } as SeaColors,
};
/** a river chop instead of the sea's groundswell */
const RIVER: Wave[] = [{ ang: 1.45, len: 9, amp: 0.085, phase: 0 }, { ang: -0.9, len: 5.6, amp: 0.06, phase: 1.7 }, { ang: 0.35, len: 3.7, amp: 0.04, phase: 4.1 }, { ang: 2.3, len: 2.4, amp: 0.022, phase: 2.4 }];

/** the kit's sky shader edits from the example's lights.ts (a three-step gradient, pink-gold clouds, a tighter halo) */
function patchSky(pm: THREE.ShaderMaterial) {
  pm.transparent = true;
  pm.fragmentShader = pm.fragmentShader.replace("gl_FragColor = vec4(c, 1.0); }", "gl_FragColor = vec4(c, uPaint); }")
    .replace("vec3 c = mix(uH, uA, pow(h, 0.45));", "vec3 cr = mix(vec3(1.0, 0.95, 0.84), uH * 1.1, uNight), az = mix(vec3(0.50, 0.77, 0.99), mix(uH, uA, 0.5), uNight); vec3 c = h < 0.03 ? mix(uH, cr, h / 0.03) : (h < 0.13 ? mix(cr, az, smoothstep(0.03, 0.13, h)) : mix(az, uA, pow((h - 0.13) / 0.87, 0.75)));")
    .replace("vec3(0.62, 0.68, 0.82)", "vec3(0.98, 0.82, 0.72)").replace("vec3(1.05, 1.02, 0.98)", "vec3(1.0, 0.99, 0.96)").replace("uniform float uK;", "uniform float uK; uniform float uPaint; uniform float uNight;")
    .replace("c = mix(c, cloud, m * 0.9);", "c = mix(c, mix(cloud, uA * 2.2 + 0.02, uNight), m * 0.9 * (1.0 - 0.45 * uNight));")
    .replace("vec3(1.0, 0.85, 0.6) * (0.45 * pow(s, 6.0) + 0.9 * pow(s, 48.0))", "vec3(1.0, 0.72, 0.42) * (0.2 * pow(s, 12.0) + 0.55 * pow(s, 120.0))");
  pm.uniforms.uPaint = { value: 1 }; pm.uniforms.uNight = { value: 0 }; pm.needsUpdate = true;
}
/** foam without round holes (our no-dot-cluster rule): streaky painted foam in place of the kit's bubble cells */
function patchSea(sea: Sea) {
  const m = sea.mat;
  m.fragmentShader = m.fragmentShader
    .replace("float tex = smoothstep(0.15, 0.55, cel) * (0.55 + 0.45 * smoothstep(0.1, 0.4, cel2));", "float tex = 0.6 + 0.4 * smoothstep(0.32, 0.7, fbm(vec2(pw.x * 0.55, pw.y * 2.1) + uT * 0.05)); tex += 0.0 * (cel + cel2);")
    .replace("smoothstep(0.1, 0.5, cells(ql)) * (0.55 + 0.45 * smoothstep(0.08, 0.4, cells(ql * 2.6 + 5.0)))", "(0.6 + 0.4 * smoothstep(0.3, 0.7, fbm(ql * vec2(0.7, 1.6) + 5.0)))")
    .replace("c += uSunCol * uGlint * step(0.93, on) * pt * lane * 2.4;", "c += 0.0 * on * pt * lane;");
  m.needsUpdate = true;
}

function rail(G: THREE.Object3D, a: [number, number], b: [number, number], y = 0, h = 0.9, m: THREE.Material = K.white()) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
  const R = new THREE.Group(); R.position.set(a[0], y, a[1]); R.rotation.y = ry; G.add(R);
  box(R, 0.08, 0.07, L, m, 0, h, L / 2, 0.015);
  box(R, 0.05, 0.045, L, m, 0, h * 0.45, L / 2, 0.01);
  const n = Math.max(2, Math.round(L / 1.1));
  for (let i = 0; i <= n; i++) box(R, 0.075, h, 0.075, m, 0, 0, (L * i) / n, 0.015);
}
function windowRow(G: THREE.Object3D, x: number, y: number, z0: number, z1: number, face: 1 | -1, n: number, h = 0.9) {
  for (let i = 0; i < n; i++) {
    const z = z0 + ((i + 0.5) * (z1 - z0)) / n;
    box(G, 0.06, h, 0.56, K.glass(), x + face * 0.02, y, z, 0.01);
    box(G, 0.08, 0.09, 0.7, K.white(), x + face * 0.05, y + h, z, 0.015); box(G, 0.08, 0.09, 0.7, K.white(), x + face * 0.05, y - 0.09, z, 0.015);
    for (const s of [-1, 1]) box(G, 0.05, h, 0.24, K.green(), x + face * 0.06, y, z + s * 0.42, 0.012);
  }
}

/** the Little Wren, kit-painted: white plank hull with a red rub stripe, honey plank deck, the Geocist Heating Co.
 *  boiler outside on the foredeck, white clapboard cabin with green shutters, pilot house, twin stacks, stern wheel */
export function littleWren() {
  const B = new THREE.Group(); B.position.y = DECK_Y;
  const hw = 3.8, hull = new THREE.Shape();
  hull.moveTo(-hw, -15); hull.lineTo(hw, -15); hull.lineTo(hw, 4.5); hull.quadraticCurveTo(hw, 7.8, 0, 8.6); hull.quadraticCurveTo(-hw, 7.8, -hw, 4.5); hull.lineTo(-hw, -15);
  const hg = new THREE.ExtrudeGeometry(hull, { depth: 1.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 24 });
  hg.rotateX(Math.PI / 2); const hm = mesh(hg, [K.deck(), K.hullWhite()]); hm.position.y = -0.05; B.add(hm);
  const sg = new THREE.ExtrudeGeometry(hull, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 24 }); sg.rotateX(Math.PI / 2); sg.scale(1.014, 1, 1.007);
  const sm = mesh(sg, K.red()); sm.position.y = -0.16; B.add(sm);
  const wl = new THREE.ExtrudeGeometry(hull, { depth: 0.12, bevelEnabled: false, curveSegments: 24 }); wl.rotateX(Math.PI / 2); wl.scale(1.006, 1, 1.003);
  const wm = mesh(wl, flatPaint("#2f4a3c", 0.6)); wm.position.y = -DECK_Y + 0.12; B.add(wm);
  // the boiler outside on the foredeck, its coal, shovel, crates and a barrel
  const bo = boiler({ stack: 7.6 }); bo.position.set(0.5, 0, MARK.boilerFront); B.add(bo);
  const cp = coalPile(34, 9); cp.position.set(-2.0, 0, 1.6); B.add(cp);
  const sh = shovel(); sh.position.set(-1.75, 0.45, 1.75); sh.rotation.set(0.3, 0.4, -0.35); B.add(sh);
  const cr = crate(0.72); cr.position.set(2.45, 0, 3.6); cr.rotation.y = -0.35; B.add(cr);
  const cr2 = crate(0.6); cr2.position.set(2.6, 0.72, 3.55); cr2.rotation.y = -0.1; B.add(cr2);
  const br = barrel(); br.position.set(2.75, 0, 2.5); B.add(br);
  // bow rail, side rails, the jackstaff with a pennant
  const bowPts: [number, number][] = []; for (let k = 0; k <= 8; k++) { const t = k / 8, a = Math.PI * (1 - t); bowPts.push([Math.cos(a) * (hw - 0.15), 4.5 + Math.sin(a) * 3.85]); }
  for (let k = 0; k < 8; k++) rail(B, bowPts[k], bowPts[k + 1], 0, 0.8);
  rail(B, [-hw + 0.15, -3.0], [-hw + 0.15, 4.5], 0, 0.8); rail(B, [hw - 0.15, -3.0], [hw - 0.15, 4.5], 0, 0.8);
  cyl(B, 0.045, 0.03, 3.4, K.white(), 0, 0, 8.2, 10);
  const pen = new THREE.Shape(); pen.moveTo(0, 0); pen.lineTo(0.9, -0.18); pen.lineTo(0, -0.36);
  const pmat = flatPaint("#c8402e"); pmat.side = THREE.DoubleSide;
  const pm = mesh(new THREE.ShapeGeometry(pen), pmat); pm.position.set(0.03, 3.35, 8.2); pm.rotation.y = -0.4; B.add(pm);
  // the cabin: clapboard walls, green shutters, the boiler deck with its rail, the upper saloon, the pilot house
  const C = new THREE.Group(); C.position.set(0, 0, -3.5); B.add(C);
  box(C, 6.6, 2.5, 9.5, K.siding(), 0, 0, -4.75, 0.04);
  windowRow(C, 3.3, 0.9, -9.2, -0.6, 1, 6); windowRow(C, -3.3, 0.9, -9.2, -0.6, -1, 6);
  for (const x of [-1.4, 1.6]) { box(C, 1.0, 2.0, 0.08, K.oak("#7a4b2a"), x, 0, 0.02, 0.02); box(C, 1.16, 0.1, 0.1, K.white(), x, 2.0, 0.03, 0.015); }
  box(C, 7.6, 0.16, 11.6, K.white(), 0, 2.5, -4.6, 0.03);
  box(C, 7.7, 0.14, 0.14, K.red(), 0, 2.47, 1.2, 0.02);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) box(C, 0.15, 2.5, 0.15, K.white(), x, 0, 1.1, 0.02);
  rail(C, [-3.7, 1.15], [3.7, 1.15], 2.66, 0.85); rail(C, [-3.7, 1.15], [-3.7, -10.2], 2.66, 0.85); rail(C, [3.7, 1.15], [3.7, -10.2], 2.66, 0.85);
  box(C, 6.0, 2.1, 8.6, K.siding(), 0, 2.66, -5.2, 0.04);
  windowRow(C, 3.0, 3.35, -9.2, -1.2, 1, 7, 0.8); windowRow(C, -3.0, 3.35, -9.2, -1.2, -1, 7, 0.8);
  box(C, 6.8, 0.14, 9.4, K.white(), 0, 4.76, -5.0, 0.03); box(C, 6.9, 0.12, 0.12, K.red(), 0, 4.73, -0.3, 0.02);
  const PH = new THREE.Group(); PH.position.set(0, 4.9, -2.6); C.add(PH);
  box(PH, 2.4, 0.9, 2.4, K.siding(), 0, 0, 0, 0.03);
  box(PH, 2.3, 1.0, 2.3, K.glass(), 0, 0.9, 0, 0.02);
  for (const [x, z] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) box(PH, 0.13, 1.0, 0.13, K.white(), x, 0.9, z, 0.02);
  box(PH, 2.8, 0.14, 2.8, K.red(), 0, 1.9, 0, 0.03);
  lathe(PH, [[1.3, 0], [1.1, 0.3], [0.5, 0.52], [0, 0.56]], K.white(), 8, 0, 2.04, 0);
  decal(PH, img("name_wren.png"), 2.2, 0.32, 0, 0.45, 1.215);
  // the twin stack beside the boiler's own, with a brace
  const sz = MARK.boilerFront - 4.85;
  cyl(B, 0.34, 0.34, 7.6, K.stack(), -1.0, 1.92, sz, 32);
  lathe(B, [[0.34, 0], [0.5, 0.42], [0.5, 0.5], [0.44, 0.5], [0.3, 0.06], [0, 0.06]], K.stack(), 32, -1.0, 1.92 + 7.6, sz);
  const brace = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), K.ironDk()); brace.rotation.z = Math.PI / 2; brace.position.set(-0.25, 7.4, sz); B.add(brace);
  // the stern wheel: red buckets between white rims
  const W = new THREE.Group(); W.position.set(0, 1.0, -16.4); B.add(W);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; box(W, 6.4, 0.08, 0.5, K.red(), 0, Math.cos(a) * 1.6 - 0.04, Math.sin(a) * 1.6, 0.01).rotation.x = a; }
  for (const x of [-3.0, 3.0]) { const rim = mesh(new THREE.TorusGeometry(1.75, 0.07, 8, 40), K.white()); rim.rotation.y = Math.PI / 2; rim.position.x = x; W.add(rim); }
  cyl(W, 0.12, 0.12, 6.6, K.ironDk(), 0, -3.3, 0, 12).rotation.z = Math.PI / 2;
  B.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; });
  inkOutline(B, { width: 0.02, min: 3.2, max: 7 });
  return B;
}

/** a round cartoon tree: a trunk and three or four overlapping canopy balls in two greens */
function tree(T: THREE.Group, h: number, r: () => number, leaf: THREE.Material[], bark: THREE.Material) {
  cyl(T, 0.16 * h / 6, 0.24 * h / 6, h * 0.5, bark, 0, 0, 0, 8);
  const n = 3 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r(), d = i === 0 ? 0 : h * 0.16, s = h * (i === 0 ? 0.3 : 0.22 + r() * 0.05);
    const c = mesh(new THREE.IcosahedronGeometry(s, 2), leaf[Math.floor(r() * leaf.length)]); c.position.set(Math.cos(a) * d, h * (i === 0 ? 0.7 : 0.56 + r() * 0.12), Math.sin(a) * d); T.add(c);
  }
}

/** the river world: the banks (painted grass on top, a painted sandy slope into the water), reeds, round trees,
 *  far hills; the water itself is the kit Sea (mountRiver) */
export function banks(seed = 21) {
  const G = new THREE.Group(), r = rng(seed);
  const leaf = ["#3f8a3c", "#4f9c3f", "#5aa646", "#6aae48"].map((c) => flatPaint(c, 0.85)), bark = K.board("#7a5230");
  const reed = flatPaint("#7a9a3e", 0.8), reedTop = flatPaint("#7a4f2a", 0.8);
  const near = new THREE.Group(), far = new THREE.Group(); G.add(near, far);
  for (const side of [-1, 1]) {
    const x0 = side * 34;
    box(near, 60, 1.9, 1400, paintedGrass(side > 0 ? "#6cb24a" : "#74b84e", 6, side > 0 ? 2 : 3), x0 + side * 30, -1.0, -300, 0);
    const slope = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1400), K.bank()); slope.rotation.set(-Math.PI / 2, 0, 0); slope.rotateY(-side * 0.24); slope.position.set(x0 - side * 2.0, 0.42, -300); slope.receiveShadow = true; near.add(slope);
    for (let i = 0; i < 70; i++) { const z = -150 + r() * 300, x = x0 - side * (2.4 + r() * 0.9); for (let j = 0; j < 4; j++) { const h = 0.8 + r() * 0.7, rd = mesh(new THREE.CylinderGeometry(0.014, 0.022, h, 5), reed, false, false); rd.position.set(x + (r() - 0.5) * 0.4, 0.1 + h / 2, z + (r() - 0.5) * 0.4); rd.rotation.set((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3); far.add(rd); if (r() < 0.5) { const tp = mesh(new THREE.CapsuleGeometry(0.035, 0.14, 2, 6), reedTop, false, false); tp.position.set(rd.position.x, 0.1 + h, rd.position.z); far.add(tp); } } }
    for (let i = 0; i < 110; i++) {
      const z = -420 + i * 5.6 + (r() - 0.5) * 3, x = x0 + side * (3 + r() * 16), h = 5 + r() * 4;
      const T = new THREE.Group(); T.position.set(x, 0.9, z); near.add(T); tree(T, h, r, leaf, bark);
    }
    for (let i = 0; i < 9; i++) { const hm = mesh(new THREE.SphereGeometry(30 + r() * 25, 24, 12), flatPaint(["#7fae6a", "#8ab874", "#749f63"][i % 3], 1), false, true); hm.scale.y = 0.35; hm.position.set(side * (85 + r() * 40), -6, -240 + i * 60); far.add(hm); }
  }
  // the river bends away downstream: a wooded headland closes the view
  box(near, 160, 1.9, 40, paintedGrass("#6cb24a", 6, 4), 0, -1.0, -640, 0);
  for (let i = 0; i < 30; i++) { const T = new THREE.Group(); T.position.set(-75 + i * 5 + (r() - 0.5) * 2, 0.9, -628 - r() * 12); near.add(T); tree(T, 6 + r() * 4, r, leaf, bark); }
  G.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.receiveShadow = true; });
  inkOutline(near, { width: 0.06, min: 1.4, max: 4 });
  return G;
}

export type River = { light: Light; sea: Sea; skySun: THREE.Vector3; halo: THREE.Sprite; load: (base: string) => Promise<void>; update: (t: number, cam: THREE.PerspectiveCamera, skySun?: THREE.Vector3 | null) => void };

/** mounts the kit light, painted sky, HDRI environment and the river water in `scene` */
export function mountRiver(scene: THREE.Scene, gl: THREE.WebGLRenderer): River {
  const A = AFTERNOON;
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#1fb3bd", "#ffb050");
  const light = mountLight(scene, gl, P, { sun: A.sun, strength: A.strength, fill: A.fill, warm: A.warm, soft: A.soft, map: 4096, skyCol: A.skyCol, groundCol: A.groundCol });
  scene.fog = new THREE.Fog(new THREE.Color(A.fogColor), A.fog[0], A.fog[1]);
  INK.color.set("#24120a");
  const skySun = light.sunDir.clone();
  const PP = palette("#efe2c4", "#1fb3bd", "#ffb050"); PP.skyTop = new THREE.Color(A.painted.top); PP.horizon = new THREE.Color(A.painted.hor);
  const paint = paintedSky(scene, PP, skySun, { halo: A.painted.halo }); paint.renderOrder = -9; patchSky(paint.material as THREE.ShaderMaterial);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: A.warm, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true, opacity: 0.27 }));
  halo.renderOrder = -8; halo.frustumCulled = false; scene.add(halo);
  const sea = new Sea(scene, RIVER); patchSea(sea);
  sea.foam = [{ a: [0, -15.2], b: [0, 6.2], r: 3.75 }, { a: [30.6, -900], b: [30.6, 500], r: 0.15 }, { a: [-30.6, -900], b: [-30.6, 500], r: 0.15 }];
  sea.wakes = [{ c: [0, -3.2], dir: [0, 1], L: 23.6, B: 7.6, vel: 2.4 }];
  sea.drift = (t) => [0, 0.9 * t];
  return {
    light, sea, skySun, halo,
    load: async (base) => { await setSky(scene, gl, base + A.hdr, light.sunDir, { env: A.env, bg: 1, blur: 0 }); },
    update: (t, cam, ss) => {
      skySun.copy(ss ?? light.sunDir);
      light.fit(cam, 30, 14); scene.userData.camera = cam;
      halo.position.copy(cam.position).addScaledVector(skySun, 700); halo.scale.setScalar(700 * 0.22);
      paint.position.copy(cam.position);
      sea.update(t, cam, { ...A.water, sun: light.sunDir, sunCol: light.sun.color });
    },
  };
}

const haloTex = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.1, "rgba(255,255,255,0.62)"); gr.addColorStop(0.3, "rgba(255,255,255,0.26)"); gr.addColorStop(0.6, "rgba(255,255,255,0.08)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
