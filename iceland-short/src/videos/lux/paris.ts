// The Paris night set: a boulevard of Haussmann buildings with brand storefronts, lamp posts, plane trees, flags,
// the Eiffel Tower and the Arc de Triomphe in the distance, a cobbled plaza with the throne of trunks and gold.
import * as THREE from "three";
import { smat } from "./stick";
import { BRANDS, brandSign, facadeTex, roofTex, cobbleTex, plate, rnd } from "./tex";

const M = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; };
const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const glowM = (c: string, k = 1.4) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
const soft = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const g = cv.getContext("2d")!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,0.5)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
export const halo = (p: THREE.Object3D, c: string, s: number, x: number, y: number, z: number, o = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(s); sp.position.set(x, y, z); p.add(sp); return sp; };

/** one Haussmann building with a brand shop on the ground floor; front face at z = 0 (local), facing +z */
export const haussmann = (p: THREE.Object3D, x: number, z: number, brand: string, w = 4.4, ry = 0) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  const D = 6, br = BRANDS[brand];
  const fm = new THREE.MeshStandardMaterial({ map: facadeTex(0.5, brand), roughness: 0.9 });
  const upper = M(B(w, 4.8, D), [smat("#c9bb9e", 0.9), smat("#c9bb9e", 0.9), smat("#c9bb9e", 0.9), smat("#c9bb9e", 0.9), fm, smat("#c9bb9e", 0.9)] as unknown as THREE.Material, g, 0, 2.9 + 2.4, -D / 2);
  void upper;
  // cornices
  M(B(w + 0.2, 0.16, 0.3), smat("#e0d4bc", 0.8), g, 0, 2.95, 0.05); M(B(w + 0.25, 0.22, 0.4), smat("#e0d4bc", 0.8), g, 0, 7.7, 0.1);
  // zinc mansard roof + dormers + chimneys
  const roof = M(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.6, metalness: 0.3, color: "#8a94a4" }), g, 0, 8.6, -D / 2);
  roof.scale.set(w * 0.74, 1.8, D * 0.74);
  for (let k = 0; k < 3; k++) { const d = M(B(0.5, 0.7, 0.5), smat("#d9ccb2", 0.8), g, -w / 3 + k * (w / 3), 8.3, -0.6); void d; M(B(0.34, 0.44, 0.02), glowM(rnd() < 0.5 ? "#ffd58a" : "#2a3048", 1), g, -w / 3 + k * (w / 3), 8.28, -0.34, false); }
  M(B(0.4, 1.0, 0.4), smat("#b8a888", 0.9), g, w / 2 - 0.5, 9.4, -D / 2); M(B(0.4, 1.0, 0.4), smat("#b8a888", 0.9), g, -w / 2 + 0.5, 9.4, -D / 2 - 1);
  // ground floor shop: brand facade, glowing window, sign, awning
  M(B(w, 2.9, D), smat(br.face, 0.6), g, 0, 1.45, -D / 2 - 0.02);
  const win = M(B(w - 1.2, 1.8, 0.05), glowM("#ffd9a0", 0.85), g, 0, 1.1, 0.0, false);
  for (let k = -1; k <= 1; k += 2) M(B(0.08, 1.9, 0.08), smat("#c9a24a", 0.3, 0.8), g, k * (w - 1.2) / 2, 1.1, 0.04);
  // goods in the window: bags + bottles silhouettes
  for (let k = 0; k < 3; k++) { const bx = -0.9 + k * 0.9; M(B(0.4, 0.3, 0.16), smat(["#6a3a22", "#1a1a1c", "#c9a24a"][k], 0.5), g, bx, 0.55, 0.12); M(new THREE.TorusGeometry(0.12, 0.02, 6, 16, Math.PI), smat("#2a1a10", 0.5), g, bx, 0.7, 0.12); M(B(0.5, 0.06, 0.3), smat("#f2efe6", 0.6), g, bx, 0.37, 0.12); }
  const sm = new THREE.MeshBasicMaterial({ map: brandSign(brand), color: new THREE.Color(1, 1, 1) });
  const sign = M(B(w - 0.4, 0.62, 0.08), [smat(br.face), smat(br.face), smat(br.face), smat(br.face), sm, smat(br.face)] as unknown as THREE.Material, g, 0, 2.45, 0.08, false);
  if (br.awning) { const aw = M(B(w - 0.6, 0.06, 0.9), smat(br.awning, 0.7), g, 0, 2.08, 0.42); aw.rotation.x = 0.28; }
  M(B(0.9, 1.7, 0.05), smat("#1a1a1e", 0.4), g, w / 2 - 0.55, 0.85, 0.01); // door
  return { g, sign: sm, win };
};

