// The steamboat short's world in three.js, Rick's 3D look: the Little Wren (our hero's boat) on a wide brown-green
// river in bright day, her Geocist Heating Co. boiler standing OUTSIDE on the open foredeck under the sky, the white
// two-deck cabin and pilot house behind it, wooded banks with round cartoon trees, thick flat clouds.
// World metres, y up, water at y = -0.45, the main deck at y = 0. The boat points to +z (the bow, toward the usual
// camera): foredeck z 0..6, the boiler's front head at z = 2.2 (drum back to z = -2.4), the cabin z -3.5 .. -13.
// Marks: the engineer stands at (-1.1, 0, 3.4) beside the firebox; the coal pile (-2.0, 0, 1.6); the crate (2.3, 0, 3.6).
import * as THREE from "three";
import { pbr, box, cyl, mesh, rng, canvasTex } from "../barings/real";
import { boiler, coalPile, shovel, crate, barrel, img, lathe, decal, P } from "./items";
import { cloud } from "../yahoo/town";
import { plankMat, grassTex, mudTex, water, foamTex, foamMat, foamStrip, pbrTex } from "./outdoor";

export const MARK = { eng: [-0.8, 0, 3.0] as [number, number, number], boilerFront: 2.2 };

function deckPlanks(G: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, seed = 3) {
  const r = rng(seed);
  for (let x = x0; x < x1 - 0.01; x += 0.2) {
    let z = z0;
    while (z < z1 - 0.01) { const L = Math.min(z1 - z, 2.2 + r() * 2.4); box(G, 0.188, 0.06, L - 0.012, plankMat(Math.floor(r() * 5)), x + 0.1, -0.06, z + L / 2, 0.008); z += L; }
  }
}
function rail(G: THREE.Object3D, a: [number, number], b: [number, number], y = 0, h = 0.9, m = P.white()) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
  const R = new THREE.Group(); R.position.set(a[0], y, a[1]); R.rotation.y = ry; G.add(R);
  box(R, 0.07, 0.06, L, m, 0, h, L / 2, 0.012);
  box(R, 0.05, 0.04, L, m, 0, h * 0.45, L / 2, 0.01);
  const n = Math.max(2, Math.round(L / 1.1));
  for (let i = 0; i <= n; i++) box(R, 0.07, h, 0.07, m, 0, 0, (L * i) / n, 0.012);
}
function windowRow(G: THREE.Object3D, x: number, y: number, z0: number, z1: number, face: 1 | -1, n: number, h = 0.9) {
  const glass = pbr("#4c88b8", { rough: 0.15, metal: 0.1 }), frame = P.white(), shut = pbr("#2f7a4f", { rough: 0.55 });
  for (let i = 0; i < n; i++) {
    const z = z0 + ((i + 0.5) * (z1 - z0)) / n;
    box(G, 0.06, h, 0.56, glass, x + face * 0.02, y, z, 0.01);
    box(G, 0.07, 0.08, 0.66, frame, x + face * 0.04, y + h, z, 0.01); box(G, 0.07, 0.08, 0.66, frame, x + face * 0.04, y - 0.08, z, 0.01);
    for (const s of [-1, 1]) box(G, 0.05, h, 0.24, shut, x + face * 0.05, y, z + s * 0.42, 0.01);
  }
}

