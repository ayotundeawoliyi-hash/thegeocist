// The outdoor sets: the Cork town square (Apple's campus, shops, pub, trees, flowers, lamps, flags, a hidden
// TheGeocist sign, the LED news board, the crowd, and the new houses / water tower / wind turbines of the ending) and the
// tabletop map of Ireland with the Cork pin. Bright toy-world look: soft plastic, puffy clouds, mowed-stripe lawns.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, txt, mat, tmat, mesh, box, rbox, appleMesh, geoSign, plate, irishFlag, flagPole, star, rng, TAU, V, GOLD } from "./lib";
import { Toy, Look } from "./toy";

// ---------------- textures ----------------
export const lawnTex = () => ctex("ap_lawn", 1024, 1024, (g, r) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#4fae3c" : "#5cbc45"; g.fillRect(0, i * 128, 1024, 128); } // mowing stripes
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(30,90,20,0.18)" : "rgba(190,240,120,0.14)"; g.fillRect(r() * 1024, r() * 1024, 2, 5); }
});
const pavTex = () => ctex("ap_pav", 512, 512, (g, r) => {
  g.fillStyle = "#e6dcc8"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const o = y % 2 ? 32 : 0; g.fillStyle = `hsl(38,${22 + r() * 10}%,${80 + r() * 8}%)`; g.fillRect(x * 64 + o + 2, y * 64 + 2, 60, 60); }
});
const skyTex = (kind: "day" | "dusk" | "night" = "dusk") => ctex("ap_sky_" + kind, kind === "night" ? 512 : 16, 512, (g, r) => {
  const W = kind === "night" ? 512 : 16, gr = g.createLinearGradient(0, 0, 0, 512);
  const st: [number, string][] = kind === "day" ? [[0, "#3d8fe0"], [0.45, "#7cbcf2"], [0.62, "#cfe8fb"], [1, "#e8f4fb"]]
    : kind === "dusk" ? [[0, "#27306e"], [0.3, "#5b4f9e"], [0.43, "#c07ab0"], [0.5, "#f59a8c"], [0.56, "#ffc28a"], [1, "#ffdcb0"]]
    : [[0, "#040818"], [0.35, "#0b1638"], [0.5, "#1a2a5e"], [0.56, "#3a3f7a"], [1, "#2a2f5a"]];
  for (const [o, c] of st) gr.addColorStop(o, c); g.fillStyle = gr; g.fillRect(0, 0, W, 512);
  if (kind === "night") for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * 512, r() * 240, 1.2, 1.6); }
});
const roofTex = (c: string) => ctex("ap_roof" + c, 256, 256, (g, r) => {
  g.fillStyle = c; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.1})`; g.fillRect(x * 32 + (y % 2) * 16 - 16, y * 32 + 28, 30, 4); g.fillStyle = `rgba(255,255,255,${r() * 0.08})`; g.fillRect(x * 32 + (y % 2) * 16 - 14, y * 32 + 2, 26, 10); }
});
const brickTex = () => ctex("ap_brick", 512, 512, (g, r) => {
  g.fillStyle = "#d9cfc0"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) { g.fillStyle = `hsl(${8 + r() * 10},${45 + r() * 15}%,${46 + r() * 10}%)`; g.fillRect(x * 64 + (y % 2) * 32 - 32 + 2, y * 32 + 2, 60, 28); }
});

// ---------------- props ----------------
export const SKY = (p: THREE.Object3D, r = 900, kind: "day" | "dusk" | "night" = "dusk") => {
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(kind), side: THREE.BackSide, fog: false, depthWrite: false }));
  s.renderOrder = -10; p.add(s); return s;
};
const cloudGeo = (seed: number) => {
  const r = rng(seed), parts: THREE.BufferGeometry[] = [];
  const n = 6 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const s = 1.4 + r() * 1.8, x = (i - n / 2) * 1.5 + r(); const g = new THREE.IcosahedronGeometry(s, 3); g.translate(x, s * 0.45 + r() * 0.6, (r() - 0.5) * 2); parts.push(g); }
  const g = mergeGeometries(parts); g.scale(1, 0.72, 0.8); return g;
};
const CLOUDM = () => { const m = mat("#ffffff", 0.9, 0, { emissive: new THREE.Color("#c9dcf0"), emissiveIntensity: 0.55 }, "cloud"); m.userData.noInk = true; return m; };
export const clouds = (p: THREE.Object3D, n: number, seed: number, cx: number, cz: number, R: number, y0: number, y1: number, sc = 3) => {
  const r = rng(seed), out: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = R * (0.5 + r() * 0.5); const c = new THREE.Mesh(cloudGeo(seed * 31 + i), CLOUDM()); c.position.set(cx + Math.cos(a) * d, y0 + r() * (y1 - y0), cz + Math.sin(a) * d); c.scale.setScalar(sc * (0.7 + r() * 0.6)); c.rotation.y = r() * TAU; p.add(c); out.push(c); }
  return out;
};
export const tree = (p: THREE.Object3D, x: number, z: number, s = 1, seed = 1) => {
  const r = rng(seed); const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.6, 8), mat("#7a5232", 0.8), 0, 0.8, 0, g);
  const greens = ["#4fa83a", "#5cb848", "#3f9634"];
  for (let i = 0; i < 4; i++) { const c = mesh(new THREE.IcosahedronGeometry(0.85 + r() * 0.35, 1), mat(greens[i % 3], 0.7, 0, { flatShading: true }, "flat"), (r() - 0.5) * 1.0, 2.1 + r() * 0.8, (r() - 0.5) * 1.0, g); c.rotation.set(r() * 3, r() * 3, 0); }
  return g;
};
export const lamp = (p: THREE.Object3D, x: number, z: number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  const m = mat("#2f4a3a", 0.4, 0.4);
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 10), m, 0, 0.15, 0, g); mesh(new THREE.CylinderGeometry(0.06, 0.07, 3, 8), m, 0, 1.7, 0, g);
  mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.5, 6), mat("#fff4d0", 0.2, 0, { emissive: new THREE.Color("#ffe0a0"), emissiveIntensity: 2.2 }, "lampglass"), 0, 3.4, 0, g);
  mesh(new THREE.ConeGeometry(0.3, 0.25, 6), m, 0, 3.78, 0, g);
  return g;
};
const flowerBed = (p: THREE.Object3D, x: number, z: number, w: number, d: number, seed: number) => {
  const r = rng(seed);
  box(p, w, 0.4, d, mat("#9a6b45", 0.8), x, 0.2, z, 0.06);
  mesh(new THREE.BoxGeometry(w - 0.2, 0.05, d - 0.2), mat("#5b3a24", 1), x, 0.41, z, p);
  const cols = ["#ff6b8a", "#ffd23a", "#ffffff", "#ff8a3c", "#c77dff", "#ff4d4d"];
  const n = Math.floor(w * d * 9), head = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 1), mat("#ffffff", 0.6), n), stem = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.32, 5), mat("#3f9a3a", 0.7), n);
  const M = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const fx = x + (r() - 0.5) * (w - 0.4), fz = z + (r() - 0.5) * (d - 0.4), h = 0.5 + r() * 0.2; M.makeTranslation(fx, h, fz); head.setMatrixAt(i, M); head.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)])); M.makeTranslation(fx, 0.55, fz); stem.setMatrixAt(i, M); }
  head.castShadow = stem.castShadow = true; p.add(head, stem);
};
const bench = (p: THREE.Object3D, x: number, z: number, ry: number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  for (let i = 0; i < 3; i++) box(g, 2, 0.08, 0.16, mat("#b5793f", 0.6), 0, 0.55, -0.2 + i * 0.2, 0.03);
  for (let i = 0; i < 2; i++) box(g, 2, 0.16, 0.06, mat("#b5793f", 0.6), 0, 0.85 + i * 0.22, -0.32, 0.03);
  for (const s of [-1, 1]) box(g, 0.08, 0.55, 0.7, mat("#2f3a36", 0.4, 0.4), s * 0.85, 0.3, -0.1, 0.02);
};

// a gabled house with windows, window boxes, a door, a shop sign
const windowAt = (p: THREE.Object3D, x: number, y: number, z: number, w = 0.9, h = 1.1, ry = 0, flowers = true) => {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g);
  box(g, w + 0.16, h + 0.16, 0.12, mat("#ffffff", 0.5), 0, 0, 0, 0.03);
  mesh(new THREE.BoxGeometry(w, h, 0.05), mat("#9fd1ef", 0.08, 0.2, { emissive: new THREE.Color("#3a6f99"), emissiveIntensity: 0.15 }, "glass"), 0, 0, 0.05, g);
  box(g, w, 0.06, 0.06, mat("#ffffff", 0.5), 0, 0, 0.09, 0.02); box(g, 0.06, h, 0.06, mat("#ffffff", 0.5), 0, 0, 0.09, 0.02);
  if (flowers) { box(g, w + 0.2, 0.2, 0.3, mat("#c8553d", 0.6), 0, -h / 2 - 0.12, 0.17, 0.04); for (let i = 0; i < 5; i++) mesh(new THREE.IcosahedronGeometry(0.09, 1), mat(["#ff6b8a", "#ffd23a", "#ffffff"][i % 3], 0.6), -w / 2 + 0.1 + i * (w - 0.2) / 4, -h / 2 + 0.02, 0.2, g); }
  return g;
};
export const house = (p: THREE.Object3D, x: number, z: number, w: number, h: number, d: number, wall: THREE.Material, roof: string, sign?: THREE.Texture, ry = 0, floors = 2, awning?: string) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
  box(g, w, h, d, wall, 0, h / 2, 0, 0.08);
  const rh = d * 0.45, sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.3, 0); sh.lineTo(0, rh); sh.lineTo(d / 2 + 0.3, 0); sh.lineTo(-d / 2 - 0.3, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.5, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.5) / 2); rg.rotateY(Math.PI / 2);
  const rt = roofTex(roof).clone(); rt.repeat.set(0.35, 0.35); rt.needsUpdate = true;
  mesh(rg, tmat(rt, 0.7), 0, h, 0, g);
  mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), mat("#b0503a", 0.7), w * 0.3, h + rh * 0.6, -d * 0.15, g); // chimney
  box(g, 1.0, 1.9, 0.14, mat("#2e6b45", 0.4), 0, 0.95, d / 2, 0.04); mesh(new THREE.SphereGeometry(0.05, 8, 6), GOLD(), 0.32, 0.95, d / 2 + 0.09, g);
  const per = Math.max(2, Math.floor(w / 1.7));
  for (let f = 0; f < floors; f++) for (let i = 0; i < per; i++) { const wx = -w / 2 + (i + 0.5) * (w / per); if (f === 0 && Math.abs(wx) < 0.9) continue; windowAt(g, wx, 1.4 + f * 2.2, d / 2 + 0.02); }
  if (sign) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.55, w * 0.55 / 4), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.5 })); s.position.set(0, 2.35, d / 2 + 0.09); g.add(s); }
  if (awning) { const aw = ctex("ap_awn" + awning, 256, 64, (gg) => { for (let i = 0; i < 8; i++) { gg.fillStyle = i % 2 ? "#ffffff" : awning; gg.fillRect(i * 32, 0, 32, 64); } });
    const a = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.05, 1.1), new THREE.MeshStandardMaterial({ map: aw, roughness: 0.7 })); a.position.set(0, 2.0, d / 2 + 0.55); a.rotation.x = 0.28; a.castShadow = true; g.add(a); }
  return g;
};

// the Apple campus: white offices, glass bands, a huge silver apple logo
const appleCampus = (p: THREE.Object3D, x: number, z: number) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g);
  const white = mat("#f4f4f2", 0.45), glass = mat("#4a6fa0", 0.08, 0.4, { emissive: new THREE.Color("#ffc98a"), emissiveIntensity: 0.32 }, "cglass");
  box(g, 22, 9.2, 9, white, 0, 4.6, 0, 0.3);
  for (let f = 0; f < 3; f++) { mesh(new THREE.BoxGeometry(21.2, 1.6, 0.2), glass, 0, 1.6 + f * 2.8, 4.45, g); for (let i = 0; i < 22; i++) box(g, 0.1, 1.6, 0.14, white, -10.5 + i, 1.6 + f * 2.8, 4.6, 0.02); }
  box(g, 24, 0.5, 10, mat("#dcdcd8", 0.5), 0, 9.4, 0, 0.1);
  box(g, 6, 3.2, 1.8, glass, 0, 1.6, 5, 0.1); box(g, 6.6, 0.3, 2.4, white, 0, 3.3, 5.1, 0.08); // glass entrance
  const logo = appleMesh(mat("#d9dbe0", 0.18, 0.85), 0.2); logo.scale.setScalar(5); logo.position.set(0, 14.2, 0); g.add(logo);
  box(g, 1.2, 3, 1.2, white, 0, 10.8, 0, 0.1);
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.2), new THREE.MeshStandardMaterial({ map: ctex("ap_corkname", 1024, 176, (gg) => { gg.fillStyle = "#f4f4f2"; gg.fillRect(0, 0, 1024, 176); txt(gg, "Apple · Cork", 512, 92, 120, "#2a2c33", { w: 700 }); }), roughness: 0.4 }));
  nm.position.set(0, 4.0, 6.05); g.add(nm);
  return g;
};

// ---------------- the town square ----------------
export type Town = { g: THREE.Group; flags: THREE.Mesh[]; board: THREE.Group; drawBoard: (id: number, t: number, tl: number) => void; crowd: Toy[]; grow: { o: THREE.Object3D; k: number }[]; blades: THREE.Group[] };
const WORKER = (i: number): Look => ({ top: ["#f2f2f0", "#9aa3ad", "#2b2d33", "#e9e3d6", "#bcd6ee", "#f4c9c9"][i % 6], hair: ["#7a4a2a", "#3a2a20", "#c8803a", "#1c1a1a", "#a0522d"][i % 5], logo: "apple", badge: "#ffffff" });
export const buildTown = (root: THREE.Object3D): Town => {
  const g = new THREE.Group(); root.add(g);
  SKY(g);
  const lt = lawnTex().clone(); lt.repeat.set(14, 14); lt.needsUpdate = true;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 64).rotateX(-Math.PI / 2), tmat(lt, 0.9)); ground.receiveShadow = true; g.add(ground);
  const pt = pavTex().clone(); pt.repeat.set(5, 2); pt.needsUpdate = true;
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 9), tmat(pt, 0.85)); plaza.position.set(0, 0.06, -6); plaza.receiveShadow = true; g.add(plaza);
  const pt2 = pavTex().clone(); pt2.repeat.set(1, 6); pt2.needsUpdate = true;
  const path = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 22), tmat(pt2, 0.85)); path.position.set(0, 0.061, 6); path.receiveShadow = true; g.add(path);
  // hills + distant trees
  for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.1 - (i / 13) * Math.PI * 0.8 - Math.PI * 0.0; const hm = new THREE.Mesh(new THREE.SphereGeometry(40 + (i % 3) * 12, 24, 12), mat(i % 2 ? "#6cc25a" : "#5fb24e", 0.95)); hm.position.set(Math.cos(a) * 190, -18, Math.sin(a) * 190 - 40); hm.scale.set(1.6, 0.8, 1); g.add(hm); }
  for (let i = 0; i < 40; i++) { const r = rng(900 + i); tree(g, -60 + r() * 120, -45 - r() * 40, 1.6 + r(), 300 + i); }
  appleCampus(g, 0, -20);
  const wallC = mat("#f3ead6", 0.8), wallY = mat("#f7e3a6", 0.8), wallB = tmat(brickTex(), 0.8);
  house(g, -17, -10, 8, 5.4, 6, wallC, "#d9583b", plate("bakery", "BAKERY", "#ffffff", "#7a4a2a"), Math.PI * 0.12, 2, "#d9483b");
  house(g, 17, -10, 8, 5.4, 6, wallY, "#d9583b", plate("cafe", "CAFÉ", "#2f6b45", "#ffffff"), -Math.PI * 0.12, 2, "#2f8a4a");
  house(g, -25, -2, 7, 5.4, 6, wallB, "#7a8a9a", plate("pub", "O'BRIEN'S PUB", "#1f5a3a", "#f2d27a", 512, 128, 56), Math.PI * 0.3, 2);
  house(g, 25, -2, 7, 5.4, 6, wallC, "#d9583b", plate("shop", "CORK NEWS", "#ffffff", "#c0392b", 512, 128, 60), -Math.PI * 0.3, 2);
  // hidden channel sign on the bakery side (like the reference's in-world banner)
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.06), new THREE.MeshStandardMaterial({ map: geoSign(), roughness: 0.5 })); s.position.set(-21.2, 3.6, -7.5); s.rotation.y = Math.PI * 0.12 + 0.02; g.add(s); }
  const flags: THREE.Mesh[] = [];
  for (const [x, z] of [[-6, -13], [6, -13], [-12, 2], [12, 2]] as [number, number][]) flags.push(flagPole(g, irishFlag(), x, z, 7, 2));
  for (const [x, z] of [[-4.5, 0], [4.5, 0], [-4.5, 10], [4.5, 10], [-14, -4], [14, -4]] as [number, number][]) lamp(g, x, z);
  flowerBed(g, -8, 3, 5, 1.6, 11); flowerBed(g, 8, 3, 5, 1.6, 12); flowerBed(g, -8, 9, 5, 1.6, 13); flowerBed(g, 8, 9, 5, 1.6, 14);
  bench(g, -9, -2.2, 0); bench(g, 9, -2.2, 0);
  for (const [x, z, s] of [[-12, 6, 1.3], [12, 6, 1.2], [-15, 12, 1.5], [15, 12, 1.4], [-20, 6, 1.6], [20, 6, 1.5], [-11, -16, 1.2], [11, -16, 1.3], [-28, 10, 1.8], [28, 10, 1.7]] as [number, number, number][]) tree(g, x, z, s, Math.floor(x * 7 + z));
  // a clock plinth with a ticker board: Apple's shares (tiny, in the back)
  clouds(g, 16, 7, 0, -60, 150, 45, 80, 3.2);
  // the LED news board in the square: the money moments play on it (no cash lying on the ground)
  const board = new THREE.Group(); board.position.set(-0.1, 0, 1.6); board.rotation.y = 0.12; board.scale.setScalar(0.9); g.add(board);
  const bcv = document.createElement("canvas"); bcv.width = 1024; bcv.height = 576; const bg = bcv.getContext("2d")!;
  const btex = new THREE.CanvasTexture(bcv); btex.colorSpace = THREE.SRGBColorSpace; btex.anisotropy = 8;
  { const steel = mat("#3a3f4a", 0.35, 0.6, {}, "bsteel");
    for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.5, 14), steel, s * 1.25, 1.25, -0.12, board); box(board, 0.5, 0.16, 0.5, mat("#c9c6bf", 0.8), s * 1.25, 0.08, -0.12, 0.04); }
    box(board, 3.5, 2.06, 0.22, mat("#1b1e26", 0.3, 0.5), 0, 3.3, -0.12, 0.06);
    const bs = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.86), new THREE.MeshBasicMaterial({ map: btex, toneMapped: false })); bs.position.set(0, 3.3, 0.005); board.add(bs); }
  const drawBoard = (id: number, t: number, tl: number) => {
    const W = 1024, H = 576, X = bg;
    const gr = X.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#0c1a3c"); gr.addColorStop(1, "#06102a"); X.fillStyle = gr; X.fillRect(0, 0, W, H);
    X.fillStyle = "#c0392b"; X.fillRect(0, 0, W, 70); txt(X, "CORK NEWS", 34, 36, 40, "#ffffff", { w: 900, align: "left", spacing: 2 });
    X.fillStyle = "#ffffff"; X.beginPath(); X.arc(W - 150, 35, 10, 0, TAU); X.fill(); txt(X, "LIVE", W - 100, 36, 34, "#ffffff", { w: 900 });
    const u = (a: number) => Math.min(1, Math.max(0, a));
    if (id === 1 || id === 20) {
      txt(X, "IRELAND GETS APPLE'S TAXES", W / 2, 140, 46, "#c9d4ff", { w: 800, spacing: 2 });
      txt(X, "€14 BILLION", W / 2, 270, 150, "#4fe08a", { w: 900 });
      ["#169b62", "#ffffff", "#ff883e"].forEach((c, i) => { X.fillStyle = c; X.fillRect(W / 2 - 66 + i * 44, 370, 44, 60); });
      txt(X, "EU COURT RULING · 2024", W / 2, 465, 36, "#ffffff", { w: 800, spacing: 3 });
    } else if (id === 12) {
      X.fillStyle = "#003399"; X.beginPath(); X.arc(170, 300, 110, 0, TAU); X.fill();
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; star(X, 170 + 72 * Math.cos(a), 300 + 72 * Math.sin(a), 12, "#ffcc00"); }
      txt(X, "EU ORDERS APPLE", 640, 170, 58, "#ffffff", { w: 900 });
      const k = u((t - 40.4) / 0.6); txt(X, "€13 BILLION", 640, 300, 110 * (0.7 + 0.3 * k), "#ffcc00", { w: 900 });
      txt(X, "+ INTEREST · BACK TAXES", 640, 410, 40, "#c9d4ff", { w: 800, spacing: 2 });
    } else if (id === 13) {
      txt(X, "IRELAND SAYS", W / 2, 160, 56, "#c9d4ff", { w: 900, spacing: 3 });
      txt(X, "\u201CNO THANKS\u201D", W / 2, 290, 120, "#ffffff", { w: 900 });
      X.fillStyle = "#ff883e"; X.fillRect(W / 2 - 200, 380, 400, 70); txt(X, "APPEAL FILED", W / 2, 416, 44, "#1b1e26", { w: 900, spacing: 3 });
    } else if (id === 19) {
      const k = u((t - 65.1) / 1.3), kk = 1 - Math.pow(1 - k, 3);
      txt(X, k < 1 ? "TRANSFER IN PROGRESS" : "TRANSFER COMPLETE", W / 2, 150, 50, k < 1 ? "#c9d4ff" : "#4fe08a", { w: 900, spacing: 2 });
      txt(X, "€" + Math.round(14e9 * kk).toLocaleString("en-US"), W / 2, 270, 96, "#ffffff", { w: 900 });
      X.fillStyle = "rgba(255,255,255,0.15)"; X.fillRect(162, 360, 700, 44); X.fillStyle = "#4fe08a"; X.fillRect(162, 360, 700 * kk, 44);
      txt(X, "APPLE  >  IRELAND", W / 2, 460, 40, "#c9d4ff", { w: 800, spacing: 4 });
    }
    // ticker
    X.fillStyle = "#ffcc00"; X.fillRect(0, H - 64, W, 64);
    const msg = "APPLE · IRELAND · EU COURT OF JUSTICE · CORK ·  SUBSCRIBE TO THEGEOCIST  · ", fs = 34;
    X.save(); X.font = `900 ${fs}px Inter, 'DejaVu Sans', sans-serif`; X.textBaseline = "middle"; X.fillStyle = "#111318";
    const mw = X.measureText(msg).width, off = ((tl * 110) % mw + mw) % mw;
    for (let x = -off; x < W; x += mw) X.fillText(msg, x, H - 31); X.restore();
    X.fillStyle = "rgba(0,0,0,0.14)"; for (let y = 0; y < H; y += 4) X.fillRect(0, y, W, 1);
    btex.needsUpdate = true;
  };
  // the crowd of Apple workers
  const crowd: Toy[] = [];
  { const r = rng(5); for (let i = 0; i < 16; i++) { const t = new Toy(g, WORKER(i), i * 1.7); const row = Math.floor(i / 6); t.g.position.set(-6 + (i % 6) * 2.4 + (row % 2) * 1.1 + (r() - 0.5) * 0.5, 0, -2 + row * 2.0 + (r() - 0.5) * 0.4); t.g.rotation.y = (r() - 0.5) * 0.3; t.g.scale.setScalar(1.25); t.g.visible = false; crowd.push(t); } }
  // the ending: new houses, a water tower, wind turbines (they grow in)
  const grow: { o: THREE.Object3D; k: number }[] = [];
  for (let i = 0; i < 6; i++) { const hx = -30 + i * 12, hz = 22 + (i % 2) * 6; const h = house(g, hx, hz, 6, 4.6, 5, i % 2 ? wallC : wallY, i % 3 ? "#d9583b" : "#5a7a9a", undefined, Math.PI, 1); grow.push({ o: h, k: 0.3 + i * 0.08 }); }
  { const wt = new THREE.Group(); wt.position.set(-34, 0, -8); g.add(wt); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.CylinderGeometry(0.15, 0.18, 9, 8), mat("#9aa6b2", 0.4, 0.5), x * 1.3, 4.5, z * 1.3, wt);
    mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.4, 24), mat("#6fb2e6", 0.35, 0.3), 0, 10.6, 0, wt); mesh(new THREE.ConeGeometry(2.8, 1.4, 24), mat("#5a6e82", 0.4, 0.4), 0, 13, 0, wt);
    const dl = new THREE.Mesh(new THREE.CylinderGeometry(2.62, 2.62, 1.2, 24, 1, true), new THREE.MeshStandardMaterial({ map: ctex("ap_water", 1024, 128, (gg) => { gg.fillStyle = "#6fb2e6"; gg.fillRect(0, 0, 1024, 128); txt(gg, "WATER · CORK · WATER · CORK", 512, 66, 70, "#ffffff", { w: 900 }); }), roughness: 0.4 })); dl.position.y = 10.6; wt.add(dl);
    grow.push({ o: wt, k: 0.55 }); }
  const blades: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) { const t = new THREE.Group(); t.position.set(-80 + i * 40, 0, -95 - (i % 2) * 15); g.add(t); mesh(new THREE.CylinderGeometry(0.4, 0.8, 26, 12), mat("#f4f4f4", 0.4), 0, 13, 0, t); box(t, 1.2, 1.2, 2.6, mat("#f4f4f4", 0.4), 0, 26.2, 0.4, 0.3);
    const b = new THREE.Group(); b.position.set(0, 26.2, 1.8); t.add(b); for (let k = 0; k < 3; k++) { const bl = mesh(new THREE.BoxGeometry(0.6, 11, 0.15), mat("#ffffff", 0.35), 0, 5.5, 0, undefined); const pv = new THREE.Group(); pv.rotation.z = (k / 3) * TAU; pv.add(bl); b.add(pv); }
    mesh(new THREE.SphereGeometry(0.6, 12, 8), mat("#ffffff", 0.3), 0, 0, 0, b); blades.push(b); grow.push({ o: t, k: 0.7 + i * 0.03 }); }
  return { g, flags, board, drawBoard, crowd, grow, blades };
};

// ---------------- the map of Ireland ----------------
const IE: [number, number][] = [[-7.37, 55.38], [-6.95, 55.24], [-6.2, 55.2], [-5.7, 54.78], [-5.45, 54.4], [-5.9, 54.02], [-6.3, 53.98], [-6.1, 53.6], [-6.05, 53.3], [-6.0, 52.95], [-6.3, 52.6], [-6.35, 52.18], [-7.0, 52.13], [-7.6, 51.95], [-8.2, 51.8], [-8.6, 51.62], [-9.4, 51.45], [-10.0, 51.6], [-9.6, 51.78], [-10.3, 51.9], [-9.8, 52.08], [-10.45, 52.15], [-9.75, 52.4], [-9.95, 52.6], [-9.4, 52.72], [-9.45, 53.05], [-9.0, 53.22], [-9.9, 53.35], [-10.15, 53.55], [-9.8, 53.8], [-10.05, 54.05], [-9.9, 54.27], [-9.3, 54.3], [-8.6, 54.27], [-8.3, 54.5], [-8.75, 54.68], [-8.4, 55.0], [-8.0, 55.2], [-7.6, 55.25]];
const GB: [number, number][] = [[-5.2, 50.0], [-3.5, 50.3], [-1.0, 50.7], [1.3, 51.1], [1.7, 52.6], [0.3, 53.5], [-0.4, 54.5], [-1.6, 55.6], [-2.6, 56.0], [-1.8, 57.6], [-3.3, 58.6], [-5.0, 58.6], [-6.2, 57.5], [-5.6, 56.3], [-5.0, 55.6], [-4.9, 54.8], [-3.4, 54.9], [-3.2, 54.1], [-2.9, 53.4], [-4.6, 53.3], [-4.1, 52.8], [-4.4, 52.2], [-5.3, 51.8], [-4.2, 51.6], [-3.2, 51.4], [-4.5, 51.1], [-5.7, 50.05]];
const MS = 10, LX = (lon: number) => (lon + 8) * 0.6 * MS, LZ = (lat: number) => -(lat - 53.5) * MS;
export const CORK: [number, number] = [LX(-8.47), LZ(51.9)];
const landTex = (c1: string, c2: string, key: string) => ctex("ap_land" + key, 512, 512, (g, r) => {
  g.fillStyle = c1; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) { g.fillStyle = r() < 0.5 ? c2 : `rgba(255,255,255,${0.05 + r() * 0.06})`; g.save(); g.translate(r() * 512, r() * 512); g.rotate(r() * 3); g.fillRect(-18, -12, 22 + r() * 30, 14 + r() * 22); g.restore(); }
});
const seaTex = () => ctex("ap_sea", 512, 512, (g, r) => {
  g.fillStyle = "#3a9ad9"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(255,255,255,0.22)"; g.lineWidth = 4;
  for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 6, x + 20, y); g.quadraticCurveTo(x + 30, y + 6, x + 40, y); g.stroke(); }
});
const islandMesh = (pts: [number, number][], top: THREE.Texture, side: string) => {
  const sh = new THREE.Shape(pts.map(([lo, la]) => new THREE.Vector2(LX(lo), -LZ(la))));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.4, bevelSegments: 3, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  const t = top.clone(); t.repeat.set(0.05, 0.05); t.needsUpdate = true;
  const m = new THREE.Mesh(geo, [tmat(t, 0.8), mat(side, 0.8)]); m.castShadow = m.receiveShadow = true; return m;
};
export type MapSet = { g: THREE.Group; pin: THREE.Group; label: THREE.Mesh };
export const buildMap = (root: THREE.Object3D): MapSet => {
  const g = new THREE.Group(); root.add(g);
  SKY(g, 1200, "day");
  const st = seaTex().clone(); st.repeat.set(40, 40); st.needsUpdate = true;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), tmat(st, 0.25, { metalness: 0.1 })); sea.receiveShadow = true; g.add(sea);
  const ie = islandMesh(IE, landTex("#5cbc45", "#4fa83a", "ie"), "#e8d6a0"); g.add(ie);
  const gb = islandMesh(GB, landTex("#a9c99a", "#9cbd8c", "gb"), "#d8ccaa"); g.add(gb);
  // little trees and towns on Ireland
  const r = rng(42);
  for (let i = 0; i < 70; i++) { const lo = -9.6 + r() * 3.4, la = 51.9 + r() * 3.0; if (!inPoly(lo, la, IE)) continue; const tg = tree(g, LX(lo), LZ(la), 0.28 + r() * 0.14, 700 + i); tg.position.y = 1.55; }
  for (const [lo, la, n] of [[-8.47, 51.9, "CORK"], [-6.26, 53.35, "DUBLIN"], [-9.05, 53.27, "GALWAY"], [-5.93, 54.6, "BELFAST"]] as [number, number, string][]) {
    for (let k = 0; k < 6; k++) box(g, 0.6 + r() * 0.5, 0.6 + r() * 1.0, 0.6 + r() * 0.5, mat(["#ffffff", "#f3d7a8", "#e9b6a0"][k % 3], 0.6), LX(lo) + (r() - 0.5) * 2.2, 1.9, LZ(la) + (r() - 0.5) * 2.2, 0.08);
    if (n !== "CORK") { const lb = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex("ap_lb" + n, 512, 128, (gg) => { gg.clearRect(0, 0, 512, 128); txt(gg, n, 256, 64, 72, "#ffffff", { w: 900, ol: 14, olc: "#2b2b33" }); }), depthWrite: false })); lb.position.set(LX(lo), 4.4, LZ(la)); lb.scale.set(6, 1.5, 1); g.add(lb); }
  }
  const pin = new THREE.Group(); pin.position.set(CORK[0], 1.6, CORK[1]); g.add(pin);
  mesh(new THREE.SphereGeometry(1.0, 24, 16), mat("#e3342f", 0.25), 0, 3.2, 0, pin); mesh(new THREE.ConeGeometry(0.62, 2.4, 20).rotateX(Math.PI), mat("#e3342f", 0.25), 0, 1.6, 0, pin);
  mesh(new THREE.SphereGeometry(0.38, 16, 12), mat("#ffffff", 0.3), 0, 3.3, 0.75, pin);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.9), new THREE.MeshBasicMaterial({ map: ctex("ap_corkLabel", 512, 140, (gg) => { gg.fillStyle = "#ffffff"; gg.beginPath(); gg.roundRect(6, 6, 500, 128, 40); gg.fill(); gg.lineWidth = 10; gg.strokeStyle = "#2b2b33"; gg.stroke(); txt(gg, "CORK", 256, 74, 96, "#2b2b33", { w: 900 }); }), transparent: true }));
  label.position.set(0, 6.2, 0); pin.add(label);
  clouds(g, 22, 3, 0, 0, 90, 26, 40, 2.6);
  // hidden: a tiny boat with a channel flag in the Celtic Sea
  { const b = new THREE.Group(); b.position.set(LX(-7.2), 0.2, LZ(51.3)); g.add(b); box(b, 1.4, 0.5, 3, mat("#ffffff", 0.4), 0, 0.2, 0, 0.2); mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), mat("#5a4a3a"), 0, 1.4, 0, b);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.56), new THREE.MeshStandardMaterial({ map: geoSign(), side: THREE.DoubleSide })); s.position.set(0.9, 2.2, 0); s.rotation.y = Math.PI / 2; b.add(s); }
  return { g, pin, label };
};
const inPoly = (x: number, y: number, P: [number, number][]) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
void rbox;