export const eiffel = (p: THREE.Object3D, x: number, z: number, s = 1) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  const im = smat("#6a4a3a", 0.7, 0.3);
  const leg = (a: number) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.6, 22, 4, 1, true), im); l.position.set(Math.cos(a) * 5, 10, Math.sin(a) * 5); l.lookAt(0, 30, 0); l.rotateX(Math.PI / 2); g.add(l); };
  for (let k = 0; k < 4; k++) leg((k / 4) * Math.PI * 2 + Math.PI / 4);
  M(B(9, 0.8, 9), im, g, 0, 16, 0); M(new THREE.CylinderGeometry(1.2, 3.4, 20, 4, 1), im, g, 0, 26, 0).rotation.y = Math.PI / 4;
  M(B(4.4, 0.6, 4.4), im, g, 0, 36, 0); M(new THREE.CylinderGeometry(0.2, 1.3, 18, 4, 1), im, g, 0, 45, 0).rotation.y = Math.PI / 4;
  M(new THREE.CylinderGeometry(0.05, 0.12, 4, 6), im, g, 0, 56, 0);
  // the arch between the legs
  const arch = M(new THREE.TorusGeometry(5.6, 0.35, 6, 24, Math.PI), im, g, 0, 8, 0); arch.scale.set(1, 0.8, 1);
  // golden night lights + sparkles
  const lights: THREE.Sprite[] = [];
  for (let i = 0; i < 140; i++) { const h = rnd() * 54, r = h < 16 ? 5.6 - h * 0.18 : h < 36 ? 2.8 - (h - 16) * 0.09 : 1.1 - (h - 36) * 0.05, a = rnd() * Math.PI * 2; lights.push(halo(g, i % 9 ? "#ffb54a" : "#ffffff", i % 9 ? 1.4 : 2.2, Math.cos(a) * r, h + 1, Math.sin(a) * r, 0.75)); }
  halo(g, "#ffcf7a", 7, 0, 57, 0, 0.8);
  return { g, lights };
};

export const arc = (p: THREE.Object3D, x: number, z: number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const st = smat("#d8ccb0", 0.9);
  for (const s of [-1, 1]) M(B(5, 14, 5), st, g, s * 5.5, 7, 0);
  M(B(16, 6, 5.2), st, g, 0, 17, 0); M(B(16.4, 0.6, 5.6), smat("#e8dcc4", 0.9), g, 0, 20.3, 0);
  M(new THREE.CylinderGeometry(3, 3, 5.1, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), st, g, 0, 14, 0);
  halo(g, "#ffcf8a", 22, 0, 10, 3, 0.35);
  return g;
};

const lampPost = (p: THREE.Object3D, x: number, z: number) => {
  const pm = smat("#1c2420", 0.5, 0.4);
  M(new THREE.CylinderGeometry(0.06, 0.12, 3.6, 10), pm, p, x, 1.8, z); M(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 10), pm, p, x, 0.15, z);
  M(new THREE.CylinderGeometry(0.22, 0.12, 0.5, 6), glowM("#ffd48a", 1.6), p, x, 3.75, z, false); M(new THREE.ConeGeometry(0.3, 0.25, 6), pm, p, x, 4.12, z);
  halo(p, "#ffc46a", 2.6, x, 3.75, z, 0.9);
};
const tree = (p: THREE.Object3D, x: number, z: number, s = 1) => {
  M(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 2.6 * s, 8), smat("#6a5a48", 0.9), p, x, 1.3 * s, z);
  for (let k = 0; k < 4; k++) M(new THREE.IcosahedronGeometry((0.9 + rnd() * 0.4) * s, 1), smat(k % 2 ? "#3a5a38" : "#2e4a30", 0.9), p, x + (rnd() - 0.5) * 1.2 * s, (3 + rnd() * 0.9) * s, z + (rnd() - 0.5) * 1.2 * s);
};
const flagTex = () => { const cv = document.createElement("canvas"); cv.width = 300; cv.height = 200; const g = cv.getContext("2d")!; ["#002395", "#ffffff", "#ed2939"].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 100, 0, 100, 200); }); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
export const frFlag = (p: THREE.Object3D, x: number, z: number, h = 5) => {
  M(new THREE.CylinderGeometry(0.04, 0.05, h, 8), smat("#d8d8dc", 0.3, 0.7), p, x, h / 2, z);
  const f = M(new THREE.PlaneGeometry(1.5, 1, 12, 1), new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.8 }), p, x + 0.76, h - 0.55, z); return f;
};