/** the Little Wren: hull, foredeck, the outside boiler, the cabin and pilot house, rails and deck props */
export function littleWren() {
  const B = new THREE.Group();
  // hull: white sides with a red rub stripe, a rounded bow
  const hull = new THREE.Shape(); const hw = 3.8;
  hull.moveTo(-hw, -15); hull.lineTo(hw, -15); hull.lineTo(hw, 4.5); hull.quadraticCurveTo(hw, 7.8, 0, 8.6); hull.quadraticCurveTo(-hw, 7.8, -hw, 4.5); hull.lineTo(-hw, -15);
  const hg = new THREE.ExtrudeGeometry(hull, { depth: 1.1, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 16 });
  hg.rotateX(Math.PI / 2); const hm = mesh(hg, P.white()); hm.position.y = -0.16; B.add(hm);
  const base = mesh(new THREE.ShapeGeometry(hull, 16).rotateX(Math.PI / 2), pbr("#8a5e36", { rough: 0.8 }), false, true); base.position.y = -0.07; B.add(base);
  const sg = new THREE.ExtrudeGeometry(hull, { depth: 0.16, bevelEnabled: false, curveSegments: 16 }); sg.rotateX(Math.PI / 2); sg.scale(1.012, 1, 1.006);
  const sm = mesh(sg, P.red()); sm.position.y = -0.2; B.add(sm);
  // white water round the hull at the waterline, and the wake spreading behind the paddle wheel
  const ring: THREE.Vector3[] = []; for (const p of hull.getSpacedPoints(90)) ring.push(new THREE.Vector3(p.x * 1.04, -0.43, p.y * 1.015));
  B.add(foamStrip(ring, 0.5, foamMat(foamTex(3, 160), 1, 0.9)));
  for (const sx of [-1, 1]) { const w: THREE.Vector3[] = []; for (let k = 0; k <= 20; k++) { const t = k / 20; w.push(new THREE.Vector3(sx * (3.4 + t * 9), -0.43, -17 - t * 40)); } B.add(foamStrip(w, 0.9 + 0.2, foamMat(foamTex(5 + sx, 120), 1, 0.8))); }
  const churn: THREE.Vector3[] = []; for (let k = 0; k <= 12; k++) churn.push(new THREE.Vector3(0, -0.43, -16.2 - k * 1.6));
  B.add(foamStrip(churn, 6.0, foamMat(foamTex(8, 260), 1, 0.85)));
  // the deck: planks clipped to the hull outline (straight part + the bow in steps)
  deckPlanks(B, -hw + 0.1, hw - 0.1, -15, 4.5);
  for (let k = 0; k < 7; k++) { const z = 4.5 + k * 0.55, w = hw * Math.sqrt(Math.max(0, 1 - ((z - 4.5) / 4.0) ** 2)) - 0.1; if (w > 0.4) deckPlanks(B, -w, w, z, z + 0.55, 30 + k); }
  // the boiler, outside on the foredeck, and its coal
  const bo = boiler({ stack: 7.6 }); bo.position.set(0.5, 0, MARK.boilerFront); B.add(bo);
  const cp = coalPile(34, 9); cp.position.set(-2.0, 0, 1.6); B.add(cp);
  const sh = shovel(); sh.position.set(-1.75, 0.45, 1.75); sh.rotation.set(0.3, 0.4, -0.35); B.add(sh);
  const cr = crate(0.72); cr.position.set(2.45, 0, 3.6); cr.rotation.y = -0.35; B.add(cr);
  const cr2 = crate(0.6); cr2.position.set(2.6, 0.72, 3.55); cr2.rotation.y = -0.1; B.add(cr2);
  const br = barrel(); br.position.set(2.75, 0, 2.5); B.add(br);
  // bow rail and the jackstaff with a pennant
  const bowPts: [number, number][] = []; for (let k = 0; k <= 8; k++) { const t = k / 8, a = Math.PI * (1 - t); bowPts.push([Math.cos(a) * (hw - 0.15), 4.5 + Math.sin(a) * 3.85]); }
  for (let k = 0; k < 8; k++) rail(B, bowPts[k], bowPts[k + 1], 0, 0.8);
  rail(B, [-hw + 0.15, -3.0], [-hw + 0.15, 4.5], 0, 0.8); rail(B, [hw - 0.15, -3.0], [hw - 0.15, 4.5], 0, 0.8);
  cyl(B, 0.04, 0.03, 3.4, P.white(), 0, 0, 8.2, 10);
  const pen = new THREE.Shape(); pen.moveTo(0, 0); pen.lineTo(0.9, -0.18); pen.lineTo(0, -0.36);
  const pm = mesh(new THREE.ShapeGeometry(pen), pbr("#c63b2f", { side: THREE.DoubleSide })); pm.position.set(0.03, 3.35, 8.2); pm.rotation.y = -0.4; B.add(pm);
  // the cabin (main deck): white walls with green-shuttered windows, the boiler deck above with its rail, the texas
  // and the pilot house on top with the name board
  const C = new THREE.Group(); C.position.set(0, 0, -3.5); B.add(C);
  box(C, 6.6, 2.5, 9.5, P.white(), 0, 0, -4.75, 0.04);
  windowRow(C, 3.3, 0.9, -9.2, -0.6, 1, 6); windowRow(C, -3.3, 0.9, -9.2, -0.6, -1, 6);
  box(C, 1.0, 2.0, 0.08, pbr("#7a4b2a", { rough: 0.6 }), -1.4, 0, 0.02, 0.02); box(C, 1.0, 2.0, 0.08, pbr("#7a4b2a", { rough: 0.6 }), 1.6, 0, 0.02, 0.02);
  box(C, 7.6, 0.16, 11.6, P.white(), 0, 2.5, -4.6, 0.03);                                   // the boiler deck floor (roof of the cabin)
  box(C, 7.7, 0.12, 0.12, P.red(), 0, 2.48, 1.2, 0.02);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) box(C, 0.14, 2.5, 0.14, P.white(), x, 0, 1.1, 0.02);  // posts at the cabin front
  rail(C, [-3.7, 1.15], [3.7, 1.15], 2.66, 0.85); rail(C, [-3.7, 1.15], [-3.7, -10.2], 2.66, 0.85); rail(C, [3.7, 1.15], [3.7, -10.2], 2.66, 0.85);
  box(C, 6.0, 2.1, 8.6, P.white(), 0, 2.66, -5.2, 0.04);                                     // upper saloon
  windowRow(C, 3.0, 3.35, -9.2, -1.2, 1, 7, 0.8); windowRow(C, -3.0, 3.35, -9.2, -1.2, -1, 7, 0.8);
  box(C, 6.8, 0.14, 9.4, P.white(), 0, 4.76, -5.0, 0.03); box(C, 6.9, 0.1, 0.1, P.red(), 0, 4.74, -0.3, 0.02);
  // pilot house: glass all round, a little dome roof, the name board on its front
  const PH = new THREE.Group(); PH.position.set(0, 4.9, -2.6); C.add(PH);
  box(PH, 2.4, 0.9, 2.4, P.white(), 0, 0, 0, 0.03);
  box(PH, 2.3, 1.0, 2.3, pbr("#5d9ccc", { rough: 0.1, metal: 0.1 }), 0, 0.9, 0, 0.02);
  for (const [x, z] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) box(PH, 0.12, 1.0, 0.12, P.white(), x, 0.9, z, 0.02);
  box(PH, 2.8, 0.14, 2.8, P.red(), 0, 1.9, 0, 0.03);
  lathe(PH, [[1.3, 0], [1.1, 0.3], [0.5, 0.52], [0, 0.56]], P.white(), 8, 0, 2.04, 0);
  decal(PH, img("name_wren.png"), 2.2, 0.32, 0, 0.45, 1.215);
  // her two stacks rise from the boiler (one, built with it) plus a twin beside it, with a brace between
  const tw = cyl(B, 0.34, 0.34, 7.6, pbr("#1f2128", { rough: 0.5 }), -1.0, 1.92, MARK.boilerFront - 4.85, 32);
  lathe(B, [[0.34, 0], [0.5, 0.42], [0.5, 0.5], [0.44, 0.5], [0.3, 0.06], [0, 0.06]], pbr("#1f2128", { rough: 0.5 }), 32, -1.0, 1.92 + 7.6, MARK.boilerFront - 4.85);
  const brace = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), P.ironDk()); brace.rotation.z = Math.PI / 2; brace.position.set(-0.25, 7.4, MARK.boilerFront - 4.85); B.add(brace);
  void tw;
  // the paddle wheel at the stern (a sternwheeler): the wheel housing peeks out behind the cabin
  const W = new THREE.Group(); W.position.set(0, 1.3, -16.4); B.add(W);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; box(W, 6.4, 0.08, 0.5, pbr("#b3322a", { rough: 0.6 }), 0, Math.cos(a) * 1.6 - 0.04, Math.sin(a) * 1.6, 0.01).rotation.x = a; }
  for (const x of [-3.0, 3.0]) { const rim = mesh(new THREE.TorusGeometry(1.75, 0.06, 8, 40), P.white()); rim.rotation.y = Math.PI / 2; rim.position.x = x; W.add(rim); }
  return B;
}