export const BRAND_ROW = ["lv", "dior", "tiffany", "sephora", "moet", "hennessy", "bulgari", "fendi"];
export type Paris = { g: THREE.Group; shops: ReturnType<typeof haussmann>[]; flags: THREE.Mesh[]; eiffel: ReturnType<typeof eiffel>; coins: THREE.InstancedMesh };

export const buildParis = (root: THREE.Object3D): Paris => {
  const g = new THREE.Group(); root.add(g);
  g.add(new THREE.HemisphereLight("#8fa2ff", "#3a2a40", 0.7));
  const moon = new THREE.DirectionalLight("#cfd8ff", 1.1); moon.position.set(-20, 30, 15); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 80 }); moon.shadow.bias = -0.0005; g.add(moon);
  const warm = new THREE.PointLight("#ffbf66", 30, 14, 1.6); warm.position.set(0, 4.5, 6.5); g.add(warm);
  const shopLight = new THREE.PointLight("#ffd08a", 10, 12, 1.8); shopLight.position.set(0, 2.5, -4); g.add(shopLight);
  // ground: plaza cobbles + pavement strip + road
  M(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cobbleTex("plaza", "#8a8090", 30), roughness: 0.85 }), g, 0, 0, 0, false);
  M(B(44, 0.12, 2.4), smat("#b0a8a0", 0.9), g, 0, 0.06, -7.2);
  // the boulevard of brands (z = -8.4), plus more buildings at the sides
  const shops = BRAND_ROW.map((k, i) => haussmann(g, -15.75 + i * 4.5, -8.4, k));
  haussmann(g, -20.3, -8.4, "givenchy"); haussmann(g, 20.25, -8.4, "hermes");
  haussmann(g, -22.5, 0, "gucci", 4.4, Math.PI / 2); haussmann(g, 22.5, 0, "givenchy", 4.4, -Math.PI / 2);
  for (let i = 0; i < 10; i++) { lampPost(g, -18 + i * 4, -5.8); if (i % 3 === 0) tree(g, -18 + i * 4.2, -5.0, 0.8); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) lampPost(g, s * 6, 2 + k * 4);
  const flags = [frFlag(g, -4.5, -4.6), frFlag(g, 4.5, -4.6)];
  const e = eiffel(g, 9, -95, 1.4); arc(g, -30, -70);
  // distant skyline blocks
  for (let i = 0; i < 26; i++) { const h = 6 + rnd() * 8, x = -60 + i * 5; M(B(4.6, h, 5), smat("#3a4058", 0.9), g, x, h / 2, -40 - rnd() * 6, false); for (let r = 0; r < 4; r++) if (rnd() < 0.6) M(B(0.5, 0.6, 0.05), glowM("#ffcf7a", 1), g, x - 1.5 + rnd() * 3, 1 + rnd() * (h - 2), -37.4 - 0, false); }
  // sky dome + moon
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: (() => { const cv = document.createElement("canvas"); cv.width = 16; cv.height = 256; const q = cv.getContext("2d")!; const gr = q.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#0a0e28"); gr.addColorStop(0.45, "#1c2452"); gr.addColorStop(0.55, "#3a3a66"); gr.addColorStop(1, "#141830"); q.fillStyle = gr; q.fillRect(0, 0, 16, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })(), fog: false })); g.add(sky);
  for (let i = 0; i < 260; i++) { const a = rnd() * Math.PI * 2, el = 0.15 + rnd() * 1.2; halo(g, "#ffffff", 0.8 + rnd() * 0.8, Math.cos(a) * 180 * Math.cos(el), 180 * Math.sin(el), Math.sin(a) * 180 * Math.cos(el), 0.8); }
  M(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: "#f4f0e0", fog: false }), g, -40, 70, -150, false); halo(g, "#dfe6ff", 40, -40, 70, -148, 0.4);
  // the throne of trunks at (0,0,4) facing +z
  const T = new THREE.Group(); T.position.set(0, 0, 4); g.add(T);
  const trunk = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => { M(B(w, h, d), smat(c, 0.55), T, x, y, z);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) M(B(0.09, 0.09, d + 0.02), smat("#e0b84a", 0.3, 0.8), T, x + sx * (w / 2 - 0.03), y + sy * (h / 2 - 0.03), z);
    M(B(w + 0.01, 0.07, d + 0.01), smat("#2a1c12", 0.6), T, x, y, z); M(B(0.16, 0.12, 0.03), smat("#e0b84a", 0.3, 0.8), T, x, y + 0.08, z + d / 2 + 0.01); };
  [[1.8, 0.5, 1.1, 0, 0.25, -1.3], [1.7, 0.5, 1.0, 0, 0.75, -1.3], [1.6, 0.5, 0.9, 0, 1.25, -1.35], [1.5, 0.5, 0.8, 0, 1.75, -1.4], [1.4, 0.5, 0.7, 0, 2.25, -1.45], [1.2, 0.45, 0.6, 0, 2.72, -1.5], [1.9, 0.45, 1.2, 0, 0.22, -0.35]].forEach(([w, h, d, x, y, z], i) => trunk(w, h, d, x, y, z, i % 2 ? "#7a5634" : "#5e4128"));
  for (const s of [-1, 1]) { trunk(0.5, 0.9, 1.2, s * 1.15, 0.45, -0.35, "#6a4a2c"); }
  M(B(1.6, 0.12, 1.1), smat("#8a1c2a", 0.8), T, 0, 0.5, -0.35);
  halo(T, "#ffd86a", 2.6, 0, 3.35, -1.5, 0.9); const lg = M(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 32).rotateX(Math.PI / 2), smat("#f2c23a", 0.2, 0.9), T, 0, 3.35, -1.45); void lg;
  M(new THREE.PlaneGeometry(2.4, 12).rotateX(-Math.PI / 2), smat("#9a1a2a", 0.9), T, 0, 0.02, 5.4, false);
  for (const s of [-1, 1]) { M(B(0.1, 0.9, 0.1), smat("#c9a24a", 0.3, 0.8), T, s * 1.4, 0.45, 2.2); M(new THREE.SphereGeometry(0.09, 12, 8), smat("#c9a24a", 0.3, 0.8), T, s * 1.4, 0.95, 2.2); }
  // gold: instanced coins in piles around the throne + scattered
  const N = 900, coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 14), smat("#f2c23a", 0.25, 0.85), N); coins.castShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
  for (let i = 0; i < N; i++) { const pile = i < 650, a = rnd() * Math.PI * 2, side = i % 2 ? 1 : -1;
    const r = pile ? Math.sqrt(rnd()) * 1.0 : 1 + rnd() * 6; const cx = pile ? side * 1.9 : 0, cz = pile ? -0.4 : 3;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.8, y = pile ? Math.max(0.015, (1 - r) * 0.7) + rnd() * 0.04 : 0.015;
    e3.set(pile ? (rnd() - 0.5) * 0.8 : 0, rnd() * 3, pile ? (rnd() - 0.5) * 0.8 : 0); q.setFromEuler(e3); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); coins.setMatrixAt(i, m4); }
  T.add(coins);
  // champagne crates + bottles, lanterns, shopping bags near the throne
  for (const [x, z] of [[-3.2, 1.2], [3.3, 0.8]]) { M(B(0.9, 0.6, 0.6), smat("#8a6a44", 0.8), T, x, 0.3, z); M(B(0.8, 0.22, 0.02), new THREE.MeshBasicMaterial({ map: plate("crate", "CHAMPAGNE", "#8a6a44", "#2a1a10", { font: "'DejaVu Serif', serif" }) }), T, x, 0.35, z + 0.31, false);
    for (let k = 0; k < 4; k++) { M(new THREE.CylinderGeometry(0.05, 0.07, 0.36, 10), smat("#1e3a22", 0.2, 0.3), T, x - 0.3 + k * 0.2, 0.78, z); M(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), smat("#e8cf8a", 0.3, 0.8), T, x - 0.3 + k * 0.2, 1.0, z); } }
  for (const [x, z] of [[-2.6, 2.6], [2.6, 2.6]]) { M(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), smat("#2a2a2e", 0.5), T, x, 0.8, z); M(B(0.26, 0.34, 0.26), glowM("#ffb04a", 1.4), T, x, 1.72, z, false); M(new THREE.ConeGeometry(0.22, 0.16, 4), smat("#2a2a2e", 0.5), T, x, 1.97, z); halo(T, "#ffa040", 1.8, x, 1.72, z, 0.9); }
  for (const [x, z, c] of [[-1.7, 2.0, "#81d8d0"], [1.8, 1.7, "#f07f2a"], [-2.2, 0.4, "#1a1a1c"]] as const) { M(B(0.36, 0.4, 0.16), smat(c, 0.6), T, x, 0.2, z); M(new THREE.TorusGeometry(0.1, 0.015, 6, 14, Math.PI), smat("#1a1a1c", 0.5), T, x, 0.4, z); }
  // a tiny hidden "subscribe" poster on a lamp column
  M(B(0.3, 0.42, 0.02), new THREE.MeshStandardMaterial({ map: plate("subp", "SUBSCRIBE", "#e8dcc4", "#3a2a20", { w: 300, h: 420 }) }), g, 10.1, 1.3, -5.7, false);
  return { g, shops, flags, eiffel: e, coins };
};