/** the river, both wooded banks, distant hills and clouds; the boat sits at the origin heading +z */
export function riverWorld(seed = 21) {
  const G = new THREE.Group(), r = rng(seed);
  const wt = water(1600); wt.position.y = -0.45; G.add(wt);
  // the river bends away in the far distance: a wooded headland closes the view downstream
  const head = pbrTex(grassTex(), 40, 6, { rough: 0.92, nScale: 0.8 });
  box(G, 160, 1.2, 40, head, 0, -0.5, -640, 0);
  for (let i = 0; i < 40; i++) { const x = -75 + i * 3.8 + (r() - 0.5) * 2, h = 5 + r() * 4, c = mesh(new THREE.IcosahedronGeometry(h * 0.4, 1), pbr(["#3f8a3c", "#4f9c3f", "#3a7c41"][i % 3], { rough: 0.85 })); c.position.set(x, 0.7 + h * 0.5, -628 - r() * 12); G.add(c); }
  const grass = pbrTex(grassTex(), 30, 300, { rough: 0.92, nScale: 0.8 }), grass2 = pbrTex(grassTex(), 30, 300, { rough: 0.92, nScale: 0.8, tint: "#e8f2d8" });
  const mud = pbrTex(mudTex(), 2, 150, { rough: 0.8, nScale: 1 });
  const leaf = ["#3f8a3c", "#4f9c3f", "#3a7c41", "#5aa646", "#6aae48"].map((c) => pbr(c, { rough: 0.85 })), bark = pbr("#6b4a32", { rough: 0.85 });
  const reed = pbr("#7a9a3e", { rough: 0.8 }), reedTop = pbr("#7a4f2a", { rough: 0.8 });
  const shoreFoam = foamMat(foamTex(21, 120), 1, 0.75);
  for (const side of [-1, 1]) {
    const x0 = side * 34;
    box(G, 60, 0.9, 1400, side > 0 ? grass : grass2, x0 + side * 30, -0.5, -300, 0);
    const slope = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1400), mud); slope.rotation.set(-Math.PI / 2, 0, 0); slope.rotateY(-side * 0.26); slope.position.set(x0 - side * 1.7, -0.08, -300); slope.receiveShadow = true; G.add(slope);
    const sl: THREE.Vector3[] = []; for (let k = 0; k <= 60; k++) sl.push(new THREE.Vector3(x0 - side * (3.45 + Math.sin(k * 0.7) * 0.15), -0.43, -300 + k * 10));
    G.add(foamStrip(sl, 0.7, shoreFoam));
    for (let i = 0; i < 90; i++) { const z = -150 + r() * 300, x = x0 - side * (2.6 + r() * 0.9); for (let j = 0; j < 4; j++) { const h = 0.8 + r() * 0.7, rd = mesh(new THREE.CylinderGeometry(0.012, 0.02, h, 5), reed, false, false); rd.position.set(x + (r() - 0.5) * 0.4, -0.3 + h / 2, z + (r() - 0.5) * 0.4); rd.rotation.set((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3); G.add(rd); if (r() < 0.5) { const tp = mesh(new THREE.CapsuleGeometry(0.03, 0.14, 2, 6), reedTop, false, false); tp.position.set(rd.position.x, -0.3 + h, rd.position.z); G.add(tp); } } }
    for (let i = 0; i < 110; i++) {
      const z = -420 + i * 5.6 + (r() - 0.5) * 3, x = x0 + side * (3 + r() * 16), h = 4 + r() * 4;
      const T = new THREE.Group(); T.position.set(x, 0.4, z); G.add(T);
      cyl(T, 0.18, 0.24, h * 0.45, bark, 0, 0, 0, 8);
      const k = r() < 0.6;
      if (k) { const c = mesh(new THREE.IcosahedronGeometry(h * 0.32, 1), leaf[Math.floor(r() * leaf.length)]); c.position.y = h * 0.62; c.scale.set(1, 1.1, 1); T.add(c); const c2 = mesh(new THREE.IcosahedronGeometry(h * 0.22, 1), leaf[Math.floor(r() * leaf.length)]); c2.position.set(h * 0.2, h * 0.48, h * 0.05); T.add(c2); }
      else { const c = mesh(new THREE.ConeGeometry(h * 0.28, h * 0.85, 8), leaf[2]); c.position.y = h * 0.72; T.add(c); }
    }
    // distant hills
    for (let i = 0; i < 9; i++) { const hm = mesh(new THREE.SphereGeometry(30 + r() * 25, 16, 10), pbr(["#7fae6a", "#8ab874", "#749f63"][i % 3], { rough: 1 }), false, true); hm.scale.y = 0.35; hm.position.set(side * (85 + r() * 40), -6, -240 + i * 60); G.add(hm); }
  }
  for (let i = 0; i < 9; i++) { const c = cloud(100 + i, 18 + r() * 16); c.position.set((r() - 0.5) * 260, 40 + r() * 35, -150 - r() * 200); c.lookAt(0, c.position.y, 0); G.add(c); }
  return G;
}

/** a card shadow (Rick's hard blue-violet figure silhouette) on the deck: the card's alpha thrown from the feet along
 *  the sun's ground direction, about one body long */
export function cardShadow(tex: THREE.Texture, W: number, H: number, feetY: number, axis: THREE.Vector3, at: THREE.Vector3, sunDir: THREE.Vector3, k = 0.45) {
  const g = new THREE.Vector3(-sunDir.x, 0, -sunDir.z).normalize(), Ls = 1 / Math.tan((50 * Math.PI) / 180);
  const x0 = -W / 2, x1 = W / 2, z0 = -feetY, z1 = H - feetY;
  const P4 = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([u, v]) => at.clone().addScaledVector(axis, u).addScaledVector(g, Math.max(v, 0) * Ls).setY(at.y + 0.006));
  const geo = new THREE.BufferGeometry().setFromPoints([P4[0], P4[1], P4[2], P4[0], P4[2], P4[3]]);
  geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, k: { value: k }, col: { value: new THREE.Color("#241a4a") } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D map; uniform float k; uniform vec3 col; varying vec2 vUv; void main(){ float a = texture2D(map, vUv).a; if (a < 0.4) discard; gl_FragColor = vec4(col, k); }",
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const o = new THREE.Mesh(geo, m); o.renderOrder = 2; return o;
}
export { canvasTex };
